// 从标题新建，鼠标点地移动。只读游戏地图红点与可用的现场交互，不修改角色坐标。
import {chromium} from 'playwright-core'
import {existsSync,mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {homecoming,aim,current,finishTalk} from './first-walk.mjs'
import assert from 'node:assert/strict'
const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(s=>s&&existsSync(s))
const browser=await chromium.launch({executablePath,headless:true})
const width=1366,height=768
const page=await browser.newPage({viewport:{width,height}})
const errors=[]
mkdirSync('qa',{recursive:true})
page.setDefaultTimeout(4800)
page.on('pageerror',e=>errors.push(e.message))
const cmd=k=>page.locator('[data-cmd="'+k+'"]:visible').first().click()
const opt=k=>page.locator('.option:visible').filter({hasText:k}).first().click()
const snap=async k=>{await page.waitForTimeout(470);await page.screenshot({path:'qa/roam-'+k+'.jpg',quality:90})}
const interact=()=>page.keyboard.press('e')
try{
 await page.goto(process.env.TEST_URL||pathToFileURL(resolve('dist/归乡.html')).href)
 await cmd('new');await opt('回到老宅')
 await homecoming(page)
 const p=(await current(page)).walk
 await cmd('business');await opt('巷口小食堂')
 assert.deepEqual((await current(page)).walk,p)
 await aim(page,744,718,'收获')
 await interact()
 assert.equal((await current(page)).bag.时蔬,4)
 await aim(page,639,857)
 await aim(page,597,942)
 await aim(page,585,1036,'去河埠')
 await interact()
 assert.equal((await current(page)).walk.area,'river')
 await aim(page,577,374,'晾着的照片')
 await interact();await finishTalk(page)
 assert.equal((await current(page)).dialogue.print,'keep')
 await snap('river')
 await cmd('journal');await page.locator('.storyPhoto img').waitFor();await snap('journal');await cmd('close')
 // 河埠上午有一群街坊在码头前散步。沿长椅东边的空地南下，再顺下游桥面往东。
 await aim(page,430,508)
 await aim(page,430,632)
 await aim(page,677,743)
 await aim(page,820,760)
 await aim(page,1020,760)
 await snap('bridge')
 await aim(page,1210,760,'去木桥')
 await interact()
 assert.equal((await current(page)).walk.area,'street')
 await aim(page,434,490,'进巷口食堂')
 await snap('street')
 await interact()
 assert.equal((await current(page)).walk.room,'street')
 assert.equal((await current(page)).journey.goal.id,'food')
 await page.reload();await cmd('continue')
 await page.locator('#guide').filter({hasText:'灶台'}).waitFor()
 await snap('kitchen')
 assert.deepEqual(errors,[])
 console.log('首日从老宅出发，标记老街、收获、到河边、走过下游桥、进店通过')
}catch(e){
 await snap('error')
 console.error((await page.innerText('body')).slice(0,270))
 throw e
}finally{await browser.close()}
