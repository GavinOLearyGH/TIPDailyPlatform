import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {proposed as previous} from '../tiplinks/routing-v05.mjs';
import {proposed,distance,station,pointLineDistance,routeLength} from '../tiplinks/routing-v06.mjs';
import {studies,connections,oceanSightline} from '../tiplinks/routing-v06-study.mjs';
import {estateHeight,fieldDistance,coastX} from '../tiplinks/estate-expansion-v05.mjs';
const stats=studies();
const targets=[350,415,345,525,495,370,155,375,410];
const sample=r=>r.points.slice(1).flatMap((b,i)=>{const a=r.points[i],n=Math.ceil(distance(a,b)/2);return Array.from({length:n+1},(_,j)=>a.map((v,k)=>v+(b[k]-v)*j/n))});
test('approved standard yardages measured along V0.6 centrelines; 3,440 in, 6,785 total',()=>{
 assert.deepEqual(proposed.map(r=>r.yards),targets);assert.deepEqual(proposed.map(r=>r.par),[4,4,4,5,5,4,3,4,4]);
 assert.equal(proposed.reduce((sum,r)=>sum+r.yards,3345),6785);
 for(const r of proposed)assert.equal(Math.round(routeLength(r.points)/.9144),r.yards);
 assert.deepEqual(proposed[2].points.at(-1),previous[2].points.at(-1));
 assert.ok(proposed[3].points[0][1]>1550);assert.ok(oceanSightline(...proposed[2].points.at(-1)).visible);assert.ok(oceanSightline(...proposed[1].points.at(-1)).visible);
});
test('all nine proposed study bands stay dry, away from built fields and clear of one another',()=>{
 for(const r of stats){assert.ok(r.min>5);assert.ok(r.shoreClearance>80);assert.ok(r.fieldClearance>20);assert.ok(r.steepPercent<3)}
 for(let i=0;i<proposed.length;i++)for(let j=i+1;j<proposed.length;j++){
  const a=proposed[i],b=proposed[j];let margin=Infinity;
  for(const p of sample(a))margin=Math.min(margin,pointLineDistance(p,b));
  for(const p of sample(b))margin=Math.min(margin,pointLineDistance(p,a));
  assert.ok(margin>(a.width+b.width)/2+10,'study bands '+a.n+'/'+b.n);
 }
 assert.ok(stats[3].steepPercent<3);assert.ok(stats[3].maxGrade<25);
});
test('landing sites, measured natural profiles and candidate tee reserves are coherent and screened',()=>{
 for(const [i,r] of stats.entries()){
  const route=proposed[i];assert.equal(r.profile[0][0],0);assert.ok(Math.abs(r.profile.at(-1)[0]-route.yards)<.5);assert.ok(Math.abs(r.profile.at(-1)[1]-r.greenElevation)<1e-8);
  assert.equal(r.landing.length,route.par===3?0:route.par===5?2:1);
  for(const l of r.landing){assert.ok(l.maxGrade<16);assert.ok(l.height>5);assert.deepEqual(l.point,station(route,l.yards).point);assert.ok(l.yards>=195&&l.yards<=420)}
  for(const [kind,q] of [['back',r.backReserve],['forward',r.forwardReserve]]){
   assert.ok(q,'reserve for H'+route.n);assert.equal(q.yards,route.yards+(kind==='back'?q.delta:-q.delta));
   assert.ok(q.height>5);assert.ok(fieldDistance(...q.point)>18);assert.ok(q.point[0]-coastX(q.point[1])>50);
   assert.ok(proposed.filter(p=>p.n!==route.n).every(p=>pointLineDistance(q.point,p)>p.width/2+12));assert.ok(q.maxGrade<18);
  }
 }
});
test('V0.6 shares exact V0.5 front-nine terrain, route geometry, flags and sealed admission',async()=>{
 const old=await import('../dist/estate-v05/model.mjs'),now=await import('../dist/estate-v06/model.mjs');
 await now.loadTerrain(); // wrapper loads V0.5; no alternative playing package
 assert.deepEqual(now.routes.slice(0,9),old.routes.slice(0,9));assert.deepEqual(now.routes.slice(9).map(r=>r.yards),targets);
 assert.equal(now.elevation,old.elevation);assert.equal(now.groundColor,old.groundColor);assert.equal(now.surface,old.surface);
 assert.equal(now.SITE.depth,1770);assert.equal(now.viewpoints.filter(v=>/^h(\d+)-tee$/.test(v.id)).length,18);
 const links=now.connections,prior=old.routes.slice(8).map((r,i)=>{const next=i===9?old.routes[0]:old.routes[i+9];return distance(r.green,next.tee)});
 assert.equal(links.length,10);assert.ok(links.every(l=>l.minHeight>5));
 assert.ok(links.reduce((s,l)=>s+l.metres,0)<prior.reduce((s,l)=>s+l,0)-150);
 for(const source of [10,12,13])assert.ok(links.find(l=>l.from===source).metres<prior[source-9]);
 const {clusterData}=await import('../dist/tiplinks/cluster-v24-1.generated.mjs');assert.equal(clusterData.packages.length,9);
 const html=await readFile(new URL('../dist/estate-v06/index.html',import.meta.url),'utf8');assert.match(html,/tiplinks-estate-v05\//);assert.match(html,/no fairways, tees, greens or hazards have been constructed/);
 console.table(links.map(l=>({from:l.from,to:l.to,previous:Math.round(prior[l.from-9]),now:Math.round(l.metres)})));
 console.log('Direct connection metres: V0.5',Math.round(prior.reduce((s,l)=>s+l,0)),'V0.6',Math.round(links.reduce((s,l)=>s+l.metres,0)));
});
