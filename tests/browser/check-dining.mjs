// --dev 走开发服白名单，默认在断网环境依次验收两个离线包。
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {webFile} from '../../tools/web-files.mjs'
import {gmKey} from '../../src/debug/gm.mjs'
import {saveKey} from '../../src/data/data.mjs'
import {ingredient,orders,dishByKey} from '../../src/data/free-cook.mjs'
import {catalog} from '../../src/data/fitout.mjs'
import {shopRule} from '../../src/systems/career/shop.mjs'
import {workCost} from '../../src/systems/life/diet.mjs'
import {restore} from '../../src/core/state.mjs'

const dev=process.argv.includes('--dev')
const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(p=>p&&existsSync(p))
const browser=await chromium.launch({headless:true,executablePath})
const rice=orders.find(o=>o.dish==='rice'),cake=orders.find(o=>o.dish==='cake'),soup=orders.find(o=>o.dish==='soup')
const other=orders.find(o=>o.dish==='rice'&&o.want1==='shrimp')
const basket={egg:2,rice:2,radish:2,flour:1,shrimp:1,chili:1}
const cost=Object.entries(basket).reduce((sum,[id,n])=>sum+ingredient[id].cost*n,0)
const price=ingredient.rice.cost+ingredient.egg.cost+ingredient.chili.cost+shopRule.serviceFee+shopRule.regularBonus

function checkPayment(before,after,amount,stock){
  assert.equal(after.cash,before.cash+amount)
  assert.equal(after.energy,before.energy-workCost(before,shopRule.labor).energy)
  assert.equal(after.minute,before.minute+shopRule.minutes)
  assert.deepEqual(after.career.pantry.stock,stock)
  const shop=before.career.shop
  assert.equal(after.career.shop.served,shop.served+1)
  assert.equal(after.career.shop.receipts,shop.receipts+amount)
  assert.equal(after.career.shop.purchases,shop.purchases)
  assert.ok(restore(JSON.stringify(after)))
}

