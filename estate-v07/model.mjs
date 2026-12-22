// Read-only V0.7 landscape layered over the actual ten-hole estate.
// No admission, gameplay controller, baked course geometry or renderer changes.
import {loadTerrain as loadBase,routes as baseRoutes,viewpoints as baseViews,elevation as baseHeight,groundColor as baseColor} from '../estate-h10/model.mjs';
import {ridgeDelta,crest} from '../tiplinks/southern-ridge-v07.mjs';
import {proposed,intentions} from '../tiplinks/routing-v07.mjs';
import {studies,connections as measureConnections} from '../tiplinks/routing-v07-study.mjs';
export {SITE,noise,coastX,surface,visualMaterial} from '../estate-h10/model.mjs';
export let routes=[],viewpoints=[],measurements=[],connections=[];
export function elevation(x,z){return baseHeight(x,z)+ridgeDelta(x,z)}
export const sampleHeight=elevation;
export function groundColor(x,z,h=elevation(x,z)){return baseColor(x,z,h)}
const at=(id,name,p,look)=>({id,name,mode:'ground',x:p[0],z:p[1],yaw:Math.atan2(look[0]-p[0],p[1]-look[1]),pitch:0});
export async function loadTerrain(){
 await loadBase();
 const built=baseRoutes.filter(r=>r.status==='built');
 measurements=studies();
 routes=[...built,...proposed.slice(1).map((r,i)=>({...r,tee:r.points[0],green:r.points.at(-1),status:'proposed',study:measurements[i],intention:intentions[i+1]}))];
 connections=measureConnections(built);
 viewpoints=[...baseViews.filter(v=>!/^h(1[1-8])-/.test(v.id)),
  {id:'southern-ridge-aerial',name:'Southern Inland Ridge · aerial',mode:'aerial',x:1050,z:1240,yaw:1.04,pitch:.66,distance:1350},
  {id:'southern-ridge-valley',name:'Southern dune valleys · aerial',mode:'aerial',x:1150,z:1380,yaw:2.91,pitch:.68,distance:1120},
  at('southern-ridge-crest','Southern Inland Ridge · crest',crest(1150),[770,1360]),
  at('h10-ridge','Hole 10 green · ridge outlook',built[9].green,crest(1030)),
  at('h11-ridge','Hole 11 corridor · inland outlook',proposed[1].points[1],crest(900)),
  ...routes.slice(10).flatMap(r=>{const s=r.study,label=r.n+' · Proposed';return [
   at('h'+r.n+'-tee',label+' tee',r.tee,r.points[1]),
   ...s.landing.map((p,i)=>at('h'+r.n+(i===0?'-landing':'-layup'),label+(i===0?' landing site':' lay-up site'),p.point,r.green)),
   at('h'+r.n+'-green',label+' green site',r.green,r.tee)
  ]}),];
}
