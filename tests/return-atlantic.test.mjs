import test from 'node:test';
import assert from 'node:assert/strict';
import {clusterData as before} from '../dist/tiplinks/cluster-v24-1.generated.mjs';
import {clusterData as now} from '../dist/tiplinks/cluster-v27.generated.mjs';
import {modules,hole10,newSources} from '../tiplinks/return-atlantic-v01.mjs';
import {clusterView,placements} from '../tiplinks/return-atlantic-cluster-v01.mjs';
import {frames} from '../tiplinks/bunker-architecture-v10.mjs';
import {proposed,routeLength} from '../tiplinks/routing-v06.mjs';
import {groundAt,slopeAt,surfaceAt,edgeDistance,validateTopology} from '../construction/geometry.mjs';
import {createLabCatalog} from '../construction/provider.mjs';
import {createRound,Physics} from '../engine/releases/0.1.0/index.mjs';
import {nextReviewSetup} from '../lab/review-progression.mjs';
const catalog=await createLabCatalog(now),open=(wind='calm',pinId='centre',stimp=11)=>catalog.open({slug:'tiplinks-hole-10',teeId:'standard',pinId,wind,stimp});
const a=await open(),g=a.geometry,pin=a.slot.pinPosition,aim=(p,t)=>Math.atan2(t.z-p.z,t.x-p.x);
function settle(r){let n=0;while(['air','roll','drop'].includes(r.state.ball.mode)&&n++<21600)r.step();assert.ok(n<21600,'shot settled');return r.state.ball}
function drive(active,club,offset=2){const r=createRound(active.course,active.setup);assert.ok(r.hit(club,1,aim(r.state.ball,hole10.station(220,offset)),0));settle(r);assert.equal(r.state.penalties,0);return r}
test('ten admitted holes; original first nine exact, route and yardage unchanged',async()=>{
 for(const k of ['packages','artifacts','admitted'])assert.deepEqual(now[k].slice(0,9),before[k]);
 assert.equal(now.packages.length,10);assert.equal(modules.length,10);assert.equal(a.slot.localNumber,10);assert.equal(a.slot.par,4);
 assert.equal(a.pkg.manifest.holes[0].tees[0].yardage,350);assert.equal(Math.round(routeLength(proposed[0].points)/.9144),350);
 const end=hole10.toWorld(pin.x,pin.z);assert.ok(Math.hypot(end.x-proposed[0].points.at(-1)[0],end.z-proposed[0].points.at(-1)[1])<.02);
 const tee=hole10.toWorld(a.slot.teePosition.x,a.slot.teePosition.z);assert.deepEqual([tee.x,tee.z],proposed[0].points[0]);
 assert.ok(validateTopology(placements,placements.slice(1).map((p,i)=>[placements[i].holeId,p.holeId])));
 const config={slug:'tiplinks-hole-9',teeId:'standard',pinId:'centre',wind:'wsw',stimp:12};
 assert.deepEqual(nextReviewSetup(catalog.list,config,true),{...config,slug:'tiplinks-hole-10'});assert.equal(nextReviewSetup(catalog.list,{...config,slug:'tiplinks-hole-10'},true),null);
 const estate=await import('../dist/estate-h10/model.mjs');await estate.loadTerrain();assert.equal(estate.routes.filter(r=>r.status==='built').length,10);assert.equal(estate.routes.filter(r=>r.status==='proposed').length,8);assert.equal(estate.routes.reduce((s,r)=>s+r.yards,0),6785);assert.deepEqual(estate.routes[9].points,proposed[0].points);
});
test('fairway crest, playable landing width, grade and continuous green joins',async()=>{
 const at=d=>{const p=hole10.station(d);return groundAt(g,p.x,p.z)};
 assert.ok(at(195)-at(0)>6);assert.ok(at(195)-pin.y>8);
 let n=0,max=0;for(let x=g.bounds.minX;x<=g.bounds.maxX;x++)for(let z=g.bounds.minZ;z<=g.bounds.maxZ;z++){
  if(surfaceAt(g,x,z)==='fairway'&&g.surfaces.sand.every(r=>edgeDistance([x,z],r)>5)){max=Math.max(max,slopeAt(g,x,z));n++}
 }
 assert.ok(n>8000&&max<.20);console.log('H10 fairway samples',n,'max grade away from pots:',(100*max).toFixed(1)+'%');
 for(const d of [190,200,210,230,240,275,300])for(const offset of [-8,0,8]){const p=hole10.station(d,offset);assert.equal(surfaceAt(g,p.x,p.z),'fairway');assert.ok(slopeAt(g,p.x,p.z)<.18)}
 for(const p of a.pkg.manifest.holes[0].pins){await open('calm',p.pinId,14);for(const dx of [-1,0,1])for(const dz of [-1,0,1])assert.ok(slopeAt(g,p.position.x+dx,p.position.z+dz)<=.03)}
 // Genuine internal variation but no step or steep mown-edge ring.
 let min=Infinity,maxY=-Infinity;for(let x=305;x<=332;x++)for(let z=-12;z<=12;z++)if(surfaceAt(g,x,z)==='green'){const h=groundAt(g,x,z);min=Math.min(min,h);maxY=Math.max(maxY,h)}
 assert.ok(maxY-min>.20&&maxY-min<1.2);
 for(const [x,z] of g.surfaces.green[0])assert.ok(slopeAt(g,x,z)<.15,'green perimeter');
});
test('calm and varied winds: attainable fairway, successful approaches and no runaway tee ball',async()=>{
 for(const wind of ['calm','head','tail','cross','wsw']){
  const active=await open(wind);const hybrid=drive(active,'4 Hybrid'),wood=drive(active,'3 Wood'),driver=drive(active,'Driver');
  assert.equal(hybrid.getLie().surface,'fairway');assert.equal(wood.getLie().surface,'fairway');
  for(const r of [hybrid,wood,driver])assert.ok(r.state.ball.x<270,'no tee ball runs through green');
  if(wind==='calm'){
   for(const [r,club,power] of [[hybrid,'7 Iron',1],[wood,'7 Iron',.9],[driver,'9 Iron',.8]]){
    assert.equal(r.getLie().surface,'fairway');assert.ok(r.hit(club,power,aim(r.state.ball,pin),0));settle(r);assert.equal(r.getLie().surface,'green');assert.equal(r.state.penalties,0)
   }
  }
 }
});
test('four asymmetric pots, measured flagward lip and recoverable sand shots',()=>{
 const pots=frames(newSources[0],g);assert.equal(pots.length,4);
 for(const p of pots){
  assert.ok(p.frontY-p.centreY>=1.45);assert.ok(p.backY-p.centreY<=.85);
  let escape=false;for(const heading of [Math.atan2(-p.dir[1],-p.dir[0]),Math.atan2(p.dir[0],-p.dir[1]),Math.atan2(-p.dir[0],p.dir[1])]){
   const r=createRound(a.course,a.setup);r.state.ball=Physics.newBall({x:p.c[0],z:p.c[1]},a.course.ground);r.state.teed=false;assert.equal(r.getLie().surface,'sand');r.hit('SW',.35,heading,0);settle(r);if(r.getLie().surface!=='sand'&&!r.state.penalties)escape=true
  }assert.ok(escape,'pot '+p.i+' has a usable escape');
 }
});
test('connected estate includes ten holes and preserves exact physical height at field seams',async()=>{
 const v=clusterView(a,catalog);assert.equal(v.layers.length,10);assert.equal(v.flags.length,9);assert.ok(v.waterLayers.length>0);
 const b=g.bounds;for(let x=b.minX;x<=b.maxX;x+=8)for(const [z,d] of [[b.minZ,-1],[b.maxZ,1]]){
  assert.ok(Math.abs(v.ground(x,z)-groundAt(g,x,z))<1e-9);assert.ok(Math.abs(v.ground(x,z+d*.01)-v.ground(x,z))<.05)
 }
 for(let z=b.minZ;z<=b.maxZ;z+=8)for(const [x,d] of [[b.minX,-1],[b.maxX,1]])assert.ok(Math.abs(v.ground(x+d*.01,z)-v.ground(x,z))<.05);
 const h9=await catalog.open({slug:'tiplinks-hole-9',teeId:'standard',pinId:'centre'});const v9=clusterView(h9,catalog);assert.equal(v9.layers.length,10);assert.ok(Math.abs(v9.ground(h9.slot.pinPosition.x,h9.slot.pinPosition.z)-h9.slot.pinPosition.y)<1e-9);
});
