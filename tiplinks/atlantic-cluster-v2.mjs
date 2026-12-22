// Six sealed holes; reuse all five approved packages and extend visual world.
import * as one from './opening-g2.mjs';
import * as two from './ascent-g2.mjs';
import * as three from './summit-g1.mjs';
import * as four from './descent-g1.mjs';
import * as five from './long-climb-g1.mjs';
import * as six from './atlantic-window-g1.mjs';
import * as prior from './long-climb-cluster-v1.mjs';
import {createClusterView} from './cluster-world-v1.mjs';
import {paintGroundGame} from './ground-game-paint-v1.mjs';
import {withCoastalLandscape} from './coastal-landscape-v2.mjs';
export const modules=[one,two,three,four,five,six];
export const sources=[...prior.sources,...six.sources];
export const placements=modules.map(m=>({holeId:m.spec.holeId,bounds:m.sources[0].bounds,transform:m.spec.transform}));
export const geometryFor=src=>src.holeId===six.spec.holeId?six.geometryFor(src):prior.geometryFor(src);
const views={
 [one.spec.slug]:{minX:-320,maxX:820,minZ:-570,maxZ:365},
 [two.spec.slug]:{minX:-320,maxX:725,minZ:-640,maxZ:310},
 [three.spec.slug]:{minX:-330,maxX:800,minZ:-550,maxZ:350},
 [four.spec.slug]:{minX:-520,maxX:835,minZ:-520,maxZ:350},
 [five.spec.slug]:{minX:-520,maxX:675,minZ:-420,maxZ:405},
 [six.spec.slug]:{minX:-270,maxX:885,minZ:-430,maxZ:870}
};
const original=createClusterView({modules,revisionSources:sources,paintCourse:paintGroundGame,views});
export function clusterView(active,catalog){
 const view=original(active,catalog),owner=modules.find(m=>m.spec.holeId===active.slot.holeId);
 return withCoastalLandscape(view,owner,modules);
}
