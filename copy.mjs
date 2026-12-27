// The first edit is the timestamp in the quickstart. The second is our example.
export const example = {
  row: 1,
  stored: '2024-04-16T09:27:32Z',
  incoming: '2024-04-16T09:27:32.500Z'
}

export const copy = {
  title: 'The newer edit · turbopuffer quickstart',
  source: 'turbopuffer',
  guide: 'Quickstart',
  pause: 'Pause',
  play: 'Play',
  newer: ms => `${ms} ms newer.`,
  outcome: accepted => accepted ? 'Edit saved.' : 'Still skipped.',
  note: 'By the published rules, not tested on the live service.',
  assumption: 'Assumes undeclared updated_at is text.',
  first: 'First edit',
  next: 'Next edit',
  firstKey: 'A',
  nextKey: 'B',
  row: id => `ROW ${id}`,
  keeps: key => `KEEPS ${key}`,
  subject: accepted => accepted ? 'sleepy walrus' : 'updated walrus',
  action: 'Declare datetime',
  hint: 'Before the first write',
  asText: (a,b) => `As text, “${b}” sorts before “${a}”.`,
  asTime: (ms) => `As time, B wins by ${ms} ms.`,
  independent: 'Unsolicited demo. Edit B is invented.',
  rules: {
    guide: { url: 'quickstart#conditional-writes', quote: 'only apply the write when the new `updated_at` is newer' },
    schema: { label: 'Schema', url: 'schema#when-to-set-it', quote: "Use a type that turbopuffer can't infer, such as `uuid`, `datetime`" },
    filter: { label: 'Filtering', url: 'filtering#param-Lt', quote: 'For strings, lexicographic less-than. For datetimes, numeric less-than on millisecond representation.' }
  }
}
