import test from 'node:test';import assert from 'node:assert/strict';
import {compileLabs} from '../construction/compiler.mjs';
import {createLabCatalog,ENGINE,PROVIDER} from '../construction/provider.mjs';
import * as old from '../tiplinks/green-complex.mjs';
import * as integrated from '../tiplinks/landscape-integration-cluster.mjs';
import {frame,influence} from '../tiplinks/landscape-integration.mjs';
import * as two from '../tiplinks/ascent.mjs';
import {groundAt,slopeAt,surfaceAt,edgeDistance} from '../construction/geometry.mjs';
import {Physics,createRound} from '../engine/releases/0.1.0/index.mjs';
import * as C from '../vendor/tipcore-course/course/1.0.0/index.mjs';
const src=integrated.sources[1],before=old.sources[1],f=frame(src),g=integrated.geometryFor(src),baseline=old.geometryFor(before);
const prior=await compileLabs([before],{geometryFor:old.geometryFor}),data=await compileLabs([src],{geometryFor:integrated.geometryFor}),cat=await createLabCatalog(data);
const open=(opts={})=>cat.open({slug:src.slug,teeId:'standard',pinId:'centre',...opts}),dist=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z),heading=(p,q)=>Math.atan2(q.z-p.z,q.x-p.x);
const place=(a,q)=>{const r=createRound(a.course,a.setup);r.state.ball=Physics.newBall(q,a.course.ground);r.state.teed=false;return r};
function settle(r){let n=0;while(['air','roll','drop'].includes(r.state.ball.mode)&&n++<21600)r.step();assert.ok(n<21600);assert.equal(r.state.penalties,0);return r.state.ball}
function pace(m,s){let lo=.025,hi=1;for(let i=0;i<20;i++){const p=(lo+hi)/2;if(Physics.estimatePutt(p,s)<m)lo=p;else hi=p}return (lo+hi)/2}
function strike(a,r,club,power,q,offset=0,kind){assert.ok(r.hit(club,power,heading(r.state.ball,q)+offset,0,kind));return settle(r)}
test('H2 only: versioned package, unchanged tees and pins, hazards, routing, bounds, and all 5 other source identities',async()=>{
 assert.equal(integrated.sources.length,6);for(let i=0;i<6;i++)if(i!==1)assert.equal(integrated.sources[i],old.sources[i]);
 assert.equal(src.geometryRevision,'tiplinks-ascent-g6');assert.equal(src.packageVersion,'1.5.0');
 const a=prior.packages[0].manifest,b=data.packages[0].manifest;for(const k of ['courseId','frame','layouts','conditions','engine','contractVersion','modes','capabilities','access'])assert.deepEqual(b[k],a[k]);
 assert.deepEqual(b.holes[0].tees,a.holes[0].tees);assert.equal(b.holes[0].tees[0].yardage,482);assert.equal(b.holes[0].par,5);
 assert.deepEqual(src.pins,before.pins);for(const k of ['bounds','aimPoints','pinZone','paths','trees','palette','flagColor','waterLevel'])assert.deepEqual(g[k],baseline[k]);
 for(const k of ['tee','fairway','green','sand','water','outOfBounds'])assert.deepEqual(g.surfaces[k],baseline.surfaces[k]);assert.notDeepEqual(g.surfaces.surround,baseline.surfaces.surround);
 assert.deepEqual(integrated.placements,old.placements);await C.assertCompatible(data.packages[0],ENGINE,PROVIDER);
 const invalid=structuredClone(data);invalid.artifacts[0][1]+=' ';await assert.rejects(()=>createLabCatalog(invalid));
});
test('restore actual ridge orientation and a connected falling profile, without isolated mound/green relief targets',()=>{
 const center=groundAt(g,f.p.x,f.p.z),oldCentre=groundAt(baseline,f.p.x,f.p.z);
 const rel=(u,v=0,geom=g,cy=center)=>groundAt(geom,...f.toHole(u,v))-cy;
 const raw=(u,v=0)=>two.rawHeight(...f.toHole(u,v))-two.rawHeight(f.p.x,f.p.z);
 const profile=[-60,-45,-30,-20,-10,0,10,20,30,40];const heights=profile.map(u=>rel(u));
 console.log('H2 final approach/rear metres relative to center',profile.map((u,i)=>[u,+raw(u).toFixed(2),+rel(u,0,baseline,oldCentre).toFixed(2),+heights[i].toFixed(2)]));
 // Monotone broad decline from the higher crest, no artificial upturned
 // rear lip along the central approach, and a distinct crossfall.
 for(let i=1;i<heights.length;i++)assert.ok(heights[i]<=heights[i-1]+.02,'no artificial reversal at '+profile[i]);
 assert.ok(rel(-30)>.4&&rel(20)<-.15);assert.ok(rel(0,-30)-rel(0,30)>2);
 for(let u of [-55,-35,-15,0,15,30])assert.ok(rel(u,-30)>rel(u,30)+.9,'continuous high-side shoulder');
 assert.ok(Math.abs(rel(-60)-raw(-60))<.5&&Math.abs(rel(30)-raw(30))<2.9);
 let changed=0,maxGrade=0,spanLo=Infinity,spanHi=-Infinity;
 for(let n=0;n<g.heightfield.cm.length;n++){const x=g.bounds.minX+n%g.heightfield.nx,z=g.bounds.minZ+Math.floor(n/g.heightfield.nx),[u,v]=f.toLocal(x,z);const d=g.heightfield.cm[n]-baseline.heightfield.cm[n];if(influence(u,v)===0||x===g.bounds.minX||x===g.bounds.maxX||z===g.bounds.minZ||z===g.bounds.maxZ)assert.equal(d,0);
 if(d)changed++;if(surfaceAt(g,x,z)==='green'){const grade=slopeAt(g,x,z),h=groundAt(g,x,z);maxGrade=Math.max(maxGrade,grade);spanLo=Math.min(spanLo,h);spanHi=Math.max(spanHi,h);}}
 assert.ok(changed>0&&maxGrade<.056);for(const p of src.pins){assert.ok(edgeDistance([p.x,p.z],g.surfaces.green[0])>=3);for(let dx of [-1,0,1])for(let dz of [-1,0,1])assert.ok(slopeAt(g,p.x+dx,p.z+dz)<=.03)}
 console.log('Physical green relief',+(spanHi-spanLo).toFixed(2),'m; max grade',+(maxGrade*100).toFixed(2)+'%; modified grid nodes',changed);
 for(let u of [-65,-50,-30,-20]){const [x,z]=f.toHole(u,0),ey=groundAt(g,x,z)+1.65,py=center+.8;let margin=99;for(let t=.05;t<.96;t+=.05)margin=Math.min(margin,ey+(py-ey)*t-groundAt(g,x+(f.p.x-x)*t,z+(f.p.z-z)*t));assert.ok(margin>.3,'pin revealed from actual fairway');}
});
test('real tee-to-green progress, 53-yard approach, existing sand and short-grass recoveries, exact replay',async()=>{
 const a=await open({windModel:'fixed'});for(const [club,target,power] of [['4 Hybrid',two.firstLanding,1],['8 Iron',two.secondLanding,.95],['6 Iron',a.slot.pinPosition,1]]){
 const s=a.session.snapshot(),cmd={holeId:a.slot.holeId,club,power,heading:heading(s.round.ball,target),position:0,releaseTick:s.round.windTick,shotType:''},out=a.session.play(cmd);const r=a.animationRound(s,cmd);settle(r);assert.deepEqual(r.state,out.round);assert.equal(out.round.penalties,0);}
 assert.equal(a.course.surface(a.session.snapshot().round.ball.x,a.session.snapshot().round.ball.z),'green');
 const p=a.slot.pinPosition;
 for(const [u,v] of [[-48,0],[-48,-8],[-48,8]]){const [x,z]=f.toHole(u,v),q={x,z};assert.equal(a.course.surface(x,z),'fairway');let best=Infinity;for(const pow of [.65,.70,.75,.80,.85,.90]){const r=place(a,q),b=strike(a,r,'LW',pow,p);if(r.getLie().surface==='green')best=Math.min(best,dist(b,p));}assert.ok(best<12,'53yd approach '+best);console.log('Approach',u,v,'best green leave',best.toFixed(2),'m');}
 const pot=src.surfaces.sand[1],q={x:pot.reduce((n,p)=>n+p[0],0)/pot.length,z:pot.reduce((n,p)=>n+p[1],0)/pot.length};assert.equal(a.course.surface(q.x,q.z),'sand');let best=Infinity;for(const pow of [.25,.35,.45,.55,.65,.75]){const r=place(a,q),b=strike(a,r,'SW',pow,p);if(r.getLie().surface==='green')best=Math.min(best,dist(b,p));}assert.ok(best<18,'existing green-side pot escape '+best);
 let apron;for(let u=-18;u>-32;u-=.5){const [x,z]=f.toHole(u,4);if(a.course.surface(x,z)==='surround'){apron={x,z};break}}assert.ok(apron);
 const t=place(a,apron);assert.ok(t.texasWedgeReady());strike(a,t,'Putter',.55,p);assert.equal(t.state.history[0].metrics.shotType,'Texas Wedge');const chip=place(a,apron);strike(a,chip,'SW',.3,p,0,'run');assert.equal(chip.state.history[0].metrics.shotType,'Chip & Run');
});
test('all 18 pin/stimp combinations, 72 short putts and 18 adjustable lags on natural crossfall',async()=>{
 let worst=0,lagWorst=0;for(let stimp of [9,10,11,12,13,14])for(let pinId of ['centre','front','rear-right']){
  const a=await open({stimp,pinId}),p=a.slot.pinPosition;
  for(let angle of [0,Math.PI/2,Math.PI,Math.PI*1.5]){const q={x:p.x+1.8*Math.cos(angle),z:p.z+1.8*Math.sin(angle)},r=place(a,q);assert.equal(r.getLie().surface,'green');const b=strike(a,r,'Putter',pace(1.8,r.settings.greenSpeed),p);const d=dist(b,p);assert.ok(d<1.8);worst=Math.max(worst,d);}
  const angle=pinId==='centre'?Math.PI:heading(p,f.p),q={x:p.x+7*Math.cos(angle),z:p.z+7*Math.sin(angle)};assert.equal(a.course.surface(q.x,q.z),'green');let best=Infinity;for(let mult of [1,.85,1.15,.7,1.3,.55,1.45]){if(best<1.6)break;for(let off of [0,.12,-.12,.24,-.24,.4,-.4,.55,-.55]){const r=place(a,q),b=strike(a,r,'Putter',Math.min(1,pace(7,r.settings.greenSpeed)*mult),p,off);best=Math.min(best,dist(b,p));if(best<1.6)break}}assert.ok(best<2.5);lagWorst=Math.max(lagWorst,best);
 }console.log('72 short putts worst leave',worst.toFixed(2),'m; 18 adjusted lags worst',lagWorst.toFixed(2),'m');
});
