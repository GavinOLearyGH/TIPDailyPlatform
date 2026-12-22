import test from 'node:test';import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';
import {compileLabs} from '../construction/compiler.mjs';
import {createLabCatalog,ENGINE,PROVIDER} from '../construction/provider.mjs';
import * as C from '../vendor/tipcore-course/course/1.0.0/index.mjs';
import * as prior from '../tiplinks/green-architecture.mjs';
import * as cluster from '../tiplinks/long-climb-cluster.mjs';
import * as one from '../tiplinks/opening.mjs';import * as two from '../tiplinks/ascent.mjs';import * as three from '../tiplinks/summit.mjs';import * as four from '../tiplinks/descent.mjs';import * as five from '../tiplinks/long-climb.mjs';
import {groundAt,surfaceAt,slopeAt,edgeDistance,validateTopology} from '../construction/geometry.mjs';
import {Physics,Terrain,createRound} from '../engine/releases/0.1.0/index.mjs';
import {shotViewCamera} from '../gameplay/cameras.mjs';
import {puttingRead,caddieMessage,greenGridRegion} from '../gameplay/reads.mjs';
const modules=[one,two,three,four,five],previous=await compileLabs(prior.sources,{geometryFor:prior.geometryFor}),fifth=await compileLabs(five.sources,{geometryFor:five.geometryFor});
const data={packages:[...previous.packages,...fifth.packages],artifacts:[...previous.artifacts,...fifth.artifacts],admitted:[...previous.admitted,...fifth.admitted]},catalog=await createLabCatalog(data);
const open=(opts={})=>catalog.open({slug:five.spec.slug,teeId:'standard',pinId:'centre',...opts});
const heading=(a,b)=>Math.atan2(b.z-a.z,b.x-a.x),dist=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
const hit=(a,club,power,target,offset=0)=>{
 const before=a.session.snapshot(),b=before.round.ball,q=target??a.course.aimTarget(b),cmd={holeId:a.slot.holeId,club,power,heading:heading(b,q)+offset,position:0,releaseTick:before.round.windTick,shotType:''};
 const out=a.session.play(cmd),ball=out.round.ball;return {before,cmd,out,ball,lie:a.course.surface(ball.x,ball.z),remain:dist(ball,a.slot.pinPosition)/.9144};
};
const place=(a,p)=>{const r=createRound(a.course,a.setup);r.state.ball=Physics.newBall(p,a.course.ground);r.state.teed=false;return r};
function settle(r,{penalty=0}={}){let n=0;while(['air','roll','drop'].includes(r.state.ball.mode)&&n++<21600)r.step();assert.ok(n<21600);assert.equal(r.state.penalties,penalty);return r.state.ball}
function ray(a,p,q,marker=.35){const gr=a.course.ground,{eye}=shotViewCamera({ball:Physics.newBall(p,gr),ground:gr,heading:heading(p,q),putting:false,active:false});let min=Infinity;for(let t=.02;t<.98;t+=.005){const x=eye[0]+t*(q.x-eye[0]),z=eye[2]+t*(q.z-eye[2]);min=Math.min(min,eye[1]+t*(gr(q.x,q.z)+marker-eye[1])-gr(x,z))}return min}
function pace(distance,greenSpeed){let lo=.025,hi=1;for(let i=0;i<20;i++){const p=(lo+hi)/2;if(Physics.estimatePutt(p,greenSpeed)<distance)lo=p;else hi=p}return (lo+hi)/2}

