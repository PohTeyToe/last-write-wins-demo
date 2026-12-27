"""Offline checks against Python's independent, timezone-aware date implementation."""
import json
import random
import subprocess
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

rng = random.Random(5318)
ms = timedelta(milliseconds=1)
epoch = datetime(1970, 1, 1, tzinfo=timezone.utc)
a = "2024-04-16T09:27:32Z"
start = datetime.fromisoformat(a)
ny = ZoneInfo("America/New_York")


def iso(instant, offset=0, fractional="auto"):
    here = instant.astimezone(timezone(timedelta(minutes=offset)))
    if fractional == "auto":
        fractional = "milliseconds" if here.microsecond else "seconds"
    return here.isoformat(timespec=fractional).replace("+00:00", "Z")


def next_stamp(seconds):
    return (start + timedelta(seconds=seconds)).astimezone(ny).isoformat()


fall = start.replace(month=11)
def winter(n):
    return (fall + timedelta(seconds=n)).astimezone(ny).isoformat()
pairs = [(a, next_stamp(1)), (a[:-1]+".5Z", a[:-1]+".51Z"),
         (iso(fall), winter(1)), (a, "2024-04-16T10:00:00+01:00"),
         (a,a), (a,iso(start,60)), (a, next_stamp(14400.5)),
         ("2024-02-29T23:59:59.000000000Z", "2024-03-01T00:00:00.001Z")]
review = "--review" in sys.argv
for _ in range(0 if review else 5000):
    x = epoch + timedelta(seconds=rng.randint(-1_000_000_000, 3_000_000_000))
    y = x + rng.choice([0, 1, -1, 500, -1000, rng.randint(-86400000, 86400000)]) * ms
    pairs.append((iso(x,rng.randint(-48,56)*15), iso(y,rng.randint(-48,56)*15)))

bad = {
    "":"blank", "April 17 2024":"format", "2024-04-16":"format",
    a[:-1]:"zone", a.lower():"case", "2024-02-30T12:00:00Z":"day",
    "1900-02-29T12:00:00Z":"day","2024-13-01T00:00:00Z":"day",
    "2024-00-01T00:00:00Z":"day","2024-04-16T24:00:00Z":"clock",
    "2024-04-16T05:60:00Z":"clock","2024-04-16T05:00:60Z":"clock",
    a[:-1]+"+24:00":"offset", a[:-1]+"-05:60":"offset", a[:-1]+"+12":"format",
    a[:-1]+".1234567890Z":"precision", a[:-1]+".99":"zone", a[:-1]+".Z":"format"
}
sweep = [next_stamp(s) for s in range(1, 14402 if review else 86401)]
py = iso(start + timedelta(microseconds=123456), 0, "microseconds").replace("Z","+00:00")
more = [(" "+a+" ", "  "+py+"  ",False,True),
        (py, a[:-1]+".123456001+00:00",True,None),
        (a[:-1]+".123999999Z",a[:-1]+".124Z",True,True),
        (a[:-1]+".123000000Z",a[:-1]+".123Z",True,False),
        (py,py,False,False),
        (py,"2024-04-16T15:12:32.123457+05:45",True,None)]
for n in range(1,10):
    value = a[:-1]+"."+"7"*n+"Z"
    more.append((a, value, False, True))
for _ in range(100):
    t=start+timedelta(microseconds=rng.randrange(1000000))
    value=t.astimezone(timezone(timedelta(minutes=rng.randint(-1439,1439)))).isoformat(timespec="microseconds")
    more.append((a,value,a<value,True if (t-start)>=ms else None))

script = """
import fs from 'node:fs'
import {compare,parse} from './compare.mjs'
import {samples,span,copy,duration} from './copy.mjs'
import {repro} from './repro.mjs'
const {a,pairs,bad,sweep,more,winter}=JSON.parse(fs.readFileSync(0,'utf8'))
const results=pairs.map(([x,y])=>compare(x,y))
const errors=bad.map(x=>[parse(x).error, compare(x,a).errors[0], compare(a,x).errors[1]])
const refused=[]
sweep.forEach((b,i)=>{
  const r=compare(a,b)
  if(!r.time || r.elapsed!==(i+1)*1000) throw Error(b)
  if(!r.text) refused.push(i+1)
})
const novemberRejected = winter.filter(b=>!compare(samples[2].a,b).text).length
const extras = more.map(([a,b])=>compare(a,b))
const bodies = [...pairs.slice(0,4),more[1]].map(([a,b])=>repro(a,b))
console.log(JSON.stringify({samples,span,results,errors,refused,extras,bodies,novemberRejected,
                            human:duration(results[3].elapsed),json:JSON.parse(copy.json)}))
"""
out = json.loads(subprocess.check_output(["node","--input-type=module","-e",script],
       cwd=Path(__file__).parent, input=json.dumps(dict(a=a,pairs=pairs,bad=list(bad),sweep=sweep,more=more,winter=[winter(i) for i in range(1,18002)])),text=True))
assert [(item["a"],item["b"]) for item in out["samples"]] == pairs[:3]
assert out["errors"] == [[e]*3 for e in bad.values()]
assert out["span"] == dict(seconds=14400,first=next_stamp(1),last=next_stamp(14400),passes=next_stamp(14401))
assert out["refused"] == list(range(1,14401)) == [i for i,b in enumerate(sweep,1) if a>=b]
assert out["human"]=="27 min 32 s"
assert out["novemberRejected"] == 18000
assert out["samples"][2]["window"] == dict(seconds=18000,first=winter(1),last=winter(18000),passes=winter(18001))
for (_,_,text,time),result in zip(more,out["extras"],strict=True):
    assert result["text"]==text and result["time"]==time, (text,time,result)
for n,body in enumerate(out["bodies"]):
    chunks=body.split("### ")[1:]
    assert len(chunks)==4 and "Not run live" in body
    r=out["results"][n] if n<4 else out["extras"][1]
    for k,chunk in enumerate(chunks):
        req=json.loads(chunk.split("\n\n",1)[1])
        answer=r["text" if k<2 else "time"]
        expected=1 if k%2==0 else "unknown" if answer is None else int(answer)
        assert "rows_affected = "+str(expected) in chunk.splitlines()[0]
        assert ("schema" in req)==(k==2)
        assert req["upsert_condition"]==out["json"]["upsert_condition"]
        assert req["upsert_rows"][0]["updated_at"]==(pairs[n] if n<4 else more[1])[k%2]
print("Precision, offsets, November, both replay paths and long durations passed")
assert out["json"]["schema"] == {"updated_at":"datetime"}
assert out["json"]["upsert_rows"][0]["updated_at"] == a
for (x,y),r in zip(pairs,out["results"],strict=True):
    before,after = map(datetime.fromisoformat,[x,y])
    assert r["text"] == (x<y) and r["time"] == (before<after), (x,y,r)
    assert r["elapsed"] == (after-before)//ms
    i = r["index"]
    assert x[:i]==y[:i] and (i==min(len(x),len(y)) or x[i]!=y[i])
    assert r.get('a') == (x[i:i+1] or None) and r.get('b') == (y[i:i+1] or None)
print(len(pairs), "date pairs,", len(bad), "malformed or unsupported inputs,", len(sweep), "seconds")
print("First skipped, last skipped, first accepted", out["span"])
print("Half a second beyond four hours", next_stamp(14400.5), out["results"][6])
