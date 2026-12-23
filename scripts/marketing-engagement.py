#!/usr/bin/env python3
"""Read a private phpMyAdmin dump locally and emit aggregate-only engagement metrics.
No database imports or writes. Never commit source dumps, raw rows, player IDs or replay data.
"""
import argparse, collections, datetime as dt, json, pathlib, re
TOKEN = re.compile(r"'(?:\\.|[^'\\])*'|NULL|-?\d+(?:\.\d+)?|[,();]", re.S)
ESCAPE = {'0':'\0','n':'\n','r':'\r','t':'\t','b':'\b','Z':'\x1a'}
MODES = {'Play 1':'daily_attempts','Play 3':'three_attempts','Play 9':'nine_attempts','Play 18':'eighteen_attempts'}
def scalar(t):
    if t == 'NULL': return None
    if t.startswith("'"): return re.sub(r'\\(.)',lambda m:ESCAPE.get(m[1],m[1]),t[1:-1],flags=re.S)
    return int(t) if '.' not in t else float(t)
def parse(text):
    tables = collections.defaultdict(list)
    for match in re.finditer(r"INSERT INTO `([^ `]+)` \(([^\n]+?)\) VALUES\s*\n",text):
        table, columns = match.groups()
        if table not in {*MODES.values(),'ace_rounds'}: continue
        cols=re.findall(r'`([^`]+)`',columns)
        row=[]
        for token in TOKEN.finditer(text,match.end()):
            v=token[0]
            if v==';': break
            if v=='(': row=[]
            elif v==')':
                if len(row)!=len(cols): raise ValueError('Unexpected dump row width; inspect schema privately')
                tables[table].append(dict(zip(cols,row)))
            elif v!=',': row.append(scalar(v))
    return tables
def aggregate(tables, cutoff):
    if not all(t in tables for t in MODES.values()):
        raise ValueError('Missing required mode table data; review incomplete export')
    # The single-shot ledger is authoritative for this export. Fail closed if
    # a future export changes overlap assumptions: do not silently add ace rows.
    single_ids={r['id'] for r in tables['daily_attempts']}
    ace_ids={r['id'] for r in tables['ace_rounds']}
    if not ace_ids <= single_ids: raise ValueError('Single-shot ledger overlap changed: review definitions')
    active=collections.defaultdict(set); days=collections.Counter(); mode_totals={}; seen=set()
    for mode,table in MODES.items():
        shots=finished=0
        for row in tables[table]:
            day=dt.date.fromisoformat(row['day'])
            if day>=cutoff: continue
            if row['id'] in seen: raise ValueError('Duplicate attempt ID; review privately')
            seen.add(row['id'])
            if mode=='Play 1': n=1; completed=True
            else:
                doc=json.loads(row['document'])
                if doc['id']!=row['id'] or doc['day']!=row['day'] or doc['status']!=row['status']:
                    raise ValueError('Round document and row disagree')
                n=len(doc['shots']); completed=row['status']=='completed'
                if completed and len(doc['results'])!=int(mode.split()[-1]):
                    raise ValueError('Completed round has unexpected hole count')
            shots+=n;finished+=int(completed)
            if n: active[row['player']].add(day); days[day]+=n
        mode_totals[mode]={'shots':shots,'finished':finished}
    if not days: raise ValueError('No observed play before cutoff')
    first,last=min(days),cutoff-dt.timedelta(days=1)
    eligible=[ds for ds in active.values() if min(ds)<=last-dt.timedelta(days=7)]
    returning=sum(any(1<=(d-min(ds)).days<=7 for d in ds) for ds in eligible)
    periods=[]
    for i in range(0,(last-first).days+1,7):
        a=first+dt.timedelta(days=i); b=min(a+dt.timedelta(days=6),last)
        periods.append({'from':str(a),'through':str(b),'shots':sum(v for day,v in days.items() if a<=day<=b)})
    return {'from':str(first),'through':str(last),'cutoff_exclusive':str(cutoff),'calendar_days':(last-first).days+1,'active_days':len(days),'shots':sum(days.values()),'active_browser_ids':len(active),'repeat_ids_2plus_days':sum(len(ds)>=2 for ds in active.values()),'seven_day_return':{'returned':returning,'eligible':len(eligible)},'single_shot_attempts':mode_totals['Play 1']['finished'],'completed_multi_hole_rounds':sum(mode_totals[m]['finished'] for m in MODES if m!='Play 1'),'mode_totals':mode_totals,'periods':periods,'method':'Recorded daily shot ledger + saved multi-hole shot arrays; no raw identifiers, names, funding, practice or individual results; no test/staff or moderation exclusions were applied.'}
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('private_sql',type=pathlib.Path)
    p.add_argument('--exclude-from',required=True,type=dt.date.fromisoformat,help='First incomplete/excluded challenge date (YYYY-MM-DD)')
    a=p.parse_args()
    try: result=aggregate(parse(a.private_sql.read_text()),a.exclude_from)
    except (ValueError,KeyError,TypeError,IndexError):
        p.exit(1,'Unable to validate dump; inspect source privately. No source data emitted.\n')
    print(json.dumps(result,indent=2))