test('five original independent package identities; H1–4 byte-identical; approved 536 yd corridor and course routing unchanged',async()=>{
 assert.deepEqual(previous.packages.map(p=>p.manifestSha256),['ae994254930b3e7d71e1066f8024dfbdd35fe5ea969167890651ed7086846bf1','be417707ef064c100fb5746c2e2aa01e800a55928272d935468c0c3571488b7d','7b2385ddef65f880b32c7d6a4a465e3ea3c4e6e83f0d12b2ba98d21a007b250a','240a06b5af3ec5685f2f4a452af398fb8504e29c01107374e37a71ecb8f51525']);
 assert.deepEqual(data.packages.map(p=>p.manifest.holes[0].tees[0].yardage),[294,482,167,411,536]);
 assert.deepEqual(data.packages.map(p=>p.manifest.holes[0].par),[4,5,3,4,5]);
 for(const p of data.packages)await C.assertCompatible(p,ENGINE,PROVIDER);
 const bytes=await readFile(new URL('../docs/routing-v03-data.json',import.meta.url));assert.equal(createHash('sha256').update(bytes).digest('hex'),'925ded7facbc7876ef379245400c3c65594880b55689d689a126dff6b15c8182');
 const route=JSON.parse(bytes).V03;assert.deepEqual(five.route,route[4].coords);assert.equal(route.reduce((n,r)=>n+r.yards,0),6100);assert.equal(Math.round(five.length/.9144),536);
 assert.equal(createHash('sha256').update(await readFile(new URL('../docs/routing-hole2-v02.json',import.meta.url))).digest('hex'),'0b2b6187d9a293d07351d8bb8bb7661818eb2cbed1d0104c41d82958e1d22f4c');
 assert.ok(validateTopology(cluster.placements,cluster.placements.slice(1).map((p,i)=>[cluster.placements[i].holeId,p.holeId])));
 assert.equal(catalog.list.length,5);
 const bad=structuredClone(data);bad.artifacts.at(-1)[1]+=' ';await assert.rejects(()=>createLabCatalog(bad));
});

test('true climb and visible safe targets; partially blind upper route; broad fairway and distinct saddle green',async()=>{
 const a=await open(),g=a.geometry,p=a.slot.pinPosition,t=a.slot.teePosition;
 assert.ok(Math.abs((p.y-t.y)-22.1)<.2);
 for(const s of [185,205,220,230])assert.ok(ray(a,t,five.station(s*.9144,6))>.3);
 for(const s of [185,208,230,250])for(const d of [350,365,375,390])assert.ok(ray(a,five.station(s*.9144,6),five.station(d*.9144,1))>.05,'visible lay-up '+s+' → '+d);
 assert.ok(ray(a,five.firstLanding,p,2)<-2);assert.ok(ray(a,five.secondLanding,p,2)>.15);assert.ok(ray(a,five.firstLanding,five.upperLanding)<-.5);
 let fairwayWidth=[];for(const s of [185,205,230,365,375,390]){let n=0;for(let v=-30;v<=30;v++){const p=five.station(s*.9144,v);if(surfaceAt(g,p.x,p.z)==='fairway')n++}fairwayWidth.push(n)}
 assert.ok(fairwayWidth.every(n=>n>=38));
 const b=g.bounds,grades=[],ys=[],deltas=[];let maxGrade=0;
 for(let z=b.minZ;z<=b.maxZ;z++)for(let x=b.minX;x<=b.maxX;x++){const d=groundAt(g,x,z)-five.rawHeight(x,z);if(x===b.minX||x===b.maxX||z===b.minZ||z===b.maxZ)assert.ok(Math.abs(d)<=.0051);const slope=slopeAt(g,x,z);maxGrade=Math.max(maxGrade,slope);if(Math.abs(z)<32&&x>30&&x<450&&surfaceAt(g,x,z)==='fairway')deltas.push(d);if(Math.abs(x-p.x)<25&&Math.abs(z-p.z)<20&&surfaceAt(g,x,z)==='green'){grades.push(slope);ys.push(groundAt(g,x,z))}}
 assert.ok(maxGrade<.62);assert.ok(Math.max(...deltas)>.65&&Math.min(...deltas)<-.5);assert.ok(Math.max(...ys)-Math.min(...ys)>.55);assert.ok(Math.max(...grades)<.056);
 for(const pin of a.pkg.manifest.holes[0].pins){assert.ok(edgeDistance([pin.position.x,pin.position.z],g.surfaces.green[0])>=3);assert.ok(slopeAt(g,pin.position.x,pin.position.z)<.022);assert.equal(pin.position.y,groundAt(g,pin.position.x,pin.position.z))}
 console.log('H5 fairway widths (m, sampling excludes sand)',fairwayWidth,'green span (m)',Math.max(...ys)-Math.min(...ys),'median grade',grades.sort((a,b)=>a-b)[Math.floor(grades.length/2)]);
});

