import {farmRule,stakeItem,iconOf} from '../data/catalog.mjs'
import {get} from '../data/tables.mjs'
import {icon} from '../shared/icons.mjs'
import {drawing} from '../shared/satchel.mjs'
import {pockets} from '../shared/satchel-data.mjs'
import {sound} from '../audio/sound.mjs'
import {crops,itemInfo} from '../data/data.mjs'
import {ingredients,recipes} from '../systems/cooking/recipes.mjs'
import {saleLine} from './trip-pages.mjs'

// 图章、布签与物签沿用原版。只从回村篇的物品实际来源读数，不另存一份背包。
const seeds=Object.keys(crops)
const empty={
  all:'行囊里还没有东西。',
  food:'没有带吃的。',
  plants:'还没有种子。拿到种子后可以在这里换种。',
  supply:'暂时用不着带材料。',
  craft:'还没有收起纪念品。'
}
export function inventory(s){
  const items=[]
  function add(pocket,name,count,art=itemInfo[name]?.[0]){
    if(count>0)items.push({pocket,name,count,art})
  }
  if(s.trip.foot!=='ticket')add('craft','车票',1)
  if(['notice','out'].includes(s.trip.stage))add('craft','托运单',1)
  if(s.trip.sale)add('craft','收菜小票',1)
  const stock=ingredients(s)
  add('food','白饭',stock.白饭)
  add('food','鸡蛋',stock.鸡蛋)
  if(s.day===1&&!s.night){
    add('supply','木板',s.picked.filter(id=>id.startsWith('wood')).length)
    add('supply','藤条',Number(s.picked.includes('vine')))
  }
  if(s.met)add('craft','纸船',1)
  add('supply',stakeItem.name,s.bamboo)
  for(const [id,count] of Object.entries(s.items)){
    const item=get('item',Number(id))
    add('supply',item.name,count,iconOf(item))
  }
  if(s.walks.rubber)add('supply','橡胶皮',1,'rubber')
  for(const n of seeds)add('food',n,stock[n],crops[n].art)
  for(const n of seeds)add('plants',crops[n].seedName,s.seeds[n],crops[n].seedArt)
  return items
}

