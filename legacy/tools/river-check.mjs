// 不拍照、不开店。老宅独处 → 实走河堤 → 翌日挂相片。所有选择和移动均走正常输入。
import {chromium} from 'playwright-core'
import {existsSync,mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {homecoming,aim,current,finishTalk} from './first-walk.mjs'
import assert from 'node:assert/strict'
const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(p=>p&&existsSync(p))
const browser=await chromium.launch({executablePath,headless:true})
mkdirSync('qa',{recursive:true})
try{
 const page=await browser.newPage({viewport:{width:1366,height:768}})
 const errors=[]
 page.setDefaultTimeout(8000)
 page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
 const cmd=k=>page.locator('[data-cmd="'+k+'"]:visible').first().click()
 const opt=k=>page.locator('.option:visible').filter({hasText:k}).first().click()
 const pic=async k=>{await page.waitForTimeout(450);await page.screenshot({path:'qa/river4-'+k+'.jpg',quality:92})}
 const interact=()=>page.keyboard.press('e')
 const room=async(x,y,t)=>{
  const z=768/660
  await page.mouse.click(683+(x-400)*z,384+(y-272)*z)
  await page.locator('#hot').filter({hasText:t}).waitFor()
  await page.waitForTimeout(870)
  await interact()
 }
 try{
  await page.goto(process.env.TEST_URL||pathToFileURL(resolve('dist/归乡.html')).href)
  await cmd('new');await opt('回到老宅');await homecoming(page,{skip:true})
  await room(310,327,'和白梨说说话')
  await finishTalk(page,2);await pic('covered')
  assert.equal((await current(page)).supper.meal,'alone')
  await interact();await finishTalk(page,3)
  assert.equal((await current(page)).supper.meal,'returned')
  await cmd('journal');await opt('换件事做');await opt('帮小桥拎一段')
  await room(400,493,'出门')
  assert.equal((await current(page)).walk.room,'')
  await aim(page,593,945)
  await aim(page,585,1036,'去河埠')
  await interact()
  assert.equal((await current(page)).walk.area,'river')
  await aim(page,467,412)
  await aim(page,447,556,'帮小桥拎一段')
  await interact();await finishTalk(page);await pic('bag')
  assert.equal((await current(page)).supper.walk,'carry')
  await aim(page,316,606,'放下包')
  await interact();await finishTalk(page)
  assert.equal((await current(page)).supper.walk,'bag')
  await cmd('sleep');await opt('睡到明天')
  await page.reload();await cmd('continue')
  await page.locator('#guide').filter({hasText:'照片'}).waitFor()
  await aim(page,659,862,'拆开小桥');await pic('letter')
  await interact();await finishTalk(page)
  const s=await current(page)
  assert.equal(s.supper.walk,'station')
  assert.equal(s.dialogue.photo,'skip')
  assert.equal(Object.keys(s.business.shops).length,0)
  assert.ok(!s.supper.seat)
  assert.deepEqual(errors,[])
  await cmd('journal');await opt('翻看手记')
  assert.match(await page.locator('#sheet').innerText(),/候车室/)
  await pic('keepsake')
  console.log('新档独处、还碗、拎包、抵达回水湾、隔日读档收片、候车室留念通过')
 }catch(e){
  await pic('error')
  console.error((await page.innerText('body')).slice(0,320),(await current(page)).walk)
  throw e
 }
}finally{await browser.close()}
