import {date,spend} from './engine.mjs'
import {world} from './world-data.mjs'
import {routes,balance as B,workshop as W} from './business-data.mjs'
import {order,shopPage,cropAction,welcome} from './business.mjs'
import {shopCustomer,shopMaterials,shopStage,dropMeal} from './shop-memory.mjs'
import {holdDish} from './serving.mjs'
import {startWeek} from './week-state.mjs'

import {applyTradition,startTrade,finishTradeWork,needsKitchen,needsRepair,working,repairSpec} from './trade-arcs-state.mjs'
import {catalog,techniques,lockFor} from './shop-catalog.mjs'
import {traffic,bay,occupied,rules,expansion,due,price} from './shop-trade.mjs'

const ids=Object.keys(routes)
const M=W.minutes
const text=items=>Object.entries(items||{}).map(([k,v])=>k+'×'+v).join('、')
const short=(s,needs)=>Object.entries(needs||{}).find(([k,v])=>(s.bag[k]||0)<v)?.[0]
const from={时蔬:'farm',野花:'farm',鸡蛋:'farm',鲜鱼:'river',莲藕:'river',河石:'river',山菇:'woods',竹材:'woods',明信片:'street'}
const moves={
  food:['揭帘下厨','留底熬汤','切配煮面'],garden:['排渠下种','引水种藕','润湿菌床'],
  inn:['给旅人留灯','挪桌迎客','铺床迎客'],craft:['开竹编篮','拼风筝骨','顺纹刻桥'],
  flower:['修枝扎花','搭起花架']
}

export function shopChannels(s,id,index,slot=0){
  const shop=s.business.shops[id], a=bay(shop,slot)?.scene||{}, stage=shopStage(s)
  const list=[['local',id==='food'?'亲自端菜':'自己动手']]
  const unit=bay(shop,slot)
  if(!unit||unit.room||unit.crop)return list
  if(id==='craft'&&needsRepair(s))list.push(['repair',repairSpec(s).title])
  if(id==='food'&&a.box)list.push(['box','留在取餐柜'])
  if(shop.level>=2)list.push(['staff','交给帮手'])
  if(stage>=1&&date(s).weather==='晴'&&!a.favor)list.push(['yard','借晒场给邻居'])
  if(stage>=2&&s.minute<W.ferry)list.push(['ferry',W.departure[ids.indexOf(id)]])
  if(stage>=3)list.push(['teach',a.trained===index?'徒弟独立做':'带徒弟做'])
  return list
}

function restrictions(s,option){
  if(s.event||s.ended)return '等故事读完再来。'
  if(option.disabled)return option.disabled
  if(s.minute+option.time>world.bedtime)return '今晚来不及了，先留个计划。'
  if(option.energy>s.energy)return '还差 '+(option.energy-s.energy)+' 点精力。'
  if(option.cost>s.money)return '还差 '+(option.cost-s.money)+' 元。'
  return ''
}

