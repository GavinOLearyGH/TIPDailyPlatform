// Six admitted packages in one connected, visual-only landscape.
import {createClusterView} from './cluster-world-v1.mjs';
import {withCoastalLandscape} from './coastal-landscape-v2.mjs';
import {paintOpeningSix} from './opening-six-landforms-paint-v1.mjs';
import {paintCharacter} from './landform-character-paint-v2.mjs';
import {sources,geometryFor,modules,placements,characters} from './architectural-integration-v11.mjs';
import {coastalSaddle} from './fairway-coastal-vista-v2.mjs';
import {flyoverCamera} from '../gameplay/cameras.mjs';
export {sources,geometryFor,modules,placements,characters};
// Forward-facing by construction. A restrained coastal rise reveals the real
// horizon without turning away from the corridor. Start/end are exact.
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
export function coastalFlyoverCamera(hole,course,path,progress,aspect){
 const camera=flyoverCamera(course,path,progress,aspect);
 if(hole!==5&&hole!==6)return camera;
 const rise=(hole===5?10:6)*smooth((progress-.18)/.33)*(1-smooth((progress-.70)/.30));
 return rise?{eye:[camera.eye[0],camera.eye[1]+rise,camera.eye[2]],target:camera.target}:camera;
}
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
