// Only the initial save and the avatar's position between rooms are prepared here.
// Quoting, booking, cooking, delivery, clearing and custom work are exercised via the release UI.
import {chromium} from 'playwright-core'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {existsSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {read,encode,decode} from '../storage.mjs'
import {create} from '../engine.mjs'
import {initJourney} from '../lanes.mjs'
import {shopManagement} from '../shop-orders.mjs'
import {dialogueState} from '../dialogue.mjs'
const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe',
 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(v=>v&&existsSync(v))
const url=process.env.TEST_URL||pathToFileURL(resolve('dist/归乡.html')).href
const prefix=process.env.CATALOG_PREFIX||'catalog'
mkdirSync('qa',{recursive:true})
const browser=await chromium.launch({headless:true,executablePath})
const errors=[]
function fixture(id){
 const s=create('林溪','life',{},17)
 s.place='street';dialogueState(s,true);initJourney(s,false)
 s.social.invite=null
 s.money=3000
 shopManagement(s,id)[0].finish()
 const shop=s.business.shops[id]
 // A v2 shop which has already taken three orders and hired an assistant.
 Object.assign(shop,{count:3,level:2,scene:id==='food'?{recipes:[0]}:{}})
 Object.assign(s.bag,{番茄:3,鸡蛋:3,稻米:3,时蔬:3,竹材:5,松脂:2,河石:3})
 s.minute=690
 return s
}
async function run(mobile){
 const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1366,height:768},hasTouch:mobile,isMobile:mobile})
 page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
 page.setDefaultTimeout(6500)
 const click=async sel=>{
   const target=page.locator(sel).first()
   if(mobile)await target.tap()
   else await target.click()
 }
 const button=key=>click('#shopfront [data-action="'+key+'"]')
 const state=async()=>decode(await page.evaluate(()=>localStorage.getItem('liuxi-v1'))).slots[0]
 const interact=()=>click(mobile?'.touch-action.enabled':'#hot .act')
 const shot=name=>page.screenshot({path:'qa/'+prefix+'-'+name+(mobile?'-phone':'')+'.jpg',quality:88})
 async function load(s,x,y,room='street',area='street'){
   s.place=area
   s.walk={area,room,x,y,dir:'up',ride:false}
   const data=read();data.slots[0]=s
   await page.goto(url)
   await page.evaluate(raw=>localStorage.setItem('liuxi-v1',raw),encode(data))
   await page.reload()
   await click('[data-cmd=continue]')
   await page.locator(mobile?'.touch-action.enabled':'#hot .act').waitFor()
   await page.waitForTimeout(220)
 }
 async function library(name='book'){
   await button('catalog')
   assert.equal(await page.locator('.sh-card').count(),22)
   assert.equal(await page.locator('.sh-card .sh-sample .bagDrawing:first-child').count(),22)
   assert.equal(await page.locator('.sh-card .heirloom').count(),0)
   const fits=await page.locator('.sh-archive').evaluate(el=>el.clientWidth>=el.scrollWidth-1&&el.scrollHeight>el.clientHeight)
   assert.ok(fits)
   await shot(name)
   const before=await state()
   await button('inspect-21')
   assert.ok(await page.locator('.sh-preview .sh-reason').isVisible())
   assert.equal(await page.locator('.sh-preview button').count(),0)
   await button('inspect-0')
   assert.deepEqual(await state(),before)
 }
 async function checkSpread(){
   const fit=await page.locator('.sh-library').evaluate(host=>{
     const blocks=host.querySelectorAll('.sh-register,.sh-archive,.sh-preview,.sh-reading,.sh-commands')
     return [...blocks].every(el=>el.scrollWidth<=el.clientWidth+1)&&
       [...host.querySelectorAll('.sh-spread button,header button')].every(el=>{
         const r=el.getBoundingClientRect()
         return r.width>=44&&r.height>=44&&(el.closest('.sh-archive')||r.top>=0&&r.bottom<=innerHeight)
       })
   })
   assert.ok(fit)
 }
 async function pick(n){
   const before=await state()
   await button('inspect-'+n)
   assert.equal(await page.locator('.sh-card[aria-pressed=true]').getAttribute('data-action'),'inspect-'+n)
   assert.equal(await page.locator('.sh-preview [data-action^="pick-"]').count(),1)
   assert.deepEqual(await state(),before)
   await button('pick-'+n)
 }
 async function drag(points){
   const r=await page.locator('#shopfront canvas').boundingBox()
   assert.ok(r.width>240&&r.y>0&&r.y+r.height<=page.viewportSize().height)
   const coords=points.map(([x,y])=>({x:r.x+x/720*r.width,y:r.y+y/360*r.height}))
   if(mobile){
     const touch=await page.context().newCDPSession(page)
     for(const [i,p] of coords.entries())await touch.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[p]})
     await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
     await touch.detach()
   }else{
     await page.mouse.move(coords[0].x,coords[0].y)
     await page.mouse.down()
     for(const p of coords.slice(1))await page.mouse.move(p.x,p.y,{steps:9})
     await page.mouse.up()
   }
 }
 async function cook(){
   const game=page.locator('#lx-play')
   await game.waitFor()
   let held=false
   for(let i=0;i<200;i++){
     const [mode,value]=await game.evaluate(el=>[el.dataset.state,parseFloat(el.querySelector('.lx-pin').style.left)])
     if(mode==='cut'&&value>32&&value<67)await page.keyboard.press('Space')
     if(mode==='heat'){
       if(!held&&value<44){await page.keyboard.down('Space');held=true}
       if(held&&value>57){await page.keyboard.up('Space');held=false}
     }
     if(mode==='win')break
     assert.notEqual(mode,'miss')
     await page.waitForTimeout(65)
   }
   if(held)await page.keyboard.up('Space')
   await game.waitFor({state:'detached'})
   await page.waitForTimeout(180)
 }
 if(mobile){
   const s=fixture('craft')
   await load(s,168,236,'workshop')
   await interact();await library()
   await pick(4);await button('custom')
   await shot('custom')
   await button('start')
   await shot('join')
   await drag([[150,120],[311,126],[319,237],[548,237]])
   await page.locator('#shopfront').waitFor({state:'detached'})
   const after=await state()
   assert.equal(after.business.shops.craft.trade.counts[4],1)
   assert.equal(after.bag.河石,s.bag.河石-1)
   assert.equal(after.bag.竹茶盘,1)
   console.log('竖屏触摸查阅图样、换招牌、定制茶盘和沿槽拼接通过')
   for(const [id,area,room,x,y,width,height] of [
     ['garden','farm','',864,626,320,568],
     ['inn','tea','tea',132,247,844,390],
     ['flower','market','',721,722,390,844],
   ]){
     await page.setViewportSize({width,height})
     await load(fixture(id),x,y,room,area)
     await interact();await library(id);await checkSpread()
     const before=await state(),n=id==='flower'?0:1
     await button('ledger');await button('tool-'+n);await checkSpread()
     await shot(id+'-tools')
     await button('manage-'+n)
     await button('back')
     assert.equal(await page.locator('.sh-card[aria-pressed=true]').getAttribute('data-action'),'tool-'+n)
     assert.deepEqual(await state(),before)
     await button('manage-'+n)
     await button('yes')
     const after=await state(),entry=shopManagement(before,id)[n]
     assert.equal(after.money,before.money-entry.option.cost)
     assert.equal(after.minute,before.minute+entry.option.time)
     await button('exit')
   }
   console.log('小屏农园、横屏客簿、花铺查看实物和经营工具，取消与确认开支通过')
 }else{
   await load(fixture('food'),123,240)
   await interact();await library()
   await pick(3);await button('custom')
   await shot('custom')
   await button('catalog');await button('book-3')
   const booked=(await state()).business.shops.food.trade.bookings[0]
   assert.ok(booked.custom&&booked.index===3)
   await button('catalog');await button('start')
   await shot('three-items')
   for(const y of [54,177,300])await drag([[125,y],[350,177]])
   await drag([[350,177],[586,177]])
   await button('fire');await cook()
   const first=await state()
   assert.equal(first.home.service.person,'yan')
   assert.equal(first.home.service.table,1)
   await load(first,160,390)
   await interact()
   const paid=await state()
   assert.equal(paid.money,first.money+first.home.service.cash)
   assert.equal(paid.business.shops.food.trade.tables.length,1)
   await load(paid,123,240)
   await interact()
   await button('catalog');await pick(0)
   await button('start');await cook()
   const second=await state()
   assert.equal(second.home.service.table,2)
   await load(second,475,378)
   await interact()
   const full=await state()
   assert.equal(full.business.shops.food.trade.tables.length,2)
   assert.equal(full.money,second.money+second.home.service.cash)
   await shot('two-tables')
   await load(full,160,390)
   await interact()
   const clear=await state()
   assert.equal(clear.business.shops.food.trade.tables.length,1)
   assert.equal(clear.business.shops.food.trade.tables[0].table,2)
   assert.equal(clear.money,full.money)
   await click('[data-cmd=sleep]');await click('.option.primary')
   const next=await state()
   assert.equal(next.days,1)
   assert.equal(next.business.shops.food.trade.reports[0].orders,2)
   await load(next,123,240);await interact()
   await page.locator('.sh-copy').filter({hasText:'如约交付'}).waitFor()
   await shot('reservation')
   await button('ledger')
   await shot('report')
   await page.keyboard.press('Escape')
   await button('catalog')
   await page.locator('[data-action=inspect-1]').focus()
   await page.keyboard.press('Enter')
   await page.keyboard.press('Tab')
   assert.equal(await page.evaluate(()=>document.activeElement.dataset.action),'pick-1')
   await page.keyboard.press('Escape')
   assert.ok(await page.locator('#shopfront canvas').isVisible())
   await button('exit')
   console.log('横屏选菜、定制预订、备料控火、两桌交付与清台、预约回访和账本通过')
 }
 await page.close()
}
try{
 await run(false);await run(true)
 assert.deepEqual(errors,[])
}catch(e){
 const page=browser.contexts().at(-1)?.pages().at(-1)
 if(page){
   console.log((await page.innerText('body')).slice(-710))
   await page.screenshot({path:'qa/'+prefix+'-error.jpg'})
 }
 throw e
}finally{await browser.close()}
