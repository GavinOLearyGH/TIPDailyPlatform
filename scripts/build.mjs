import {publishTIPLinksDailyTouch} from './tiplinks-daily-touch-v02e.mjs';
import {publishTIPLinksPlayerFlow} from './tiplinks-player-flow-v02d.mjs';
import {publishTIPLinksPersistence} from './tiplinks-round-v02c.mjs';
import {publishTIPLinksRound} from './tiplinks-round-v02b.mjs';
import {publishTIPLinksPlayer} from './tiplinks-player-preview-v01.mjs';
import {publishTIPLinksJourney} from './tiplinks-journey-v02a.mjs';
import {publishPartnerEvent} from './partner-event-preview-v13.mjs';
import {publishPublicPartnership} from './public-partnership-preview.mjs';
import {publishDailyWeather} from './daily-weather-preview-v10.mjs';
import {publishEstateVegetation} from './estate-vegetation-preview-v10.mjs';
import {publishBackNineBunkers} from './back-nine-bunker-preview-v10.mjs';
import {publishBackNineGreen} from './back-nine-green-preview-v10.mjs';
import {publishBackNineFairway} from './back-nine-fairway-preview-v10.mjs';
import {publishHomewardRidge} from './homeward-ridge-preview-v01.mjs';
import {hole18} from '../tiplinks/homeward-ridge-v01.mjs';
import {publishRisingDiagonal} from './rising-diagonal-preview-v01.mjs';
import {hole17} from '../tiplinks/rising-diagonal-v01.mjs';
import {publishSaddle} from './saddle-preview-v01.mjs';
import {hole16} from '../tiplinks/saddle-v01.mjs';
import {publishCrossDune} from './cross-dune-preview-v01.mjs';
import {hole14 as extended14} from '../tiplinks/long-dunes-v02.mjs';
import {hole15} from '../tiplinks/cross-dune-v01.mjs';
import {publishLongDunes} from './long-dunes-preview-v01.mjs';
import {hole14} from '../tiplinks/long-dunes-v01.mjs';
import {publishDuneTraverse} from './dune-traverse-preview-v01.mjs';
import {hole13} from '../tiplinks/dune-traverse-v01.mjs';
import {publishSouthernHeadland} from './southern-headland-preview-v01.mjs';
import {modules as southernModules} from '../tiplinks/southern-headland-v01.mjs';
import {publishAtlanticShelf} from './atlantic-shelf-preview-v01.mjs';
import {newSources as shelfSources,geometryFor as shelfGeometry} from '../tiplinks/atlantic-shelf-v01.mjs';
import {publishRoutingV07} from './routing-v07-preview.mjs';
import {publishReturnAtlantic} from './return-atlantic-preview-v01.mjs';
import {newSources as returnSources,geometryFor as returnGeometry} from '../tiplinks/return-atlantic-v01.mjs';
import {publishEstateExpansion} from './estate-expansion-preview-v05.mjs';
import {publishRoutingV06} from './routing-v06-preview.mjs';
import {publishAtlanticRidge} from './atlantic-ridge-preview-v10.mjs';
import {versionHeadlandPreview} from './headland-preview-v11.mjs';
import {readFile, writeFile, mkdir, cp, readdir, rm} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {join, dirname, relative} from 'node:path';
import {loadFixtures} from '../courses/local-fixtures.mjs';
import {probeFoundation} from '../competition/probe.mjs';
import * as Course from '../vendor/tipcore-course/course/1.0.0/index.mjs';
import {compileLabs} from '../construction/compiler.mjs';
import {sources as connectedSources,geometryFor as connectedGeometry} from '../connected/world.mjs';
import {sources as openingSources,geometryFor as openingGeometry} from '../tiplinks/opening.mjs';
import {sources as clusterSources,geometryFor as clusterGeometry} from '../tiplinks/cluster.mjs';
import {sources as refinedSources,geometryFor as refinedGeometry} from '../tiplinks/ground-game.mjs';
import {sources as greenSources,geometryFor as greenGeometry} from '../tiplinks/green-architecture.mjs';
import {sources as climbSources,geometryFor as climbGeometry} from '../tiplinks/long-climb.mjs';
import {sources as atlanticSources,geometryFor as atlanticGeometry} from '../tiplinks/atlantic-window.mjs';
import {sources as complexSources,geometryFor as complexGeometry,revisionNames as complexNames} from '../tiplinks/green-complex.mjs';
import {sources as integratedSources,geometryFor as integratedGeometry} from '../tiplinks/landscape-integration.mjs';
import {sources as openingSixSources,geometryFor as openingSixGeometry,revisionNames as openingSixNames} from '../tiplinks/opening-six-landforms.mjs';
import {sources as characterSources,geometryFor as characterGeometry} from '../tiplinks/landform-character.mjs';
import {sources as fairwaySources,geometryFor as fairwayGeometry,revisionNames as fairwayNames} from '../tiplinks/fairway-coastal-v2.mjs';
import {sources as integrationSources,geometryFor as integrationGeometry,revisionNames as integrationNames} from '../tiplinks/architectural-integration-v11.mjs';
import {sources as preservationSources,geometryFor as preservationGeometry,revisionNames as preservationNames} from '../tiplinks/architectural-integration-v12.mjs';
import {sources as seamSources,geometryFor as seamGeometry,revisionNames as seamNames} from '../tiplinks/architectural-integration-v13.mjs';
import {sources as standardSources,geometryFor as standardGeometry,revisionNames as standardNames} from '../tiplinks/architectural-standard-v14.mjs';
import {newSources as frontSources,geometryFor as frontGeometry,revisionNames as frontNames} from '../tiplinks/front-nine.mjs';
import {newSources as coastalSources,geometryFor as coastalGeometry,revisionNames as coastalNames} from '../tiplinks/coastal-corridor.mjs';
import {newSources as atlanticV04Sources,geometryFor as atlanticV04Geometry,revisionNames as atlanticV04Names} from '../tiplinks/atlantic-holes-v04.mjs';
import {changedSources as headlandSources,geometryFor as headlandGeometry,revisionNames as headlandNames} from '../tiplinks/headland-architecture-v01.mjs';
import {sources as bunkerSources,geometryFor as bunkerGeometry,revisionNames as bunkerNames} from '../tiplinks/bunker-architecture-v10.mjs';
import {newSources as architectureSources,geometryFor as architectureGeometry,revisionNames as architectureNames} from '../tiplinks/atlantic-architecture-v01.mjs';
import {ENGINE,PROVIDER} from '../construction/provider.mjs';
import {verifyEngine} from '../engine/testing/identity.mjs';
import {validateRegistry} from '../vendor/tipcore/registry/registry.mjs';
const root = fileURLToPath(new URL('../', import.meta.url));
const dist = join(root, 'dist');
const readJson = async p => JSON.parse(await readFile(join(root,p),'utf8'));
const [release, pins, engine, registry] = await Promise.all([
  readJson('release.json'), readJson('vendor/tipcore/pins.json'),
  readJson('engine/baseline.json'), readJson('vendor/tipcore/registry/products.json')
]);
if(release.environment !== 'preview' || release.productionApproval !== null ||
   Object.entries(release.capabilities).some(([k,v]) => v !== ['courseSelection','syntheticInMemoryRecords','mockAccess','gameplay','labPractice'].includes(k)) ||
   release.courseContract.status !== 'adopted' ||
   release.courseContract.version !== '1.0.0') throw Error('V0.2B is preview-only; capabilities or approval changed');
if(release.tipCoreVersion !== pins.version || release.pinnedCoreCommit !== pins.commit ||
   release.engineReference.build !== engine.release || release.engineReference.commit !== engine.commit ||
   release.engineReference.repository !== engine.repository ||
   engine.runtimeIntegrated !== false || release.engineReference.runtimeIntegrated !== false ||
   release.registryVersion !== registry.registryVersion ||
   release.designSystemVersion !== registry.designSystemVersion) throw Error('Reference pin mismatch');
