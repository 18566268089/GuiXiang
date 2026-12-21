import {feedback} from '../data/feedback.mjs'
import {careerRule,ct} from '../data/career.mjs'
import {farmRule,stakeItem,iconOf} from '../data/catalog.mjs'
import {seedHint} from '../systems/farming/seed-shop.mjs'
import {actor} from '../data/actors.mjs'
import {get,rows} from '../data/tables.mjs'
import {icon} from '../shared/icons.mjs'
import {sprite} from '../shared/artwork.mjs'
import {drawing} from '../shared/satchel.mjs'
import {pockets} from '../shared/satchel-data.mjs'
import {sound} from '../audio/sound.mjs'
import {crops,itemInfo,belongings as goods,gatherItems} from '../data/data.mjs'
import {ingredients,recipes} from '../systems/cooking/recipes.mjs'
import {enabled,fullness,foodInfo,canEat,mealText} from '../systems/life/diet.mjs'
import {saleLine} from './trip-pages.mjs'

// 图章、布签与物签沿用原版。只从回村篇的物品实际来源读数，不另存一份背包。
const seeds=Object.keys(crops)
const empty=Object.fromEntries(rows('pocket').map(p=>[p.key,p.empty]))
export function inventory(s){
  const items=[]
  function add(pocket,name,count,art=itemInfo[name]?.[0]){
    if(count>0)items.push({pocket,name,count,art})
  }
  function carry(key,amount=1){
    const item=goods[key]
    add(get('pocket',item.pocketId).key,item.name,amount,item.art??undefined)
  }
  if(s.trip.foot!=='ticket')carry('ticket')
  if(['notice','out'].includes(s.trip.stage))carry('bill')
  if(s.trip.sale)carry('receipt')
  const stock=ingredients(s)
  for(const key of ['rice','egg'])carry(key,stock[goods[key].name])
  if(s.day===1&&!s.night){
    for(const key of ['wood','vine'])carry(key,s.picked.filter(point=>gatherItems[point].key===key).length)
  }
  if(s.met)carry('boat')
  add('supply',stakeItem.name,s.bamboo)
  for(const [id,count] of Object.entries(s.items)){
    const item=get('item',Number(id))
    add('supply',item.name,count,iconOf(item))
  }
  if(s.walks.rubber)carry('rubber')
  const kettle=s.career?.kettle
  if(kettle==='leak'||kettle==='fixed')items.push({pocket:'supply',kettle,name:ct(kettle+'Name'),count:1})
  for(const [foodKey,count] of Object.entries(s.food)){
    if(count<=0)continue
    const {name,art}=foodInfo(foodKey)
    items.push({pocket:'food',name,count,art,foodKey})
  }
  for(const n of seeds)add('food',n,stock[n],crops[n].art)
  for(const n of seeds)add('plants',crops[n].seedName,s.seeds[n],crops[n].seedArt)
  return items
}

