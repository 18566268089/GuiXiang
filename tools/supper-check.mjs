// 只读浏览器存档，不写坐标。新建人生，走过老宅，与前一天的自己见面。
import {chromium} from 'playwright-core'
import {existsSync,mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {homecoming,aim,current,finishTalk} from './first-walk.mjs'
import assert from 'node:assert/strict'
const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(p=>p&&existsSync(p))
const browser=await chromium.launch({executablePath,headless:true})
mkdirSync('qa',{recursive:true})
async function run(mobile){
 const width=mobile?390:1366,height=mobile?844:768
 const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile})
 const errors=[]
 page.setDefaultTimeout(7600)
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 const click=(x,y)=>mobile?page.touchscreen.tap(x,y):page.mouse.click(x,y)
 const cmd=k=>page.locator('[data-cmd="'+k+'"]:visible').first().click()
 const opt=k=>page.locator('.option:visible').filter({hasText:k}).first().click()
 const pic=async k=>{await page.waitForTimeout(320);await page.screenshot({path:'qa/v4-'+k+'-'+width+'.jpg',quality:90})}
 const key=async()=>mobile?page.locator('.touch-action').tap():page.keyboard.press('e')
 const room=async(x,y,text)=>{
  const {walk:p}=await current(page)
  const z=Math.min(1.52,Math.max(.8,Math.min(width/715,height/660),mobile?Math.min(1.12,height/810):.8))
  const cam=(size,length,anchor)=>length/z>size?(size-length/z)/2:Math.min(size-length/z,Math.max(0,anchor-length/z/2))
  const u=(x-cam(800,width,p.x))*z,v=(y-cam(544,height,p.y))*z
  assert.ok(u>0&&u<width&&v>0&&v<height,JSON.stringify({p,u,v,x,y}))
  await click(u,v)
  if(text)await page.locator('#hot').filter({hasText:text}).waitFor()
  if(!text)await page.waitForFunction(([x,y])=>{
   const data=JSON.parse(localStorage.getItem('liuxi-v1')),p=data.slots[data.active].walk
   return Math.hypot(x-p.x,y-p.y)<24
  },[x,y])
  await page.waitForTimeout(text?900:210)
 }
 const reload=async()=>{await page.reload();await cmd('continue');await page.locator('.game:not(.blocked)').waitFor()}
 const guide=async text=>page.locator('#guide').filter({hasText:text}).waitFor()
 const step=k=>page.locator('#supper-play[data-step="'+k+'"]').waitFor()
 const held=async()=>page.locator('#supper-play').waitFor({state:'detached'})
 try{
  await page.goto(process.env.TEST_URL||pathToFileURL(resolve('dist/归乡.html')).href)
  await cmd('new');await opt('回到老宅')
  await homecoming(page,{mobile,skip:mobile})
  await guide('白梨在家等我吃饭')
  if(!mobile){
   await aim(page,744,718,'收获');await key()
   await guide('进老宅找灶台');await pic('crop')
   await cmd('cancelGuide')
   assert.equal((await current(page)).journey.paused,true)
   await cmd('journal');await opt('继续指引')
   await aim(page,553,742,'进老宅');await key()
  }
  assert.equal((await current(page)).walk.room,'home')
  await pic('welcome')
  if(mobile)await room(510,288)
  await room(631,198,'放到案板')
  await key();await step('cut')
  const n=(await current(page)).bag.时蔬
  await page.locator('.supper-exit').click()
  assert.equal((await current(page)).bag.时蔬,n)
  await key();await step('cut')
  await pic('cut')
  const drag=async path=>{
   const b=await page.locator('#supper-play canvas').boundingBox()
   const points=path.map(([x,y])=>({x:b.x+b.width*x/760,y:b.y+b.height*y/400}))
   await page.mouse.move(points[0].x,points[0].y)
   await page.mouse.down()
   for(const {x,y} of points.slice(1))await page.mouse.move(x,y)
   await page.mouse.up()
  }
  if(mobile){for(let i=0;i<7;i++)await page.locator('.supper-do').tap()}
  else{
   for(const x of [257,351,452])await drag([[x,99],[x,175],[x,246]])
   await step('mix')
   await drag(Array.from({length:30},(_,i)=>[380+115*Math.cos(i*.26),198+115*Math.sin(i*.26)]))
   await step('plate')
   await drag([[218,209],[325,202],[439,192],[551,202]])
  }
  await held();await guide('白梨在等我坐下')
  assert.equal((await current(page)).bag.时蔬,n-1)
  await reload();await pic('carry')
  if(mobile)await room(476,290)
  await room(310,327,'端上桌');await key()
  await finishTalk(page,2)
  assert.equal((await current(page)).supper.confided,true)
  await pic('table')
  await room(282,202,'洗');await key();await step('wash')
  if(mobile){for(let i=0;i<4;i++)await page.locator('.supper-do').tap()}
  else for(const x of [241,519])await drag([[x-55,201],[x+55,201],[x-55,201],[x+55,201],[x-55,201]])
  await held();await guide('未投递');await pic('washed')
  await room(396,193,'未投递');await key();await finishTalk(page)
  assert.equal((await current(page)).town.chapters[0],0)
  await cmd('journal');await pic('journal');await cmd('close')
  await cmd('sleep');await pic('night');await opt('睡到明天')
  await guide('留座');await pic('morning')
  await aim(page,559,742,'进老宅');await key()
  await room(396,193,'票根');await key()
  await finishTalk(page,2)
  await reload()
  assert.equal((await current(page)).supper.seat,'release')
  assert.equal((await current(page)).supper.meal,'shared')
  assert.deepEqual(errors,[])
  console.log(width+' 新档实走通过，切拌、装盘、洗碗、未投递、睡前回看、次日回票、读档')
 }catch(e){
  await pic('error')
  console.error((await page.innerText('body')).slice(0,300),(await current(page))?.walk)
  throw e
 }finally{await page.close()}
}
try{for(const mobile of process.env.MOBILE?[true]:[false,true])await run(mobile)}
finally{await browser.close()}
