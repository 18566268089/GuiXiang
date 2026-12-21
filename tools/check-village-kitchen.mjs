// node tools/check-village-kitchen.mjs，指定 --dev 时用工作区源码做新版测试。
// 基准来自备份对应的 Web 4.4 离线文件。新旧存档隔离，测试只通过正式入口使用行囊、灶台和小游戏。
import assert from 'node:assert/strict'
import {existsSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {cookToTable} from './village-cook-input.mjs'
import {create} from '../engine.mjs'
import {dialogueState} from '../dialogue.mjs'
import {initJourney} from '../lanes.mjs'
import {seats} from '../terrain.mjs'
import {read,encode} from '../storage.mjs'
import {newGame,advance,act,doWork,sleep,restore,useItem} from '../village/state.mjs'
import {scenes} from '../village/geography.mjs'
import {materials,saveKey,crops} from '../village/data.mjs'

const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe',
 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(p=>p&&existsSync(p))
const browser=await chromium.launch({headless:true,executablePath})
const dev=process.argv.includes('--dev'),errors=[]
mkdirSync('qa',{recursive:true})
const bag='#satchel',field='#field',game='#lx-play'
const cook='[data-do=prepare]',exit='.lx-exit'
const ingredients=field+' .fieldNeeds'
const dimensions=touch=>touch?[[390,844],[320,568],[568,320],[667,375],[844,390]]:[[1366,768],[1024,720]]
const hit=(p,selector)=>p.locator(selector)[p.viewportSize().width<1000?'tap':'click']()
const shot=(p,step)=>p.screenshot({path:'qa/village-kitchen-'+(dev?'dev-':'')+step+'-'+p.viewportSize().width+'.jpg',quality:90,animations:'disabled'})
const status=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),saveKey)
const account=({day,phase,produce,energy,mood,lastMeal,cash,picked,seeds,crate,entries})=>({day,phase,produce,energy,mood,lastMeal,cash,picked,seeds,crate,entries})

function oldState(){
 const data=read(),s=create('小满')
 dialogueState(s,true);initJourney(s,false)
 const [x,y]=seats.home.find(o=>o[3]==='cook')
 s.walk={x,y:y+31,room:'home',area:'home',dir:'up',ride:false}
 s.bag={时蔬:2,鸡蛋:1,山果:3}
 data.slots[0]=s
 return encode(data)
}

function villageState(later,simmer){
 const s=newGame()
 function finish(){while(s.talk)advance(s,0)}
 function steps(...ids){for(const id of ids){act(s,id);finish()}}
 finish()
 steps('go-home','chief','go-hill',...materials,'go-home','go-room')
 doWork(s,'repair');finish()
 if(later){
   doWork(s,'cook');finish()
   steps('bed','go-home','go-farm','plot0','plot0','plot0','go-home','go-room')
   sleep(s)
   steps('go-home','go-farm','plot0','go-home','go-room')
   assert.equal(s.day,3);assert.ok(s.produce.菜心>0)
   if(simmer){
     steps('go-home','go-farm')
     assert.ok(useItem(s,'seed',simmer))
     steps('plot1','plot1')
     for(let i=0;i<crops[simmer].nights;i++){
       steps('plot1','go-home','go-room')
       sleep(s);finish()
       steps('go-home','go-farm')
     }
     steps('plot1','go-home','go-room')
     assert.equal(s.produce[simmer],crops[simmer].yield)
   }
 }
 const {x,y}=scenes.room.points.find(p=>p.id==='stove')
 s.pos={x,y}
 const json=JSON.stringify(s)
 assert.deepEqual(restore(json),s)
 return json
}

