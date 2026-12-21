// 单独核对探索操作层，使用内存页面和临时浏览器档案。
// 从项目根目录运行 node tests/browser/control-check.mjs
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'

const executablePath = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/chromium'].find(p => p && existsSync(p))
const js = await build({ entryPoints: ['src/input/controls.mjs'], write: false, bundle: true, format: 'iife', globalName: 'api' })
const html = `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">
<style>${readFileSync('src/ui/styles/style.css','utf8')}
${readFileSync('src/ui/styles/controls.css','utf8')}</style>
<canvas id="game"></canvas><script>${js.outputFiles[0].text}
const events = []
const controls = api.createControls({
  canvas:document.querySelector('canvas'), paused:()=>false,
  interrupt:()=>events.push('stop'), tap:()=>events.push('tap'), interact:()=>events.push('interact'),
  bike:()=>events.push('bike'), home:()=>events.push('home'), settings:p=>window.prefs=p,
  obstacles:()=>[{x:8,y:8,width:132,height:88}]
})
controls.update({visible:true,action:'拾取',canBike:true,riding:false})</script>`
const browser = await chromium.launch({ headless: true, executablePath })
const portrait = { width: 390, height: 844 }, landscape = { width: 844, height: 390 }
const errors = []
try {
  const page = await browser.newPage({ viewport: portrait, isMobile: true, hasTouch: true })
  page.setDefaultTimeout(3200)
  page.on('pageerror', e => errors.push(e.message))
  await page.route('**/*', route => route.fulfill({ contentType: 'text/html', body: html }))
  await page.goto('http://controls.test/')
  const tap = selector => page.locator(selector).tap()
  const center = async selector => {
    const r = await page.locator(selector).boundingBox()
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 }
  }
  const cdp = await page.context().newCDPSession(page)
  const touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type: 'touch' + type, touchPoints })
  const pad = name => '.vc-play [data-vkey=' + name + ']'
  const edit = name => '.vc-editor [data-vkey=' + name + ']'
  const open = () => page.evaluate(() => controls.open())
  const close = () => tap('.vc-foot [data-op=close]')
  const size = async viewport => {
    await page.setViewportSize(viewport)
    await page.waitForFunction(w => innerWidth === w, viewport.width)
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
  }
  const stick = await center(pad('stick'))
  await touch('Start', { ...stick, id: 1 })
  const moved = { x: stick.x + 48, y: stick.y, id: 1 }
  await touch('Move', moved)
  assert.equal(await page.evaluate(() => controls.vector.x), 1)
  const second = { ...await center(pad('bike')), id: 2 }
  await touch('Start', moved, second)
  await touch('End', second)
  assert.deepEqual(await page.evaluate(() => [events.at(-1), controls.vector.x]), ['bike', 1])
  await touch('End')
  assert.equal(await page.evaluate(() => controls.vector.x), 0)
  await tap(pad('action'))
  assert.equal(await page.evaluate(() => events.at(-1)), 'interact')
  await open()
  await tap('[data-stick=free]')
  await tap('[data-switch=muted]')
  await tap('[data-switch=reduced]')
  await tap('[data-op=edit]')
  for (const [i, k] of ['stick', 'action', 'bike'].entries()) {
    const p = await center(edit(k))
    const q = { x: i ? 285 : 102, y: [610, 580, 473][i] }
    await touch('Start', p)
    await touch('Move', q)
    await touch('End')
    assert.deepEqual(await center(edit(k)), q)
  }
  await size(landscape)
  await tap('[data-edit=mirror]')
  await tap('[data-edit=save]')
  await close()
  await page.reload()
  assert.deepEqual(await page.evaluate(() => [prefs.muted,prefs.reduced,prefs.controls.landscape.side,prefs.controls.stick]),
    [true, true, 'right', 'free'])
  await touch('Start', { x: 710, y: 220 })
  await touch('Move', { x: 610, y: 220 })
  assert.equal(await page.evaluate(() => controls.vector.x), -1)
  await touch('End')
  await size(portrait)
  assert.deepEqual(await center(pad('bike')), { x: 285, y: 473 })
  await open()
  await tap('[data-op=edit]')
  await tap('[data-edit=reset]')
  await page.keyboard.press('Escape')
  assert.equal(await page.evaluate(() => controls.opened), true)
  await tap('[data-mode=touch]')
  await close()
  assert.equal(await page.locator(pad('stick')).isVisible(), false)
  assert.deepEqual(await center(pad('bike')), { x: 285, y: 473 })
  await page.touchscreen.tap(192, 300)
  assert.equal(await page.evaluate(() => events.at(-1)), 'tap')
  await open()
  for (const [width, height] of [[320, 568], [480, 320], [390, 844], [667, 375], [844, 390], [1366, 768]]) {
    await size({ width, height })
    assert.ok(await page.locator('.vc-page').evaluate(el => el.scrollWidth <= el.clientWidth + 1))
    await tap('[data-op=edit]')
    for (const el of ['.vc-strip', edit('stick'), edit('action'), edit('bike')]) {
      const r = await page.locator(el).boundingBox()
      assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.width <= width && r.y + r.height <= height, el)
    }
    await tap('[data-edit=cancel]')
  }
  await tap('[data-op=home]')
  assert.equal(await page.evaluate(() => events.at(-1)), 'home')
  const desktop = await browser.newPage({ viewport: { width: 1366, height: 768 } })
  desktop.on('pageerror', e => errors.push(e.message))
  await desktop.route('**/*', route => route.fulfill({ contentType: 'text/html', body: html }))
  await desktop.goto('http://controls.test/')
  assert.equal(await desktop.locator(pad('action')).isVisible(), false)
  await desktop.mouse.click(286, 318)
  assert.equal(await desktop.evaluate(() => events.at(-1)), 'tap')
  await desktop.evaluate(() => controls.open(false))
  assert.equal(await desktop.locator('[data-op=home]').isVisible(), false)
  await desktop.locator('[data-switch=muted]').click()
  await desktop.locator('[data-audio=effects]').press('End')
  assert.deepEqual(await desktop.evaluate(() => [prefs.muted, prefs.effects]), [false, 1])
  await desktop.locator('[data-op=edit]').press('Enter')
  await desktop.locator(edit('action')).press('ArrowLeft')
  await desktop.locator('[data-edit=save]').press('Enter')
  await desktop.keyboard.press('Escape')
  assert.equal(await desktop.evaluate(() => controls.opened), false)
  assert.ok(await desktop.evaluate(() => prefs.controls.landscape.positions.action.x < 1))
  assert.deepEqual(errors, [])
  console.log('固定/自由摇杆、双指、触屏、三键拖动、转屏、撤销、声音、偏好重载及桌面键鼠检查完成。')
} finally {
  await browser.close()
}
