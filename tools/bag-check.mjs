// 真实开档或预置一份可导入的游戏档案。进入游戏后只用触屏、鼠标和键盘操作。
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {create} from '../engine.mjs'
import {dialogueState} from '../dialogue.mjs'
import {initJourney} from '../lanes.mjs'
import {goods} from '../business-data.mjs'
import {itemActions} from '../business.mjs'
import {crops} from '../gardening.mjs'
import {world} from '../world-data.mjs'
import {read,encode} from '../storage.mjs'
import {current,finishTalk} from './first-walk.mjs'

const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(p=>p&&existsSync(p))
const url=process.env.TEST_URL||pathToFileURL(resolve('dist/归乡.html')).href
const browser=await chromium.launch({headless:true,executablePath})
const allGoods=Object.keys(goods).sort()
const portrait={width:390,height:844},landscape={width:844,height:390}
const legacy='旧布签'

function save(kind){
 const packet=read(),s=create('小满')
 dialogueState(s,true)
 initJourney(s,false)
 s.home.bike=true
 s.walk={area:'home',room:'',x:560,y:810,dir:'up',ride:false}
 if(kind==='stock')s.bag=Object.fromEntries(allGoods.map(name=>[name,3]))
 if(kind==='kitchen'){
  s.walk={...s.walk,room:'home',x:355,y:423}
  s.bag={[legacy]:4,时蔬:2,山果:0,糯米糕:1}
  s.mood=world.maxMood
 }
 packet.slots[0]=s
 return encode(packet)
}

// 只对照结算前后可观察的库存和账目，金额取游戏当日实际报价。
function quote(s,name,index){
 return Number(itemActions(s,name)[index].desc.match(/收款 (\d+) 元/)[1])
}
function balances(s){
 return [s.bag,s.money,s.business.turnover,s.energy,s.mood,s.minute]
}

