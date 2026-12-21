import {feedback} from '../data/feedback.mjs'
import {belongings} from '../data/data.mjs'
import {cropCatalog} from '../data/catalog.mjs'
import {renderField} from '../shared/field-ui.mjs'
import {icon} from '../shared/icons.mjs'
import {drawing} from '../shared/satchel.mjs'
import {sound} from '../audio/sound.mjs'
import {sprite} from '../shared/artwork.mjs'
import {drawBowl} from '../render/kitchen-art.mjs'
import {knownRecipes,ingredients,available,packLimit,practiced,cookTime} from '../systems/cooking/recipes.mjs'
import {enabled,fullness,foodInfo,mealText,dietRule} from '../systems/life/diet.mjs'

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

// 一次做一顿，或把选好的份数全装盒。份数只留在当前菜签，退出不扣料。
function servingOptions(s,recipe,start,stock){
  const id=recipe.id,limit=packLimit(s,id)
  const footer=start.closest('footer'),quote=footer.querySelector('.fieldQuote')
  const reason=available(s,id)
  const duration=qty=>mealText('cookTime',{minutes:cookTime(qty)})
  footer.classList.add('fieldMeals')
  start.textContent=mealText('cookNow')
  start.append(document.createElement('small'))
  start.lastChild.textContent=duration(1)
  start.disabled=!!reason
  const detail=quote.querySelector('small')
  detail.title=detail.textContent
  detail.textContent=mealText('foodStats',foodInfo(id))
  if(reason&&!quote.querySelector('.fieldReason')){
    const why=document.createElement('b')
    why.className='fieldReason'
    why.textContent=reason
    quote.append(why)
  }
  if(!limit)return
  const quick=practiced(s,id)
  const box=document.createElement('div')
  box.className='fieldBox'
  box.innerHTML=`<button type="button" data-step="-1" aria-label="${escapeText(mealText('boxLess'))}">−</button>
    <button type="button" data-do="${quick?'quick-pack':'prepare-pack'}" data-key="${escapeText(id)}">
      <b>${escapeText(mealText(quick?'boxQuick':'boxFood'))} <span></span></b><small></small>
    </button>
    <button type="button" data-step="1" aria-label="${escapeText(mealText('boxMore'))}">+</button>`
  const [less,pack,more]=box.querySelectorAll('button')
  const costs=Object.entries(recipe.needs)
  const totals=quote.querySelectorAll('.fieldNeeds span')
  function quantity(qty){
    less.disabled=qty<=1
    more.disabled=qty>=limit
    pack.dataset.qty=qty
    pack.querySelector('span').textContent=mealText('boxCount',{qty})
    pack.querySelector('small').textContent=duration(qty)
    totals.forEach((item,i)=>{
      const [name,amount]=costs[i]
      item.lastChild.textContent=name+' '+stock[name]+'/'+(amount*qty)
    })
  }
  box.onclick=e=>{
    const button=e.target.closest('[data-step]')
    if(!button||button.disabled)return
    sound.fx('tap')
    quantity(Number(pack.dataset.qty)+Number(button.dataset.step))
    if(button.disabled)pack.focus({preventScroll:true})
  }
  quantity(1)
  footer.append(box)
}