for(const [p,expected] of Object.entries(pins.blobSha1)){
  const bytes=await readFile(join(root,'vendor/tipcore',p));
  const actual=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  if(actual!==expected) throw Error('TIPCore blob mismatch: '+p);
}
const coursePins=await readJson('vendor/tipcore-course/pins.json');
if(release.courseContract.commit!==coursePins.commit||release.courseContract.tipCoreVersion!==coursePins.tipCoreVersion||release.courseContract.bundleManifestSha256!==coursePins.bundleManifestSha256)throw Error('Course slice pin mismatch');
for(const [p,hash] of Object.entries(coursePins.sha256)){
 const bytes=await readFile(join(root,'vendor/tipcore-course',p));
 if(createHash('sha256').update(bytes).digest('hex')!==hash)throw Error('Course slice checksum mismatch '+p);
}
const trustedEngine=await verifyEngine();
if(!Course.same(trustedEngine,ENGINE)||release.engine.buildId!==ENGINE.buildId||release.engine.artifactSha256!==ENGINE.artifactSha256||release.engine.providerId!==PROVIDER.id||release.engine.providerVersion!==PROVIDER.version||release.engine.previewPracticeOnly!==true)throw Error('Lab engine trust mismatch');
const labData=await compileLabs(Course.parseContractJSON(await readFile(join(root,'construction/holes.json'),'utf8')));
const connectedData=await compileLabs(connectedSources,{geometryFor:connectedGeometry});
const openingData=await compileLabs(openingSources,{geometryFor:openingGeometry});
const clusterData=await compileLabs(clusterSources,{geometryFor:clusterGeometry});
const refinedData=await compileLabs(refinedSources,{geometryFor:refinedGeometry});
const greenData=await compileLabs(greenSources,{geometryFor:greenGeometry});
const climbData=await compileLabs(climbSources,{geometryFor:climbGeometry});
const atlanticData=await compileLabs(atlanticSources,{geometryFor:atlanticGeometry});
const complexData=await compileLabs(complexSources,{geometryFor:complexGeometry});
const integratedData=await compileLabs([integratedSources[1]],{geometryFor:integratedGeometry});
const characterData=await compileLabs([characterSources[1]],{geometryFor:characterGeometry});
const openingSixData=await compileLabs(openingSixSources,{geometryFor:openingSixGeometry});
const fairwayData=await compileLabs(fairwaySources,{geometryFor:fairwayGeometry});
const integrationData=await compileLabs(integrationSources,{geometryFor:integrationGeometry});
const summitPreservation=await compileLabs([preservationSources[2]],{geometryFor:preservationGeometry});
const preservationAdmission=integrationData.admitted.map((a,i)=>i===2?summitPreservation.admitted[0]:a);
const summitSeam=await compileLabs([seamSources[2]],{geometryFor:seamGeometry});
const seamAdmission=preservationAdmission.map((a,i)=>i===2?summitSeam.admitted[0]:a);
const standardData=await compileLabs(standardSources,{geometryFor:standardGeometry});
const frontData=await compileLabs(frontSources,{geometryFor:frontGeometry});
const coastalData=await compileLabs(coastalSources,{geometryFor:coastalGeometry});
const atlanticV04Data=await compileLabs(atlanticV04Sources,{geometryFor:atlanticV04Geometry});
const architectureData=await compileLabs(architectureSources,{geometryFor:architectureGeometry});
const bunkerData=await compileLabs(bunkerSources,{geometryFor:bunkerGeometry});
const headlandData=await compileLabs(headlandSources,{geometryFor:headlandGeometry});
if(!Course.same(standardData.admitted[2],summitSeam.admitted[0]))throw Error("Approved Summit admission changed");
if(atlanticData.packages[0].manifestSha256!=='eb059abf1bf3d590b63df1b82796bf288c12b992f73ae26c9a02a1145abc6a60')throw Error('Previously approved Hole 6 changed');
if(climbData.packages[0].manifestSha256!=='2da0a7a444caefa84cc33ac040275b3477f4952c0dd76f93549d5ef2618a9290')throw Error('Previously approved Hole 5 changed');
const approvedGreenHashes=['ae994254930b3e7d71e1066f8024dfbdd35fe5ea969167890651ed7086846bf1','be417707ef064c100fb5746c2e2aa01e800a55928272d935468c0c3571488b7d','7b2385ddef65f880b32c7d6a4a465e3ea3c4e6e83f0d12b2ba98d21a007b250a','240a06b5af3ec5685f2f4a452af398fb8504e29c01107374e37a71ecb8f51525'];
if(!Course.same(greenData.packages.map(p=>p.manifestSha256),approvedGreenHashes))throw Error('Previously approved H1–4 green packages changed');
// Verify that the refinement changes only versioned package identity and the
// validated terrain. Every horizontal coordinate plus tee/pin elevation stays exact.
for(let i=0;i<4;i++){
 const old=clusterData.packages[i].manifest,next=refinedData.packages[i].manifest;
 const a=clusterGeometry(clusterSources[i]),b=refinedGeometry(refinedSources[i]);
 if(!Course.same({...a,geometryRevision:b.geometryRevision,heightfield:b.heightfield},b)||!Course.same(old.holes[0].tees,next.holes[0].tees)||!Course.same(old.holes[0].pins,next.holes[0].pins)||!Course.same(old.frame,next.frame)||!Course.same(old.layouts,next.layouts))throw Error('Ground game refinement moved approved geometry');
}
for(let i=0;i<4;i++){
 const a=refinedGeometry(refinedSources[i]),b=greenGeometry(greenSources[i]),old=refinedData.packages[i].manifest,next=greenData.packages[i].manifest;
 const flatPins=m=>m.holes[0].pins.map(p=>({...p,position:{...p.position,y:0}}));
 if(!Course.same({...a,geometryRevision:b.geometryRevision,heightfield:b.heightfield},b)||!Course.same(old.holes[0].tees,next.holes[0].tees)||!Course.same(flatPins(old),flatPins(next))||!Course.same(old.frame,next.frame)||!Course.same(old.layouts,next.layouts))throw Error('Green architecture moved approved horizontal geometry');
}
const f=await loadFixtures(),summary=await probeFoundation(f);
for(const pkg of [f.a,f.a2])await Course.assertPublicPackageAdmission(pkg,pkg.manifest.artifacts.map(x=>x.path),{includeManifest:true});
const allowedDescriptors=new Set([f.a,f.a2].flatMap(pkg=>pkg.manifest.artifacts.map(x=>x.path)));
const fixture={packages:[f.a,f.a2],conditions:[f.sa,f.sa2],contexts:[f.ca,f.ca2],trust:f.trust,descriptors:[...allowedDescriptors].map(p=>[p,new TextDecoder().decode(f.descriptorBytes.get(p))]),engineDescriptor:new TextDecoder().decode(f.engineBytes),publicPolicy:f.pPublic,summary};
const serialized=JSON.stringify(fixture);
for(const pkg of [f.b,f.b2,f.b3])if(serialized.includes(pkg.manifest.courseId)||serialized.includes(pkg.manifestSha256)||pkg.manifest.holes.some(h=>serialized.includes(h.holeId)))throw Error('Restricted identity leaked into public artifact');
const errors=validateRegistry(registry);
if(errors.length) throw Error(errors.join('\n'));
await rm(dist,{recursive:true,force:true});
await mkdir(dist,{recursive:true});
const appFiles = [
 ['app/index.html','index.html'],['app/404.html','404.html'],
 ['app/main.mjs','app/main.mjs'],['app/preview.css','app/preview.css'],
 ['release.json','release.json'],
 ['courses/catalog.mjs','courses/catalog.mjs'],['storage/simulated-store.mjs','storage/simulated-store.mjs'],
 ['access/mock.mjs','access/mock.mjs']
];
for(const p of ['index.html','guide.css','guide.mjs'])appFiles.push(['course-development/'+p,'course-development/'+p]);
for(const p of ['index.html','marketing.css','marketing.mjs','evidence-2026-12-22.json'])appFiles.push(['marketing-partnerships/'+p,'marketing-partnerships/'+p]);
for(const p of ['index.html','showcase.css','showcase.mjs','assets/estate.jpg','assets/tee.jpg','assets/green.jpg'])appFiles.push(['partnership-showcase/'+p,'partnership-showcase/'+p]);
for(const p of ['index.html','course-partnership.css','course-partnership.mjs','partnership-model.mjs'])appFiles.push(['course-partnership/'+p,'course-partnership/'+p]);
for(const p of ['index.html','commercial.css','commercial.mjs','commercial-model.mjs'])appFiles.push(['commercial-partnership/'+p,'commercial-partnership/'+p]);
for(const p of ['index.html','event.css','event.mjs','event-model.mjs','event-store.mjs','event-qr.png','event-config.mjs','event-v13.mjs','event-model-v13.mjs','event-store-v13.mjs','configure.html','configure.css','configure.mjs','configure-v14.mjs','qr-code.mjs','qr-LICENSE.txt','organiser.html','organiser.css','organiser.mjs','organiser-link.mjs','delivery-model.mjs'])appFiles.push(['partner-event/'+p,'partner-event/'+p]);
for(const p of ['lab/index.html','lab/lab.css','lab/main.mjs','construction/geometry.mjs','construction/provider.mjs','gameplay/swing.mjs','gameplay/reads.mjs','gameplay/cameras.mjs'])appFiles.push([p,p]);
for(const p of ['connected/world.mjs','tiplinks/opening.mjs','tiplinks/landscape.mjs','tiplinks/ascent.mjs','tiplinks/summit.mjs','tiplinks/descent.mjs','tiplinks/flag-identity.mjs','tiplinks/cluster.mjs','tiplinks/plan-v2.mjs'])appFiles.push([p,p]);
for(const p of ['index.html','terrain.css','model.mjs','plan.mjs','viewer.mjs','main.mjs'])appFiles.push(['terrain/'+p,'terrain/'+p]);
for(const p of ['index.html','main.mjs','model.mjs','plan.mjs','viewer.mjs','study.mjs','height-v04.png'])appFiles.push(['atlantic/'+p,'atlantic/'+p]);
const inventory=await readJson('engine/releases/0.1.0/manifest.json');
for(const p of Object.keys(inventory.files)){const path='engine/releases/0.1.0/'+p;appFiles.push([path,path]);}
const runtimeCore = [
 'components/product-menu/product-menu.mjs','components/product-menu/menu.css',
 'components/app-header/tip-shell-v1.1.css','registry/registry.mjs',
 'design/tokens.css','design/reference-components.css','design/focus.css',
 'assets/identity/favicon.ico','assets/identity/favicon-32.png','assets/identity/apple-touch-icon.png'
];
for(const p of runtimeCore){
 if(!Object.hasOwn(pins.blobSha1,p)) throw Error('Unpinned runtime file '+p);
 appFiles.push(['vendor/tipcore/'+p,'vendor/tipcore/'+p]);
}
for(const path of ['index.mjs','canonical.mjs','schema.mjs','clock.mjs','package.mjs','context.mjs','scope.mjs','access-policy.mjs']){
 const p='course/1.0.0/'+path;
 if(!Object.hasOwn(coursePins.sha256,p))throw Error('Unpinned course module');
 appFiles.push(['vendor/tipcore-course/'+p,'vendor/tipcore-course/'+p]);
}
for(const [src,dest] of appFiles){
 await mkdir(dirname(join(dist,dest)),{recursive:true});
 await cp(join(root,src),join(dist,dest));
}
const js = (name,value) => '/* Generated by scripts/build.mjs; source release pins remain authoritative. */\nexport const '+name+' = '+JSON.stringify(value,null,2)+';\n';
await writeFile(join(dist,'vendor/tipcore/registry/products.generated.mjs'),js('registry',registry));
await writeFile(join(dist,'app/release.generated.mjs'),js('release',release));
await writeFile(join(dist,'app/public-fixtures.generated.mjs'),js('fixture',fixture));
await writeFile(join(dist,'lab/data.generated.mjs'),js('labData',labData));
await writeFile(join(dist,'connected/data.generated.mjs'),js('connectedData',connectedData));
const connectedHtml=(await readFile(join(root,'lab/index.html'),'utf8'))
 .replace('TIPDaily — Course Lab','TIPDaily — Connected World Proof')
 .replace('Playable Preview · V0.2B.6','Architectural study · V0.3.1')
 .replace('src="../lab/main.mjs"','src="../lab/main.mjs?v=connected-v0.3.1"')
 .replace('>Course Lab</h1>','>Connected World Proof</h1>')
 .replace('Two synthetic validation holes. Practice only.','Two neutral test corridors on one temporary estate surface. Independent practice; not TIPLinks holes.')
 .replace('‹ Course Lab','‹ World proof');
