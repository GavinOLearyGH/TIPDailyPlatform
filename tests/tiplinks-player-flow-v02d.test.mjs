import {dailyTouchAddedPaths} from '../scripts/tiplinks-daily-touch-v02e.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {lockedRoundWeather,launchDayMatches,reviewRequested,roundLaunchHref} from '../tiplinks-player/locked-round-weather.mjs';
import {scenario,addDay} from '../weather/valentia.mjs';
import {publicPartnershipAddedPaths} from '../scripts/public-partnership-preview.mjs';
import {flowController,flowAddedPaths,flowChangedPaths} from '../scripts/tiplinks-player-flow-v02d.mjs';
const read=p=>readFile(new URL('../'+p,import.meta.url),'utf8');
const json=async p=>JSON.parse(await read(p));
const day='2026-12-29',prior=addDay(day,-1);
const lock={...scenario('atlantic',day),source:'Met Éireann',lockKind:'scheduled',fetchedAt:prior+'T22:00:00.000Z',modelCreatedAt:prior+'T21:45:00.000Z',warningsFetchedAt:prior+'T21:55:00.000Z'};
const reply=(data)=>({ok:true,status:200,json:async()=>data}),missing={ok:false,status:404};
test('homepage, selector and round use same validated immutable real lock, only same-day bootstrap permitted',async()=>{
 let calls=[];assert.deepEqual(await lockedRoundWeather(day,async url=>{calls.push(String(url));return reply(lock)}),lock);assert.equal(calls.length,1);
 const bootstrap={...lock,lockKind:'bootstrap',fetchedAt:day+'T01:00:00.000Z',modelCreatedAt:day+'T00:00:00.000Z',warningsFetchedAt:day+'T00:59:00.000Z'};
 assert.deepEqual(await lockedRoundWeather(day,async url=>String(url).endsWith('bootstrap.json')?reply(bootstrap):missing),bootstrap);
 assert.equal(await lockedRoundWeather(day,async()=>reply(scenario('calm',day))),null);
 assert.equal(await lockedRoundWeather('2026-12-30',async()=>reply(lock)),null);
 assert.equal(await lockedRoundWeather(day,async()=>missing),null);
 assert.equal(await lockedRoundWeather(day,async()=>{throw Error('offline')}),null);
});
test('direct launch date validation, duplicate query rejected and review must be explicit',()=>{
 assert.equal(roundLaunchHref('9-back',day),'../tiplinks-round/?format=9-back&day='+day);
 assert.equal(launchDayMatches('?day='+day,day),true);assert.equal(launchDayMatches('?day='+prior,day),false);assert.equal(launchDayMatches('?day='+day+'&day='+day,day),false);
 assert.equal(reviewRequested('?review=1'),true);assert.equal(reviewRequested('?review=1&review=1'),false);assert.equal(reviewRequested('?format=18'),false);
});
test('V0.2C published seal: only catalog and four player surfaces changed; course, engine, weather, journal and partner routes exact',async()=>{
 const baseline=await json('tests/fixtures/tiplinks-v02d-baseline.json'),m=await json('dist/artifact-manifest.json');
 assert.deepEqual(Object.keys(baseline.sha256).filter(p=>baseline.sha256[p]!==m.sha256[p]).sort(),[...flowChangedPaths].sort());
 assert.deepEqual(Object.keys(m.sha256).filter(p=>!Object.hasOwn(baseline.sha256,p)).sort(),[...flowAddedPaths,...dailyTouchAddedPaths,...publicPartnershipAddedPaths].sort());
 const old=await read('dist/lab/main-tiplinks-round-v02c.mjs'),next=await read('dist/lab/main-tiplinks-round-v02d.mjs');
 assert.equal(next,flowController(old));
 const part=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
 assert.equal(part(next,'function startSwing',"el('start').onclick="),part(old,'function startSwing',"el('start').onclick="));
 assert.equal(part(next,'function initRenderer','async function start'),part(old,'function initRenderer','async function start'));
 for(const p of ['tiplinks-estate-vegetation','tiplinks-play','tiplinks-practice','tiplinks-round']){
  const html=await read('dist/'+p+'/index.html');assert.doesNotMatch(html,/Developer resources|href="..\/tiplinks-explore\/"/);
 }
 const catalog=await read('dist/app/main.mjs');for(const s of ['tiplinks-explore/index.html','tiplinks-daily-weather/index.html','tiplinks-round/?format=18&review=1','tiplinks-practice/?developer=1','course-development/index.html','marketing-partnerships/index.html'])assert.ok(catalog.includes(s),s);
});
