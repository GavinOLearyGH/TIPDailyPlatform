// Generate the event player from the canonical full-estate TIPLinks player.
// Strict anchors fail the build if its source changes, rather than silently
// introducing a different HUD or swing mechanic.
import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
function replace(source,before,after){
 if(source.split(before).length!==2)throw Error('Partner event adapter source anchor changed: '+before.slice(0,90));
 return source.replace(before,after);
}
export async function publishPartnerEvent(root,dist){
 let html=await readFile(join(dist,'tiplinks-estate-vegetation/index.html'),'utf8');
 const h=(a,b)=>{html=replace(html,a,b)};
 h('TIPDaily — TIPLinks | The Irish Par','TIPLinks Partner Event | The Irish Par');
 h('../lab/main-tiplinks-estate-vegetation.mjs','../lab/main-tiplinks-partner-event-v13.mjs');
 h('<a class="back" href="../">Platform catalog</a>','<a class="back" href="preview.html?v=1.3#player">Return to event</a>');
 h('<p class="eyebrow">Full Estate Landscape & Visual Identity V1.0 · Phase D</p><h1 tabindex="-1">TIPLinks</h1><p class="muted">Play all eighteen holes in sequence, or choose any hole. After holing out, continue to the next hole with the same practice conditions.</p>','<p class="eyebrow" id="event-loader-title">The Irish Par Partner Event</p><h1 tabindex="-1">Preparing your tee shot</h1><p class="muted" id="event-loader-hole">TIPLinks</p>');
 h('<p><a href="../estate-vegetation/">Explore full estate / download plan</a></p><div id="holes"','<div hidden id="holes"');
 h('‹ TIPLinks</button><h1 id="hole-title" tabindex="-1">Practice</h1><span>Practice</span>','‹ Event</button><h1 id="hole-title" tabindex="-1">TIPLinks</h1><span id="event-attempt">Attempt</span>');
 h('>Reset hole</button>','>Return to event</button>');
 h('<details id="technical">','<details id="technical" hidden>');
 await writeFile(join(dist,'partner-event/play-v13.html'),html);
 await writeFile(join(dist,'partner-event/play.html'),html);
 await writeFile(join(dist,'partner-event/preview.html'),await readFile(join(root,'partner-event/index.html'),'utf8'));
 let js=await readFile(join(dist,'lab/main-tiplinks-estate-vegetation.mjs'),'utf8');
 const j=(a,b)=>{js=replace(js,a,b)};
 j("const opening=/\\/tiplinks-estate-vegetation\\/(?:index\\.html)?$/.test(location.pathname);","const opening=/\\/partner-event\\/play(?:-v13)?\\.html$/.test(location.pathname);");
 j("import {labData} from './data.generated.mjs';","import {labData} from './data.generated.mjs';\nimport {scoreShot} from '../partner-event/event-model-v13.mjs';\nimport {createEventStore} from '../partner-event/event-store-v13.mjs';\nimport {EVENT as DEFAULT_EVENT,configFromSearch,eventHref,holeFor,holeLabel,conditionsLabel} from '../partner-event/event-config.mjs';\nlet EVENT=DEFAULT_EVENT,configError=null,eventStore,pending,eventCommitted=false;\ntry{EVENT=configFromSearch(location.search)}catch(e){configError=e}\nconst returnHref=()=>eventHref(EVENT);\nfunction returnToEvent(){try{if(pending&&!eventCommitted)eventStore.cancel(pending.token)}catch{}location.replace(returnHref())}\nfunction commitTeeShot(after){if(after.revision!==1)throw Error('Only one tee shot per event attempt');const outcome=after.shots.at(-1).outcome;eventStore.complete(pending.token,scoreShot({outcome,pin:active.slot.pinPosition,surface:active.course.surface(outcome.to.x,outcome.to.z)}));eventCommitted=true;}");
 j("homeHref:'../'","homeHref:returnHref()");
 j("const ready=()=>!!active&&!!renderer&&!animating&&!contextLost&&!current.complete&&view==='shot';","const ready=()=>!!active&&!!renderer&&!animating&&!contextLost&&!eventCommitted&&current.revision===0&&!current.complete&&view==='shot';");
 j("Graphics context lost. Reset the hole to restart practice.","Graphics context lost. Return to the event; an accepted shot is already recorded.");
 j("const candidate=await catalog.open({...config,sessionId:'lab-practice-'+(++shotCount)});","const candidate=await catalog.open({...EVENT,sessionId:'partner-event-'+pending.attempt});");
 j("const after=active.session.play(cmd),r=active.animationRound(before,cmd);","const after=active.session.play(cmd);commitTeeShot(after);const r=active.animationRound(before,cmd);");
 j("Replay unavailable. Reset the hole.","Replay unavailable. Return to the event to check your result.");
 j("Engine replay mismatch — reset practice.","Engine replay mismatch. Return to the event to check your result.");
 j("Replay exceeded verified duration. Reset hole.","Replay exceeded verified duration. Return to the event to check your result.");
 const start=js.indexOf('  if(current.complete){',js.indexOf('function animateShot'));
 const end=js.indexOf('\n }\n function frame(now)',start);
 if(start<0||end<0)throw Error('Partner event finish anchor changed');
 js=js.slice(0,start)+"  updateHud();updateControls();render();document.documentElement.dataset.labState='complete';location.replace(returnHref());"+js.slice(end);
 const actions=js.indexOf("el('start').onclick="),tail=js.indexOf("el('pin').onchange=",actions);
 if(actions<0||tail<0)throw Error('Partner event navigation anchor changed');
 js=js.slice(0,actions)+"el('start').onclick=()=>start(EVENT);\nel('leave').onclick=returnToEvent;\nfor(const id of ['next-hole','again','reset'])el(id).onclick=returnToEvent;\n"+js.slice(tail);
 const manual=js.indexOf("el('manual').onchange="),manualEnd=js.indexOf("window.addEventListener('keydown'",manual);
 if(manual<0||manualEnd<0)throw Error('Partner event manual controls anchor changed');
 js=js.slice(0,manual)+js.slice(manualEnd);
 j("try{if(!connected&&!opening&&(location.search||location.hash))throw Error('Unsupported lab route');","try{if(configError)throw configError;if(el('event-loader-title'))text('event-loader-title',EVENT.name);if(el('event-loader-hole'))text('event-loader-hole','TIPLinks · '+holeLabel(EVENT)+' · '+conditionsLabel(EVENT));document.querySelector('#setup .back').href=returnHref();eventStore=createEventStore(sessionStorage,EVENT);pending=eventStore.read().pending;if(!pending){location.replace(returnHref());throw Error('No active event attempt')}if(!opening)throw Error('Unsupported event route');");
 j("selectCards();choose(catalog.list[0].slug);text('setup-status',opening?'Validated · Shared TIPLinks estate · Independent practice':connected?'Validated · Shared terrain · Independent practice':'Validated · Engine 0.1.0 · In-memory practice');document.documentElement.dataset.labState='ready'","const eventHole=catalog.list.find(h=>h.slug===EVENT.slug);if(!eventHole||eventHole.par!==3||eventHole.tees.find(t=>t.teeId===EVENT.teeId)?.yardage!==holeFor(EVENT).yards||!eventHole.pins.some(p=>p.pinId===EVENT.pinId))throw Error('Event configuration mismatch');text('event-attempt','Attempt '+pending.attempt+' of '+EVENT.attempts);await start(EVENT)");
 await writeFile(join(dist,'lab/main-tiplinks-partner-event-v13.mjs'),js);
 // Keep old cached play pages compatible and avoid retaining the broken V1.2.1 header route.
 await writeFile(join(dist,'lab/main-tiplinks-partner-event.mjs'),js);
}
