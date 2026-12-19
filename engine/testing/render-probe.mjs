// Local browser test only. Independent generic mathematical planes, not course packages.
import {createCourse,createRound,makeAtlas,createRenderer,Controls} from '../releases/0.1.0/index.mjs';
const rect=(a,b,c,d)=>'M '+a+' '+b+' L '+c+' '+b+' L '+c+' '+d+' L '+a+' '+d+' Z';
function sample(id,slope,color){
 const definition={plan:{metresPerUnit:1},bounds:{minX:-10,maxX:14,minZ:-10,maxZ:10},shapes:{fairway:rect(-10,-10,14,10),green:rect(-3,-3,8,3),tee:rect(-4,-2,-3,2)},pathWidth:0,paths:[],
 tees:[{id:'t',x:-2,z:0}],pins:[{id:'p',x:4,z:0}],terrain:{baseRipple:0,rippleLength:1,bunkerDepth:0,bunkerBlend:1},green:{center:[3,0],blend:[12,12],front:-3,depth:11,backToFrontRise:slope},scenery:{trees:[]},bearing:0};
 const course=createCourse(definition),round=createRound(course),canvas=document.getElementById(id),atlas=makeAtlas(course);
 const renderer=createRenderer(canvas,course,atlas,undefined,{sky:'clear',day:'2027-03-14'},{flagColor:color});
 const pin=round.settings.pin,ball=round.state.ball;
 const camera=Controls.shotCamera(ball,course.ground,0,true,false);
 renderer.frame({...camera,ball,pin,aim:{x:pin.x,z:pin.z,y:course.ground(pin.x,pin.z),near:true},greenGrid:true,puttingView:true,time:200});
 const gl=canvas.getContext('webgl'),pixels=new Uint8Array(canvas.width*canvas.height*4);
 gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
 const colors=new Set();for(let i=0;i<pixels.length;i+=64)colors.add(pixels[i]+','+pixels[i+1]+','+pixels[i+2]);
 const point=renderer.project({x:pin.x,y:course.ground(pin.x,pin.z),z:pin.z});
 if(gl.getError()!==gl.NO_ERROR||colors.size<12||!point||![point.x,point.y].every(Number.isFinite))throw Error('Renderer did not produce valid surface pixels');
 return {colors:colors.size,point,width:canvas.width,height:canvas.height};
}
try{
 const a=sample('a',0,[.9,.95,1]),b=sample('b',.2,[.8,.7,.3]);
 document.querySelector('#result').textContent=JSON.stringify({a,b});document.documentElement.dataset.engineRendered='true';
}catch(e){document.querySelector('#result').textContent=e.stack;document.documentElement.dataset.engineRendered='error';throw e}
