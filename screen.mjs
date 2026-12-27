import { compare } from './compare.mjs'
import { copy, example } from './copy.mjs'

const $ = id => document.getElementById(id)
const phone = matchMedia('(max-width: 720px)')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
let datetime = false
let paused = false

document.title = copy.title
for (const name of ['source', 'note', 'assumption', 'action', 'hint', 'independent']) {
  $(name).textContent = copy[name]
}
$('guideText').textContent = copy.guide
for (const [id, rule] of Object.entries(copy.rules)) {
  const link = $(id)
  link.href = 'https://turbopuffer.com/docs/' + rule.url
  link.title = rule.quote
  if (rule.label) link.textContent = rule.label
}
$('row').textContent = copy.row(example.row)

function set(element, attrs) {
  for (const [key, value] of Object.entries(attrs)) element.setAttribute(key, value)
}
const move = (id, x, y, scale = 1, angle = 0) =>
  set($(id), {transform: `translate(${x} ${y}) rotate(${angle}) scale(${scale})`})

function draw(result) {
  const small = phone.matches
  const unit = small ? 13.95 : 26
  const left = small ? 8 : 20
  const focus = (result.firstDifference + .5) * unit
  $('scene').setAttribute('viewBox', small ? '0 0 360 336' : '0 0 1160 402')
  if (small) {
    move('animal', 147, 0, .446)
    move('glass', 292, 257, .56, -122)
    move('flipper', 170, 121, .49, -15)
    move('badge', 8, 69, .68, -4)
  } else {
    move('animal', 686, 0)
    move('glass', 577, 208, 1, 13)
    move('flipper', 705, 207, 1, 17)
    move('badge', 863, 302, 1, -3)
  }
  const lines = [
    ['first', copy.firstKey, copy.first, result.left, small ? 233 : 166],
    ['second', copy.nextKey, copy.next, result.right, small ? 298 : 279]
  ]
  for (const [id, key, label, value, y] of lines) {
    move(id, left, y)
    const el = selector => $(id).querySelector('.' + selector)
    const letter = el('letter')
    const caption = el('label')
    letter.textContent = key
    caption.textContent = label
    set(letter, {x: small ? 9 : 14, y: small ? -33 : -61})
    set(caption, {x: small ? 27 : 41, y: small ? -33 : -61})
    const stamp = el('stamp')
    stamp.textContent = value
    set(stamp, {textLength: unit * value.length, lengthAdjust: 'spacingAndGlyphs'})
    set(el('clear'), {x: -unit * .2, y: -unit * 1.4, width: (value.length + .4) * unit,
      height: unit * 1.64, rx: 4})
    set(el('hit'), {x: focus - unit * .66, y: -unit * 1.53,
      width: unit * 1.32, height: unit * 1.94, rx: 3})
  }
}

function render() {
  const r = compare(example.stored, example.incoming, datetime)
  const key = r.accepted ? copy.nextKey : copy.firstKey
  $('switch').setAttribute('aria-checked', String(datetime))
  document.body.classList.toggle('accepted', r.accepted)
  $('delta').textContent = copy.newer(r.elapsed)
  $('outcome').textContent = copy.outcome(r.accepted)
  $('keeps').textContent = copy.keeps(key)
  $('subject').textContent = copy.subject(r.accepted)
  $('reason').textContent = datetime ? copy.asTime(r.elapsed) :
    copy.asText(r.left[r.firstDifference], r.right[r.firstDifference])
  $('status').textContent = [copy.first, copy.firstKey, r.left, copy.next, copy.nextKey, r.right,
    copy.row(example.row), copy.keeps(key), copy.subject(r.accepted)].join(' ')
  draw(r)
  for (const animation of $('scene').getAnimations({subtree: true})) animation.currentTime = 0
}

function toggleMotion() {
  document.body.classList.toggle('paused', paused)
  $('motion').querySelector('span').textContent = paused ? copy.play : copy.pause
  $('motion').hidden = reduced.matches
}
$('motion').addEventListener('click', () => { paused = !paused; toggleMotion() })
$('switch').addEventListener('click', () => { datetime = !datetime; render() })
phone.addEventListener('change', render)
reduced.addEventListener('change', toggleMotion)
render()
toggleMotion()
