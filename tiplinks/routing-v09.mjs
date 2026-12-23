// Owner-directed extension of only Hole 14; all other approved routes unchanged.
import {proposed as prior,intentions as priorIntentions,routeLength} from './routing-v08.mjs';
export {routeLength,station,pointLineDistance,distance,estateSize} from './routing-v08.mjs';
const points=[[1108,1480],[1313,1550],[1598,1524]];
export const proposed=prior.map(r=>r.n===14?{...r,points,previousYards:r.yards,yards:Math.round(routeLength(points)/.9144)}:r);
export const intentions=priorIntentions.map((v,i)=>i===4?'Extended downhill par five: full driver and full fairway wood to challenge the green in favourable wind; open three-shot route.':v);
