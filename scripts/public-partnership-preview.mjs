// Additive V4.7 visitor-only presentation. The original generated event and
// estate viewer are not modified. All shot, renderer and scoring code is reused.
import {readFile,writeFile,copyFile} from 'node:fs/promises';
import {join} from 'node:path';
export function once(source,a,b){if(source.split(a).length!==2)throw Error('Public partnership source anchor changed: '+a.slice(0,90));return source.replace(a,b)}
export const publicPartnershipAddedPaths=Object.freeze(['estate-vegetation/public.css','estate-vegetation/public.html','lab/main-tiplinks-partner-public-v47.mjs','partner-event/play-public.html','partner-event/public-config.mjs','partner-event/public.css','partner-event/public.html','partner-event/public.mjs']);
const site='https://gavinolearygh.github.io/TIP_Website_v3.2.3/v4-preview/';
const showcase=site+'golf/partnerships/showcase/';
export async function publishPublicPartnership(root,dist){
 const read=p=>readFile(join(dist,p),'utf8'),write=(p,s)=>writeFile(join(dist,p),s);
 for(const p of ['partner-event/public.html','partner-event/public.mjs','partner-event/public.css','partner-event/public-config.mjs','estate-vegetation/public.css'])await copyFile(join(root,p),join(dist,p));
 let html=await read('partner-event/play-v13.html');
 html=once(html,'../lab/main-tiplinks-partner-event-v13.mjs','../lab/main-tiplinks-partner-public-v47.mjs');
 html=once(html,'preview.html?v=1.3#player','public.html#player');
 html=once(html,'TIPLinks Partner Event | The Irish Par','TIPLinks Event Demonstration | The Irish Par');
 // Keep all existing DOM hooks for the canonical gameplay controller.
 await write('partner-event/play-public.html',html);
 let js=await read('lab/main-tiplinks-partner-event-v13.mjs');
 js=once(js,"import {mountProductHeader} from '../vendor/tipcore/components/product-menu/product-menu.mjs';","import {mountProductHeader} from '../vendor/tipcore-0.4.0/components/product-menu/product-menu.mjs';");
 js=once(js,"import {createEventStore} from '../partner-event/event-store-v13.mjs';","import {PUBLIC_EVENT,RETURN_HREF,createPublicStore} from '../partner-event/public-config.mjs';");
 js=once(js,"import {EVENT as DEFAULT_EVENT,configFromSearch,eventHref,holeFor,holeLabel,conditionsLabel} from '../partner-event/event-config.mjs';","import {holeFor,holeLabel,conditionsLabel} from '../partner-event/event-config.mjs';");
 js=once(js,'let EVENT=DEFAULT_EVENT,configError=null,eventStore,pending,eventCommitted=false;','const EVENT=PUBLIC_EVENT,configError=null;let eventStore,pending,eventCommitted=false;');
 js=once(js,'try{EVENT=configFromSearch(location.search)}catch(e){configError=e}','// Fixed public event; query parameters cannot configure it.');
 js=once(js,'const returnHref=()=>eventHref(EVENT);','const returnHref=()=>RETURN_HREF;');
 js=once(js,"currentId:'tipdaily',environment:'test',homeHref:returnHref()","currentId:'tiplinks',environment:'test',homeHref:returnHref()");
 js=once(js,"eventStore=createEventStore(sessionStorage,EVENT)","eventStore=createPublicStore(sessionStorage)");
 js=once(js,String.raw`const opening=/\/partner-event\/play(?:-v13)?\.html$/.test(location.pathname);`,String.raw`const opening=/\/partner-event\/play-public\.html$/.test(location.pathname);`);
 await write('lab/main-tiplinks-partner-public-v47.mjs',js);
 let estate=await read('estate-vegetation/index.html');
 estate=once(estate,'TIPLinks | Full Estate Landscape & Visual Identity V1.0','Explore TIPLinks | The Irish Par');
 estate=once(estate,'<script type="module" src="main.mjs"></script>','<link rel="stylesheet" href="public.css?v=4.7.0"><script type="module" src="main.mjs"></script>');
 estate=once(estate,'<body>','<body class="public-course">');
 estate=once(estate,'<a href="../" class="back">‹ TIPDaily Platform</a>','<a href="'+showcase+'" class="back">‹ Back to showcase</a>');
 estate=once(estate,'TIPLINKS · FULL ESTATE LANDSCAPE & VISUAL IDENTITY V1.0','TIPGolf · Course showcase');
 estate=once(estate,'One connected Irish links landscape','Explore TIPLinks.');
 estate=once(estate,'Explore exposed marram dunes, fixed-dune fescue and sheltered gorse patches across all 18 holes. The approved playing geometry remains unchanged.','Discover our original 18-hole virtual Irish links course. Explore a connected landscape from the air, at ground level or on the course map.');
 estate=once(estate,'Topo plan</button>','Course map</button>');
 estate=once(estate,'<p><a href="../tiplinks-estate-vegetation/">Play Holes 1–18</a> · <a href="../estate-back-nine-bunkers/">Compare previous landscape</a></p>','<div class="public-actions"><a class="public-action" href="../tiplinks-estate-vegetation/">Play TIPLinks ↗</a><a class="public-action secondary" href="'+showcase+'#enquire">Discuss a course partnership</a></div>');
 estate=once(estate,'Holes 1–18 playable · No engine or Course Data Contract changes · TIPDaily Engine 0.1.0 remains independent.','Original virtual course · Playable preview · The Irish Par');
 await write('estate-vegetation/public.html',estate);
}
