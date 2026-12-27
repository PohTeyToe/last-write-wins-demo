// Generate the first example at build time too. No network or framework required.
import fs from 'node:fs'
import {copy as c, samples, links} from './copy.mjs'
import {compare} from './compare.mjs'

const {a,b} = samples[0]
const r = compare(a,b)
const [lead, result] = c.headline(r,0,false)
const link = (key, text) => `<a href="${links[key]}" target="_blank" rel="noopener noreferrer">${text}</a>`
const art = fs.readFileSync(new URL('walrus.svg',import.meta.url),'utf8')
  .replace('fill="#304fa9"></text>', `fill="#304fa9">${r.a}</text>`)
  .replace('fill="#ae341d"></text>', `fill="#ae341d">${r.b}</text>`)
  .replace('stroke="none"></text>', `stroke="none">${c.stamp(r.text)}</text>`)
const line = (value,i) => {
  const id = i ? 'b':'a'
  return `<div id="edit-${id}" class="edit">
    <label for="${id}">${id.toUpperCase()}</label>
    <div class="field">
      <div id="show-${id}" aria-hidden="true">${value.slice(0,r.index)}<mark>${value[r.index]}</mark>${value.slice(r.index+1)}</div>
      <input id="${id}" value="${value}" aria-label="${c.edit[i]}" aria-describedby="error-${id}" autocomplete="off" autocapitalize="off" spellcheck="false" readonly>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 15 16 3l5 5-12 12-6 1zm10-10 5 5M4 15l5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>
    </div>
    <span class="error" id="error-${id}"></span>
  </div>`
}
const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${c.title}</title>
  <meta name="description" content="${c.description}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${c.title}">
  <meta property="og:description" content="${c.description}">
  <meta name="twitter:card" content="summary">
  <meta name="theme-color" content="#fff9ea">
  <link rel="icon" href="data:,">
  <link rel="stylesheet" href="./style.css">
  <script type="module" src="./screen.mjs"></script>
</head>
<body>
<main>
  <section id="poster" aria-labelledby="title">
    <header>
      <div>${c.header} ${link('quickstart',c.guide)}, <span>${c.author}</span></div>
      <button id="motion" hidden type="button" aria-label="${c.motion.pause}"></button>
    </header>
    <div class="intro">
      <h1 id="title"><span id="lead">${lead}</span> <em id="outcome">${result}</em></h1>
      <p>${c.premise}</p>
      <p class="note">${link('types',c.inference)} ${c.caveat}</p>
    </div>
    <div class="work">
      <div class="inputs">
        <div class="presets">
          <span>${c.group}</span>
          <div role="group" aria-label="${c.group}">${samples.map((s,i)=>`<button disabled type="button" aria-pressed="${i===0}">${s.label}</button>`).join('')}</div>
        </div>
        ${line(a,0)}
        ${line(b,1)}
        <div class="decisions">
          <span>${c.text} <span class="sr">${c.arrow}</span><i></i><b id="asText">${r.text?c.b:c.a}</b></span>
          <span>${c.time} <span class="sr">${c.arrow}</span><i></i><b id="asTime">${r.time?c.b:c.a}</b> <strong id="gap">${c.gap(r.elapsed)}</strong></span>
        </div>
      </div>
      <div class="art">${art}</div>
      <div class="actions">
        <button id="switch" role="switch" type="button" aria-checked="false" disabled>
          <span class="toggle"></span><span><b>${c.action}</b><small>${c.hint}</small></span>
        </button>
        <a href="#fix">${c.fix} <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2v15M3 10l7 7 7-7" stroke="currentColor" stroke-width="2" fill="none"/></svg></a>
      </div>
    </div>
    <div class="sr" id="status" role="status">${c.readout(r,false)}</div>
  </section>
  <section id="fix" aria-labelledby="fixTitle" tabindex="-1">
    <div class="story">
      <h2 id="fixTitle">${c.takeaway}</h2>
      <p id="why">${c.details(r)}</p>
      <p id="window">${c.window}</p>
      <p id="java" hidden>${c.java} ${link('instant',c.method)} ${c.formats} ${link('formatter',c.pattern)}</p>
      <p>${c.uniform}</p>
      <p>${c.when} ${c.check} ${link('affected','<code>'+c.rows+'</code>')}. ${c.skipped}</p>
    </div>
    <div class="patch">
      <div>${link('quickstart',c.sourceLink)}
        <button type="button" id="copyDiff" hidden>${c.diff}</button>
        <button type="button" id="copy" hidden>${c.copy}</button>
      </div>
      <span id="feedback" role="status"></span>
      <textarea id="manual" readonly hidden aria-label="${c.manual}"></textarea>
      <pre tabindex="0"><code id="payload">${c.json.split('\n').map((l,i)=>i===1?'<mark>'+l+'</mark>':l).join('\n')}</code></pre>
    </div>
    <footer>${c.sources.map(([key,label,quote])=>`<div>${link(key,label)}<q>${quote}</q></div>`).join('')}
    <small>${c.foot}</small></footer>
  </section>
</main>
</body>
</html>
`
const target = new URL('index.html',import.meta.url)
if (process.argv.includes('--check')) {
  if (fs.readFileSync(target,'utf8') !== html) throw Error('Rebuild with node build.mjs')
} else fs.writeFileSync(target,html)
