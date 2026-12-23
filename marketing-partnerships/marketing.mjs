import '../course-development/guide.mjs';
const byId=id=>document.getElementById(id);
const audience={
 club:['Private clubs & country clubs','What if your members could enjoy your course wherever they are, every day of the year?','GM, Director of Golf, Board or Membership Director','Member connection, winter engagement, club pride and participation beyond regular golfers.','How do members engage with the club outside playing hours? Which club events could benefit from a virtual competition?','A single branded challenge or authorized signature-hole pilot.','Participation, repeat activity, completed challenges and repeat event demand.'],
 public:['Public golf courses','What if visitors could experience the character of your golf course before booking a tee time?','Owner, operator or Director of Golf','Awareness, repeat visits, local competition and accessible introduction to the destination.','How do you attract new golfers? What seasonal campaigns already bring people to the course?','An original signature-hole promotion with a measurable call to action.','Plays, repeat activity, attributable clicks to tee-time information and partner feedback.'],
 charity:['Charities & fundraisers','What if supporters could take part in your golf fundraiser even if they cannot attend the outing?','Fundraising Director, event chair or nonprofit team','Broader participation, potential sponsorship and a measurable additional fundraising activity.','What is the reachable audience, fundraising goal, approved entry model and current donation process?','A sponsor-funded or approved donation-based one-hole challenge.','Verified entrants, completed attempts, gross receipts, expenses and reconciled net proceeds.'],
 event:['Events, corporate partners & sponsors','What if every guest could compete in an event-branded golf challenge on their phone?','Event organiser, corporate marketing or sponsorship lead','Interactive activation, authentic participation and consent-based follow-up opportunities.','What experience are you trying to add? Who attends, and how will success be measured?','A time-limited branded challenge and approved event leaderboard.','Demo starts, entrants, completions, sponsor interactions where measured and qualified enquiries.'],
 resort:['Resorts, golf associations & destinations','What if your golfing community could stay connected to the destination all year?','Marketing Director, Executive Director or tourism partner','Destination discovery, community campaigns and ongoing engagement.','Which golf experiences define your destination? What brand, asset and access rights do you control?','An original regional-inspired challenge or multi-day campaign.','Participation, repeat play, referral clicks where measured and repeat campaign demand.']
};
const fields=['title','question','buyer','value','discovery','pilot','kpi'];
let selected='club', timer;
function announce(text){const s=byId('copy-status');s.textContent=text;clearTimeout(timer);timer=setTimeout(()=>s.textContent='',4500)}
async function copyText(text){try{await navigator.clipboard.writeText(text);announce('Copied to clipboard.')}catch{announce('Clipboard unavailable. Select and copy the visible text manually.')}}
for(const button of document.querySelectorAll('[data-audience]'))button.addEventListener('click',()=>{
 selected=button.dataset.audience;
 for(const b of document.querySelectorAll('[data-audience]'))b.setAttribute('aria-pressed',String(b===button));
 fields.forEach((f,i)=>byId('audience-'+f).textContent=audience[selected][i]);
});
byId('copy-audience').addEventListener('click',()=>copyText(audience[selected].join('\n\n')));
const inputs=['attendees','participation','entry','packages','sponsor','costs'];
const money=n=>n.toLocaleString('en-US',{style:'currency',currency:'USD',minimumFractionDigits:2,maximumFractionDigits:2});
let scenario='';
function calculate(){
 const [reach,rate,entry,packages,sponsor,costs]=inputs.map(id=>{const el=byId(id),n=el.valueAsNumber;return Math.min(Number(el.max),Math.max(Number(el.min),Number.isFinite(n)?n:Number(el.min)))});
 const participants=Math.round(Math.floor(reach)*rate/100);
 const gross=Math.round(participants*Math.floor(packages)*entry*100)/100;
 const net=Math.round((gross+sponsor-costs)*100)/100;
 const values={paying:participants.toLocaleString('en-US'),gross:money(gross),'sponsor-total':money(sponsor),'cost-total':money(costs),net:money(net)};
 for(const [id,val] of Object.entries(values))byId(id).textContent=val;
 scenario='Illustrative fundraising scenario — not a forecast or quote.\nAudience: '+reach+'; participation: '+rate+'%; estimated paying participants: '+participants+'; entry: '+money(entry)+'; packages per participant: '+Math.floor(packages)+'; gross entries: '+money(gross)+'; sponsor: '+money(sponsor)+'; costs: '+money(costs)+'; estimated net: '+money(net)+'.\nValidate entry, eligibility, payment, refund, prize and fundraising requirements.';
}
inputs.forEach(id=>byId(id).addEventListener('input',calculate));calculate();
byId('copy-scenario').addEventListener('click',()=>copyText(scenario));
byId('print-onepager').addEventListener('click',()=>{document.body.classList.add('print-onepager');window.print()});
window.addEventListener('afterprint',()=>document.body.classList.remove('print-onepager'));
document.documentElement.dataset.marketingReady='true';
