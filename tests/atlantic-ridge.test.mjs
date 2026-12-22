import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {clusterData} from '../dist/tiplinks/cluster-v24-1.generated.mjs';
import {modules,clusterView as ridgeView} from '../tiplinks/atlantic-ridge-cluster-v10.mjs';
import {clusterView as oldView} from '../tiplinks/headland-architecture-cluster-v01.mjs';
import {ridgePoint,ridgeDelta,estateHeight} from '../tiplinks/atlantic-ridge-terrain-v10.mjs';
import {estateHeight as oldHeight} from '../tiplinks/headland-terrain-v01.mjs';
import {coastX} from '../tiplinks/atlantic-v04-terrain.mjs';
import {createLabCatalog,ENGINE,PROVIDER} from '../construction/provider.mjs';
import {groundAt} from '../construction/geometry.mjs';
import {shotCamera} from '../engine/releases/0.1.0/core/controls.mjs';
import {createRound} from '../engine/releases/0.1.0/index.mjs';
import {flyoverPath,flyoverCamera} from '../gameplay/cameras.mjs';
import * as C from '../vendor/tipcore-course/course/1.0.0/index.mjs';
const c=await createLabCatalog(clusterData);
const open=n=>c.open({slug:'tiplinks-hole-'+n,teeId:'standard',pinId:'centre',windModel:'fixed'});
const at=(s,v=0)=>{const p=ridgePoint(s,v);return estateHeight(p.x,p.z)};
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function settle(r){let n=0;while(['air','roll','drop'].includes(r.state.ball.mode)&&n++<21600)r.step();assert.ok(n<21600);return r.state.ball}
test('ridge rises as a continuous inland spine, with graded shoulders and fixed coast',()=>{
 const targets=[[80,57,61],[160,47,52],[240,35,41],[320,23,29],[400,13,18]];
 for(const [s,min,max] of targets){const h=at(s);assert.ok(h>=min&&h<=max,s+' m crest');const p=ridgePoint(s);console.log('crest',s,'m',h.toFixed(2),'was',oldHeight(p.x,p.z).toFixed(2))}
 let previous=at(0),largestRise=0;
 for(let s=2;s<=480;s+=2){const h=at(s);assert.ok(Math.abs(h-previous)<1.5,'no along-spine terrain step');largestRise=Math.max(largestRise,h-previous);previous=h}
 assert.ok(largestRise<.65,'at most shallow natural saddle');
 for(let s=80;s<=400;s+=20){assert.ok(at(s)>at(s,-60));assert.ok(at(s)>at(s,60));for(let v=-120;v<=120;v+=2){const p=ridgePoint(s,v),q=ridgePoint(s,v+1);assert.ok(Math.abs(ridgeDelta(p.x,p.z)-ridgeDelta(q.x,q.z))<.85,'no shoulder cliff from added ridge')}}
 for(let z=0;z<=1550;z+=10){const x=coastX(z);assert.equal(estateHeight(x,z),oldHeight(x,z))}
});
test('nine sealed packages and every sampled field remain exactly the approved terrain',async()=>{
 const yardages=[294,482,167,411,536,195,450,376,434];
 for(let i=0;i<9;i++){
  const a=await open(i+1),m=modules[i],g=a.geometry,b=g.bounds;
  await C.assertCompatible(a.pkg,ENGINE,PROVIDER);
  assert.equal(a.pkg.manifestSha256,clusterData.packages[i].manifestSha256);
  assert.equal(a.pkg.manifest.holes[0].tees[0].yardage,yardages[i]);
  const view=ridgeView(a,c);
  for(let x=b.minX;x<=b.maxX;x+=7)for(let z=b.minZ;z<=b.maxZ;z+=7){
   const w=m.toWorld(x,z);assert.equal(ridgeDelta(w.x,w.z),0);
   assert.ok(Math.abs(view.ground(x,z)-groundAt(g,x,z))<1e-8);
  }
 }
 const current=JSON.parse(await readFile(new URL('../dist/artifact-manifest.json',import.meta.url)));
 for(const path of ['lab/main-tiplinks-ridge.mjs','estate-ridge/model.mjs']){
  const s=await readFile(new URL('../dist/'+path,import.meta.url),'utf8');
  assert.match(s,/cluster-v24-1\.generated\.mjs/);assert.match(s,/atlantic-ridge-cluster-v10\.mjs/);
 }
 assert.deepEqual(current.tipLinksHeadlandAdmission,clusterData.admitted);
});
test('5–7 unchanged gameplay cameras and shots, composed ridge, no tee/pin occlusion change',async()=>{
 for(const n of [5,6,7]){
  const a=await open(n),m=modules[n-1],b=oldView(a,c),v=ridgeView(a,c),p=a.slot.pinPosition,t=a.slot.teePosition;
  const heading=Math.atan2(p.z-t.z,p.x-t.x);
  const camera=shotCamera(t,a.course.ground,heading,false,false);
  const composed=shotCamera(t,v.ground,heading,false,false);for(const k of ["eye","target"])for(let i=0;i<3;i++)assert.ok(Math.abs(composed[k][i]-camera[k][i])<1e-8);
  const aimPath=flyoverPath(a.course,t,{direct:n===6});
  for(const progress of [0,.15,.35,.6,.85,1]){
   const view=flyoverCamera(a.course,aimPath,progress,.7);
   assert.ok(view.eye[1]>v.ground(view.eye[0],view.eye[2]),'camera clears ridge and playable ground H'+n);
  }
  // The exact same H6 centre sightline remains clear, and H5/H7 existing
  // tee-to-pin terrain (including all intervening fairway) is preserved.
  for(let d=0;d<=1;d+=.005){const x=t.x+d*(p.x-t.x),z=t.z+d*(p.z-t.z);assert.ok(Math.abs(v.ground(x,z)-b.ground(x,z))<1e-8)}
  for(const s of [80,160,240,320]){const w=ridgePoint(s),q=m.fromWorld({x:w.x,y:0,z:w.z});assert.ok(v.ground(q.x,q.z)>b.ground(q.x,q.z)+5,'shared ridge visible in same composed world');}
  const club=n===6?'4 Hybrid':'Driver',power=n===6?.8:1;
  const r=createRound(a.course,a.setup);assert.ok(r.hit(club,power,heading,0));settle(r);
  const r2=createRound(a.course,a.setup);assert.ok(r2.hit(club,power,heading,0));settle(r2);assert.deepEqual(r.state,r2.state);
  if(n===6){assert.equal(r.getLie().surface,'green');assert.equal(r.state.penalties,0)}
  console.log('H'+n+' camera samples + unchanged shot',r.getLie().surface);
 }
});
test('estate topo map/aerial sampler uses identical connected landscape and unchanged proposed routing',async()=>{
 const a=await import('../dist/estate-ridge/model.mjs'),b=await import('../dist/estate-headland-v11/model.mjs');
 await a.loadTerrain();await b.loadTerrain();
 assert.deepEqual(a.routes,b.routes);assert.equal(a.routes.reduce((s,r)=>s+r.yards,0),6347);
 const v=ridgeView(await open(5),c),m=modules[4];
 for(const s of [0,40,80,160,240,320,400,480]){const p=ridgePoint(s),q=m.fromWorld({x:p.x,y:0,z:p.z});assert.ok(Math.abs(a.elevation(p.x,p.z)-v.ground(q.x,q.z)-m.spec.transform.translation.y)<1e-6)}
});
