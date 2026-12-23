import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {clusterData as before} from '../dist/tiplinks/cluster-v37.generated.mjs';
import {clusterData as now} from '../dist/tiplinks/cluster-v38.generated.mjs';
import {createLabCatalog} from '../construction/provider.mjs';
import {clusterView,modules,sources} from '../tiplinks/back-nine-bunker-cluster-v10.mjs';
import {groundAt,contains,edgeDistance,slopeAt,surfaceAt} from '../construction/geometry.mjs';
import {frames,authorBackNineBunkers} from '../tiplinks/back-nine-bunker-v10.mjs';
import {createRound,Physics} from '../engine/releases/0.1.0/index.mjs';
import {nextReviewSetup} from '../lab/review-progression.mjs';
import {flyoverPath,flyoverCamera} from '../gameplay/cameras.mjs';
const a=await createLabCatalog(before),b=await createLabCatalog(now);
const cfg=(n,opts={})=>({slug:'tiplinks-hole-'+n,teeId:'standard',pinId:'centre',wind:'calm',windModel:'fixed',...opts});
const geom=(c,n)=>c.overview(cfg(n).slug),gap=(q,r)=>contains(q,r)?0:edgeDistance(q,r);
test('Phase C changes only bunker-local geometry, with front nine, routing, yardages and unsanded approved short grass sealed',async()=>{
 for(const k of ['packages','artifacts','admitted']){assert.deepEqual(now[k].slice(0,9),before[k].slice(0,9));assert.equal(now[k].length,18)}
 const authored=authorBackNineBunkers(before);let pots=0;
 for(let n=10;n<=18;n++){
  const old=geom(a,n),g=geom(b,n),p=before.packages[n-1].manifest,q=now.packages[n-1].manifest;
  for(const k of ['courseId','frame','conditions','engine','contractVersion','modes','capabilities','access'])assert.deepEqual(q[k],p[k]);
  for(const k of ['tees','pins','par','holeId','layoutRevision'])assert.deepEqual(q.holes[0][k],p.holes[0][k]);
  for(const k of ['bounds','paths','trees','waterLevel','pinZone','aimPoints','palette','flagColor'])assert.deepEqual(g[k],old[k]);
  for(const k of Object.keys(old.surfaces))if(k!=='sand')assert.deepEqual(g.surfaces[k],old.surfaces[k]);
  assert.deepEqual(g.surfaces.sand.slice(0,old.surfaces.sand.length),old.surfaces.sand);
  assert.equal(g.surfaces.sand.length-old.surfaces.sand.length,[1,1,0,1,2,1,0,0,0][n-10]);pots+=g.surfaces.sand.length;
  assert.equal(JSON.stringify(g.heightfield),JSON.stringify(authored.geometryFor(authored.sources[n-10]).heightfield));
  const {nx,nz,cm}=g.heightfield;let changed=0,short=0,maxGrade=0;
  for(let z=0;z<nz;z++)for(let x=0;x<nx;x++){
   const i=z*nx+x,d=cm[i]-old.heightfield.cm[i],point=[g.bounds.minX+x,g.bounds.minZ+z];
   if(!d)continue;changed++;
   assert.ok(x>1&&z>1&&x<nx-2&&z<nz-2,'boundary anchor H'+n);
   assert.ok(g.surfaces.sand.some(r=>gap(point,r)<5.5),'non-local change H'+n);
   assert.ok([...g.surfaces.green,...g.surfaces.tee,...g.surfaces.outOfBounds,...g.surfaces.water].every(r=>gap(point,r)>1.6),'protected anchor H'+n);
   if(!g.surfaces.sand.some(r=>contains(point,r)))assert.ok([...g.surfaces.fairway,...g.surfaces.surround].every(r=>!contains(point,r)),'approved short grass H'+n);else short++;
   assert.ok(cm[i]/100+modules[n-1].spec.transform.translation.y>=1.9,'dry bunker H'+n);
  }
  assert.ok(changed>100&&short>0);console.log('H'+n,'bunkers',g.surfaces.sand.length,'changed nodes',changed,'sand nodes',short);
 }
 assert.equal(pots,45);assert.equal(b.list.reduce((s,h)=>s+h.tees[0].yardage,0),6710);assert.equal(b.list.reduce((s,h)=>s+h.par,0),72);
});
function settle(r){let steps=0;while(['air','roll','drop'].includes(r.state.ball.mode)&&steps++<21600)r.step();assert.ok(steps<21600,'shot settles');return r.state.ball}
function place(a,q){const r=createRound(a.course,a.setup);r.state.ball=Physics.newBall(q,a.course.ground);r.state.teed=false;return r}
const heading=(p,q)=>Math.atan2(q.z-p.z,q.x-p.x),remain=(r,p)=>Math.hypot(r.state.ball.x-p.x,r.state.ball.z-p.z)/.9144;
function hit(r,club,power,angle){if(!r.hit(club,power,angle,0))return null;let k=0;while(['air','roll','drop'].includes(r.state.ball.mode)&&k++<21600)r.step();assert.ok(k<21600);return r.getLie().surface}
test('connected scene uses exact revised geometry, unchanged seams, continuous progression and estate routing',async()=>{
 let setup=cfg(1);
 for(let n=1;n<=18;n++){const active=await b.open(setup);assert.equal(active.slot.localNumber,n);const next=nextReviewSetup(b.list,setup,true);if(n===18)assert.equal(next,null);else{assert.equal(next.slug,cfg(n+1).slug);setup=next}}
 for(const n of [1,9,10,12,13,16,18]){
  const active=await b.open(cfg(n)),g=active.geometry,v=clusterView(active,b);assert.equal(v.layers.length,18);assert.equal(v.flags.length,17);
  for(let x=g.bounds.minX;x<=g.bounds.maxX;x+=12)for(const z of [g.bounds.minZ,g.bounds.maxZ]){assert.ok(Math.abs(v.ground(x,z)-groundAt(g,x,z))<1e-8);assert.ok(Math.abs(v.ground(x,z+(z===g.bounds.minZ?-.01:.01))-v.ground(x,z))<.06);}
  const path=flyoverPath(active.course,active.slot.teePosition);for(let i=0;i<=20;i++){const c=flyoverCamera(active.course,path,i/20,.65);assert.ok(c.eye.every(Number.isFinite)&&c.target.every(Number.isFinite));assert.ok(c.eye[1]>v.ground(c.eye[0],c.eye[2]));}
 }
 const estate=await import('../dist/estate-back-nine-bunkers/model.mjs');await estate.loadTerrain();assert.equal(estate.routes.length,18);assert.equal(estate.routes.reduce((s,r)=>s+r.yards,0),6710);assert.equal(estate.routes.reduce((s,r)=>s+r.par,0),72);
});
test('browser controller and estate import the exact admitted V38 geometry, not an earlier package',async()=>{
 for(const f of ['lab/main-tiplinks-back-nine-bunkers.mjs','estate-back-nine-bunkers/model.mjs']){const s=await readFile(new URL('../dist/'+f,import.meta.url),'utf8');assert.match(s,/cluster-v38\.generated\.mjs/);assert.match(s,/back-nine-bunker-cluster-v10\.mjs/);}
 for(let i=0;i<18;i++){assert.equal(sources[i].packageVersion,now.packages[i].manifest.packageVersion);assert.equal(sources[i].geometryRevision,now.packages[i].manifest.holes[0].geometryRevision);}
});
test('45 physical directional bunker faces, usable lower exits, existing outlines and genuine SW escapes',async()=>{
 let count=0;
 for(let i=9;i<18;i++){
  const a=await b.open(cfg(i+1)),g=a.geometry;
  for(const p of frames(sources[i],g)){
   const exit=p.exits[0],front=p.frontY-p.centreY,low=exit.y-p.centreY;
   assert.ok(front>=1.4&&front<=2.5,'green-facing physical lip H'+(i+1)+'/'+(p.i+1));
   assert.ok(front-low>=.48,'lower escape direction H'+(i+1)+'/'+(p.i+1));
   const q={x:p.c[0],z:p.c[1]},target={x:exit.q[0],z:exit.q[1]};
   assert.equal(a.course.surface(q.x,q.z),'sand');
   let success=false;
   for(const pow of [.35,.45,.55,.7,.85,1]){
    const r=place(a,q);assert.equal(r.getLie().surface,'sand');assert.ok(r.hit('SW',pow,heading(q,target),0));settle(r);
    if(r.state.penalties===0&&r.getLie().surface!=='sand'){success=true;break}
   }
   assert.ok(success,'escape H'+(i+1)+'/'+(p.i+1));
   // Deliberately start close to the flag-facing lip: the ordinary
   // unchanged engine restricts low-loft advancement, but a sideways
   // or backward lofted recovery is possible.
   const near={x:p.front[0]-2*p.dir[0],z:p.front[1]-2*p.dir[1]};
   assert.equal(a.course.surface(near.x,near.z),'sand');
   let escaped=false;
   escape: for(const h of [Math.atan2(-p.dir[1],-p.dir[0]),Math.atan2(p.dir[0],-p.dir[1]),Math.atan2(-p.dir[0],p.dir[1])])for(const pow of [.35,.55,.75,1]){
    const r=place(a,near);assert.ok(r.hit('SW',pow,h,0));settle(r);
    if(!r.state.penalties&&r.getLie().surface!=='sand'){escaped=true;break escape}
   }
   assert.ok(escaped,'safe recovery from near lip');
   const driver=place(a,near);assert.ok(driver.hit('Driver',1,Math.atan2(p.dir[1],p.dir[0]),0));settle(driver);
   assert.ok(driver.getLie().surface==='sand'||Math.hypot(driver.state.ball.x-near.x,driver.state.ball.z-near.z)<20,'driver cannot simply blast through the lip');
   // Sample the central metre of the floor (the smallest old footprints
   // cannot hold a wide flat plateau on a 1m lattice).
   const hs=[groundAt(g,...p.c),...[-.5,.5].flatMap(dx=>[-.5,.5].map(dz=>groundAt(g,p.c[0]+dx,p.c[1]+dz)))];
   assert.ok(Math.max(...hs)-Math.min(...hs)<=.55,'near-flat central floor');
   console.log('H'+(i+1)+' bunker '+(p.i+1)+' front/low exit m',front.toFixed(2),low.toFixed(2));count++;
  }
 }
 assert.equal(count,45);
});
test('actual engine completes all nine in calm conditions, including lay-ups and putts',async()=>{
 let count=0,probes=0;
 for(let n=10;n<=18;n++){
  const active=await b.open(cfg(n)),m=modules[n-1],p=active.slot.pinPosition,par=active.pkg.manifest.holes[0].par;
  let r=createRound(active.course,active.setup);
  for(let stroke=0;stroke<par+4&&!r.state.complete;stroke++){
   const ball=r.state.ball,dist=remain(r,p),lie=r.getLie().surface,putting=lie==='green',candidates=[];let aim=heading(ball,p);
   if(stroke===0&&par!==3){const t=m.station(225);aim=heading(ball,t)}
   if(putting){
    let lo=.025,hi=1;for(let i=0;i<24;i++){const q=(lo+hi)/2;if(Physics.estimatePutt(q,r.settings.greenSpeed)<dist*.9144)lo=q;else hi=q}
    for(const factor of [1,.85,1.15,.7,1.3,.55,1.45])for(const off of [0,.08,-.08,.18,-.18,.32,-.32,.5,-.5])candidates.push(['Putter',Math.min(1,(lo+hi)/2*factor),aim+off]);
   }else{
    const stock=[['Driver',230],['3 Wood',210],['4 Hybrid',190],['4 Iron',174],['5 Iron',160],['6 Iron',146],['7 Iron',132],['8 Iron',120],['9 Iron',108],['PW',96],['GW',82],['SW',72],['LW',64]];
    const need=stroke===0&&par!==3?230:dist;
    for(const [club,y] of stock.filter(([club,y])=>lie!=='sand'||club==='SW').sort((a,b)=>Math.abs(a[1]-need)-Math.abs(b[1]-need)).slice(0,5)){
     const ratio= Math.min(1,Math.max(.08,need/y));for(const power of [...new Set([ratio,Math.min(1,ratio+.08),Math.max(.06,ratio-.08),1,Math.max(.06,ratio-.16)])])for(const off of [0,.045,-.045,.09,-.09])candidates.push([club,power,aim+off]);
    }
   }
   const state=structuredClone(r.state);let best=null;
   for(const [club,power,angle] of candidates){const q=createRound(active.course,active.setup);Object.assign(q.state,structuredClone(state));const next=hit(q,club,power,angle);probes++;
    if(!next||q.state.penalties>state.penalties)continue;
    const left=remain(q,p),score=q.state.complete?-1000:left+({green:0,fairway:2,surround:4,fringe:4,rough:13,sand:22}[next]??100);
    if(!best||score<best.score)best={q,score,club,power};if(q.state.complete||(!putting&&next==='green'&&left<3))break;
   }
   assert.ok(best,'no route H'+n);r=best.q;
  }
  console.log('H'+n,'round',r.state.strokes,'penalties',r.state.penalties,'complete',r.state.complete);assert.ok(r.state.complete,'failed to hole out H'+n);assert.equal(r.state.penalties,0);count++;
 }
 assert.equal(count,9);console.log('bounded round candidates',probes);
});
