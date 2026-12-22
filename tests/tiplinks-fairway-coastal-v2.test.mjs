import test from 'node:test';import assert from 'node:assert/strict';
import {compileLabs} from '../construction/compiler.mjs';
import {createLabCatalog,ENGINE,PROVIDER} from '../construction/provider.mjs';
import * as prev from '../tiplinks/opening-six-landforms-cluster.mjs';import * as complex from '../tiplinks/fairway-coastal-cluster-v2.mjs';
import {frame,envelope,bunkerFrames} from '../tiplinks/opening-six-landforms.mjs';
import * as two from '../tiplinks/ascent.mjs';import * as four from '../tiplinks/descent.mjs';import * as five from '../tiplinks/long-climb.mjs';import * as six from '../tiplinks/atlantic-window.mjs';
import {shoreAt} from '../tiplinks/coastal-landscape.mjs';import {sampleHeight} from '../terrain/model.mjs';
import * as C from '../vendor/tipcore-course/course/1.0.0/index.mjs';
import {groundAt,surfaceAt,slopeAt,edgeDistance,validateTopology,contains} from '../construction/geometry.mjs';
import {Physics,Terrain,createRound,createRenderer} from '../engine/releases/0.1.0/index.mjs';
import {puttingRead,greenGridRegion} from '../gameplay/reads.mjs';
import {flyoverCamera,flyoverPath} from '../gameplay/cameras.mjs';
const old=await compileLabs(prev.sources,{geometryFor:prev.geometryFor}),data=await compileLabs(complex.sources,{geometryFor:complex.geometryFor}),prior=await createLabCatalog(old),cat=await createLabCatalog(data);
const open=(i,opts={})=>cat.open({slug:complex.sources[i].slug,teeId:'standard',pinId:'centre',...opts}),dist=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z),heading=(p,q)=>Math.atan2(q.z-p.z,q.x-p.x);
const place=(a,q)=>{const r=createRound(a.course,a.setup);r.state.ball=Physics.newBall(q,a.course.ground);r.state.teed=false;return r};
function settle(r,penalty=0){let n=0;while(['air','roll','drop'].includes(r.state.ball.mode)&&n++<21600)r.step();assert.ok(n<21600,'shot must settle');assert.equal(r.state.penalties,penalty);return r.state.ball}
function pace(m,s){let lo=.025,hi=1;for(let i=0;i<20;i++){const p=(lo+hi)/2;if(Physics.estimatePutt(p,s)<m)lo=p;else hi=p}return (lo+hi)/2}
function hit(a,club,power,target=a.slot.pinPosition,offset=0){const before=a.session.snapshot(),cmd={holeId:a.slot.holeId,club,power,heading:heading(before.round.ball,target)+offset,position:0,releaseTick:before.round.windTick,shotType:''},out=a.session.play(cmd),ball=out.round.ball;assert.equal(out.round.penalties,0);const r=a.animationRound(before,cmd);settle(r);assert.deepEqual(r.state,out.round);return {ball,lie:a.course.surface(ball.x,ball.z),remain:dist(ball,a.slot.pinPosition)}}
import {protection} from '../tiplinks/fairway-coastal-v2.mjs';
import {nextShotRead,shotGreenGrid,nearGreenEdge} from '../gameplay/green-guidance-v1.mjs';
test('six revised sealed packages preserve routing, exact green complexes and every bunker',async()=>{
 assert.deepEqual(data.packages.map(p=>p.manifest.holes[0].tees[0].yardage),[294,482,167,411,536,125]);assert.deepEqual(complex.placements,prev.placements);
 let bunkers=0;
 for(let i=0;i<6;i++){
  const src=prev.sources[i],a=prior.overview(src.slug),b=cat.overview(src.slug),p=old.packages[i].manifest,q=data.packages[i].manifest;
  for(const k of ['courseId','frame','layouts','conditions','engine','contractVersion','modes','capabilities','access'])assert.deepEqual(q[k],p[k]);
  assert.deepEqual(q.holes[0].tees,p.holes[0].tees);assert.deepEqual(q.holes[0].pins,p.holes[0].pins);
  for(const k of ['bounds','paths','trees','waterLevel','pinZone','aimPoints','palette','flagColor'])assert.deepEqual(b[k],a[k]);
  for(const k of Object.keys(a.surfaces))if(k!=='fairway')assert.deepEqual(b.surfaces[k],a.surfaces[k]);
  assert.notDeepEqual(a.surfaces.fairway,b.surfaces.fairway);
  let changed=0,positive=0,negative=0;
  for(let n=0;n<b.heightfield.cm.length;n++){
   const delta=b.heightfield.cm[n]-a.heightfield.cm[n],x=b.bounds.minX+n%b.heightfield.nx,z=b.bounds.minZ+Math.floor(n/b.heightfield.nx);
   if(delta!==0)assert.ok(protection(src,a,x,z)>0,'changed a protected landform/footprint');
   if(Math.abs(delta)>20){changed++;if(delta>0)positive++;else negative++}
  }
  assert.ok(changed>100&&positive>0&&negative>0,'physical shaping H'+(i+1));
  const oldPots=bunkerFrames(src,a),newPots=bunkerFrames(src,b);assert.deepEqual(newPots,oldPots);bunkers+=newPots.length;
  await C.assertCompatible(data.packages[i],ENGINE,PROVIDER);
  console.log('H'+(i+1),'cells changed >20cm',changed,'raised/lowered',positive,negative);
 }
 assert.equal(bunkers,11);
 const invalid=structuredClone(data);invalid.artifacts[3][1]+=' ';await assert.rejects(()=>createLabCatalog(invalid));
});
test('grid at actual edge, including approaches outside the old 10m pin radius; reads are prospective',async()=>{
 for(let i=0;i<6;i++){
  const a=await open(i),g=a.geometry,p=a.slot.pinPosition,ring=g.surfaces.green[0];
  const candidates=[];
  for(let x=Math.floor(p.x-40);x<p.x+40;x++)for(let z=Math.floor(p.z-40);z<p.z+40;z++){
   const q={x,z},d=edgeDistance([x,z],ring);if(!contains([x,z],ring)&&d>6&&d<9&&dist(q,p)>10)candidates.push(q);
  }
  assert.ok(candidates.length);for(const q of candidates){assert.ok(shotGreenGrid(g,q,false));assert.equal(shotGreenGrid(g,q,true),false)}
  const q={x:p.x-4,z:p.z};assert.ok(shotGreenGrid(g,q,false));assert.equal(shotGreenGrid(g,q,true),false);assert.equal(nearGreenEdge(g,{x:p.x-70,z:p.z}),false);
  const options={ball:q,pin:p,club:'Putter',firmness:0,texasWedge:false,lastShot:{firstContact:{x:p.x,z:p.z},bounceRoll:4}};
  const read=nextShotRead(a.course,g,options);assert.match(read,/Uphill|Downhill|Mostly level/);assert.doesNotMatch(read,/Last shot/);
  assert.equal(greenGridRegion(a.course,p).contains(p.x,p.z),false);
 }
});
test('108 pin/speed combinations, 432 short putts and adjusted lag tests with unchanged slope reads',async()=>{
 let count=0,worst=0,lagWorst=0,holed=0;
 for(let i=0;i<6;i++)for(const stimp of [9,10,11,12,13,14])for(const pinId of ['front','centre','rear-right']){
  const a=await open(i,{stimp,pinId}),p=a.slot.pinPosition,centre=complex.sources[i].pins[0];
  for(const angle of [0,Math.PI/2,Math.PI,Math.PI*1.5]){
   const q={x:p.x+1.8*Math.cos(angle),z:p.z+1.8*Math.sin(angle)},r=place(a,q);assert.equal(r.getLie().surface,'green');assert.ok(r.hit('Putter',pace(1.8,r.settings.greenSpeed),heading(q,p),0));const d=dist(settle(r),p);assert.ok(d<1.8,`H${i+1} ${pinId} ${stimp} short ${d}`);worst=Math.max(worst,d);if(r.state.complete)holed++;
  }
  const angle=pinId==='centre'?Math.PI:heading(p,centre),q={x:p.x+7*Math.cos(angle),z:p.z+7*Math.sin(angle)};assert.equal(a.course.surface(q.x,q.z),'green');let best=Infinity;
  for(const mult of [1,.85,1.15,.7,1.3,.55,1.45]){if(best<1.6)break;for(const off of [0,.12,-.12,.24,-.24,.4,-.4,.55,-.55]){const r=place(a,q);assert.ok(r.hit('Putter',Math.min(1,pace(7,r.settings.greenSpeed)*mult),heading(q,p)+off,0));best=Math.min(best,dist(settle(r),p));if(best<1.6)break}}
  assert.ok(best<2.5,`H${i+1} ${pinId} ${stimp} lag ${best}`);lagWorst=Math.max(lagWorst,best);count++;
  const read=puttingRead(q,p,a.course.ground,x=>a.course.surface(x.x,x.z)==='green');assert.equal(read.slopes.length,3);for(const s of read.slopes){const g=Physics.groundGradient(a.course.ground,s.at.x,s.at.z);assert.equal(s.degrees,(Math.atan(Math.hypot(g.x,g.z))*180/Math.PI).toFixed(1))}assert.equal(greenGridRegion(a.course,p).contains(p.x,p.z),false);
 }
 assert.equal(count,108);console.log('432 short putts:',holed,'unadjusted makes; worst remain',worst.toFixed(2),'m; 108 adjusted lags worst',lagWorst.toFixed(2),'m');
});
test('normal progression and ground-game recoveries; real greenside sand is playable',async()=>{
 for(let i=0;i<6;i++){
  const a=await open(i),p=a.slot.pinPosition,src=complex.sources[i];
  const seq=i===0?[['5 Iron',{x:151,z:0},1],['8 Iron',p,1]]:i===1?[['4 Hybrid',two.firstLanding,1],['8 Iron',two.secondLanding,.95],['6 Iron',p,1]]:i===2?[['6 Iron',p,.96]]:i===3?[['Driver',four.firstLanding,1],['8 Iron',p,.90]]:i===4?[['Driver',five.firstLanding,1],['6 Iron',five.secondLanding,1],['5 Iron',p,.95]]:[['9 Iron',p,1]];
  let result;for(const [club,q,power] of seq)result=hit(a,club,power,q);console.log('H'+(i+1),'normal approach',result.lie,result.remain.toFixed(2),'m');assert.equal(result.lie,'green');assert.ok(result.remain<17);
  const f=frame(src),centre=src.pins[0];let apron;for(let d=14;d<31;d+=.5){const [x,z]=f.toHole(-d,-3);if(a.course.surface(x,z)==='surround'){apron={x,z};break}}
  assert.ok(apron,'running approach H'+(i+1));const r=place(a,apron);assert.ok(r.texasWedgeReady());assert.ok(r.hit('Putter',.52,heading(apron,p),0));settle(r);assert.equal(r.state.history[0].metrics.shotType,'Texas Wedge');
  const chip=place(a,apron);assert.ok(chip.hit('SW',.3,heading(apron,p),0,'run'));settle(chip);assert.equal(chip.state.history[0].metrics.shotType,'Chip & Run');
  for(const ring of src.surfaces.sand){const q={x:ring.reduce((n,p)=>n+p[0],0)/ring.length,z:ring.reduce((n,p)=>n+p[1],0)/ring.length};const greenside=dist(q,p)<=36;let best=Infinity;for(const pow of [.3,.4,.5,.6,.7]){const r=place(a,q);assert.equal(r.getLie().surface,'sand');assert.ok(r.hit('SW',pow,heading(q,p),0));const ball=settle(r);if(greenside?r.getLie().surface==='green':r.getLie().surface!=='sand'&&dist(ball,p)<dist(q,p)-3)best=Math.min(best,greenside?dist(ball,p):0);if(best<7)break}assert.ok(best<18,'bunker recovery H'+(i+1)+' '+best);}
 }
});
function waterRays(v,m,q,targets){const ey=v.ground(q.x,q.z)+1.65,visible=[];for(const w of targets){const t=m.fromWorld({...w,y:0}),dx=t.x-q.x,dz=t.z-q.z,n=Math.ceil(Math.hypot(dx,dz)/2),dy=t.y-ey;let margin=Infinity;for(let j=1;j<n;j++){const u=j/n;margin=Math.min(margin,ey+dy*u-v.ground(q.x+dx*u,q.z+dz*u));if(margin<0)break}if(margin>=0)visible.push(w)}return visible.length}
test('connected six-hole true terrain, mesh budgets, unchanged coastline, preserved seaward view from green',async()=>{
 for(const [i,m] of complex.modules.entries()){
  const a=await open(i),v=complex.clusterView(a,cat),g=a.geometry,b=g.bounds;assert.equal(v.layers.length,6);assert.equal(v.flags.length,5);assert.ok(v.scenery.fescue.length<=12000);assert.equal(a.course.renderGround,undefined);assert.equal(a.course.waterHeight,-Infinity);
  for(let x=b.minX+.29;x<b.maxX;x+=17)for(let z=b.minZ+.42;z<b.maxZ;z+=17)assert.ok(Math.abs(v.ground(x,z)-groundAt(g,x,z))<1e-10);
  for(const o of complex.modules.filter(q=>q!==m)){const other=cat.overview(o.spec.slug),q=o.sources[0].pins[0],p=m.fromWorld(o.toWorld(q.x,q.z));assert.ok(Math.abs(v.ground(p.x,p.z)-groundAt(other,q.x,q.z)-o.spec.transform.translation.y+m.spec.transform.translation.y)<1e-8);assert.notEqual(a.course.surface(p.x,p.z),'green')}
  const t=Terrain.sampleTerrain(v.bounds,b,1,v.ground,6,v.detailBounds);assert.ok(t.xs.length*t.zs.length<=210000);
  if(i!==5)continue;
  const oa=await prior.open({slug:m.spec.slug,teeId:'standard',pinId:'centre'}),ov=prev.clusterView(oa,prior),targets=[];for(let z=0;z<=500;z+=25)for(let x=-325;x<=100;x+=25)if(x<shoreAt(z)-10)targets.push({x,z});
  const q=a.slot.pinPosition,oldCount=waterRays(ov,m,q,targets),newCount=waterRays(v,m,q,targets);console.log('H6 sea rays from standing green centre',oldCount,'→',newCount,'of',targets.length);assert.ok(newCount>=oldCount);assert.deepEqual(v.coastalMask,ov.coastalMask);assert.ok(v.waterLayers.length===1&&v.waterLayers[0].course.waterHeight===-30);assert.deepEqual(v.visibleShore,[]);
  for(let z=0;z<=500;z+=5){const x=shoreAt(z);assert.ok(Math.abs(sampleHeight(x,z))<.0001)}
  const methods={getShaderParameter:()=>true,getProgramParameter:()=>true,getAttribLocation:()=>0,getUniformLocation:()=>0,getExtension:()=>null};const gl=new Proxy(methods,{get(o,k){if(k in o)return o[k];if(typeof k==='string'&&k===k.toUpperCase())return 0;return ()=>({})}}),canvas={clientWidth:390,clientHeight:600,width:390,height:600,getContext:()=>gl};
  const renderer=createRenderer(canvas,v.renderCourse,{width:2048,height:2048},v,{sky:'clear',day:'2027-03-14'},{flagColor:a.geometry.flagColor}),cam=complex.coastalFlyoverCamera(6,a.course,flyoverPath(a.course,a.slot.teePosition),.65,390/600),ratio=globalThis.devicePixelRatio;globalThis.devicePixelRatio=1;try{renderer.frame({...cam,drone:true,ball:a.session.snapshot().round.ball,pin:a.slot.pinPosition})}finally{if(ratio===undefined)delete globalThis.devicePixelRatio;else globalThis.devicePixelRatio=ratio}assert.ok(renderer.project({x:q.x,y:q.y,z:q.z}));
 }
});

