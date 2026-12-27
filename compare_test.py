"""Recompute the example and compare the browser logic against Python datetime."""
import json
import random
import subprocess
from datetime import datetime, timedelta, timezone
from pathlib import Path

rng = random.Random(5318)
start = datetime(2024, 4, 16, 9, 27, 32, tzinfo=timezone.utc)
epoch = datetime(1970, 1, 1, tzinfo=timezone.utc)
ms = timedelta(milliseconds=1)

def iso(instant, offset=0):
    here = instant.astimezone(timezone(timedelta(minutes=offset)))
    return here.isoformat(timespec="milliseconds" if here.microsecond else "seconds").replace("+00:00", "Z")

pairs = [(iso(start), iso(start + 500*ms)),
         (iso(start), iso(start + 1000*ms, -240)),
         (iso(start), "2024-04-16T10:00:00+01:00"),
         (iso(start), iso(start)), (iso(start), iso(start, 60))]
for _ in range(5000):
    a = epoch + timedelta(seconds=rng.randint(-1_000_000_000, 3_000_000_000))
    b = a + rng.choice([0, 1, -1, 500, -1000, rng.randint(-86400000, 86400000)]) * ms
    pairs.append((iso(a, rng.randint(-48,56)*15), iso(b,rng.randint(-48,56)*15)))

script = """
import fs from 'node:fs'
import {compare} from './compare.mjs'
import {example,copy} from './copy.mjs'
const pairs=JSON.parse(fs.readFileSync(0,'utf8'))
const results=pairs.map(([a,b])=>[compare(a,b,false),compare(a,b,true)])
console.log(JSON.stringify({example,results,delta:copy.newer(results[0][0].elapsed)}))
"""
out = json.loads(subprocess.check_output(["node","--input-type=module","-e",script],
                  cwd=Path(__file__).parent, input=json.dumps(pairs), text=True))
assert out["example"] == {"stored": pairs[0][0], "incoming": pairs[0][1], "row": 1}
for (a,b), (text,typed) in zip(pairs,out["results"],strict=True):
    first, second = map(datetime.fromisoformat,[a,b])
    assert text["accepted"] == (a < b)
    assert typed["accepted"] == (first < second)
    assert typed["elapsed"] == text["elapsed"] == (second-first)//ms
    for result in (text,typed):
        x,y = result["left"],result["right"]
        i = result["firstDifference"]
        assert x[:i]==y[:i] and (i==min(len(x),len(y)) or x[i]!=y[i])
        assert datetime.fromisoformat(x)==first and datetime.fromisoformat(y)==second
assert out["delta"].startswith(str((datetime.fromisoformat(pairs[0][1])-start)//ms))
assert [[t["accepted"] for t in row] for row in out["results"][:5]] == [
    [False,True],[False,True],[True,False],[False,False],[True,False]]
print(f"{len(pairs)} timestamp pairs agreed with Python, including the two orders and equal times")
