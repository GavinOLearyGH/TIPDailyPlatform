// Read-only native-terrain screening. No course grading, mowing, or admission.
import {estateHeight,coastX,fieldDistance} from './estate-expansion-v05.mjs';
import {studyRoute,oceanSightline} from './routing-v05-study.mjs';
import {proposed,station,routeLength,distance,pointLineDistance} from './routing-v06.mjs';
export {oceanSightline};
const height=p=>estateHeight(...p);
const grade=([x,z])=>100*Math.hypot(estateHeight(x+2,z)-estateHeight(x-2,z),estateHeight(x,z+2)-estateHeight(x,z-2))/4;
function patch(p,u,radius){
 const grades=[],heights=[];
 for(const a of [-radius,0,radius])for(const b of [-radius,0,radius]){
  const point=[p[0]+u[0]*a-u[1]*b,p[1]+u[1]*a+u[0]*b];
  grades.push(grade(point));heights.push(height(point));
 }
 return {avgGrade:grades.reduce((s,v)=>s+v,0)/grades.length,maxGrade:Math.max(...grades),height:height(p),relief:Math.max(...heights)-Math.min(...heights)};
}
function chooseLanding(r,lo,hi,target){
 const candidates=[];
 for(let y=lo;y<=hi;y+=5){
  const {point,u}=station(r,y),s=patch(point,u,9);
  // Favor safe, usable terrain near the normal carry; do not flatten slopes.
  candidates.push({yards:y,point,...s,score:s.avgGrade+.3*s.maxGrade+.09*Math.abs(y-target)});
 }
 candidates.sort((a,b)=>a.score-b.score);
 const {score,...best}=candidates[0];return best;
}
function reserve(r,kind){
 const candidates=kind==='back'?[25,20,15,10]:r.par===3?[25,20,15]:[40,35,30,25];
 for(const delta of candidates){
  const away=kind==='back'?-delta:delta;
  const {point,u}=station(r,away),s=patch(point,u,5);
  const other=proposed.filter(p=>p.n!==r.n).every(p=>pointLineDistance(point,p)>p.width/2+12);
  if(other&&fieldDistance(...point)>18&&point[0]-coastX(point[1])>50&&s.height>5&&s.maxGrade<18)
   return {point,delta,yards:r.yards+(kind==='back'?delta:-delta),...s};
 }
 return null;
}
export function study(r){
 const terrain=studyRoute(r),total=routeLength(r.points)/.9144;
 const profile=Array.from({length:Math.floor(total/5)+1},(_,i)=>{const y=i*5,p=station(r,y).point;return [y,height(p)]});
 profile.push([total,height(r.points.at(-1))]);
 const landing=r.par===3?[]:[chooseLanding(r,195,240,225),...(r.par===5?[chooseLanding(r,360,420,400)]:[])];
 const {point:tee,u}=station(r,0);
 const green=r.points.at(-1),g=station(r,total);
 return {...terrain,profile,landing,teePatch:patch(tee,u,5),greenPatch:patch(green,g.u,10),backReserve:reserve(r,'back'),forwardReserve:reserve(r,'forward'),oceanVisible:oceanSightline(...green).visible};
}
export const studies=()=>proposed.map(study);
export function connections(built){
 const all=[...built,...proposed.map(r=>({...r,tee:r.points[0],green:r.points.at(-1)}))];
 return all.slice(8).map((r,i)=>{
  const next=i===9?all[0]:all[9+i],a=r.green,b=next.tee;
  const n=Math.max(1,Math.ceil(distance(a,b)/5)),samples=Array.from({length:n+1},(_,j)=>a.map((v,k)=>v+(b[k]-v)*j/n));
  return {from:r.n,to:next.n,points:[a,b],metres:distance(a,b),minHeight:Math.min(...samples.map(height)),maxGrade:Math.max(...samples.map(grade))};
 });
}
