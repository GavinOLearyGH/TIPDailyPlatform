import {clusterData as prev} from './cluster-v27.generated.mjs';
import {data} from './atlantic-shelf-hole11-g1.generated.mjs';
export const clusterData=Object.fromEntries(['packages','artifacts','admitted'].map(k=>[k,[...prev[k],...data[k]]]));
