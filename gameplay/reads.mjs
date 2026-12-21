// Generic, presentation-only green and shot readings based on Daily Challenge. No course-specific data.
import {groundGradient,mix} from '../engine/releases/0.1.0/core/physics.mjs';

// The engine draws region grid strokes at +.04m and moving downhill marks
// at +.05m, above the cup at +.013m. Exclude a presentation-only collar;
// .45m also accounts for the .5m grid segments and moving marker extent.
export function greenGridRegion(course,pin){
    return Object.freeze({bounds:course.greenBounds,
        contains:(x,z)=>course.surface(x,z)==='green'&&Math.hypot(x-pin.x,z-pin.z)>=.45});
}

export function puttingRead(ball,pin,ground,onGreen=()=>true){
    const span=Math.hypot(pin.x-ball.x,pin.z-ball.z);
    const elevation=Math.round((ground(pin.x,pin.z)-ground(ball.x,ball.z))/.0254);
    const elevationLabel=elevation===0?'Cup level':
        'Cup '+Math.abs(elevation)+' in '+(elevation>0?'uphill':'downhill');
    const point=progress=>{
        const x=mix(ball.x,pin.x,progress),z=mix(ball.z,pin.z,progress);
        return {x,y:ground(x,z),z};
    };
    let start=0;
    const fromGreen=onGreen(ball);
    if(!fromGreen){
        // Follow the final stretch of putting surface back from the cup.
        const steps=Math.ceil(span/.25);
        start=1;
        for(let i=1;i<=steps;i++){
            const progress=1-i/steps;
            if(!onGreen(point(progress)))break;
            start=progress;
        }
    }
    const stations=(1-start)*span<=.9144?[['Near the cup',.5]]:
        [[fromGreen?'Near the ball':'Green entry',.08],[fromGreen?'Mid-putt':'Mid-green',.5],['Near the cup',.92]];
    const slopes=stations.map(([label,progress])=>{
        const at=point(mix(start,1,progress));
        return slopeReading(label,at,ground);
    });
    return {summary:(span/.3048).toFixed(1)+' ft · '+elevationLabel,slopes};
}

function slopeReading(label,at,ground){
    const grade=groundGradient(ground,at.x,at.z),size=Math.hypot(grade.x,grade.z);
    const degrees=(Math.atan(size)*180/Math.PI).toFixed(1);
    if(degrees==='0.0')return {label,at,degrees};
    const x=at.x-grade.x/size*.25,z=at.z-grade.z/size*.25;
    return {label,at,degrees,downhill:{x,y:ground(x,z),z}};
}

// Sample landing areas, not a line from the tee to the cup. The interior
// check keeps readings clear of fringes, runoff and in-green hazards.
export function landingRead(tee,pin,ground,{bounds,contains}){
    const {minX,maxX,minZ,maxZ}=bounds;
    const heading=Math.atan2(pin.z-tee.z,pin.x-tee.x),dx=Math.cos(heading),dz=Math.sin(heading);
    const safe=(x,z)=>[[0,0],[.65,0],[-.65,0],[0,.65],[0,-.65]].every(([a,b])=>contains(x+a,z+b));
    const candidates=[];
    for(let i=1;i<16;i++)for(let j=1;j<16;j++){
        const x=mix(minX,maxX,i/16),z=mix(minZ,maxZ,j/16);
        if(Math.hypot(x-pin.x,z-pin.z)>2.1&&safe(x,z))
            candidates.push({x,z,along:x*dx+z*dz,across:-x*dz+z*dx});
    }
    if(!candidates.length)return {slopes:[]};
    const a=Math.min(...candidates.map(p=>p.along)),b=Math.max(...candidates.map(p=>p.along));
    const c=Math.min(...candidates.map(p=>p.across)),d=Math.max(...candidates.map(p=>p.across));
    const selected=[],spacing=Math.max(1.8,Math.min(b-a,d-c)*.24);
    const slopes=[];
    for(const [label,depth,side] of [['Front green',.19,.39],['Middle green',.50,.68],['Back green',.81,.36]]){
        const u=mix(a,b,depth),v=mix(c,d,side);
        const error=p=>(p.along-u)**2+(p.across-v)**2;
        const at=candidates.filter(p=>selected.every(q=>Math.hypot(p.x-q.x,p.z-q.z)>=spacing)).sort((p,q)=>error(p)-error(q))[0];
        if(at){selected.push(at);slopes.push(slopeReading(label,{x:at.x,y:ground(at.x,at.z),z:at.z},ground));}
    }
    return {slopes};
}