// 复用旧灶台的木案、纸签、选中效果和缺料明细。只给它只读的食材快照。
export function mountKitchen(layer,s,selected='',freeCook){
  const items=knownRecipes(s)
  const chosen=items.find(r=>r.id===selected)||(s.day===1?items[0]:null)
  const meals=enabled(s)
  const sub=meals?mealText('boxHint'):s.lastMeal===s.day?feedback('mealDone'):
    s.day===1?feedback('dinnerReady'):feedback('homeCooking')
  const sp={title:feedback('stoveTitle'),sub,held:chosen?.label,items}
  const inventory={minute:s.minute,energy:s.energy,mood:s.mood,money:s.cash,bag:ingredients(s)}
  layer.hidden=false
  renderField({layer,sp,s:inventory,esc:escapeText,icon,
    unavailable:r=>meals&&packLimit(s,r.id)?'':available(s,r.id),clk:time,tap:()=>sound.fx('tap')})
  const field=layer.firstElementChild
  if(meals){
    const stat=document.createElement('span')
    stat.title=mealText('foodNow',{value:fullness(s)})
    stat.setAttribute('aria-label',stat.title)
    stat.innerHTML=icon('food')+fullness(s)
    field.querySelector('.fieldStats').children[1].after(stat)
  }
  const choices=[...field.querySelectorAll('.fieldObject')]
  if(items.some(r=>r.learnable)){
    field.classList.add('learned')
    field.style.setProperty('--learned-width',items.length>=7?'24%':'31%')
  }
  const exit=field.querySelector('[data-cmd="close"]')
  exit.dataset.do='close'
  field.querySelector('header i').outerHTML='<button type="button" data-free-cook="practice">自由试菜</button>'
  exit.insertAdjacentHTML('beforebegin','<button type="button" data-free-cook="meal" hidden>亲手做</button>')
  const byHand=field.querySelector('[data-free-cook="meal"]')
  choices.forEach((button,i)=>{
    button.dataset.recipe=items[i].id
    if(items[i].learnable)button.classList.add('learnedDish')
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
    if(meals){
      const next=(s.cooked[recipe.id]||0)+1
      field.querySelector('.fieldSubtitle span').textContent=next===dietRule.practice?mealText('practice'):recipe.learnable?recipe.desc:sub
      servingOptions(s,recipe,start,inventory.bag)
    }
    byHand.hidden=start.disabled||!['egg','xuDish'].includes(recipe.id)
    if(!byHand.hidden)byHand.dataset.key=recipe.id
    else delete byHand.dataset.key
  }
  updateSlip()
  if(chosen?.learnable)choices[items.indexOf(chosen)].scrollIntoView({block:'nearest',inline:'nearest'})
  field.addEventListener('click',e=>{
    if(e.target.closest('[data-inspect]'))updateSlip()
    const button=e.target.closest('button[data-free-cook]')
    if(!button||button.hidden)return
    const meal=button.dataset.key
    if(meal&&available(s,meal))return
    sound.fx('tap')
    freeCook({mode:button.dataset.freeCook,own:false,meal,close(){
      // 保留原菜签、便当份数和从行囊带来的选材。
      layer.replaceChildren(field)
      button.focus({preventScroll:true})
    }})
  })
  field.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return
    const key=e.key.toLowerCase()
    const index=choices.findIndex(b=>b.getAttribute('aria-pressed')==='true')
    if(key.startsWith('arrow')){
      e.preventDefault()
      const step=key==='arrowleft'||key==='arrowup'?-1:1
      let button=choices[index===-1?0:(index+step+items.length)%items.length]
      if(index!==-1&&(key==='arrowup'||key==='arrowdown')){
        const from=choices[index]
        const across=choices.filter(b=>Math.abs(b.offsetTop-from.offsetTop)>from.offsetHeight/2)
        if(across.length)button=across.sort((a,b)=>Math.abs(a.offsetLeft-from.offsetLeft)-Math.abs(b.offsetLeft-from.offsetLeft))[0]
      }
      button.click()
      button.focus({preventScroll:true})
      button.scrollIntoView({block:'nearest',inline:'nearest'})
    }else if(key==='e'||((key==='enter'||key===' ')&&index>=0&&e.target===choices[index])){
      e.preventDefault()
      e.stopPropagation()
      if(e.repeat)return
      if(e.target.closest('[data-free-cook]'))e.target.closest('[data-free-cook]').click()
      else if(e.target.closest('.fieldBox'))field.querySelector('.fieldBox [data-do]')?.click()
      else if(index<0)choices[0].click()
      else field.querySelector('[data-execute]')?.click()
    }
  })
}
