// node legacy/tests/supper-browser.mjs   独立验证饭桌操作。手势通过浏览器输入，测试不改进度和存档。
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'

const bundle=await build({stdin:{contents:`
 import {playSupper} from './supper-play.mjs'
 import {loadAtlas} from './artwork.mjs'
 window.startSupper=(k,reduce)=> {
  window.result=[]
  window.finishSupper=playSupper(k,v=>window.result.push(v),reduce)
 }
 loadAtlas().then(()=>window.ready=true)`,resolveDir:process.cwd()+'/legacy'},bundle:true,format:'iife',write:false})
const executablePath=process.env.CHROME_PATH||['C:/Program Files/Google/Chrome/Application/chrome.exe',
 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium','/usr/bin/google-chrome'].find(existsSync)
const browser=await chromium.launch({headless:true,executablePath})
try{
 for(const [width,height] of [[1280,850],[360,812],[812,375]]){
  const mobile=width<1000,errors=[]
  const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile})
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/*',route=>{
   const rel=new URL(route.request().url()).pathname.slice(1)
   const file=rel.startsWith('art/')?'assets/atlas/'+rel.slice(4):'legacy/'+rel
   if(rel==='index.html')return route.fulfill({body:`<!DOCTYPE html><html lang="zh-CN">
    <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <link rel="stylesheet" href="style.css"><link rel="stylesheet" href="supper.css">
    <div id="root"><button id="test">开始</button></div><script src="game.js"></script></html>`,contentType:'text/html'})
   if(rel==='game.js')return route.fulfill({body:bundle.outputFiles[0].text,contentType:'application/javascript'})
   if(/^(?:style\.css|supper\.css|art\/[a-zA-Z0-9]+\.webp)$/.test(rel)&&existsSync(file))return route.fulfill({path:file})
   return route.abort()
  })
  await page.goto('http://localhost:45679/index.html')
  await page.waitForFunction(()=>window.ready)
  page.setDefaultTimeout(4000)
  const touch=mobile?await page.context().newCDPSession(page):null
  const root=page.locator('#supper-play'),canvas=root.locator('canvas')
  const tap=selector=>mobile?root.locator(selector).tap():root.locator(selector).click()
  const start=async kind=>{
   await page.locator('#test').focus()
   await page.evaluate(([k,reduce])=>window.startSupper(k,reduce),[kind,mobile])
   assert(await page.locator('#root').evaluate(el=>el.inert))
   const box=await root.locator('.supper-page').boundingBox()
   assert(box.x>=0&&box.y>=0&&box.x+box.width<=width+1&&box.y+box.height<=height+1,JSON.stringify(box))
  }
  const finish=async ok=>{
   await root.waitFor({state:'detached'})
   assert.deepEqual(await page.evaluate(()=>window.result),[ok])
   assert.equal(await page.evaluate(()=>document.activeElement.id),'test')
   assert(!await page.locator('#root').evaluate(el=>el.inert))
  }
  const shot=async step=>{
   assert.equal(await root.getAttribute('data-step'),step)
   await page.waitForTimeout(50)
   await page.screenshot({path:'qa/supper-play-'+step+'-'+width+'.jpg',quality:90})
  }
  const drag=async path=>{
   const b=await canvas.boundingBox()
   for(const [i,[a,v]] of path.entries()){
    const x=b.x+b.width*a/760,y=b.y+b.height*v/400
    if(touch)await touch.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[{x,y}]})
    else{
     await page.mouse.move(x,y)
     if(!i)await page.mouse.down()
    }
   }
   if(touch)await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
   else await page.mouse.up()
  }
  await start('cook');await shot('cut')
  for(const x of [465,370,275])await drag([[x,136],[x,180],[x,257],[x,295]])
  await shot('mix')
  await drag(Array.from({length:37},(_,n)=>[380+Math.cos(n*Math.PI/18)*135,198+Math.sin(n*Math.PI/18)*135]))
  await shot('plate')
  await drag([[218,209],[342,198],[423,199],[542,206]])
  await finish(true)
  await start('wash');await shot('wash')
  for(const x of [241,519])await drag([0,75,0,-75,0,75,0,-75,0].map(dx=>[x+dx,200]))
  await finish(true)
  await start('cook');await tap('.supper-do')
  if(mobile)await tap('.supper-exit')
  else await page.keyboard.press('Escape')
  await finish(false)
  await start('cook')
  for(let i=0;i<7;i++){
   if(mobile)await tap('.supper-do')
   else await page.keyboard.press('Space')
  }
  await finish(true)
  await start('wash')
  for(let i=0;i<4;i++)await page.keyboard.press('Enter')
  await finish(true)
  assert.deepEqual(errors,[])
  await page.close()
  console.log(width+'×'+height+'  切、拌、装、洗、取消与辅助操作通过')
 }
}finally{await browser.close()}
