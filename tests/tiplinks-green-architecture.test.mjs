import test from 'node:test';import assert from 'node:assert/strict';
import {compileLabs} from '../construction/compiler.mjs';
import {createLabCatalog,ENGINE,PROVIDER} from '../construction/provider.mjs';
import * as fairway from '../tiplinks/ground-game.mjs';
import * as greens from '../tiplinks/green-architecture.mjs';
import * as two from '../tiplinks/ascent.mjs';
import * as four from '../tiplinks/descent.mjs';
import * as C from '../vendor/tipcore-course/course/1.0.0/index.mjs';
import {groundAt,surfaceAt,slopeAt,edgeDistance} from '../construction/geometry.mjs';
import {Physics,Terrain,createRound} from '../engine/releases/0.1.0/index.mjs';
import {puttingRead,caddieMessage,greenGridRegion} from '../gameplay/reads.mjs';
const old=await compileLabs(fairway.sources,{geometryFor:fairway.geometryFor}),data=await compileLabs(greens.sources,{geometryFor:greens.geometryFor});
const previous=await createLabCatalog(old),catalog=await createLabCatalog(data);
const open=(i,opts={})=>catalog.open({slug:greens.sources[i].slug,teeId:'standard',pinId:'centre',...opts});
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const heading=(a,b)=>Math.atan2(b.z-a.z,b.x-a.x);
const place=(a,p)=>{const r=createRound(a.course,a.setup);r.state.ball=Physics.newBall(p,a.course.ground);r.state.teed=false;return r};
function finish(r){let n=0;while(['air','roll','drop'].includes(r.state.ball.mode)&&n++<21600)r.step();assert.ok(n<21600,'shot settles');assert.equal(r.state.penalties,0);return r.state.ball}
function pace(distance,greenSpeed){let lo=.025,hi=1;for(let i=0;i<20;i++){const m=(lo+hi)/2;if(Physics.estimatePutt(m,greenSpeed)<distance)lo=m;else hi=m}return (lo+hi)/2}
test('green revisions admit with unchanged contract, routing, horizontal geometry, tee coordinates, and prior non-green/fringe nodes',async()=>{
 const spans=[],medians=[];
 for(let i=0;i<4;i++){
  const slug=greens.sources[i].slug,a=previous.overview(slug),b=catalog.overview(slug),p=old.packages[i].manifest,q=data.packages[i].manifest;
  assert.deepEqual({...b,geometryRevision:a.geometryRevision,heightfield:a.heightfield},a);
  for(const k of ['courseId','frame','layouts','conditions','engine','contractVersion','modes','capabilities','access'])assert.deepEqual(q[k],p[k]);
  assert.deepEqual(q.holes[0].tees,p.holes[0].tees);assert.deepEqual(q.holes[0].pins.map(t=>({...t,position:{...t.position,y:0}})),p.holes[0].pins.map(t=>({...t,position:{...t.position,y:0}})));
  const heights=[],grades=[],delta=[];let changedFringe=0;
  for(let j=0;j<a.heightfield.cm.length;j++){const x=a.bounds.minX+j%a.heightfield.nx,z=a.bounds.minZ+Math.floor(j/a.heightfield.nx),d=b.heightfield.cm[j]-a.heightfield.cm[j];if(d){const lie=surfaceAt(b,x,z);assert.ok(['green','surround'].includes(lie));if(lie==='surround')changedFringe++}
   if(Math.abs(x-greens.sources[i].pins[0].x)>25||Math.abs(z-greens.sources[i].pins[0].z)>25||surfaceAt(b,x,z)!=='green')continue;
   heights.push(groundAt(b,x,z));grades.push(slopeAt(b,x,z));delta.push(d);
  }
  assert.ok(changedFringe>8);assert.ok(delta.filter(d=>Math.abs(d)>=5).length>100);assert.ok(grades.filter(s=>s<=.056).length/grades.length>.97,'vast majority of green within fastest static grade budget');
  spans.push((Math.max(...heights)-Math.min(...heights)).toFixed(2));medians.push(grades.sort((a,b)=>a-b)[Math.floor(grades.length/2)]);
  for(const pin of q.holes[0].pins){const {x,y,z}=pin.position;assert.equal(y,groundAt(b,x,z));assert.ok(edgeDistance([x,z],b.surfaces.green[0])>=3);assert.ok(slopeAt(b,x,z)<.021);for(const dx of [-1,0,1])for(const dz of [-1,0,1])assert.ok(slopeAt(b,x+dx,z+dz)<=.03);}
  await C.assertCompatible(data.packages[i],ENGINE,PROVIDER);
 }
 assert.ok(new Set(spans).size===4);assert.ok(medians[3]>medians[0]);console.log('Green elevation spans (m)',spans,'median grades',medians.map(g=>(g*100).toFixed(1)+'%'));
 const bad=structuredClone(data);bad.artifacts[0][1]+=' ';await assert.rejects(()=>createLabCatalog(bad));
});
test('all 72 pin/speed combinations: stable short putts on both sides and lag putts, accurate grid reads',async()=>{
 let holed=0,lag=0,shortWorst=0,lagWorst=0,readLagWorst=0;
 for(let i=0;i<4;i++)for(const stimp of [9,10,11,12,13,14])for(const pinId of ['front','centre','rear-right']){
  const a=await open(i,{stimp,pinId}),p=a.slot.pinPosition,centre=greens.sources[i].pins[0];
  for(const theta of [0,Math.PI/2,Math.PI,Math.PI*1.5]){
   const start={x:p.x+1.8*Math.cos(theta),z:p.z+1.8*Math.sin(theta)},r=place(a,start);
   assert.equal(r.getLie().surface,'green');assert.ok(r.hit('Putter',pace(1.8,r.settings.greenSpeed),heading(start,p),0));const ball=finish(r);const d=dist(ball,p);shortWorst=Math.max(shortWorst,d);
   assert.ok(d<1.8,'short putt must finish closer H'+(i+1)+' '+stimp+' '+pinId+' '+d);
   if(r.state.complete)holed++;
  }
  const theta=pinId==='centre'?Math.PI:heading(p,centre),start={x:p.x+8*Math.cos(theta),z:p.z+8*Math.sin(theta)},r=place(a,start);
  assert.equal(r.getLie().surface,'green');assert.ok(r.hit('Putter',pace(8,r.settings.greenSpeed),heading(start,p),0));const ball=finish(r),d=dist(ball,p);lagWorst=Math.max(lagWorst,d);assert.ok(d<8,'lag should improve distance');lag++;
  // A direct flat-speed putt is not an optimised read. Search a bounded
  // set of realistic aim and pace choices; verify a manageable second putt.
  let best=d;
  for(const mult of [1,.85,1.15,.70,1.30,.55,1.45]){if(best<1.7)break;for(const off of [0,.15,-.15,.3,-.3,.45,-.45,.60,-.60]){
   const attempt=place(a,start);assert.ok(attempt.hit('Putter',Math.min(1,pace(8,attempt.settings.greenSpeed)*mult),heading(start,p)+off,0));const result=finish(attempt);best=Math.min(best,dist(result,p));if(best<1.7)break;
  }}
  readLagWorst=Math.max(readLagWorst,best);assert.ok(best<2.5,'read/pace must offer a reasonable lag H'+(i+1)+' '+pinId+' '+stimp+' '+best);
  const read=puttingRead(start,p,a.course.ground,(q)=>a.course.surface(q.x,q.z)==='green');
  assert.equal(read.slopes.length,3);for(const s of read.slopes){const grad=Physics.groundGradient(a.course.ground,s.at.x,s.at.z);assert.equal(s.degrees,(Math.atan(Math.hypot(grad.x,grad.z))*180/Math.PI).toFixed(1));}
  assert.ok(caddieMessage(a.course,{ball:start,pin:p,club:'Putter'}));assert.equal(greenGridRegion(a.course,p).contains(p.x,p.z),false);
 }
 assert.equal(lag,72);console.log('288 short putts:',holed,'direct flat-estimate makes; worst miss (m)',shortWorst.toFixed(2),'; 72 lags, worst miss (m)',lagWorst.toFixed(2),'; adjusted aim/pace worst miss (m)',readLagWorst.toFixed(2));
});
test('connected rendering shares exact revised terrain heights and does not change other holes’ collision',async()=>{
 for(let i=0;i<4;i++){
  const a=await open(i),v=greens.clusterView(a,catalog),b=a.geometry.bounds;assert.equal(v.layers.length,4);assert.equal(v.flags.length,3);
  const t=Terrain.sampleTerrain(v.bounds,b,1,v.ground,6,v.detailBounds);
  assert.ok(t.xs.length*t.zs.length<=210000);
  for(const pin of a.pkg.manifest.holes[0].pins){const {x,y,z}=pin.position;assert.ok(Math.abs(v.ground(x,z)-y)<1e-8);assert.ok(Math.abs(t.height(x,z)-y)<1e-5)}
  assert.equal(a.course.renderGround,undefined);
 }
});
test('safe tee-to-green progress, short-grass putting options and animation parity',async()=>{
 for(let i=0;i<4;i++){
  const a=await open(i),p=a.slot.pinPosition;
  const target=i===0?{x:151,z:0}:i===1?two.firstLanding:i===2?p:four.firstLanding;
  const seq=i===0?[['5 Iron',target,1],['8 Iron',p,1]]:i===1?[['4 Hybrid',target,1],['8 Iron',two.secondLanding,.95],['6 Iron',p,1]]:i===2?[['6 Iron',p,1]]:[['Driver',target,1],['8 Iron',p,.86]];
  for(const [club,q,power] of seq){const before=a.session.snapshot(),cmd={holeId:a.slot.holeId,club,power,heading:heading(before.round.ball,q),position:0,releaseTick:before.round.windTick,shotType:''},out=a.session.play(cmd);assert.equal(out.round.penalties,0);const animation=a.animationRound(before,cmd);finish(animation);assert.deepEqual(animation.state,out.round)}
  const ball=a.session.snapshot().round.ball;assert.equal(a.course.surface(ball.x,ball.z),'green','normal approach H'+(i+1));assert.ok(dist(ball,p)<15);
  const centre=greens.sources[i].pins[0],aim=greens.sources[i].aimPoints.at(-2)??[0,0],angle=heading({x:aim[0],z:aim[1]},centre);
  let apron;for(let d=12;d<32;d+=.5){const q={x:centre.x-d*Math.cos(angle),z:centre.z-d*Math.sin(angle)};if(a.course.surface(q.x,q.z)==='surround'){apron=q;break}}
  assert.ok(apron,'open front apron H'+(i+1));
  const r=place(a,apron);assert.ok(r.texasWedgeReady());assert.ok(r.hit('Putter',.52,heading(apron,p),0));finish(r);assert.equal(r.state.history[0].metrics.shotType,'Texas Wedge');
  const chip=place(a,apron);assert.ok(chip.hit('SW',.3,heading(apron,p),0,'run'));finish(chip);assert.equal(chip.state.history[0].metrics.shotType,'Chip & Run');
 }
});
