import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';import {sampleHeight,SITE,coastX} from '../terrain/model.mjs';
import {shotViewCamera} from '../gameplay/cameras.mjs';import {Physics} from '../engine/releases/0.1.0/index.mjs';
const plan=JSON.parse(readFileSync(new URL('../docs/routing-v03-data.json',import.meta.url))).V03;
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),segments=p=>p.slice(1).map((b,i)=>[p[i],b]);
const length=p=>segments(p).reduce((s,[a,b])=>s+dist(a,b),0);
function pointSegment(p,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz)));return dist(p,[a[0]+t*dx,a[1]+t*dz])}
const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
function segDist(a,b,c,d){
 if(Math.max(Math.min(a[0],b[0]),Math.min(c[0],d[0]))<=Math.min(Math.max(a[0],b[0]),Math.max(c[0],d[0]))&&Math.max(Math.min(a[1],b[1]),Math.min(c[1],d[1]))<=Math.min(Math.max(a[1],b[1]),Math.max(c[1],d[1]))&&cross(a,b,c)*cross(a,b,d)<=0&&cross(c,d,a)*cross(c,d,b)<=0)return 0;
 return Math.min(pointSegment(a,c,d),pointSegment(b,c,d),pointSegment(c,a,b),pointSegment(d,a,b));
}
test('V0.3 proposed routing has 6100 yd, returning nines and dry nonoverlapping 50m study bands',()=>{
 assert.equal(plan.length,18);assert.equal(plan.reduce((a,h)=>a+h.par,0),71);
 const yds=plan.map(h=>Math.round(length(h.coords)/.9144));assert.deepEqual(yds,plan.map(h=>h.yards));assert.equal(yds.reduce((a,b)=>a+b),6100);assert.equal(yds.slice(9).reduce((a,b)=>a+b),3002);
 const shore=Array.from({length:SITE.depth/5+1},(_,i)=>[coastX(i*5),i*5]);let min=Infinity;
 for(let i=0;i<plan.length;i++){const h=plan[i];for(const [a,b] of segments(h.coords)){assert.ok(Math.min(a[0],b[0],SITE.width-a[0],SITE.width-b[0],a[1],b[1],SITE.depth-a[1],SITE.depth-b[1])>25);assert.ok(Math.min(...segments(shore).map(([c,d])=>segDist(a,b,c,d)))>75);for(let j=i+1;j<plan.length;j++)for(const [c,d] of segments(plan[j].coords))min=Math.min(min,segDist(a,b,c,d))}}
 assert.ok(min>=60-1e-8);assert.ok(Math.abs(min-60)<1e-7);
});
function clearance(a,b,offset){
 const ball={x:a[0],z:a[1],y:sampleHeight(...a)+Physics.ballRadius,mode:'rest',time:0};const c=shotViewCamera({ball,ground:sampleHeight,heading:Math.atan2(b[1]-a[1],b[0]-a[0]),putting:false,active:false}),e=c.eye,pt=[b[0],sampleHeight(...b)+offset,b[1]],d=pt.map((x,i)=>x-e[i]),n=Math.ceil(Math.hypot(d[0],d[2])/2.5);let m=Infinity;
 for(let i=1;i<n;i++){const f=i/n;m=Math.min(m,e[1]+d[1]*f-sampleHeight(e[0]+d[0]*f,e[2]+d[2]*f))}return +m.toFixed(3);
}
test('V0.3 numerical shot-camera study matches the current camera math and terrain, preserves known blockers',()=>{
 for(const s of plan){const tee=s.coords[0],green=s.coords.at(-1),f=s.first?.xy,q=s.second?.xy;assert.equal(clearance(tee,f??green,f ? .35 : 2),s.cameraTee.clearance);if(f)assert.equal(clearance(q??f,green,2),s.cameraApproach.clearance);if(q)assert.equal(clearance(f,q,.35),s.cameraSecondLanding.clearance);}
 assert.ok(plan[3].cameraTee.clearance<0);assert.ok(plan[6].cameraApproach.clearance>0&&plan[6].cameraApproach.clearance<.1);
});
test('approved isolated Hole 2 V0.2 amendment is a 482 yd natural sweep, within dry separated routing bands',()=>{
 const a=JSON.parse(readFileSync(new URL('../docs/routing-hole2-v02.json',import.meta.url)));
 assert.equal(a.hole,2);assert.equal(a.par,5);assert.equal(a.yards,482);assert.deepEqual(a.coords[0],plan[1].coords[0]);
 assert.equal(Math.round(length(a.coords)/.9144),482);
 assert.equal(dist(a.coords.at(-1),plan[1].coords.at(-1)),48);
 const headings=segments(a.coords).map(([p,q])=>Math.atan2(q[0]-p[0],p[1]-q[1])*180/Math.PI);
 assert.ok(Math.abs(headings.at(-1)-headings[0])>=30&&Math.abs(headings.at(-1)-headings[0])<=40);
 assert.ok(headings.slice(1).every((h,i)=>Math.abs(h-headings[i])<=22));
 const shore=Array.from({length:SITE.depth/5+1},(_,i)=>[coastX(i*5),i*5]);let min=Infinity;
 for(const [p,q] of segments(a.coords)){
  assert.ok(Math.min(p[0],q[0],SITE.width-p[0],SITE.width-q[0],p[1],q[1],SITE.depth-p[1],SITE.depth-q[1])>25);
  assert.ok(Math.min(...segments(shore).map(([c,d])=>segDist(p,q,c,d)))>75);
  for(const h of plan.filter(h=>h.n!==2))for(const [c,d] of segments(h.coords))min=Math.min(min,segDist(p,q,c,d));
 }
 assert.ok(min>=60,'other corridors separated: '+min);
 assert.equal(plan.reduce((n,h)=>n+(h.n===2?a.yards:h.yards),0),6100);
});
