// TIPLinks Digital Terrain Study 0.1.0 — fictional metre-based world.
// This is authoring/visualisation data, not a Course Data Contract package.
export const SITE=Object.freeze({version:'0.1.0',width:2000,depth:1550,step:5,tile:250,datum:0,seed:20261221,north:'-Z',windFrom:'WSW'});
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
 const head= Math.exp(-sq((z-235)/310))*Math.exp(-sq((inland-135)/340));
 const dunes= Math.exp(-sq((inland-205)/250))*smooth(220,620,z);
 const ridge= Math.exp(-sq((x-1540)/510)-sq((z-270)/390));
 const lowland=smooth(400,1000,inland)*smooth(390,920,z);
 return {inland,head,dunes,ridge,lowland};
}
// Continuous analytic source. All tiles (including landscape outside the study
// envelope) sample the same field. No independently seeded per-hole geometry.
export function elevation(x,z){
 const {inland:d,head,dunes,ridge,lowland}=landforms(x,z);
 if(d<0)return Math.max(-18,d*.065);
 const land=smooth(0,65,d);
 const base=5.5+3.1*noise(x,z,360)+1.7*noise(x,z,145);
 const headland=head*(24+7*noise(x,z,130)+3.0*noise(x,z,55));
 // Wind-shaped, irregular ridges rather than circular mounds in a grid.
 const warp=32*noise(x,z,205)+16*noise(x,z,90);
 const wave=0.5+0.5*Math.sin((d+warp+26*Math.sin(z/125))/30);
 const duneHeight=dunes*(4+15*Math.pow(wave,2.0)+5.8*noise(x,z,105));
 const inlandRidge=ridge*(31+6*noise(x,z,270)+2.8*noise(x,z,105));
 const rolling=hill(x,z,1150,1190,410,370,6)+hill(x,z,1850,1030,280,460,4);
 const valley=hill(x,z,1010,470,160,250,4.4)+hill(x,z,1100,860,210,330,3);
 const micro=(.7+.7*dunes+.5*head)*noise(x,z,35)+.25*noise(x,z,17);
 // Rocky headland rises quicker than the sandy bay; the shore itself stays Y=0.
 const coastBlend=mix(land,smooth(0,36,d),head);
 return Math.max(0,coastBlend*(base+headland+duneHeight+inlandRidge+rolling-valley+micro));
}
// Shared sample interpolation uses the study mesh triangle convention: grid diagonal from (0,0) to (1,1). See tile triangle indices.
export function sampleHeight(x,z){
 const s=SITE.step,ix=Math.floor(x/s)*s,iz=Math.floor(z/s)*s;
 const u=(x-ix)/s,v=(z-iz)/s,a=elevation(ix,iz),b=elevation(ix+s,iz),c=elevation(ix,iz+s),d=elevation(ix+s,iz+s);
 return u>=v?a+(b-a)*u+(d-b)*v:a+(d-c)*u+(c-a)*v;
}
export function visualMaterial(x,z,h=elevation(x,z)){
 const {inland:d,head,dunes,ridge}=landforms(x,z);
 const grit=noise(x,z,44),mottle=noise(x,z,16);
 if(h<0)return 'sea';
 if(d<25+12*grit && head<.45)return 'sand';
 if(head>.42 && d<68+28*grit)return 'rock';
 if(dunes>.38 && grit+.37*mottle>.35)return 'marram';
 return ridge>.35?'ridge-grass':'grass';
}
const colors={
 sea:[.16,.35,.40],sand:[.74,.65,.45],rock:[.39,.40,.35],
 marram:[.58,.57,.30],'ridge-grass':[.37,.46,.25],grass:[.43,.51,.30]
};
export function groundColor(x,z,h=elevation(x,z)){
 const k=visualMaterial(x,z,h),c=colors[k];
 const variation=.065*noise(x,z,39)+.025*noise(x,z,12);
 return c.map((v,i)=>clamp(v+variation*(i===2?.75:1)));
}
export const viewpoints=Object.freeze([
 {id:'estate',name:'Estate aerial',mode:'aerial',x:1080,z:775,yaw:-.95,pitch:.66,distance:2350},
 {id:'headland',name:'Headland',mode:'ground',x:350,z:245,yaw:4.7,pitch:-.015},
 {id:'dunes',name:'Dune valley',mode:'ground',x:711,z:1054,yaw:5.65,pitch:-.015},
 {id:'lowland',name:'Open lowlands',mode:'ground',x:1430,z:1160,yaw:4.7,pitch:-.015},
 {id:'ridge',name:'Inland ridge',mode:'ground',x:1570,z:265,yaw:3.85,pitch:-.015},
 {id:'shore',name:'Coastal edge',mode:'ground',x:605,z:1155,yaw:4.7,pitch:-.015}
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
