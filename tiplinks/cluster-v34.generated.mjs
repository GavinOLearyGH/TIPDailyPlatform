import {clusterData as prev} from './cluster-v33.generated.mjs';
import {data as h17} from './rising-diagonal-h17-g1.generated.mjs';
export const clusterData=Object.fromEntries(['packages','artifacts','admitted'].map(k=>[k,[...prev[k],...h17[k]]]));
