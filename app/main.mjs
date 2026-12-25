import {mountProductHeader} from '../vendor/tipcore/components/product-menu/product-menu.mjs';
import {release} from './release.generated.mjs';
import {fixture} from './public-fixtures.generated.mjs';
import {createCatalog,parseRoute,FIXED_AT} from '../courses/catalog.mjs';
import {createSimulatedStore} from '../storage/simulated-store.mjs';
import {mockAuthorizer} from '../access/mock.mjs';
import * as C from '../vendor/tipcore-course/course/1.0.0/index.mjs';
mountProductHeader(document.querySelector('#header'),{currentId:release.productId,environment:'test',homeHref:'./',discoveryEnabled:false,beforeNavigate:()=>false});
const main=document.querySelector('#content');
const node=(tag,text,cls)=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(cls)el.className=cls;return el};
const link=(text,href,cls='tip-button tip-button--secondary')=>{const el=node('a',text,cls);el.href=href;return el};
const block=(title)=>{const el=node('section',undefined,'tip-card');el.append(node('h2',title));return el};
const label=(name,value)=>{const row=node('div',undefined,'detail-row');row.append(node('span',name),node('strong',value));return row};
const title=(name,desc)=>{const el=node('section',undefined,'intro');el.append(node('p','Platform preview · '+release.displayVersion,'eyebrow'),node('h1',name),node('p',desc));return el};
const formatDate=new Intl.DateTimeFormat('en',{dateStyle:'medium',timeZone:'UTC'});
const fmt=iso=>formatDate.format(new Date(iso));
const data=fixture;
const publicPackages=data.packages;
const descriptorBytes=new Map(data.descriptors.map(([p,s])=>[p,new TextEncoder().encode(s)]));
let catalog,store,renderEpoch=0;
const policy=data.publicPolicy;
const redacted=data.summary.restrictedProjection;
function home(){
 const hero=title('Select a course','Multi-course foundation, TIPLinks practice and course-development resources. Preview only.');
 const list=block('Course catalog');
 const a=node('div',undefined,'course-row');a.append(node('div','Course A','course-name'),node('p','Public fixture · New York','tip-muted'),link('Open course','#course/fixture-a','tip-button tip-button--primary tip-button--block'));
 const b=node('div',undefined,'course-row');b.append(node('div',redacted.label,'course-name'),node('p','Restricted fixture · Local test results only','tip-muted'),link('View validation','#course/fixture-b','tip-button tip-button--secondary tip-button--block'));
 list.append(a,b);
 const checks=block('Foundation checks');
 checks.append(label('Daily competitions','Independent'),label('Simulated progress','Separate'),label('Archived configuration','Preserved'),label('Mock policy checks','4 models passed'));
 const lab=block('Course Lab');lab.append(node('p','Play the two original synthetic validation holes with the independent engine.'),link('Play test holes','lab/index.html','tip-button tip-button--primary tip-button--block'));
 const terrain=block('TIPLinks');terrain.append(node('p','Play the 18-hole links with a locked Valentia forecast, or review the approved landscape in custom practice.'),link('TIPLinks player homepage','tiplinks-estate-vegetation/index.html','tip-button tip-button--primary tip-button--block'),link('Daily Atlantic weather review','tiplinks-daily-weather/index.html','tip-button tip-button--secondary tip-button--block'),link('Round lifecycle & conditions review','tiplinks-round/?format=18&review=1','tip-button tip-button--secondary tip-button--block'),link('Custom practice · Developer shot testing','tiplinks-practice/?developer=1','tip-button tip-button--secondary tip-button--block'),link('Explore TIPLinks · Partner course showcase','tiplinks-explore/index.html','tip-button tip-button--secondary tip-button--block'),link('Full Estate — Landscape Phase D','estate-vegetation/index.html','tip-button tip-button--secondary tip-button--block'),link('Previous Phase C bunker review','tiplinks-back-nine-bunkers/index.html','tip-button tip-button--secondary tip-button--block'),link('Previous Phase B green complex review','tiplinks-back-nine-greens/index.html','tip-button tip-button--secondary tip-button--block'),link('Previous Phase A fairway review','tiplinks-back-nine/index.html','tip-button tip-button--secondary tip-button--block'),link('Previous 18-hole playable build','tiplinks-hole18/index.html','tip-button tip-button--secondary tip-button--block'),link('Previous Routing Master Plan V0.7','estate-v07/index.html','tip-button tip-button--secondary tip-button--block'),link('Digital Terrain Study','terrain/index.html','tip-button tip-button--secondary tip-button--block'),link('Atlantic Corridor — Landscape Preview','atlantic/index.html','tip-button tip-button--secondary tip-button--block'));
 const developer=block('Developer resources');developer.append(node('p','Course Development Playbook — the full workflow, architectural standards, validation gates and copyable prompts for future courses.'),link('Open Course Development Playbook','course-development/index.html','tip-button tip-button--primary tip-button--block'),link('Open Marketing & Partnership Playbook','marketing-partnerships/index.html','tip-button tip-button--secondary tip-button--block'),link('Open Partnership Showcase','partnership-showcase/index.html','tip-button tip-button--secondary tip-button--block'),link('Explore Course Partnerships','course-partnership/index.html','tip-button tip-button--secondary tip-button--block'),link('Open Commercial Partnership Toolkit','commercial-partnership/index.html','tip-button tip-button--secondary tip-button--block'),link('Play Partner Event Demo','partner-event/index.html','tip-button tip-button--secondary tip-button--block'),link('Configure a Partner Event','partner-event/configure.html','tip-button tip-button--secondary tip-button--block'),link('Partner Event Organiser Workspace','partner-event/organiser.html?v=1.4','tip-button tip-button--secondary tip-button--block'));
 main.replaceChildren(hero,developer,lab,terrain,list,checks,releaseDetails());
}
function releaseDetails(){
 const d=node('details',undefined,'tip-card release-details');d.append(node('summary','Release information'));
 const body=node('div',undefined,'details-body');
 for(const [k,v] of Object.entries({'Platform':release.displayVersion,'Course contract':release.courseContract.version,'TIPCore course slice':release.courseContract.tipCoreVersion,'TIPCore UI slice':release.tipCoreVersion,'Design System':release.designSystemVersion,'Engine reference':release.engineReference.build,'Independent engine':'0.1.0 · Practice only','Simulation':'Memory only'}))body.append(label(k,v));
 d.append(body);return d;
}
function denied(message){
 const p=block('Course unavailable');p.append(node('p',message),link('Return to course catalog','#'));
 main.replaceChildren(title('Select a course','No round has been created.'),p);
}
function restricted(version){
 if(version!==null)throw Error('Restricted package revision is not published');
 const p=block('Restricted fixture');
 p.append(node('p','Only the redacted local verification result is published. No Course B package, geometry, conditions, grants or private identifiers are loaded.'),label('Independent competition','Verified locally'),label('Progress isolation','Verified locally'));
 const models=block('Mock access checks');
 for(const m of data.summary.validation.modes)models.append(label(m.model,m.allowed&&m.denied?'Passed':'Failed'));
 main.replaceChildren(link('Back to courses','#','back-link'),title('Course B','Restricted synthetic fixture'),p,models,releaseDetails());
}
async function course(route,ticket){
 const pkg=catalog.resolve(route.slug,route.version??undefined),ref=catalog.contextRef(pkg);
 const ctx=await catalog.restore(ref,{purpose:'historical',at:FIXED_AT});
 if(ticket!==renderEpoch)return;
 const p=block('Course configuration');
 p.append(label('Package revision',pkg.manifest.packageVersion),label('Course day',ctx.context.clock.challengeDate),label('Time zone',ctx.context.clock.timeZone),label('Competition','Play 3 · Synthetic'),label('Window (UTC)',ctx.context.clock.opensAt.slice(11,16)+' – '+ctx.context.clock.closesAt.slice(11,16)+' next day'),label('Layout revision',ctx.context.layout.revision));
 const h=block('Scorecard fixture');
 const table=node('table',undefined,'tip-table');
 const head=node('tr');for(const name of ['Hole','Par','Yards']){const th=node('th',name);th.scope='col';head.append(th)}const thead=node('thead');thead.append(head);table.append(thead);
 const tbody=node('tbody');for(const row of ctx.context.lineup){const tr=node('tr');for(const value of [row.localNumber,row.par,row.yardage])tr.append(node('td',String(value)));tbody.append(tr)}table.append(tbody);h.append(table);
 const rev=node('div',undefined,'revision-links');rev.append(link('Original v1.0.0','#course/fixture-a/1.0.0'),link('Revised v1.1.0','#course/fixture-a/1.1.0'));p.append(rev);
 const activity=block('Simulated attempt');
 activity.append(node('p','Synthetic progress lives in memory for this visit. It is not a score or a real round.'));
 const status=node('p','Checking progress…','tip-status');status.setAttribute('role','status');
 const button=node('button','Create simulated attempt','tip-button tip-button--primary tip-button--block');button.type='button';
 activity.append(status,button);button.disabled=true;
 const originalRef=catalog.contextRef(catalog.resolve('fixture-a','1.0.0'));
 let record=null;
 try{record=await store.read(originalRef)}catch{}
 if(ticket!==renderEpoch)return;
 const update=()=>{status.textContent=record?record.completedHoles+' of 3 fixture holes recorded · revision '+record.revision:'No simulated attempt';button.textContent=record?'Record fixture progress':'Create simulated attempt';button.disabled=!!record&&record.completedHoles===3};
 update();
 if(pkg.manifest.packageVersion!=='1.0.0'){button.disabled=true;button.textContent='Use original revision';status.textContent=record?'Original attempt remains pinned to v1.0.0.':'Revised package cannot reopen the original daily occurrence.';}
 button.addEventListener('click',async()=>{button.disabled=true;try{record=record?await store.advance(originalRef,{},record.revision):await store.start(originalRef);update()}catch(e){status.textContent=e.message;button.disabled=false}});
 main.replaceChildren(link('Back to courses','#','back-link'),title('Course A','Public synthetic fixture · '+pkg.manifest.packageVersion),p,h,activity,releaseDetails());
}
async function render(){
 const ticket=++renderEpoch;
 try{if(location.search)throw Error('Unsupported query route');
 const route=parseRoute(location.hash);if(route.kind==='catalog')home();else if(route.slug===redacted.slug)restricted(route.version);else await course(route,ticket);
 }catch(e){if(ticket===renderEpoch)denied(e.message)}
 if(ticket===renderEpoch)document.querySelector('h1')?.setAttribute('tabindex','-1');
}
try {
 const syntheticSource=new TextEncoder().encode(data.engineDescriptor);
 if(await C.sha256Bytes(syntheticSource)!==data.trust.engine.artifactSha256)throw Error('Fixture engine reference mismatch');
 catalog=await createCatalog({current:[publicPackages[1]],history:[publicPackages[0]],trust:data.trust,descriptorBytes,conditions:data.conditions,savedContexts:data.contexts});
 store=createSimulatedStore(catalog,{authorize:mockAuthorizer(publicPackages.map(pkg=>({pkg,policy})))});
 await render();
 window.addEventListener('hashchange',async()=>{await render();document.querySelector('h1')?.focus()});
 document.documentElement.dataset.previewReady='true';
}catch(e){denied('Foundation verification failed: '+e.message);document.documentElement.dataset.previewReady='error'}
