import {clusterData as prev} from './cluster-v30.generated.mjs';
import {data as h14} from './long-dunes-h14-g1.generated.mjs';
export const clusterData=Object.fromEntries(['packages','artifacts','admitted'].map(k=>[k,[...prev[k],...h14[k]]]));
