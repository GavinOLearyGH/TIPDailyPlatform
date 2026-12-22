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
for(const p of ['lab/index.html','lab/lab.css','lab/main.mjs','construction/geometry.mjs','construction/provider.mjs','gameplay/swing.mjs','gameplay/reads.mjs','gameplay/cameras.mjs'])appFiles.push([p,p]);
for(const p of ['connected/world.mjs','tiplinks/opening.mjs','tiplinks/landscape.mjs','tiplinks/ascent.mjs','tiplinks/summit.mjs','tiplinks/descent.mjs','tiplinks/flag-identity.mjs','tiplinks/cluster.mjs','tiplinks/plan-v2.mjs'])appFiles.push([p,p]);
for(const p of ['index.html','terrain.css','model.mjs','plan.mjs','viewer.mjs','main.mjs'])appFiles.push(['terrain/'+p,'terrain/'+p]);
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
await cp(join(dist,'lab/main.mjs'),join(dist,'lab/main-tiplinks-g2.mjs'));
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
await cp(join(dist,'lab/main.mjs'),join(dist,'lab/main-tiplinks-cluster-v4.mjs'));
await cp(join(dist,'lab/lab.css'),join(dist,'lab/lab-tiplinks-v2.css'));
const openingHtml=(await readFile(join(root,'lab/index.html'),'utf8'))
 .replace('TIPDaily — Course Lab','TIPDaily — TIPLinks')
 .replace('Playable Preview · V0.2B.6','Hole 4 · The Descent · V0.1')
 .replace('src="../lab/main.mjs"','src="../lab/main-tiplinks-cluster-v4.mjs"')
 .replace('../lab/lab.css','../lab/lab-tiplinks-v2.css')
 .replace('>Course Lab</h1>','>TIPLinks</h1>')
 .replace('Two synthetic validation holes. Practice only.','Play Holes 1–4 on one continuous landscape. Independent practice.')
 .replace('Choose a test hole','Choose a hole')
 .replace('‹ Course Lab','‹ TIPLinks')
 .replace('<option value="tail">8 mph tailwind</option>','<option value="tail">8 mph tailwind</option><option value="wsw">8 mph WSW (prevailing)</option>');
await writeFile(join(dist,'tiplinks/index.html'),openingHtml);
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
await writeFile(join(dist,'artifact-manifest.json'),JSON.stringify({displayVersion:release.displayVersion,engineReference:release.engineReference,tipCoreVersion:release.tipCoreVersion,pinnedCoreCommit:release.pinnedCoreCommit,courseContract:release.courseContract,engine:release.engine,labAdmission:labData.admitted,connectedProofAdmission:connectedData.admitted,tipLinksAdmission:clusterData.admitted,sha256:hashes},null,2)+'\n');
console.log('Built preview-only dist/ ('+Object.keys(hashes).length+' files + integrity manifest).');
