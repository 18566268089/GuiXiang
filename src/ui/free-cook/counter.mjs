import {ingredients} from '../../data/free-cook.mjs'
import {url} from '../../shared/artwork.mjs'
import {recipes,names} from './menu.mjs'
import {art,plate,toolArt} from './paint.mjs'
import {icon} from './ingredients.mjs'

const areas=[['prep','备菜区','basket'],['process','处理区','knife'],['cook','烹饪区','pan']]
const labels=['主材','配菜','调料']
const button=(action,text,id='',extra='')=>`<button data-do="${action}" data-id="${id}" ${extra}>${text}</button>`

// 食材架只显示已采购的食材，位置按两层木板和右手调料架排布。
function rack(stock,items,locked){
  const goods=ingredients.filter(i=>stock[i.key]>0)
  function pick({key,label}){
    const chosen=items.some(it=>it.id===key)
    const image=key==='egg'?`<span class="eggs">${art('bowl')}${art(key)}</span>`:art(key)
    return button('take',image+`<span>${chosen?icon('tick'):''}${label}${stock[key]>1?' ×'+stock[key]:''}</span>`,
      key,`aria-label="${label}" aria-pressed="${chosen}" ${locked?'disabled':''}`)
  }
  const food=goods.filter(i=>i.kind!=='spice'),spices=goods.filter(i=>i.kind==='spice')
  const mid=Math.ceil(food.length/2)
  return `<div class="foodRow firstRow">${food.slice(0,mid).map(pick).join('')}</div>
    <div class="foodRow lastRow">${food.slice(mid).map(pick).join('')}</div>
    <div class="seasonings">${spices.map(pick).join('')||'<em>没备调料</em>'}</div>`
}

export function installCounter($){
  const app=$('app')
  app.classList.add('service')
  for(const key of ['orderPantry','orderBoard','orderStove'])app.style.setProperty('--'+key,'url("'+url(key)+'")')
  app.insertAdjacentHTML('beforeend',`<header class="zoneHead">
    ${button('hall','← 回面馆')}
    <nav aria-label="工作区域">${areas.map(([key,name,im])=>button('zone',icon(im)+name,key)).join('')}</nav>
    <div>${button('book',icon('book')+'菜谱') }${button('help',icon('help'),'','aria-label="玩法说明"')}</div>
    </header>
    <div id="slip"></div>
    <div id="rack"></div>
    <div id="knifeDesk"></div>
    <div id="picked" aria-label="备菜盘"></div>
    <div id="counterMessage"></div>`)
  function update({zone,method,order,stock,items,board,category,foodLabel,locked,view,process,dish,plated}){
    app.dataset.area=zone;app.dataset.view=view
    for(const tab of app.querySelectorAll('.zoneHead nav button'))tab.setAttribute('aria-pressed',tab.dataset.id===zone)
    $('slip').innerHTML=`<b>${recipes[method].tool}</b><strong>${'壹贰叁肆'[order.no-1]}　${order.who} · ${order.label}</strong><span>${order.line}</span>`
    const cut=view==='cut',prep=view==='shelf'
    $('scene').hidden=cut&&(locked||!board.id)
    $('rack').hidden=!prep
    if(prep){
      const shelf=$('rack')
      const scroll=[...shelf.querySelectorAll('.foodRow')].map(row=>row.scrollLeft)
      shelf.innerHTML=rack(stock,items,locked)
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
      $('picked').innerHTML=`<b>${icon('basket')}备菜盘</b><div>${food||'<em>'+(prep?'点架上的食材取用，再点放回':'去备菜区取料')+'</em>'}</div>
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
    if(view==='plate')message.innerHTML=plate(plated.dish)+'<h2>'+recipes[plated.dish].name+'</h2>'+button('send','选客送餐 →')
    if(view==='waiting')message.innerHTML=toolArt(method)+'<h2>'+recipes[method].tool+'</h2>'+button('zone','继续'+process+' →','process')
  }
  return update
}
