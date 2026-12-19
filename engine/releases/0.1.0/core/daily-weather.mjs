const compass=['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'];
const skies=['clear','partly cloudy','overcast','rain','snow','fog'];

export function validDailyWeather(value,day){
    return value?.day===day&&value.source==='NWS'&&
        Number.isFinite(value.mph)&&value.mph>=0&&value.mph<=200&&
        Number.isInteger(value.from)&&value.from>=0&&value.from<360&&
        (value.gust===null||Number.isFinite(value.gust)&&value.gust>=value.mph&&value.gust<=250)&&
        (value.recentPrecipMm===undefined||Number.isFinite(value.recentPrecipMm)&&value.recentPrecipMm>=0)&&
        Number.isFinite(value.temperature)&&value.temperature>=-100&&value.temperature<=150&&skies.includes(value.sky);
}

export function turfWetness(weather){
    if(!weather||weather.sky==='snow')return 0;
    const recent=Number.isFinite(weather.recentPrecipMm)?weather.recentPrecipMm:0;
    return Math.min(1,Math.max(weather.sky==='rain'?.3:0,recent/15));
}

export function dryGreenWeather(weather){
    return Boolean(weather&&weather.sky!=='snow'&&Number.isFinite(weather.recentPrecipMm)&&turfWetness(weather)<.15);
}

export function greenFirmness(weather){
    if(weather?.eventTurf)return weather.eventTurf==='firm'?1:0;
    return dryGreenWeather(weather)&&weather.recentPrecipMm<=1&&weather.mph>=5?1:0;
}

export function greenSurfaceLabel(weather){
    if(turfWetness(weather)>=.15)return 'Receptive';
    return greenFirmness(weather)?'Firm':'Normal';
}

export function turfLabel(weather){
    const wetness=turfWetness(weather);
    return wetness>=.65?'Wet turf':wetness>=.15?'Damp turf':'';
}

export function weatherSummary(weather){
    const {sky,temperature,mph,from,gust}=weather;
    const wind=mph?compass[Math.round(from/22.5)%16]+' '+mph+' mph':'Calm';
    return sky[0].toUpperCase()+sky.slice(1)+' · '+temperature+'°F · '+wind+(gust>mph?' · gusts '+gust+' mph':'')+(turfLabel(weather)?' · '+turfLabel(weather):'');
}

