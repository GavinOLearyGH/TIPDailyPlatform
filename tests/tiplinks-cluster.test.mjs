import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';
import {compileLabs} from '../construction/compiler.mjs';import {createLabCatalog,ENGINE,PROVIDER} from '../construction/provider.mjs';
import {sources,geometryFor,clusterView,placements} from '../tiplinks/cluster.mjs';
import * as one from '../tiplinks/opening.mjs';import * as two from '../tiplinks/ascent.mjs';
import * as three from '../tiplinks/summit.mjs';
import * as four from '../tiplinks/descent.mjs';
import {groundAt,surfaceAt,slopeAt,edgeDistance,validateTopology} from '../construction/geometry.mjs';
import {shotViewCamera,flyoverPath} from '../gameplay/cameras.mjs';import {Physics,Terrain,createRound} from '../engine/releases/0.1.0/index.mjs';
import * as C from '../vendor/tipcore-course/course/1.0.0/index.mjs';
const data=await compileLabs(sources,{geometryFor}),catalog=await createLabCatalog(data);
const open=(m=two,p={})=>catalog.open({slug:m.spec.slug,teeId:'standard',pinId:'centre',...p});
const heading=(a,b)=>Math.atan2(b.z-a.z,b.x-a.x),yd=n=>n/.9144,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const cmd=(a,club,target,power=1,off=0)=>({holeId:a.slot.holeId,club,power,heading:heading(a.session.snapshot().round.ball,target)+off,position:0,releaseTick:a.session.snapshot().round.windTick,shotType:''});
const play=(a,club,target,power=1,off=0)=>a.session.play(cmd(a,club,target,power,off));
function ray(a,ground,p,q,marker=.35){const {eye}=shotViewCamera({ball:Physics.newBall(p,a.course.ground),ground:a.course.ground,heading:heading(p,q),putting:false,active:false});let min=Infinity;for(let t=.02;t<.98;t+=.005){const x=eye[0]+t*(q.x-eye[0]),z=eye[2]+t*(q.z-eye[2]);min=Math.min(min,eye[1]+t*(ground(q.x,q.z)+marker-eye[1])-ground(x,z))}return min}
test('approved Hole 1 byte-identical; V0.3 routing baseline and Hole 2 amendment, engine and contract pinned',async()=>{
 assert.equal(data.packages.length,4);assert.equal(data.packages[2].manifestSha256,'042814129e01119abfc609f57e34ed1af1c13ce18c869bf1fd2003406f78baa7');assert.equal(data.packages[1].manifestSha256,'4ca0b151a599249b60ae6708c40037517611723d005f1468447b824e5c6938a3');assert.equal(data.packages[0].manifestSha256,'978ab2fe93f39732877a2be14cf381da1067d37e50378e30ce366db26a4c006c');
 assert.equal(createHash('sha256').update(await readFile(new URL('../tiplinks/opening.mjs',import.meta.url))).digest('hex'),'17d8998a15918054a29aaef53c40956643e06903193aa892da73fdf677530e05');
 assert.equal(createHash('sha256').update(await readFile(new URL('../tiplinks/landscape.mjs',import.meta.url))).digest('hex'),'a9d675baaef362a7d18d66279918df4c0f3b29d5d5b1c8d865d44175d97d7947');
 const routeBytes=await readFile(new URL('../docs/routing-v03-data.json',import.meta.url));assert.equal(createHash('sha256').update(routeBytes).digest('hex'),'925ded7facbc7876ef379245400c3c65594880b55689d689a126dff6b15c8182');
 const master=JSON.parse(routeBytes).V03,route=JSON.parse(await readFile(new URL('../docs/routing-hole2-v02.json',import.meta.url)));assert.equal(route.hole,2);assert.deepEqual(two.route,route.coords);assert.equal(Math.round(two.length/.9144),route.yards);assert.equal(route.par,5);assert.equal(master.reduce((n,h)=>n+(h.n===2?route.yards:h.yards),0),6100);
 assert.equal(validateTopology(placements,[[one.spec.holeId,two.spec.holeId],[two.spec.holeId,three.spec.holeId],[three.spec.holeId,four.spec.holeId]]),true);
 for(const pkg of data.packages){await C.assertCompatible(pkg,ENGINE,PROVIDER);assert.equal(pkg.manifest.capabilities.connectedWorld,false);assert.equal(pkg.manifest.capabilities.standalone,true);assert.deepEqual(pkg.manifest.modes.filter(m=>m.available).map(m=>m.modeId),['choose-hole']);}
 const a=await open(),tee=two.toWorld(a.slot.teePosition.x,a.slot.teePosition.z,a.slot.teePosition.y),pin=two.toWorld(a.slot.pinPosition.x,a.slot.pinPosition.z,a.slot.pinPosition.y);
 assert.equal(a.slot.localNumber,2);assert.equal(a.slot.par,5);assert.equal(a.pkg.manifest.holes[0].tees[0].yardage,482);assert.ok(Math.hypot(tee.x-1600,tee.z-605)<.01);assert.ok(Math.hypot(pin.x-1600,pin.z-182)<.02);assert.ok(pin.y-tee.y>18.8&&pin.y-tee.y<19.0);
 const bad=structuredClone(data);bad.artifacts[1][1]+=' ';await assert.rejects(()=>createLabCatalog(bad));
});
test('four true rotated fields, exact owner ground and neighbor geometry, bounded seams and mesh, no collision leakage',async()=>{
 for(const [m,n] of [one,two,three,four].flatMap(m=>[one,two,three,four].filter(n=>n!==m).map(n=>[m,n]))){
  const a=await open(m),v=clusterView(a,catalog),g=a.geometry,b=g.bounds,other=catalog.overview(n.spec.slug); assert.equal(v.layers.length,4);assert.equal(v.layers.filter(l=>l.foreground).length,1);
  assert.equal(v.renderCourse.ground,v.ground);assert.notEqual(v.renderCourse,a.course);assert.equal(a.course.renderGround,undefined);
  for(let x=b.minX+.29;x<b.maxX;x+=9)for(let z=b.minZ+.42;z<b.maxZ;z+=9)assert.ok(Math.abs(v.ground(x,z)-groundAt(g,x,z))<1e-10);
  for(let x=other.bounds.minX+.17;x<other.bounds.maxX;x+=11)for(let z=other.bounds.minZ+.63;z<other.bounds.maxZ;z+=11){const q=m.fromWorld(n.toWorld(x,z));assert.ok(Math.abs(v.ground(q.x,q.z)-(groundAt(other,x,z)+n.spec.transform.translation.y-m.spec.transform.translation.y))<1e-9);}
  for(const e of [m,n]){const f=catalog.overview(e.spec.slug).bounds;for(let s=f.minX;s<=f.maxX;s+=2){for(const z of [f.minZ,f.maxZ]){const p=m.fromWorld(e.toWorld(s,z)),q=m.fromWorld(e.toWorld(s,z+(z===f.minZ?-.001:.001)));assert.ok(Math.abs(v.ground(p.x,p.z)-v.ground(q.x,q.z))<.003)}}for(let z=f.minZ;z<=f.maxZ;z+=2)for(const x of [f.minX,f.maxX]){const p=m.fromWorld(e.toWorld(x,z)),q=m.fromWorld(e.toWorld(x+(x===f.minX?-.001:.001),z));assert.ok(Math.abs(v.ground(p.x,p.z)-v.ground(q.x,q.z))<.003)}}
  const terrain=Terrain.sampleTerrain(v.bounds,b,1,v.ground,6,v.detailBounds);assert.ok(terrain.xs.length*terrain.zs.length<=210000);
  for(let x=b.minX+.3;x<b.maxX;x+=9)for(let z=b.minZ+.7;z<b.maxZ;z+=9)assert.ok(Math.abs(terrain.height(x,z)-groundAt(g,x,z))<1e-5);
  const pp=n.sources[0].pins[0],p=m.fromWorld(n.toWorld(pp.x,pp.z));assert.equal(surfaceAt(other,pp.x,pp.z),'green');assert.notEqual(a.course.surface(p.x,p.z),'green');
  assert.ok(v.scenery.fescue.length<=12000&&v.scenery.fescue.length>=4500);assert.ok(v.flags.length===3);
  // A neighbor is not a valid alternate scoring hole. The local technical edge still penalizes a shot across it.
  assert.equal(a.course.obstacles.length,0);if((m===one&&n===two)||(m===two&&n===one))assert.equal(a.session.play(cmd(a,'Driver',p,1)).round.penalties,1);
 }
});
test('shared estate sightlines: H1 approach sees neighboring tee, H1 green sees H2 fairway; H2 tee can turn back toward H1',async()=>{
 const a=await open(one),b=await open(two),v1=clusterView(a,catalog),v2=clusterView(b,catalog);
 const in1=two.toWorld(0,0),q=one.fromWorld(in1);assert.ok(ray(a,v1.ground,{x:151,z:0},q)>.2);
 const f=two.station(45),f1=one.fromWorld(two.toWorld(f.x,f.z));assert.ok(ray(a,v1.ground,a.slot.pinPosition,f1)>.2);
 const f2=two.fromWorld(one.toWorld(151,0));assert.ok(ray(b,v2.ground,b.slot.teePosition,f2)>.2);
});
test('first and second landing windows, genuine ridge reveal, real grade and fair green',async()=>{
 const a=await open(),g=a.geometry;
 const width=s=>{let w=0;for(let off=-35;off<=35;off+=.25){const p=two.station(s*.9144,off);if(surfaceAt(g,p.x,p.z)==='fairway')w+=.25}return w};
 for(const s of [175,190,195]){assert.ok(width(s)>=44&&width(s)<=50,'first landing width');assert.ok(ray(a,a.course.ground,a.slot.teePosition,two.station(s*.9144))>.20);}
 assert.ok(width(320)>=38&&width(320)<=45,'elbow width '+width(320));
 for(const s of [175,180,190,195,210])assert.ok(ray(a,a.course.ground,two.station(s*.9144),two.secondLanding)>0,'visible layup from '+s);
 assert.ok(ray(a,a.course.ground,two.firstLanding,a.slot.pinPosition,2)<-2);assert.ok(ray(a,a.course.ground,two.station(335*.9144),a.slot.pinPosition,2)>.4);
 assert.ok(flyoverPath(a.course,a.slot.teePosition).length>410);
 for(const pin of a.pkg.manifest.holes[0].pins){assert.ok(slopeAt(g,pin.position.x,pin.position.z)<.025);assert.ok(edgeDistance([pin.position.x,pin.position.z],g.surfaces.green[0])>=3)}
 let max=0;for(let x=g.bounds.minX+1;x<g.bounds.maxX;x++)for(let z=g.bounds.minZ+1;z<g.bounds.maxZ;z++)max=Math.max(max,slopeAt(g,x,z));assert.ok(max<.58);
});
test('calm conservative 3 on and two putts = par, strong tee play and four wind regimes using pinned engine',async()=>{
 const a=await open();for(const [club,target,power] of [['4 Hybrid',two.firstLanding,1],['8 Iron',two.secondLanding,.95],['6 Iron',a.slot.pinPosition,1]]){
  const before=a.session.snapshot(),c=cmd(a,club,target,power),out=a.session.play(c);assert.equal(out.round.penalties,0);assert.equal(a.course.surface(out.round.ball.x,out.round.ball.z),club==='6 Iron'?'green':'fairway');
  const r=a.animationRound(before,c);let n=0;while(['air','roll','drop'].includes(r.state.ball.mode)&&n++<21600)r.step();assert.deepEqual(r.state,out.round);
 }
 assert.ok(dist(a.session.snapshot().round.ball,a.slot.pinPosition)<7);play(a,'Putter',a.slot.pinPosition,.42);let final=play(a,'Putter',a.slot.pinPosition,.2);assert.equal(final.complete,true);assert.equal(final.round.strokes,5);assert.equal(final.round.penalties,0);
 const long=await open();let first=play(long,'Driver',two.firstLanding).round.ball;assert.ok(yd(dist(first,long.slot.teePosition))>205);assert.equal(long.course.surface(first.x,first.z),'fairway');assert.ok(dist(first,two.secondLanding)<100);
 for(const [wind,club2,power2,club3] of [['wsw','7 Iron',.93,'6 Iron'],['head','7 Iron',1,'4 Iron'],['tail','8 Iron',.9,'6 Iron']]){
  const a=await open(two,{wind});for(const [club,target,power] of [['4 Hybrid',two.firstLanding,1],[club2,two.secondLanding,power2],[club3,a.slot.pinPosition,1]]){const r=play(a,club,target,power);assert.equal(r.round.penalties,0);assert.ok(['fairway','green','surround'].includes(a.course.surface(r.round.ball.x,r.round.ball.z)))}
  assert.ok(dist(a.session.snapshot().round.ball,a.slot.pinPosition)<18);
 }
});
test('inside-bend bunker actually playable, rough/penalty and pin/stimp remain normal',async()=>{
 const a=await open();play(a,'4 Hybrid',two.firstLanding);const r=play(a,'PW',two.hazard);assert.equal(a.course.surface(r.round.ball.x,r.round.ball.z),'sand');assert.equal(r.round.penalties,0);assert.equal(play(a,'SW',two.secondLanding,.6).round.penalties,0);
 const bad=await open();assert.equal(play(bad,'Driver',{x:-50,z:-35}).round.penalties,1);
 for(const stimp of [9,11,14])for(const pinId of ['front','centre','rear-right']){const a=await open(two,{stimp,pinId}),r=createRound(a.course,a.setup),p=a.slot.pinPosition;r.state.ball=Physics.newBall({x:p.x-2,z:p.z},a.course.ground);r.state.teed=false;assert.equal(r.getLie().surface,'green');assert.ok(r.hit('Putter',.25,0,0));let n=0;while(['air','roll','drop'].includes(r.state.ball.mode)&&n++<21600)r.step();assert.ok(n<21600);assert.equal(r.state.strokes,1)}
});

