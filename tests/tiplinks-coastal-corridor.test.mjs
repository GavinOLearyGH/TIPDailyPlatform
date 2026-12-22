import test from 'node:test';import assert from 'node:assert/strict';
import {compileLabs} from '../construction/compiler.mjs';
import {createLabCatalog,ENGINE,PROVIDER} from '../construction/provider.mjs';
import {newModules,newSources,geometryFor} from '../tiplinks/coastal-corridor.mjs';
import * as world from '../tiplinks/coastal-corridor-cluster.mjs';
import * as previous from '../tiplinks/architectural-standard-cluster-v14.mjs';
import {clusterData as sealed} from '../dist/tiplinks/cluster-v17.generated.mjs';
import {clusterData as published} from '../dist/tiplinks/cluster-v19.generated.mjs';
import {groundAt,surfaceAt,slopeAt,contains,edgeDistance,validateTopology} from '../construction/geometry.mjs';
import {Physics,Terrain,createRound} from '../engine/releases/0.1.0/index.mjs';
import * as C from '../vendor/tipcore-course/course/1.0.0/index.mjs';
import {bunkerFrames,frame} from '../tiplinks/opening-six-landforms.mjs';
import {shoreAt} from '../tiplinks/coastal-landscape.mjs';
import {flyoverPath,flyoverCamera,shotViewCamera} from '../gameplay/cameras.mjs';
import {puttingRead,greenGridRegion} from '../gameplay/reads.mjs';
import fs from 'node:fs';
import {screenSea} from './helpers/coastal-screen.mjs';
const data=await compileLabs(newSources,{geometryFor}),cat=await createLabCatalog(published),oldCat=await createLabCatalog(sealed);
const route=JSON.parse(fs.readFileSync(new URL('../docs/coastal-routing-v01-data.json',import.meta.url))).routing;
const open=(i,opts={})=>cat.open({slug:world.sources[i].slug,teeId:'standard',pinId:'centre',...opts});
const heading=(p,q)=>Math.atan2(q.z-p.z,q.x-p.x),dist=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
function settle(r,penalty=0){let n=0;while(['air','roll','drop'].includes(r.state.ball.mode)&&n++<21600)r.step();assert.ok(n<21600,'shot settles');assert.equal(r.state.penalties,penalty);return r.state.ball;}
function hit(a,club,power,q=a.slot.pinPosition,off=0){const before=a.session.snapshot(),cmd={holeId:a.slot.holeId,club,power,heading:heading(before.round.ball,q)+off,position:0,releaseTick:before.round.windTick,shotType:''},result=a.session.play(cmd),r=a.animationRound(before,cmd);settle(r);assert.deepEqual(r.state,result.round);const ball=result.round.ball;return {ball,lie:a.course.surface(ball.x,ball.z),remain:dist(ball,a.slot.pinPosition)};}
function place(a,q){const r=createRound(a.course,a.setup);r.state.ball=Physics.newBall(q,a.course.ground);r.state.teed=false;return r;}
function pace(d,s){let a=.025,b=1;for(let i=0;i<20;i++){const m=(a+b)/2;if(Physics.estimatePutt(m,s)<d)a=m;else b=m;}return (a+b)/2;}
test('approved routing, exact six sealed admissions, 3098 yards/par 36; three independent original packages',async()=>{
 for(const k of ['packages','artifacts','admitted']){assert.deepEqual(published[k].slice(0,6),sealed[k]);assert.deepEqual(published[k].slice(6),data[k]);}
 assert.deepEqual(world.placements.slice(0,6),previous.placements);assert.ok(validateTopology(world.placements,world.placements.slice(1).map((p,i)=>[world.placements[i].holeId,p.holeId])));
 assert.deepEqual(published.packages.map(p=>p.manifest.holes[0].tees[0].yardage),[294,482,167,411,536,125,445,337,301]);assert.equal(published.packages.reduce((n,p)=>n+p.manifest.holes[0].tees[0].yardage,0),3098);assert.equal(published.packages.reduce((n,p)=>n+p.manifest.holes[0].par,0),36);
 for(let i=0;i<3;i++){const m=newModules[i],src=newSources[i],p=data.packages[i];assert.deepEqual(m.route,route[i+6].coords);assert.equal(Math.round(m.length/.9144),route[i+6].yards);assert.equal(src.par,4);assert.deepEqual(m.toWorld(0,0,0),{x:m.route[0][0],y:m.spec.transform.translation.y,z:m.route[0][1]});const w=m.toWorld(src.pins[0].x,src.pins[0].z);assert.ok(Math.hypot(w.x-m.route.at(-1)[0],w.z-m.route.at(-1)[1])<.015);await C.assertCompatible(p,ENGINE,PROVIDER);assert.equal(p.manifest.contractVersion,'1.0.0');}
 const bad=structuredClone(published);bad.artifacts[7][1]+=' ';await assert.rejects(()=>createLabCatalog(bad));
});
test('native earthforms, fairway variety, continuous green transitions and directional lips',async()=>{
 let pots=0;
 for(let i=6;i<9;i++){
  const a=await open(i),src=world.sources[i],m=world.modules[i],g=a.geometry,{bounds:b,heightfield:h}=g,ring=g.surfaces.green[0];
  for(const pin of published.packages[i].manifest.holes[0].pins){for(const dx of [-1,0,1])for(const dz of [-1,0,1])assert.ok(slopeAt(g,pin.position.x+dx,pin.position.z+dz)<=.03);}
  // Exact raw boundary quantization maintains a single stitched estate.
  for(let x=b.minX;x<=b.maxX;x+=3)for(const z of [b.minZ,b.maxZ])assert.ok(Math.abs(groundAt(g,x,z)-m.rawHeight(x,z))<=.0051);
  for(let z=b.minZ;z<=b.maxZ;z+=3)for(const x of [b.minX,b.maxX])assert.ok(Math.abs(groundAt(g,x,z)-m.rawHeight(x,z))<=.0051);
  const edges=[],fairwayHeights=[];for(let j=1;j<h.nz-1;j++)for(let k=1;k<h.nx-1;k++){const x=b.minX+k,z=b.minZ+j,n=j*h.nx+k;if(k%5===0&&j%5===0&&surfaceAt(g,x,z)==='fairway')fairwayHeights.push(h.cm[n]/100);const d=edgeDistance([x,z],ring);if(d<8&&!contains([x,z],ring)&&!g.surfaces.sand.some(r=>contains([x,z],r)||edgeDistance([x,z],r)<3.5)){const xx=h.cm[n-1]+h.cm[n+1]-2*h.cm[n],zz=h.cm[n-h.nx]+h.cm[n+h.nx]-2*h.cm[n];edges.push(Math.hypot(xx,zz));}}
  const bend=Math.hypot(...edges)/Math.sqrt(edges.length);assert.ok(bend<18,`H${i+1} no abrupt green join: ${bend}`);assert.ok(Math.max(...fairwayHeights)-Math.min(...fairwayHeights)>2);
  for(const p of bunkerFrames(src,g)){assert.ok(p.frontY-p.centreY>=1.2&&p.frontY-p.backY>=.4,`H${i+1} direction`);pots++;}console.log('H'+(i+1),'green join RMS cm/m²',bend.toFixed(2),'fairway elevation span', (Math.max(...fairwayHeights)-Math.min(...fairwayHeights)).toFixed(1));
 }assert.equal(pots,7);
});
test('driver and positional options, actual approaches, Texas Wedge, sand escapes',async()=>{
 const sequences=[[['3 Wood',1],['3 Wood',1]],[['3 Wood',1],['GW',.95]],[['3 Wood',1],['GW',.9]]];
 for(let i=6;i<9;i++){
  const a=await open(i),m=world.modules[i],p=a.slot.pinPosition,seq=sequences[i-6];const tee=hit(a,...seq[0],m.firstLanding);assert.equal(tee.lie,'fairway');const approach=hit(a,...seq[1],p);assert.equal(approach.lie,'green');assert.ok(approach.remain<18);console.log('H'+(i+1),seq,tee.remain.toFixed(2),approach.remain.toFixed(2));
  const safe=await open(i);assert.equal(hit(safe,'4 Hybrid',1,m.firstLanding).lie,'fairway');
  // Shorter clubs provide a genuine route choice; full driver can run through the turn.
  const f=frame(world.sources[i]);let apron;for(let d=15;d<33;d+=.5){let [x,z]=f.toHole(-d,0);if(a.course.surface(x,z)==='surround'){apron={x,z};break;}}assert.ok(apron);const r=place(a,apron);assert.ok(r.texasWedgeReady());assert.ok(r.hit('Putter',.52,heading(apron,p),0));settle(r);assert.equal(r.state.history[0].metrics.shotType,'Texas Wedge');
  for(const pot of bunkerFrames(world.sources[i],a.geometry)){const q={x:pot.c[0],z:pot.c[1]};let best=Infinity;for(const power of [.3,.4,.5,.6,.7,.8,.9,1]){const r=place(a,q);assert.equal(r.getLie().surface,'sand');assert.ok(r.hit('SW',power,heading(q,p),0));const ball=settle(r);if(dist(q,p)<=36?r.getLie().surface==='green':r.getLie().surface!=='sand'&&dist(ball,p)<dist(q,p)-3)best=Math.min(best,dist(q,p)<=36?dist(ball,p):0);if(best<8)break;}assert.ok(best<18,`H${i+1} bunker escape ${best}`);}
 }
});
test('54 pin/speed combinations: 216 short putts and 54 adjusted lags',async()=>{
 let worst=0,worstLag=0,shorts=0,lags=0;
 for(let i=6;i<9;i++)for(const stimp of [9,10,11,12,13,14])for(const pinId of ['front','centre','rear-right']){
  const a=await open(i,{stimp,pinId}),p=a.slot.pinPosition,centre=world.sources[i].pins[0];
  for(const angle of [0,Math.PI/2,Math.PI,3*Math.PI/2]){const q={x:p.x+1.8*Math.cos(angle),z:p.z+1.8*Math.sin(angle)},r=place(a,q);assert.equal(r.getLie().surface,'green');assert.ok(r.hit('Putter',pace(1.8,r.settings.greenSpeed),heading(q,p),0));const d=dist(settle(r),p);assert.ok(d<1.8);worst=Math.max(worst,d);shorts++;}
  const angle=pinId==='centre'?Math.PI:heading(p,centre),q={x:p.x+7*Math.cos(angle),z:p.z+7*Math.sin(angle)};assert.equal(a.course.surface(q.x,q.z),'green');let best=Infinity;
  for(const mult of [1,.85,1.15,.7,1.3,.55,1.45]){if(best<1.6)break;for(const off of [0,.12,-.12,.24,-.24,.4,-.4,.55,-.55]){const r=place(a,q);assert.ok(r.hit('Putter',Math.min(1,pace(7,r.settings.greenSpeed)*mult),heading(q,p)+off,0));best=Math.min(best,dist(settle(r),p));if(best<1.6)break;}}
  assert.ok(best<2.5,`H${i+1} ${pinId} ${stimp} lag ${best}`);worstLag=Math.max(worstLag,best);lags++;assert.equal(puttingRead(q,p,a.course.ground,q=>a.course.surface(q.x,q.z)==='green').slopes.length,3);assert.equal(greenGridRegion(a.course,p).contains(p.x,p.z),false);
 }assert.equal(shorts,216);assert.equal(lags,54);console.log('worst short/lag',worst.toFixed(2),worstLag.toFixed(2));
});
function waterRays(v,m,q,targets){let count=0,h=v.ground(q.x,q.z)+1.65;for(const w of targets){const t=m.fromWorld({...w,y:0}),dx=t.x-q.x,dz=t.z-q.z,n=Math.ceil(Math.hypot(dx,dz)/3);let ok=true;for(let j=1;j<n;j++){const u=j/n;if(h+(t.y-h)*u<v.ground(q.x+dx*u,q.z+dz*u)){ok=false;break}}if(ok)count++;}return count;}
test('nine connected true terrain layers, mobile mesh budgets, preserved H6 sea, forward flyovers',async()=>{
 for(let i=0;i<9;i++){
  const a=await open(i),m=world.modules[i],v=world.clusterView(a,cat),g=a.geometry,b=g.bounds;assert.equal(v.layers.length,9);assert.equal(v.flags.length,8);assert.ok(v.scenery.fescue.length<=12000);assert.equal(a.course.renderGround,undefined);assert.equal(a.course.waterHeight,-Infinity);
  for(let x=b.minX+.29;x<b.maxX;x+=17)for(let z=b.minZ+.42;z<b.maxZ;z+=17)assert.ok(Math.abs(v.ground(x,z)-groundAt(g,x,z))<1e-10);
  for(const o of world.modules.filter(q=>q!==m)){const other=cat.overview(o.spec.slug),q=o.sources[0].pins[0],p=m.fromWorld(o.toWorld(q.x,q.z));assert.ok(Math.abs(v.ground(p.x,p.z)-groundAt(other,q.x,q.z)-o.spec.transform.translation.y+m.spec.transform.translation.y)<1e-8);assert.notEqual(a.course.surface(p.x,p.z),'green');}
  const t=Terrain.sampleTerrain(v.bounds,b,1,v.ground,6,v.detailBounds);assert.ok(t.xs.length*t.zs.length<=210000,`H${i+1}: ${t.xs.length*t.zs.length}`);console.log('H'+(i+1),'mesh',t.xs.length*t.zs.length);
  const path=flyoverPath(a.course,a.slot.teePosition);for(const aspect of [390/600,844/390,1280/900])for(let j=0;j<=20;j++){const base=flyoverCamera(a.course,path,j/20,aspect),cam=world.coastalFlyoverCamera(i+1,a.course,path,j/20,aspect);assert.deepEqual(cam.target,base.target);assert.equal(cam.eye[0],base.eye[0]);assert.equal(cam.eye[2],base.eye[2]);assert.ok(cam.eye.every(Number.isFinite));}
  if(i===5){const targets=[];for(let z=0;z<=500;z+=25)for(let x=-325;x<=100;x+=25)if(x<shoreAt(z)-10)targets.push({x,z});const oa=await oldCat.open({slug:m.spec.slug,teeId:'standard',pinId:'centre'}),ov=previous.clusterView(oa,oldCat);assert.deepEqual(v.coastalMask,ov.coastalMask);assert.ok(waterRays(v,m,a.slot.pinPosition,targets)>=waterRays(ov,m,a.slot.pinPosition,targets)*.98);}
  if(i===6||i===7){assert.equal(v.waterLayers.length,1);assert.equal(v.waterLayers[0].course.waterHeight,-m.spec.transform.translation.y);const targets=[];for(let z=0;z<=950;z+=25)for(let x=-325;x<=100;x+=25)if(x<shoreAt(z)-10)targets.push({x,z});const rays=waterRays(v,m,a.slot.pinPosition,targets);console.log('H'+(i+1),'standing sea rays',rays);assert.ok(rays>0);}
 }
});

test('coastal sightlines use the actual shot camera and connected terrain, no forced yaw',async()=>{
 for(const i of [6,7]){
  const a=await open(i),m=world.modules[i],v=world.clusterView(a,cat),p=a.slot.pinPosition;
  const land=m.station((i===6?205:195)*.9144),angle=heading(land,p);
  const right=m.station(m.length-3,12),rightAngle=angle+Math.PI/4;
  const forward=screenSea(v,m,land,angle),arrival=screenSea(v,m,p,angle),edge=screenSea(v,m,right,rightAngle);
  console.log('H'+(i+1),'forward approach/arrival/right-edge',forward,arrival,edge);
  if(i===7){assert.ok(forward>=2);assert.ok(arrival>=2);}
  else assert.ok(edge>=3,'H7 side-on Atlantic reveal at green edge');
 }
});
