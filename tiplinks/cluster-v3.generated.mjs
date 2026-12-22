import {openingData} from './data-g2.generated.mjs';
import {ascentData} from './ascent-g2.generated.mjs';
import {summitData} from './summit-g1.generated.mjs';
export const clusterData={packages:[...openingData.packages,...ascentData.packages,...summitData.packages],artifacts:[...openingData.artifacts,...ascentData.artifacts,...summitData.artifacts],admitted:[...openingData.admitted,...ascentData.admitted,...summitData.admitted]};
