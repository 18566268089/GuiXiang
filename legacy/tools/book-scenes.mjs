// node legacy/tools/book-scenes.mjs    默认检查离线包，可用 TEST_URL 指向开发版。
import assert from 'node:assert/strict'
import { existsSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'
import { create, date } from '../engine.mjs'
import { read, encode } from '../storage.mjs'
import { pass, start } from '../terrain.mjs'
import {lanes,roomDistrict,initJourney,districtNames,findFooting,chapters} from '../lanes.mjs'
import {districts} from '../districts.mjs'
import {dialogueState} from '../dialogue.mjs'

const url = process.env.TEST_URL || pathToFileURL(resolve('dist/归乡.html')).href
const executablePath = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/chromium'
].find(name => name && existsSync(name))
const rooms = {home:'老宅里',street:'巷口小食堂',tea:'茶馆里',farm:'农舍',workshop:'山竹手作坊'}
const scenes=Object.keys(rooms).map(room=>['room-'+room,400,320,room,roomDistrict[room]])
for(const [id,map] of Object.entries(lanes)) {
 const [x,y]=map.hub
 scenes.push([id,x,y,'',id])
}
for(const [id,map] of Object.entries(districts)){
 const {x,y}=findFooting(map,map.points[0].x+56,map.points[0].y+48)
 scenes.push([id,x,y,'',id])
}
scenes.push(['north-bridge',1014,542,'','market'])
mkdirSync('qa', { recursive: true })
const browser = await chromium.launch({ executablePath, headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1180, height: 690 } })
  const errors = []
  page.on('pageerror', err => errors.push(err.message))
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
  page.setDefaultTimeout(8000)
  for (const [id,x,y,room,area] of scenes) {
    assert.ok(room?pass(x,y,room):(lanes[area]||districts[area]).pass(x,y), id + ' 采样点不可站立')
    const data = read()
    const s = create('小满','free')
    dialogueState(s,true);initJourney(s,false)
    s.journey.visited=[area]
    s.walk = { ...start(), area,room, x, y }
    s.place = chapters[area]?.[0]||area
    s.minute = 540
    for (s.seed = 1; s.seed <= 500 && date(s).weather !== '晴'; ++s.seed) {}
    assert.equal(date(s).weather, '晴')
    data.slots[0] = s
    // 在 Playwright 的独立存储区中读档。先退回标题，避免 pagehide 回写上一局。
    await page.goto(url)
    await page.evaluate(raw => localStorage.setItem('liuxi-v1', raw), encode(data))
    await page.reload()
    await page.locator('[data-cmd="continue"]').click()
    await page.locator('.game:not(.blocked)').waitFor()
    await page.locator('.dock').waitFor()
    assert.equal(await page.locator('.loc').innerText(), rooms[room] || districtNames[area])
    assert.equal(await page.locator('.dock .tile:visible').count(), 6)
    assert.match(await page.locator('.calendar').innerText(), /春[\s\S]*晴/)
    const loaded = await page.evaluate(() => JSON.parse(localStorage.getItem('liuxi-v1')).slots[0].walk)
    assert.deepEqual(loaded, s.walk)
    await page.waitForTimeout(420)
    await page.screenshot({ path: 'qa/book-' + id + '.jpg', quality: 93 })
    console.log(id, rooms[room] || districtNames[area], x, y)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
