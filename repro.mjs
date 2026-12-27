import {copy as c} from './copy.mjs'
import {compare} from './compare.mjs'

// An HTTP scratch file, with comments outside each body. The caller supplies
// two unused namespace names. Neither sample needs a vector or an embedding.
export function repro(a, b) {
  const r = compare(a,b)
  if (r.errors) throw new RangeError()
  const source = JSON.parse(c.json)
  const lines = [c.reproHeader]
  for (const type of ['text','datetime']) {
    const answer = type === 'text' ? r.text : r.time
    for (const [i, stamp] of [a,b].entries()) {
      const body = {
        upsert_rows: [{id:source.upsert_rows[0].id, updated_at:stamp.trim(), edit:i ? 'B' : 'A'}],
        upsert_condition: source.upsert_condition
      }
      if (!i && type === 'datetime') body.schema = source.schema
      const expected = !i ? 1 : answer === null ? c.undecided : Number(answer)
      lines.push('', c.reproStep(type, i ? 'B':'A', expected),
        'POST /v2/namespaces/{{fresh_' + type + '_namespace}}',
        'Content-Type: application/json', '', JSON.stringify(body,null,2))
    }
  }
  return lines.join('\n')
}
