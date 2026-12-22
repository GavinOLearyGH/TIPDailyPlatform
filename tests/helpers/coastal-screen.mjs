import {shotViewCamera} from '../../gameplay/cameras.mjs';
import {shoreAt} from '../../tiplinks/coastal-landscape.mjs';
const norm=p=>{const n=Math.hypot(...p);return p.map(x=>x/n)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],heading=(a,b)=>Math.atan2(b.z-a.z,b.x-a.x);
export function screenSea(v,m,p,angle){let {eye,target}=shotViewCamera({ball:{...p,y:v.ground(p.x,p.z)},ground:v.ground,heading:angle,putting:false,active:false});const f=norm(target.map((x,i)=>x-eye[i])),r=norm(cross(f,[0,1,0])),up=cross(r,f);let count=0;
 for(let j=0;j<49;j++)for(let i=0;i<31;i++){const sx=(2*(i+.5)/31-1)*.65/1.72,sy=(1-2*(j+.5)/49)/1.72,ds=f.map((x,k)=>x+sx*r[k]+sy*up[k]);const t=(-m.spec.transform.translation.y-eye[1])/ds[1];if(ds[1]>=0||t<=0||t>=700)continue;const q=eye.map((x,k)=>x+t*ds[k]),w=m.toWorld(q[0],q[2],q[1]);if(w.x<0||w.x>2000||w.z<0||w.z>1550||w.x>=shoreAt(w.z)-5||q[0]<v.bounds.minX||q[0]>v.bounds.maxX||q[2]<v.bounds.minZ||q[2]>v.bounds.maxZ)continue;let ok=true;for(let k=1;k<Math.ceil(t/2);k++){let f=k/Math.ceil(t/2),[x,y,z]=eye.map((x,l)=>x+f*t*ds[l]);if(y<v.ground(x,z)-.005){ok=false;break}}if(ok)count++;}
 return count/(31*49)*100;
}
