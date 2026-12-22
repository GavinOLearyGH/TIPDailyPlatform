import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {createPreviewServer} from '../scripts/preview.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const server=createPreviewServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/TIPDailyPlatform/';
let browser;
try{
 browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,serviceWorkers:'block'});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+'tiplinks/');await page.waitForFunction(()=>document.documentElement.dataset.labState==='ready',{},{timeout:90000});
 // Diagnostic harness runs against the actual published modules, not an
 // alternate renderer or a position-changing feature in the published game.
 const result=await page.evaluate(async()=>{
  const [{createLabCatalog},{createRenderer,makeAtlas,Physics},{shotViewCamera},{frame},{contains,edgeDistance}]=await Promise.all([
   import('../construction/provider.mjs'),import('../engine/releases/0.1.0/index.mjs'),import('../gameplay/cameras.mjs'),import('../tiplinks/opening-six-landforms-v1.mjs'),import('../construction/geometry.mjs')]);
  const sheet=document.createElement('canvas');sheet.width=800;sheet.height=4*580;
  const ctx=sheet.getContext('2d');ctx.fillStyle='#f3f0e7';ctx.fillRect(0,0,sheet.width,sheet.height);ctx.font='16px sans-serif';
  const images=[],positions=[];
  for(const [col,version] of ['12','13'].entries()){
   const [{clusterData},world]=await Promise.all([import('../tiplinks/cluster-v'+(col?16:15)+'.generated.mjs'),import('../tiplinks/architectural-integration-cluster-v'+version+'.mjs')]);
   const cat=await createLabCatalog(clusterData),a=await cat.open({slug:'tiplinks-hole-3',teeId:'standard',pinId:'centre'}),v=world.clusterView(a,cat);
   const canvas=document.createElement('canvas');canvas.style.cssText='display:block;width:390px;height:540px;position:fixed;inset:0;max-width:none;max-height:none;';document.body.replaceChildren(canvas);
   const renderer=createRenderer(canvas,v.renderCourse,makeAtlas(a.course,v),v,{sky:'clear',day:'2027-03-14'},{flagColor:a.geometry.flagColor});
   const f=frame(world.sources[2]),ring=a.geometry.surfaces.green[0],pin=a.slot.pinPosition;
   for(const [i,[angle,turn]] of [[0,0],[-35,0],[30,0],[0,Math.PI*.66]].entries()){
    const rad=angle*Math.PI/180,point=d=>f.toHole(d*Math.cos(rad),d*Math.sin(rad));
    let lo=0,hi=40;for(let k=0;k<24;k++){let m=(hi+lo)/2;if(contains(point(m),ring))lo=m;else hi=m;}
    const [x,z]=point((lo+hi)/2+2);const ball=Physics.newBall({x,z},a.course.ground);
    const h=Math.atan2(pin.z-z,pin.x-x)+turn,cam=shotViewCamera({ball,visible:renderer.ballPosition(ball),ground:a.course.ground,heading:h,putting:false,active:false});
    const aim={x:x+16*Math.cos(h),z:z+16*Math.sin(h)};aim.y=a.course.ground(aim.x,aim.z);
    renderer.frame({...cam,ball,pin,aim,greenGrid:false,time:0});
    const gl=canvas.getContext('webgl'),pix=new Uint8Array(4*canvas.width*canvas.height);gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,pix);
    let bright=0;for(let j=0;j<pix.length;j+=4)if(pix[j]+pix[j+1]+pix[j+2]>100)bright++;
    if(bright<canvas.width*canvas.height*.5||!cam.eye.every(Number.isFinite))throw Error('Non-rendering rear fringe camera '+version+'/'+i);
    // Copy WebGL pixels directly. The preview's CSP disallows loading data
    // URLs as images, and the default WebGL framebuffer is transient.
    const copy=document.createElement('canvas');copy.width=canvas.width;copy.height=canvas.height;
    const bytes=new Uint8ClampedArray(pix.length),stride=4*canvas.width;
    for(let y=0;y<canvas.height;y++)bytes.set(pix.subarray(y*stride,(y+1)*stride),(canvas.height-1-y)*stride);
    copy.getContext('2d').putImageData(new ImageData(bytes,canvas.width,canvas.height),0,0);
    images.push(copy.toDataURL('image/png'));
    ctx.fillStyle='#15261c';ctx.fillText('V1.'+version.slice(1)+' · '+['Rear, toward pin','Rear-left, toward pin','Rear-right, toward pin','Rear, across dune join'][i],col*400+5,i*580+21);
    ctx.drawImage(copy,col*400+5,i*580+28,390,540);
    positions.push({version,angle,turn,x,z,lie:a.course.surface(x,z),distanceFt:Math.hypot(x-pin.x,z-pin.z)/.3048,bandDistance:edgeDistance([x,z],ring)});
   }
   canvas.getContext('webgl').getExtension('WEBGL_lose_context')?.loseContext();
  }
  return {images,positions,sheet:sheet.toDataURL('image/png')};
 });
 for(let i=0;i<4;i++){
  const a=result.positions[i],b=result.positions[i+4];assert.equal(a.x,b.x);assert.equal(a.z,b.z);
  assert.equal(a.lie,b.lie);assert.ok(a.bandDistance>1&&a.bandDistance<3);assert.notEqual(result.images[i],result.images[i+4]);
 }
 assert.deepEqual(errors,[]);console.log('PASS four matched mobile-height rear recovery views in both revisions',result.positions);
 if(process.env.SEAM_SCREENSHOTS){await mkdir(process.env.SEAM_SCREENSHOTS,{recursive:true});await writeFile(process.env.SEAM_SCREENSHOTS+'/summit-fringe-before-after.png',Buffer.from(result.sheet.split(',')[1],'base64'));}
}finally{await browser?.close();await new Promise(r=>server.close(r))}