test('Summit preserves approved tee/green, field separation, site profile and playable pin zones',async()=>{
 const a=await open(three),g=a.geometry,m=JSON.parse(await readFile(new URL('../docs/routing-v03-data.json',import.meta.url))).V03[2];
 assert.deepEqual(three.route,m.coords);assert.equal(m.yards,167);assert.equal(a.slot.localNumber,3);assert.equal(a.slot.par,3);assert.equal(a.pkg.manifest.holes[0].tees[0].yardage,167);
 assert.ok(Math.abs(a.slot.pinPosition.y-a.slot.teePosition.y+4.15)<.02);assert.ok(slopeAt(g,0,0)<.025);
 const v=clusterView(a,catalog);assert.ok(ray(a,v.ground,a.slot.teePosition,a.slot.pinPosition,2)>.6);assert.ok(ray(a,v.ground,a.slot.teePosition,three.station(three.length-15),.35)>.05);
 for(const pin of a.pkg.manifest.holes[0].pins){assert.ok(slopeAt(g,pin.position.x,pin.position.z)<.025);assert.ok(edgeDistance([pin.position.x,pin.position.z],g.surfaces.green[0])>5)}
 assert.equal(a.course.surface(three.hazard.x,three.hazard.z),'sand');assert.equal(a.course.surface(three.station(three.length-11,-16).x,three.station(three.length-11,-16).z),'surround');
 assert.equal(createHash('sha256').update(await readFile(new URL('../tiplinks/ascent.mjs',import.meta.url))).digest('hex'),'0a92634c62a9e3c20c62ac9cad9fa287b650b71d6806f5e0bfe0aad0c80e921e');
 assert.equal(createHash('sha256').update(await readFile(new URL('../docs/routing-hole2-v02.json',import.meta.url))).digest('hex'),'0b2b6187d9a293d07351d8bb8bb7661818eb2cbed1d0104c41d82958e1d22f4c');
});
test('Summit real engine play: wind choice, short recovery, bunker escape, birdie and pin/stimp matrix',async()=>{
 for(const [wind,club,power] of [['calm','6 Iron',1],['head','5 Iron',1],['wsw','5 Iron',1],['tail','6 Iron',.94]]){
  const a=await open(three,{wind}),before=a.session.snapshot(),c=cmd(a,club,a.slot.pinPosition,power),out=a.session.play(c);
  assert.equal(out.round.penalties,0);assert.equal(a.course.surface(out.round.ball.x,out.round.ball.z),'green');assert.ok(dist(out.round.ball,a.slot.pinPosition)<12);
  const r=a.animationRound(before,c);let n=0;while(['air','roll','drop'].includes(r.state.ball.mode)&&n++<21600)r.step();assert.deepEqual(r.state,out.round);
  if(wind==='calm'){assert.equal(play(a,'Putter',a.slot.pinPosition,.08).complete,true);assert.equal(a.session.snapshot().round.strokes,2)}
 }
 const a=await open(three);assert.equal(a.course.surface(...(()=>{const b=play(a,'6 Iron',three.hazard).round.ball;return [b.x,b.z]})()),'sand');const r=play(a,'SW',a.slot.pinPosition,.6);assert.equal(r.round.penalties,0);assert.equal(a.course.surface(r.round.ball.x,r.round.ball.z),'green');assert.ok(dist(r.round.ball,a.slot.pinPosition)<4);
 const short=await open(three);const miss=play(short,'9 Iron',short.slot.pinPosition,.9);assert.ok(['fairway','surround','green'].includes(short.course.surface(miss.round.ball.x,miss.round.ball.z)));assert.equal(miss.round.penalties,0);
 for(const stimp of [9,11,14])for(const pinId of ['front','centre','rear-right']){const a=await open(three,{stimp,pinId}),r=createRound(a.course,a.setup),p=a.slot.pinPosition;r.state.ball=Physics.newBall({x:p.x-2,z:p.z},a.course.ground);r.state.teed=false;assert.equal(r.getLie().surface,'green');assert.ok(r.hit('Putter',.25,0,0));let n=0;while(['air','roll','drop'].includes(r.state.ball.mode)&&n++<21600)r.step();assert.ok(n<21600);assert.equal(r.state.strokes,1)}
});

