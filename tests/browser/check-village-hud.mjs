// 从旧版离线包读取入口顺序，分别在新版的两个离线包验证布局和操作。
import assert from 'node:assert/strict'
import {existsSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {create} from '../../legacy/engine.mjs'
import {dialogueState} from '../../legacy/dialogue.mjs'
import {initJourney} from '../../legacy/lanes.mjs'
import {read,encode} from '../../legacy/storage.mjs'
import {newGame,advance,act,doWork} from '../../src/core/state.mjs'
import {saveKey,materials} from '../../src/data/data.mjs'

const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(p=>p&&existsSync(p))
const browser=await chromium.launch({headless:true,executablePath})
const errors=[]
const url=n=>pathToFileURL(resolve('dist/'+n+'.html')).href
const tap=(page,touch,selector)=>page.locator(selector)[touch?'tap':'click']()
const shot=(page,step)=>page.screenshot({path:'qa/village-hud-'+step+'-'+page.viewportSize().width+'.jpg',quality:90})
const action=name=>'#hud [data-do="'+name+'"]'
const pad=name=>'.vc-play [data-vkey="'+name+'"]'
mkdirSync('qa',{recursive:true})

async function load(name,touch,key,save){
  const viewport=touch?{width:390,height:844}:{width:1366,height:768}
  const page=await browser.newPage({viewport,isMobile:touch,hasTouch:touch,offline:true})
  page.on('pageerror',e=>errors.push(name+' '+e.message))
  page.setDefaultTimeout(11500)
  await page.addInitScript(([key,data])=>{
    if(!localStorage.getItem(key))localStorage.setItem(key,data)
  },[key,save])
  await page.goto(url(name))
  await tap(page,touch,name==='归乡'?'[data-cmd=continue]':'[data-do=continue]')
  await page.waitForSelector('#hud .dock')
  return page
}

async function reference(){
  const data=read(),s=create('小满')
  dialogueState(s,true)
  initJourney(s,false)
  s.walk={x:560,y:850,area:'home',room:'',dir:'up',ride:false}
  data.slots[0]=s
  const page=await load('归乡',false,'liuxi-v1',encode(data))
  try{
    const dock=await page.locator('.dock button').evaluateAll(items=>items.map(item=>[item.dataset.cmd,item.innerText.trim()]))
    const top=await page.locator('#topbar button').evaluateAll(items=>items.map(item=>item.dataset.cmd).filter(n=>n!=='fair'))
    assert.equal(dock.length,6)
    assert.equal(top.length,6)
    return {dock,top}
  }finally{await page.close()}
}

function fixture(farm){
  const s=newGame()
  function finish(){while(s.talk)advance(s,0)}
  function play(...ids){for(const id of ids){act(s,id);finish()}}
  finish()
  if(farm){
    play('go-home','chief','go-hill',...materials,'go-home','go-room')
    doWork(s,'repair');finish()
    doWork(s,'cook');finish()
    play('bed','go-home','go-farm','plot0','plot0','plot0')
    assert.equal(s.phase,'free')
    s.pos={x:453,y:485} // 靠近第一垄，同时显示互动、换种、骑车和节日按钮。
  }else{
    // 已经开始回村篇的玩家没有这些字段。新版需要补齐状态并保留当天进度。
    for(const key of ['energy','mood','readDay','photos','entries'])delete s[key]
  }
  return JSON.stringify(s)
}

async function measure(page,width,height,touch,farm){
  await page.setViewportSize({width,height})
  await page.waitForFunction(w=>innerWidth===w,width)
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(done)))))
  const label=(farm?'田垄':'车站')+' '+width+'×'+height
  const issues=await page.evaluate(({touch,farm})=>{
    const problems=[],boxes=[]
    const group='#topbar button,#topbar .meters,#topbar .loc,#intent,.dock,#packet,#interact,#pc,.vc-play [data-vkey]'
    const show=el=>el&&el.getClientRects().length
    for(const el of document.querySelectorAll(group)){
      if(!show(el))continue
      const id=el.dataset.do||el.dataset.vkey||el.id||el.className
      const b=el.getBoundingClientRect()
      if(b.left<-.5||b.top<-.5||b.bottom>innerHeight+.5||b.right>innerWidth+.5)problems.push(id+' 超出屏幕')
      for(const [name,c] of boxes){
        const dx=Math.min(b.right,c.right)-Math.max(b.left,c.left)
        const dy=Math.min(b.bottom,c.bottom)-Math.max(b.top,c.top)
        if(dx>1&&dy>1)problems.push(id+' 与 '+name+' 重叠 '+Math.round(dx)+'×'+Math.round(dy))
      }
      boxes.push([id,b])
    }
    for(const el of document.querySelectorAll('#hud button,.vc-play [data-vkey],.mark')){
      if(!show(el))continue
      const id=el.dataset.do||el.dataset.point||el.dataset.vkey||el.id
      const b=el.getBoundingClientRect(),hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)
      if(!el.contains(hit))problems.push(id+' 中心被 '+(hit?.closest('button')?.dataset.do||hit?.className||hit?.tagName)+' 遮挡')
      // 标签正中可点时，检查两边的字，避免「竹筐」只露出「竹」。
      if(el.dataset.point&&el.contains(hit)){
        const r=el.querySelector('span').getBoundingClientRect()
        const obscured=[.25,.75].map(k=>document.elementFromPoint(r.x+r.width*k,r.y+r.height/2)).find(item=>!el.contains(item))
        if(obscured)problems.push(id+' 文字被 '+(obscured.closest('button')?.dataset.do||obscured.className||obscured.tagName)+' 压住')
      }
      if(el.dataset.vkey&&(b.width<44||b.height<44))problems.push(id+' 热区过小')
    }
    for(const sel of ['.calendar','.meters','.loc','#guide','#pin','.mark.goal','#tools [data-do=profile]','#tools [data-do=map]','#tools [data-do=settings]']){
      if(!show(document.querySelector(sel)))problems.push(sel+' 缺失')
    }
    if(touch)for(const key of ['stick','action',...(farm?['bike']:[])]){
      if(!show(document.querySelector('.vc-play [data-vkey="'+key+'"]')))problems.push(key+' 缺失')
    }
    if(farm&&!show(document.querySelector('#packet')))problems.push('换种缺失')
    return problems
  },{touch,farm})
  for(const problem of issues)errors.push(label+' '+problem)
  await shot(page,farm?'farm':'station')
}

