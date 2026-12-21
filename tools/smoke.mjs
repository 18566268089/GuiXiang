import {homecoming} from './first-walk.mjs'
import {chromium} from 'playwright-core'
import {existsSync,mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
mkdirSync('qa',{recursive:true})
const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(s=>s&&existsSync(s))
const browser=await chromium.launch({headless:true,executablePath})
const errors=[]
const url=process.env.TEST_URL||pathToFileURL(resolve('dist/归乡.html')).href
async function play(mob){
const width=mob?390:1366,height=mob?844:768
const page=await browser.newPage({viewport:{width,height},isMobile:mob,hasTouch:mob})
const log=e=>{errors.push(e.message);console.error(e)}
page.on('pageerror',log)
page.on('console',m=>{if(m.type()==='error')log(new Error(m.text()))})
page.setDefaultTimeout(3800)
await page.goto(url)
const pic=async name=>{await page.waitForTimeout(360);await page.screenshot({path:'qa/'+name+(mob?'-mobile':'')+'.jpg',quality:88})}
const cmd=async name=>page.locator('[data-cmd="'+name+'"]:visible').first().click()
const opt=async name=>page.locator('.option:visible').filter({hasText:name}).first().click()
const read=()=>page.evaluate(()=>{const a=JSON.parse(localStorage.getItem('liuxi-v1'));return a.slots[a.active]})
await page.waitForTimeout(900);await pic('title')
await cmd('new');await pic('start');await opt('回到老宅')
await homecoming(page,{mobile:mob,pic})
if(mob){
 const box=await page.locator('#joystick').boundingBox()
 const x=box.x+box.width/2,y=box.y+box.height/2
 const c=await page.context().newCDPSession(page)
 const push=(type,touchPoints)=>c.send('Input.dispatchTouchEvent',{type,touchPoints})
 await push('touchStart',[{x,y}]);await push('touchMove',[{x,y:y-46}])
 await page.waitForTimeout(770);await push('touchEnd',[])
 await cmd('interact')
}else{
 await page.keyboard.down('w');await page.waitForTimeout(830);await page.keyboard.up('w')
 await page.keyboard.press('e')
}
await pic('room')
const v=await read()
assert.equal(v.walk.room,'home')
await cmd('bag');await pic('bag');await cmd('close')
await cmd('map');await pic('map');await cmd('close')
await cmd('social');await pic('people');await cmd('close')
await cmd('sleep');await opt('睡到明天');await page.waitForTimeout(180)
assert.equal((await read()).days,1)
await page.reload();await cmd('continue');await page.locator('.game:not(.blocked)').waitFor()
await cmd('news');await pic('news')
await page.close()
console.log((mob?'Touch':'Desktop')+' — home entry, menus, sleep, reload OK')
}
try{for(const mob of (process.env.MOBILE?[true]:[false,true]))await play(mob);assert.deepEqual(errors,[])}
finally{await browser.close()}
