import {clusterData as prev} from './cluster-v6.generated.mjs';
import {climbData} from './long-climb-g1.generated.mjs';
export const clusterData={packages:[...prev.packages,...climbData.packages],artifacts:[...prev.artifacts,...climbData.artifacts],admitted:[...prev.admitted,...climbData.admitted]};
