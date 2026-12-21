// 离线包或 TEST_URL，两个独立浏览器上下文。只在进游戏前放置旧格式档案，之后全部使用输入事件。
// 设置 MOBILE_SHOTS=1 时在 qa/ 保存关键画面。
import {chromium} from 'playwright-core'
import {existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {create} from '../engine.mjs'
import {dialogueState} from '../dialogue.mjs'
import {initJourney,lanes} from '../lanes.mjs'
import {read,encode} from '../storage.mjs'
import {aim,current} from './first-walk.mjs'

const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(p=>p&&existsSync(p))
const url=process.env.TEST_URL||pathToFileURL(resolve('dist/归乡.html')).href
const browser=await chromium.launch({headless:true,executablePath})
const portrait={width:390,height:844},landscape={width:844,height:390}
const stick='#joystick',action='.touch-action',bike='.ride-action[data-cmd=ride]'
const hud={stick,action,bike}
const center=b=>({x:b.x+b.width/2,y:b.y+b.height/2})
const intersects=(a,b)=>a.x<b.x+b.width&&b.x<a.x+a.width&&a.y<b.y+b.height&&b.y<a.y+a.height

function packet(owned){
 const data=read(),s=create('小雨')
 dialogueState(s,true);initJourney(s,false)
 s.walk={x:560,y:owned?810:850,area:'home',room:'',dir:'up',ride:false}
 if(owned)s.home.bike=true
 s.journey.paused=false
 s.journey.goal={kind:'place',area:'market',id:'market',label:'早市'}
 data.slots[0]=s
 delete data.settings.controls
 return encode(data)
}

async function run(owned){
 const page=await browser.newPage({viewport:portrait,isMobile:true,hasTouch:true})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(7000)
 const client=await page.context().newCDPSession(page)
 const send=(event,...touchPoints)=>client.send('Input.dispatchTouchEvent',{type:'touch'+event,touchPoints})
 const tap=selector=>page.locator(selector).first().tap()
 const shot=async name=>{
  if(process.env.MOBILE_SHOTS==='1')await page.screenshot({path:'qa/mobile-'+name+'.png',animations:'disabled'})
 }
 const box=async selector=>{
  const b=await page.locator(selector).first().boundingBox()
  assert.ok(b,selector+' 应可见')
  return b
 }
 const point=async selector=>center(await box(selector))
 const centered=async()=>{
  const a=await point(stick),b=await point(stick+' i')
  assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<1,'摇杆应回中')
 }
 const position=async()=>(await current(page)).walk
 const prefs=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('liuxi-v1')).settings.controls)
 const frames=n=>page.evaluate(n=>new Promise(done=>{
  const frame=()=>--n<=0?done():requestAnimationFrame(frame)
  requestAnimationFrame(frame)
 }),n)
 const drag=async(start,end)=>{
  await send('Start',start)
  for(let i=1;i<=5;i++)await send('Move',{x:start.x+(end.x-start.x)*i/5,y:start.y+(end.y-start.y)*i/5})
  await send('End')
 }
 const open=async()=>{
  await tap('[data-cmd=settings]')
  await page.locator('.option').filter({hasText:'移动与按键'}).tap()
  await page.locator('[data-layout=edit]').waitFor()
 }
 const close=async()=>{
  await tap('#layer [data-cmd=close]')
  await page.locator('.game:not(.blocked)').waitFor()
  await frames(4)
 }
 const resume=async()=>{
  await page.reload()
  await tap('[data-cmd=continue]')
  await page.locator(bike).waitFor()
  await frames(4)
 }
 const rotate=async size=>{
  await page.setViewportSize(size)
  await page.waitForFunction(w=>innerWidth===w,size.width)
  await frames(6)
 }
 const checkPads=async(side='left')=>{
  const {width,height}=page.viewportSize(),blocks=[]
  for(const selector of ['.dock','#guide','.letters button','.calendar','.right-tools']){
   for(const el of await page.locator(selector).all()){
    const b=await el.boundingBox()
    if(b?.width&&b.height)blocks.push([selector,b])
   }
  }
  for(const selector of Object.values(hud)){
   const b=await box(selector),p=center(b)
   const where=width+'×'+height+' '+selector
   assert.ok(b.width>=44&&b.height>=44&&b.x>=0&&b.y>=0&&b.x+b.width<=width+1&&b.y+b.height<=height+1,where+' 尺寸和边界 '+JSON.stringify(b))
   if(selector===stick)assert.equal(p.x<width/2,side==='left',where+' 摇杆侧')
   for(const [name,other] of blocks)assert.ok(!intersects(b,other),where+' 与 '+name+' 重叠 '+JSON.stringify([b,other]))
   assert.ok(await page.evaluate(([p,selector])=>!!document.elementFromPoint(p.x,p.y)?.closest(selector),[p,selector]),where+' 中心无法触摸')
   blocks.push([selector,b])
  }
 }
 async function customize(orientation){
  await open()
  await shot(orientation+'-settings')
  for(const el of await page.locator('.mobile-menu [data-mode],.mobile-menu [data-stick],.mobile-menu [data-layout]').all()){
   const visible=await el.evaluate(b=>{
    const p=b.getBoundingClientRect()
    return [p.top+2,p.bottom-2].every(y=>b.contains(document.elementFromPoint(p.x+p.width/2,y)))
   })
   assert.ok(visible,orientation+' 应直接看到完整设置按键 '+await el.innerText())
  }
  await tap('[data-layout=edit]')
  await shot(orientation+'-editor')
  const expected={}
  for(const id of Object.keys(hud)){
   const selector='#layout-editor [data-pad='+id+']'
   const start=await point(selector),dx=start.x<page.viewportSize().width/2?36:-36
   await drag(start,{x:start.x+dx,y:start.y})
   await frames(3)
   const actual=await point(selector)
   assert.ok(Math.sign(dx)*(actual.x-start.x)>10,id+' 未随指移动 '+JSON.stringify({start,actual}))
   expected[id]=actual
  }
  // 连续拖动后立刻确认，避免浏览器抑制 click 导致第一次触摸失效。
  await tap('[data-edit=save]')
  await page.locator('#layout-editor').waitFor({state:'hidden'})
  await close()
  const data=(await prefs())[orientation]
  for(const [id,selector] of Object.entries(hud)){
   assert.ok(data.positions[id],id+' 自定义位置未保存')
   const p=await point(selector)
   assert.ok(Math.hypot(p.x-expected[id].x,p.y-expected[id].y)<3,id+' 探索位置与预览不符 '+JSON.stringify({p,expected:expected[id]}))
  }
  return data
 }
 try{
  await page.goto(url)
  await page.evaluate(raw=>localStorage.setItem('liuxi-v1',raw),packet(owned))
  await resume()
  await checkPads()
  if(!owned){
   assert.match(await page.locator(bike).innerText(),/找车/)
   await shot('find')
   await tap(bike)
   assert.ok(!(await current(page)).home.bike,'不能直接解锁自行车')
   await page.locator('#guide,#note').filter({hasText:/车/}).first().waitFor()
   const spot=lanes.home.objects.find(o=>o.type==='bike')
   await aim(page,spot.x,spot.y,null,true)
   await page.locator(action).filter({hasText:'骑车'}).waitFor()
   await tap(action)
   assert.ok((await current(page)).home.bike)
   assert.ok((await position()).ride)
   await frames(4)
   assert.doesNotMatch(await page.locator(action).innerText(),/骑车/,'骑行时不能同时提示骑车和下车')
   await shot('ride')
   await page.locator(bike).filter({hasText:'下车'}).tap()
   assert.equal((await position()).ride,false)
   const a={...await point(stick),id:1},b={...await point(bike),id:2}
   const pushed={...a,y:a.y+18}
   await send('Start',a)
   await send('Move',pushed)
   await send('Start',pushed,b)
   await send('End',b)
   await frames(4)
   const riding=await position()
   assert.ok(riding.ride,'第二指点击骑车应切换一次')
   await send('Move',{...a,x:a.x+34})
   await frames(8)
   await send('End')
   await frames(22)
   const after=await position()
   assert.ok(after.ride&&after.x>riding.x+3,'切换骑行时第一指仍能继续转向移动')
   await resume()
   assert.ok((await position()).ride)
   await page.locator(bike).filter({hasText:'下车'}).tap()
   assert.equal((await position()).ride,false)
   console.log('无操作偏好的旧档、找车、实地取车、双指骑行和下车、骑行读档')
   return
  }
  await tap(bike)
  await page.locator(action).filter({hasText:'进老宅'}).tap()
  assert.equal((await position()).room,'home')
  assert.equal((await position()).ride,false)
  assert.ok(await page.locator(bike).isDisabled(),'室内骑车键应禁用')
  await shot('inside')
  await page.locator(action).filter({hasText:'出门'}).tap()
  assert.equal((await position()).room,'')
  assert.ok(await page.locator(bike).isEnabled())
  const p=await point(stick),before=await position()
  await send('Start',{...p,y:p.y+24})
  await page.waitForTimeout(470)
  await send('End')
  await frames(22)
  assert.deepEqual(await position(),before,'固定摇杆偏心静按不应移动')
  await send('Start',p)
  await send('Move',{...p,x:p.x+16})
  await frames(10)
  await send('Cancel')
  await frames(22)
  const stopped=await position()
  assert.ok(stopped.x>before.x&&stopped.y===before.y,'轻推应沿拖动方向行走')
  await centered()
  await frames(12)
  assert.deepEqual(await position(),stopped)
  console.log('进屋下车、室内禁用、固定摇杆偏心静按、轻推和系统取消')

  await send('Start',p)
  await send('Move',{...p,x:p.x+18})
  await frames(4)
  await rotate(landscape)
  await centered()
  await frames(22)
  const onTurn=await position()
  await send('End')
  await frames(24)
  assert.deepEqual(await position(),onTurn,'旋屏后旧触点不能继续推动角色')
  await rotate(portrait)
  const savedPortrait=await customize('portrait')
  await resume()
  assert.deepEqual((await prefs()).portrait,savedPortrait)
  await open()
  await tap('[data-layout=edit]')
  await tap('[data-edit=reset]')
  await tap('[data-edit=cancel]')
  assert.deepEqual((await prefs()).portrait,savedPortrait,'取消应保留原布局')
  await tap('[data-layout=mirror]')
  await close()
  await checkPads('right')
  await shot('portrait-mirror')
  const mirrored=(await prefs()).portrait
  assert.equal(mirrored.side,'right')
  for(const id of Object.keys(hud)){
   const a=savedPortrait.positions[id],b=mirrored.positions[id]
   assert.ok(Math.abs(a.x+b.x-1)<.001&&a.y===b.y,id+' 互换位置应镜像')
  }
  await rotate(landscape)
  await checkPads()
  const savedLandscape=await customize('landscape')
  await checkPads()
  await shot('landscape')
  assert.deepEqual((await prefs()).portrait,mirrored)
  await rotate({width:568,height:320})
  await checkPads()
  await shot('compact')
  await rotate(portrait)
  await checkPads('right')
  assert.deepEqual((await prefs()).landscape,savedLandscape)
  await open()
  await tap('[data-layout=mirror]')
  await close()
  await checkPads()
  console.log('三键触屏拖动、刷新、取消、互换、横竖屏记忆和短横屏边界')

  await open()
  await tap('[data-stick=free]')
  await close()
  await page.locator(stick).waitFor({state:'hidden'})
  const origin={x:100,y:436}
  const start=await position()
  await send('Start',origin)
  await send('Move',{...origin,y:origin.y+32})
  await page.locator(stick+'.tracking').waitFor()
  await shot('free')
  await frames(8)
  await send('End')
  await page.locator(stick).waitFor({state:'hidden'})
  await frames(22)
  const ended=await position()
  assert.ok(ended.y>start.y&&ended.x===start.x,'自由摇杆向下拖动不可误判点地')
  await open()
  await tap('[data-mode=touch]')
  await close()
  await resume()
  await page.locator(stick).waitFor({state:'hidden'})
  assert.equal((await prefs()).mode,'touch')
  assert.equal((await prefs()).stick,'free')
  await shot('touch')
  await drag(origin,{x:origin.x+64,y:origin.y})
  await frames(24)
  assert.deepEqual(await position(),ended,'触屏模式滑动不应触发点地行走')
  await aim(page,ended.x-65,ended.y,null,true)
  await page.waitForFunction(x=>{
   const packet=JSON.parse(localStorage.getItem('liuxi-v1'))
   return packet.slots[packet.active].walk.x<x
  },ended.x-35)
  await tap(bike)
  assert.ok((await position()).ride)
  assert.deepEqual((await current(page)).journey.goal,{kind:'place',area:'market',id:'market',label:'早市'})
  await open()
  await tap('[data-mode=stick]')
  await tap('[data-stick=fixed]')
  await tap('[data-layout=reset]')
  await close()
  await checkPads()
  assert.deepEqual((await prefs()).portrait,{side:'left',positions:{}})
  assert.deepEqual((await prefs()).landscape,savedLandscape)
  console.log('自由摇杆随指、触屏模式轻触与滑动分流、偏好与目标保留')
  await page.reload()
  await open()
  await tap('[data-layout=edit]')
  await tap('[data-edit=mirror]')
  await rotate(landscape)
  await page.locator('#layout-editor strong').filter({hasText:'横屏'}).waitFor()
  await rotate(portrait)
  await page.locator('#layout-editor strong').filter({hasText:'竖屏'}).waitFor()
  await tap('[data-edit=save]')
  await tap('#layer [data-cmd=back]')
  await page.locator('.option').filter({hasText:'移动与按键'}).waitFor()
  await tap('#layer [data-cmd=close]')
  await resume()
  await checkPads('right')
  assert.deepEqual((await prefs()).landscape,savedLandscape)
  console.log('标题设置、编辑中旋屏保留草稿、返回与恢复默认')
  for(const [width,height] of [[320,568],[360,812],[768,1024],[1024,768]]){
   await rotate({width,height})
   await checkPads(width<height?'right':'left')
  }
  console.log('窄屏手机、触屏平板的按键可达且不重叠')
  await rotate({width:1366,height:768})
  const initial=(await position()).ride
  for(const expected of [!initial,initial]){
   await page.keyboard.press('b')
   assert.equal((await position()).ride,expected)
  }
  await page.keyboard.press('j')
  await page.locator('.paper').waitFor()
  await page.keyboard.press('Escape')
  await page.locator('.game:not(.blocked)').waitFor()
  console.log('混合输入设备保留 B 键骑行、J 打开日记和 Esc 返回')
 }catch(e){
  console.error((await page.innerText('body')).slice(0,460),await prefs(),await position())
  throw e
 }finally{
  await page.close()
  assert.deepEqual(errors,[])
 }
}
try{await run(false);await run(true)}finally{await browser.close()}
