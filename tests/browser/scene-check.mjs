// node tests/browser/scene-check.mjs。验证地图数据、寻路及画面随进度变化。
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import {scenes,passable} from '../../src/world/geography.mjs'
import {path,lineClear,distance} from '../../src/shared/terrain.mjs'
import {atlas} from '../../src/render/assets.mjs'

let count=0
const can=(x,y,zone,pad)=>passable(zone,x,y,pad)
for(const [zone,area] of Object.entries(scenes)){
 const points=[...area.points,...Object.values(area.spawns)]
 for(const p of points)for(const q of points){
  if(p===q)continue
  const way=path(p,q,zone,can)
  const info=zone+' '+[p.id||p.x,q.id||q.x].join(' → ')
  assert.ok(way.length&&distance(way.at(-1),q)<1,info)
  for(const [i,node] of way.entries()){
   assert.ok(lineClear(i?way[i-1]:p,node,zone,can),info)
  }
  count++
 }
}
const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe',
 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(f=>f&&existsSync(f))
const {outputFiles}=await build({
 stdin:{contents:"export {drawScene,scenes} from './src/render/scenes.mjs';export {newGame} from './src/core/state.mjs';export {load} from './src/render/assets.mjs'",resolveDir:process.cwd()},
 bundle:true,write:false,format:'iife',globalName:'api'
})
const b=await chromium.launch({executablePath,headless:true})
try{
 const p=await b.newPage()
 await p.route('**/*',route=>{
  const url=new URL(route.request().url())
  if(url.pathname==='/village/')return route.fulfill({body:'<canvas></canvas>',contentType:'text/html'})
  const file=url.pathname.match(/^\/art\/(\w+)\.webp$/)?.[1]
  if(!atlas.includes(file))return route.abort()
  return route.fulfill({path:resolve('assets/atlas',file+'.webp'),contentType:'image/webp'})
 })
 await p.goto('http://localhost/village/')
 await p.addScriptTag({content:outputFiles[0].text})
 const result=await p.evaluate(async()=>{
  await api.load(()=>{})
  const canvas=document.querySelector('canvas'),c=canvas.getContext('2d',{willReadFrequently:true})
  const diff={}
  function compare(zone,region,next,base={},id=zone){
   const a=api.scenes[zone],s={...api.newGame(),zone,...base}
   canvas.width=a.w;canvas.height=a.h
   const draw=()=>{
    const before=JSON.stringify(s)
    api.drawScene(c,s,{...a.spawns.start,dir:'down',phase:-1},1.2,true)
    if(JSON.stringify(s)!==before)throw new Error('绘制改动存档 '+zone)
    return c.getImageData(...region).data
   }
   const first=draw()
   next(s)
   const second=draw()
   let pixels=0
   for(let i=0;i<first.length;i+=4){
    if(!first[i+3]||!second[i+3])throw new Error('有未绘制的区域 '+zone)
    if(Math.abs(first[i]-second[i])+Math.abs(first[i+1]-second[i+1])+Math.abs(first[i+2]-second[i+2])>30)pixels++
   }
   diff[id]=pixels
   api.drawScene(c,s,{...a.spawns.start,dir:'right',phase:1,action:'water',elapsed:.22},3.2,false)
  }
  compare('station',[620,455,36,55],s=>s.phase='free')
  compare('home',[424,305,62,53],s=>s.day=2,{phase:'gather'})
  compare('hill',[375,535,88,47],s=>s.picked.push('wood0'))
  compare('room',[Math.round(api.scenes.room.w*.675),35,170,62],s=>s.night=true)
  compare('farm',[452,439,340,180],s=>{
   for(let i=0;i<6;i++)Object.assign(s.plots[i],{stage:i<3?'ripe':'growing',crop:['菜心','萝卜','南瓜'][i%3],stake:!i,wet:i>=3})
   s.crate.菜心=1
  })
  compare('center',[534,511,359,230],s=>s.met=true)
  const spring={day:4,talk:'',phase:'free',night:false}
  compare('town',[433,342,77,73],s=>s.trip.stage='box',{...spring,trip:{stage:'out'}})
  compare('room',[197,197,167,143],s=>s.trip.light=true,
   {...spring,night:true,trip:{stage:'done',opened:true,foot:'ticket',light:false}},'lamp')
  compare('home',[421,286,83,74],s=>s.trip.light=true,
   {...spring,night:true,trip:{stage:'done',light:false}},'window')
  compare('center',[410,395,213,184],s=>s.talk='rod',{...spring,met:true,echo:true},'rod')
  compare('station',[436,397,137,131],s=>s.trip.pickup='xu',
   {...spring,trip:{stage:'back',pickup:'self'}},'pickup')
  return diff
 })
 for(const [k,n] of Object.entries(result))assert.ok(n>100,k+' 没有显示进度变化')
 console.log(count+' 条路径可达，场景状态变化像素数',result)
 if(process.argv.includes('--shots')){
  await mkdir('qa',{recursive:true})
  for(const [zone,stage,extra] of [
   ['street','done'],['wharf','done'],['school','done'],['town','out'],['town','met'],['room','done'],['home','done'],
   ['station','back'],['center','start',{talk:'rod',met:true,echo:true}]
  ]){
   const data=await p.evaluate(({zone,stage,extra})=>{
    const canvas=document.querySelector('canvas'),a=api.scenes[zone]
    canvas.width=a.w;canvas.height=a.h
    const s={...api.newGame(),zone,phase:'free',day:4,talk:'',night:stage==='done'&&['room','home'].includes(zone),...extra}
    Object.assign(s.trip,{stage,pickup:'xu',opened:true,foot:'ticket',light:stage==='done'})
    api.drawScene(canvas.getContext('2d'),s,{...a.spawns.start,dir:'down',phase:-1},2.7,false)
    return canvas.toDataURL('image/jpeg',.93).split(',')[1]
   },{zone,stage,extra})
   await writeFile('qa/village-world-'+zone+'-'+stage+'.jpg',Buffer.from(data,'base64'))
  }
 }
}finally{await b.close()}
