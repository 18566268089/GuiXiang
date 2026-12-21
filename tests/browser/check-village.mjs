import {chromium} from 'playwright-core'
import {existsSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {saveKey} from '../../src/data/data.mjs'
import {cookToTable} from './village-cook-input.mjs'
const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(p=>p&&existsSync(p))
const browser=await chromium.launch({headless:true,executablePath})
mkdirSync('qa',{recursive:true})
async function test(mobile){
 const width=mobile?390:1366,height=mobile?844:768
 const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1,offline:true})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.log(width,e.message)})
 page.setDefaultTimeout(12000)
 const url=pathToFileURL(resolve(mobile?'dist/归乡·新版手机.html':'dist/归乡·新版.html')).href
 const get=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),saveKey)
 const wait=async (key,value)=>page.waitForFunction(([k,field,v])=>JSON.parse(localStorage.getItem(k))?.[field]===v,[saveKey,key,value])
 const shoot=async n=>{
  await page.waitForTimeout(200)
  await page.screenshot({path:'qa/village-'+n+'-'+width+'.jpg',quality:88})
 }
 const hit=async sel=>mobile?page.locator(sel).tap():page.locator(sel).click()
 const guide=async (key,v)=>{
  await page.waitForTimeout(460);await hit('#guide');await wait(key,v)
 }
 const chat=async name=>{
   await wait('talk',name)
   await page.waitForSelector('#talk')
   const limit=22
   for(let i=0;i<limit;i++){
    if((await get()).talk!==name)return
    if(await page.locator('.answers button').first().isVisible())await hit('.answers button:last-child')
    else if(mobile)await page.touchscreen.tap(190,640)
    else await page.keyboard.press('Space')
   }
   throw Error('谈话没有结束 '+name)
 }
 const task=async (name,n)=>{
   await page.waitForTimeout(510)
   await hit('#guide')
   await page.waitForSelector('#v-action')
   await shoot(name)
   for(let i=0;i<n;i++){
     if(mobile)await hit('.va-assist')
     else await page.keyboard.press('e')
     await page.waitForTimeout(490)
   }
   await page.locator('#v-action').waitFor({state:'detached'})
 }
 try{
   await page.goto(url)
   await page.waitForSelector('[data-do=start]')
   await shoot('title')
   await hit('[data-do=start]')
   await shoot('arrival')
   await chat('arrival');await shoot('station')
   if(!mobile)await page.keyboard.press('Shift')
   await guide('zone','home');await shoot('home')
   await guide('talk','door');await shoot('chief')
   await chat('door')
   await hit('[data-do=map]');await shoot('map')
   await hit('[data-key=center]');assert.equal(await page.locator('#notice').textContent(),'先修缮房屋吧。')
   await hit('.folio [data-do=close]')
   await guide('zone','hill');await shoot('hill')
   for(let i=1;i<=4;i++){
    await page.waitForTimeout(580)
    await hit('#guide')
    await page.waitForFunction(([key,n])=>JSON.parse(localStorage.getItem(key)).picked.length===n,[saveKey,i])
   }
   await page.waitForTimeout(510);await hit('[data-do=bag]');await shoot('bag');await hit('#satchel [data-do=close]')
   await page.reload();await hit('[data-do=continue]')
   assert.equal((await get()).picked.length,4)
   await guide('zone','home')
   await task('repair',4)
   await chat('hungry');await shoot('night')
   await hit('#guide')
   await page.waitForSelector('#field.scene-cook')
   await shoot('stove')
   await hit('#field [data-do=prepare][data-key=egg]')
   await shoot('cook')
   await cookToTable(page,mobile)
   assert.equal((await get()).lastMeal,0)
   await hit('#eat [data-do=eat]')
   await chat('night')
   await guide('talk','dawn');await chat('dawn')
   await guide('talk','morning');await chat('morning')
   await guide('talk','field');await chat('field');await shoot('field')
   for(const name of ['seed','water','taught']){await guide('talk',name);await chat(name)}
   await shoot('free')
   await guide('zone','home');await guide('talk','teacher')
   await shoot('teacher');await chat('teacher');await shoot('pond')
   assert.equal((await get()).answer,1)
   await guide('zone','home');await guide('zone','room')
   await hit('#guide');await hit('[data-do=yes]')
   await wait('day',3)
   await guide('zone','home');await guide('zone','farm');await shoot('ripe')
   await guide('talk','first');await chat('first');await chat('kettle')
   assert.equal((await get()).produce.菜心,2)
   await hit('[data-do=bag]');await shoot('harvest');await hit('#satchel [data-do=close]')
   assert.deepEqual(errors,[])
   console.log(width,'两日剧情、重载和第三天收获通过')
 }catch(e){
   console.error(width,e.message,await page.locator('body').innerText().then(t=>t.slice(0,260)))
   await shoot('failed')
   throw e
 }finally{await page.close()}
}
try{
 const results=await Promise.allSettled([test(false),test(true)])
 if(results.some(r=>r.status==='rejected'))process.exitCode=1
}finally{await browser.close()}
