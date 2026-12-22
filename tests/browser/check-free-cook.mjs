// 默认验证标准版和手机版离线包，--dev 通过开发服白名单加载同一组源文件。
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {webFile} from '../../tools/web-files.mjs'
import {gmKey} from '../../src/debug/gm.mjs'
import {saveKey} from '../../src/data/data.mjs'
import {ingredient,methods} from '../../src/data/free-cook.mjs'
import {shopRule} from '../../src/systems/career/shop.mjs'
import {restore} from '../../src/core/state.mjs'

const dev=process.argv.includes('--dev')
const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(p=>p&&existsSync(p))
const browser=await chromium.launch({headless:true,executablePath})

// 只通过画布上的真实鼠标、触屏轨迹下刀和翻炒。坐标使用灶台的 720 × 480 逻辑画布。
async function drag(page,touch,x1,y1,x2,y2){
  const surface=page.locator('#freeCook #surface')
  await surface.scrollIntoViewIfNeeded()
  const r=await surface.boundingBox()
  const point=(x,y)=>({x:r.x+x*r.width/720,y:r.y+y*r.height/480})
  const from=point(x1,y1),to=point(x2,y2)
  if(touch){
    const send=(type,touchPoints)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints})
    await send('touchStart',[from])
    for(let i=1;i<=6;i++)await send('touchMove',[point(x1+(x2-x1)*i/6,y1+(y2-y1)*i/6)])
    await send('touchEnd',[])
  }else{
    await page.mouse.move(from.x,from.y)
    await page.mouse.down()
    await page.mouse.move(to.x,to.y,{steps:6})
    await page.mouse.up()
  }
}

