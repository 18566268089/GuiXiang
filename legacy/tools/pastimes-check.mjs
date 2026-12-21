import {crowd} from '../walk.mjs'
import {chromium} from 'playwright-core'
import {existsSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {create} from '../engine.mjs'
import {encode,read} from '../storage.mjs'
import {initJourney,lanes} from '../lanes.mjs'
import {dialogueState} from '../dialogue.mjs'
import {current,finishTalk,aim} from './first-walk.mjs'
import {seats} from '../terrain.mjs'
import {spots} from '../walk.mjs'
import {lifeMarkers} from '../chronicle.mjs'
import {gates} from '../wayfinder.mjs'
const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(p=>p&&existsSync(p))
const browser=await chromium.launch({headless:true,executablePath})
const url=process.env.TEST_URL||pathToFileURL(resolve('dist/归乡.html')).href
async function check(mobile){
 const width=mobile?360:1366,errors=[]
 const page=await browser.newPage({viewport:{width,height:mobile?812:800},isMobile:mobile,hasTouch:mobile})
 page.setDefaultTimeout(5200)
 page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 const click=async sel=>{const b=page.locator(sel).first();if(mobile)await b.tap();else await b.click()}
 const cmd=k=>click('[data-cmd="'+k+'"]:visible')
 const opt=k=>click('.option:visible:has-text("'+k+'")')
 const card=i=>click('[data-pastime="'+i+'"]')
 const pic=async k=>{await page.waitForTimeout(250);await page.screenshot({path:'qa/v3-'+k+'-'+width+'.jpg',quality:90})}
 const state=create('小满')
 dialogueState(state,true).auto=false;initJourney(state,false);state.journey.paused=false
 const start=async s=>{
  const data=read();data.slots[0]=s
  await page.goto(url)
  await page.evaluate(str=>localStorage.setItem('liuxi-v1',str),encode(data))
  await page.reload();await cmd('continue');await page.waitForSelector('#topbar .cash')
 }
 try{
  await start(state);await cmd('journal');await opt('未投递')
  const a=lanes.home
  const m=lifeMarkers(state,a,[...a.objects,...gates(state,a),...spots(state)]).find(o=>o.id==='chron:0')
  await pic('story');await aim(page,m.x,m.y,'未投递');await cmd('interact')
  await page.waitForSelector('.storyCard')
  await page.keyboard.press('f');await pic('letter')
  await page.keyboard.press('1')
  await page.reload();await cmd('continue');await finishTalk(page)
  assert.equal((await current(page)).town.chapters[0],0)
  await cmd('leisure');await pic('hobbies')
  await card(0);await pic('camera');await card('save')
  assert.equal((await current(page)).town.album.length,1)
  await cmd('leisure');await card(1)
  const rect=await page.locator('#mount canvas').boundingBox()
  await page.mouse.move(rect.x+40,rect.y+67);await page.mouse.down()
  await page.mouse.move(rect.x+140,rect.y+120,{steps:12});await page.mouse.up()
  await card('save')
  assert.equal((await current(page)).town.album.length,2)
  await cmd('leisure');await card(5);await pic('album');await cmd('back')
  await card(2);await opt('屋檐雨')
  for(const k of '1232121')await click('[data-key="'+k+'"]')
  await pic('music')
  assert.deepEqual((await current(page)).town.music,[0])
  await cmd('close');await cmd('leisure');await card(3)
  await click('[data-cell="40"]')
  assert.equal(await page.locator('#board .white').count(),1)
  await cmd('close');await cmd('leisure');await card(4);await opt('领养黄豆')
  await pic('puppy')
  assert.equal((await current(page)).town.pets.type,'dog')
  await cmd('leisure');await card(4);await opt('添一碗饭')
  await cmd('close')
  assert.equal((await current(page)).town.pets.fed,0)
  const seeded=await current(page)
  seeded.walk.room='home';seeded.bag.竹材=4
  const [x,y]=seats.home.find(v=>v[3]==='attic')
  Object.assign(seeded.walk,{x,y:y+31})
  await start(seeded);await cmd('interact');await opt('修起阁楼')
  await cmd('close');await cmd('interact');await pic('attic')
  assert.equal((await current(page)).walk.room,'attic')
  await page.reload();await cmd('continue');await page.waitForSelector('#topbar .cash')
  assert.equal((await current(page)).town.album.length,2)
  const town=create('柳青')
  dialogueState(town,true).auto=false;initJourney(town,false)
  Object.assign(town.walk,{area:'river'})
  town.place='river';town.town.river=3
  const river=lanes.river
  const mark=lifeMarkers(town,river,[...river.objects,...gates(town,river),...spots(town)]).find(o=>o.id==='life:levee')
  Object.assign(town.walk,{x:mark.x,y:mark.y})
  await start(town);await cmd('interact');await opt('加固木桥');await pic('bridge')
  const work=page.locator('.workbench canvas')
  if(mobile){
   for(let i=0;i<4;i++)await work.press('ArrowRight')
  }else{
   const rect=await work.boundingBox()
   for(const [x,y] of [[150,120],[311,126],[319,237],[548,237]]){
    await page.mouse.move(rect.x+x*rect.width/720,rect.y+y*rect.height/360,{steps:7})
    if(x===150)await page.mouse.down()
   }
   await page.mouse.up()
  }
  assert.equal((await current(page)).town.work.levee,1)
  town.social.byId.song.bond=25
  const a1=crowd(town).find(n=>n.id==='song')
  Object.assign(town.walk,{area:a1.place,x:a1.x,y:a1.y,room:a1.room})
  await start(town);await cmd('interact');await click('[data-tale="social"]')
  await opt('谈谈供货');await pic('supply');await opt('握手订下三批')
  assert.equal((await current(page)).town.supply.song.left,3)
  await cmd('close');await cmd('sleep');await opt('睡到明天')
  assert.equal((await current(page)).town.supply.song.left,2)
  assert.equal((await current(page)).bag.时蔬,4)
  assert.deepEqual(errors,[])
  console.log(width,'往事续读、取景、写生、琴谱、棋盘、领养喂食、修屋、重载、拼木桥、订货收货通过')
 }catch(e){console.log((await page.locator('body').innerText()).slice(-460));await pic('error');throw e}
 finally{await page.close()}
}
try{await check(false);await check(true)}finally{await browser.close()}
