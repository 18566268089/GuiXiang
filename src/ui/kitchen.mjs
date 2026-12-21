import {feedback} from '../data/feedback.mjs'
import {belongings} from '../data/data.mjs'
import {cropCatalog} from '../data/catalog.mjs'
import {renderField} from '../shared/field-ui.mjs'
import {icon} from '../shared/icons.mjs'
import {drawing} from '../shared/satchel.mjs'
import {sound} from '../audio/sound.mjs'
import {sprite} from '../shared/artwork.mjs'
import {drawBowl} from '../render/kitchen-art.mjs'
import {recipes,ingredients,available} from '../systems/cooking/recipes.mjs'

const escapeText=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const time=minute=>[Math.floor(minute/60),Math.floor(minute%60)].map(n=>String(n).padStart(2,'0')).join(':')
const artName={[belongings.egg.name]:belongings.egg.art,[belongings.rice.name]:belongings.rice.art,...Object.fromEntries(Object.entries(cropCatalog).map(([name,crop])=>[name,crop.art]))}

function dish(recipe){
  const canvas=document.createElement('canvas')
  canvas.className='fieldSprite'
  canvas.setAttribute('aria-hidden','true')
  canvas.width=canvas.height=288
  const c=canvas.getContext('2d')
  if(recipe.task==='simmer')drawBowl(c,recipe.bowl,144,157,286,260)
  else{
    sprite(c,'kitchen',2,144,287,288,262)
    sprite(c,'meals',recipe.tile,141,247,216,186)
  }
  return canvas
}

// 复用旧灶台的木案、纸签、选中效果和缺料明细。只给它只读的食材快照。
export function mountKitchen(layer,s,selected=''){
  const items=recipes.filter(r=>r.id!=='egg'||s.day===1)
  const chosen=items.find(r=>r.id===selected)||(s.day===1?items[0]:null)
  const sub=s.lastMeal===s.day?feedback('mealDone'):
    s.day===1?feedback('dinnerReady'):feedback('homeCooking')
  const sp={title:feedback('stoveTitle'),sub,held:chosen?.label,items}
  const inventory={minute:s.minute,energy:s.energy,mood:s.mood,money:s.cash,bag:ingredients(s)}
  layer.hidden=false
  renderField({layer,sp,s:inventory,esc:escapeText,icon,
    unavailable:r=>available(s,r.id),clk:time,tap:()=>sound.fx('tap')})
  const field=layer.firstElementChild
  const choices=[...field.querySelectorAll('.fieldObject')]
  field.querySelector('[data-cmd="close"]').dataset.do='close'
  choices.forEach((button,i)=>{
    button.dataset.recipe=items[i].id
    button.querySelector('.fieldStill').replaceChildren(dish(items[i]))
  })
  // renderField 每次挑菜都会重新绘制下沿的配料和下厨键。
  function updateSlip(){
    const start=field.querySelector('[data-execute]')
    if(!start)return
    const recipe=items[Number(start.dataset.execute)]
    start.dataset.do='prepare'
    start.dataset.key=recipe.id
    const needs=Object.keys(recipe.needs)
    field.querySelectorAll('.fieldNeeds .bagDrawing').forEach((art,i)=>{
      if(artName[needs[i]])art.outerHTML=drawing(artName[needs[i]])
    })
  }
  updateSlip()
  field.addEventListener('click',e=>{
    if(e.target.closest('[data-inspect]'))updateSlip()
  })
  field.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return
    const key=e.key.toLowerCase()
    const index=choices.findIndex(b=>b.getAttribute('aria-pressed')==='true')
    if(key.startsWith('arrow')){
      e.preventDefault()
      const step=key==='arrowleft'||key==='arrowup'?-1:1
      const button=choices[index===-1?0:(index+step+items.length)%items.length]
      button.click()
      button.focus({preventScroll:true})
    }else if(key==='e'||((key==='enter'||key===' ')&&index>=0&&e.target===choices[index])){
      e.preventDefault()
      e.stopPropagation()
      if(e.repeat)return
      if(index<0)choices[0].click()
      else field.querySelector('[data-execute]')?.click()
    }
  })
}
