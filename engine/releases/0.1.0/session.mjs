// Pure local gameplay session, separate from competition, identities, persistence and authorization.
// The caller supplies validated ordered hole IDs and a deterministic course/setup provider.
import {createRound,fullBag} from './core/round.mjs';
import {isDriverOverdrive} from './core/execution.mjs';
import {chipProfile} from './core/short-game.mjs';
const copy=structuredClone;
const settling=new Set(['air','roll','drop']);
export function createSession({lineup,courseFor,setupFor,contextRef}){
 if(!Array.isArray(lineup)||!lineup.length||new Set(lineup.map(h=>h.holeId)).size!==lineup.length)throw Error('Invalid engine lineup');
 const holes=copy(lineup);const ref=copy(contextRef);let index=0,round,results=[],shots=[],revision=0;
 function init(tick=0){
  const hole=holes[index],course=courseFor(hole),setup=setupFor(hole);
  round=createRound(course,{...setup,windTick:tick});
 }
 init();
 const snapshot=()=>copy({contextRef:ref,position:index+1,holeId:holes[index].holeId,round:round.state,results,shots,revision,complete:results.length===holes.length,
  score:{total:results.reduce((n,r)=>n+r.strokes,0)+(round.state.complete?0:round.state.strokes),relative:results.reduce((n,r)=>n+r.strokes-r.par,0),completedHoles:results.length}});
 function play({holeId,club,power,heading,position=0,shotType='',releaseTick=round.state.windTick}={}){
  if(results.length===holes.length||holeId!==holes[index].holeId)throw Error('Engine hole scope mismatch or round complete');
  const setup=setupFor(holes[index]);
  const overdrive=power>1&&setup.allowDriverOverdrive&&round.state.teed&&isDriverOverdrive(club,power,'teed')&&!shotType&&Math.abs(power*100-Math.round(power*100))<=1e-6;
  if(!fullBag.includes(club)||!Number.isFinite(power)||power<.025||(power>1?!overdrive:Math.abs(power*2000-Math.round(power*2000))>1e-6)||!Number.isFinite(heading)||Math.abs(heading)>Math.PI||!Number.isFinite(position)||Math.abs(position)>1||
    !Number.isSafeInteger(releaseTick)||releaseTick<round.state.windTick||releaseTick>round.state.windTick+240*3600*6||shots.length>=60*holes.length||
    (shotType!==''&&!(setup.allowChipShots?chipProfile(shotType):['run','soft'].includes(shotType))))throw Error('Invalid engine shot');
  // Clone only the settled round; a rejected shot never changes the committed session.
  const candidate=createRound(courseFor(holes[index]),{...setup,windTick:releaseTick});
  Object.assign(candidate.state,copy(round.state),{windTick:releaseTick});
  if(!candidate.hit(club,power,heading,position,shotType))throw Error('Shot could not start');
  let steps=0;while(settling.has(candidate.state.ball.mode)&&steps++<240*90)candidate.step();
  if(steps>=240*90)throw Error('Shot did not settle');
  const outcome=copy(candidate.state.history.at(-1));
  if(!outcome)throw Error('Missing settled shot');
  const nextIndex=candidate.state.complete&&index+1<holes.length?index+1:index;
  // Build the next hole before committing the completed hole.
  const next=nextIndex!==index?createRound(courseFor(holes[nextIndex]),{...setupFor(holes[nextIndex]),windTick:candidate.state.windTick}):candidate;
  shots.push({holeId,club,power,heading,position,shotType,releaseTick,outcome});revision++;
  if(candidate.state.complete)results.push({holeId,localNumber:holes[index].localNumber,par:holes[index].par,strokes:candidate.state.strokes,penalties:candidate.state.penalties});
  index=nextIndex;round=next;
  return snapshot();
 }
 return Object.freeze({snapshot,play});
}
