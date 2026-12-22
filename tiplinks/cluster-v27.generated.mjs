import {clusterData as prev} from './cluster-v24-1.generated.mjs';
import {data} from './return-atlantic-g1.generated.mjs';
export const clusterData=Object.fromEntries(['packages','artifacts','admitted'].map(k=>[k,[...prev[k],...data[k]]]));
