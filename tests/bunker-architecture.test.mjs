import test from 'node:test';
import assert from 'node:assert/strict';
import {clusterData as previous} from '../dist/tiplinks/cluster-v21.generated.mjs';
import {clusterData as published} from '../dist/tiplinks/cluster-v23.generated.mjs';
import {modules,sources,frames,refineGeometry} from '../tiplinks/bunker-architecture-v10.mjs';
import {clusterView,placements} from '../tiplinks/bunker-architecture-cluster-v10.mjs';
import {createLabCatalog,ENGINE,PROVIDER} from '../construction/provider.mjs';
import {contains,edgeDistance,groundAt,surfaceAt,slopeAt,validateTopology} from '../construction/geometry.mjs';
import {Physics,createRound} from '../engine/releases/0.1.0/index.mjs';
import * as C from '../vendor/tipcore-course/course/1.0.0/index.mjs';
import {nextReviewSetup} from '../lab/review-progression.mjs';
const old=await createLabCatalog(previous),cat=await createLabCatalog(published);
const gap=(q,r)=>contains(q,r)?0:edgeDistance(q,r);
const open=n=>cat.open({slug:'tiplinks-hole-'+n,teeId:'standard',pinId:'centre',windModel:'fixed'});
const heading=(p,q)=>Math.atan2(q.z-p.z,q.x-p.x);
function settle(r){let steps=0;while(['air','roll','drop'].includes(r.state.ball.mode)&&steps++<21600)r.step();assert.ok(steps<21600,'shot settles');return r.state.ball}
function place(a,q){const r=createRound(a.course,a.setup);r.state.ball=Physics.newBall(q,a.course.ground);r.state.teed=false;return r}
function rims(p,g){return [p.back,...[-1,1].map(sign=>{let t=.05;const dir=[-sign*p.dir[1],sign*p.dir[0]];while(t<40&&contains(p.c.map((v,k)=>v+t*dir[k]),p.ring))t+=.05;return p.c.map((v,k)=>v+t*dir[k])})].map(q=>({q,y:groundAt(g,...q)})).sort((a,b)=>a.y-b.y)}
test('all nine sealed packages retain exact routing, pins, tees, greens, layout, contract and connected topology',async()=>{
 assert.deepEqual(published.packages.map(p=>p.manifest.holes[0].tees[0].yardage),[294,482,167,411,536,188,450,376,434]);
 assert.equal(published.packages.reduce((t,p)=>t+p.manifest.holes[0].par,0),36);
 assert.ok(validateTopology(placements,placements.slice(1).map((p,i)=>[placements[i].holeId,p.holeId])));
 let total=0;
 for(let i=0;i<9;i++){
  const a=await open(i+1),before=old.overview(a.pkg.manifest.slug),g=a.geometry,pa=previous.packages[i].manifest,pb=a.pkg.manifest;
  await C.assertCompatible(a.pkg,ENGINE,PROVIDER);
  assert.equal(pb.contractVersion,'1.0.0');
  for(const k of ['frame','layouts','engine','modes','conditions','access','capabilities'])assert.deepEqual(pa[k],pb[k],k);
  for(const k of ['tees','pins','holeId','localNumber','par'])assert.deepEqual(pa.holes[0][k],pb.holes[0][k],k);
  for(const k of ['tee','fairway','surround','green','water','outOfBounds'])assert.deepEqual(before.surfaces[k],g.surfaces[k]);
  assert.deepEqual(before.surfaces.sand,g.surfaces.sand.slice(0,before.surfaces.sand.length));
  for(const k of ['bounds','aimPoints','trees','paths','pinZone','palette','waterLevel','flagColor'])assert.deepEqual(before[k],g[k]);
  assert.equal(C.canonicalJSON(refineGeometry(sources[i],before,modules[i])),C.canonicalJSON(g),'deterministic localized revision');
  const h=g.heightfield,b=g.bounds;let changes=0,steep=0,fair=0;
  for(let j=0;j<h.nz;j++)for(let k=0;k<h.nx;k++){
   const n=j*h.nx+k,x=b.minX+k,z=b.minZ+j,q=[x,z],dy=h.cm[n]-before.heightfield.cm[n];
   const lie=surfaceAt(g,x,z);if(lie==='fairway'){fair++;if(slopeAt(g,x,z)>.25&&slopeAt(g,x,z)>slopeAt(before,x,z)+.01)steep++}
   if(!dy)continue;changes++;
   assert.ok(i>=0&&j>1&&k>1&&j<h.nz-2&&k<h.nx-2,'boundary unchanged');
   assert.ok(g.surfaces.sand.some(r=>gap(q,r)<7),'only bunker-local work');
   assert.ok([...g.surfaces.green,...g.surfaces.tee,...g.surfaces.outOfBounds,...g.surfaces.water].every(r=>gap(q,r)>2),'protected terrain and green triangles');
   assert.ok(h.cm[n]/100+modules[i].spec.transform.translation.y>=1.9,'dry terrain');
  }
  assert.ok(changes>0);assert.ok(steep/fair<.012,'no new large steep fairway corridor');
  total+=g.surfaces.sand.length;
  assert.equal(g.surfaces.sand.length-before.surfaces.sand.length,[1,3,1,3,2,1,1,1,1][i]);
 }
 assert.equal(total,31);
});
test('31 physical directional bunker faces, usable lower exits, existing outlines and genuine SW escapes',async()=>{
 let count=0;
 for(let i=0;i<9;i++){
  const a=await open(i+1),g=a.geometry;
  for(const p of frames(sources[i],g)){
   const exit=rims(p,g)[0],front=p.frontY-p.centreY,low=exit.y-p.centreY;
   assert.ok(front>=1.4&&front<=2.25,'green-facing physical lip H'+(i+1)+'/'+(p.i+1));
   assert.ok(front-low>=.48,'lower escape direction H'+(i+1)+'/'+(p.i+1));
   const q={x:p.c[0],z:p.c[1]},target={x:exit.q[0],z:exit.q[1]};
   assert.equal(a.course.surface(q.x,q.z),'sand');
   let success=false;
   for(const pow of [.35,.45,.55,.7,.85,1]){
    const r=place(a,q);assert.equal(r.getLie().surface,'sand');assert.ok(r.hit('SW',pow,heading(q,target),0));settle(r);
    if(r.state.penalties===0&&r.getLie().surface!=='sand'){success=true;break}
   }
   assert.ok(success,'escape H'+(i+1)+'/'+(p.i+1));
   // Deliberately start close to the flag-facing lip: the ordinary
   // unchanged engine restricts low-loft advancement, but a sideways
   // or backward lofted recovery is possible.
   const near={x:p.front[0]-2*p.dir[0],z:p.front[1]-2*p.dir[1]};
   assert.equal(a.course.surface(near.x,near.z),'sand');
   let escaped=false;
   escape: for(const h of [Math.atan2(-p.dir[1],-p.dir[0]),Math.atan2(p.dir[0],-p.dir[1]),Math.atan2(-p.dir[0],p.dir[1])])for(const pow of [.35,.55,.75,1]){
    const r=place(a,near);assert.ok(r.hit('SW',pow,h,0));settle(r);
    if(!r.state.penalties&&r.getLie().surface!=='sand'){escaped=true;break escape}
   }
   assert.ok(escaped,'safe recovery from near lip');
   const driver=place(a,near);assert.ok(driver.hit('Driver',1,Math.atan2(p.dir[1],p.dir[0]),0));settle(driver);
   assert.ok(driver.getLie().surface==='sand'||Math.hypot(driver.state.ball.x-near.x,driver.state.ball.z-near.z)<20,'driver cannot simply blast through the lip');
   // Sample the central metre of the floor (the smallest old footprints
   // cannot hold a wide flat plateau on a 1m lattice).
   const hs=[groundAt(g,...p.c),...[-.5,.5].flatMap(dx=>[-.5,.5].map(dz=>groundAt(g,p.c[0]+dx,p.c[1]+dz)))];
   assert.ok(Math.max(...hs)-Math.min(...hs)<=.55,'near-flat central floor');
   console.log('H'+(i+1)+' bunker '+(p.i+1)+' front/low exit m',front.toFixed(2),low.toFixed(2));count++;
  }
 }
 assert.equal(count,31);
});
test('same connected landscape, actual baked surfaces, clean sequential progression and provisional 6340-yard estate',async()=>{
 const a=await open(1),view=clusterView(a,cat);assert.equal(view.layers.length,9);assert.equal(view.flags.length,8);
 for(const [i,m] of modules.entries()){
  const g=cat.overview(m.spec.slug);
  for(const p of frames(sources[i],g)){
   const q=modules[0].fromWorld(m.toWorld(...p.c));
   assert.ok(Math.abs(view.ground(q.x,q.z)-groundAt(g,...p.c)-m.spec.transform.translation.y+modules[0].spec.transform.translation.y)<1e-7);
  }
 }
 let setup={slug:'tiplinks-hole-1',teeId:'standard',pinId:'centre',stimp:11,wind:'calm',windModel:'fixed',precipitation:'neutral'};
 for(let i=1;i<=9;i++){assert.equal(setup.slug,'tiplinks-hole-'+i);assert.equal(nextReviewSetup(cat.list,setup,false),null);setup=nextReviewSetup(cat.list,setup,true)}assert.equal(setup,null);
 const estate=await import('../dist/estate-bunkers/model.mjs');await estate.loadTerrain();
 assert.equal(estate.routes.length,18);assert.equal(estate.routes.reduce((s,r)=>s+r.yards,0),6340);
 assert.deepEqual(estate.routes.slice(9).map(r=>r.yards),[330,400,153,272,456,429,173,392,397]);
 assert.equal(estate.routes.slice(0,9).reduce((s,r)=>s+r.surfaces.sand.length,0),31);
});
test('H6 tee-to-green and H7–9 conservative tee routes remain playable; no engine calibration change',async()=>{
 for(const n of [6,7,8,9]){
  let a=await open(n),start=a.session.snapshot(),m=modules[n-1],target=n===6?a.slot.pinPosition:m.firstLanding,cmd={holeId:a.slot.holeId,club:n===6?'4 Hybrid':'Driver',power:1,heading:heading(start.round.ball,target),position:0,releaseTick:start.round.windTick,shotType:''};
  const result=a.session.play(cmd),r=a.animationRound(start,cmd);settle(r);assert.deepEqual(r.state,result.round);
  assert.equal(result.round.penalties,0);
  const ball=result.round.ball,lie=a.course.surface(ball.x,ball.z);assert.equal(lie,n===6?'green':'fairway');
  if(n!==6)assert.ok(Math.hypot(ball.x-a.slot.pinPosition.x,ball.z-a.slot.pinPosition.z)>60);
 }
});
