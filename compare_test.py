"""Offline checks against Python's independent, timezone-aware date implementation."""
import json
import random
import subprocess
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


pairs = [(a, next_stamp(1)), (a, iso(start + 500*ms)),
         (a, "2024-04-16T10:00:00+01:00"),
         (a,a), (a,iso(start,60)), (a, next_stamp(14400.5)),
         ("2024-02-29T23:59:59.000000000Z", "2024-03-01T00:00:00.001Z")]
for _ in range(5000):
    x = epoch + timedelta(seconds=rng.randint(-1_000_000_000, 3_000_000_000))
    y = x + rng.choice([0, 1, -1, 500, -1000, rng.randint(-86400000, 86400000)]) * ms
    pairs.append((iso(x,rng.randint(-48,56)*15), iso(y,rng.randint(-48,56)*15)))

bad = {
    "":"blank", "April 17 2024":"format", "2024-04-16":"format",
    a[:-1]:"zone", a+" ":"format", "2024-02-30T12:00:00Z":"day",
    "1900-02-29T12:00:00Z":"day","2024-13-01T00:00:00Z":"day",
    "2024-00-01T00:00:00Z":"day","2024-04-16T24:00:00Z":"clock",
    "2024-04-16T05:60:00Z":"clock","2024-04-16T05:00:60Z":"clock",
    a[:-1]+"+24:00":"offset", a[:-1]+"-05:60":"offset", a[:-1]+"+12":"format",
    a[:-1]+".1234Z":"precision", a[:-1]+".99":"zone", a[:-1]+".Z":"format"
}
sweep = [next_stamp(s) for s in range(1, 86401)]
script = """
import fs from 'node:fs'
import {compare,parse} from './compare.mjs'
import {samples,span,copy} from './copy.mjs'
const {a,pairs,bad,sweep}=JSON.parse(fs.readFileSync(0,'utf8'))
const results=pairs.map(([x,y])=>compare(x,y))
const errors=bad.map(x=>[parse(x).error, compare(x,a).errors[0], compare(a,x).errors[1]])
const refused=[]
sweep.forEach((b,i)=>{
  const r=compare(a,b)
  if(!r.time || r.elapsed!==(i+1)*1000) throw Error(b)
  if(!r.text) refused.push(i+1)
})
console.log(JSON.stringify({samples,span,results,errors,refused,json:JSON.parse(copy.json)}))
"""
out = json.loads(subprocess.check_output(["node","--input-type=module","-e",script],
       cwd=Path(__file__).parent, input=json.dumps(dict(a=a,pairs=pairs,bad=list(bad),sweep=sweep)),text=True))
assert [(item["a"],item["b"]) for item in out["samples"]] == pairs[:3]
assert out["errors"] == [[e]*3 for e in bad.values()]
assert out["span"] == dict(seconds=14400,first=next_stamp(1),last=next_stamp(14400),passes=next_stamp(14401))
assert out["refused"] == list(range(1,14401)) == [i for i,b in enumerate(sweep,1) if a>=b]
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
print("Half a second beyond four hours", next_stamp(14400.5), out["results"][5])