await writeFile(join(dist,'connected/index.html'),connectedHtml);
await writeFile(join(dist,'tiplinks/data.generated.mjs'),js('openingData',openingData));
// Publish the paired TIPLinks module graph at revision-specific URLs. A returning
// browser must not mix an older, cached geometry package with the new landscape.
await cp(join(dist,'tiplinks/data.generated.mjs'),join(dist,'tiplinks/data-g2.generated.mjs'));
await cp(join(dist,'tiplinks/opening.mjs'),join(dist,'tiplinks/opening-g2.mjs'));
// Historical entry points remain paired with their original package graph.
const currentMain=await readFile(join(root,'lab/main.mjs'),'utf8');
const atlanticMain=currentMain.replaceAll('cluster-v9.generated.mjs','cluster-v8.generated.mjs').replaceAll('green-complex-cluster-v2.mjs','atlantic-cluster-v2.mjs');
const climbMain=atlanticMain.replaceAll('cluster-v8.generated.mjs','cluster-v7.generated.mjs').replaceAll('atlantic-cluster-v2.mjs','long-climb-cluster-v1.mjs');
const greenMain=climbMain.replaceAll('cluster-v7.generated.mjs','cluster-v6.generated.mjs').replaceAll('long-climb-cluster-v1.mjs','green-architecture-v1.mjs');
const fairwayMain=greenMain.replaceAll('cluster-v6.generated.mjs','cluster-v5.generated.mjs').replaceAll('green-architecture-v1.mjs','ground-game-v1.mjs');
const priorMain=fairwayMain.replaceAll('cluster-v5.generated.mjs','cluster-v4.generated.mjs').replaceAll('ground-game-v1.mjs','cluster-v4.mjs');
await writeFile(join(dist,'lab/main-tiplinks-g2.mjs'),priorMain);
// Reuse the exact approved H1 package module rather than republishing its data
// in every future cluster. Preserve the approved H2 package too.
const ascentData={packages:clusterData.packages.slice(1,2),artifacts:clusterData.artifacts.slice(1,2),admitted:clusterData.admitted.slice(1,2)};
if(!Course.same(openingData.packages,clusterData.packages.slice(0,openingData.packages.length))||!Course.same(openingData.artifacts,clusterData.artifacts.slice(0,openingData.artifacts.length)))throw Error('Approved opening package changed');
await writeFile(join(dist,'tiplinks/ascent-g2.generated.mjs'),js('ascentData',ascentData));
if(ascentData.packages[0].manifestSha256!=='4ca0b151a599249b60ae6708c40037517611723d005f1468447b824e5c6938a3')throw Error('Approved ascent package changed');
const summitData={packages:clusterData.packages.slice(2,3),artifacts:clusterData.artifacts.slice(2,3),admitted:clusterData.admitted.slice(2,3)};
await writeFile(join(dist,'tiplinks/summit-g1.generated.mjs'),js('summitData',summitData));
if(summitData.packages[0].manifestSha256!=='042814129e01119abfc609f57e34ed1af1c13ce18c869bf1fd2003406f78baa7')throw Error('Approved summit package changed');
const descentData={packages:clusterData.packages.slice(3),artifacts:clusterData.artifacts.slice(3),admitted:clusterData.admitted.slice(3)};
await writeFile(join(dist,'tiplinks/descent-g1.generated.mjs'),js('descentData',descentData));
await writeFile(join(dist,'tiplinks/cluster-v4.generated.mjs'),"import {openingData} from './data-g2.generated.mjs';\nimport {ascentData} from './ascent-g2.generated.mjs';\nimport {summitData} from './summit-g1.generated.mjs';\nimport {descentData} from './descent-g1.generated.mjs';\nexport const clusterData={packages:[...openingData.packages,...ascentData.packages,...summitData.packages,...descentData.packages],artifacts:[...openingData.artifacts,...ascentData.artifacts,...summitData.artifacts,...descentData.artifacts],admitted:[...openingData.admitted,...ascentData.admitted,...summitData.admitted,...descentData.admitted]};\n");
await writeFile(join(dist,'tiplinks/ascent-g2.mjs'),(await readFile(join(root,'tiplinks/ascent.mjs'),'utf8')).replace("'./opening.mjs'","'./opening-g2.mjs'"));
await writeFile(join(dist,'tiplinks/summit-g1.mjs'),(await readFile(join(root,'tiplinks/summit.mjs'),'utf8')).replace("'./opening.mjs'","'./opening-g2.mjs'"));
await writeFile(join(dist,'tiplinks/descent-g1.mjs'),(await readFile(join(root,'tiplinks/descent.mjs'),'utf8')).replace("'./opening.mjs'","'./opening-g2.mjs'"));
await cp(join(dist,'tiplinks/flag-identity.mjs'),join(dist,'tiplinks/flag-identity-v1.mjs'));
await writeFile(join(dist,'tiplinks/cluster-v4.mjs'),(await readFile(join(root,'tiplinks/cluster.mjs'),'utf8')).replace("'./opening.mjs'","'./opening-g2.mjs'").replace("'./ascent.mjs'","'./ascent-g2.mjs'").replace("'./summit.mjs'","'./summit-g1.mjs'").replace("'./descent.mjs'","'./descent-g1.mjs'"));
await writeFile(join(dist,'lab/main-tiplinks-cluster-v4.mjs'),priorMain);
const clusterBase=(await readFile(join(dist,'tiplinks/cluster-v4.mjs'),'utf8'));
await writeFile(join(dist,'tiplinks/cluster-v5-base.mjs'),clusterBase);
await writeFile(join(dist,'tiplinks/ground-game-v1.mjs'),(await readFile(join(root,'tiplinks/ground-game.mjs'),'utf8'))
 .replace("'./opening.mjs'","'./opening-g2.mjs'").replace("'./ascent.mjs'","'./ascent-g2.mjs'").replace("'./summit.mjs'","'./summit-g1.mjs'").replace("'./descent.mjs'","'./descent-g1.mjs'").replace("'./cluster.mjs'","'./cluster-v5-base.mjs'").replace("'./ground-game-paint.mjs'","'./ground-game-paint-v1.mjs'"));
await cp(join(root,'tiplinks/ground-game-paint.mjs'),join(dist,'tiplinks/ground-game-paint-v1.mjs'));
const refinedNames=['opening-g3','ascent-g3','summit-g2','descent-g2'];
for(const [i,name] of refinedNames.entries())await writeFile(join(dist,'tiplinks/'+name+'.generated.mjs'),js('data',{packages:refinedData.packages.slice(i,i+1),artifacts:refinedData.artifacts.slice(i,i+1),admitted:refinedData.admitted.slice(i,i+1)}));
await writeFile(join(dist,'tiplinks/cluster-v5.generated.mjs'),refinedNames.map((name,i)=>"import {data as h"+i+"} from './"+name+".generated.mjs';").join('\n')+"\nexport const clusterData={packages:[...h0.packages,...h1.packages,...h2.packages,...h3.packages],artifacts:[...h0.artifacts,...h1.artifacts,...h2.artifacts,...h3.artifacts],admitted:[...h0.admitted,...h1.admitted,...h2.admitted,...h3.admitted]};\n");
await writeFile(join(dist,'lab/main-tiplinks-cluster-v5.mjs'),fairwayMain);
await writeFile(join(dist,'tiplinks/green-architecture-v1.mjs'),(await readFile(join(root,'tiplinks/green-architecture.mjs'),'utf8'))
 .replace("'./ground-game.mjs'","'./ground-game-v1.mjs'").replace("'./cluster.mjs'","'./cluster-v5-base.mjs'").replace("'./ground-game-paint.mjs'","'./ground-game-paint-v1.mjs'"));
