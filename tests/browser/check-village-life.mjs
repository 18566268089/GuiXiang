// 走完首日后续的买卖、赠礼和换设备。前两天的实际按键和触屏路径由 check-village 验证。
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {newGame,advance,act,doWork,sleep,restore} from '../../src/core/state.mjs'
import {materials,saveKey} from '../../src/data/data.mjs'
const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(p=>p&&existsSync(p))
const browser=await chromium.launch({headless:true,executablePath})
const errors=[]
function morning(){
 const s=newGame()
 function finish(){while(s.talk)advance(s,0)}
 function steps(...items){for(const id of items){act(s,id);finish()}}
 finish()
 steps('go-home','chief','go-hill',...materials,'go-home','go-room')
 doWork(s,'repair');finish();doWork(s,'cook');finish()
 steps('bed','go-home','go-farm','plot0','plot0','plot0','go-home','go-center','go-home','go-room')
 sleep(s)
 steps('go-home','go-farm','plot0')
 assert.equal(s.day,3)
 return s
}
const page=await browser.newPage({viewport:{width:1366,height:768},hasTouch:true})
page.setDefaultTimeout(10000)
page.on('pageerror',e=>errors.push(e.message))
page.on('response',r=>{if(!r.ok()&&r.status()!==302)errors.push([r.url(),r.status()])})
const state=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),saveKey)
const click=sel=>page.locator(sel).click()
const wait=async (key,value)=>page.waitForFunction(([k,field,v])=>JSON.parse(localStorage.getItem(k))?.[field]===v,[saveKey,key,value])
async function finish(name){
 await wait('talk',name)
 for(let i=0;i<24&&(await state()).talk;i++)await page.keyboard.press('Space')
 assert.equal((await state()).talk,'')
}
let server
try{
 if(process.argv.includes('--dev')){
   server=spawn(process.execPath,['tools/serve.mjs','4189','--village'],{windowsHide:true})
   await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw new Error('本地服务未启动')})])
 }
 await page.goto(server?'http://127.0.0.1:4189/':pathToFileURL(resolve('dist/归乡·新版.html')).href)
 await page.waitForSelector('[data-do=start]')
 await page.setInputFiles('#file',{name:'village.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(morning()))})
 await wait('zone','farm')
 await page.keyboard.press('b')
 await page.locator('#hud .loc').filter({hasText:'骑行'}).waitFor()
 await page.keyboard.press('b')
 await page.keyboard.press('Shift')
 await click('#packet')
 await click('[data-do=seed][data-key=南瓜]')
 assert.equal((await state()).seed,'南瓜')
 // 从田里挑菜回屋，再从灶台返回行囊去田边。跨区行走和选菜都不应提前扣菜。
 await page.keyboard.press('i')
 await click('#satchel [data-pocket=food]')
 await click('#satchel [data-good=菜心]')
 await click('#satchel [data-do=pack-cook]')
 await page.waitForSelector('#field [data-do=prepare][data-key=菜心]')
 assert.equal((await state()).zone,'room')
 await page.keyboard.press('Escape')
 await page.waitForSelector('#satchel [data-good=菜心][aria-pressed=true]')
 await click('#satchel [data-do=pack-crate]')
 await page.waitForSelector('.crate .pickedGoods[data-do=pack][data-key=菜心]')
 assert.equal((await state()).zone,'farm')
 assert.equal((await state()).produce.菜心,2)
 await click('[data-do=pack]')
 await click('[data-do=unpack]')
 await click('[data-do=pack]')
 await click('.crate [data-do=close].primary')
 assert.equal((await state()).crate.菜心,1)
 await page.keyboard.press('i')
 await click('#satchel [data-good=菜心]')
 await click('#satchel [data-do=pack-gift]')
 await finish('echo')
 assert.equal((await state()).produce.菜心,1)
 await page.keyboard.press('i')
 await click('#satchel [data-good=菜心]')
 await click('#satchel [data-do=pack-gift]')
 await click('.gift .pickedGoods[data-do=gift][data-key=菜心]')
 await finish('gift')
 assert.equal((await state()).giftDay,3)
 await click('#guide');await wait('zone','home')
 await click('#guide');await wait('zone','room')
 await click('#guide');await click('[data-do=yes]')
 await finish('notice')
 await wait('day',4)
 assert.equal((await state()).cash,morning().cash+4)
 await click('#guide');await wait('zone','home')
 await click('[data-point=go-center]');await wait('zone','center')
 await click('[data-point=teacher]')
 await finish('reply')
 assert.equal((await state()).seeds.南瓜,2)
 await page.setViewportSize({width:844,height:390})
 await click('#tools [data-do=map]')
 const [download]=await Promise.all([page.waitForEvent('download'),click('.map [data-do=save]')])
 assert.equal(restore(await readFile(await download.path(),'utf8')).day,4)
 await click('.folio [data-do=close]')
 await click('#tools [data-do=settings]')
 await click('[data-op=home]')
 await page.waitForSelector('[data-do=continue]')
 await click('[data-do=continue]')
 await wait('zone','center')
 await page.waitForSelector('[data-vkey=bike]:visible')
 assert.deepEqual(errors,[])
 console.log('存档导入导出、骑车、选种、装筐取回、赠菜、第四天结算与回礼、横屏回标题和续玩通过。')
} catch(e){
 console.error(await page.locator('body').innerText().then(t=>t.slice(0,300)),errors)
 await page.screenshot({path:'qa/village-life-issue.jpg'})
 throw e
}finally{server?.kill();await browser.close()}
