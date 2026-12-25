// Read the exact same immutable day lock for homepage, format selection and play.
// Never use an earlier day or an illustrative scenario as today's forecast.
import {loadWeather,validateWeather} from '../weather/valentia.mjs';
export async function lockedRoundWeather(day,fetcher=fetch){
 let record;
 try{record=await loadWeather(day,fetcher)}catch{}
 if(record?.source==='Met Éireann')return record;
 try{
  const r=await fetcher(new URL('../weather/bootstrap.json',import.meta.url),{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(7000)});
  if(r.ok){const w=validateWeather(await r.json(),day);if(w.source==='Met Éireann')return w}
 }catch{}
 return null;
}
export const noForecast='Today’s locked forecast is not available yet. You can still play in Practice.';
export function roundLaunchHref(format,day){return '../tiplinks-round/?format='+encodeURIComponent(format)+'&day='+encodeURIComponent(day)}
export function reviewRequested(search){
 const p=new URLSearchParams(search);return p.getAll('review').length===1&&p.get('review')==='1';
}
export function launchDayMatches(search,day){
 const p=new URLSearchParams(search);return !p.has('day')||p.getAll('day').length===1&&p.get('day')===day;
}