const greenNames=['opening-g4','ascent-g4','summit-g3','descent-g3'];
for(const [i,name] of greenNames.entries())await writeFile(join(dist,'tiplinks/'+name+'.generated.mjs'),js('data',{packages:greenData.packages.slice(i,i+1),artifacts:greenData.artifacts.slice(i,i+1),admitted:greenData.admitted.slice(i,i+1)}));
await writeFile(join(dist,'tiplinks/cluster-v6.generated.mjs'),greenNames.map((name,i)=>"import {data as h"+i+"} from './"+name+".generated.mjs';").join('\n')+"\nexport const clusterData={packages:[...h0.packages,...h1.packages,...h2.packages,...h3.packages],artifacts:[...h0.artifacts,...h1.artifacts,...h2.artifacts,...h3.artifacts],admitted:[...h0.admitted,...h1.admitted,...h2.admitted,...h3.admitted]};\n");
await writeFile(join(dist,'lab/main-tiplinks-cluster-v6.mjs'),greenMain);
// V7 extends the cluster using the exact existing V6 package graph. Only
// the new fifth hole is compiled into a new package module.
await writeFile(join(dist,'tiplinks/long-climb-g1.generated.mjs'),js('climbData',climbData));
await writeFile(join(dist,'tiplinks/cluster-v7.generated.mjs'),"import {clusterData as prev} from './cluster-v6.generated.mjs';\nimport {climbData} from './long-climb-g1.generated.mjs';\nexport const clusterData={packages:[...prev.packages,...climbData.packages],artifacts:[...prev.artifacts,...climbData.artifacts],admitted:[...prev.admitted,...climbData.admitted]};\n");
await writeFile(join(dist,'tiplinks/long-climb-g1.mjs'),(await readFile(join(root,'tiplinks/long-climb.mjs'),'utf8')).replace("'./opening.mjs'","'./opening-g2.mjs'"));
await cp(join(root,'tiplinks/cluster-world.mjs'),join(dist,'tiplinks/cluster-world-v1.mjs'));
await writeFile(join(dist,'tiplinks/long-climb-cluster-v1.mjs'),(await readFile(join(root,'tiplinks/long-climb-cluster.mjs'),'utf8'))
 .replace("'./opening.mjs'","'./opening-g2.mjs'").replace("'./ascent.mjs'","'./ascent-g2.mjs'").replace("'./summit.mjs'","'./summit-g1.mjs'").replace("'./descent.mjs'","'./descent-g1.mjs'").replace("'./long-climb.mjs'","'./long-climb-g1.mjs'").replace("'./green-architecture.mjs'","'./green-architecture-v1.mjs'").replace("'./cluster-world.mjs'","'./cluster-world-v1.mjs'").replace("'./ground-game-paint.mjs'","'./ground-game-paint-v1.mjs'"));
await writeFile(join(dist,'lab/main-tiplinks-cluster-v7.mjs'),climbMain);
// V8 imports the byte-identical V7 aggregate and admits only the sixth package.
await writeFile(join(dist,'tiplinks/atlantic-window-g1.generated.mjs'),js('atlanticData',atlanticData));
await writeFile(join(dist,'tiplinks/cluster-v8.generated.mjs'),"import {clusterData as prev} from './cluster-v7.generated.mjs';\nimport {atlanticData} from './atlantic-window-g1.generated.mjs';\nexport const clusterData={packages:[...prev.packages,...atlanticData.packages],artifacts:[...prev.artifacts,...atlanticData.artifacts],admitted:[...prev.admitted,...atlanticData.admitted]};\n");
await writeFile(join(dist,'tiplinks/atlantic-window-g1.mjs'),(await readFile(join(root,'tiplinks/atlantic-window.mjs'),'utf8')).replace("'./opening.mjs'","'./opening-g2.mjs'"));
await cp(join(root,'tiplinks/coastal-landscape.mjs'),join(dist,'tiplinks/coastal-landscape-v2.mjs'));
await writeFile(join(dist,'tiplinks/atlantic-cluster-v2.mjs'),(await readFile(join(root,'tiplinks/atlantic-cluster.mjs'),'utf8'))
 .replace("'./opening.mjs'","'./opening-g2.mjs'").replace("'./ascent.mjs'","'./ascent-g2.mjs'").replace("'./summit.mjs'","'./summit-g1.mjs'").replace("'./descent.mjs'","'./descent-g1.mjs'").replace("'./long-climb.mjs'","'./long-climb-g1.mjs'").replace("'./atlantic-window.mjs'","'./atlantic-window-g1.mjs'").replace("'./long-climb-cluster.mjs'","'./long-climb-cluster-v1.mjs'").replace("'./cluster-world.mjs'","'./cluster-world-v1.mjs'").replace("'./ground-game-paint.mjs'","'./ground-game-paint-v1.mjs'").replace("'./coastal-landscape.mjs'","'./coastal-landscape-v2.mjs'"));
await writeFile(join(dist,'lab/main-tiplinks-cluster-v8-1.mjs'),atlanticMain);
// V9 publishes a fully new set of sealed packages; no previously published
// module or data file is overwritten by a different geometry revision.
for(const [i,name] of complexNames.entries())await writeFile(join(dist,'tiplinks/'+name+'.generated.mjs'),js('data',{packages:complexData.packages.slice(i,i+1),artifacts:complexData.artifacts.slice(i,i+1),admitted:complexData.admitted.slice(i,i+1)}));
await writeFile(join(dist,'tiplinks/cluster-v9.generated.mjs'),complexNames.map((name,i)=>"import {data as h"+i+"} from './"+name+".generated.mjs';").join('\n')+"\nexport const clusterData={packages:[...h0.packages,...h1.packages,...h2.packages,...h3.packages,...h4.packages,...h5.packages],artifacts:[...h0.artifacts,...h1.artifacts,...h2.artifacts,...h3.artifacts,...h4.artifacts,...h5.artifacts],admitted:[...h0.admitted,...h1.admitted,...h2.admitted,...h3.admitted,...h4.admitted,...h5.admitted]};\n");
await writeFile(join(dist,'tiplinks/green-complex-v2.mjs'),(await readFile(join(root,'tiplinks/green-complex.mjs'),'utf8')).replace("'./atlantic-cluster.mjs'","'./atlantic-cluster-v2.mjs'"));
await writeFile(join(dist,'tiplinks/green-complex-paint-v2.mjs'),(await readFile(join(root,'tiplinks/green-complex-paint.mjs'),'utf8')).replace("'./ground-game-paint.mjs'","'./ground-game-paint-v1.mjs'"));
await writeFile(join(dist,'tiplinks/green-complex-cluster-v2.mjs'),(await readFile(join(root,'tiplinks/green-complex-cluster.mjs'),'utf8')).replace("'./green-complex.mjs'","'./green-complex-v2.mjs'").replace("'./green-complex-paint.mjs'","'./green-complex-paint-v2.mjs'").replace("'./cluster-world.mjs'","'./cluster-world-v1.mjs'").replace("'./coastal-landscape.mjs'","'./coastal-landscape-v2.mjs'"));
await cp(join(dist,'lab/main.mjs'),join(dist,'lab/main-tiplinks-cluster-v9.mjs'));
// V10 references five exact V9 package modules and the sole revised H2.
await writeFile(join(dist,'tiplinks/ascent-g6.generated.mjs'),js('data',integratedData));
const integratedNames=complexNames.map((name,i)=>i===1?'ascent-g6':name);
await writeFile(join(dist,'tiplinks/cluster-v10.generated.mjs'),integratedNames.map((name,i)=>"import {data as h"+i+"} from './"+name+".generated.mjs';").join('\n')+"\nexport const clusterData={packages:[...h0.packages,...h1.packages,...h2.packages,...h3.packages,...h4.packages,...h5.packages],artifacts:[...h0.artifacts,...h1.artifacts,...h2.artifacts,...h3.artifacts,...h4.artifacts,...h5.artifacts],admitted:[...h0.admitted,...h1.admitted,...h2.admitted,...h3.admitted,...h4.admitted,...h5.admitted]};\n");
await writeFile(join(dist,'tiplinks/landscape-integration-v1.mjs'),(await readFile(join(root,'tiplinks/landscape-integration.mjs'),'utf8')).replace("'./green-complex.mjs'","'./green-complex-v2.mjs'"));
await writeFile(join(dist,'tiplinks/landscape-integration-paint-v1.mjs'),(await readFile(join(root,'tiplinks/landscape-integration-paint.mjs'),'utf8')).replace("'./ground-game-paint.mjs'","'./ground-game-paint-v1.mjs'").replace("'./green-complex-paint.mjs'","'./green-complex-paint-v2.mjs'"));
await writeFile(join(dist,'tiplinks/landscape-integration-cluster-v1.mjs'),(await readFile(join(root,'tiplinks/landscape-integration-cluster.mjs'),'utf8')).replace("'./cluster-world.mjs'","'./cluster-world-v1.mjs'").replace("'./coastal-landscape.mjs'","'./coastal-landscape-v2.mjs'").replace("'./green-complex-paint.mjs'","'./green-complex-paint-v2.mjs'").replace("'./landscape-integration.mjs'","'./landscape-integration-v1.mjs'").replace("'./landscape-integration-paint.mjs'","'./landscape-integration-paint-v1.mjs'"));
await writeFile(join(dist,'lab/main-tiplinks-cluster-v10.mjs'),currentMain.replaceAll('cluster-v9.generated.mjs','cluster-v10.generated.mjs').replaceAll('green-complex-cluster-v2.mjs','landscape-integration-cluster-v1.mjs'));

