import {mountTipLinksHeader} from './header.mjs';
import {holes} from './scorecard.generated.mjs';
import {courseDay,roundPlan,holeRange} from './round-formats.mjs';
import {playingWeather,compass} from '../weather/valentia.mjs';
import {lockedRoundWeather,noForecast,roundLaunchHref} from './locked-round-weather.mjs';
import {store} from './round-resume-ui.mjs';
mountTipLinksHeader(document.getElementById('header'));
const $=id=>document.getElementById(id),day=courseDay();
const fmt=n=>n.toLocaleString('en-US');
async function homeWeather(){
 const panel=$('today-weather');if(!panel)return;
 const w=await lockedRoundWeather(day);
 if(!w){$('weather-home-status').textContent=noForecast;return}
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
 const button=$('format-continue'),status=$('format-status'),practice=$('format-practice');
 let loading=true,weather=null,selected='18';
 const display=id=>{const p=roundPlan(id,day,holes);return holeRange(p)+' · Par '+p.par+' · '+fmt(p.yards)+' yd'};
 for(const id of ['1','3','9-front','9-back','18'])$('format-data-'+id).textContent=display(id);
 const update=()=>{
  const raw=form.querySelector('input[name=format]:checked')?.value??'18',nine=form.querySelector('input[name=nine]:checked')?.value??'front';
  selected=raw==='9'?'9-'+nine:raw;
  $('nine-options').hidden=raw!=='9';
  const p=roundPlan(selected,day,holes);
  button.textContent=p.title;
  const info=store.read(),stale=courseDay()!==day;
  button.disabled=loading||!weather||info.kind!=='empty'||stale;
  status.textContent=info.kind==='unavailable'?'Browser storage is unavailable. You can still play in Practice.':info.kind!=='empty'?'Resume or discard your saved round before starting another.':stale?'The course day has changed. Refresh to choose today’s round.':loading?'Checking today’s playing conditions…':!weather?noForecast:'';
  status.hidden=!status.textContent;
  practice.hidden=info.kind!=='unavailable'&&(loading||!!weather);
 };
 form.addEventListener('change',update);
 window.addEventListener('storage',update);window.addEventListener('pageshow',update);
 const saved=document.querySelector('[data-saved-round]');
 if(saved)new MutationObserver(update).observe(saved,{attributes:true,attributeFilter:['hidden']});
 button.addEventListener('click',()=>{
  update();
  if(courseDay()!==day){location.reload();return}
  if(!button.disabled)location.assign(roundLaunchHref(selected,day));
 });
 update();
 lockedRoundWeather(day).then(w=>{weather=w;loading=false;update()});
}