// 纸船与藤条的外形来自池塘和后山，避免分别与车票、棉线混淆。
function objectArt({name,art,foodKey,kettle}){
  if(kettle)return `<svg class="bagDrawing" aria-hidden="true" viewBox="0 0 100 100">
    <g transform="rotate(-9 50 50)" stroke-linejoin="round" stroke-linecap="round">
    <path d="M31 38C23 1 75 5 68 41M66 39C99 16 98 65 69 68" fill="none" stroke="#524535" stroke-width="8"/>
    <path d="M31 38C23 1 75 5 68 41M66 39C99 16 98 65 69 68" fill="none" stroke="#82a096" stroke-width="4"/>
    <path d="M34 58 14 36 8 39 32 76" fill="#759389" stroke="#4b554b" stroke-width="2"/>
    <path d="M4 42 3 26 15 31 19 39Z" fill="#d5a667" stroke="#865933" stroke-width="2"/>
    <path d="M28 37Q47 48 72 36L75 78Q51 89 27 77Z" fill="#709488" stroke="#475448" stroke-width="2"/>
    <path d="M31 44 30 74Q39 80 45 77L44 46" fill="#a6bda9"/><path d="M65 45 68 75Q59 80 54 78" fill="#53776d"/>
    <ellipse cx="50" cy="37" rx="22" ry="7" stroke="#e7ce96" stroke-width="3" fill="#4d6259"/>
    <path d="M28 73Q52 81 74 73M33 48 32 65" stroke="#ede2b1" stroke-width="2" fill="none"/>
    ${kettle==='fixed'?'<path d="M43 63 61 61 63 76 45 78Z" fill="#e7af72" stroke="#805239" stroke-width="2"/><path d="M47 66h1m8-1h1m-8 9h1m8-1h1" stroke="#83573f" stroke-width="2"/>':
      '<path d="M56 60 49 68 55 70 49 80" fill="none" stroke="#784a31" stroke-width="2"/><path d="M48 82Q39 95 48 95T48 82" fill="#add7db" stroke="#658c8d" stroke-width="2"/>'}
    </g></svg>`
  if(foodKey&&crops[foodKey])return `<span class="bagLunch">${drawing(art)}${drawing(crops[foodKey].art)}</span>`
  const dish=foodKey&&foodInfo(foodKey)
  if(dish?.dishId)return `<span class="bagLunch">${drawing(art)}<canvas class="bagDrawing" width="96" height="96" style="height:auto" data-meal-tile="${dish.tile}" aria-hidden="true"></canvas></span>`
  if(name===goods.rubber.name)return `<svg class="bagDrawing" aria-hidden="true" viewBox="0 0 80 80">
    <path d="M9 36L47 19L70 38L69 45L29 65L10 43Z" fill="#433932" stroke="#4a3826" stroke-width="2"/>
    <path d="M9 36L47 19L70 38L29 57Z" fill="#796e5e" stroke="#514842" stroke-width="2"/>
    <path d="M19 35L32 48M26 32L39 45M33 29L46 42M40 26L53 39M47 23L60 36" fill="none" stroke="#a19780" stroke-width="2.5"/></svg>`
  if(name===goods.bill.name||name===goods.receipt.name)return `<svg class="bagDrawing" aria-hidden="true" viewBox="0 0 80 80">
    <g transform="rotate(-11 40 40)"><path d="M14 8H66V70L59 68L53 71L47 68L40 71L34 68L27 71L20 68L14 70Z" fill="#fff4d6" stroke="#be9a67" stroke-width="2"/>
    <path d="M21 20H59M21 26H59M21 39H48M21 47H56M21 55H40" stroke="#bc9161" stroke-width="2"/>
    <circle cx="52" cy="52" r="12" stroke="#a85037" stroke-width="2.8" fill="#f6e1ae"/>
    <text x="52" y="58" font-size="16" text-anchor="middle" fill="#a85037">${name===goods.bill.name?'运':'付'}</text></g></svg>`
  if(name===goods.boat.name)return `<svg aria-hidden="true" class="bagDrawing" viewBox="-29 -39 58 58">
    <path fill="#dbc9a2" stroke="#aa844d" stroke-width=".6" d="M-23 -10H24L12 2L-13 1Z"/>
    <path fill="#fffde1" d="M-23 -10L3 0L-12 1Z"/><path fill="#fff7dc" d="M-10 -5L3 -22L11 -5Z"/>
    <path fill="#ecd8b4" d="M3 -22V-5H11Z"/><path fill="#fffde7" d="M24 -10L5 1L12 2Z"/></svg>`
  if(name===goods.vine.name)return `<svg aria-hidden="true" class="bagDrawing" viewBox="-36 -44 72 72">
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
  if(item.kettle)return heading+'<p>'+ct(item.kettle+'Desc',{fee:careerRule.repairFee})+'</p>'+
    primary('clue',item.kettle==='leak'?'street/hardware':'farm/chief','pin',ct(item.kettle+'Action'))
  if(name===goods.rubber.name)return heading+'<p>'+goods.rubber.desc+'</p>'+primary('pack-lamp','','home',s.zone==='room'?'去窗边垫灯脚':'回老屋垫灯脚')
  if(name===goods.bill.name)return heading+'<p>'+goods.bill.desc+'</p>'+primary('guide','','pin',s.zone==='town'?'去行包房':'看指引')
  if(name===goods.receipt.name)return heading+'<p>第 '+s.trip.sale.day+' 天 · 老屋<br>'+saleLine(s)+'<br>'+goods.receipt.desc+'</p>'
  if(pocket==='plants'){
    const n=seeds.find(key=>crops[key].seedName===name),c=crops[n]
    return heading+`<p>浇水 ${c.nights} 晚成熟。${farmRule.seedReturn?'每次收获会留'+(farmRule.seedReturn===1?'一':farmRule.seedReturn)+'份种子。':''}</p>`+
      primary('seed',n,'leaf',s.seed===n?'正在用这包':'拿来播种',s.phase==='free'?'':feedback('bagLesson'))
  }
  if(pocket==='food'){
    if(item.foodKey){
      const food=foodInfo(item.foodKey)
      const why=canEat(s,item.foodKey)
      return heading+`<p class="bagNutrition">${mealText('foodStats',food)}</p>`+
        primary('eat-food',item.foodKey,'food',mealText('eatFood'),why)+
        `<p class="bagTaste">${mealText('foodNow',{value:fullness(s)})} · ${food.desc}</p>`
    }
    const c=crops[name],recipe=c?name:'egg'
    const reason=!enabled(s)&&s.lastMeal===s.day?feedback('bagFull'):
      !['dinner','free'].includes(s.phase)?feedback('bagRepair'):''
    const desc=c?'收菜价每份 '+c.price+' 元，装筐后次日收款。':itemInfo[name][1]
    const cook=recipes.some(row=>row.id===recipe)?primary('pack-cook',recipe,'food',c?'到灶台做菜':'做蛋炒饭',reason):''
    const actions=c?`<div class="bagSale">
      <button type="button" data-do="pack-crate" data-key="${name}"><span>去装筐</span><strong>${c.price} 元 / 份</strong></button>
      ${s.met?`<button type="button" data-do="pack-gift" data-key="${name}" ${s.giftDay===s.day?'disabled':''}><span>${feedback('bagGift')}</span><strong>${s.giftDay===s.day?'今天已送':'带一份'}</strong></button>`:''}
    </div>`:''
    return heading+`<p class="bagEffect">${desc}</p>`+cook+actions
  }
  if(name===stakeItem.name){
    const p=s.plots[nearPlot]
    const why=s.phase!=='free'?feedback('bagLesson'):p?.stage!=='growing'?feedback('stakeNear'):p.stake?feedback('stakeDone'):count<farmRule.stakeCost?'需要 '+farmRule.stakeCost+' 截'+stakeItem.name+'。':''
    return heading+'<p>'+itemInfo[name][1]+'</p>'+primary('stake','','work','搭上竹架',why)
  }
  if(!Object.hasOwn(itemInfo,name))return heading
  const note=name===goods.wood.name?(goods.wood.desc+(count===3?feedback('woodFull'):'')):
    name===goods.boat.name&&s.echo?feedback('boatEcho'):itemInfo[name][1]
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
      if(!acquired)return `<p class="bagEmpty">${icon('leaf')}${feedback('noSeeds')}</p>`
      return seeds.map(n=>`<button type="button" class="bagObject seedPacket" data-seed="${n}" data-key="${n}" data-do="seed" aria-pressed="${s.seed===n}" ${!s.seeds[n]||s.phase!=='free'?'disabled':''} title="浇水 ${crops[n].nights} 晚成熟">${drawing(crops[n].art)}<b>${n}<small>×${s.seeds[n]}</small></b></button>`).join('')
    }
    function tag(){
      if(seedsOpen){
        if(!acquired)return `<div class="bagWelcome">${drawing('seed')}<div><h2>种子袋</h2><p>${feedback('seedIntro')}</p></div></div>`
        const n=s.seed,c=crops[n]
        const hint=s.phase!=='free'?feedback('seedLesson'):
          !farmRule.seedReturn?(s.seedShop.debt||!seeds.some(k=>s.seeds[k])||s.harvests?seedHint(s):feedback('seedConsume')):
          seeds.some(k=>s.seeds[k])?feedback('seedSwitch'):feedback('seedWait')
        return `<div class="bagPortrait">${drawing(c.art)}<div><small>种子袋 · ${s.seeds[n]?'正在用':'这包用完了'}</small><h2>${n}</h2></div></div>
          <p>浇水 ${c.nights} 晚成熟，收菜价每份 ${c.price} 元。</p><p class="bagHint">${hint}</p>`
      }
      if(current)return itemDesc(s,current,nearPlot)
      const hint=items.length>6?'袋里有 '+items.length+' 种，向上翻看更多。':items.length?feedback('bagInspect'):feedback('bagSeeds')
      return `<div class="bagWelcome">${drawing('明信片')}<div><h2>${actor('player').fullName}的行囊</h2><p>${hint}</p></div></div>`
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
    // 同一主料能做几道菜，行囊和物签都用灶台上的成品作角标。
    for(const badge of bag.querySelectorAll('[data-meal-tile]')){
      sprite(badge.getContext('2d'),'meals',Number(badge.dataset.mealTile),48,90,90,82)
    }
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
