import {date,spend} from './engine.mjs'
import {routes,workshop as W} from './business-data.mjs'
import {socialConfig} from './social-data.mjs'
import {world} from './world-data.mjs'
import {serve,validService,promisedMeal} from './serving.mjs'

import {needsKitchen,startTrade,finishTradeWork} from './trade-arcs-state.mjs'
import {catalog,lockFor,baseCount} from './shop-catalog.mjs'
import {menuOf,traffic,seat,seats,bays,due,rules,score} from './shop-trade.mjs'

const ids=Object.keys(routes)
const record=v=>!!v && typeof v==='object' && !Array.isArray(v)
const nat=v=>Number.isSafeInteger(v)&&v>=0
const line=v=>typeof v==='string'&&v.length<=360
const flag=v=>typeof v==='boolean'
const oneOf=(...items)=>v=>items.includes(v)
const fields={
  last:line,display:line,client:line,day:nat,repeat:nat,box:flag,radio:flag,yanMeal:oneOf('table','box'),
  yanDay:nat,yanGeneration:nat,yanVisits:nat,broth:flag,wet:flag,layout:oneOf(...W.layout),scraps:flag,
  garland:oneOf('',...Object.keys(W.doors)),wilt:flag,back:flag,retired:flag,autoBefore:flag,
  favor:flag,trained:nat,trainedGuest:line,route:line,workpiece:line,notice:line,tour:flag,
  family:line,recipes:v=>Array.isArray(v)&&v.length<=catalog('food').length&&v.every(i=>nat(i)&&catalog('food')[i]&&v.indexOf(i)===v.lastIndexOf(i))
}
function validTrade(s,id,shop){
  const t=shop.trade
  if(t===undefined)return true // Existing saves acquire the ledger on their next transaction.
  const rows=catalog(id)
  const known=i=>nat(i)&&!!rows[i]
  const bounded=(arr,max,pred)=>Array.isArray(arr)&&arr.length<=max&&arr.every(pred)
  const reputation=v=>nat(v)&&v<=rules.scoreCap
  if(!record(t)||!reputation(t.score)||!reputation(t.firstScore)||!nat(t.openedAt)||!nat(t.spentAt)||
    t.openedAt>shop.received||t.spentAt>shop.paid||!nat(t.honoured??0)||(t.honoured||0)>shop.served||
    !record(t.counts)||!Object.entries(t.counts).every(([i,n])=>known(Number(i))&&String(Number(i))===i&&nat(n)&&n<=shop.count))return false
  if(!bounded(t.menu,3,(n,i)=>known(n)&&!lockFor(shop,rows[n])&&t.menu.indexOf(n)===i)||
    t.menu.length>0&&t.menu.length<baseCount(id)||
    !bounded(t.bays,rules.expansion[id]?.length||0,u=>record(u)&&record(u.scene))||
    !bounded(t.tables,id==='food'?2:0,(v,i)=>record(v)&&[1,2].includes(v.table)&&t.tables.findIndex(u=>u.table===v.table)===i&&
      nat(v.day)&&v.day===s.days&&nat(v.until)&&v.until<=world.bedtime+rules.tableTime&&
      ['','yan'].includes(v.person)&&line(v.guest)&&rows.some(r=>r.label===v.label)))return false
  if(!bounded(t.bookings,2*rules.maxAppointments,(v,i)=>record(v)&&known(v.index)&&!lockFor(shop,rows[v.index])&&line(v.guest)&&
    flag(v.custom)&&flag(v.auto)&&[s.days,s.days+1].includes(v.day)&&
    t.bookings.findIndex(u=>u.index===v.index&&u.day===v.day)===i))return false
  if([s.days,s.days+1].some(day=>t.bookings.filter(v=>v.day===day).length>rules.maxAppointments))return false
  return bounded(t.service,shop.served,v=>record(v)&&known(v.index)&&[v.auto,v.booked,v.custom].every(flag))&&
    bounded(t.reports,rules.reportDays,v=>record(v)&&[v.orders,v.income,v.costs,v.change,v.booked,v.extras].every(nat)&&
      flag(v.managed)&&nat(v.day)&&v.booked<=v.orders&&v.extras<=v.orders)
}
function validUnit(id,u){
  if(u.room!==undefined){
    const r=u.room
    if(id!=='inn'||!record(r)||!nat(r.cash)||!nat(r.left)||r.left===0||!flag(r.tea)||
      !catalog(id).some(v=>v.nights>=r.left&&(r.index===undefined||v.index===r.index)))return false
  }
  if(u.crop!==undefined){
    const c=u.crop
    if(id!=='garden'||!record(c)||!nat(c.cash)||!nat(c.left)||!flag(c.watered)||
      c.committed!==undefined&&!flag(c.committed)||c.rotation!==undefined&&!flag(c.rotation)||c.partnerCrop!==undefined&&!flag(c.partnerCrop)||
      !catalog(id).some(v=>v.item===c.item&&v.nights>=c.left&&(c.index===undefined||v.index===c.index)))return false
  }
  const a=u.scene
  if(a===undefined)return true
  if(!record(a)||a.tour&&(id!=='inn'||u.room)||a.retired&&u.auto||a.trained!==undefined&&!catalog(id)[a.trained])return false
  return Object.entries(a).every(([k,v])=>Object.hasOwn(fields,k)&&fields[k](v))
}
export function validShops(s) {
  const b=s?.business
  if(!record(b?.shops))return false
  if(b.trials!==undefined&&(!record(b.trials)||Object.entries(b.trials).some(([k,v])=>!ids.includes(k)||v!==true)))return false
  if(b.plan!==undefined){
    const p=b.plan
    if(!record(p)||!ids.includes(p.id)||!b.shops[p.id]||!nat(p.index)||!record(p.needs)||
      p.custom!==undefined&&!flag(p.custom)||p.slot!==undefined&&(!nat(p.slot)||p.slot>0&&!b.shops[p.id].trade?.bays?.[p.slot-1]))return false
    const row=catalog(p.id)[p.index]
    if(!row||lockFor(b.shops[p.id],row)||Object.entries(p.needs).some(([k,v])=>!nat(v)||v<1||v>(Object.hasOwn(row.needs||{},k)?row.needs[k]:0)+Number(!!p.custom&&row.part===k)))return false
    if(p.id==='food'&&Object.entries({...row.needs,...(p.custom?{[row.part]:(row.needs[row.part]||0)+1}:{})}).some(([k,v])=>p.needs[k]!==v))return false
  }
  if(b.plan?.packed!==undefined||b.plan?.staged!==undefined){
    const p=b.plan
    if(p.id!=='food'||!Array.isArray(p.packed)||!flag(p.staged))return false
    const needed=Object.keys(p.needs)
    if(p.packed.length>needed.length||p.packed.some((v,i)=>!needed.includes(v)||p.packed.indexOf(v)!==i)||
      p.staged&&p.packed.length!==needed.length)return false
  }
  if(s.home?.service && !validService(s))return false
  return Object.entries(b.shops).every(([id,shop])=>{
    if(!ids.includes(id)||!record(shop)||!validTrade(s,id,shop))return false
    return bays(shop).every(u=>validUnit(id,u))
  })
}

