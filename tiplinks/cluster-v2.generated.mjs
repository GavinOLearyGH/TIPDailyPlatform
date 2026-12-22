import {openingData} from './data-g2.generated.mjs';
import {ascentData} from './ascent-g2.generated.mjs';
export const clusterData={packages:[...openingData.packages,...ascentData.packages],artifacts:[...openingData.artifacts,...ascentData.artifacts],admitted:[...openingData.admitted,...ascentData.admitted]};
