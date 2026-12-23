// Platform-only weather policy. No physics or geometry changes.
import {digestJSON,frozenJSON} from '../vendor/tipcore-course/course/1.0.0/canonical.mjs';
export const LOCATION=Object.freeze({id:'valentia',name:'Valentia Observatory, County Kerry',latitude:51.9397,longitude:-10.2444,timeZone:'Europe/Dublin'});
export const FEED='https://raw.githubusercontent.com/GavinOLearyGH/TIPDailyPlatform/tiplinks-weather/weather-locks/';
export const MAX_WIND=25;
export const dayUTC=(at=new Date())=>at.toISOString().slice(0,10);
export const addDay=(d,n)=>new Date(Date.parse(d+'T12:00:00Z')+n*86400000).toISOString().slice(0,10);
const dateOK=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d+'T00:00:00Z'))&&dayUTC(new Date(d+'T00:00:00Z'))===d;
const finite=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
const iso=v=>typeof v==='string'&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString()===v;
const local=new Intl.DateTimeFormat('en-CA',{timeZone:LOCATION.timeZone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
export function forecastDayAt(instant){const f=Object.fromEntries(local.formatToParts(new Date(instant)).map(x=>[x.type,x.value]));return {day:f.year+'-'+f.month+'-'+f.day,hour:+f.hour,minute:+f.minute}}
const skies=['clear','partly cloudy','overcast','rain','snow','fog'];
export function validateWeather(w,day=w?.day){
 const fail=()=>{throw Error('Invalid Valentia conditions record')};
 if(!w||w.version!==1||w.locationId!==LOCATION.id||!dateOK(day)||w.day!==day||!['Met Éireann','review scenario'].includes(w.source)||!iso(w.forecastValidAt)||!iso(w.fetchedAt)||!finite(w.mph,0,200)||!finite(w.from,0,359.999999)||!(w.gust===null||finite(w.gust,w.mph,250))||!finite(w.temperatureC,-60,60)||!skies.includes(w.sky)||!finite(w.recentPrecipMm,0,1000)||!finite(w.precipCoverageHours,0,24)||!Array.isArray(w.precipIntervals)||w.precipIntervals.length>48||!Array.isArray(w.warnings)||w.warnings.length>100||!['scheduled','bootstrap','scenario'].includes(w.lockKind))fail();
 const t=forecastDayAt(w.forecastValidAt);if(t.day!==day||t.hour!==10||t.minute!==0)fail();
 if(w.source==='Met Éireann'){
  if(w.lockKind==='scenario'||!iso(w.modelCreatedAt)||!iso(w.warningsFetchedAt)||!(Date.parse(w.modelCreatedAt)<=Date.parse(w.fetchedAt)+60000)||Date.parse(w.fetchedAt)>=Date.parse(w.forecastValidAt)||!(w.lockKind==='bootstrap'?dayUTC(new Date(w.fetchedAt))===day:dayUTC(new Date(w.fetchedAt))===addDay(day,-1)))fail();
 }else if(w.lockKind!=='scenario')fail();
 const seen=new Set();for(const p of w.precipIntervals){if(!p||!iso(p.end)||!finite(p.mm,0,500)||seen.has(p.end))fail();seen.add(p.end)}
 if(JSON.stringify(w.warnings).length>120000||w.warnings.some(v=>!v||typeof v!=='object'||Array.isArray(v)))fail();
 return frozenJSON(w);
}
export async function identity(w){return digestJSON(validateWeather(w))}
export const compass=deg=>['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'][Math.round(deg/22.5)%16];
export function playingWeather(record){
 const w=validateWeather(record),mph=Math.min(MAX_WIND,w.mph),gust=w.gust===null?null:Math.min(MAX_WIND,w.gust);
 // Only sufficient prior rainfall coverage can establish dry turf. Rain/recent
 // known precipitation is sufficient to establish wetness. No invented totals.
 const snow=w.sky==='snow',rain=w.sky==='rain',wet=!snow&&(rain||w.recentPrecipMm>=2.25),dry=!snow&&!wet&&w.precipCoverageHours>=24&&w.recentPrecipMm<2.25;
 const precipitation=wet?'wet':dry?'dry':'neutral';
 const warmDry=dry&&w.temperatureC>=13&&w.sky!=='fog';
 const stimp=wet?(w.recentPrecipMm>=9.75?9:10):warmDry?(w.recentPrecipMm<=1&&mph>=5?13:12):11;
 // For incomplete coverage do not accidentally enable firm apron roll.
 const recentPrecipMm=dry||wet?w.recentPrecipMm:undefined;
 const dailyWeather={sky:w.sky,mph,...(recentPrecipMm===undefined?{}:{recentPrecipMm})};
 return Object.freeze({mph,gust,stimp,precipitation,dailyWeather,capped:w.mph>MAX_WIND||w.gust!==null&&w.gust>MAX_WIND});
}
export function localWind(record,north){const {mph}=playingWeather(record),angle=north+(record.from+180)*Math.PI/180;return {x:mph*.44704*Math.cos(angle),y:0,z:mph*.44704*Math.sin(angle)}}
export function scenario(kind,day=dayUTC()){
 let valid;for(const hour of [9,10,11]){const candidate=day+'T'+String(hour).padStart(2,'0')+':00:00.000Z';if(forecastDayAt(candidate).hour===10){valid=candidate;break}}
 const p={atlantic:{mph:17,from:247.5,gust:24,temperatureC:11,sky:'overcast',recentPrecipMm:4},reverse:{mph:14,from:90,gust:21,temperatureC:15,sky:'clear',recentPrecipMm:0},gale:{mph:38,from:210,gust:52,temperatureC:8,sky:'rain',recentPrecipMm:12},calm:{mph:0,from:270,gust:0,temperatureC:16,sky:'clear',recentPrecipMm:0}}[kind];
 if(!p)throw Error('Unknown review scenario');
 return validateWeather({version:1,locationId:LOCATION.id,day,source:'review scenario',lockKind:'scenario',forecastValidAt:valid,fetchedAt:valid,...p,precipCoverageHours:24,precipIntervals:[],warnings:[]});
}
export async function loadWeather(day,fetcher=fetch){
 if(!dateOK(day))throw Error('Invalid weather day');
 // Archive is separate from the static release; do not use last-known weather for a new day.
 const response=await fetcher(FEED+day+'.json',{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(7000)});
 if(response.status===404)return null;if(!response.ok)throw Error('Weather archive unavailable');
 return validateWeather(await response.json(),day);
}