export const shopStage=s=>s.mode==='free'?W.customer.length-1:s.stageIndex
export function shopMaterials(s,id,index){
  const a=s.business.shops[id]?.scene
  const needs={...catalog(id)[index].needs}
  if(id==='craft'&&index===1&&a?.scraps)delete needs.竹材
  if(id==='flower'&&a?.garland){
    if(index===0)needs.野花--
    else if(index===1)delete needs.竹材
  }
  return needs
}
export function shopCustomer(s,id,index,channel='local'){
  const shop=s.business.shops[id], a=shop?.scene||{}, who=s.social?.byId?.yan
  const stage=shopStage(s), pool=W.customer[stage]
  if(id==='inn'&&index===0&&a.tour&&!shop.room&&channel==='local')
    return {person:'',guest:'陶姐带来的旅人',words:'“那盏灯从街角就能看见。今晚，我能不能在这儿歇一宿？”'}
  const row=catalog(id)[index],reserved=due(s,shop,index)
  const inFestival=date(s).day===socialConfig.festivalDay &&
    s.minute>=socialConfig.festivalHours[0]*60 && s.minute<socialConfig.festivalHours[1]*60
  const canVisit=id==='food'&&channel==='local'&&who&&!who.arrival&&
    s.social.invite?.id!=='yan'&&!inFestival&&s.generation===1&&
    a.yanDay!==s.days&&!seats(s,shop).some(t=>t.person==='yan')
  // First opportunity, one guaranteed return and occasional visits after that.
  if(canVisit&&(!reserved&&needsKitchen(s)||!a.yanVisits||reserved?.guest==='周砚'||!reserved&&row.base&&(a.yanVisits===1||(shop.count+index)%3===0))){
    let words='“你回来啦？我路上给两个人看了嗓子，差点忘了自己出来吃饭。还有热的吗？”'
    if(a.yanMeal==='box')words=a.yanVisits===1?'“值班前来还饭盒。洗过两遍，盖子也在。”他掀开盒盖，“咦，戏票怎么也洗了？”':
      '他递过洗好的饭盒。“盖子上这个字，是我娘拿锥子刻的。怕我丢。”'
    if(a.yanMeal==='table')words=a.yanVisits===1?'他把椅子拉到靠窗的一边。“昨晚那折戏，我还记得下半段。”':
      '他把收音机的旋钮往左拧了一格。“这个点开锣，刚好。”'
    if(needsKitchen(s))words=s.arcs.food.choice?'“窗边还空着吗？这回听到散场。”':'“我先回去换班，还是老地方，替我留一份。”'
    return {person:'yan',guest:'周砚',words}
  }
  const i=(s.days+index+(shop?.count||0))%3+1
  let guest=reserved?.guest==='周砚'?'替周砚取餐的同事':reserved?.guest||row.guest||pool[i]
  if(channel==='ferry')guest=independentFerryGuest(id)
  else if(channel==='yard')guest='染坊的邻居'
  else if(channel==='teach')guest=stage===4?'返乡的年轻掌柜':'放学来学手艺的孩子'
  const lines={
    food:['“行李还没放下，先来碗菜饭。锅巴别扔。”','“跑了一路，就惦记这口热汤。”','“能快点吗？车要开了。”'],
    garden:['“早市缺一筐脆生的青菜。”','“新藕得泡在水里运，才够嫩。”','“菌床要湿润，地里可不能积水。”'],
    inn:['“只歇一夜，晚回来能留盏灯吗？”','“想看两次日出。桌子能靠窗吗？”','“孩子想多住几天，睡前要听故事。”'],
    craft:['“买菜用的，提起来别勒手。”','“骨架轻些，小风也能起飞。”','“想带走镇上的那座桥。”'],
    flower:['“送给刚搬来的人，想让她一眼看见花。”','“给屋檐添点颜色吧。下雨也好躲一躲。”']
  }
  const lead=a.client===guest?'老主顾又来了。':''
  return {person:'',guest,words:lead+(lines[id][index]||'“'+row.brief+'”')}
}
function independentFerryGuest(id){
  return id==='inn'?'等早班船的旅人':id==='garden'?'对岸的收购车':'渡口的船工'
}
export function shopView(s,id){
  const shop=s?.business?.shops?.[id]
  const a=shop?.scene||{}, crop=shop?.crop, stay=shop?.room
  const service=id==='food'?s.home?.service:null
  const guest=service?.guest||(stay?a.client||'住店的旅人':a.tour&&!a.retired?'陶姐带来的旅人':'')
  let label=shop?'等你开门':s?.business?.trials?.[id]?'试过工 · 可以开张':'可试工'
  if(shop?.auto)label='店长值班'
  if(a.tour)label='陶姐带人来看房'
  const crowd=traffic(s,id)
  const promised=id==='food'&&needsKitchen(s)?menuOf(id,shop).find(i=>!due(s,shop,i)):undefined
  const nextIndex=promised??due(s,shop)?.index??menuOf(id,shop)[0]
  if(shop?.served)label='今日 '+shop.served+' 单 · '+crowd.explain
  if(a.retired)label='留给街坊歇脚'
  if(stay)label='还有 '+stay.left+' 夜'
  if(crop)label=crop.left?crop.item+'再长 '+crop.left+' 夜':crop.item+'可收了'
  if(service)label=service.step==='tidy'?'清台收款':'饭菜出锅'
  const plan=s?.business?.plan
  if(plan?.id===id&&!service)label='备料中 · '+catalog(id)[plan.index].label
  const units=bays(shop),remaining=units.filter(u=>!u.room&&!u.crop).length
  if(units.length>1)label=(id==='garden'?'空田 ':'空房 ')+remaining+'/'+units.length+(units.some(u=>u.crop&&!u.crop.left)?' · 有收成':'')
  return {accepting:crowd.accepting&&remaining>0,nextIndex,table:crowd.table,tables:id==='food'?seats(s,shop):[],score:score(shop),
    owned:!!shop,level:shop?.level||0,auto:!!shop?.auto,guest,person:service?.person||'',label,
    radio:!!a.radio,box:!!a.box,last:a.last||'',display:a.display||'',occupied:!!stay,
    crop:crop?.item||'',ready:!!crop&&!crop.left,wet:!!(a.wet||crop?.watered),garland:a.garland||'',
    retired:!!a.retired,broth:!!a.broth,layout:a.layout||'',scraps:!!a.scraps,client:a.client||'',
    tried:!!s?.business?.trials?.[id],notice:a.notice||''}
}
export function shopHint(s){
  const dish=s?.home?.service
  if(dish?.fresh)return promisedMeal(s)||'端着'+dish.label+' · '+(dish.table===2?'右侧二号桌':'左侧客桌')+'堂食，门边矮柜装盒'
  if(dish)return dish.step==='carry'?'左边客桌 · 上菜':'左边客桌 · 清台收款'
  const p=s?.business?.plan
  if(!p)return ''
  const missing=Object.entries(p.needs).find(([k,v])=>v>(s.bag[k]||0))
  if(!missing&&p.staged)return '菜篮已放到灶边 · 回巷口食堂开火'
  return catalog(p.id)[p.index].label+' · '+(missing?'还缺'+missing[0]+' ×'+(missing[1]-(s.bag[missing[0]]||0)):'备齐了，回'+routes[p.id].name)
}

