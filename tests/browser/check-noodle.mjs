// 默认核对两份离线试玩包。--dev 直接读取工作区源码和图集。
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {webFile} from '../../tools/web-files.mjs'
import {saveKey} from '../../src/data/data.mjs'
import {chapter} from '../../src/debug/gm-chapters.mjs'
import {restore} from '../../src/core/state.mjs'
import {scenes} from '../../src/world/geography.mjs'
import {foodInfo} from '../../src/systems/life/diet.mjs'

const dev=process.argv.includes('--dev')
const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(p=>p&&existsSync(p))
const sample=chapter('town'),dish=foodInfo('eggNoodles')
const {x,y}=scenes.town.points.find(p=>p.id==='noodles')
Object.assign(sample,{pos:{x,y},energy:0,satiety:50})
assert.deepEqual(restore(JSON.stringify(sample)),sample)
const browser=await chromium.launch({headless:true,executablePath})

async function check(mobile){
  const viewport=mobile?{width:390,height:844}:{width:1366,height:768}
  const p=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,offline:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('requestfailed',r=>errors.push(r.url().slice(0,80)))
  p.setDefaultTimeout(12000)
  const hit=selector=>p.locator(selector)[mobile?'tap':'click']()
  const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),saveKey)
  const next=()=>mobile?hit('#noodle [data-next]'):p.keyboard.press('e')
  try{
    if(dev)await p.route('http://localhost/**',async route=>{
      const file=await webFile(new URL(route.request().url()).pathname)
      return file?route.fulfill(file):route.abort()
    })
    await p.addInitScript(([k,v])=>{if(!localStorage.getItem(k))localStorage.setItem(k,v)},[saveKey,JSON.stringify(sample)])
    await p.goto(dev?'http://localhost/src/index.html':pathToFileURL(resolve(mobile?'dist/归乡·新版手机.html':'dist/归乡·新版.html')).href)
    await hit('[data-do=continue]')
    await hit('[data-point=noodles]')
    await hit('#noodle [data-bowl=eggNoodles]')
    await next()
    await p.waitForSelector('#noodle[data-step=served]')
    await hit('#noodle [data-exit]')
    assert.equal((await read()).cash,sample.cash)
    await hit('[data-point=noodles]')
    await hit('#noodle [data-bowl=eggNoodles]')
    await next();await next()
    await p.waitForSelector('#noodle[data-step=paid]')
    const paid=await read()
    assert.equal(paid.cash,sample.cash-dish.price)
    assert.equal(paid.spent,sample.spent+dish.price)
    assert.equal(paid.energy,dish.energy)
    assert.ok(paid.satiety>sample.satiety)
    assert.deepEqual(restore(JSON.stringify(paid)),paid)

    await p.reload()
    await hit('[data-do=continue]')
    await hit('[data-point=noodles]')
    await p.waitForSelector('#noodle [data-bowl=eggNoodles][aria-pressed=true]')
    if(mobile)await p.setViewportSize({width:667,height:375})
    await hit('#noodle [data-side]')
    assert.ok(await p.locator('#noodle').evaluate(el=>el.scrollWidth<=el.clientWidth))
    await next();await next()
    await p.waitForSelector('#noodle[data-step=paid]')
    const shared=await read()
    assert.equal(shared.cash,paid.cash)
    assert.equal(shared.dining.sharedDay,shared.day)
    assert.equal(shared.dining.orders,2)
    await next()
    await p.waitForSelector('#talk')
    assert.equal((await read()).talk,'cookChen')
    for(let i=0;i<10&&(await read()).talk==='cookChen';i++)await hit('#talk')
    assert.deepEqual((await read()).career.recipes,['chenDish'])
    await hit('[data-point=noodles]')
    await hit('#noodle [data-chat]')
    await p.waitForSelector('#talk')
    assert.equal((await read()).talk,'chenChat')
    assert.deepEqual(errors,[])
    console.log(viewport.width,'面馆上桌取消、结账、续玩、同桌试汤和叙旧通过')
  }finally{await p.close()}
}
try{await check(false);await check(true)}finally{await browser.close()}
