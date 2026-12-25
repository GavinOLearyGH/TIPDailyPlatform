import {relativeScore} from './round-session.mjs';
import {compass,playingWeather} from '../weather/valentia.mjs';
const $=id=>document.getElementById(id),text=(id,value)=>$(id).textContent=value;
const number=n=>n.toLocaleString('en-US');
export function renderRoundSummary(state){
 const {plan,weather,complete,completed,total,relative,penalties}=state;
 const p=playingWeather(weather),conditions=(weather.source==='review scenario'?'Review scenario':weather.day+' · Valentia')+' · '+(p.mph?compass(weather.from)+' '+p.mph+' mph':'Calm')+' · Stimp '+p.stimp+' · '+p.precipitation+' turf';
 text('round-progress',completed+' of '+plan.holes.length+' holes complete');text('round-running-score',relativeScore(relative));text('round-total',total+' strokes');text('round-conditions',conditions);
 text('completed-format',plan.title);text('completed-score',relativeScore(relative));text('completed-strokes',total+' strokes · Par '+plan.par);text('completed-penalties',penalties+' penalty stroke'+(penalties===1?'':'s'));text('completed-conditions',conditions);
 for(const id of ['round-scorecard-body','final-scorecard-body']){
  const body=$(id),frag=document.createDocumentFragment();
  for(const row of state.rows){const tr=document.createElement('tr');if(row.status==='current')tr.setAttribute('aria-current','true');const values=[row.number,row.par,number(row.yards),row.strokes??'—',row.status==='complete'?relativeScore(row.relative):'—'];values.forEach((val,i)=>{const td=document.createElement(i===0?'th':'td');if(i===0){td.scope='row';td.setAttribute('aria-label','Hole '+row.number+(row.status==='current'?' · current':''))}td.textContent=val;tr.append(td)});frag.append(tr)}
  body.replaceChildren(frag);
 }
 for(const prefix of ['round','final']){text(prefix+'-table-par',plan.par);text(prefix+'-table-yards',number(plan.yards));text(prefix+'-table-strokes',total);text(prefix+'-table-relative',relativeScore(relative))}
 text('round-card-label','Scorecard');text('round-score-status',complete?'Round complete. '+total+' strokes, '+relativeScore(relative)+' versus par.':completed+' holes complete, '+total+' strokes, '+relativeScore(relative)+' versus par.');
}
