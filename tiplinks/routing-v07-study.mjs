// Sample the revised landscape; all results are planning estimates only.
import {estateHeight as h,coastX,protectedDistance} from './southern-ridge-v07.mjs';
import {proposed,station,routeLength,distance,pointLineDistance} from './routing-v07.mjs';
export const grade=([x,z])=>100*Math.hypot(h(x+2,z)-h(x-2,z),h(x,z+2)-h(x,z-2))/4;
const height=p=>h(...p);
export function oceanSightline(x,z){
 const eye=h(x,z)+1.8,target=coastX(z)-600,len=x-target;
 let obstruction=-Infinity;
 for(let d=4;d<len;d+=4)obstruction=Math.max(obstruction,h(x-d,z)-eye*(1-d/len));
 return {visible:obstruction<=0,obstruction};
}
export function samples(r,spacing=5){
 const ps=[];
 for(let i=1;i<r.points.length;i++){
  const a=r.points[i-1],b=r.points[i],len=distance(a,b),n=Math.ceil(len/spacing);
  for(let j=0;j<=n;j++)for(const c of [-r.width/2,-r.width/4,0,r.width/4,r.width/2]){
   ps.push([a[0]+(b[0]-a[0])*j/n+c*(b[1]-a[1])/len,a[1]+(b[1]-a[1])*j/n-c*(b[0]-a[0])/len]);
  }
 }
 return ps;
}
function patch(p,u,radius){
 const ps=[];
 for(const a of [-radius,0,radius])for(const b of [-radius,0,radius])ps.push([p[0]+u[0]*a-u[1]*b,p[1]+u[1]*a+u[0]*b]);
 const gs=ps.map(grade),hs=ps.map(height);
 return {avgGrade:gs.reduce((s,v)=>s+v,0)/gs.length,maxGrade:Math.max(...gs),height:height(p),relief:Math.max(...hs)-Math.min(...hs)};
}
function chooseLanding(r,lo,hi,target){
 const candidates=[];
 for(let y=lo;y<=hi;y+=5){const {point,u}=station(r,y),s=patch(point,u,9);candidates.push({yards:y,point,...s,score:s.avgGrade+.3*s.maxGrade+.09*Math.abs(y-target)})}
 candidates.sort((a,b)=>a.score-b.score);const {score,...best}=candidates[0];return best;
}
export function study(r){
 const ps=samples(r),hs=ps.map(height),gs=ps.map(grade),total=routeLength(r.points)/.9144;
 const profile=Array.from({length:Math.floor(total/5)+1},(_,i)=>[i*5,height(station(r,i*5).point)]);
 profile.push([total,height(r.points.at(-1))]);
 const t=station(r,0),g=station(r,total);
 const landing=r.par===3?[]:[chooseLanding(r,195,240,225),...(r.par===5?[chooseLanding(r,360,420,400)]:[])];
 return {n:r.n,par:r.par,yards:r.yards,teeElevation:height(t.point),greenElevation:height(g.point),min:Math.min(...hs),max:Math.max(...hs),
  steepPercent:100*gs.filter(v=>v>=20).length/gs.length,maxGrade:Math.max(...gs),
  shoreClearance:Math.min(...ps.map(([x,z])=>x-coastX(z))),fieldClearance:Math.min(...ps.map(p=>protectedDistance(...p))),
  profile,landing,teePatch:patch(t.point,t.u,5),greenPatch:patch(g.point,g.u,10),oceanVisible:oceanSightline(...g.point).visible};
}
export const studies=()=>proposed.slice(1).map(study);
export function connections(built){
 const all=[...built,...proposed.slice(1).map(r=>({...r,tee:r.points[0],green:r.points.at(-1)}))];
 return all.slice(9).map((r,i)=>{
  const next=all[(i+10)%18],a=r.green,b=next.tee,n=Math.max(1,Math.ceil(distance(a,b)/5));
  const ps=Array.from({length:n+1},(_,j)=>a.map((v,k)=>v+(b[k]-v)*j/n));
  return {from:r.n,to:next.n,points:[a,b],metres:distance(a,b),minHeight:Math.min(...ps.map(height)),maxGrade:Math.max(...ps.map(grade))};
 });
}
export function corridorGap(a,b){
 const axis=r=>r.points.slice(1).flatMap((p,i)=>{const q=r.points[i],n=Math.ceil(distance(p,q)/3);return Array.from({length:n+1},(_,j)=>q.map((v,k)=>v+(p[k]-v)*j/n))});
 return Math.min(...axis(a).map(p=>pointLineDistance(p,b)),...axis(b).map(p=>pointLineDistance(p,a)))-(a.width+b.width)/2;
}
