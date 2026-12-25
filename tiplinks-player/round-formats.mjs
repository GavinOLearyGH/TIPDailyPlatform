// Preview-only round plans. No attempts, score storage, competition or engine settings.
export const FORMAT_IDS=Object.freeze(['1','3','9-front','9-back','18']);
const mod=(a,b)=>((a%b)+b)%b;
export const courseDay=(date=new Date())=>date.toISOString().slice(0,10);
export function roundPlan(id,day,holes){
 const date=Date.parse(day+'T00:00:00Z');
 if(!FORMAT_IDS.includes(id)||!/^\d{4}-\d{2}-\d{2}$/.test(day)||!Number.isFinite(date)||courseDay(new Date(date))!==day)throw Error('Invalid round preview');
 if(holes.length!==18||holes.some((h,i)=>h.number!==i+1||!Number.isInteger(h.par)||!Number.isInteger(h.yards)))throw Error('Approved 18-hole scorecard required');
 const offset=Math.floor((date-Date.UTC(2026,11,24))/86400000);
 const [first,count,title]=id==='1'?[mod(offset,18),1,'Play 1']:id==='3'?[mod(offset,16),3,'Play 3']:id==='9-front'?[0,9,'Play 9 · Front nine']:id==='9-back'?[9,9,'Play 9 · Back nine']:[0,18,'Play 18'];
 const lineup=holes.slice(first,first+count);
 return Object.freeze({id,day,title,holes:Object.freeze(lineup),start:lineup[0].number,par:lineup.reduce((n,h)=>n+h.par,0),yards:lineup.reduce((n,h)=>n+h.yards,0)});
}
export const holeRange=p=>p.holes.length===1?'Hole '+p.start:'Holes '+p.start+'–'+p.holes.at(-1).number;
export function requestedFormat(search){
 const params=new URLSearchParams(search);
 return params.getAll('format').length===1&&FORMAT_IDS.includes(params.get('format'))?params.get('format'):null;
}
export function practiceEntry(search){
 const p=new URLSearchParams(search);
 if(p.getAll('practice').length>1||p.getAll('hole').length>1||p.has('practice')&&p.has('hole'))return {mode:'choose',start:1};
 const mode=p.get('practice'),h=p.get('hole');
 if(['front','back','all'].includes(mode))return {mode,start:mode==='back'?10:1};
 if(h&&/^(?:[1-9]|1[0-8])$/.test(h))return {mode:'choose',start:Number(h)};
 return {mode:'choose',start:1};
}
