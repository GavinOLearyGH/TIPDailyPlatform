// Opening sequence with Hole 5. The first four validated packages and
// authoring sources are reused exactly, including green architecture V0.1.
import * as one from './opening.mjs';
import * as two from './ascent.mjs';
import * as three from './summit.mjs';
import * as four from './descent.mjs';
import * as five from './long-climb.mjs';
import * as prior from './green-architecture.mjs';
import {createClusterView} from './cluster-world.mjs';
import {paintGroundGame} from './ground-game-paint.mjs';
const modules=[one,two,three,four,five];
export const sources=[...prior.sources,...five.sources];
export const placements=modules.map(m=>({holeId:m.spec.holeId,bounds:m.sources[0].bounds,transform:m.spec.transform}));
export const geometryFor=src=>src.holeId===five.spec.holeId?five.geometryFor(src):prior.geometryFor(src);
const views={
 [one.spec.slug]:{minX:-320,maxX:820,minZ:-570,maxZ:365},
 [two.spec.slug]:{minX:-320,maxX:725,minZ:-640,maxZ:310},
 [three.spec.slug]:{minX:-330,maxX:800,minZ:-550,maxZ:350},
 [four.spec.slug]:{minX:-520,maxX:835,minZ:-520,maxZ:350},
 [five.spec.slug]:{minX:-520,maxX:675,minZ:-420,maxZ:405}
};
export const clusterView=createClusterView({modules,revisionSources:sources,paintCourse:paintGroundGame,views});
