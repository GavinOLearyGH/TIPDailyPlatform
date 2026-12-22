// Integrated H2 plus five byte-identical Green Complex V0.2 packages.
import {createClusterView} from './cluster-world-v1.mjs';
import {withCoastalLandscape} from './coastal-landscape-v2.mjs';
import {paintGreenComplex} from './green-complex-paint-v2.mjs';
import {paintIntegratedGreen} from './landscape-integration-paint-v1.mjs';
import {sources,geometryFor,modules,placements} from './landscape-integration-v1.mjs';
export {sources,geometryFor,modules,placements};
const views={
 'tiplinks-hole-1':{minX:-320,maxX:820,minZ:-570,maxZ:365},
 'tiplinks-hole-2':{minX:-320,maxX:725,minZ:-640,maxZ:310},
 'tiplinks-hole-3':{minX:-330,maxX:800,minZ:-550,maxZ:350},
 'tiplinks-hole-4':{minX:-520,maxX:835,minZ:-520,maxZ:350},
 'tiplinks-hole-5':{minX:-520,maxX:675,minZ:-420,maxZ:405},
 'tiplinks-hole-6':{minX:-270,maxX:885,minZ:-430,maxZ:870}
};
const rings=new Map(modules.map((m,i)=>[m.toWorld,sources[i].surfaces.green[0]]));
const original=createClusterView({modules,revisionSources:sources,paintCourse:(c,options)=>(options.toWorld===modules[1].toWorld?paintIntegratedGreen:paintGreenComplex)(c,{...options,greenRing:rings.get(options.toWorld)}),views});
export function clusterView(active,catalog){const v=original(active,catalog),owner=modules.find(m=>m.spec.holeId===active.slot.holeId);return withCoastalLandscape(v,owner,modules)}
