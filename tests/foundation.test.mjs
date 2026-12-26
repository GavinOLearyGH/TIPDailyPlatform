import {publicPartnershipAddedPaths} from '../scripts/public-partnership-preview.mjs';
import {dailyTouchAddedPaths} from '../scripts/tiplinks-daily-touch-v02e.mjs';
import {flowAddedPaths} from '../scripts/tiplinks-player-flow-v02d.mjs';
import {roundAddedPaths} from '../scripts/tiplinks-round-v02b.mjs';
import {persistenceAddedPaths} from '../scripts/tiplinks-round-v02c.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile, readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {createPreviewServer} from '../scripts/preview.mjs';
import {validateRegistry} from '../vendor/tipcore/registry/registry.mjs';
import {playerAddedPaths} from '../scripts/tiplinks-player-preview-v01.mjs';
import {journeyAddedPaths} from '../scripts/tiplinks-journey-v02a.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const read=path=>readFile(join(root,path));
const json=async path=>JSON.parse(await read(path));
const release=await json('release.json');
const pins=await json('vendor/tipcore/pins.json');
const engine=await json('engine/baseline.json');
const registry=await json('vendor/tipcore/registry/products.json');
test('release is explicitly preview-only and only approved lab gameplay and foundation capabilities are enabled',()=>{
 assert.equal(release.productId,'tipdaily');
 assert.equal(release.displayVersion,'V0.2B.6');
 assert.equal(release.environment,'preview');
 assert.equal(release.previewPath,'/TIPDailyPlatform/');
 assert.equal(release.productionApproval,null);
 assert.equal(release.activityStatusIntegration,false);
 assert.ok(Object.entries(release.capabilities).every(([k,v])=>v===['courseSelection','syntheticInMemoryRecords','mockAccess','gameplay','labPractice'].includes(k)));
 assert.equal(release.courseContract.status,'adopted');assert.equal(release.courseContract.version,'1.0.0');
});
test('reference engine is pinned exactly, not claimed integrated or live',()=>{
 assert.equal(engine.commit,'b19a34243c050cda1acfbd1901477c6a7e0c462e');
 assert.equal(engine.release,'0.3.0-8fab16d21f');
 assert.equal(engine.sourceStatus,'reference-only');
 assert.equal(engine.repository,release.engineReference.repository);
 assert.equal(engine.commit,release.engineReference.commit);
 assert.equal(engine.release,release.engineReference.build);
 assert.equal(engine.runtimeIntegrated,false);
 assert.equal(release.engineReference.runtimeIntegrated,false);
 assert.equal(engine.coreTreeSha,'e9e593c159c55d86dbdf2cfeecd56be82cdb0fb4');
 assert.equal(engine.coreInventory.length,29);
 assert.equal(new Set(engine.coreInventory.map(x=>x.path)).size,29);
 for(const item of engine.coreInventory){assert.match(item.path,/^core\/[a-z-]+\.mjs$/);assert.match(item.gitBlobSha,/^[a-f0-9]{40}$/);assert.ok(item.size>0);}
});
test('all vendored TIPCore files retain their pinned exact Git blob bytes',async()=>{
 assert.equal(pins.version,'0.1.7');
 assert.equal(pins.commit,'a9bf9f079b0ac10750f649145c5f4a84d80c99d4');
 assert.equal(pins.commit,release.pinnedCoreCommit);
 assert.equal((await json('vendor/tipcore/package.json')).version,pins.version);
 for(const [p,sha] of Object.entries(pins.blobSha1)){
  const b=await read('vendor/tipcore/'+p);
  assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,p);
 }
});
test('registry retains seven approved products; platform does not override routes',()=>{
 assert.deepEqual(validateRegistry(registry),[]);
 assert.deepEqual(registry.menuProductIds,['tipdaily','tipwars','tipdots','tipstudio','tipcoach','tip7','tip9']);
 const daily=registry.products.find(p=>p.id==='tipdaily');
 assert.equal(daily.productionUrl,'https://www.theirishpar.com/DailyChallenge/');
 assert.equal(daily.previewUrl,'https://gavinolearygh.github.io/TIPOS_V3.0/daily-challenge/');
 assert.equal(registry.designSystemVersion,release.designSystemVersion);
 assert.equal(registry.registryVersion,release.registryVersion);
});
test('artifact contains only expected static preview files (only pinned engine, approved public data and TIPLinks Daily Touch slice)',async()=>{
 const manifest=await json('dist/artifact-manifest.json');
 const expected=[
  ...playerAddedPaths,...journeyAddedPaths,...roundAddedPaths,...persistenceAddedPaths,...flowAddedPaths,...dailyTouchAddedPaths,...publicPartnershipAddedPaths,
  // Approved existing partnership-toolkit inventory (previous release).
  'commercial-partnership/commercial-model.mjs','commercial-partnership/commercial.css','commercial-partnership/commercial.mjs','commercial-partnership/index.html','course-partnership/course-partnership.css','course-partnership/course-partnership.mjs','course-partnership/index.html','course-partnership/partnership-model.mjs','lab/main-tiplinks-partner-event-v13.mjs','lab/main-tiplinks-partner-event.mjs','marketing-partnerships/evidence-2026-12-22.json','marketing-partnerships/index.html','marketing-partnerships/marketing.css','marketing-partnerships/marketing.mjs','partner-event/configure-v14.mjs','partner-event/configure.css','partner-event/configure.html','partner-event/configure.mjs','partner-event/delivery-model.mjs','partner-event/event-config.mjs','partner-event/event-model-v13.mjs','partner-event/event-model.mjs','partner-event/event-qr.png','partner-event/event-store-v13.mjs','partner-event/event-store.mjs','partner-event/event-v13.mjs','partner-event/event.css','partner-event/event.mjs','partner-event/index.html','partner-event/organiser-link.mjs','partner-event/organiser.css','partner-event/organiser.html','partner-event/organiser.mjs','partner-event/play-v13.html','partner-event/play.html','partner-event/preview.html','partner-event/qr-code.mjs','partner-event/qr-LICENSE.txt','partnership-showcase/assets/estate.jpg','partnership-showcase/assets/green.jpg','partnership-showcase/assets/tee.jpg','partnership-showcase/index.html','partnership-showcase/showcase.css','partnership-showcase/showcase.mjs',
  'weather/valentia.mjs','weather/preview.mjs','weather/bootstrap.json','weather/weather.css','construction/provider-valentia.mjs','lab/main-tiplinks-daily-weather.mjs','tiplinks-daily-weather/index.html',
  'course-development/index.html','course-development/guide.css','course-development/guide.mjs',
  ...['back-nine-fairway-cluster-v10','cluster-v36.generated',...Array.from({length:9},(_,i)=>'back-nine-h'+(i+10)+'-phase-a.generated')].map(n=>'tiplinks/'+n+'.mjs'),'lab/main-tiplinks-back-nine.mjs','tiplinks-back-nine/index.html',...['index.html','model.mjs','main.mjs','plan.mjs','viewer.mjs','review.css'].map(n=>'estate-back-nine/'+n),
  ...['back-nine-green-cluster-v10','cluster-v37.generated',...Array.from({length:9},(_,i)=>'back-nine-h'+(i+10)+'-phase-b.generated')].map(n=>'tiplinks/'+n+'.mjs'),'lab/main-tiplinks-back-nine-greens.mjs','tiplinks-back-nine-greens/index.html',...['index.html','model.mjs','main.mjs','plan.mjs','viewer.mjs','review.css'].map(n=>'estate-back-nine-greens/'+n),
  ...['back-nine-bunker-cluster-v10','cluster-v38.generated',...Array.from({length:9},(_,i)=>'back-nine-h'+(i+10)+'-phase-c.generated')].map(n=>'tiplinks/'+n+'.mjs'),'lab/main-tiplinks-back-nine-bunkers.mjs','tiplinks-back-nine-bunkers/index.html',...['index.html','model.mjs','main.mjs','plan.mjs','viewer.mjs','review.css'].map(n=>'estate-back-nine-bunkers/'+n),
  ...['estate-vegetation-v10','estate-vegetation-world-v10','estate-vegetation-coast-v10','estate-vegetation-cluster-v10'].map(n=>'tiplinks/'+n+'.mjs'),'lab/main-tiplinks-estate-vegetation.mjs','tiplinks-estate-vegetation/index.html',...['index.html','model.mjs','main.mjs','plan.mjs','viewer.mjs','review.css'].map(n=>'estate-vegetation/'+n),
 ...['homeward-ridge-v01','homeward-ridge-cluster-v01','homeward-ridge-h18-g1.generated','cluster-v35.generated'].map(n=>'tiplinks/'+n+'.mjs'),'lab/main-tiplinks-hole18.mjs','tiplinks-hole18/index.html',...['index.html','model.mjs','main.mjs','plan.mjs','viewer.mjs','review.css'].map(n=>'estate-h18/'+n),
  ...['rising-diagonal-v01','rising-diagonal-cluster-v01','rising-diagonal-h17-g1.generated','cluster-v34.generated'].map(n=>'tiplinks/'+n+'.mjs'),'lab/main-tiplinks-hole17.mjs','tiplinks-hole17/index.html',...['index.html','model.mjs','main.mjs','plan.mjs','viewer.mjs','review.css'].map(n=>'estate-h17/'+n),
  ...['saddle-v01','saddle-cluster-v01','saddle-h16-g1.generated','cluster-v33.generated'].map(n=>'tiplinks/'+n+'.mjs'),'lab/main-tiplinks-hole16.mjs','tiplinks-hole16/index.html',...['index.html','model.mjs','main.mjs','plan.mjs','viewer.mjs','review.css'].map(n=>'estate-h16/'+n),
  ...['routing-v09','long-dunes-v02','cross-dune-v01','cross-dune-cluster-v01','long-dunes-h14-g2.generated','cross-dune-h15-g1.generated','cluster-v32.generated'].map(n=>'tiplinks/'+n+'.mjs'),'lab/main-tiplinks-hole15.mjs','tiplinks-hole15/index.html',...['index.html','model.mjs','main.mjs','plan.mjs','viewer.mjs','review.css'].map(n=>'estate-h15/'+n),
  ...['long-dunes-v01','long-dunes-cluster-v01','long-dunes-h14-g1.generated','cluster-v31.generated'].map(n=>'tiplinks/'+n+'.mjs'),'lab/main-tiplinks-hole14.mjs','tiplinks-hole14/index.html',...['index.html','model.mjs','main.mjs','plan.mjs','viewer.mjs','review.css'].map(n=>'estate-h14/'+n),
  ...['dune-traverse-v01','dune-traverse-cluster-v01','dune-traverse-h13-g1.generated','cluster-v30.generated'].map(n=>'tiplinks/'+n+'.mjs'),'lab/main-tiplinks-hole13.mjs','tiplinks-hole13/index.html',...['index.html','model.mjs','main.mjs','plan.mjs','viewer.mjs','review.css'].map(n=>'estate-h13/'+n),
  ...['return-atlantic-v02','atlantic-shelf-v02','southern-pot-carving-v01','southern-headland-v01','southern-headland-cluster-v01','southern-headland-h10-g2.generated','southern-headland-h11-g2.generated','southern-headland-h12-g2.generated','cluster-v29.generated'].map(n=>'tiplinks/'+n+'.mjs'),'lab/main-tiplinks-hole12.mjs','tiplinks-hole12/index.html',...['index.html','model.mjs','main.mjs','plan.mjs','viewer.mjs','review.css'].map(n=>'estate-h12/'+n),
  ...['index.html','model.mjs','main.mjs','plan.mjs','viewer.mjs','review.css'].map(n=>'estate-v06/'+n),'tiplinks/routing-v06.mjs','tiplinks/routing-v06-study.mjs',
  ...['index.html','model.mjs','main.mjs','plan.mjs','viewer.mjs','review.css'].map(n=>'estate-v07/'+n),'tiplinks/southern-ridge-v07.mjs','tiplinks/routing-v07.mjs','tiplinks/routing-v07-study.mjs',
  'tiplinks/atlantic-shelf-v01.mjs','tiplinks/atlantic-shelf-cluster-v01.mjs','tiplinks/routing-v08.mjs','tiplinks/atlantic-shelf-hole11-g1.generated.mjs','tiplinks/cluster-v28.generated.mjs','lab/main-tiplinks-hole11.mjs','tiplinks-hole11/index.html',...['index.html','model.mjs','main.mjs','plan.mjs','viewer.mjs','review.css'].map(n=>'estate-h11/'+n),
  'tiplinks/return-atlantic-v01.mjs','tiplinks/return-atlantic-cluster-v01.mjs','tiplinks/return-atlantic-g1.generated.mjs','tiplinks/cluster-v27.generated.mjs','lab/main-tiplinks-hole10.mjs','tiplinks-hole10/index.html',...['index.html','model.mjs','main.mjs','plan.mjs','viewer.mjs','review.css'].map(n=>'estate-h10/'+n),
  ...Array.from({length:9},(_,i)=>'tiplinks/bunker-hole-'+(i+1)+'-g1.generated.mjs'),'tiplinks/cluster-v23.generated.mjs','tiplinks/bunker-architecture-v10.mjs','tiplinks/bunker-architecture-cluster-v10.mjs','lab/main-tiplinks-bunkers.mjs','tiplinks-bunkers/index.html',
  ...['index.html','main.mjs','model.mjs','plan.mjs','viewer.mjs','review.css','proposed.generated.mjs'].map(n=>'estate-bunkers/'+n),
  'tiplinks/summit-bunker-g2.generated.mjs','tiplinks/headland-tee-g1.generated.mjs','tiplinks/cluster-v24.generated.mjs','tiplinks/headland-architecture-v01.mjs','tiplinks/headland-architecture-cluster-v01.mjs','tiplinks/headland-world-v01.mjs','tiplinks/headland-terrain-v01.mjs','lab/main-tiplinks-headland.mjs','tiplinks-headland/index.html',
  ...['index.html','main.mjs','model.mjs','plan.mjs','viewer.mjs','review.css','proposed.generated.mjs'].map(n=>'estate-headland/'+n),
  'tiplinks/headland-tee-g2.generated.mjs','tiplinks/cluster-v24-1.generated.mjs','tiplinks/headland-architecture-v11.mjs','tiplinks/headland-architecture-cluster-v11.mjs','lab/main-tiplinks-headland-v11.mjs','tiplinks-headland-v11/index.html',
  ...['index.html','main.mjs','model.mjs','plan.mjs','viewer.mjs','review.css','proposed.generated.mjs'].map(n=>'estate-headland-v11/'+n),
  ...['estate-expansion-v05','estate-expansion-world-v05','estate-expansion-cluster-v05','estate-expansion-coast-v05','routing-v05','routing-v05-study'].map(n=>'tiplinks/'+n+'.mjs'),'lab/main-tiplinks-estate-v05.mjs','tiplinks-estate-v05/index.html',
  ...['index.html','main.mjs','model.mjs','plan.mjs','viewer.mjs','review.css'].map(n=>'estate-v05/'+n),
  'tiplinks/atlantic-ridge-terrain-v10.mjs','tiplinks/atlantic-ridge-world-v10.mjs','tiplinks/atlantic-ridge-cluster-v10.mjs','lab/main-tiplinks-ridge.mjs','tiplinks-ridge/index.html',
  ...['index.html','main.mjs','model.mjs','plan.mjs','viewer.mjs','review.css','proposed.generated.mjs'].map(n=>'estate-ridge/'+n),
  'lab/review-progression.mjs','lab/main-tiplinks-review.mjs','tiplinks-review/index.html',
  ...['index.html','main.mjs','model.mjs','plan.mjs','viewer.mjs','review.css','proposed.generated.mjs'].map(n=>'estate/'+n),
  ...['dune-passage-g2','falling-fairway-g2','saddle-g2','cluster-v19'].map(n=>'tiplinks/'+n+'.generated.mjs'),
  'tiplinks/coastal-corridor.mjs','tiplinks/coastal-corridor-cluster.mjs','lab/main-tiplinks-cluster-v19.mjs',
  ...['dune-passage-g1','falling-fairway-g1','saddle-g1','cluster-v18'].map(n=>'tiplinks/'+n+'.generated.mjs'),
  'tiplinks/front-nine.mjs','tiplinks/front-nine-cluster.mjs','lab/main-tiplinks-cluster-v18.mjs',
  ...['opening-g9','ascent-g10','descent-g8','long-climb-g6','atlantic-window-g6','cluster-v17'].map(n=>'tiplinks/'+n+'.generated.mjs'),
  ...['architectural-standard-v14','architectural-standard-cluster-v14'].map(n=>'tiplinks/'+n+'.mjs'),'lab/main-tiplinks-cluster-v17.mjs',
  ...['summit-g9','cluster-v16'].map(n=>'tiplinks/'+n+'.generated.mjs'),
  ...['architectural-integration-v13','architectural-integration-cluster-v13'].map(n=>'tiplinks/'+n+'.mjs'),'lab/main-tiplinks-cluster-v16.mjs',
  ...['summit-g8','cluster-v15'].map(n=>'tiplinks/'+n+'.generated.mjs'),
  ...['architectural-integration-v12','architectural-integration-cluster-v12'].map(n=>'tiplinks/'+n+'.mjs'),'lab/main-tiplinks-cluster-v15.mjs',
  ...['opening-g8','ascent-g9','summit-g7','descent-g7','long-climb-g5','atlantic-window-g5','cluster-v14'].map(n=>'tiplinks/'+n+'.generated.mjs'),
  ...['architectural-integration-v11','architectural-integration-cluster-v11'].map(n=>'tiplinks/'+n+'.mjs'),'lab/main-tiplinks-cluster-v14.mjs',
  ...['opening-g7','ascent-g8','summit-g6','descent-g6','long-climb-g4','atlantic-window-g4','cluster-v13'].map(n=>'tiplinks/'+n+'.generated.mjs'),
  ...['fairway-coastal-v2','fairway-coastal-cluster-v2','fairway-coastal-vista-v2'].map(n=>'tiplinks/'+n+'.mjs'),'gameplay/green-guidance-v1.mjs','lab/main-tiplinks-cluster-v13.mjs',
  ...['tiplinks/ascent-g7.generated.mjs','tiplinks/cluster-v11.generated.mjs','tiplinks/landform-character-v2.mjs','tiplinks/landform-character-paint-v2.mjs','tiplinks/landform-character-cluster-v2.mjs','lab/main-tiplinks-cluster-v11.mjs'],
  ...['opening-g6','summit-g5','descent-g5','long-climb-g3','atlantic-window-g3','cluster-v12'].map(n=>'tiplinks/'+n+'.generated.mjs'),
  ...['opening-six-landforms','opening-six-landforms-paint','opening-six-landforms-cluster'].map(n=>'tiplinks/'+n+'-v1.mjs'),'lab/main-tiplinks-cluster-v12.mjs',
  ...['tiplinks/ascent-g6.generated.mjs','tiplinks/cluster-v10.generated.mjs','tiplinks/landscape-integration-v1.mjs','tiplinks/landscape-integration-paint-v1.mjs','tiplinks/landscape-integration-cluster-v1.mjs','lab/main-tiplinks-cluster-v10.mjs'],
  ...['tiplinks/index.html','tiplinks/opening.mjs','tiplinks/landscape.mjs','tiplinks/data.generated.mjs','tiplinks/data-g2.generated.mjs','tiplinks/opening-g2.mjs','lab/main-tiplinks-g2.mjs','lab/main-tiplinks-cluster-v4.mjs','tiplinks/ascent.mjs','tiplinks/ascent-g2.mjs','tiplinks/cluster.mjs','tiplinks/cluster-v4.mjs','tiplinks/cluster-v4.generated.mjs','tiplinks/ascent-g2.generated.mjs','tiplinks/plan-v2.mjs','lab/lab-tiplinks-v2.css','tiplinks/summit.mjs','tiplinks/summit-g1.mjs','tiplinks/summit-g1.generated.mjs','tiplinks/flag-identity.mjs','tiplinks/flag-identity-v1.mjs','tiplinks/descent.mjs','tiplinks/descent-g1.mjs','tiplinks/descent-g1.generated.mjs'],
  ...['tiplinks/opening-g5.generated.mjs','tiplinks/ascent-g5.generated.mjs','tiplinks/summit-g4.generated.mjs','tiplinks/descent-g4.generated.mjs','tiplinks/long-climb-g2.generated.mjs','tiplinks/atlantic-window-g2.generated.mjs','tiplinks/cluster-v9.generated.mjs','tiplinks/green-complex-v2.mjs','tiplinks/green-complex-paint-v2.mjs','tiplinks/green-complex-cluster-v2.mjs','lab/main-tiplinks-cluster-v9.mjs'],
  ...['tiplinks/atlantic-window-g1.generated.mjs','tiplinks/atlantic-window-g1.mjs','tiplinks/cluster-v8.generated.mjs','tiplinks/coastal-landscape-v2.mjs','tiplinks/atlantic-cluster-v2.mjs','lab/main-tiplinks-cluster-v8-1.mjs'],
  ...['tiplinks/long-climb-g1.generated.mjs','tiplinks/long-climb-g1.mjs','tiplinks/cluster-v7.generated.mjs','tiplinks/cluster-world-v1.mjs','tiplinks/long-climb-cluster-v1.mjs','lab/main-tiplinks-cluster-v7.mjs'],
  ...['tiplinks/green-architecture-v1.mjs','tiplinks/cluster-v6.generated.mjs','tiplinks/opening-g4.generated.mjs','tiplinks/ascent-g4.generated.mjs','tiplinks/summit-g3.generated.mjs','tiplinks/descent-g3.generated.mjs','lab/main-tiplinks-cluster-v6.mjs'],
  ...['tiplinks/cluster-v5-base.mjs','tiplinks/ground-game-v1.mjs','tiplinks/ground-game-paint-v1.mjs','tiplinks/cluster-v5.generated.mjs','tiplinks/opening-g3.generated.mjs','tiplinks/ascent-g3.generated.mjs','tiplinks/summit-g2.generated.mjs','tiplinks/descent-g2.generated.mjs','lab/main-tiplinks-cluster-v5.mjs'],
  ...['connected/index.html','connected/world.mjs','connected/data.generated.mjs'],
  ...['index.html','terrain.css','model.mjs','plan.mjs','viewer.mjs','main.mjs'].map(n=>'terrain/'+n),
  ...['index.html','main.mjs','model.mjs','plan.mjs','viewer.mjs','study.mjs','height-v04.png'].map(n=>'atlantic/'+n),
  ...['atlantic-head-g1','atlantic-shelf-g1','atlantic-bay-g1','atlantic-inlet-g1','cluster-v20'].map(n=>'tiplinks/'+n+'.generated.mjs'),
  ...['atlantic-v04-terrain','atlantic-holes-v04','atlantic-world-v04','atlantic-coast-v04','atlantic-cluster-v04'].map(n=>'tiplinks/'+n+'.mjs'),'lab/main-tiplinks-cluster-v20.mjs','tiplinks-atlantic/index.html',
  ...['atlantic-head-g2','atlantic-shelf-g2','atlantic-bay-g2','atlantic-inlet-g2','cluster-v21'].map(n=>'tiplinks/'+n+'.generated.mjs'),
  ...['atlantic-architecture-v01','atlantic-architecture-cluster-v01'].map(n=>'tiplinks/'+n+'.mjs'),'lab/main-tiplinks-cluster-v21.mjs','tiplinks-atlantic-architecture/index.html',
  'app/public-fixtures.generated.mjs','courses/catalog.mjs','storage/simulated-store.mjs','access/mock.mjs',
  ...['index','canonical','schema','clock','package','context','scope','access-policy'].map(n=>'vendor/tipcore-course/course/1.0.0/'+n+'.mjs'),
  '.nojekyll','index.html','404.html','release.json','app/main.mjs','app/preview.css','app/release.generated.mjs',
  'vendor/tipcore/registry/products.generated.mjs','vendor/tipcore/registry/registry.mjs',
  'vendor/tipcore/components/app-header/tip-shell-v1.1.css','vendor/tipcore/components/product-menu/product-menu.mjs',
  'vendor/tipcore/components/product-menu/menu.css','vendor/tipcore/design/tokens.css',
  'vendor/tipcore/design/reference-components.css','vendor/tipcore/design/focus.css',
  'vendor/tipcore/assets/identity/favicon.ico','vendor/tipcore/assets/identity/favicon-32.png',
  'vendor/tipcore/assets/identity/apple-touch-icon.png'
 ,...['lab/index.html','lab/lab.css','lab/main.mjs','lab/data.generated.mjs','construction/geometry.mjs','construction/provider.mjs','gameplay/swing.mjs','gameplay/reads.mjs','gameplay/cameras.mjs'],...Object.keys((await json('engine/releases/0.1.0/manifest.json')).files).map(n=>'engine/releases/0.1.0/'+n)
 ].sort();
 assert.deepEqual(Object.keys(manifest.sha256).sort(),expected);
 const actual=(await readdir(join(root,'dist'),{recursive:true,withFileTypes:true})).filter(e=>e.isFile())
  .map(e=>join(e.parentPath??e.path,e.name).slice(join(root,'dist').length+1)).sort();
 assert.deepEqual(actual,[...expected,'artifact-manifest.json'].sort());
 for(const [p,hash] of Object.entries(manifest.sha256))assert.equal(createHash('sha256').update(await read('dist/'+p)).digest('hex'),hash,p);
 assert.deepEqual(await json('dist/release.json'),release);
 assert.equal(manifest.sha256['tiplinks/data-g2.generated.mjs'],manifest.sha256['tiplinks/data.generated.mjs']);
 assert.equal(manifest.sha256['tiplinks/opening-g2.mjs'],manifest.sha256['tiplinks/opening.mjs']);
 assert.equal(manifest.sha256['lab/main-tiplinks-g2.mjs'],manifest.sha256['lab/main-tiplinks-cluster-v4.mjs']);
 assert.equal(manifest.sha256['lab/main-tiplinks-cluster-v9.mjs'],manifest.sha256['lab/main.mjs']);
 const {clusterData:earlier}=await import('../dist/tiplinks/cluster-v6.generated.mjs');
 const {clusterData:current}=await import('../dist/tiplinks/cluster-v7.generated.mjs');
 assert.deepEqual(current.packages.slice(0,4),earlier.packages);assert.deepEqual(current.artifacts.slice(0,4),earlier.artifacts);
 assert.equal(current.packages.length,5);
 const {clusterData:next}=await import('../dist/tiplinks/cluster-v8.generated.mjs');
 assert.deepEqual(next.packages.slice(0,5),current.packages);assert.deepEqual(next.artifacts.slice(0,5),current.artifacts);assert.equal(next.packages.length,6);
 const {clusterData:latest}=await import('../dist/tiplinks/cluster-v9.generated.mjs');
 assert.equal(latest.packages.length,6);
 const {clusterData:integrated}=await import('../dist/tiplinks/cluster-v10.generated.mjs');
 const {clusterData:character}=await import('../dist/tiplinks/cluster-v11.generated.mjs');
 const {clusterData:six}=await import('../dist/tiplinks/cluster-v12.generated.mjs');
 const {clusterData:fairway}=await import('../dist/tiplinks/cluster-v13.generated.mjs');
 const {clusterData:integration}=await import('../dist/tiplinks/cluster-v14.generated.mjs');
 const {clusterData:preservation}=await import('../dist/tiplinks/cluster-v15.generated.mjs');
 const {clusterData:seam}=await import('../dist/tiplinks/cluster-v16.generated.mjs');
 const {clusterData:standard}=await import('../dist/tiplinks/cluster-v17.generated.mjs');
 const {clusterData:front}=await import('../dist/tiplinks/cluster-v18.generated.mjs');
 const {clusterData:coastal}=await import('../dist/tiplinks/cluster-v19.generated.mjs');
 const {clusterData:atlantic}=await import('../dist/tiplinks/cluster-v20.generated.mjs');
 const {clusterData:architecture}=await import('../dist/tiplinks/cluster-v21.generated.mjs');
 assert.deepEqual(architecture.admitted,manifest.tipLinksAtlanticArchitectureAdmission);for(const k of ['packages','artifacts','admitted'])assert.deepEqual(architecture[k].slice(0,5),atlantic[k].slice(0,5));
 assert.deepEqual(atlantic.admitted,manifest.tipLinksAtlanticAdmission);assert.equal(atlantic.packages.length,9);for(const k of ['packages','artifacts','admitted'])assert.deepEqual(atlantic[k].slice(0,5),coastal[k].slice(0,5));
 assert.deepEqual(coastal.admitted,manifest.tipLinksAdmission);assert.equal(coastal.packages.length,9);
 for(const k of ['packages','artifacts','admitted'])assert.deepEqual(coastal[k].slice(0,6),standard[k]);assert.equal(front.packages.length,9);assert.equal(standard.packages.length,6);
 for(const k of ['packages','artifacts','admitted'])assert.deepEqual(front[k].slice(0,6),standard[k]);
 assert.equal(seam.packages.length,6);assert.equal(preservation.packages.length,6);assert.equal(integration.packages.length,6);assert.equal(fairway.packages.length,6);assert.equal(six.packages.length,6);assert.equal(character.packages.length,6);
 assert.deepEqual(six.packages[1],character.packages[1]);assert.deepEqual(six.artifacts[1],character.artifacts[1]);
 const sixSource=await import('../dist/tiplinks/opening-six-landforms-v1.mjs');
 for(let i=0;i<6;i++)if(i!==1)assert.notEqual(six.packages[i].manifestSha256,character.packages[i].manifestSha256);
 for(let i=0;i<6;i++)if(i!==1){assert.deepEqual(character.packages[i],integrated.packages[i]);assert.deepEqual(character.artifacts[i],integrated.artifacts[i]);}else assert.notEqual(character.packages[i].manifestSha256,integrated.packages[i].manifestSha256);assert.equal(integrated.packages.length,6);
 for(let i=0;i<6;i++){if(i!==1){assert.deepEqual(integrated.packages[i],latest.packages[i]);assert.deepEqual(integrated.artifacts[i],latest.artifacts[i]);assert.deepEqual(integrated.admitted[i],latest.admitted[i]);}else assert.notEqual(integrated.packages[i].manifestSha256,latest.packages[i].manifestSha256);}
 const integratedSource=await import('../dist/tiplinks/landscape-integration-v1.mjs');
 const complex=await import('../dist/tiplinks/green-complex-v2.mjs');
 for(const [i,p] of latest.packages.entries()){assert.notEqual(p.manifestSha256,next.packages[i].manifestSha256);assert.deepEqual(p.manifest.holes[0].tees,next.packages[i].manifest.holes[0].tees);}
 const sixth=await import('../dist/tiplinks/atlantic-window-g1.mjs');
 const {sources,geometryFor}=await import('../dist/tiplinks/long-climb-g1.mjs');
 const {canonicalJSON}=await import('../vendor/tipcore-course/course/1.0.0/index.mjs');
 const characterSource=await import('../dist/tiplinks/landform-character-v2.mjs');
 for(const [i,src] of sixSource.sources.entries())assert.equal(six.artifacts[i][1],canonicalJSON(sixSource.geometryFor(src)));
 const fairwaySource=await import('../dist/tiplinks/fairway-coastal-v2.mjs');
 for(const [i,src] of fairwaySource.sources.entries()){assert.equal(fairway.artifacts[i][1],canonicalJSON(fairwaySource.geometryFor(src)));assert.deepEqual(fairway.packages[i].manifest.holes[0].pins,six.packages[i].manifest.holes[0].pins);}
 const standardSource=await import('../dist/tiplinks/architectural-standard-v14.mjs');
 for(const [i,src] of standardSource.sources.entries()){
  assert.equal(standard.artifacts[i][1],canonicalJSON(standardSource.geometryFor(src)));
  assert.deepEqual(standard.packages[i].manifest.holes[0].tees,seam.packages[i].manifest.holes[0].tees);
  assert.deepEqual(standard.packages[i].manifest.holes[0].pins,seam.packages[i].manifest.holes[0].pins);
  if(i===2){assert.deepEqual(standard.packages[i],seam.packages[i]);assert.deepEqual(standard.artifacts[i],seam.artifacts[i]);assert.deepEqual(standard.admitted[i],seam.admitted[i]);}
  else assert.notEqual(standard.packages[i].manifestSha256,seam.packages[i].manifestSha256);
 }
 const seamSource=await import('../dist/tiplinks/architectural-integration-v13.mjs');
 for(const [i,src] of seamSource.sources.entries()){
  assert.equal(seam.artifacts[i][1],canonicalJSON(seamSource.geometryFor(src)));
  if(i!==2){assert.deepEqual(seam.packages[i],preservation.packages[i]);assert.deepEqual(seam.artifacts[i],preservation.artifacts[i]);assert.deepEqual(seam.admitted[i],preservation.admitted[i]);}
  else {assert.notEqual(seam.packages[i].manifestSha256,preservation.packages[i].manifestSha256);assert.deepEqual(seam.packages[i].manifest.holes[0].pins,preservation.packages[i].manifest.holes[0].pins);}
 }
 const preservationSource=await import('../dist/tiplinks/architectural-integration-v12.mjs');
 for(const [i,src] of preservationSource.sources.entries()){
  assert.equal(preservation.artifacts[i][1],canonicalJSON(preservationSource.geometryFor(src)));
  if(i!==2){assert.deepEqual(preservation.packages[i],integration.packages[i]);assert.deepEqual(preservation.artifacts[i],integration.artifacts[i]);assert.deepEqual(preservation.admitted[i],integration.admitted[i]);}
  else {assert.notEqual(preservation.packages[i].manifestSha256,integration.packages[i].manifestSha256);assert.deepEqual(preservation.packages[i].manifest.holes[0].pins,fairway.packages[i].manifest.holes[0].pins);}
 }
 const integrationSource=await import('../dist/tiplinks/architectural-integration-v11.mjs');
 for(const [i,src] of integrationSource.sources.entries()){assert.equal(integration.artifacts[i][1],canonicalJSON(integrationSource.geometryFor(src)));assert.deepEqual(integration.packages[i].manifest.holes[0].pins,fairway.packages[i].manifest.holes[0].pins);}
 assert.equal(character.artifacts[1][1],canonicalJSON(characterSource.geometryFor(characterSource.sources[1])));
 assert.equal(integrated.artifacts[1][1],canonicalJSON(integratedSource.geometryFor(integratedSource.sources[1])),'H2 integrated package matches authored geometry');
 assert.equal(current.artifacts.at(-1)[1],canonicalJSON(geometryFor(sources[0])),'deployed H5 geometry matches the authored revision');
 assert.equal(next.artifacts.at(-1)[1],canonicalJSON(sixth.geometryFor(sixth.sources[0])),'deployed H6 geometry matches authored revision');
 for(const [i,src] of complex.sources.entries())assert.equal(latest.artifacts[i][1],canonicalJSON(complex.geometryFor(src)),'deployed green complex geometry matches authored revision H'+(i+1));
 assert.equal(manifest.sha256['lab/lab-tiplinks-v2.css'],manifest.sha256['lab/lab.css']);
 assert.equal((await read('dist/tiplinks/ascent-g2.mjs')).toString(),(await read('dist/tiplinks/ascent.mjs')).toString().replace("'./opening.mjs'","'./opening-g2.mjs'"));
});
test('app has no network, persistence or service-worker code and discovery remains off',async()=>{
 const html=(await read('dist/index.html')).toString();
 const js=(await read('dist/app/main.mjs')).toString();
 assert.match(html,/connect-src 'none'/);
 assert.match(html,/worker-src 'none'/);
 assert.match(html,/form-action 'none'/);
 assert.match(html,/<meta name="robots" content="noindex, nofollow">/);
 assert.match(html,/<title>TIPDaily \| The Irish Par<\/title>/);
 assert.doesNotMatch(html,/(?:src|href)="(?:https?:|\/\/)/i);
 assert.doesNotMatch(js,/\b(?:fetch|XMLHttpRequest|WebSocket|localStorage|sessionStorage|indexedDB|serviceWorker|caches|publishActivity)\b/);
 assert.match(js,/discoveryEnabled:\s*false/);
 assert.match(js,/beforeNavigate:\s*\(\)\s*=>\s*false/);
});
test('preview serves subpath with correct types and denies unregistered routes/mutations',async t=>{
 const server=createPreviewServer();
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 t.after(()=>new Promise(resolve=>server.close(resolve)));
 const url='http://127.0.0.1:'+server.address().port;
 const home=await fetch(url+release.previewPath);
 assert.equal(home.status,200);assert.match(await home.text(),/Validating synthetic course catalog/);
 const script=await fetch(url+release.previewPath+'app/main.mjs');
 assert.equal(script.status,200);assert.match(script.headers.get('content-type'),/javascript/);
 for(const path of ['/TIPOS_V3.0/daily-challenge/','/TIPDailyPlatform/courses/unknown/','/TIPDailyPlatform/engine/baseline.json','/TIPDailyPlatform/../README.md']){
  const answer=await fetch(url+path);assert.equal(answer.status,404);assert.match(await answer.text(),/No round has been created/);
 }
 assert.equal((await fetch(url+release.previewPath,{method:'POST'})).status,405);
});
test('two successive builds yield identical byte-level integrity manifests',async()=>{
 const before=await read('dist/artifact-manifest.json');
 execFileSync(process.execPath,['scripts/build.mjs'],{cwd:root});
 const after=await read('dist/artifact-manifest.json');
 assert.deepEqual(after,before);
});