test('Descent keeps the approved routing and true 35.4m drop, with an open downhill landing shelf and playable pin zones',async()=>{
 const a=await open(four),g=a.geometry,master=JSON.parse(await readFile(new URL('../docs/routing-v03-data.json',import.meta.url))).V03[3];
 assert.deepEqual(four.route,master.coords);assert.equal(master.yards,411);assert.equal(a.slot.localNumber,4);assert.equal(a.slot.par,4);assert.equal(a.pkg.manifest.holes[0].tees[0].yardage,411);
 const tee=four.toWorld(a.slot.teePosition.x,a.slot.teePosition.z,a.slot.teePosition.y),pin=four.toWorld(a.slot.pinPosition.x,a.slot.pinPosition.z,a.slot.pinPosition.y);
 assert.ok(Math.hypot(tee.x-1340,tee.z-320)<.02);assert.ok(Math.hypot(pin.x-970,pin.z-385)<.02);assert.ok(Math.abs(pin.y-tee.y+35.39)<.03);assert.ok(slopeAt(g,0,0)<.025);
 const v=clusterView(a,catalog);
 for(const yd of [165,180,190,210,220,240,250]){let width=0;for(let side=-35;side<=35;side+=.25){const p=four.station(yd*.9144,side);if(surfaceAt(g,p.x,p.z)==='fairway')width+=.25}assert.ok(width>=44&&width<=52,'landing width '+yd+' '+width);
  for(const side of [0,9,12])assert.ok(ray(a,v.ground,a.slot.teePosition,four.station(yd*.9144,side))>.30,'shelf visibility '+yd+'/'+side);
  assert.ok(ray(a,v.ground,a.slot.teePosition,four.station(yd*.9144,-12))>.12,'left lane visibility '+yd);assert.ok(ray(a,v.ground,four.station(yd*.9144,9),a.slot.pinPosition,2)>.9);
 }
 for(const yd of [270,285,300,320]){const p=four.station(yd*.9144,9);assert.equal(surfaceAt(g,p.x,p.z),'fairway');assert.ok(ray(a,v.ground,a.slot.teePosition,p)>.25)}
 for(const p of a.pkg.manifest.holes[0].pins){assert.ok(slopeAt(g,p.position.x,p.position.z)>=.01&&slopeAt(g,p.position.x,p.position.z)<.025);assert.ok(edgeDistance([p.position.x,p.position.z],g.surfaces.green[0])>5)}
 assert.ok(flyoverPath(a.course,a.slot.teePosition).length>370);assert.equal(a.course.surface(four.hazard.x,four.hazard.z),'sand');assert.equal(createHash('sha256').update(await readFile(new URL('../tiplinks/summit.mjs',import.meta.url))).digest('hex'),'48eaa0431d00c4cde55632fb84516b3642023de4db6c23ed11f5ba13393a5f1e');
});

