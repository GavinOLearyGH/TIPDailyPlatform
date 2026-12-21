import test from 'node:test';import assert from 'node:assert/strict';
import {compileLabs} from '../construction/compiler.mjs';
import {createLabCatalog,ENGINE,PROVIDER} from '../construction/provider.mjs';
import {spec,sources,geometryFor,openingView,toWorld,fromWorld,rawHeight} from '../tiplinks/opening.mjs';
import {groundAt,slopeAt,surfaceAt,edgeDistance} from '../construction/geometry.mjs';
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
