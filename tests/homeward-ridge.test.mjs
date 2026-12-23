import test from 'node:test';
import assert from 'node:assert/strict';
import {clusterData as before} from '../dist/tiplinks/cluster-v34.generated.mjs';
import {clusterData as now} from '../dist/tiplinks/cluster-v35.generated.mjs';
import {hole18 as m,modules} from '../tiplinks/homeward-ridge-v01.mjs';
import {hole17} from '../tiplinks/rising-diagonal-v01.mjs';
import {clusterView,placements} from '../tiplinks/homeward-ridge-cluster-v01.mjs';
import {clusterView as oldView} from '../tiplinks/rising-diagonal-cluster-v01.mjs';
import {proposed,distance} from '../tiplinks/routing-v09.mjs';
import {groundAt,slopeAt,surfaceAt,edgeDistance,validateTopology} from '../construction/geometry.mjs';
import {createLabCatalog} from '../construction/provider.mjs';
import {createRound,Physics,Terrain} from '../engine/releases/0.1.0/index.mjs';
import {frames} from '../tiplinks/southern-pot-carving-v01.mjs';
import {nextReviewSetup} from '../lab/review-progression.mjs';
import {flyoverPath,flyoverCamera,shotViewCamera} from '../gameplay/cameras.mjs';
const cat=await createLabCatalog(now);
const open=(wind='calm',precipitation='neutral',pinId='centre',stimp=11)=>cat.open({slug:m.spec.slug,teeId:'standard',pinId,wind,windModel:'fixed',precipitation,stimp});
const aim=(p,t)=>Math.atan2(t.z-p.z,t.x-p.x);
function settle(r){let n=0;while(['air','roll','drop'].includes(r.state.ball.mode)&&n++<21600)r.step();assert.ok(n<21600,'shot settled')}
function hit(r,club,power,target){assert.ok(r.hit(club,power,aim(r.state.ball,target),0));settle(r);assert.equal(r.state.penalties,0);return r.getLie().surface}
const remaining=(r,a)=>Math.hypot(r.state.ball.x-a.slot.pinPosition.x,r.state.ball.z-a.slot.pinPosition.z)/.9144;
test('seventeen sealed packages unchanged, eighteen-hole scorecard/routing and complete sequential practice',async()=>{
 for(const k of ['packages','artifacts','admitted']){assert.deepEqual(now[k].slice(0,17),before[k]);assert.equal(now[k].length,18)}
 assert.ok(validateTopology(placements,placements.slice(1).map((p,i)=>[placements[i].holeId,p.holeId])));
 const a=await open(),h=a.pkg.manifest.holes[0],t=m.toWorld(a.slot.teePosition.x,a.slot.teePosition.z),p=m.toWorld(a.slot.pinPosition.x,a.slot.pinPosition.z);
 assert.equal(h.par,4);assert.equal(h.tees[0].yardage,410);assert.deepEqual([t.x,t.z],proposed[8].points[0]);assert.ok(distance([p.x,p.z],proposed[8].points.at(-1))<.02);
 assert.equal(new Set(cat.list.map(h=>h.slug)).size,18);
 const first={slug:'tiplinks-hole-1',teeId:'standard',pinId:'centre',wind:'wsw',windModel:'fixed',precipitation:'dry',stimp:12};let setup=first;
 for(let n=1;n<=18;n++){
  assert.equal(setup.slug,'tiplinks-hole-'+n);assert.equal(nextReviewSetup(cat.list,setup,false),null);
  const active=await cat.open({...setup,sessionId:'homeward-review-'+n});assert.equal(active.slot.localNumber,n);assert.equal(active.session.snapshot().round.strokes,0);
  const next=nextReviewSetup(cat.list,setup,true);if(n===18){assert.equal(next,null);break}
  assert.deepEqual(next,{...first,slug:'tiplinks-hole-'+(n+1)});setup=next;
 }
 const estate=await import('../dist/estate-h18/model.mjs');await estate.loadTerrain();
 assert.equal(estate.routes.filter(r=>r.status==='built').length,18);assert.equal(estate.routes.filter(r=>r.status==='proposed').length,0);
 assert.equal(estate.routes.reduce((s,r)=>s+r.yards,0),6710);assert.equal(estate.routes.reduce((s,r)=>s+r.par,0),72);
 assert.equal(estate.routes.slice(0,9).reduce((s,r)=>s+r.yards,0),3345);assert.equal(estate.routes.slice(9).reduce((s,r)=>s+r.yards,0),3365);
 for(let i=9;i<18;i++)assert.deepEqual(estate.routes[i].points,proposed[i-9].points);
 assert.equal(estate.measurements.length,18);assert.ok(estate.measurements.every(r=>r.profile.every(p=>p.every(Number.isFinite))));
 assert.ok(estate.connections.find(c=>c.from===17).metres>100);assert.ok(estate.connections.find(c=>c.from===18).metres>110&&estate.connections.find(c=>c.from===18).metres<125);
 for(const r of estate.routes){assert.equal(estate.surface(...r.tee),'tee');assert.equal(estate.surface(...r.green),'green');assert.ok(estate.viewpoints.some(v=>v.id==='h'+r.n+'-tee'))}
});
test('descending valley, broad floor and rising green: grade limits, run-up and distinct pins',async()=>{
 const a=await open(),g=a.geometry,b=g.bounds;let lo=Infinity,hi=-Infinity,fw=0,green=0;
 for(let x=b.minX;x<=b.maxX;x++)for(let z=b.minZ;z<=b.maxZ;z++){
  const l=surfaceAt(g,x,z);
  if(l==='green'){const h=groundAt(g,x,z);lo=Math.min(lo,h);hi=Math.max(hi,h);green=Math.max(green,slopeAt(g,x,z))}
  if(l==='fairway'&&g.surfaces.sand.every(r=>edgeDistance([x,z],r)>5))fw=Math.max(fw,slopeAt(g,x,z));
 }
 console.log('green relief',hi-lo,'max green grade',green,'max fairway grade',fw);assert.ok(hi-lo>.7&&hi-lo<1.5);assert.ok(green<.10&&fw<.18);
 for(const p of a.pkg.manifest.holes[0].pins){await open('calm','neutral',p.pinId,14);for(const x of [-1,0,1])for(const z of [-1,0,1])assert.ok(slopeAt(g,p.position.x+x,p.position.z+z)<.03)}
 assert.ok(slopeAt(g,0,0)<.03);
 const h=(d,v=0)=>{const p=m.station(d,v);return groundAt(g,p.x,p.z)};
 assert.ok(h(0)-h(225)>4.5);assert.ok(h(410)-h(225)>2.2);
 for(let d=285;d<=395;d+=5){const p=m.station(d,-4);assert.ok(['fairway','surround','green'].includes(surfaceAt(g,p.x,p.z)))}
});
test('15 wind and ground combinations permit attacking and conservative tee shots, with viable par-four approaches',async()=>{
 let tested=0;
 for(const ground of ['neutral','dry','wet'])for(const wind of ['calm','head','tail','cross','wsw']){
  const a=await open(wind,ground),r=createRound(a.course,a.setup);
  assert.equal(hit(r,'Driver',1,m.station(240,-8)),'fairway',wind+' '+ground+' attack');
  const attack=remaining(r,a);assert.ok(attack>110&&attack<190);
  const q=createRound(a.course,a.setup);assert.equal(hit(q,wind==='cross'?'4 Hybrid':'3 Wood',1,wind==='cross'?m.station(200,13):m.station(210,12)),'fairway',wind+' '+ground+' conservative');
  assert.ok(remaining(q,a)>attack+15&&remaining(q,a)<230);tested++;
 }
 assert.equal(tested,15);
 const a=await open();for(const [club,d,v,second,power] of [['Driver',240,-8,'7 Iron',1],['3 Wood',210,12,'4 Hybrid',1],['4 Hybrid',200,13,'3 Wood',1]]){
  const r=createRound(a.course,a.setup);assert.equal(hit(r,club,1,m.station(d,v)),'fairway');assert.equal(hit(r,second,power,a.slot.pinPosition),'green');assert.ok(remaining(r,a)<12);
 }
 for(const [wind,precip,pin,clubs] of [['head','wet','front',['4 Iron','5 Iron','4 Hybrid','6 Iron']],['wsw','dry','rear-right',['4 Iron','5 Iron','4 Hybrid','6 Iron']],['cross','neutral','centre',['7 Iron','6 Iron','8 Iron','5 Iron']],['tail','wet','rear-right',['9 Iron','8 Iron','7 Iron','PW']]]){
  const a=await open(wind,precip,pin),r=createRound(a.course,a.setup);assert.equal(hit(r,'Driver',1,m.station(240,-8)),'fairway');const state=structuredClone(r.state),p=a.slot.pinPosition;let reached=false;
  for(const club of clubs){for(const power of [1,.95,.9,.85,.8]){const q=createRound(a.course,a.setup);Object.assign(q.state,structuredClone(state));const target={x:p.x,z:p.z};if(hit(q,club,power,target)==='green'&&remaining(q,a)<20){reached=true;break}}if(reached)break}
  assert.ok(reached,wind+' '+precip+' '+pin);
 }
});
test('six strategic bunkers reached through actual shots, flagward lips and standard sand-wedge escapes',async()=>{
 const a=await open(),g=a.geometry,pots=frames(m.sources[0],g);assert.equal(pots.length,6);
 const shots=[['calm','4 Hybrid',.9],['tail','3 Wood',1],['calm','Driver',1],['calm','7 Iron',.55],['calm','7 Iron',.9],['calm','5 Iron',1]];
 for(const p of pots){
  const lip=p.frontY-p.centreY,exit=p.backY-p.centreY;console.log('pot',p.i+1,'lip',lip,'exit',exit);assert.ok(lip>1.7&&lip-exit>.55);
  const [wind,club,power]=shots[p.i],cond=await open(wind),r=createRound(cond.course,cond.setup);
  if(p.i>=3)assert.equal(hit(r,'Driver',1,m.station(240,-8)),'fairway');
  assert.equal(hit(r,club,power,{x:p.c[0],z:p.c[1]}),'sand','pot '+p.i);assert.ok(Math.hypot(r.state.ball.x-p.c[0],r.state.ball.z-p.c[1])<9);
  let escaped=false;for(const heading of [Math.atan2(-p.dir[1],-p.dir[0]),Math.atan2(p.dir[0],-p.dir[1]),Math.atan2(-p.dir[0],p.dir[1])])for(const power of [.35,.5]){
   const r=createRound(a.course,a.setup);r.state.ball=Physics.newBall({x:p.c[0],z:p.c[1]},a.course.ground);r.state.teed=false;assert.equal(r.getLie().surface,'sand');r.hit('SW',power,heading,0);settle(r);if(r.getLie().surface!=='sand'&&!r.state.penalties)escaped=true;
  }assert.ok(escaped,'pot '+p.i);
 }
});
test('18-layer connected world preserves H1 and H17 geometry, terrain seams and camera sightlines',async()=>{
 const a=await open(),v=clusterView(a,cat),g=a.geometry,b=g.bounds;assert.equal(v.layers.length,18);assert.equal(v.flags.length,17);
 for(let x=b.minX;x<=b.maxX;x+=3)for(const [z,d] of [[b.minZ,-1],[b.maxZ,1]]){assert.ok(Math.abs(v.ground(x,z)-groundAt(g,x,z))<1e-8);assert.ok(Math.abs(v.ground(x,z+d*.01)-v.ground(x,z))<.06)}
 for(let z=b.minZ;z<=b.maxZ;z+=3)for(const [x,d] of [[b.minX,-1],[b.maxX,1]])assert.ok(Math.abs(v.ground(x+d*.01,z)-v.ground(x,z))<.06);
 const old=await createLabCatalog(before);
 for(const slug of ['tiplinks-hole-1',hole17.spec.slug]){
  const cfg={slug,teeId:'standard',pinId:'centre'},active=await cat.open(cfg),prior=await old.open(cfg),nv=clusterView(active,cat),pv=oldView(prior,old),bb=active.geometry.bounds;
  for(let x=bb.minX;x<=bb.maxX;x+=8)for(let z=bb.minZ;z<=bb.maxZ;z+=8)assert.equal(nv.ground(x,z),pv.ground(x,z));
 }
 const mesh=Terrain.sampleTerrain(v.bounds,b,1,v.ground,6,v.detailBounds);console.log('mesh vertices',mesh.xs.length*mesh.zs.length);assert.ok(mesh.xs.length*mesh.zs.length<=210000);
 const tee=a.slot.teePosition,pin=a.slot.pinPosition;
 for(const [from,to] of [[tee,m.station(200,10)],[tee,m.station(235,-5)],[m.station(240,4),pin]]){
  const c=shotViewCamera({ball:{...from,y:v.ground(from.x,from.z)},ground:v.ground,heading:aim(from,to),putting:false,active:false});let clearance=Infinity;
  for(let i=2;i<99;i++){const t=i/100,x=c.eye[0]+(to.x-c.eye[0])*t,z=c.eye[2]+(to.z-c.eye[2])*t,y=c.eye[1]+(v.ground(to.x,to.z)+1.5-c.eye[1])*t;clearance=Math.min(clearance,y-v.ground(x,z))}
  console.log('camera reference clearance',clearance);assert.ok(clearance>-.35);
 }
 const path=flyoverPath(a.course,tee);assert.ok(path.length>m.length*.85&&path.length<m.length*1.1);
 for(let j=0;j<=20;j++){const c=flyoverCamera(a.course,path,j/20,.65);assert.ok(c.eye.every(Number.isFinite));assert.ok(c.target.every(Number.isFinite));assert.ok(c.eye[1]>v.ground(c.eye[0],c.eye[2]))}
});
