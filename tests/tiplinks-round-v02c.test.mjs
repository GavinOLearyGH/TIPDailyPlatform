import {dailyTouchAddedPaths} from '../scripts/tiplinks-daily-touch-v02e.mjs';
import {publicPartnershipAddedPaths} from '../scripts/public-partnership-preview.mjs';
import {flowAddedPaths,flowChangedPaths} from '../scripts/tiplinks-player-flow-v02d.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {newJournal,appendAccepted,createJournalStore,journalSummary,replayJournal,validateJournal,journalSessionId,JOURNAL_KEY} from '../tiplinks-player/round-journal.mjs';
import {ROUND_SEAL as seal} from '../dist/tiplinks-player/round-persistence-config.mjs';
import {holes} from '../dist/tiplinks-player/scorecard.generated.mjs';
import {clusterData} from '../dist/tiplinks/cluster-v38.generated.mjs';
import {createLabCatalog} from '../dist/construction/provider-valentia.mjs';
import {scenario,identity} from '../weather/valentia.mjs';
import {persistenceAddedPaths,persistenceController} from '../scripts/tiplinks-round-v02c.mjs';
import {FORMAT_IDS} from '../tiplinks-player/round-formats.mjs';
const catalog=await createLabCatalog(clusterData),day='2026-12-29',weather=scenario('calm',day);
const read=p=>readFile(new URL('../'+p,import.meta.url),'utf8');
const json=async p=>JSON.parse(await read(p));
const make=format=>newJournal(format,day,weather,holes,seal,{id:'test-round',now:'2026-12-29T12:00:00.000Z'});
function memory(){
 let value=null,blocked=false,quota=false;
 const storage={getItem:k=>{assert.equal(k,JOURNAL_KEY);if(blocked)throw Error('Blocked');return value},setItem:(k,v)=>{assert.equal(k,JOURNAL_KEY);if(quota)throw Error('Quota');value=v},removeItem:k=>{assert.equal(k,JOURNAL_KEY);value=null}};
 const store=createJournalStore(()=>storage,holes,seal);
 return {store,storage,setBlocked:x=>blocked=x,setQuota:x=>quota=x};
}
const open=async (j,n)=>catalog.open({slug:'tiplinks-hole-'+n,teeId:'standard',pinId:'centre',weatherRecord:j.weather,sessionId:journalSessionId(j,n)});
function hit(c,club,power,face=false){
 const s=c.session.snapshot(),b=s.round.ball,p=face?c.slot.pinPosition:c.course.aimTarget(b);
 const cmd={holeId:s.holeId,club,power,heading:Math.atan2(p.z-b.z,p.x-b.x),position:0,shotType:'',releaseTick:s.round.windTick};
 return {cmd,after:c.session.play(cmd)};
}
test('every format persists precisely the original day/lineup/conditions before a shot',async()=>{
 for(const format of FORMAT_IDS){
  const j=make(format),m=memory(),written=m.store.write(null,j),restored=await replayJournal(m.store.read().value,holes,seal,catalog);
  assert.equal(restored.experience.plan.id,format);assert.equal(restored.experience.plan.day,day);assert.deepEqual(restored.experience.weather,weather);assert.equal(restored.experience.state().total,0);assert.equal(restored.candidate,null);
  assert.equal(journalSummary(written.value,holes).next,restored.experience.plan.start);
  m.store.remove(written.raw);assert.equal(m.store.read().kind,'empty');
 }
});
test('real engine penalty, interrupted shot, exact ball/patchman/wind restoration, final hole and next-hole checkpoints',async()=>{
 const m=memory();let saved=m.store.write(null,make('3')),c=await open(saved.value,6);
 const {cmd,after}=hit(c,'4 Hybrid',1);assert.equal(after.round.penalties,1);assert.equal(after.round.strokes,2);
 saved=m.store.write(saved.raw,appendAccepted(saved.value,cmd,after,holes,seal));
 // The shot was accepted and durably saved even before its animation ended.
 let restored=await replayJournal(m.store.read().value,holes,seal,catalog);
 assert.deepEqual(restored.candidate.session.snapshot(),after);assert.equal(restored.experience.state().completed,0);assert.equal(restored.candidate.weatherSha,await identity(weather));
 c=restored.candidate;const approach=hit(c,'6 Iron',1);
 saved=m.store.write(saved.raw,appendAccepted(saved.value,approach.cmd,approach.after,holes,seal));
 const putt=hit(c,'Putter',.1125,true);assert.equal(putt.after.complete,true);
 saved=m.store.write(saved.raw,appendAccepted(saved.value,putt.cmd,putt.after,holes,seal));
 restored=await replayJournal(saved.value,holes,seal,catalog);
 assert.equal(restored.candidate,null);assert.equal(restored.experience.state().total,4);assert.equal(restored.experience.state().relative,1);assert.equal(restored.experience.state().penalties,1);assert.equal(restored.experience.nextConfig().slug,'tiplinks-hole-7');
 c=await open(saved.value,7);const tee=hit(c,'Driver',.92);saved=m.store.write(saved.raw,appendAccepted(saved.value,tee.cmd,tee.after,holes,seal));restored=await replayJournal(saved.value,holes,seal,catalog);
 assert.deepEqual(restored.candidate.session.snapshot(),tee.after);assert.equal(restored.experience.state().completed,1);assert.equal(restored.experience.state().total,4);assert.equal(restored.candidate.weatherSha,await identity(weather));
 assert.throws(()=>appendAccepted(saved.value,tee.cmd,tee.after,holes,seal),/match/);
 // A complete Play 1 round can recover the results after the final ball was holed.
 let one=make('1'),a=await open(one,6);for(const [club,power,face] of [['6 Iron',1,false],['Putter',.1125,true]]){const s=hit(a,club,power,face);one=appendAccepted(one,s.cmd,s.after,holes,seal)}
 const done=await replayJournal(one,holes,seal,catalog);assert.equal(done.experience.state().complete,true);assert.equal(done.experience.state().total,2);assert.equal(done.candidate,null);assert.equal(journalSummary(one,holes).complete,true);
});
test('bad or incompatible records, duplicate or wrong shot, stale writers and storage errors fail closed without clearing data',async()=>{
 const m=memory(),j=make('1'),s=m.store.write(null,j);assert.throws(()=>m.store.write(null,j),/another tab/);
 const claimed=m.store.write(s.raw,s.value);assert.throws(()=>m.store.remove(s.raw),/another tab/);assert.throws(()=>m.store.assertOwned(s.raw),/another tab/);
 m.setQuota(true);assert.throws(()=>m.store.write(claimed.raw,claimed.value),/Quota/);assert.equal(m.store.read().raw,claimed.raw);m.setQuota(false);
 m.setBlocked(true);assert.equal(m.store.read().kind,'unavailable');m.setBlocked(false);
 const c=await open(j,6),shot=hit(c,'6 Iron',1);const k=appendAccepted(j,shot.cmd,shot.after,holes,seal);
 const bad=structuredClone(k);bad.records[0].shots[0].proof.ball.x+=1;await assert.rejects(replayJournal(bad,holes,seal,catalog),/verified/);
 const malformed=structuredClone(k);malformed.records[0].number=1;assert.throws(()=>validateJournal(malformed,holes,seal),/damaged/);
 assert.throws(()=>validateJournal(k,holes,'different'),/damaged/);
 m.storage.setItem(JOURNAL_KEY,'{bad');assert.equal(m.store.read().kind,'invalid');assert.equal(m.store.read().raw,'{bad');m.store.remove('{bad');assert.equal(m.store.read().kind,'empty');
 await assert.rejects(replayJournal(k,holes,seal,catalog,{isCurrent:()=>false}),/cancelled/);
});
test('V0.2B published asset seal: only three player pages changed; prior controller, course, engine, weather, contract and other experiences unchanged',async()=>{
 const b=await json('tests/fixtures/tiplinks-v02c-baseline.json'),m=await json('dist/artifact-manifest.json');
 assert.deepEqual(Object.keys(b.sha256).filter(p=>b.sha256[p]!==m.sha256[p]).sort(),[...flowChangedPaths].sort());
 assert.deepEqual(Object.keys(m.sha256).filter(p=>!(p in b.sha256)).sort(),[...persistenceAddedPaths,...flowAddedPaths,...dailyTouchAddedPaths,...publicPartnershipAddedPaths].sort());
 const source=await read('dist/lab/main-tiplinks-round-v02b.mjs'),next=await read('dist/lab/main-tiplinks-round-v02c.mjs');
 assert.equal(next,persistenceController(source));const part=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
 assert.equal(part(next,'function startSwing','function shoot'),part(source,'function startSwing','function shoot'));
 assert.equal(part(next,'function animateShot','el(\'start\').onclick='),part(source,'function animateShot','el(\'start\').onclick='));
 assert.equal(part(next,'function initRenderer','async function start'),part(source,'function initRenderer','async function start'));
 const html=await read('dist/tiplinks-round/index.html'),old=await read('dist/tiplinks-daily-weather/index.html'),stage=s=>part(s,'<div id="stage"','<div class="round-actions">');
 assert.equal(stage(html),stage(old));assert.doesNotMatch(next,/publishActivity|indexedDB|sessionStorage|fetch\(/);
});
