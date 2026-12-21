// 手机开场回归。每个用例独立打开离线包或 TEST_URL，只在浏览器图片接口注入故障。
import {chromium} from 'playwright-core'
import {existsSync,statSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'

const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(p=>p&&existsSync(p))
const urls=process.env.TEST_URL?[process.env.TEST_URL]:['归乡.html','归乡·手机.html'].map(name=>pathToFileURL(resolve('dist',name)).href)
const browser=await chromium.launch({headless:true,executablePath})

function inject({mode,bytes}){
 const proto=HTMLImageElement.prototype
 const probe=window.loadProbe={attempts:0,broken:mode==='persistent',errors:0,loaded:0}
 if(mode==='missing')delete proto.decode
 if(mode==='reject')proto.decode=()=>Promise.reject(new DOMException('decode rejected','EncodingError'))
 // 原包内嵌 WebP，手机包内嵌 PNG/JPEG。通过同张图片的原始字节数识别 Blob 重试。
 const treeUrl=()=>window.ART?.trees
 const treePath=/(?:^|\/)trees\.(?:webp|png|jpe?g)(?:[?#]|$)/i
 function treeBytes(){
  const data=treeUrl()
  if(!data?.startsWith('data:'))return bytes
  const size=data.length-data.indexOf(',')-1
  return size*3/4-(data.endsWith('==')?2:data.endsWith('=')?1:0)
 }
 const blobUrls=new Set()
 const createURL=URL.createObjectURL.bind(URL)
 URL.createObjectURL=file=>{
  const id=createURL(file)
  if(file.size===treeBytes())blobUrls.add(id)
  return id
 }
 const src=Object.getOwnPropertyDescriptor(proto,'src')
 Object.defineProperty(proto,'src',{...src,set(value){
  const tree=value===treeUrl()||blobUrls.has(value)||(!String(value).startsWith('data:')&&treePath.test(value))
  if(tree){
   probe.attempts++
   this.addEventListener('error',()=>probe.errors++,{once:true})
   this.addEventListener('load',()=>probe.loaded++,{once:true})
   // 让浏览器自己发出 error 事件，模拟该图首次或每次读取失败。
   if(probe.broken||mode==='once'&&probe.attempts===1)value='data:image/png;base64,AA=='
  }
  src.set.call(this,value)
 }})
}

async function run(url,mode){
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(12000)
 const story=page.locator('.storyCard .storyText')
 const failure=page.locator('#note.show').filter({hasText:/失败|无法|\btrees\b/})
 const enter=page.locator('.option').filter({hasText:'回到老宅'})
 try{
  if(url.startsWith('file:'))await page.context().setOffline(true)
  await page.addInitScript(inject,{mode,bytes:statSync('assets/atlas/trees.webp').size})
  await page.goto(url)
  await page.locator('[data-cmd=new]').tap()
  await enter.tap()
  await story.or(failure).first().waitFor()
  if(mode==='persistent'){
   await failure.waitFor()
   const reason=await failure.innerText()
   const prior=await page.evaluate(()=>window.loadProbe.attempts)
   assert.ok(prior>0,'未模拟到 trees')
   assert.ok(await enter.isEnabled(),'失败后原开场按钮应能使用')
   await page.evaluate(()=>{window.loadProbe.broken=false})
   await enter.tap()
   await page.waitForFunction(n=>window.loadProbe.attempts>n,prior,{timeout:4500})
   assert.match(reason,/\btrees(?:\.(?:webp|png|jpe?g))?\b/i,'报错应明确指出失败图片')
  }
  await story.waitFor()
  const probe=await page.evaluate(()=>window.loadProbe)
  assert.ok(probe.loaded>0,'春树应真实加载')
  if(mode==='once'||mode==='persistent')assert.ok(probe.errors>0&&probe.attempts>=2,'故障应被重试')
  assert.ok((await story.innerText()).trim(),'开场对白应有可见文字')
  assert.deepEqual(errors,[])
  console.log(mode,'手机进入开场',probe)
 }catch(e){
  console.error(mode,await page.locator('#note').innerText(),await page.evaluate(()=>window.loadProbe),errors)
  throw e
 }finally{await page.close()}
}

try{
 const failed=[]
 for(const url of urls){
  const name=decodeURIComponent(new URL(url).pathname.split('/').at(-1))||'Web'
  console.log(name)
  for(const mode of ['persistent','missing','reject','once']){
   try{await run(url,mode)}catch(e){failed.push(name+' '+mode+' '+e.message.split('\n')[0])}
  }
 }
 assert.deepEqual(failed,[])
}finally{await browser.close()}
