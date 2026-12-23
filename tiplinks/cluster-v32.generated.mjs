import {clusterData as prev} from './cluster-v31.generated.mjs';
import {data as h14} from './long-dunes-h14-g2.generated.mjs';
import {data as h15} from './cross-dune-h15-g1.generated.mjs';
export const clusterData=Object.fromEntries(['packages','artifacts','admitted'].map(k=>[k,[...prev[k].slice(0,13),...h14[k],...h15[k]]]));
