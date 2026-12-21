// node legacy/tools/interaction-check.mjs 默认断网运行桌面离线包。TEST_URL 可指定开发服或手机包的 file: 地址。
// INTERACTION_SHOTS=1 保存画面。每处使用新的浏览器上下文，仅起点、物品和开放区域通过正式档案准备。
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {create} from '../engine.mjs'
import {dialogueState} from '../dialogue.mjs'
import {findFooting,initJourney,lanes,nearSite,openRoad,roomDistrict} from '../lanes.mjs'
import {seats} from '../terrain.mjs'
import {balance,goods,menus,outdoor} from '../business-data.mjs'
import {price} from '../shop-trade.mjs'
import {encode,read} from '../storage.mjs'
import {current} from './first-walk.mjs'

const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(p=>p&&existsSync(p))
const url=process.env.TEST_URL||pathToFileURL(resolve('dist/归乡.html')).href
const desktop={width:1366,height:768},portrait={width:390,height:844},landscape={width:844,height:390}
const inventory=Object.keys(goods)
const browser=await chromium.launch({headless:true,executablePath})

function start(room,type,bag){
 const data=read(),s=create('小满')
 dialogueState(s,true)
 initJourney(s,false)
 const area=room?roomDistrict[room]:type
 if(!openRoad(s,area))s.mode='free'
 if(room==='attic')s.town.works.attic=true
 if(bag)s.bag=bag
 const [x,y,,,label]=room?seats[room].find(r=>r[3]===type):[]
 const point=room?{x,y,label}:lanes[area].objects.find(o=>o.type===type)
 const pos=room?{x,y:y+31}:findFooting(lanes[area],point.x,point.y+18)
 s.place=nearSite(area)
 s.walk={area,room,ride:false,dir:'up',...pos}
 data.slots[0]=s
 return {raw:encode(data),label:point.label}
}

function balances(s){
 return [s.minute,s.energy,s.mood,s.money,s.bag,s.travel,s.business.turnover]
}

