import test from 'node:test';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {compileLabs} from '../construction/compiler.mjs';
import {createLabCatalog,ENGINE,PROVIDER} from '../construction/provider.mjs';
import {spec,sources,geometryFor,openingView,toWorld,fromWorld,rawHeight} from '../tiplinks/opening.mjs';
import {groundAt,slopeAt,surfaceAt,edgeDistance} from '../construction/geometry.mjs';
import {nativeGrass,linksColor,surfaceEdges} from '../tiplinks/landscape.mjs';
import {shotViewCamera} from '../gameplay/cameras.mjs';
import {createRound,Physics,Terrain} from '../engine/releases/0.1.0/index.mjs';
import * as C from '../vendor/tipcore-course/course/1.0.0/index.mjs';
const data=await compileLabs(sources,{geometryFor}),catalog=await createLabCatalog(data);
const open=(p={})=>catalog.open({slug:spec.slug,teeId:'standard',pinId:'centre',...p});
const cmd=(a,club,power=1,heading=0)=>({holeId:a.slot.holeId,club,power,heading,position:0,releaseTick:a.session.snapshot().round.windTick,shotType:''});
test('TIPLinks preview is original, sealed, isolated practice; three validated pin neighborhoods',async()=>{
 assert.equal(data.packages.length,1);const m=data.packages[0].manifest;
 await C.assertCompatible(data.packages[0],ENGINE,PROVIDER);
 assert.equal(m.artifacts[0].rightsRef,'tiplinks-original');assert.equal(m.holes[0].tees[0].yardage,294);
 assert.equal(m.capabilities.connectedWorld,false);assert.equal(m.capabilities.standalone,true);assert.deepEqual(m.modes.filter(x=>x.available).map(x=>x.modeId),['choose-hole']);
 const g=catalog.overview(spec.slug);for(const p of m.holes[0].pins){assert.ok(slopeAt(g,p.position.x,p.position.z)<=.025);assert.ok(edgeDistance([p.position.x,p.position.z],g.surfaces.green[0])>=3);const a=await open({pinId:p.pinId});assert.equal(a.slot.pinId,p.pinId)}
 assert.deepEqual(await compileLabs(sources,{geometryFor}),data);
 const bad=structuredClone(data);bad.artifacts[0][1]+=' ';await assert.rejects(()=>createLabCatalog(bad));
});
test('arbitrary yaw, actual estate placement, exact rendered playing field, and bounded seam',async()=>{
 const a=await open(),g=a.geometry,b=g.bounds,v=openingView(a),tee=toWorld(0,0,a.slot.teePosition.y),pin=toWorld(a.slot.pinPosition.x,a.slot.pinPosition.z,a.slot.pinPosition.y);
 assert.equal(tee.x,1300);assert.equal(tee.z,735);assert.ok(Math.hypot(pin.x-1520,pin.z-580)<.02);
 assert.ok(pin.y-tee.y>10&&pin.y-tee.y<12);
 for(let x=b.minX+.3;x<b.maxX;x+=5)for(let z=b.minZ+.7;z<b.maxZ;z+=5){
  const h=groundAt(g,x,z),r=fromWorld(toWorld(x,z,h));assert.ok(Math.hypot(r.x-x,r.z-z,r.y-h)<1e-9);assert.equal(v.ground(x,z),h);
 }
 for(let z=b.minZ;z<=b.maxZ;z+=.25)for(const x of [b.minX,b.maxX]){
  assert.equal(v.ground(x,z),groundAt(g,x,z));assert.ok(Math.abs(v.ground(x+(x===b.minX?-.001:.001),z)-v.ground(x,z))<.002);
 }
 for(let x=b.minX;x<=b.maxX;x+=.25)for(const z of [b.minZ,b.maxZ]){
  assert.equal(v.ground(x,z),groundAt(g,x,z));assert.ok(Math.abs(v.ground(x,z+(z===b.minZ?-.001:.001))-v.ground(x,z))<.002);
 }
 assert.ok(Math.abs(v.ground(450,80)-rawHeight(450,80))<1e-9);
 const t=Terrain.sampleTerrain(v.bounds,b,1,v.ground);
 for(let x=b.minX+.3;x<b.maxX;x+=5)for(let z=b.minZ+.7;z<b.maxZ;z+=5)assert.ok(Math.abs(t.height(x,z)-groundAt(g,x,z))<1e-5);
 assert.equal(v.layers.length,1);assert.ok(v.scenery.fescue.length>0);assert.deepEqual(a.course.scenery.trees,[]);assert.equal(a.course.renderGround,undefined);
});
test('width, local shaping and strategy with the unchanged engine',async()=>{
 const a=await open(),g=a.geometry;
 for(const x of [133,151,165]){let width=0;for(let z=-30;z<=30;z+=.25)if(surfaceAt(g,x,z)==='fairway')width+=.25;assert.ok(width>=42&&width<=49,'primary landing width '+width)}
 assert.equal(surfaceAt(g,205,25),'sand');assert.ok(groundAt(g,205,25)<rawHeight(205,25));
 let y=a.session.play(cmd(a,'5 Iron'));assert.equal(y.round.penalties,0);assert.equal(a.course.surface(y.round.ball.x,y.round.ball.z),'fairway');assert.ok(y.round.ball.x/.9144>145&&y.round.ball.x/.9144<180);
 const drive=await open(),before=drive.session.snapshot(),c=cmd(drive,'Driver'),out=drive.session.play(c);
 assert.equal(out.round.penalties,0);assert.equal(drive.course.surface(out.round.ball.x,out.round.ball.z),'fairway');assert.ok(out.round.ball.x/.9144>205);assert.ok(out.round.ball.x>y.round.ball.x+40);
 const r=drive.animationRound(before,c);let ticks=0;while(['air','roll','drop'].includes(r.state.ball.mode)&&ticks++<21600)r.step();assert.deepEqual(r.state,out.round);
 const bunker=await open();let sandFound=false;
 for(const heading of [.10,.112,.122,.132,.142]){const x=await open(),r=x.session.play(cmd(x,'Driver',.96,heading));if(x.course.surface(r.round.ball.x,r.round.ball.z)==='sand'){sandFound=true;assert.equal(r.round.penalties,0);break}}
 assert.ok(sandFound,'right side bunker can actually catch aggressive shot');
 const miss=await open();const m=miss.session.play(cmd(miss,'5 Iron',1,-.19));assert.equal(m.round.penalties,0);assert.equal(miss.course.surface(m.round.ball.x,m.round.ball.z),'rough');
 const penalty=await open();assert.equal(penalty.session.play(cmd(penalty,'Driver',1,Math.PI/2)).round.penalties,1);
 const p=await open({wind:'wsw'}),v=p.conditions.snapshot.windVector,local=Math.atan2(v.z,v.x);assert.ok(Math.abs(local+spec.transform.yawRadians+Math.PI/8)<1e-9);assert.ok(v.x>0&&v.z>0);
 for(const stimp of [9,11,14])for(const pinId of ['front','centre','rear-right']){const a=await open({stimp,pinId}),r=createRound(a.course,a.setup),p=a.slot.pinPosition;r.state.ball=Physics.newBall({x:p.x-3,z:p.z},a.course.ground);r.state.teed=false;assert.equal(r.getLie().surface,'green');assert.ok(r.hit('Putter',.25,0,0));let n=0;while(['air','roll','drop'].includes(r.state.ball.mode)&&n++<21600)r.step();assert.ok(n<21600);assert.equal(r.state.strokes,1)}
});
test('engine shot sequence reaches the green and putting remains playable',async()=>{
 const a=await open(),p=a.slot.pinPosition;
 const first=a.session.play(cmd(a,'5 Iron')).round.ball;
 const heading=q=>Math.atan2(p.z-q.z,p.x-q.x);
 const second=a.session.play(cmd(a,'8 Iron',1,heading(first))).round.ball;
 assert.equal(a.course.surface(second.x,second.z),'green');assert.ok(Math.hypot(p.x-second.x,p.z-second.z)<3);
 const final=a.session.play(cmd(a,'Putter',.275,heading(second)+.075));assert.equal(final.complete,true);assert.equal(final.round.strokes,3);assert.equal(final.round.penalties,0);
});

