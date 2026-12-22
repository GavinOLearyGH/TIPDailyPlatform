import test from 'node:test';import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';
import {compileLabs} from '../construction/compiler.mjs';
import {createLabCatalog,ENGINE,PROVIDER} from '../construction/provider.mjs';
import * as C from '../vendor/tipcore-course/course/1.0.0/index.mjs';
import * as prior from '../tiplinks/long-climb-cluster.mjs';import * as cluster from '../tiplinks/atlantic-cluster.mjs';import * as six from '../tiplinks/atlantic-window.mjs';
import {coastalMask,shoreAt,coastColor} from '../tiplinks/coastal-landscape.mjs';
import {sampleHeight} from '../terrain/model.mjs';
import {groundAt,surfaceAt,slopeAt,edgeDistance,validateTopology} from '../construction/geometry.mjs';
import {Physics,Terrain,createRound,createRenderer} from '../engine/releases/0.1.0/index.mjs';
import {shotViewCamera,flyoverPath,flyoverCamera} from '../gameplay/cameras.mjs';
import {puttingRead,greenGridRegion} from '../gameplay/reads.mjs';
const previous=await compileLabs(prior.sources,{geometryFor:prior.geometryFor}),sixth=await compileLabs(six.sources,{geometryFor:six.geometryFor}),data={packages:[...previous.packages,...sixth.packages],artifacts:[...previous.artifacts,...sixth.artifacts],admitted:[...previous.admitted,...sixth.admitted]},catalog=await createLabCatalog(data);
const open=(opts={})=>catalog.open({slug:six.spec.slug,teeId:'standard',pinId:'centre',...opts}),heading=(a,b)=>Math.atan2(b.z-a.z,b.x-a.x),dist=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
const place=(a,p)=>{const r=createRound(a.course,a.setup);r.state.ball=Physics.newBall(p,a.course.ground);r.state.teed=false;return r};
function settle(r,penalty=0){let n=0;while(['air','roll','drop'].includes(r.state.ball.mode)&&n++<21600)r.step();assert.ok(n<21600);assert.equal(r.state.penalties,penalty);return r.state.ball}
function hit(a,club,power,target=a.slot.pinPosition,offset=0){const before=a.session.snapshot(),cmd={holeId:a.slot.holeId,club,power,heading:heading(before.round.ball,target)+offset,position:0,releaseTick:before.round.windTick,shotType:''},out=a.session.play(cmd),ball=out.round.ball;return{before,cmd,out,ball,lie:a.course.surface(ball.x,ball.z),remain:dist(ball,a.slot.pinPosition)/.9144}}
function pace(distance,speed){let lo=.025,hi=1;for(let i=0;i<20;i++){const p=(lo+hi)/2;if(Physics.estimatePutt(p,speed)<distance)lo=p;else hi=p}return (lo+hi)/2}
test('six independent admitted original packages; all five previous hashes, exact routing and engine contract preserved',async()=>{
 assert.deepEqual(previous.packages.map(p=>p.manifestSha256),['ae994254930b3e7d71e1066f8024dfbdd35fe5ea969167890651ed7086846bf1','be417707ef064c100fb5746c2e2aa01e800a55928272d935468c0c3571488b7d','7b2385ddef65f880b32c7d6a4a465e3ea3c4e6e83f0d12b2ba98d21a007b250a','240a06b5af3ec5685f2f4a452af398fb8504e29c01107374e37a71ecb8f51525','2da0a7a444caefa84cc33ac040275b3477f4952c0dd76f93549d5ef2618a9290']);
 assert.deepEqual(data.packages.map(p=>p.manifest.holes[0].tees[0].yardage),[294,482,167,411,536,125]);assert.deepEqual(data.packages.map(p=>p.manifest.holes[0].par),[4,5,3,4,5,3]);for(const p of data.packages)await C.assertCompatible(p,ENGINE,PROVIDER);
 const bytes=await readFile(new URL('../docs/routing-v03-data.json',import.meta.url));assert.equal(createHash('sha256').update(bytes).digest('hex'),'925ded7facbc7876ef379245400c3c65594880b55689d689a126dff6b15c8182');assert.deepEqual(six.route,JSON.parse(bytes).V03[5].coords);
 assert.ok(validateTopology(cluster.placements,cluster.placements.slice(1).map((p,i)=>[cluster.placements[i].holeId,p.holeId])));assert.equal(catalog.list.length,6);
 const corrupt=structuredClone(data);corrupt.artifacts.at(-1)[1]+=' ';await assert.rejects(()=>createLabCatalog(corrupt));
});
test('original uphill site, real undulations, open front, two sand hazards and three viable pin zones',async()=>{
 const a=await open(),g=a.geometry,b=g.bounds,t=a.slot.teePosition,p=a.slot.pinPosition;assert.ok(Math.abs(p.y-t.y-5.2)<.12);
 const {eye}=shotViewCamera({ball:Physics.newBall(t,a.course.ground),ground:a.course.ground,heading:heading(t,p),putting:false,active:false});let clearance=Infinity;
 for(let u=.02;u<.98;u+=.005){const x=eye[0]+u*(p.x-eye[0]),z=eye[2]+u*(p.z-eye[2]);clearance=Math.min(clearance,eye[1]+u*(p.y+2-eye[1])-groundAt(g,x,z))}assert.ok(clearance>.35);
 let max=0,gr=0,lo=Infinity,hi=-Infinity;for(let z=b.minZ;z<=b.maxZ;z++)for(let x=b.minX;x<=b.maxX;x++){const y=groundAt(g,x,z),s=slopeAt(g,x,z);max=Math.max(max,s);if(surfaceAt(g,x,z)==='green'){gr=Math.max(gr,s);lo=Math.min(lo,y);hi=Math.max(hi,y)}if(x===b.minX||x===b.maxX||z===b.minZ||z===b.maxZ)assert.ok(Math.abs(y-six.rawHeight(x,z))<=.0051)}
 assert.ok(max<.61);assert.ok(gr<.05);assert.ok(hi-lo>.30);assert.equal(g.surfaces.sand.length,2);assert.equal(g.surfaces.water.length,0);assert.equal(g.waterLevel,null);
 for(const pin of a.pkg.manifest.holes[0].pins){assert.ok(edgeDistance([pin.position.x,pin.position.z],g.surfaces.green[0])>=3);assert.ok(slopeAt(g,pin.position.x,pin.position.z)<.027);assert.equal(pin.position.y,groundAt(g,pin.position.x,pin.position.z))}
 assert.ok(['fairway','surround'].includes(a.course.surface(six.length-19,-6)));console.log('H6 flag clearance, green elevation span and max grade',clearance,hi-lo,gr,max);
});
test('short irons reach the green in five winds, and exact engine flight/animation replay',async()=>{
 for(const [wind,club,power,offset] of [['calm','9 Iron',1,0],['head','8 Iron',1,0],['tail','9 Iron',.95,0],['wsw','8 Iron',1,.065],['cross','8 Iron',.95,-.065]]){
  const a=await open({wind}),shot=hit(a,club,power,a.slot.pinPosition,offset);assert.equal(shot.lie,'green',wind);assert.equal(shot.out.round.penalties,0);assert.ok(shot.remain<6);
  const r=a.animationRound(shot.before,shot.cmd);settle(r);assert.deepEqual(r.state,shot.out.round);console.log('H6',wind,club,power,shot.remain.toFixed(2),'yd remaining');
 }
});
test('real bunker interception and escape on both hazards; short-grass recovery and existing OB',async()=>{
 for(const [i,club,power] of [[0,'9 Iron',1],[1,'7 Iron',1]]){const a=await open(),h=six.hazards[i],shot=hit(a,club,power,h);assert.equal(shot.lie,'sand');const r=place(a,h);assert.equal(r.getLie().surface,'sand');assert.ok(r.hit('SW',.37,heading(h,a.slot.pinPosition),0));settle(r);assert.equal(r.getLie().surface,'green')}
 const a=await open(),q={x:six.length-19,z:-6},r=place(a,q);assert.ok(r.texasWedgeReady());assert.ok(r.hit('Putter',.55,heading(q,a.slot.pinPosition),0));settle(r);assert.equal(r.state.history[0].metrics.shotType,'Texas Wedge');
 const ob=await open();assert.equal(hit(ob,'Driver',1,{x:0,z:100}).out.round.penalties,1);
});
test('all 18 pin/speed combinations: stable short putts, adjustable lags and accurate read',async()=>{
 let worst=0,lag=0;for(const stimp of [9,10,11,12,13,14])for(const pinId of ['front','centre','rear-right']){
  const a=await open({stimp,pinId}),p=a.slot.pinPosition;
  for(const angle of [0,Math.PI/2,Math.PI,1.5*Math.PI]){const q={x:p.x+1.8*Math.cos(angle),z:p.z+1.8*Math.sin(angle)},r=place(a,q);assert.equal(r.getLie().surface,'green');assert.ok(r.hit('Putter',pace(1.8,r.settings.greenSpeed),heading(q,p),0));const d=dist(settle(r),p);assert.ok(d<1.8);worst=Math.max(worst,d)}
  const angle=pinId==='centre'?Math.PI:heading(p,six.sources[0].pins[0]),q={x:p.x+7*Math.cos(angle),z:p.z+7*Math.sin(angle)};assert.equal(a.course.surface(q.x,q.z),'green');let best=Infinity;
  for(const mult of [1,.85,1.15,.7,1.3]){if(best<1.5)break;for(const off of [0,.12,-.12,.24,-.24,.4,-.4]){const r=place(a,q);assert.ok(r.hit('Putter',Math.min(1,pace(7,r.settings.greenSpeed)*mult),heading(q,p)+off,0));best=Math.min(best,dist(settle(r),p));if(best<1.5)break}}
  assert.ok(best<2.5);lag=Math.max(lag,best);
  const read=puttingRead(q,p,a.course.ground,x=>a.course.surface(x.x,x.z)==='green');assert.equal(read.slopes.length,3);for(const s of read.slopes){const g=Physics.groundGradient(a.course.ground,s.at.x,s.at.z);assert.equal(s.degrees,(Math.atan(Math.hypot(g.x,g.z))*180/Math.PI).toFixed(1))}assert.equal(greenGridRegion(a.course,p).contains(p.x,p.z),false)
 }
 console.log('H6 72 short putts worst leave',worst,'18 adjusted lags worst leave',lag);
});
test('six connected scenes: exact local/neighbor heights, bounded rendering, ocean mask at real datum, isolated physics',async()=>{
 for(const m of cluster.modules){
  const a=await catalog.open({slug:m.spec.slug,teeId:'standard',pinId:'centre'}),v=cluster.clusterView(a,catalog),g=a.geometry,b=g.bounds;
  assert.equal(v.layers.length,6);assert.equal(v.flags.length,5);assert.ok(v.scenery.fescue.length<=12000);assert.equal(a.course.renderGround,undefined);assert.equal(a.course.shapes.water,undefined);
  for(let x=b.minX+.29;x<b.maxX;x+=17)for(let z=b.minZ+.42;z<b.maxZ;z+=17)assert.ok(Math.abs(v.ground(x,z)-groundAt(g,x,z))<1e-10);
  for(const o of cluster.modules.filter(q=>q!==m)){const other=catalog.overview(o.spec.slug),q=o.sources[0].pins[0],p=m.fromWorld(o.toWorld(q.x,q.z));assert.ok(Math.abs(v.ground(p.x,p.z)-groundAt(other,q.x,q.z)-o.spec.transform.translation.y+m.spec.transform.translation.y)<1e-8);assert.notEqual(a.course.surface(p.x,p.z),'green')}
  const t=Terrain.sampleTerrain(v.bounds,b,1,v.ground,6,v.detailBounds);assert.ok(t.xs.length*t.zs.length<=210000,m.spec.slug+' '+t.xs.length*t.zs.length);
  if(m===six){assert.equal(v.waterLayers.length,1);assert.deepEqual(v.visibleShore,[]);assert.equal(v.waterLayers[0].course.waterHeight,-30);assert.ok(v.layers.find(l=>l.foreground).course.shapes.water);assert.equal(a.course.waterHeight,-Infinity);const q=m.fromWorld({x:100,y:0,z:220});assert.ok(v.ground(q.x,q.z)<-30);assert.ok(q.x<b.minX||q.x>b.maxX||q.z<b.minZ||q.z>b.maxZ);assert.notEqual(a.course.surface(q.x,q.z),'water');for(let z=0;z<=550;z+=5){const x=shoreAt(z);assert.ok(Math.abs(sampleHeight(x,z))<.0001);assert.ok(sampleHeight(x-1,z)<0);assert.ok(sampleHeight(x+1,z)>=0)}assert.ok(coastColor(shoreAt(220)+35,220));console.log('H6 mesh points',t.xs.length*t.zs.length,'sea mask points',v.coastalMask.shore.length)}
 }
});
test('true uphill portrait shot and a real coastal reveal during the unchanged flyover',async()=>{
 const a=await open(),v=cluster.clusterView(a,catalog),cam=flyoverCamera(a.course,flyoverPath(a.course,a.slot.teePosition),.75,390/600);
 const norm=v=>v.map(x=>x/Math.hypot(...v)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),f=norm(cam.target.map((x,i)=>x-cam.eye[i])),right=norm(cross(f,[0,1,0])),up=cross(right,f);let visible=0;
 for(let z=250;z<750;z+=15)for(let x=-240;x<shoreAt(z)-10;x+=15){const q=six.fromWorld({x,y:0,z});if(q.x<v.bounds.minX||q.x>v.bounds.maxX||q.z<v.bounds.minZ||q.z>v.bounds.maxZ)continue;const d=[q.x-cam.eye[0],q.y-cam.eye[1],q.z-cam.eye[2]],dep=dot(d,f);if(dep<1||dep>700||Math.abs(dot(d,right)*1.72/(dep*(390/600)))>1||Math.abs(dot(d,up)*1.72/dep)>1)continue;let ok=true;const n=Math.ceil(Math.hypot(d[0],d[2])/2.5);for(let i=1;i<n;i++){const t=i/n;if(cam.eye[1]+d[1]*t<v.ground(cam.eye[0]+d[0]*t,cam.eye[2]+d[2]*t)){ok=false;break}}if(ok)visible++}
 assert.ok(visible>30,'coastal reveal visible samples '+visible);console.log('H6 visible sea samples in true portrait flyover',visible);
});