export function dropMeal(s,kind,table=1){
  const dish=s.home?.service
  if(!dish||!['table','box'].includes(kind)||!validService(s)||s.walk?.room!=='street'||s.event||s.ended)return ''
  if(!dish.fresh)return kind==='table'?serve(s):'这桌是先前的订单，请到客桌交接。'
  if(kind==='table'&&table!==(dish.table||1))return dish.guest+'在'+(dish.table===2?'右侧二号桌':'左侧客桌')+'等你。'
  const a=s.business.shops.food.scene??={}
  const {guest,person,label,cash}=dish
  if(!serve(s))return ''
  const box=kind==='box'
  if(!box)seat(s,dish)
  let reply=box?'客人把饭盒拢到怀里，向你挥了挥手。':'碗筷轻轻一碰，窗边传来一声“好吃”。'
  let followup=''
  if(person==='yan'){
    const first=!a.yanVisits
    reply=box?(a.box?'周砚收好饭盒，留了一张戏单。':'周砚盖好盒子，走出门又折回来。“筷子！差点又忘了。”'):
      (a.radio?'周砚敲着桌沿，把上次没唱完的那段哼完了。':'周砚拉开窗前的椅子。“行，吃完这碗再走。”')
    const again=box?a.box:a.radio
    if(box)a.box=true
    else a.radio=true
    a.yanDay=s.days
    a.yanMeal=kind
    a.yanGeneration=s.generation
    a.yanVisits=(a.yanVisits||0)+1
    a.notice=box?'蓝边饭盒洗干净了。纸条上写着“今天值班，还放这里？”':
      again?'窗边的旧收音机停在周砚常听的频道。':'周砚搬来旧收音机，放在上回那把椅子边。'
    followup=needsKitchen(s)?finishTradeWork(s,'food',box?0:1):
      startTrade(s,'food',catalog('food').findIndex(r=>r.label===label),box?0:1)
    if(first){
      s.memories.push((box?'老街的第一只搪瓷盒':'老街的第一个窗边座')+' · '+reply)
      if(s.memories.length>world.memoryLimit)s.memories.shift()
    }
  }
  a.last=guest+' · '+label+' · '+(box?'门边装盒':'靠窗堂食')+'。'+reply
  a.display=box?'蓝边饭盒扣好了':'窗边留下了座位'
  return reply+' '+label+'到账 '+cash+' 元。'+followup
}

