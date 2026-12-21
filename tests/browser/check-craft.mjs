// 默认检查两份单文件发行包。--dev 只通过开发服白名单读取工作区资源。
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {webFile} from '../../tools/web-files.mjs'
import {saveKey} from '../../src/data/data.mjs'
import {careerRule} from '../../src/data/career.mjs'
import {chapter} from '../../src/debug/gm-chapters.mjs'
import {act,advance,restore,sleep} from '../../src/core/state.mjs'
import {scenes} from '../../src/world/geography.mjs'
import {blueprints} from '../../src/systems/career/craft.mjs'

const dev=process.argv.includes('--dev')
const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(p=>p&&existsSync(p))
const plan=key=>blueprints.find(p=>p.key===key)

// 从点灯后正常过夜、接壶、进镇。只把人物挪到五金铺门口，修壶与学艺都实际操作。
const sample=chapter('town')
function walk(...ids){
  for(const id of ids){
    act(sample,id)
    while(sample.talk){
      const at=[sample.talk,sample.line]
      advance(sample,0)
      assert.notDeepEqual([sample.talk,sample.line],at)
    }
  }
}
walk('go-station','go-home','go-room')
sleep(sample)
walk('go-home','go-farm','chief','go-home','go-station','go-town','go-street')
assert.equal(sample.career.kettle,'leak')
const {x,y}=scenes.street.points.find(p=>p.id==='hardware')
sample.pos={x,y}
assert.deepEqual(restore(JSON.stringify(sample)),sample)

// 屏幕上的木案使用 660 × 300 设计坐标。独立记录圆钉位置，覆盖手机横竖屏命中测试。
const marks={
  wedge:[[239,183],[330,151],[421,119],[512,87],[210,193],[295,193],[380,193],[465,193]],
  grip:[[250,118],[330,151],[410,184],[488,151],[257,110],[366,66],[396,153],[291,148]],
  basket:[[228,156],[330,182],[432,156],[525,182],[224,77],[330,45],[436,77],[501,164]]
}
const browser=await chromium.launch({headless:true,executablePath})
async function check(mobile){
  const viewport=mobile?{width:390,height:844}:{width:1366,height:768}
  const p=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,offline:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('requestfailed',r=>errors.push(r.url().slice(0,80)))
  p.setDefaultTimeout(12000)
  const hit=selector=>p.locator(selector)[mobile?'tap':'click']()
  const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),saveKey)
  const action=()=>hit('#craftBench [data-action]')
  const stage=name=>p.waitForSelector('#craftBench[data-step='+name+']')
  async function make(key){
    const before=await read()
    await action()
    await stage('measure')
    await action()
    await stage('work')
    assert.ok(await p.locator('#craftBench').evaluate(el=>el.scrollWidth<=el.clientWidth&&el.scrollHeight<=el.clientHeight))
    const trace=p.locator('.benchTrace')
    if(mobile){
      for(const [i,[u,v]] of marks[key].entries()){
        if(i===4)await action()
        const {x,y,width,height}=await trace.boundingBox()
        await p.touchscreen.tap(x+u*width/660,y+v*height/300)
      }
    }else if(key==='wedge'){
      const {x,y,width,height}=await trace.boundingBox()
      await p.mouse.move(x+148*width/660,y+215*height/300)
      await p.mouse.down()
      await p.mouse.move(x+512*width/660,y+87*height/300)
      await p.mouse.up()
      await action()
      for(let i=0;i<4;i++)await p.keyboard.press('ArrowRight')
    }else for(let i=0;i<9;i++)await p.keyboard.press('e')
    await stage('measure')
    const gauge=p.locator('.wrMeasure input')
    assert.equal(await gauge.inputValue(),'0')
    for(let i=0;i<({wedge:7,grip:2,basket:5}[key]);i++)await gauge.press('ArrowRight')
    await action()
    await stage('finish')
    assert.deepEqual(await read(),before)
    await action()
    await stage('done')
    const after=await read()
    assert.equal(after.career.studios.craft.last.grade,'普通')
    assert.equal(after.cash,before.cash-plan(key).cost+plan(key).pay)
    assert.equal(after.minute,before.minute+plan(key).minutes)
    assert.equal(after.career.made[key],(before.career.made[key]||0)+1)
    assert.deepEqual(restore(JSON.stringify(after)),after)
    await action()
  }
  try{
    if(dev)await p.route('http://localhost/**',async route=>{
      const file=await webFile(new URL(route.request().url()).pathname)
      return file?route.fulfill(file):route.abort()
    })
    await p.addInitScript(([k,v])=>{if(!localStorage.getItem(k))localStorage.setItem(k,v)},[saveKey,JSON.stringify(sample)])
    await p.goto(dev?'http://localhost/src/index.html':pathToFileURL(resolve(mobile?'dist/归乡·新版手机.html':'dist/归乡·新版.html')).href)
    await hit('[data-do=continue]')
    await hit('[data-point=hardware]')
    await p.waitForSelector('#talk')
    const answer='#talk [data-do=answer][data-key="0"]'
    for(let i=0;i<32&&(await read()).talk;i++)await hit(await p.locator(answer).isVisible()?answer:'#talk')
    await hit('#workroom [data-spot="1"]')
    await stage('pick')
    const repaired=await read()
    assert.equal(repaired.career.kettle,'fixed')
    assert.equal(repaired.career.apprentice,true)
    assert.equal(repaired.cash,sample.cash-careerRule.repairFee)
    assert.equal(await p.locator('#craftBench [data-plan]:visible').count(),1)
    await make('wedge')
    await hit('[data-plan=grip]')
    await action()
    const learned=await read()
    assert.equal(learned.cash,repaired.cash-plan('grip').fee)
    assert.deepEqual(learned.career.plans,['wedge','grip'])
    await hit('#craftBench [data-exit]')
    await p.reload()
    await hit('[data-do=continue]')
    await hit('[data-point=hardware]')
    await hit('#workroom [data-spot="1"]')
    await stage('pick')
    assert.deepEqual((await read()).career,learned.career)
    if(mobile)await p.setViewportSize({width:667,height:375})
    await hit('[data-plan=grip]')
    await action()
    await stage('measure')
    await action()
    await stage('work')
    await hit('#craftBench [data-leave]')
    assert.equal((await read()).cash,learned.cash)
    assert.deepEqual((await read()).career.made,{wedge:1})
    await make('grip')
    await hit('[data-plan=basket]')
    await action()
    await make('basket')
    await make('basket')
    const sold=await read()
    assert.deepEqual(sold.career.made,{wedge:1,grip:1,basket:2})
    assert.equal(sold.cash,learned.cash-plan('grip').cost-plan('basket').fee+2*(plan('basket').pay-plan('basket').cost))
    assert.deepEqual(errors,[])
    console.log(viewport.width,'五金铺修壶、学艺、制楔、图纸续玩、护套取消与安装、竹筐重复交货通过')
  }finally{await p.close()}
}
try{await check(false);await check(true)}finally{await browser.close()}
