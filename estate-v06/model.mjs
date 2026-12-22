// Reuse V0.5 exact terrain, surface and renderer data. Only planning annotations change.
import {loadTerrain as loadBase,routes as baseRoutes,viewpoints as baseViews} from '../estate-v05/model.mjs';
import {proposed,intentions} from '../tiplinks/routing-v06.mjs';
import {studies,connections as measureConnections} from '../tiplinks/routing-v06-study.mjs';
export {SITE,noise,coastX,elevation,sampleHeight,surface,groundColor,visualMaterial} from '../estate-v05/model.mjs';
export let routes=[],viewpoints=[],measurements=[],connections=[];
const at=(id,name,p,look)=>({id,name,mode:'ground',x:p[0],z:p[1],yaw:Math.atan2(look[0]-p[0],p[1]-look[1]),pitch:0});
export async function loadTerrain(){
 await loadBase();
 measurements=studies();
 const built=baseRoutes.filter(r=>r.status==='built');
 routes=[...built,...proposed.map((r,i)=>({...r,tee:r.points[0],green:r.points.at(-1),status:'proposed',study:measurements[i],intention:intentions[i]}))];
 connections=measureConnections(built);
 viewpoints=[...baseViews.filter(v=>!/^h(1[0-8])-/.test(v.id)),...routes.slice(9).flatMap(r=>{
  const s=r.study,label=r.n+' · Proposed';
  return [at('h'+r.n+'-tee',label+' tee',r.tee,r.points[1]),
   ...s.landing.map((p,i)=>at('h'+r.n+(i===0?'-landing':'-layup'),label+(i===0?' landing site':' lay-up site'),p.point,r.green)),
   at('h'+r.n+'-green',label+' green site',r.green,r.tee)];
 })];
}