test('authored hazards intercept real shots; all three bunker recoveries, short-grass options and OB use unchanged physics',async()=>{
 const a=await open();const first=hit(a,'Driver',.95,five.hazards[0]);assert.equal(first.lie,'sand');assert.equal(first.out.round.penalties,0);
 const strong=await open();assert.equal(hit(strong,'Driver',1).lie,'fairway');assert.equal(hit(strong,'3 Wood',1,five.hazards[1]).lie,'sand');
 for(let i=0;i<3;i++){
  const b=five.hazards[i],r=place(a,b);assert.equal(r.getLie().surface,'sand');const target=i===0?five.secondLanding:a.slot.pinPosition;
  assert.ok(r.hit('SW',i===2?.37:.60,heading(b,target),0));settle(r);assert.notEqual(r.getLie().surface,'sand');if(i===2)assert.equal(r.getLie().surface,'green');
 }
 let apron;for(let d=19;d<=32;d+=.5){const q=five.station(five.length-d,-2);if(a.course.surface(q.x,q.z)==='surround'){apron=q;break}}
 assert.ok(apron);const r=place(a,apron);assert.ok(r.texasWedgeReady());assert.ok(r.hit('Putter',.65,heading(apron,a.slot.pinPosition),0));settle(r);assert.equal(r.state.history[0].metrics.shotType,'Texas Wedge');
 const chip=place(a,apron);assert.ok(chip.hit('SW',.3,heading(apron,a.slot.pinPosition),0,'run'));settle(chip);assert.equal(chip.state.history[0].metrics.shotType,'Chip & Run');
 const ob=await open(),out=hit(ob,'Driver',1,{x:-100,z:0});assert.equal(out.out.round.penalties,1);
});

test('accessible three-shot routes in four winds, alternative longer line, exact animation replay',async()=>{
 const config={calm:[['6 Iron',1],['5 Iron',.95]],head:[['5 Iron',1],['4 Hybrid',1]],tail:[['8 Iron',1],['8 Iron',1]],wsw:[['6 Iron',1],['4 Iron',.90]]};
 for(const [wind,[lay,approach]] of Object.entries(config)){
  const a=await open({wind});const drive=hit(a,'Driver',1);assert.equal(drive.lie,'fairway');assert.equal(drive.out.round.penalties,0);
  const second=hit(a,...lay);assert.equal(second.lie,'fairway');assert.equal(second.out.round.penalties,0);
  const third=hit(a,...approach,a.slot.pinPosition);assert.equal(third.lie,'green',wind);assert.ok(third.remain<10);assert.equal(third.out.round.penalties,0);
  const animation=a.animationRound(third.before,third.cmd);settle(animation);assert.deepEqual(animation.state,third.out.round);
  console.log('H5',wind,'remaining after drive, lay-up and approach (yd)',[drive.remain,second.remain,third.remain].map(v=>v.toFixed(1)));
 }
 const a=await open();assert.equal(hit(a,'Driver',1).lie,'fairway');const attack=hit(a,'3 Wood',1,five.upperLanding);assert.equal(attack.lie,'fairway');assert.ok(attack.remain<110);
 // Conservative hybrid route remains in play and reaches the second shelf.
 const safe=await open();assert.equal(hit(safe,'4 Hybrid',1).lie,'fairway');const second=hit(safe,'4 Hybrid',1);assert.equal(second.lie,'fairway');assert.ok(second.remain<180);
});