// V11 preserves V10, reusing five exact packages and publishing only H2 g7.
await writeFile(join(dist,'tiplinks/ascent-g7.generated.mjs'),js('data',characterData));
const characterNames=complexNames.map((name,i)=>i===1?'ascent-g7':name);
await writeFile(join(dist,'tiplinks/cluster-v11.generated.mjs'),characterNames.map((name,i)=>"import {data as h"+i+"} from './"+name+".generated.mjs';").join('\n')+"\nexport const clusterData={packages:[...h0.packages,...h1.packages,...h2.packages,...h3.packages,...h4.packages,...h5.packages],artifacts:[...h0.artifacts,...h1.artifacts,...h2.artifacts,...h3.artifacts,...h4.artifacts,...h5.artifacts],admitted:[...h0.admitted,...h1.admitted,...h2.admitted,...h3.admitted,...h4.admitted,...h5.admitted]};\n");
await writeFile(join(dist,'tiplinks/landform-character-v2.mjs'),(await readFile(join(root,'tiplinks/landform-character.mjs'),'utf8')).replace("'./landscape-integration.mjs'","'./landscape-integration-v1.mjs'").replace("'./green-complex.mjs'","'./green-complex-v2.mjs'"));
await writeFile(join(dist,'tiplinks/landform-character-paint-v2.mjs'),(await readFile(join(root,'tiplinks/landform-character-paint.mjs'),'utf8')).replace("'./landscape-integration-paint.mjs'","'./landscape-integration-paint-v1.mjs'").replace("'./landform-character.mjs'","'./landform-character-v2.mjs'"));
await writeFile(join(dist,'tiplinks/landform-character-cluster-v2.mjs'),(await readFile(join(root,'tiplinks/landform-character-cluster.mjs'),'utf8')).replace("'./cluster-world.mjs'","'./cluster-world-v1.mjs'").replace("'./coastal-landscape.mjs'","'./coastal-landscape-v2.mjs'").replace("'./green-complex-paint.mjs'","'./green-complex-paint-v2.mjs'").replace("'./landform-character.mjs'","'./landform-character-v2.mjs'").replace("'./landform-character-paint.mjs'","'./landform-character-paint-v2.mjs'"));
await writeFile(join(dist,'lab/main-tiplinks-cluster-v11.mjs'),currentMain.replaceAll('cluster-v9.generated.mjs','cluster-v11.generated.mjs').replaceAll('green-complex-cluster-v2.mjs','landform-character-cluster-v2.mjs'));

// V12: retain the approved H2 blob and all earlier revisions.
for(let i=0;i<6;i++)if(i!==1){
 const d={packages:[openingSixData.packages[i]],artifacts:[openingSixData.artifacts[i]],admitted:[openingSixData.admitted[i]]};
 await writeFile(join(dist,'tiplinks/'+openingSixNames[i]+'.generated.mjs'),js('data',d));
}
await writeFile(join(dist,'tiplinks/cluster-v12.generated.mjs'),openingSixNames.map((name,i)=>"import {data as h"+i+"} from './"+name+".generated.mjs';").join('\n')+"\nexport const clusterData={packages:[...h0.packages,...h1.packages,...h2.packages,...h3.packages,...h4.packages,...h5.packages],artifacts:[...h0.artifacts,...h1.artifacts,...h2.artifacts,...h3.artifacts,...h4.artifacts,...h5.artifacts],admitted:[...h0.admitted,...h1.admitted,...h2.admitted,...h3.admitted,...h4.admitted,...h5.admitted]};\n");
for(const name of ['opening-six-landforms','opening-six-landforms-paint','opening-six-landforms-cluster']){
 let source=await readFile(join(root,'tiplinks',name+'.mjs'),'utf8');
 for(const [a,b] of Object.entries({'landform-character':'landform-character-v2','atlantic-cluster':'atlantic-cluster-v2','landscape-integration-paint':'landscape-integration-paint-v1','opening-six-landforms':'opening-six-landforms-v1','opening-six-landforms-paint':'opening-six-landforms-paint-v1','cluster-world':'cluster-world-v1','coastal-landscape':'coastal-landscape-v2','landform-character-paint':'landform-character-paint-v2'}))source=source.replaceAll("'./"+a+".mjs'","'./"+b+".mjs'");
 await writeFile(join(dist,'tiplinks',name+'-v1.mjs'),source);
}
await writeFile(join(dist,'lab/main-tiplinks-cluster-v12.mjs'),currentMain.replaceAll('cluster-v9.generated.mjs','cluster-v12.generated.mjs').replaceAll('green-complex-cluster-v2.mjs','opening-six-landforms-cluster-v1.mjs'));

// V13 is a new revision graph. Do not overwrite any earlier approved module.
for(const [i,name] of fairwayNames.entries())await writeFile(join(dist,'tiplinks/'+name+'.generated.mjs'),js('data',{packages:[fairwayData.packages[i]],artifacts:[fairwayData.artifacts[i]],admitted:[fairwayData.admitted[i]]}));
await writeFile(join(dist,'tiplinks/cluster-v13.generated.mjs'),fairwayNames.map((name,i)=>"import {data as h"+i+"} from './"+name+".generated.mjs';").join('\n')+"\nexport const clusterData={packages:[...h0.packages,...h1.packages,...h2.packages,...h3.packages,...h4.packages,...h5.packages],artifacts:[...h0.artifacts,...h1.artifacts,...h2.artifacts,...h3.artifacts,...h4.artifacts,...h5.artifacts],admitted:[...h0.admitted,...h1.admitted,...h2.admitted,...h3.admitted,...h4.admitted,...h5.admitted]};\n");
for(const name of ['fairway-coastal-v2','fairway-coastal-cluster-v2','fairway-coastal-vista-v2']){
 let source=await readFile(join(root,'tiplinks',name+'.mjs'),'utf8');
 for(const [a,b] of Object.entries({'opening-six-landforms':'opening-six-landforms-v1','opening-six-landforms-paint':'opening-six-landforms-paint-v1','landform-character':'landform-character-v2','cluster-world':'cluster-world-v1','coastal-landscape':'coastal-landscape-v2','landform-character-paint':'landform-character-paint-v2'}))source=source.replaceAll("'./"+a+".mjs'","'./"+b+".mjs'");
 await writeFile(join(dist,'tiplinks',name+'.mjs'),source);
}
await cp(join(root,'gameplay/green-guidance-v1.mjs'),join(dist,'gameplay/green-guidance-v1.mjs'));
const update=(source,from,to)=>{if(!source.includes(from))throw Error('Missing V13 integration: '+from);return source.replace(from,to)};
let fairwayV13=currentMain.replaceAll('cluster-v9.generated.mjs','cluster-v13.generated.mjs').replaceAll('green-complex-cluster-v2.mjs','fairway-coastal-cluster-v2.mjs');
fairwayV13=update(fairwayV13,"import {flyoverPath,flyoverCamera,puttingGreenCamera,shotViewCamera}","import {nextShotRead,shotGreenGrid,nearGreenEdge} from '../gameplay/green-guidance-v1.mjs';\nimport {coastalFlyoverCamera} from '../tiplinks/fairway-coastal-cluster-v2.mjs';\nimport {flyoverPath,flyoverCamera,puttingGreenCamera,shotViewCamera}");
fairwayV13=update(fairwayV13,'hint=caddieMessage(active.course,','hint=nextShotRead(active.course,active.geometry,');
fairwayV13=update(fairwayV13,"return active.course.surface(b.x,b.z)==='green'||(!animating&&distance()<=10)","return shotGreenGrid(active.geometry,b,animating)");
fairwayV13=update(fairwayV13,"summary(lastShot);updateHud();","summary(lastShot);");
fairwayV13=update(fairwayV13,"  updateControls();render();lastClock=performance.now();animationId=requestAnimationFrame(idleFrame);","  updateHud();updateControls();render();lastClock=performance.now();animationId=requestAnimationFrame(idleFrame);");
fairwayV13=update(fairwayV13,'camera=flyoverCamera(course,tour.path,progress,aspect);','camera=coastalFlyoverCamera(active.slot.localNumber,course,tour.path,progress,aspect);');
fairwayV13=update(fairwayV13,"canvas.dataset.flightTrailPoints=String(flightTrail.length);","canvas.dataset.flightTrailPoints=String(flightTrail.length);canvas.dataset.greenGridVisible=String(near&&!animating);");
await writeFile(join(dist,'lab/main-tiplinks-cluster-v13.mjs'),fairwayV13);

// V14 keeps every previous graph byte-identical and admits the six refined transitions.
for(const [i,name] of integrationNames.entries())await writeFile(join(dist,'tiplinks/'+name+'.generated.mjs'),js('data',{packages:[integrationData.packages[i]],artifacts:[integrationData.artifacts[i]],admitted:[integrationData.admitted[i]]}));
await writeFile(join(dist,'tiplinks/cluster-v14.generated.mjs'),integrationNames.map((name,i)=>"import {data as h"+i+"} from './"+name+".generated.mjs';").join('\n')+"\nexport const clusterData={packages:[...h0.packages,...h1.packages,...h2.packages,...h3.packages,...h4.packages,...h5.packages],artifacts:[...h0.artifacts,...h1.artifacts,...h2.artifacts,...h3.artifacts,...h4.artifacts,...h5.artifacts],admitted:[...h0.admitted,...h1.admitted,...h2.admitted,...h3.admitted,...h4.admitted,...h5.admitted]};\n");
for(const name of ['architectural-integration-v11','architectural-integration-cluster-v11']){
 let source=await readFile(join(root,'tiplinks',name+'.mjs'),'utf8');
 for(const [a,b] of Object.entries({'opening-six-landforms-paint':'opening-six-landforms-paint-v1','cluster-world':'cluster-world-v1','coastal-landscape':'coastal-landscape-v2','landform-character-paint':'landform-character-paint-v2'}))source=source.replaceAll("'./"+a+".mjs'","'./"+b+".mjs'");
 await writeFile(join(dist,'tiplinks',name+'.mjs'),source);
}
await writeFile(join(dist,'lab/main-tiplinks-cluster-v14.mjs'),fairwayV13.replaceAll('cluster-v13.generated.mjs','cluster-v14.generated.mjs').replaceAll('fairway-coastal-cluster-v2.mjs','architectural-integration-cluster-v11.mjs'));

