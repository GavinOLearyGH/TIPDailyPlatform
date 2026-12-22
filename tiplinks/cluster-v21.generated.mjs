import {clusterData as prev} from './cluster-v20.generated.mjs';
import {data as h0} from './atlantic-head-g2.generated.mjs';
import {data as h1} from './atlantic-shelf-g2.generated.mjs';
import {data as h2} from './atlantic-bay-g2.generated.mjs';
import {data as h3} from './atlantic-inlet-g2.generated.mjs';
export const clusterData={packages:[...prev.packages.slice(0,5),...h0.packages,...h1.packages,...h2.packages,...h3.packages],artifacts:[...prev.artifacts.slice(0,5),...h0.artifacts,...h1.artifacts,...h2.artifacts,...h3.artifacts],admitted:[...prev.admitted.slice(0,5),...h0.admitted,...h1.admitted,...h2.admitted,...h3.admitted]};
