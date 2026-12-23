import test from 'node:test';
import assert from 'node:assert/strict';
import {clusterData as before} from '../dist/tiplinks/cluster-v35.generated.mjs';
import {clusterData as now} from '../dist/tiplinks/cluster-v36.generated.mjs';
import {createLabCatalog} from '../construction/provider.mjs';
import {clusterView,modules,sources} from '../tiplinks/back-nine-fairway-cluster-v10.mjs';
import {groundAt,slopeAt,surfaceAt,edgeDistance,contains} from '../construction/geometry.mjs';
import {createRound,Physics} from '../engine/releases/0.1.0/index.mjs';
import {nextReviewSetup} from '../lab/review-progression.mjs';
import {flyoverPath,flyoverCamera} from '../gameplay/cameras.mjs';
const a=await createLabCatalog(before),b=await createLabCatalog(now);
const cfg=(n,opts={})=>({slug:'tiplinks-hole-'+n,teeId:'standard',pinId:'centre',wind:'calm',windModel:'fixed',...opts});
const geom=(c,n)=>c.overview(cfg(n).slug);
test('phase A seals nine variants, leaves front nine and approved scorecard, pins, green complexes and hazards unmodified',async()=>{
 for(const k of ['packages','artifacts','admitted']){assert.deepEqual(now[k].slice(0,9),before[k].slice(0,9));assert.equal(now[k].length,18)}
 let pots=0;
 for(let n=10;n<=18;n++){
  const old=geom(a,n),g=geom(b,n),p=before.packages[n-1].manifest,q=now.packages[n-1].manifest;
  for(const k of ['courseId','frame','conditions','engine','contractVersion','modes','capabilities','access'])assert.deepEqual(q[k],p[k]);
  for(const k of ['tees','pins','par','holeId'])assert.deepEqual(q.holes[0][k],p.holes[0][k]);
  for(const k of ['bounds','paths','trees','waterLevel','pinZone','aimPoints','palette','flagColor'])assert.deepEqual(g[k],old[k]);
  for(const k of Object.keys(old.surfaces))if(k!=='fairway')assert.deepEqual(g.surfaces[k],old.surfaces[k]);
  assert.equal(q.packageVersion,sources[n-1].packageVersion);assert.equal(g.geometryRevision,sources[n-1].geometryRevision);assert.notDeepEqual(g.surfaces.fairway,old.surfaces.fairway);pots+=g.surfaces.sand.length;
  const {nx,nz,cm}=g.heightfield,protect=['tee','green','surround','sand','water','outOfBounds'].flatMap(k=>g.surfaces[k]);
  let raised=0,lowered=0,changedShort=0,changedRough=0,max=0,steep=0,short=0,edge=0,add=0,remove=0;
  for(let z=0;z<nz;z++)for(let x=0;x<nx;x++){
   const i=z*nx+x,delta=cm[i]-old.heightfield.cm[i],px=g.bounds.minX+x,pz=g.bounds.minZ+z,point=[px,pz];
   if(x===0||z===0||x===nx-1||z===nz-1)assert.equal(delta,0);
   if(delta){assert.ok(!protect.some(r=>contains(point,r)||edgeDistance(point,r)<2),'protected terrain H'+n+' '+point);}
   if(delta>20)raised++;if(delta<-20)lowered++;
   if(x%2||z%2)continue;
   const lie=surfaceAt(g,px,pz),prior=surfaceAt(old,px,pz);
   if(lie==='rough'&&Math.abs(delta)>40)changedRough++;if(lie==='fairway'&&Math.abs(delta)>40)changedShort++;
   if(lie==='fairway'&&prior==='rough')add++;if(lie==='rough'&&prior==='fairway')remove++;
   if(lie==='fairway'&&g.surfaces.sand.every(r=>edgeDistance(point,r)>5)){let grade=slopeAt(g,px,pz);short++;max=Math.max(max,grade);if(grade>.20)steep++;}
  }
  for(let i=0;i<g.surfaces.fairway[0].length;i++)edge=Math.max(edge,Math.hypot(...g.surfaces.fairway[0][i].map((v,j)=>v-old.surfaces.fairway[0][i][j])));
  console.log('H'+n,{raised,lowered,changedShort,changedRough,add,remove,edge:+edge.toFixed(1),max:+max.toFixed(3),steep:100*steep/short});
  assert.ok(raised>100&&lowered>30&&(n===16?changedShort>=1:changedShort>8)&&changedRough>20&&add>0&&remove>0&&edge>1.5);
  assert.ok(steep/short<.02&&max<.27,'unplayable fairway slope H'+n+' '+max);
  // All putting locations and tee points are exact, including elevation.
  for(const pin of q.holes[0].pins)for(let stimp=9;stimp<=14;stimp++){const active=await b.open(cfg(n,{pinId:pin.pinId,stimp}));assert.equal(active.slot.pinPosition.y,pin.position.y);}
 }
 assert.equal(pots,39);
 assert.equal(b.list.reduce((s,h)=>s+h.tees[0].yardage,0),6710);assert.equal(b.list.reduce((s,h)=>s+h.par,0),72);
});
const heading=(p,q)=>Math.atan2(q.z-p.z,q.x-p.x),remain=(r,p)=>Math.hypot(r.state.ball.x-p.x,r.state.ball.z-p.z)/.9144;
function hit(r,club,power,angle){if(!r.hit(club,power,angle,0))return null;let k=0;while(['air','roll','drop'].includes(r.state.ball.mode)&&k++<21600)r.step();assert.ok(k<21600);return r.getLie().surface}
test('every back-nine hole has viable normal and conservative routes under calm, prevailing and headwind conditions',async()=>{
 let shots=0;
 for(let n=10;n<=18;n++)for(const [wind,precipitation] of [['calm','neutral'],['wsw','dry'],['head','wet']]){
  const m=modules[n-1],active=await b.open(cfg(n,{wind,precipitation})),p=active.slot.pinPosition,par=active.pkg.manifest.holes[0].par;
  const tee=active.slot.teePosition,attack=m.station(par===3?active.pkg.manifest.holes[0].tees[0].yardage:225),goal={x:attack.x,z:attack.z};let routes=0;
  for(const club of par===3?['Driver','3 Wood','4 Hybrid','4 Iron','5 Iron']:['Driver','3 Wood','4 Hybrid']){
   let best=Infinity;
   for(const pow of par===3?[1,.95,.85,.75,.65]:[1,.95,.9])for(const side of [0,-.045,.045,-.085,.085]){
    const r=createRound(active.course,active.setup),lie=hit(r,club,pow,heading(tee,goal)+side);shots++;
    if(!r.state.penalties&&['fairway','green','surround','fringe'].includes(lie)){const left=remain(r,p);best=Math.min(best,left)}
    if(best<(par===3?24:active.pkg.manifest.holes[0].tees[0].yardage-130))break;
   }
   if(best<(par===3?45:active.pkg.manifest.holes[0].tees[0].yardage-125))routes++;
  }
  console.log('routes',n,wind,precipitation,routes);assert.ok(routes>=2,'no safe club choice '+n+' '+wind);
 }
 console.log('tee shot candidates',shots);
});
test('connected scene uses exact revised geometry, unchanged seams, continuous progression and estate routing',async()=>{
 let setup=cfg(1);
 for(let n=1;n<=18;n++){const active=await b.open(setup);assert.equal(active.slot.localNumber,n);const next=nextReviewSetup(b.list,setup,true);if(n===18)assert.equal(next,null);else{assert.equal(next.slug,cfg(n+1).slug);setup=next}}
 for(const n of [1,9,10,12,13,16,18]){
  const active=await b.open(cfg(n)),g=active.geometry,v=clusterView(active,b);assert.equal(v.layers.length,18);assert.equal(v.flags.length,17);
  for(let x=g.bounds.minX;x<=g.bounds.maxX;x+=12)for(const z of [g.bounds.minZ,g.bounds.maxZ]){assert.ok(Math.abs(v.ground(x,z)-groundAt(g,x,z))<1e-8);assert.ok(Math.abs(v.ground(x,z+(z===g.bounds.minZ?-.01:.01))-v.ground(x,z))<.06);}
  const path=flyoverPath(active.course,active.slot.teePosition);for(let i=0;i<=20;i++){const c=flyoverCamera(active.course,path,i/20,.65);assert.ok(c.eye.every(Number.isFinite)&&c.target.every(Number.isFinite));assert.ok(c.eye[1]>v.ground(c.eye[0],c.eye[2]));}
 }
 const estate=await import('../dist/estate-back-nine/model.mjs');await estate.loadTerrain();assert.equal(estate.routes.length,18);assert.equal(estate.routes.reduce((s,r)=>s+r.yards,0),6710);assert.equal(estate.routes.reduce((s,r)=>s+r.par,0),72);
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
