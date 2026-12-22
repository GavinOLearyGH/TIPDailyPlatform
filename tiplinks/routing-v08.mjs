// H12 owner-directed provisional par 3, not an admitted course.
import {proposed as prior,intentions as priorIntentions,routeLength} from './routing-v07.mjs';
export {routeLength,station,pointLineDistance,distance,estateSize} from './routing-v07.mjs';
const points=[[525,1405],[435,1580]];
export const proposed=prior.map(r=>r.n===12?{...r,name:'The Southern Headland',points,par:3,width:40,previousYards:r.yards,yards:Math.round(routeLength(points)/.9144)}:{...r,previousYards:r.yards});
export const intentions=priorIntentions.map((v,i)=>i===2?'Long uphill par three on the coastal headland; protect an open ground-game route, an inland recovery and ocean views. Site requires shaping before admission.':v);
