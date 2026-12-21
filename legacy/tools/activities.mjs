import {finishTalk} from './first-walk.mjs'
import {initJourney} from '../lanes.mjs'
import {dialogueState} from '../dialogue.mjs'
// 用独立浏览器环境和正式存档格式定位起点。所有活动和读档都经游戏控件执行。
import {chromium} from 'playwright-core'
import {existsSync,mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {create} from '../engine.mjs'
import {encode,read} from '../storage.mjs'
import {crowd} from '../walk.mjs'
const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(s=>s&&existsSync(s))
const browser=await chromium.launch({headless:true,executablePath})
const url=process.env.TEST_URL||pathToFileURL(resolve('dist/归乡.html')).href
const errors=[]
mkdirSync('qa',{recursive:true})
const page=await browser.newPage({viewport:{width:1366,height:768}})
page.setDefaultTimeout(3900)
page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('liuxi-v1')).slots[0])
const option=name=>page.locator('.option:visible').filter({hasText:name}).first().click()
const interact=async()=>{await page.keyboard.press('e');await page.waitForTimeout(160)}
const resume=async()=>{
 await page.reload()
 await page.locator('[data-cmd="continue"]:visible').click()
 await page.locator('.game:not(.blocked)').waitFor()
 await page.waitForTimeout(350)
}
async function start(place,room,x,y,person='') {
 const s=create('小河')
 s.place=place
 dialogueState(s,true);initJourney(s,false)
 s.walk={area:place,x,y,dir:'up',room,ride:false}
 if(person){
  const who=crowd(s).find(r=>r.id===person&&r.place===place&&r.room===room)
  assert.ok(who,person+' 应在'+place)
  s.walk.x=who.x
  s.walk.y=who.y+15
 }
 const data=read()
 data.slots[0]=s
 await page.goto(url)
 await page.evaluate(val=>localStorage.setItem('liuxi-v1',val),encode(data))
 await resume()
}
async function game(kind){
 const root=page.locator('#lx-play')
 await root.waitFor()
 await page.screenshot({path:'qa/book-'+kind+'-start.jpg'})
 const captured=new Set()
 const hold=()=>page.keyboard.down('Space')
 const release=()=>page.keyboard.up('Space')
 if(kind==='fish'){
  await hold()
  await page.waitForTimeout(850)
  await release()
 }
 let down=false
 for(let i=0;i<230;i++){
  const [mode,v]=await root.evaluate(el=>[el.dataset.state,parseFloat(el.querySelector('.lx-pin').style.left)])
  if((mode==='reel'||mode==='heat'||mode==='win')&&!captured.has(mode)){
    captured.add(mode)
    await page.screenshot({path:'qa/book-'+kind+'-'+mode+'.jpg'})
  }
  if(mode==='win')break
  if(mode==='miss')throw new Error('错过操作时间')
  if(mode==='cut'&&v>32&&v<67)await page.keyboard.press('Space')
  if(mode==='bite'||mode==='heat'||mode==='reel'){
    if(!down&&(mode==='bite'||v<43)){await hold();down=true}
    if(down&&v>58){await release();down=false}
  }
  await page.waitForTimeout(65)
 }
 if(down)await release()
 await root.waitFor({state:'detached'})
 await page.waitForTimeout(240)
}
try{
 await start('home','',744,727)
 for(const expected of ['raw','tilled','sown','wet']){
  await interact()
  assert.equal((await state()).home.plots[0].state,expected)
 }
 assert.equal((await state()).bag.时蔬,4)
 await resume()
 assert.equal((await state()).home.plots[0].state,'wet')
 console.log('菜地收获、翻土、播种、浇水与读档通过')
 await start('river','',560,594,'qiao')
 await page.locator('#hot').filter({hasText:'和林小桥说话'}).waitFor()
 await interact()
 await finishTalk(page)
 assert.ok((await state()).social.byId.qiao.bond>0)
 await resume()
 assert.ok((await state()).social.byId.qiao.bond>0)
 console.log('河边遇见林小桥、聊天和关系存档通过')
 await start('river','',838,501)
 await interact()
 await option('去钓鱼')
 await option('浅滩守一竿')
 await game('fish')
 assert.equal((await state()).bag.鲜鱼,1)
 console.log('河岸抛竿、咬钩、收线、鲜鱼入袋通过')
 await start('street','street',123,240)
 await interact()
 const shopButton=key=>page.locator('#shopfront [data-action="'+key+'"]').first().click()
 const drag=async(from,to)=>{
  const r=await page.locator('#shopfront canvas').boundingBox()
  await page.mouse.move(r.x+r.width*from/720,r.y+r.height*177/360)
  await page.mouse.down()
  await page.mouse.move(r.x+r.width*to/720,r.y+r.height*177/360,{steps:8})
  await page.mouse.up()
 }
 await shopButton('buy');await shopButton('yes')
 const before=await state()
 assert.equal(before.money,440)
 await shopButton('start')
 await page.screenshot({path:'qa/food-basket.jpg'})
 await drag(125,350)
 await shopButton('undo')
 await drag(125,350)
 await shopButton('exit')
 await resume()
 assert.equal((await state()).bag.时蔬,2)
 await interact()
 if(await page.locator('#shopfront [data-action=start]').count())await shopButton('start')
 await drag(350,586)
 await page.locator('[data-action="fire"]').waitFor()
 await page.waitForTimeout(850)
 await page.screenshot({path:'qa/food-yan.jpg'})
 await shopButton('fire')
 await game('cook')
 const carry=await state()
 assert.equal(carry.home.service.step,'carry')
 assert.equal(carry.money,before.money)
 assert.equal(carry.bag.时蔬,1)
 await resume()
 assert.equal((await state()).home.service.step,'carry')
 await page.screenshot({path:'qa/serving.jpg'})
 await page.keyboard.down('s')
 await page.waitForTimeout(1100)
 await page.keyboard.up('s')
 await interact()
 assert.equal((await state()).business.shops.food.scene.yanMeal,'table')
 assert.equal((await state()).business.shops.food.scene.radio,true)
 const paid=await state()
 assert.equal(paid.home.service,undefined)
 assert.equal(paid.money,carry.money+carry.home.service.cash)
 assert.equal(paid.business.shops.food.received,carry.home.service.cash)
 await resume()
 assert.equal((await state()).money,paid.money)
 console.log('开张、装菜、撤回、重载、切菜、控火、端菜、周砚入座和再读档通过，收款',paid.money-before.money)
 assert.deepEqual(errors,[])
}catch(e){
 console.error((await page.innerText('body')).slice(0,700))
 await page.screenshot({path:'qa/activities-error.jpg'})
 throw e
}finally{await browser.close()}