function prepare(s,id,index,channel,slot,custom){
  const shop=s.business.shops[id], a=bay(shop,slot).scene||{}, notes=[]
  const base=catalog(id)[index], row={...base,needs:shopMaterials(s,id,index),custom}
  const flooded=s.town?.river===3
  const wet=!!a.wet||date(s).weather==='雨'||flooded
  if(custom){
    row.needs[row.part]=(row.needs[row.part]||0)+1
    row.time+=rules.extraTime
    row.energy+=rules.extraEnergy
    notes.push(row.extra+'，加收 '+(rules.customTip+price(s,row.part))+' 元')
  }
  if(due(s,shop,index))notes.push('如约交付，预订加收 '+rules.reservationBonus+' 元')
  const cut=(minutes,why)=>{
    row.time-=minutes
    notes.push(why)
  }
  let skip=false
  if(id==='food'){
    if(index===1&&shop.level<1)cut(-M.simmer,'单灶慢煨，另留一份汤底')
    if(index===1&&shop.level>=1)notes.push('双灶并用，备汤不占主灶')
    if(index===2&&a.broth)cut(M.broth,'用掉昨天的汤底，面更快出锅')
    if(index!==2&&a.broth&&index!==1)notes.push('汤底仍能留给下回煮面')
    if(channel==='box')cut(M.sign,'熟客按约来取，出锅后直接存柜')
  }
  if(id==='garden'){
    if(a.family&&a.family!==row.family){
      row.rotation=true
      cut(rules.rotationTime,'上茬'+a.family+'，改种'+row.family+'，轮作多留一份')
    }
    if(wet) {
      if(flooded)notes.push('河水涨到田埂了')
      if(!['水生','菌类'].includes(row.family))cut(-M.drain,'湿田需要多花时间排水')
      else cut(M.wet,row.family==='水生'?'顺着旧水线引水，省下灌渠工夫':'借湿气养菌，收窄水渠')
    }else if(shop.level>0)cut(M.wet,'用滴灌管给地润底')
  }
  if(id==='inn'){
    if(a.layout===row.layout)cut(M.desk,'沿用上批客人的布置，只需放行李')
    else if(a.layout)cut(-M.move,'先腾出'+W.desk[W.layout.indexOf(a.layout)]+'的位置')
    else notes.push('房里备着'+W.desk[W.layout.indexOf(row.layout)])
  }
  if(id==='craft'){
    if(index===1&&a.scraps){
      cut(M.cut,'用上次的短篾拼接，省下一根竹材')
    }else if(index===0)notes.push('编完余下短篾，能做下一只风筝')
    else if(a.workpiece&&a.workpiece===base.label)cut(M.sign,'照着回头客带来的旧样开料')
  }
  if(id==='flower'&&index<2&&a.garland){
    if(index===0){
      cut(a.wilt?-M.prune:M.sameDoor,a.wilt?'剔掉雨折的枝条，仍能省一份花':'拆旧花架，省一份野花')
    }else{
      cut(a.wilt?-M.prune:M.sameDoor,a.wilt?'雨后整枝，竹架可再用':'沿用旧架，省下竹材，招回老客')
    }
  }
  if(a.favor)cut(M.favor,'染坊来还人情，帮你分担活计')
  if(channel==='yard'){
    cut(-M.yard,'今天给邻居让出晒场，下回他来搭手')
  }else if(channel==='ferry'){
    cut(M.ferry,'赶船走快线，不留自用成品、余料或茶座')
    delete row.give
  }else if(channel==='teach'){
    skip=a.trained===index
    cut(skip?M.apprentice:-M.apprentice,skip?'徒弟记得这件活，今天独立接待':'边做边教，徒弟只记一件拿手活')
  }else if(channel==='staff'){
    skip=true
    notes.push('帮手按你的交代接客，今天不必留守')
  }else if(shopStage(s)>=1&&date(s).weather==='晴'&&!a.favor){
    cut(M.yard,'晴天独用晒场，省下工夫')
  }
  applyTradition(s,id,row,channel,notes)
  if(id==='garden'&&working(s,id)&&s.arcs.garden.choice===0&&!skip){
    row.partnerCrop=true
    notes.push('和宋守田合种'+row.item+'，从这茬起多留一份收成')
  }
  if(skip)row.staff=true
  row.time=Math.max(B.timeStep,row.time)
  if(!Object.keys(row.needs).length)delete row.needs
  return {row,wet,skip,notes}
}

function snapshot(s,id){
  return JSON.stringify([s.days,s.minute,s.energy,s.money,s.town,s.arcs,s.stageIndex,s.generation,s.bag,s.business.shops[id],
    s.business.trials?.[id],s.business.bloom,s.business.skills,s.home.service,s.social.invite,s.social.byId.yan.arrival])
}
function protectedAction(s,id,quote,apply){
  const stamp=snapshot(s,id)
  let done=false
  return {...quote,finish:(result={})=>{
    if(done||stamp!==snapshot(s,id)||quote.blocked||s.event||s.ended)return {error:quote.blocked||'安排有变化，请再看一眼。'}
    if(!quote.trial){
      const error=spend(s,quote.option)
      if(error)return {error}
    }
    done=true
    return {line:apply(result)}
  }}
}

export function rememberPlan(s,q){
  if(!q||q.trial||q.repair||q.mode!=='order'||!s.business.shops[q.id])return ''
  s.business.plan={id:q.id,index:q.index,needs:{...q.needs},slot:q.slot,custom:q.custom}
  return '案板上留着'+q.title+'的打算，东西还在行囊里。'
}

function serviceTask(s,id,owner,slot){
  const shop=bay(owner,slot)
  const option=(shop.room?welcome:cropAction)(s,routes[id],owner,shop)
  const mode=shop.room?'tea':shop.crop.left?'water':'harvest'
  const missing=!option.disabled?short(s,option.needs):''
  const tea=mode==='tea'
  const blocked=restrictions(s,option)|| (missing?'缺一份茶叶，后山可以采。':'')
  const words=tea?'窗前有一壶热水。客人住 '+shop.room.left+' 夜。':mode==='water'?
    '种下的'+shop.crop.item+'再长 '+shop.crop.left+' 夜。'+(shop.crop.watered?'泥土已经湿透。':'引一回水，能多留一份。'):'收购车在田埂边等着，货款已经说好。'
  const index=tea?shop.room.index||0:catalog('garden').findIndex(r=>r.item===shop.crop.item)
  return protectedAction(s,id,{id,index,mode,row:catalog(id)[index],slot,title:option.label,verb:option.label,
    guest:tea?shop.scene?.client||'房客':'收购人',words,blocked,notes:[option.desc],option,
    summary:text(option.needs),missing,source:from[missing],trial:false,skip:false},()=>{
    const line=option.run()
    if(mode==='water'&&shop.scene)shop.scene.wet=true
    if(mode==='harvest'&&shop.scene?.route==='ferry'){
      // The goods on the truck were promised at sowing time. Only uncommitted produce is kept.
      shop.scene.last='连同预留的一份交给对岸，车轮在田边压出两道浅印。'
    }
    return line
  })
}

