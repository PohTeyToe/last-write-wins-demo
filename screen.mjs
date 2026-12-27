import { repro } from './repro.mjs'
import { compare } from './compare.mjs'
import { copy as c, samples } from './copy.mjs'

const $ = id => document.getElementById(id)
const dates = [$('a'), $('b')]
const presets = [...document.querySelectorAll('.presets button')]
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const motion = $('motion')
let typed = false
let animations = []
let pending

function motionState(state) {
  motion.dataset.state = state
  motion.setAttribute('aria-label', c.motion[state])
  motion.title = c.motion[state]
}
function stop() {
  clearTimeout(pending)
  for (const animation of animations) animation.cancel()
  animations = []
  motionState('replay')
}
function replay() {
  stop()
  if (reduced.matches || document.body.classList.contains('invalid')) return
  const play = (id, frames, duration, delay, fill = 'backwards') => {
    const animation = $(id).animate(frames, {duration,delay,easing:'ease-in-out',fill})
    animations.push(animation)
    return animation
  }
  motionState('pause')
  play('edit-b', [
    {opacity:0,transform:'translateX(-70%)'},
    {opacity:1,transform:'translateX(2%)',offset:.8},
    {opacity:1,transform:'translateX(0)'}
  ],420,0)
  play('pupils',[{transform:'translate(11px,-4px)'},{transform:'translate(0,1px)'}],300,230)
  play('head',[{transform:'rotate(0)'},{transform:'rotate(-8deg)'},{transform:'rotate(0)'}],790,320)
  play('glass',[{transform:'rotate(-10deg)'},{transform:'rotate(3deg)'},{transform:'rotate(0)'}],640,240)
  play('letters',[{opacity:0,transform:'scale(.35)'},{opacity:1,transform:'scale(1)'}],410,380)
  // Swap poses at the shoulder. Never draw a translucent extra flipper.
  play('rest', [{opacity:0},{opacity:0}],650,790,'none')
  play('press',[
    {opacity:1,transform:'rotate(25deg) scaleX(.65)'},
    {opacity:1,transform:'rotate(11deg)',offset:.4},
    {opacity:1,transform:'translateY(-12px) rotate(-3deg)',offset:.62},
    {opacity:1,transform:'translateY(-12px) rotate(-3deg)',offset:.74},
    {opacity:1,transform:'rotate(22deg) scaleX(.72)'}
  ],650,790,'none')
  play('ink',[{opacity:0,transform:'scale(1.15)'},{opacity:1,transform:'scale(1)'}],110,1190)
  if (document.body.classList.contains('lost')) {
    play('eyes',[{opacity:1},{opacity:0}],170,1400)
    play('closed',[{opacity:0},{opacity:1}],170,1400)
  }
  const finish = play('head', [
    {transform:'translateY(0)'}, {transform:'translateY(13px)'}, {transform:'translateY(0)'}
  ],420,1360)
  finish.onfinish = () => { if (animations.includes(finish)) stop() }
}
motion.addEventListener('click', () => {
  if (!animations.length) return replay()
  const pause = motion.dataset.state === 'pause'
  animations.forEach(a => pause ? a.pause() : a.play())
  motionState(pause ? 'play' : 'pause')
})
reduced.addEventListener('change', () => {
  stop()
  motion.hidden = reduced.matches || document.body.classList.contains('invalid')
})

function display(input, r, i) {
  const problem = r.errors?.[i]
  const {id} = input
  const value = input.value.trim()
  const layer = $('show-' + id)
  $('error-' + id).textContent = problem ? c.errors[problem] : ''
  input.setAttribute('aria-invalid', String(!!problem))
  if (r.errors || !value[r.index]) {
    layer.textContent = value
  } else {
    const focus = document.createElement('mark')
    focus.textContent = value[r.index]
    layer.replaceChildren(value.slice(0,r.index),focus,value.slice(r.index+1))
  }
  input.parentElement.style.setProperty('--chars', Math.max(25,Math.min(60,value.length)))
}

function render(animate = true) {
  stop()
  const [a,b] = dates.map(el => el.value.trim())
  const r = compare(a,b)
  const preset = samples.findIndex(s => s.a === a && s.b === b)
  const accepted = typed ? r.time : r.text
  const invalid = !!r.errors
  const [lead,outcome] = c.headline(r,preset,typed)
  document.body.classList.toggle('invalid',invalid)
  document.body.classList.toggle('lost',!invalid && r.time === true && !accepted)
  document.body.classList.toggle('uncertain',r.time === null)
  document.body.classList.toggle('agree',!invalid && r.time === r.text)
  document.body.classList.toggle('correct',!invalid && r.time !== null && accepted === r.time)
  document.body.classList.toggle('typed',typed)
  dates.forEach((input,i)=>display(input,r,i))
  presets.forEach((btn,i)=>btn.setAttribute('aria-pressed', String(i===preset)))
  $('lead').textContent = lead
  $('outcome').textContent = outcome
  $('switch').setAttribute('aria-checked', String(typed))
  $('switch').disabled = invalid
  $('copyRepro').disabled = invalid
  $('feedback').textContent = ''
  $('manual').hidden = true
  $('large-a').textContent = invalid ? '' : r.a ?? c.identical
  $('large-b').textContent = invalid ? '' : r.b ?? c.identical
  $('verdict').textContent = invalid ? c.invalid : c.stamp(accepted)
  $('asText').textContent = invalid ? '' : c.kept(r.text)
  $('asTime').textContent = invalid ? '' : r.time === null ? c.unknown : c.kept(r.time)
  $('match').hidden = invalid || r.time === null
  $('match').setAttribute('aria-label',r.time === r.text ? c.match : c.mismatch)
  $('gap').textContent = invalid || r.time === null ? '' : c.gap(r.elapsed)
  $('why').textContent = c.details(r)
  const sample = samples[preset]
  $('window').hidden = !sample?.window
  $('window').textContent = sample?.window ? c.window(sample) : ''
  $('go').hidden = preset !== 1
  $('status').textContent = invalid ?
    r.errors.map((error,i)=>error ? c.edit[i] + '. ' + c.errors[error] : '').join(' ') : c.readout(r,typed)
  motion.hidden = reduced.matches || invalid
  if (!invalid && !reduced.matches && animate) replay()
}

dates.forEach(input => {
  input.readOnly = false
  input.addEventListener('input', () => {
    render(false)
    if (document.activeElement !== input) pending = setTimeout(replay,600)
  })
  input.addEventListener('blur', () => { input.value = input.value.trim() })
  input.addEventListener('focus', () => { stop(); input.select() })
  input.addEventListener('change', () => { pending = setTimeout(replay,150) })
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') { input.blur(); replay() }
  })
})
presets.forEach((button,i) => {
  button.disabled = false
  button.addEventListener('click', () => {
    $('a').value = samples[i].a
    $('b').value = samples[i].b
    render()
  })
})
$('switch').addEventListener('click', () => { typed = !typed; render() })

const diff = c.json.split('\n').map((line,i)=>(i===1?'+':' ')+line).join('\n')
for (const id of ['copy','copyDiff','copyRepro']) {
  $(id).hidden = false
  $(id).addEventListener('click',async () => {
    const content = id === 'copyRepro' ? repro($('a').value,$('b').value) : id === 'copy' ? c.json : diff
    const manual = $('manual')
    manual.hidden = true
    $('feedback').textContent = ''
    try {
      await navigator.clipboard.writeText(content)
      $('feedback').textContent = c.copied
    } catch {
      manual.value = content
      manual.hidden = false
      $('feedback').textContent = c.manual
      manual.focus()
      manual.select()
    }
  })
}
render()
