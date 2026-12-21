import {homecoming} from './first-walk.mjs'
// 独立临时用户目录。通过控件导出备份、导入和刷新，覆盖浏览器剩余容量不足。
import {chromium} from 'playwright-core'
import {existsSync} from 'node:fs'
import {readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(s=>s&&existsSync(s))
const browser=await chromium.launch({executablePath,headless:true})
try{
 const page=await browser.newPage()
 page.setDefaultTimeout(5000)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 const cmd=k=>page.locator('[data-cmd="'+k+'"]:visible').first().click()
 const opt=k=>page.locator('.option:visible').filter({hasText:k}).first().click()
 const days=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('liuxi-v1')).slots[0].days)
 async function upload(buffer){
  const chooser=page.waitForEvent('filechooser')
  await opt('导入存档文件')
  await (await chooser).setFiles({name:'备份.json',mimeType:'application/json',buffer})
  await opt('确定')
 }
 const current=process.env.TEST_URL||pathToFileURL(resolve('dist/归乡.html')).href
 const legacy=process.env.LEGACY_FILE
 await page.goto(legacy?pathToFileURL(resolve(legacy)).href:current)
 await cmd('new');await opt('回到老宅')
 if(!legacy||await page.locator('.storyCard').count())await homecoming(page,{skip:true})
 await cmd('settings');await opt('已有存档')
 const pending=page.waitForEvent('download')
 await opt('导出全部存档')
 const file=await pending
 const original=await readFile(await file.path())
 assert.equal(JSON.parse(original).slots[0].days,0)
 if(legacy){
   await page.goto(current)
   await cmd('slots')
   await upload(original)
   await page.locator('#note.show').filter({hasText:'已读入存档'}).waitFor()
   await page.reload()
   const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('liuxi-v1')).slots[0])
   for(const field of ['name','days','walk','money','bag','home','business']){
     assert.deepEqual(saved[field],JSON.parse(original).slots[0][field],field)
   }
   const old=JSON.parse(original).slots[0].social
   for(const [key,value] of Object.entries(old))if(key!=='byId'&&key!=='version')assert.deepEqual(saved.social[key],value,key)
   for(const [id,value] of Object.entries(old.byId))assert.deepEqual(saved.social.byId[id],value,id)
   assert.equal(Object.keys(saved.social.byId).length,32)
   await cmd('continue')
   await page.locator('.game:not(.blocked)').waitFor()
   await cmd('settings');await opt('已有存档')
   console.log('旧版导出、新版导入后，位置、物品、家园、经营和关系记录一致')
 }
 await cmd('close')
 await cmd('sleep');await opt('睡到明天')
 await page.reload()
 assert.equal(await days(),1)
 await cmd('slots')
 const large=JSON.parse(original)
 large.books.push({title:'容量边界',text:'v'.repeat(5700000)})
 await upload(Buffer.from(JSON.stringify(large)))
 await page.locator('#note.show').filter({hasText:'未替换原有进度'}).waitFor()
 assert.equal(await days(),1)
 await page.reload()
 assert.equal(await days(),1)
 await cmd('slots')
 await upload(original)
 await page.locator('#note.show').filter({hasText:'已读入存档'}).waitFor()
 await page.reload()
 assert.equal(await days(),0)
 await cmd('continue')
 await page.locator('.game:not(.blocked)').waitFor()
 assert.deepEqual(errors,[])
 console.log('真实下载、超容量导入保留原档、正常恢复备份、重载通过')
}finally{await browser.close()}