async function launch(touch,legacy,later=false,simmer=''){
 const [width,height]=dimensions(touch)[0]
 const p=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,offline:true})
 p.setDefaultTimeout(8500)
 p.on('pageerror',e=>errors.push(e.message))
 p.on('response',r=>{if(!r.ok())errors.push([r.url().slice(0,72),r.status()])})
 const name=legacy?touch?'归乡·手机':'归乡':touch?'归乡·新版手机':'归乡·新版'
 let url=pathToFileURL(resolve('dist/'+name+'.html')).href
 if(!legacy&&dev){
   url='http://localhost/village/index.html'
   await p.route('http://localhost/**',route=>{
     const file=new URL(route.request().url()).pathname.slice(1)
     if(!/^(?:(?:village\/)?[\w-]+\.(?:mjs|html|css|js)|art\/[\w-]+\.webp)$/.test(file))return route.abort()
     return route.fulfill({path:resolve(file),...(file.endsWith('.mjs')?{contentType:'text/javascript'}:{})})
   })
 }
 await p.addInitScript(([key,raw])=>{
  if(!localStorage.getItem(key))localStorage.setItem(key,raw)
 },legacy?['liuxi-v1',oldState()]:[saveKey,villageState(later,simmer)])
 await p.goto(url)
 await hit(p,legacy?'[data-cmd=continue]':'[data-do=continue]')
 await p.waitForSelector('#hud .dock')
 return p
}

async function settle(p,selector){
 await p.waitForSelector(selector)
 await p.locator(selector).evaluate(el=>Promise.allSettled(el.getAnimations().filter(a=>a.effect.getTiming().iterations!==Infinity).map(a=>a.finished)))
}

async function inspect(p,area,touch,baseline){
 const actual={}
 for(const [width,height] of dimensions(touch)){
  await p.setViewportSize({width,height})
  await p.waitForFunction(w=>innerWidth===w,width)
  await settle(p,area)
  const data=await p.locator(area).evaluate(async(root,touch)=>{
   const isBag=root.id==='satchel'
   const issues=[],get=sel=>root.querySelector(sel)
   const box=sel=>Math.round(get(sel).getBoundingClientRect().width)
   const style=sel=>getComputedStyle(get(sel))
   const artKey=isBag?'.rucksack':'.fieldView'
   const art=style(artKey).backgroundImage
   const panel=isBag?'.bagTag':'footer'
   for(const el of [root,get(panel),get(isBag?'.bagLining':'.fieldStage')]){
    if(el.scrollWidth>el.clientWidth+2)issues.push('横向溢出 '+el.className)
   }
   for(const el of root.querySelectorAll('button')){
     if(!el.offsetWidth)continue
     const r=el.getBoundingClientRect()
     if(r.left < -1||r.right>innerWidth+1)issues.push('按钮超出屏幕 '+el.innerText)
     if(touch&&(el.offsetHeight<44||el.offsetWidth<44))issues.push('触控区域过小 '+el.innerText)
     if(el.matches('[data-cmd=close],[data-execute],[data-pocket]')){
       const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)
       if(!el.contains(hit))issues.push('无法点击 '+el.outerHTML.slice(0,120))
     }
   }
   // 手机版另有压缩。比较解码后的缩略图，兼容两份离线包不同的 PNG 调色板和源码的 WebP。
   const img=new Image()
   img.src=art.slice(5,-2)
   await img.decode()
   const canvas=document.createElement('canvas')
   canvas.width=canvas.height=32
   const ctx=canvas.getContext('2d')
   ctx.imageSmoothingQuality='high'
   ctx.drawImage(img,0,0,32,32)
   const resource=Array.from(ctx.getImageData(0,0,32,32).data)
   for(const el of root.querySelectorAll('.bagObject,.fieldObject')){
     const image=el.querySelector('.bagDrawing,.fieldSprite')
     const painted=image?.tagName==='CANVAS'
       ? image.getContext('2d').getImageData(0,0,image.width,image.height).data.some((v,i)=>i%4===3&&v)
       : image&&(image.tagName==='svg'||getComputedStyle(image).backgroundImage!=='none')
     if(!image?.getBoundingClientRect().height||!painted)issues.push('缺物件图 '+el.innerText)
   }
   const titles=[...root.querySelectorAll('[data-pocket]')].map(n=>[n.dataset.pocket,n.textContent.trim(),getComputedStyle(n).backgroundColor])
   const signature={titles,width:box(isBag?'.rucksack':'header'),columns:style(isBag?'.bagTabs':'.fieldStats').display,
     size:style(artKey).backgroundSize,position:style(artKey).backgroundPosition,
     resource,bar:style(isBag?'.bagTabs':'header').backgroundImage}
   return {signature,issues}
  },touch)
  actual[width]=data.signature
  if(baseline){
   const key=area+' '+width
   assert.deepEqual(data.issues,[],key)
   const {width:w,resource,...appearance}=data.signature
   const {width:oldW,resource:oldResource,...oldAppearance}=baseline[width]
   assert.deepEqual(appearance,oldAppearance,key+' 旧版横幅、图签和主图定位')
   assert.ok(Math.abs(w-oldW)<=5,key+' 主体宽度 '+w+'，旧版 '+oldW)
   const diff=resource.reduce((sum,v,i)=>sum+Math.abs(oldResource[i]-v),0)/resource.length
   assert.ok(diff<4,key+' 主图平均色差 '+diff)
  }
  await shot(p,(baseline?'new':'legacy')+(area===bag?'-pack':'-stove'))
 }
 const [width,height]=dimensions(touch)[0]
 await p.setViewportSize({width,height})
 return actual
}

