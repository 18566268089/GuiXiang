// 让一份身无分文、精力耗尽的普通档从后山采果恢复。--dev 走源码，默认走两份离线包。
import assert from 'node:assert/strict'
import {existsSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {webFile} from '../../tools/web-files.mjs'
import {restore} from '../../src/core/state.mjs'
import {saveKey,opening} from '../../src/data/data.mjs'
import {chapter} from '../../src/debug/gm-chapters.mjs'
import {band,dietRule,foodInfo,foragePoint,mealText} from '../../src/systems/life/diet.mjs'
import {scenes} from '../../src/world/geography.mjs'

const dev=process.argv.includes('--dev')
const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(p=>p&&existsSync(p))
const berry=foodInfo('berry'),sample=chapter('free')
const {x,y}=scenes.hill.points.find(p=>p.id===foragePoint)
Object.assign(sample,{zone:'hill',pos:{x,y},energy:0,satiety:0,cash:0})
assert.deepEqual(restore(JSON.stringify(sample)),sample)
mkdirSync('qa',{recursive:true})

// 中心能点到目标，且整个控件留在视口内。覆盖行囊、状态页和地图的不同遮挡关系。
async function reachable(page,selector){
  const reason=await page.locator(selector).evaluate(el=>{
    const b=el.getBoundingClientRect()
    if(b.width<=0||b.height<=0||b.left<-.5||b.right>innerWidth+.5||b.top<-.5||b.bottom>innerHeight+.5)return '超出视口'
    const hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)
    if(!el.contains(hit))return '中心被遮挡 '+(hit?.outerHTML||'').slice(0,120)
    return ''
  })
  assert.equal(reason,'',selector+' '+reason)
}

async function check(browser,mobile){
  const viewport=mobile?{width:320,height:568}:{width:1366,height:768}
  const p=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,offline:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('requestfailed',r=>errors.push(r.url().slice(0,80)))
  p.setDefaultTimeout(12000)
  const hit=selector=>p.locator(selector)[mobile?'tap':'click']()
  const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),saveKey)
  const shot=step=>p.screenshot({path:'qa/hunger-'+step+'-'+p.viewportSize().width+'.jpg',quality:88})
  const resume=async()=>{await hit('[data-do=continue]');await p.waitForSelector('#hud .meters .satiety')}
  const fruit='[data-point="'+foragePoint+'"]',eat='#satchel [data-do=eat-food][data-key=berry]'
  const rest='.lp-page.condition [data-do=rest]'
  try{
    if(dev)await p.route('http://localhost/**',async route=>{
      const file=await webFile(new URL(route.request().url()).pathname)
      return file?route.fulfill(file):route.abort()
    })
    await p.addInitScript(([k,raw])=>{
      if(!localStorage.getItem(k))localStorage.setItem(k,raw)
      // 这段路线只会点标签和按钮，任何落到画布上的按下或点击都属于穿透。
      for(const event of ['pointerdown','click'])addEventListener(event,e=>{
        if(e.target.id==='game')throw new Error('输入穿透到地图 '+event)
      },true)
    },[saveKey,JSON.stringify(sample)])
    await p.goto(dev?'http://localhost/src/index.html':pathToFileURL(resolve('dist/归乡·新版'+(mobile?'手机':'')+'.html')).href)
    await resume()
    await p.waitForSelector(fruit)
    assert.equal(await p.locator(fruit).innerText(),mealText('pickFruit'))
    assert.equal(await p.locator('.satiety strong').innerText(),band(sample).label)
    await reachable(p,fruit)
    await shot('hill')
    await hit(fruit)
    await p.waitForSelector(fruit,{state:'detached'})
    const picked=await read()
    assert.equal(picked.food.berry,dietRule.berries)
    assert.equal(picked.foragedDay,picked.day)
    assert.equal(picked.cash,0)
    assert.equal(picked.energy,0)
    assert.deepEqual(picked.picked,sample.picked,'采果不应改动首日修缮材料')

    await hit('#hud [data-do=bag]')
    await hit('#satchel [data-pocket=food]')
    await hit('#satchel [data-good="'+berry.name+'"]')
    await reachable(p,eat)
    await shot('bag')
    await hit(eat)
    await p.waitForSelector('#satchel',{state:'detached'})
    const ate=await read()
    assert.equal(ate.food.berry??0,dietRule.berries-1)
    assert.equal(ate.energy,berry.energy)
    assert.equal(ate.satiety,berry.fullness)
    assert.equal(ate.cash,0)
    assert.deepEqual(ate.pos,sample.pos,'操作行囊时不能点击到地图')
    assert.deepEqual(restore(JSON.stringify(ate)),ate)

    await p.reload()
    await resume()
    await p.waitForSelector('#marks [data-point=go-home]')
    assert.equal(await p.locator(fruit).count(),0,'当天续玩不能再次采果')
    assert.deepEqual((await read()).food,ate.food)
    await reachable(p,'#hud .meters')
    await hit('#hud .meters')
    await p.waitForSelector(rest)
    const before=await read()
    const gain=Math.min(opening.energy-before.energy,dietRule.restEnergy)
    assert.equal(await p.locator('.lp-condition strong').innerText(),band(before).label)
    assert.equal(await p.locator(rest+' small').innerText(),mealText('restPreview',{minutes:dietRule.restMinutes,energy:gain}))
    for(const size of mobile?[viewport,{width:568,height:320}]:[viewport]){
      await p.setViewportSize(size)
      assert.ok(await p.locator('.condition .lp-body').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
      for(const target of [rest,'.condition [data-do=bag]','.condition [data-do=profile]'])await reachable(p,target)
      await shot('status')
    }
    await hit(rest)
    await p.waitForSelector('#hud .meters .satiety')
    const rested=await read()
    assert.equal(rested.energy,before.energy+gain)
    assert.ok(Math.abs(rested.minute-before.minute-dietRule.restMinutes)<1e-6)
    assert.ok(Math.abs(rested.satiety-Math.max(0,before.satiety-dietRule.hourly*dietRule.restMinutes/60))<1e-6)
    assert.deepEqual(rested.food,ate.food)
    assert.equal(rested.cash,0)
    assert.equal(rested.zone,sample.zone)
    assert.deepEqual(rested.pos,sample.pos,'点击休息后不能误触地图')
    assert.deepEqual(restore(JSON.stringify(rested)),rested)
    assert.deepEqual(errors,[])
    console.log(viewport.width,'空腹零精力采果、随身吃、续玩防重复、状态与休息通过')
  }finally{await p.close()}
}
const browser=await chromium.launch({headless:true,executablePath})
try{await check(browser,false);await check(browser,true)}finally{await browser.close()}
