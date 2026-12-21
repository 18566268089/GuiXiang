import test from 'node:test'
import assert from 'node:assert/strict'
import {create,date} from '../engine.mjs'
import {balance,routes} from '../business-data.mjs'
import {businessNight,businessYears,localActions} from '../business.mjs'
import {paintWork} from '../shop-paint.mjs'
import {img,bookFrames} from '../artwork.mjs'
import {shopOrder,shopManagement,shopChannels,rememberPlan} from '../shop-orders.mjs'
import {shopView,dropMeal,shopHint,validShops} from '../shop-memory.mjs'
import {closeService} from '../serving.mjs'
import {encode,decode} from '../storage.mjs'
import {start} from '../terrain.mjs'
import {workshopGame,onGesture,onWorkKey,weavePath} from '../shop-work.mjs'
import {newPrep,handlePrep,prepKey,undoPrep,savePrep} from '../shop-prep.mjs'

const ids=Object.keys(routes)
function fresh(id){
  const s=create('满满','life',{},17)
  s.social.invite=null
  s.walk={...start(),room:'street',x:280,y:244}
  if(Object.hasOwn(s.walk,'area'))s.walk.area='street'
  s.place='street'
  s.money=6000
  Object.assign(s.bag,{竹材:8,明信片:2,山菇:7,时蔬:4,野花:12,莲藕:2,鲜鱼:3,鸡蛋:4,茶叶:1})
  if(id)finish(shopManagement(s,id)[0])
  return s
}
function finish(q,data){
  assert.ok(q)
  const out=q.finish(data)
  assert.equal(out.error,undefined,out.error)
  assert.ok(out.line)
  return out.line
}
function next(s){
  s.days++
  s.energy=100
  s.minute=420
  return businessNight(s)
}
function reload(s){
  assert.ok(validShops(s))
  const packet={slots:[s,null,null,null,null],active:0,cleared:false,books:[],settings:{music:.4,effects:.6,reduced:false}}
  return decode(encode(packet)).slots[0]
}

test('五业借场都无收入、无样品、无进度，也能直接开张',()=>{
  const s=fresh()
  const initial=structuredClone(s)
  for(const id of ids){
    for(let k=0;k<2;k++){
      const q=shopOrder(s,id)
      assert.equal(q.trial,true)
      finish(q)
      assert.ok(q.finish().error)
      assert.equal(shopView(s,id).tried,true)
    }
  }
  const save=reload(s)
  delete save.business.trials
  assert.deepEqual(save,initial)
  for(const id of ids)assert.equal(shopOrder(fresh(id),id).trial,false)
})

test('备货仅记录打算，代购不碰背包，旧报价不可重复付款',()=>{
  const s=fresh('food')
  delete s.bag.莲藕
  const q=shopOrder(s,'food',1)
  const startMoney=s.money,startBag=structuredClone(s.bag)
  assert.match(rememberPlan(s,q),/莲藕鱼汤/)
  assert.match(shopHint(reload(s)),/莲藕/)
  assert.deepEqual(startBag,s.bag)
  assert.equal(s.money,startMoney)
  finish(q)
  assert.equal(s.money,startMoney-q.option.cost)
  assert.deepEqual(s.bag,startBag)
  assert.equal(s.business.plan,undefined)
  assert.equal(s.business.shops.food.received,0)
  assert.ok(q.finish().error)
  const cash=s.home.service.cash
  assert.equal(closeService(s).length>0,true)
  assert.equal(s.money,startMoney-q.option.cost+cash-balance.rushFee)
  assert.equal(s.business.shops.food.scene.box,undefined)
  assert.equal(dropMeal(s,'box'),'')
  const b=fresh('flower')
  const pending=shopOrder(b,'flower')
  b.minute+=2
  const snapshot=structuredClone(b)
  assert.ok(pending.finish().error)
  assert.deepEqual(b,snapshot)
})

