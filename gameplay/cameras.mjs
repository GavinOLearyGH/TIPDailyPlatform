// Generic camera math extracted from the reference flyover. No original course routing.
import {shotCamera} from '../engine/releases/0.1.0/core/controls.mjs';
import {clamp,ease,mix} from '../engine/releases/0.1.0/core/physics.mjs';
const distance=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
const between=(a,b,t)=>({x:mix(a.x,b.x,t),z:mix(a.z,b.z,t)});

function terrainProfile(ground,at,length){
    if(length<=.00001){const p=at(0),height=ground(p.x,p.z);return ()=>height;}
    const count=Math.max(1,Math.ceil(length/2)),step=length/count;
    const heights=Array.from({length:count+1},(_,i)=>{
        const {x,z}=at(i*step);
        return ground(x,z);
    });
    // Smooth by distance so a bunker edge or mound cannot kick the camera up.
    const radius=Math.ceil(18/step);
    const weights=Array.from({length:radius*2+1},(_,i)=>(1+Math.cos(Math.PI*(i-radius)/radius))/2);
    const total=weights.reduce((sum,weight)=>sum+weight,0);
    const profile=heights.map((_,i)=>weights.reduce((sum,weight,j)=>
        sum+weight*heights[clamp(i+j-radius,0,count)],0)/total);
    return travel=>{
        const position=clamp(travel/step,0,count),i=Math.min(Math.floor(position),count-1),t=position-i;
        const a=profile[i],b=profile[i+1];
        const inSlope=(b-profile[Math.max(0,i-1)])/2;
        const outSlope=(profile[Math.min(count,i+2)]-a)/2;
        return mix(a,b,ease(t))+t*(1-t)*((1-t)*inSlope-t*outSlope);
    };
}

export function flyoverPath(course,tee,{direct=false}={}){
    const {minX,maxX,minZ,maxZ}=course.greenBounds;
    const center={x:(minX+maxX)/2,z:(minZ+maxZ)/2};
    const corridor=direct?[]:(course.flyoverPoints??[]);
    const points=[tee,...corridor.filter(p=>p.x>tee.x+3&&p.x<center.x-3),center];
    const samples=[{point:tee,at:0}];
    function append(point){
        const previous=samples.at(-1),length=distance(previous.point,point);
        if(length>.00001)samples.push({point,at:previous.at+length});
    }
    for(let i=1;i<points.length-1;i++){
        const [before,pivot,after]=points.slice(i-1,i+2);
        const cut=Math.min(16,distance(before,pivot)*.32,distance(after,pivot)*.32);
        const entry=between(pivot,before,cut/distance(before,pivot));
        const exit=between(pivot,after,cut/distance(after,pivot));
        append(entry);
        for(let j=1;j<=16;j++){
            const t=j/16;
            append(between(between(entry,pivot,t),between(pivot,exit,t),t));
        }
    }
    append(center);
    const length=samples.at(-1).at;
    function at(travel){
        if(travel<=0)return tee;
        if(travel>=length)return center;
        const index=samples.findIndex(s=>s.at>=travel),a=samples[index-1],b=samples[index];
        return between(a.point,b.point,(travel-a.at)/(b.at-a.at));
    }
    return {length,center,at,grade:terrainProfile(course.ground,at,length)};
}

export function flyoverCamera(course,path,progress,aspect){
    const {length,center,at,grade}=path;
    const {minX,maxX,minZ,maxZ}=course.greenBounds;
    const breadth=Math.max(Math.hypot(maxX-minX,maxZ-minZ)+6,(course.green?.readRadius??22)*2);
    const framing=.85*breadth*Math.max(1,1.1/aspect);
    const endTravel=Math.max(0,length-framing*.58);
    const greenY=course.ground(center.x,center.z);
    const u=clamp(progress,0,1),travel=endTravel*ease(u);
    const point=at(travel),before=at(travel-28),ahead=at(travel+48);
    const first=at(8),tee=at(0),initialAngle=Math.atan2(first.z-tee.z,first.x-tee.x);
    const setback=4*(1-ease(travel/14));
    const climb=ease(travel/36);
    const cruise=mix(course.ground(tee.x,tee.z)+1.55,grade(travel)+14,climb);
    const arrive=ease((u-.74)/.26);
    const eye=[point.x-Math.cos(initialAngle)*setback,
        mix(cruise,greenY+framing*.9,arrive),
        point.z-Math.sin(initialAngle)*setback];
    if(u===1)return {eye,target:[center.x,greenY,center.z]};

    // Average the heading across a longer stretch of fairway, then ease
    // the viewing angles into the stationary green read.
    const heading=Math.atan2(ahead.z-before.z,ahead.x-before.x);
    const dx=center.x-eye[0],dz=center.z-eye[2],dy=greenY-eye[1];
    const delta=Math.atan2(dz,dx)-heading;
    const turn=Math.atan2(Math.sin(delta),Math.cos(delta));
    const yaw=heading+arrive*turn;
    const pitch=mix(mix(6,16,climb)*Math.PI/180,Math.atan2(-dy,Math.hypot(dx,dz)),arrive);
    const look=mix(54,Math.hypot(dx,dy,dz),arrive),reach=look*Math.cos(pitch);
    const target=[eye[0]+reach*Math.cos(yaw),eye[1]-look*Math.sin(pitch),eye[2]+reach*Math.sin(yaw)];
    return {eye,target};
}

export function puttingGreenCamera(ball,pin,ground,aspect,aimHeading){
    const center=between(ball,pin,.5),span=distance(ball,pin);
    const heading=span>.01?Math.atan2(pin.z-ball.z,pin.x-ball.x):aimHeading;
    const elevation=Math.max(ground(ball.x,ball.z),ground(center.x,center.z),ground(pin.x,pin.z));
    const height=Math.max(6.5,5.5/Math.max(.25,aspect),span*1.3+2);
    const setback=height*.42;
    return {
        eye:[center.x-Math.cos(heading)*setback,elevation+height,center.z-Math.sin(heading)*setback],
        target:[center.x,elevation,center.z]
    };
}


// The reference uses the putting lens throughout a putt, defers following
// until .3s after release, and eases the camera (9/s). Only view state is
// interpolated; the ball's position, velocity and clock remain engine-owned.
export function shotViewCamera({ball,visible=ball,ground,heading,putting,active,previous,elapsed}){
    const offset=visible.y-ball.y;
    const desired=shotCamera(visible,offset?(x,z)=>ground(x,z)+offset:ground,
        heading,putting,active&&ball.time>.3&&ball.mode!=='drop');
    if(!active||!previous)return desired;
    const smoothing=1-Math.exp(-Math.max(0,elapsed)*9);
    return {eye:previous.eye.map((v,i)=>mix(v,desired.eye[i],smoothing)),
        target:previous.target.map((v,i)=>mix(v,desired.target[i],smoothing))};
}