test('all 18 pin/speed combinations: short putts and adjustable eight-metre lags, accurate reads and cup clearance',async()=>{
 let worst=0,worstLag=0;for(const stimp of [9,10,11,12,13,14])for(const pinId of ['front','centre','rear-right']){
  const a=await open({stimp,pinId}),p=a.slot.pinPosition;
  for(const angle of [0,Math.PI/2,Math.PI,1.5*Math.PI]){
   const q={x:p.x+1.8*Math.cos(angle),z:p.z+1.8*Math.sin(angle)},r=place(a,q);assert.equal(r.getLie().surface,'green');assert.ok(r.hit('Putter',pace(1.8,r.settings.greenSpeed),heading(q,p),0));const b=settle(r);worst=Math.max(worst,dist(b,p));assert.ok(dist(b,p)<1.8);
  }
  const angle=pinId==='centre'?Math.PI:heading(p,five.sources[0].pins[0]),q={x:p.x+8*Math.cos(angle),z:p.z+8*Math.sin(angle)};assert.equal(a.course.surface(q.x,q.z),'green');
  let best=Infinity;for(const mult of [1,.85,1.15,.7,1.3]){if(best<1.7)break;for(const off of [0,.12,-.12,.24,-.24,.4,-.4]){const r=place(a,q);assert.ok(r.hit('Putter',Math.min(1,pace(8,r.settings.greenSpeed)*mult),heading(q,p)+off,0));best=Math.min(best,dist(settle(r),p));if(best<1.7)break}}
  assert.ok(best<2.5);worstLag=Math.max(worstLag,best);
  const read=puttingRead(q,p,a.course.ground,x=>a.course.surface(x.x,x.z)==='green');assert.equal(read.slopes.length,3);
  for(const s of read.slopes){const g=Physics.groundGradient(a.course.ground,s.at.x,s.at.z);assert.equal(s.degrees,(Math.atan(Math.hypot(g.x,g.z))*180/Math.PI).toFixed(1))}
  assert.ok(caddieMessage(a.course,{ball:q,pin:p,club:'Putter'}));assert.equal(greenGridRegion(a.course,p).contains(p.x,p.z),false);
 }
 console.log('H5 72 short putts worst miss (m)',worst.toFixed(2),'18 adjusted lags worst miss (m)',worstLag.toFixed(2));
});

test('all five connected visual layers respect exact owner/neighbor heights and mobile budgets, with no scoring or collision leakage',async()=>{
 for(let i=0;i<modules.length;i++){
  const m=modules[i],a=await catalog.open({slug:m.spec.slug,teeId:'standard',pinId:'centre'}),v=cluster.clusterView(a,catalog),g=a.geometry,b=g.bounds;
  assert.equal(v.layers.length,5);assert.equal(v.flags.length,4);assert.ok(v.scenery.fescue.length<=12000);assert.equal(a.course.renderGround,undefined);
  for(let x=b.minX+.29;x<b.maxX;x+=17)for(let z=b.minZ+.42;z<b.maxZ;z+=17)assert.ok(Math.abs(v.ground(x,z)-groundAt(g,x,z))<1e-10);
  for(let j=0;j<modules.length;j++)if(i!==j){const o=modules[j],other=catalog.overview(o.spec.slug),q=o.sources[0].pins[0],p=m.fromWorld(o.toWorld(q.x,q.z));assert.ok(Math.abs(v.ground(p.x,p.z)-groundAt(other,q.x,q.z)-o.spec.transform.translation.y+m.spec.transform.translation.y)<1e-8);assert.notEqual(a.course.surface(p.x,p.z),'green')}
  const t=Terrain.sampleTerrain(v.bounds,b,1,v.ground,6,v.detailBounds);assert.ok(t.xs.length*t.zs.length<=210000);
  for(let x=b.minX+.29;x<b.maxX;x+=19)for(let z=b.minZ+.42;z<b.maxZ;z+=19)assert.ok(Math.abs(t.height(x,z)-groundAt(g,x,z))<1e-5);
 }
});