test('堂食、装盒分途收款，周砚带着上回的习惯出现，取餐柜可留饭',()=>{
  let s=fresh('food')
  const before=s.money
  finish(shopOrder(s,'food'))
  assert.equal(shopView(s,'food').person,'yan')
  s=reload(s)
  const cash=s.home.service.cash
  assert.equal(shopManagement(s,'food').length,0)
  assert.equal(shopOrder(s,'food'),null)
  assert.match(dropMeal(s,'box'),/筷子/)
  assert.equal(s.money,before+cash)
  assert.equal(dropMeal(s,'table'),'')
  assert.ok(next(s).join().includes('饭盒'))
  const ret=shopOrder(s,'food')
  assert.match(ret.words,/值班/)
  assert.ok(shopChannels(s,'food',0).some(([key])=>key==='box'))
  finish(ret)
  assert.match(dropMeal(s,'table'),/椅子/)
  assert.ok(shopView(s,'food').radio)
  assert.ok(shopView(s,'food').box)
  assert.equal(s.business.shops.food.scene.yanVisits,2)
  assert.match(next(s).join(),/收音机/)
  assert.match(finish(shopOrder(s,'food',1,'box')),/到账/)
  assert.equal(s.home.service,undefined)
  s=reload(s)
  assert.equal(s.business.shops.food.count,3)
  assert.equal(s.memories.filter(t=>t.includes('搪瓷盒')).length,1)
})

test('节庆、邀约、换代、迁入的新医生不会冒用周砚的饭盒',()=>{
  const s=fresh('food')
  s.days=1
  s.minute=17*60
  assert.equal(shopOrder(s,'food').person,'')
  s.minute=420
  s.social.invite={day:s.days,id:'yan',done:false}
  assert.equal(shopOrder(s,'food').person,'')
  s.social.invite=null
  s.generation=2
  assert.equal(shopOrder(s,'food').person,'')
  s.generation=1
  s.social.byId.yan.arrival=1
  assert.equal(shopOrder(s,'food').person,'')
})

test('五种前日状态真实改变今天工时或用料，不依赖首访事件',()=>{
  const s=fresh('food')
  finish(shopOrder(s,'food',1))
  dropMeal(s,'table')
  next(s)
  const without=structuredClone(s)
  delete without.business.shops.food.scene.broth
  const noodles=shopOrder(s,'food',2)
  assert.ok(noodles.option.time<shopOrder(without,'food',2).option.time)
  finish(noodles)
  assert.equal(shopView(s,'food').broth,false)

  const g=fresh('garden')
  finish(shopOrder(g,'garden'))
  finish(shopOrder(g,'garden'))
  next(g)
  finish(shopOrder(g,'garden'))
  assert.ok(shopView(g,'garden').wet)
  const dry=structuredClone(g)
  delete dry.business.shops.garden.scene.wet
  while(date(g).weather==='雨'){g.days++;dry.days++}
  assert.ok(shopOrder(g,'garden',1).option.time<shopOrder(dry,'garden',1).option.time)
  assert.ok(shopOrder(g,'garden',0).option.time>shopOrder(dry,'garden',0).option.time)

  const i=fresh('inn')
  finish(shopOrder(i,'inn',1))
  assert.equal(shopView(i,'inn').layout,'window')
  const tea=shopOrder(i,'inn')
  assert.equal(tea.mode,'tea')
  finish(tea)
  next(i)
  assert.ok(shopOrder(i,'inn').blocked)
  assert.match(next(i).join(),/写生/)
  const vacant=structuredClone(i)
  delete vacant.business.shops.inn.scene.layout
  assert.ok(shopOrder(i,'inn',1).option.time<shopOrder(vacant,'inn',1).option.time)
  assert.ok(shopOrder(i,'inn',2).option.time>shopOrder(vacant,'inn',2).option.time)

  const c=fresh('craft')
  finish(shopOrder(c,'craft'))
  next(c)
  const kite=shopOrder(c,'craft',1)
  assert.deepEqual(kite.option.needs,{明信片:1})
  finish(kite)
  assert.equal(shopView(c,'craft').scraps,false)

  const f=fresh('flower')
  finish(shopOrder(f,'flower',1),{door:'tea'})
  assert.ok(f.business.bloom)
  next(f)
  assert.equal(f.business.bloom,false)
  assert.equal(shopView(f,'flower').garland,'tea')
  assert.deepEqual(shopOrder(f,'flower',0).option.needs,{野花:1})
  assert.deepEqual(shopOrder(f,'flower',1).option.needs,{野花:2})
  finish(shopOrder(f,'flower',0))
  assert.equal(shopView(f,'flower').garland,'')
})

