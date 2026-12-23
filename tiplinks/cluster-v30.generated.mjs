import {clusterData as prev} from './cluster-v29.generated.mjs';
import {data as h13} from './dune-traverse-h13-g1.generated.mjs';
export const clusterData=Object.fromEntries(['packages','artifacts','admitted'].map(k=>[k,[...prev[k],...h13[k]]]));