// V15: only the Summit is newly admitted. The five other data modules and
// V14 camera implementation are reused without changing their bytes.
await writeFile(join(dist,'tiplinks/summit-g8.generated.mjs'),js('data',summitPreservation));
await writeFile(join(dist,'tiplinks/cluster-v15.generated.mjs'),preservationNames.map((name,i)=>"import {data as h"+i+"} from './"+name+".generated.mjs';").join('\n')+"\nexport const clusterData={packages:[...h0.packages,...h1.packages,...h2.packages,...h3.packages,...h4.packages,...h5.packages],artifacts:[...h0.artifacts,...h1.artifacts,...h2.artifacts,...h3.artifacts,...h4.artifacts,...h5.artifacts],admitted:[...h0.admitted,...h1.admitted,...h2.admitted,...h3.admitted,...h4.admitted,...h5.admitted]};\n");
for(const name of ['architectural-integration-v12','architectural-integration-cluster-v12']){
 let source=await readFile(join(root,'tiplinks',name+'.mjs'),'utf8');
 for(const [a,b] of Object.entries({'opening-six-landforms-paint':'opening-six-landforms-paint-v1','cluster-world':'cluster-world-v1','coastal-landscape':'coastal-landscape-v2','landform-character-paint':'landform-character-paint-v2'}))source=source.replaceAll("'./"+a+".mjs'","'./"+b+".mjs'");
 await writeFile(join(dist,'tiplinks',name+'.mjs'),source);
}
await writeFile(join(dist,'lab/main-tiplinks-cluster-v15.mjs'),fairwayV13.replaceAll('cluster-v13.generated.mjs','cluster-v15.generated.mjs').replaceAll('fairway-coastal-cluster-v2.mjs','architectural-integration-cluster-v12.mjs'));

// V16: Hole 3 terrain seam resolution only. The other five data modules and
// V14 camera implementation are reused without changing their bytes.
await writeFile(join(dist,'tiplinks/summit-g9.generated.mjs'),js('data',summitSeam));
await writeFile(join(dist,'tiplinks/cluster-v16.generated.mjs'),seamNames.map((name,i)=>"import {data as h"+i+"} from './"+name+".generated.mjs';").join('\n')+"\nexport const clusterData={packages:[...h0.packages,...h1.packages,...h2.packages,...h3.packages,...h4.packages,...h5.packages],artifacts:[...h0.artifacts,...h1.artifacts,...h2.artifacts,...h3.artifacts,...h4.artifacts,...h5.artifacts],admitted:[...h0.admitted,...h1.admitted,...h2.admitted,...h3.admitted,...h4.admitted,...h5.admitted]};\n");
for(const name of ['architectural-integration-v13','architectural-integration-cluster-v13']){
 let source=await readFile(join(root,'tiplinks',name+'.mjs'),'utf8');
 for(const [a,b] of Object.entries({'opening-six-landforms-paint':'opening-six-landforms-paint-v1','cluster-world':'cluster-world-v1','coastal-landscape':'coastal-landscape-v2','landform-character-paint':'landform-character-paint-v2'}))source=source.replaceAll("'./"+a+".mjs'","'./"+b+".mjs'");
 await writeFile(join(dist,'tiplinks',name+'.mjs'),source);
}
await writeFile(join(dist,'lab/main-tiplinks-cluster-v16.mjs'),fairwayV13.replaceAll('cluster-v13.generated.mjs','cluster-v16.generated.mjs').replaceAll('fairway-coastal-cluster-v2.mjs','architectural-integration-cluster-v13.mjs'));

await cp(join(dist,'lab/lab.css'),join(dist,'lab/lab-tiplinks-v2.css'));
// V17: character-preserving terrain joins on H1, H2 and H4–6, H3 exact.
for(const [i,name] of standardNames.entries())if(i!==2)await writeFile(join(dist,'tiplinks/'+name+'.generated.mjs'),js('data',{packages:[standardData.packages[i]],artifacts:[standardData.artifacts[i]],admitted:[standardData.admitted[i]]}));
await writeFile(join(dist,'tiplinks/cluster-v17.generated.mjs'),standardNames.map((name,i)=>"import {data as h"+i+"} from './"+name+".generated.mjs';").join('\n')+"\nexport const clusterData={packages:[...h0.packages,...h1.packages,...h2.packages,...h3.packages,...h4.packages,...h5.packages],artifacts:[...h0.artifacts,...h1.artifacts,...h2.artifacts,...h3.artifacts,...h4.artifacts,...h5.artifacts],admitted:[...h0.admitted,...h1.admitted,...h2.admitted,...h3.admitted,...h4.admitted,...h5.admitted]};\n");
for(const name of ['architectural-standard-v14','architectural-standard-cluster-v14']){
 let source=await readFile(join(root,'tiplinks',name+'.mjs'),'utf8');
 for(const [a,b] of Object.entries({'opening-six-landforms-paint':'opening-six-landforms-paint-v1','cluster-world':'cluster-world-v1','coastal-landscape':'coastal-landscape-v2','landform-character-paint':'landform-character-paint-v2'}))source=source.replaceAll("'./"+a+".mjs'","'./"+b+".mjs'");
 await writeFile(join(dist,'tiplinks',name+'.mjs'),source);
}
await writeFile(join(dist,'lab/main-tiplinks-cluster-v17.mjs'),fairwayV13.replaceAll('cluster-v13.generated.mjs','cluster-v17.generated.mjs').replaceAll('fairway-coastal-cluster-v2.mjs','architectural-standard-cluster-v14.mjs'));

// V18 adds only H7–9; retain every V17 package and controller byte.
for(const [i,name] of frontNames.entries())await writeFile(join(dist,'tiplinks/'+name+'.generated.mjs'),js('data',{packages:[frontData.packages[i]],artifacts:[frontData.artifacts[i]],admitted:[frontData.admitted[i]]}));
await writeFile(join(dist,'tiplinks/cluster-v18.generated.mjs'),"import {clusterData as prev} from './cluster-v17.generated.mjs';\n"+frontNames.map((name,i)=>"import {data as h"+i+"} from './"+name+".generated.mjs';").join('\n')+"\nexport const clusterData={packages:[...prev.packages,...h0.packages,...h1.packages,...h2.packages],artifacts:[...prev.artifacts,...h0.artifacts,...h1.artifacts,...h2.artifacts],admitted:[...prev.admitted,...h0.admitted,...h1.admitted,...h2.admitted]};\n");
for(const name of ['front-nine','front-nine-cluster']){
 let source=await readFile(join(root,'tiplinks',name+'.mjs'),'utf8');
 for(const [a,b] of Object.entries({'opening':'opening-g2','opening-six-landforms-paint':'opening-six-landforms-paint-v1','cluster-world':'cluster-world-v1','coastal-landscape':'coastal-landscape-v2','landform-character-paint':'landform-character-paint-v2'}))source=source.replaceAll("'./"+a+".mjs'","'./"+b+".mjs'");
 await writeFile(join(dist,'tiplinks',name+'.mjs'),source);
}
await writeFile(join(dist,'lab/main-tiplinks-cluster-v18.mjs'),fairwayV13.replaceAll('cluster-v13.generated.mjs','cluster-v18.generated.mjs').replaceAll('fairway-coastal-cluster-v2.mjs','front-nine-cluster.mjs'));

// V19 replaces only H7–9 with the approved coastal corridors; retain V17 and V18.
for(const [i,name] of coastalNames.entries())await writeFile(join(dist,'tiplinks/'+name+'.generated.mjs'),js('data',{packages:[coastalData.packages[i]],artifacts:[coastalData.artifacts[i]],admitted:[coastalData.admitted[i]]}));
await writeFile(join(dist,'tiplinks/cluster-v19.generated.mjs'),"import {clusterData as prev} from './cluster-v17.generated.mjs';\n"+coastalNames.map((name,i)=>"import {data as h"+i+"} from './"+name+".generated.mjs';").join('\n')+"\nexport const clusterData={packages:[...prev.packages,...h0.packages,...h1.packages,...h2.packages],artifacts:[...prev.artifacts,...h0.artifacts,...h1.artifacts,...h2.artifacts],admitted:[...prev.admitted,...h0.admitted,...h1.admitted,...h2.admitted]};\n");
for(const name of ['coastal-corridor','coastal-corridor-cluster']){
 let source=await readFile(join(root,'tiplinks',name+'.mjs'),'utf8');
 for(const [a,b] of Object.entries({'opening':'opening-g2','opening-six-landforms-paint':'opening-six-landforms-paint-v1','cluster-world':'cluster-world-v1','coastal-landscape':'coastal-landscape-v2','landform-character-paint':'landform-character-paint-v2'}))source=source.replaceAll("'./"+a+".mjs'","'./"+b+".mjs'");
 await writeFile(join(dist,'tiplinks',name+'.mjs'),source);
}
await writeFile(join(dist,'lab/main-tiplinks-cluster-v19.mjs'),fairwayV13.replaceAll('cluster-v13.generated.mjs','cluster-v19.generated.mjs').replaceAll('fairway-coastal-cluster-v2.mjs','coastal-corridor-cluster.mjs'));

const openingHtml=(await readFile(join(root,'lab/index.html'),'utf8'))
 .replace('TIPDaily — Course Lab','TIPDaily — TIPLinks')
 .replace('Playable Preview · V0.2B.6','Coastal Corridor · Reconstruction V0.1')
 .replace('src="../lab/main.mjs"','src="../lab/main-tiplinks-cluster-v19.mjs"')
 .replace('../lab/lab.css','../lab/lab-tiplinks-v2.css')
 .replace('>Course Lab</h1>','>TIPLinks</h1>')
 .replace('Two synthetic validation holes. Practice only.','Play Holes 1–9 on one continuous links landscape. Independent practice.')
 .replace('Choose a test hole','Choose a hole')
 .replace('‹ Course Lab','‹ TIPLinks')
 .replace('<option value="tail">8 mph tailwind</option>','<option value="tail">8 mph tailwind</option><option value="wsw">8 mph WSW (prevailing)</option>');
