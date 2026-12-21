import {date} from './engine.mjs'
import {balance as B, goods, seasonal, menus, outdoor, routes} from './business-data.mjs'
import {world} from './world-data.mjs'
import {nextShopDay,jumpShopYears,shopCustomer,shopMaterials} from './shop-memory.mjs'
import {tradeTuning} from './trade-arcs-data.mjs'
import {catalog} from './shop-catalog.mjs'
import {trade,bay,bays,occupied,price,flow,traffic,rules,score,closeDay,addExperience,due} from './shop-trade.mjs'
import {closeService} from './serving.mjs'

export function initBusiness(s) {
  s.business={shops:{},skills:{},visits:{},bloom:false,wages:0,turnover:0}
}

const join = (...parts) => parts.filter(Boolean).join(' · ')
const format = items => Object.entries(items || {}).map(([n,v])=>`${n}×${v}`).join('、')
const feature = (s, row) => {
  const {season,weather}=date(s)
  return [weather,season].find(sym=>row.when?.includes(sym))
}
const add = (s,items) => {
  for(const [name,num] of Object.entries(items || {})) s.bag[name]=(s.bag[name] || 0)+num
}
const routeList = s => Object.entries(s.business.shops).filter(([id])=>Object.hasOwn(routes,id))
export const rank = (s,k) => B.skillSteps.findLastIndex(x=>x<=(s.business.skills[k] || 0))
export function practice(s,skill) {
  if (!skill) return ''
  const level=rank(s,skill)
  s.business.skills[skill]=(s.business.skills[skill] || 0)+1
  return rank(s,skill)>level ? `${skill}升到 ${level+2} 级！` : ''
}
export function skillsText(s) {
  const progress=B.skills.map(k=>{
    const lv=rank(s,k)
    const next=B.skillSteps[lv+1]
    return `${k} ${lv+1}级${next ? '（'+(s.business.skills[k]||0)+'/'+next+'）':'（已熟练）'}`
  })
  return [progress.slice(0,3).join('  '),progress.slice(3).join('  '),
    `多做相关的事会长进。每升一级，相关工作和亲自经营多收 ${B.skillPay} 元。采集、钓鱼和农事满 ${B.skillHarvest+1} 级多收一份物产。`].join('\n')
}

