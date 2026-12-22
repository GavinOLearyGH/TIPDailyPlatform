// Coastal corridor: immutable opening-six data plus three newly admitted holes.
// The connected renderer composes the same estate; play remains standalone.
import * as prior from './architectural-standard-v14.mjs';
import {newModules,newSources,geometryFor as newGeometry} from './coastal-corridor.mjs';
import {createClusterView} from './cluster-world.mjs';
import {withCoastalLandscape} from './coastal-landscape.mjs';
import {paintOpeningSix} from './opening-six-landforms-paint.mjs';
import {paintCharacter} from './landform-character-paint.mjs';
import {coastalSaddle} from './fairway-coastal-vista-v2.mjs';
export {coastalFlyoverCamera} from './architectural-standard-cluster-v14.mjs';
export const modules=[...prior.modules,...newModules],sources=[...prior.sources,...newSources];
export const placements=modules.map(m=>({holeId:m.spec.holeId,bounds:m.sources[0].bounds,transform:m.spec.transform}));
export const geometryFor=src=>prior.sources.some(s=>s.holeId===src.holeId)?prior.geometryFor(src):newGeometry(src);
const views={
 'tiplinks-hole-1':{minX:-320,maxX:820,minZ:-570,maxZ:365},
 'tiplinks-hole-2':{minX:-320,maxX:725,minZ:-640,maxZ:310},
 'tiplinks-hole-3':{minX:-330,maxX:800,minZ:-550,maxZ:350},
 'tiplinks-hole-4':{minX:-520,maxX:835,minZ:-520,maxZ:350},
 'tiplinks-hole-5':{minX:-520,maxX:825,minZ:-420,maxZ:465},
 'tiplinks-hole-6':{minX:-270,maxX:885,minZ:-430,maxZ:870},
 'tiplinks-hole-7':{minX:-280,maxX:790,minZ:-430,maxZ:590},
 'tiplinks-hole-8':{minX:-510,maxX:810,minZ:-465,maxZ:610},
 'tiplinks-hole-9':{minX:-570,maxX:780,minZ:-470,maxZ:520}
};
const cache=new WeakMap();
export function clusterView(active,catalog){
 let original=cache.get(catalog);
 if(!original){
  const entries=new Map(modules.map((m,i)=>[m.toWorld,{src:sources[i],g:catalog.overview(sources[i].slug)}]));
  original=createClusterView({modules,revisionSources:sources,views,paintCourse:(c,options)=>{
   const {src,g}=entries.get(options.toWorld),opts={...options,greenRing:src.surfaces.green[0]};
   return src===sources[1]?paintCharacter(c,opts):paintOpeningSix(c,opts,src,g);
  }});cache.set(catalog,original);
 }
 const v=original(active,catalog),owner=modules.find(m=>m.spec.holeId===active.slot.holeId);
 return withCoastalLandscape(coastalSaddle(v,modules),owner,modules);
}