await writeFile(join(dist,'tiplinks/index.html'),openingHtml);
// The approved Atlantic V0.4 study is now a separate playable review graph.
// Keep the V19 entry point and all historic sealed data intact for comparison.
for(const [i,name] of atlanticV04Names.entries())await writeFile(join(dist,'tiplinks/'+name+'.generated.mjs'),js('data',{packages:[atlanticV04Data.packages[i]],artifacts:[atlanticV04Data.artifacts[i]],admitted:[atlanticV04Data.admitted[i]]}));
await writeFile(join(dist,'tiplinks/cluster-v20.generated.mjs'),"import {clusterData as prev} from './cluster-v17.generated.mjs';\n"+atlanticV04Names.map((name,i)=>"import {data as h"+i+"} from './"+name+".generated.mjs';").join('\n')+"\nexport const clusterData={packages:[...prev.packages.slice(0,5),...h0.packages,...h1.packages,...h2.packages,...h3.packages],artifacts:[...prev.artifacts.slice(0,5),...h0.artifacts,...h1.artifacts,...h2.artifacts,...h3.artifacts],admitted:[...prev.admitted.slice(0,5),...h0.admitted,...h1.admitted,...h2.admitted,...h3.admitted]};\n");
for(const name of ['atlantic-v04-terrain','atlantic-holes-v04','atlantic-world-v04','atlantic-coast-v04','atlantic-cluster-v04']){
 let source=await readFile(join(root,'tiplinks',name+'.mjs'),'utf8');
 for(const [a,b] of Object.entries({'opening':'opening-g2','opening-six-landforms-paint':'opening-six-landforms-paint-v1','landform-character-paint':'landform-character-paint-v2'}))source=source.replaceAll("'./"+a+".mjs'","'./"+b+".mjs'");
 await writeFile(join(dist,'tiplinks',name+'.mjs'),source);
}
const v20Controller=fairwayV13.replaceAll('cluster-v13.generated.mjs','cluster-v20.generated.mjs').replaceAll('fairway-coastal-cluster-v2.mjs','atlantic-cluster-v04.mjs').replace("const opening=/\\/tiplinks\\/(?:index\\.html)?$/","const opening=/\\/tiplinks-atlantic\\/(?:index\\.html)?$/");
if(!v20Controller.includes('tiplinks-atlantic'))throw Error('Missing V20 route');
await writeFile(join(dist,'lab/main-tiplinks-cluster-v20.mjs'),v20Controller);
await mkdir(join(dist,'tiplinks-atlantic'),{recursive:true});
await writeFile(join(dist,'tiplinks-atlantic/index.html'),openingHtml.replace('Coastal Corridor · Reconstruction V0.1','Atlantic Corridor · Playable Review V0.1').replace('main-tiplinks-cluster-v19.mjs','main-tiplinks-cluster-v20.mjs').replace('Play Holes 1–9 on one continuous links landscape. Independent practice.','Play the opening five and rebuilt Atlantic holes 6–9. Independent practice.'));

// V21 is architectural refinement on the same V20 connected estate.
// The V20 route remains available unchanged for before/after comparisons.
for(const [i,name] of architectureNames.entries())await writeFile(join(dist,'tiplinks/'+name+'.generated.mjs'),js('data',{packages:[architectureData.packages[i]],artifacts:[architectureData.artifacts[i]],admitted:[architectureData.admitted[i]]}));
await writeFile(join(dist,'tiplinks/cluster-v21.generated.mjs'),"import {clusterData as prev} from './cluster-v20.generated.mjs';\n"+architectureNames.map((name,i)=>"import {data as h"+i+"} from './"+name+".generated.mjs';").join('\n')+"\nexport const clusterData={packages:[...prev.packages.slice(0,5),...h0.packages,...h1.packages,...h2.packages,...h3.packages],artifacts:[...prev.artifacts.slice(0,5),...h0.artifacts,...h1.artifacts,...h2.artifacts,...h3.artifacts],admitted:[...prev.admitted.slice(0,5),...h0.admitted,...h1.admitted,...h2.admitted,...h3.admitted]};\n");
for(const name of ['atlantic-architecture-v01','atlantic-architecture-cluster-v01']){
 let source=await readFile(join(root,'tiplinks',name+'.mjs'),'utf8');
 for(const [a,b] of Object.entries({'opening-six-landforms-paint':'opening-six-landforms-paint-v1','landform-character-paint':'landform-character-paint-v2'}))source=source.replaceAll("'./"+a+".mjs'","'./"+b+".mjs'");
 await writeFile(join(dist,'tiplinks',name+'.mjs'),source);
}
const v21Controller=v20Controller.replaceAll('cluster-v20.generated.mjs','cluster-v21.generated.mjs').replaceAll('atlantic-cluster-v04.mjs','atlantic-architecture-cluster-v01.mjs').replace('tiplinks-atlantic','tiplinks-atlantic-architecture');
await writeFile(join(dist,'lab/main-tiplinks-cluster-v21.mjs'),v21Controller);
await mkdir(join(dist,'tiplinks-atlantic-architecture'),{recursive:true});
await writeFile(join(dist,'tiplinks-atlantic-architecture/index.html'),openingHtml.replace('Coastal Corridor · Reconstruction V0.1','Atlantic Corridor · Architectural Refinement V0.1').replace('main-tiplinks-cluster-v19.mjs','main-tiplinks-cluster-v21.mjs').replace('Play Holes 1–9 on one continuous links landscape. Independent practice.','Play the opening nine with refined Atlantic fairways and greens. Independent practice.'));

// V22: review-only sequential practice and whole-estate inspection.
let reviewController=v21Controller.replace('tiplinks-atlantic-architecture','tiplinks-review');
reviewController=update(reviewController,"import {labData}","import {nextReviewSetup} from './review-progression.mjs';\nimport {labData}");
reviewController=update(reviewController,"el('result').hidden=true;","el('result').hidden=true;el('next-hole').hidden=true;el('next-hole').disabled=false;");
reviewController=update(reviewController,"el('result').hidden=false;text('score-value'","el('result').hidden=false;const next=nextReviewSetup(catalog.list,lastSetup,true);el('next-hole').hidden=!next;if(next)text('next-hole','Next hole · '+(catalog.list.findIndex(h=>h.slug===next.slug)+1));text('result-heading',next?'Hole complete': 'Hole 9 complete · End of front nine');if(el('stage').classList.contains('expanded'))expand(false);el('result').scrollIntoView({block:'nearest'});text('score-value'");
reviewController=update(reviewController,"for(const id of ['again','reset'])","el('next-hole').onclick=()=>{const next=nextReviewSetup(catalog.list,lastSetup,!!current?.complete);if(!next||animating||el('next-hole').disabled)return;el('next-hole').disabled=true;choose(next.slug);el('tee').value=next.teeId;el('pin').value=next.pinId;start(next)};\nfor(const id of ['again','reset'])");
await cp(join(root,'lab/review-progression.mjs'),join(dist,'lab/review-progression.mjs'));
await writeFile(join(dist,'lab/main-tiplinks-review.mjs'),reviewController);
await mkdir(join(dist,'tiplinks-review'),{recursive:true});
const reviewHtml=openingHtml.replace('Coastal Corridor · Reconstruction V0.1','Front Nine · Architectural Review V0.1').replace('main-tiplinks-cluster-v19.mjs','main-tiplinks-review.mjs').replace('Play Holes 1–9 on one continuous links landscape. Independent practice.','Choose any hole or start at Hole 1. After holing out, continue to the next hole with the same practice conditions.').replace('<h2>Hole complete</h2>','<h2 id="result-heading">Hole complete</h2>').replace('<button id="again" class="tip-button tip-button--primary tip-button--block"','<button id="next-hole" class="tip-button tip-button--primary tip-button--block" type="button" hidden>Next hole</button><button id="again" class="tip-button tip-button--secondary tip-button--block"').replace('<div id="holes"','<p><a href="../estate/">Explore full estate / download plan</a></p><div id="holes"');
await writeFile(join(dist,'tiplinks-review/index.html'),reviewHtml);
await mkdir(join(dist,'estate'),{recursive:true});
for(const p of ['index.html','main.mjs','model.mjs','plan.mjs','viewer.mjs','review.css'])await cp(join(root,'estate',p),join(dist,'estate',p));
const routingReview=JSON.parse(await readFile(join(root,'docs/routing-v03-data.json'),'utf8'));
const proposed=routingReview.V03.slice(9).map(r=>({n:r.n,par:r.par,yards:r.yards,points:r.coords}));
await writeFile(join(dist,'estate/proposed.generated.mjs'),js('proposed',proposed));

