// Local model of the quickstart's strict Lt branch. A has already supplied updated_at.
const format = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d):(\d\d)(?:\.(\d+))?(Z|[+-]\d\d:\d\d)?$/

export function parse(value) {
  if (!value) return {error: 'blank'}
  if (value.length > 60) return {error: 'format'}
  const parts = format.exec(value)
  if (!parts) return {error: 'format'}
  const [, year, month, day, hours, minutes, seconds, fraction = '', zone] = parts
  if (!zone) return {error: 'zone'}
  if (+hours > 23 || +minutes > 59 || +seconds > 59) return {error: 'clock'}
  if (/[1-9]/.test(fraction.slice(3))) return {error: 'precision'}
  const date = new Date(0)
  date.setUTCFullYear(+year, +month - 1, +day)
  if (date.getUTCMonth() !== +month - 1 || date.getUTCDate() !== +day) return {error: 'day'}
  date.setUTCHours(+hours, +minutes, +seconds, +fraction.slice(0,3).padEnd(3,'0'))
  let offset = 0
  if (zone !== 'Z') {
    const h = +zone.slice(1,3), m = +zone.slice(4)
    if (h > 23 || m > 59) return {error: 'offset'}
    offset = (zone[0] === '-' ? -1 : 1) * (h * 60 + m)
  }
  return {ms: date.getTime() - offset * 60000}
}

export function compare(a, b) {
  const first = parse(a), next = parse(b)
  if (first.error || next.error) return {errors: [first.error, next.error]}
  const elapsed = next.ms - first.ms
  let index = 0
  while (index < a.length && a[index] === b[index]) index++
  return {text: a < b, time: elapsed > 0, elapsed, index, a: a[index], b: b[index]}
}

// Equal wall-clock seconds with -04:00 sort before the Z suffix. The next whole
// second passes. The sweep in compare_test.py independently checks every second.
export function windowFor(stored, offset) {
  const boundary = stored.slice(0, -1) + offset
  const seconds = compare(stored, boundary).elapsed / 1000
  const local = parse(stored).ms
  const stamp = n => new Date(local + (n - seconds) * 1000).toISOString().slice(0,19) + offset
  return {seconds, first: stamp(1), last: stamp(seconds), passes: stamp(seconds + 1)}
}