// 纸船与藤条的外形来自池塘和后山，避免分别与车票、棉线混淆。
function objectArt({name,art}){
  if(name==='橡胶皮')return `<svg class="bagDrawing" aria-hidden="true" viewBox="0 0 80 80">
    <path d="M9 36L47 19L70 38L69 45L29 65L10 43Z" fill="#433932" stroke="#4a3826" stroke-width="2"/>
    <path d="M9 36L47 19L70 38L29 57Z" fill="#796e5e" stroke="#514842" stroke-width="2"/>
    <path d="M19 35L32 48M26 32L39 45M33 29L46 42M40 26L53 39M47 23L60 36" fill="none" stroke="#a19780" stroke-width="2.5"/></svg>`
  if(name==='托运单'||name==='收菜小票')return `<svg class="bagDrawing" aria-hidden="true" viewBox="0 0 80 80">
    <g transform="rotate(-11 40 40)"><path d="M14 8H66V70L59 68L53 71L47 68L40 71L34 68L27 71L20 68L14 70Z" fill="#fff4d6" stroke="#be9a67" stroke-width="2"/>
    <path d="M21 20H59M21 26H59M21 39H48M21 47H56M21 55H40" stroke="#bc9161" stroke-width="2"/>
    <circle cx="52" cy="52" r="12" stroke="#a85037" stroke-width="2.8" fill="#f6e1ae"/>
    <text x="52" y="58" font-size="16" text-anchor="middle" fill="#a85037">${name==='托运单'?'运':'付'}</text></g></svg>`
  if(name==='纸船')return `<svg aria-hidden="true" class="bagDrawing" viewBox="-29 -39 58 58">
    <path fill="#dbc9a2" stroke="#aa844d" stroke-width=".6" d="M-23 -10H24L12 2L-13 1Z"/>
    <path fill="#fffde1" d="M-23 -10L3 0L-12 1Z"/><path fill="#fff7dc" d="M-10 -5L3 -22L11 -5Z"/>
    <path fill="#ecd8b4" d="M3 -22V-5H11Z"/><path fill="#fffde7" d="M24 -10L5 1L12 2Z"/></svg>`
  if(name==='藤条')return `<svg aria-hidden="true" class="bagDrawing" viewBox="-36 -44 72 72">
    ${Array.from({length:7},(_,i)=>`<ellipse cx="${i%2*5-3}" cy="${-11+i}" rx="${23+i*.65}" ry="13" transform="rotate(${i*4})" stroke="${['#6b5126','#828333','#a98a47'][i%3]}" stroke-width="3.2" fill="none"/>
      <ellipse rx="9" ry="4" transform="translate(${-18+i*6} ${-17+i*3}) rotate(${i*57})" fill="${i%2?'#648143':'#92a255'}"/>`).join('')}
    <path stroke="#edbd6f" stroke-width="4" d="M23 -20V8"/></svg>`
  return drawing(art)
}
function primary(action,key,glyph,title,why=''){
  return `<button type="button" class="bagPrimary" data-use="main" data-do="${action}" data-key="${key}" ${why?'disabled':''}>${icon(glyph)}${title}</button>${why?'<p class="bagWhy">'+why+'</p>':''}`
}
function itemDesc(s,item,nearPlot){
  const {name,count,pocket}=item
  const heading=`<div class="bagPortrait">${objectArt(item)}<div><small>包里还有 ${count} 份</small><h2>${name}</h2></div></div>`
  if(name==='橡胶皮')return heading+'<p>五金铺师傅从边角料里剪下来的，大小正好垫灯脚。</p>'+primary('pack-lamp','','home',s.zone==='room'?'去窗边垫灯脚':'回老屋垫灯脚')
  if(name==='托运单')return heading+'<p>镇客运站 · 行包房。留站自取。箱角画了一只歪灯泡。</p>'+primary('guide','','pin',s.zone==='town'?'去行包房':'看指引')
  if(name==='收菜小票')return heading+'<p>第 '+s.trip.sale.day+' 天 · 老屋<br>'+saleLine(s)+'<br>已结清。镇上的菜市留着过秤簿。</p>'
  if(pocket==='plants'){
    const n=seeds.find(key=>crops[key].seedName===name),c=crops[n]
    return heading+`<p>浇水 ${c.nights} 晚成熟。${farmRule.seedReturn?'每次收获会留'+(farmRule.seedReturn===1?'一':farmRule.seedReturn)+'份种子。':''}</p>`+
      primary('seed',n,'leaf',s.seed===n?'正在用这包':'拿来播种',s.phase==='free'?'':'先跟村长种完第一垄。')
  }
  if(pocket==='food'){
    const c=crops[name],recipe=c?name:'egg'
    const reason=s.lastMeal===s.day?'今天已经吃过饭了。':
      !['dinner','free'].includes(s.phase)?'先把老屋修好，晚上再下厨。':''
    const desc=c?'收菜价每份 '+c.price+' 元，装筐后次日收款。':itemInfo[name][1]
    const cook=recipes.some(row=>row.id===recipe)?primary('pack-cook',recipe,'food',c?'到灶台做菜':'做蛋炒饭',reason):''
    const actions=c?`<div class="bagSale">
      <button type="button" data-do="pack-crate" data-key="${name}"><span>去装筐</span><strong>${c.price} 元 / 份</strong></button>
      ${s.met?`<button type="button" data-do="pack-gift" data-key="${name}" ${s.giftDay===s.day?'disabled':''}><span>送给许老师</span><strong>${s.giftDay===s.day?'今天已送':'带一份'}</strong></button>`:''}
    </div>`:''
    return heading+`<p class="bagEffect">${desc}</p>`+cook+actions
  }
  if(name===stakeItem.name){
    const p=s.plots[nearPlot]
    const why=s.phase!=='free'?'先跟村长种完第一垄。':p?.stage!=='growing'?'走到正在长的菜旁，打开行囊。':p.stake?'这一垄已经搭好架了。':count<farmRule.stakeCost?'需要 '+farmRule.stakeCost+' 截'+stakeItem.name+'。':''
    return heading+'<p>'+itemInfo[name][1]+'</p>'+primary('stake','','work','搭上竹架',why)
  }
  if(!Object.hasOwn(itemInfo,name))return heading
  const note=name==='木板'?('后山拆下来的旧窗板，修窗要用三块。'+(count===3?'都凑齐了。':'')):
    name==='纸船'&&s.echo?'那天和许老师折的船，真的漂到了对岸。':itemInfo[name][1]
  return heading+'<p>'+note+'</p>'
}