test('Descent true-engine driving, head/tailwind, two-shot and conservative routes, sand recovery and green speed matrix',async()=>{
 const finishes={};
 for(const [wind,teeClub,approach,power] of [['calm','Driver','8 Iron',.9],['head','Driver','6 Iron',1],['wsw','Driver','4 Iron',.9],['tail','Driver','GW',.9],['head','4 Hybrid','4 Iron',1]]){
  const a=await open(four,{wind}),before=a.session.snapshot(),c=cmd(a,teeClub,four.firstLanding),out=a.session.play(c),b=out.round.ball;
  assert.equal(out.round.penalties,0);assert.equal(a.course.surface(b.x,b.z),'fairway');const ydDrive=yd(dist(b,a.slot.teePosition));assert.ok(ydDrive>=195&&ydDrive<=335);if(teeClub==='Driver')finishes[wind]=ydDrive;
  const r=a.animationRound(before,c);let n=0;while(['air','roll','drop'].includes(r.state.ball.mode)&&n++<21600)r.step();assert.deepEqual(r.state,out.round);
  const res=play(a,approach,a.slot.pinPosition,power);assert.equal(res.round.penalties,0);assert.equal(a.course.surface(res.round.ball.x,res.round.ball.z),'green');assert.ok(dist(res.round.ball,a.slot.pinPosition)<12);
  if(wind==='calm'){const final=play(a,'Putter',a.slot.pinPosition,.28);assert.equal(final.complete,true);assert.equal(final.round.strokes,3);assert.equal(final.round.penalties,0)}
 }
 assert.ok(finishes.tail>finishes.calm+20&&finishes.calm>finishes.head+20);
 const a=await open(four);play(a,'Driver',four.firstLanding);const miss=play(a,'8 Iron',four.hazard,.9);assert.equal(miss.round.penalties,0);assert.equal(a.course.surface(miss.round.ball.x,miss.round.ball.z),'sand');const recovered=play(a,'SW',a.slot.pinPosition,.6);assert.equal(recovered.round.penalties,0);assert.equal(a.course.surface(recovered.round.ball.x,recovered.round.ball.z),'green');assert.ok(dist(recovered.round.ball,a.slot.pinPosition)<4);
 for(const stimp of [9,11,14])for(const pinId of ['front','centre','rear-right']){const a=await open(four,{stimp,pinId}),r=createRound(a.course,a.setup),p=a.slot.pinPosition;r.state.ball=Physics.newBall({x:p.x-2,z:p.z},a.course.ground);r.state.teed=false;assert.equal(r.getLie().surface,'green');assert.ok(r.hit('Putter',.25,0,0));let n=0;while(['air','roll','drop'].includes(r.state.ball.mode)&&n++<21600)r.step();assert.ok(n<21600);assert.equal(r.state.strokes,1)}
});
