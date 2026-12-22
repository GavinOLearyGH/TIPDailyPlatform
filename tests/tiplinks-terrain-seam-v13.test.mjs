import test from 'node:test';import assert from 'node:assert/strict';
import {compileLabs} from '../construction/compiler.mjs';
import {createLabCatalog,ENGINE,PROVIDER} from '../construction/provider.mjs';
import * as C from '../vendor/tipcore-course/course/1.0.0/index.mjs';
import * as character from '../tiplinks/fairway-coastal-v2.mjs';
import * as current from '../tiplinks/architectural-integration-cluster-v12.mjs';
import * as next from '../tiplinks/architectural-integration-cluster-v13.mjs';
import {seamReach,greenVertices} from '../tiplinks/architectural-integration-v13.mjs';
import {frame,bunkerFrames} from '../tiplinks/opening-six-landforms.mjs';
import {contains,edgeDistance,groundAt} from '../construction/geometry.mjs';
import {Physics,createRound} from '../engine/releases/0.1.0/index.mjs';
import {flyoverPath} from '../gameplay/cameras.mjs';
const i=2,src=character.sources[i],g=character.geometryFor(src),v12=current.geometryFor(current.sources[i]),v13=next.geometryFor(next.sources[i]),f=frame(src),p=f.p,ring=g.surfaces.green[0];
const prior=await compileLabs(current.sources,{geometryFor:current.geometryFor}),data=await compileLabs(next.sources,{geometryFor:next.geometryFor}),cat=await createLabCatalog(data);
const open=opts=>cat.open({slug:src.slug,teeId:'standard',pinId:'centre',...opts});
const gap=(p,r)=>contains(p,r)?0:edgeDistance(p,r);
function section(degrees){const a=degrees*Math.PI/180,point=d=>f.toHole(d*Math.cos(a),d*Math.sin(a));let lo=0,hi=40;for(let k=0;k<20;k++){const m=(lo+hi)/2;if(contains(point(m),ring))lo=m;else hi=m}const edge=(lo+hi)/2;return d=>point(edge+d)}
function seamMetric(field){
 const shifts=[];for(let a=0;a<360;a+=5){const q=section(a);if([1,2,3,4,5,6].some(d=>g.surfaces.sand.some(r=>gap(q(d),r)<4)))continue;
  const h=Array.from({length:11},(_,i)=>groundAt(field,...q(i-2))),grades=h.slice(1).map((v,i)=>v-h[i]);shifts.push(Math.max(...grades.slice(2,7).map((s,i)=>Math.abs(s-grades[i+1]))));
 }
 return shifts.sort((a,b)=>a-b)[Math.floor((shifts.length-1)*.9)];
}
test('only Hole 3 receives a new sealed package; every other admission, geometry, tee, pin and routing stays unchanged',async()=>{
 assert.deepEqual(next.placements,current.placements);assert.deepEqual(data.packages.map(p=>p.manifest.holes[0].tees[0].yardage),[294,482,167,411,536,125]);
 for(let j=0;j<6;j++){if(j!==i){assert.deepEqual(data.packages[j],prior.packages[j]);assert.deepEqual(data.artifacts[j],prior.artifacts[j]);assert.deepEqual(data.admitted[j],prior.admitted[j]);continue}
  const a=prior.packages[j].manifest,b=data.packages[j].manifest;for(const k of ['courseId','frame','layouts','conditions','engine','contractVersion','modes','capabilities','access'])assert.deepEqual(a[k],b[k]);assert.deepEqual(a.holes[0].tees,b.holes[0].tees);assert.deepEqual(a.holes[0].pins,b.holes[0].pins);
  assert.notEqual(data.packages[j].manifestSha256,prior.packages[j].manifestSha256);await C.assertCompatible(data.packages[j],ENGINE,PROVIDER);
 }
});
test('two-dimensional seam is continuous without reducing dune relief: exact outer anchors, sand and green triangles',()=>{
 for(const k of ['bounds','paths','trees','waterLevel','pinZone','aimPoints','palette','flagColor','surfaces'])assert.deepEqual(v13[k],v12[k]);
 const fixed=greenVertices(v12);let changed=0,maxReach=0,maxDelta=0;
 for(let n=0;n<g.heightfield.cm.length;n++){
  const x=g.bounds.minX+n%g.heightfield.nx,z=g.bounds.minZ+Math.floor(n/g.heightfield.nx),d=gap([x,z],ring),a=v12.heightfield.cm[n],b=v13.heightfield.cm[n];
  const sand=v12.surfaces.sand.some(r=>gap([x,z],r)<=1.6);
  if(a!==b){changed++;maxReach=Math.max(maxReach,d);maxDelta=Math.max(maxDelta,Math.abs(a-b));assert.ok(d<seamReach);assert.equal(fixed.has(n),false);assert.equal(sand,false);}
  if(d>=seamReach||fixed.has(n)||sand)assert.equal(a,b);
 }
 assert.ok(changed>100&&changed<1000);assert.ok(maxDelta<65);assert.deepEqual(bunkerFrames(src,g),bunkerFrames(src,v13));
 // Full actual putting triangles including the cropped edge.
 for(let x=p.x-20.63;x<p.x+20;x+=.31)for(let z=p.z-20.71;z<p.z+20;z+=.33)if(contains([x,z],ring))assert.equal(groundAt(g,x,z),groundAt(v13,x,z));
 const before=seamMetric(v12),after=seamMetric(v13);assert.ok(after<before*.5&&after<.15);
 const measure=(field,a,d)=>groundAt(field,...section(a)(d))-groundAt(field,...section(a)(0));
 const crest=measure(g,285,12),hollow=measure(g,180,11);assert.ok(crest>2.9&&hollow<-.55);assert.equal(measure(v13,285,12),crest);assert.equal(measure(v13,180,11),hollow);
 // At every non-bunker rear transect (within 75deg of the final approach
 // continuation), inspect consecutive 1m gradients from the green to the dune.
 function rear(field){const maximum=[];for(let a=-75;a<=75;a+=5){const q=section(a);if([1,2,3,4,5,6].some(d=>g.surfaces.sand.some(r=>gap(q(d),r)<4)))continue;const h=Array.from({length:11},(_,i)=>groundAt(field,...q(i-2))),s=h.slice(1).map((v,j)=>v-h[j]);maximum.push(Math.max(...s.slice(2,7).map((v,j)=>Math.abs(v-s[j+1]))))}return Math.max(...maximum)}
 const oldMax=rear(v12),newMax=rear(v13);assert.ok(newMax<.15&&newMax<oldMax*.4);
 // Check mixed curvature in the actual 1m mesh, not just pin-directed rays.
 function bending(field){const {cm,nx,nz}=field.heightfield,values=[];for(let z=1;z<nz-1;z++)for(let x=1;x<nx-1;x++){
   const q=[field.bounds.minX+x,field.bounds.minZ+z],d=gap(q,ring);if(d<=.1||d>7||field.surfaces.sand.some(r=>gap(q,r)<3.5))continue;const j=z*nx+x,xx=cm[j-1]-2*cm[j]+cm[j+1],zz=cm[j-nx]-2*cm[j]+cm[j+nx],xz=(cm[j+nx+1]-cm[j+nx-1]-cm[j-nx+1]+cm[j-nx-1])/4;values.push(Math.hypot(xx,zz,Math.SQRT2*xz));
 }return Math.hypot(...values)/Math.sqrt(values.length)}
 const oldBend=bending(v12),newBend=bending(v13);assert.ok(newBend<oldBend*.45);
 console.log({changed,maxReach,maxDelta,radial:[before,after],rearWorst:[oldMax,newMax],bendingRms:[oldBend,newBend],crest,hollow});
});
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),heading=(a,b)=>Math.atan2(b.z-a.z,b.x-a.x);
function settle(r){let n=0;while(['air','roll','drop'].includes(r.state.ball.mode)&&n++<21600)r.step();assert.ok(n<21600);assert.equal(r.state.penalties,0);return r.state.ball}
function place(a,q){const r=createRound(a.course,a.setup);r.state.ball=Physics.newBall(q,a.course.ground);r.state.teed=false;return r}
function pace(m,s){let lo=.025,hi=1;for(let i=0;i<20;i++){const p=(lo+hi)/2;if(Physics.estimatePutt(p,s)<m)lo=p;else hi=p}return (lo+hi)/2}
test('par-3 approach, running entry, directional bunker recovery and all three pins across six green speeds',async()=>{
 const a=await open(),pin=a.slot.pinPosition,b=a.session.snapshot(),cmd={holeId:a.slot.holeId,club:'6 Iron',power:.96,heading:heading(b.round.ball,pin),position:0,releaseTick:b.round.windTick,shotType:''},out=a.session.play(cmd),animation=a.animationRound(b,cmd);settle(animation);assert.deepEqual(animation.state,out.round);assert.equal(a.course.surface(out.round.ball.x,out.round.ball.z),'green');
 let apron;for(let d=14;d<31;d+=.5){const [x,z]=f.toHole(-d,-3);if(a.course.surface(x,z)==='surround'){apron={x,z};break}}
 assert.ok(apron);for(const [club,power,type] of [['Putter',.52,''],['SW',.3,'run']]){const r=place(a,apron);assert.ok(r.hit(club,power,heading(apron,pin),0,type));settle(r);assert.equal(r.state.history[0].metrics.shotType,club==='Putter'?'Texas Wedge':'Chip & Run')}
 const pot=bunkerFrames(src,g)[0],q={x:pot.c[0],z:pot.c[1]};let best=Infinity;for(const power of [.3,.4,.5,.6,.7]){const r=place(a,q);assert.equal(r.getLie().surface,'sand');assert.ok(r.hit('SW',power,heading(q,pin),0));const ball=settle(r);if(r.getLie().surface==='green')best=Math.min(best,dist(ball,pin))}assert.ok(best<18);
 let short=0,lag=0;
 for(const stimp of [9,10,11,12,13,14])for(const pinId of ['front','centre','rear-right']){
  const a=await open({stimp,pinId}),p=a.slot.pinPosition;
  for(const angle of [0,Math.PI/2,Math.PI,1.5*Math.PI]){const q={x:p.x+1.8*Math.cos(angle),z:p.z+1.8*Math.sin(angle)},r=place(a,q);assert.equal(r.getLie().surface,'green');assert.ok(r.hit('Putter',pace(1.8,r.settings.greenSpeed),heading(q,p),0));assert.ok(dist(settle(r),p)<1.8);short++}
  const angle=pinId==='centre'?Math.PI:heading(p,f.p),q={x:p.x+7*Math.cos(angle),z:p.z+7*Math.sin(angle)};assert.equal(a.course.surface(q.x,q.z),'green');let best=Infinity;
  for(const mult of [1,.85,1.15,.7,1.3,.55,1.45]){if(best<1.6)break;for(const off of [0,.12,-.12,.24,-.24,.4,-.4,.55,-.55]){const r=place(a,q);assert.ok(r.hit('Putter',Math.min(1,pace(7,r.settings.greenSpeed)*mult),heading(q,p)+off,0));best=Math.min(best,dist(settle(r),p));if(best<1.6)break}}
  assert.ok(best<2.5);lag++;
 }
 assert.equal(short,72);assert.equal(lag,18);
});
test('connected landscape uses revised H3 mesh and exactly the V1.1 coastal camera',async()=>{
 assert.equal(next.coastalFlyoverCamera,current.coastalFlyoverCamera);
 for(const [j,m] of next.modules.entries()){
  const a=await cat.open({slug:m.spec.slug,teeId:'standard',pinId:'centre'}),v=next.clusterView(a,cat),summit=next.modules[2];
  assert.equal(v.layers.length,6);assert.equal(v.flags.length,5);assert.equal(a.course.renderGround,undefined);
  for(const [x,z] of [section(0)(3),section(285)(12),section(180)(11)]){const q=m.fromWorld(summit.toWorld(x,z));assert.ok(Math.abs(v.ground(q.x,q.z)-groundAt(v13,x,z)-summit.spec.transform.translation.y+m.spec.transform.translation.y)<1e-8)}
  if(j!==5)continue;const path=flyoverPath(a.course,a.slot.teePosition);for(const aspect of [390/844,844/390,1280/900])for(let k=0;k<=100;k++){assert.deepEqual(next.coastalFlyoverCamera(6,a.course,path,k/100,aspect),current.coastalFlyoverCamera(6,a.course,path,k/100,aspect))}
 }
});
