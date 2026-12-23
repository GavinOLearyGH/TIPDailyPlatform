// Coastal corridor: immutable opening-six data plus three newly admitted holes.
// The connected renderer composes the same estate; play remains standalone.
import {modules,sources as originalSources} from './homeward-ridge-v01.mjs';
export {modules};
// Match the admitted catalog identity for the new versioned controller.
export const sources=originalSources.map((s,i)=>i<9?s:{...s,geometryRevision:'tiplinks-h'+(i+1)+'-back-nine-phase-a-v10',packageVersion:'2.0.0',layoutRevision:'standard-v2'});
import {estateHeight} from './southern-ridge-v07.mjs';
import {createClusterView} from './estate-expansion-world-v05.mjs';
import {withCoastalLandscape} from './estate-expansion-coast-v05.mjs';
import {paintOpeningSix} from './opening-six-landforms-paint-v1.mjs';


export {coastalFlyoverCamera} from './architectural-standard-cluster-v14.mjs';
export const placements=modules.map(m=>({holeId:m.spec.holeId,bounds:m.sources[0].bounds,transform:m.spec.transform}));
const views={
 'tiplinks-hole-1':{minX:-320,maxX:820,minZ:-570,maxZ:365},
 'tiplinks-hole-2':{minX:-320,maxX:725,minZ:-640,maxZ:310},
 'tiplinks-hole-3':{minX:-330,maxX:800,minZ:-550,maxZ:350},
 'tiplinks-hole-4':{minX:-520,maxX:835,minZ:-520,maxZ:350},
 'tiplinks-hole-5':{minX:-520,maxX:825,minZ:-420,maxZ:465},
 'tiplinks-hole-6':{minX:-250,maxX:760,minZ:-530,maxZ:540},
 'tiplinks-hole-7':{minX:-255,maxX:720,minZ:-420,maxZ:430},
 'tiplinks-hole-8':{minX:-480,maxX:750,minZ:-445,maxZ:480},
 'tiplinks-hole-9':{minX:-500,maxX:780,minZ:-440,maxZ:430},
 'tiplinks-hole-10':{minX:-430,maxX:850,minZ:-530,maxZ:500},
 'tiplinks-hole-11':{minX:-450,maxX:870,minZ:-560,maxZ:500},
 'tiplinks-hole-12':{minX:-420,maxX:760,minZ:-530,maxZ:520},
 'tiplinks-hole-13':{minX:-290,maxX:730,minZ:-470,maxZ:380},
 'tiplinks-hole-14':{minX:-290,maxX:720,minZ:-430,maxZ:350},
 'tiplinks-hole-15':{minX:-290,maxX:610,minZ:-430,maxZ:350},
 'tiplinks-hole-16':{minX:-320,maxX:655,minZ:-550,maxZ:370},
 'tiplinks-hole-17':{minX:-350,maxX:720,minZ:-565,maxZ:355},
 'tiplinks-hole-18':{minX:-330,maxX:730,minZ:-475,maxZ:465}
};
const cache=new WeakMap();
export function clusterView(active,catalog){
 let original=cache.get(catalog);
 if(!original){
  const revisionSources=sources.map(src=>{const g=catalog.overview(src.slug);return {...src,geometryRevision:g.geometryRevision,surfaces:g.surfaces}});
  const entries=new Map(modules.map((m,i)=>[m.toWorld,{src:revisionSources[i],g:catalog.overview(sources[i].slug)}]));
  original=createClusterView({modules,revisionSources,views,landscapeHeight:estateHeight,paintCourse:(c,options)=>{
   const {src,g}=entries.get(options.toWorld),opts={...options,greenRing:src.surfaces.green[0]};
   return paintOpeningSix(c,opts,src,g);
  }});cache.set(catalog,original);
 }
 const v=original(active,catalog),owner=modules.find(m=>m.spec.holeId===active.slot.holeId);
 return withCoastalLandscape(v,owner,modules);
}