export function createPack(s,{nearPlot=-1,ride=false,openSeeds=false}={}){
  let pocket='all',selected='',seedsOpen=openSeeds,scroll=0,focus='',host
  function mount(layer){
    host=layer
    const items=inventory(s).filter(i=>pocket==='all'||i.pocket===pocket)
    const current=items.find(i=>i.name===selected)
    if(!current)selected=''
    const acquired=['lesson','free'].includes(s.phase)
    function stock(){
      if(!items.length)return `<p class="bagEmpty">${icon('leaf')}${empty[pocket]}</p>`
      return items.map(i=>`<button type="button" class="bagObject" data-good="${i.name}" aria-pressed="${i===current}">${objectArt(i)}<b>${i.name}</b><small>×${i.count}</small></button>`).join('')
    }
    function packets(){
      if(!acquired)return `<p class="bagEmpty">${icon('leaf')}种子袋还是空的。</p>`
      return seeds.map(n=>`<button type="button" class="bagObject seedPacket" data-seed="${n}" data-key="${n}" data-do="seed" aria-pressed="${s.seed===n}" ${!s.seeds[n]||s.phase!=='free'?'disabled':''} title="浇水 ${crops[n].nights} 晚成熟">${drawing(crops[n].art)}<b>${n}<small>×${s.seeds[n]}</small></b></button>`).join('')
    }
    function tag(){
      if(seedsOpen){
        if(!acquired)return `<div class="bagWelcome">${drawing('seed')}<div><h2>种子袋</h2><p>袋口缝得很牢，拿到种子就收在这里。</p></div></div>`
        const n=s.seed,c=crops[n]
        const hint=s.phase!=='free'?'跟村长学完种地，就能自己挑种子。':
          !farmRule.seedReturn?'播种时用掉一份。':seeds.some(k=>s.seeds[k])?'点一包种子换种。播种时用掉一份，收菜时会留种。':'种子都在地里，等菜熟了就能留种。'
        return `<div class="bagPortrait">${drawing(c.art)}<div><small>种子袋 · ${s.seeds[n]?'正在用':'这包用完了'}</small><h2>${n}</h2></div></div>
          <p>浇水 ${c.nights} 晚成熟，收菜价每份 ${c.price} 元。</p><p class="bagHint">${hint}</p>`
      }
      if(current)return itemDesc(s,current,nearPlot)
      const hint=items.length>6?'袋里有 '+items.length+' 种，向上翻看更多。':items.length?'点一样东西，拿起来看看。':'种子袋一直缝在包口。'
      return `<div class="bagWelcome">${drawing('明信片')}<div><h2>小满的行囊</h2><p>${hint}</p></div></div>`
    }
    const tabs=pockets.map(p=>`<button type="button" data-pocket="${p.id}" aria-pressed="${!seedsOpen&&pocket===p.id}">${p.label}</button>`).join('')
    const indoors=s.zone==='room',heading=seedsOpen?'种子袋':'行囊'
    const bike=s.phase==='free'?`<button type="button" class="packTool bikeTool" data-tool="bike" data-do="pack-bike" ${indoors?'disabled':''}>${drawing('bike')}<b>${indoors?'出门骑':ride?'下车':'骑车'}</b></button>`:''
    const time=[Math.floor(s.minute/60),Math.floor(s.minute%60)].map(v=>String(v).padStart(2,'0')).join(':')
    if(!layer.querySelector('#satchel'))layer.innerHTML='<article id="satchel" role="dialog" aria-modal="true"></article>'
    const bag=layer.firstElementChild
    bag.setAttribute('aria-label',heading)
    bag.innerHTML=`<section class="rucksack">
      <h1>${seedsOpen?heading:'行 囊'}</h1>
      <button type="button" class="packClose" aria-label="合上行囊" data-cmd="close" data-do="close">${icon('close')}</button>
      <div class="bagTabs">${tabs}</div>
      <div class="bagLining ${!seedsOpen&&items.length<=3?'sparse':''}" aria-label="包内物品">${seedsOpen?packets():stock()}</div>
      <button type="button" class="packTool seedTool" data-tool="seed" aria-pressed="${seedsOpen}">${drawing('seed')}<b>${seedsOpen?'收好种子':'种子袋'}</b></button>
      ${bike}<div class="bagPurse">${icon('coin')}${s.cash.toLocaleString('zh-CN')} 元</div>
    </section><aside class="bagTag" aria-live="polite"><div class="bagPaper">${tag()}</div>
      <footer>${icon('clock')}${time}${icon('energy')}${s.energy}${icon('smile')}${s.mood}</footer></aside>`
    const lining=bag.querySelector('.bagLining')
    lining.scrollTop=scroll
    const active=Array.from(bag.querySelectorAll('button')).find(b=>focus&&[b.dataset.good,b.dataset.pocket,b.dataset.tool].includes(focus))
    active?.focus({preventScroll:true})
    bag.onclick=e=>{
      const b=e.target.closest('button')
      if(!b||b.disabled)return
      scroll=lining.scrollTop
      if(b.dataset.do)return
      e.stopPropagation()
      sound.fx('tap')
      if(b.dataset.good){
        focus=selected=b.dataset.good
      }else{
        selected='';scroll=0
        if(b.dataset.tool==='seed'){seedsOpen=!seedsOpen;focus='seed'}
        if(b.dataset.pocket){pocket=focus=b.dataset.pocket;seedsOpen=false}
      }
      mount(layer)
    }
  }
  return {mount,back(){
    if(!host||!seedsOpen||openSeeds)return false
    seedsOpen=false;scroll=0;focus='seed'
    mount(host)
    return true
  }}
}
