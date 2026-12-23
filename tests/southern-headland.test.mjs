import test from 'node:test';
import assert from 'node:assert/strict';
import {clusterData as before} from '../dist/tiplinks/cluster-v28.generated.mjs';
import {clusterData as now} from '../dist/tiplinks/cluster-v29.generated.mjs';
import {modules,hole12} from '../tiplinks/southern-headland-v01.mjs';
import {clusterView,placements} from '../tiplinks/southern-headland-cluster-v01.mjs';
import {proposed} from '../tiplinks/routing-v08.mjs';
import {groundAt,slopeAt,surfaceAt,edgeDistance,validateTopology} from '../construction/geometry.mjs';
import {createLabCatalog} from '../construction/provider.mjs';
import {createRound,Physics,Terrain} from '../engine/releases/0.1.0/index.mjs';
import {frames} from '../tiplinks/southern-pot-carving-v01.mjs';
import {nextReviewSetup} from '../lab/review-progression.mjs';
import {shotViewCamera,flyoverPath,flyoverCamera} from '../gameplay/cameras.mjs';
import {shoreAt} from '../tiplinks/estate-expansion-coast-v05.mjs';
const cat=await createLabCatalog(now),prior=await createLabCatalog(before);
const open=(n,wind='calm',pinId='centre',stimp=11)=>cat.open({slug:'tiplinks-hole-'+n,teeId:'standard',pinId,wind,stimp});
const aim=(p,t)=>Math.atan2(t.z-p.z,t.x-p.x);
function settle(r){let n=0;while(['air','roll','drop'].includes(r.state.ball.mode)&&n++<21600)r.step();assert.ok(n<21600,'shot settled');return r.state.ball}
function shot(a,club,power,target){const r=createRound(a.course,a.setup);assert.ok(r.hit(club,power,aim(r.state.ball,target),0));settle(r);assert.equal(r.state.penalties,0);return r}
test('1–9 exact, only versions of 10–11 updated without moving tees or pins, new 215 yd par 3',async()=>{
 for(const k of ['packages','artifacts','admitted'])assert.deepEqual(now[k].slice(0,9),before[k].slice(0,9));
 assert.equal(now.packages.length,12);assert.ok(validateTopology(placements,placements.slice(1).map((p,i)=>[placements[i].holeId,p.holeId])));
 const flat=p=>({...p,position:{...p.position,y:0}});
 for(const n of [10,11]){
  const a=await open(n),old=await prior.open({slug:'tiplinks-hole-'+n,teeId:'standard',pinId:'centre'}),m=a.pkg.manifest.holes[0],o=old.pkg.manifest.holes[0];
  assert.deepEqual(m.tees,o.tees);assert.deepEqual(m.pins.map(flat),o.pins.map(flat));assert.equal(m.par,o.par);
  assert.deepEqual(a.geometry.surfaces.fairway,old.geometry.surfaces.fairway);
  assert.deepEqual(a.pkg.manifest.frame,old.pkg.manifest.frame);
  // The existing field's boundary nodes never changed.
  const b=a.geometry.bounds;for(let x=b.minX;x<=b.maxX;x++)for(const z of [b.minZ,b.maxZ])assert.equal(groundAt(a.geometry,x,z),groundAt(old.geometry,x,z));
  for(let z=b.minZ;z<=b.maxZ;z++)for(const x of [b.minX,b.maxX])assert.equal(groundAt(a.geometry,x,z),groundAt(old.geometry,x,z));
 }
 const a=await open(12),p=a.slot.pinPosition,t=a.slot.teePosition;assert.equal(a.slot.par,3);assert.equal(a.pkg.manifest.holes[0].tees[0].yardage,215);
 const tee=hole12.toWorld(t.x,t.z),green=hole12.toWorld(p.x,p.z);assert.deepEqual([tee.x,tee.z],proposed[2].points[0]);assert.ok(Math.hypot(green.x-435,green.z-1580)<.02);
 assert.ok(p.y-t.y>9&&p.y-t.y<14);
 const setup={slug:'tiplinks-hole-11',teeId:'standard',pinId:'centre',wind:'wsw',stimp:12};assert.deepEqual(nextReviewSetup(cat.list,setup,true),{...setup,slug:'tiplinks-hole-12'});assert.equal(nextReviewSetup(cat.list,{...setup,slug:'tiplinks-hole-12'},true),null);
 const estate=await import('../dist/estate-h12/model.mjs');await estate.loadTerrain();assert.equal(estate.routes.filter(r=>r.status==='built').length,12);assert.equal(estate.routes.filter(r=>r.status==='proposed').length,6);
 assert.equal(estate.routes.reduce((s,r)=>s+r.yards,0),6655);assert.equal(estate.routes.reduce((s,r)=>s+r.par,0),72);
 for(let i=9;i<18;i++)assert.deepEqual(estate.routes[i].points,proposed[i-9].points);
});
test('genuine relief, full usable approaches, connected greens and legal pin slopes',async()=>{
 for(const n of [10,11,12]){
  const a=await open(n),g=a.geometry,b=g.bounds;let lo=Infinity,hi=-Infinity,fw=0,green=0;
  for(let x=b.minX;x<=b.maxX;x++)for(let z=b.minZ;z<=b.maxZ;z++){
   const lie=surfaceAt(g,x,z);if(lie==='green'){let h=groundAt(g,x,z);lo=Math.min(lo,h);hi=Math.max(hi,h);green=Math.max(green,slopeAt(g,x,z))}
   if(lie==='fairway'&&g.surfaces.sand.every(r=>edgeDistance([x,z],r)>5))fw=Math.max(fw,slopeAt(g,x,z));
  }
  console.log('H'+n,'green relief',(hi-lo).toFixed(2),'green max grade',green.toFixed(3),'fairway max',fw.toFixed(3));
  assert.ok(hi-lo>.45&&hi-lo<1.25);assert.ok(green<.12);assert.ok(fw<.20);
  for(const p of a.pkg.manifest.holes[0].pins){await open(n,'calm',p.pinId,14);for(const dx of [-1,0,1])for(const dz of [-1,0,1])assert.ok(slopeAt(g,p.position.x+dx,p.position.z+dz)<=.03)}
  for(const [x,z] of g.surfaces.green[0])assert.ok(slopeAt(g,x,z)<.15);
 }
 const a=await open(12),g=a.geometry;
 for(const d of [95,120,145,165,180,190])for(const v of [-6,0,6]){const p=hole12.station(d,v);assert.ok(['fairway','surround','green'].includes(surfaceAt(g,p.x,p.z)));assert.ok(slopeAt(g,p.x,p.z)<.20)}
});
test('normal tee shots and approach/recovery in five wind directions, no overdrive required',async()=>{
 for(const n of [10,11]){
  const m=modules[n-1],a=await open(n),pin=a.slot.pinPosition;
  for(const wind of ['calm','head','tail','cross','wsw']){
   const active=await open(n,wind);
   for(const club of ['Driver','3 Wood','4 Hybrid']){
    const r=shot(active,club,1,m.station(220,2));
    assert.ok(r.state.ball.x<m.length-45);assert.ok(['fairway','rough','sand'].includes(r.getLie().surface));
    if(wind==='calm'&&club==='Driver'){
     assert.equal(r.getLie().surface,'fairway');
     const choices=n===10?[['9 Iron',.8],['9 Iron',.9],['PW',1],['8 Iron',.75]]:[['4 Iron',.9],['4 Iron',1],['4 Hybrid',.85],['5 Iron',1]];
     // Recreate the same drive for every approach option.
     let reached=false;for(const [c,p] of choices){const rr=shot(active,club,1,m.station(220,2));rr.hit(c,p,aim(rr.state.ball,pin),0);settle(rr);if(rr.getLie().surface==='green'){reached=true;break}}
     assert.ok(reached,'H'+n+' normal drive and approach');
    }
   }
  }
 }
 for(const wind of ['calm','head','tail','cross','wsw']){
  const a=await open(12,wind),pin=a.slot.pinPosition;const result=['Driver','3 Wood','4 Hybrid'].map(c=>shot(a,c,1,pin));
  assert.ok(result.some(r=>['green','surround','fairway'].includes(r.getLie().surface)));if(wind==='calm'){assert.equal(result[0].getLie().surface,'green');assert.equal(result[1].getLie().surface,'green')}
  console.log('H12',wind,result.map(r=>r.getLie().surface));
 }
});
test('all eleven directional pots have substantial flagward faces and actual escape shots',async()=>{
 for(const n of [10,11,12]){
 const a=await open(n),g=a.geometry,src=modules[n-1].sources[0],pots=frames(src,g);assert.equal(pots.length,n===12?3:4);
 for(const p of pots){
  const lip=p.frontY-p.centreY,exit=p.backY-p.centreY;console.log('H'+n,'pot',p.i+1,'lip',lip.toFixed(2),'exit',exit.toFixed(2));
  assert.ok(lip>=1.7&&lip-exit>.55);
  let escape=false;for(const heading of [Math.atan2(-p.dir[1],-p.dir[0]),Math.atan2(p.dir[0],-p.dir[1]),Math.atan2(-p.dir[0],p.dir[1])])for(const power of [.35,.5]){
   const r=createRound(a.course,a.setup);r.state.ball=Physics.newBall({x:p.c[0],z:p.c[1]},a.course.ground);r.state.teed=false;assert.equal(r.getLie().surface,'sand');r.hit('SW',power,heading,0);settle(r);if(r.getLie().surface!=='sand'&&!r.state.penalties)escape=true
  }assert.ok(escape,'H'+n+' pot '+p.i+' has a legitimate escape');
 }
 }
});
const norm=p=>{const n=Math.hypot(...p);return p.map(x=>x/n)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function seaInCamera(v,m,p,angle){
 const {eye,target}=shotViewCamera({ball:{...p,y:v.ground(p.x,p.z)},ground:v.ground,heading:angle,putting:false,active:false});const f=norm(target.map((x,i)=>x-eye[i])),r=norm(cross(f,[0,1,0])),up=cross(r,f);let total=0;
 for(let j=0;j<25;j++)for(let i=0;i<17;i++){const sx=(2*(i+.5)/17-1)*.65/1.72,sy=(1-2*(j+.5)/25)/1.72,ds=f.map((x,k)=>x+sx*r[k]+sy*up[k]),t=(-m.spec.transform.translation.y-eye[1])/ds[1];if(ds[1]>=0||t<=0||t>=700)continue;const q=eye.map((x,k)=>x+t*ds[k]),w=m.toWorld(q[0],q[2],q[1]);if(w.x>=shoreAt(w.z)-5||q[0]<v.bounds.minX||q[0]>v.bounds.maxX||q[2]<v.bounds.minZ||q[2]>v.bounds.maxZ)continue;let ok=true;for(let k=1;k<Math.ceil(t/3);k++){let f=k/Math.ceil(t/3),[x,y,z]=eye.map((x,l)=>x+f*t*ds[l]);if(y<v.ground(x,z)-.005){ok=false;break}}if(ok)total++}
 return total/(25*17)*100;
}
test('twelve connected physical fields, continuous boundaries and H12 coastal sightlines',async()=>{
 const a=await open(12),m=hole12,v=clusterView(a,cat),g=a.geometry,b=g.bounds,p=a.slot.pinPosition,t=a.slot.teePosition;
 assert.equal(v.layers.length,12);assert.equal(v.flags.length,11);assert.ok(v.waterLayers.length>0);
 for(let x=b.minX;x<=b.maxX;x+=7)for(const [z,d] of [[b.minZ,-1],[b.maxZ,1]]){assert.ok(Math.abs(v.ground(x,z)-groundAt(g,x,z))<1e-9);assert.ok(Math.abs(v.ground(x,z+d*.01)-v.ground(x,z))<.06)}
 for(let z=b.minZ;z<=b.maxZ;z+=7)for(const [x,d] of [[b.minX,-1],[b.maxX,1]])assert.ok(Math.abs(v.ground(x+d*.01,z)-v.ground(x,z))<.06);
 const mesh=Terrain.sampleTerrain(v.bounds,b,1,v.ground,6,v.detailBounds);assert.ok(mesh.xs.length*mesh.zs.length<=210000);
 const seaAngle=q=>{const w=m.toWorld(q.x,q.z);return aim(q,m.fromWorld({x:shoreAt(w.z)-100,z:w.z,y:0}))};
 const f=seaInCamera(v,m,t,aim(t,p)),side=seaInCamera(v,m,t,seaAngle(t)),green=seaInCamera(v,m,p,seaAngle(p));
 console.log('H12 camera sea pixels approximate % forward',f,'tee seaward',side,'green seaward',green);
 assert.ok(side>0&&green>0);
 const line=Array.from({length:98},(_,k)=>{const f=(k+1)/100,x=t.x+(p.x-t.x)*f,z=t.z+(p.z-t.z)*f,y=t.y+1.8+(p.y+2-t.y-1.8)*f;return y-v.ground(x,z)});
 assert.ok(Math.min(...line)>0,'clear line to flag');
 const path=flyoverPath(a.course,t);for(let j=0;j<=10;j++){const c=flyoverCamera(a.course,path,j/10,.65);assert.ok(c.eye.every(Number.isFinite));assert.ok(c.target.every(Number.isFinite))}
});
