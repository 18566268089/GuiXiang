// 只预置开场档。交谈、挑礼、换礼、收回、递出和订货都经由实际界面完成。
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {create} from '../engine.mjs'
import {initJourney} from '../lanes.mjs'
import {dialogueState} from '../dialogue.mjs'
import {goods} from '../business-data.mjs'
import {socialConfig} from '../social-data.mjs'
import {crowd} from '../walk.mjs'
import {encode,read} from '../storage.mjs'
import {current,finishTalk} from './first-walk.mjs'

const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe',
 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(p=>p&&existsSync(p))
const url=process.env.TEST_URL||pathToFileURL(resolve('dist/归乡.html')).href
const browser=await chromium.launch({headless:true,executablePath})
const balance=s=>[s.minute,s.money,s.energy,s.mood,s.bag,s.social.byId.song.bond]

async function check(width,height,mobile){
 const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile})
 page.setDefaultTimeout(8000)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 const click=sel=>mobile?page.locator(sel).first().tap():page.locator(sel).first().click()
 const cmd=k=>click('[data-cmd="'+k+'"]:visible')
 const tale=k=>click('[data-tale="'+k+'"]')
 const opt=k=>click('.npcVisit .option:has-text("'+k+'")')
 async function inspect(name){
   const card=page.locator('#layer .storyCard,#layer .npcVisit')
   assert.deepEqual(await card.evaluate(view=>[view,...view.querySelectorAll('#sheet,.storyPocket,button')].filter(el=>
     el.scrollWidth>el.clientWidth+2||el.matches('button')&&(el.offsetHeight<44||el.offsetWidth<44)
   ).map(el=>el.className)),[],name+' 布局与热区')
   if(process.env.NPC_SHOTS){
     await page.waitForTimeout(200)
     await page.screenshot({path:'qa/npc-'+name+'-'+width+'.jpg',quality:87})
   }
 }
 try{
   const s=create('小满','free'),packet=read()
   dialogueState(s,true).auto=false
   initJourney(s,false)
   const song=crowd(s).find(n=>n.id==='song')
   Object.assign(s.walk,{x:song.x,y:song.y,area:song.place,room:song.room})
   s.bag=Object.fromEntries(Object.keys(goods).map(name=>[name,2]))
   packet.slots[0]=s
   await page.goto(url)
   await page.evaluate(raw=>localStorage.setItem('liuxi-v1',raw),encode(packet))
   await page.reload()
   await cmd('continue')
   await cmd('interact')
   await tale('fast')
   await page.locator('.storyAnswer').first().waitFor()
   await inspect('reply')
   await tale('social')
   await inspect('visit')
   await opt('谈谈供货')
   assert.ok(await page.locator('.npcBill .option').isDisabled())
   await cmd('back')
   await opt('送份心意')
   const favorite='.storyGift:has-text("时蔬")'
   assert.equal(await page.locator('.storyGift').count(),Object.keys(goods).length)
   assert.ok(await page.locator(favorite+' em').isVisible())
   await inspect('pocket')
   await click('.storyGift:has-text("糯米糕")')
   await inspect('offer')
   await tale(1)
   await click(favorite)
   await tale('leave')
   assert.deepEqual(balance(await current(page)),balance(s))
   await cmd('interact')
   await tale('gift')
   await click(favorite)
   await page.reload()
   await cmd('continue')
   await page.locator('.storyOffer').waitFor()
   assert.deepEqual(balance(await current(page)),balance(s))
   await tale(0)
   await finishTalk(page)
   const after=await current(page)
   assert.equal(after.social.byId.song.bond,socialConfig.favorite)
   assert.equal(after.bag.时蔬,s.bag.时蔬-1)
   assert.equal(after.minute,s.minute+socialConfig.gift.time)
   await cmd('interact')
   await tale('social')
   assert.ok(await page.locator('.npcObject:has-text("送份心意")').isDisabled())
   await inspect('revisit')
   await opt('谈谈供货')
   await page.locator('.npcBill').waitFor()
   await inspect('order')
   await opt('握手订下三批')
   assert.equal((await current(page)).town.supply.song.left,3)
   await page.locator('.npcSeal').waitFor()
   await cmd('back')
   await cmd('close')
   assert.deepEqual(errors,[])
   console.log(width+'×'+height,'回答、来往、满包挑礼、换礼取消、读档递礼、单次结算与供货通过')
 }catch(e){
   console.error(errors,(await page.locator('#layer').innerText()).slice(-330))
   throw e
 }finally{await page.close()}
}
try{await check(1366,768,false);await check(360,800,true);await check(844,390,true)}finally{await browser.close()}
