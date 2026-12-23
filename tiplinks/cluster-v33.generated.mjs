import {clusterData as prev} from './cluster-v32.generated.mjs';
import {data as h16} from './saddle-h16-g1.generated.mjs';
export const clusterData=Object.fromEntries(['packages','artifacts','admitted'].map(k=>[k,[...prev[k],...h16[k]]]));
