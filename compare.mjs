// Local model of the quickstart's strict Lt branch after A supplied updated_at.
// Keep sub-millisecond digits separate. Epoch nanoseconds do not fit in a Number.
const format = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d):(\d\d)(?:\.(\d+))?(Z|[+-]\d\d:\d\d)?$/

export function parse(raw) {
  const value = raw.trim()
  if (!value) return {error: 'blank'}
  if (value.length > 60) return {error: 'format'}
  const parts = format.exec(value)
  if (!parts) {
    if (format.test(value.toUpperCase())) return {error: 'case'}
    return {error: 'format'}
  }
  const [, year, month, day, hours, minutes, seconds, fraction = '', zone] = parts
  if (!zone) return {error: 'zone'}
  if (+hours > 23 || +minutes > 59 || +seconds > 59) return {error: 'clock'}
  if (fraction.length > 9) return {error: 'precision'}
  const date = new Date(0)
  date.setUTCFullYear(+year, +month - 1, +day)
  if (date.getUTCMonth() !== +month - 1 || date.getUTCDate() !== +day) return {error: 'day'}
  const digits = fraction.padEnd(9,'0')
  date.setUTCHours(+hours, +minutes, +seconds, +digits.slice(0,3))
  let offset = 0
  if (zone !== 'Z') {
    const h = +zone.slice(1,3), m = +zone.slice(4)
    if (h > 23 || m > 59) return {error: 'offset'}
    offset = (zone[0] === '-' ? -1 : 1) * (h * 60 + m)
  }
  return {ms: date.getTime() - offset * 60000, remainder: +digits.slice(3)}
}

export function compare(stored, incoming) {
  const a = stored.trim(), b = incoming.trim()
  const first = parse(a), next = parse(b)
  if (first.error || next.error) return {errors: [first.error, next.error]}
  const delta = next.ms - first.ms
  const remainder = next.remainder - first.remainder
  const elapsed = delta + remainder / 1e6
  // Distinct instants in one millisecond have no documented tie resolution.
  // Exactly equal instants, including equal instants written differently, fail strict Lt.
  const time = delta === 0 && remainder !== 0 ? null : delta > 0
  let index = 0
  while (index < a.length && a[index] === b[index]) index++
  return {text: a < b, time, elapsed, index, a: a[index], b: b[index]}
}

export function windowFor(stored, offset) {
  const boundary = stored.slice(0, -1) + offset
  const seconds = compare(stored, boundary).elapsed / 1000
  const local = parse(stored).ms
  const stamp = n => new Date(local + (n - seconds) * 1000).toISOString().slice(0,19) + offset
  return {seconds, first: stamp(1), last: stamp(seconds), passes: stamp(seconds + 1)}
}
