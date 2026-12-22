// V0.6 is a routing study only, not Course Data Contract or playing surfaces.
// Coordinates are estate metres; distances follow each provisional centreline.
import {proposed as prior,estateSize} from './routing-v05.mjs';
export {estateSize};
const alignments=[
 [[1210,865],[1110,941],[982.2,1087.5]],
 [[892.4,1085.9],[750,1197],[593,1319]],
 [[654.2,1364.7],[545,1478],[455,1608]],
 [[570,1600],[740,1410],[961.5,1370]],
 [[1055,1385],[1260,1455],[1492,1411.5]],
 [[1510,1325],[1380,1284],[1180.4,1252.7]],
 [[1170,1175],[1306.1,1135.3]],
 [[1390,1115],[1520,1050],[1662.2,912.9]],
 [[1710.5,828],[1520,788],[1348,842]]
];
export const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
export const routeLength=points=>points.slice(1).reduce((s,b,i)=>s+distance(points[i],b),0);
export const proposed=prior.map((r,i)=>({...r,points:alignments[i],previousYards:r.yards,yards:Math.round(routeLength(alignments[i])/.9144)}));
export const intentions=[
 'Welcoming restart; an open landing, a preferred angle and a run-up approach.',
 'A stronger coastal par four; safe inland line and a rewarding coast-side angle.',
 'Climb to the preserved Southern Headland green; keep a visible, usable approach.',
 'Traverse the dunes in three strategic shots. Preserve the ridge and find landing shelves.',
 'Downhill attacking par five; use the slopes to gain ground, with a safe lay-up.',
 'Uphill positional par four; diagonal contours, strategic bunkers and a fair recovery.',
 'Short precision par three across a saddle; use natural contours and playable misses.',
 'Rising diagonal; varied stance and approach angles, not forced heroic distance.',
 'A substantial homeward par four; strategy and a visible final approach.'
];
// The station can extend behind the tee for a reserved alternate-marker site.
export function station(r,yards){
 let remaining=yards*.9144;
 for(let i=1;i<r.points.length;i++){
  const a=r.points[i-1],b=r.points[i],len=distance(a,b),u=[(b[0]-a[0])/len,(b[1]-a[1])/len];
  if(remaining<=len||i===r.points.length-1)return {point:[a[0]+remaining*u[0],a[1]+remaining*u[1]],u};
  remaining-=len;
 }
}
export function pointLineDistance(p,r){
 return Math.min(...r.points.slice(1).map((b,i)=>{
  const a=r.points[i],len=distance(a,b),u=[(b[0]-a[0])/len,(b[1]-a[1])/len];
  const t=Math.max(0,Math.min(len,(p[0]-a[0])*u[0]+(p[1]-a[1])*u[1]));
  return distance(p,[a[0]+u[0]*t,a[1]+u[1]*t]);
 }));
}
