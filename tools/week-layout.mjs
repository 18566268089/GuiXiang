// 准备第二天回票后的存档，覆盖小屏换方向、临时改店、直接开张和过夜结算。
import {chromium} from 'playwright-core'
import {existsSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {create,sleep} from '../engine.mjs'
import {districts} from '../districts.mjs'
import {initJourney,nearSite} from '../lanes.mjs'
import {read,encode} from '../storage.mjs'
import {dialogueState} from '../dialogue.mjs'
import {offerTicket} from '../week-ticket.mjs'
import {routes} from '../business-data.mjs'
import {current} from './first-walk.mjs'
const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe',
 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(p=>p&&existsSync(p))
const url=process.env.TEST_URL||pathToFileURL(resolve('dist/归乡·手机.html')).href
const browser=await chromium.launch({executablePath,headless:true})
mkdirSync('qa',{recursive:true})
try{
 const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:844,height:390}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(7500)
 const tap=sel=>page.locator(sel+':visible').first().tap()
 const s=create('谷雨')
 dialogueState(s)
 initJourney(s,true,districts.station)
 Object.assign(s.dialogue,{opening:true,gate:true,photo:'skip'})
 s.supper.meal='shared'
 sleep(s)
 s.supper.seat='keep'
 s.journey.moved=true
 s.walk={area:'farm',x:864,y:610,dir:'up',room:'',ride:false}
 s.place=nearSite('farm')
 assert.ok(offerTicket(s))
 const d=read()
 d.slots[0]=s
 if(url.startsWith('file:'))await page.context().setOffline(true)
 await page.goto(url)
 await page.evaluate(data=>localStorage.setItem('liuxi-v1',data),encode(d))
 await page.reload()
 await tap('[data-cmd=continue]')
 await tap('#guide [data-cmd=week]')
 for(const [width,height] of [[844,390],[320,568],[568,320],[360,800]]){
  await page.setViewportSize({width,height})
  await page.waitForTimeout(350)
  const fold=page.locator('.weekFold')
  assert.equal(await fold.locator('[data-week-trade]').count(),5)
  assert.ok(await fold.locator('#sheet').evaluate(o=>o.scrollWidth<=o.clientWidth+1),'票背横向溢出 '+width)
  assert.ok(await fold.locator('button[data-week-trade],button[data-week-later]').evaluateAll(list=>list.every(b=>b.offsetWidth>=44&&b.offsetHeight>=44)))
  await page.screenshot({path:'qa/week-layout-'+width+'.jpg',quality:87})
  assert.ok(await fold.locator('#sheet').evaluate(o=>o.scrollHeight<=o.clientHeight+1),'票背需上下翻动 '+width)
 }
 await tap('[data-week-trade=flower]')
 assert.equal((await current(page)).weekTicket.pick,'flower')
 await page.locator('.touch-action').filter({hasText:'农园'}).tap()
 await tap('[data-action=buy]')
 await tap('[data-action=yes]')
 await tap('[data-action=exit]')
 await page.locator('#guide').filter({hasText:'溪畔农园'}).waitFor()
 const changed=await current(page)
 assert.equal(changed.journey.goal.id,'garden')
 assert.equal(changed.money,s.money-routes.garden.rates[0])
 assert.equal(changed.week,undefined)
 await tap('[data-cmd=journal]')
 assert.equal(await page.locator('.weekStub .ink').count(),2)
 await tap('.weekStub')
 await page.locator('[data-week-trade=garden]').waitFor()
 assert.doesNotMatch(await page.locator('.weekFold').innerText(),/花铺|试工|回信/)
 await tap('.weekFold [data-cmd=close]')
 await tap('[data-cmd=sleep]')
 const night=await page.locator('.atNight').innerText()
 assert.ok(night.includes('少了 '+routes.garden.rates[0]+' 元')&&night.includes('精力从 '+changed.energy))
 assert.doesNotMatch(night,/参加纸鸢会还没参加/)
 assert.deepEqual(errors,[])
 console.log('票背四种视口、选花铺后临时开农园、进度和费用通过')
}finally{await browser.close()}
