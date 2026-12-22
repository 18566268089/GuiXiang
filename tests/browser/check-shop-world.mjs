// --dev 走开发服白名单，默认断网检查标准版、手机版两个单文件。
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {webFile} from '../../tools/web-files.mjs'
import {workroomStart} from '../../src/debug/career-start.mjs'
import {restore} from '../../src/core/state.mjs'
import {saveKey} from '../../src/data/data.mjs'
import {ct} from '../../src/data/career.mjs'
import {catalog,door as entry,X,Y,CW,CH} from '../../src/data/fitout.mjs'

const dev=process.argv.includes('--dev')
const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(p=>p&&existsSync(p))
const browser=await chromium.launch({headless:true,executablePath})
async function check(mobile){
  const viewport=mobile?{width:390,height:844}:{width:1366,height:768}
  const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,offline:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
  page.on('requestfailed',r=>errors.push(r.url().slice(0,100)))
  page.setDefaultTimeout(12000)
  const el=sel=>page.locator(sel)
  const hit=sel=>el(sel)[mobile?'tap':'click']()
  const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),saveKey)
  const shop='#marks [data-point=ownShop]',hall='#shopScene canvas.hallRoom'
  const door='#shopScene [data-door]',dialog='#freeCook dialog[open]'
  const location=async()=>(await el('#location').innerText()).trim()
  const start=workroomStart(false)
  let street,paid
  async function inside(){
    await el(hall).waitFor()
    await el('#overlay').waitFor({state:'hidden'})
    await el('#hud:not([hidden]):not([inert]) #location').waitFor()
    assert.ok((await location()).includes(ct('shopOwn')))
    assert.equal(await el(shop).isVisible(),false,'室内不可操作街上的地标')
    assert.equal(await el('#hud .cash b').innerText(),(await read()).cash.toLocaleString('zh-CN'))
  }
  async function enter(){
    await hit(shop)
    await el('#shopScene #workroom').waitFor()
    await inside()
    assert.equal(await el(hall).getAttribute('data-cell'),'12,12')
    if(paid)await el('#workroom [data-station=soup]').waitFor()
  }
  async function outside(expected=paid){
    await el(shop).waitFor()
    assert.equal(await el(hall).isVisible(),false)
    assert.equal(await location(),street)
    const saved=await read()
    assert.equal(saved.zone,'street')
    assert.equal(saved.cash,expected.cash)
    assert.deepEqual(saved.career.shop,expected.career.shop)
    assert.deepEqual(saved.career.pantry,expected.career.pantry)
    assert.deepEqual(restore(JSON.stringify(saved)),saved)
  }
  async function panel(key,selector){
    const cell=await el(hall).getAttribute('data-cell')
    await hit('#hud [data-do='+key+']')
    await el('#overlay '+selector).waitFor()
    if(!mobile&&key==='map')await page.keyboard.press('Escape')
    else await hit('#overlay [data-do=close]')
    await inside()
    assert.equal(await el(hall).getAttribute('data-cell'),cell,'关面板后应留在原处')
  }
  async function walkOut(free=false){
    if(!mobile){
      await page.keyboard.down('ArrowDown')
      try{await el(shop).waitFor()}finally{await page.keyboard.up('ArrowDown')}
    }else{
      const stick=el('.vc-play [data-vkey=stick]')
      if(free){
        await hit('#hud [data-do=settings]')
        await hit('[data-stick=free]')
        await hit('.vc-foot [data-op=close]')
        await stick.waitFor({state:'hidden'})
      }else await stick.waitFor()
      // 自由摇杆从左半屏的地面起手，固定摇杆从摇杆中心起手。
      const r=await (free?el(hall):stick).boundingBox()
      const pt={id:1,x:r.x+r.width*(free ? .25 : .5),y:r.y+r.height*(free ? .63 : .5)}
      const cdp=await page.context().newCDPSession(page)
      const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints})
      await touch('Start',pt)
      try{
        await touch('Move',{...pt,y:pt.y+48})
        await el(shop).waitFor()
        // 保持推杆再松手，避免 Chromium 将瞬时拖动判成甩动并吞掉下一次点击。
        await page.waitForTimeout(180)
      }finally{await touch('End');await cdp.detach()}
    }
    await outside()
  }
  try{
    if(dev)await page.route('http://localhost/**',async route=>{
      const file=await webFile(new URL(route.request().url()).pathname)
      return file?route.fulfill(file):route.abort()
    })
    await page.addInitScript(([k,v])=>{if(!localStorage.getItem(k))localStorage.setItem(k,v)},[saveKey,JSON.stringify(start)])
    await page.goto(dev?'http://localhost/src/index.html':pathToFileURL(resolve(mobile?'dist/归乡·新版手机.html':'dist/归乡·新版.html')).href)
    await hit('[data-do=continue]')
    await el(shop).waitFor()
    street=await location()
    await enter()
    await panel('bag','#satchel')
    await panel('map','.town-atlas')
    // 实际购买一口锅，避免只检查默认布局而漏掉进出店重置家具。
    await hit('[data-arrange]')
    await hit('[data-fit-type=soup]')
    for(const op of ['apply','finish','pay'])await hit('[data-fit-action='+op+']')
    await inside()
    paid=await read()
    assert.equal(paid.cash,start.cash-catalog.soup.price)
    assert.ok(paid.career.shop.fitout.items.some(o=>o.type==='soup'))
    await walkOut()
    if(mobile){
      await enter()
      await walkOut(true)
    }
    await enter()
    if(mobile)await hit('.vc-play [data-vkey=action]')
    else await page.keyboard.press('e')
    await outside()
    await enter()
    await hit(door)
    await outside()
    // 点门垫本身也能走出去，不能靠覆盖画布的返回按钮完成。
    await enter()
    const position=await el(hall).evaluate((node,p)=>{
      const {x,y}=node.getContext('2d').getTransform().transformPoint(p)
      return {x:x*node.clientWidth/node.width,y:y*node.clientHeight/node.height}
    },{x:X+(entry.x+1)*CW,y:Y+(entry.y+.5)*CH})
    await el(hall)[mobile?'tap':'click']({position})
    await outside()

    // 营业时先备菜再回来，验证查看地图、取消打烊不会重开一局。
    await enter()
    await hit('[data-free-cook=service]')
    const market=el(dialog+'[data-type=market]')
    await market.waitFor()
    assert.equal(await el('#freeCook #catalog:visible').count(),0)
    for(const id of ['egg','rice'])await hit('#freeCook [data-add='+id+']')
    await hit('#freeCook [data-confirm]')
    const guest=el('#freeCook #hall [data-guest]')
    await guest.waitFor()
    const id=await guest.getAttribute('data-guest'),prepared=await read()
    assert.deepEqual(prepared.career.pantry.stock,{egg:1,rice:1})
    const station='#freeCook #hall [data-station=rice]'
    await hit(station)
    for(const food of ['egg','rice'])await hit('#freeCook #rack [data-id='+food+']')
    await hit('#freeCook .zoneHead [data-do=hall]')
    await panel('map','.town-atlas')
    for(const method of ['close','Escape']){
      await hit(door)
      await el(dialog+' [data-do=exit]').waitFor()
      if(method==='Escape')await page.keyboard.press('Escape')
      else await hit(dialog+' .resultFoot [data-do=close]')
      await el(dialog).waitFor({state:'hidden'})
      await inside()
      assert.equal(await guest.getAttribute('data-guest'),id)
      assert.match(await el(station).innerText(),/续做/)
    }
    await hit(station)
    await el('#freeCook #app[data-area=prep]').waitFor()
    assert.equal(await el('#freeCook #picked [data-do=take]').count(),2)
    await hit('#freeCook .zoneHead [data-do=hall]')
    await hit(door)
    await hit(dialog+' [data-do=exit]')
    await outside(prepared)

    // 重新进店可以用剩余库存开门。取消备货回到堂屋，之后仍可沿地图离开。
    await enter()
    await hit('[data-free-cook=service]')
    await market.waitFor()
    const confirm=market.locator('[data-confirm]')
    assert.ok(await confirm.isEnabled())
    assert.equal(await confirm.innerText(),'用库存开门')
    // 现存鸡蛋和米饭各一份。临时补买鸡蛋后换两次菜，保留手选的鸡蛋，只撤自动补入的番茄。
    await hit('#freeCook [data-add=egg]')
    const byDish=market.locator('select[data-restock]')
    const cart=()=>market.locator('.goods.chosen').evaluateAll(rows=>Object.fromEntries(
      rows.map(row=>[row.querySelector('[data-add]').dataset.add,Number(row.querySelector('b').textContent)])))
    await byDish.selectOption('tomatoEgg')
    assert.deepEqual(await cart(),{egg:1,tomato:1})
    await byDish.selectOption('rice')
    assert.deepEqual(await cart(),{egg:1})
    if(mobile)await hit(dialog+' .paperFoot [data-do=close]')
    else await page.keyboard.press('Escape')
    await inside()
    await el('#shopScene #workroom').waitFor()
    assert.deepEqual((await read()).career.pantry,prepared.career.pantry)
    assert.equal((await read()).cash,prepared.cash)
    await hit('#hud [data-do=map]')
    await hit('#overlay .lx-stops [data-key=tailor]')
    await el('#talk').waitFor()
    assert.equal((await read()).talk,'tailor')
    assert.equal(await el(hall).isVisible(),false)
    assert.deepEqual(errors,[])
    console.log(viewport.width,'店内常驻界面、背包地图、步行互动出门、打烊确认、库存和家具保留、老街导航通过')
  }finally{await page.close()}
}
async function checkCrowd(){
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,offline:true})
  const hit=sel=>page.locator(sel).tap()
  page.setDefaultTimeout(12000)
  try{
    if(dev)await page.route('http://localhost/**',async route=>{
      const file=await webFile(new URL(route.request().url()).pathname)
      return file?route.fulfill(file):route.abort()
    })
    const seed=workroomStart(false)
    seed.cash=1400
    await page.addInitScript(([k,v])=>localStorage.setItem(k,v),[saveKey,JSON.stringify(seed)])
    await page.goto(dev?'http://localhost/src/index.html':pathToFileURL(resolve('dist/归乡·新版手机.html')).href)
    await hit('[data-do=continue]')
    await hit('[data-point=ownShop]')
    await hit('[data-arrange]')
    for(const id of ['cake','soup','fry','steam','grill','bake']){
      await hit('[data-fit-type='+id+']')
      await hit('[data-fit-action=apply]')
    }
    await hit('[data-fit-action=finish]')
    await hit('[data-fit-action=pay]')
    await hit('[data-free-cook=service]')
    await page.waitForSelector('#freeCook dialog[open][data-type=market]')
    assert.equal(await page.locator('#freeCook select[data-restock] optgroup').count(),7)
    assert.equal(await page.locator('#freeCook select[data-restock] optgroup option').count(),21)
    for(const key of ['egg','egg','rice','rice','radish','radish','flour','shrimp','chili'])await hit('[data-add='+key+']')
    await hit('[data-confirm]')
    await page.locator('#hall [data-guest]').nth(3).waitFor()
    for(const [width,height] of [[320,568],[390,844],[568,320],[844,390]]){
      await page.setViewportSize({width,height})
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
      const buttons=page.locator('#hall [data-guest],#hall [data-station],#hall [data-door]')
      assert.equal(await buttons.count(),12)
      const blocked=await buttons.evaluateAll(list=>list.filter(b=>{
        const r=b.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2
        return !r.width||!b.contains(b.getRootNode().elementFromPoint(x,y))
      }).map(b=>b.textContent.trim()))
      assert.deepEqual(blocked,[],width+' 像素宽时每个厨具、客人和门口均可点')
    }
    console.log('四种横竖屏下，七种厨具、四桌点单与门口均可点')
  }finally{await page.close()}
}
try{await check(false);await check(true);await checkCrowd()}finally{await browser.close()}
