// 默认分别用标准包和手机包。MOBILE=1 单跑触屏，PHONE_FILE=1 强制用手机包。
// 只读取游戏自己写入的存档，不注入进度。两条线都刻意留下白梨的碗和未读的旧手机。
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {current,aim,homecoming,finishTalk} from './first-walk.mjs'
import {weekMarkers} from '../week-state.mjs'

const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe',
 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(p=>p&&existsSync(p))
const marker=(s,id)=>weekMarkers(s,s.walk.area,s.walk.room).find(m=>m.id==='week:'+id)
const browser=await chromium.launch({executablePath,headless:true})

async function run(mobile){
 const url=process.env.TEST_URL||pathToFileURL(resolve(mobile||process.env.PHONE_FILE?'dist/归乡·手机.html':'dist/归乡.html')).href
 const width=mobile?390:1366,height=mobile?844:768
 const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile})
 page.setDefaultTimeout(8500)
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 const press=target=>mobile?target.tap():target.click()
 const cmd=k=>press(page.locator('[data-cmd="'+k+'"]:visible').first())
 const opt=k=>press(page.locator('.option:visible').filter({hasText:k}).first())
 const key=()=>mobile?page.locator('.touch-action').tap():page.keyboard.press('e')
 const state=()=>current(page)
 const talk=async(answer=1)=>{
  if(!mobile)return finishTalk(page,answer)
  const card=page.locator('.storyCard')
  await card.waitFor()
  for(let i=0;i<6&&await card.count();i++){
   const cmd=await card.locator('[data-tale="0"]').count()?answer-1:'fast'
   await card.locator('[data-tale="'+cmd+'"]').tap()
  }
  assert.equal(await card.count(),0)
 }
 const pic=async k=>{
  await page.waitForTimeout(300)
  await page.screenshot({path:'qa/week-'+k+'-'+width+'.jpg',quality:90})
 }
 const room=async(x,y,hot)=>{
  const {walk:p}=await state()
  assert.equal(p.room,'home')
  const z=Math.min(1.52,Math.max(.8,Math.min(width/715,height/660),mobile?Math.min(1.12,height/810):.8))
  const cam=(size,length,anchor)=>length/z>size?(size-length/z)/2:Math.min(size-length/z,Math.max(0,anchor-length/z/2))
  const u=(x-cam(800,width,p.x))*z,v=(y-cam(544,height,p.y))*z
  assert.ok(u>0&&u<width&&v>0&&v<height,JSON.stringify({p,u,v,x,y}))
  if(mobile)await page.touchscreen.tap(u,v)
  else await page.mouse.click(u,v)
  await page.locator('#hot').filter({hasText:hot}).waitFor()
  await page.waitForTimeout(950)
  await key()
 }
 const sleep=async(day,photo)=>{
  assert.equal((await state()).days,day-2)
  await cmd('sleep')
  if(photo){
   await page.locator('.weekStub:visible').first().waitFor()
   await pic('night')
  }
  await opt('睡到明天')
  assert.equal((await state()).days,day-1)
 }
 try{
  if(url.startsWith('file:'))await page.context().setOffline(true)
  await page.goto(url)
  await cmd('new');await opt('回到老宅')
  if(mobile){
   await talk()
   for(const x of [748,883,1010,1140,1276])await aim(page,x,493)
   await aim(page,1384,696,'去老宅巷');await key()
   await aim(page,369,829)
   await aim(page,484,811,null,true)
   await talk()
   await aim(page,560,698,'进老宅');await key()
   await talk()
  }else await homecoming(page,{skip:true})
  assert.equal((await state()).dialogue.photo,'skip')
  await room(310,327,'和白梨说说话')
  await talk(2)
  assert.equal((await state()).supper.meal,'alone')
  await sleep(2)
  await aim(page,559,742,'进老宅');await key()
  await room(396,193,'票根')
  await talk(2)
  const seat=await state()
  assert.equal(seat.supper.seat,'release')
  assert.equal(seat.supper.meal,'alone')
  assert.equal(seat.supper.alone,true)
  assert.equal(seat.town.chapters[0],undefined)
  assert.equal(seat.week,undefined)
  const ticket=page.locator('#guide [data-cmd=week]')
  const stub=page.locator('.weekStub[data-cmd=week]:visible')
  await press(ticket)
  const fold=page.locator('.weekFold')
  await fold.waitFor()
  const buttons=fold.locator('[data-week-trade]')
  assert.deepEqual(await buttons.evaluateAll(list=>list.map(b=>b.dataset.weekTrade).sort()),
   ['craft','flower','food','garden','inn'])
  if(mobile)assert.ok(await buttons.evaluateAll(list=>list.every(b=>b.offsetHeight>=44&&b.offsetWidth>=44)))
  assert.ok(await fold.evaluate(b=>b.scrollWidth<=b.clientWidth+1))
  await pic('ticket')
  if(!mobile){
   await press(fold.locator('[data-week-later]'))
   await ticket.waitFor({state:'hidden'})
   assert.deepEqual((await state()).weekTicket,{pick:'',deferDay:1})
   await cmd('journal');await press(stub)
  }
  await press(fold.locator('[data-week-trade=flower]'))
  await fold.waitFor({state:'hidden'})
  const picked=await state()
  assert.equal(picked.weekTicket.pick,'flower')
  assert.equal(picked.week,undefined)
  assert.equal(picked.walk.room,'home')
  assert.equal(picked.journey.goal.id,'flower')
  await room(400,493,'出门')
  if(mobile)for(const x of [675,804,929,1032])await aim(page,x,884)
  else await aim(page,880,884)
  await aim(page,1107,891,'去早市');await key()
  assert.equal((await state()).walk.area,'market')
  if(mobile)for(const [x,y] of [[336,547],[460,547],[588,562]])await aim(page,x,y)
  await aim(page,721,698,'春信花铺');await key()
  const shop=page.locator('#shopfront')
  await press(shop.locator('[data-action=start]'))
  const canvas=shop.locator('canvas')
  await canvas.scrollIntoViewIfNeeded()
  const before=await state()
  const box=await canvas.boundingBox()
  const X=x=>box.x+box.width*x/720,Y=box.y+box.height*177/360
  if(mobile){
   const cdp=await page.context().newCDPSession(page)
   const touch=(type,x)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x:X(x),y:Y}]:[]})
   await touch('touchStart',190)
   for(const x of [255,345,420,500])await touch('touchMove',x)
   await touch('touchEnd')
   await cdp.detach()
  }else{
   await page.mouse.move(X(190),Y);await page.mouse.down()
   await page.mouse.move(X(500),Y,{steps:8});await page.mouse.up()
  }
  const next=shop.locator('[data-action=week-help]')
  await next.waitFor()
  await pic('sample')
  const sample=await state()
  assert.equal(sample.business.trials.flower,true)
  assert.equal(sample.business.shops.flower,undefined)
  assert.deepEqual(sample.week,{trade:'flower',helpDay:-1,choice:-1,read:false})
  for(const k of ['minute','energy','money','bag'])assert.deepEqual(sample[k],before[k],k)
  await press(next)
  await shop.waitFor({state:'hidden'})
  const visit=async id=>{
   const m=marker(await state(),id)
   assert.ok(m,id)
   if(id==='reply')await aim(page,612,823)
   await aim(page,m.x,m.y,m.label)
   await key()
   await page.locator('.storyCard').waitFor()
   await pic(id)
  }
  assert.equal((await state()).journey.goal.id,'week:help')
  await visit('help')
  await press(page.locator('[data-tale=fast]'))
  await page.locator('[data-tale="1"]').waitFor()
  await pic('choice')
  const choice=mobile?1:0
  assert.match(await page.locator('[data-tale="'+choice+'"]').innerText(),mobile?/花手环/:/胸花/)
  await talk(choice+1)
  const helped=await state()
  assert.equal(helped.week.helpDay,1)
  assert.equal(helped.week.choice,choice)
  assert.equal(helped.week.read,false)
  await page.reload();await cmd('continue')
  await page.locator('.game:not(.blocked)').waitFor()
  assert.deepEqual((await state()).week,helped.week)
  await cmd('journal');await stub.waitFor()
  assert.equal(await stub.locator('.weekPunch .ink').count(),3)
  await pic('journal');await cmd('close')
  await sleep(3,true)
  await talk()
  const early=await state()
  assert.equal(early.thread.reply,'voice')
  assert.equal(early.walk.area,'home')
  assert.equal(marker(early,'reply'),undefined)
  assert.equal(early.week.read,false)
  assert.doesNotMatch(await page.locator('#guide').innerText(),/拆开回信|捎来了回信/)
  await sleep(4)
  await page.locator('#guide').filter({hasText:'林小桥'}).waitFor()
  await visit('reply')
  await press(page.locator('[data-tale=next]'))
  assert.match(await page.locator('.storyText').innerText(),mobile?/钱包/:/挤歪/)
  await pic('photo')
  await talk()
  const read=await state()
  assert.deepEqual(read.week,{...helped.week,read:true})
  assert.equal(marker(read,'reply'),undefined)
  await cmd('journal');await press(stub)
  const letter=fold.locator('.weekLetter')
  await letter.waitFor()
  assert.equal(await fold.locator('.weekPunch .ink').count(),4)
  const message=await letter.innerText()
  assert.match(message,mobile?/钱包/:/挤歪/)
  assert.match(await fold.innerText(),/195\s*元/)
  await fold.locator('.weekEnd [data-week-trade=flower]').waitFor()
  await pic('memory');await cmd('close')
  for(const day of [5,6,7])await sleep(day)
  await page.locator('.storyCard').waitFor()
  await press(page.locator('[data-tale=fast]'))
  await page.locator('[data-tale="1"]').waitFor()
  await pic('decision')
  await talk(choice+1)
  const decision=mobile?'decline':'cover'
  assert.equal((await state()).thread.trial,decision)
  await sleep(8)
  const last=await state()
  assert.equal(last.thread.away,7)
  assert.equal(last.thread.trial,decision)
  assert.deepEqual(last.week,read.week)
  await page.locator('#guide').filter({hasText:mobile?'未投递':'早市'}).waitFor()
  await pic('day8')
  await cmd('journal');await press(stub)
  assert.equal(await letter.innerText(),message)
  assert.deepEqual(errors,[])
  console.log(width+' 新档独处、回票、花铺试工、帮忙、存取档、两晚回信、第七天决定和次晨通过',last.week,decision)
 }catch(e){
  await pic('error')
  console.error((await page.innerText('body')).slice(0,500),(await state())?.walk)
  throw e
 }finally{await page.close()}
}
try{for(const mobile of process.env.MOBILE?[true]:process.env.DESKTOP?[false]:[false,true])await run(mobile)}
finally{await browser.close()}
