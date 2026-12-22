// Study measurements, not claims of playable golf. Shared by plan and tests.
import {proposed} from './routing-v05.mjs';
import {estateHeight,coastX,fieldDistance} from './estate-expansion-v05.mjs';
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const gradient=(x,z)=>Math.hypot(estateHeight(x+2,z)-estateHeight(x-2,z),estateHeight(x,z+2)-estateHeight(x,z-2))/4;
export function studyRoute(r){
 let min=Infinity,max=-Infinity,shore=Infinity,field=Infinity,maxGrade=0,steep=0,n=0;
 for(let i=1;i<r.points.length;i++){
  const a=r.points[i-1],b=r.points[i],len=distance(a,b),steps=Math.ceil(len/5);
  for(let j=0;j<=steps;j++)for(const cross of [-r.width/2,-r.width/4,0,r.width/4,r.width/2]){
   const t=j/steps,x=a[0]+t*(b[0]-a[0])+cross*(b[1]-a[1])/len,z=a[1]+t*(b[1]-a[1])-cross*(b[0]-a[0])/len;
   const y=estateHeight(x,z),grade=gradient(x,z);min=Math.min(min,y);max=Math.max(max,y);
   shore=Math.min(shore,x-coastX(z));field=Math.min(field,fieldDistance(x,z));maxGrade=Math.max(maxGrade,grade);steep+=grade>=.2;n++;
  }
 }
 return {n:r.n,yards:r.yards,par:r.par,teeElevation:estateHeight(...r.points[0]),greenElevation:estateHeight(...r.points.at(-1)),min,max,shoreClearance:shore,fieldClearance:field,steepPercent:100*steep/n,maxGrade:100*maxGrade,samples:n};
}
// Westward sea visibility, measured at eye level against actual terrain.
// The ocean target is offshore 600 m beyond the local shoreline.
export function oceanSightline(x,z){
 const eye=estateHeight(x,z)+1.8,target=coastX(z)-600,len=x-target;
 let obstruction=-Infinity;
 for(let d=4;d<len;d+=4){
  const y=eye*(1-d/len),ground=estateHeight(x-d,z);
  obstruction=Math.max(obstruction,ground-y);
 }
 return {visible:obstruction<=0,obstruction};
}
export const studies=()=>proposed.map(studyRoute);
