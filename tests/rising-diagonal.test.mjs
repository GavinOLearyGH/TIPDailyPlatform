import test from 'node:test';
import assert from 'node:assert/strict';
import {clusterData as before} from '../dist/tiplinks/cluster-v33.generated.mjs';
import {clusterData as now} from '../dist/tiplinks/cluster-v34.generated.mjs';
import {hole17 as m,modules} from '../tiplinks/rising-diagonal-v01.mjs';
import {hole16} from '../tiplinks/saddle-v01.mjs';
import {clusterView,placements} from '../tiplinks/rising-diagonal-cluster-v01.mjs';
import {clusterView as oldView} from '../tiplinks/saddle-cluster-v01.mjs';
import {proposed,distance} from '../tiplinks/routing-v09.mjs';
import {groundAt,slopeAt,surfaceAt,edgeDistance,validateTopology} from '../construction/geometry.mjs';
import {createLabCatalog} from '../construction/provider.mjs';
import {createRound,Physics,Terrain} from '../engine/releases/0.1.0/index.mjs';
import {frames} from '../tiplinks/southern-pot-carving-v01.mjs';
import {nextReviewSetup} from '../lab/review-progression.mjs';
import {flyoverPath,flyoverCamera,shotViewCamera} from '../gameplay/cameras.mjs';
import {estateHeight} from '../tiplinks/southern-ridge-v07.mjs';
const cat=await createLabCatalog(now);
const open=(wind='calm',precipitation='neutral',pinId='centre',stimp=11)=>cat.open({slug:m.spec.slug,teeId:'standard',pinId,wind,windModel:'fixed',precipitation,stimp});
const aim=(p,t)=>Math.atan2(t.z-p.z,t.x-p.x);
function settle(r){let n=0;while(['air','roll','drop'].includes(r.state.ball.mode)&&n++<21600)r.step();assert.ok(n<21600,'shot settled')}
function hit(r,club,power,target){assert.ok(r.hit(club,power,aim(r.state.ball,target),0));settle(r);assert.equal(r.state.penalties,0);return r.getLie().surface}
const remaining=(r,a)=>Math.hypot(r.state.ball.x-a.slot.pinPosition.x,r.state.ball.z-a.slot.pinPosition.z)/.9144;
test('sixteen sealed packages unchanged, original 375-yard par four and eighteenth routing preserved',async()=>{
 for(const k of ['packages','artifacts','admitted']){assert.deepEqual(now[k].slice(0,16),before[k]);assert.equal(now[k].length,17)}
 assert.ok(validateTopology(placements,placements.slice(1).map((p,i)=>[placements[i].holeId,p.holeId])));
 const a=await open(),h=a.pkg.manifest.holes[0],t=m.toWorld(a.slot.teePosition.x,a.slot.teePosition.z),p=m.toWorld(a.slot.pinPosition.x,a.slot.pinPosition.z);
 assert.equal(h.par,4);assert.equal(h.tees[0].yardage,375);assert.deepEqual([t.x,t.z],proposed[7].points[0]);assert.ok(distance([p.x,p.z],proposed[7].points.at(-1))<.02);
 const setup={slug:'tiplinks-hole-16',teeId:'standard',pinId:'centre',wind:'wsw',stimp:12};assert.deepEqual(nextReviewSetup(cat.list,setup,true),{...setup,slug:m.spec.slug});assert.equal(nextReviewSetup(cat.list,{...setup,slug:m.spec.slug},true),null);
 const estate=await import('../dist/estate-h17/model.mjs');await estate.loadTerrain();assert.equal(estate.routes.filter(r=>r.status==='built').length,17);assert.equal(estate.routes.filter(r=>r.status==='proposed').length,1);
 assert.equal(estate.routes.reduce((s,r)=>s+r.yards,0),6710);assert.equal(estate.routes.reduce((s,r)=>s+r.par,0),72);
 for(let i=9;i<18;i++)assert.deepEqual(estate.routes[i].points,proposed[i-9].points);
 assert.ok(estate.connections.find(c=>c.from===16).metres>80);assert.ok(estate.connections.find(c=>c.from===17).metres>100);
 assert.equal(estate.routes[17].surfaces,undefined);
});
test('diagonal crest, broad landing shelf, green transition, run-up and three gentle pins',async()=>{
 const a=await open(),g=a.geometry,b=g.bounds;let lo=Infinity,hi=-Infinity,fw=0,green=0;
 for(let x=b.minX;x<=b.maxX;x++)for(let z=b.minZ;z<=b.maxZ;z++){
  const l=surfaceAt(g,x,z);
  if(l==='green'){const h=groundAt(g,x,z);lo=Math.min(lo,h);hi=Math.max(hi,h);green=Math.max(green,slopeAt(g,x,z))}
  if(l==='fairway'&&g.surfaces.sand.every(r=>edgeDistance([x,z],r)>5))fw=Math.max(fw,slopeAt(g,x,z));
 }
 console.log('green relief',hi-lo,'max green grade',green,'max fairway grade',fw);assert.ok(hi-lo>.5&&hi-lo<1.5);assert.ok(green<.12&&fw<.18);
 for(const p of a.pkg.manifest.holes[0].pins){await open('calm','neutral',p.pinId,14);for(const x of [-1,0,1])for(const z of [-1,0,1])assert.ok(slopeAt(g,p.position.x+x,p.position.z+z)<.03)}
 assert.ok(slopeAt(g,0,0)<.03);
 const slopeStation=(d,v=0)=>{const p=m.station(d,v);return groundAt(g,p.x,p.z)};
 assert.ok(slopeStation(175,12)>slopeStation(225,5)+1.5);
 assert.ok(slopeStation(175,12)>a.slot.teePosition.y+2);
 assert.ok(slopeStation(300)<a.slot.pinPosition.y-.4);
 for(let d=280;d<=370;d+=5){const p=m.station(d,4);assert.ok(['fairway','surround','green'].includes(surfaceAt(g,p.x,p.z)))}
});
test('15 wind and ground combinations permit attacking and conservative tee shots, and approach routes work',async()=>{
 let tested=0;
 for(const ground of ['neutral','dry','wet'])for(const wind of ['calm','head','tail','cross','wsw']){
  const a=await open(wind,ground),r=createRound(a.course,a.setup);
  assert.equal(hit(r,'Driver',1,m.station(240,-5)),'fairway',wind+' '+ground+' attack');
  const attack=remaining(r,a);assert.ok(attack>75&&attack<165);
  let conservative=false;for(const [club,d,v] of [['3 Wood',210,wind==='cross'?-1:wind==='wsw'?1:wind==='tail'?2:12],['4 Hybrid',200,wind==='cross'?-3:wind==='wsw'?3:13],['3 Wood',210,0],['4 Hybrid',200,0]]){
   const q=createRound(a.course,a.setup),l=hit(q,club,1,m.station(d,v));
   if(l==='fairway'&&remaining(q,a)>attack+15&&remaining(q,a)<220){conservative=true;break}
  }assert.ok(conservative,wind+' '+ground+' safe line');tested++;
 }
 assert.equal(tested,15);
 const a=await open();for(const [club,d,v,second,power] of [['Driver',240,-5,'PW',1],['3 Wood',210,12,'7 Iron',1],['4 Hybrid',200,13,'5 Iron',1]]){
  const r=createRound(a.course,a.setup);assert.equal(hit(r,club,1,m.station(d,v)),'fairway');assert.equal(hit(r,second,power,a.slot.pinPosition),'green');assert.ok(remaining(r,a)<12);
 }
 for(const [wind,precip,pin,clubs] of [['head','wet','front',['7 Iron','6 Iron','8 Iron']],['wsw','dry','rear-right',['PW','GW','9 Iron','SW']],['cross','neutral','centre',['9 Iron','PW','8 Iron','7 Iron']],['tail','wet','rear-right',['PW','GW','9 Iron']]]){
  const a=await open(wind,precip,pin),r=createRound(a.course,a.setup);assert.equal(hit(r,'Driver',1,m.station(240,-5)),'fairway');const state=structuredClone(r.state),p=a.slot.pinPosition;let reached=false;
  for(const club of clubs){for(const power of [1,.95,.9,.85,.8]){const q=createRound(a.course,a.setup);Object.assign(q.state,structuredClone(state));const target={x:p.x,z:p.z+(wind==='cross'?-10:wind==='wsw'?-5:0)};if(hit(q,club,power,target)==='green'&&remaining(q,a)<15){reached=true;break}}if(reached)break}
  assert.ok(reached,wind+' '+precip+' '+pin);
 }
});
test('five strategic bunkers can be reached by actual shots; steep flagward face and standard SW recovery',async()=>{
 const a=await open(),g=a.geometry,pots=frames(m.sources[0],g);assert.equal(pots.length,5);
 for(const p of pots){
  const lip=p.frontY-p.centreY,exit=p.backY-p.centreY;console.log('pot',p.i+1,'lip',lip,'exit',exit);assert.ok(lip>1.7&&lip-exit>.55);
  const r=createRound(a.course,a.setup),[club,power]=[['4 Hybrid',.9],['Driver',1],['Driver',1],['8 Iron',.75],['7 Iron',.9]][p.i];
  if(p.i>=3)assert.equal(hit(r,'Driver',1,m.station(240,-5)),'fairway');
  assert.equal(hit(r,club,power,{x:p.c[0],z:p.c[1]}),'sand','pot '+p.i);assert.ok(Math.hypot(r.state.ball.x-p.c[0],r.state.ball.z-p.c[1])<8);
  let escaped=false;for(const heading of [Math.atan2(-p.dir[1],-p.dir[0]),Math.atan2(p.dir[0],-p.dir[1]),Math.atan2(-p.dir[0],p.dir[1])])for(const power of [.35,.5]){
   const r=createRound(a.course,a.setup);r.state.ball=Physics.newBall({x:p.c[0],z:p.c[1]},a.course.ground);r.state.teed=false;assert.equal(r.getLie().surface,'sand');r.hit('SW',power,heading,0);settle(r);if(r.getLie().surface!=='sand'&&!r.state.penalties)escaped=true;
  }assert.ok(escaped,'pot '+p.i);
 }
});
test('17-layer connected world respects H16 mesh, preserves H18 native site, and supports tee and green cameras',async()=>{
 const a=await open(),v=clusterView(a,cat),g=a.geometry,b=g.bounds;assert.equal(v.layers.length,17);assert.equal(v.flags.length,16);
 for(let x=b.minX;x<=b.maxX;x+=3)for(const [z,d] of [[b.minZ,-1],[b.maxZ,1]]){assert.ok(Math.abs(v.ground(x,z)-groundAt(g,x,z))<1e-8);assert.ok(Math.abs(v.ground(x,z+d*.01)-v.ground(x,z))<.06)}
 for(let z=b.minZ;z<=b.maxZ;z+=3)for(const [x,d] of [[b.minX,-1],[b.maxX,1]])assert.ok(Math.abs(v.ground(x+d*.01,z)-v.ground(x,z))<.06);
 const old=await createLabCatalog(before),a15=await cat.open({slug:hole16.spec.slug,teeId:'standard',pinId:'centre'}),old15=await old.open({slug:hole16.spec.slug,teeId:'standard',pinId:'centre'}),v15=clusterView(a15,cat),prior15=oldView(old15,old);
 const bb=a15.geometry.bounds;for(let x=bb.minX;x<=bb.maxX;x+=8)for(let z=bb.minZ;z<=bb.maxZ;z+=8)assert.equal(v15.ground(x,z),prior15.ground(x,z));
 const future=proposed[8].points[0],f=m.fromWorld({x:future[0],z:future[1],y:0});assert.ok(Math.abs(v.ground(f.x,f.z)+m.spec.transform.translation.y-estateHeight(...future))<.05);
 const mesh=Terrain.sampleTerrain(v.bounds,b,1,v.ground,6,v.detailBounds);console.log('mesh vertices',mesh.xs.length*mesh.zs.length);assert.ok(mesh.xs.length*mesh.zs.length<=210000);
 const tee=a.slot.teePosition,pin=a.slot.pinPosition;
 for(const [from,to] of [[tee,m.station(200,10)],[tee,m.station(230,-3)],[m.station(240,4),pin]]){
  const c=shotViewCamera({ball:{...from,y:v.ground(from.x,from.z)},ground:v.ground,heading:aim(from,to),putting:false,active:false});let clearance=Infinity;
  for(let i=2;i<99;i++){const t=i/100,x=c.eye[0]+(to.x-c.eye[0])*t,z=c.eye[2]+(to.z-c.eye[2])*t,y=c.eye[1]+(v.ground(to.x,to.z)+1.5-c.eye[1])*t;clearance=Math.min(clearance,y-v.ground(x,z))}
  console.log('camera reference clearance',clearance);assert.ok(clearance>-.35);
 }
 const path=flyoverPath(a.course,tee);assert.ok(path.length>m.length*.85&&path.length<m.length*1.1);
 for(let j=0;j<=20;j++){const c=flyoverCamera(a.course,path,j/20,.65);assert.ok(c.eye.every(Number.isFinite));assert.ok(c.target.every(Number.isFinite));assert.ok(c.eye[1]>v.ground(c.eye[0],c.eye[2]))}
});
