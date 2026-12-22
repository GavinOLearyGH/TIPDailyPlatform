import test from 'node:test';
import assert from 'node:assert/strict';
import {clusterData as old} from '../dist/tiplinks/cluster-v23.generated.mjs';
import {clusterData as now} from '../dist/tiplinks/cluster-v24.generated.mjs';
import {clusterData as preBunkers} from '../dist/tiplinks/cluster-v21.generated.mjs';
import {modules,sources} from '../tiplinks/headland-architecture-v01.mjs';
import {frames} from '../tiplinks/bunker-architecture-v10.mjs';
import {clusterView,placements} from '../tiplinks/headland-architecture-cluster-v01.mjs';
import {estateHeight} from '../tiplinks/headland-terrain-v01.mjs';
import {coastX,playableHeight} from '../tiplinks/atlantic-v04-terrain.mjs';
import {createLabCatalog,ENGINE,PROVIDER} from '../construction/provider.mjs';
import {contains,edgeDistance,slopeAt,groundAt,surfaceAt,validateTopology} from '../construction/geometry.mjs';
import {shotCamera} from '../engine/releases/0.1.0/core/controls.mjs';
import {createRound,Physics} from '../engine/releases/0.1.0/index.mjs';
import * as C from '../vendor/tipcore-course/course/1.0.0/index.mjs';
const before=await createLabCatalog(old),after=await createLabCatalog(now),older=await createLabCatalog(preBunkers);
const open=(n,pinId='centre',wind='calm')=>after.open({slug:'tiplinks-hole-'+n,teeId:'standard',pinId,wind,windModel:'fixed'});
const gap=(q,r)=>contains(q,r)?0:edgeDistance(q,r);
function settle(r){let n=0;while(['air','roll','drop'].includes(r.state.ball.mode)&&n++<21600)r.step();assert.ok(n<21600,'shot settled');return r.state.ball}
const aim=(p,t)=>Math.atan2(t.z-p.z,t.x-p.x);
test('only H3 and H6 sealed packages changed; engine, contract, layout, pins and other holes exact',async()=>{
 for(let i=0;i<9;i++){
  const a=await open(i+1),p=old.packages[i],q=now.packages[i],h=p.manifest.holes[0],k=q.manifest.holes[0];
  await C.assertCompatible(q,ENGINE,PROVIDER);
  assert.deepEqual(q.manifest.engine,p.manifest.engine);assert.deepEqual(q.manifest.layouts,p.manifest.layouts);assert.deepEqual(k.pins,h.pins);assert.equal(k.par,h.par);
  if(i!==2&&i!==5){assert.deepEqual(q,p);assert.deepEqual(now.artifacts[i],old.artifacts[i])}
  else assert.notEqual(q.manifestSha256,p.manifestSha256);
  if(i!==5)assert.deepEqual(k.tees,h.tees);
 }
 assert.ok(validateTopology(placements,placements.slice(1).map((p,i)=>[placements[i].holeId,p.holeId])));
});
test('H3 moved left pot catches realistic misses, has a flag-facing lip and preserves the right hazard/green',async()=>{
 const a=await open(3),g=a.geometry,b=before.overview(a.pkg.manifest.slug),pre=older.overview(a.pkg.manifest.slug),oldPot=b.surfaces.sand.at(-1),newPot=g.surfaces.sand.at(-1);
 assert.deepEqual(g.surfaces.sand[0],b.surfaces.sand[0]);
 for(const k of ['tee','green','surround','fairway','water','outOfBounds'])assert.deepEqual(g.surfaces[k],b.surfaces[k]);
 assert.deepEqual(newPot,oldPot.map(([x,z])=>[Math.round((x+2)*100)/100,Math.round((z+13)*100)/100]));
 const p=frames(sources[2],g).at(-1),dist=Math.min(...newPot.map(q=>gap(q,g.surfaces.green[0])));
 assert.ok(dist>3&&dist<5,'properly beside green');
 assert.ok(p.frontY-p.centreY>=1.4,'flagward lip');
 // No residual sand or earthworks at the abandoned portion of the old cut.
 let restored=0;
 for(let z=g.bounds.minZ;z<=g.bounds.maxZ;z++)for(let x=g.bounds.minX;x<=g.bounds.maxX;x++){
  const q=[x,z];if(contains(q,oldPot)&&gap(q,newPot)>7&&gap(q,g.surfaces.sand[0])>7){
   assert.equal(groundAt(g,x,z),groundAt(pre,x,z));assert.notEqual(surfaceAt(g,x,z),'sand');restored++;
  }
 }
 assert.ok(restored>5);
 const r=createRound(a.course,a.setup),target={x:p.c[0],z:p.c[1]};
 assert.ok(r.hit('6 Iron',.925,aim(r.state.ball,target),0));settle(r);assert.equal(r.getLie().surface,'sand');
 let escaped=false;for(const h of [Math.atan2(-p.dir[1],-p.dir[0]),Math.atan2(p.dir[0],-p.dir[1]),Math.atan2(-p.dir[0],p.dir[1])])for(const power of [.35,.55,.75,1]){
  const q=createRound(a.course,a.setup);q.state.ball=Physics.newBall(target,a.course.ground);q.state.teed=false;q.hit('SW',power,h,0);settle(q);if(!q.state.penalties&&q.getLie().surface!=='sand')escaped=true;
 }assert.ok(escaped,'recovery possible');
 const normal=createRound(a.course,a.setup);normal.hit('6 Iron',1,aim(normal.state.ball,a.slot.pinPosition),0);settle(normal);assert.equal(normal.getLie().surface,'green');
 console.log('H3 bunker edge gap m',dist.toFixed(2),'face m',(p.frontY-p.centreY).toFixed(2),'restored vertices',restored);
});
test('H6 moves to a real higher crest, playable valley and exact original green/hazards',async()=>{
 const a=await open(6),g=a.geometry,b=before.overview(a.pkg.manifest.slug),t=a.slot.teePosition,p=a.slot.pinPosition,drop=(t.y-p.y)/.9144;
 assert.ok(drop>=35&&drop<=50);assert.equal(a.pkg.manifest.holes[0].tees[0].yardage,195);
 assert.equal(t.x,-6);assert.equal(t.z,-6);
 const valley=groundAt(g,96,0);assert.ok(valley<p.y-3&&valley>p.y-7);
 for(const k of ['green','surround','sand','water','outOfBounds'])assert.deepEqual(g.surfaces[k],b.surfaces[k]);
 for(let z=b.bounds.minZ;z<=b.bounds.maxZ;z++)for(let x=132;x<=b.bounds.maxX;x++)assert.equal(groundAt(g,x,z),groundAt(b,x,z));
 let count=0,max=0;
 for(let x=76;x<=130;x++)for(let z=-35;z<=35;z++)if(surfaceAt(g,x,z)==='fairway'&&g.surfaces.sand.every(r=>gap([x,z],r)>4)){count++;max=Math.max(max,slopeAt(g,x,z))}
 assert.ok(count>200);assert.ok(max<.20,'playable full width in valley');
 for(const pin of a.pkg.manifest.holes[0].pins)await open(6,pin.pinId);
 // Use the actual unchanged shot camera, not a higher inspection eye.
 const {eye}=shotCamera(t,a.course.ground,aim(t,p),false,false);
 const distance=Math.hypot(p.x-eye[0],p.z-eye[2]);let clearance=Infinity;
 for(let d=3;d<distance-2;d+=.25){
  const u=d/distance,x=eye[0]+u*(p.x-eye[0]),z=eye[2]+u*(p.z-eye[2]),y=eye[1]+u*(p.y-eye[1]);
  clearance=Math.min(clearance,y-a.course.ground(x,z));
 }
 assert.ok(clearance>.06,'actual tee camera can see green surface over the crest');
 console.log('H6 eye-to-green minimum clearance m',clearance.toFixed(2));
 const r=createRound(a.course,a.setup);r.hit('4 Hybrid',.8,aim(r.state.ball,p),0);settle(r);assert.equal(r.getLie().surface,'green');assert.equal(r.state.penalties,0);
 console.log('H6 vertical drop yd',drop.toFixed(2),'valley lowest sample',valley.toFixed(2),'max valley fairway grade',max.toFixed(3));
});
test('shared estate composed from exact package fields; fixed coast and continuous H6 seam',async()=>{
 const a=await open(6),view=clusterView(a,after),g=a.geometry,b=g.bounds;assert.equal(view.layers.length,9);assert.equal(view.flags.length,8);
 for(const [x,z] of [[b.minX,0],[0,b.minZ],[0,b.maxZ],[b.maxX,0],[-6,-6],[96,0]])assert.ok(Math.abs(view.ground(x,z)-groundAt(g,x,z))<1e-8);
 for(let x=b.minX;x<=b.maxX;x+=5)for(const [z,d] of [[b.minZ,-1],[b.maxZ,1]])assert.ok(Math.abs(view.ground(x,z+d*.01)-view.ground(x,z))<.05);
 for(let z=0;z<=1550;z+=20){const x=coastX(z);assert.equal(estateHeight(x,z),playableHeight(x,z))}
 const estate=await import('../dist/estate-headland/model.mjs');await estate.loadTerrain();
 assert.deepEqual(estate.routes.map(r=>r.yards).slice(0,9),[294,482,167,411,536,195,450,376,434]);
 assert.equal(estate.routes.reduce((s,r)=>s+r.yards,0),6347);
});