async function run(mobile){
 const viewport=mobile?portrait:desktop
 const errors=[]
 let page,field,execute
 const tap=el=>mobile?el.tap():el.click()
 const choice=name=>field.locator('.option[data-option]').filter({hasText:name})
 const command=name=>tap(field.locator('[data-cmd="'+name+'"]'))
 const text=async()=>(await field.innerText()).replace(/\s+/g,'')
 const unchanged=async(before,why)=>assert.deepEqual(balances(await current(page)),balances(before),why)
 const keyboard=async el=>{
  const count=await field.locator('button').count()
  for(let i=0;i<=count+1;i++){
   if(await el.evaluate(node=>node===document.activeElement))return page.keyboard.press('Enter')
   await page.keyboard.press('Tab')
  }
  assert.fail('Tab 无法到达 '+await el.innerText())
 }
 const check=async name=>{
  await field.waitFor()
  await page.locator('.game.blocked').waitFor()
  await field.evaluate(root=>Promise.allSettled(root.getAnimations().filter(a=>a.effect.getTiming().iterations!==Infinity).map(a=>a.finished)))
  const problems=await field.evaluate((root,touch)=>{
   const result=[]
   for(const el of new Set([document.documentElement,root,root.querySelector('#sheet')])){
    if(el&&el.scrollWidth>el.clientWidth+1)result.push([el.id||'页面','横向溢出',el.scrollWidth-el.clientWidth])
   }
   const buttons=root.querySelectorAll('.option[data-option],[data-execute],[data-cmd=back],[data-cmd=close]')
   for(const el of buttons){
    if(!el.getClientRects().length)continue
    const box=el.getBoundingClientRect()
    if(el.matches('[data-option]')){
     const art=el.querySelector('.fieldStill .fieldSprite,.fieldStill .bagDrawing')
     if(!art||!art.offsetWidth||!art.offsetHeight||getComputedStyle(art).backgroundImage==='none')result.push([el.innerText,'缺少实物图'])
    }
    if(box.left < -1||box.right>innerWidth+1)result.push([el.innerText,'超出屏幕',box.left,box.right])
    if(touch&&(el.offsetWidth<44||el.offsetHeight<44))result.push([el.innerText,'热区过小',el.offsetWidth,el.offsetHeight])
   }
   return result
  },mobile)
  if(process.env.INTERACTION_SHOTS==='1')await page.screenshot({path:'qa/encounter-'+page.viewportSize().width+'-'+name+'.png',animations:'disabled'})
  assert.deepEqual(problems,[],name+' '+page.viewportSize().width)
 }
 const rotate=async(size,name)=>{
  await page.setViewportSize(size)
  await page.waitForFunction(w=>innerWidth===w,size.width)
  await check(name)
 }
 const enter=async(room,type,bag)=>{
  if(page)await page.close()
  const {raw,label}=start(room,type,bag)
  page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile})
  page.on('pageerror',e=>errors.push([label,e.message]))
  page.on('response',r=>{
   if(r.request().resourceType()==='image'&&!r.ok())errors.push([label,r.status(),r.url().slice(0,160)])
  })
  page.setDefaultTimeout(7500)
  if(url.startsWith('file:'))await page.context().setOffline(true)
  await page.addInitScript(save=>{
   if(!localStorage.getItem('liuxi-v1'))localStorage.setItem('liuxi-v1',save)
  },raw)
  await page.goto(url)
  await tap(page.locator('[data-cmd=continue]'))
  await page.locator('.game:not(.blocked)').waitFor()
  await tap(page.locator(mobile?'.touch-action.enabled':'#hot .act').filter({hasText:label}))
  field=page.locator('#field')
  execute=field.locator('[data-execute]')
  await check(type==='visit'?room:type)
  return current(page)
 }
 const cancelPlay=async(before,state)=>{
  const game=page.locator('#lx-play')
  await tap(page.locator('#lx-play[data-state="'+state+'"] .lx-exit'))
  await game.waitFor({state:'detached'})
  await field.waitFor()
  await unchanged(before,'退出小游戏不扣时间、费用和材料')
 }
 try{
  const market=await enter('','market')
  await tap(choice('买菜和日用品'))
  const stall=page.locator('#market-stall')
  await tap(stall.locator('[data-stock=时蔬]'))
  await unchanged(market,'转入摊位和选货不收费')
  await tap(stall.locator('[data-buy]'))
  await tap(stall.locator('[data-cmd=back]'))
  await choice('买菜和日用品').waitFor()
  const bought=await current(page)
  assert.equal(bought.money,market.money-price(market,'时蔬'))
  assert.equal(bought.minute,market.minute+balance.marketTime)
  assert.deepEqual(bought.bag,{...market.bag,时蔬:(market.bag.时蔬||0)+1})
  const meal=outdoor.market.find(o=>o.label==='吃碗馄饨')
  await tap(choice(meal.label))
  assert.ok((await text()).includes(meal.cost+'元'),'显示馄饨价钱')
  await command('close')
  await unchanged(bought,'从摊位返回再看馄饨，关闭不额外收费')

  const kitchen=await enter('home','cook',{山果:3})
  await tap(choice('煮一锅鱼汤'))
  assert.ok(await execute.isDisabled(),'缺料时不能开工')
  assert.match(await text(),/缺.*鲜鱼.*莲藕/)
  await check('missing')
  if(mobile)await rotate({width:320,height:568},'missing')
  const wine=menus.cook.rows.find(o=>o.label==='调一壶青梅酒')
  await tap(choice(wine.label))
  if(mobile)await rotate(landscape,'recipe')
  const recipe=await text()
  for(const part of [wine.cost+'元',wine.time+'分','山果'+kitchen.bag.山果+'/'+wine.needs.山果])assert.ok(recipe.includes(part),'配方缺少 '+part)
  await unchanged(kitchen,'浏览配方与切换方向不扣料')
  await tap(execute)
  await cancelPlay(kitchen,'cut')
  await command('close')
  await page.reload()
  await unchanged(kitchen,'取消下厨后读档，材料仍在')

  const craft=await enter('workshop','craft',{竹材:3})
  const basket=menus.craft.rows.find(o=>o.label==='编一只竹篮')
  if(mobile)await tap(choice(basket.label))
  else await keyboard(choice(basket.label))
  await check('basket')
  if(mobile)await rotate({width:768,height:1024},'basket')
  await unchanged(craft,'编篮前先看用料')
  if(mobile)await tap(execute)
  else await keyboard(execute)
  const made=await current(page)
  assert.deepEqual(made.bag,{竹材:craft.bag.竹材-basket.needs.竹材,...basket.give})
  assert.equal(made.energy,craft.energy-basket.energy)
  assert.equal(made.minute,craft.minute+basket.time)
  assert.equal(made.money,craft.money)

  const furniture=await enter('home','decor')
  await tap(choice('青花盆栽'))
  assert.match(await text(),/放下后付款/)
  await tap(execute)
  await page.locator('.game:not(.blocked)').waitFor()
  await unchanged(furniture,'家具拿在手上，摆放前不付钱')
  if(!mobile)await page.keyboard.press('Escape')
  else await tap(page.locator('#guide .unpin[data-cmd=cancelGuide]'))
  await tap(page.locator(mobile?'.touch-action.enabled':'#hot .act').filter({hasText:'装点家里'}))
  await field.waitFor()
  await unchanged(furniture,'取消摆放没有扣费')

  const river=await enter('','river')
  await tap(choice('去钓鱼'))
  await choice('浅滩守一竿').waitFor()
  await check('tackle')
  if(mobile)await rotate({width:667,height:375},'tackle')
  await tap(choice('浅滩守一竿'))
  await cancelPlay(river,'cast')
  if(mobile)await command('back')
  else await page.keyboard.press('Escape')
  await choice('去钓鱼').waitFor()
  await unchanged(river,'鱼具返回河埠无消耗')

  const attic=await enter('attic','visit',Object.fromEntries(inventory.map(k=>[k,2])))
  const items=field.locator('.option[data-option]')
  assert.equal(await items.count(),inventory.length,'阁楼能查看全部物品')
  const last=inventory.at(-1)
  await tap(field.getByRole('button',{name:'留下'+last,exact:true}))
  if(mobile)await rotate(landscape,'attic-last')
  await unchanged(attic,'选到末件不自动存入')
  await tap(execute)
  const stored=await current(page)
  assert.equal(stored.travel.box.item,last)
  assert.deepEqual(stored.bag,{...attic.bag,[last]:attic.bag[last]-1})
  await check('attic-done')
  assert.equal(await items.count(),0,'今日已保存物品，空场景仍可离开')
  await command('close')
  await page.locator('.game:not(.blocked)').waitFor()

  const kiln=await enter('pottery','visit',{陶土:3})
  await tap(choice('拉一只直口杯'))
  await unchanged(kiln,'查看窑房工序不扣材料')
  await tap(execute)
  await choice('取回陶茶盏').waitFor()
  await check('kiln-pending')
  assert.match(await text(),/明天再来取/)
  assert.ok(await choice('取回陶茶盏').isDisabled(),'刚送入窑不能提前取货')
  const fired=await current(page)
  assert.equal(fired.travel.records.pottery.batch,'直口')
  assert.equal(fired.bag.陶茶盏,undefined)

  const woods=await enter('','woods')
  await tap(choice('捡竹材'))
  await command('close')
  await unchanged(woods,'取消采集不耗时')
  if(mobile)await page.setViewportSize({width:320,height:568})
  for(const key of ['journal','business','social','news','leisure']){
   await tap(page.locator('#hud [data-cmd="'+key+'"]').first())
   const book=page.locator('#layer .scrapbook')
   await book.waitFor()
   assert.ok(await book.locator('.memoryPic').count()>0,key+' 应有手绘入口')
   assert.deepEqual(await book.evaluate(root=>[root,root.querySelector('#sheet'),...root.querySelectorAll('.items .option')].filter(el=>
    el.scrollWidth>el.clientWidth+2||el.matches('button')&&(el.offsetHeight<44||el.offsetWidth<44)
   ).map(el=>el.className)),[],key+' 纸页和触控热区')
   if(process.env.INTERACTION_SHOTS==='1')await page.screenshot({path:'qa/encounter-'+page.viewportSize().width+'-'+key+'.png',animations:'disabled'})
   if(key==='news'){
    await tap(book.locator('.option').filter({hasText:'今日行情'}))
    await page.locator('.noticeboard').waitFor()
    await tap(book.locator('[data-cmd=back]'))
    await page.locator('.newsSheet').waitFor()
   }
   await tap(book.locator('[data-cmd=close]'))
  }
  await unchanged(woods,'翻看纸页不消耗时间和物品')
  assert.deepEqual(errors,[])
  console.log(viewport.width,'早市往返、灶台缺料和取消、木工结算、家具取消、鱼具返回、阁楼满包、陶坊待取、竹林取消和五类纸页')
 }finally{await page?.close()}
}
try{await run(false);await run(true)}finally{await browser.close()}
