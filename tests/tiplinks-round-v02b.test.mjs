import {dailyTouchAddedPaths} from '../scripts/tiplinks-daily-touch-v02e.mjs';
import {publicPartnershipAddedPaths} from '../scripts/public-partnership-preview.mjs';
import {flowAddedPaths} from '../scripts/tiplinks-player-flow-v02d.mjs';
import {persistenceAddedPaths} from '../scripts/tiplinks-round-v02c.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRoundExperience,relativeScore} from '../tiplinks-player/round-session.mjs';
import {roundPlan,FORMAT_IDS} from '../tiplinks-player/round-formats.mjs';
import {holes} from '../dist/tiplinks-player/scorecard.generated.mjs';
import {clusterData} from '../dist/tiplinks/cluster-v38.generated.mjs';
import {createLabCatalog} from '../dist/construction/provider-valentia.mjs';
import {scenario,identity} from '../weather/valentia.mjs';
import {roundAddedPaths,roundController} from '../scripts/tiplinks-round-v02b.mjs';
const day='2026-12-29',weather=scenario('calm',day),cat=await createLabCatalog(clusterData);
const read=p=>readFile(new URL('../'+p,import.meta.url),'utf8'),json=async p=>JSON.parse(await read(p));
const candidate=(h,w=weather)=>({slot:{localNumber:h.number,par:h.par,holeId:'H'+h.number,teeId:'standard',pinId:'centre'},weatherRecord:w});
function completed(h,strokes=h.par,penalties=0){return {complete:true,round:{complete:true,strokes,penalties},results:[{holeId:'H'+h.number,localNumber:h.number,par:h.par,strokes,penalties}]}}
test('every round admits exactly its own lineup, no skip, duplicate, repeat or spillover; correct totals including penalties',()=>{
 for(const id of FORMAT_IDS){
  const plan=roundPlan(id,day,holes),r=createRoundExperience(id,day,holes,weather,cat.list);
  assert.equal(r.state().completed,0);assert.equal(r.state().relative,0);assert.equal(r.state().total,0);
  for(const [i,h] of plan.holes.entries()){
   assert.equal(r.nextConfig().slug,'tiplinks-hole-'+h.number);assert.deepEqual(r.nextConfig().weatherRecord,weather);
   assert.throws(()=>r.recordCompletion(completed(h)),/verified/);
   assert.throws(()=>r.openedHole(candidate({...h,number:h.number+1})),/mismatch/);
   assert.throws(()=>r.openedHole(candidate(h,scenario('gale',day))),/mismatch/);
   r.openedHole(candidate(h));assert.throws(()=>r.openedHole(candidate(h)),/mismatch/);
   assert.throws(()=>r.recordCompletion({...completed(h),complete:false}),/verified/);
   assert.throws(()=>r.recordCompletion(completed({...h,number:h.number+1})),/verified/);
   const s=r.recordCompletion(completed(h,h.par+(i===0?1:0),i===0?1:0));
   assert.equal(s.completed,i+1);assert.equal(s.relative,1);assert.equal(s.penalties,1);assert.equal(s.total,s.playedPar+1);
   assert.equal(s.complete,i===plan.holes.length-1);
   assert.throws(()=>r.recordCompletion(completed(h)),/verified/);
  }
  assert.equal(r.nextConfig(),null);assert.equal(r.state().total,plan.par+1);assert.equal(r.state().rows.filter(x=>x.status==='complete').length,plan.holes.length);
  assert.equal(relativeScore(r.state().relative),'+1');
  // Play Again starts clean on the exact same date, lineup and immutable record.
  const replay=createRoundExperience(id,day,holes,r.weather,cat.list);assert.equal(replay.state().total,0);assert.deepEqual(replay.plan,plan);assert.deepEqual(replay.weather,weather);
 }
 assert.equal(relativeScore(0),'E');assert.equal(relativeScore(-2),'-2');
});
test('failed opening can retry exactly the pending hole; a different weather day and mismatched catalog fail closed',()=>{
 const r=createRoundExperience('3',day,holes,weather,cat.list),h=r.plan.holes[0];r.openedHole(candidate(h));r.cancelOpening();r.openedHole(candidate(h));r.recordCompletion(completed(h));
 const next=r.plan.holes[1];r.openedHole(candidate(next));r.cancelOpening();assert.equal(r.state().completed,1);assert.equal(r.nextConfig().slug,'tiplinks-hole-'+next.number);
 assert.throws(()=>createRoundExperience('3',day,holes,scenario('calm','2026-12-30'),cat.list),/Invalid/);
 assert.throws(()=>createRoundExperience('3',day,holes,weather,cat.list.slice(0,1)),/lineup/);
});
test('actual admitted Hole 6 engine hole-out and penalty are counted exactly once, weather identical at next Hole 7',async()=>{
 const r=createRoundExperience('3',day,holes,weather,cat.list),a=await cat.open(r.nextConfig());r.openedHole(a);
 const hit=(club,power,face=false)=>{
  const s=a.session.snapshot(),b=s.round.ball,p=face?a.slot.pinPosition:a.course.aimTarget(b);
  return a.session.play({holeId:s.holeId,club,power,heading:Math.atan2(p.z-b.z,p.x-b.x),position:0,shotType:'',releaseTick:s.round.windTick});
 };
 let s=hit('4 Hybrid',1);assert.equal(s.round.penalties,1);assert.equal(s.round.strokes,2);
 s=hit('6 Iron',1);assert.equal(s.round.strokes,3);s=hit('Putter',.1125,true);assert.equal(s.complete,true);
 const st=r.recordCompletion(s);assert.equal(st.total,4);assert.equal(st.relative,1);assert.equal(st.penalties,1);
 const b=await cat.open(r.nextConfig());assert.equal(b.slot.localNumber,7);assert.equal(b.weatherSha,a.weatherSha);assert.equal(a.weatherSha,await identity(weather));assert.equal(b.session.snapshot().round.strokes,0);
});
test('V0.2A asset seal: only round selector files change, old gameplay, physics, weather, landscape and contract bit-identical',async()=>{
 const b=await json('tests/fixtures/tiplinks-v02b-baseline.json'),m=await json('dist/artifact-manifest.json');
 assert.deepEqual(Object.keys(b.sha256).filter(p=>b.sha256[p]!==m.sha256[p]).sort(),['app/main.mjs','tiplinks-estate-vegetation/index.html','tiplinks-play/index.html','tiplinks-player/player-v02a.mjs','tiplinks-practice/index.html']);
 assert.deepEqual(Object.keys(m.sha256).filter(p=>!Object.hasOwn(b.sha256,p)).sort(),[...roundAddedPaths,...persistenceAddedPaths,...flowAddedPaths,...dailyTouchAddedPaths,...publicPartnershipAddedPaths].sort());
 const html=await read('dist/tiplinks-round/index.html'),old=await read('dist/tiplinks-daily-weather/index.html'),part=s=>s.slice(s.indexOf('<div id="stage"'),s.indexOf('<div class="round-actions">'));
 assert.equal(part(html),part(old));const base=await read('dist/lab/main-tiplinks-weather-player-v01.mjs'),controller=await read('dist/lab/main-tiplinks-round-v02b.mjs');assert.equal(controller,roundController(base));
 const portion=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
 assert.equal(portion(controller,'function startSwing','function animateShot'),portion(base,'function startSwing','function animateShot'));
 assert.equal(portion(controller,'function initRenderer','async function start'),portion(base,'function initRenderer','async function start'));
 assert.equal(portion(controller,' function frame(now)','el(\'start\').onclick='),portion(base,' function frame(now)','el(\'start\').onclick='));
 for(const p of ['lab/main-tiplinks-round-v02b.mjs','tiplinks-player/round-session.mjs','tiplinks-player/round-view.mjs'])assert.doesNotMatch(await read('dist/'+p),/localStorage|sessionStorage|indexedDB|publishActivity|serviceWorker/);
 assert.match(await read('dist/tiplinks-play/index.html'),/player-v02d\.mjs/);
 assert.match(html,/id="round-finished"/);assert.match(html,/Round results are not saved or posted/);assert.match(html,/id="technical" hidden/);
});
