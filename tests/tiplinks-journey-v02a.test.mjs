import {dailyTouchAddedPaths} from '../scripts/tiplinks-daily-touch-v02e.mjs';
import {publicPartnershipAddedPaths} from '../scripts/public-partnership-preview.mjs';
import {flowAddedPaths} from '../scripts/tiplinks-player-flow-v02d.mjs';
import {persistenceAddedPaths} from '../scripts/tiplinks-round-v02c.mjs';
import {roundAddedPaths} from '../scripts/tiplinks-round-v02b.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {roundPlan,courseDay,requestedFormat,practiceEntry,holeRange,FORMAT_IDS} from '../tiplinks-player/round-formats.mjs';
import {practiceController,journeyAddedPaths} from '../scripts/tiplinks-journey-v02a.mjs';
import {holes} from '../dist/tiplinks-player/scorecard.generated.mjs';
import {clusterData} from '../dist/tiplinks/cluster-v38.generated.mjs';
const json=async p=>JSON.parse(await readFile(new URL('../'+p,import.meta.url),'utf8'));
const read=async p=>readFile(new URL('../'+p,import.meta.url),'utf8');
test('exact approved scorecard and deterministic rotation; 1 all holes, 3 contiguous, both nines and all 18',()=>{
 assert.deepEqual(holes,clusterData.packages.map((p,i)=>({number:i+1,par:p.manifest.holes[0].par,yards:p.manifest.holes[0].tees.find(t=>t.teeId==='standard').yardage})));
 const one=new Set(),three=new Set();
 for(let n=0;n<36;n++){const day=courseDay(new Date(Date.UTC(2026,11,24+n)));const p1=roundPlan('1',day,holes),p3=roundPlan('3',day,holes);
  assert.equal(p1.holes.length,1);assert.deepEqual(p1,roundPlan('1',day,holes));one.add(p1.start);
  assert.equal(p3.holes.length,3);assert.deepEqual(p3.holes.map(h=>h.number),[p3.start,p3.start+1,p3.start+2]);three.add(p3.start);
 }
 assert.equal(one.size,18);assert.equal(three.size,16);
 const day='2026-12-24';assert.equal(roundPlan('9-front',day,holes).yards,3345);assert.equal(roundPlan('9-back',day,holes).yards,3365);
 assert.equal(roundPlan('9-back',day,holes).start,10);assert.equal(roundPlan('18',day,holes).par,72);assert.equal(roundPlan('18',day,holes).yards,6710);
 assert.equal(holeRange(roundPlan('3',day,holes)),'Holes 1–3');assert.throws(()=>roundPlan('9',day,holes));assert.throws(()=>roundPlan('1','2026-02-30',holes));
});
test('only explicit allowed presentation links; no arbitrary golf configuration or storage',()=>{
 for(const id of FORMAT_IDS)assert.equal(requestedFormat('?format='+id),id);
 assert.equal(requestedFormat('?format=2'),null);assert.equal(requestedFormat('?format=1&format=18'),null);
 for(const [value,expected] of [['?practice=back',{mode:'back',start:10}],['?hole=18',{mode:'choose',start:18}],['?hole=19',{mode:'choose',start:1}],['?practice=front&hole=12',{mode:'choose',start:1}],['?hole=2&hole=18',{mode:'choose',start:1}]])assert.deepEqual(practiceEntry(value),expected);
});
test('V0.1 published artifacts sealed except three presentation entry files, exact added inventory',async()=>{
 const baseline=await json('tests/fixtures/tiplinks-v02a-baseline.json'),m=await json('dist/artifact-manifest.json');
 assert.deepEqual(Object.keys(baseline.sha256).filter(p=>baseline.sha256[p]!==m.sha256[p]).sort(),['app/main.mjs','tiplinks-daily-weather/index.html','tiplinks-estate-vegetation/index.html']);
 assert.deepEqual(Object.keys(m.sha256).filter(p=>!Object.hasOwn(baseline.sha256,p)).sort(),[...journeyAddedPaths,...roundAddedPaths,...persistenceAddedPaths,...flowAddedPaths,...dailyTouchAddedPaths,...publicPartnershipAddedPaths].sort());
 const v01=await read('dist/lab/main-tiplinks-player-v01.mjs'),v02=await read('dist/lab/main-tiplinks-practice-v02a.mjs');assert.equal(v02,practiceController(v01));
 for(const f of ['tiplinks-player/round-formats.mjs','tiplinks-player/player-v02a.mjs','tiplinks-player/entry-v02a.mjs'])assert.doesNotMatch(await read('dist/'+f),/localStorage|sessionStorage|indexedDB|publishActivity|createRound|createSession/);
 const home=await read('dist/tiplinks-estate-vegetation/index.html');assert.match(home,/href="..\/tiplinks-play\/">Play TIPLinks/);assert.match(home,/href="..\/tiplinks-practice\/">/);assert.doesNotMatch(home,/href="..\/tiplinks-explore\/">/);assert.doesNotMatch(home,/id="stage"|id="holes"/);
 const stage=s=>s.slice(s.indexOf('<div id="stage"'),s.indexOf('<div class="round-actions">'));
 for(const route of ['tiplinks-practice','tiplinks-daily-weather'])assert.equal(stage(await read('dist/'+route+'/index.html')),stage(await read('dist/partner-event/play-v13.html')));
 assert.match(await read('dist/tiplinks-daily-weather/index.html'),/Round-specific completion and scoring are not yet available/);
});
