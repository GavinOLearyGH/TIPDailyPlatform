"""Met Éireann point forecast -> dated immutable preview record.
Uses standard library only. No secrets or runtime client weather service.
"""
import argparse, datetime as dt, json, math, sys, urllib.request, xml.etree.ElementTree as ET
from zoneinfo import ZoneInfo
UTC=dt.timezone.utc
DUBLIN=ZoneInfo('Europe/Dublin')
POINT='https://openaccess.pf.api.met.ie/metno-wdb2ts/locationforecast?lat=51.9397;long=-10.2444'
WARNINGS='https://www.met.ie/Open_Data/json/warning_IRELAND.json'
def stamp(t): return t.astimezone(UTC).isoformat(timespec='milliseconds').replace('+00:00','Z')
def parse(t): return dt.datetime.fromisoformat(t.replace('Z','+00:00')).astimezone(UTC)
def retrieve(url):
    req=urllib.request.Request(url,headers={'User-Agent':'The Irish Par TIPLinks weather preview (https://www.theirishpar.com)'})
    with urllib.request.urlopen(req,timeout=30) as r:
        if r.geturl().split('/')[2] not in ('openaccess.pf.api.met.ie','www.met.ie'): raise ValueError('Unexpected endpoint')
        raw=r.read(2_000_001)
        if len(raw)>2_000_000: raise ValueError('Oversized weather payload')
        return raw
def lock(xml,warnings,day,now,previous=None,bootstrap=False):
    today=now.date()
    if day != today+dt.timedelta(days=0 if bootstrap else 1): raise ValueError('Cannot lock an opened day or unrelated date')
    target=dt.datetime.combine(day,dt.time(10),DUBLIN).astimezone(UTC)
    if target<=now: raise ValueError('Forecast target already passed')
    root=ET.fromstring(xml)
    if root.tag!='weatherdata': raise ValueError('Unexpected XML')
    issue=parse(root.attrib['created'])
    if issue>now+dt.timedelta(minutes=1) or now-issue>dt.timedelta(hours=18): raise ValueError('Forecast issue time invalid or stale')
    if not isinstance(warnings,list) or any(not isinstance(v,dict) for v in warnings) or len(warnings)>100: raise ValueError('Invalid warning feed')
    if len(json.dumps(warnings))>120000: raise ValueError('Warning response too large')
    prior={}
    if previous and previous.get('day')==(day-dt.timedelta(days=1)).isoformat() and previous.get('source')=='Met Éireann':
        prior={parse(p['end']):float(p['mm']) for p in previous.get('precipIntervals',[]) if math.isfinite(float(p['mm'])) and float(p['mm'])>=0}
    instant=None; symbols={}; intervals={}
    for t in root.findall('.//time'):
        if t.get('datatype')!='forecast': continue
        start,end=parse(t.attrib['from']),parse(t.attrib['to'])
        loc=t.find('location')
        if loc is None: continue
        if abs(float(loc.attrib['latitude'])-51.9397)>.02 or abs(float(loc.attrib['longitude'])+10.2444)>.02: raise ValueError('Coordinate mismatch')
        if start==end==target: instant=loc
        p=loc.find('precipitation');sym=loc.find('symbol')
        if end-start==dt.timedelta(hours=1):
            if p is not None and p.get('unit')=='mm':
                mm=float(p.attrib['value'])
                if not math.isfinite(mm) or mm<0 or mm>500: raise ValueError('Invalid precipitation')
                intervals[end]=mm
            if sym is not None: symbols[end]=sym.get('id','').lower()
    if instant is None: raise ValueError('Met Éireann did not return the 10 am Irish forecast')
    def val(tag,key):
        e=instant.find(tag)
        if e is None: raise ValueError('Missing '+tag)
        v=float(e.attrib[key])
        if not math.isfinite(v): raise ValueError('Invalid '+tag)
        return v
    if instant.find('temperature').get('unit')!='celsius': raise ValueError('Unexpected temperature unit')
    temp=val('temperature','value'); wind=val('windSpeed','mps')*2.236936292; direction=val('windDirection','deg')%360
    gust=val('windGust','mps')*2.236936292 if instant.find('windGust') is not None else None
    cloud=val('cloudiness','percent')
    if not(-60<=temp<=60 and 0<=wind<=200 and 0<=cloud<=100 and (gust is None or wind-.25<=gust<=250)): raise ValueError('Out-of-range forecast')
    sym=symbols.get(target,'')
    sky='snow' if any(x in sym for x in ('snow','sleet')) else 'fog' if 'fog' in sym else 'rain' if any(x in sym for x in ('rain','drizzle','shower','thunder')) or intervals.get(target,0)>=.2 else 'overcast' if cloud>=75 else 'partly cloudy' if cloud>=25 else 'clear'
    combined={**prior,**intervals}
    recent=[combined[t] for i in range(24) if (t:=target-dt.timedelta(hours=i)) in combined]
    retained=[{'end':stamp(t),'mm':v} for t,v in sorted(combined.items()) if target-dt.timedelta(hours=24)<t<=target+dt.timedelta(hours=24)]
    return dict(version=1,locationId='valentia',day=day.isoformat(),source='Met Éireann',lockKind='bootstrap' if bootstrap else 'scheduled',forecastValidAt=stamp(target),fetchedAt=stamp(now),modelCreatedAt=stamp(issue),warningsFetchedAt=stamp(now),mph=round(wind,1),from_=round(direction%360,2)%360,gust=None if gust is None else round(max(gust,wind),1),temperatureC=temp,sky=sky,recentPrecipMm=round(sum(recent),2),precipCoverageHours=len(recent),precipIntervals=retained,warnings=warnings)
def main():
    ap=argparse.ArgumentParser();ap.add_argument('--day');ap.add_argument('--previous');ap.add_argument('--xml');ap.add_argument('--warnings');ap.add_argument('--bootstrap',action='store_true');args=ap.parse_args()
    xml=open(args.xml,'rb').read() if args.xml else retrieve(POINT)
    warnings=json.load(open(args.warnings)) if args.warnings else json.loads(retrieve(WARNINGS))
    now=dt.datetime.now(UTC);day=dt.date.fromisoformat(args.day) if args.day else now.date()+dt.timedelta(days=0 if args.bootstrap else 1)
    previous=json.load(open(args.previous)) if args.previous else None
    w=lock(xml,warnings,day,now,previous,args.bootstrap); w['from']=w.pop('from_')
    print(json.dumps(w,ensure_ascii=False,separators=(',',':')))
if __name__=='__main__': main()
