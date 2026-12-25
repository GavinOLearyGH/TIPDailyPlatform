// In-memory orchestration of individually admitted engine sessions. Not an
// official attempt, a new engine lineup, or an extension of Course Data Contract.
import {validateWeather} from '../weather/valentia.mjs';
import {roundPlan} from './round-formats.mjs';
export const relativeScore=n=>n===0?'E':(n>0?'+':'')+n;
export function createRoundExperience(id,day,holes,record,catalog){
 const plan=roundPlan(id,day,holes),weather=validateWeather(record,day);
 const entries=plan.holes.map(h=>{
  const entry=catalog.find(e=>e.slug==='tiplinks-hole-'+h.number);
  if(!entry||entry.par!==h.par||entry.tees.find(t=>t.teeId==='standard')?.yardage!==h.yards||!entry.pins.some(p=>p.pinId==='centre'))throw Error('Round lineup does not match approved course');
  return Object.freeze({...h,slug:entry.slug});
 });
 let results=[],opened=null;
 const state=()=>Object.freeze({plan,weather,completed:results.length,complete:results.length===entries.length,
  total:results.reduce((s,h)=>s+h.strokes,0),playedPar:results.reduce((s,h)=>s+h.par,0),relative:results.reduce((s,h)=>s+h.strokes-h.par,0),penalties:results.reduce((s,h)=>s+h.penalties,0),
  rows:Object.freeze(entries.map((e,i)=>Object.freeze({...e,...results[i],status:i<results.length?'complete':i===results.length?'current':'pending'})))});
 const nextConfig=()=>{const e=entries[results.length];return e?Object.freeze({slug:e.slug,teeId:'standard',pinId:'centre',weatherRecord:weather}):null};
 function openedHole(candidate){
  const e=entries[results.length];
  if(!e||opened||candidate.slot.localNumber!==e.number||candidate.slot.par!==e.par||candidate.slot.teeId!=='standard'||candidate.slot.pinId!=='centre'||JSON.stringify(validateWeather(candidate.weatherRecord,day))!==JSON.stringify(weather))throw Error('Round hole or conditions mismatch');
  opened=Object.freeze({holeId:candidate.slot.holeId,number:e.number});
 }
 function recordCompletion(snapshot){
  const e=entries[results.length],r=snapshot?.results?.[0];
  if(!e||!opened||opened.number!==e.number||!snapshot?.complete||!snapshot.round?.complete||snapshot.results.length!==1||!r||r.holeId!==opened.holeId||r.localNumber!==e.number||r.par!==e.par||!Number.isSafeInteger(r.strokes)||!Number.isSafeInteger(r.penalties)||r.strokes<1||r.penalties<0||r.penalties>=r.strokes||r.strokes!==snapshot.round.strokes||r.penalties!==snapshot.round.penalties)throw Error('Only the current verified hole-out can be recorded');
  results.push(Object.freeze({par:r.par,strokes:r.strokes,penalties:r.penalties,relative:r.strokes-r.par}));opened=null;return state();
 }
 // A failed renderer init must allow the same unplayed hole to be retried.
 function cancelOpening(){opened=null}
 return Object.freeze({plan,weather,state,nextConfig,openedHole,recordCompletion,cancelOpening});
}