test('有雨时自动润田，不能重复浇；渡口预留与自留不可重复领取',()=>{
  const s=fresh('garden')
  while(date(s).weather!=='雨')s.days++
  finish(shopOrder(s,'garden'))
  assert.equal(s.business.shops.garden.crop.watered,true)
  assert.ok(shopOrder(s,'garden').blocked)
  const g=fresh('garden')
  g.stageIndex=2
  const stock=g.bag.时蔬
  finish(shopOrder(g,'garden',0,'ferry'))
  finish(shopOrder(g,'garden'))
  next(g)
  finish(shopOrder(g,'garden'))
  assert.equal(g.bag.时蔬,stock+balance.wateredYield)
})

test('晒场人情、渡船班次、传授手艺和歇业在不同章节起作用',()=>{
  const s=fresh('craft')
  const available=k=>shopChannels(s,'craft',0).some(([key])=>key===k)
  assert.equal(available('yard'),false)
  s.stageIndex=1
  assert.equal(available('yard'),true)
  finish(shopOrder(s,'craft',0,'yard'))
  next(s)
  assert.ok(shopOrder(s,'craft').notes.some(l=>l.includes('人情')))
  s.stageIndex=2
  s.minute=15*60+58
  assert.match(shopOrder(s,'craft',0,'ferry').blocked,/船/)
  s.minute=17*60
  assert.equal(available('ferry'),false)
  s.stageIndex=3
  finish(shopOrder(s,'craft',0,'teach'))
  next(s)
  assert.equal(shopOrder(s,'craft',0,'teach').skip,true)
  assert.equal(shopOrder(s,'craft',1,'teach').skip,false)
  s.stageIndex=4
  const shop=s.business.shops.craft
  shop.level=3
  shop.auto=true
  finish(shopManagement(s,'craft').at(-1))
  assert.equal(shopOrder(s,'craft'),null)
  const money=s.money
  next(s)
  assert.equal(s.money,money)
  finish(shopManagement(s,'craft')[0])
  assert.equal(shop.auto,true)
  next(s)
  assert.equal(s.money,money+routes.craft.daily)
})

test('店长代客与亲自出餐互斥，出门代办不替玩家选饭盒',()=>{
  const s=fresh('food')
  const shop=s.business.shops.food
  shop.auto=true
  shop.level=3
  const q=shopOrder(s,'food',0,'staff')
  assert.equal(q.skip,true)
  finish(q)
  assert.equal(s.home.service,undefined)
  const money=s.money
  next(s)
  assert.equal(s.money,money)
  finish(shopOrder(s,'food'))
  const cash=s.home.service.cash
  assert.match(closeService(s),/帮手/)
  assert.equal(s.money,money+cash)
  assert.equal(shop.scene.yanMeal,undefined)
})

test('跳年清空汤底、花枝和备货打算，柜子和住客布置保留',()=>{
  const s=fresh('food')
  finish(shopOrder(s,'food',1))
  dropMeal(s,'box')
  finish(shopManagement(s,'flower')[0])
  finish(shopOrder(s,'flower',1),{door:'street'})
  finish(shopManagement(s,'inn')[0])
  finish(shopOrder(s,'inn',1))
  next(s)
  rememberPlan(s,shopOrder(s,'food'))
  businessYears(s,4,'family')
  assert.equal(s.business.plan,undefined)
  assert.equal(shopView(s,'food').broth,false)
  assert.equal(shopView(s,'food').box,true)
  assert.equal(shopView(s,'flower').garland,'')
  assert.equal(shopView(s,'inn').layout,'window')
  assert.equal(shopView(s,'inn').occupied,false)
  assert.ok(validShops(s))
})

test('损坏的新字段不能作为订单或来客读入',()=>{
  const s=fresh('food')
  finish(shopOrder(s,'food'))
  s.home.service.person='other'
  assert.equal(validShops(s),false)
  delete s.home.service
  s.business.shops.food.scene.yanVisits=-1
  assert.equal(validShops(s),false)
  delete s.business.shops.food.scene.yanVisits
  s.business.plan={id:'food',index:88,needs:{}}
  assert.equal(validShops(s),false)
  s.business.plan={id:'food',index:0,needs:{竹材:2}}
  assert.equal(validShops(s),false)
})

