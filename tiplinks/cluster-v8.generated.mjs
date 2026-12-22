import {clusterData as prev} from './cluster-v7.generated.mjs';
import {atlanticData} from './atlantic-window-g1.generated.mjs';
export const clusterData={packages:[...prev.packages,...atlanticData.packages],artifacts:[...prev.artifacts,...atlanticData.artifacts],admitted:[...prev.admitted,...atlanticData.admitted]};
