import test from 'node:test';import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';import {readFile} from 'node:fs/promises';
import {compileLabs} from '../construction/compiler.mjs';
import {createLabCatalog,ENGINE,PROVIDER} from '../construction/provider.mjs';
import * as base from '../tiplinks/cluster.mjs';
import * as refined from '../tiplinks/ground-game.mjs';
import * as one from '../tiplinks/opening.mjs';import * as two from '../tiplinks/ascent.mjs';import * as three from '../tiplinks/summit.mjs';import * as four from '../tiplinks/descent.mjs';
import {groundGameColor} from '../tiplinks/ground-game-paint.mjs';
import {groundAt,surfaceAt,slopeAt,edgeDistance,contains} from '../construction/geometry.mjs';
import {shotViewCamera} from '../gameplay/cameras.mjs';
import {Physics,Terrain,createRound} from '../engine/releases/0.1.0/index.mjs';
import * as C from '../vendor/tipcore-course/course/1.0.0/index.mjs';
const original=await compileLabs(base.sources,{geometryFor:base.geometryFor}),data=await compileLabs(refined.sources,{geometryFor:refined.geometryFor});
const previous=await createLabCatalog(original),catalog=await createLabCatalog(data);
const mods=[one,two,three,four],yd=n=>n/.9144,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const open=(i,opts={},c=catalog)=>c.open({slug:mods[i].spec.slug,teeId:'standard',pinId:'centre',...opts});
const heading=(a,b)=>Math.atan2(b.z-a.z,b.x-a.x);
function hit(a,club,target,power=1,off=0){
 const before=a.session.snapshot(),c={holeId:a.slot.holeId,club,power,heading:heading(before.round.ball,target)+off,position:0,releaseTick:before.round.windTick,shotType:''};
 const out=a.session.play(c);return {before,c,out,ball:out.round.ball,lie:a.course.surface(out.round.ball.x,out.round.ball.z),metrics:out.round.history.at(-1).metrics};
}
function ray(a,p,q,marker=.35){
 const gr=a.course.ground,{eye}=shotViewCamera({ball:Physics.newBall(p,gr),ground:gr,heading:heading(p,q),putting:false,active:false});
 let min=Infinity;for(let t=.02;t<.98;t+=.005){const x=eye[0]+t*(q.x-eye[0]),z=eye[2]+t*(q.z-eye[2]);min=Math.min(min,eye[1]+t*(gr(q.x,q.z)+marker-eye[1])-gr(x,z))}return min;
}
test('versioned revisions preserve course identities, all horizontal geometry, pins, tees, yardages, routes, engine and contract',async()=>{
 assert.deepEqual(original.packages.map(p=>p.manifestSha256),['978ab2fe93f39732877a2be14cf381da1067d37e50378e30ce366db26a4c006c','4ca0b151a599249b60ae6708c40037517611723d005f1468447b824e5c6938a3','042814129e01119abfc609f57e34ed1af1c13ce18c869bf1fd2003406f78baa7','fffdd7c76b6e23fba5e4f357bb38ac9fb224bd4dcc645cf77fc79dfeea54a8bc']);
 const old=original.packages.map(p=>p.manifest),now=data.packages.map(p=>p.manifest);
 assert.deepEqual(now.map(m=>m.holes[0].tees[0].yardage),[294,482,167,411]);assert.equal(now.reduce((n,m)=>n+m.holes[0].tees[0].yardage,0),1354);
 assert.deepEqual(now.map(m=>m.holes[0].par),[4,5,3,4]);
 assert.deepEqual(now.map(m=>m.packageVersion),['1.2.0','1.2.0','1.1.0','1.1.0']);
 for(let i=0;i<4;i++){
  const m=now[i],p=old[i],a=previous.overview(mods[i].spec.slug),b=catalog.overview(mods[i].spec.slug);
  assert.notEqual(data.packages[i].manifestSha256,original.packages[i].manifestSha256);assert.notEqual(a.geometryRevision,b.geometryRevision);
  for(const key of ['courseId','frame','layouts','conditions','engine','contractVersion','modes','capabilities','access'])assert.deepEqual(m[key],p[key]);
  assert.deepEqual({...m.holes[0],geometryRevision:p.holes[0].geometryRevision},p.holes[0]);
  assert.deepEqual({...b,geometryRevision:a.geometryRevision,heightfield:a.heightfield},a);
  await C.assertCompatible(data.packages[i],ENGINE,PROVIDER);
 }
 const route=await readFile(new URL('../docs/routing-v03-data.json',import.meta.url));assert.equal(createHash('sha256').update(route).digest('hex'),'925ded7facbc7876ef379245400c3c65594880b55689d689a126dff6b15c8182');
 assert.equal(createHash('sha256').update(await readFile(new URL('../docs/routing-hole2-v02.json',import.meta.url))).digest('hex'),'0b2b6187d9a293d07351d8bb8bb7661818eb2cbed1d0104c41d82958e1d22f4c');
 const bad=structuredClone(data);bad.artifacts[0][1]+=' ';await assert.rejects(()=>createLabCatalog(bad));
});
test('real varied fairway relief, protected tees/greens/bunkers and exact boundaries; no excessive slopes',()=>{
 for(let i=0;i<4;i++){
  const a=previous.overview(mods[i].spec.slug),g=catalog.overview(mods[i].spec.slug),b=g.bounds,changes=[];let maxGrade=0;
  const protectedRings=['tee','green','sand','water','outOfBounds'].flatMap(k=>g.surfaces[k]);
  for(let z=b.minZ;z<=b.maxZ;z++)for(let x=b.minX;x<=b.maxX;x++){
   const j=(z-b.minZ)*g.heightfield.nx+x-b.minX,delta=(g.heightfield.cm[j]-a.heightfield.cm[j])/100;
   if(x===b.minX||x===b.maxX||z===b.minZ||z===b.maxZ||protectedRings.some(r=>contains([x,z],r)))assert.equal(delta,0);
   if(surfaceAt(g,x,z)==='fairway')changes.push(delta);
   maxGrade=Math.max(maxGrade,slopeAt(g,x,z));
  }
  assert.ok(Math.max(...changes)>=.65&&Math.min(...changes)<=-.5,'meaningful rises and hollows H'+(i+1));
  assert.ok(changes.filter(x=>Math.abs(x)>.12).length/changes.length>.20,'substantial fairway coverage');
  assert.ok(maxGrade<.58,'grade budget');
  for(const f of refined.features[i]){assert.ok(f.rx>6&&f.rz>6);assert.equal(refined.lobe(f,f.x,f.z),f.height);}
 }
});
test('designated safe target sightlines, ascent reveal and Summit flag preserved',async()=>{
 const a=await open(0);assert.ok(ray(a,a.slot.teePosition,{x:151,z:0})>.15);assert.ok(ray(a,{x:151,z:0},a.slot.pinPosition,2)>.4);
 const b=await open(1);for(const q of [two.station(160),two.station(174),two.station(178,8)])assert.ok(ray(b,b.slot.teePosition,q)>.10);
 assert.ok(ray(b,two.firstLanding,b.slot.pinPosition,2)<-2);assert.ok(ray(b,two.station(335*.9144),b.slot.pinPosition,2)>.25);
 assert.ok(ray(b,two.firstLanding,two.secondLanding,1)>0,'layup remains visible');
 const c=await open(2);assert.ok(ray(c,c.slot.teePosition,c.slot.pinPosition,2)>.5);
 const d=await open(3);for(const s of [151,165,174,192,220,240,274,292])assert.ok(ray(d,d.slot.teePosition,four.station(s,9))>0,'visible safe landing lane '+s);assert.ok(ray(d,four.station(220,9),d.slot.pinPosition,2)>.5);
});
test('same shot command, different ground-game outcome — without changing launch, rollout rules or lie',async()=>{
 const a=await open(3,{},previous),b=await open(3),target=four.firstLanding,r=hit(a,'4 Hybrid',target),s=hit(b,'4 Hybrid',target);
 assert.deepEqual(r.c,s.c);assert.equal(r.lie,'fairway');assert.equal(s.lie,'fairway');assert.equal(s.out.round.penalties,0);
 assert.ok(Math.abs(r.metrics.bounceRoll-s.metrics.bounceRoll)>2,'changed actual bounce and roll');
 assert.ok(dist(r.ball,s.ball)>4,'meaningful final position difference');
 assert.ok(Math.abs(r.metrics.carry-s.metrics.carry)<2,'similar flight, terrain changes landing');
 const animation=b.animationRound(s.before,s.c);let ticks=0;while(['air','roll','drop'].includes(animation.state.ball.mode)&&ticks++<21600)animation.step();assert.deepEqual(animation.state,s.out.round);
 console.log('Ground-game proof H4 hybrid (yards):',JSON.stringify([r,s].map(o=>({carry:yd(o.metrics.carry),roll:yd(o.metrics.bounceRoll),net:yd(o.metrics.netDistance),x:o.ball.x,z:o.ball.z}))));
});
test('connected geometry uses exact revised physics heights, neighbor placement and budget; no cross-hole scoring',async()=>{
 for(let i=0;i<4;i++){
  const a=await open(i),v=refined.clusterView(a,catalog),g=a.geometry,b=g.bounds;
  assert.equal(v.layers.length,4);assert.equal(v.flags.length,3);assert.ok(v.scenery.fescue.length<=12000);assert.equal(a.course.renderGround,undefined);
  for(let x=b.minX+.29;x<b.maxX;x+=11)for(let z=b.minZ+.42;z<b.maxZ;z+=11)assert.ok(Math.abs(v.ground(x,z)-groundAt(g,x,z))<1e-10);
  for(let j=0;j<4;j++){if(i===j)continue;const other=catalog.overview(mods[j].spec.slug),q=mods[j].sources[0].pins[0],p=mods[i].fromWorld(mods[j].toWorld(q.x,q.z));
   assert.ok(Math.abs(v.ground(p.x,p.z)-groundAt(other,q.x,q.z)-mods[j].spec.transform.translation.y+mods[i].spec.transform.translation.y)<1e-8);assert.notEqual(a.course.surface(p.x,p.z),'green');
  }
  const t=Terrain.sampleTerrain(v.bounds,b,1,v.ground,6,v.detailBounds);assert.ok(t.xs.length*t.zs.length<=210000);
  for(let x=b.minX+.29;x<b.maxX;x+=13)for(let z=b.minZ+.42;z<b.maxZ;z+=13)assert.ok(Math.abs(t.height(x,z)-groundAt(g,x,z))<1e-5);
 }
});
test('accessible calm multi-shot routes, four wind scenarios, green approach and fairway recovery',async()=>{
 for(let i=0;i<4;i++)for(const wind of ['calm','head','tail','wsw']){
  const a=await open(i,{wind}),target=i===0?{x:151,z:0}:i===1?two.firstLanding:i===2?a.slot.pinPosition:four.firstLanding;
  const club=i===0?'5 Iron':i===1?'4 Hybrid':i===2?(wind==='head'||wind==='wsw'?'5 Iron':'6 Iron'):'Driver',power=i===2&&wind==='tail'?.94:1,r=hit(a,club,target,power);
  assert.equal(r.out.round.penalties,0);assert.equal(r.lie,i===2?'green':'fairway','H'+(i+1)+' '+wind);
  if(wind==='calm'){
   const seq=i===0?[['8 Iron',a.slot.pinPosition,1]]:i===1?[['8 Iron',two.secondLanding,.95],['6 Iron',a.slot.pinPosition,1]]:i===2?[]:[['8 Iron',a.slot.pinPosition,.86]];
   for(const [c,t,p] of seq){const x=hit(a,c,t,p);assert.equal(x.out.round.penalties,0);assert.ok(['fairway','green'].includes(x.lie));}
   const ball=a.session.snapshot().round.ball;assert.equal(a.course.surface(ball.x,ball.z),'green');assert.ok(dist(ball,a.slot.pinPosition)<12);
  }
 }
 // Recovery from all four actual bunkers, and a short-game shot from the
 // intentionally contoured Summit fringe. Inject positions only in this
 // offline engine test, not normal gameplay.
 for(let i=0;i<4;i++){
  const a=await open(i),b=i===0?{x:205,z:25}:mods[i].hazard,r=createRound(a.course,a.setup);
  r.state.ball=Physics.newBall(b,a.course.ground);r.state.teed=false;assert.equal(r.getLie().surface,'sand');
  const target=i<2?(i===0?a.slot.pinPosition:two.secondLanding):a.slot.pinPosition;
  assert.ok(r.hit('SW',i===0?.9:.6,heading(b,target),0));let n=0;while(['air','roll','drop'].includes(r.state.ball.mode)&&n++<21600)r.step();assert.ok(n<21600);assert.equal(r.state.penalties,0);assert.notEqual(r.getLie().surface,'sand');
 }
});
test('all 36 pin/stimp settings keep exact putting results; terrain palette is deterministic and varied',async()=>{
 for(let i=0;i<4;i++)for(const stimp of [9,11,14])for(const pinId of ['front','centre','rear-right']){
  const a=await open(i,{stimp,pinId}),b=await open(i,{stimp,pinId},previous),states=[];
  for(const x of [a,b]){const p=x.slot.pinPosition,r=createRound(x.course,x.setup);r.state.ball=Physics.newBall({x:p.x-2,z:p.z},x.course.ground);r.state.teed=false;assert.equal(r.getLie().surface,'green');assert.ok(r.hit('Putter',.25,0,0));let n=0;while(['air','roll','drop'].includes(r.state.ball.mode)&&n++<21600)r.step();assert.ok(n<21600);states.push(r.state)}
  // Geometry/package identity is external to the engine round; green coefficients
  // and resulting stroke state stay exactly the same for the controlled putt.
  assert.deepEqual(states[0],states[1]);
 }
 const palette=new Set();for(let x=0;x<80;x+=2)for(let z=0;z<50;z+=2){const c=groundGameColor(x,z);assert.deepEqual(c,groundGameColor(x,z));assert.ok(c.every(v=>v>=0&&v<=255));palette.add(c.join(','))}assert.ok(palette.size>100);
});