test('首回备菜可撤回、离开接续与换菜，试工不动行囊',()=>{
  let s=fresh('food')
  let q=shopOrder(s,'food',1)
  let p=newPrep(s,q)
  const stock=structuredClone(s.bag)
  const move=(p,y,x=125,end=350)=>{
    handlePrep(p,'start',x,y)
    handlePrep(p,'move',(x+end)/2,174)
    return handlePrep(p,'end',end,177)
  }
  assert.equal(move(p,114),true)
  assert.equal(move(p,114),false)
  assert.equal(move(p,177,350,586),false)
  assert.equal(move(p,237),true)
  undoPrep(p)
  assert.deepEqual(p.packed,['鲜鱼'])
  savePrep(s,q,p)
  s=reload(s)
  q=shopOrder(s,'food',1)
  p=newPrep(s,q)
  assert.deepEqual(p.packed,['鲜鱼'])
  assert.deepEqual(newPrep(s,shopOrder(s,'food')).packed,[])
  assert.equal(move(p,237),true)
  assert.equal(move(p,177,350,586),true)
  assert.equal(p.staged,true)
  undoPrep(p)
  assert.equal(p.staged,false)
  assert.deepEqual(p.packed,['鲜鱼','莲藕'])
  assert.equal(move(p,177,350,586),true)
  savePrep(s,q,p)
  assert.deepEqual(s.bag,stock)
  assert.match(shopHint(reload(s)),/灶边/)
  finish(q)
  assert.equal(s.bag.鲜鱼,stock.鲜鱼-1)
  assert.equal(s.bag.莲藕,stock.莲藕-1)
  assert.deepEqual(s.business.shops.food.scene.recipes,[1])
  assert.equal(s.business.plan,undefined)
  assert.ok(q.finish().error)
  const visitor=fresh()
  const trial=shopOrder(visitor,'food')
  const sample=newPrep(visitor,trial)
  move(sample,177)
  savePrep(visitor,trial,sample)
  assert.equal(visitor.business.plan,undefined)
  assert.deepEqual(visitor.bag,stock)
})
test('键盘能拿放整篮，不能靠重复确认凭空装满',()=>{
  const s=fresh('food')
  const q=shopOrder(s,'food',0)
  const p=newPrep(s,q)
  prepKey(p,'e')
  prepKey(p,'e')
  assert.equal(p.packed.length,0)
  for(let n=0;n<2;n++){
    prepKey(p,'e')
    prepKey(p,'ArrowRight')
    assert.equal(prepKey(p,'e'),true)
  }
  assert.equal(p.staged,true)
  savePrep(s,q,p)
  s.business.plan.packed=['时蔬','时蔬']
  assert.equal(validShops(s),false)
})

