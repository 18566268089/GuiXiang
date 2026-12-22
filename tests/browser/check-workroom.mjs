import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {webFile} from '../../tools/web-files.mjs'
import {saveKey} from '../../src/data/data.mjs'
import {gmKey} from '../../src/debug/gm.mjs'
import {stirWok} from './kitchen-gestures.mjs'
import {restore} from '../../src/core/state.mjs'

const dev=process.argv.includes('--dev')
const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(p=>p&&existsSync(p))
const browser=await chromium.launch({executablePath,headless:true})

async function check(mobile){
  const viewport=mobile?{width:390,height:844}:{width:1366,height:768}
  const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,offline:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('requestfailed',r=>errors.push(r.url().slice(0,80)))
  page.setDefaultTimeout(14000)
  const hit=sel=>page.locator(sel)[mobile?'tap':'click']()
  const read=(slot=gmKey)=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),slot)
  const gm=(action,key)=>hit('[data-gm='+action+']'+(key?'[data-key='+key+']':''))
  try{
    if(dev)await page.route('http://localhost/**',async route=>{
      const file=await webFile(new URL(route.request().url()).pathname)
      return file?route.fulfill(file):route.abort()
    })
    await page.goto(dev?'http://localhost/src/index.html':pathToFileURL(resolve(mobile?'dist/归乡·新版手机.html':'dist/归乡·新版.html')).href)
    await page.waitForSelector('[data-do=start]')
    if(mobile){await hit('[data-do=settings]:visible');await hit('[data-op=gm]')}
    else await page.keyboard.press('F8')
    const shot=key=>page.screenshot({path:'qa/workroom-'+key+'-'+viewport.width+'.jpg'})
    const room=async key=>{
      await gm('tab','career')
      await gm('studio',key)
      await gm('apply')
      await hit('[data-point='+(key==='cook'?'ownShop':'hardware')+']')
      await page.waitForSelector('#workroom canvas')
      await page.waitForTimeout(250)
      await shot(key)
    }
    const stage=name=>page.waitForSelector('#partnerShop[data-stage='+name+']')
    const next=()=>hit('#partnerShop [data-next]')
    await room('cook')
    await hit('[data-spot="0"]')
    await page.waitForSelector('.wrBook')
    const beforeTrial=await read()
    assert.equal(await page.getByRole('button',{name:'试做蛋炒饭'}).count(),0)
    await hit('#workroom [data-free-cook=practice]')
    await page.waitForSelector('#freeCook #app.service[data-area=prep]')
    assert.equal(await page.locator('#freeCook #slip b').innerText(),'炒锅')
    for(const id of ['egg','rice'])await hit('#freeCook #rack [data-id='+id+']')
    await hit('#freeCook .zoneHead [data-id=cook]')
    await hit('#freeCook [data-do=fire]')
    await stirWok(page,mobile?await page.context().newCDPSession(page):null)
    await hit('#freeCook #serve')
    const trial=page.locator('#freeCook dialog[open][data-type=result]')
    assert.match(await trial.innerText(),/蛋炒饭/)
    assert.match(await trial.innerText(),/不扣库存/)
    assert.equal((await read()).career.shop.served,0)
    assert.deepEqual(await read(),beforeTrial)
    await hit('#freeCook dialog[open] [data-do=exit]')
    await hit('#workroom [data-return]')
    await hit('[data-spot="3"]')
    await stage('prep')
    assert.equal(await page.locator('[data-dish]').count(),4)
    await hit('[data-dish=homeDish]')
    await next()
    await hit('.wrTools button:nth-child(2)')
    await next()
    await hit('.wrTools:first-child button:nth-child(3)')
    for(let i=0;i<3;i++)await hit('.wrTools:last-child button')
    await page.waitForFunction(()=>parseFloat(document.querySelector('.wrGauge b').style.left)>=54)
    await hit('.wrTools:first-child button:first-child')
    await shot('stove')
    await next()
    const n=Number((await page.locator('.psBill p').innerText()).match(/\d+/)[0])
    const input=page.locator('.wrCook input')
    await input.press('Home')
    for(let i=0;i<n;i++)await input.press('ArrowRight')
    await next()
    await hit('.psTray')
    await stage('paid')
    assert.equal((await read()).career.studios.cook.last.grade,'精品')
    await hit('[data-exit]')
    await hit('#workroom [data-return]')
    await hit('#location .gm-tag')
    await room('craft')
    await hit('[data-spot="1"]')
    await hit('#craftBench [data-action]')
    await shot('measure')
    const mark=page.locator('.wrMeasure input')
    await mark.press('Home')
    for(let i=0;i<6;i++)await mark.press('ArrowRight')
    await hit('#craftBench [data-action]')
    await shot('cut')
    assert.equal(await read(saveKey),null)
    assert.deepEqual(errors,[])
    console.log(viewport.width,'直达饭铺、蛋炒饭试菜、炒饭精品、直达工坊和独立存档通过')
  }catch(e){
    console.error((await read())?.zone,(await read())?.talk,errors)
    await page.screenshot({path:'qa/workroom-failure.png'})
    throw e
  }finally{await page.close()}
}
try{await check(false);await check(true)}finally{await browser.close()}
