import test from 'node:test';
import assert from 'node:assert/strict';
import {clusterData as before} from '../dist/tiplinks/cluster-v30.generated.mjs';
import {clusterData as now} from '../dist/tiplinks/cluster-v31.generated.mjs';
import {hole14 as m,modules} from '../tiplinks/long-dunes-v01.mjs';
import {clusterView,placements} from '../tiplinks/long-dunes-cluster-v01.mjs';
import {proposed,pointLineDistance} from '../tiplinks/routing-v08.mjs';
import {groundAt,slopeAt,surfaceAt,edgeDistance,validateTopology} from '../construction/geometry.mjs';
import {createLabCatalog} from '../construction/provider.mjs';
import {createRound,Physics,Terrain} from '../engine/releases/0.1.0/index.mjs';
import {frames} from '../tiplinks/southern-pot-carving-v01.mjs';
import {nextReviewSetup} from '../lab/review-progression.mjs';
import {flyoverPath,flyoverCamera,shotViewCamera} from '../gameplay/cameras.mjs';
import {estateHeight,crest} from '../tiplinks/southern-ridge-v07.mjs';
const cat=await createLabCatalog(now);
const open=(wind='calm',precipitation='neutral',pinId='centre',stimp=11)=>cat.open({slug:m.spec.slug,teeId:'standard',pinId,wind,windModel:'fixed',precipitation,stimp});
const aim=(p,t)=>Math.atan2(t.z-p.z,t.x-p.x);
function settle(r){let n=0;while(['air','roll','drop'].includes(r.state.ball.mode)&&n++<21600)r.step();assert.ok(n<21600,'shot settled');}
function hit(r,club,power,target){assert.ok(r.hit(club,power,aim(r.state.ball,target),0));settle(r);assert.equal(r.state.penalties,0);return r;}
function along(p){let near=0,dist=Infinity;for(let d=0;d<=560;d++){const a=m.station(d),v=Math.hypot(a.x-p.x,a.z-p.z);if(v<dist){dist=v;near=d}}return near;}
test('thirteen sealed packages, artifacts, admissions and approved routing unchanged; new 495 yd par five',async()=>{
 for(const k of ['packages','artifacts','admitted'])assert.deepEqual(now[k].slice(0,13),before[k]);
 assert.equal(now.packages.length,14);assert.ok(validateTopology(placements,placements.slice(1).map((p,i)=>[placements[i].holeId,p.holeId])));
 const a=await open(),h=a.pkg.manifest.holes[0],t=m.toWorld(a.slot.teePosition.x,a.slot.teePosition.z),p=m.toWorld(a.slot.pinPosition.x,a.slot.pinPosition.z);assert.equal(h.par,5);assert.equal(h.tees[0].yardage,495);
 assert.deepEqual([t.x,t.z],proposed[4].points[0]);assert.ok(Math.hypot(p.x-1545,p.z-1506.5)<.02);
 const setup={slug:'tiplinks-hole-13',teeId:'standard',pinId:'centre',wind:'wsw',stimp:12};assert.deepEqual(nextReviewSetup(cat.list,setup,true),{...setup,slug:m.spec.slug});assert.equal(nextReviewSetup(cat.list,{...setup,slug:m.spec.slug},true),null);
 const estate=await import('../dist/estate-h14/model.mjs');await estate.loadTerrain();assert.equal(estate.routes.filter(r=>r.status==='built').length,14);assert.equal(estate.routes.filter(r=>r.status==='proposed').length,4);
 assert.equal(estate.routes.reduce((s,r)=>s+r.yards,0),6655);assert.equal(estate.routes.reduce((s,r)=>s+r.par,0),72);
 for(let i=9;i<18;i++)assert.deepEqual(estate.routes[i].points,proposed[i-9].points);
});
test('landing shelves remain usable across width; directional green and pin grades',async()=>{
 const a=await open(),g=a.geometry,b=g.bounds;let lo=Infinity,hi=-Infinity,fw=0,green=0;
 for(let x=b.minX;x<=b.maxX;x++)for(let z=b.minZ;z<=b.maxZ;z++){
  const lie=surfaceAt(g,x,z);
  if(lie==='green'){const h=groundAt(g,x,z);lo=Math.min(lo,h);hi=Math.max(hi,h);green=Math.max(green,slopeAt(g,x,z))}
  if(lie==='fairway'&&g.surfaces.sand.every(r=>edgeDistance([x,z],r)>5))fw=Math.max(fw,slopeAt(g,x,z));
 }
 console.log('green relief',hi-lo,'max green grade',green,'max fairway grade outside pot surrounds',fw);
 assert.ok(hi-lo>.55&&hi-lo<1.25);assert.ok(green<.12);assert.ok(fw<.18);
 for(const p of a.pkg.manifest.holes[0].pins){await open('calm','neutral',p.pinId,14);for(const x of [-1,0,1])for(const z of [-1,0,1])assert.ok(slopeAt(g,p.position.x+x,p.position.z+z)<=.03)}
 for(const [x,z] of g.surfaces.green[0])assert.ok(slopeAt(g,x,z)<.15);
 for(const y of [204,216,228,240,384,396,408,420])for(const v of [-10,0,10]){const p=m.station(y,v);assert.equal(surfaceAt(g,p.x,p.z),'fairway');assert.ok(slopeAt(g,p.x,p.z)<(v===0?.10:.14),'shelf '+y+'/'+v)}
 // Retain approximately 12 m of descent, with level tee and open run-up.
 assert.ok(a.slot.teePosition.y-a.slot.pinPosition.y>10&&a.slot.teePosition.y-a.slot.pinPosition.y<14);
 assert.ok(slopeAt(g,0,0)<.03);
 for(let d=430;d<=485;d+=10){const p=m.station(d,-4);assert.ok(['fairway','surround','green'].includes(surfaceAt(g,p.x,p.z)))}
});
test('45 normal shots in five winds and three ground conditions; no runaway drives; strategic routes to green',async()=>{
 for(const ground of ['neutral','dry','wet'])for(const wind of ['calm','head','tail','cross','wsw']){
  const a=await open(wind,ground),results=[];
  for(const club of ['Driver','3 Wood','4 Hybrid']){
   const r=hit(createRound(a.course,a.setup),club,1,m.station(225,4)),d=along(r.state.ball);
   assert.ok(d>=170&&d<300);assert.ok(['fairway','rough','sand'].includes(r.getLie().surface));results.push(r.getLie().surface);
  }
  assert.ok(results.includes('fairway'),'usable line '+wind+' '+ground);
 }
 const a=await open(),p=a.slot.pinPosition;
 // Both drive hazards are physically in play; the centre remains available.
 assert.equal(hit(createRound(a.course,a.setup),'3 Wood',1,m.station(225,-23)).getLie().surface,'sand');
 assert.equal(hit(createRound(a.course,a.setup),'Driver',1,m.station(225,10)).getLie().surface,'sand');
 // A conservative three-shot line; an attacking two-shot line without overdrive.
 const lay=hit(createRound(a.course,a.setup),'3 Wood',1,m.station(225,4));
 assert.equal(lay.getLie().surface,'fairway');hit(lay,'6 Iron',1,m.station(408,4));assert.equal(lay.getLie().surface,'fairway');
 hit(lay,'GW',1,p);assert.equal(lay.getLie().surface,'green');
 assert.ok(Math.hypot(lay.state.ball.x-p.x,lay.state.ball.z-p.z)<10);
 const attack=hit(createRound(a.course,a.setup),'Driver',1,m.station(225,-12));assert.equal(attack.getLie().surface,'fairway');
 hit(attack,'3 Wood',1,p);assert.equal(attack.getLie().surface,'green','attacking eagle opportunity in calm conditions');
 const tail=await open('tail','dry'),r=hit(createRound(tail.course,tail.setup),'3 Wood',1,m.station(225,4));hit(r,'3 Wood',1,tail.slot.pinPosition);assert.equal(r.getLie().surface,'green');assert.ok(Math.hypot(r.state.ball.x-tail.slot.pinPosition.x,r.state.ball.z-tail.slot.pinPosition.z)<15);

});
test('all five bunkers have stronger flagward lip than rear exit and a real recovery',async()=>{
 const a=await open(),g=a.geometry,pots=frames(m.sources[0],g);assert.equal(pots.length,5);
 for(const p of pots){
  const lip=p.frontY-p.centreY,exit=p.backY-p.centreY;console.log('pot',p.i+1,'lip',lip,'exit',exit);assert.ok(lip>1.7&&lip-exit>.55);
  let escaped=false;for(const heading of [Math.atan2(-p.dir[1],-p.dir[0]),Math.atan2(p.dir[0],-p.dir[1]),Math.atan2(-p.dir[0],p.dir[1])])for(const power of [.35,.5]){
   const r=createRound(a.course,a.setup);r.state.ball=Physics.newBall({x:p.c[0],z:p.c[1]},a.course.ground);r.state.teed=false;assert.equal(r.getLie().surface,'sand');r.hit('SW',power,heading,0);settle(r);if(r.getLie().surface!=='sand'&&!r.state.penalties)escaped=true;
  }assert.ok(escaped);
 }
});
test('connected field seams, ridge crest, tee and approach camera and flyover corridor',async()=>{
 const a=await open(),v=clusterView(a,cat),g=a.geometry,b=g.bounds;assert.equal(v.layers.length,14);assert.equal(v.flags.length,13);
 for(let x=b.minX;x<=b.maxX;x+=5)for(const [z,d] of [[b.minZ,-1],[b.maxZ,1]]){assert.ok(Math.abs(v.ground(x,z)-groundAt(g,x,z))<1e-8);assert.ok(Math.abs(v.ground(x,z+d*.01)-v.ground(x,z))<.06)}
 for(let z=b.minZ;z<=b.maxZ;z+=5)for(const [x,d] of [[b.minX,-1],[b.maxX,1]])assert.ok(Math.abs(v.ground(x+d*.01,z)-v.ground(x,z))<.06);
 for(const e of [820,900,1030,1150,1275]){const c=crest(e),q=m.fromWorld({x:c[0],z:c[1],y:0});assert.ok(Math.abs(v.ground(q.x,q.z)+m.spec.transform.translation.y-estateHeight(...c))<.05)}
 const mesh=Terrain.sampleTerrain(v.bounds,b,1,v.ground,6,v.detailBounds);assert.ok(mesh.xs.length*mesh.zs.length<=210000);
 const tee=a.slot.teePosition,land=m.station(225,4),lay=m.station(408,4),pin=a.slot.pinPosition;
 for(const [f,to] of [[tee,land],[land,lay],[lay,pin]]){
  const heading=aim(f,to),at={...f,y:v.ground(f.x,f.z)},c=shotViewCamera({ball:at,ground:v.ground,heading,putting:false,active:false});assert.ok(c.eye.every(Number.isFinite));
  const targetY=v.ground(to.x,to.z)+1.5;let clearance=Infinity;
  for(let i=2;i<99;i++){const t=i/100,x=c.eye[0]+(to.x-c.eye[0])*t,z=c.eye[2]+(to.z-c.eye[2])*t,y=c.eye[1]+(targetY-c.eye[1])*t;clearance=Math.min(clearance,y-v.ground(x,z))}
  console.log('camera corridor clearance',clearance);assert.ok(clearance>-.1);
 }
 const path=flyoverPath(a.course,tee);
 assert.ok(path.length>440&&path.length<470);
 for(let j=0;j<=20;j++){const c=flyoverCamera(a.course,path,j/20,.65);assert.ok(c.eye.every(Number.isFinite));assert.ok(c.target.every(Number.isFinite));assert.ok(c.eye[1]>v.ground(c.eye[0],c.eye[2]))}
});
