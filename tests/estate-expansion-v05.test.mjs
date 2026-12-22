import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {estateHeight,coastX,SITE,ridgePoint,fieldDistance} from '../tiplinks/estate-expansion-v05.mjs';
import {estateHeight as previousHeight} from '../tiplinks/atlantic-ridge-terrain-v10.mjs';
import {coastX as previousCoast} from '../tiplinks/atlantic-v04-terrain.mjs';
import {modules,clusterView} from '../tiplinks/estate-expansion-cluster-v05.mjs';
import {clusterView as priorView} from '../tiplinks/atlantic-ridge-cluster-v10.mjs';
import {proposed} from '../tiplinks/routing-v05.mjs';
import {studies,oceanSightline} from '../tiplinks/routing-v05-study.mjs';
import {clusterData} from '../dist/tiplinks/cluster-v24-1.generated.mjs';
import {createLabCatalog,ENGINE,PROVIDER} from '../construction/provider.mjs';
import {groundAt} from '../construction/geometry.mjs';
import {shotCamera} from '../engine/releases/0.1.0/core/controls.mjs';
import {createRound} from '../engine/releases/0.1.0/index.mjs';
import {flyoverPath,flyoverCamera} from '../gameplay/cameras.mjs';
import * as C from '../vendor/tipcore-course/course/1.0.0/index.mjs';
const c=await createLabCatalog(clusterData);
const open=n=>c.open({slug:'tiplinks-hole-'+n,teeId:'standard',pinId:'centre',windModel:'fixed'});
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function samples(r){
 return r.points.slice(1).flatMap((b,i)=>{const a=r.points[i],n=Math.ceil(dist(a,b)/3);return Array.from({length:n+1},(_,j)=>[a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n])});
}
test('great ridge occupies the front-nine interior, is continuous, and preserves old north coast',()=>{
 let raised=0;
 for(let x=350;x<=1400;x+=10)for(let z=100;z<=800;z+=10)if(estateHeight(x,z)-previousHeight(x,z)>=10)raised+=100;
 assert.ok(raised>170000,'broad raised mass (not narrow spine)');
 for(const x of [530,650,790,920,1050,1175,1300]){
  const p=ridgePoint(x),h=estateHeight(x,p.z);
  assert.ok(h>=38,'sustained inland crest');assert.ok(h>previousHeight(x,p.z)+(x<1300?14:10),'clear increase from V1.0');
  console.log('ridge',x,p.z,h.toFixed(1));
 }
 for(let z=0;z<=1370;z+=5){assert.equal(coastX(z),previousCoast(z));assert.equal(estateHeight(coastX(z),z),previousHeight(coastX(z),z))}
 assert.equal(estateHeight(337.1168028053053,167.5266394885121),previousHeight(337.1168028053053,167.5266394885121));
 console.log('raised area over 10 m:',raised,'m²');
});
test('southern expansion bends coast continuously, new headland dry and sea-facing',()=>{
 assert.equal(SITE.depth,1770);assert.ok(previousCoast(1600)-coastX(1600)>110);
 for(let z=1370;z<=1880;z+=2){
  assert.ok(Math.abs(coastX(z+2)-coastX(z))<4);
  assert.ok(estateHeight(coastX(z)-15,z)<0);
  assert.ok(estateHeight(coastX(z)+25,z)>0);
 }
 assert.ok(estateHeight(455,1608)>30);
 assert.ok(oceanSightline(455,1608).visible,'12 green site has westward Atlantic sightline');
 assert.equal(estateHeight(1000,1020),previousHeight(1000,1020));
});
test('proposed route envelopes do not intersect, stay on land, and are screened for steep terrain',()=>{
 assert.equal(proposed.length,9);assert.deepEqual(proposed.map(r=>r.n),[10,11,12,13,14,15,16,17,18]);
 const stats=studies();
 for(const r of stats){
  assert.ok(r.min>5);assert.ok(r.shoreClearance>95);assert.ok(r.fieldClearance>20);assert.ok(r.steepPercent<8,'corridor '+r.n+' needs renewed study');
 }
 const points=proposed.map(samples);
 for(let i=0;i<points.length;i++)for(let j=i+1;j<points.length;j++){
  let min=Infinity;for(const a of points[i])for(const b of points[j])min=Math.min(min,dist(a,b));
  assert.ok(min>(proposed[i].width+proposed[j].width)/2,'provisional envelopes overlap '+proposed[i].n+'/'+proposed[j].n);
 }
 assert.ok(proposed[2].points.at(-1)[1]>1550);assert.ok(proposed[3].points[0][1]>1550);
 assert.equal(proposed[3].par,5);assert.ok(proposed[3].yards>=590);assert.ok(proposed[4].yards>500);
 assert.equal(proposed.reduce((s,r)=>s+r.yards,3345),7334);
 console.table(stats.map(r=>({hole:r.n,yards:r.yards,tee:r.teeElevation.toFixed(1),green:r.greenElevation.toFixed(1),steep:r.steepPercent.toFixed(1)})));
});
test('all nine approved physical fields and packages remain unchanged',async()=>{
 for(let i=0;i<9;i++){
  const a=await open(i+1),m=modules[i],g=a.geometry,b=g.bounds,view=clusterView(a,c),prior=priorView(a,c);
  await C.assertCompatible(a.pkg,ENGINE,PROVIDER);
  assert.equal(a.pkg.manifestSha256,clusterData.packages[i].manifestSha256);
  for(let x=b.minX;x<=b.maxX;x+=5)for(let z=b.minZ;z<=b.maxZ;z+=5){
   const w=m.toWorld(x,z);assert.equal(estateHeight(w.x,w.z),previousHeight(w.x,w.z));
   assert.ok(Math.abs(view.ground(x,z)-groundAt(g,x,z))<1e-8);
  }
  const p=a.slot.pinPosition,t=a.slot.teePosition,heading=Math.atan2(p.z-t.z,p.x-t.x);
  assert.deepEqual(shotCamera(t,view.ground,heading,false,false),shotCamera(t,prior.ground,heading,false,false));
  const path=flyoverPath(a.course,t,{direct:a.pkg.manifest.holes[0].par===3});
  for(const progress of [0,.15,.35,.6,.85,1]){
   const v=flyoverCamera(a.course,path,progress,.7);assert.ok(v.eye[1]>view.ground(v.eye[0],v.eye[2]),'camera clear H'+(i+1));
  }
  const club=i===5?'4 Hybrid':a.pkg.manifest.holes[0].par===3?'6 Iron':'Driver',power=i===5?.8:1;
  const run=()=>{const r=createRound(a.course,a.setup);assert.ok(r.hit(club,power,heading,0));let n=0;while(['air','roll','drop'].includes(r.state.ball.mode)&&n++<21600)r.step();assert.ok(n<21600);return r};
  const shot=run();assert.deepEqual(shot.state,run().state);if(i===5)assert.equal(shot.getLie().surface,'green');
 }
});
test('topo/aerial model matches composed playing scenery and no additional packages',async()=>{
 const a=await import('../dist/estate-v05/model.mjs'),b=await import('../dist/estate-ridge/model.mjs');
 await a.loadTerrain();await b.loadTerrain();
 assert.deepEqual(a.routes.filter(r=>r.status==='built'),b.routes.filter(r=>r.status==='built'));
 assert.equal(a.routes.length,18);assert.equal(a.routes.filter(r=>r.status==='proposed').length,9);assert.equal(a.SITE.depth,1770);
 const v=clusterView(await open(5),c),m=modules[4];
 for(const p of [ridgePoint(650),ridgePoint(920),ridgePoint(1175),{x:455,z:1608},{x:500,z:1700}]){
  const q=m.fromWorld({x:p.x,y:0,z:p.z});assert.ok(Math.abs(a.elevation(p.x,p.z)-v.ground(q.x,q.z)-m.spec.transform.translation.y)<1e-6);
 }
 const s=await readFile(new URL('../dist/lab/main-tiplinks-estate-v05.mjs',import.meta.url),'utf8');
 assert.match(s,/cluster-v24-1\.generated\.mjs/);assert.match(s,/estate-expansion-cluster-v05\.mjs/);
 assert.equal(clusterData.packages.length,9);
});