function countVisibleSea(view,m,camera,aspect){
 const {eye,target}=camera,sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),norm=a=>a.map(v=>v/Math.hypot(...a)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],f=norm(sub(target,eye)),r=norm(cross(f,[0,1,0])),u=cross(r,f);
 let count=0;
 for(let z=-200;z<650;z+=25)for(let x=-375;x<300;x+=25){
  if(x>shoreAt(z)-10)continue;
  const p=m.fromWorld({x,z,y:0}),b=view.bounds;if(p.x<b.minX||p.x>b.maxX||p.z<b.minZ||p.z>b.maxZ)continue;
  const d=sub([p.x,p.y,p.z],eye),depth=dot(d,f);if(depth<1||depth>700||Math.abs(dot(d,r))*1.72>depth*aspect||Math.abs(dot(d,u))*1.72>depth)continue;
  let visible=true;const steps=Math.ceil(Math.hypot(d[0],d[2])/3);
  for(let j=1;j<steps;j++){const t=j/steps;if(eye[1]+d[1]*t<view.ground(eye[0]+d[0]*t,eye[2]+d[2]*t)){visible=false;break}}
  if(visible)count++;
 }return count;
}
test('H5/H6 coast is progressively revealed on real terrain, with unchanged flyover endpoints',async()=>{
 for(const i of [4,5]){
  const a=await open(i),m=complex.modules[i],v=complex.clusterView(a,cat),path=flyoverPath(a.course,a.slot.teePosition),aspect=390/600;
  for(const t of [0,1])assert.deepEqual(complex.coastalFlyoverCamera(i+1,a.course,path,t,aspect),flyoverCamera(a.course,path,t,aspect));
  const old=[],next=[];
  for(const t of [.35,.5,.65,.75,.85]){old.push(countVisibleSea(v,m,flyoverCamera(a.course,path,t,aspect),aspect));next.push(countVisibleSea(v,m,complex.coastalFlyoverCamera(i+1,a.course,path,t,aspect),aspect))}
  console.log('H'+(i+1),'portrait sea sample counts',old,'→',next);assert.ok(Math.max(...next)>Math.max(...old)&&Math.max(...next)>12);
 }
});
