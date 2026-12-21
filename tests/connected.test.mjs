import test from 'node:test';import assert from 'node:assert/strict';
import {compileLabs} from '../construction/compiler.mjs';
import {createLabCatalog,ENGINE,PROVIDER} from '../construction/provider.mjs';
import {sources,specs,geometryFor,worldHeight,connectedView} from '../connected/world.mjs';
import {groundAt,transformPoint,validateTopology} from '../construction/geometry.mjs';
import * as C from '../vendor/tipcore-course/course/1.0.0/index.mjs';
import {createRound,Physics,Terrain} from '../engine/releases/0.1.0/index.mjs';
const data=await compileLabs(sources,{geometryFor}),catalog=await createLabCatalog(data),open=s=>catalog.open({slug:s.slug,teeId:'standard',pinId:'centre'});
test('neutral geometry admission is sealed on unchanged contract with independent scope and standalone capability',async()=>{
 assert.equal(data.packages.length,2);assert.equal(new Set(data.packages.map(p=>p.manifest.courseId)).size,2);
 for(const p of data.packages){await C.assertCompatible(p,ENGINE,PROVIDER);assert.equal(p.manifest.capabilities.connectedWorld,false);assert.deepEqual(p.manifest.modes.filter(m=>m.available).map(m=>m.modeId),['choose-hole'])}
 assert.deepEqual(await compileLabs(sources,{geometryFor}),data);
 const bad=structuredClone(data);bad.artifacts[0][1]+=' ';await assert.rejects(()=>createLabCatalog(bad));
});
test('global terrain and local physics round-trip exactly across every boundary node and fractional samples',async()=>{
 const nodes=specs.map((s,i)=>({holeId:s.holeId,bounds:sources[i].bounds,transform:s.transform}));assert.ok(validateTopology(nodes,[[nodes[0].holeId,nodes[1].holeId]]));
 let max=0;
 for(const s of specs){const a=await open(s),g=a.geometry,v=connectedView(a,catalog),b=g.bounds;
  // Check complete perimeter including quarter-cell positions and interior grid.
  for(let x=b.minX;x<=b.maxX;x+=.25)for(const z of [b.minZ,b.maxZ,b.minZ+.25,b.maxZ-.25])max=Math.max(max,Math.abs(groundAt(g,x,z)-v.ground(x,z)));
  for(let z=b.minZ;z<=b.maxZ;z+=.25)for(const x of [b.minX,b.maxX,b.minX+.25,b.maxX-.25])max=Math.max(max,Math.abs(groundAt(g,x,z)-v.ground(x,z)));
  for(let x=b.minX+.3;x<b.maxX;x+=5)for(let z=b.minZ+.7;z<b.maxZ;z+=5){const p={x,z,y:groundAt(g,x,z)},w=transformPoint(p,s.transform),r=transformPoint(w,s.transform,true);assert.ok(Math.hypot(r.x-x,r.y-p.y,r.z-z)<1e-9);max=Math.max(max,Math.abs(w.y-worldHeight(w.x,w.z)))}
  assert.equal(v.layers.length,2);assert.equal(v.layers.filter(l=>l.foreground).length,1);
  const terrain=Terrain.sampleTerrain({minX:b.minX-6,maxX:b.maxX+6,minZ:b.minZ-6,maxZ:b.maxZ+6},b,1,v.ground);
  for(let x=b.minX+.3;x<b.maxX;x+=5)for(let z=b.minZ+.7;z<b.maxZ;z+=5)assert.ok(Math.abs(terrain.height(x,z)-groundAt(g,x,z))<1e-5);
 }
 console.log('Shared world max local/world discrepancy:',max,'m');assert.ok(max<1e-9);
});
test('two neutral sessions keep shot outcomes, terrain materials and penalties independent of visual layers',async()=>{
 for(const s of specs){const a=await open(s),b=await open(s),other=await open(specs.find(x=>x!==s)),other0=other.session.snapshot(),view=connectedView(a,catalog);
  const commands={holeId:a.slot.holeId,club:s.par===3?'6 Iron':'Driver',power:.9,heading:0,position:0,releaseTick:0,shotType:''};
  const before=a.session.snapshot(),out=a.session.play(commands);assert.deepEqual(out,b.session.play(commands));const r=a.animationRound(before,commands);let ticks=0;while(['air','roll','drop'].includes(r.state.ball.mode)&&ticks++<21600)r.step();assert.deepEqual(r.state,out.round);
  assert.equal(out.round.strokes,1);assert.equal(out.round.penalties,0);assert.ok(out.round.history[0].metrics.carry>60);
  const neighbor=view.layers.find(l=>!l.foreground);assert.notEqual(neighbor.course,a.course);
  assert.deepEqual(other.session.snapshot(),other0);assert.throws(()=>other.session.play(commands),/scope/);
  const c=await open(s),pen=c.session.play({...commands,club:'Driver',power:1,heading:Math.PI/2});assert.equal(pen.round.penalties,1);assert.equal(pen.round.strokes,2);assert.equal(pen.round.ball.x,c.slot.teePosition.x);
  // Putting from a real green, using the unmodified engine.
  const putt=createRound(c.course,c.setup),p=c.slot.pinPosition;putt.state.ball=Physics.newBall({x:p.x-3,z:p.z},c.course.ground);putt.state.teed=false;assert.equal(putt.getLie().surface,'green');assert.ok(putt.hit('Putter',.25,0,0));let n=0;while(['air','roll','drop'].includes(putt.state.ball.mode)&&n++<21600)putt.step();assert.ok(n<21600);assert.equal(putt.state.strokes,1);
 }
});
