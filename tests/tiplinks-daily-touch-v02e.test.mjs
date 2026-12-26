import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {dailyTouchAddedPaths,dailyTouchController,verifyDailyTouchBundle} from '../scripts/tiplinks-daily-touch-v02e.mjs';
import {newPublicRoundId,isPublicJournal,captureLinksCompletion,reportLinksCompletion} from '../tiplinks-player/daily-touch-v02e.mjs';
import {newJournal,appendAccepted,createJournalStore,replayJournal,journalSessionId,journalSummary} from '../tiplinks-player/round-journal.mjs';
import {roundPlan,FORMAT_IDS} from '../tiplinks-player/round-formats.mjs';
import {scenario,addDay} from '../weather/valentia.mjs';
import {clusterData} from '../dist/tiplinks/cluster-v38.generated.mjs';
import {createLabCatalog} from '../dist/construction/provider-valentia.mjs';
import {ROUND_SEAL as seal} from '../dist/tiplinks-player/round-persistence-config.mjs';
import {holes} from '../dist/tiplinks-player/scorecard.generated.mjs';
import * as core from '../vendor/tipcore-0.6.0/daily-touch/1.1.0/index.mjs';
const day='2026-12-29',priorDay=addDay(day,-1),completedAt='2026-12-30T04:59:59.000Z',secondDay='2026-12-30T05:00:01.000Z',now=Date.parse(secondDay)+1000;
const weather={...scenario('calm',day),source:'Met Éireann',lockKind:'scheduled',fetchedAt:priorDay+'T22:00:00.000Z',modelCreatedAt:priorDay+'T21:45:00.000Z',warningsFetchedAt:priorDay+'T21:55:00.000Z'};
const catalog=await createLabCatalog(clusterData);
const read=p=>readFile(new URL('../'+p,import.meta.url),'utf8');
const json=async p=>JSON.parse(await read(p));
function memory(){let raw=null,fail=false,alter=false;const storage={getItem:()=>raw,setItem:(k,v)=>{if(fail)throw Error('quota');raw=alter?v+' ':v},removeItem:()=>{raw=null}};return {store:createJournalStore(()=>storage,holes,seal),fail:v=>fail=v,alter:v=>alter=v}}
const create=(format,id=newPublicRoundId(),w=weather)=>newJournal(format,day,w,holes,seal,{id,now:day+'T12:00:00.000Z'});
const open=(j,n)=>catalog.open({slug:'tiplinks-hole-'+n,teeId:'standard',pinId:'centre',weatherRecord:j.weather,sessionId:journalSessionId(j,n)});
const hit=(c,club,power,face=false,headingOverride)=>{const before=c.session.snapshot(),b=before.round.ball,p=face?c.slot.pinPosition:c.course.aimTarget(b);const cmd={holeId:before.holeId,club,power,heading:headingOverride??Math.atan2(p.z-b.z,p.x-b.x),position:0,shotType:'',releaseTick:before.round.windTick};return {before,cmd,after:c.session.play(cmd)}};
function commit(m,prior,c,shot,time=completedAt,extra={}){
 const saved=m.store.write(prior.raw,appendAccepted(prior.value,shot.cmd,shot.after,holes,seal));
 const args={prior,saved,...shot,candidate:c,plan:roundPlan(prior.value.format,prior.value.day,holes),admission:clusterData,store:m.store,holes,seal,completedAt:time,directUserAction:true,developerReview:false,...extra};
 return {saved,args,facts:captureLinksCompletion(args)};
}
test('pinned Daily Touch exact bundle, previous 632-asset preservation, one changed route only',async()=>{
 await verifyDailyTouchBundle(new URL('../',import.meta.url).pathname);
 const b=await json('tests/fixtures/tiplinks-v02e-baseline.json'),m=await json('dist/artifact-manifest.json');
 assert.equal(Object.keys(b.sha256).length,632);
 assert.deepEqual(Object.keys(b.sha256).filter(p=>b.sha256[p]!==m.sha256[p]),['tiplinks-round/index.html']);
 assert.deepEqual(Object.keys(m.sha256).filter(p=>!Object.hasOwn(b.sha256,p)).sort(),dailyTouchAddedPaths.slice().sort());
 const old=await read('dist/lab/main-tiplinks-round-v02d.mjs'),next=await read('dist/lab/main-tiplinks-round-v02e.mjs');
 assert.equal(next,dailyTouchController(old));
 const part=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
 assert.equal(part(next,'function animateShot',"el('start').onclick="),part(old,'function animateShot',"el('start').onclick="));
 assert.equal(part(next,'async function resumeSavedRound','function persistShot').replace('roundPublic=isPublicJournal(checkpoint.value);',''),part(old,'async function resumeSavedRound','function persistShot'));
 assert.match(next,/checkpoint=store\.write\(checkpoint\.raw,next\);\s+if\(completedAt\)/);
 assert.match(await read('dist/tiplinks-round/index.html'),/main-tiplinks-round-v02e.mjs/);
});
test('genuine saved Hole 6 qualifies on first completion, not first shot, review, synthetic, wrong identity or duplicate',async()=>{
 for(const format of ['1','3']){
  const m=memory(),initial=m.store.write(null,create(format)),c=await open(initial.value,6);
  const tee=commit(m,initial,c,hit(c,'6 Iron',1));assert.equal(tee.facts,null);
  const putt=hit(c,'Putter',.1125,true);assert.equal(putt.after.complete,true);
  const {saved,args,facts}=commit(m,tee.saved,c,putt);assert.ok(facts,format);assert.equal(facts.format,format);
  const event=await core.linksCompletion(facts,{now});assert.equal(event.productId,'tiplinks');assert.equal(event.activityType,'hole-completed');assert.equal(event.participationDate,'2026-12-29');
  assert.equal(Object.keys(event).length,7);assert.match(event.eventId,/^tiplinks:[a-f0-9]{64}$/);
  assert.deepEqual(await core.linksCompletion(facts,{now}),event);
  for(const invalid of [{developerReview:true},{directUserAction:false},{plan:roundPlan('18',day,holes)},{admission:{packages:[],admitted:[]}},{before:putt.after},{completedAt:'invalid'},{candidate:{...c,slot:{...c.slot,holeId:'wrong'}}},{prior:saved}])assert.equal(captureLinksCompletion({...args,...invalid}),null);
  const restored=await replayJournal(saved.value,holes,seal,catalog);assert.equal(restored.experience.state().completed,1);
  const claimed=m.store.write(saved.raw,saved.value);assert.equal(captureLinksCompletion(args),null,'stale owner');
  assert.equal(journalSummary(claimed.value,holes).completed,1);
 }
});
test('old unmarked and review rounds still play but never qualify; failed or unverified write never reports',async()=>{
 for(const [id,w] of [['legacy-round',weather],['developer-real-lock',weather],[newPublicRoundId(),scenario('calm',day)]]){
  const m=memory(),a=m.store.write(null,create('1',id,w)),c=await open(a.value,6);
  assert.equal(isPublicJournal(a.value),false);
  const tee=commit(m,a,c,hit(c,'6 Iron',1)),putt=hit(c,'Putter',.1125,true);assert.equal(putt.after.complete,true);
  assert.equal(commit(m,tee.saved,c,putt).facts,null);
 }
 for(const mode of ['fail','alter']){
  const m=memory(),a=m.store.write(null,create('1')),c=await open(a.value,6);
  const tee=commit(m,a,c,hit(c,'6 Iron',1)),putt=hit(c,'Putter',.1125,true);m[mode](true);
  assert.throws(()=>commit(m,tee.saved,c,putt));
 }
 assert.equal(await reportLinksCompletion({},{load:async()=>{throw Error('offline')}}),null);
 assert.equal(await reportLinksCompletion(null,{load:()=>{throw Error('should not import')}}),null);
});
test('shared summary supports existing pilots, multiple activities per day and Eastern midnight rollover',async()=>{
 const mk=(n,instant)=>({directUserAction:true,newCompletion:true,persistedAndValidated:true,normalExperience:true,mode:'public-round',format:'3',courseProductId:'tiplinks',wasComplete:false,holed:true,journalOwned:true,completionKey:'round-hole-'+n,completedAt:instant});
 const a=await core.linksCompletion(mk(1,completedAt),{now}),b=await core.linksCompletion(mk(2,secondDay),{now});
 const pilot=await core.createEvent({productId:'tipdots',activityType:'hole-completed',completionKey:'prior-dots',completedAt:completedAt},{now});
 assert.equal(pilot.contractVersion,'1.0.0');assert.equal(a.contractVersion,'1.1.0');assert.notEqual(a.eventId,b.eventId);assert.equal(b.participationDate,'2026-12-30');
 const summary=core.summarize([pilot,a,a,b],{now});assert.equal(summary.currentStreak,2);
});
const recipes={
 1:[['Driver',1,0],['LW',1,-0.004135768030453688],['Putter',.2,-0.004135768030580794]],
 10:[['Driver',1,0],['GW',1,-0.047492571985686946],['Putter',.2,-0.047490245467805434]],
 7:[['Driver',1,0],['7 Iron',1,-0.06869438157534487],['Putter',.24,.01117687904059592]]
};
function playRecipe(m,saved,c,recipe,time){
 let result;
 for(const [club,power,heading] of recipe){
  result=commit(m,saved,c,hit(c,club,power,true,heading),time);saved=result.saved;
  if(!result.args.after.complete)assert.equal(result.facts,null);
 }
 assert.ok(result.facts,'real final accepted hole-out');return result;
}
test('first genuine hole completion of both nine-hole formats and Play 18, with no round-end requirement',async()=>{
 for(const format of ['9-front','9-back','18']){
  const m=memory(),a=m.store.write(null,create(format)),n=roundPlan(format,day,holes).start,c=await open(a.value,n);
  const result=playRecipe(m,a,c,recipes[n],completedAt);
  assert.equal(result.facts.format,format);assert.equal(journalSummary(result.saved.value,holes).completed,1);assert.equal(journalSummary(result.saved.value,holes).complete,false);
  assert.equal((await core.linksCompletion(result.facts,{now})).participationDate,day);
 }
});
test('resumed public round qualifies only for the next new hole with its original completion date, not course day',async()=>{
 const m=memory(),a=m.store.write(null,create('3')),c=await open(a.value,6);
 const tee=commit(m,a,c,hit(c,'6 Iron',1)),first=commit(m,tee.saved,c,hit(c,'Putter',.1125,true));
 const restored=await replayJournal(first.saved.value,holes,seal,catalog);
 assert.equal(restored.experience.state().completed,1);
 const claimed=m.store.write(first.saved.raw,first.saved.value),next=await open(claimed.value,7);
 const second=playRecipe(m,claimed,next,recipes[7],secondDay);
 assert.equal(journalSummary(second.saved.value,holes).completed,2);assert.equal(second.saved.value.day,day);
 const event1=await core.linksCompletion(first.facts,{now}),event2=await core.linksCompletion(second.facts,{now});
 assert.notEqual(event1.eventId,event2.eventId);assert.equal(event1.participationDate,'2026-12-29');assert.equal(event2.participationDate,'2026-12-30');
 const ledger=core.createMemoryStore();
 assert.equal((await ledger.record(event1,{now})).status,'recorded');
 assert.equal((await ledger.record(event1,{now})).status,'duplicate');
 assert.equal((await ledger.record(event2,{now})).status,'recorded');
 assert.equal((await ledger.read({now})).summary.currentStreak,2);
 const restarted=m.store.remove(second.saved.raw),fresh=m.store.write(null,create('3'));assert.notEqual(fresh.value.id,claimed.value.id);assert.equal(restarted,undefined);
});
