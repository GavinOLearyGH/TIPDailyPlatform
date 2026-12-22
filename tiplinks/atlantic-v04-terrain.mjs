// Load the approved terrain raster into the shared V0.4 sampler. Browser and
// authoring use the identical PNG (no second terrain file or gameplay engine).
import {installHeightPixels,loadTerrain,sampleHeight} from '../atlantic/model.mjs';
export * from '../atlantic/model.mjs';
if(typeof document!=='undefined')await loadTerrain();
else{
 const {readFile}=await import('node:fs/promises'),{inflateSync}=await import('node:zlib');
 const bytes=await readFile(new URL('../atlantic/height-v04.png',import.meta.url));
 const chunks=[];let width,height;
 for(let p=8;p<bytes.length;){const n=bytes.readUInt32BE(p),type=bytes.toString('ascii',p+4,p+8),q=p+8;
  if(type==='IHDR'){width=bytes.readUInt32BE(q);height=bytes.readUInt32BE(q+4);if(bytes[q+8]!==8||bytes[q+9]!==2||bytes[q+12]!==0)throw Error('Unsupported terrain encoding')}
  if(type==='IDAT')chunks.push(bytes.subarray(q,q+n));p+=n+12;
 }
 const raw=inflateSync(Buffer.concat(chunks)),stride=width*3,rgba=new Uint8Array(width*height*4);let prev=new Uint8Array(stride);
 function paeth(a,b,c){const p=a+b-c,e=Math.abs(p-a),f=Math.abs(p-b),g=Math.abs(p-c);return e<=f&&e<=g?a:f<=g?b:c}
 for(let j=0;j<height;j++){const r=new Uint8Array(stride),off=j*(stride+1),filter=raw[off];if(filter>4)throw Error('Unsupported PNG filter');for(let i=0;i<stride;i++){const a=i>=3?r[i-3]:0,b=prev[i],c=i>=3?prev[i-3]:0;r[i]=(raw[off+i+1]+[0,a,b,Math.floor((a+b)/2),paeth(a,b,c)][filter])&255}
 for(let i=0;i<width;i++){rgba.set(r.subarray(i*3,i*3+3),(j*width+i)*4);rgba[(j*width+i)*4+3]=255}prev=r}
 installHeightPixels(rgba,width,height);
}

// H6's sea-facing shoulder is cut into the approved headland, not a camera
// override. Wide, directional fallaway beyond the green preserves the
// putting contours and original coastline; it removes only the sightline hump.
const sm=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
export function playableHeight(x,z){
 const h=sampleHeight(x,z),d=248-x;
 const cut=5.1*sm((d-8)/27)*(1-sm((d-43)/23))*Math.exp(-(((z-322)/37)**2));
 return h-Math.min(cut,Math.max(0,h-2.5));
}