async function exercise(touch,legacy){
  const name=touch?'归乡·新版手机':'归乡·新版'
  const sizes=touch?[[390,844],[320,568],[568,320],[667,375],[844,390]]:[[1366,768],[1024,720]]
  for(const farm of [false,true]){
    const page=await load(name,touch,saveKey,fixture(farm))
    const hit=selector=>tap(page,touch,selector)
    const cmd=key=>hit(action(key))
    const status=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),saveKey)
    try{
      const dock=await page.locator('.dock .tile').evaluateAll(items=>items.map(item=>[item.dataset.do,item.innerText.trim()]))
      assert.deepEqual(dock,legacy.dock,'六个图章顺序及文字')
      for(const key of legacy.top)assert.equal(await page.locator(action(key)).count(),1,key)
      assert.equal(await page.locator('.dock .tile .prop').count(),6)
      assert.ok(await page.locator('.dock .prop').first().evaluate(el=>getComputedStyle(el).backgroundImage.startsWith('url("data:image/')),'手绘工具图集已嵌入离线包')
      assert.equal(await page.locator('.meters em').count(),2)
      const state=await status()
      assert.equal(state.day,farm?2:1)
      assert.ok(Number.isFinite(state.energy)&&Number.isFinite(state.mood),'精力和心情已写入新版存档')
      assert.deepEqual((await page.locator('#topbar .meters small').allTextContents()).map(Number),[state.energy,state.mood])
      assert.equal(await page.locator(action('fair')).isVisible(),farm)
      assert.ok((await page.locator('.loc').innerText()).includes(farm?'田垄':'车站'))
      assert.ok((await page.locator(action('profile')).innerText()).includes(String((await status()).cash)))
      for(const [width,height] of sizes)await measure(page,width,height,touch,farm)
      const [width,height]=sizes[0]
      await page.setViewportSize({width,height})
      await hit('#pin')
      await page.locator('#guide').waitFor({state:'hidden'})
      await hit('#pin')
      await page.waitForSelector('#guide')
      if(!farm){
        await cmd('sleep')
        assert.equal((await status()).day,1,'首日不能跳过修窗和晚饭')
        await cmd('home')
        await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).zone==='home',saveKey)
        continue
      }
      const sheets=['calendar','meters','profile','news','fair','map','bag','social','business','journal','seeds']
      if(!touch)sheets.push('help')
      for(const key of sheets){
        if(key==='news')await page.waitForSelector('.letters [data-do=news] i')
        await cmd(key)
        const sheet=['bag','seeds'].includes(key)?'#satchel':'#overlay .folio'
        await page.waitForSelector(sheet)
        assert.ok(await page.locator(sheet).evaluate(el=>el.scrollWidth<=el.clientWidth+2),key+' 横向溢出')
        if(['social','business','journal','calendar'].includes(key))await shot(page,key)
        await hit(sheet+' :is(.packClose,.round)[data-do=close]')
        await page.waitForSelector('#guide')
        if(key==='news')assert.equal(await page.locator('.letters [data-do=news] i').count(),0)
      }
      if(!touch){
        for(const [key,mode] of [['i','bag'],['n','social'],['p','business'],['j','journal'],['m','map'],['q','seeds'],['h','keyhelp']]){
          await page.keyboard.press(key)
          await page.waitForSelector(['bag','seeds'].includes(mode)?'#satchel':'#overlay .folio.'+mode)
          await page.keyboard.press('Escape')
          await page.waitForSelector('#guide')
        }
      }
      await cmd('settings')
      await hit('.vc-foot [data-op=close]')
      await cmd('leisure')
      await hit('#v-camera [data-photo=snap]')
      await page.waitForSelector('#v-camera[data-view=album]')
      await hit('#v-camera [data-photo=close]')
      const bike=()=>touch?hit(pad('bike')):page.keyboard.press('b')
      await bike()
      await page.locator('.loc').filter({hasText:'骑行'}).waitFor()
      await bike()
      await cmd('sleep')
      await page.waitForSelector('.folio.sleep [data-do=yes]',{timeout:20000})
      assert.equal((await status()).zone,'room')
      assert.equal((await status()).day,2,'确认之前不跨日')
    }catch(e){
      await shot(page,'error')
      errors.push(name+' '+e.message)
    }finally{await page.close()}
  }
}

try{
  const legacy=await reference()
  await Promise.all([exercise(false,legacy),exercise(true,legacy)])
  assert.deepEqual(errors,[])
  console.log('旧版入口、七组视口、目标收放、控制热区、日常纸页、拍照、归家和休息检查通过。')
}finally{await browser.close()}