async function run(kind,mobile){
 const viewport=mobile?portrait:{width:1366,height:768}
 const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(6500)
 const bag=page.locator('#satchel')
 const button=(key,value)=>bag.locator('button[data-'+key+'="'+value+'"]')
 const good=name=>button('good',name)
 const use=name=>button('use',name)
 const tool=name=>button('tool',name)
 const names=key=>bag.locator('button[data-'+key+']:visible').evaluateAll((nodes,k)=>nodes.map(b=>b.dataset[k]),key)
 const inside=async()=>{await bag.waitFor();assert.ok(await page.locator('.game.blocked').count())}
 const outside=async()=>{await bag.waitFor({state:'hidden'});await page.locator('.game:not(.blocked)').waitFor()}
 const click=async el=>{
  if(mobile)await el.tap()
  else await el.click()
 }
 const open=async()=>{
  if(mobile)await click(page.locator('[data-cmd=bag]'))
  else await page.keyboard.press('i')
  await inside()
 }
 const close=async()=>{await click(button('cmd','close'));await outside()}
 const shot=async name=>{
  if(process.env.BAG_SHOTS==='1')await page.screenshot({path:'qa/bag-'+name+'.png',animations:'disabled'})
 }
 const packTop=async()=>{
  // 只比较开包动画结束后的同一排布签，避免把入场动画误判为选物时跳动。
  await bag.evaluate(el=>Promise.allSettled(el.getAnimations().map(a=>a.finished)))
  return (await bag.locator('.bagTabs').boundingBox()).y
 }
 const checkRows=async()=>{
  // 包内容可以滚动，未滚到的行也必须逐项检查。忽略旋转边框产生的亚像素误差。
  const overlap=await bag.locator('.bagObject').evaluateAll(buttons=>{
   const rows=buttons.map(b=>({
    name:b.dataset.good||b.dataset.seed,top:b.offsetTop,
    label:b.querySelector('b').getBoundingClientRect(),
    tile:b.querySelector('.bagDrawing').getBoundingClientRect()
   }))
   for(const a of rows)for(const b of rows){
    if(a.top>=b.top)continue
    const w=Math.min(a.label.right,b.tile.right)-Math.max(a.label.left,b.tile.left)
    const h=Math.min(a.label.bottom,b.tile.bottom)-Math.max(a.label.top,b.tile.top)
    if(w>1&&h>1)return [a.name,b.name,w,h]
   }
   return null
  })
  assert.equal(overlap,null,'相邻行名签与物品图重叠 '+JSON.stringify([page.viewportSize(),overlap]))
 }
 const rotate=async size=>{
  await page.setViewportSize(size)
  await page.waitForFunction(w=>innerWidth===w,size.width)
  await inside()
 }
 const readState=()=>current(page)
 const checkContents=async(name,num)=>{
  const el=good(name)
  const text=await el.innerText()
  assert.ok(text.includes(name),name+' 应标出名称')
  assert.ok(text.includes(String(num)),name+' 应标出数量 '+num)
 }
 const checkMoney=async(before,amount)=>{
  const after=await readState()
  assert.equal(after.money,before.money+amount,'收款与报价一致')
  assert.equal(after.business.turnover,before.business.turnover+amount,'只记一次营业额')
  return after
 }
 const confirm=page.locator('.option.primary').filter({hasText:'确定'})
 try{
  if(url.startsWith('file:'))await page.context().setOffline(true)
  await page.goto(url)
  if(kind==='fresh'){
   await click(page.locator('[data-cmd=new]'))
   await click(page.locator('.option').filter({hasText:'回到老宅'}))
   await finishTalk(page)
  }else{
   await page.evaluate(data=>localStorage.setItem('liuxi-v1',data),save(kind))
   await page.reload()
   await click(page.locator('[data-cmd=continue]'))
  }
  await outside()
  await open()
  const before=await readState()
  if(kind==='fresh'){
   assert.deepEqual(before.bag,world.opening.bag)
   assert.deepEqual((await names('good')).sort(),Object.keys(world.opening.bag).sort())
   for(const [name,n] of Object.entries(before.bag))await checkContents(name,n)
   assert.ok(!await tool('bike').isVisible(),'没取车时不能展示可用的钥匙')
   const top=await packTop()
   await click(good('时蔬'))
   if(mobile){
    const moved=await packTop()
    assert.ok(Math.abs(top-moved)<3,'竖屏选中前后包口应保持稳定 '+JSON.stringify({top,moved}))
   }
   assert.ok(await use('main').isDisabled(),'户外不能开灶')
   assert.match(await bag.innerText(),/下厨|灶台|厨房/)
   await shot(mobile?'fresh-portrait':'fresh-desktop')
   if(mobile){
    await click(good('糯米糕'))
    await rotate(landscape)
    await shot('fresh-landscape')
   }else{
    const cake=good('糯米糕')
    const count=await bag.locator('button').count()
    for(let i=0;i<=count&&!await cake.evaluate(b=>document.activeElement===b);i++)await page.keyboard.press('Tab')
    assert.ok(await cake.evaluate(b=>document.activeElement===b),'能用 Tab 聚焦物品')
    await page.keyboard.press('Enter')
   }
   assert.match(await bag.innerText(),new RegExp(goods.糯米糕.label),'选中糯米糕后保留对应物签')
   assert.deepEqual(balances(await readState()),balances(before),'选择或转屏不消费')
   await click(use('main'))
   await inside()
   const ate=await readState()
   assert.equal(ate.bag.糯米糕,undefined)
   assert.equal(ate.bag.时蔬,before.bag.时蔬)
   assert.equal(ate.mood,Math.min(before.mood+goods.糯米糕.mood,world.maxMood))
   assert.ok(!await good('糯米糕').isVisible())
   if(mobile)await rotate(portrait)
   await click(good('时蔬'))
   await click(use('sell'))
   const one=await checkMoney(ate,quote(ate,'时蔬',1))
   assert.equal(one.bag.时蔬,1)
   if(!await use('sell').isVisible())await click(good('时蔬'))
   await checkContents('时蔬',1)
   assert.ok(!await use('all').isVisible(),'只剩一份不再显示整组卖出')
   await click(use('sell'))
   const empty=await checkMoney(one,quote(one,'时蔬',1))
   assert.deepEqual(empty.bag,{})
   assert.deepEqual(await names('good'),[])
   await shot(mobile?'empty-portrait':'empty-desktop')
   await click(tool('seed'))
   assert.deepEqual((await names('seed')).sort(),Object.keys(crops).sort())
   await checkRows()
   await click(button('seed','茶叶'))
   await inside()
   assert.equal((await readState()).home.seed,'茶叶')
   assert.deepEqual(balances(await readState()),balances(empty),'空包换种免费')
   if(mobile)await close()
   else{await page.keyboard.press('Escape');await outside()}
   await page.reload()
   await click(page.locator('[data-cmd=continue]'))
   await outside()
   assert.equal((await readState()).home.seed,'茶叶')
   assert.deepEqual((await readState()).bag,{})
   console.log(mobile?'触屏':'键鼠','新档、物签、室外限制、吃糕、单卖、空包换种与读档')
  }
  if(kind==='stock'){
   const list=await names('good')
   assert.deepEqual([...list].sort(),allGoods)
   await shot('stock-portrait')
   await checkRows()
   const top=await packTop()
   const last=list.at(-1)
   await click(good(last))
   const moved=await packTop()
   assert.ok(Math.abs(top-moved)<3,'竖屏翻到最后一件时包口应保持稳定 '+JSON.stringify({top,moved}))
   assert.ok((await bag.innerText()).includes(goods[last].label),'袋尾物品可选')
   await rotate(landscape)
   assert.ok((await bag.innerText()).includes(goods[last].label),'转屏保留袋尾物签')
   await shot('stock-landscape')
   await checkRows()
   await rotate({width:568,height:320})
   await click(button('pocket','all'))
   await click(good(last))
   await shot('stock-compact')
   await checkRows()
   await rotate(portrait)
   const partition=[]
   let foodPocket
   for(const id of await names('pocket')){
    if(id==='all')continue
    await click(button('pocket',id))
    const members=await names('good')
    partition.push(...members)
    if(members.includes('时蔬'))foodPocket=id
   }
   assert.deepEqual(partition.sort(),allGoods,'每件商品都有且只有一个分袋')
   await click(button('pocket',foodPocket))
   const group=await names('good')
   await click(good('时蔬'))
   await click(use('all'))
   await confirm.waitFor()
   assert.ok((await page.locator('#layer').innerText()).includes(String(quote(before,'时蔬',2))),'确认框显示全组报价')
   await click(page.locator('.option').filter({hasText:'返回'}))
   await inside()
   assert.deepEqual(await names('good'),group,'取消回到原袋')
   assert.ok((await bag.innerText()).includes(goods.时蔬.label))
   assert.deepEqual(balances(await readState()),balances(before))
   await click(use('all'))
   await click(confirm)
   await inside()
   const sold=await checkMoney(before,quote(before,'时蔬',2))
   const expected={...before.bag}
   delete expected.时蔬
   assert.deepEqual(sold.bag,expected,'仅出售当前叠放的整组')
   assert.deepEqual(await names('good'),group.filter(n=>n!=='时蔬'))
   await click(button('pocket','all'))
   assert.deepEqual((await names('good')).sort(),Object.keys(expected).sort())
   for(const ride of [true,false]){
    await click(tool('bike'))
    await outside()
    assert.equal((await readState()).walk.ride,ride)
    if(ride)await open()
   }
   console.log(allGoods.length+' 种商品、分袋、转屏、整组售出与取消、车钥匙')
  }
  if(kind==='kitchen'){
   assert.ok(!await good('山果').isVisible(),'零份旧物品不占格')
   assert.ok(!await tool('bike').isVisible()||await tool('bike').isDisabled(),'室内不能骑车')
   await click(good(legacy))
   assert.ok((await bag.innerText()).includes(legacy))
   assert.ok(!await use('main').isVisible()||await use('main').isDisabled())
   await click(good('糯米糕'))
   await click(use('main'))
   await confirm.waitFor()
   await page.keyboard.press('Escape')
   await inside()
   assert.deepEqual(balances(await readState()),balances(before),'满状态取消不消耗')
   await click(good('时蔬'))
   await click(use('main'))
   await click(confirm)
   await click(page.locator('#lx-play .lx-exit'))
   await page.locator('#lx-play').waitFor({state:'hidden'})
   await inside()
   assert.deepEqual(balances(await readState()),balances(before),'取消下厨不消耗')
   await close()
   console.log('旧物、室内禁骑、满状态取消、取消料理返回')
  }
  assert.deepEqual(errors,[])
 }catch(error){
  await shot('error-'+kind+'-'+page.viewportSize().width)
  console.error(kind,viewport,(await page.locator('body').innerText()).slice(-460),errors)
  throw error
 }finally{await page.close()}
}

try{
 const checks={desktop:['fresh',false],mobile:['fresh',true],stock:['stock',true],kitchen:['kitchen',false]}
 if(process.env.BAG_CASE)await run(...checks[process.env.BAG_CASE])
 else for(const args of Object.values(checks))await run(...args)
}finally{await browser.close()}