function repairTask(s){
  const data=repairSpec(s)
  if(!data)return null
  const {title,guest,words,summary,task,time,energy}=data
  const option={label:title,time,energy,cost:0}
  const row={...catalog('craft')[0],base:false,task,label:title}
  return protectedAction(s,'craft',{id:'craft',channel:'repair',index:0,slot:0,mode:'order',repair:true,
    trial:false,skip:false,title,verb:title,option,row,guest,words,summary,notes:['用木生留下的刀和旧布。不计新单，不扣行囊。'],
    blocked:restrictions(s,option)},()=>{
      const note=finishTradeWork(s,'craft')
      const a=s.business.shops.craft.scene
      a.last=note
      a.display=data.task==='cut'?'修圆的提把':'缝好的布套'
      return note
    })
}

export function shopOrder(s,id,index=0,channel='local',prefs={}){
  const shop=s.business.shops[id], base=catalog(id)?.[index],slot=prefs.slot??0
  if(!Number.isSafeInteger(slot)||slot<0||!Number.isSafeInteger(index))return null
  const unit=bay(shop,slot)
  if(!base||shop?.scene?.retired||id==='food'&&s.home.service)return null
  if(shop&&!unit)return null
  if(unit?.room||unit?.crop)return serviceTask(s,id,shop,slot)
  if(lockFor(shop,base))return null
  if(!shop){
    return protectedAction(s,id,{id,index,row:base,trial:true,mode:'order',verb:'借场试工',guest:'带你的师傅',
      words:'“用我备好的材料，试试手。做完留个样，去留都随你。”',
      title:base.label,option:W.trial,summary:'免费 · 不扣材料与时间',notes:['练习品留在现场，不计入营业和技能。']},()=>{
      const next=startWeek(s,id)
      ;(s.business.trials??={})[id]=true
      return routes[id].name+'试工完成。'+(next?'样品留在这里。'+next:'留下了样品，以后想开张再来。')
    })
  }
  if(!shopChannels(s,id,index,slot).find(c=>c[0]===channel))return null
  if(channel==='repair')return id==='craft'?repairTask(s):null
  const appointment=due(s,shop,index)
  const custom=appointment?.custom??!!prefs.custom
  const {row,wet,skip,notes}=prepare(s,id,index,channel,slot,custom)
  const crowd=traffic(s,id)
  const missing=short(s,row.needs)
  const o=order(s,id,row,!!missing,slot)
  const guest=shopCustomer(s,id,index,channel==='box'?'local':channel)
  if(id==='food'&&needsKitchen(s)){
    if(guest.person==='yan'&&!skip)notes.unshift(s.arcs.food.choice?'周砚留了窗边的位子，端去客桌听戏':'给值班的周砚留饭，出锅放到门边矮柜')
    else if(skip)notes.unshift('答应周砚的那份要选“亲自端菜”，出锅后送到'+(s.arcs.food.choice?'客桌。':'门边的矮柜。'))
    else notes.push('这顿先照顾眼前的客人。等周砚有空，再亲手下厨。')
  }
  let blocked=restrictions(s,o)
  if(!appointment&&!crowd.ordinary&&crowd.reservations)blocked='眼下只有预订的客人，先做'+catalog(id)[due(s,shop).index].label+'。'
  if(!crowd.accepting)blocked=crowd.explain
  if(channel==='ferry'&&s.minute+o.time>W.ferry)blocked='这趟赶不上十六点的船，换成本地客吧。'
  const summary=[o.timing,crowd.mood?'客流 '+(crowd.mood>0?'+':'')+crowd.mood*rules.flowBonus+' 元':'',
    row.when?.includes(date(s).weather)||row.when?.includes(date(s).season)?'当季加价':'',date(s).day===world.fairDay?'节庆价':'',row.give?'另留'+text(row.give):'',row.bloom?'今天再开其他店加价':''].filter(Boolean).join(' · ')
  const q={id,index,channel,row,slot,custom,appointment,table:crowd.table,mode:'order',title:row.label,verb:moves[id][index]||techniques[row.task],option:o,summary,wet,
    trial:false,skip,missing,source:from[missing],needs:row.needs,notes,blocked,...guest}
  return protectedAction(s,id,q,result=>{
    const a=unit.scene??={}
    let response=''
    if(id==='food'&&!skip){
      const notice=holdDish(s,{...o,...guest,fresh:true,table:crowd.table})
      if(notice===null)response=o.run()
      else response=notice
    }else response=o.run()
    if(s.business.plan?.id===id)delete s.business.plan
    a.repeat=a.client===guest.guest?(a.repeat||0)+1:1
    a.client=guest.guest
    a.day=s.days
    a.favor=channel==='yard'
    a.route=channel
    if(channel==='teach'){
      a.trained=index
      a.trainedGuest=guest.guest
    }
    a.last=guest.guest+' · '+(W.feedback[id][index]||row.brief)+(custom?' '+row.extra+'，客人很满意。':'')
    const ferry=channel==='ferry'
    if(id==='food'){
      if(!skip&&!(a.recipes||[]).includes(index))(a.recipes??=[]).push(index)
      if(index===1)a.broth=!ferry
      if(index===2)a.broth=false
      a.display=a.broth?'陶罐里留着汤底':'灶边碗筷晾干了'
      if(channel==='box'&&s.home.service?.fresh)response=dropMeal(s,'box')
      return response
    }
    if(id==='garden'){
      a.family=row.family
      a.wet=row.family==='水生'||row.family==='菌类'&&wet
      if(date(s).weather==='雨'||shop.level>0)unit.crop.watered=true
      if(ferry)unit.crop.committed=true
      a.display=unit.crop.item+' · '+(unit.crop.watered?'水渠已满':'苗刚下地')
      const mark=skip?'':working(s,id)&&s.arcs.garden.choice===0?finishTradeWork(s,id,index):startTrade(s,id,index)
      return a.last+' '+o.timing+'。'+(ferry?'一份自留已订给渡口。':unit.crop.watered?'已浇透。':'还可引水增产。')+mark
    }
    if(id==='inn'){
      delete a.tour
      a.layout=row.layout
      a.display=W.desk[W.layout.indexOf(row.layout)]
      if(ferry)unit.room.tea=true
      return a.last+' '+o.timing+'。'+(skip?'':startTrade(s,id,index))
    }
    if(id==='craft'){
      if(index===0)a.scraps=!ferry
      if(index===1)a.scraps=false
      a.workpiece=base.label
      a.display=['菜摊的竹篮','戏台上空的纸鸢','微缩小石桥'][index]||row.label
    }
    if(id==='flower'){
      a.garland=row.bloom&& !ferry ? (Object.hasOwn(W.doors,result.door)?result.door:'market') : ''
      a.display=a.garland?W.doors[a.garland]+'挂起花廊':row.base?'窗前的旧汽水瓶':row.label
      a.back=false
      a.wilt=false
      if(a.garland)a.last+=' '+a.display+'。'
    }
    return a.last+' '+o.timing+(row.give?'，另留'+text(row.give):'')+'。'+(skip?'':startTrade(s,id,index))
  })
}

