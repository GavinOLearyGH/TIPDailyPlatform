// V1.6 — pure review model. No booking, CRM, quote, server, payment or gameplay change.
import {AUDIENCES,SCOPES as COURSE_SCOPES,PURPOSES,ACCESS,REFERENCES,validateBrief,makeBrief} from '../course-partnership/partnership-model.mjs';
export {AUDIENCES,PURPOSES,ACCESS,REFERENCES};
const opt=(label,description)=>Object.freeze({label,description});
export const SCOPES=Object.freeze({
 event:opt('One-day golf event','A single-hole, free closest-to-the-pin or hole-in-one rehearsal using an approved TIPLinks par 3. A partner-branded or paid official event requires separate scope.'),
 series:opt('Seasonal / multi-day challenge','A proposed series of agreed holes and sessions. Start with one free challenge rehearsal; shared rankings, scheduling and participant tracking need separate validation.'),
 ...COURSE_SCOPES
});
export const MODELS=Object.freeze({
 pilot:opt('Scoped pilot','A defined one-time rehearsal or design pilot with deliverables and acceptance criteria; expansion quoted separately.'),
 project:opt('Defined build project','One-time scoped design, build, QA and handoff fee. Support, hosting and programme changes are separate unless expressly agreed.'),
 ongoing:opt('Build + ongoing service','An initial scoped build plus separately agreed recurring hosting, event programming, reporting and support.')
});
export const CONTEXTS=Object.freeze({
 cold:'Cold outreach',conference:'Conference / introduction',discovery:'Discovery meeting',followup:'Follow-up / proposal discussion'
});
export const GATES=Object.freeze([
 ['objective','Audience, objective and success measures discussed'],
 ['decision','Decision-maker, approvals and intended timing discussed'],
 ['rights','Reference assets, branding and permission requirements discussed'],
 ['operations','Delivery, access, rules, data and support requirements discussed'],
 ['commercial','Scope, fee structure, acceptance and next decision discussed']
].map(Object.freeze));
export const OUTPUTS=Object.freeze({
 agenda:'Discovery meeting agenda',proposal:'Partner proposal draft',pilot:'Pilot & delivery plan',email:'Cold outreach email',call:'Cold call guide',conference:'Conference follow-up',worksheet:'Internal commercial worksheet'
});
export const DEFAULT=Object.freeze({name:'',audience:'events',scope:'event',purpose:'charity',access:'public',references:'pending',context:'discovery',model:'pilot',currency:'USD',initial:'',monthly:'',months:'',checks:Object.freeze(Object.fromEntries(GATES.map(([k])=>[k,false])))});
const CURRENCIES=Object.freeze({USD:'US dollar (USD)',EUR:'Euro (EUR)',GBP:'British pound (GBP)'});
export {CURRENCIES};
function requireChoice(key,options,value){if(typeof value!=='string'||!Object.hasOwn(options,value))throw Error('Choose a supported '+key+'.');return value}
function cleanName(value){if(typeof value!=='string')throw Error('Invalid organisation label.');const name=value.trim();if(name.length>64||/[\p{Cc}\p{Cf}]/u.test(name))throw Error('Use a public or fictional organisation label up to 64 characters.');return name}
function fee(value,label){if(typeof value!=='string'||!(/^(?:|\d{1,7}(?:\.\d{1,2})?)$/.test(value)))throw Error(label+' must be blank or a non-negative amount with up to two decimals.');if(value!==''&&Number(value)>1000000)throw Error(label+' must not exceed 1,000,000.');return value}
function duration(value){if(typeof value!=='string'||!(/^(?:|[1-9]\d?)$/.test(value))||Number(value)>60)throw Error('Enter a whole service term from 1 to 60 months, or leave it blank.');return value}
export function validateDraft(value){
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid commercial draft.');
 const choices={audience:AUDIENCES,scope:SCOPES,purpose:PURPOSES,access:ACCESS,references:REFERENCES,context:CONTEXTS,model:MODELS,currency:CURRENCIES};
 const c={name:cleanName(value.name),...Object.fromEntries(Object.entries(choices).map(([k,v])=>[k,requireChoice(k,v,value[k])]))};
 const checks=value.checks;
 if(!checks||!GATES.every(([k])=>typeof checks[k]==='boolean'))throw Error('Invalid discussion checklist.');
 return Object.freeze({...c,initial:fee(value.initial,'Initial project/pilot fee'),monthly:c.model==='ongoing'?fee(value.monthly,'Monthly service assumption'):'',months:c.model==='ongoing'?duration(value.months):'',checks:Object.freeze(Object.fromEntries(GATES.map(([k])=>[k,checks[k]])))});
}
export function encodeCourseTransfer(value){
 return JSON.stringify({type:'TIP-course-discovery-v1.5',brief:validateBrief(value)});
}
export function importCourseTransfer(text){
 if(typeof text!=='string'||text.length>2000)throw Error('Paste a Course Partnership Experience handoff, no more than 2,000 characters.');
 try{
  const value=JSON.parse(text);if(value?.type!=='TIP-course-discovery-v1.5')throw Error();
  const brief=validateBrief(value.brief);
  return validateDraft({...DEFAULT,...brief,model:'project'});
 }catch{throw Error('Not a valid V1.5 course handoff. Copy the commercial inputs from the Course Partnership Experience and try again.')}
}
const cents=s=>s===''?null:Math.round(Number(s)*100);
export function estimate(draft){
 const d=validateDraft(draft),i=cents(d.initial),m=d.model==='ongoing'?cents(d.monthly):null,t=d.model==='ongoing'&&d.months!==''?Number(d.months):null;
 const complete=i!==null&&(d.model!=='ongoing'||m!==null&&t!==null);
 return {currency:d.currency,initial:i,monthly:m,months:t,total:complete?i+(d.model==='ongoing'?m*t:0):null};
}
const money=(c,amount)=>amount===null?'To be agreed':new Intl.NumberFormat('en-US',{style:'currency',currency:c,currencyDisplay:'code'}).format(amount/100);
const url='https://gavinolearygh.github.io/TIPDailyPlatform/';
const courseScope=d=>Object.hasOwn(COURSE_SCOPES,d.scope);
export function derive(input){
 const d=validateDraft(input),a=AUDIENCES[d.audience],p=PURPOSES[d.purpose],x=ACCESS[d.access],r=REFERENCES[d.references],s=SCOPES[d.scope];
 const course=courseScope(d)?makeBrief(d):null,program=course?p.program:d.scope==='event'?'One agreed free par-3 rehearsal; evaluate fit before any official event.':'An initial free challenge followed by a proposed recurring series, pending operational validation.';
 const deliverable=course?course.deliverable:d.scope==='event'?'Configured TIPLinks par-3 preview, QR/player link, approved rules review, same-tab organiser rehearsal and exportable aggregate.':'A scoped series concept, proposed hole/format calendar, first playable challenge and review report; scheduling and shared scoring are not activated.';
 const pilot=course?course.pilot:d.scope==='event'?'Configure and rehearse a free event with the existing four supported TIPLinks par 3s and 1–10 attempts. Verify rules, mobile browser, QR and actual single-tab aggregate.':'Rehearse one free single-hole event. Agree a series calendar and validate identity, shared results, schedule enforcement and reporting before any multi-day launch.';
 const completed=GATES.filter(([k])=>d.checks[k]).length,open=GATES.filter(([k])=>!d.checks[k]).map(([,label])=>label);
 const next=completed===GATES.length?'Review the draft with the decision-maker; secure explicit scope, commercial and technical approval before commissioning.':'Use the next discovery discussion to address: '+open[0]+'.';
 const approval=['Original or explicitly authorised creative material only; obtain approved branding and permissions.','Confirm mobile access, competition terms, support, security, privacy and reporting before live event/course deployment.', 'Official shared results, secure access, enforced schedules, payments and event-wide tracking require separate implementation and validation.', 'No agreed fee, date, revenue, sponsor exposure, unique participants or engagement outcome is implied.'];
 if(d.access!=='public')approval.push(x.description);
 if(d.references!=='concept')approval.push(r.description);
 if(d.purpose==='charity')approval.push('Confirm beneficiary, donation or entry arrangements, eligibility, competition/prize rules, refunds and reconciliation before any paid event; no funds have been collected here.');
 if(d.purpose==='members'&&d.access==='public')approval.push('A public link does not restrict a member competition; confirm eligibility and access requirements.');
 if(d.audience==='events'&&['nine','eighteen'].includes(d.scope))approval.push('Consider a smaller event or signature-hole pilot before a full course commitment.');
 if(d.model==='pilot'&&course&&d.scope!=='signature')approval.push('The proposed pilot covers only a representative discovery/playability review, not the entire multi-hole course.');
 const measures=[...p.metrics];if(!course)measures.unshift('Accepted shots, valid green / ace shots and completion in the demo tab (not audience totals)');
 return {draft:d,name:d.name||'[Organisation]',audience:a.label,players:a.audience,opportunity:a.focus,scope:s.label,objective:p.label,program,deliverable,pilot,technical:course?course.technical:'Use existing V1.3 event configuration and V1.4 organiser delivery/review; any new course uses the Course Development Playbook and first approval gate.',measures,access:x.label,accessNote:x.description,references:r.label,referenceNote:r.description,model:MODELS[d.model].label,modelNote:MODELS[d.model].description,completed,open,next,approval,estimate:estimate(d),preview:url+(course?'course-partnership/index.html':'partner-event/index.html'),course:!!course};
}
const bullets=values=>values.map(s=>'• '+s).join('\n');
const heading=(title,b)=>['THE IRISH PAR — '+title.toUpperCase(),'Golf. Beyond the Course.','Prepared for '+b.name+' · Review draft, not a binding offer',''].join('\n');
const discussion=b=>['Partner type: '+b.audience,'Audience: '+b.players,'Objective: '+b.objective,'Proposed format: '+b.scope,'Intended access: '+b.access,'Reference approach: '+b.references].join('\n');
const scopeArticle=b=>b.scope.toLowerCase().startsWith('18-')?'an ':'a ';
function proposal(b){
 return [heading('Partnership proposal',b),'PURPOSE',b.opportunity,'The Irish Par brings virtual golf to members, guests and supporters through an accessible browser experience.','',discussion(b),'','PROPOSED SCOPE',b.deliverable,'','FIRST PILOT',b.pilot,'','ENGAGEMENT AND MEASUREMENT',b.program,bullets(b.measures),'Actual outcomes require agreed definitions, approved collection and reporting; the practice and event demos do not provide event-wide tracking.','','COMMERCIAL STRUCTURE',b.model+'. '+b.modelNote,'Fees, taxes, third-party costs, payment milestones, service level, timescale, change control and ownership/licensing are to be agreed in writing. No prices or dates are quoted here.','','DEPENDENCIES AND ACCEPTANCE',b.technical,bullets(b.approval),'','DEMONSTRATION',b.preview,'TIPLinks is an original fictional practice course. Event rehearsals are browser-tab-local and have no official leaderboard or payment.','','NEXT STEP','Agree discovery objectives, approved references, first pilot, acceptance, decision-makers and a written scope before any commitment.'].join('\n')
}
export function material(input,key){
 const b=derive(input),d=b.draft;
 switch(requireChoice('material',OUTPUTS,key)){
 case 'agenda':return [heading('Discovery meeting agenda',b),'Objective: understand what a useful '+b.scope.toLowerCase()+' could achieve.','Conversation context: '+CONTEXTS[d.context],'','DISCOVERY QUESTIONS',bullets(['Who are we trying to engage, and when would they play?','What would a successful '+b.objective.toLowerCase()+' outcome look like and how would it be measured?','What course or event identity, original assets and approved references are available?','Who can approve the brief, rights, budget, operations and acceptance?','What access, rules, schedule, sponsor, support and data requirements apply?','What is the smallest useful pilot, and what decision follows it?']),'','PLAYABLE DEMO',b.preview,'','DISCUSSION CHECKLIST (self-assessed, not approvals)',...GATES.map(([k,label])=>(d.checks[k]?'Discussed: ':'Open: ')+label),'','NEXT DISCUSSION',b.next].join('\n');
 case 'proposal':return proposal(b);
 case 'pilot':return [heading('Pilot & delivery plan',b),discussion(b),'','1 · Agree the pilot',b.pilot,'Acceptance: agree audience, scope, responsibilities, rules, reference permissions and measurable review criteria.','','2 · Build or rehearse the approved scope',b.technical,'Acceptance: confirm the approved preview loads and plays on target devices using the existing authentic gameplay. No work commissioned from this draft.','','3 · Validate operations',b.accessNote,b.referenceNote,'Acceptance: test mobile link/QR where applicable, approved competition and isolation, support plan; resolve live access and tracking before external launch.','','4 · Review measured outcomes',bullets(b.measures),'Separate demo-session aggregates from official event-wide metrics and hypothetical fundraising scenarios.','','5 · Decision gate','Agree whether to stop, refine or scope the next phase. Expansion, fee, dates, deployment and service terms need explicit approval.','','Proposed next action: '+b.next,'Preview: '+b.preview].join('\n');
 case 'email':return ['Subject: Bringing '+b.name+' beyond the course','','Hi [Name],','','I’m Gavin from The Irish Par. We create browser-based virtual golf experiences, from a one-hole challenge to an original virtual course.','','I thought '+scopeArticle(b)+b.scope.toLowerCase()+' could be worth exploring for '+b.name+', particularly if '+b.objective.toLowerCase()+' is something you’re interested in. We could begin with a small playable demonstration, discuss your audience and agree what success would look like.','','You can see the review experience here: '+b.preview,'','Would you be open to a short discovery conversation? No commitment — I’d welcome your perspective on what might fit.','','Gavin O’Leary','The Irish Par · Golf. Beyond the Course.'].join('\n');
 case 'call':return ['COLD CALL GUIDE — THE IRISH PAR','For '+b.name+' · '+b.audience,'','Opening: Hello [Name], Gavin here from The Irish Par. We build browser-based virtual golf experiences for golf communities, from one-hole events to original courses. Could I take a minute to explain why '+scopeArticle(b)+b.scope.toLowerCase()+' might be relevant?','','Ask:',bullets(['Do you look for ways to connect with your audience beyond the physical course or event?','Is '+b.objective.toLowerCase()+' a priority, and how would you know it worked?','Who would be involved in evaluating a pilot?']),'','Offer a free review demo: '+b.preview,'Ask whether a short discovery conversation would be useful. Do not quote fees or promise outcomes.'].join('\n');
 case 'conference':return ['Subject: Following up on The Irish Par virtual golf demo','','Hi [Name],','','Thank you for connecting with The Irish Par at [Conference / meeting]. It was great to discuss how browser-based golf might fit '+b.name+'.','','' + (scopeArticle(b)==='an '?'An ':'A ')+b.scope.toLowerCase()+' is one potential starting point, focused on '+b.objective.toLowerCase()+'. Here is the review demo: '+b.preview,'','If helpful, we can arrange a short discussion to understand your audience, creative brief, scope and what you would want to measure. From there we can prepare a proposed pilot for your review.','','Gavin O’Leary','The Irish Par · Golf. Beyond the Course.'].join('\n');
 case 'worksheet':{const e=b.estimate;return [heading('Internal commercial worksheet',b),'INTERNAL PLANNING ONLY — entered assumptions, not an offer','Format: '+b.scope,'Commercial model: '+b.model,b.modelNote,'Currency: '+e.currency,'Initial fee assumption: '+money(e.currency,e.initial),...(d.model==='ongoing'?['Monthly service assumption: '+money(e.currency,e.monthly),'Assumed term: '+(e.months===null?'To be agreed':e.months+' months')]:[]),'Combined assumption: '+money(e.currency,e.total),'Tax, processing, prizes, expenses, hosting, support and third-party costs are not automatically included. Specify inclusions, payment milestones, changes and exclusions before any quote.','','SCOPE AND COST DRIVERS',b.deliverable,b.pilot,bullets(['Creative/design scope and authorised assets','Engineering and mobile/browser QA','Deployment, hosting, access and event operations','Ongoing programming, reporting, support, change requests and service limits']), '','DISCUSSION READINESS',b.completed+'/'+GATES.length+' discussed (not approvals)',...(b.open.length?bullets(b.open).split('\n'):['All topics discussed; explicit approvals still required.']),'Next: '+b.next].join('\n')}
 }
}
export const formatEstimate=e=>({initial:money(e.currency,e.initial),monthly:money(e.currency,e.monthly),total:money(e.currency,e.total)});
