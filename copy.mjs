import {windowFor} from './compare.mjs'

const initial = '2024-04-16T09:27:32Z'
const november = '2024-11-16T09:27:32Z'
export const span = windowFor(initial, '-04:00')
const fall = windowFor(november, '-05:00')
export const samples = [
  {label: 'NY laptop', a: initial, b: span.first, window: span},
  {label: 'Go', a: '2024-04-16T09:27:32.5Z', b: '2024-04-16T09:27:32.51Z'},
  {label: 'NY November', a: november, b: fall.first, window: fall}
]
const docs = 'https://turbopuffer.com/docs/'
export const links = {
  quickstart: docs + 'quickstart#conditional-writes',
  types: docs + 'schema#attributes',
  change: docs + 'schema#change-the-schema',
  filter: docs + 'filtering#param-Lt',
  affected: docs + 'write#responsefield-rows_affected',
  go: 'https://pkg.go.dev/time#RFC3339Nano'
}
export const canonical = 'https://last-write-wins-demo.vercel.app/'

export function duration(ms) {
  const n = Math.abs(ms)
  if (n < 1000) return +n.toFixed(6) + ' ms'
  const minutes = Math.floor(n / 60000)
  const seconds = +((n % 60000) / 1000).toFixed(9)
  return [minutes && minutes + ' min', seconds && seconds + ' s'].filter(Boolean).join(' ')
}

export const copy = {
  title: 'New York’s missing edits · A note on turbopuffer’s quickstart',
  description: 'One walrus, two edits. Try your timestamps and see which edit a conditional write would keep.',
  preview: 'A walrus magnifies the different hours in two timestamps. Text order skips the newer edit.',
  header: 'A note on', guide: 'turbopuffer’s quickstart', author: 'by Abdallah Safi',
  premise: 'Only a newer updated_at should win.',
  inference: 'Docs suggest undeclared timestamps are text.', caveat: 'Not run live.',
  motion: {play: 'Play', pause: 'Pause', replay: 'Replay'},
  group: 'Example edits', edit: ['First edit A', 'Incoming edit B'],
  text: 'Text:', time: 'Time:', kept: accepted => accepted ? 'keeps B' : 'keeps A',
  match: 'Matches time order', mismatch: 'Conflicts with time order',
  unknown: 'unclear (same ms)', unknownDetail: 'Different instants share one millisecond. The docs don’t specify rounding.',
  stamp: saved => saved === null ? 'UNCLEAR' : saved ? 'B SAVED' : 'B SKIPPED',
  action: 'Declare datetime', hint: 'On the first write',
  fix: 'Fix', identical: '=', invalid: 'FIX DATES', fixInput: 'Check the timestamps.',
  errors: {
    blank: 'Add a timestamp to compare.',
    format: 'Try YYYY-MM-DDTHH:mm:ss with a zone.',
    case: 'Try uppercase T and Z.',
    zone: 'Needs a zone at the end, like Z or -04:00.',
    day: 'That date isn’t on the calendar.',
    clock: 'Hours, minutes or seconds look out of range.',
    offset: 'Try an offset between -23:59 and +23:59.',
    precision: 'Up to nine digits after the decimal.'
  },
  headline(r, preset, typed) {
    if (r.errors) return ['Check', 'the dates.']
    const window = samples[preset]?.window
    if (window && !typed) return [window.seconds / 3600 + ' hours of edits', 'could be skipped.']
    const accepted = typed ? r.time : r.text
    if (accepted === null) return ['Same millisecond.', 'Unclear.']
    if (r.elapsed === 0) return ['Same instant.', accepted ? 'B wins.' : 'A stays.']
    const gap = duration(r.elapsed) + (r.elapsed > 0 ? ' newer.' : ' older.')
    return [gap, accepted ? 'B wins.' : 'B loses.']
  },
  gap: ms => (ms === 0 ? '' : ms > 0 ? '+' : '−') + duration(ms).replace(/ (ms|min|s)/g,'$1'),
  readout(r,typed) {
    const time = r.time === null ? this.unknownDetail : `As time, it ${this.kept(r.time)}.`
    return `B arrives second. As text, it ${this.kept(r.text)}. ${time} ${this.stamp(typed ? r.time : r.text)}.`
  },
  details(r) {
    if (r.errors) return this.fixInput
    if (!r.a && !r.b) return 'Identical timestamps. The condition requires a strictly newer edit.'
    const [lower, upper] = r.text ? [r.a,r.b] : [r.b,r.a]
    const order = `As text, “${lower}” comes before “${upper}”.`
    if (r.time === null) return order + ' ' + this.unknownDetail
    const difference = r.elapsed === 0 ? 'Both edits represent the same instant.' :
      `B is ${duration(r.elapsed)} ${r.elapsed > 0 ? 'newer' : 'older'} than A.`
    return `${order} ${difference}`
  },
  window({window:w,a}) {
    return `On ${a.slice(0,10)}, a New York laptop writes local time, ${w.seconds/3600} hours behind UTC. Against A, text order skips the laptop’s edits from ${w.first.slice(11)} through ${w.last.slice(11)}. Its first edit to get through is ${w.passes.slice(11)}.`
  },
  uniform: 'If every writer uses the same format, offset and number of fractional digits, text order works fine.',
  go: 'Go’s RFC3339Nano', goDetail: 'drops trailing zeros. Its docs warn that timestamps “may not sort correctly once formatted”.',
  takeaway: 'One line for the quickstart',
  when: 'Add the highlighted line the first time you send updated_at.',
  check: 'To see if an edit landed, check', rows: 'rows_affected', skipped: 'Expect no change on an identical retry, since it isn’t newer.',
  migration: 'You can’t change an existing attribute’s type in place.', alternative: 'Instead, add a new datetime attribute, or export and rewrite the data into a fresh namespace.',
  copy: 'Copy JSON', copied: 'Copied', manual: 'Copy the selected text manually.',
  sources: [
    ['types', 'Schema', "Set types that it can't infer, such as uuid or datetime, in the schema."],
    ['filter', 'Less than', 'For strings, lexicographic less-than. For datetimes, numeric less-than on millisecond representation.'],
    ['affected', 'Write response', 'The total number of rows affected by the write request']
  ],
  foot: 'Unsolicited example. No database calls. Your edits stay in this tab.',
  sourceLink: 'Conditional write', diff: 'Copy diff', repro: 'Copy test',
  reproNote: 'Copy test builds HTTP requests from your two timestamps. The counts are expected, never run live.',
  reproHeader: '# Expected rows_affected only. Not run live. Use a fresh namespace for each pair.',
  reproStep: (path,step,expected) => `### ${path} · ${step} · expected rows_affected = ${expected}`,
  undecided: 'unknown (same millisecond)',
  // The quickstart body with the new schema line. Never execute it on the page.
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