async function reference(touch){
 const p=await launch(touch,true)
 try{
   await hit(p,'[data-cmd=bag]')
   await hit(p,bag+' [data-good=鸡蛋]')
   const pack=await inspect(p,bag,touch)
   await hit(p,bag+' [data-cmd=close]')
   await hit(p,touch?'.touch-action.enabled':'#hot .act')
   await settle(p,field)
   await hit(p,field+' .fieldObject:first-child')
   const stove=await inspect(p,field,touch)
   await hit(p,field+' [data-execute]')
   await settle(p,game+'[data-state=cut]')
   const mini=await p.locator('.lx-card').boundingBox()
   await shot(p,'legacy-cut')
   return {pack,stove,mini}
 }finally{await p.close()}
}

async function simmerMeal(touch){
 const kind=touch?'南瓜':'萝卜'
 const p=await launch(touch,false,true,kind)
 try{
   const before=await status(p)
   if(touch)await hit(p,'.vc-play [data-vkey=action]')
   else await p.keyboard.press('e')
   await settle(p,field)
   await hit(p,field+' [data-recipe='+kind+']')
   await hit(p,field+' '+cook+'[data-key='+kind+']')
   await cookToTable(p,touch)
   assert.equal(await p.locator('#eat h2').innerText(),touch?'南瓜粥':'萝卜汤')
   await shot(p,'simmer')
   assert.deepEqual(account(await status(p)),account(before))
   if(touch){
     await hit(p,'#eat [data-do=close]')
     await settle(p,field)
     assert.ok(await p.locator(field+' '+cook+'[data-key='+kind+']').isEnabled())
     assert.deepEqual(account(await status(p)),account(before))
   }else{
     await p.keyboard.press('Enter')
     await p.locator('#eat').waitFor({state:'hidden'})
     const after=await status(p)
     assert.deepEqual(after.produce,{...before.produce,[kind]:before.produce[kind]-1})
   }
 }finally{await p.close()}
}

