import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
export async function publishEstateVegetation(root,dist){
 const copy=async(from,to,repl=[],base=dist)=>{let s=await readFile(join(base,from),'utf8');for(const [a,b] of repl)s=s.replaceAll(a,b);await writeFile(join(dist,to),s)};
 // No V39 course packages: the entire V38 admission stays authoritative.
 for(const f of ['estate-vegetation-v10','estate-vegetation-world-v10','estate-vegetation-coast-v10','estate-vegetation-cluster-v10'])await copy('tiplinks/'+f+'.mjs','tiplinks/'+f+'.mjs',[['./opening-six-landforms-paint.mjs','./opening-six-landforms-paint-v1.mjs']],root);
 await mkdir(join(dist,'tiplinks-estate-vegetation'),{recursive:true});await mkdir(join(dist,'estate-vegetation'),{recursive:true});
 const repl=[['back-nine-bunker-cluster-v10.mjs','estate-vegetation-cluster-v10.mjs'],['tiplinks-back-nine-bunkers','tiplinks-estate-vegetation'],['estate-back-nine-bunkers','estate-vegetation'],['Back Nine Architectural Refinement V1.0 · Phase C','Full Estate Landscape & Visual Identity V1.0 · Phase D'],['Back Nine Bunker Architecture V1.0','Full Estate Landscape & Visual Identity V1.0'],['BACK NINE BUNKER ARCHITECTURE V1.0','FULL ESTATE LANDSCAPE & VISUAL IDENTITY V1.0'],['Back nine · Bunker architecture','One connected Irish links landscape'],['Explore the strategic pot bunkers, directional sand faces and integrated dune shoulders of Holes 10–18. Holes 1–9, approved fairways and green complexes remain unchanged.','Explore exposed marram dunes, fixed-dune fescue and sheltered gorse patches across all 18 holes. The approved playing geometry remains unchanged.'],['../estate-back-nine-greens/','../estate-back-nine-bunkers/'],['TIPLinks-Back-Nine-Bunker-Architecture-V1.0.png','TIPLinks-Full-Estate-Landscape-V1.0.png']];
 await copy('lab/main-tiplinks-back-nine-bunkers.mjs','lab/main-tiplinks-estate-vegetation.mjs',[...repl,["if(scene)canvas.dataset.landscapeLayers=String(scene.layers.length);","if(scene){canvas.dataset.landscapeLayers=String(scene.layers.length);if(scene.vegetation){canvas.dataset.vegetation='phase-d';canvas.dataset.marram=String(scene.vegetation.stats.marram);canvas.dataset.fescue=String(scene.vegetation.stats.fescue);canvas.dataset.gorse=String(scene.vegetation.stats.nearGorse);}}"]]);
 await copy('tiplinks-back-nine-bunkers/index.html','tiplinks-estate-vegetation/index.html',repl);
 for(const f of ['index.html','main.mjs','model.mjs','plan.mjs','viewer.mjs','review.css'])await copy('estate-back-nine-bunkers/'+f,'estate-vegetation/'+f,repl);
 const model=join(dist,'estate-vegetation/model.mjs');
 let m=await readFile(model,'utf8');
 m=m.replace("from '../tiplinks/estate-expansion-coast-v05.mjs'","from '../tiplinks/estate-vegetation-coast-v10.mjs'").replace("import {linksColor} from '../tiplinks/landscape.mjs';","import {linksColor} from '../tiplinks/landscape.mjs';\nimport {createPlantField,estatePlants,duneColor,habitatAt} from '../tiplinks/estate-vegetation-v10.mjs';").replace('let entries=[],scene,owner;','let entries=[],scene,owner,plantField;').replace('scene=clusterView(active,c);field.clear();','scene=clusterView(active,c);plantField=createPlantField(modules,c);field.clear();').replace("coastColor(x,z)??linksColor(kind,x,z)","coastColor(x,z)??duneColor(x,z)").replace('return nativeMaterial(x,z,h);','const habitat=habitatAt(x,z);return habitat.gorse>.25?\'gorse\':habitat.exposed>.49?\'marram\':\'fescue\';');
 m+='\nexport function plantsInBox(box){if(!plantField)throw Error(\'Estate not loaded\');return estatePlants(box,plantField,elevation)}\n';
 await writeFile(model,m);
 const viewer=join(dist,'estate-vegetation/viewer.mjs');let v=await readFile(viewer,'utf8');
 v=v.replace("visualMaterial,noise} from './model.mjs';","visualMaterial,noise,plantsInBox} from './model.mjs';\nimport {shrubLobes,rng} from '../tiplinks/estate-vegetation-v10.mjs';");
 const start=v.indexOf(' // Sparse visual scrub only'),end=v.indexOf(' // 5 m mesh across',start);
 if(start<0||end<0)throw Error('Estate viewer vegetation hook not found');
 v=v.slice(0,start)+` // World-aligned lower-density vegetation; exactly the same candidate cells
 // and ecological palette as the playable scene. Low mesh budget per patch.
 function scrubPatch(x0,z0,w,d){
  let data=[],ix=[];
  const flush=()=>{if(ix.length)uploadPatch(new Float32Array(data),new Uint16Array(ix),x0,z0,w,d);data=[];ix=[]};
  const push=(x,y,z,norm,c)=>data.push(x,y,z,...norm,...c,0);
  for(const p of plantsInBox({minX:x0,maxX:x0+w,minZ:z0,maxZ:z0+d})){
   if(data.length/10>58000)flush();
   if(p.kind!=='gorse'){
    for(let k=0;k<6;k++){
     const a=rng(p.i,p.j,17)*6.28+k*2.399,dx=Math.cos(a),dz=Math.sin(a),r=p.radius*(.21+.13*k),x=p.x+dx*r,z=p.z+dz*r,y=sampleHeight(x,z)-.015,width=.105*p.radius,bend=p.radius*(.5+.1*k),tip=p.height*(.68+.064*k),off=data.length/10,c=p.color.map(v=>v*(.9+.042*k));
     push(x-dz*width,y,z+dx*width,[0,1,0],c);push(x+dz*width,y,z-dx*width,[0,1,0],c);push(x+dx*bend,y+tip,z+dz*bend,[0,1,0],c);ix.push(off,off+1,off+2);
    }
    continue;
   }
   for(const lobe of shrubLobes(p)){
    const px=lobe.x,pz=lobe.z,y=sampleHeight(px,pz),h=lobe.height,r=h*.52,n=7,off=data.length/10;
    for(let ring=0;ring<2;ring++)for(let k=0;k<n;k++){
     const a=2*Math.PI*k/n,rr=r*(ring===0?1:.75),xx=px+Math.cos(a)*rr,zz=pz+Math.sin(a)*rr;
     push(xx,sampleHeight(xx,zz)+h*(ring===0?.12:.60),zz,normalize([Math.cos(a),ring===0?.32:.85,Math.sin(a)]),lobe.color.map(c=>c*(ring===0?.85:1.05)));
    }
    const top=off+2*n;push(px,y+h,pz,[0,1,0],lobe.color);
    for(let k=0;k<n;k++){const a=off+k,b=off+(k+1)%n;ix.push(a,b,b+n,a,b+n,a+n,top,a+n,b+n)}
   }
  }
  flush();
 }
`+v.slice(end);
 await writeFile(viewer,v);
 const html=join(dist,'estate-vegetation/index.html');let h=await readFile(html,'utf8');
 h=h.replace('<p id="status" role="status">','<div class="vegetation-key" aria-label="Landscape palette"><span><i class="marram"></i> Exposed marram</span><span><i class="fescue"></i> Fixed-dune fescue</span><span><i class="gorse"></i> Sheltered gorse</span></div>\n<p id="status" role="status">');
 await writeFile(html,h);
 const css=join(dist,'estate-vegetation/review.css');await writeFile(css,(await readFile(css,'utf8'))+'\n.vegetation-key{display:flex;flex-wrap:wrap;gap:8px 16px;margin:12px 0;color:#34493c;font-size:.82rem}.vegetation-key span{display:flex;align-items:center;gap:6px}.vegetation-key i{width:14px;height:14px;border-radius:3px;border:1px solid #34493c55}.vegetation-key .marram{background:#ad965c}.vegetation-key .fescue{background:#758c4a}.vegetation-key .gorse{background:#53642a}\n');
}
