import {homecoming,finishTalk} from './first-walk.mjs'
import { chromium } from 'playwright-core'
import { existsSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'

// Against the shipped HTML, with a new temporary browser profile. The test only
// clicks ordinary UI controls. The local save is inspected, never edited.
const executablePath = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/chromium',
].find(p => p && existsSync(p))
const browser = await chromium.launch({ executablePath, headless: true })
const url = pathToFileURL(resolve('dist/归乡.html')).href

try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
  page.setDefaultTimeout(7000)
  const press = selector => selector.first().evaluate(el => {
    if (el.disabled || el.closest('[inert]')) throw Error('操作不可用 ' + el.textContent)
    el.click()
  })
  const cmd = id => press(page.locator('[data-cmd="' + id + '"]:visible'))
  const opt = text => press(page.locator('.option:visible').filter({ hasText: text }))
  const read = () => page.evaluate(() => {
    const data = JSON.parse(localStorage.getItem('liuxi-v1'))
    return { slot: data.slots[data.active], cleared: data.cleared, books: data.books, active: data.active }
  })
  const resume = async () => {
    await page.reload()
    await cmd('continue')
    await page.locator('.game').waitFor()
  }
  const overnight = async () => {
    await cmd('sleep')
    await opt('睡到明天')
    return read()
  }
  await page.goto(url)
  await cmd('new')
  await opt('回到老宅')
  await homecoming(page,{tree:true})
  await page.locator('.game:not(.blocked)').waitFor()
  let saved = await read()
  assert.equal(saved.slot.days, 0)
  assert.equal(saved.cleared, false)
  const active = saved.active
  const seen = {}
  for (let day = 1; day <= 60; day++) {
    saved = await overnight()
    assert.equal(saved.slot.days, day, '未保存第 ' + day + ' 天')
    for (let n = 0; saved.slot.event; n++) {
      assert.ok(n < 6, '同一事件未完成')
      const { kind, title, choices } = saved.slot.event
      seen[kind] = (seen[kind] || 0) + 1
      if(kind==='story'){
        assert.equal(saved.slot.dialogue.pending.key,'event')
        await finishTalk(page)
        saved=await read()
        assert.ok(!saved.slot.dialogue.pending)
        continue
      }
      if (day === 12 && kind === 'decision') {
        await resume()
        assert.deepEqual((await read()).slot.event, saved.slot.event)
      }
      assert.equal(await page.locator('[role=dialog] h2').innerText(), title)
      const choice = kind === 'focus' ? seen.focus - 1 : 0
      await opt(choices[choice])
      saved = await read()
    }
    assert.equal(saved.slot.ended, day === 60)
    assert.equal(saved.cleared, day === 60)
    if (day % 12 === 0) {
      assert.equal(saved.slot.age, [30, 38, 50, 65, 66][day / 12 - 1])
      console.log('第 ' + day + ' 天，' + saved.slot.age + ' 岁，存档正常')
    }
  }
  assert.deepEqual(seen, { story: 15, year: 5, focus: 4, decision: 4, recap: 4, ending: 1 })
  assert.equal(saved.books.length, 1)
  assert.ok(saved.books[0].text.includes(saved.slot.name))
  const ending = saved
  await resume()
  await opt('留在柳溪')
  await opt('按此设定生活')
  await opt('确定')
  await page.locator('.game:not(.blocked)').waitFor()
  saved = await read()
  assert.equal(saved.active, active)
  assert.equal(saved.slot.mode, 'free')
  assert.equal(saved.slot.ended, false)
  assert.equal(saved.slot.rules.playerAge, false)
  for (const key of ['name', 'days', 'age', 'money', 'bag', 'social', 'business', 'village']) {
    assert.deepEqual(saved.slot[key], ending.slot[key], key)
  }
  await resume()
  await page.locator('.game:not(.blocked)').waitFor()
  saved = await overnight()
  assert.equal(saved.slot.days, 61)
  assert.equal(saved.slot.mode, 'free')
  assert.equal(saved.cleared, true)
  assert.deepEqual(saved.books, ending.books)
  await cmd('settings')
  await opt('保存并回到标题')
  await cmd('new')
  await page.locator('.option').filter({ hasText: '自由生活' }).waitFor()
  assert.deepEqual(errors, [])
  console.log('人生首通与回忆、待选事件读档、转自由保留关系与产业、重载第 61 天、新周目自由入口均通过')
} finally {
  await browser.close()
}
