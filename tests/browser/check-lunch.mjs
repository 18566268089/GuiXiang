// 单文件版的做饭、装盒与随身进食。--dev 使用相同页面和输入，切换到开发资源。
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {webFile} from '../../tools/web-files.mjs'
import {materials,saveKey} from '../../src/data/data.mjs'
import {choy} from '../../src/data/catalog.mjs'
import {newGame,advance,act,doWork,sleep,restore} from '../../src/core/state.mjs'
import {dietRule,foodInfo,mealText} from '../../src/systems/life/diet.mjs'
import {cookTime} from '../../src/systems/cooking/recipes.mjs'
import {scenes} from '../../src/world/geography.mjs'
import {cookToReady} from './village-cook-input.mjs'

function atStove(practiced){
  const s=newGame()
  function finish(){while(s.talk)advance(s,0)}
  function steps(...ids){for(const id of ids){act(s,id);finish()}}
  finish()
  steps('go-home','chief','go-hill',...materials,'go-home','go-room')
  doWork(s,'repair');finish();doWork(s,'cook');finish()
  steps('bed','go-home','go-farm','plot0','plot0','plot0','go-home','go-room')
  sleep(s)
  steps('go-home','go-farm','plot0','go-home','go-room')
  const {x,y}=scenes.room.points.find(p=>p.id==='stove')
  s.pos={x,y}
  // 专门覆盖吃饱以后仍能备饭的情形。
  if(practiced){s.cooked[choy]=dietRule.practice;s.satiety=100}
  const raw=JSON.stringify(s)
  assert.deepEqual(restore(raw),s)
  return raw
}

async function check(browser,mobile){
  const viewport=mobile?{width:320,height:568}:{width:1366,height:768}
  const p=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,offline:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(10000)
  try{
    let url=pathToFileURL(resolve('dist/归乡·新版'+(mobile?'手机':'')+'.html')).href
    if(process.argv.includes('--dev')){
      url='http://localhost/src/index.html'
      await p.route('http://localhost/**',async route=>{
        const file=await webFile(new URL(route.request().url()).pathname)
        return file?route.fulfill(file):route.abort()
      })
    }
    const hit=selector=>p.locator(selector)[mobile?'tap':'click']()
    const state=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),saveKey)
    const resume=async()=>{await hit('[data-do=continue]');await p.waitForSelector('#hud .dock')}
    await p.addInitScript(([k,raw])=>{if(!localStorage.getItem(k))localStorage.setItem(k,raw)},[saveKey,atStove(mobile)])
    await p.goto(url)
    await resume()
    const before=await state()
    if(mobile)await hit('.vc-play [data-vkey=action]')
    else await p.keyboard.press('e')
    await hit('#field [data-recipe="'+choy+'"]')
    const pack=mobile?'[data-do=quick-pack]':'[data-do=prepare-pack]'
    assert.equal(await p.locator('#field [data-execute]').isDisabled(),mobile)
    if(!mobile){
      await hit(pack)
      await p.waitForSelector('#lx-play[data-state=cut]')
      await p.keyboard.press('Escape')
      await p.waitForSelector(pack)
      const cancelled=await state()
      for(const key of ['produce','food','cooked','lastMeal','energy','cash'])
        assert.deepEqual(cancelled[key],before[key],'退出切配后保留 '+key)
    }
    await hit('.fieldBox [data-step="1"]')
    assert.equal(await p.locator(pack).getAttribute('data-qty'),'2')
    assert.equal(await p.locator(pack+' small').innerText(),mealText('cookTime',{minutes:cookTime(2)}))
    if(mobile){
      for(const size of [{width:568,height:320},viewport]){
        await p.setViewportSize(size)
        assert.ok(await p.locator('#field footer').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
        await p.locator(pack).tap({trial:true})
      }
    }
    await hit(pack)
    if(!mobile)await cookToReady(p,false)
    await p.waitForFunction(([k,id])=>JSON.parse(localStorage.getItem(k)).food[id]===2,[saveKey,choy])
    const boxed=await state()
    assert.equal(boxed.produce[choy],before.produce[choy]-2)
    assert.equal(boxed.cooked[choy],(before.cooked[choy]||0)+1)
    assert.equal(boxed.lastMeal,before.lastMeal)
    assert.ok(boxed.minute-before.minute>=cookTime(2))
    assert.ok(boxed.satiety<=before.satiety)
    await p.reload()
    await resume()
    await hit('#hud [data-do=bag]')
    await hit('#satchel [data-pocket=food]')
    await hit('#satchel [data-good="'+foodInfo(choy).name+'"]')
    const eat='#satchel [data-do=eat-food]'
    assert.equal(await p.locator(eat).isDisabled(),mobile)
    if(!mobile){
      await hit(eat)
      await p.waitForFunction(([k,id])=>JSON.parse(localStorage.getItem(k)).food[id]===1,[saveKey,choy])
      const ate=await state()
      assert.equal(ate.lastMeal,ate.day)
      assert.ok(ate.satiety>boxed.satiety)
      assert.deepEqual(ate.produce,boxed.produce)
      assert.equal(ate.cash,before.cash)
      assert.ok(restore(JSON.stringify(ate)))
    }
    assert.deepEqual(errors,[])
  }finally{await p.close()}
}

const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(p=>p&&existsSync(p))
const browser=await chromium.launch({headless:true,executablePath})
try{
  await check(browser,false)
  await check(browser,true)
  console.log('灶台取消、做两份便当、读档取食、饱足时快速装盒、手机横竖屏通过。')
}finally{await browser.close()}
