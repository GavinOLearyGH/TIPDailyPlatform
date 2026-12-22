import test from 'node:test';import assert from 'node:assert/strict';
import {compileLabs} from '../construction/compiler.mjs';
import {createLabCatalog,ENGINE,PROVIDER} from '../construction/provider.mjs';
import {newSources,newModules,geometryFor} from '../tiplinks/atlantic-architecture-v01.mjs';
import * as world from '../tiplinks/atlantic-architecture-cluster-v01.mjs';
import {study} from '../atlantic/study.mjs';
import {clusterData as old} from '../dist/tiplinks/cluster-v20.generated.mjs';
import {clusterData as published} from '../dist/tiplinks/cluster-v21.generated.mjs';
import {groundAt,surfaceAt,slopeAt,validateTopology,contains,edgeDistance} from '../construction/geometry.mjs';
import {Physics,Terrain,createRound} from '../engine/releases/0.1.0/index.mjs';
import * as C from '../vendor/tipcore-course/course/1.0.0/index.mjs';
import {bunkerFrames,frame} from '../tiplinks/opening-six-landforms.mjs';
import {flyoverPath,flyoverCamera,shotViewCamera} from '../gameplay/cameras.mjs';
import {puttingRead,greenGridRegion} from '../gameplay/reads.mjs';
import {shoreAt} from '../tiplinks/atlantic-coast-v04.mjs';
const data=await compileLabs(newSources,{geometryFor}),cat=await createLabCatalog(published);
const open=(n,opts={})=>cat.open({slug:'tiplinks-hole-'+n,teeId:'standard',pinId:'centre',...opts});
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),heading=(a,b)=>Math.atan2(b.z-a.z,b.x-a.x);
function settle(r){let steps=0;while(['air','roll','drop'].includes(r.state.ball.mode)&&steps++<21600)r.step();assert.ok(steps<21600,'shot settles');return r.state.ball}
function hit(a,club,power,target=a.slot.pinPosition,off=0){const before=a.session.snapshot(),cmd={holeId:a.slot.holeId,club,power,heading:heading(before.round.ball,target)+off,position:0,releaseTick:before.round.windTick,shotType:''};const result=a.session.play(cmd),r=a.animationRound(before,cmd);settle(r);assert.deepEqual(r.state,result.round);return {ball:result.round.ball,remain:dist(result.round.ball,a.slot.pinPosition),lie:a.course.surface(result.round.ball.x,result.round.ball.z),penalties:result.round.penalties};}
function place(a,q){const r=createRound(a.course,a.setup);r.state.ball=Physics.newBall(q,a.course.ground);r.state.teed=false;return r}
test('four sealed approved alignments, 3338 yards par 36, first five and engine intact',async()=>{
 for(const k of ['packages','artifacts','admitted']){assert.deepEqual(published[k].slice(0,5),old[k].slice(0,5));assert.deepEqual(published[k].slice(5),data[k]);}
 assert.deepEqual(published.packages.map(p=>p.manifest.holes[0].tees[0].yardage),[294,482,167,411,536,188,450,376,434]);assert.equal(published.packages.reduce((t,p)=>t+p.manifest.holes[0].par,0),36);
 assert.ok(validateTopology(world.placements,world.placements.slice(1).map((p,i)=>[world.placements[i].holeId,p.holeId])));
 for(const m of newModules){const s=m.sources[0],r=study.routes[s.localNumber],a=await open(s.localNumber);assert.equal(s.par,r.par);assert.equal(s.tees[0].yardage,r.yards);assert.deepEqual(m.route,r.points);assert.ok(Math.abs(m.length/.9144-r.yards)<.5);await C.assertCompatible(a.pkg,ENGINE,PROVIDER);assert.equal(a.pkg.manifest.contractVersion,'1.0.0');}
 const bad=structuredClone(published);bad.artifacts[6][1]+=' ';await assert.rejects(()=>createLabCatalog(bad));
});
test('full-width fairway and fringe grade, dry playing surfaces, pin contours and all eight directional pot lips',async()=>{
 let pots=0;
 for(const m of newModules){
  const n=m.sources[0].localNumber,a=await open(n),g=a.geometry,b=g.bounds,sl=[],hs=[];
  for(let x=b.minX;x<=b.maxX;x++)for(let z=b.minZ;z<=b.maxZ;z++){
   const lie=surfaceAt(g,x,z);if(!['fairway','surround','green','tee'].includes(lie))continue;const h=groundAt(g,x,z);assert.ok(h+m.spec.transform.translation.y>2,'dry playing surface');if(lie==='fairway'||lie==='surround'){sl.push(slopeAt(g,x,z));hs.push(h)}
  }
  sl.sort((a,b)=>a-b);assert.ok(sl.at(-1)<.2,'H'+n+' max grade '+sl.at(-1));assert.ok(Math.max(...hs)-Math.min(...hs)>1.5,'preserve elevation change');
  for(const p of a.pkg.manifest.holes[0].pins)for(const dx of [-1,0,1])for(const dz of [-1,0,1])assert.ok(slopeAt(g,p.position.x+dx,p.position.z+dz)<=.03,'playable pin');
  const lip=bunkerFrames(m.sources[0],g);for(const p of lip){assert.ok(p.frontY-p.centreY>=1.2&&p.frontY-p.backY>=.4,'directional lip H'+n);pots++}
  console.log('H'+n,'full surface grade p90/max',sl[Math.floor(sl.length*.9)].toFixed(3),sl.at(-1).toFixed(3),'fairway relief',(Math.max(...hs)-Math.min(...hs)).toFixed(1));
 }
 assert.equal(pots,8);
});
test('real engine shots: drive, approach, overdrive, left/right offers and H8 controlled rollout',async()=>{
 const a6=await open(6),tee=hit(a6,'4 Hybrid',1);assert.equal(tee.lie,'green');assert.ok(tee.remain<12);assert.equal(tee.penalties,0);
 const approaches={7:['6 Iron',1],8:['9 Iron',.9],9:['4 Hybrid',1]};
 for(const n of [7,8,9]){
  const m=newModules[n-6],a=await open(n),drive=hit(a,'Driver',1,m.firstLanding);assert.equal(drive.lie,'fairway');assert.equal(drive.penalties,0);assert.ok(drive.remain>65);const approach=hit(a,...approaches[n]);assert.equal(approach.lie,'green');assert.ok(approach.remain<15);console.log('H'+n,'drive remains yards',Math.round(drive.remain/.9144),'approach remains metres',approach.remain.toFixed(2));
  for(const club of ['3 Wood','4 Hybrid']){const b=await open(n);assert.equal(hit(b,club,1,m.firstLanding).lie,'fairway')}
  for(const off of [-.06,.06]){const b=await open(n),r=hit(b,'Driver',1,m.firstLanding,off);assert.equal(r.penalties,0);assert.ok(['fairway','rough','sand'].includes(r.lie));if(n===8)assert.ok(r.remain>60)}
  const b=await open(n,{precipitation:'dry'}),o=hit(b,'Driver',1.1,m.firstLanding);assert.equal(o.penalties,0);assert.ok(o.remain>60,'no runaway drive beyond green');if(n===8)assert.equal(o.lie,'fairway');else assert.ok(['fairway','rough','sand'].includes(o.lie));
 }
});
function pace(d,s){let a=.025,b=1;for(let i=0;i<20;i++){const m=(a+b)/2;if(Physics.estimatePutt(m,s)<d)a=m;else b=m;}return (a+b)/2;}
test('pins across slow/medium/fast putting, bunker escape, fringe play and coastal penalty',async()=>{
 for(const n of [6,7,8,9]){
  const m=newModules[n-6];
  for(const stimp of [9,10,11,12,13,14])for(const pinId of ['front','centre','rear-right']){
   const a=await open(n,{stimp,pinId}),p=a.slot.pinPosition,q={x:p.x-2,z:p.z};assert.equal(a.course.surface(q.x,q.z),'green');
   const r=place(a,q);assert.ok(r.hit('Putter',pace(2,r.settings.greenSpeed),heading(q,p),0));assert.ok(dist(settle(r),p)<1.7);
   assert.equal(puttingRead(q,p,a.course.ground,q=>a.course.surface(q.x,q.z)==='green').slopes.length,3);assert.equal(greenGridRegion(a.course,p).contains(p.x,p.z),false);
  }
  const a=await open(n),p=a.slot.pinPosition;
  for(const pot of bunkerFrames(m.sources[0],a.geometry)){let good=false;const q={x:pot.c[0],z:pot.c[1]};for(const pow of [.4,.55,.7,.85,1]){let r=place(a,q);assert.equal(r.getLie().surface,'sand');assert.ok(r.hit('SW',pow,heading(q,p),0));settle(r);if(r.state.penalties===0&&r.getLie().surface!=='sand'){good=true;break}}assert.ok(good,'bunker escape H'+n)}
  if(n===7||n===8){const ob=a.geometry.surfaces.outOfBounds[0];assert.ok(ob);const q=m.station(m.length-25,0),r=place(a,q);assert.ok(r.hit('SW',1,Math.PI/2,0));settle(r);assert.ok(r.state.penalties>=1,'coastal miss must be penalised H'+n)}
  const f=frame(m.sources[0]);let q;for(let t=15;t<37;t+=.5){let [x,z]=f.toHole(-t,0);if(a.course.surface(x,z)==='surround'){q={x,z};break}}assert.ok(q,'apron');let r=place(a,q);assert.ok(r.texasWedgeReady());assert.ok(r.hit('Putter',.45,heading(q,p),0));settle(r);assert.equal(r.state.history[0].metrics.shotType,'Texas Wedge');
 }
});
const norm=p=>{const n=Math.hypot(...p);return p.map(x=>x/n)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function seaInCamera(v,m,p,angle){
 const {eye,target}=shotViewCamera({ball:{...p,y:v.ground(p.x,p.z)},ground:v.ground,heading:angle,putting:false,active:false});const f=norm(target.map((x,i)=>x-eye[i])),r=norm(cross(f,[0,1,0])),up=cross(r,f);let total=0;
 for(let j=0;j<25;j++)for(let i=0;i<17;i++){const sx=(2*(i+.5)/17-1)*.65/1.72,sy=(1-2*(j+.5)/25)/1.72,ds=f.map((x,k)=>x+sx*r[k]+sy*up[k]),t=(-m.spec.transform.translation.y-eye[1])/ds[1];if(ds[1]>=0||t<=0||t>=700)continue;const q=eye.map((x,k)=>x+t*ds[k]),w=m.toWorld(q[0],q[2],q[1]);if(w.x>=shoreAt(w.z)-5||q[0]<v.bounds.minX||q[0]>v.bounds.maxX||q[2]<v.bounds.minZ||q[2]>v.bounds.maxZ)continue;let ok=true;for(let k=1;k<Math.ceil(t/3);k++){let f=k/Math.ceil(t/3),[x,y,z]=eye.map((x,l)=>x+f*t*ds[l]);if(y<v.ground(x,z)-.005){ok=false;break}}if(ok)total++}
 return total/(25*17)*100;
}
test('shared estate: exact local fields/neighbor pins, continuous boundary, mesh budget and camera view',async()=>{
 for(const n of [6,7,8,9]){
  const m=newModules[n-6],a=await open(n),v=world.clusterView(a,cat),b=a.geometry.bounds;
  assert.equal(v.layers.length,9);assert.equal(v.flags.length,8);assert.ok(v.scenery.fescue.length<=12000);assert.equal(a.course.renderGround,undefined);
  for(let x=b.minX+.29;x<b.maxX;x+=11)for(let z=b.minZ+.42;z<b.maxZ;z+=11)assert.ok(Math.abs(v.ground(x,z)-groundAt(a.geometry,x,z))<1e-9);
  for(const o of world.modules.filter(q=>q!==m)){const g=cat.overview(o.spec.slug),q=o.sources[0].pins[0],p=m.fromWorld(o.toWorld(q.x,q.z));assert.ok(Math.abs(v.ground(p.x,p.z)-groundAt(g,q.x,q.z)-o.spec.transform.translation.y+m.spec.transform.translation.y)<1e-8);}
  for(let x=b.minX+2;x<b.maxX-2;x+=7)for(const z of [b.minZ,b.maxZ])assert.ok(Math.abs(v.ground(x,z-.01)-v.ground(x,z+.01))<.12,'continuous fringe world seam');
  const mesh=Terrain.sampleTerrain(v.bounds,b,1,v.ground,6,v.detailBounds);assert.ok(mesh.xs.length*mesh.zs.length<=210000,'mobile mesh '+mesh.xs.length*mesh.zs.length);assert.equal(v.waterLayers.length,1);
  const path=flyoverPath(a.course,a.slot.teePosition);for(let j=0;j<=20;j++){const base=flyoverCamera(a.course,path,j/20,.65),cam=world.coastalFlyoverCamera(n,a.course,path,j/20,.65);assert.deepEqual(cam.target,base.target);assert.equal(cam.eye[0],base.eye[0]);assert.equal(cam.eye[2],base.eye[2]);}
  const p=a.slot.pinPosition,land=m.firstLanding,face=heading(land,p),side=heading(p,m.fromWorld({x:shoreAt(m.toWorld(p.x,p.z).z)-70,z:m.toWorld(p.x,p.z).z,y:0}));
  const forward=seaInCamera(v,m,land,face),sideSea=seaInCamera(v,m,p,side);console.log('H'+n,'forward / green seaward visible sea %',forward.toFixed(1),sideSea.toFixed(1),'mesh',mesh.xs.length*mesh.zs.length);const edge=m.station(m.length-4,10),edgeSea=seaInCamera(v,m,edge,side);console.log('H'+n,'sea from coast-facing green edge',edgeSea.toFixed(1));if(n<=8)assert.ok(Math.max(sideSea,edgeSea)>1,'coast visible from real green camera');
 }
});

test('authored hatching and distinctive green contours are real, not a texture; preserve course identity and bunker geometry',async()=>{
 const before=await createLabCatalog(old);
 for(const m of newModules){
  const n=m.old.localNumber,a=before.overview(m.old.slug),b=cat.overview(m.old.slug),h=b.heightfield,box=b.bounds;
  assert.deepEqual(a.bounds,b.bounds);assert.deepEqual(a.pinZone,b.pinZone);assert.deepEqual(a.aimPoints,b.aimPoints);
  for(const key of ['tee','sand','water','outOfBounds'])assert.deepEqual(a.surfaces[key],b.surfaces[key]);
  assert.notDeepEqual(a.surfaces.fairway,b.surfaces.fairway);assert.notDeepEqual(a.surfaces.green,b.surfaces.green);
  const pa=old.packages[n-1].manifest,pb=published.packages[n-1].manifest;
  assert.deepEqual(pa.holes[0].tees,pb.holes[0].tees);
  assert.deepEqual(pa.holes[0].pins.map(p=>[p.id,p.position.x,p.position.z]),pb.holes[0].pins.map(p=>[p.id,p.position.x,p.position.z]));
  assert.deepEqual(pa.frame,pb.frame);assert.deepEqual(pa.layouts,pb.layouts);
  let moved=0,fair=0,edge=0,area=0,green=[],priorGreen=[],maxGreen=0;
  for(let j=0;j<h.nz;j++)for(let i=0;i<h.nx;i++){
   const k=j*h.nx+i,x=box.minX+i,z=box.minZ+j,lie=surfaceAt(b,x,z),prior=surfaceAt(a,x,z),dy=Math.abs(h.cm[k]-a.heightfield.cm[k]);
   if(i===0||j===0||i===h.nx-1||j===h.nz-1||['sand','tee'].includes(prior))assert.equal(dy,0,'protected terrain H'+n);
   if(lie==='fairway'&&prior==='fairway'){fair++;if(dy>12)moved++}
   if(lie==='fairway')area++;
   if((lie==='fairway')!==(prior==='fairway'))edge++;
   if(lie==='green'){green.push(h.cm[k]);maxGreen=Math.max(maxGreen,slopeAt(b,x,z))}
   if(prior==='green')priorGreen.push(a.heightfield.cm[k]);
  }
  const relief=v=>Math.max(...v)-Math.min(...v);
  assert.ok(moved/fair>.20,'physical hatching H'+n);
  assert.ok(edge/area>.045,'irregular varied mowing edge H'+n);
  assert.ok(relief(green)>=relief(priorGreen)+15,'retain and enhance putting contours H'+n);
  assert.ok(maxGreen<=.057,'putting grade H'+n);
  // Exact sand floor/shoulder heights and boundary anchors; any greenside
  // contours run into the complex rather than move the approved bunker.
  assert.ok(b.surfaces.green[0].every(q=>Math.min(...b.surfaces.sand.map(r=>edgeDistance(q,r)))>=2));
  console.log('H'+n,'hatching',(100*moved/fair).toFixed(1)+'%','changed fairway cells',edge,'green relief cm',relief(priorGreen),'=>',relief(green),'max green grade',maxGreen.toFixed(3));
 }
});

test('H7 rear/side transition reduces inherited curvature without changing the green or bunker',async()=>{
 const prev=await createLabCatalog(old);
 const bending=g=>{const {nx,nz,cm}=g.heightfield,ring=g.surfaces.green[0],terms=[];
  for(let j=1;j<nz-1;j++)for(let i=1;i<nx-1;i++){
   const x=g.bounds.minX+i,z=g.bounds.minZ+j,q=[x,z],k=j*nx+i;
   if(contains(q,ring)||edgeDistance(q,ring)>8||g.surfaces.sand.some(r=>contains(q,r)||edgeDistance(q,r)<3))continue;
   const xx=cm[k-1]-2*cm[k]+cm[k+1],zz=cm[k-nx]-2*cm[k]+cm[k+nx],xz=cm[k]-cm[k+1]-cm[k+nx]+cm[k+nx+1];
   terms.push(xx*xx+zz*zz+2*xz*xz);
  }return Math.sqrt(terms.reduce((a,b)=>a+b,0)/terms.length);
 };
 const a=prev.overview('tiplinks-hole-7'),b=cat.overview('tiplinks-hole-7');
 assert.ok(bending(b)<bending(a)*.6,'local join improved');console.log('H7 join bending RMS',bending(a).toFixed(2),'=>',bending(b).toFixed(2));
});
