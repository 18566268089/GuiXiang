// 区域和工位的初始位置用普通五卷存档准备，不调用页面内任何游戏函数。
import {chromium} from 'playwright-core'
import {existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {create,sleep,resolve as answer} from '../engine.mjs'
import {read,encode} from '../storage.mjs'
import {dialogueState} from '../dialogue.mjs'
import {chapters,initJourney,lanes} from '../lanes.mjs'
import {current,finishTalk} from './first-walk.mjs'
const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(v=>v&&existsSync(v))
const browser=await chromium.launch({headless:true,executablePath})
const url=process.env.TEST_URL||pathToFileURL(resolve('dist/归乡.html')).href
const errors=[]
const reports=[]
async function run(mobile){
 const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1366,height:768},hasTouch:mobile,isMobile:mobile})
 const suffix=mobile?'-phone':''
 const screenshot=name=>page.screenshot({path:'qa/district-'+name+suffix+'.jpg',quality:89})
 page.setDefaultTimeout(4700)
 page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
 await page.goto(url)
 const press=async selector=>{
  const b=page.locator(selector).first()
  if(mobile)await b.tap()
  else await b.click()
 }
 const interact=()=>press(mobile?'.touch-action.enabled':'#hot .act')
 async function load(place,x,y,room='',stage=0){
  const s=create('茶茶','life',{},7)
  for(let i=0;i<12*stage;i++){sleep(s);while(s.event)answer(s,0)}
  s.place=place;dialogueState(s,true);initJourney(s,false)
  s.walk={x,y,room,dir:'up',ride:false,area:place}
  const packet=read();packet.slots[0]=s
  await page.goto(url)
  await page.evaluate(text=>localStorage.setItem('liuxi-v1',text),encode(packet))
  await page.reload()
  await press('[data-cmd="continue"]')
  await page.locator(mobile?'.touch-action.enabled':'#hot .act').waitFor()
  await page.waitForTimeout(250)
 }
 const b=cmd=>press('#shopfront [data-action="'+cmd+'"]')
 for(const [id,[place,min]] of Object.entries(chapters)){
  if(!min||mobile&&id!=='dye')continue
  const [x,y]=lanes[place].doors[id]
  await load(place,x,y+12,'',min-1)
  await interact()
  assert.equal((await current(page)).walk.area,place)
  await page.locator('#note.show').waitFor()
  await load(place,x,y+12,'',min)
  await interact()
  await page.waitForTimeout(650)
  const now=await current(page)
  assert.equal(now.walk.area,id)
  assert.ok(now.journey.visited.includes(id))
  await screenshot(id)
  await page.reload();await press('[data-cmd="continue"]')
  await page.waitForTimeout(700)
  assert.equal((await current(page)).walk.area,id)
  reports.push([id,suffix,'locked/unlocked'])
 }
 for(const [id,place,room,x,y,fx,fy,tx,ty] of [
  ['garden','farm','',864,626,359,132,359,242],
  ['craft','street','workshop',168,236,248,112,248,267],
  ['inn','tea','tea',132,247,355,188,160,188],
  ['flower','market','',721,722,155,218,503,218],
 ]){
  await load(place,x,y,room)
  const s=await current(page)
  await interact()
  const canvas=page.locator('#shopfront canvas')
  await canvas.waitFor()
  await screenshot(id)
  await b('start')
  await page.waitForTimeout(230)
  await screenshot(id+'-work')
  const rect=await canvas.boundingBox()
  assert.ok(rect.width>250&&rect.y>=0&&rect.y+rect.height<=page.viewportSize().height)
  const pt=i=>({x:rect.x+(fx+(tx-fx)*i/10)*rect.width/720,y:rect.y+(fy+(ty-fy)*i/10)*rect.height/360})
  if(mobile){
   const touch=await page.context().newCDPSession(page)
   const send=(type,j)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:j==null?[]:[pt(j)]})
   await send('touchStart',0)
   for(let j=1;j<=10;j++)await send('touchMove',j)
   await send('touchEnd')
  }else{
   await page.mouse.move(pt(0).x,pt(0).y)
   await page.mouse.down()
   await page.mouse.move(pt(10).x,pt(10).y,{steps:12})
   await page.mouse.up()
  }
  await page.locator('[data-action="start"]').waitFor()
  const after=await current(page)
  assert.equal(after.business.trials[id],true)
  assert.deepEqual(after.bag,s.bag)
  assert.equal(after.money,s.money)
  assert.ok(!after.business.shops[id])
  await b('exit')
  reports.push([id,suffix,'trial'])
 }
 await page.close()
}
try{
 await run(false)
 await run(true)
 assert.deepEqual(errors,[])
 console.log(reports)
}catch(e){
 const page=browser.contexts().at(-1).pages()[0]
 console.error(reports,(await page.innerText('body')).slice(-500))
 await page.screenshot({path:'qa/district-error.jpg'})
 throw e
}finally{await browser.close()}