export function clearMeal(s,table=1){
  const shop=s.business?.shops?.food
  if(!shop||s.walk?.room!=='street'||s.event||s.ended||s.home?.service)return ''
  const guest=seats(s,shop).find(v=>v.table===table&&!v.ready)
  if(!guest)return ''
  if(!guest.canClear)return guest.guest+'还在吃'+guest.label+'，等一会儿再收碗吧。'
  const error=spend(s,{time:rules.clearTime})
  if(error)return error
  shop.trade.tables=shop.trade.tables.filter(t=>t.table!==table)
  return '送走'+guest.guest+'，花 '+rules.clearTime+' 分钟抹净了'+table+'号桌。'
}

// At dawn guests have gone, but their furniture and the previous crop remain.
export function nextShopDay(s,id,shop,notes){
  const a=shop.scene
  if(!a)return
  if(id==='food'&&a.notice&&a.day===s.days-1){
    notes.push(a.notice)
    a.display=a.yanMeal==='box'?'矮柜里有洗净的饭盒':'窗边多了一台旧收音机'
    delete a.notice
  }
  if(id==='garden'&&date(s).weather==='雨'){
    a.wet=true
    if(shop.crop?.left&&!shop.crop.watered){
      shop.crop.watered=true
      notes.push('夜雨灌满了农园的水渠，这茬'+shop.crop.item+'不必再浇。')
    }
  }
  if(id==='flower'&&a.garland){
    a.back=true
    if(date(s).weather==='雨'&&!a.wilt){
      a.wilt=true
      notes.push(W.doors[a.garland]+'的花架沾了雨。摘掉折枝，还能用来扎花。')
    }
  }
}
export function jumpShopYears(s,notes){
  delete s.business.plan
  const shops=s.business.shops
  for(const shop of Object.values(shops)){
    if(shop.scene){
      delete shop.scene.favor
      delete shop.scene.notice
    }
  }
  const kitchen=shops.food?.scene
  if(kitchen){
    if(kitchen.broth)notes.push('灶上余汤分给了邻里。留下的柜子和椅子还在原处。')
    delete kitchen.broth
    kitchen.display=[kitchen.radio&&'窗台上的收音机',kitchen.box&&'门边的取餐柜'].filter(Boolean).join(' · ')
  }
  const flowers=shops.flower?.scene
  if(flowers?.garland){
    flowers.display=W.doors[flowers.garland]+'的花廊老照片'
    delete flowers.garland
    delete flowers.back
    delete flowers.wilt
    notes.push('旧花廊拆了，照片夹在花铺的样本册里。')
  }
  if(shops.garden?.scene)delete shops.garden.scene.wet
  if(shops.inn?.scene)delete shops.inn.scene.tour
  if(shops.inn?.scene&&!shops.inn.room)shops.inn.scene.display='留着'+(W.desk[W.layout.indexOf(shops.inn.scene.layout)]||'桌上的便条')
}
