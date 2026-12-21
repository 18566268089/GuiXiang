import {play} from '../play.mjs'
import {sound} from '../sound.mjs'
import {sprite,drawCrop} from '../artwork.mjs'
import {icon} from '../icons.mjs'
import {drawBowl} from './kitchen-art.mjs'
import {recipes,available} from './recipes.mjs'
import {doWork,useItem} from './state.mjs'

// 灶台、背包与单文件版都走同一份切配和控火逻辑。成功出锅后才把饭端上桌。
export function prepare(id,reduced,done){
  const recipe=recipes.find(r=>r.id===id)
  if(!recipe)return done(false)
  const technique={task:recipe.task,tile:recipe.tile,reduced,useE:true,onCut:()=>sound.fx('wood')}
  if(recipe.task==='simmer'){
    // 只在装盘时显示青花碗。文火炖煮时让汤面落在锅沿内。
    const broth=document.createElement('canvas')
    broth.width=448;broth.height=408
    drawBowl(broth.getContext('2d'),id,224,204,448,408)
    technique.drawDish=(c,done)=>{
      if(done){c.drawImage(broth,184,42,352,266);return}
      c.save()
      c.beginPath();c.ellipse(360,176,138,85,0,0,Math.PI*2);c.clip()
      c.drawImage(broth,162,47,396,254)
      c.restore()
    }
  }
  return play('cook',recipe.label,done,technique)
}
export function serve(layer,id){
  const r=recipes.find(r=>r.id===id)
  layer.innerHTML=`<article id="eat" aria-label="${r.label}"><header><h2>${r.label}</h2><button data-do="close" aria-label="回到灶台">${icon('close')}</button></header>
    <button data-do="eat" aria-label="趁热吃掉${r.label}"><canvas width="960" height="440"></canvas><span>趁热吃吧</span></button></article>`
  const ctx=layer.querySelector('canvas').getContext('2d')
  drawCrop(ctx,'activities',0,629,1254,625,0,0,960,440)
  ctx.shadowBlur=25;ctx.shadowColor='#4e281bc4';ctx.shadowOffsetY=16
  if(r.task==='simmer')drawBowl(ctx,id,480,213,423,384)
  else{
    sprite(ctx,'kitchen',2,480,408,423,384)
    ctx.shadowColor='transparent'
    sprite(ctx,'meals',r.tile,475,348,317,272)
  }
  layer.querySelector('[data-do=eat]').focus({preventScroll:true})
}
export function eat(s,id){
  if(available(s,id))return false
  if(id==='egg'){doWork(s,'cook');return s.phase==='sleep'}
  return useItem(s,'meal',id)||false
}
