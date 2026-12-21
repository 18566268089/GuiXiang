// 从正式存档中的出锅时刻开始，检查触屏交付、第二天来客记忆与熟练配方。
import {chromium} from 'playwright-core'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import {read,encode,decode} from '../storage.mjs'
import {create} from '../engine.mjs'
import {initJourney} from '../lanes.mjs'
import {shopManagement,shopOrder} from '../shop-orders.mjs'
import {dialogueState} from '../dialogue.mjs'
import {current} from './first-walk.mjs'
const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(v=>v&&existsSync(v))
const url=process.env.TEST_URL||pathToFileURL(resolve('dist/归乡.html')).href
const browser=await chromium.launch({headless:true,executablePath})
const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
page.setDefaultTimeout(6500)
const errors=[]
page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
const readSlot=()=>page.evaluate(()=>localStorage.getItem('liuxi-v1'))
const tap=selector=>page.locator(selector).first().tap()
async function load(packet){
 await page.goto(url);await page.evaluate(raw=>localStorage.setItem('liuxi-v1',raw),encode(packet))
 await page.reload();await tap('[data-cmd=continue]')
 await page.locator('.touch-action.enabled').waitFor()
 await page.waitForTimeout(250)
}
try{
 const s=create('春枝')
 s.place='street';dialogueState(s,true);initJourney(s,false)
 s.walk={x:635,y:414,area:'street',room:'street',dir:'up',ride:false}
 s.social.invite=null
 shopManagement(s,'food')[0].finish()
 shopOrder(s,'food',0).finish()
 const d=read();d.slots[0]=s
 assert.equal(s.home.service.person,'yan')
 await load(d)
 await tap('.touch-action.enabled')
 const paid=await current(page)
 assert.equal(paid.money,s.money+s.home.service.cash)
 assert.equal(paid.business.shops.food.scene.box,true)
 assert.equal(paid.business.shops.food.scene.yanMeal,'box')
 await page.screenshot({path:'qa/receipt-phone.jpg'})
 await tap('[data-cmd=sleep]');await tap('.option.primary')
 const tomorrow=decode(await readSlot())
 const t=tomorrow.slots[0]
 assert.equal(t.days,1)
 assert.ok(t.news.some(line=>line.includes('蓝边饭盒')))
 t.walk={x:123,y:234,area:'street',room:'street',dir:'up',ride:false};t.place='street'
 await load(tomorrow)
 await tap('.touch-action.enabled')
 await page.locator('#shopfront .sh-copy').filter({hasText:'值班前来还饭盒'}).waitFor()
 await page.screenshot({path:'qa/return-phone.jpg'})
 await tap('[data-action=start]')
 await page.locator('#lx-play').filter({hasText:/切配\s*0\s*\/\s*3/}).waitFor()
 await tap('.lx-exit')
 await page.waitForTimeout(250)
 const after=await current(page)
 assert.deepEqual(after.bag,t.bag)
 assert.equal(after.money,t.money)
 assert.deepEqual(errors,[])
 console.log('手机触屏装盒、过夜、周砚归还饭盒、熟练后切三刀、取消不扣费通过')
}catch(e){
 console.log((await page.innerText('body')).slice(-620))
 await page.screenshot({path:'qa/return-error.jpg'})
 throw e
}finally{await browser.close()}
