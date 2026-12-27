// Run against a disposable loopback server. Optional second argument saves screenshots.
const assert = require('node:assert/strict')
const pw = require('playwright')
const path = require('node:path')
const base = 'http://127.0.0.1:5318/'
const dest = process.argv[2]
const issues = []
const sizes = [[1440,900],[390,844],[1366,650],[1536,730],[320,568],[375,667],[760,900],
               [761,900],[844,390],[667,375],[568,320],[1024,768],[1280,720]]
function track(page) {
  page.on('pageerror',error=>issues.push(String(error)))
  page.on('request',req=>{ if (!req.url().startsWith(base) && !req.url().startsWith('data:')) issues.push(req.url()) })
  page.on('response',r=>{if (!r.ok() && r.status()!==304) issues.push(r.status()+r.url())})
  page.on('console',m=>{if(m.type()==='error') issues.push(m.text())})
  page.setDefaultTimeout(4200)
}
async function layout(p,width,height) {
  const metrics=await p.evaluate(()=>{
    const text = sel=>document.querySelector(sel).textContent.trim()
    const words = ['header div','h1','.intro p','.note','.presets>span','.presets>div button:nth-child(1)',
      '.presets>div button:nth-child(2)','.presets>div button:nth-child(3)','#show-a','#show-b','#edit-a label','#edit-b label',
      '#large-a','#large-b','#verdict','#asText','#asTime','#gap','#switch b','#switch small','.actions a']
        .map(text).concat([...document.querySelectorAll('.decisions>span')].map(el=>el.firstChild.textContent))
        .join(' ').trim().split(/\s+/)
    return {
      words:words.length,
      bottom:Math.round(document.querySelector('#switch').getBoundingClientRect().bottom),
      width:document.documentElement.scrollWidth,
      clip:[...document.querySelectorAll('.field>div')].map(el=>el.scrollWidth-el.clientWidth),
      taps:[...document.querySelectorAll('footer a')].map(el=>el.getBoundingClientRect().height),
      overlap:document.querySelector('.inputs').getBoundingClientRect().right>innerWidth
    }
  })
  const label=width+'x'+height+': '+JSON.stringify(metrics)
  assert.ok(metrics.words<=60 && metrics.bottom<=height && metrics.width<=width &&
    metrics.clip.every(c=>c<=1) && metrics.taps.every(h=>h>=44) && !metrics.overlap,label)
  return metrics.words
}
async function inspect(browser,name,width,height) {
  const phone=width<600
  const page=await browser.newPage({viewport:{width,height},hasTouch:phone,reducedMotion:'reduce',timezoneId:'Asia/Kathmandu'})
  track(page)
  const click=el=>phone ? el.tap():el.click()
  const shot=async suffix=>{
    if(dest) await page.screenshot({path:path.join(dest,name+'-'+width+'-'+suffix+'.png'),fullPage:true})
  }
  const btn=page.locator('#switch'), b=page.locator('#b'), a=page.locator('#a')
  const preset=i=>page.locator('.presets button').nth(i)
  const check=async (text,time,gap,typed)=>{
    assert.equal(await page.locator('#asText').textContent(),text)
    assert.equal(await page.locator('#asTime').textContent(),time)
    assert.equal(await page.locator('#gap').textContent(),gap)
    assert.equal(await btn.getAttribute('aria-checked'),String(typed))
    assert.equal(await page.locator('#verdict').textContent(),(typed?time:text)==='B'?'B SAVED':'B SKIPPED')
    assert.equal(await page.locator('#show-a').textContent(),await a.inputValue())
    assert.equal(await page.locator('#show-b').textContent(),await b.inputValue())
  }
  await page.goto(base)
  await btn.waitFor()
  assert.equal(await page.locator('#motion').isVisible(),false)
  assert.equal(await page.evaluate(()=>document.getAnimations().length),0)
  await check('A','B','+1s',false)
  const words=await layout(page,width,height)
  await shot('initial')
  await click(btn)
  await check('A','B','+1s',true)
  await shot('declared')
  await click(preset(1))
  assert.ok(await page.locator('#java').isVisible())
  await check('A','B','+500ms',true)
  assert.equal(await a.inputValue(),'2024-04-16T09:27:32Z')
  await click(btn)
  await check('A','B','+500ms',false)
  await shot('fraction')
  await click(preset(2))
  await check('B','A','−1652s',false)
  await shot('older')
  await click(btn)
  await check('B','A','−1652s',true)
  await b.fill('2024-04-16T09:27:32')
  assert.equal(await btn.isDisabled(),true)
  assert.match(await page.locator('#error-b').textContent(),/offset/)
  await shot('bad')
  await a.fill('2023-02-29T00:00:00Z')
  assert.match(await page.locator('#error-a').textContent(),/calendar/)
  await b.fill('2024-01-01T00:00:00.1234Z')
  assert.match(await page.locator('#error-b').textContent(),/millisecond/)
  await a.fill('2024-05-01T10:00:00.120+05:45')
  await b.fill('2024-05-01T04:15:00.12Z')
  await b.press('Enter')
  await check('A','A','0ms',true)
  await shot('own')
  await b.fill('2024-05-01T04:15:00.121Z')
  await check('A','B','+1ms',true)
  await click(preset(0))
  await check('A','B','+1s',true)
  await page.locator('.actions a').click()
  await page.waitForURL(base+'#fix')
  const code=await page.locator('#payload').textContent()
  assert.equal(JSON.parse(code).schema.updated_at,'datetime')
  // Use default permissions first, then verify exact clipboard text in Chromium.
  await page.locator('#copy').click()
  await page.waitForFunction(()=>document.querySelector('#feedback').textContent)
  console.log(name,width,'default clipboard result:',await page.locator('#feedback').textContent())
  if (name==='chromium') await page.context().grantPermissions(['clipboard-read','clipboard-write'],{origin:base})
  await page.locator('#copy').click()
  await page.waitForFunction(()=>document.querySelector('#feedback').textContent)
  if(name==='chromium'){
    assert.equal(await page.locator('#feedback').textContent(),'Copied')
    assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),code)
    await page.locator('#copyDiff').click()
    await page.waitForFunction(async()=> (await navigator.clipboard.readText()).includes('+  "schema"'))
  }
  await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:undefined,configurable:true}))
  for (const id of ['copyDiff','copy']) {
    await page.locator('#'+id).click()
    const expected=id==='copy'?code:code.split('\n').map((s,i)=>(i===1?'+':' ')+s).join('\n')
    const selected=await page.locator('#manual').evaluate(e=>e.value.slice(e.selectionStart,e.selectionEnd))
    assert.equal(selected,expected)
  }
  await page.goBack()
  await page.reload()
  await check('A','B','+1s',false)
  await page.close()
  console.log(name,width,'visible words',words,'switch, touch/click, dates, errors and recovery OK')
}
async function keyboard(browser,name) {
  const page=await browser.newPage({viewport:{width:1440,height:900}})
  track(page)
  await page.goto(base)
  const press=k=>page.keyboard.press(k)
  const active=()=>page.evaluate(()=>document.activeElement.id)
  const tabTo=async id=>{
    for(let i=0;i<16;i++) {
      if (await active()===id) return
      await press('Tab')
    }
    assert.fail('No keyboard focus on '+id)
  }
  await tabTo('motion')
  await press('Space')
  assert.equal(await page.locator('#motion').getAttribute('data-state'),'play')
  await press('Enter')
  await page.waitForSelector('#motion[data-state=replay]')
  await press('Space')
  await page.waitForSelector('#motion[data-state=pause]')
  await tabTo('a')
  await press('Control+a')
  await page.keyboard.type('2024-02-29T00:00:00Z')
  await press('Tab')
  assert.equal(await active(),'b')
  await press('Control+a')
  await page.keyboard.type('2024-02-29T00:00:01Z')
  await press('Enter')
  await tabTo('switch')
  await press('Space')
  assert.equal(await page.locator('#switch').getAttribute('aria-checked'),'true')
  for(let i=0;i<5;i++) await press('Enter')
  assert.equal(await page.locator('#switch').getAttribute('aria-checked'),'false')
  for(const [width,height] of [[1366,650],[1536,730],[320,568],[568,320],[844,390]]) {
    await page.setViewportSize({width,height})
    await page.waitForTimeout(50)
    const b=await page.locator('#switch').boundingBox()
    assert.ok(b.y+b.height<=height, name+' motion enabled '+width+' '+JSON.stringify(b))
  }
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.waitForSelector('#motion',{state:'hidden'})
  await page.reload()
  for(const [width,height] of sizes) {
    await page.setViewportSize({width,height})
    await page.waitForTimeout(65)
    await layout(page,width,height)
  }
  await page.close()
  const noscript=await browser.newPage({javaScriptEnabled:false,viewport:{width:390,height:844}})
  track(noscript)
  await noscript.goto(base)
  assert.match(await noscript.title(),/quickstart/)
  assert.match(await noscript.locator('#title').textContent(),/4 hours/)
  assert.equal(await noscript.locator('#verdict').textContent(),'B SKIPPED')
  assert.match(await noscript.locator('#payload').textContent(),/datetime/)
  await noscript.close()
  console.log(name,'keyboard, replay, breakpoints and no scripts OK')
}
;(async()=>{
  for(const name of ['chromium','firefox','webkit']){
    const browser=await pw[name].launch({headless:true})
    try {
      for(const [width,height] of sizes.slice(0,2)) await inspect(browser,name,width,height)
      await keyboard(browser,name)
    } finally {await browser.close()}
  }
  assert.deepEqual(issues,[])
  console.log('No console, page, HTTP or remote request errors')
})().catch(e=>{console.error(e);process.exitCode=1})
