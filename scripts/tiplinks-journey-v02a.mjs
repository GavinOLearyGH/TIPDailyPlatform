import {copyFile,mkdir,readFile,writeFile} from 'node:fs/promises';
import {join,dirname} from 'node:path';
import {pathToFileURL} from 'node:url';
import {replaceExactly} from './tiplinks-player-preview-v01.mjs';
export const journeyAddedPaths=['tiplinks-player/round-formats.mjs','tiplinks-player/player-v02a.mjs','tiplinks-player/entry-v02a.mjs','tiplinks-player/journey.css','tiplinks-player/scorecard.generated.mjs','tiplinks-player/estate-hero.jpg','tiplinks-play/index.html','tiplinks-practice/index.html','tiplinks-explore/index.html','lab/main-tiplinks-practice-v02a.mjs'];
const core='../vendor/tipcore-0.4.0/';
const devLinks='<details class="developer-links"><summary>Developer resources</summary><a href="../">Platform catalog</a><a href="../estate-vegetation/">Full estate landscape &amp; plan</a><a href="../course-development/">Course development playbook</a><a href="../marketing-partnerships/">Marketing &amp; partnerships</a></details>';
const html=(title,description,body)=>`<!doctype html>
<html lang="en" data-tip-focus="0.1.4" data-tip-theme="heritage"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex, nofollow"><meta name="theme-color" content="#F5F2E9">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src 'self' https://raw.githubusercontent.com; worker-src 'none'; base-uri 'none'; form-action 'none'; object-src 'none'; frame-src 'none'">
<title>${title} | The Irish Par</title><meta name="description" content="${description}">
<link rel="icon" href="${core}assets/identity/favicon.ico"><link rel="icon" type="image/png" sizes="32x32" href="${core}assets/identity/favicon-32.png"><link rel="apple-touch-icon" href="${core}assets/identity/apple-touch-icon.png">
<link rel="stylesheet" href="${core}design/tokens.css"><link rel="stylesheet" href="${core}design/reference-components.css"><link rel="stylesheet" href="${core}components/app-header/tip-shell-v1.1.css"><link rel="stylesheet" href="${core}components/product-menu/menu.css"><link rel="stylesheet" href="../tiplinks-player/journey.css"><link rel="stylesheet" href="${core}design/focus.css">
<script type="module" src="../tiplinks-player/player-v02a.mjs"></script>
</head><body class="player-journey"><div id="header"></div><main id="main">${body}</main></body></html>\n`;
const homeBack='<a class="back" href="../tiplinks-estate-vegetation/">‹ TIPLinks</a>';
const intro=(title,desc)=>`<div class="journey-intro"><p class="eyebrow">TIPGolf · Play the Course</p><h1>${title}</h1>${desc?'<p class="journey-muted">'+desc+'</p>':''}</div>`;
const hero='<img class="course-hero" src="../tiplinks-player/estate-hero.jpg" alt="Aerial view of the actual TIPLinks virtual estate and Atlantic coastline" width="1058" height="591">';
const card=(n,name,desc)=>`<label class="format-card"><span class="format-num">${n}<small>${n===1?'hole':'holes'}</small></span><span class="format-desc"><strong>${name}</strong><small>${desc}</small>${n===9?'':'<span class="format-data" id="format-data-'+n+'"></span>'}</span><input type="radio" name="format" value="${n}" ${n===18?'checked':''}></label>`;
const sum=(hs,k)=>hs.reduce((s,h)=>s+h[k],0);
const row=h=>`<tr><td><a href="../tiplinks-practice/?hole=${h.number}" aria-label="Practice Hole ${h.number}">Hole ${h.number}</a></td><td>${h.par}</td><td>${h.yards.toLocaleString('en-US')}</td></tr>`;
const subtotal=(hs,name)=>`<tr class="subtotal"><th scope="row">${name}</th><td>${sum(hs,'par')}</td><td>${sum(hs,'yards').toLocaleString('en-US')}</td></tr>`;
export function practiceController(v01){return replaceExactly(v01,'const opening=/\\/tiplinks-estate-vegetation\\/(?:index\\.html)?$/.test(location.pathname);','const opening=/\\/tiplinks-practice\\/(?:index\\.html)?$/.test(location.pathname);')}
export async function publishTIPLinksJourney(root,dist){
 const {clusterData}=await import(pathToFileURL(join(dist,'tiplinks/cluster-v38.generated.mjs')).href);
 const holes=clusterData.packages.map((p,i)=>{const h=p.manifest.holes[0],t=h.tees.find(t=>t.teeId==='standard');if(h.name!=='TIPLinks — Hole '+(i+1)||!t)throw Error('Unexpected TIPLinks scorecard');return {number:i+1,par:h.par,yards:t.yardage}});
 if(holes.length!==18||sum(holes,'par')!==72||sum(holes,'yards')!==6710)throw Error('Approved TIPLinks scorecard changed');
 const write=async(p,s)=>{await mkdir(dirname(join(dist,p)),{recursive:true});await writeFile(join(dist,p),s)};
 const copy=async p=>{await mkdir(dirname(join(dist,p)),{recursive:true});await copyFile(join(root,p),join(dist,p))};
 for(const p of journeyAddedPaths.filter(p=>p.startsWith('tiplinks-player/')&&!p.endsWith('scorecard.generated.mjs')))await copy(p);
 await write('tiplinks-player/scorecard.generated.mjs','// Generated from the admitted V38 course manifests; presentation only.\nexport const holes=Object.freeze('+JSON.stringify(holes,null,2)+'.map(Object.freeze));\n');
 const path='tiplinks-estate-vegetation/index.html',old=await readFile(join(dist,path),'utf8');
 let practice=replaceExactly(old,'<title>TIPLinks | The Irish Par</title>','<title>TIPLinks — Practice | The Irish Par</title>');
 practice=replaceExactly(practice,'src="../lab/main-tiplinks-player-v01.mjs"','src="../lab/main-tiplinks-practice-v02a.mjs"');
 practice=replaceExactly(practice,'</head>','<link rel="stylesheet" href="../tiplinks-player/journey.css"><script type="module" src="../tiplinks-player/entry-v02a.mjs"></script>\n</head>');
 practice=replaceExactly(practice,'<body>','<body data-player-entry="practice">');
 practice=replaceExactly(practice,'<div class="tiplinks-intro"><p class="eyebrow">TIPGolf · Play the Course</p><h1 tabindex="-1">TIPLinks</h1><p class="course-facts">18 holes · Par 72 · 6,710 yards</p><p class="muted">Our original Irish links course. Play at your own pace, one hole at a time or from tee to green across the estate.</p><a class="tip-button tip-button--primary tip-button--block" href="../tiplinks-daily-weather/">Play with daily Atlantic weather</a></div>',
  '<a class="back" href="../tiplinks-estate-vegetation/">‹ TIPLinks home</a><div class="tiplinks-intro"><h1 tabindex="-1">Practice</h1><p class="muted">Choose your starting hole and conditions. Continue through the estate at your own pace.</p></div><nav class="practice-presets" aria-label="Practice starting points"><a data-practice-mode="choose" href="../tiplinks-practice/">Choose a hole</a><a data-practice-mode="front" href="?practice=front">Front nine</a><a data-practice-mode="back" href="?practice=back">Back nine</a><a data-practice-mode="all" href="?practice=all">Full course</a></nav><p id="practice-selection" class="practice-note"></p>');
 await write('tiplinks-practice/index.html',practice);
 await write('lab/main-tiplinks-practice-v02a.mjs',practiceController(await readFile(join(dist,'lab/main-tiplinks-player-v01.mjs'),'utf8')));
 let daily=await readFile(join(dist,'tiplinks-daily-weather/index.html'),'utf8');
 daily=replaceExactly(daily,'</head>','<link rel="stylesheet" href="../tiplinks-player/journey.css"><script type="module" src="../tiplinks-player/entry-v02a.mjs"></script>\n</head>');
 daily=replaceExactly(daily,'<body>','<body data-player-entry="daily">');
 daily=replaceExactly(daily,'href="../tiplinks-estate-vegetation/">Custom practice conditions','href="../tiplinks-practice/">Custom practice conditions');
 daily=replaceExactly(daily,'<h2 class="practice-heading">Choose a hole</h2>','<section id="round-preview" class="round-preview-card" hidden aria-labelledby="round-preview-title"><h2 id="round-preview-title"></h2><p id="round-preview-detail"></p><p>Format preview: start at the selected opening hole using the existing practice session. Round-specific completion and scoring are not yet available.</p><a href="../tiplinks-play/">Change round format</a></section><div id="round-preview-holes"><h2 class="practice-heading">Choose a hole</h2>');
 daily=replaceExactly(daily,'aria-label="Choose a hole"></div>\n<section id="configuration"','aria-label="Choose a hole"></div></div>\n<section id="configuration"');
 await write('tiplinks-daily-weather/index.html',daily);
 await write(path,html('TIPLinks','Play the Irish Par’s original virtual links course.',`${hero}${intro('Welcome to TIPLinks','')}
  <p class="course-facts">18 holes · Par 72 · 6,710 yards</p>
  <section class="weather-home" id="today-weather" aria-labelledby="weather-home-heading"><h2 id="weather-home-heading">Today's playing conditions</h2><p class="journey-muted">Valentia · County Kerry</p><p id="weather-home-status" class="journey-muted" role="status">Checking today's locked forecast…</p>
  <div class="weather-grid" id="weather-home-grid" hidden><div><strong id="weather-home-wind"></strong><small>Playing wind</small></div><div><strong id="weather-home-temp"></strong><small id="weather-home-sky"></small></div><div><strong id="weather-home-stimp"></strong><small id="weather-home-ground"></small></div></div>
  <p class="journey-muted" id="weather-home-cap" hidden>* Existing 25 mph engine limit.</p><p class="journey-muted" id="weather-home-attribution" hidden>Met Éireann · <a href="https://www.met.ie/">Source</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> with <a href="https://www.met.ie/warnings-today.html">weather warnings</a> condition. Adapted for virtual golf; Met Éireann accepts no liability for use.</p></section>
  <div class="journey-actions"><a class="tip-button tip-button--primary tip-button--block" href="../tiplinks-play/">Play TIPLinks</a><div class="secondary-actions"><a class="destination" href="../tiplinks-practice/"><strong>Practice</strong><small>Choose a hole and conditions</small></a><a class="destination" href="../tiplinks-explore/"><strong>Explore the course</strong><small>Discover all 18 holes</small></a></div></div>${devLinks}`));
 await write('tiplinks-play/index.html',html('TIPLinks — Play','Choose a round format for the TIPLinks preview.',`${homeBack}${intro('Play TIPLinks','Choose a round format. Play 1 and Play 3 rotate with the course day.')}<p id="round-day" class="journey-muted"></p>
  <fieldset class="format-picker" id="format-picker" aria-label="Round format">
  ${card(1,'The featured hole','A different hole each day.')}
  ${card(3,'The short round','Three consecutive holes.')}
  ${card(9,'The half round','Choose front or back nine.')}
  <fieldset class="nine-options" id="nine-options" aria-label="Choose nine" hidden><label><input type="radio" name="nine" value="front" checked><span><strong>Front nine</strong><br><span class="format-data" id="format-data-9-front"></span></span></label><label><input type="radio" name="nine" value="back"><span><strong>Back nine</strong><br><span class="format-data" id="format-data-9-back"></span></span></label></fieldset>
  ${card(18,'The full round','The complete links experience.')}</fieldset>
  <section class="format-review" aria-live="polite"><h2 id="selected-format">Play 18</h2><p class="course-facts" id="selected-lineup">Holes 1–18 · Par 72 · 6,710 yd</p><p class="journey-muted">Preview the opening hole with today's locked Atlantic weather, when available. Existing practice progression remains available; full round scoring and format-specific completion arrive in the next phase.</p><a id="format-continue" class="tip-button tip-button--primary tip-button--block" href="../tiplinks-daily-weather/?format=18">Review playing conditions</a></section>`));
 await write('tiplinks-explore/index.html',html('TIPLinks — Explore','Explore the actual TIPLinks estate and approved scorecard.',`${homeBack}${intro('Explore the course','One connected landscape, from the Great Inland Ridge to the Atlantic and Southern Headland.')}${hero}<div class="explore-links"><a class="tip-button tip-button--primary tip-button--block" href="../estate-vegetation/">Explore the interactive estate</a></div>
  <h2>Course scorecard</h2><p class="journey-muted">Standard tees. Select a hole to practise it.</p><table class="scorecard"><thead><tr><th scope="col">Hole</th><th scope="col">Par</th><th scope="col">Yards</th></tr></thead><tbody>${holes.slice(0,9).map(row).join('')}${subtotal(holes.slice(0,9),'Out')}${holes.slice(9).map(row).join('')}${subtotal(holes.slice(9),'In')}</tbody><tfoot>${subtotal(holes,'Total')}</tfoot></table>`));
}
