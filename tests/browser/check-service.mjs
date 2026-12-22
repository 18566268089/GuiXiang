// 用 GM 的手艺起点生成独立测试档。地图移动、对话、营业与读档均走完整游戏。
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {webFile} from '../../tools/web-files.mjs'
import {saveKey} from '../../src/data/data.mjs'
import {ct} from '../../src/data/career.mjs'
import {careerStart} from '../../src/debug/career-start.mjs'
import {restore} from '../../src/core/state.mjs'
import {nextGuest,quoteTable,readiness,shopRule} from '../../src/systems/career/shop.mjs'
import {scenes} from '../../src/world/geography.mjs'
import {bus} from '../../src/data/travel.mjs'
import {setMinute} from '../../src/systems/life/diet.mjs'

const dev=process.argv.includes('--dev')
const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(p=>p&&existsSync(p))
const browser=await chromium.launch({headless:true,executablePath})

// 额外分支由相同的合法存档起步，直接站到待租铺面门前。
const shortages=[
  {mobile:true,change:s=>{s.cash=shopRule.openCost-68},reason:/差\s*68\s*元/},
  {mobile:false,change:s=>s.career.recipes.pop(),reason:/再学\s*1\s*道/},
  {mobile:true,change:s=>{s.cooked[s.career.recipes[0]]--},reason:/下厨\s*1\s*回/},
  {mobile:false,change:s=>setMinute(s,bus.lastBack),reason:/末班车/},
  {mobile:true,change:s=>{
    s.career.recipes.pop()
    s.cooked[s.career.recipes[0]]-=2
    s.cash=shopRule.openCost-108
  },reason:/1\s*道.*2\s*回.*108\s*元/}
]