async function run(touch){
 const old=await reference(touch)
 for(const later of [false,true]){
   const p=await launch(touch,false,later)
   const click=sel=>hit(p,sel),press=k=>p.keyboard.press(k)
   const openPack=()=>touch?click('#hud [data-do=bag]'):press('i')
   const stove=()=>touch?click('.vc-play [data-vkey=action]'):press('e')
   const unchanged=async(message)=>assert.deepEqual(account(await status(p)),before,message)
   const before=account(await status(p))
   try{
     await openPack()
     await settle(p,bag)
     const item=bag+(later?' [data-good=菜心]':' [data-good=鸡蛋]')
     await click(item)
     assert.match(await p.locator('.bagPaper').innerText(),later?/菜心/:/鸡蛋/)
     if(!later)await inspect(p,bag,touch,old.pack)
     await click(bag+' [data-tool=seed]')
     if(later){
       const packets=await p.locator(bag+' [data-seed]').allTextContents()
       assert.equal(packets.length,3)
       await shot(p,'seed')
       await click(bag+' [data-seed=南瓜]')
       assert.equal((await status(p)).seed,'南瓜')
       if(!await p.locator(bag).isVisible())await openPack()
     }else{
       assert.equal(await p.locator(bag+' [data-seed]').count(),0)
       if(touch)await click(bag+' [data-tool=seed]')
       else await press('Escape')
     }
     await settle(p,bag)
     await click(bag+' [data-pocket=food]')
     await click(item)
     await unchanged('翻找物品、选种不应消耗材料')
     if(later)await click(bag+' [data-do=pack-cook]')
     else{
       await click(bag+' [data-cmd=close]')
       await stove()
     }
     await settle(p,field)
     const valid=later?'菜心':'egg'
     const selected=field+' '+cook+'[data-key="'+valid+'"]'
     await p.waitForSelector(selected)
     assert.equal(await p.locator(field+' .fieldObject').count(),later?3:4)
     assert.ok(await p.locator(selected).isEnabled())
     if(!later)await inspect(p,field,touch,old.stove)
     assert.match((await p.locator(ingredients).innerText()).replace(/\s/g,''),later?/菜心2\/1/:/鸡蛋1\/1/)
     const name=await p.locator(field+' [data-inspect][aria-pressed=true] .fieldTag').innerText()
     await p.locator(field+' .fieldObject').filter({hasText:'南瓜'})[touch?'tap':'click']()
     assert.ok(await p.locator(field+' [data-execute]').isDisabled())
     assert.match((await p.locator(ingredients).innerText()).replace(/\s/g,''),/南瓜0\/1/)
     await shot(p,later?'missing':'first-missing')
     await p.locator(field+' .fieldObject').filter({hasText:name.trim()})[touch?'tap':'click']()
     await click(selected)
     await settle(p,game+'[data-state=cut]')
     const card=await p.locator('.lx-card').boundingBox()
     assert.ok(Math.abs(old.mini.width-card.width)<2&&Math.abs(old.mini.height-card.height)<4,'原版切配面板大小')
     await shot(p,later?'harvest-cut':'new-cut')
     if(touch)await click(game+' '+exit)
     else await press('Escape')
     await p.waitForSelector(selected)
     await unchanged('退出下厨不扣库存和精力')
     await click(field+' [data-cmd=close]')
     if(later){
       await p.waitForSelector(item+'[aria-pressed=true]')
       await click(bag+' [data-cmd=close]')
     }
     await p.reload()
     await click('[data-do=continue]')
     await p.waitForSelector('#hud .dock')
     await unchanged('退出后读档应保留原有库存')
     await stove()
     await settle(p,field)
     if(!await p.locator(selected).isVisible())await p.locator(field+' .fieldObject').filter({hasText:name.trim()})[touch?'tap':'click']()
     if(touch)await click(selected)
     else await press('e')
     await cookToTable(p,touch)
     await unchanged('盛好饭还没吃时不结算')
     await shot(p,later?'eat':'first-eat')
     if(touch)await click('#eat [data-do=eat]')
     else await press('e')
     await p.locator('#eat').waitFor({state:'hidden'})
     const after=await status(p)
     assert.equal(after.lastMeal,after.day)
     assert.equal(after.cash,before.cash)
     if(later){
       assert.equal(after.produce.菜心,before.produce.菜心-1)
       assert.equal(after.phase,'free')
       await stove()
       await settle(p,field)
       await click(field+' [data-recipe=菜心]')
       assert.ok(await p.locator(selected).isDisabled())
       assert.match(await p.locator(field+' footer').innerText(),/吃饱/)
       assert.equal((await status(p)).produce.菜心,after.produce.菜心)
     }else{
       assert.equal(after.talk,'night')
       assert.equal(after.phase,'sleep')
     }
     await p.reload();await click('[data-do=continue]')
     assert.deepEqual(account(await status(p)),account(after),'吃完后读档仍只结算一次')
   }catch(e){
     await shot(p,'error')
     console.error(touch?'手机':'电脑',later?'第三天':'首晚',(await p.locator('body').innerText()).slice(0,280),errors)
     throw e
   }finally{await p.close()}
 }
 await simmerMeal(touch)
}

try{
 const results=await Promise.allSettled([run(false),run(true)])
 const failed=results.filter(r=>r.status==='rejected')
 if(failed.length)throw new AggregateError(failed.map(r=>r.reason),'行囊与灶台检查未通过')
 assert.deepEqual(errors,[])
 console.log('新旧行囊和灶台七个视口对照、首晚与收菜后的下厨、缺料、取消、吃饭、存读档通过。')
}finally{await browser.close()}
