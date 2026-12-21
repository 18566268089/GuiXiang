// 首次进镇的借种存档。默认核对两份离线包，--dev 使用同一路线检查工作区源码。
import assert from 'node:assert/strict'
import {existsSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {webFile} from '../../tools/web-files.mjs'
import {chapter} from '../../src/debug/gm-chapters.mjs'
import {act,advance,restore,sleep,useItem} from '../../src/core/state.mjs'
import {lessonCrop} from '../../src/data/catalog.mjs'
import {saveKey} from '../../src/data/data.mjs'
import {seedOffers,seedRule,seedText,missingForLoan} from '../../src/systems/farming/seed-shop.mjs'

const dev=process.argv.includes('--dev')
const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(p=>p&&existsSync(p))
const crop=seedOffers.find(o=>o.name===lessonCrop),other=seedOffers.find(o=>o!==crop)
const total=crop.price*seedRule.loanCount+other.price
function firstTrip(){
  const s=chapter('free')
  function play(...ids){
    for(const id of ids){
      if(id==='sleep')sleep(s)
      else act(s,id)
      while(s.talk){
        const {talk,line}=s
        advance(s,0)
        assert.ok(talk!==s.talk||line!==s.line)
      }
    }
  }
  let i=1
  for(const [name,count] of Object.entries(s.seeds)){
    useItem(s,'seed',name)
    for(let n=0;n<count;n++){
      const plot='plot'+i++
      play(plot,plot,plot)
    }
  }
  for(let n=0;n<crop.nights;n++){
    if(n)play('plot0')
    play('go-home','go-room','sleep','go-home','go-farm')
  }
  play('plot0')
  assert.equal(s.seedShop.debt,seedRule.loanCount)
  useItem(s,'pack',lessonCrop)
  play('go-home','go-room','sleep','go-home','go-station','go-town')
  assert.equal(s.trip.stage,'out')
  assert.ok(s.trip.sale)
  s.cash=total // 只够还种和另一份，能连续核对差额提示和恰好付清
  assert.deepEqual(restore(JSON.stringify(s)),s)
  return s
}

const sample=firstTrip()
mkdirSync('qa',{recursive:true})
async function check(browser,mobile){
  const viewport=mobile?{width:320,height:568}:{width:1366,height:768}
  const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,offline:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('requestfailed',r=>errors.push(r.url().slice(0,90)))
  page.setDefaultTimeout(15000)
  const hit=sel=>page.locator(sel)[mobile?'tap':'click']()
  const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),saveKey)
  const shot=step=>page.screenshot({path:'qa/seed-shop-'+step+'-'+page.viewportSize().width+'.jpg',quality:90})
  const next=()=>mobile?hit('#seedShop [data-next]'):page.keyboard.press('e')
  const snapshot=async step=>{
    await page.waitForSelector('#seedShop[data-step='+step+']')
    assert.ok(await page.locator('#seedShop').evaluate(el=>el.scrollWidth<=el.clientWidth&&el.scrollHeight<=el.clientHeight))
    await shot(step)
  }
  const visit=async key=>{
    await hit('[data-do=map]')
    await hit('.lx-stops [data-key='+key+']')
  }
  try{
    if(dev)await page.route('http://localhost/**',async route=>{
      const file=await webFile(new URL(route.request().url()).pathname)
      return file?route.fulfill(file):route.abort()
    })
    await page.addInitScript(([k,v])=>{if(!localStorage.getItem(k))localStorage.setItem(k,v)},[saveKey,JSON.stringify(sample)])
    await page.goto(dev?'http://localhost/src/index.html':pathToFileURL(resolve('dist/归乡·新版'+(mobile?'手机':'')+'.html')).href)
    await hit('[data-do=continue]')
    await visit('seedShop')
    await snapshot('pick')
    const loan='#seedShop [data-loan]',packet='#seedShop [data-seed="'+other.name+'"]'
    await hit(loan)
    assert.equal(await page.locator('#seedShop [data-qty="'+crop.name+'"]').innerText(),String(seedRule.loanCount))
    await next()
    await page.waitForSelector('#seedShop[data-step=check]')
    await hit('#seedShop [data-exit]')
    const cancelled=await read()
    assert.deepEqual(cancelled.seedShop,sample.seedShop)
    assert.deepEqual(cancelled.seeds,sample.seeds)
    assert.equal(cancelled.cash,total)

    await page.waitForSelector('[data-point=seedShop]')
    await shot('street')
    await hit('[data-point=seedShop]')
    await hit(loan)
    await hit(packet)
    await hit('#seedShop [data-more="'+other.name+'"]')
    assert.ok(await page.locator('#seedShop [data-next]').isDisabled())
    assert.equal(await page.locator('.stallWarning').innerText(),seedText('seedCartShort',{gap:other.price}))
    await hit('#seedShop [data-less="'+other.name+'"]')
    await next()
    if(mobile)await page.setViewportSize({width:568,height:320})
    await snapshot('check')
    if(mobile)await hit('#seedShop [data-back]')
    else await page.keyboard.press('Escape')
    await page.waitForSelector('#seedShop[data-step=pick]')
    assert.equal((await read()).cash,total)
    await next()
    await next()
    await snapshot('paid')
    const paid=await read()
    assert.equal(paid.cash,0)
    assert.equal(paid.spent,sample.spent)
    assert.equal(paid.seedShop.spent,total)
    assert.equal(paid.seedShop.orders,1)
    assert.equal(paid.seeds[crop.name],sample.seeds[crop.name]+seedRule.loanCount)
    assert.equal(paid.seeds[other.name],sample.seeds[other.name]+1)
    assert.equal(missingForLoan(paid),0)
    assert.equal(paid.seedShop.debt,seedRule.loanCount)
    assert.deepEqual(restore(JSON.stringify(paid)),paid)

    await page.setViewportSize(viewport)
    await page.reload()
    await hit('[data-do=continue]')
    await hit('[data-point=seedShop]')
    await page.waitForSelector('#seedShop[data-step=pick]')
    assert.ok(await page.locator(loan).isHidden())
    await hit(packet)
    assert.ok(await page.locator('#seedShop [data-next]').isDisabled())
    await hit('#seedShop [data-exit]')
    await visit('market')
    await page.waitForSelector('.trip-ledger [data-do=match]')
    const market=await read()
    assert.equal(market.trip.pending,'ledger')
    assert.equal(market.trip.saleAmount,sample.trip.saleAmount)
    assert.deepEqual(market.seedShop,paid.seedShop)
    assert.deepEqual(market.seeds,paid.seeds)
    assert.equal(market.cash,paid.cash)
    assert.deepEqual(errors,[])
    console.log(viewport.width,'首次进镇、地图直达种子摊、核单取消、余额不足、混买、转屏、读档保留与旧菜市过秤簿通过')
  }catch(e){
    await shot('error')
    console.error(errors,(await page.locator('body').innerText()).slice(0,420))
    throw e
  }finally{await page.close()}
}
const browser=await chromium.launch({headless:true,executablePath})
try{await check(browser,false);await check(browser,true)}finally{await browser.close()}
