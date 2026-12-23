import {clusterData as prev} from './cluster-v34.generated.mjs';
import {data as h18} from './homeward-ridge-h18-g1.generated.mjs';
export const clusterData=Object.fromEntries(['packages','artifacts','admitted'].map(k=>[k,[...prev[k],...h18[k]]]));
