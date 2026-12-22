// Planning alignments only. The V0.6 yardages remain the design target.
import {proposed as previous,routeLength,station,pointLineDistance,distance,estateSize} from './routing-v06.mjs';
export {routeLength,station,pointLineDistance,distance,estateSize};
// Retain the 12 -> 13 transition; move around the new landform, not through it.
const moves={
 13:[[580,1610],[735,1490],[1018,1465]],
 14:[[1108,1480],[1313,1550],[1545,1506.5]],
 15:[[1595,1425],[1465,1384],[1265.4,1352.7]],
 16:[[1310,1285],[1437.6,1223.4]],
 17:[[1510,1180],[1640,1115],[1740.4,945]]
};
export const proposed=previous.map(r=>{
 const points=moves[r.n]??r.points;
 return {...r,points,previousYards:r.yards,yards:Math.round(routeLength(points)/.9144)};
});
export const intentions=[
 'Approved playable return towards the Atlantic.',
 'Coastal sweep with an inland ridge backdrop; reserve sea-side approach angle.',
 'Climb onto the preserved Southern Headland; ridge begins inland.',
 'Sweep through the lee valley beneath the ridge with two landing shelves.',
 'Long southern dune traverse with varied stances and run-up routes.',
 'Climb towards a southern ridge shoulder; a reward for the preferred angle.',
 'Cross a natural low saddle and spur; precision with usable misses.',
 'Rise around the northeastern shoulder, then reconnect to the eighteenth.',
 'Original homeward alignment; the southern ridge contributes to its backdrop.'
];
