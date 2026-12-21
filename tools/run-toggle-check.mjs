// 用游戏实际写回的坐标比较等长路段。虚拟时钟逐帧推进，不依赖电脑帧率。
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {create} from '../engine.mjs'
import {dialogueState} from '../dialogue.mjs'
import {initJourney} from '../lanes.mjs'
import {read,encode} from '../storage.mjs'
import {current} from './first-walk.mjs'

const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(p=>p&&existsSync(p))
const url=process.env.TEST_URL||pathToFileURL(resolve('dist/归乡.html')).href
const packet=read(),s=create('小满')
dialogueState(s,true)
initJourney(s,false)
s.walk={area:'home',room:'',x:560,y:850,dir:'up',ride:false}
s.home.bike=true
packet.slots[0]=s

const browser=await chromium.launch({headless:true,executablePath})
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}})
 const {clock,keyboard}=page
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(7500)
 if(url.startsWith('file:'))await page.context().setOffline(true)
 await clock.install({time:new Date('2026-01-01T07:00:00Z')})
 await page.goto(url)
 await page.evaluate(raw=>localStorage.setItem('liuxi-v1',raw),encode(packet))
 await page.reload()
 await page.locator('[data-cmd=continue]').click()
 await page.locator('.game:not(.blocked)').waitFor()
 await clock.pauseAt(new Date('2026-01-01T08:00:00Z'))
 await clock.runFor(80)
 const running=async()=>/奔跑/.test(await page.locator('#topbar .loc').innerText())
 const closeTo=(actual,expected,label)=>assert.ok(Math.abs(actual-expected)<.01,label+' '+actual+' / '+expected)
 async function segment(key,change){
  const x=(await current(page)).walk.x
  await keyboard.down(key)
  await clock.runFor(80)
  if(change)await change()
  await clock.runFor(80)
  await keyboard.up(key)
  await clock.runFor(240) // 停下 180 ms 后，walk.mjs 自动保存落脚点。
  return ((await current(page)).walk.x-x)*(key==='ArrowRight'?1:-1)
 }
 assert.equal(await running(),false,'读档默认步行')
 const walk=await segment('ArrowRight')
 const mixed=await segment('ArrowLeft',async()=>{
  await keyboard.down('ShiftLeft')
  await keyboard.down('ShiftLeft') // 同一键未抬起，第二个 keydown 带 repeat。
  await keyboard.up('ShiftLeft')
 })
 assert.equal(await running(),true,'松开左 Shift、停步后仍显示奔跑')
 const run=await segment('ArrowRight')
 assert.ok(walk>0&&run>walk,'奔跑的实际位移应大于步行')
 closeTo(mixed,(walk+run)/2,'按住方向键途中切换，前后各走一半时间')

 await keyboard.press('j')
 await page.locator('.game.blocked').waitFor()
 await keyboard.press('ShiftRight')
 await keyboard.press('Escape')
 await page.locator('.game:not(.blocked)').waitFor()
 closeTo(await segment('ArrowLeft'),run,'暂停时按 Shift 不切换')
 await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
 closeTo(await segment('ArrowRight'),run,'失焦后保留奔跑')
 await keyboard.press('b')
 assert.equal((await current(page)).walk.ride,true)
 await keyboard.press('ShiftLeft')
 await keyboard.press('b')
 closeTo(await segment('ArrowLeft'),run,'骑车时按 Shift 不改变下车后的速度')
 await keyboard.press('ShiftRight')
 closeTo(await segment('ArrowRight'),walk,'再按右 Shift 恢复步行')
 assert.equal(await running(),false,'步行时收起奔跑标识')
 assert.deepEqual(errors,[])
 console.log('Shift 切换与暂停，等时位移（走 / 途中切换 / 跑）',...[walk,mixed,run].map(n=>n.toFixed(2)))
}finally{await browser.close()}
