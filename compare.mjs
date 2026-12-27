// The published Lt filter for two present timestamps. This is a local model.
// The first edit has already populated updated_at, so the null branch is false.
export function compare(stored, incoming, datetime) {
  const before = Date.parse(stored)
  const after = Date.parse(incoming)
  if (!Number.isFinite(before) || !Number.isFinite(after)) throw new RangeError()
  const accepted = datetime ? before < after : stored < incoming
  const left = datetime ? new Date(before).toISOString() : stored
  const right = datetime ? new Date(after).toISOString() : incoming
  let firstDifference = 0
  while (firstDifference < left.length && left[firstDifference] === right[firstDifference]) {
    firstDifference++
  }
  return { accepted, elapsed: after - before, left, right, firstDifference }
}
