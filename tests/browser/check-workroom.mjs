import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {webFile} from '../../tools/web-files.mjs'
import {saveKey} from '../../src/data/data.mjs'
import {gmKey} from '../../src/debug/gm.mjs'
import {drag,stirWok} from './kitchen-gestures.mjs'
import {restore} from '../../src/core/state.mjs'
import {nextGuest} from '../../src/systems/career/shop.mjs'

const dev=process.argv.includes('--dev')
const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(p=>p&&existsSync(p))
const browser=await chromium.launch({executablePath,headless:true})

// 满架试菜和仅两种主材的常客单应使用相同比例，特别是超宽屏下的南瓜花糕。
async function rackSizes(page,kitchen,viewport,mobile){
  const sizes={}
  const views=mobile?[{width:844,height:390},viewport]:[{width:2552,height:1274},viewport]
  for(const view of views){
    await page.setViewportSize(view)
    const row=sizes[view.width]={}
    for(const id of ['pumpkin','flour','salt','sugar']){
      const {width,height}=await kitchen.locator('#rack [data-id='+id+'] .art').boundingBox()
      assert.ok(width>0&&width<=180&&height>0&&height<=180,view.width+' '+id+' 图像超出备菜格')
      row[id]=[Math.round(width),Math.round(height)]
    }
  }
  return sizes
}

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
    const touch=mobile?await page.context().newCDPSession(page):null
    const kitchen=page.locator('#freeCook #app.service')
    const cook=sel=>hit('#freeCook '+sel)
    const regular=async expected=>{
      await kitchen.waitFor()
      assert.equal(await kitchen.getAttribute('data-area'),'prep')
      assert.equal(await page.locator('#partnerShop').count(),0)
      assert.ok((await kitchen.locator('#slip').innerText()).includes(expected.name))
      assert.ok(await kitchen.locator('.zoneHead [data-do=stock]').isVisible())
      assert.equal(await kitchen.locator('[data-do=source]').count(),0)
    }
    await room('cook')
    await hit('[data-spot="0"]')
    await page.waitForSelector('.wrBook')
    const beforeTrial=await read()
    assert.equal(await page.getByRole('button',{name:'试做蛋炒饭'}).count(),0)
    await hit('#workroom [data-free-cook=practice]')
    await page.waitForSelector('#freeCook #app.service[data-area=prep]')
    assert.equal(await page.locator('#freeCook #slip b').innerText(),'炒锅')
    const fullRack=await rackSizes(page,kitchen,viewport,mobile)
    for(const id of ['egg','rice'])await hit('#freeCook #rack [data-id='+id+']')
    await hit('#freeCook .zoneHead [data-id=cook]')
    await hit('#freeCook [data-do=fire]')
    await stirWok(page,touch)
    await hit('#freeCook #serve')
    const trial=page.locator('#freeCook dialog[open][data-type=result]')
    assert.match(await trial.innerText(),/蛋炒饭/)
    assert.match(await trial.innerText(),/不扣库存/)
    assert.equal((await read()).career.shop.served,0)
    assert.deepEqual(await read(),beforeTrial)
    await hit('#freeCook dialog[open] [data-do=exit]')
    // 食材架、账本的「去接单」和客人头顶的气泡应打开同一桌常客单。
    const guest=nextGuest(beforeTrial,true)
    for(const entry of ['食材架','账本']){
      if(entry==='账本')await hit('#workroom [data-spot="2"]')
      await hit('#workroom [data-start]')
      await regular(guest)
      await cook('.zoneHead [data-do=hall]')
      await page.waitForSelector('#workroom [data-spot="3"]')
      assert.deepEqual(await read(),beforeTrial,entry+'接单后空盘返回不扣料、不更新手艺进度')
    }
    const rack=()=>kitchen.locator('#rack [data-do=take]').evaluateAll(list=>list.map(b=>b.dataset.id).sort())
    await hit('#workroom [data-station=rice]')
    await kitchen.waitFor()
    assert.deepEqual(await rack(),[])
    await cook('.zoneHead [data-do=stock]')
    const goods=['pumpkin','flour','salt','sugar','radish','rice','soy','ham','greens']
    for(const id of [...goods,'rice'])await cook('dialog[open] [data-add='+id+']')
    await cook('dialog[open] [data-confirm]')
    const stocked=await read()
    assert.deepEqual(await rack(),goods.sort())
    assert.equal(stocked.career.pantry.stock.rice,2)
    const stoveSizes=await rackSizes(page,kitchen,viewport,mobile)
    await cook('.zoneHead [data-do=hall]')
    await hit('#workroom [data-spot="3"]')
    await regular(guest)
    assert.deepEqual(await rack(),goods,'顾客气泡和灶台显示相同的全部库存')
    assert.match(await kitchen.locator('#rack [data-id=rice]').innerText(),/×2/)
    assert.deepEqual(await rackSizes(page,kitchen,viewport,mobile),stoveSizes)
    assert.deepEqual(await rackSizes(page,kitchen,viewport,mobile),fullRack,'从顾客气泡进入时食材和调料的大小应与试菜一致')
    await cook('.zoneHead [data-do=book]')
    const book=page.locator('#freeCook dialog[open]')
    assert.equal(await book.locator('[data-do=regularRecipe]').count(),4)
    // 常客菜要能在处理区查到自己的拌制步骤，不能串到自由营业的同名菜。
    await cook('dialog[open] [data-recipe=xuDish] [data-do=regularRecipe]')
    for(const id of ['radish','flour'])await cook('#rack [data-id='+id+']')
    await cook('.zoneHead [data-id=process]')
    await cook('[data-do=combine]')
    assert.equal(await kitchen.getAttribute('data-stage'),'mix')
    await cook('.zoneHead [data-do=book]')
    await cook('dialog[open] [data-recipe=homeDish] [data-do=regularRecipe]')
    await cook('dialog[open] [data-do=changeRecipe]')
    await regular(guest)
    assert.deepEqual(await read(),stocked,'换菜前后都不扣料或结账')
    assert.ok((await kitchen.locator('#slip').innerText()).includes(guest.favorite.label),'换菜不会改掉客人的原始需求')
    assert.deepEqual(await rack(),goods)
    for(const id of ['radish','rice','soy','ham','greens'])await cook('#rack [data-id='+id+']')
    await cook('.zoneHead [data-id=process]')
    await drag(page,touch,160,235,570,235)
    assert.match(await kitchen.locator('#picked [data-id=radish] small').innerText(),/片|丝|丁|块|混切/)
    await cook('.zoneHead [data-id=cook]')
    await cook('[data-do=fire]')
    await stirWok(page,touch)
    await shot('stove')
    await cook('#serve')
    await cook('[data-do=send]')
    await page.waitForSelector('#freeCook #hall [data-guest]')
    assert.deepEqual(await read(),stocked)
    await cook('#hall [data-guest]')
    await page.waitForSelector('#freeCook dialog[open][data-type=payment]')
    const paid=await read()
    assert.deepEqual(paid.career.pantry.stock,{pumpkin:1,flour:1,salt:1,sugar:1,rice:1})
    assert.deepEqual(paid.produce,stocked.produce)
    assert.equal(paid.career.shop.purchases,stocked.career.shop.purchases)
    assert.equal(paid.career.studios.cook.last.grade,'精品')
    assert.equal(paid.career.studios.cook.last.id,'homeDish')
    assert.equal(paid.career.shop.served,beforeTrial.career.shop.served+1)
    assert.deepEqual(restore(JSON.stringify(paid)),paid)
    await cook('dialog[open] [data-do=exit]')
    await page.waitForSelector('#workroom [data-spot="3"]')
    assert.deepEqual(await read(),paid)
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