async function check(mobile){
  const viewport=mobile?{width:390,height:844}:{width:1366,height:768}
  const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,offline:true})
  const touch=mobile?await page.context().newCDPSession(page):null
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
  page.on('requestfailed',r=>errors.push(r.url().slice(0,100)))
  page.setDefaultTimeout(16000)
  const read=(slot=gmKey)=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),slot)
  const hit=sel=>page.locator(sel)[mobile?'tap':'click']()
  const cook=sel=>hit('#freeCook '+sel)
  const pick=id=>cook('#stock [data-do=pick][data-id='+id+']')
  const gm=(op,key)=>hit('[data-gm='+op+']'+(key?'[data-key='+key+']':''))
  const result=page.locator('#freeCook dialog[open]')
  async function fry(){
    await cook('[data-do=stove]')
    await cook('[data-do=fire]')
    for(let n=0;n<7;n++)await drag(page,touch,190,252,520,160)
    await cook('#serve')
    await result.locator('.result').waitFor()
    return result.innerText()
  }
  async function tomato(sweet){
    await drag(page,touch,365,110,365,350)
    await cook('[data-do=pack]')
    await pick('egg')
    if(sweet)await pick('sugar')
    return fry()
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
    await gm('tab','career')
    await gm('studio','cook')
    await gm('apply')
    await hit('[data-point=ownShop]')
    await hit('#workroom [data-free-cook=service]')
    const before=await read()
    const order='#catalog [aria-label="番茄炒蛋"]'
    await cook(order)
    await page.waitForSelector('#freeCook [data-confirm]')
    assert.deepEqual(await read(),before,'只选菜不能扣款')
    await cook('[data-confirm]')
    await page.waitForSelector('#freeCook #hall [data-ticket]')
    assert.equal(await page.locator('#hall [data-station]').count(),7)
    assert.equal(await page.locator('#hall [data-guest]').count(),1)
    const prepared=await read()
    const cost=ingredient.egg.cost+ingredient.tomato.cost
    assert.equal(prepared.cash,before.cash-cost)
    assert.equal(prepared.career.shop.purchases,before.career.shop.purchases+cost)
    assert.deepEqual(prepared.career.pantry.stock,{tomato:1,egg:1})
    assert.ok(restore(JSON.stringify(prepared)))

    async function zone(key){
      if(mobile)await cook('.zoneHead [data-id='+key+']')
      else await page.keyboard.press(String(['prep','process','cook'].indexOf(key)+1))
      assert.equal(await page.locator('#freeCook #app').getAttribute('data-area'),key)
    }
    await cook('#hall [data-station=rice]')
    await cook('#rack [data-id=tomato]')
    await cook('#rack [data-id=egg]')
    await zone('process')
    await drag(page,touch,365,110,365,350)
    const cut=page.locator('#picked [data-id=tomato] small')
    const form=await cut.innerText()
    assert.match(form,/片|丝|丁|块|混切/)
    await zone('prep')
    await zone('process')
    assert.equal(await cut.innerText(),form)
    await zone('cook')
    await cook('[data-do=fire]')
    for(let n=0;n<7;n++)await drag(page,touch,190,252,520,160)
    await cook('#serve')
    await cook('[data-do=send]')
    assert.deepEqual(await read(),prepared,'出锅后尚未指定收菜人，不得扣料或收款')
    await cook('#hall [data-guest]')
    await result.locator('.result').waitFor()
    const sold=await result.innerText()
    assert.match(sold,/番茄炒蛋\s*·\s*满意/)
    assert.match(sold,/主材售罄，自动打烊/)
    assert.ok(sold.includes('到账 '+(cost+shopRule.serviceFee)+' 元'))
    const paid=await read()
    assert.deepEqual(paid.career.pantry.stock,{})
    assert.equal(paid.career.shop.served,before.career.shop.served+1)
    assert.equal(paid.career.shop.receipts,before.career.shop.receipts+cost+shopRule.serviceFee)
    assert.equal(paid.cash,before.cash+shopRule.serviceFee)
    assert.ok(restore(JSON.stringify(paid)))
    await cook('dialog[open] [data-do=exit]')

    // 同一位客人想吃甜些。试菜可以自由加糖，不能向已经售罄的饭铺扣料或重复收款。
    await hit('#workroom [data-spot="0"]')
    await hit('#workroom [data-free-cook=practice]')
    await page.waitForSelector('#freeCook #catalog .mealPick')
    assert.equal(await page.locator('#freeCook #catalog .mealPick').count(),21)
    const plates=await page.locator('#freeCook #catalog .portion').evaluateAll(nodes=>new Set(nodes.map(n=>n.src)).size)
    assert.equal(plates,21,'每道菜各有一张成品图')
    for(const method of [...methods].reverse()){
      await cook('#catalog [data-method="'+method+'"]')
      assert.equal(await page.locator('#freeCook #catalog [data-page="'+method+'"] .mealPick:visible').count(),3)
    }
    await cook(order)
    await cook('#pantry')
    assert.equal(await result.locator('[data-do=fromSlot]').count(),19,'试菜展示全部食材')
    await cook('dialog[open] .dialogTop [data-do=close]')
    await cook('#material')
    assert.match(await result.innerText(),/怎么认刀法/)
    await cook('dialog[open] .dialogTop [data-do=close]')
    await drag(page,touch,248,225,595,225)
    await cook('[data-do=undo]')
    assert.equal(await page.locator('#freeCook [data-do=pack]').count(),0)
    assert.match(await tomato(true),/番茄炒蛋\s*·\s*完美/)
    await cook('dialog[open] [data-do=exit]')
    await page.waitForSelector('#workroom .wrBook')
    assert.deepEqual(await read(),paid,'试菜不改库存、钱袋、时间和营业记录')
    await hit('#workroom [data-return]')
    await hit('#workroom [data-return]')

    await hit('#location .gm-tag')
    await gm('tab','chapters')
    await gm('chapter','cook')
    await gm('apply')
    await hit('[data-point=stove]')
    const hand='#field [data-free-cook=meal][data-key=egg]'
    await page.waitForSelector(hand)
    const home=await read()
    await hit('#field [data-free-cook=practice]')
    await page.waitForSelector('#freeCook #catalog .mealPick')
    if(mobile)await cook('#catalog [data-do=leave]')
    else await page.keyboard.press('Escape')
    await hit(hand)
    await pick('egg')
    if(mobile)await cook('#app [data-do=leave]')
    else await page.keyboard.press('Escape')
    await cook('dialog[open] [data-do=exit]')
    await page.waitForSelector(hand)
    assert.deepEqual(await read(),home,'离开试菜或取消备菜后应回到原灶台，不消耗本餐')
    await hit(hand)
    await pick('egg')
    await pick('rice')
    assert.match(await fry(),/蛋炒饭/)
    assert.deepEqual(await read(),home,'开饭前不得消费或推进首夜剧情')
    await cook('dialog[open] [data-do=eat]')
    await page.waitForSelector('#talk')
    const dinner=await read()
    assert.equal(dinner.lastMeal,1)
    assert.equal(dinner.phase,'sleep')
    assert.equal(dinner.talk,'night')
    assert.ok(restore(JSON.stringify(dinner)))
    assert.equal(await read(saveKey),null)
    assert.deepEqual(errors,[])
    console.log(viewport.width,'自由营业采购、切配、上菜收款、售罄、无消耗试菜、首晚亲手做饭和存档隔离通过')
  }catch(error){
    console.error(viewport.width,errors,await page.locator('#freeCook .room').innerText({timeout:500}).catch(()=>''))
    throw error
  }finally{
    await touch?.detach()
    await page.close()
  }
}
try{await check(false);await check(true)}finally{await browser.close()}
