import {clusterData as prev} from './cluster-v28.generated.mjs';
import {data as h10} from './southern-headland-h10-g2.generated.mjs';
import {data as h11} from './southern-headland-h11-g2.generated.mjs';
import {data as h12} from './southern-headland-h12-g2.generated.mjs';
export const clusterData=Object.fromEntries(['packages','artifacts','admitted'].map(k=>[k,[...prev[k].slice(0,9),...h10[k],...h11[k],...h12[k]]]));
