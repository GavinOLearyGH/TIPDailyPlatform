// TIPLinks preview only. Device-local journal of accepted engine commands; never
// an authoritative score, official attempt, contract extension or Activity record.
import {validateWeather} from '../weather/valentia.mjs';
import {roundPlan} from './round-formats.mjs';
import {createRoundExperience} from './round-session.mjs';
export const JOURNAL_KEY='tiplinks.preview.round.v1';
const MAX_BYTES=512000,MAX_SHOTS=60;
const fail=message=>{throw Error(message)};
const plain=x=>x&&typeof x==='object'&&!Array.isArray(x);
const keys=(x,names)=>plain(x)&&Object.keys(x).sort().join('|')===names.split(' ').sort().join('|');
const integer=(x,min,max)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
const finite=(x,min,max)=>typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max;
const token=x=>typeof x==='string'&&/^[a-zA-Z0-9-]{1,64}$/.test(x);
const iso=x=>typeof x==='string'&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString()===x;
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const bad=()=>fail('Saved round is incompatible or damaged');
const freeze=x=>Object.freeze(x);
const rounded=n=>Math.round(n*1e7)/1e7;
export function shotProof(s){
 const r=s.round,b=r.ball;
 return {strokes:r.strokes,penalties:r.penalties,complete:s.complete,windTick:r.windTick,teed:r.teed,
  ball:{x:rounded(b.x),y:rounded(b.y),z:rounded(b.z),mode:b.mode},outcome:s.shots.at(-1)?.outcome?.outcome??''};
}
function validCommand(c){
 return keys(c,'holeId club power heading position shotType releaseTick')&&typeof c.holeId==='string'&&c.holeId.length<=100&&typeof c.club==='string'&&c.club.length<=30&&
 finite(c.power,.025,1.1)&&finite(c.heading,-Math.PI,Math.PI)&&finite(c.position,-1,1)&&typeof c.shotType==='string'&&c.shotType.length<=30&&integer(c.releaseTick,0,Number.MAX_SAFE_INTEGER);
}
function validProof(p,i){
 return keys(p,'strokes penalties complete windTick teed ball outcome')&&integer(p.penalties,0,i+1)&&p.strokes===i+1+p.penalties&&typeof p.complete==='boolean'&&
 integer(p.windTick,0,Number.MAX_SAFE_INTEGER)&&typeof p.teed==='boolean'&&keys(p.ball,'x y z mode')&&['x','y','z'].every(k=>finite(p.ball[k],-100000,100000))&&
 typeof p.ball.mode==='string'&&!['air','roll','drop'].includes(p.ball.mode)&&typeof p.outcome==='string'&&p.outcome.length<=40;
}
export function validateJournal(j,holes,seal){
 if(!keys(j,'version seal id writer revision format day weather records createdAt updatedAt')||j.version!==1||j.seal!==seal||!token(j.id)||!token(j.writer)||!integer(j.revision,0,1000000)||!iso(j.createdAt)||!iso(j.updatedAt)||!Array.isArray(j.records))bad();
 const plan=roundPlan(j.format,j.day,holes);validateWeather(j.weather,j.day);
 if(j.records.length>plan.holes.length)bad();
 j.records.forEach((r,i)=>{
  if(!keys(r,'number shots')||r.number!==plan.holes[i].number||!Array.isArray(r.shots)||!integer(r.shots.length,1,MAX_SHOTS))bad();
  r.shots.forEach((s,k)=>{
   if(!keys(s,'cmd proof')||!validCommand(s.cmd)||!validProof(s.proof,k)||s.proof.windTick<s.cmd.releaseTick||(k>0&&s.cmd.releaseTick<r.shots[k-1].proof.windTick)||s.proof.complete&&k!==r.shots.length-1)bad();
  });
  if(i<j.records.length-1&&!r.shots.at(-1).proof.complete)bad();
 });
 return j;
}
export function newJournal(format,day,weather,holes,seal,{id=crypto.randomUUID(),now=new Date().toISOString()}={}){
 const j={version:1,seal,id,writer:id,revision:0,format,day,weather:validateWeather(weather,day),records:[],createdAt:now,updatedAt:now};
 return validateJournal(j,holes,seal);
}
export function journalSummary(j,holes){
 const plan=roundPlan(j.format,j.day,holes),completed=j.records.filter(r=>r.shots.at(-1).proof.complete).length;
 return freeze({plan,completed,complete:completed===plan.holes.length,next:plan.holes[completed]?.number,shots:j.records.at(-1)?.shots.at(-1)?.proof.complete?0:j.records.at(-1)?.shots.length??0});
}
export function appendAccepted(j,cmd,snapshot,holes,seal){
 validateJournal(j,holes,seal);
 const info=journalSummary(j,holes),r=j.records.at(-1),pending=r?.number===info.next?r:null;
 const n=pending?.shots.length??0;
 if(info.complete||snapshot.revision!==n+1||snapshot.holeId!==cmd.holeId||!validCommand(cmd))fail('Accepted shot does not match the saved hole');
 const actual=snapshot.shots.at(-1);
 if(!actual||!Object.keys(cmd).every(k=>actual[k]===cmd[k]))fail('Accepted engine command mismatch');
 const records=structuredClone(j.records);
 if(!pending)records.push({number:info.next,shots:[]});
 records.at(-1).shots.push({cmd:structuredClone(cmd),proof:shotProof(snapshot)});
 return validateJournal({...j,records},holes,seal);
}
export const journalSessionId=(j,number)=>'tiplinks-round-'+j.id+'-'+number;
// Checkpoint comparison prevents stale tabs from overwriting a later checkpoint.
// We use one local key, synchronous writes, compare-before-write and read-back.
export function createJournalStore(getStorage,holes,seal,{now=()=>new Date().toISOString()}={}){
 const storage=()=>getStorage();
 function read(){
  try{
   const raw=storage().getItem(JOURNAL_KEY);
   if(raw===null)return {kind:'empty',raw:null};
   try{if(raw.length>MAX_BYTES)bad();const value=validateJournal(JSON.parse(raw),holes,seal);return {kind:'valid',raw,value}}catch{return {kind:'invalid',raw}}
  }catch{return {kind:'unavailable'}}
 }
 function assertOwned(raw){if(storage().getItem(JOURNAL_KEY)!==raw)fail('The saved round changed in another tab')}
 function write(expected,value){
  assertOwned(expected);
  const next=validateJournal({...value,writer:crypto.randomUUID(),revision:value.revision+1,updatedAt:now()},holes,seal),raw=JSON.stringify(next);
  if(raw.length>MAX_BYTES)fail('The saved round is too large');
  storage().setItem(JOURNAL_KEY,raw);assertOwned(raw);
  return {raw,value:next};
 }
 function remove(expected){assertOwned(expected);storage().removeItem(JOURNAL_KEY);assertOwned(null)}
 return freeze({read,assertOwned,write,remove});
}
export async function replayJournal(j,holes,seal,catalog,{onProgress=()=>{},isCurrent=()=>true}={}){
 validateJournal(j,holes,seal);
 const experience=createRoundExperience(j.format,j.day,holes,j.weather,catalog.list);
 let candidate=null;
 for(const row of j.records){
  if(!isCurrent())fail('Restore cancelled');
  onProgress(row.number);
  candidate=await catalog.open({...experience.nextConfig(),sessionId:journalSessionId(j,row.number)});
  if(!isCurrent())fail('Restore cancelled');
  experience.openedHole(candidate);
  let result;
  for(const {cmd,proof} of row.shots){
   if(!isCurrent())fail('Restore cancelled');
   result=candidate.session.play(cmd);
   if(!same(shotProof(result),proof))fail('Saved shot could not be verified');
  }
  if(result.complete){experience.recordCompletion(result);candidate=null}
  else {
   // The host admits the already verified partial candidate once when rendering.
   experience.cancelOpening();
  }
 }
 return {experience,candidate};
}
