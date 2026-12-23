import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {webFile} from '../../tools/web-files.mjs'
import {workroomStart} from '../../src/debug/career-start.mjs'
import {restore} from '../../src/core/state.mjs'
import {saveKey} from '../../src/data/data.mjs'
import {catalog,fitout,inspect,X,Y,CW,CH} from '../../src/systems/career/fitout.mjs'

const dev=process.argv.includes('--dev')
const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(p=>p&&existsSync(p))
const browser=await chromium.launch({headless:true,executablePath})
async function check(mobile){
  const viewport=mobile?{width:390,height:844}:{width:1366,height:768}
  const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,offline:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('requestfailed',r=>errors.push(r.url().slice(0,80)))
  page.setDefaultTimeout(9000)
  const hit=sel=>page.locator(sel)[mobile?'tap':'click']()
  const action=key=>hit('#fitout [data-fit-action='+key+']')
  const item=key=>hit('#fitout [data-fit-type='+key+']')
  const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),saveKey)
  const enter=async()=>{await hit('[data-do=continue]');await hit('[data-point=ownShop]')}
  const arrange=()=>hit('[data-arrange]')
  const canvas=page.locator('#hall .hallRoom')
  async function emptyStation(tool){
    await page.waitForSelector('#freeCook #app.service[data-area=prep]')
    assert.equal(await page.locator('#freeCook #slip b').innerText(),tool)
    assert.equal(await page.locator('#freeCook #catalog:visible,#freeCook .mealPick').count(),0)
    assert.deepEqual((await read()).career.pantry?.stock||{},{})
    assert.equal(await page.locator('#freeCook #rack [data-do=take]').count(),0,'未备货的厨具不能取用试菜食材')
    assert.ok(await page.locator('#freeCook .zoneHead [data-do=stock]').isVisible())
  }
  // 从实际画布投影回推物件落点，横屏与竖屏复用同一间店的坐标。
  async function point(x,y){
    return canvas.evaluate((el,{x,y})=>{
      const p=el.getContext('2d').getTransform().transformPoint({x,y})
      return {x:p.x*el.clientWidth/el.width,y:p.y*el.clientHeight/el.height}
    },{x:X+CW*x,y:Y+CH*y})
  }
  async function pick(x,y){
    await canvas[mobile?'tap':'click']({position:await point(x,y)})
  }
  try{
    if(dev)await page.route('http://localhost/**',async route=>{
      const file=await webFile(new URL(route.request().url()).pathname)
      return file?route.fulfill(file):route.abort()
    })
    const start=workroomStart(false)
    await page.addInitScript(([k,v])=>{if(!localStorage.getItem(k))localStorage.setItem(k,v)},[saveKey,JSON.stringify(start)])
    await page.goto(dev?'http://localhost/src/index.html':pathToFileURL(resolve(mobile?'dist/归乡·新版手机.html':'dist/归乡·新版.html')).href)
    await enter()
    const before=await read()
    assert.equal(before.career.shop.fitout,undefined)
    assert.equal(await canvas.getAttribute('data-cell'),'12,12')
    if(!mobile){
      await page.keyboard.down('ArrowUp')
      await page.locator('.hallRoom[data-cell="12,2"]').waitFor()
      await page.waitForTimeout(240)
      await page.keyboard.up('ArrowUp')
      assert.equal(await canvas.getAttribute('data-cell'),'12,2','炒锅挡住去路')
      await page.keyboard.down('a')
      await page.locator('.hallRoom[data-cell="11,2"]').waitFor()
      await page.keyboard.up('a')
      await page.keyboard.press('e')
    }else{
      await pick(9.5,5.5)
      await page.locator('.hallRoom[data-cell="9,5"]').waitFor()
      await hit('[data-station=rice]')
    }
    await emptyStation('炒锅')
    await hit('#freeCook .zoneHead [data-do=stock]')
    const market=page.locator('#freeCook dialog[open][data-type=market]')
    await market.waitFor()
    const groups=market.locator('select[data-restock] optgroup:not([data-regular])')
    const options=groups.locator('option')
    assert.equal(await groups.count(),1)
    assert.equal(await market.locator('select[data-restock] optgroup[data-regular] option').count(),before.career.recipes.length)
    assert.deepEqual(await options.evaluateAll(list=>list.map(o=>o.value).sort()),['peaChicken','rice','tomatoEgg'])
    await hit('#freeCook dialog[open] .paperFoot [data-do=close]')
    await market.waitFor({state:'hidden'})
    await emptyStation('炒锅')
    await hit('#freeCook .zoneHead [data-do=hall]')
    await canvas.waitFor()
    assert.deepEqual(await read(),before)
    await arrange()
    await item('soup')
    await action('turn')
    if(!mobile)await page.keyboard.press('Escape')
    else await action('cancel')
    await action('wall')
    if(mobile)await action('back')
    else await page.keyboard.press('Escape')
    await action('discard')
    assert.deepEqual(await read(),before)
    await arrange()
    await pick(11.5,1)
    await action('remove')
    await action('undo')
    await action('redo')
    await action('finish')
    assert.equal(await page.locator('[data-station]').count(),0)
    assert.equal(await page.locator('[data-spot="3"]').count(),0)
    await hit('[data-free-cook=service]')
    assert.match(await page.locator('.hallToast').innerText(),/缺少厨具/)
    assert.equal((await read()).cash,before.cash)
    await arrange()
    assert.match(await page.locator('[data-fit-type=rice] small').innerText(),/取回/)
    await item('rice')
    await action('apply')
    await item('soup')
    await pick(11.5,1)
    assert.ok(await page.locator('[data-fit-action=apply]').isDisabled(),'重叠不能放好')
    await pick(16.5,1)
    await action('turn')
    await action('apply')
    await action('floor')
    await action('finish')
    await action('stay')
    assert.equal((await read()).cash,before.cash)
    await action('finish')
    await action('pay')
    const paid=await read(),layout=fitout(paid),newPot=layout.items.find(o=>o.type==='soup')
    assert.equal(paid.cash,before.cash-catalog.soup.price)
    assert.equal(paid.career.shop.capital,before.career.shop.capital+catalog.soup.price)
    assert.equal(newPot.rot,1)
    assert.deepEqual(layout.stored,{})
    assert.equal(layout.floor,2)
    assert.deepEqual(restore(JSON.stringify(paid)),paid)
    await page.reload()
    await enter()
    assert.deepEqual(fitout(await read()),layout)
    await arrange()
    await pick(newPot.x+1,newPot.y+1)
    await action('remove')
    await action('finish')
    const stored=await read()
    assert.equal(fitout(stored).stored.soup,1)
    await arrange()
    await item('soup')
    await action('apply')
    await action('finish')
    const restored=await read()
    assert.equal(restored.cash,paid.cash)
    assert.deepEqual(inspect(fitout(restored).items).methods,['rice','soup'])
    await hit('[data-station=soup]')
    await emptyStation('汤锅')
    await hit('#freeCook .zoneHead [data-do=stock]')
    await market.waitFor()
    assert.equal(await groups.count(),2)
    assert.equal(await options.count(),6)
    assert.equal(await market.locator('select[data-restock] option[value=soup]').count(),1)
    assert.deepEqual(await read(),restored)
    // 从汤锅备货并开门，回到堂屋后重新点汤锅，只能取实际入库的两样主材。
    await market.locator('select[data-restock]').selectOption('soup')
    assert.ok(await market.locator('[data-confirm]').isEnabled())
    await hit('#freeCook [data-open]')
    await page.waitForSelector('#shopScene #freeCook #hall [data-guest]')
    const opened=await read()
    assert.deepEqual(opened.career.pantry.stock,{radish:1,shrimp:1})
    await hit('#freeCook [data-station=soup]')
    await page.waitForSelector('#freeCook #app.service[data-area=prep]')
    assert.equal(await page.locator('#freeCook #slip b').innerText(),'汤锅')
    assert.match(await page.locator('#freeCook #slip').innerText(),/萝卜鲜虾汤/)
    const stock=page.locator('#freeCook #rack [data-do=take]')
    assert.deepEqual(await stock.evaluateAll(list=>list.map(o=>o.dataset.id).sort()),['radish','shrimp'])
    assert.deepEqual(await read(),opened)
    assert.deepEqual(errors,[])
    console.log(viewport.width,'旧档开店、行走、碰撞、收纳取回、重叠、转向、撤销、购置、读档和汤锅备货开门通过')
  }finally{
    await page.close()
  }
}
try{await check(false);await check(true)}finally{await browser.close()}