test('V0.2 has a distinct package revision, unchanged routing and playing outlines, and real playable side dunes',async()=>{
 const a=await open(),g=a.geometry,m=a.pkg.manifest,v=openingView(a);
 const sha=v=>createHash('sha256').update(C.canonicalJSON(v)).digest('hex');
 assert.equal(m.packageVersion,'1.1.0');assert.equal(g.geometryRevision,'tiplinks-opening-g2');
 // From V0.1 sealed package at 811f443d: no routing, pin, tee or boundary changes.
 assert.equal(sha(g.surfaces),'1cd3030bdde3fd11ed0fac1fea3b790b0194305ca37c40a19f3b9ae0de29cdf0');
 assert.equal(sha({bounds:g.bounds,aimPoints:g.aimPoints,pinZone:g.pinZone,tees:m.holes[0].tees,pins:m.holes[0].pins,frame:m.frame}),'c723a5538ca424caeeeb8374c3e45dd28207221d6fba14fda805aa73ef84a26f');
 for(const [x,z] of [[34,31],[73,-34],[158,-38],[242,-34],[281,31]]){
  assert.equal(surfaceAt(g,x,z),'rough');assert.ok(groundAt(g,x,z)-rawHeight(x,z)>1.8,'dune rises from estate');
 }
 for(let x=g.bounds.minX+1;x<g.bounds.maxX;x++)for(let z=g.bounds.minZ+1;z<g.bounds.maxZ;z++)assert.ok(slopeAt(g,x,z)<=.58,'local grade budget');
 // Ground-only sampled sightlines for the normal safe routes, with the original camera.
 for(const [start,end,mark] of [[{x:0,z:0},{x:151,z:-3},.1],[{x:151,z:-3},a.slot.pinPosition,1],[{x:216,z:0},a.slot.pinPosition,1]]){
  const heading=Math.atan2(end.z-start.z,end.x-start.x),ball=Physics.newBall(start,a.course.ground),camera=shotViewCamera({ball,ground:a.course.ground,heading,putting:false,active:false});
  const eye=camera.eye,y=a.course.ground(end.x,end.z)+mark;
  for(let t=.02;t<.98;t+=.005){const x=eye[0]+t*(end.x-eye[0]),z=eye[2]+t*(end.z-eye[2]);assert.ok(eye[1]+t*(y-eye[1])-v.ground(x,z)>0,'safe sightline');}
 }
});
test('reusable native grass field is deterministic, varied, clear of playable surfaces and bounded for mobile',async()=>{
 const a=await open(),g=a.geometry,v=openingView(a),tufts=v.scenery.fescue,clear=surfaceEdges(g.surfaces);
 assert.ok(tufts.length>=4500&&tufts.length<=7500);assert.deepEqual(tufts,nativeGrass({bounds:g.bounds,surfaces:g.surfaces,toWorld}));
 assert.ok(tufts.length*6*3*24<=3240000,'maximum six-blade vertex buffer');
 let min=1,max=0;const colors=new Set;
 for(const t of tufts){assert.ok(clear(t.x,t.z)>=1.45);assert.ok(t.x>g.bounds.minX+1&&t.x<g.bounds.maxX-1&&t.z>g.bounds.minZ+1&&t.z<g.bounds.maxZ-1);assert.ok(t.radius<=.55&&t.height<=.75);min=Math.min(min,t.height);max=Math.max(max,t.height);colors.add(t.color.map(v=>Math.round(v*100)).join(','))}
 assert.ok(min<.25&&max>.6&&colors.size>200);
 const rgb=new Set;for(let x=0;x<120;x+=4)for(let z=-60;z<=60;z+=4){const p=toWorld(x,z);rgb.add(linksColor('rough',p.x,p.z).join(','));}
 assert.ok(rgb.size>200,'continuous texture colour variation');
 assert.equal(a.course.paintGroundDetails,undefined);assert.ok(typeof v.layers[0].course.paintGroundDetails==='function');assert.deepEqual(a.course.obstacles,[]);
});
