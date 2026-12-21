import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {webFile} from '../../tools/web-files.mjs'
import {saveKey} from '../../src/data/data.mjs'
import {gmKey} from '../../src/debug/gm.mjs'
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
  async function episode(key){
    await gm('tab','career')
    assert.equal(await page.locator('.gm-episodes button').count(),4)
    await gm('chapter',key)
    await gm('apply')
    await page.waitForSelector('#location .gm-tag')
    assert.ok(restore(JSON.stringify(await read())))
  }
  async function readScene(name){
    await page.waitForSelector('#talk')
    assert.equal((await read()).talk,name)
    for(let i=0;i<15;i++){
      const saved=await read()
      if(saved.talk!==name)break
      assert.ok(restore(JSON.stringify(saved)))
      await hit('#talk')
    }
  }
  const book=async tab=>{
    await hit('#dock [data-do=business]')
    await hit('.lp-page [data-do=careers]')
    await hit('#careerBook [data-key='+tab+']')
    const book=page.locator('#careerBook')
    assert.ok(await book.evaluate(el=>el.scrollWidth<=el.clientWidth&&!el.innerText.includes('undefined')))
    await page.waitForTimeout(350)
    await page.screenshot({path:'qa/career-'+viewport.width+'-'+tab+'.png'})
  }
  try{
    if(dev)await page.route('http://localhost/**',async route=>{
      const file=await webFile(new URL(route.request().url()).pathname)
      return file?route.fulfill(file):route.abort()
    })
    await page.goto(dev?'http://localhost/src/index.html':pathToFileURL(resolve(mobile?'dist/归乡·新版手机.html':'dist/归乡·新版.html')).href)
    await page.waitForSelector('[data-do=start]')
    if(mobile){await hit('[data-do=settings]:visible');await hit('[data-op=gm]')}
    else await page.keyboard.press('F8')
    await episode('xu')
    await book('cook')
    await hit('[data-do=clue][data-key^="center/teacher"]')
    await hit('.gift [data-do=gift]')
    await readScene('gift')
    await readScene('cookXu')
    assert.equal((await read()).food.xuDish,1)
    assert.deepEqual((await read()).career.recipes,['xuDish'])
    await hit('#location .gm-tag')
    await episode('craft')
    await book('craft')
    await hit('[data-do=clue][data-key^="farm/chief"]')
    await hit('[data-do=fair-chat]')
    await readScene('farmer')
    await readScene('mendAsk')
    assert.equal((await read()).career.kettle,'leak')
    await hit('#dock [data-do=bag]')
    await hit('[data-pocket=supply]')
    await hit('[data-good="漏水的旧壶"]')
    await page.screenshot({path:'qa/career-'+viewport.width+'-kettle.png'})
    assert.ok(await page.locator('#satchel [data-do=clue]').isVisible())
    await hit('#satchel [data-do=clue]')
    await readScene('hardware')
    assert.equal((await read()).talk,'mendPay')
    assert.equal(await read(saveKey),null)
    assert.deepEqual(errors,[])
    console.log(viewport.width,'GM 手艺、手艺簿、许老师回礼、行囊捎壶跨区寻路通过')
  }catch(e){
    console.error((await read())?.zone,(await read())?.talk,errors)
    await page.screenshot({path:'qa/career-failure.png'})
    throw e
  }finally{await page.close()}
}
try{await check(false);await check(true)}finally{await browser.close()}
