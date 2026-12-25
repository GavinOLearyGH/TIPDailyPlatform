import {copyFile,mkdir,readFile,writeFile} from 'node:fs/promises';
import {join,dirname} from 'node:path';
import {replaceExactly} from './tiplinks-player-preview-v01.mjs';
export const roundAddedPaths=['tiplinks-round/index.html','lab/main-tiplinks-round-v02b.mjs','tiplinks-player/round-session.mjs','tiplinks-player/round-view.mjs','tiplinks-player/round.css'];
const table=prefix=>`<table class="round-scorecard" aria-label="${prefix==='final'?'Final':'Round'} scorecard"><thead><tr><th scope="col">Hole</th><th scope="col">Par</th><th scope="col">Yds</th><th scope="col">Strokes</th><th scope="col">+/-</th></tr></thead><tbody id="${prefix}-scorecard-body"></tbody><tfoot><tr><th scope="row">Total</th><td id="${prefix}-table-par"></td><td id="${prefix}-table-yards"></td><td id="${prefix}-table-strokes"></td><td id="${prefix}-table-relative"></td></tr></tfoot></table>`;
export function roundController(source){
 const r=(a,b)=>{source=replaceExactly(source,a,b)};
 r("import {nextReviewSetup} from './review-progression.mjs';",`import {courseDay,roundPlan,requestedFormat,holeRange} from '../tiplinks-player/round-formats.mjs';
import {holes as approvedHoles} from '../tiplinks-player/scorecard.generated.mjs';
import {createRoundExperience,relativeScore} from '../tiplinks-player/round-session.mjs';
import {renderRoundSummary} from '../tiplinks-player/round-view.mjs';`);
 r('const opening=/\\/tiplinks-daily-weather\\/(?:index\\.html)?$/.test(location.pathname);','const opening=/\\/tiplinks-round\\/(?:index\\.html)?$/.test(location.pathname);');
 r('const reduced=matchMedia',`const format=requestedFormat(location.search),planDay=courseDay(),plan=format?roundPlan(format,planDay,approvedHoles):null;
let roundExperience=null;
function paintRound(){renderRoundSummary(roundExperience.state())}
function showRoundResults(){
 if(!roundExperience?.state().complete||animating)return;
 cleanup();playerHeader.setSessionActive(false);el('setup').hidden=true;el('game').hidden=true;el('round-recovery').hidden=true;el('round-finished').hidden=false;paintRound();
 document.documentElement.dataset.labState='round-complete';window.scrollTo(0,0);el('round-finished-title').focus({preventScroll:true});
}
function recoverRound(message){
 if(!roundExperience)return;
 cleanup();roundExperience.cancelOpening();el('setup').hidden=true;el('game').hidden=true;el('round-recovery').hidden=false;
 text('round-recovery-status',message+' Your completed holes remain in this tab. Retrying starts the interrupted hole again.');
 text('round-retry',roundExperience.state().complete?'View round results':'Retry hole');el('round-retry').focus();
 document.documentElement.dataset.labState='error';
}
function abandonRound(){
 if(!roundExperience||!confirm('End this round? Your score will not be saved.'))return;
 cleanup();roundExperience=null;playerHeader.setSessionActive(false);location.href='../tiplinks-estate-vegetation/';
}
function startRound(weather){
 try{
  roundExperience=createRoundExperience(format,planDay,approvedHoles,weather,catalog.list);
  paintRound();void start(roundExperience.nextConfig());
 }catch(e){text('setup-status','Could not start: '+e.message+'. Return to round selection to refresh the course day.');}
}
const reduced=matchMedia`);
 r("const score=current.complete?relative(current.round.strokes-active.slot.par):'E';text('score-value',score);el('score-label').setAttribute('aria-label','Score: '+score);","const score=relativeScore(roundExperience.state().relative);text('score-value',score);el('score-label').setAttribute('aria-label','Round score through completed holes: '+score);");
 // Keep shot mechanics, the deterministic animation, renderer and HUD layout intact.
 r("cleanup();playerHeader.setSessionActive(true);const epoch=generation;el('start').disabled=true;","cleanup();playerHeader.setSessionActive(true);const epoch=generation;el('start').disabled=true;el('round-finished').hidden=true;el('round-recovery').hidden=true;");
 r("active=candidate;lastSetup=config;current=active.session.snapshot();","roundExperience.openedHole(candidate);active=candidate;lastSetup=config;current=active.session.snapshot();");
 r("text('hole-title',candidate.pkg.manifest.displayName);text('game-weather',weatherTitle(candidate.weatherRecord));initRenderer();","text('hole-title',candidate.pkg.manifest.displayName);text('game-weather',roundExperience.plan.title);el('round-scorecard').open=false;paintRound();initRenderer();");
 r("}catch(e){cleanup();playerHeader.setSessionActive(false);el('game').hidden=true;el('setup').hidden=false;text('setup-status','Could not start: '+e.message);document.documentElement.dataset.labState='error'}","}catch(e){recoverRound('Could not open the next hole: '+e.message)}");
 const original="text('result-score',current.round.strokes+(current.round.strokes===1?' stroke · ':' strokes · ')+relative(current.round.strokes-active.slot.par)+' vs par');el('result').hidden=false;const next=nextReviewSetup(catalog.list,lastSetup,true);el('next-hole').hidden=!next;if(next)text('next-hole','Next hole · '+(catalog.list.findIndex(h=>h.slug===next.slug)+1));text('result-heading',next?'Hole complete': 'Hole 18 complete · End of practice review');if(el('stage').classList.contains('expanded'))expand(false);el('result').scrollIntoView({block:'nearest'});text('score-value',relative(current.round.strokes-active.slot.par));document.documentElement.dataset.labState='complete';";
 r(original,`let state;try{state=roundExperience.recordCompletion(current)}catch(e){recoverRound(e.message);return}paintRound();
   text('result-score',current.round.strokes+(current.round.strokes===1?' stroke · ':' strokes · ')+relative(current.round.strokes-active.slot.par)+' this hole · Round '+relativeScore(state.relative));
   el('result').hidden=false;el('next-hole').hidden=false;text('next-hole',state.complete?'View round results':'Next hole · '+state.rows[state.completed].number);
   text('result-heading',state.complete?'Round complete':'Hole complete');if(el('stage').classList.contains('expanded'))expand(false);el('result').scrollIntoView({block:'nearest'});el('next-hole').focus({preventScroll:true});document.documentElement.dataset.labState='complete';`);
 const first=source.indexOf("el('start').onclick="),last=source.indexOf("el('pin').onchange=drawSetupPlan",first);
 if(first<0||last<first)throw Error('Unexpected base player navigation');
 source=source.slice(0,first)+`el('start').onclick=()=>{if(!plan||roundExperience||el('start').disabled)return;try{startRound(currentWeather())}catch(e){text('setup-status',e.message)}};
el('leave').onclick=abandonRound;
el('next-hole').onclick=()=>{if(animating||!current?.complete||!roundExperience||el('next-hole').disabled)return;el('next-hole').disabled=true;if(roundExperience.state().complete){showRoundResults();return}void start(roundExperience.nextConfig())};
el('round-retry').onclick=()=>{if(!roundExperience||el('round-recovery').hidden)return;if(roundExperience.state().complete){showRoundResults();return}void start(roundExperience.nextConfig())};
new MutationObserver(()=>{if(document.documentElement.dataset.labState==='error'&&roundExperience&&!el('game').hidden)recoverRound('The hole was interrupted.')}).observe(document.documentElement,{attributes:true,attributeFilter:['data-lab-state']});
el('round-abandon').onclick=abandonRound;
el('round-play-again').onclick=()=>{if(roundExperience?.state().complete&&!el('round-finished').hidden)startRound(roundExperience.weather)};
`+source.slice(last);
 r("try{if(!connected&&!opening&&(location.search||location.hash))throw Error('Unsupported lab route');","try{if(!opening||!plan)throw Error('Choose a valid round format on the Play TIPLinks page');");
 r("selectCards();choose(catalog.list[0].slug);text('setup-status',opening?'Validated · Shared TIPLinks estate · Independent practice':connected?'Validated · Shared terrain · Independent practice':'Validated · Engine 0.1.0 · In-memory practice');","selectCards();choose('tiplinks-hole-'+plan.start);el('round-preview').hidden=false;text('round-preview-title',plan.title+' · '+holeRange(plan));text('round-preview-detail','Par '+plan.par+' · '+plan.yards.toLocaleString('en-US')+' yards · '+plan.day+' UTC');text('setup-status','Validated · Standard tees · Centre pins');");
 return source;
}
export async function publishTIPLinksRound(root,dist){
 const read=p=>readFile(join(dist,p),'utf8'),write=async(p,s)=>{await mkdir(dirname(join(dist,p)),{recursive:true});await writeFile(join(dist,p),s)};
 for(const p of roundAddedPaths.filter(p=>p.startsWith('tiplinks-player/')))await copyFile(join(root,p),join(dist,p));
 let html=await read('tiplinks-daily-weather/index.html');const r=(a,b)=>{html=replaceExactly(html,a,b)};
 r('<title>TIPLinks — Atlantic Playing Conditions | The Irish Par</title>','<title>TIPLinks — Round | The Irish Par</title>');
 r('Independent practice with custom or Atlantic playing conditions.','Play a complete round with locked Atlantic playing conditions.');
 r('src="../lab/main-tiplinks-weather-player-v01.mjs"','src="../lab/main-tiplinks-round-v02b.mjs"');
 r('<script type="module" src="../tiplinks-player/entry-v02a.mjs"></script>','<link rel="stylesheet" href="../tiplinks-player/round.css">');
 r('<body data-player-entry="daily">','<body data-player-entry="round">');
 r('<h1 tabindex="-1">Atlantic conditions</h1><p class="muted">Play TIPLinks with one locked Valentia forecast across all 18 holes, or choose a practice scenario.</p>','<h1 tabindex="-1">Your round</h1><p class="muted">One set of Atlantic playing conditions, from your first tee to your final putt.</p>');
 r('<option value="tomorrow">Tomorrow\'s forecast preview</option>','');
 r('<p>Format preview: start at the selected opening hole using the existing practice session. Round-specific completion and scoring are not yet available.</p>','<p class="round-note">Standard tees · Centre pins. Scores are for this round only and are not saved or posted.</p>');
 // Place the chosen route before the conditions so players can review it immediately.
 const card=html.match(/<section id="round-preview"[\s\S]*?<\/section>/)?.[0];if(!card)throw Error('Round setup missing');r(card,'');r('<section class="tip-card weather-card"',card+'<section class="tip-card weather-card"');
 r('type="button">Play hole</button>','type="button">Start round</button>');
 r('id="leave">‹ TIPLinks</button>','id="leave">‹ End round</button>');
 r('<div id="stage" class="stage">',`<section class="round-summary" aria-label="Round progress"><details id="round-scorecard"><summary><span class="round-progress-block"><strong id="round-progress"></strong><small id="round-total"></small></span><strong class="round-running" id="round-running-score" aria-label="Round score"></strong><span id="round-card-label">Scorecard</span></summary><div class="round-summary-detail"><p id="round-conditions"></p>${table('round')}</div></details><span class="round-announcement" id="round-score-status" role="status"></span></section>
<div id="stage" class="stage">`);
 // No normal round reset/replay on a single hole. Existing DOM nodes remain for
 // shared HUD code; technical controls remain only in legacy practice.
 r('id="technical"><summary>Developer shot testing','id="technical" hidden><summary>Developer shot testing');
 r('</section>\n</main></div>',`</section>
<section id="round-recovery" class="tip-card" hidden><h2>Round interrupted</h2><p id="round-recovery-status" role="alert"></p><button id="round-retry" class="tip-button tip-button--primary tip-button--block" type="button">Retry hole</button><button id="round-abandon" class="tip-button tip-button--secondary tip-button--block" type="button">End round</button></section>
<section id="round-finished" class="round-result" hidden aria-labelledby="round-finished-title"><h1 id="round-finished-title" tabindex="-1">Round complete</h1><p id="completed-format"></p><div class="result-hero"><strong id="completed-score"></strong><p id="completed-strokes"></p><p id="completed-penalties"></p></div><p id="completed-conditions"></p>${table('final')}<p>Round results are not saved or posted.</p><button id="round-play-again" class="tip-button tip-button--primary tip-button--block" type="button">Play again</button><a href="../tiplinks-estate-vegetation/" class="tip-button tip-button--secondary tip-button--block">Return to TIPLinks</a><a href="../tiplinks-play/" class="tip-button tip-button--secondary tip-button--block">Choose another format</a></section>
</main></div>`);
 await write('tiplinks-round/index.html',html);
 await write('lab/main-tiplinks-round-v02b.mjs',roundController(await read('lab/main-tiplinks-weather-player-v01.mjs')));
 // Only the Play selector changes; all previous direct weather/Practice links continue to work.
 let play=await read('tiplinks-play/index.html');
 play=replaceExactly(play,"Preview the opening hole with today's locked Atlantic weather, when available. Existing practice progression remains available; full round scoring and format-specific completion arrive in the next phase.","Play the selected holes with today's locked Atlantic conditions when available, or choose a labelled review scenario. No official score is recorded.");
 play=replaceExactly(play,'../tiplinks-daily-weather/?format=18','../tiplinks-round/?format=18');
 // The published selector must not reuse a cached V0.2A navigation module.
 play=replaceExactly(play,'../tiplinks-player/player-v02a.mjs','../tiplinks-player/player-v02a.mjs?v=0.2b');
 await write('tiplinks-play/index.html',play);
}
