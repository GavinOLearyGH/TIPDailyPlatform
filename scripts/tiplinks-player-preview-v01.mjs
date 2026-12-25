import {mkdir,readFile,writeFile,copyFile} from 'node:fs/promises';
import {join,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {validateRegistry} from '../vendor/tipcore-0.4.0/registry/registry.mjs';
const prefix='vendor/tipcore-0.4.0/';
export const runtimeCore=[
 'registry/products.json','registry/products.schema.json','registry/registry.mjs','registry/preview-routing.mjs',
 'design/tokens.css','design/reference-components.css','design/focus.css','components/app-header/tip-shell-v1.1.css',
 'components/product-menu/menu.css','components/product-menu/product-menu.mjs',
 'assets/identity/favicon.ico','assets/identity/favicon-32.png','assets/identity/apple-touch-icon.png','assets/identity/master-crest.png'
];
export const playerAddedPaths=[...runtimeCore.map(p=>prefix+p),prefix+'registry/products.generated.mjs',prefix+'pins.json',
 'tiplinks-player/header.mjs','tiplinks-player/player.css','lab/main-tiplinks-player-v01.mjs','lab/main-tiplinks-weather-player-v01.mjs'];
export function replaceExactly(source,before,after){
 if(source.split(before).length!==2)throw Error('TIPLinks player shell anchor changed: '+before.slice(0,100));
 return source.replace(before,after);
}
export function brandController(source){
 const r=(a,b)=>{source=replaceExactly(source,a,b)};
 r("import {mountProductHeader} from '../vendor/tipcore/components/product-menu/product-menu.mjs';","import {mountTipLinksHeader} from '../tiplinks-player/header.mjs';");
 r("mountProductHeader(document.querySelector('#header'),{currentId:'tipdaily',environment:'test',homeHref:'../',discoveryEnabled:false,beforeNavigate:()=>false});","const playerHeader=mountTipLinksHeader(document.querySelector('#header'));");
 // Compact selection changes display text only; retain the admitted slug/tee/pin and full accessible label.
 r("label.textContent=entry.name;const sub=","label.textContent=entry.name.replace(/^TIPLinks — /,'');b.setAttribute('aria-label',entry.name+' · Par '+entry.par+' · '+entry.tees[0].yardage+' yards');const sub=");
 r("cleanup();const epoch=generation;el('start').disabled=true;","cleanup();playerHeader.setSessionActive(true);const epoch=generation;el('start').disabled=true;");
 r("}catch(e){cleanup();el('game').hidden=true;el('setup').hidden=false;text('setup-status','Could not start:","}catch(e){cleanup();playerHeader.setSessionActive(false);el('game').hidden=true;el('setup').hidden=false;text('setup-status','Could not start:");
 r("el('leave').onclick=()=>{cleanup();","el('leave').onclick=()=>{cleanup();playerHeader.setSessionActive(false);");
 return source;
}
function brandHTML(html,daily){
 const r=(a,b)=>{html=replaceExactly(html,a,b)};
 html=html.replaceAll('../vendor/tipcore/','../vendor/tipcore-0.4.0/');
 r('<title>TIPDaily — TIPLinks | The Irish Par</title>', '<title>TIPLinks'+(daily?' — Atlantic Playing Conditions':'')+' | The Irish Par</title>\n<meta name="description" content="TIPLinks — The Irish Par’s original 18-hole virtual links course. Independent practice with custom or Atlantic playing conditions.">');
 r('<link rel="icon" href="../vendor/tipcore-0.4.0/assets/identity/favicon.ico">','<link rel="icon" href="../vendor/tipcore-0.4.0/assets/identity/favicon.ico">\n<link rel="icon" type="image/png" sizes="32x32" href="../vendor/tipcore-0.4.0/assets/identity/favicon-32.png">\n<link rel="apple-touch-icon" href="../vendor/tipcore-0.4.0/assets/identity/apple-touch-icon.png">');
 r('<link rel="stylesheet" href="../vendor/tipcore-0.4.0/design/focus.css">','<link rel="stylesheet" href="../tiplinks-player/player.css"><link rel="stylesheet" href="../vendor/tipcore-0.4.0/design/focus.css">');
 r('<div class="tip-shell">','<div class="tip-shell tiplinks-player">');
 r('src="../lab/main-tiplinks-'+(daily?'daily-weather':'estate-vegetation')+'.mjs"','src="../lab/main-tiplinks-'+(daily?'weather-player':'player')+'-v01.mjs"');
 const oldIntro=daily?'Daily Weather & Atlantic Playing Conditions V1.0':'Full Estate Landscape & Visual Identity V1.0 · Phase D';
 const oldText=daily?'Play all eighteen holes with one locked Valentia forecast, or choose an illustrative weather scenario.':'Play all eighteen holes in sequence, or choose any hole. After holing out, continue to the next hole with the same practice conditions.';
 const intro=daily?
  '<a class="back" href="../tiplinks-estate-vegetation/">‹ TIPLinks home</a><div class="tiplinks-intro"><p class="eyebrow">TIPGolf · Play the Course</p><h1 tabindex="-1">Atlantic conditions</h1><p class="muted">Play TIPLinks with one locked Valentia forecast across all 18 holes, or choose a practice scenario.</p></div>':
  '<div class="tiplinks-intro"><p class="eyebrow">TIPGolf · Play the Course</p><h1 tabindex="-1">TIPLinks</h1><p class="course-facts">18 holes · Par 72 · 6,710 yards</p><p class="muted">Our original Irish links course. Play at your own pace, one hole at a time or from tee to green across the estate.</p><a class="tip-button tip-button--primary tip-button--block" href="../tiplinks-daily-weather/">Play with daily Atlantic weather</a></div>';
 r('<a class="back" href="../">Platform catalog</a>\n<p class="eyebrow">'+oldIntro+'</p><h1 tabindex="-1">TIPLinks</h1><p class="muted">'+oldText+'</p>',intro);
 r('<p><a href="../estate-vegetation/">Explore full estate / download plan</a></p><div id="holes"', '<h2 class="practice-heading">'+(daily?'Choose a hole':'Custom practice')+'</h2><p class="practice-note">'+(daily?'Start anywhere; continue to the next hole after holing out.':'Choose your hole and playing conditions. No official score is recorded.')+'</p><div id="holes"');
 r('<p id="setup-status" role="status">Validating course packages…</p>', '<p id="setup-status" role="status">Preparing the course…</p>\n<details class="developer-links"><summary>Developer resources</summary><a href="../">Platform catalog</a><a href="../estate-vegetation/">Full estate landscape &amp; plan</a><a href="../course-development/">Course development playbook</a><a href="../marketing-partnerships/">Marketing &amp; partnerships</a></details>');
 // Existing manual testing stays available and explicitly distinguished from the player.
 r('<summary>Lab controls</summary>','<summary>Developer shot testing</summary>');
 return html;
}
export async function publishTIPLinksPlayer(root,dist){
 const read=p=>readFile(join(root,p));
 const pins=JSON.parse(await read(prefix+'pins.json')),registry=JSON.parse(await read(prefix+'registry/products.json'));
 if(pins.commit!=='9585a2d2288be939eb9cf908695692afd55deae7'||pins.version!=='0.4.0'||registry.registryVersion!=='2.0.0'||registry.schemaVersion!=='2.0.0'||registry.menuProductIds.length!==9||validateRegistry(registry).length)throw Error('TIPLinks product registry pin mismatch');
 for(const [p,expected] of Object.entries(pins.blobSha1)){
  const b=await read(prefix+p);
  if(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')!==expected)throw Error('TIPCore 0.4.0 blob mismatch: '+p);
 }
 const copy=async p=>{await mkdir(dirname(join(dist,p)),{recursive:true});await copyFile(join(root,p),join(dist,p))};
 for(const p of [...runtimeCore.map(p=>prefix+p),prefix+'pins.json','tiplinks-player/header.mjs','tiplinks-player/player.css'])await copy(p);
 // Exact generation format used by the pinned TIPCore build script.
 await writeFile(join(dist,prefix+'registry/products.generated.mjs'),'/* Generated by scripts/build.mjs; edit registry/products.json instead. */\nexport const registry = '+JSON.stringify(registry,null,2)+';\n');
 for(const daily of [false,true]){
  const route=daily?'tiplinks-daily-weather':'tiplinks-estate-vegetation';
  const old=join(dist,'lab/main-'+route+'.mjs'),next=join(dist,'lab/main-tiplinks-'+(daily?'weather-player':'player')+'-v01.mjs');
  await writeFile(next,brandController(await readFile(old,'utf8')));
  const path=join(dist,route,'index.html');
  await writeFile(path,brandHTML(await readFile(path,'utf8'),daily));
 }
}