const game=(id,index=0,mode='order',view={})=>workshopGame({id,index,mode},view)
test('街坊口信只留下计划，撤回和跨日都不能重复领取或扣料',()=>{
  const s=fresh('food')
  const before=structuredClone(s)
  const item=localActions(s,'street').find(o=>o.label.includes('口信'))
  assert.equal(item.run().includes('记下了'),true)
  assert.equal(s.business.plan.id,'food')
  assert.equal(s.business.plan.index,0)
  assert.equal(item.run(),undefined)
  localActions(s,'street').find(o=>o.label.includes('收起备货单')).run()
  assert.deepEqual(s,before)
  const stale=localActions(s,'street').find(o=>o.label.includes('口信'))
  next(s)
  assert.equal(stale.run(),undefined)
})
test('陶姐带人看房不收费，玩家亲自布置后才入住',()=>{
  const s=fresh('inn')
  s.business.shops.inn.scene={tour:true}
  const freshVisit=reload(s)
  const q=shopOrder(freshVisit,'inn',0)
  assert.match(q.guest,/陶姐/)
  assert.equal(shopView(freshVisit,'inn').occupied,false)
  assert.equal(freshVisit.money,s.money)
  finish(q)
  assert.equal(freshVisit.business.shops.inn.scene.tour,undefined)
  assert.equal(shopView(reload(freshVisit),'inn').occupied,true)
  assert.equal(shopOrder(freshVisit,'inn',2).mode,'tea')
})
test('Canvas 各工位的准备、拖动与收尾绘制都只使用有效坐标和素材',()=>{
  const draw=(...args)=>{
    for(const n of args)if(typeof n==='number')assert.ok(Number.isFinite(n))
  }
  for(const key of [...Object.keys(bookFrames),'rooms','activities'])img[key]={width:1600,height:1024}
  const c={canvas:{width:1152,height:576},save:draw,restore:draw,setTransform:draw,
    beginPath:draw,roundRect:draw,fill:draw,stroke:draw,ellipse:draw,moveTo:draw,lineTo:draw,setLineDash:draw,
    fillText:draw,measureText:()=>({width:90}),createLinearGradient:()=>({addColorStop:draw}),
    translate:draw,rotate:draw,closePath:draw,scale:draw,drawImage(image,...points){assert.ok(image?.width);draw(...points)}}
  try{
    for(const id of ids){
      const s=fresh(id)
      const v=shopView(s,id)
      for(let i=0;i<routes[id].rows.length;i++){
        const q=shopOrder(s,id,i)
        paintWork(c,id,q,v,null,1.1)
        if(id==='food'){
          const p=newPrep(s,q)
          paintWork(c,id,q,v,null,1.5,undefined,p)
          handlePrep(p,'start',125,125)
          paintWork(c,id,q,v,null,1.8,undefined,p)
        }else{
          const g=workshopGame(q,v)
          paintWork(c,id,q,v,g,.1)
          onGesture(g,'start',100,103)
          onGesture(g,'move',451,208)
          paintWork(c,id,q,v,g,2.5)
          onGesture(g,'end',567,244)
          paintWork(c,id,q,v,g,3)
        }
      }
    }
    for(const g of [game('garden',0,'harvest'),game('inn',0,'tea'),game('craft',1,'order',{scraps:true})])
      paintWork(c,'craft',null,{},g,.5)
  }finally{for(const k of Object.keys(img))delete img[k]}
})
const swipe=(g,a,b)=>{
  onGesture(g,'start',...a)
  onGesture(g,'move',...b)
  onGesture(g,'end',...b)
  assert.ok(g.completed,g.task+' '+g.error)
}
test('四业可通过实际拖动完成，误触和中途取消不算成功',()=>{
  const g=game('garden',1)
  onGesture(g,'start',160,110)
  onGesture(g,'end',160,110)
  assert.equal(g.completed,false)
  onGesture(g,'start',100,240)
  onGesture(g,'cancel',100,110)
  assert.equal(g.completed,false)
  swipe(g,[119,260],[132,109])
  swipe(game('garden',0,'harvest'),[140,200],[577,190])
  swipe(game('inn',1),[160,278],[371,233])
  swipe(game('inn',1,'tea'),[120,200],[429,192])
  swipe(game('craft'),[246,95],[238,260])
  swipe(game('flower'),[170,150],[499,116])
  const arch=game('flower',1)
  swipe(arch,[350,239],[553,75])
  assert.equal(arch.door,'tea')
  const weave=game('craft',1,'order',{scraps:true})
  onGesture(weave,'start',...weavePath[0])
  for(const p of weavePath.slice(1))onGesture(weave,'move',...p)
  onGesture(weave,'end',...weavePath.at(-1))
  assert.ok(weave.completed)
})
test('键盘独立完成所有工位，无须指针事件',()=>{
  const games=[game('garden'),game('garden',0,'water'),game('garden',0,'harvest'),game('inn'),game('inn',0,'tea'),
    game('craft'),game('craft',1,'order',{scraps:true}),game('flower'),game('flower',1)]
  for(const g of games){
    for(let i=0;i<30&&!g.completed;i++){
      onWorkKey(g,g.task==='harvest'||g.task==='weave'||g.value<g.target?'ArrowRight':'ArrowLeft')
      if(Math.abs(g.target-g.value)<30)onWorkKey(g,'Enter')
    }
    assert.ok(g.completed,g.task)
  }
})
