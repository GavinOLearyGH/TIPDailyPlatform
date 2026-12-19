// Same neutral surfaces and deterministic vectors are exercised against original and extracted modules.
export const makeSurface=(name='fairway')=>{
 const tee={id:'test-tee',x:0,z:0},pin={id:'test-pin',x:name==='green'?2:name==='chip'?12:225,z:0};
 const ground=(x,z)=>name==='sloped-green'?.012*x+.008*z:name==='terrain'?.75*Math.sin(x/22)+.09*Math.cos(z):0;
 const surface=(x,z)=>name==='green'||name==='sloped-green'?'green':name==='chip'?(x>7?'green':'fairway'):name==='water'&&x>6?'water':name==='terrain'&&x>45&&x<70?'sand':name==='rough'?'rough':name==='sand'?'sand':'fairway';
 const bounds={minX:-60,maxX:name==='out'?8:340,minZ:-90,maxZ:90};
 return {tees:[tee],pins:[pin],bearing:17,ground,surface,bounds,greenBounds:{minX:-4,maxX:10,minZ:-4,maxZ:4},wall:[],waterHeight:name==='water'?1:-Infinity,obstacles:[],isOutOfBounds:(x,z)=>name==='out'&&x>8};
};
export const cases=[
 ['driver-perfect','fairway',{allowDriverOverdrive:true},[['Driver',1,0,0,'']]],
 ['driver-overdrive','fairway',{allowDriverOverdrive:true},[['Driver',1.1,0,.04,'']]],
 ['driver-miss','fairway',{allowDriverOverdrive:true},[['Driver',1,0,.8,'']]],
 ['iron-gust','terrain',{windProfile:{windModel:'gust-v3',windAngle:65,mph:12,gustMph:20,windSeed:'neutral-vector'},windTick:123},[['7 Iron',.85,.11,-.27,'']]],
 ['iron-wet','fairway',{dailyWeather:{sky:'rain',recentPrecipMm:12,mph:7}},[['6 Iron',.9,.06,.24,'']]],
 ['iron-firm','terrain',{greenSpeed:1.34,dailyWeather:{sky:'clear',recentPrecipMm:0,mph:8}},[['8 Iron',.8,-.12,.15,'']]],
 ['putt-slow','green',{greenSpeed:.8},[['Putter',.31,0,0,'']]],
 ['putt-fast','green',{greenSpeed:1.34},[['Putter',.31,0,0,'']]],
 ['putt-slope','sloped-green',{greenSpeed:1.1},[['Putter',.58,.08,0,'']]],
 ['texas-wedge','chip',{allowTexasWedge:true},[['Putter',.46,0,0,'']]],
 ['chip-roll','chip',{allowChipShots:true},[['Putter',.10,0,0,''],['PW',.34,0,0,'chip-roll']]],
 ['chip-sit','chip',{allowChipShots:true},[['Putter',.10,0,0,''],['GW',.38,0,.12,'chip-sit']]],
 ['chip-spin','chip',{allowChipShots:true},[['Putter',.10,0,0,''],['SW',.40,0,-.19,'chip-spin']]],
 ['legacy-chip','chip',{},[['Putter',.10,0,0,''],['LW',.32,0,0,'run']]],
 ['rough-second-shot','rough',{},[['Putter',.1,0,0,''],['3 Wood',.6,.02,.36,'']]],
 ['sand-second-shot','sand',{},[['Putter',.1,0,0,''],['SW',.8,0,.25,'']]],
 ['water-relief','water',{},[['LW',.5,0,0,'']]],
 ['out-and-retee','out',{},[['Driver',1,0,0,''],['Driver',.9,.05,.13,'']]],
 ['blocked-overdrive','fairway',{},[['Driver',1.1,0,0,'']]],
 ['overdrive-off-tee','fairway',{allowDriverOverdrive:true},[['7 Iron',.5,0,0,''],['Driver',1.1,0,0,'']]],
];
const compact=n=>typeof n==='number'?Number(n.toFixed(9)):n;
const normalize=value=>JSON.parse(JSON.stringify(value,(_,v)=>compact(v)));
export async function runVectors(core){
 const m=async n=>import(new URL(n+'.mjs',core));
 const round=await m('round'),p=await m('physics'),e=await m('execution'),w=await m('wind'),weather=await m('daily-weather'),short=await m('short-game'),geo=await m('geometry'),terrain=await m('terrain-tiles'),v=await m('visuals'),sky=await m('sky'),control=await m('controls'),lie=await m('club-lie'),scores=await m('scoring-highlights');
 const shots=cases.map(([name,surface,setup,actions])=>{
  const r=round.createRound(makeSurface(surface),setup); const trace=[];
  for(const action of actions){const accepted=r.hit(...action);let steps=0,checkpoints=[];while(['air','roll','drop'].includes(r.state.ball.mode)&&steps++<21600){r.step();if(steps===1||steps===60||steps===240||steps%480===0)checkpoints.push({step:steps,ball:normalize(r.state.ball)});}if(steps>=21600)throw Error('unsettled '+name);trace.push({accepted,steps,checkpoints,state:normalize(r.state)});}
  return {name,trace};
 });
 const timing=['Driver','7 Iron','LW','Putter'].flatMap(club=>[.15,.8,1].flatMap(power=>[-.85,-.13,0,.27,.91].map(pos=>({club,power,pos,contact:e.resolveExecution(club,power,pos,'teed'),window:e.executionWindow(club,power,'teed')}))));
 const gusts=['fixed','clock-v1','gust-v2','gust-v3'].map(windModel=>{const wind=w.createWind({windModel,windAngle:123,mph:10,gustMph:18,windSeed:'synthetic-gust'});return {windModel,samples:[0,.5,5,12,37,110].map(t=>wind.sample(t,17))}});
 const conditions=[undefined,{sky:'rain',recentPrecipMm:10,mph:8},{sky:'clear',recentPrecipMm:0,mph:8},{sky:'snow',recentPrecipMm:1,mph:3}].map(q=>[weather.turfWetness(q),weather.greenFirmness(q),weather.dryGreenWeather(q),sky.skyAppearance(q)]);
 const greens=[.8,.9,1,1.1,1.24,1.34].map(speed=>[p.greenStimp(speed),p.greenSpeedLabel(speed),p.estimatePutt(.4,speed)]);
 const chip=short.chipTypes.map(id=>[id,short.resolveChipContact(id,.6,.1,{id:'fairway',surface:'fairway'})]);
 const path=geo.geometryPath('M 0 0 L 2 0 Q 3 1 2 2 L 0 2 Z');
 const geometry=[geo.containsPoint(path,1,1),geo.containsPoint(path,3,3),geo.sampleGeometryPath(path[0],5),geo.withinArea(path,2.1,0,.2)];
 const field=terrain.sampleTerrain({minX:0,maxX:4,minZ:0,maxZ:4},{minX:0,maxX:4,minZ:0,maxZ:4},1,(x,z)=>.2*x+.1*z,2);
 const terrainData={samples:[field.height(.4,.6),field.height(2.4,3.6)],visible:terrain.terrainVisible({center:[3,0,2],radius:1},{eye:[0,2,2],forward:[1,0,0],right:[0,0,1],up:[0,1,0],ratio:1.5})};
 const render=[v.puttingTargetOpacity({x:1,y:1},{x:0,y:0},{x:3,y:0},1),v.puttingTargetOpacity(null,null,null,.01),v.terrainBlocksCue([0,0,0],{x:5,y:0,z:0},()=>1),v.terrainBlocksCue([0,2,0],{x:5,y:2,z:0},()=>0),sky.skyTextureSize];
 const controls=[control.dragPower(.4,false),control.dragPower(.7,true),control.dragHeading(.1,.2,30),control.keyboardPower(350,true)];
 const lies=['teed','heavy','rough','sand','fairway','green'].map(id=>lie.clubLie('Driver',id));
 const scoring=[{par:3,strokes:1,penalties:0},{par:4,strokes:2,penalties:0},{par:5,strokes:2,penalties:0},{par:4,strokes:2,penalties:1}].map(scores.classifyScore);
 const clubs=Object.fromEntries(Object.entries(p.clubs).map(([k,v])=>[k,v]));
 return normalize({shots,timing,gusts,conditions,greens,chip,geometry,terrainData,render,controls,lies,scoring,clubs});
}
