import assert from 'node:assert/strict'
import { existsSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'
import { ids, scenes } from './stories.mjs'

const file = resolve('dist/归乡·七幅小镇.html')
const url = process.env.TEST_URL || pathToFileURL(file).href
if (!process.env.TEST_URL) assert.ok(existsSync(file), '请先运行 node demo/build.mjs')
assert.deepEqual(ids, [...'ABCDEFG'])
mkdirSync('qa', { recursive: true })
const executablePath = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/chromium'
].find(p => p && existsSync(p))

async function movement(page, mobile) {
  // A 院子从出生点向上走会接近门口。未取菜时交互应得到提示。
  if (mobile) {
    const box = await page.locator('#pad').boundingBox()
    assert.ok(box, '摇杆不可见')
    const x = box.x + box.width / 2, y = box.y + box.height / 2
    const session = await page.context().newCDPSession(page)
    const touch = (type, touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints })
    await touch('touchStart', [{ x, y }])
    try {
      await touch('touchMove', [{ x, y: y - 45 }])
      await page.locator('#use.enabled').waitFor()
    } finally {
      await touch('touchEnd', [])
      await session.detach()
    }
    await page.locator('#use').tap()
  } else {
    await page.keyboard.down('w')
    try {
      await page.locator('#near').waitFor()
    } finally {
      await page.keyboard.up('w')
    }
    await page.keyboard.press('e')
  }
  await page.locator('#msg.on').filter({ hasText: scenes.A.hint }).waitFor()
}

async function smoke(browser, device) {
  const mobile = device !== 'desktop'
  const landscape = device === 'landscape'
  const reply = landscape ? 1 : 0
  const viewport = landscape ? { width: 844, height: 390 } :
    mobile ? { width: 390, height: 844 } : { width: 1366, height: 768 }
  const context = await browser.newContext({ viewport, isMobile: mobile, hasTouch: mobile })
  const page = await context.newPage()
  const errors = []
  let current = 'boot'
  const report = error => {
    const message = device + ' ' + current + ' ' + String(error).slice(0, 500)
    console.error(message)
    errors.push(message)
  }
  page.on('pageerror', report)
  page.on('console', m => { if (m.type() === 'error') report(m.text()) })
  page.on('requestfailed', req => report(req.failure()?.errorText + ' ' + req.url()))
  page.on('request', req => {
    if (req.resourceType() !== 'document' && /^(file|https?):/.test(req.url())) report('额外加载资源 ' + req.url())
  })
  page.setDefaultTimeout(9000)
  const shot = name => page.screenshot({ path: 'qa/demo-' + device + '-' + name + '.jpg', quality: 90 })
  const click = async selector => {
    const button = page.locator(selector)
    await button.waitFor({ state: 'visible' })
    const box = await button.boundingBox()
    assert.ok(box && box.x >= -1 && box.y >= -1 && box.x + box.width <= viewport.width + 1 &&
      box.y + box.height <= viewport.height + 1, selector + ' 超出视口 ' + JSON.stringify(box))
    if (mobile) await button.tap()
    else await button.click()
  }
  const waitTask = async text => {
    await page.waitForFunction(t => document.querySelector('#todo')?.textContent === t, text)
    assert.ok(await page.locator('#todo').isVisible())
  }
  const select = async key => {
    current = key
    const tab = '[data-scene="' + key + '"]'
    await click(tab)
    await page.locator('#town[data-style="' + key + '"] ' + tab + '[aria-current=true]').waitFor()
    await page.locator('#boot').waitFor({ state: 'hidden' })
    await page.waitForFunction(() => !document.querySelector('#world').getAnimations().length)
    assert.ok((await page.locator('#clock').innerText()).includes(scenes[key].name))
  }
  const delivered = async key => {
    await page.locator('#todo').filter({ hasText: '已送到' }).waitFor()
    await page.locator('[data-scene="' + key + '"] .cleared').waitFor()
    await page.locator('#target').waitFor({ state: 'hidden' })
  }
  try {
    await page.goto(url)
    await page.locator('#boot').waitFor({ state: 'hidden' })
    assert.equal(await page.locator('#strip [data-scene]').count(), 7)
    for (const [i, key] of ids.entries()) {
      const scene = scenes[key]
      await select(key)
      await waitTask(scene.tasks[0])
      await page.locator('#target').waitFor()
      await shot(key)
      if (key === 'A' && !landscape) await movement(page, mobile)
      await click('#target')
      await waitTask(scene.tasks[1])
      if (key === 'A') {
        await select('B')
        await waitTask(scenes.B.tasks[0])
        await select('A')
        await waitTask(scene.tasks[1])
      }
      await click('#target')
      await page.locator('#paper[open]').waitFor()
      assert.equal(await page.locator('#headline').textContent(), scene.receiver || scene.person)
      assert.equal(await page.locator('#copy').textContent(), scene.say)
      assert.deepEqual(await page.locator('#choices button').allTextContents(), scene.replies.map(r => r[0]))
      await click('#choices button:nth-child(' + (reply + 1) + ')')
      await delivered(key)
      assert.equal(await page.locator('#copy').textContent(), scene.replies[reply][1])
      assert.equal(await page.locator('#strip .cleared:visible').count(), i + 1)
      if (key === 'A' || key === 'G') await shot(key + '-reply')
      await click('#dismiss')
      await page.locator('#paper').waitFor({ state: 'hidden' })
      console.log(device, key, scene.name, '已送到')
    }
    for (const key of ids) {
      await select(key)
      await delivered(key)
    }
    await shot('complete')
    await click('#heart')
    await page.locator('#heart[aria-pressed="true"]').waitFor()
    await page.keyboard.press('h')
    await click('#restore')
    await click('#help')
    await page.getByText('重玩这一幅', {exact: true}).click()
    await waitTask(scenes.G.tasks[0])
    assert.equal(await page.locator('#strip .cleared:visible').count(), 6)
    await page.reload()
    await select('G')
    await page.locator('#heart[aria-pressed="true"]').waitFor()
    assert.equal(await page.locator('#strip .cleared:visible').count(), 0)
    assert.deepEqual(errors, [])
    console.log(device, '7/7，切换保留进度，控制台无报错')
  } catch (e) {
    console.error(device, current, '验收失败', e.message)
    await shot(current + '-error').catch(() => {})
    throw e
  } finally {
    await context.close()
  }
}

// 每种屏幕尺寸使用独立临时配置。
const browser = await chromium.launch({ headless: true, executablePath })
try {
  const devices = process.argv.length > 2 ? process.argv.slice(2) : ['desktop', 'mobile', 'landscape']
  const results = await Promise.allSettled(devices.map(device => smoke(browser, device)))
  const failed = results.filter(r => r.status === 'rejected').map(r => r.reason)
  if (failed.length) throw new AggregateError(failed, '七幅小镇验收失败')
} finally {
  await browser.close()
}
