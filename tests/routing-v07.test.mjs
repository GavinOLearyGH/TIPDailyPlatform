import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {proposed as before} from '../tiplinks/routing-v06.mjs';
import {proposed,routeLength,distance} from '../tiplinks/routing-v07.mjs';
import {studies,corridorGap,study,oceanSightline} from '../tiplinks/routing-v07-study.mjs';
import {estateHeight as original,coastX} from '../tiplinks/estate-expansion-v05.mjs';
import {estateHeight,crest,ridgeDelta,protectedDistance} from '../tiplinks/southern-ridge-v07.mjs';
import {modules} from '../tiplinks/return-atlantic-v01.mjs';
const rows=studies();
test('V0.7 keeps every provisional yardage and all H10–12 and H18 route points',()=>{
 assert.deepEqual(proposed.map(r=>r.yards),before.map(r=>r.yards));
 assert.deepEqual(proposed.map(r=>r.par),before.map(r=>r.par));
 assert.equal(proposed.reduce((a,r)=>a+r.yards,3345),6785);
 for(const r of proposed){assert.equal(Math.round(routeLength(r.points)/.9144),r.yards);const p=before.find(q=>q.n===r.n);if(r.n<13||r.n===18)assert.deepEqual(r.points,p.points);else assert.notDeepEqual(r.points,p.points)}
});
test('Southern ridge spans the annotated corridor, with secondary relief and compact smooth support',()=>{
 let previous;
 for(let x=770;x<=1360;x+=10){
  const p=crest(x),h=estateHeight(...p);
  assert.ok(h>=34&&h<=46);assert.ok(ridgeDelta(...p)>8);if(previous!=null)assert.ok(Math.abs(h-previous)<3);previous=h;
 }
 assert.ok(estateHeight(...crest(900))>estateHeight(...crest(900).map((a,i)=>a+(i?130:0)))+10);
 // No outer estate or shoreline changes.
 for(let z=0;z<=1770;z+=10){assert.equal(ridgeDelta(coastX(z),z),0);for(const x of [0,500,1520,1800,2000])assert.equal(estateHeight(x,z),original(x,z))}
 // continuous field; no abrupt jumps in introduced relief at the support edge.
 for(let z=830;z<=1720;z+=10)for(let x=640;x<=1510;x+=10){
  const d=ridgeDelta(x,z);assert.ok(Number.isFinite(d));assert.ok(Math.abs(ridgeDelta(x+.5,z)-d)<.6);assert.ok(Math.abs(ridgeDelta(x,z+.5)-d)<.6);
 }
});
test('No modification inside any playable field or its existing connected-world blend',()=>{
 for(const m of modules){
  const b=m.sources[0].bounds;
  for(let x=b.minX-26;x<=b.maxX+26;x+=5)for(let z=b.minZ-26;z<=b.maxZ+26;z+=5){
   const p=m.toWorld(x,z);if(protectedDistance(p.x,p.z)<=26)assert.equal(ridgeDelta(p.x,p.z),0);
  }
 }
});
test('Remaining corridors stay dry, separated, and screened for native ground playability',()=>{
 for(const s of rows){
  assert.ok(s.shoreClearance>80);assert.ok(s.min>4);assert.ok(s.fieldClearance>20);assert.ok(s.steepPercent<3);
  for(const l of s.landing){assert.ok(l.maxGrade<16);assert.ok(l.height>5)}
 }
 for(let i=0;i<proposed.length;i++)for(let j=i+1;j<proposed.length;j++)assert.ok(corridorGap(proposed[i],proposed[j])>10);
 const h13=rows.find(r=>r.n===13),h16=rows.find(r=>r.n===16);
 assert.equal(h13.landing.length,2);assert.ok(h13.steepPercent<2);assert.ok(h16.steepPercent===0);assert.ok(Math.min(...h16.profile.map(p=>p[1]))<h16.greenElevation-0.5);
 assert.ok(h16.teeElevation-h16.greenElevation>5);assert.ok(oceanSightline(...proposed[1].points.at(-1)).visible);assert.ok(oceanSightline(...proposed[2].points.at(-1)).visible);
 console.table(rows.map(s=>({hole:s.n,yd:s.yards,steep:s.steepPercent.toFixed(1),max:s.maxGrade.toFixed(1),landing:s.landing.map(l=>l.yards+':'+l.maxGrade.toFixed(1)).join(' / ')})));
});
test('preview uses actual ten-hole estate geometry with no additional admissions; all links surveyed',async()=>{
 const old=await import('../dist/estate-h10/model.mjs'),now=await import('../dist/estate-v07/model.mjs');await now.loadTerrain();
 assert.deepEqual(now.routes.slice(0,10),old.routes.slice(0,10));assert.equal(now.routes.length,18);
 assert.equal(now.surface,old.surface);assert.equal(now.SITE,old.SITE);
 assert.equal(now.viewpoints.filter(v=>/^h\d+-tee$/.test(v.id)).length,18);
 assert.equal(now.connections.length,9);assert.ok(now.connections.every(l=>l.minHeight>5&&l.metres<150));
 for(const r of now.routes.slice(0,10))for(const p of [r.tee,r.green])assert.equal(now.elevation(...p),old.elevation(...p));
 assert.ok(now.elevation(...crest(1030))>old.elevation(...crest(1030))+15);
 const {clusterData}=await import('../dist/tiplinks/cluster-v27.generated.mjs');
 assert.equal(clusterData.packages.length,10);assert.equal(clusterData.admitted.length,10);
 const html=await readFile(new URL('../dist/estate-v07/index.html',import.meta.url),'utf8');assert.match(html,/tiplinks-hole10\//);assert.match(html,/no fairways, tees, greens or hazards/i);
 console.table(now.connections.map(l=>({from:l.from,to:l.to,metres:Math.round(l.metres),maxGrade:l.maxGrade.toFixed(1)})));
});
