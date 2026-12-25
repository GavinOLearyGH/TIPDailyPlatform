import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve, extname, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {pathToFileURL} from 'node:url';
const dist=fileURLToPath(new URL('../dist/',import.meta.url));
const prefix='/TIPDailyPlatform/';
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.mjs':'application/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.ico':'image/x-icon'};
export function createPreviewServer(){
 return createServer(async (req,res)=>{
  try{
   if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);res.end();return;}
   const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
   if(path==='/TIPDailyPlatform'){res.writeHead(302,{Location:prefix});res.end();return;}
   if(!path.startsWith(prefix)||path.includes('\\')||path.includes('\0')) throw Error('Invalid path');
   let asset=resolve(dist,path.slice(prefix.length)+(path.endsWith('/')?'index.html':''));
   if(!asset.startsWith(resolve(dist)+sep)||!(await stat(asset)).isFile()) throw Error('Invalid asset');
   res.writeHead(200,{'Content-Type':mime[extname(asset)]??'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
   res.end(req.method==='HEAD'?undefined:await readFile(asset));
  }catch{
   res.writeHead(404,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});
   res.end(req.method==='HEAD'?undefined:await readFile(resolve(dist,'404.html')));
  }
 });
}
if(process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href){
 const port=Number(process.env.PORT??4173);
 createPreviewServer().listen(port,'127.0.0.1',()=>console.log('TIPDailyPlatform preview: http://127.0.0.1:'+port+prefix));
}
