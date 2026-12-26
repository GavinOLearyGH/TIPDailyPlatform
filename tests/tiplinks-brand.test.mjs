import {dailyTouchAddedPaths} from '../scripts/tiplinks-daily-touch-v02e.mjs';
import {publicPartnershipAddedPaths} from '../scripts/public-partnership-preview.mjs';
import {flowAddedPaths} from '../scripts/tiplinks-player-flow-v02d.mjs';
import {persistenceAddedPaths} from '../scripts/tiplinks-round-v02c.mjs';
import {roundAddedPaths} from '../scripts/tiplinks-round-v02b.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {validateRegistry,menuModel,destination} from '../vendor/tipcore-0.4.0/registry/registry.mjs';
import {registryForHost} from '../vendor/tipcore-0.4.0/registry/preview-routing.mjs';
import {ACTIVITY_VERSION} from '../vendor/tipcore-0.4.0/activity/status-v1.mjs';
import {COURSE_CONTRACT_VERSION} from '../vendor/tipcore-course/course/1.0.0/index.mjs';
import {journeyAddedPaths} from '../scripts/tiplinks-journey-v02a.mjs';
import {playerAddedPaths,brandController} from '../scripts/tiplinks-player-preview-v01.mjs';
const json=async p=>JSON.parse(await readFile(new URL('../'+p,import.meta.url),'utf8'));
const read=async p=>readFile(new URL('../'+p,import.meta.url),'utf8');
const registry=await json('vendor/tipcore-0.4.0/registry/products.json'),pins=await json('vendor/tipcore-0.4.0/pins.json');
test('pinned TIPCore 0.4.0, registry 2.0.0, contract and activity standard are independent',async()=>{
 assert.equal(pins.commit,'9585a2d2288be939eb9cf908695692afd55deae7');assert.equal(pins.version,'0.4.0');
 assert.equal(registry.schemaVersion,'2.0.0');assert.equal(registry.registryVersion,'2.0.0');assert.equal(pins.activityStatusVersion,'1.2.0');
 assert.equal(ACTIVITY_VERSION,'1.2.0');assert.equal(pins.courseDataContractVersion,COURSE_CONTRACT_VERSION);assert.equal(registry.designSystemVersion,'1.1.0');
 assert.deepEqual(validateRegistry(registry),[]);
 for(const [p,sha] of Object.entries(pins.blobSha1)){
  const b=await readFile(new URL('../vendor/tipcore-0.4.0/'+p,import.meta.url));assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,p);
 }
 const built=await import('../dist/vendor/tipcore-0.4.0/registry/products.generated.mjs');assert.deepEqual(built.registry,registry);
 const meta=await json('vendor/tipcore-course/pins.json');assert.equal((await json('release.json')).courseContract.commit,meta.commit);
});
test('four groups, nine launchers, exact registered TIPLinks route, explicit test projection',()=>{
 const projection=registryForHost(registry,'gavinolearygh.github.io'),model=menuModel(projection,'tiplinks','test');
 assert.deepEqual(model.groups.map(g=>[g.name,g.promise,g.products.map(p=>p.id)]),[
  ['TIPGolf','Play the Course',['tiplinks','tipdaily']],['TIPGames','Play the Game',['tipwars','tipdots','tippuzzle']],
  ['TIPStudio','Build the Bag',['tipstudio']],['TIPTraining','Build the Player',['tipcoach','tip7','tip9']]
 ]);
 const current=registry.products.find(p=>p.id==='tiplinks');assert.equal(current.productionUrl,null);
 assert.equal(destination(current,'test'),'https://gavinolearygh.github.io/TIPDailyPlatform/tiplinks-estate-vegetation/');
 assert.equal(model.groups[0].products[0].current,true);assert.equal(model.groups[0].products[0].href,null);
 assert.equal(model.groups[0].products[1].href,'https://gavinolearygh.github.io/TIPOS_V3.0/daily-challenge/');
 assert.equal(registry.products.find(p=>p.id==='tipdaily').status,'live');
 assert.equal(registryForHost(registry,'example.com'),registry);
 assert.ok(model.groups.flatMap(g=>g.products).filter(p=>p.href).every(p=>p.href.startsWith('https://gavinolearygh.github.io/')));
});
test('both branded shells retain the exact original game stage and generated gameplay logic',async()=>{
 const baseline=await json('tests/fixtures/tiplinks-brand-v01-baseline.json'),manifest=await json('dist/artifact-manifest.json');
 // Preserve every previously published asset including the full marketing/partner event graph,
 // not just the course packages. Exactly three public presentation files change.
 const changed=Object.keys(baseline.sha256).filter(p=>manifest.sha256[p]!==baseline.sha256[p]).sort();
 assert.deepEqual(changed,['app/main.mjs','tiplinks-daily-weather/index.html','tiplinks-estate-vegetation/index.html']);
 assert.deepEqual(Object.keys(manifest.sha256).filter(p=>!(p in baseline.sha256)).sort(),[...playerAddedPaths,...journeyAddedPaths,...roundAddedPaths,...persistenceAddedPaths,...flowAddedPaths,...dailyTouchAddedPaths,...publicPartnershipAddedPaths].sort());
 for(const daily of [false,true]){
  const route=daily?'tiplinks-daily-weather':'tiplinks-practice',html=await read('dist/'+route+'/index.html');
  const old=await read('dist/lab/main-'+(daily?'tiplinks-daily-weather':'tiplinks-estate-vegetation')+'.mjs'),branded=await read('dist/lab/main-tiplinks-'+(daily?'weather-player':'player')+'-v01.mjs');
  assert.equal(branded,brandController(old));
  const part=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
  assert.equal(part(old,'function startSwing','el(\'start\').onclick='),part(branded,'function startSwing','el(\'start\').onclick='));
  assert.equal(part(old,'function initRenderer','async function start'),part(branded,'function initRenderer','async function start'));
  const event=await read('dist/partner-event/play-v13.html');
  assert.equal(part(html,'<div id="stage"','<div class="round-actions">'),part(event,'<div id="stage"','<div class="round-actions">'));
  assert.match(html,/<title>TIPLinks/);assert.match(html,/data-tip-theme="heritage"/);assert.match(html,/noindex, nofollow/);
  if(daily)assert.match(html,/Developer resources/);else assert.doesNotMatch(html,/Developer resources/);assert.doesNotMatch(branded,/localStorage|sessionStorage|indexedDB|publishActivity|serviceWorker/);
 }
 assert.doesNotMatch(await read('dist/tiplinks-player/header.mjs'),/localStorage|sessionStorage|indexedDB|publishActivity/);
});