export function patchmanDistances(metrics){
    const feet=metrics?.club==='Putter'||metrics?.total<10;
    const unit=feet ? .3048 : .9144, suffix=feet?' ft':' yd';
    return Object.fromEntries(['carry','bounceRoll','total'].map(key=>[key,metrics?(metrics[key]/unit).toFixed(1)+suffix:'—']));
}

export function patchmanShotDetail({count,club,shotType,power,contact,startingLie,outcome,saved=false}){
    return [count?'Shot '+count:null,club,shotType,Number.isFinite(power)?Math.round(power*100)+'%':null,contact,
        startingLie?'From '+startingLie:null,outcome,saved?'Saved':null].filter(Boolean).join(' · ');
}

import {clubs} from '../engine/releases/0.1.0/core/physics.mjs';
const readableGrade=.002;
function readPutt(course,ball,pin){
    const dx=pin.x-ball.x,dz=pin.z-ball.z,length=Math.hypot(dx,dz);
    if(length<.07)return 'Mostly level';
    const grade=(course.ground(pin.x,pin.z)-course.ground(ball.x,ball.z))/length;
    const pace=Math.abs(grade)<readableGrade?'Mostly level':grade>0?'Uphill':'Downhill';
    if(length<.61)return pace;

    const alongX=dx/length,alongZ=dz/length;
    const crossGrades=[];
    for(const progress of [.1,.25,.4,.55,.7,.85,.95]){
        const x=ball.x+dx*progress,z=ball.z+dz*progress;
        if(course.surface(x,z)!=='green')return pace;
        const slope=groundGradient(course.ground,x,z);
        crossGrades.push(-slope.x*alongZ+slope.z*alongX);
    }
    const average=grades=>grades.reduce((sum,value)=>sum+value,0)/grades.length;
    const clearDirection=(grades,minimum)=>{
        const mean=average(grades);
        if(Math.abs(mean)<.004)return 0;
        const direction=Math.sign(mean);
        return grades.filter(grade=>grade*direction>=readableGrade).length>=minimum?direction:0;
    };
    const first=clearDirection(crossGrades.slice(0,3),3);
    const last=clearDirection(crossGrades.slice(-3),3);
    if(first&&last===-first)return pace+' · Double breaker';

    const overall=clearDirection(crossGrades,5);
    return overall?pace+(overall>0?' · Right to left':' · Left to right'):pace;
}

function readTexasWedge(course,ball,pin,startingLie){
    if(startingLie==='rough')return 'Rough slows the roll';
    if(startingLie==='sand')return 'Sand slows the roll sharply';
    const dx=pin.x-ball.x,dz=pin.z-ball.z,length=Math.hypot(dx,dz);
    const steps=Math.max(1,Math.ceil(length/.3));
    for(let i=1;i<=steps;i++){
        const point={x:ball.x+dx*i/steps,z:ball.z+dz*i/steps};
        const lie=course.surface(point.x,point.z);
        if(lie==='green'){
            const grade=(course.ground(point.x,point.z)-course.ground(ball.x,ball.z))/(length*i/steps||1);
            const approach=grade>.01?'Uphill to the green':grade<-.01?'Downhill to the green':'Allow for slower grass';
            const [,greenBreak]=readPutt(course,point,pin).split(' · ');
            return greenBreak?approach+' · '+greenBreak:approach;
        }
        if(lie==='sand')return 'Bunker in the direct line';
        if(lie==='water')return 'Water in the direct line';
        if(lie==='rough')return 'Rough in the direct line';
        if(lie!=='fairway'&&lie!=='surround')return 'Check the route to the green';
    }
    return 'Allow for slower grass';
}

export function caddieMessage(course,{ball,pin,club,firmness,nearGreen,lastShot,shortShot,texasWedge}){
    const lie=course.surface(ball.x,ball.z);
    if(club==='Putter')return texasWedge?readTexasWedge(course,ball,pin,lie):lie==='green'?readPutt(course,ball,pin):'';
    const distance=Math.hypot(pin.x-ball.x,pin.z-ball.z);
    if(nearGreen&&lie==='rough')return 'From rough, allow for less check on landing.';
    if(firmness>0&&(lie==='fairway'||lie==='surround'||lie==='tee')&&distance<=(clubs[club]?.carry??0)*.9144+4){
        return clubs[club].roll>=.84?'Firm green · Leave room for roll':
            'Firm green · Expect more bounce';
    }
    const first=lastShot?.firstContact;
    if(nearGreen&&first&&course.surface(first.x,first.z)==='surround'){
        return 'Last shot landed on the fringe and released '+(lastShot.bounceRoll/.9144).toFixed(1)+' yd.';
    }
    return '';
}

