import * as C from '../vendor/tipcore-course/course/1.0.0/index.mjs';
import {FIXED_AT} from '../courses/catalog.mjs';
const fail=(message)=>{throw Error(message)};
/** Memory only; no browser APIs. A single JS turn commits each check/write synchronously. Not a DB/security boundary. */
export function createSimulatedStore(catalog,{records=new Map(),at=FIXED_AT,authorize=async()=>false}={}){
 const published=new Map();
 const checkAccess=async(ctx)=>{if(!await authorize(ctx,at))fail('Mock access denied');};
 async function validate(ref,purpose){
  const ctx=await catalog.restore(ref,{at,purpose});await checkAccess(ctx);return ctx;
 }
 function scope(ctx,{kind='attempt',recordId='simulated-round',attemptId='simulated-attempt',subjectRef='synthetic-subject',holeId,lineupPosition}={}){
  const base={realm:ctx.context.realm,courseId:ctx.context.course.courseId,recordKind:kind,recordId,competitionId:ctx.context.competition.competitionId,attemptId,contextSha256:ctx.contextSha256,subjectRef};
  if(holeId)Object.assign(base,{holeId,lineupPosition});
  C.assertScopeForContext(base,ctx);return C.frozenJSON(base);
 }
 const get=(key)=>{try{return records.get(key)}catch{fail('Simulated storage unavailable')}};
 const put=(key,value)=>{try{records.set(key,C.frozenJSON(value))}catch{fail('Simulated storage unavailable')}};
 function envelope(expected,actual,ctx){
  if(!actual||!Number.isInteger(actual.revision)||actual.revision<0||!Number.isInteger(actual.completedHoles)||actual.completedHoles<0||actual.completedHoles>ctx.context.lineup.length)fail('Invalid saved envelope');
  C.assertScopeForContext(expected,ctx);C.assertScopeMatch(expected,actual.scope);return C.frozenJSON(actual);
 }
 async function publish(ref){
  const ctx=await validate(ref,'resume');const id=ctx.context.competition.competitionId;
  const existing=published.get(id);
  if(existing)C.assertSamePublishedCompetition(existing,ctx);
  else published.set(id,ctx);
  return ctx;
 }
 async function start(ref,ids={}){
  const ctx=await publish(ref);
  const keyScope=scope(ctx,{...ids,kind:'official-attempt'});
  const key=C.previewRecordKey(keyScope);
  if(get(key)!==undefined)fail('Simulated official attempt already exists');
  const saved={scope:keyScope,revision:0,completedHoles:0};
  put(key,saved);return C.frozenJSON(saved);
 }
 async function read(ref,ids={},purpose='resume'){
  const ctx=await validate(ref,purpose);
  const expected=scope(ctx,{...ids,kind:'official-attempt'});
  const saved=get(C.previewRecordKey(expected));if(saved===undefined)fail('No saved simulated attempt');
  return envelope(expected,saved,ctx);
 }
 async function advance(ref,ids={},expectedRevision){
  const ctx=await validate(ref,'resume'),expected=scope(ctx,{...ids,kind:'official-attempt'}),key=C.previewRecordKey(expected);
  const saved=envelope(expected,get(key),ctx);
  if(saved.revision!==expectedRevision)fail('Stale record revision');
  if(saved.completedHoles>=ctx.context.lineup.length)fail('Simulated round complete');
  const updated={scope:expected,revision:saved.revision+1,completedHoles:saved.completedHoles+1};
  put(key,updated);return C.frozenJSON(updated);
 }
 return Object.freeze({publish,start,read,advance,scope});
}
