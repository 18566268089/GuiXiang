// 先构建两份离线包，并由 tests/browser/check-village-trip.mjs 生成第三天的普通试玩档。
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {crops,locations,saveKey} from '../../src/data/data.mjs'
import {restore} from '../../src/core/state.mjs'
import {chapter} from '../../src/debug/gm-chapters.mjs'
import {byKey} from '../../src/data/tables.mjs'

const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(x=>x&&existsSync(x))
const browser=await chromium.launch({headless:true,executablePath})
const slot=saveKey+'.gm',tag='#location .gm-tag',panel='.gm-panel'
const cash=5286

async function run(touch){
  const width=touch?390:1366,height=touch?844:768
  const p=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,offline:true})
  p.setDefaultTimeout(12000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('requestfailed',r=>errors.push(r.url().slice(0,90)))
  const read=key=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
  const hit=sel=>p.locator(sel)[touch?'tap':'click']()
  const gm=(action,key)=>hit('[data-gm="'+action+'"]'+(key?'[data-key="'+key+'"]':''))
  const shoot=async label=>{
    await p.waitForTimeout(280)
    await p.screenshot({path:'qa/gm-'+label+'-'+width+'.jpg',quality:91})
  }
  async function fromSettings(){
    await hit('[data-do=settings]:visible')
    await hit('[data-op=gm]')
    await p.waitForSelector(panel)
  }
  async function apply(){
    await gm('apply')
    await p.waitForSelector(panel,{state:'hidden'})
    await p.waitForSelector(tag)
    assert.ok((await p.locator('#location').innerText()).includes(locations.wharf))
    const game=await read(slot)
    assert.deepEqual(restore(JSON.stringify(game)),game)
    assert.equal(game.day,5)
    assert.equal(game.zone,'wharf')
    assert.equal(game.cash,cash)
    return game
  }
  try{
    await p.goto(pathToFileURL(resolve(touch?'dist/归乡·新版手机.html':'dist/归乡·新版.html')).href)
    await p.waitForSelector('[data-do=start]')
    await p.setInputFiles('#file','qa/回来的车·第三天清晨.json')
    await p.waitForSelector('#location')
    if(touch)await fromSettings()
    else await p.keyboard.press('F8')
    await p.waitForSelector(panel)
    const normal=await read(saveKey)
    assert.equal(normal.day,3)
    assert.equal(normal.zone,'farm')
    await gm('tab','chapters')
    await shoot('chapters')
    assert.ok(await p.locator('.gm-body').evaluate(el=>el.scrollHeight<=el.clientHeight),'常用尺寸未显示全部剧情起点')
    await gm('chapter','town')
    await gm('tab','warp')
    await gm('warp','wharf')
    await shoot('warp')
    await gm('tab','time')
    await p.locator('#gm-time').fill('17:45')
    await gm('freeze')
    await shoot('time')
    await gm('tab','items')
    await gm('stock','seeds')
    await gm('appetite','full')
    await gm('exhaust')
    await p.locator('#gm-cash').fill(String(cash))
    await gm('cash')
    await shoot('items')
    assert.equal(await read(slot),null)
    assert.deepEqual(await read(saveKey),normal)
    const edited=await apply()
    assert.equal(edited.minute,17*60+45)
    assert.equal(edited.satiety,byKey('satietyBand','full').min)
    assert.equal(edited.energy,0)
    assert.equal(edited.spent,0)
    const base=chapter('town')
    for(const name of Object.keys(crops))assert.ok(edited.seeds[name]>base.seeds[name],name)
    await shoot('wharf')

    // 再次打开时游戏会先写入当前进度，可判断冻结是否生效。取消草稿也不能改动任一存档。
    await hit(tag)
    await gm('tab','chapters')
    await gm('chapter','gather')
    await gm('cancel')
    await p.waitForSelector(panel,{state:'hidden'})
    await hit(tag)
    assert.deepEqual(await read(slot),edited)
    assert.deepEqual(await read(saveKey),normal)
    await gm('exit')
    await p.waitForSelector(tag,{state:'hidden'})
    assert.deepEqual(await read(saveKey),normal)
    assert.deepEqual(await read(slot),edited)

    // 刷新时普通游戏会正常计时，标题页再次打开调试面板后再记录普通进度。
    await p.reload()
    await p.waitForSelector('[data-do=continue]')
    const saved=await read(saveKey)
    assert.deepEqual({...saved,minute:normal.minute},normal)
    await fromSettings()
    await gm('resume')
    const resumed=await apply()
    assert.deepEqual(resumed.seeds,edited.seeds)
    assert.deepEqual(resumed.walks,edited.walks)
    assert.deepEqual(await read(saveKey),saved)
    await hit(tag)
    await gm('tab','items')
    await p.locator('#gm-cash').fill('-1')
    await gm('apply')
    assert.match(await p.locator('.gm-hint').innerText(),/整数/)
    await gm('reset')
    await p.locator('#gm-cash').fill('66')
    await gm('apply')
    assert.equal((await read(slot)).cash,66)
    assert.deepEqual(await read(saveKey),saved)
    assert.deepEqual(errors,[])
    console.log(width,'GM 剧情、传送、冻结、种子、现金、取消、退出、刷新续玩与存档隔离通过')
  }catch(error){
    console.error(width,errors,(await p.locator('body').innerText()).slice(-480))
    await shoot('error')
    throw error
  }finally{await p.close()}
}

async function fresh(){
  const p=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true,offline:true})
  const tap=selector=>p.locator(selector).tap({timeout:6000})
  const press=(action,key)=>tap('[data-gm='+action+']'+(key?'[data-key='+key+']':''))
  const read=key=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
  try{
    await p.goto(pathToFileURL(resolve('dist/归乡·新版手机.html')).href)
    await p.waitForSelector('[data-do=start]')
    await tap('#titleTools [data-do=settings]')
    await tap('[data-op=gm]')
    await press('apply')
    await tap('#talk .gm-tag')
    await press('tab','chapters')
    await press('chapter','gather')
    await press('tab','items')
    await press('materials')
    await press('apply')
    const current=await read(slot)
    assert.equal(current.phase,'gather')
    assert.deepEqual(restore(JSON.stringify(current)),current)
    assert.equal(await read(saveKey),null)
    await tap('#tools [data-do=settings]')
    await tap('[data-op=gm]')
    for(const [width,height] of [[320,568],[568,320],[844,390]]){
      await p.setViewportSize({width,height})
      for(const tab of ['chapters','career','warp','time','items']){
        await press('tab',tab)
        assert.ok(await p.locator(panel).evaluate(el=>[el,el.querySelector('.gm-body')].every(box=>box.clientWidth===box.scrollWidth)
          && el.scrollHeight===el.clientHeight && el.querySelector('.gm-body').clientHeight>=44),width+' '+tab)
      }
    }
    await press('tab','chapters')
    await press('chapter','town')
    await press('tab','time')
    await press('tomorrow')
    await press('apply')
    assert.equal((await read(slot)).day,6)
    await tap(tag)
    await press('exit')
    await p.waitForSelector('[data-do=start]')
    assert.equal(await read(saveKey),null)
    console.log('GM 空档进入、对话中切换、首日备料、过夜、手机横竖屏与退出回标题通过')
  }finally{await p.close()}
}

try{
  const results=await Promise.allSettled([run(false),run(true),fresh()])
  for(const result of results)if(result.status==='rejected')throw result.reason
}finally{await browser.close()}
