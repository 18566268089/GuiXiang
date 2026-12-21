// 项目根目录运行 node tools/cast-preview.mjs。以原场景和真实摇杆输入重播重游面馆的一段对话。
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import sharp from 'sharp'
import {atlas} from '../src/render/assets.mjs'
import {chapter} from '../src/debug/gm-chapters.mjs'
import {gmAction} from '../src/debug/gm-actions.mjs'
import {restore} from '../src/core/state.mjs'

const state=gmAction(gmAction(chapter('town'),'tomorrow').state,'warp','town').state
state.pos={x:1154,y:500}
state.dir='left'
assert.deepEqual(restore(JSON.stringify(state)),state)
const width=780,height=350,delay=80,count=87
const output='docs/screens/cast/cast-preview.gif'
const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(p=>p&&existsSync(p))
assert.ok(executablePath,'需要本机 Chromium 内核浏览器')
const bundle=await build({
  stdin:{contents:`
    export {drawScene,scenes} from './src/render/scenes.mjs'
    export {world} from './src/world/world.mjs'
    export {load} from './src/render/assets.mjs'
    export {pace} from './src/data/data.mjs'
    export {act,advance,tick,currentLine} from './src/core/state.mjs'
  `,resolveDir:process.cwd()},
  bundle:true,write:false,format:'iife',globalName:'api'
})
const browser=await chromium.launch({executablePath,headless:true})
const frames=[]
try{
  const page=await browser.newPage({offline:true})
  await page.route('**/*',route=>{
    const {pathname}=new URL(route.request().url())
    if(pathname==='/village/')return route.fulfill({body:'<canvas></canvas>',contentType:'text/html'})
    const name=pathname.match(/^\/art\/([\w-]+)\.webp$/)?.[1]
    if(!atlas.includes(name))return route.abort()
    return route.fulfill({path:resolve('assets/atlas',name+'.webp'),contentType:'image/webp'})
  })
  await page.goto('http://localhost/village/')
  await page.addScriptTag({content:bundle.outputFiles[0].text})
  await page.evaluate(async({state,width,height,delay})=>{
    await api.load(()=>{})
    const canvas=document.querySelector('canvas')
    canvas.width=width;canvas.height=height
    const scene=api.world(canvas,null,{act:id=>api.act(state,id),toast:message=>{throw Error(message)}})
    scene.reset(state)
    const ctx=canvas.getContext('2d')
    // 用固定比例的街景镜头保留店招和鞋底，不绘制 HUD 或额外的字幕。
    const zoom=1.19
    ctx.setTransform(zoom,0,0,zoom,-zoom*576,-zoom*232)
    const target=api.scenes.town.points.find(p=>p.id==='noodles')
    const dt=delay/1000,substeps=4,start=6,end=45
    const length=(end-start)*dt*api.pace.walk
    const vector={x:(target.x-scene.p.x)/length,y:(target.y-scene.p.y)/length}
    if(Math.hypot(vector.x,vector.y)>1)throw Error('步行时间不足')
    window.capture=frame=>{
      if(frame===48)scene.interact('noodles')
      if(frame===62||frame===74)api.advance(state)
      if(!state.talk)for(let k=0;k<substeps;k++){
        api.tick(state,dt/substeps)
        scene.move(dt/substeps,frame>=start&&frame<end?vector:{x:0,y:0},false)
      }
      if(frame>=48&&state.talk!=='chenChat')throw Error('未触发面馆重逢对话')
      api.drawScene(ctx,state,scene.p,17.9+frame*dt,false)
      return {png:canvas.toDataURL().split(',')[1],voice:api.currentLine(state)?.[0],phase:scene.p.phase}
    }
  },{state,width,height,delay})
  const voices=new Set(),steps=new Set()
  for(let i=0;i<count;i++){
    const {png,voice,phase}=await page.evaluate(n=>window.capture(n),i)
    if(voice)voices.add(voice)
    if(phase>=0)steps.add(Math.floor(phase*2/Math.PI)%4)
    frames.push(await sharp(Buffer.from(png,'base64')).removeAlpha().raw().toBuffer())
  }
  assert.deepEqual(voices,new Set(['陈川','我']))
  assert.equal(steps.size,4)
}finally{await browser.close()}

const raw={width,height:height*count,channels:3,pageHeight:height}
await sharp(Buffer.concat(frames),{raw}).gif({
  loop:0,delay:Array(count).fill(delay),effort:5,dither:.15,interFrameMaxError:5,interPaletteMaxError:15
}).toFile(output)
const gif=await sharp(output,{animated:true}).metadata()
assert.equal(gif.width,width)
assert.equal(gif.pageHeight,height)
assert.equal(gif.delay.reduce((n,m)=>n+m,0),count*delay)
console.log(output,gif.pages,'帧',width+'×'+height,count*delay/1000+'s')
