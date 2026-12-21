// 在独立的浏览器环境中通过正式存档加载同一位置的四季、雨天和夜景，便于人工比色。
import {chromium} from 'playwright-core'
import {existsSync,mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {create,date} from '../engine.mjs'
import {encode,read} from '../storage.mjs'
import {start} from '../terrain.mjs'

const executablePath = [process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(p=>p&&existsSync(p))
const browser=await chromium.launch({headless:true,executablePath})
const url=process.env.TEST_URL||pathToFileURL(resolve('dist/归乡.html')).href
mkdirSync('qa',{recursive:true})
try{
 const errors=[]
 const page=await browser.newPage({viewport:{width:1180,height:690}})
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(6500)
 for(const [shot,days,weather,minute] of [
   ['spring',0,'晴',540],['summer',3,'晴',540],['autumn',6,'晴',540],['winter',9,'雪',540],
   ['rain',1,'雨',540],['night',0,'晴',1220],
 ]){
  // 先退出当前局，避免 pagehide 把上一个场景的位置写回新样本。
  await page.goto(url)
  const data=read(),s=create('小满')
  s.walk=start()
  s.days=days;s.minute=minute
  for(s.seed=1;s.seed<=500&&date(s).weather!==weather;s.seed++){}
  assert.equal(date(s).weather,weather)
  data.slots[0]=s
  await page.evaluate(raw=>localStorage.setItem('liuxi-v1',raw),encode(data))
  await page.reload()
  await page.locator('[data-cmd="continue"]').click()
  await page.locator('.game:not(.blocked)').waitFor()
  const clock=await page.locator('.calendar').innerText()
  assert.ok(clock.includes(date(s).season)&&clock.includes(weather),shot+' 显示 '+clock)
  await page.waitForTimeout(360)
  await page.screenshot({path:'qa/light-'+shot+'.jpg',quality:92})
  console.log('已渲染',shot,clock.replaceAll('\n',' '))
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
