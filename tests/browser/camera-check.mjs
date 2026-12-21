// 纯本地相机测试。模拟同源画面、鼠标与移动触屏。
import {chromium} from 'playwright-core'
import {existsSync} from 'node:fs'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {build} from 'esbuild'
const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(f=>f&&existsSync(f))
const {outputFiles}=await build({
  entryPoints:['src/ui/camera.mjs'],bundle:true,write:false,format:'iife',globalName:'photo'
})
const css=(await Promise.all(['style','camera'].map(name=>readFile('src/ui/styles/'+name+'.css','utf8')))).join('\n')
const cover=await readFile('assets/atlas/cover.webp','base64')
const browser=await chromium.launch({headless:true,executablePath})
const errors=[]
try{
  const p=await browser.newPage({viewport:{width:1366,height:768},hasTouch:true,isMobile:true})
  p.on('pageerror',err=>errors.push(err.message))
  p.setDefaultTimeout(3400)
  await p.route('**/*',route=>route.fulfill({status:200,contentType:'text/html',
    body:'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+css+'</style><canvas></canvas>'}))
  await p.goto('https://camera.test/')
  await p.addScriptTag({content:outputFiles[0].text})
  await p.evaluate(async cover=>{
    const image=new Image()
    image.src='data:image/webp;base64,'+cover
    await image.decode()
    window.openLens=()=>{
      const c=document.querySelector('body > canvas')
      c.width=innerWidth;c.height=innerHeight
      const k=Math.max(c.width/image.width,c.height/image.height)
      c.getContext('2d').drawImage(image,(c.width-k*image.width)/2,0,k*image.width,k*image.height)
      photo.openCamera(c,{day:1,zone:'home',night:false},{close:()=>{},onPhoto:()=>{}})
    }
  },cover)
  const click=key=>p.locator('[data-photo='+key+']').click()
  const shot=async key=>{if(process.env.CAMERA_PICS)await p.screenshot({path:'qa/v-camera-'+key+'.jpg'})}
  const open=()=>p.evaluate(()=>openLens())
  const album=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('guixiang.village.album.1')||'[]').length)
  const sheet=p.locator('#v-camera canvas')
  async function checkBounds(w,h){
    const bounds=await p.locator('#v-camera').evaluate(el=>{
      const visible=[...el.querySelectorAll('button,input,canvas')].every(b=>{
        const r=b.getBoundingClientRect()
        return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight
      })
      return [visible,el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight]
    })
    assert.ok(bounds[0]&&bounds[1]===0&&bounds[2]<=1,[w,h,bounds].join(' '))
  }
  for(const [width,height] of [[1366,768],[390,844],[844,390],[320,568],[568,320],[667,375],[768,1024]]){
    await p.setViewportSize({width,height})
    await open()
    await checkBounds(width,height)
    await shot(width)
    await click('snap')
    await p.locator('#v-camera img').evaluate(el=>el.decode())
    assert.equal(await album(),1)
    await checkBounds(width,height)
    await shot(width+'-album')
    await click('close')
    await open();await click('album')
    await click('delete');await click('cancel')
    assert.equal(await album(),1)
    await click('delete');await click('remove')
    assert.equal(await album(),0)
    await click('back');await click('sketch')
    await checkBounds(width,height)
    await click('snap')
    assert.match(await p.locator('.cam-note').textContent(),/落款/)
    const rect=await sheet.boundingBox()
    await p.mouse.move(rect.x+20,rect.y+30);await p.mouse.down()
    await p.mouse.move(rect.x+80,rect.y+70,{steps:7});await p.mouse.up()
    await click('snap');assert.equal(await album(),1)
    await click('delete');await click('remove')
    await p.keyboard.press('Escape');await p.keyboard.press('Escape')
    assert.equal(await p.locator('#v-camera').count(),0)
  }
  await open()
  const image=()=>sheet.evaluate(c=>c.toDataURL('image/jpeg',.5))
  const before=await image()
  const r=await sheet.boundingBox(),cdp=await p.context().newCDPSession(p)
  for(const [type,x] of [['touchStart',r.x+70],['touchMove',r.x+105],['touchEnd',0]]){
    await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y:r.y+50}]:[]})
  }
  assert.notEqual(await image(),before)
  await p.locator('input').fill('144')
  await click('snap')
  const [download]=await Promise.all([p.waitForEvent('download'),click('save')])
  assert.match(download.suggestedFilename(),/\.jpg$/)
  await click('back')
  await p.evaluate(()=>{window.original=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw Error('quota')}})
  await click('snap')
  assert.equal(await album(),1)
  assert.match(await p.locator('.cam-note').textContent(),/临时保留/)
  await p.evaluate(()=>Storage.prototype.setItem=original)
  for(let i=2;i<8;i++){await click('back');await click('snap')}
  await click('back');await click('snap')
  assert.match(await p.locator('.cam-note').textContent(),/相册满了/)
  assert.equal(await album(),8)
  assert.deepEqual(errors,[])
  console.log('相机通过 7 种视口，触屏取景、缩放、写生、留影、查看、下载、二次删除与空间不足保护均正常。')
}finally{await browser.close()}
