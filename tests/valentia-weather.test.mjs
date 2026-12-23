import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {clusterData} from '../dist/tiplinks/cluster-v38.generated.mjs';
import {createLabCatalog} from '../dist/construction/provider-valentia.mjs';
import {createLabCatalog as priorCatalog} from '../construction/provider.mjs';
import {modules} from '../tiplinks/estate-vegetation-cluster-v10.mjs';
import {validateWeather,playingWeather,identity,localWind,scenario,forecastDayAt,loadWeather} from '../weather/valentia.mjs';
import {Wind,Physics} from '../engine/releases/0.1.0/index.mjs';
import {nextReviewSetup} from '../lab/review-progression.mjs';
const actual=validateWeather(JSON.parse(await readFile(new URL('../weather/bootstrap.json',import.meta.url))));
const cat=await createLabCatalog(clusterData),prior=await priorCatalog(clusterData);
const cfg=(entry,w)=>({slug:entry.slug,teeId:'standard',pinId:'centre',weatherRecord:w});
test('Valentia immutable source record: Irish 10 am including DST, coverage, capped extremes, missing archive',async()=>{
 assert.equal(actual.source,'Met Éireann');assert.equal(actual.lockKind,'bootstrap');assert.equal(actual.locationId,'valentia');
 assert.deepEqual(forecastDayAt('2027-06-15T09:00:00.000Z'),{day:'2027-06-15',hour:10,minute:0});
 assert.deepEqual(forecastDayAt('2027-01-15T10:00:00.000Z'),{day:'2027-01-15',hour:10,minute:0});
 assert.throws(()=>validateWeather({...actual,forecastValidAt:actual.day+'T12:00:00.000Z'}),/Invalid/);
 assert.throws(()=>validateWeather({...actual,mph:-1}),/Invalid/);
 assert.throws(()=>validateWeather({...actual,from:360}),/Invalid/);
 assert.throws(()=>validateWeather({...actual,source:'NWS'}),/Invalid/);
 assert.throws(()=>validateWeather(actual,'2027-01-01'),/Invalid/);
 assert.equal(await loadWeather(actual.day,async()=>({status:404})),null);
 await assert.rejects(loadWeather(actual.day,async()=>({status:500,ok:false})),/unavailable/);
 assert.deepEqual(await loadWeather(actual.day,async()=>({ok:true,json:async()=>actual})),actual);
 assert.equal(playingWeather(scenario('gale')).mph,25);assert.equal(playingWeather(scenario('gale')).gust,25);
 assert.equal(playingWeather(scenario('gale')).stimp,9);
 assert.equal(playingWeather(scenario('reverse')).stimp,13);
 assert.equal(playingWeather({...actual,precipCoverageHours:0,sky:'clear',recentPrecipMm:0}).precipitation,'neutral');
 assert.notEqual(await identity(actual),await identity({...actual,mph:actual.mph+1,gust:Math.max(actual.gust,actual.mph+1)}));
});
test('all 18 holes use the exact approved geometry and world-aligned wind, including extreme scenarios',async()=>{
 assert.equal(cat.list.length,18);assert.equal(cat.list.reduce((n,h)=>n+h.tees[0].yardage,0),6710);assert.equal(cat.list.reduce((n,h)=>n+h.par,0),72);
 for(const entry of cat.list){
  const old=await prior.open({slug:entry.slug,teeId:'standard',pinId:'centre'});
  const m=modules.find(m=>m.spec.slug===entry.slug),a0=m.toWorld(0,0);
  for(const w of [actual,scenario('atlantic'),scenario('reverse'),scenario('gale'),scenario('calm')]){
   const a=await cat.open(cfg(entry,w)),p=playingWeather(w),v=a.conditions.snapshot.windVector;
   assert.equal(a.pkg.manifestSha256,old.pkg.manifestSha256);assert.deepEqual(a.geometry,old.geometry);assert.deepEqual(a.slot,old.slot);
   const a1=m.toWorld(v.x,v.z),theta=w.from*Math.PI/180,expected=[-Math.sin(theta)*p.mph*.44704,Math.cos(theta)*p.mph*.44704];
   assert.ok(Math.hypot(a1.x-a0.x-expected[0],a1.z-a0.z-expected[1])<1e-8,'world compass '+entry.slug);
   assert.equal(a.setup.windProfile.gustMph,p.gust);assert.equal(a.setup.windProfile.mph,p.mph);
   assert.equal(Physics.greenStimp(a.setup.greenSpeed),p.stimp);assert.equal(a.conditions.snapshot.clock.challengeDate,w.day);
   assert.equal(a.weatherSha,await identity(w));assert.equal(a.setup.windProfile.windSeed,'valentia-'+a.weatherSha);
   const wind=Wind.createWind(a.setup.windProfile);for(const t of [0,3,20,43,90])assert.ok(wind.sample(t).mph<=25+1e-9);
   // Actual shot, including extreme wet/wind conditions; verify the
   // accepted result is finite and exact animation replay still works.
   const before=a.session.snapshot(),t=a.course.aimTarget(before.round.ball),heading=Math.atan2(t.z-before.round.ball.z,t.x-before.round.ball.x);
   const command={holeId:before.holeId,club:entry.par===3?'4 Hybrid':'Driver',power:.8,heading,position:0,shotType:'',releaseTick:1441};
   const r=a.animationRound(before,command),after=a.session.play(command);let ticks=0;
   while(['air','roll','drop'].includes(r.state.ball.mode)&&ticks++<21600)r.step();
   assert.ok(ticks<21600);assert.deepEqual(r.state,after.round);assert.ok([after.round.ball.x,after.round.ball.y,after.round.ball.z].every(Number.isFinite));
  }
 }
});
test('same weather record is retained on reset and next hole; preview uses no existing player changes',async()=>{
 let s=cfg(cat.list[0],actual);
 for(let i=0;i<18;i++){const a=await cat.open(s);assert.equal(a.weatherSha,await identity(actual));const n=nextReviewSetup(cat.list,s,true);if(i<17){assert.deepEqual(n.weatherRecord,s.weatherRecord);s=n}else assert.equal(n,null);}
 const html=await readFile('dist/tiplinks-daily-weather/index.html','utf8');
 assert.match(html,/Today.s locked forecast/);assert.match(html,/Tomorrow.s forecast preview/);assert.match(html,/Custom practice conditions/);assert.match(html,/Current official warnings/);
 const player=await readFile('dist/lab/main-tiplinks-daily-weather.mjs','utf8');assert.match(player,/cluster-v38\.generated\.mjs/);assert.match(player,/estate-vegetation-cluster-v10\.mjs/);
});