// 地点活动与行囊共用一份结算逻辑。屏幕只预览，扣款和扣料交由 engine.spend。
// 每页的报价只能成交一次，弹层刷新后重新报价，防止旧按钮重复领钱或跨日扣料。
function offers(s,items) {
  const day=s.days, business=s.business
  let used=false
  const stale=()=>used || day!==s.days || s.business!==business
  return items.map(option=>({
    ...option,
    get disabled(){return stale()?'请重新查看今天的安排':option.disabled},
    run(){
      if(stale() || option.disabled || s.ended || s.event)return
      used=true
      return option.run()
    },
  }))
}
function action(s,row) {
  const {label,icon,time,energy,cost,needs,skill,mood,restore,limit,line}=row
  const added={...row.give}
  const lv=skill?rank(s,skill):0
  const earned=row.money ? row.money+lv*B.skillPay : 0
  const special=row.bonus && feature(s,row.bonus)
  if(special) added[row.bonus.item]=(added[row.bonus.item]||0)+1
  const main=Object.keys(added)[0]
  if(main && lv>=B.skillHarvest && ['农事','采集','钓鱼'].includes(skill)) added[main]++
  const left=limit-(s.business.visits[label]||0)
  const recovered=Math.min(world.opening.energy-s.energy,restore||0)
  const cheered=Math.min(world.maxMood-s.mood,mood||0)
  const preview=join(earned && `工钱 +${earned} 元`,format(added),recovered && `精力 +${recovered}`,
    cheered && `心情 +${cheered}`,special && `${special}天丰收`)
  const play=skill==='钓鱼'?'fish':skill==='厨艺'?'cook':undefined
  return {label,icon:icon || itemIcon(main),time,energy,cost,needs,play,product:main,
    desc:join(preview || '已经精神饱满了',skill,limit && `今天还可 ${Math.max(0,left)} 次`),
    confirm:!preview && (cost || needs)?'精力和心情都很足，仍然继续？':undefined,
    disabled:left<=0?'今天忙完啦，明天再来':'',
    run:()=>{
      if(limit) s.business.visits[label]=(s.business.visits[label]||0)+1
      add(s,added)
      s.money+=earned
      s.business.wages+=earned
      s.energy=Math.min(world.opening.energy,s.energy+(restore||0))
      s.mood=Math.min(world.maxMood,s.mood+(mood||0))
      return line+(preview?preview+'。':'')+practice(s,skill)
    }}
}
export function itemIcon(name) {
  return Object.hasOwn(goods,name) ? goods[name].icon : 'bag'
}
export function itemActions(s,name) {
  const qty=s.bag[name]
  if(!(qty>0) || !Object.hasOwn(goods,name)) return []
  const item=goods[name]
  const bonus=seasonal[date(s).season]===name
  const value=Math.floor(price(s,name)*(bonus?B.shortage:B.produce))
  const sell=(n,label)=>({label,icon:'coin',needs:{[name]:n},
    desc:join(`收款 ${n*value} 元`,bonus && '本季加价收购'),run:()=>{
      s.money+=value*n
      s.business.turnover+=value*n
      return `卖出${name}×${n}，收到 ${n*value} 元。`
    }})
  const skill=['时蔬','鲜鱼','莲藕','山菇','鸡蛋','面粉'].includes(name)?'厨艺':undefined
  return offers(s,[action(s,{...item,skill,needs:{[name]:1}}),sell(1,'卖出一份'),
    ...(qty>1?[{...sell(qty,'全部卖出'),confirm:`把全部 ${qty} 份${name}卖掉，收款 ${qty*value} 元？`}]:[])])
}
function store(s) {
  const stock=Object.entries(goods)
  const short=new Set(Object.entries(s.business.plan?.needs||{}).filter(([name,n])=>(s.bag[name]||0)<n).map(([name])=>name))
  if(short.size)stock.sort(([a],[b])=>Number(short.has(b))-Number(short.has(a)))
  return {kind:'store',title:'柳溪集市',sub:`${date(s).season}季收购加价 · ${seasonal[date(s).season]}`,
    text:(s.town?.bulletin?s.town.bulletin+'\n':'')+'先看价签，再购买一份。打开行囊可食用、使用或出售。给熟人送礼，请在人物页选「送份心意」。',
    refresh:()=>store(s),place:'market',
    items:offers(s,stock.map(([name,item])=>({
      label:name,icon:item.icon,desc:(price(s,name)===item.price?'':(price(s,name)>item.price?'涨':'降')+'到常价的 '+s.town.prices[name]+'% · ')+`行囊里有 ${s.bag[name]||0} 份 · ${item.label}`,
      cost:price(s,name),time:B.marketTime,run:()=>{
        add(s,{[name]:1})
        return `买了一份${name}，摊主麻利地包好，递到你手里。`
      }})))}
}
function menu(s,key) {
  if(key==='store') return store(s)
  const data=menus[key]
  return {title:data.title,sub:data.sub,encounter:{kind:'bench',id:key},refresh:()=>menu(s,key),items:offers(s,data.rows.map(row=>action(s,row)))}
}
// A neighbour's note is a lead, never a second sale. Opening the shop rechecks the visitor and price.
function workNote(s){
  const plan=s.business.plan
  if(plan){
    const row=catalog(plan.id)[plan.index]
    return {label:'收起备货单 · '+row.label,icon:'book',
      desc:'今天想换个打算也行。只撤回备货，不会扣材料。',
      run(){delete s.business.plan;return '纸条收好了，东西还在行囊里。'}}
  }
  const free=routeList(s).filter(([id,h])=>traffic(s,id).accepting&&!occupied(h))
  if(!free.length)return null
  const [id,shop]=free[s.days%free.length], route=routes[id]
  const choices=route.rows.map((row,i)=>feature(s,row)?i:-1).filter(i=>i>=0)
  const index=choices.length?choices[shop.count%choices.length]:(shop.count+s.days)%route.rows.length
  const row=route.rows[index],needs=shopMaterials(s,id,index)
  const {guest,words}=shopCustomer(s,id,index)
  return {label:guest+'的口信 · '+row.label,icon:route.icon,
    desc:words+'\n'+join(route.name,format(needs),'先记下，不扣料、不占单'),
    run(){
      if(!traffic(s,id).accepting||occupied(shop)||s.business.plan)return '今天的安排变了，翻到下一页看看。'
      s.business.plan={id,index,needs}
      return '记下了'+row.label+'。到'+route.name+'备货，没空也没关系。'
    }}
}
export function localActions(s,place) {
  const list=(outdoor[place]||[]).map(row=>{
    if(!row.menu) return offers(s,[action(s,row)])[0]
    const {label,icon,desc,menu:key}=row
    return {label,icon,menu:key,desc:desc || menus[key]?.sub,run:()=>menu(s,key)}
  })
  for(const [id,route] of Object.entries(routes)) {
    if(route.place===place) list.push(shopLink(s,id))
  }
  if(place==='street'){
    const row=workNote(s)
    if(row)list.push(offers(s,[row])[0])
  }
  return list
}

