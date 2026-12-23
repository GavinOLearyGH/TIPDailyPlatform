import {dayUTC,addDay,loadWeather,validateWeather,playingWeather,compass,scenario} from './valentia.mjs';
const el=id=>document.getElementById(id);
let selected,token=0;
export function currentWeather(){if(!selected)throw Error('Choose an available set of conditions');return selected}
export function weatherTitle(w){return w.source==='review scenario'?'Review scenario':w.day+' · Valentia'}
function display(w){
 selected=w;const p=playingWeather(w);
 el('weather-title').textContent=w.source==='review scenario'?'Illustrative scenario · not real weather':w.day+' · 10 am Irish time'+(w.lockKind==='bootstrap'?' · first preview lock':' · locked forecast');
 el('weather-summary').textContent=w.sky[0].toUpperCase()+w.sky.slice(1)+' · '+w.temperatureC+'°C · '+(w.mph?compass(w.from)+' '+w.mph+' mph':'Calm')+(w.gust!==null&&w.gust>w.mph?' · gusts '+w.gust+' mph':'');
 el('weather-playing').textContent='Playing: '+p.mph+' mph'+(p.gust!==null?' / '+p.gust+' mph gusts':' · engine-model gusts')+' · '+p.precipitation+' turf · Stimp '+p.stimp+(p.capped?' · existing 25 mph engine limit':'');
 el('weather-rain').textContent=w.recentPrecipMm+' mm forecast precipitation ('+w.precipCoverageHours+'/24 hours covered).'+(w.precipCoverageHours<24?' Partial forecast coverage; no assumed dry turf.':'');
 el('weather-timestamp').textContent=w.source==='review scenario'?'Not an official forecast.':'Captured '+w.fetchedAt.replace('T',' ').slice(0,16)+' UTC; unchanged during play.';
 const list=el('weather-warnings-list');list.replaceChildren();el('weather-warnings').hidden=w.source==='review scenario';
 if(w.source!=='review scenario'){
  if(!w.warnings.length){const p=document.createElement('p');p.textContent='No warnings in the captured national feed.';list.append(p)}
  else for(const warning of w.warnings){const pre=document.createElement('pre');pre.textContent=JSON.stringify(warning,null,2);list.append(pre)}
  el('warning-time').textContent='National warning feed captured '+w.warningsFetchedAt.replace('T',' ').slice(0,16)+' UTC. For current real-world warnings consult Met Éireann.';
 }
 el('start').disabled=false;
}
export async function refreshWeather(){
 const my=++token,mode=el('weather-mode').value;selected=null;el('start').disabled=true;el('weather-title').textContent='Loading locked conditions…';for(const id of ['weather-summary','weather-playing','weather-rain','weather-timestamp'])el(id).textContent='';el('weather-warnings').hidden=true;
 try{
  let w;
  if(['atlantic','reverse','gale','calm'].includes(mode))w=scenario(mode);
  else{
   const day=addDay(dayUTC(),mode==='tomorrow'?1:0);
   // Same-day immutable first-preview copy is a fallback if archive cannot load.
   try{w=await loadWeather(day)}catch{}
   if(!w){try{const r=await fetch(new URL('./bootstrap.json',import.meta.url),{cache:'no-store'});if(r.ok){const b=await r.json();if(b.day===day)w=validateWeather(b,day)}}catch{}}
   if(!w)throw Error('No locked forecast for '+day+'. Choose a labelled review scenario, or try again later.');
  }
  if(my===token)display(w);
 }catch(e){if(my===token){el('weather-title').textContent=e.message;el('start').disabled=true}}
}
export function setupWeatherControls(){el('weather-mode').addEventListener('change',refreshWeather);return refreshWeather()}