async function check(mobile){
  const viewport=mobile?{width:390,height:844}:{width:1366,height:768}
  const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,offline:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
  page.on('requestfailed',r=>errors.push(r.url().slice(0,100)))
  page.setDefaultTimeout(12000)
  const read=(slot=gmKey)=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),slot)
  const hit=sel=>page.locator(sel)[mobile?'tap':'click']()
  const gm=(op,key)=>hit('[data-gm='+op+']'+(key?'[data-key='+key+']':''))
  const el=sel=>page.locator('#freeCook '+sel)
  const click=sel=>hit('#freeCook '+sel)
  const action=name=>click('dialog[open] .resultFoot [data-do='+name+']')
  const zone=key=>click('.zoneHead [data-do=zone][data-id='+key+']')
  const take=id=>click('#rack [data-id='+id+']')
  const guest=o=>'#hall [data-guest="'+o.id+'"]'
  const dialog=el('dialog[open]')
  const next=el('dialog[open] [data-do=nextGuest]')
  async function station(tool,order){
    await el('#app[data-area=prep]').waitFor()
    assert.equal(await el('#slip b').innerText(),dishByKey[tool].tool)
    assert.ok((await el('#slip strong').innerText()).includes(order.who))
    assert.equal(await el('#slip span').innerText(),order.line)
    assert.equal(await el('.zoneHead [data-id=prep]').getAttribute('aria-pressed'),'true')
  }
  async function cookRice(revisit){
    await zone('cook')
    await click('#actions [data-do=fire]')
    const surface=el('#surface')
    // 画布支持按下抬起翻铲。鼠标和触屏都亲自炒到可装盘，途中离开灶前检查火候。
    for(let i=0;i<8;i++){
      await surface[mobile?'tap':'click']()
      if(revisit&&i===3){
        await click('#power')
        const heat=()=>el('#firstMeter').evaluate(n=>parseFloat(n.style.getPropertyValue('--value')))
        const value=await heat()
        assert.ok(value>0)
        await zone('prep')
        assert.equal(await el('#rack [data-id=egg]').isDisabled(),true)
        await zone('process')
        await zone('cook')
        assert.equal(await heat(),value)
        await click('#power')
      }
    }
    await click('#serve')
    assert.equal(await el('#counterMessage h2').innerText(),dishByKey.rice.label)
    await click('[data-do=send]')
    await el('#hall.offering').waitFor()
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
    const start=await read()
    assert.equal(await page.locator('#workroom [data-station]').count(),1)
    assert.equal(await page.locator('#workroom .hallSlip').count(),0)
    await hit('#workroom [data-arrange]')
    for(const type of ['cake','soup']){
      await hit('[data-fit-type='+type+']')
      await hit('[data-fit-action=apply]')
    }
    await hit('[data-fit-action=finish]')
    assert.deepEqual(await read(),start)
    await hit('[data-fit-action=pay]')
    await hit('#workroom [data-free-cook=service]')
    const before=await read()
    assert.equal(before.cash,start.cash-catalog.cake.price-catalog.soup.price)
    await el('dialog[open][data-type=market]').waitFor()
    assert.equal(await el('#catalog:visible').count(),0)
    assert.equal(await el('select[data-restock] optgroup').count(),3)
    const keys=await el('select[data-restock] optgroup option').evaluateAll(options=>options.map(o=>o.value))
    assert.equal(keys.length,9)
    assert.deepEqual([...new Set(keys.map(k=>dishByKey[k].method))].sort(),['cake','rice','soup'])
    await click('dialog[open] input[type=checkbox]')
    for(const [id,n] of Object.entries(basket))for(let i=0;i<n;i++)await click('[data-add='+id+']')
    assert.deepEqual(await read(),before)
    await click('[data-confirm]')
    await el('#hall [data-station=rice]').waitFor()
    const prepared=await read()
    assert.equal(prepared.cash,before.cash-cost)
    assert.deepEqual(prepared.career.pantry.stock,basket)
    assert.equal(await el('#hall [data-station]').count(),3)
    assert.equal(await el('#hall [data-ticket],#hall .hallSlip').count(),0)
    assert.equal(await el('#hall [data-guest]').count(),4)
    for(const o of [rice,cake,soup,other]){
      assert.equal(await el(guest(o)).getAttribute('aria-label'),'查看'+o.who+'，'+o.line)
      assert.ok((await el(guest(o)+' strong').innerText()).includes(dishByKey[o.dish].label))
    }

    if(mobile){
      await page.setViewportSize({width:320,height:568})
      await page.waitForFunction(()=>{
        const root=document.querySelector('#freeCook').shadowRoot
        const seats=[...root.querySelectorAll('[data-guest]')].map(b=>b.getBoundingClientRect())
        return seats.length===4&&root.getElementById('hall').clientWidth===320&&
          Math.max(...seats.map(r=>r.bottom))-Math.min(...seats.map(r=>r.bottom))<3&&
          seats.every((r,i)=>r.left>=0&&r.right<=320&&seats.slice(i+1).every(b=>r.right<=b.left||b.right<=r.left))
      })
      await page.setViewportSize(viewport)
    }

    // 对照周伯的萝卜丝饼，主动点炒锅。先离开再续做，给春禾送辣味蛋炒饭。
    await click(guest(cake))
    assert.equal(await el(guest(cake)).getAttribute('aria-pressed'),'true')
    assert.equal(await el('#hall [data-station=cake]').getAttribute('aria-pressed'),'true')
    await click('#hall [data-station=rice]')
    await station('rice',cake)
    await take('egg')
    await take('rice')
    await take('chili')
    if(!mobile){
      await click('.zoneHead [data-do=hall]')
      assert.match(await el('#hall [data-station=rice]').innerText(),/续做/)
      await click('#hall [data-station=soup]')
      await el('dialog[open] [data-do=changeStation]').waitFor()
      await action('close')
      await click('#hall [data-station=rice]')
      await station('rice',cake)
      assert.equal(await el('#picked [data-do=take]').count(),3)
    }
    await cookRice(!mobile)
    await click(guest(cake))
    assert.match(await dialog.innerText(),/萝卜丝饼[\s\S]*蛋炒饭/)
    await action('close')
    assert.deepEqual(await read(),prepared,'装盘、选错客人后取消都不能结账')
    await click('[data-return-station]')
    await click('[data-do=send]')
    await click(guest(rice))
    await next.waitFor()
    assert.match(await dialog.innerText(),/春禾[\s\S]*蛋炒饭\s*·\s*非常满意/)
    const paid=await read()
    checkPayment(prepared,paid,price,{egg:1,rice:1,radish:2,shrimp:1,flour:1})
    assert.equal(await el(guest(rice)).count(),0)
    assert.equal(await el(guest(cake)).count(),1)
    assert.ok((await next.innerText()).includes(cake.who))
    await click('[data-do=nextGuest]')
    assert.ok((await next.innerText()).includes(soup.who))
    if(!mobile){
      await click('[data-do=nextGuest]')
      assert.ok((await next.innerText()).includes(other.who))
    }
    await action('quick')
    await station(mobile?'soup':'rice',mobile?soup:other)
    assert.equal(await el('#picked [data-do=take]').count(),0)
    assert.deepEqual(await read(),paid)
    if(!mobile){
      await take('egg')
      await take('rice')
      await cookRice(false)
      await click(guest(cake))
      await action('deliver')
      await next.waitFor()
      assert.match(await dialog.innerText(),/周伯[\s\S]*不满意[\s\S]*到账 0 元/)
      const unpaid=await read()
      checkPayment(paid,unpaid,0,{radish:2,shrimp:1,flour:1})
      await action('close')
      assert.equal(await el(guest(cake)).count(),0)
      assert.ok(await el(guest(soup)).isVisible())
    }else await click('.zoneHead [data-do=hall]')
    await click('#hall [data-close-hall]')
    await action('exit')
    await page.waitForSelector('#workroom [data-free-cook=service]')
    assert.equal(await read(saveKey),null)
    assert.deepEqual(errors,[])
    console.log(viewport.width,'多人点单、换台、跨单送餐、取消错送、快速下一单、库存和存档隔离通过')
  }catch(error){
    console.error(viewport.width,errors,await el('.room').innerText({timeout:500}).catch(()=>''))
    throw error
  }finally{
    await page.close()
  }
}
try{await check(false);await check(true)}finally{await browser.close()}