test('coastal renderer startup and existing flyover frame accept a natural shore without a wall',async()=>{
 const a=await open(),v=cluster.clusterView(a,catalog);
 // Exercise the pinned renderer's actual JavaScript wiring in Node, using a
 // no-op WebGL context only for graphics calls. Pixel output is separately
 // verified with real WebGL in the mobile browser test.
 const methods={getShaderParameter:()=>true,getProgramParameter:()=>true,getAttribLocation:()=>0,getUniformLocation:()=>0,getExtension:()=>null};
 const gl=new Proxy(methods,{get(o,k){if(k in o)return o[k];if(typeof k==='string'&&k===k.toUpperCase())return 0;return ()=>({})}});
 const canvas={clientWidth:390,clientHeight:600,width:390,height:600,getContext:()=>gl};
 const r=createRenderer(canvas,v.renderCourse,{width:2048,height:2048},v,{sky:'clear',day:'2027-03-14'},{flagColor:a.geometry.flagColor});
 const cam=flyoverCamera(a.course,flyoverPath(a.course,a.slot.teePosition),.75,390/600);
 const oldRatio=globalThis.devicePixelRatio;globalThis.devicePixelRatio=1;try{r.frame({...cam,drone:true,ball:a.session.snapshot().round.ball,pin:a.slot.pinPosition})}finally{if(oldRatio===undefined)delete globalThis.devicePixelRatio;else globalThis.devicePixelRatio=oldRatio}
 assert.ok(r.project({x:six.length,y:groundAt(a.geometry,six.length,0),z:0}));
});
