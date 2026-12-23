import {ingredients} from '../../data/free-cook.mjs'
import {url} from '../../shared/artwork.mjs'
import {recipes as freeRecipes,names} from './menu.mjs'
import {art,plate,toolArt} from './paint.mjs'
import {icon} from './ingredients.mjs'

const areas=[['prep','备菜区','basket'],['process','处理区','knife'],['cook','烹饪区','pan']]
const labels=['主材','配菜','调料']
const button=(action,text,id='',extra='')=>`<button data-do="${action}" data-id="${id}" ${extra}>${text}</button>`

// 试菜时优先将本台的主材摆在两排前端，开门后按库存原顺序摆放。
function rack(stock,items,locked,trial){
  const goods=ingredients.filter(i=>stock[i.key]>0)
  function pick({key,label}){
    const chosen=items.some(it=>it.id===key)
    const image=key==='egg'?`<span class="eggs">${art('bowl')}${art(key)}</span>`:art(key)
    return button('take',image+`<span>${chosen?icon('tick'):''}${label}${stock[key]>1?' ×'+stock[key]:''}</span>`,
      key,`aria-label="${label}" aria-pressed="${chosen}" ${locked?'disabled':''}`)
  }
  const food=goods.filter(i=>i.kind!=='spice'),spices=goods.filter(i=>i.kind==='spice')
  if(trial){
    const main=new Set(Object.values(freeRecipes).filter(r=>r.method===trial).flatMap(r=>r.key))
    food.sort((a,b)=>Number(main.has(b.key))-Number(main.has(a.key)))
  }
  const mid=Math.ceil(food.length/2)
  const row=i=>trial?food.filter((_,n)=>n%2===i):food.slice(i*mid,(i+1)*mid)
  return `<div class="foodRow firstRow">${row(0).map(pick).join('')}</div>
    <div class="foodRow lastRow">${row(1).map(pick).join('')}</div>
    <div class="seasonings">${spices.map(pick).join('')||'<em>没备调料</em>'}</div>`
}

export function installCounter($,restaurant,recipes){
  const app=$('app')
  app.classList.add('service')
  for(const key of ['orderPantry','orderBoard','orderStove'])app.style.setProperty('--'+key,'url("'+url(key)+'")')
  app.insertAdjacentHTML('beforeend',`<header class="zoneHead">
    ${button('hall',restaurant?'← 回面馆':'← 结束试菜')}
    <nav aria-label="工作区域">${areas.map(([key,name,im])=>button('zone',icon(im)+name,key)).join('')}</nav>
    <div>${restaurant?button('stock',icon('basket')+'备货'):''}${button('book',icon('book')+'菜谱')}${button('help',icon('help'),'','aria-label="玩法说明"')}</div>
    </header>
    <div id="slip"></div>
    <div id="rack"></div>
    <div id="knifeDesk"></div>
    <div id="picked" aria-label="备菜盘"></div>
    <div id="counterMessage"></div>`)
  const stockButton=app.querySelector('.zoneHead [data-do=stock]')
  function update({zone,method,order,opened,stock,items,board,category,foodLabel,locked,view,process,dish,plated}){
    const regular=!!order.bill
    app.dataset.area=zone;app.dataset.view=view
    for(const tab of app.querySelectorAll('.zoneHead nav button'))tab.setAttribute('aria-pressed',tab.dataset.id===zone)
    if(stockButton)stockButton.hidden=opened||locked
    const title=regular?order.who+(order.requested?' · '+order.requested:''):opened?'壹贰叁肆'[order.no-1]+'　'+order.who+' · '+order.label:
      restaurant?'店内备菜':order.id?'试菜 · '+recipes[order.dish].name:'试菜 · 不扣库存'
    const hint=regular||opened?order.line:restaurant?'按库存取料，送餐后扣除':order.id?order.who+'「'+order.line+'」':'点菜谱换一道练手'
    $('slip').innerHTML=`<b>${recipes[method].tool}</b><strong>${title}</strong>${hint?'<span>'+hint+'</span>':''}`
    const cut=view==='cut',prep=view==='shelf'
    $('scene').hidden=cut&&(locked||!board.id)
    $('rack').hidden=!prep
    if(prep){
      const shelf=$('rack')
      const scroll=[...shelf.querySelectorAll('.foodRow')].map(row=>row.scrollLeft)
      shelf.innerHTML=restaurant&&!Object.keys(stock).length?
        '<div class="emptyRack">食材架空了'+button('stock','去备货 →')+'</div>':rack(stock,items,locked,restaurant?null:method)
      shelf.querySelectorAll('.foodRow').forEach((row,i)=>{row.scrollLeft=scroll[i]||0})
    }
    $('picked').hidden=!(cut||prep)
    if(cut||prep){
      const food=items.slice().sort((a,b)=>category(a.id)-category(b.id)).map(it=>{
        const label=names[it.id],tag=prep?labels[category(it.id)]:foodLabel(it).slice(label.length)
        const state=cut&&board.id===it.id
        return button(prep?'take':'piece',art(it.id)+`<span>${label}</span>${tag?'<small>'+tag+'</small>':''}`,
          it.id,`aria-label="${label}，${prep?'放回':tag||'处理'}" aria-pressed="${state}" ${locked&&prep?'disabled':''}`)
      }).join('')
      const tip=prep?Object.keys(stock).length?'点架上的食材取用，再点放回':'确认入库后，从架上取料':'去备菜区取料'
      $('picked').innerHTML=`<b>${icon('basket')}备菜盘</b><div>${food||'<em>'+tip+'</em>'}</div>
        ${locked?button('redo','重做这份'):prep&&food?button('returnAll','放回全部'):''}`
    }
    $('knifeDesk').hidden=!cut
    if(cut){
      const b=locked?{}:board
      const note=!items.length?'先去备菜区取料':locked?plated?'已经装盘，可以送餐了':'已下锅，回烹饪区继续':process?'点下方开始'+process:'这些食材可以直接下锅'
      const cutActions=b.id&&!locked?button('undo','撤一刀','',b.cut?'':'disabled')+button('reCut','重切','',b.cut?'':'disabled'):''
      $('knifeDesk').innerHTML=`<div class="knifeLine">${b.id?button('guide',foodLabel(b)||names[b.id])+cutActions:''}</div>
        ${b.id?'':'<p>'+note+'</p>'}
        <div class="knifeWays">${b.id?'<span>划过食材切配</span>':''}
          ${!items.length?button('zone','去备菜区 →','prep'):!locked&&process?button('combine',process+' · '+recipes[dish].go):button('zone','去烹饪区 →','cook')}</div>`
    }
    const message=$('counterMessage')
    message.hidden=view!=='plate'&&view!=='waiting'
    if(view==='plate')message.innerHTML=plate(plated.dish)+'<h2>'+recipes[plated.dish].name+'</h2>'+button('send',plated.recipient?'送给'+plated.recipient+' →':opened?'选客送餐 →':'开门送餐 →')
    if(view==='waiting')message.innerHTML=toolArt(method)+'<h2>'+recipes[method].tool+'</h2>'+button('zone','继续'+process+' →','process')
  }
  return update
}
