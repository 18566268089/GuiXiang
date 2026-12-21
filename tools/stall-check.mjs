// 档案只用来放置起点。之后走到摊位或菜畦，用实际按钮完成操作。
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {create} from '../engine.mjs'
import {dialogueState} from '../dialogue.mjs'
import {initJourney,lanes} from '../lanes.mjs'
import {goods,balance} from '../business-data.mjs'
import {price} from '../shop-trade.mjs'
import {read,encode} from '../storage.mjs'
import {aim,current} from './first-walk.mjs'

const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(p=>p&&existsSync(p))
const url=process.env.TEST_URL||pathToFileURL(resolve('dist/归乡.html')).href
const browser=await chromium.launch({headless:true,executablePath})
async function run(mobile){
 const viewport=mobile?{width:390,height:844}:{width:1366,height:768}
 const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(6500)
 const click=el=>mobile?el.tap():el.click()
 const go=async(area,type)=>{
  const point=lanes[area].objects.find(o=>o.type===type)
  const data=read(),s=create('小满')
  dialogueState(s,true);initJourney(s,false)
  s.place=area
  s.walk={area,room:'',ride:false,x:point.x,y:point.y+100,dir:'up'}
  data.slots[0]=s
  await page.goto(url)
  await page.evaluate(raw=>localStorage.setItem('liuxi-v1',raw),encode(data))
  await page.reload()
  await click(page.locator('[data-cmd=continue]'))
  await page.locator('.game:not(.blocked)').waitFor()
  await aim(page,point.x,point.y,point.label,true)
  await click(page.locator(mobile?'.touch-action.enabled':'#hot .act').filter({hasText:point.label}))
 }
 try{
  if(url.startsWith('file:'))await page.context().setOffline(true)
  await go('market','market')
  await click(page.locator('.option').filter({hasText:'买菜和日用品'}))
  const stall=page.locator('#market-stall')
  await stall.waitFor()
  assert.deepEqual(await stall.locator('[data-stock]').evaluateAll(rows=>rows.map(b=>b.dataset.stock).sort()),Object.keys(goods).sort())
  const before=await current(page)
  await click(stall.locator('[data-stock=时蔬]'))
  if(process.env.BAG_SHOTS==='1')await page.screenshot({path:'qa/stall-'+viewport.width+'.png',animations:'disabled'})
  const selected=await current(page)
  assert.deepEqual([selected.money,selected.bag,selected.minute],[before.money,before.bag,before.minute],'选商品不结算')
  await click(stall.locator('[data-buy]'))
  const bought=await current(page)
  assert.equal(bought.money,before.money-price(before,'时蔬'))
  assert.equal(bought.minute,before.minute+balance.marketTime)
  assert.deepEqual(bought.bag,{...before.bag,时蔬:before.bag.时蔬+1})
  await click(stall.locator('[data-cmd=back]'))
  await page.locator('.option').filter({hasText:'买菜和日用品'}).waitFor()
  await click(page.locator('#layer [data-cmd=close]'))
  await page.keyboard.press('i')
  const bag=page.locator('#satchel')
  const item=bag.locator('[data-good=时蔬]')
  assert.ok((await item.innerText()).includes('×'+bought.bag.时蔬))
  await click(bag.locator('[data-cmd=close]'))
  await go('home','seeds')
  await click(bag.locator('[data-seed=茶叶]'))
  assert.equal((await current(page)).home.seed,'茶叶')
  assert.deepEqual(errors,[])
  console.log(viewport.width,'早市选购、一次结算、返回、行囊核对与菜畦换种')
 }finally{await page.close()}
}
try{await run(false);await run(true)}finally{await browser.close()}