export function shopManagement(s,id){
  const shop=s.business.shops[id]
  if(shop&&id==='food'&&s.home.service)return []
  const page=shopPage(s,id)
  const all=[]
  if(!shop?.scene?.retired){
    const option=page.items.at(-1)
    all.push(protectedAction(s,id,{option,blocked:restrictions(s,option)},()=>option.run()))
    const more=expansion(s,id)
    if(more)all.push(more)
  }
  if(shopStage(s)>=4&&shop&&!occupied(shop)){
    const retired=shop.scene?.retired
    const option={label:retired?'收回铺面营业':'歇业 · 把空间留给邻里',
      desc:retired?'原来的设备和手艺都保留着。':'暂停营业和店长分红，随时可回来。',
      confirm:retired?'重新营业，恢复先前的托管安排？':'把铺面改作邻里歇脚处，暂停接单和分红？',
      run(){
        const a=shop.scene??={}
        if(!retired){
          a.autoBefore=shop.auto
          shop.auto=false
          a.retired=true
          if(s.business.plan?.id===id)delete s.business.plan
        }else{
          a.retired=false
          shop.auto=!!a.autoBefore
        }
        return retired?'门帘又揭起来了。':'搬两把竹椅，请街坊进来坐。'
      }}
    all.push(protectedAction(s,id,{option,blocked:restrictions(s,option)},()=>option.run()))
  }
  return all
}
