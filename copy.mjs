import {windowFor} from './compare.mjs'

const initial = '2024-04-16T09:27:32Z'
export const span = windowFor(initial, '-04:00')
export const samples = [
  {label: 'New York', a: initial, b: span.first},
  {label: 'Fractions', a: initial, b: '2024-04-16T09:27:32.500Z'},
  {label: 'Older', a: initial, b: '2024-04-16T10:00:00+01:00'}
]
const docs = 'https://turbopuffer.com/docs/'
const java = 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/time/'
export const links = {
  quickstart: docs + 'quickstart#conditional-writes',
  types: docs + 'schema#param-type',
  change: docs + 'schema#change-the-schema',
  filter: docs + 'filtering#param-Lt',
  affected: docs + 'write#responsefield-rows_affected',
  instant: java + 'Instant.html#toString()',
  formatter: java + 'format/DateTimeFormatter.html#ISO_INSTANT'
}

export function duration(ms) {
  const n = Math.abs(ms)
  if (n < 1000) return n + ' ms'
  return String(n / 1000) + ' s'
}

export const copy = {
  title: span.seconds / 3600 + ' hours of New York edits · A note on turbopuffer’s quickstart',
  description: 'Two timestamps, one walrus. See why a newer edit can lose a text comparison and how to declare updated_at as datetime.',
  header: 'A note on', guide: 'turbopuffer’s quickstart', author: 'by Abdallah Safi',
  premise: 'The quickstart should keep newer edits.',
  inference: 'Docs imply updated_at defaults to string.',
  caveat: 'I haven’t run this live.',
  motion: {play: 'Play', pause: 'Pause', replay: 'Replay'},
  group: 'Example edits', edit: ['First edit A', 'Incoming edit B'],
  a: 'A', b: 'B', text: 'Text', time: 'Time', arrow: 'keeps',
  stamp: saved => saved ? 'B SAVED' : 'B SKIPPED',
  action: 'Declare datetime', hint: 'On the first write with updated_at',
  fix: 'Fix', identical: '=', invalid: 'CHECK EDITS', fixInput: 'Check the timestamps.',
  errors: {
    blank: 'Enter a timestamp.',
    format: 'Use YYYY-MM-DDTHH:mm:ss with Z or ±HH:mm.',
    zone: 'Add Z or a UTC offset such as -04:00.',
    day: 'That calendar date doesn’t exist.',
    clock: 'Use hours 00–23 and minutes and seconds 00–59.',
    offset: 'Use an offset between -23:59 and +23:59.',
    precision: 'Use millisecond precision. Finer rounding is undocumented.'
  },
  headline(r, preset, typed) {
    if (r.errors) return ['Two edits.', 'Check the dates.']
    if (preset === 0 && !typed)
      return ['New York’s edits lose for', span.seconds / 3600 + ' hours.']
    const gap = r.elapsed === 0 ? 'Same instant.' :
      duration(r.elapsed) + (r.elapsed > 0 ? ' newer.' : ' older.')
    const accepted = typed ? r.time : r.text
    if (r.elapsed === 0) return [gap, accepted ? 'B overwrites A.' : 'A stays.']
    return [gap, accepted ? 'B wins.' : 'B loses.']
  },
  gap: ms => ms === 0 ? '0ms' : (ms > 0 ? '+' : '−') + duration(ms).replace(' ',''),
  readout: (r,typed) => `B arrives second. Text keeps ${r.text ? 'B' : 'A'}. Time keeps ${r.time ? 'B' : 'A'}. B is ${r.elapsed === 0 ? 'at the same instant' : duration(r.elapsed) + (r.elapsed > 0 ? ' newer' : ' older')}. ${copy.stamp(typed ? r.time : r.text)}.`,
  details(r) {
    if (r.errors) return copy.fixInput
    if (!r.a && !r.b) return 'Identical timestamps. The condition requires a strictly newer edit.'
    const [lower, upper] = r.text ? [r.a,r.b] : [r.b,r.a]
    const order = `As text, “${lower}” comes before “${upper}”.`
    const difference = r.elapsed === 0 ? 'Both edits represent the same instant.' :
      `B is ${duration(r.elapsed)} ${r.elapsed > 0 ? 'newer' : 'older'} than A.`
    return `${order} ${difference}`
  },
  window: `On ${initial.slice(0,10)}, New York was ${span.seconds/3600} hours behind UTC. With A fixed, every whole-second edit from ${span.first.slice(11)} through ${span.last.slice(11)} loses as text. ${span.passes.slice(11)} wins.`,
  uniform: 'Text order works with a fixed offset, format and fractional precision.',
  java: 'In Java,', method: 'Instant.toString()', formats: 'can produce both endings', pattern: 'with or without fractional seconds.',
  takeaway: 'One line for the quickstart',
  when: 'Add the highlighted line the first time you send updated_at.',
  check: 'Check', rows: 'rows_affected', skipped: 'A retry with the same timestamp changes nothing by design.',
  copy: 'Copy JSON', copied: 'Copied', manual: 'Copy the selected text manually.',
  sources: [
    ['types', 'Schema', 'turbopuffer infers the string, int, and bool types'],
    ['filter', 'Less than', 'For strings, lexicographic less-than. For datetimes, numeric less-than on millisecond representation.'],
    ['change', 'Changing types', "You can't change other index settings or attribute types, or delete attributes, in place."]
  ],
  foot: 'Unsolicited example. No database calls. Your edits stay in this tab.',
  sourceLink: 'Conditional write',
  diff: 'Copy diff',
  // JSON body from the quickstart’s conditional write. Only the schema line is added.
  json: `{
  "schema": {"updated_at": "datetime"},
  "upsert_rows": [
    {"id": 1, "text": "updated walrus", "category": ["mammal"],
     "updated_at": "${initial}"}
  ],
  "upsert_condition": [
    "Or", [
      ["updated_at", "Lt", {"$ref_new": "updated_at"}],
      ["updated_at", "Eq", null]
    ]
  ],
  "distance_metric": "cosine_distance"
}`
}
