// Six admitted packages in one connected, visual-only landscape.
import {createClusterView} from './cluster-world-v1.mjs';
import {withCoastalLandscape} from './coastal-landscape-v2.mjs';
import {paintOpeningSix} from './opening-six-landforms-paint-v1.mjs';
import {paintCharacter} from './landform-character-paint-v2.mjs';
import {sources,geometryFor,modules,placements,characters} from './fairway-coastal-v2.mjs';
import {coastalSaddle,coastalFlyoverCamera as scenicCamera} from './fairway-coastal-vista-v2.mjs';
export {sources,geometryFor,modules,placements,characters};
export const coastalFlyoverCamera=(hole,course,path,progress,aspect)=>scenicCamera(hole,course,path,progress,aspect,modules);
const views={
 'tiplinks-hole-1':{minX:-320,maxX:820,minZ:-570,maxZ:365},
 'tiplinks-hole-2':{minX:-320,maxX:725,minZ:-640,maxZ:310},
 'tiplinks-hole-3':{minX:-330,maxX:800,minZ:-550,maxZ:350},
 'tiplinks-hole-4':{minX:-520,maxX:835,minZ:-520,maxZ:350},
 'tiplinks-hole-5':{minX:-520,maxX:825,minZ:-420,maxZ:465},
 'tiplinks-hole-6':{minX:-270,maxX:885,minZ:-430,maxZ:870}
};
const cache=new WeakMap();
export function clusterView(active,catalog){
 let original=cache.get(catalog);
 if(!original){
  const entries=new Map(modules.map((m,i)=>[m.toWorld,{src:sources[i],g:catalog.overview(sources[i].slug)}]));
  original=createClusterView({modules,revisionSources:sources,paintCourse:(c,options)=>{
   const {src,g}=entries.get(options.toWorld),opts={...options,greenRing:src.surfaces.green[0]};
   return src===sources[1]?paintCharacter(c,opts):paintOpeningSix(c,opts,src,g);
  },views});cache.set(catalog,original);
 }
 const v=original(active,catalog),owner=modules.find(m=>m.spec.holeId===active.slot.holeId);
 return withCoastalLandscape(coastalSaddle(v,modules),owner,modules);
}
