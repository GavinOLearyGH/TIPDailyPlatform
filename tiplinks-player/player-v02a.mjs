import {mountTipLinksHeader} from './header.mjs';
import {holes} from './scorecard.generated.mjs';
import {courseDay,roundPlan,holeRange} from './round-formats.mjs';
import {loadWeather,validateWeather,playingWeather,compass} from '../weather/valentia.mjs';
mountTipLinksHeader(document.getElementById('header'));
const $=id=>document.getElementById(id),day=courseDay();
const fmt=n=>n.toLocaleString('en-US');
async function homeWeather(){
 const panel=$('today-weather');if(!panel)return;
 let w;
 try{w=await loadWeather(day)}catch{}
 if(!w){try{const r=await fetch(new URL('../weather/bootstrap.json',import.meta.url),{cache:'no-store'});if(r.ok){const b=await r.json();if(b.day===day)w=validateWeather(b,day)}}catch{}}
 if(!w||w.source!=='Met Éireann'){ $('weather-home-status').textContent='No locked forecast for '+day+' yet. You can still play with custom practice conditions.';return }
 const p=playingWeather(w);
 $('weather-home-status').textContent=day+' · 10 am Irish time'+(w.lockKind==='bootstrap'?' · first preview lock':' · locked forecast');
 $('weather-home-wind').textContent=(p.mph?compass(w.from)+' '+p.mph+' mph':'Calm')+(p.capped?'*':'');
 $('weather-home-temp').textContent=w.temperatureC+'°C';
 $('weather-home-sky').textContent=w.sky;
 $('weather-home-stimp').textContent='Stimp '+p.stimp;
 $('weather-home-ground').textContent=p.precipitation+' turf';
 $('weather-home-grid').hidden=false;$('weather-home-cap').hidden=!p.capped;
 $('weather-home-attribution').hidden=false;
}
void homeWeather();
const form=$('format-picker');
if(form){
 const display=(id)=>{const p=roundPlan(id,day,holes);return holeRange(p)+' · Par '+p.par+' · '+fmt(p.yards)+' yd'};
 for(const id of ['1','3','9-front','9-back','18'])$('format-data-'+id).textContent=display(id);
 $('round-day').textContent=day+' · UTC course day';
 const update=()=>{const raw=form.querySelector('input[name=format]:checked')?.value??'18',nine=form.querySelector('input[name=nine]:checked')?.value??'front',id=raw==='9'?'9-'+nine:raw;
  $('nine-options').hidden=raw!=='9';const p=roundPlan(id,day,holes);
  $('selected-format').textContent=p.title;$('selected-lineup').textContent=display(id);
  $('format-continue').href='../tiplinks-daily-weather/?format='+encodeURIComponent(id);
 };
 form.addEventListener('change',update);update();
}
