import test from 'node:test'
import assert from 'node:assert/strict'
import {create} from '../engine.mjs'
import {balance,routes,goods} from '../business-data.mjs'
import {businessNight,businessYears,localActions,itemActions} from '../business.mjs'
import {shopOrder,shopManagement,rememberPlan} from '../shop-orders.mjs'
import {shopView,dropMeal,clearMeal,validShops} from '../shop-memory.mjs'
import {catalog,techniques,lockFor,mealTile} from '../shop-catalog.mjs'
import {trade,bay,bays,traffic,price,due,waitNext,book,unbook,planMenu,menuOf,summaryToday,rules} from '../shop-trade.mjs'
import {library,unitBar,daily} from '../shop-library.mjs'
import {paintWork} from '../shop-paint.mjs'
import {img,bookFrames} from '../artwork.mjs'
import {workshopGame,onGesture,onWorkKey,instruction,keyHint} from '../shop-work.mjs'
import {newPrep,savePrep,handlePrep,prepY} from '../shop-prep.mjs'
import {encode,decode} from '../storage.mjs'
import {start} from '../terrain.mjs'

const ids=Object.keys(routes)
function fresh(id,count=0){
  const s=create('满满','life',{},17)
  s.social.invite=null
  s.walk={...start(),room:'street',x:280,y:244}
  if(Object.hasOwn(s.walk,'area'))s.walk.area='street'
  s.place='street'
  s.money=6000
  s.bag=Object.fromEntries(Object.keys(goods).map(n=>[n,10]))
  finish(shopManagement(s,id)[0])
  const shop=s.business.shops[id]
  shop.count=count
  return s
}
function finish(q,data){
  assert.ok(q)
  const out=q.finish(data)
  assert.equal(out.error,undefined,out.error)
  assert.ok(out.line)
  assert.doesNotMatch(out.line,/undefined|NaN/)
  assert.ok(q.finish(data).error)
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
const offer=(s,id,idx,slot=0,custom=false)=>shopOrder(s,id,idx,'local',{custom,slot})
const openExtra=(s,id)=>finish(shopManagement(s,id)[1])
function gesture(g){
  let points
  if(g.route)points=g.route
  else if(g.task==='gate')points=[[140,g.start],[140,g.target]]
  else if(g.task==='cut')points=[[g.target,70],[g.target,275]]
  else if(g.task==='harvest')points=[[118,191],[590,194]]
  else points=[[g.start,240],[g.target,108]]
  onGesture(g,'start',...points[0])
  for(const xy of points.slice(1))onGesture(g,'move',...xy)
  onGesture(g,'end',...points.at(-1))
  assert.ok(g.completed,g.task+' '+g.error)
}
function keyboard(g){
  for(let i=0;i<32&&!g.completed;i++){
    if(g.route||g.task==='harvest')onWorkKey(g,'ArrowRight')
    else if(Math.abs(g.value-g.target)<=15)onWorkKey(g,'e')
    else onWorkKey(g,g.target>g.value?'ArrowRight':'ArrowLeft')
  }
  assert.ok(g.completed,g.task+' '+g.error)
}

test('五家店各有 22 个项目，材料、定制、解锁门槛、订单及交付在同一份目录中',()=>{
  const all=new Set()
  for(const id of ids){
    const rows=catalog(id)
    assert.equal(rows.length,22)
    const closed=fresh(id)
    assert.ok(lockFor(closed.business.shops[id],rows.at(-1)))
    assert.equal(offer(closed,id,21),null)
    const ui=library(closed,id,0,'')
    for(const r of rows){
      all.add(r.task)
      assert.ok(ui.includes(r.label),r.label)
      assert.ok(techniques[r.task])
      assert.ok(goods[r.part],r.label)
      for(const [n,k] of Object.entries({...r.needs,...r.give})){
        assert.ok(goods[n],r.label+' '+n)
        assert.ok(Number.isInteger(k)&&k>0)
      }
      if(id==='food')assert.ok(bookFrames.meals[mealTile(r.label)])
      for(const custom of [false,true]){
        const s=fresh(id,15)
        const shop=s.business.shops[id]
        assert.equal(lockFor(shop,r),'')
        const q=offer(s,id,r.index,0,custom)
        assert.equal(q.title,r.label)
        assert.ok(q.guest&&q.verb&&q.words,r.label)
        assert.ok(Number.isFinite(q.option.cash))
        assert.doesNotMatch(JSON.stringify(q),/undefined|NaN/)
        const money=s.money,part=s.bag[r.part]
        assert.ok(rememberPlan(s,q))
        reload(s)
        finish(q)
        assert.equal(shop.served,1)
        assert.equal(shop.count,16)
        assert.equal(s.bag[r.part],part-(r.needs?.[r.part]||0)-Number(custom)+(r.give?.[r.part]||0))
        if(id==='food'){
          assert.equal(s.money,money)
          assert.ok(dropMeal(reload(s),'table',1))
          assert.ok(dropMeal(s,'table',1))
        }
        reload(s)
        if(r.nights){
          assert.equal(s.money,money-r.cost)
          for(let k=0;k<r.nights;k++)next(s)
          if(id==='garden')finish(offer(s,id,0))
        }
        assert.equal(s.money,money-q.option.cost+q.option.cash*(id==='inn'?r.nights:1),r.label)
        assert.equal(shop.trade.counts[r.index],1)
        assert.ok(shop.trade.score>50)
        assert.ok(validShops(s),r.label)
      }
    }
  }
  assert.deepEqual(all,new Set(Object.keys(techniques)))
})

test('所有手艺能用键盘或手势完成，菜单、原料篮和成品绘制没有超出图集的素材或坐标',()=>{
  const draw=(...args)=>{for(const n of args)if(typeof n==='number')assert.ok(Number.isFinite(n))}
  for(const key of [...Object.keys(bookFrames),'rooms','activities'])img[key]={width:1600,height:1024}
  const c={canvas:{width:1152,height:576},save:draw,restore:draw,setTransform:draw,
    beginPath:draw,roundRect:draw,fill:draw,stroke:draw,ellipse:draw,moveTo:draw,lineTo:draw,setLineDash:draw,
    fillText:line=>assert.ok(line),measureText:()=>({width:90}),createLinearGradient:()=>({addColorStop:draw}),
    translate:draw,rotate:draw,closePath:draw,scale:draw,drawImage(image,...points){assert.ok(image?.width);draw(...points)}}
  try{
    for(const id of ids){
      const s=fresh(id,15)
      for(const row of catalog(id)){
        assert.ok(planMenu(s,id,row.index).line)
        const q=offer(s,id,row.index,0,true)
        const v={...shopView(s,id),menu:menuOf(id,s.business.shops[id])}
        paintWork(c,id,q,v,null,1.1)
        if(id==='food'){
          const p=newPrep(s,q)
          for(let i=0;i<p.items.length;i++){
            paintWork(c,id,q,v,null,1.5,undefined,p)
            handlePrep(p,'start',125,prepY(p,i))
            assert.equal(p.hold,p.items[i])
            handlePrep(p,'end',350,186)
            savePrep(s,q,p)
            assert.ok(validShops(s))
          }
          handlePrep(p,'start',350,185)
          assert.ok(handlePrep(p,'end',574,115))
          assert.ok(p.staged)
          savePrep(s,q,p)
          assert.deepEqual(newPrep(reload(s),q).packed,p.items)
        }else{
          for(const play of [gesture,keyboard]){
            const g=workshopGame(q,v)
            assert.equal(g.task,row.task)
            assert.ok(instruction(g))
            assert.ok(keyHint(g))
            paintWork(c,id,q,v,g,.1)
            play(g)
            paintWork(c,id,q,v,g,3)
          }
        }
      }
    }
  }finally{for(const k of Object.keys(img))delete img[k]}
})

test('两桌同日可接两单，送错桌不放款，吃完可提前清台，收款无重放',()=>{
  let s=fresh('food',15)
  const shop=s.business.shops.food
  shop.level=3
  s.minute=685
  finish(offer(s,'food',0))
  assert.equal(s.home.service.table,1)
  const money=s.money
  assert.match(dropMeal(s,'table',2),/左侧/)
  assert.equal(s.money,money)
  assert.ok(dropMeal(s,'table',1))
  assert.match(clearMeal(s,1),/还在吃/)
  const q=offer(s,'food',0)
  assert.notEqual(q.person,'yan')
  assert.equal(q.table,2)
  finish(q)
  assert.match(dropMeal(s,'table',1),/右侧/)
  dropMeal(s,'table',2)
  assert.equal(shop.served,2)
  assert.equal(shopView(s,'food').tables.filter(t=>!t.ready).length,2)
  assert.match(offer(s,'food',0).blocked,/两桌/)
  s=reload(s)
  const paid=s.money
  assert.ok(clearMeal(s,1))
  assert.ok(shopView(s,'food').accepting)
  assert.equal(s.money,paid)
  assert.equal(clearMeal(s,1),'')
  const nextQuote=offer(s,'food',0)
  assert.equal(nextQuote.table,1)
  finish(nextQuote)
  assert.ok(dropMeal(s,'box'))
  assert.equal(s.business.shops.food.served,3)
  next(s)
  assert.ok(shopView(s,'food').tables.every(t=>t.ready))
  assert.equal(s.business.shops.food.trade.reports[0].orders,3)
})
test('农园各块独立播种，湿地轮作增收，民宿逐间入住送茶并按夜结账',()=>{
  for(const id of ['garden','inn']){
    let s=fresh(id)
    assert.ok(shopManagement(s,id)[1].blocked)
    finish(offer(s,id,0))
    openExtra(s,id)
    const item=offer(s,id,1,1)
    if(item.blocked)assert.ok(waitNext(s,id).line)
    finish(offer(s,id,1,1))
    s=reload(s)
    const shop=s.business.shops[id]
    assert.equal(bays(shop).length,2)
    const second=bay(shop,1)
    assert.ok(unitBar(shop,id,1).includes('slot-1'))
    if(id==='inn'){
      assert.equal(second.room.left,2)
      finish(offer(s,id,0,1))
      assert.ok(second.room.tea)
      assert.ok(!shop.room.tea)
      const fees=shop.room.cash+second.room.cash
      const money=s.money
      next(s)
      assert.equal(s.money,money+fees)
      assert.equal(shop.room,undefined)
      assert.equal(second.room.left,1)
      assert.equal(offer(s,id,1,1).mode,'tea')
      assert.equal(offer(s,id,1).mode,'order')
    }else{
      assert.equal(second.crop.left,2)
      next(s)
      assert.equal(offer(s,id,0).mode,'harvest')
      assert.equal(offer(s,id,0,1).mode,'water')
      finish(offer(s,id,0))
      const change=offer(s,id,1)
      assert.equal(change.row.rotation,true)
      finish(change)
      const prev=s.bag.莲藕
      next(s);next(s)
      assert.equal(second.crop.left,0)
      const expected=prev+1+rules.rotationYield+(shop.crop.watered?balance.wateredYield:0)
      finish(offer(s,id,0))
      assert.equal(s.bag.莲藕,expected)
      assert.equal(second.crop.left,0)
    }
    assert.ok(validShops(s))
    businessYears(s,6,'work')
    assert.ok(validShops(s))
  }
})

test('预订替客人锁定定制用料，口碑、招牌和昨日收支随存档保留，连续三单能引来回头客',()=>{
  let s=fresh('craft')
  const start=s.money
  assert.ok(planMenu(s,'craft',3).error)
  finish(offer(s,'craft',0))
  assert.ok(planMenu(s,'craft',3).line)
  assert.equal(menuOf('craft',s.business.shops.craft)[0],3)
  assert.ok(book(s,'craft',3,true).line)
  assert.ok(book(s,'craft',3,false).error)
  assert.ok(book(s,'craft',1).line)
  assert.ok(unbook(s,'craft',1).line)
  assert.ok(unbook(s,'craft',1).error)
  const delta=s.money-start
  next(s)
  s=reload(s)
  const shop=s.business.shops.craft
  assert.equal(shop.trade.reports[0].income,delta)
  assert.equal(shopView(s,'craft').nextIndex,3)
  const planned=offer(s,'craft',3)
  assert.equal(planned.custom,true)
  assert.equal(planned.needs.棉线,1)
  assert.equal(traffic(s,'craft').reservations,1)
  finish(planned)
  assert.equal(traffic(s,'craft').reservations,0)
  assert.equal(due(s,shop),undefined)
  assert.equal(summaryToday(s,shop).booked,1)
  assert.equal(summaryToday(s,shop).extras,1)
  assert.match(daily(s,shop),/预订 1/)
  for(let i=0;i<2;i++){
    if(!traffic(s,'craft').accepting)assert.ok(waitNext(s,'craft').line)
    finish(offer(s,'craft',3))
  }
  assert.equal(shop.served,3)
  next(s)
  assert.equal(due(s,shop).auto,true)
  assert.equal(due(s,shop).index,3)
  assert.equal(shop.trade.reports[0].orders,3)
  const at=s.money
  next(s)
  assert.equal(s.money,at)
  assert.equal(due(s,shop),undefined)
})
test('同日接单受排队间隔、库存、精力和歇业时间限制，等客落实到游戏时钟',()=>{
  const s=fresh('flower',15)
  const shop=s.business.shops.flower
  shop.level=3
  s.minute=420
  finish(offer(s,'flower',2))
  assert.equal(traffic(s,'flower').accepting,false)
  const quote=offer(s,'flower',2)
  assert.ok(quote.blocked)
  assert.ok(quote.finish().error)
  const now=s.minute
  assert.ok(waitNext(s,'flower').line)
  assert.ok(s.minute>now)
  assert.ok(traffic(s,'flower').accepting)
  assert.ok(waitNext(s,'flower').error)
  finish(offer(s,'flower',2))
  assert.equal(shop.served,2)
  s.minute=920
  s.energy=1
  assert.match(offer(s,'flower',2).blocked,/精力/)
  s.energy=100
  s.money=0
  delete s.bag.菊花
  assert.match(offer(s,'flower',2).blocked,/元/)
  s.minute=1379
  assert.match(offer(s,'flower',2).blocked,/今晚/)
})
test('镇上行情影响集市、行囊收购、整套代购、客流和实收，涨水会改变田间工时',()=>{
  const s=fresh('food')
  s.town={prices:{时蔬:150},flow:{food:2},river:3,bulletin:'汛期'}
  assert.equal(price(s,'时蔬'),goods.时蔬.price)
  next(s)
  const expensive=price(s,'时蔬')
  const market=localActions(s,'market')[0].run()
  assert.match(market.text,/汛期/)
  assert.equal(market.items.find(x=>x.label==='时蔬').cost,expensive)
  const other=structuredClone(s)
  other.town={prices:{时蔬:80},flow:{food:-1}}
  assert.ok(traffic(s,'food').gap<traffic(other,'food').gap)
  itemActions(s,'时蔬')[1].run()
  itemActions(other,'时蔬')[1].run()
  assert.ok(s.money>other.money)
  delete s.bag.时蔬
  delete other.bag.时蔬
  const a=offer(s,'food',0),b=offer(other,'food',0)
  assert.ok(a.option.cost>b.option.cost)
  assert.equal(a.option.cash-b.option.cash,3*rules.flowBonus)
  finish(a)
  assert.ok(dropMeal(s,'table'))
  assert.equal(s.business.shops.food.received,a.option.cash)
  const garden=fresh('garden')
  const dry=offer(garden,'garden',0)
  garden.town={river:3}
  const wet=offer(garden,'garden',0)
  assert.ok(dry.finish().error)
  assert.ok(wet.option.time>dry.option.time)
  assert.match(wet.notes.join(),/河水/)
})
test('未使用新字段的老档原样续玩，台账拒绝越界索引、重复预订和伪造房间',()=>{
  const s=fresh('inn',3)
  const shop=s.business.shops.inn
  shop.room={cash:135,left:1,tea:false}
  shop.served=1
  const old=reload(s)
  assert.equal(old.business.shops.inn.trade,undefined)
  next(old)
  openExtra(old,'inn')
  finish(offer(old,'inn',0,1))
  assert.ok(book(old,'inn',0).line)
  assert.ok(validShops(old))
  for(const corrupt of [
    t=>t.menu.push(22),t=>t.menu.push(0),t=>t.menu.push(1,1),t=>t.menu.push(21,0,1),t=>t.bookings.push({...t.bookings[0]}),
    t=>t.bays[0].room.index=99,t=>t.bays[0].room.left=9,t=>t.bays[0].room.cash=-1,
    t=>t.tables.push({}),t=>t.score=110,t=>t.counts['-1']=2,t=>t.service[0].custom='yes'
  ]){
    const mutated=structuredClone(old)
    corrupt(trade(mutated.business.shops.inn))
    assert.equal(validShops(mutated),false)
  }
  const v2=fresh('food')
  finish(offer(v2,'food',0))
  delete v2.home.service.table
  delete v2.business.shops.food.trade
  assert.ok(dropMeal(reload(v2),'table'))
})