const title = shop => shop.level===B.levels.length-1 && !shop.auto?'暂停托管':B.levels[shop.level].title
const rate = (row,level) => Math.ceil(row*B.levels[level].speed/B.timeStep)*B.timeStep
function status(shop,route) {
  if(!shop) return `开张 ${route.rates[0]} 元`
  if(shop.scene?.retired) return '门开着，留给邻里'
  if(shop.crop) return shop.crop.left?`再过 ${shop.crop.left} 夜收${shop.crop.item}`:`${shop.crop.item}可以收获了`
  if(shop.room) return `住客还留 ${shop.room.left} 夜`
  if(shop.served) return '今日已接 '+shop.served+' 单 · 口碑 '+score(shop)
  return shop.auto?`今晚托管 +${route.daily} 元`:'可以接单'
}
function shopLink(s,id) {
  const route=routes[id], shop=s.business.shops[id]
  return {label:route.name,icon:route.icon,
    desc:join(shop && title(shop),status(shop,route),shop?`已做 ${shop.count} 单`:s.business.trials?.[id]?'已试工':route.skill+' · 免费试工'),
    run:()=>shopPage(s,id)}
}
function ledger(shop) {
  const net=shop.received-shop.paid
  return `到账 ${shop.received} 元 · 投入 ${shop.paid} 元 · 收支 ${net>0?'+':''}${net} 元`
}
export function businessPage(s) {
  return {title:'我的产业',sub:`已开 ${routeList(s).length} 家 · 可以兼营`,
    text:'在这里就能打理各家生意。亲自做起，添置设备、雇帮手，再请店长。休息不扣租金，托管后仍能亲自接单。\n当日接单前可去集市备料，或直接请人送到店里。',
    refresh:()=>businessPage(s),items:Object.keys(routes).map(id=>shopLink(s,id))}
}
export function shopPage(s,id) {
  const route=routes[id], shop=s.business.shops[id]
  const screen={title:route.name,place:route.place,refresh:()=>shopPage(s,id)}
  if(!shop) {
    const cost=route.rates[0]
    return {...screen,sub:join(route.skill,status(shop,route)),text:route.intro+'\n可选生意 · '+route.rows.map(row=>row.label).join('、'),
      items:offers(s,[{label:'开张营业',icon:'shop',...B.newShop,cost,
        desc:`先亲自打理，随时休息。店长托管后每个空闲日净收 ${route.daily} 元。`,
        confirm:`花 ${cost} 元张罗一家${route.name}？暂时不开门没有费用。`,run:()=>{
          s.business.shops[id]={level:0,received:0,paid:cost,served:0,count:0,auto:false}
          return `${route.name}挂上了新招牌。${route.intro}`
        }}])}
  }
  const items=[]
  const details=[route.intro,ledger(shop)]
  if(shop.crop) items.push(cropAction(s,route,shop))
  else if(shop.room) items.push(welcome(s,route,shop))
  else if(traffic(s,id).accepting) {
    for(const row of route.rows) {
      items.push(order(s,id,row))
      if(row.needs && Object.entries(row.needs).some(([n,k])=>(s.bag[n]||0)<k))
        items.push(order(s,id,row,true))
    }
    if(s.business.bloom) details.push(`今天有花廊引客，报价已加 ${B.bloomBonus} 元。`)
  } else details.push(traffic(s,id).explain)
  items.push(promote(s,id))
  details.push('账本含开店、升级和直接开支，行囊采购另计。')
  return {...screen,sub:join(title(shop),status(shop,route),`亲自接单 ${shop.count} 次`),
    text:details.join('\n'),items:offers(s,items)}
}
function promote(s,id) {
  const route=routes[id], shop=s.business.shops[id], current=B.levels[shop.level]
  const next=shop.level+1
  if(next>=B.levels.length) return {
    label:shop.auto?'暂停托管':'恢复托管',icon:shop.auto?'moon':'work',
    desc:`无手头订单时，每晚自动收入 ${route.daily} 元，不动用行囊。`,
    run:()=>{
      shop.auto=!shop.auto
      return route.name+(shop.auto?'恢复托管。':'暂停托管，可以自己接单。')
    }}
  const remain=current.quota-shop.count
  const label=current.action+(shop.level===0 ? route.tool : '')
  const cost=route.rates[next]
  return {label,cost,time:current.time,icon:current.icon,desc:current.note,
    disabled:remain>0?`还需亲自接 ${remain} 单`:'',
    confirm:`为${route.name}花 ${cost} 元${label}？${current.note}。`,run:()=>{
      shop.paid+=cost
      shop.level=next
      shop.auto=next===B.levels.length-1
      return `${route.name} · ${title(shop)}。${current.note}。`
    }}
}
function pay(s,shop,cash) {
  s.money+=cash
  shop.received+=cash
}
export function order(s,id,row,delivery=false,slot=0) {
  const shop=s.business.shops[id], route=routes[id], lv=B.levels[shop.level]
  const extra=feature(s,row)
  const busy=date(s).day===world.fairDay
  const unit=bay(shop,slot)
  const index=row.index??catalog(id).findIndex(r=>r.label===row.label)
  const bonus=flow(s,id)*rules.flowBonus
  const premium=(row.custom?rules.customTip+price(s,row.part):0)+(due(s,shop,index)?rules.reservationBonus:0)
  const cash=row.pay+bonus+Math.ceil(premium/(id==='inn'?row.nights:1))+lv.pay+rank(s,route.skill)*B.skillPay+(extra?B.seasonalBonus:0)
    +(busy?B.busyBonus:0)+(s.business.bloom?B.bloomBonus:0)
  const cost=(row.cost||0)+(delivery ? Object.entries(row.needs).reduce((sum,[n,k])=>sum+price(s,n)*k,B.rushFee) : 0)
  const profit= id==='inn'?cash*row.nights-cost:cash-cost
  const timing=id==='inn'?`${row.nights} 晚，每晚 ${cash} 元`:id==='garden'?`${row.nights} 夜后收获 ${cash} 元`:`收款 ${cash} 元`
  const deliveryDesc=delivery?`全套代购，含跑腿费，不扣行囊`:''
  return {label:(delivery?'送货上门 · ':'')+row.label,icon:delivery?'shop':route.icon,
    play:id==='food'?'cook':undefined,
    dish:id==='food'?row.label:undefined,
    time:rate(row.time,shop.level)+(delivery?B.rushTime:0),
    energy:Math.ceil(row.energy*lv.speed),cost,needs:delivery?undefined:row.needs,
    cash,timing,desc:join(timing,cost && `预计净收 ${profit} 元`,format(row.give),
      bonus && ('客流 '+(bonus>0?'+':'')+bonus+' 元'),busy && '节庆加价',extra && `${extra}日加价`,row.bloom && `其他店今天 +${B.bloomBonus} 元`,deliveryDesc),
    run:()=>{
      addExperience(s,id,shop,row)
      shop.served++
      shop.count++
      shop.paid+=cost
      const growth=practice(s,route.skill)
      if(id==='garden') {
        unit.crop={index,item:row.item,left:row.nights,cash,watered:false,rotation:!!row.rotation}
        if(row.partnerCrop)unit.crop.partnerCrop=true
        return `${row.label}，${timing}。今天还可以浇水增加自留收成。`+growth
      }
      if(id==='inn') {
        if(unit.scene)delete unit.scene.tour
        unit.room={index,left:row.nights,cash,tea:false}
        return row.line+timing+'，晚上到账。'+growth
      }
      pay(s,shop,cash)
      add(s,row.give)
      if(row.bloom) s.business.bloom=true
      return row.line+join(`到账 ${cash} 元`,format(row.give),row.bloom && '其他店今天有额外客流')+'。'+growth
    }}
}
export function cropAction(s,route,shop,unit=shop) {
  const crop=unit.crop
  if(crop.left) return {label:'给地浇水',icon:'rain',...B.water,
    disabled:crop.watered?'这一茬已经浇过了':'',desc:`收获日额外带回 ${B.wateredYield} 份${crop.item}`,
    run:()=>{crop.watered=true;return '一壶水浇到根，地里的苗更精神了。'}}
  return {label:'收获'+crop.item,icon:route.icon,desc:join(`收款 ${crop.cash} 元`,format(cropBasket(crop))),
    time:rate(B.topUp.time,shop.level),energy:B.topUp.energy,run:()=>harvest(s,shop,unit)}
}
const cropBasket=crop=>{
  const n=(crop.partnerCrop?tradeTuning.extraCrop:0)+(crop.rotation?rules.rotationYield:0)+(crop.committed?0:1)+(crop.watered?B.wateredYield:0)
  return n?{[crop.item]:n}:{}
}
function harvest(s,shop,unit) {
  const crop=unit.crop, basket=cropBasket(crop)
  pay(s,shop,crop.cash)
  add(s,basket)
  if(unit.scene){
    unit.scene.wet=!!(crop.watered||crop.item==='莲藕')
    unit.scene.display=unit.scene.wet?'田埂留着水线':'垄上的土开始发白'
    unit.scene.last='上次收了'+crop.item+'，自留'+format(basket)+'。'
  }
  delete unit.crop
  return `收获${crop.item}，货款 ${crop.cash} 元已到账。`+(crop.committed?'另交一份给对岸。':'')+
    (format(basket)?'带回'+format(basket)+'。':'')+'可以接着种下一茬。'
}
export function welcome(s,route,shop,unit=shop) {
  const room=unit.room
  return {label:'给客房送茶',icon:route.icon,needs:{茶叶:1},desc:`茶钱 +${B.welcome.bonus} 元 · 今晚另收房费 ${room.cash} 元`,
    time:B.welcome.time,energy:B.welcome.energy,disabled:room.tea?'这批客人已经喝过茶了':'',
    run:()=>{room.tea=true;pay(s,shop,B.welcome.bonus);return `客人笑着接过热茶，付了 ${B.welcome.bonus} 元茶钱。`}}
}
function settleStay(s,shop,nights,unit) {
  const room=unit.room
  const stayed=Math.min(nights,room.left)
  const cash=room.cash*stayed
  pay(s,shop,cash)
  room.left-=stayed
  if(!room.left) {
    delete unit.room
    if(unit.scene){
      const a=unit.scene
      const souvenir={window:'一张桥边的写生',bed:'一本读到一半的故事书',lamp:'一封平安到家的便条'}[a.layout]||'一张便签'
      a.display=souvenir
      a.last=(a.client||'客人')+'退了房，留下'+souvenir+'。'
      return '房费到账 '+cash+' 元。'+a.last
    }
  }
  return `房费到账 ${cash} 元，`+(room.left?`再住 ${room.left} 夜。`:'客人已退房，留下一声谢谢。')
}
function mature(crop,nights) {
  crop.left=Math.max(0,crop.left-nights)
  return `${crop.item}成熟了，等你收获 ${crop.cash} 元货款。`
}
// engine 先递增自然日。订单占用当晚，店长只在空档独立营业。
export function businessNight(s) {
  const notes=[]
  const tail=closeService(s)
  if(tail)notes.push(tail)
  for(const [id,shop] of routeList(s)) {
    const route=routes[id]
    const busy=occupied(shop)
    for(const unit of bays(shop)){
      nextShopDay(s,id,unit,notes)
      if(unit.room) notes.push(settleStay(s,shop,1,unit))
      else if(unit.crop) {
        const growing=unit.crop.left>0
        const note=mature(unit.crop,1)
        if(!unit.crop.left && shop.auto) notes.push('店长帮忙'+harvest(s,shop,unit))
        else if(!unit.crop.left && growing) notes.push(note)
      }
    }
    if(!busy && !shop.served && shop.auto) {
      pay(s,shop,route.daily)
      notes.push(`${route.name}托管入账 ${route.daily} 元。`)
    }
    closeDay(s,id,shop,notes)
    shop.served=0
  }
  s.business.visits={}
  s.business.bloom=false
  return notes
}
// 章间跳年只收尾现有合同，托管按代表性分红处理，不按离线时间逐日推算。
export function businessYears(s,years,focus) {
  if(years<=0) return []
  const notes=[]
  const tail=closeService(s)
  if(tail)notes.push(tail)
  let dividend=0
  for(const [id,shop] of routeList(s)) {
    for(const unit of bays(shop)){
      if(unit.room)notes.push(settleStay(s,shop,unit.room.left,unit))
      if(unit.crop && shop.auto)notes.push('店长帮忙'+harvest(s,shop,unit))
      else if(unit.crop?.left)notes.push(mature(unit.crop,unit.crop.left))
    }
    if(shop.auto && !occupied(shop)) {
      const cash=routes[id].daily*years*(focus==='work' ? B.jumpWork:B.jumpOther)
      pay(s,shop,cash)
      dividend+=cash
    }
    shop.served=0
    if(shop.trade)Object.assign(shop.trade,{tables:[],bookings:[],honoured:0,service:[],
      openedAt:shop.received,spentAt:shop.paid,firstScore:score(shop)})
  }
  jumpShopYears(s,notes)
  if(dividend) notes.push(`这些年店长打理的生意分红 ${dividend} 元。`)
  return notes
}
export function businessSummary(s) {
  const rows=routeList(s).map(([id,shop])=>`${routes[id].name} · ${title(shop)} · 亲自接单 ${shop.count} 次\n${ledger(shop)}`)
  if(!rows.length) rows.push('没有开店的日子，也有属于自己的节奏。')
  rows.push(`短工所得 ${s.business.wages} 元 · 卖出物品 ${s.business.turnover} 元`)
  return rows.join('\n')
}
