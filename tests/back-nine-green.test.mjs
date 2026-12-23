import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {clusterData as before} from '../dist/tiplinks/cluster-v36.generated.mjs';
import {clusterData as now} from '../dist/tiplinks/cluster-v37.generated.mjs';
import {createLabCatalog} from '../construction/provider.mjs';
import {clusterView,modules,sources} from '../tiplinks/back-nine-green-cluster-v10.mjs';
import {groundAt,contains,edgeDistance,slopeAt,surfaceAt} from '../construction/geometry.mjs';
import {createRound,Physics} from '../engine/releases/0.1.0/index.mjs';
import {nextReviewSetup} from '../lab/review-progression.mjs';
import {flyoverPath,flyoverCamera} from '../gameplay/cameras.mjs';
const a=await createLabCatalog(before),b=await createLabCatalog(now);
const cfg=(n,opts={})=>({slug:'tiplinks-hole-'+n,teeId:'standard',pinId:'centre',wind:'calm',windModel:'fixed',...opts});
const geom=(c,n)=>c.overview(cfg(n).slug),gap=(q,r)=>contains(q,r)?0:edgeDistance(q,r);
test('phase B seals all nine green complexes and leaves the front nine, scorecard, fairway architecture and bunker faces intact',async()=>{
 for(const k of ['packages','artifacts','admitted']){assert.deepEqual(now[k].slice(0,9),before[k].slice(0,9));assert.equal(now[k].length,18)}
 let pots=0;
 for(let n=10;n<=18;n++){
  const old=geom(a,n),g=geom(b,n),p=before.packages[n-1].manifest,q=now.packages[n-1].manifest;
  for(const k of ['courseId','frame','conditions','engine','contractVersion','modes','capabilities','access'])assert.deepEqual(q[k],p[k]);
  for(const k of ['tees','pins','par','holeId','layoutRevision'])assert.deepEqual(q.holes[0][k],p.holes[0][k]);
  for(const k of ['bounds','paths','trees','waterLevel','pinZone','aimPoints','palette','flagColor'])assert.deepEqual(g[k],old[k]);
  for(const k of Object.keys(old.surfaces))if(k!=='green')assert.deepEqual(g.surfaces[k],old.surfaces[k]);
  assert.equal(q.packageVersion,sources[n-1].packageVersion);assert.equal(g.geometryRevision,sources[n-1].geometryRevision);
  assert.notDeepEqual(g.surfaces.green,old.surfaces.green);pots+=g.surfaces.sand.length;
  const {nx,nz,cm}=g.heightfield,r=g.surfaces.green[0],prior=old.surfaces.green[0],outer=old.surfaces.surround[0],c=q.holes[0].pins.find(p=>p.pinId==='centre').position;
  assert.ok(r.every(p=>contains(p,outer)));
  let changedGreen=0,apron=0,rough=0,raised=0,lowered=0,maxDelta=0,steep=0,maxGrade=0,total=0,maxBend=0,oldBend=0,newHard=0,oldHard=0;
  const ys=[],oldYs=[];
  for(let z=1;z<nz-1;z++)for(let x=1;x<nx-1;x++){
   const i=z*nx+x,d=cm[i]-old.heightfield.cm[i],px=g.bounds.minX+x,pz=g.bounds.minZ+z,point=[px,pz];
   if(d!==0){
    assert.ok(Math.hypot(px-c.x,pz-c.z)<62,'outside local complex H'+n);
    assert.ok(!old.surfaces.sand.some(r=>gap(point,r)<=3),'bunker face changed H'+n);
    if(contains(point,old.surfaces.fairway[0])&&!contains(point,outer))assert.fail('Phase A fairway proper changed H'+n);
    assert.ok(q.holes[0].pins.every(p=>Math.hypot(px-p.position.x,pz-p.position.z)>3.1));
    if(d>15)raised++;if(d< -15)lowered++;maxDelta=Math.max(maxDelta,Math.abs(d));
    if(Math.abs(d)>10){const lie=surfaceAt(g,px,pz);if(lie==='green')changedGreen++;if(lie==='surround')apron++;if(lie==='rough')rough++;}
   }
   if(contains(point,r)){const grade=slopeAt(g,px,pz);total++;if(grade>.1)steep++;maxGrade=Math.max(maxGrade,grade);ys.push(cm[i]);}
   if(contains(point,prior))oldYs.push(old.heightfield.cm[i]);
   if(edgeDistance(point,r)<2&&!g.surfaces.sand.some(r=>gap(point,r)<3)){
    const bend=h=>Math.max(...[1,nx].map(o=>Math.abs(h[i+o]-2*h[i]+h[i-o]))),v=bend(cm),u=bend(old.heightfield.cm);
    maxBend=Math.max(maxBend,v);oldBend=Math.max(oldBend,u);if(v>12)newHard++;if(u>12)oldHard++;
   }
  }
  for(let x=0;x<nx;x++)for(const z of [0,nz-1])assert.equal(cm[z*nx+x],old.heightfield.cm[z*nx+x]);
  for(let z=0;z<nz;z++)for(const x of [0,nx-1])assert.equal(cm[z*nx+x],old.heightfield.cm[z*nx+x]);
  const relief=Math.max(...ys)-Math.min(...ys),oldRelief=Math.max(...oldYs)-Math.min(...oldYs),outline=Math.max(...r.map((p,i)=>Math.hypot(p[0]-prior[i][0],p[1]-prior[i][1])));
  console.log('H'+n,{changedGreen,apron,rough,raised,lowered,maxDelta,relief,oldRelief,outline:+outline.toFixed(2),maxGrade:+maxGrade.toFixed(3),over10pct:+(100*steep/total).toFixed(1),maxBend,oldBend,newHard,oldHard});
  assert.ok(changedGreen>=20&&apron>100&&rough>150&&raised>50&&lowered>50&&maxDelta>=80&&outline>2,'insufficient architectural character H'+n);
  assert.ok(relief>=oldRelief+10,'green relief flattened H'+n);
  assert.ok(maxGrade<.15&&steep/total<.09,'unplayable green field H'+n);
  assert.ok(maxBend<=Math.max(oldBend+3,12)&&newHard<=oldHard+5,'new mowing-edge seam H'+n);
  for(const pin of q.holes[0].pins)for(let stimp=9;stimp<=14;stimp++){const active=await b.open(cfg(n,{pinId:pin.pinId,stimp}));assert.equal(active.slot.pinPosition.y,pin.position.y);}
 }
 assert.equal(pots,39);assert.equal(b.list.reduce((s,h)=>s+h.tees[0].yardage,0),6710);assert.equal(b.list.reduce((s,h)=>s+h.par,0),72);
});
const heading=(p,q)=>Math.atan2(q.z-p.z,q.x-p.x),remain=(r,p)=>Math.hypot(r.state.ball.x-p.x,r.state.ball.z-p.z)/.9144;
function hit(r,club,power,angle){if(!r.hit(club,power,angle,0))return null;let k=0;while(['air','roll','drop'].includes(r.state.ball.mode)&&k++<21600)r.step();assert.ok(k<21600);return r.getLie().surface}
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
test('connected scene uses exact revised geometry, unchanged seams, continuous progression and estate routing',async()=>{
 let setup=cfg(1);
 for(let n=1;n<=18;n++){const active=await b.open(setup);assert.equal(active.slot.localNumber,n);const next=nextReviewSetup(b.list,setup,true);if(n===18)assert.equal(next,null);else{assert.equal(next.slug,cfg(n+1).slug);setup=next}}
 for(const n of [1,9,10,12,13,16,18]){
  const active=await b.open(cfg(n)),g=active.geometry,v=clusterView(active,b);assert.equal(v.layers.length,18);assert.equal(v.flags.length,17);
  for(let x=g.bounds.minX;x<=g.bounds.maxX;x+=12)for(const z of [g.bounds.minZ,g.bounds.maxZ]){assert.ok(Math.abs(v.ground(x,z)-groundAt(g,x,z))<1e-8);assert.ok(Math.abs(v.ground(x,z+(z===g.bounds.minZ?-.01:.01))-v.ground(x,z))<.06);}
  const path=flyoverPath(active.course,active.slot.teePosition);for(let i=0;i<=20;i++){const c=flyoverCamera(active.course,path,i/20,.65);assert.ok(c.eye.every(Number.isFinite)&&c.target.every(Number.isFinite));assert.ok(c.eye[1]>v.ground(c.eye[0],c.eye[2]));}
 }
 const estate=await import('../dist/estate-back-nine-greens/model.mjs');await estate.loadTerrain();assert.equal(estate.routes.length,18);assert.equal(estate.routes.reduce((s,r)=>s+r.yards,0),6710);assert.equal(estate.routes.reduce((s,r)=>s+r.par,0),72);
});
test('browser controller and estate import the exact admitted V37 geometry, not an earlier package',async()=>{
 for(const f of ['lab/main-tiplinks-back-nine-greens.mjs','estate-back-nine-greens/model.mjs']){const s=await readFile(new URL('../dist/'+f,import.meta.url),'utf8');assert.match(s,/cluster-v37\.generated\.mjs/);assert.match(s,/back-nine-green-cluster-v10\.mjs/);}
 for(let i=0;i<18;i++){assert.equal(sources[i].packageVersion,now.packages[i].manifest.packageVersion);assert.equal(sources[i].geometryRevision,now.packages[i].manifest.holes[0].geometryRevision);}
});
test('all 27 pin locations can be putted from opposite directions at slow, medium and fast green speeds',async()=>{
 let shots=0;
 for(let n=10;n<=18;n++)for(const pin of ['centre','front','rear-right'])for(const stimp of [9,11,14]){
  const active=await b.open(cfg(n,{pinId:pin,stimp})),p=active.slot.pinPosition,g=active.geometry;
  for(const side of [1,-1]){
   const start={x:p.x,z:p.z+side*4};if(surfaceAt(g,start.x,start.z)!=='green')start.z=p.z, start.x=p.x+side*4;
   assert.equal(surfaceAt(g,start.x,start.z),'green');
   let min=Infinity,done=false;const length=Math.hypot(start.x-p.x,start.z-p.z);
   const greenSpeed=createRound(active.course,active.setup).settings.greenSpeed;let lo=.025,hi=1;for(let i=0;i<22;i++){const q=(lo+hi)/2;if(Physics.estimatePutt(q,greenSpeed)<length)lo=q;else hi=q}
   for(const factor of [1,.9,1.1,.8,1.2,.7,1.3,1.45]){for(const off of [0,.06,-.06,.12,-.12,.2,-.2,.3,-.3]){
    const r=createRound(active.course,active.setup);r.state.ball=Physics.newBall(start,active.course.ground);r.state.teed=false;const lie=hit(r,'Putter',Math.min(1,(lo+hi)/2*factor),heading(start,p)+off);if(!lie)continue;
    shots++;min=Math.min(min,remain(r,p));if(r.state.complete||min<.75){done=true;break}
   }if(done)break}
   assert.ok(done,'could not reach makeable second-putt distance H'+n+' '+pin+' '+stimp+' '+side+' best='+min);
  }
 }
 console.log('putt candidates',shots);
});
