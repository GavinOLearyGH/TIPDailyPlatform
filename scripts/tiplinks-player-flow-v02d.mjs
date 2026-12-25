import {copyFile,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {replaceExactly} from './tiplinks-player-preview-v01.mjs';
export const flowAddedPaths=['lab/main-tiplinks-round-v02d.mjs','tiplinks-player/locked-round-weather.mjs','tiplinks-player/player-v02d.mjs','tiplinks-player/player-flow-v02d.css','tiplinks-player/practice-entry-v02d.mjs'];
export const flowChangedPaths=['app/main.mjs','tiplinks-estate-vegetation/index.html','tiplinks-play/index.html','tiplinks-practice/index.html','tiplinks-round/index.html'];
const style='<link rel="stylesheet" href="../tiplinks-player/player-flow-v02d.css">';
const stripDeveloper=html=>{
 const d=html.match(/<details class="developer-links">[\s\S]*?<\/details>/)?.[0];if(!d)throw Error('Missing developer resources');return replaceExactly(html,d,'');
};
export function flowController(source){
 const r=(a,b)=>{source=replaceExactly(source,a,b)};
 r("import {currentWeather,setupWeatherControls,weatherTitle} from '../weather/preview.mjs';",`import {currentWeather,setupWeatherControls,weatherTitle} from '../weather/preview.mjs';
import {lockedRoundWeather,noForecast,reviewRequested,launchDayMatches} from '../tiplinks-player/locked-round-weather.mjs';`);
 r("const resumeRequested=new URLSearchParams(location.search).getAll('resume').length===1&&new URLSearchParams(location.search).get('resume')==='1';",`const resumeRequested=new URLSearchParams(location.search).getAll('resume').length===1&&new URLSearchParams(location.search).get('resume')==='1';
const developerReview=reviewRequested(location.search)&&!resumeRequested;
document.body.dataset.reviewMode=String(developerReview);
function directHelp(message){
 text('setup-status',message);el('direct-round-help').hidden=false;
 document.documentElement.dataset.labState='ready';
}
async function launchDailyRound(){
 if(savedPanel.info.kind!=='empty'){directHelp('Resume or discard your saved round before starting another.');return}
 if(resumeRequested){directHelp('There is no saved round to restore.');return}
 if(!launchDayMatches(location.search,planDay)||courseDay()!==planDay){directHelp('The course day has changed. Choose today’s round.');return}
 text('setup-status','Preparing your round with today’s playing conditions…');
 const weather=await lockedRoundWeather(planDay);
 if(courseDay()!==planDay){directHelp('The course day has changed. Choose today’s round.');return}
 if(!weather){directHelp(noForecast);return}
 if(store.read().kind!=='empty'){savedPanel.refresh();directHelp('Resume or discard your saved round before starting another.');return}
 // Same immutable day and validated record as the player homepage.
 startRound(weather);
 if(!checkpoint)el('direct-round-help').hidden=false;
}`);
 r("if(resumeRequested&&savedPanel.info.kind==='valid'&&savedPanel.info.value.format===format){await resumeSavedRound()}else{await setupWeatherControls();document.documentElement.dataset.labState='ready'}",
 "if(resumeRequested&&savedPanel.info.kind==='valid'&&savedPanel.info.value.format===format){await resumeSavedRound()}else if(developerReview){await setupWeatherControls();document.documentElement.dataset.labState='ready'}else await launchDailyRound()");
 return source;
}
export async function publishTIPLinksPlayerFlow(root,dist){
 const read=p=>readFile(join(dist,p),'utf8'),write=(p,s)=>writeFile(join(dist,p),s);
 for(const p of flowAddedPaths.filter(p=>p.startsWith('tiplinks-player/')))await copyFile(join(root,p),join(dist,p));
 for(const path of ['tiplinks-estate-vegetation/index.html','tiplinks-play/index.html']){
  let html=await read(path);
  html=replaceExactly(html,path.startsWith('tiplinks-play/')?'../tiplinks-player/player-v02a.mjs?v=0.2b':'../tiplinks-player/player-v02a.mjs','../tiplinks-player/player-v02d.mjs');
  html=replaceExactly(html,'</head>',style+'\n</head>');
  if(path.startsWith('tiplinks-estate-vegetation/')){
   html=stripDeveloper(html);
   html=replaceExactly(html,'<div class="secondary-actions"><a class="destination" href="../tiplinks-practice/"><strong>Practice</strong><small>Choose a hole and conditions</small></a><a class="destination" href="../tiplinks-explore/"><strong>Explore the course</strong><small>Discover all 18 holes</small></a></div>','<a class="destination" href="../tiplinks-practice/"><strong>Practice</strong><small>Choose a hole and conditions</small></a>');
  }else{
   html=replaceExactly(html,'Choose a round format. Play 1 and Play 3 rotate with the course day.','Choose your round.');
   html=replaceExactly(html,'<p id="round-day" class="journey-muted"></p>','');
   const section=html.match(/<section class="format-review"[\s\S]*?<\/section>/)?.[0];if(!section)throw Error('Missing format review');
   html=replaceExactly(html,section,'<section class="format-review"><p id="format-status" class="journey-muted" role="status">Checking today’s playing conditions…</p><button id="format-continue" class="tip-button tip-button--primary tip-button--block" type="button" disabled>Play 18</button><a id="format-practice" class="tip-button tip-button--secondary tip-button--block" href="../tiplinks-practice/" hidden>Practice instead</a></section>');
  }
  await write(path,html);
 }
 let practice=stripDeveloper(await read('tiplinks-practice/index.html'));
 practice=replaceExactly(practice,'../tiplinks-player/entry-v02a.mjs','../tiplinks-player/practice-entry-v02d.mjs');
 practice=replaceExactly(practice,'<details id="technical">','<details id="technical" hidden>');
 practice=replaceExactly(practice,'</head>',style+'\n</head>');
 await write('tiplinks-practice/index.html',practice);
 let round=stripDeveloper(await read('tiplinks-round/index.html'));
 round=replaceExactly(round,'../lab/main-tiplinks-round-v02c.mjs','../lab/main-tiplinks-round-v02d.mjs');
 round=replaceExactly(round,'</head>',style+'\n</head>');
 round=replaceExactly(round,'<p id="setup-status" role="status">Preparing the course…</p>','<p id="setup-status" role="status">Preparing your round…</p><div id="direct-round-help" hidden><a class="tip-button tip-button--primary tip-button--block" href="../tiplinks-play/">Choose round</a><a class="tip-button tip-button--secondary tip-button--block" href="../tiplinks-practice/">Practice instead</a></div>');
 // Weather credit remains available in the collapsed scorecard and final results.
 const credit='<p class="muted weather-source">Forecast source: <a href="https://www.met.ie/">Met Éireann</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> with <a href="https://www.met.ie/warnings-today.html">weather warnings</a> condition. Adapted for virtual golf; Met Éireann accepts no liability for use.</p>';
 round=replaceExactly(round,'<p id="round-conditions"></p>','<p id="round-conditions"></p>'+credit);
 round=replaceExactly(round,'<p id="completed-conditions"></p>','<p id="completed-conditions"></p>'+credit);
 await write('tiplinks-round/index.html',round);
 await write('lab/main-tiplinks-round-v02d.mjs',flowController(await read('lab/main-tiplinks-round-v02c.mjs')));
}
