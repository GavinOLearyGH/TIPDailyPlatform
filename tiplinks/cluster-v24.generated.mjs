import {clusterData as prev} from './cluster-v23.generated.mjs';
import {data as h0} from './summit-bunker-g2.generated.mjs';
import {data as h1} from './headland-tee-g1.generated.mjs';
export const clusterData=Object.fromEntries(['packages','artifacts','admitted'].map(k=>[k,prev[k].map((v,i)=>i===2?h0[k][0]:i===5?h1[k][0]:v)]));