// V23: independent sealed bunker architecture revision; V22 remains a baseline.
for(const [i,name] of bunkerNames.entries())await writeFile(join(dist,'tiplinks/'+name+'.generated.mjs'),js('data',{packages:[bunkerData.packages[i]],artifacts:[bunkerData.artifacts[i]],admitted:[bunkerData.admitted[i]]}));
await writeFile(join(dist,'tiplinks/cluster-v23.generated.mjs'),bunkerNames.map((name,i)=>"import {data as h"+i+"} from './"+name+".generated.mjs';").join('\n')+"\nconst holes=["+bunkerNames.map((_,i)=>'h'+i).join(',')+"];\nexport const clusterData=Object.fromEntries(['packages','artifacts','admitted'].map(k=>[k,holes.flatMap(h=>h[k])]));\n");
for(const name of ['bunker-architecture-v10','bunker-architecture-cluster-v10']){
 let source=await readFile(join(root,'tiplinks',name+'.mjs'),'utf8');
 source=source.replaceAll("'./opening-six-landforms-paint.mjs'","'./opening-six-landforms-paint-v1.mjs'");
 await writeFile(join(dist,'tiplinks',name+'.mjs'),source);
}
await mkdir(join(dist,'tiplinks-bunkers'),{recursive:true});
await writeFile(join(dist,'lab/main-tiplinks-bunkers.mjs'),reviewController.replaceAll('cluster-v21.generated.mjs','cluster-v23.generated.mjs').replaceAll('atlantic-architecture-cluster-v01.mjs','bunker-architecture-cluster-v10.mjs').replaceAll('tiplinks-review','tiplinks-bunkers'));
await writeFile(join(dist,'tiplinks-bunkers/index.html'),reviewHtml.replace('Front Nine · Architectural Review V0.1','Front Nine · Bunker Architecture V1.0').replace('main-tiplinks-review.mjs','main-tiplinks-bunkers.mjs').replace('../estate/','../estate-bunkers/'));
await mkdir(join(dist,'estate-bunkers'),{recursive:true});
for(const p of ['index.html','main.mjs','model.mjs','plan.mjs','viewer.mjs','review.css','proposed.generated.mjs']){
 let content=await readFile(join(dist,'estate',p),'utf8');
 content=content.replaceAll('cluster-v21.generated.mjs','cluster-v23.generated.mjs').replaceAll('atlantic-architecture-cluster-v01.mjs','bunker-architecture-cluster-v10.mjs').replaceAll('../tiplinks-review/','../tiplinks-bunkers/').replaceAll('FULL ESTATE REVIEW V0.1','BUNKER ARCHITECTURE V1.0').replaceAll('Full Estate Review V0.1','Bunker Architecture V1.0').replaceAll('TIPLinks-Full-Estate-Review-V0.1.png','TIPLinks-Bunker-Architecture-V1.0.png');
 await writeFile(join(dist,'estate-bunkers',p),content);
}
// V24: two isolated package revisions; preserve seven V23 holes and all old routes.
for(const [i,name] of headlandNames.entries())await writeFile(join(dist,'tiplinks/'+name+'.generated.mjs'),js('data',{packages:[headlandData.packages[i]],artifacts:[headlandData.artifacts[i]],admitted:[headlandData.admitted[i]]}));
await writeFile(join(dist,'tiplinks/cluster-v24.generated.mjs'),"import {clusterData as prev} from './cluster-v23.generated.mjs';\n"+headlandNames.map((name,i)=>"import {data as h"+i+"} from './"+name+".generated.mjs';").join('\n')+"\nexport const clusterData=Object.fromEntries(['packages','artifacts','admitted'].map(k=>[k,prev[k].map((v,i)=>i===2?h0[k][0]:i===5?h1[k][0]:v)]));\n");
for(const name of ['headland-architecture-v01','headland-architecture-cluster-v01','headland-world-v01','headland-terrain-v01']){
 let source=await readFile(join(root,'tiplinks',name+'.mjs'),'utf8');
 source=source.replaceAll("'./opening-six-landforms-paint.mjs'","'./opening-six-landforms-paint-v1.mjs'");
 await writeFile(join(dist,'tiplinks',name+'.mjs'),source);
}
await mkdir(join(dist,'tiplinks-headland'),{recursive:true});
await writeFile(join(dist,'lab/main-tiplinks-headland.mjs'),reviewController.replaceAll('cluster-v21.generated.mjs','cluster-v24.generated.mjs').replaceAll('atlantic-architecture-cluster-v01.mjs','headland-architecture-cluster-v01.mjs').replaceAll('tiplinks-review','tiplinks-headland'));
await writeFile(join(dist,'tiplinks-headland/index.html'),reviewHtml.replace('Front Nine · Architectural Review V0.1','Front Nine · Summit & Headland Refinement V1.0').replace('main-tiplinks-review.mjs','main-tiplinks-headland.mjs').replace('../estate/','../estate-headland/'));
await mkdir(join(dist,'estate-headland'),{recursive:true});
for(const p of ['index.html','main.mjs','model.mjs','plan.mjs','viewer.mjs','review.css','proposed.generated.mjs']){
 let content=await readFile(join(dist,'estate-bunkers',p),'utf8');
 content=content.replaceAll('cluster-v23.generated.mjs','cluster-v24.generated.mjs').replaceAll('bunker-architecture-cluster-v10.mjs','headland-architecture-cluster-v01.mjs').replaceAll('../tiplinks-bunkers/','../tiplinks-headland/').replaceAll('BUNKER ARCHITECTURE V1.0','SUMMIT & HEADLAND REFINEMENT V1.0').replaceAll('Bunker Architecture V1.0','Summit & Headland Refinement V1.0').replaceAll('TIPLinks-Bunker-Architecture-V1.0.png','TIPLinks-Summit-Headland-Refinement-V1.0.png').replace("import {playableHeight,coastX} from '../tiplinks/atlantic-v04-terrain.mjs';","import {coastX} from '../tiplinks/atlantic-v04-terrain.mjs';\nimport {estateHeight as playableHeight} from '../tiplinks/headland-terrain-v01.mjs';");
 await writeFile(join(dist,'estate-headland',p),content);
}
await versionHeadlandPreview(dist);
await publishAtlanticRidge(root,dist);
await publishEstateExpansion(root,dist);
await publishRoutingV06(root,dist);
const returnData=await compileLabs(returnSources,{geometryFor:returnGeometry});
await publishReturnAtlantic(root,dist,returnData);
await publishRoutingV07(root,dist);
const shelfData=await compileLabs(shelfSources,{geometryFor:shelfGeometry});
await publishAtlanticShelf(root,dist,shelfData);
const southernData=await compileLabs(southernModules.slice(9).map(m=>m.sources[0]),{geometryFor:s=>southernModules.find(m=>m.spec.holeId===s.holeId).geometryFor(s)});
await publishSouthernHeadland(root,dist,southernData);
const duneData=await compileLabs(hole13.sources,{geometryFor:hole13.geometryFor});
await publishDuneTraverse(root,dist,duneData);
const longDunesData=await compileLabs(hole14.sources,{geometryFor:hole14.geometryFor});
await publishLongDunes(root,dist,longDunesData);
const crossDuneData=await compileLabs([...extended14.sources,...hole15.sources],{geometryFor:s=>s.localNumber===14?extended14.geometryFor(s):hole15.geometryFor(s)});
await publishCrossDune(root,dist,crossDuneData);
const saddleData=await compileLabs(hole16.sources,{geometryFor:hole16.geometryFor});
await publishSaddle(root,dist,saddleData);
const risingDiagonalData=await compileLabs(hole17.sources,{geometryFor:hole17.geometryFor});
await publishRisingDiagonal(root,dist,risingDiagonalData);
const homewardRidgeData=await compileLabs(hole18.sources,{geometryFor:hole18.geometryFor});
await publishHomewardRidge(root,dist,homewardRidgeData);
const backNineFairwayData=await publishBackNineFairway(root,dist);
const backNineGreenData=await publishBackNineGreen(root,dist);
const backNineBunkerData=await publishBackNineBunkers(root,dist);
await publishEstateVegetation(root,dist);
await publishDailyWeather(root,dist);
await publishPartnerEvent(root,dist);
await publishTIPLinksPlayer(root,dist);
await publishTIPLinksJourney(root,dist);
await publishTIPLinksRound(root,dist);
await publishTIPLinksPersistence(root,dist);
await publishTIPLinksPlayerFlow(root,dist);
await publishTIPLinksDailyTouch(root,dist);
await publishPublicPartnership(root,dist);
await writeFile(join(dist,'.nojekyll'),'');
const hashes={};
async function walk(dir){
 for(const e of (await readdir(dir,{withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name))){
  const p=join(dir,e.name);
  if(e.isDirectory()) await walk(p);
  else hashes[relative(dist,p).split('\\').join('/')]=createHash('sha256').update(await readFile(p)).digest('hex');
 }
}
await walk(dist);
await writeFile(join(dist,'artifact-manifest.json'),JSON.stringify({displayVersion:release.displayVersion,engineReference:release.engineReference,tipCoreVersion:release.tipCoreVersion,pinnedCoreCommit:release.pinnedCoreCommit,courseContract:release.courseContract,engine:release.engine,labAdmission:labData.admitted,connectedProofAdmission:connectedData.admitted,tipLinksAdmission:[...standardData.admitted,...coastalData.admitted],tipLinksAtlanticAdmission:[...standardData.admitted.slice(0,5),...atlanticV04Data.admitted],tipLinksAtlanticArchitectureAdmission:[...standardData.admitted.slice(0,5),...architectureData.admitted],tipLinksBunkerArchitectureAdmission:bunkerData.admitted,tipLinksHole10Admission:returnData.admitted,tipLinksHole11Admission:shelfData.admitted,tipLinksSouthernHeadlandAdmission:southernData.admitted,tipLinksDuneTraverseAdmission:duneData.admitted,tipLinksLongDunesAdmission:longDunesData.admitted,tipLinksCrossDuneAdmission:crossDuneData.admitted,tipLinksSaddleAdmission:saddleData.admitted,tipLinksRisingDiagonalAdmission:risingDiagonalData.admitted,tipLinksHomewardRidgeAdmission:homewardRidgeData.admitted,tipLinksBackNineFairwayAdmission:backNineFairwayData.admitted,tipLinksBackNineGreenAdmission:backNineGreenData.admitted,tipLinksBackNineBunkerAdmission:backNineBunkerData.admitted,tipLinksHeadlandAdmission:bunkerData.admitted.map((v,i)=>i===2?headlandData.admitted[0]:i===5?headlandData.admitted[1]:v),sha256:hashes},null,2)+'\n');
console.log('Built preview-only dist/ ('+Object.keys(hashes).length+' files + integrity manifest).');
