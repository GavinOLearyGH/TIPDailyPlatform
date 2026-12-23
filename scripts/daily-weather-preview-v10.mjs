import {mkdir,readFile,writeFile,copyFile} from 'node:fs/promises';
import {join} from 'node:path';
export async function publishDailyWeather(root,dist){
 const copy=async(path)=>{await mkdir(join(dist,path.split('/').slice(0,-1).join('/')),{recursive:true});await copyFile(join(root,path),join(dist,path))};
 for(const p of ['weather/valentia.mjs','weather/preview.mjs','weather/bootstrap.json','weather/weather.css'])await copy(p);
 const patch=(s,a,b)=>{if(!s.includes(a))throw Error('Weather adapter hook missing: '+a.slice(0,100));return s.replace(a,b)};
 // A separate derived provider uses the exact same validated geometry,
 // contract/session APIs and physics. All legacy practice providers unchanged.
 let provider=await readFile(join(dist,'construction/provider.mjs'),'utf8');
 provider="import {validateWeather,playingWeather,identity,localWind} from '../weather/valentia.mjs';\n"+provider;
 provider=patch(provider,"sessionId='lab-practice'})","sessionId='lab-practice',weatherRecord})");
 provider=patch(provider,"const direction=m.frame.northHeadingRadians+3*Math.PI/8;","const record=validateWeather(weatherRecord),weather=playingWeather(record),weatherSha=await identity(record); stimp=weather.stimp; precipitation=weather.precipitation; windModel=Wind.windModel;\n  const direction=m.frame.northHeadingRadians+3*Math.PI/8;");
 provider=patch(provider,"windVector:{x:v[0],y:0,z:v[1]}","windVector:localWind(record,m.frame.northHeadingRadians)");
 provider=patch(provider,"snapshotId:'lab-'+wind+'-'+windModel+'-'+stimp+'-'+pinId+'-'+precipitation","snapshotId:'valentia-'+weatherSha.slice(0,40)+'-'+pinId");
 provider=patch(provider,"clock:C.challengeWindow('2027-03-14',m.timeZone)","clock:C.challengeWindow(record.day,m.timeZone)");
 provider=patch(provider,"seed:windModel==='fixed'?'lab-fixed':'lab-gust',temperatureC:15","seed:'valentia-'+weatherSha,temperatureC:record.temperatureC");
 provider=patch(provider,"},{at:AT});","},{at:record.day+'T12:00:00.000Z'});");
 provider=patch(provider,"mph<=25","mph<=25+1e-9");
 provider=patch(provider,"const session=createSession","setup.windProfile.mph=weather.mph; setup.windProfile.windSeed='valentia-'+weatherSha; if(weather.gust!==null)setup.windProfile.gustMph=weather.gust; setup.dailyWeather=weather.dailyWeather;\n  const session=createSession");
 provider=patch(provider,"geometry:g,context,conditions,slot,course,setup,session,animationRound","geometry:g,context,conditions,slot,course,setup,session,animationRound,weatherRecord:record,weatherSha");
 await writeFile(join(dist,'construction/provider-valentia.mjs'),provider);
 let controller=await readFile(join(dist,'lab/main-tiplinks-estate-vegetation.mjs'),'utf8');
 controller="import {currentWeather,setupWeatherControls,weatherTitle} from '../weather/preview.mjs';\n"+controller;
 controller=controller.replaceAll('tiplinks-estate-vegetation','tiplinks-daily-weather').replaceAll('../construction/provider.mjs','../construction/provider-valentia.mjs');
 controller=patch(controller,"{sky:lastSetup.precipitation==='wet'?'rain':'clear',day:'2027-03-14'}","{sky:active.weatherRecord.sky,day:active.weatherRecord.day}");
 controller=patch(controller,"text('hole-title',candidate.pkg.manifest.displayName);","text('hole-title',candidate.pkg.manifest.displayName);text('game-weather',weatherTitle(candidate.weatherRecord));");
 controller=patch(controller,"wind:el('wind').value,windModel:el('wind-model').value,precipitation:el('precipitation').value","wind:el('wind').value,windModel:el('wind-model').value,precipitation:el('precipitation').value,weatherRecord:currentWeather()");
 // On return preserve the selected locked setup; no refetch until explicit selection.
 controller=patch(controller,"document.documentElement.dataset.labState='ready'}catch(e){text('setup-status','Course validation failed: '","await setupWeatherControls();document.documentElement.dataset.labState='ready'}catch(e){text('setup-status','Course validation failed: '");
 await writeFile(join(dist,'lab/main-tiplinks-daily-weather.mjs'),controller);
 let html=await readFile(join(dist,'tiplinks-estate-vegetation/index.html'),'utf8');
 html=html.replaceAll('main-tiplinks-estate-vegetation.mjs','main-tiplinks-daily-weather.mjs')
 .replace("connect-src 'none'","connect-src 'self' https://raw.githubusercontent.com")
 .replace('Full Estate Landscape & Visual Identity V1.0 · Phase D','Daily Weather & Atlantic Playing Conditions V1.0')
 .replace('Play all eighteen holes in sequence, or choose any hole. After holing out, continue to the next hole with the same practice conditions.','Play all eighteen holes with one locked Valentia forecast, or choose an illustrative weather scenario.')
 .replace('<span>Practice</span></div>','<span id="game-weather">Atlantic practice</span></div>')
 .replace('</head>','<link rel="stylesheet" href="../weather/weather.css">\n</head>');
 const card=`<section class="tip-card weather-card" aria-labelledby="weather-heading"><h2 id="weather-heading">Atlantic playing conditions</h2><p>Valentia Observatory, County Kerry · weather reference only</p><label>Conditions<select id="weather-mode"><option value="today">Today's locked forecast (UTC course day)</option><option value="tomorrow">Tomorrow's forecast preview</option><optgroup label="Illustrative review scenarios"><option value="atlantic">Atlantic breeze</option><option value="reverse">Easterly &amp; dry</option><option value="gale">Strong wind &amp; rain</option><option value="calm">Calm &amp; dry</option></optgroup></select></label><strong id="weather-title" role="status">Loading locked conditions…</strong><p id="weather-summary"></p><p id="weather-playing"></p><p class="muted" id="weather-rain"></p><p class="muted" id="weather-timestamp"></p><details id="weather-warnings" hidden><summary>Met Éireann weather warnings (captured)</summary><p id="warning-time"></p><div id="weather-warnings-list"></div></details><p class="muted weather-source">Copyright Met Éireann · Source: <a href="https://www.met.ie/">met.ie</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> with weather warnings condition. Adapted for virtual golf; Met Éireann does not accept liability for errors, omissions, availability, or loss or damage arising from use. <a href="https://www.met.ie/warnings-today.html">Current official warnings</a>.</p><p><a href="../tiplinks-estate-vegetation/">Custom practice conditions</a></p></section>`;
 html=patch(html,'<p><a href="../estate-vegetation/">',card+'<p><a href="../estate-vegetation/">');
 html=patch(html,'<label>Wind<select id="wind">','<label hidden>Wind<select id="wind">');
 html=patch(html,'<label>Wind behaviour<select','<label hidden>Wind behaviour<select');
 html=patch(html,'<label>Green speed<select','<label hidden>Green speed<select');
 html=patch(html,'<label>Ground<select','<label hidden>Ground<select');
 html=patch(html,'id="start" class=','id="start" disabled class=');
 await mkdir(join(dist,'tiplinks-daily-weather'),{recursive:true});
 await writeFile(join(dist,'tiplinks-daily-weather/index.html'),html);
}
