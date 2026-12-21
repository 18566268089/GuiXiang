// 先执行 tests/browser/check-village-trip.mjs 得到亮灯后的第五天试玩档。
import {chromium} from 'playwright-core'
import {existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {saveKey} from '../../src/data/data.mjs'
import {restore} from '../../src/core/state.mjs'
import {pointArea,placeCount} from '../../src/systems/travel/town-walk.mjs'
const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe',
 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(x=>x&&existsSync(x))
const browser=await chromium.launch({headless:true,executablePath})
async function walk(mobile){
  const width=mobile?390:1366,height=mobile?844:768
  const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile,offline:true})
  page.setDefaultTimeout(24000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('requestfailed',r=>errors.push(r.url().slice(0,90)))
  const hit=selector=>page.locator(selector)[mobile?'tap':'click']()
  const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),saveKey)
  const wait=(field,value)=>page.waitForFunction(([key,k,v])=>JSON.parse(localStorage.getItem(key))?.[k]===v,[saveKey,field,value])
  const shot=async label=>{
    await page.waitForTimeout(420)
    await page.screenshot({path:'qa/town-'+label+'-'+width+'.jpg',quality:91})
  }
  const map=async area=>{
    await hit('[data-do=map]')
    await hit('[data-do=area][data-key='+area+']')
    assert.ok(await page.locator('.lx-area[data-key='+area+'][aria-pressed=true]').count())
  }
  const visit=async(id,guide=false)=>{
    if(guide)await hit('#guide')
    else{
      await map(pointArea(id))
      if(id==='books')await shot('atlas')
      await hit('.lx-stops [data-key='+id+']')
    }
    await wait('talk',id)
    assert.equal((await read()).zone,pointArea(id))
    if(id==='hardware'){
      await shot('hardware')
      await page.reload()
      await hit('[data-do=continue]')
      await wait('talk',id)
    }
    await page.waitForSelector('#talk')
    for(let i=0;i<10;i++){
      const state=await read()
      if(!state.talk)break
      assert.ok(restore(JSON.stringify(state)),id+' '+state.line)
      if(mobile)await page.touchscreen.tap(180,633)
      else await page.keyboard.press('e')
    }
    const next=await read()
    assert.equal(next.talk,'')
    assert.ok(next.walks.seen.includes(id),id)
    if(['pier','hardware','bell'].includes(id))await shot(next.zone)
  }
  try{
    await page.goto(pathToFileURL(resolve(mobile?'dist/归乡·新版手机.html':'dist/归乡·新版.html')).href)
    await page.waitForSelector('[data-do=start]')
    await page.setInputFiles('#file','qa/柳溪镇·第五天清晨.json')
    await wait('zone','room')
    for(const zone of ['home','station','town']){
      await hit('#guide')
      await wait('zone',zone)
    }
    const arrival=await read()
    if(!mobile)await page.keyboard.press('b')
    await visit('hardware',true)
    if(!mobile)await page.keyboard.press('b')
    const tour=mobile?['books','bell','mail','cargoShed','ferry','pier','tailor','tea']:
      ['tea','tailor','bell','mail','books','cargoShed','ferry','pier']
    for(const id of tour)await visit(id)
    const after=await read()
    assert.equal(after.walks.seen.length,placeCount)
    assert.equal(after.walks.visited.length,4)
    assert.ok(after.walks.rubber)
    if(mobile){
      await map('school')
      await hit('.lx-bus')
      await wait('zone','station')
    }
    await hit('[data-do=bag]');await hit('[data-pocket=supply]');await hit('[data-good=橡胶皮]')
    await shot('rubber')
    await hit('[data-do=pack-lamp]')
    await page.waitForSelector('[data-do=light][data-key=rubber]')
    await hit('[data-do=light][data-key=rubber]')
    const result=await read()
    assert.equal(result.zone,'room')
    assert.equal(result.trip.foot,'rubber')
    assert.equal(result.walks.rubber,false)
    assert.equal(result.cash,arrival.cash)
    assert.deepEqual(restore(JSON.stringify(result)),result)
    await shot('lamp')
    await hit('.trip-light .round')
    await hit('[data-do=bag]');await hit('[data-pocket=craft]')
    assert.equal(await page.locator('[data-good=车票]').count(),1)
    assert.deepEqual(errors,[])
    console.log(width,'离线四区跨街步行、九处见闻、途中续玩、回村换灯脚通过')
  }catch(e){
    const s=await read()
    console.error(width,s?.zone,s?.pos,s?.talk,s?.walks,errors)
    await shot('error')
    throw e
  }finally{await page.close()}
}
try{
  const results=await Promise.allSettled([walk(false),walk(true)])
  for(const result of results)if(result.status==='rejected')throw result.reason
}finally{await browser.close()}
