// 在项目根目录运行 node tests/browser/cast-check.mjs。用正式图集画实景，图片写到 qa/cast-*.jpg。
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import {atlas} from '../../src/render/assets.mjs'
import {chapter} from '../../src/debug/gm-chapters.mjs'
import {gmAction} from '../../src/debug/gm-actions.mjs'
import {act,advance,restore,useItem} from '../../src/core/state.mjs'
import {chatAtShop} from '../../src/systems/travel/noodle.mjs'
import {passable} from '../../src/world/geography.mjs'
import {world} from '../../src/world/world.mjs'

// 重游次日是晴天，行包房外不再有旧纸箱。使用游戏内过夜、传送和交谈，保留真实的剧情状态。
const daySix=gmAction(chapter('town'),'tomorrow').state
const visit=zone=>gmAction(daySix,'warp',zone).state
const conversation=visit('town')
assert.equal(act(conversation,'noodles').open,'noodle')
assert.ok(chatAtShop(conversation))
assert.ok(conversation.talk)
const teacher=gmAction(chapter('free'),'warp','center').state
assert.equal(teacher.talk,'teacher')
const first=chapter('arrival')
while(first.talk)advance(first)
act(first,'go-home')
act(first,'chief')
assert.equal(first.talk,'door')
const surprised=structuredClone(teacher)
advance(surprised)
const farm=chapter('lesson')
act(farm,'plot0')
const scenes=[
  // 名称、进度、镜头左上角及宽高、人物脚底及朝向、时间、动作
  ['town',visit('town'),[218,284,1080,298],[607,532,'up'],2.59],
  ['chen',conversation,[625,243,510,320],[905,464,'left'],2.12],
  ['street',visit('street'),[208,230,542,328],[516,473,'left'],3.41],
  ['wharf',visit('wharf'),[374,354,600,404],[771,557,'left'],1.61,{phase:1.3}],
  ['school',visit('school'),[939,578,545,363],[1235,853,'up'],4.3],
  ['schoolyard',visit('school'),[212,602,636,328],[574,849,'up'],1.2],
  ['farm',farm,[184,234,558,344],[453,485,'right'],1.51,{action:'hoe',elapsed:.24}],
  ['teacher',teacher,[235,283,513,338],[421,526,'right'],1.15],
  ['boat',surprised,[235,283,513,338],[421,526,'right'],2.1],
  ['chief',first,[161,251,476,340],[358,523,'right'],1.92],
  ['market',visit('town'),[923,540,546,342],[1055,867,'right'],4.71],
  ['bike',visit('street'),[382,276,848,346],[767,535,'right'],3.77,{ride:true,phase:1.2}]
].map(([name,state,rect,[x,y,dir],time,pose])=>{
  assert.ok(passable(state.zone,x,y),name+' 的脚底落点不可通行')
  state.pos={x,y}
  state.dir=dir
  assert.deepEqual(restore(JSON.stringify(state)),state,name+' 存档无法还原')
  return {name,state,rect,player:{x,y,dir,phase:-1,...pose},time}
})
const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(p=>p&&existsSync(p))
const bundle=await build({
  stdin:{contents:"export {drawScene,scenes} from './src/render/scenes.mjs';export {load} from './src/render/assets.mjs';export {player} from './src/render/cast.mjs'",resolveDir:process.cwd()},
  bundle:true,write:false,format:'iife',globalName:'api'
})
// 只取正式移动和农作事件产生的动作参数。对比时再统一脚底位置，不把位移算作动作变化。
function playerPoses(){
  const sim=world({getContext:()=>null},null,{})
  const pairs=[]
  function stride(x,y,run){
    sim.reset(structuredClone(scenes[0].state))
    sim.move(1/60,{x,y},run)
    const first={...sim.p}
    for(let i=0;i<8;i++)sim.move(1/60,{x,y},run)
    return [first,{...sim.p}]
  }
  for(const [dir,x,y] of [['东',1,0],['西',-1,0],['南',0,1],['北',0,-1]]){
    const walk=stride(x,y,false),run=stride(x,y,true)
    pairs.push([dir+'行走',...walk],[dir+'奔跑',...run],[dir+'走跑',walk[0],run[0]])
  }
  const lifts=[]
  for(const crop of Object.keys(daySix.seeds)){
    const s=visit('farm')
    useItem(s,'seed',crop)
    for(const action of ['hoe','sow','water','harvest']){
      const field=action==='harvest'?gmAction(s,'ripe').state:s
      const event=act(field,'plot0')
      assert.equal(event.animation,action)
      sim.reset(field)
      sim.animate(event.animation,event.crop)
      const frame=elapsed=>({...sim.p,elapsed})
      if(action==='harvest'){
        assert.equal(sim.p.crop,crop)
        pairs.push(['收'+crop,frame(.24),frame(.48)])
        lifts.push(frame(.48))
      }else if(!lifts.length)pairs.push([action,frame(.04),frame(.24)])
    }
  }
  for(let i=0;i<lifts.length;i++)for(let j=0;j<i;j++){
    pairs.push([lifts[i].crop+'/'+lifts[j].crop,lifts[i],lifts[j]])
  }
  return pairs
}
// 固定到同一种栅格化方式。Chrome 加速画布首次读回后可能切换后端，
// 即便重复绘制相同时间戳，半透明阴影边缘的颜色通道也会产生舍入差异。
const browser=await chromium.launch({executablePath,headless:true,args:['--disable-accelerated-2d-canvas']})
try{
  const page=await browser.newPage()
  await page.route('**/*',route=>{
    const {pathname}=new URL(route.request().url())
    if(pathname==='/village/')return route.fulfill({body:'<canvas></canvas>',contentType:'text/html'})
    const name=pathname.match(/^\/art\/([\w-]+)\.webp$/)?.[1]
    if(!atlas.includes(name))return route.abort()
    return route.fulfill({path:resolve('assets/atlas',name+'.webp'),contentType:'image/webp'})
  })
  await page.goto('http://localhost/village/')
  await page.addScriptTag({content:bundle.outputFiles[0].text})
  await page.evaluate(async()=>{await api.load(()=>{})})
  await mkdir('qa',{recursive:true})
  for(const shot of scenes){
    const data=await page.evaluate(({state,rect,player,time})=>{
      const canvas=document.querySelector('canvas')
      const [x,y,w,h]=rect
      canvas.width=2*w
      canvas.height=2*h
      const ctx=canvas.getContext('2d',{willReadFrequently:true})
      ctx.setTransform(2,0,0,2,-2*x,-2*y)
      const before=JSON.stringify(state)
      api.drawScene(ctx,state,player,time,false)
      if(JSON.stringify(state)!==before)throw Error('绘制改变了游戏进度')
      return canvas.toDataURL('image/jpeg',.96).split(',')[1]
    },shot)
    await writeFile('qa/cast-'+shot.name+'.jpg',Buffer.from(data,'base64'))
  }
  const motion=await page.evaluate(({state,player})=>{
    const canvas=document.querySelector('canvas'),area=api.scenes.town
    canvas.width=area.w
    canvas.height=area.h
    const ctx=canvas.getContext('2d',{willReadFrequently:true})
    function draw(t,reduced){
      api.drawScene(ctx,state,player,t,reduced)
      return new Uint32Array(ctx.getImageData(0,0,area.w,area.h).data.buffer)
    }
    const first=draw(.2,true),last=draw(6.2,true)
    let reduced=0
    for(let i=0;i<first.length;i++)if(first[i]!==last[i])reduced++
    // 仅比较站定人物的身体和手臂，避开面馆热气、行人和脚底投影。忽略零星飘过的花瓣。
    const base=draw(.2,false),delta={}
    for(const t of [.78,1.66,2.89,4.14,5.48,7.15,8.62]){
      const next=draw(t,false)
      for(const [role,{x,y}] of Object.entries(area.people)){
        let changed=0
        for(let v=y-44;v<y-5;v++)for(let u=x-18;u<x+18;u++){
          const a=base[v*area.w+u],b=next[v*area.w+u]
          const sum=Math.abs((a&255)-(b&255))+Math.abs((a>>8&255)-(b>>8&255))+Math.abs((a>>16&255)-(b>>16&255))
          if(sum>60)changed++
        }
        delta[role]=Math.max(delta[role]||0,changed)
      }
    }
    return {reduced,delta}
  },scenes[0])
  console.log('已输出',scenes.length,'张人物实景。站前街减弱动效全屏差异像素',motion.reduced,'站定人物动作最大差异像素',motion.delta)
  assert.equal(motion.reduced,0,'减弱动效后，同一场景仍在随时间变化')
  const still=['driver','noodles','market'].filter(id=>!(motion.delta[id]>60))
  assert.deepEqual(still,[],'以下站定人物未见明显的肢体动作，请检查站前街实景：'+still.join('、'))

  const actor=await page.evaluate(({state,pairs})=>{
    const canvas=document.createElement('canvas')
    canvas.width=160
    canvas.height=116
    const ctx=canvas.getContext('2d',{willReadFrequently:true})
    function render(p){
      ctx.clearRect(0,0,canvas.width,canvas.height)
      api.player(ctx,state,{...p,x:70,y:105},1,false,false)
      return ctx.getImageData(0,0,canvas.width,canvas.height).data
    }
    return Object.fromEntries(pairs.map(([name,a,b])=>{
      const left=render(a),right=render(b)
      let changed=0
      for(let i=0;i<left.length;i+=4){
        if(Math.max(left[i+3],right[i+3])<128)continue
        if(Math.abs(left[i+3]-right[i+3])>96||
          Math.abs(left[i]-right[i])+Math.abs(left[i+1]-right[i+1])+Math.abs(left[i+2]-right[i+2])>60)changed++
      }
      return [name,changed]
    }))
  },{state:daySix,pairs:playerPoses()})
  console.log('主角对齐脚底后的动作差异像素',actor)
  for(const [name,n] of Object.entries(actor))assert.ok(n>120,name+' 未见明显的动作差异')
}finally{await browser.close()}
