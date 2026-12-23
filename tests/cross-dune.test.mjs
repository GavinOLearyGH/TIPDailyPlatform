import test from 'node:test';
import assert from 'node:assert/strict';
import {clusterData as before} from '../dist/tiplinks/cluster-v31.generated.mjs';
import {clusterData as now} from '../dist/tiplinks/cluster-v32.generated.mjs';
import {hole14} from '../tiplinks/long-dunes-v02.mjs';
import {hole15,modules} from '../tiplinks/cross-dune-v01.mjs';
import {clusterView,placements} from '../tiplinks/cross-dune-cluster-v01.mjs';
import {proposed as original} from '../tiplinks/routing-v08.mjs';
import {proposed} from '../tiplinks/routing-v09.mjs';
import {groundAt,slopeAt,surfaceAt,edgeDistance,validateTopology} from '../construction/geometry.mjs';
import {createLabCatalog} from '../construction/provider.mjs';
import {createRound,Physics,Terrain} from '../engine/releases/0.1.0/index.mjs';
import {frames} from '../tiplinks/southern-pot-carving-v01.mjs';
import {nextReviewSetup} from '../lab/review-progression.mjs';
import {flyoverPath,flyoverCamera,shotViewCamera} from '../gameplay/cameras.mjs';
const cat=await createLabCatalog(now);
const open=(m,wind='calm',precipitation='neutral',pinId='centre',stimp=11)=>cat.open({slug:m.spec.slug,teeId:'standard',pinId,wind,windModel:'fixed',precipitation,stimp});
const aim=(p,t)=>Math.atan2(t.z-p.z,t.x-p.x);
function settle(r){let n=0;while(['air','roll','drop'].includes(r.state.ball.mode)&&n++<21600)r.step();assert.ok(n<21600,'shot settled');}
function hit(r,club,power,target,timing=0){assert.ok(r.hit(club,power,aim(r.state.ball,target),timing));settle(r);assert.equal(r.state.penalties,0);return r.getLie().surface;}
const distance=(r,a)=>Math.hypot(r.state.ball.x-a.slot.pinPosition.x,r.state.ball.z-a.slot.pinPosition.z)/.9144;
test('only H14 revised, H15 admitted; fifteen playable and standard par 72',async()=>{
 for(const k of ['packages','artifacts','admitted']){assert.deepEqual(now[k].slice(0,13),before[k].slice(0,13));assert.notDeepEqual(now[k][13],before[k][13]);assert.equal(now[k].length,15)}
 assert.ok(validateTopology(placements,placements.slice(1).map((p,i)=>[placements[i].holeId,p.holeId])));
 for(let i=0;i<9;i++)if(i!==4)assert.deepEqual(proposed[i],original[i]);
 for(const [m,y,par] of [[hole14,550,5],[hole15,370,4]]){
  const a=await open(m),h=a.pkg.manifest.holes[0],t=m.toWorld(a.slot.teePosition.x,a.slot.teePosition.z),p=m.toWorld(a.slot.pinPosition.x,a.slot.pinPosition.z);
  assert.equal(h.par,par);assert.equal(h.tees[0].yardage,y);assert.deepEqual([t.x,t.z],m.route.points[0]);
  assert.ok(Math.hypot(p.x-m.route.points.at(-1)[0],p.z-m.route.points.at(-1)[1])<.02);
 }
 const setup={slug:'tiplinks-hole-14',teeId:'standard',pinId:'centre',wind:'wsw',stimp:12};assert.deepEqual(nextReviewSetup(cat.list,setup,true),{...setup,slug:hole15.spec.slug});assert.equal(nextReviewSetup(cat.list,{...setup,slug:hole15.spec.slug},true),null);
 const estate=await import('../dist/estate-h15/model.mjs');await estate.loadTerrain();assert.equal(estate.routes.filter(r=>r.status==='built').length,15);assert.equal(estate.routes.filter(r=>r.status==='proposed').length,3);
 assert.equal(estate.routes.reduce((s,r)=>s+r.yards,0),6710);assert.equal(estate.routes.reduce((s,r)=>s+r.par,0),72);
 for(let i=9;i<18;i++)assert.deepEqual(estate.routes[i].points,proposed[i-9].points);
});
test('H14 full strikes earn a prevailing wind eagle chance; weaker strikes and conservative routes remain playable',async()=>{
 const a=await open(hole14,'wsw'),target=hole14.station(225,4),pin=a.slot.pinPosition;
 for(const [c,p1,p2,e1,e2,reachable] of [['Driver',1,1,0,0,true],['3 Wood',1,1,0,0,false],['Driver',.95,1,0,0,false],['Driver',1,.95,0,0,false],['Driver',1,1,.4,0,false],['Driver',1,1,0,.4,false]]){
  const r=createRound(a.course,a.setup);hit(r,c,p1,target,e1);const lie=hit(r,'3 Wood',p2,pin,e2);console.log(c,p1,p2,e1,e2,lie,distance(r,a));assert.equal(lie==='green',reachable)
 }
 const calm=await open(hole14);const r=createRound(calm.course,calm.setup);
 assert.equal(hit(r,'3 Wood',1,target),'fairway');assert.equal(hit(r,'4 Hybrid',1,hole14.station(438,4)),'fairway');assert.equal(hit(r,'PW',1,calm.slot.pinPosition),'green');assert.ok(distance(r,calm)<10);
 assert.ok(calm.slot.teePosition.y-calm.slot.pinPosition.y>10);
});
test('both sets of greens retain directional relief, pin sites, open fairways and steep physical bunker faces',async()=>{
 for(const m of [hole14,hole15]){
  const a=await open(m),g=a.geometry,b=g.bounds;let lo=Infinity,hi=-Infinity,fw=0,green=0;
  for(let x=b.minX;x<=b.maxX;x++)for(let z=b.minZ;z<=b.maxZ;z++){
   const lie=surfaceAt(g,x,z);
   if(lie==='green'){const h=groundAt(g,x,z);lo=Math.min(lo,h);hi=Math.max(hi,h);green=Math.max(green,slopeAt(g,x,z))}
   if(lie==='fairway'&&g.surfaces.sand.every(r=>edgeDistance([x,z],r)>5))fw=Math.max(fw,slopeAt(g,x,z));
  }
  console.log('H',m.route.n,'green relief',hi-lo,'max green grade',green,'max fairway grade outside pots',fw);
  assert.ok(hi-lo>.55&&hi-lo<1.5);assert.ok(green<.12);assert.ok(fw<.18);
  for(const p of a.pkg.manifest.holes[0].pins){await open(m,'calm','neutral',p.pinId,14);for(const x of [-1,0,1])for(const z of [-1,0,1])assert.ok(slopeAt(g,p.position.x+x,p.position.z+z)<=.035)}
  assert.ok(slopeAt(g,0,0)<.03);
  for(const p of frames(m.sources[0],g)){
   const lip=p.frontY-p.centreY,exit=p.backY-p.centreY;assert.ok(lip>1.7&&lip-exit>.55);
   let escaped=false;for(const heading of [Math.atan2(-p.dir[1],-p.dir[0]),Math.atan2(p.dir[0],-p.dir[1]),Math.atan2(-p.dir[0],p.dir[1])])for(const power of [.35,.5]){
    const r=createRound(a.course,a.setup);r.state.ball=Physics.newBall({x:p.c[0],z:p.c[1]},a.course.ground);r.state.teed=false;assert.equal(r.getLie().surface,'sand');r.hit('SW',power,heading,0);settle(r);if(r.getLie().surface!=='sand'&&!r.state.penalties)escaped=true;
   }assert.ok(escaped,'H'+m.route.n+' pot '+p.i);
  }
 }
});
test('H15 has viable short and long tee shots in five winds and three conditions; accessible green from both sides',async()=>{
 for(const ground of ['neutral','dry','wet'])for(const wind of ['calm','head','tail','cross','wsw']){
  const a=await open(hole15,wind,ground),results=[];
  for(const club of ['Driver','3 Wood','4 Hybrid']){
   const r=createRound(a.course,a.setup),l=hit(r,club,1,hole15.station(225,4));assert.ok(['fairway','rough','sand'].includes(l));assert.ok(distance(r,a)>55&&distance(r,a)<240);results.push(l);
  }
  assert.ok(results.includes('fairway'),'usable line '+wind+' '+ground);
 }
 const a=await open(hole15),p=a.slot.pinPosition;assert.ok(p.y-a.slot.teePosition.y>6&&p.y-a.slot.teePosition.y<10);
 for(const [c,v,second] of [['Driver',-8,'9 Iron'],['3 Wood',4,'7 Iron']]){
  const r=createRound(a.course,a.setup);assert.equal(hit(r,c,1,hole15.station(225,v)),'fairway');assert.equal(hit(r,second,1,p),'green');assert.ok(distance(r,a)<12)
 }
 const w=await open(hole15,'wsw'),r=createRound(w.course,w.setup);assert.equal(hit(r,'Driver',1,hole15.station(225,10)),'sand','preferred angle bunker is in play');
});
test('both connected playing fields, grade transitions, cameras and full 15-layer view',async()=>{
 for(const m of [hole14,hole15]){
  const a=await open(m),v=clusterView(a,cat),g=a.geometry,b=g.bounds;assert.equal(v.layers.length,15);assert.equal(v.flags.length,14);
  for(let x=b.minX;x<=b.maxX;x+=5)for(const [z,d] of [[b.minZ,-1],[b.maxZ,1]]){assert.ok(Math.abs(v.ground(x,z)-groundAt(g,x,z))<1e-8);assert.ok(Math.abs(v.ground(x,z+d*.01)-v.ground(x,z))<.06)}
  for(let z=b.minZ;z<=b.maxZ;z+=5)for(const [x,d] of [[b.minX,-1],[b.maxX,1]])assert.ok(Math.abs(v.ground(x+d*.01,z)-v.ground(x,z))<.06);
  const mesh=Terrain.sampleTerrain(v.bounds,b,1,v.ground,6,v.detailBounds);console.log(m.route.n,'mesh',mesh.xs.length*mesh.zs.length);assert.ok(mesh.xs.length*mesh.zs.length<=210000);
  const tee=a.slot.teePosition,land=m.station(225,4),pin=a.slot.pinPosition;
  for(const [f,to] of [[tee,land],[land,pin]]){
   const heading=aim(f,to),at={...f,y:v.ground(f.x,f.z)},c=shotViewCamera({ball:at,ground:v.ground,heading,putting:false,active:false});assert.ok(c.eye.every(Number.isFinite));
   const targetY=v.ground(to.x,to.z)+1.5;let clearance=Infinity;
   for(let i=2;i<99;i++){const t=i/100,x=c.eye[0]+(to.x-c.eye[0])*t,z=c.eye[2]+(to.z-c.eye[2])*t,y=c.eye[1]+(targetY-c.eye[1])*t;clearance=Math.min(clearance,y-v.ground(x,z))}
   console.log(m.route.n,'camera corridor clearance',clearance);assert.ok(clearance>-.1);
  }
  const path=flyoverPath(a.course,tee);assert.ok(path.length>m.length*.85&&path.length<m.length*1.1);
  for(let j=0;j<=20;j++){const c=flyoverCamera(a.course,path,j/20,.65);assert.ok(c.eye.every(Number.isFinite));assert.ok(c.target.every(Number.isFinite));assert.ok(c.eye[1]>v.ground(c.eye[0],c.eye[2]))}
 }
});