async function check(mobile,own,shortage){
  const sample=careerStart(own?'lease':'partner')
  if(shortage){
    const {x,y}=scenes.street.points.find(a=>a.id==='ownShop')
    sample.pos={x,y}
    shortage.change(sample)
  }
  assert.deepEqual(restore(JSON.stringify(sample)),sample)
  const viewport=mobile?{width:390,height:844}:{width:1366,height:768}
  const p=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,offline:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('requestfailed',r=>errors.push(r.url().slice(0,80)))
  p.setDefaultTimeout(20000)
  const hit=selector=>p.locator(selector)[mobile?'tap':'click']()
  const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),saveKey)
  const stage=key=>p.waitForSelector('#partnerShop[data-stage='+key+']')
  const next=()=>mobile?hit('#partnerShop [data-next]'):p.keyboard.press('e')
  const point=own?'ownShop':'noodles'
  const lease=action=>hit('[data-lease-action='+action+']')
  const scene=step=>p.waitForSelector('.leaseScene[data-step='+step+']')
  const words=p.locator('.leaseWords')
  const contract=p.locator('dialog.leaseContract[open]')
  const unsigned=async()=>{
    const saved=await read()
    assert.equal(saved.cash,sample.cash)
    assert.equal(saved.career.shop.opened,false)
    assert.equal(saved.career.shop.capital,0)
    assert.deepEqual(restore(JSON.stringify(saved)),saved)
  }
  async function viewContract(){
    await lease('check')
    await contract.waitFor()
    assert.ok((await contract.innerText()).includes(String(shopRule.openCost)))
    assert.ok(await contract.locator('[data-lease-action=sign]').isEnabled())
    assert.ok(await contract.evaluate(node=>node.scrollWidth<=node.clientWidth))
    await unsigned()
  }
  async function revisit(){
    if(mobile)await lease('street')
    else await p.keyboard.press('e')
    await p.locator('.leaseScene').waitFor({state:'detached'})
    assert.equal((await read()).career.shop.leaseSeen,true)
    if(!mobile&&!shortage){
      await p.reload()
      await hit('[data-do=continue]')
    }
    await hit('[data-point=ownShop]')
    await scene('again')
    await lease('offer')
    await scene('offer')
    await unsigned()
  }
  const enter=async()=>{
    await hit('[data-point='+point+']')
    if(!own)await hit('#noodle [data-do=partner]')
    await hit('#workroom [data-spot="3"]')
    await stage('prep')
  }
  try{
    if(dev)await p.route('http://localhost/**',async route=>{
      const file=await webFile(new URL(route.request().url()).pathname)
      return file?route.fulfill(file):route.abort()
    })
    await p.addInitScript(([k,v])=>{if(!localStorage.getItem(k))localStorage.setItem(k,v)},[saveKey,JSON.stringify(sample)])
    await p.goto(dev?'http://localhost/src/index.html':pathToFileURL(resolve(mobile?'dist/归乡·新版手机.html':'dist/归乡·新版.html')).href)
    await hit('[data-do=continue]')
    if(shortage)await hit('[data-point=ownShop]')
    else{
      await hit('[data-do=map]')
      await hit('.lx-stops [data-key='+point+']')
    }
    if(own){
      await scene('start')
      assert.equal(await p.locator('#partnerShop').count(),0)
      assert.match(await words.innerText(),/租/)
      if(mobile)await lease('reply')
      else await p.keyboard.press('e')
      await scene('reply')
      await lease('offer')
      await scene('offer')
      const {recipes,count,practice,min}=readiness(sample)
      const terms=(await p.locator('.leaseTerms').innerText()).replace(/\s/g,'')
      for(const value of [recipes+'/'+count,practice+'/'+min,sample.cash+'元'])assert.ok(terms.includes(value),terms)
      assert.ok((await words.innerText()).includes(String(shopRule.openCost)))
      assert.equal(await contract.count(),0)
      await viewContract()
      if(shortage){
        await lease('sign')
        await scene('insufficient')
        assert.equal(await contract.count(),0)
        assert.match(await words.innerText(),shortage.reason)
        await unsigned()
        await revisit()
        assert.deepEqual(errors,[])
        console.log(viewport.width,'盘店条件不足返回对话、未扣款和再次来访通过',shortage.reason)
        return
      }
      if(mobile)await lease('back')
      else await p.keyboard.press('Escape')
      await contract.waitFor({state:'hidden'})
      await scene('offer')
      await unsigned()
      await lease('later')
      await scene('later')
      await revisit()
      if(mobile)await p.setViewportSize({width:667,height:375})
      await viewContract()
      assert.ok((await contract.innerText()).includes(String(sample.cash-shopRule.openCost)))
      await lease('sign')
      await scene('signed')
      assert.equal(await contract.count(),0)
      assert.match(await words.innerText(),/钥匙/)
      const signed=await read()
      assert.equal(signed.cash,sample.cash-shopRule.openCost)
      assert.equal(signed.career.shop.opened,true)
      assert.equal(signed.career.shop.capital,shopRule.openCost)
      assert.equal(Object.hasOwn(signed.career.shop,'leaseSeen'),false)
      assert.deepEqual(restore(JSON.stringify(signed)),signed)
      await lease('in')
      assert.ok((await p.locator('#location').innerText()).includes(ct('shopOwn')))
      await hit('#workroom [data-return]')
      if(mobile)await p.setViewportSize(viewport)
      await enter()
    }else{
      await p.waitForSelector('#talk')
      assert.equal((await read()).talk,'cookInvite')
      const accept='#talk [data-do=answer][data-key="0"]'
      for(let i=0;i<12&&!await p.locator(accept).isVisible();i++)await hit('#talk')
      await hit(accept)
      await p.waitForSelector('#talk',{state:'hidden'})
      assert.equal((await read()).career.partner,true)
      await enter()
    }

    const start=await read()
    assert.equal(start.zone,own?'street':'town')
    assert.equal(start.career.partner,!own)
    assert.equal(start.career.shop.opened,own)
    assert.equal(start.career.shop.capital,own?shopRule.openCost:0)
    assert.equal(start.cash,sample.cash-start.career.shop.capital)
    assert.deepEqual(restore(JSON.stringify(start)),start)
    const guest=nextGuest(start,own)
    const dish=guest.favorite.key
    const bill=quoteTable(start,own,dish,own)
    assert.equal(bill.issue,'')
    assert.equal(bill.share,own?0:shopRule.partnerFee)
    assert.ok((await p.locator('.psBrief').innerText()).includes(guest.name))
    if(mobile)await p.setViewportSize({width:667,height:375})
    await hit('#partnerShop [data-dish='+dish+']')
    await hit(own?'#partnerShop [data-market]':'#partnerShop [data-kitchen]')
    assert.ok(await p.locator('#partnerShop').evaluate(el=>el.scrollWidth<=el.clientWidth))
    await next()
    await stage('cook')
    await hit('.wrCook button:nth-child('+({chenDish:1,xuDish:1,bookDish:2,homeDish:1}[dish])+')')
    await next()
    await hit('.wrCook .wrTools:first-child button:first-child')
    await next()
    const target=[3,5,2,6][guest.guest.id-1]
    const range=p.locator('.wrCook input')
    await range.press('Home')
    for(let i=0;i<target;i++)await range.press('ArrowRight')
    await next()
    await stage('serve')
    assert.deepEqual(await read(),start)
    if(mobile)await hit('.psTray')
    else await p.locator('.psPlate').dragTo(p.locator('.psTray'))
    await stage('paid')
    const paid=await read(),shop=paid.career.shop
    assert.equal(paid.career.studios.cook.last.grade,'普通')
    assert.equal(shop.served,1)
    assert.equal(shop[own?'ownCount':'partnerCount'],1)
    assert.deepEqual(shop.remembered,[guest.guest.id])
    assert.equal(shop.receipts,bill.price-bill.share)
    assert.equal(shop.purchases,bill.cost)
    assert.equal(paid.cash,start.cash+bill.net)
    assert.equal(paid.produce[bill.crop],start.produce[bill.crop]-(own?0:bill.amount))
    assert.equal(paid.cooked[dish],(start.cooked[dish]||0)+1)
    assert.equal(paid.minute,start.minute+bill.minutes)
    assert.deepEqual(restore(JSON.stringify(paid)),paid)

    await p.reload()
    await hit('[data-do=continue]')
    if(own)assert.ok((await p.locator('[data-point=ownShop]').innerText()).includes(ct('noteShop')))
    await enter()
    const resumed=await read()
    assert.equal(resumed.cash,paid.cash)
    assert.deepEqual(resumed.career.shop,shop)
    assert.ok((await p.locator('.psBrief').innerText()).includes(nextGuest(resumed,own).name))
    assert.deepEqual(errors,[])
    console.log(viewport.width,own?'东门老街盘铺、现买、经营和读档通过':'面馆邀约、合伙、自带食材分账和读档通过')
  }finally{await p.close()}
}
try{
  for(const mobile of [false,true])for(const own of [false,true])await check(mobile,own)
  for(const shortage of shortages)await check(shortage.mobile,true,shortage)
}finally{await browser.close()}
