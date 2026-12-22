import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {inflateSync} from 'node:zlib';
import {study} from '../atlantic/study.mjs';
import {installHeightPixels,draftHeight,elevation,sampleHeight,coastX,viewpoints,SITE} from '../atlantic/model.mjs';
// Decode the exact opaque RGB height encoding so Node tests exercise the same
// decoded terrain as the browser, rather than trusting the report numbers.
const bytes=await readFile(new URL('../atlantic/height-v04.png',import.meta.url));
const chunks=[];let width,height;
for(let p=8;p<bytes.length;){const n=bytes.readUInt32BE(p),type=bytes.toString('ascii',p+4,p+8),q=p+8;
 if(type==='IHDR'){width=bytes.readUInt32BE(q);height=bytes.readUInt32BE(q+4);assert.equal(bytes[q+8],8);assert.equal(bytes[q+9],2);assert.equal(bytes[q+12],0)}
 if(type==='IDAT')chunks.push(bytes.subarray(q,q+n));p+=n+12;
}
const raw=inflateSync(Buffer.concat(chunks)),stride=width*3,rgba=new Uint8Array(width*height*4);let prev=new Uint8Array(stride);
function paeth(a,b,c){const p=a+b-c,e=Math.abs(p-a),f=Math.abs(p-b),g=Math.abs(p-c);return e<=f&&e<=g?a:f<=g?b:c}
for(let j=0;j<height;j++){const r=new Uint8Array(stride),off=j*(stride+1),filter=raw[off];assert.ok(filter<=4);for(let i=0;i<stride;i++){const a=i>=3?r[i-3]:0,b=prev[i],c=i>=3?prev[i-3]:0;
 r[i]=(raw[off+i+1]+[0,a,b,Math.floor((a+b)/2),paeth(a,b,c)][filter])&255}
 for(let i=0;i<width;i++){rgba.set(r.subarray(i*3,i*3+3),(j*width+i)*4);rgba[(j*width+i)*4+3]=255}prev=r
}
installHeightPixels(rgba,width,height);
test('approved source raster, extent and vertical datum',()=>{
 assert.equal(createHash('sha256').update(bytes).digest('hex'),study.dataSha256);assert.equal(width,1001);assert.equal(height,776);assert.equal(SITE.width,2000);assert.equal(SITE.depth,1550);
 assert.equal(study.routes[6].yards+study.routes[7].yards+study.routes[8].yards+study.routes[9].yards,1448);
 for(let x=0;x<=2000;x+=40)for(let z=0;z<=1550;z+=50)assert.ok(Number.isFinite(elevation(x,z)));
});
test('headland, bay and inlet present on the actual rendered terrain field',()=>{
 assert.ok(coastX(300)<study.priorShore[150]-25);
 assert.ok(coastX(423)>study.priorShore[211]+25);
 assert.ok(coastX(1016)>study.priorShore[508]+100);
 for(let z=140;z<=1110;z+=5){const s=coastX(z);assert.ok(elevation(s-5,z)<0,'water '+z);assert.ok(elevation(s+8,z)>0,'land '+z)}
 for(const v of viewpoints.filter(v=>v.mode==='ground'))assert.ok(sampleHeight(v.x,v.z)>1,v.name);
});
test('approved full-width fairway envelope grades, dry land and separate sample footprints',()=>{
 const owner=new Set;
 for(const [n,r] of Object.entries(study.routes)){
  const slopes=[];
  for(const [j,lo,hi] of r.fairwaySampleRuns)for(let i=lo;i<hi;i++){
   const x=i*2,z=j*2,h=draftHeight(x,z),key=j*width+i;
   assert.ok(!owner.has(key));owner.add(key);assert.ok(h>0,'dry envelope');
   const grade=100*Math.hypot(draftHeight(x+2,z)-draftHeight(x-2,z),draftHeight(x,z+2)-draftHeight(x,z-2))/4;
   assert.ok(grade<20,'grade at '+n+' '+x+','+z+' = '+grade);slopes.push(grade)
  }
  slopes.sort((a,b)=>a-b);assert.ok(Math.abs(slopes[Math.floor(slopes.length*.9)]-r.gradeP90)<.5,'p90 check '+n);
  assert.ok(Math.abs(draftHeight(...r.tee)-r.teeElevation)<.03);assert.ok(Math.abs(draftHeight(...r.green)-r.greenElevation)<.03);
 }
});
test('continuous mesh shared tiles and isolated preview imports',async()=>{
 for(const [x,z] of [[500,300],[500,500],[1000,1000],[1500,500],[1999,1200]]){
  assert.ok(Math.abs(elevation(x-.001,z)-elevation(x+.001,z))<.01);assert.ok(Math.abs(sampleHeight(x,z-.001)-sampleHeight(x,z+.001))<.01)
 }
 // None of the protected game/runtime source directories may import the study.
 const {readdir}=await import('node:fs/promises');
 for(const dir of ['engine','gameplay','tiplinks','construction','courses','lab','vendor']){
  const root=new URL('../'+dir+'/',import.meta.url);
  for(const file of await readdir(root,{recursive:true})){if(!String(file).endsWith('.mjs')||dir==='tiplinks'&&['atlantic-v04-terrain.mjs','atlantic-holes-v04.mjs'].includes(String(file)))continue;const t=await readFile(new URL(String(file),root),'utf8');assert.ok(!/from\s+['"][^'"]*atlantic\//.test(t),dir+'/'+file)}
 }
});
