import test from 'node:test';
import assert from 'node:assert/strict';
import {clusterData as before} from '../dist/tiplinks/cluster-v27.generated.mjs';
import {clusterData as now} from '../dist/tiplinks/cluster-v28.generated.mjs';
import {hole11,newSources,modules} from '../tiplinks/atlantic-shelf-v01.mjs';
import {clusterView,placements} from '../tiplinks/atlantic-shelf-cluster-v01.mjs';
import {proposed as prior} from '../tiplinks/routing-v07.mjs';
import {proposed} from '../tiplinks/routing-v08.mjs';
import {estateHeight} from '../tiplinks/southern-ridge-v07.mjs';
import {study,corridorGap,oceanSightline} from '../tiplinks/routing-v07-study.mjs';
import {frames} from '../tiplinks/bunker-architecture-v10.mjs';
import {groundAt,slopeAt,surfaceAt,edgeDistance,validateTopology} from '../construction/geometry.mjs';
import {createLabCatalog} from '../construction/provider.mjs';
import {createRound,Physics} from '../engine/releases/0.1.0/index.mjs';
import {nextReviewSetup} from '../lab/review-progression.mjs';
const catalog=await createLabCatalog(now),open=(wind='calm',pinId='centre',stimp=11)=>catalog.open({slug:'tiplinks-hole-11',teeId:'standard',pinId,wind,stimp});
const a=await open(),g=a.geometry,pin=a.slot.pinPosition;
const aim=(p,t)=>Math.atan2(t.z-p.z,t.x-p.x);
function settle(r){let n=0;while(['air','roll','drop'].includes(r.state.ball.mode)&&n++<21600)r.step();assert.ok(n<21600,'shot settled');return r.state.ball}
test('eleven admissions only; H1–10 exact; H12 par 3 planning only; all other routes unchanged',async()=>{
 for(const k of ['packages','artifacts','admitted'])assert.deepEqual(now[k].slice(0,10),before[k]);
 assert.equal(now.packages.length,11);assert.equal(modules.length,11);assert.equal(a.slot.par,4);
 assert.equal(a.pkg.manifest.holes[0].tees[0].yardage,415);
 for(const [i,r] of proposed.entries())if(r.n!==12)assert.deepEqual([r.points,r.par,r.yards],[prior[i].points,prior[i].par,prior[i].yards]);
 const r12=proposed.find(r=>r.n===12);assert.equal(r12.par,3);assert.equal(r12.yards,215);assert.equal(study(r12).shoreClearance>60,true);
 for(const r of [proposed[1],proposed[3]])assert.ok(corridorGap(r12,r)>12);
 for(const p of r12.points)assert.ok(oceanSightline(...p).visible);
 const tee=hole11.toWorld(a.slot.teePosition.x,a.slot.teePosition.z),green=hole11.toWorld(pin.x,pin.z);
 assert.deepEqual([tee.x,tee.z],prior[1].points[0]);assert.ok(Math.hypot(green.x-593,green.z-1319)<.02);
 assert.ok(validateTopology(placements,placements.slice(1).map((p,i)=>[placements[i].holeId,p.holeId])));
 const config={slug:'tiplinks-hole-10',teeId:'standard',pinId:'centre',wind:'wsw',stimp:12};
 assert.equal(nextReviewSetup(catalog.list,config,true).slug,'tiplinks-hole-11');assert.equal(nextReviewSetup(catalog.list,{...config,slug:'tiplinks-hole-11'},true),null);
 const estate=await import('../dist/estate-h11/model.mjs');await estate.loadTerrain();
 assert.equal(estate.routes.filter(r=>r.status==='built').length,11);assert.equal(estate.routes.filter(r=>r.status==='proposed').length,7);
 assert.equal(estate.routes.reduce((s,r)=>s+r.yards,0),6655);assert.equal(estate.routes.reduce((s,r)=>s+r.par,0),72);
 assert.deepEqual(estate.routes[11].points,r12.points);
});
test('natural crest and landing shelves, readable green relief and continuous mown edges',async()=>{
 const at=d=>{const p=hole11.station(d);return groundAt(g,p.x,p.z)};
 assert.ok(at(225)-at(0)>8);assert.ok(at(225)-pin.y>2);
 let n=0,max=0,lo=Infinity,hi=-Infinity;
 for(let x=g.bounds.minX;x<=g.bounds.maxX;x++)for(let z=g.bounds.minZ;z<=g.bounds.maxZ;z++){
  const lie=surfaceAt(g,x,z);
  if(lie==='fairway'&&g.surfaces.sand.every(r=>edgeDistance([x,z],r)>5)){max=Math.max(max,slopeAt(g,x,z));n++}
  if(lie==='green'){const h=groundAt(g,x,z);lo=Math.min(lo,h);hi=Math.max(hi,h)}
 }
 assert.ok(n>10000&&max<.20);assert.ok(hi-lo>.27&&hi-lo<1.2);console.log('H11 fairway samples',n,'max grade',(max*100).toFixed(1),'%; green relief',(hi-lo).toFixed(2),'m');
 for(const d of [185,205,225,240,260,285,320,365,385])for(const offset of [-7,0,7]){const p=hole11.station(d,offset);assert.ok((d>=365?['fairway','surround']:['fairway']).includes(surfaceAt(g,p.x,p.z)));assert.ok(slopeAt(g,p.x,p.z)<.18)}
 for(const p of a.pkg.manifest.holes[0].pins){await open('calm',p.pinId,14);for(const dx of [-1,0,1])for(const dz of [-1,0,1])assert.ok(slopeAt(g,p.position.x+dx,p.position.z+dz)<=.03)}
 for(const [x,z] of g.surfaces.green[0])assert.ok(slopeAt(g,x,z)<.10);
});
test('unchanged physics: fifteen drives settle on fairway and calm drive/approach reaches green',async()=>{
 for(const wind of ['calm','head','tail','cross','wsw']){
  const active=await open(wind);
  for(const club of ['4 Hybrid','3 Wood','Driver']){
   const r=createRound(active.course,active.setup);assert.ok(r.hit(club,1,aim(r.state.ball,hole11.station(225)),0));settle(r);
   assert.equal(r.getLie().surface,'fairway');assert.equal(r.state.penalties,0);assert.ok(r.state.ball.x<275);
   if(wind==='calm'&&club==='Driver'){
    assert.ok(r.hit('4 Iron',.90,aim(r.state.ball,pin),0));settle(r);assert.equal(r.getLie().surface,'green');assert.equal(r.state.penalties,0);
   }
  }
 }
});
test('four directionally carved pots have meaningful front lips and side/rear escape',()=>{
 const pots=frames(newSources[0],g);assert.equal(pots.length,4);
 for(const p of pots){
  assert.ok(p.frontY-p.centreY>=1.45);assert.ok(p.backY-p.centreY<1.0);assert.ok(p.frontY-p.backY>.6);
  let escape=false;for(const heading of [Math.atan2(-p.dir[1],-p.dir[0]),Math.atan2(p.dir[0],-p.dir[1]),Math.atan2(-p.dir[0],p.dir[1])]){
   const r=createRound(a.course,a.setup);r.state.ball=Physics.newBall({x:p.c[0],z:p.c[1]},a.course.ground);r.state.teed=false;assert.equal(r.getLie().surface,'sand');r.hit('SW',.35,heading,0);settle(r);if(r.getLie().surface!=='sand'&&!r.state.penalties)escape=true
  }assert.ok(escape,'pot '+p.i+' has escape');
 }
});
test('connected rendering uses southern ridge and exact physical height on all fields',async()=>{
 const v=clusterView(a,catalog);assert.equal(v.layers.length,11);assert.equal(v.flags.length,10);assert.ok(v.waterLayers.length>0);
 const b=g.bounds;for(let x=b.minX;x<=b.maxX;x+=8)for(const [z,d] of [[b.minZ,-1],[b.maxZ,1]]){
  assert.ok(Math.abs(v.ground(x,z)-groundAt(g,x,z))<1e-9);assert.ok(Math.abs(v.ground(x,z+d*.01)-v.ground(x,z))<.05)
 }
 for(let z=b.minZ;z<=b.maxZ;z+=8)for(const [x,d] of [[b.minX,-1],[b.maxX,1]])assert.ok(Math.abs(v.ground(x+d*.01,z)-v.ground(x,z))<.05);
 const crest=hole11.fromWorld({x:1150,y:0,z:1155});assert.ok(Math.abs(v.ground(crest.x,crest.z)+25-estateHeight(1150,1155))<1e-8);
 const h10=await catalog.open({slug:'tiplinks-hole-10',teeId:'standard',pinId:'centre'});const v10=clusterView(h10,catalog);assert.equal(v10.layers.length,11);assert.ok(Math.abs(v10.ground(h10.slot.pinPosition.x,h10.slot.pinPosition.z)-h10.slot.pinPosition.y)<1e-9);
});
