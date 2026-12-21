import {bindGoodsArt,drawing} from './satchel.mjs'
import {suppliers} from './suppliers.mjs'

// 桌上的物件只是动作的入口。原始索引用于结算，不能跟着摆放顺序改变。
const prop=n=>'<i aria-hidden="true" class="prop" style="background-position:'+n%3*50+'% '+Math.floor(n/3)*100+'%"></i>'
function keepsake(o,id){
  switch(o.icon){
    case 'star':return prop(1)
    case 'chat':return drawing('陶茶盏')
    case 'gift':return drawing('香囊')
    case 'book':return o.speech?prop(3):drawing('相框')
    case 'bag':return drawing(suppliers[id]?.[0])
    case 'heart':return drawing(o.speech?'花冠':'手捧花')
    case 'home':return o.confirm||o.speech?.startsWith('family:child:')?drawing('布老虎'):o.speech?drawing('竹茶盘'):prop(4)
    case 'leaf':return drawing(o.confirm?'干花书签':'油纸伞')
    default:return prop(3)
  }
}

export function renderNPC({layer,sp,s,id,nested,scroll,esc,icon,paintFace,costNote,unavailable,clk}){
  const supply=sp.encounter.kind==='supply'
  const name=s.social.byId[id]?.name
  const meeting=sp.items?.some(o=>o.speech==='npc:'+id)
  const command=(key,label)=>`<button type="button" class="round" data-cmd="${key}" aria-label="${label}" title="${label}">${icon(key)}</button>`
  const portrait=name?`<div class="npcPhoto">${paintFace(id,true)}<b>${esc(name)}</b></div>`:''
  function choice(o,i,action=false){
    const reason=unavailable(o),cost=costNote(o)
    return `<button type="button" class="option ${action?'npcReply':'npcObject'}" data-option="${i}" ${reason?'disabled':''}>
      ${action?'':'<span class="npcToken">'+keepsake(o,id)+'</span>'}<b>${esc(o.label)}</b>
      ${cost?'<small class="npcCost">'+esc(cost)+'</small>':''}
      ${o.desc?'<small>'+esc(o.desc)+'</small>':''}
      ${reason?'<small class="reason">'+esc(reason)+'</small>':''}
    </button>`
  }
  function objects(){
    const entries=(sp.items||[]).map((o,i)=>({o,i}))
    const rank=o=>o.icon==='star'?0:o.speech?.startsWith('story:')?1:o.icon==='chat'?2:o.icon==='gift'?3:o.confirm?5:4
    return entries.sort((a,b)=>rank(a.o)-rank(b.o)).map(({o,i})=>choice(o,i,o.icon==='check')).join('')
  }
  function receipt(){
    const [line,terms]=sp.text.split('\n\n')
    const item=suppliers[id][0]
    return `<div class="npcVendor">${portrait}<p>${esc(line)}</p></div>
      <div class="npcBill">
        <div class="npcGoods">${drawing(item)}<b>${esc(item)}</b></div>
        <p>${esc(terms)}</p>
        ${sp.items.length?choice(sp.items[0],0,true):'<span class="npcSeal">已订</span>'}
      </div>`
  }
  function encounter(){
    const sub=sp.sub&&sp.sub!==name?'<div class="npcRole">'+esc(sp.sub)+'</div>':''
    const notes=sp.text?'<p class="npcNotes">'+esc(sp.text)+'</p>':''
    const profile=sub+(meeting?notes:'')
    const actions=sp.items?.length?'<div class="npcObjects">'+objects()+'</div>':''
    const table=meeting?actions:sp.items?.[0]?.icon==='check'?notes+actions:actions+notes
    return `<div class="npcHost">${portrait}${profile?'<div class="npcNote">'+profile+'</div>':''}</div>
      <div class="npcTable">${table}</div>`
  }
  layer.innerHTML=`<article class="npcVisit" role="dialog" aria-modal="true" aria-label="${esc(sp.title)}">
    <header>${nested?command('back','返回'):'<span></span>'}
      <h2>${esc(meeting?'和'+name+'来往':sp.title)}</h2>${command('close','关闭')}
    </header>
    <div id="sheet" class="${supply?'npcOrder':'npcMeet'}">${supply?receipt():encounter()}</div>
    <div class="miniStats">${icon('clock')}${clk(s.minute)}${icon('energy')}${s.energy}${icon('smile')}${s.mood}${icon('coin')}${s.money}</div>
  </article>`
  bindGoodsArt(layer.firstElementChild)
  layer.querySelector('#sheet').scrollTop=scroll
  return true
}
