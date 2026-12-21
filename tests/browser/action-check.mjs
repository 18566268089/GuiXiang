// 从项目根目录运行 node tests/browser/action-check.mjs。独立校验手势、退出和键盘辅助。
import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFile} from 'node:fs/promises'
import {existsSync} from 'node:fs'
import assert from 'node:assert/strict'

const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(f=>f&&existsSync(f))
const bundle=await build({
  stdin:{contents:"export {playAction} from './src/ui/actions.mjs';export {img} from './src/shared/artwork.mjs'",resolveDir:process.cwd()},
  write:false,bundle:true,format:'iife',globalName:'api'
})
const assets={}
for(const k of ['activities','materials','furniture']) {
  assets[k]='data:image/webp;base64,'+(await readFile('assets/atlas/'+k+'.webp')).toString('base64')
}
const browser=await chromium.launch({executablePath,headless:true})
const errors=[]
try {
  const p=await browser.newPage({viewport:{width:1366,height:768},isMobile:true,hasTouch:true})
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(3200)
  await p.setContent('<meta name="viewport" content="width=device-width, initial-scale=1"><style>'+
    await readFile('src/ui/styles/actions.css','utf8')+'</style>')
  await p.addScriptTag({content:bundle.outputFiles[0].text})
  await p.evaluate(async data=>{
    for(const [k,src] of Object.entries(data)) {
      const i=api.img[k]=new Image()
      i.src=src
      await i.decode()
    }
    window.outcomes=[]
  },assets)
  const layer=p.locator('#v-action'), canvas=layer.locator('canvas')
  const open=(kind,reduced=false)=>p.evaluate(([kind,reduced])=>{
    api.playAction(kind,{finish(){outcomes.push('done')},cancel(){outcomes.push('cancel')},reduced})
  },[kind,reduced])
  const dims=(width,height)=>p.setViewportSize({width,height})
  const step=async()=>layer.getAttribute('data-step')
  const cdp=await p.context().newCDPSession(p)
  async function drag(touch,...points) {
    const b=await canvas.boundingBox()
    for(const [i,[u,v]] of points.entries()) {
      const x=b.x+b.width*u/760,y=b.y+b.height*v/440
      if(touch) {
        await cdp.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[{x,y,id:1}]})
      } else {
        await p.mouse.move(x,y,{steps:i?3:1})
        if(!i) await p.mouse.down()
      }
    }
    if(touch) await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    else await p.mouse.up()
  }
  const closed=async (result='done')=>{
    await layer.waitFor({state:'detached'})
    assert.deepEqual(await p.evaluate(()=>outcomes.splice(0)),[result])
  }
  for(const [w,h] of [[320,568],[390,844],[844,390],[568,320],[740,320],[1024,430],[1366,768]]) {
    await dims(w,h)
    await open('repair')
    const b=await p.locator('.va-sheet').boundingBox()
    assert.ok(b.x>=0 && b.y>=0 && b.x+b.width<=w && b.y+b.height<=h)
    await p.keyboard.press('e')
    await p.keyboard.press('Escape')
    await closed('cancel')
  }
  for(const touch of [false,true]) {
    if(touch) await dims(390,844)
    await open('repair')
    for(const y of [115,195,254]) await drag(touch,[380,355],[380,y])
    assert.equal(await step(),'tie')
    await drag(touch,[380,110],[380,282])
    assert.equal(await step(),'done')
    await p.keyboard.press('Escape')
    await closed()
  }
  await open('repair',true)
  for(const key of ['Enter','Enter','Space','e']) await p.keyboard.press(key)
  await closed()
  await open('repair',true)
  for(let i=0;i<4;i++) await p.locator('.va-assist').tap()
  await closed()
  assert.deepEqual(errors,[])
  console.log('修窗已检查鼠标手势、触屏手势、键盘、简化操作、退出和完成回调。')
} finally {
  await browser.close()
}
