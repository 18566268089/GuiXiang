// 正式存档准备首单和各站起点；场景交互、对白选择、按约下厨和缝制均走发行包 UI。
import {chromium} from 'playwright-core'
import {resolve as file} from 'node:path'
import {pathToFileURL} from 'node:url'
import {existsSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {create,sleep,resolve} from '../engine.mjs'
import {arcMarkers,arcLeads} from '../trade-arcs.mjs'
import {read,encode,decode} from '../storage.mjs'
import {shopManagement,shopOrder} from '../shop-orders.mjs'
import {dialogueState} from '../dialogue.mjs'
import {nearSite,initJourney} from '../lanes.mjs'
import {paths} from '../trade-arcs-data.mjs'

const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe',
 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(v=>v&&existsSync(v))
const url=process.env.TEST_URL||pathToFileURL(file('dist/归乡.html')).href
const browser=await chromium.launch({headless:true,executablePath}),errors=[]
mkdirSync('qa',{recursive:true})
const location=(s,area,x,y,room='')=>{
 s.place=nearSite(area);s.walk={area,x,y,room,dir:'up',ride:false}
}
function setup(id){
 const s=create('云禾','life',{},17)
 s.money=2000;s.social.invite=null
 Object.assign(s.bag,{时蔬:6,竹材:4,野花:4})
 dialogueState(s,true);initJourney(s,false)
 location(s,'street',635,414,'street')
 assert.ok(shopManagement(s,id)[0].finish().line)
 assert.ok(shopOrder(s,id).finish().line)
 assert.equal(s.business.shops[id].count,1)
 return s
}
function dawn(s){
 sleep(s)
 while(s.event)resolve(s,0)
 return s
}
async function run(mobile,ids){
 const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1366,height:768},hasTouch:mobile,isMobile:mobile})
 page.setDefaultTimeout(6500)
 page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
 const click=async sel=>{
   const el=page.locator(sel).first()
   if(mobile)await el.tap()
   else await el.click()
 }
 let prefix=''
 const snap=name=>page.screenshot({path:'qa/trade-'+prefix+name+(mobile?'-phone':'')+'.jpg',quality:88})
 const button=k=>click('#shopfront [data-action="'+k+'"]')
 const state=async()=>decode(await page.evaluate(()=>localStorage.getItem('liuxi-v1'))).slots[0]
 const interact=()=>click(mobile?'.touch-action.enabled':'#hot .act')
 const resume=async()=>{
   await page.reload()
   await click('[data-cmd=continue]')
   await page.waitForTimeout(195)
 }
 async function load(s){
   await page.goto(url)
   const data=read();data.slots[0]=s
   await page.evaluate(raw=>localStorage.setItem('liuxi-v1',raw),encode(data))
   await resume()
   assert.equal((await state()).walk.area,s.walk.area)
   assert.equal((await state()).walk.room,s.walk.room)
   await page.locator(mobile?'.touch-action.enabled':'#hot .act').waitFor()
 }
 async function choose(s,id,pick){
   const next=arcLeads(s).find(l=>l.id==='trade:'+id)
   assert.ok(next,id+' 缺少后续')
   const pt=arcMarkers(s,next.area).find(m=>m.id===next.id)
   location(s,next.area,pt.x-48,pt.y+22)
   s.journey.goal=next
   s.journey.paused=false
   await load(s)
   const stage=s.arcs[id].phase
   await page.locator('.intentCopy strong').filter({hasText:next.label}).waitFor()
   const focus=page.locator(mobile?'.touch-action.enabled':'#hot .act')
   assert.ok((await focus.innerText()).includes(pt.label))
   await snap(id+'-'+stage)
   await interact()
   await page.locator('.storyCard').waitFor()
   if(id==='food'&&stage==='letter'){
     await resume()
     await page.locator('.storyCard').waitFor()
     assert.equal((await state()).dialogue.pending.key,next.id)
   }
   if(!await page.locator('[data-tale="0"]').count())await click('[data-tale=fast]')
   await page.locator('[data-tale="0"]').waitFor()
   if(stage==='letter')await snap(id+'-choice')
   await click('[data-tale="'+pick+'"]')
   await click('[data-tale=fast]')
   await page.locator('.storyCard').waitFor({state:'detached'})
   const changed=await state()
   assert.notEqual(changed.arcs[id].phase,stage)
   return changed
 }
 async function serveAgain(s){
   location(s,'street',123,240,'street')
   await load(s)
   await interact()
   await page.locator('#shopfront .sh-copy').filter({hasText:'周砚'}).waitFor()
   assert.doesNotMatch(await page.locator('#shopfront .sh-copy').innerText(),/还饭盒|打开菜谱/)
   await snap('promise')
   await button('start')
   const game=page.locator('#lx-play')
   await game.waitFor()
   let held=false
   for(let i=0;i<190;i++){
     const [mode,v]=await game.evaluate(el=>[el.dataset.state,parseFloat(el.querySelector('.lx-pin').style.left)])
     if(mode==='cut'&&v>32&&v<67)await page.keyboard.press('Space')
     if(mode==='heat'){
       if(!held&&v<43){await page.keyboard.down('Space');held=true}
       if(held&&v>57){await page.keyboard.up('Space');held=false}
     }
     if(mode==='win')break
     assert.notEqual(mode,'miss')
     await page.waitForTimeout(65)
   }
   if(held)await page.keyboard.up('Space')
   await game.waitFor({state:'detached'})
   const carry=await state()
   assert.equal(carry.home.service.person,'yan')
   assert.equal(carry.arcs.food.phase,'work')
   const dine=carry.arcs.food.choice
   location(carry,'street',dine?160:635,dine?390:414,'street')
   await load(carry)
   await page.locator('.intentCopy').filter({hasText:dine?/堂食|客桌|上桌/:/门边矮柜/}).waitFor()
   await snap('serve')
   await interact()
   const paid=await state()
   assert.equal(paid.arcs.food.actual,dine)
   assert.equal(paid.money,carry.money+carry.home.service.cash)
   assert.ok(paid.business.shops.food.scene.radio&&paid.business.shops.food.scene.box)
   return paid
 }
 async function repair(s){
   location(s,'street',168,236,'workshop')
   await load(s);await interact()
   await page.locator('#shopfront .sh-copy').filter({hasText:'缝好软布套'}).waitFor()
   await button('start')
   await snap('repair')
   const rect=await page.locator('#shopfront canvas').boundingBox()
   const touch=await page.context().newCDPSession(page)
   const points=[[124,209],[235,142],[350,209],[463,142],[576,209]]
   for(const [i,[x,y]] of points.entries())await touch.send('Input.dispatchTouchEvent',{
     type:i?'touchMove':'touchStart',touchPoints:[{x:rect.x+x/720*rect.width,y:rect.y+y/360*rect.height}]})
   await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
   await touch.detach()
   await page.locator('#shopfront').waitFor({state:'detached'})
   const changed=await state()
   assert.equal(changed.business.shops.craft.count,1)
   assert.equal(changed.money,s.money)
   assert.deepEqual(changed.bag,s.bag)
   return changed
 }
 for(const id of ids){
   let s=setup(id)
   if(id==='food'){
     await load(s);await interact()
     const paid=await state()
     assert.equal(paid.arcs.food.first,0)
     assert.equal(paid.money,s.money+s.home.service.cash)
     s=paid
   }
   const friend=paths[id].friend
   const prior=s.social.byId[friend].bond
   s=await choose(dawn(s),id,1)
   assert.equal(s.arcs[id].phase,'work')
   if(id==='food')s=await serveAgain(s)
   else if(id==='craft')s=await repair(s)
   else s=await choose(s,id,0)
   assert.equal(s.arcs[id].phase,'echo')
   s=await choose(dawn(s),id,0)
   assert.equal(s.arcs[id].phase,'done')
   assert.ok(s.social.byId[friend].bond>prior)
   assert.ok(!arcLeads(s).length)
   console.log(id,mobile?'触屏':'桌面','读到实物留言、选路、完成约定、回访入册与好感通过')
 }
 if(!mobile){
   prefix='radio-'
   const s=setup('food')
   location(s,'street',160,390,'street')
   await load(s);await interact()
   const first=await state()
   assert.equal(first.arcs.food.first,1)
   const promised=await choose(dawn(first),'food',0)
   const served=await serveAgain(promised)
   assert.equal(served.arcs.food.actual,0)
   const final=await choose(dawn(served),'food',0)
   assert.equal(final.arcs.food.phase,'done')
   console.log('堂食首单、收音机、改约换班留饭、按约到矮柜交付和回访通过')
 }
 await page.close()
}
try{
 await run(false,['food','inn','garden'])
 await run(true,['craft','flower'])
 assert.deepEqual(errors,[])
}catch(e){
 const page=browser.contexts().at(-1)?.pages().at(-1)
 if(page){
   console.log((await page.innerText('body')).slice(-700))
   await page.screenshot({path:'qa/trade-error.jpg'})
 }
 throw e
}finally{await browser.close()}
