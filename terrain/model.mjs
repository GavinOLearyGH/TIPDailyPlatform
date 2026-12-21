// TIPLinks Digital Terrain Study 0.2.0 — fictional metre-based world.
// This is authoring/visualisation data, not a Course Data Contract package.
export const SITE=Object.freeze({version:'0.2.0',width:2000,depth:1550,step:5,tile:250,datum:0,seed:20261221,north:'-Z',windFrom:'WSW'});
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const mix=(a,b,t)=>a+(b-a)*t;
const sq=x=>x*x;
const hill=(x,z,cx,cz,rx,rz,h)=>h*Math.exp(-sq((x-cx)/rx)-sq((z-cz)/rz));
function hash(x,z){
 let n=(Math.imul(x,374761393)+Math.imul(z,668265263)+SITE.seed)|0;
 n=Math.imul(n^(n>>>13),1274126177);
 return ((n^(n>>>16))>>>0)/4294967295;
}
export function noise(x,z,s){
 const a=Math.floor(x/s),b=Math.floor(z/s),u=smooth(0,1,x/s-a),v=smooth(0,1,z/s-b);
 return mix(mix(hash(a,b),hash(a+1,b),u),mix(hash(a,b+1),hash(a+1,b+1),u),v)*2-1;
}
// Coast bends around a northwest headland, then returns through the dune bay.
export function coastX(z){
 return 375-215*Math.exp(-sq((z-270)/260))+210*Math.exp(-sq((z-960)/460))
 +28*Math.sin(z/125)+11*noise(0,z,85);
}
export function landforms(x,z){
 const inland=x-coastX(z);
 const head=Math.exp(-sq((z-235)/305))*Math.exp(-sq((inland-125)/290));
 const dunes=Math.exp(-sq((inland-330)/440))*smooth(180,490,z);
 const ridge=Math.exp(-sq((x-1560)/540)-sq((z-340)/480));
 const lowland=smooth(440,1040,inland)*smooth(390,920,z);
 return {inland,head,dunes,ridge,lowland};
}
// Distinct dune ridges, expressed in coast-relative metres. The longer axes
// curve with the shore; offset saddles and staggered ends leave broad swales.
// [shore distance, south coordinate, half-width, half-length, rise, lean]
const DUNE_CRESTS=Object.freeze([
 [147,555,68,185,21,-.16],[219,845,86,235,23,.12],
 [120,1250,64,275,24,-.10],[367,635,100,180,22,.21],
 [432,1005,94,245,29,-.14],[324,1420,88,180,22,.14],
 [618,802,115,180,16,-.32],[660,1240,124,205,19,.14]
]);
// Original mountain landscape east of the estate; not part of the parcel.
// Gating the range outside x=2200 protects the authoring field and its datum.
const PEAKS=Object.freeze([
 [3820,-1150,610,760,245],[4310,-300,740,630,305],
 [3680,490,510,700,285],[4510,1190,810,650,325],
 [3940,2110,560,720,290],[4780,2980,830,810,240],
 [5720,630,840,1100,135],[5540,2190,900,960,170]
]);
export function mountainElevation(x,z){
 const gate=smooth(2200,3200,x);
 if(gate===0)return 0;
 let peaks=0;for(const [cx,cz,rx,rz,h] of PEAKS)peaks+=hill(x,z,cx,cz,rx,rz,h);
 const foothills=hill(x,z,3190,850,940,2300,52);
 const grain=(10*noise(x,z,410)+5.5*noise(x,z,175))*smooth(55,200,peaks);
 return gate*Math.max(0,peaks+foothills+grain);
}
// One continuous analytic world field; all tiles share the same heights.
// No golf feature or physical surface is authored here.
export function elevation(x,z){
 const d=x-coastX(z);
 if(d<0)return Math.max(-18,d*.065);
 const head=Math.exp(-sq((z-235)/305))*Math.exp(-sq((d-125)/290));
 const dunes=Math.exp(-sq((d-330)/440))*smooth(180,490,z);
 const base=5.2+3.3*noise(x,z,360)+1.85*noise(x,z,145);
 const headland=head*(34+5*noise(x,z,150)+2.5*noise(x,z,70));
 const warp=24*noise(x,z,215)+9*noise(x,z,100);
 let duneHeight=0;
 // The complex is spatially compact, but never tiled/reset at estate boundaries.
 const duneLimit=smooth(-200,100,z)*(1-smooth(1750,2050,z))*(1-smooth(1100,1350,d));
 if(duneLimit>0){
  for(const [cd,cz,rx,rz,h,lean] of DUNE_CRESTS){
   const dz=z-cz,dr=d-cd-lean*dz+warp;
   duneHeight+=h*Math.exp(-sq(dr/rx)-sq(dz/rz));
  }
  duneHeight*=duneLimit*smooth(200,470,z)*smooth(10,85,d);
 }
 const inlandRidge=hill(x,z,1510,245,310,245,36)+hill(x,z,1825,485,350,325,27)
  +hill(x,z,1205,385,300,210,12);
 const rolling=hill(x,z,1340,880,235,260,10)+hill(x,z,1695,1190,240,185,13)
  +hill(x,z,1150,1380,225,205,9)+hill(x,z,1850,850,180,155,6);
 const valley=hill(x,z,1040,535,190,245,4.6)+hill(x,z,1200,1020,220,220,4);
 const micro=(.75+1.1*dunes+.55*head)*noise(x,z,42)+.3*noise(x,z,19);
 const coastal=mix(smooth(0,65,d),smooth(0,42,d),head);
 return Math.max(0,coastal*(base+headland+duneHeight+inlandRidge+rolling-valley+micro))+mountainElevation(x,z);
}
// Shared sample interpolation uses the study mesh triangle convention: grid diagonal from (0,0) to (1,1). See tile triangle indices.
export function sampleHeight(x,z){
 const s=SITE.step,ix=Math.floor(x/s)*s,iz=Math.floor(z/s)*s;
 const u=(x-ix)/s,v=(z-iz)/s,a=elevation(ix,iz),b=elevation(ix+s,iz),c=elevation(ix,iz+s),d=elevation(ix+s,iz+s);
 return u>=v?a+(b-a)*u+(d-b)*v:a+(d-c)*u+(c-a)*v;
}
function materialWeights(x,z,h){
 const {inland:d,head,dunes,ridge}=landforms(x,z);
 const patch=noise(x,z,72),grain=noise(x,z,27);
 const wild=clamp(dunes*.75+ridge*.39+head*.32);
 const marram=smooth(.12,.67,patch+.38*grain)*wild;
 const gorse=smooth(.25,.65,noise(x+900,z-390,95)+.38*grain)*smooth(.19,.49,wild);
 const heather=smooth(.25,.68,-patch+.46*grain)*smooth(.18,.50,wild);
 const sand=(1-smooth(14+8*grain,27+9*patch,d))*(1-smooth(.28,.55,head));
 const rock=smooth(.35,.66,head)*(1-smooth(38+9*grain,69+15*patch,d));
 return {marram,gorse,heather,sand,rock,ridge};
}
export function visualMaterial(x,z,h=elevation(x,z)){
 if(h<0)return 'sea';
 if(h>85&&x>SITE.width)return 'mountain';
 const w=materialWeights(x,z,h);
 if(w.rock>.35)return 'rock';if(w.sand>.45)return 'sand';
 if(w.gorse>.55)return 'gorse';if(w.heather>.48)return 'heather';if(w.marram>.27)return 'marram';
 return w.ridge>.35?'ridge-grass':'grass';
}
const colors=Object.freeze({
 sea:[.16,.35,.40],sand:[.74,.65,.45],rock:[.43,.43,.39],
 marram:[.62,.57,.32],gorse:[.48,.46,.19],heather:[.43,.39,.34],
 'ridge-grass':[.35,.45,.25],grass:[.40,.49,.26],mountain:[.34,.40,.39]
});
export function groundColor(x,z,h=elevation(x,z)){
 if(h<0)return colors.sea;
 const w=materialWeights(x,z,h);
 let c=colors.grass.slice();
 const tint=(material,amount)=>{c=c.map((v,i)=>mix(v,colors[material][i],clamp(amount)))};
 tint('ridge-grass',w.ridge);
 tint('marram',w.marram*.95);tint('gorse',w.gorse*.80);tint('heather',w.heather*.55);
 tint('sand',w.sand);tint('rock',w.rock);
 // The distant hills carry muted dark rock/grass, not an alpine snow line.
 tint('mountain',smooth(100,325,h)*smooth(2200,3100,x)*(.85+.13*noise(x,z,160)));
 const variation=.045*noise(x,z,37)+.018*noise(x,z,12);
 return c.map((v,i)=>clamp(v+variation*(i===2?.75:1)));
}
export const viewpoints=Object.freeze([
 {id:'estate',name:'Estate aerial',mode:'aerial',x:1040,z:790,yaw:1.26,pitch:.52,distance:2150},
 {id:'headland',name:'Headland',mode:'ground',x:350,z:245,yaw:2.0,pitch:.02},
 {id:'dunes',name:'Dune valley',mode:'ground',x:950,z:925,yaw:1.85,pitch:.035},
 {id:'panorama',name:'Dune panorama',mode:'ground',x:950,z:1000,yaw:1.45,pitch:.015},
 {id:'lowland',name:'Inland valleys',mode:'ground',x:1430,z:1160,yaw:1.45,pitch:.015},
 {id:'ridge',name:'Inland ridge',mode:'ground',x:1570,z:265,yaw:4.08,pitch:-.045},
 {id:'shore',name:'Coastal edge',mode:'ground',x:605,z:1155,yaw:.7,pitch:.025},
 {id:'mountain',name:'Mountain outlook',mode:'ground',x:1570,z:265,yaw:1.55,pitch:.025}
]);
export function tileBounds(){
 const out=[];
 for(let z=0;z<SITE.depth;z+=SITE.tile)for(let x=0;x<SITE.width;x+=SITE.tile)
 out.push({x,z,width:Math.min(SITE.tile,SITE.width-x),depth:Math.min(SITE.tile,SITE.depth-z)});
 return out;
}
// The canonical study tile is simply a reusable Float32 sample window.
export function sampleTile({x,z,width,depth},step=SITE.step){
 if(![x,z,width,depth,step].every(Number.isFinite)||step<=0||width<=0||depth<=0||width%step||depth%step)throw Error('Invalid tile bounds');
 const cols=width/step+1,rows=depth/step+1,heights=new Float32Array(cols*rows);
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)heights[j*cols+i]=elevation(x+i*step,z+j*step);
 return {x,z,width,depth,step,cols,rows,heights};
}
