import test from 'node:test'
import assert from 'node:assert/strict'
import {careerStart,workroomStart} from '../src/debug/career-start.mjs'
import {restore} from '../src/core/state.mjs'
import {methods} from '../src/data/free-cook.mjs'
import {regularDishes} from '../src/data/career.mjs'
import {byKey} from '../src/data/tables.mjs'
import {validShop,quoteTable,serveTable,shiftIssue} from '../src/systems/career/shop.mjs'
import {buyStock,quoteStock,freeStock} from '../src/systems/career/free-service.mjs'
import {
  catalog,door,COLS,ROWS,fitout,inspect,opening,validLayout,problem,placed,removed,
  footprint,turned,walkable,walkRoute,saveFitout,quoteFitout
} from '../src/systems/career/fitout.mjs'

const reload=s=>restore(JSON.stringify(s))
const piece=(id,type,x,y,v=0,rot=0)=>({id,type,x,y,v,rot})
const soup=piece(50,'soup',14,0)
const table=piece(1,'table',8,4)
const chair=piece(2,'chair',5,4,0,3)
const owner=()=>workroomStart(false)
const price=type=>byKey('shopFurniture',type).price
function prepare(s,key){
  const {main1,main2}=regularDishes[key]
  assert.ok(buyStock(s,quoteStock(s,true,{[main1]:1,[main2]:1},false)))
  return quoteTable(s,true,key)
}

test('旧档继承两桌四座和一口炒锅，搭伙店另有汤锅，两边互不串改',()=>{
  const s=owner(),before=structuredClone(s)
  assert.equal(s.career.shop.fitout,undefined)
  const draft=fitout(reload(s))
  const {methods:tools,seats,checks,stations}=inspect(draft.items)
  assert.deepEqual(tools,['rice'])
  assert.equal(seats.length,4)
  assert.equal(new Set(seats.map(o=>o.table.id)).size,2)
  assert.deepEqual(checks,[])
  assert.equal(Object.keys(stations).length,4)
  assert.deepEqual(inspect(fitout(s,false).items).methods,['rice','soup'])
  draft.items[0].x=9
  assert.deepEqual(fitout(s).items,opening())
  assert.deepEqual(s,before)
  for(const key of methods){
    assert.equal(catalog[key].method,key)
    assert.equal(catalog[key].price,price(key))
  }
})

test('20×11 旧铺保持原朝向和桌面摆件，整间平移只做一次，保留收纳和已付账款',()=>{
  const old=owner(),shop=old.career.shop
  const items=[
    piece(1,'pantry',0,0),piece(2,'rice',7,0),piece(3,'soup',18,2,0,1),
    piece(4,'table',2,5,1),piece(5,'chair',0,6,0,3),piece(6,'decor',2,5,2),
    piece(7,'table',14,5),piece(8,'chair',18,6,0,1),piece(9,'plant',19,10,4)
  ]
  const spent=price('soup')+price('cake')
  shop.capital+=spent
  old.cash-=spent
  shop.fitout={items,wall:3,floor:2,bought:{soup:1,cake:1},spent}
  const s=reload(old),current=fitout(s)
  assert.deepEqual(s.career.shop.fitout,{...shop.fitout,grid:2,items:items.map(o=>({...o,x:o.x+3}))})
  assert.equal(s.cash,old.cash)
  assert.equal(s.career.shop.capital,shop.capital)
  assert.equal(current.stored.cake,1)
  assert.equal(current.stored.chair,2)
  assert.equal(quoteFitout(s,current).cost,0)
  const plan=inspect(current.items)
  assert.deepEqual(plan.methods,['rice','soup'])
  assert.equal(plan.seats.length,2)
  assert.equal(shiftIssue(s,true),'')
  for(const p of [...Object.values(plan.stations),...plan.seats.flatMap(o=>[o.serve,o.entry])]){
    assert.deepEqual(walkRoute(current.items,door,p).at(-1),p)
  }
  assert.deepEqual(reload(s),s)
  assert.ok(saveFitout(s,current))
  assert.deepEqual(fitout(reload(s)),current)
  assert.equal(s.cash,old.cash)
  assert.ok(serveTable(s,prepare(s,s.career.recipes[0])))
  assert.deepEqual(freeStock(s),{})
  assert.deepEqual(reload(s),s)
  // 新区能容纳的物件位置也必须先符合原档的边界和门槛，不能借扩容接纳坏档。
  for(const change of [o=>o.x=20,o=>o.y=11,o=>o.x=9,o=>o.x=10,o=>o.x=-1]){
    const bad=structuredClone(old)
    change(bad.career.shop.fitout.items.at(-1))
    assert.equal(reload(bad),undefined)
  }
  old.career.shop.fitout.grid=999
  assert.equal(reload(old),undefined)
})

test('26×14 新增区域可以落位、换向、保存和行走，门槛两格保持畅通',()=>{
  assert.deepEqual([COLS,ROWS,door],[26,14,{x:12,y:13}])
  const corner=piece(1,'rice',23,12)
  const items=[turned(turned(corner)),piece(2,'table',0,11),piece(3,'chair',4,12,0,1)]
  assert.deepEqual(items[0],{...corner,rot:2})
  assert.ok(validLayout(items))
  assert.equal(validLayout(items,20,11),false)
  const {stations,seats,checks}=inspect(items)
  assert.deepEqual(checks,[])
  assert.equal(seats.length,1)
  assert.deepEqual(stations[1],{x:24,y:11})
  for(const p of [stations[1],seats[0].serve,seats[0].entry,{x:25,y:0}]){
    assert.deepEqual(walkRoute(items,door,p).at(-1),p)
  }
  const s=owner()
  assert.ok(saveFitout(s,{items,wall:1,floor:1}))
  assert.deepEqual(fitout(reload(s)).items,items)
  for(const x of [door.x,door.x+1])assert.match(problem(items,piece(4,'plant',x,door.y,4)),/门口/)
  assert.equal(problem(items,piece(4,'plant',door.x-1,door.y,4)),'')
  assert.equal(problem(items,piece(4,'plant',door.x+2,door.y,4)),'')
})

test('确认才扣差价，收纳随档保存，换位置或款式不重复扣款，不能伪造库存抵价',()=>{
  const s=owner(),before=structuredClone(s)
  const draft=fitout(s)
  draft.items.push({...soup,price:0})
  draft.wall=3
  draft.floor=2
  draft.stored={soup:30}
  draft.bought={soup:30}
  const bill=quoteFitout(s,draft)
  assert.deepEqual(bill,{cost:price('soup'),buy:{soup:1},stored:{},issue:''})
  assert.deepEqual(s,before)
  assert.equal(saveFitout(s,draft),true)
  assert.equal(s.cash,before.cash-price('soup'))
  assert.equal(s.career.shop.capital,before.career.shop.capital+price('soup'))
  assert.equal(s.career.shop.purchases,0)
  assert.ok(s.entries.at(-1).text.includes(String(price('soup'))))
  assert.equal(quoteFitout(s,draft).cost,0)
  assert.equal(saveFitout(s,draft),true)
  assert.equal(s.cash,before.cash-price('soup'))
  draft.items.length=0
  const stored=fitout(reload(s))
  assert.deepEqual(stored.items.at(-1),soup)
  assert.equal(stored.wall,3)
  assert.equal(stored.floor,2)
  const cash=s.cash
  assert.equal(saveFitout(s,draft),true)
  assert.equal(s.cash,cash)
  const next=reload(s),empty=fitout(next)
  assert.equal(empty.stored.soup,1)
  assert.equal(empty.stored.chair,4)
  assert.equal(empty.stored.decor,2)
  assert.deepEqual(empty.items,[])
  assert.deepEqual(inspect(fitout(next,false).items).methods,['rice','soup'])
  const restock={...empty,items:[table,{...chair,v:1,rot:0},soup]}
  assert.equal(quoteFitout(next,restock).cost,0)
  restock.items.push(piece(51,'soup',18,0))
  assert.deepEqual(quoteFitout(next,restock).buy,{soup:1})
  assert.equal(saveFitout(next,restock),true)
  assert.equal(next.cash,cash-price('soup'))
  assert.deepEqual(inspect(fitout(reload(next)).items).methods,['soup'])
})

test('确认时重新核对位置、产权、资金、边界、重叠和数字溢出，失败不改状态',()=>{
  const good=owner(),draft=fitout(good)
  draft.items.push(soup)
  assert.equal(quoteFitout(good,draft).issue,'')
  for(const change of [
    s=>s.cash=price('soup')-1,s=>s.career.shop.capital=Number.MAX_SAFE_INTEGER,
    s=>s.zone='town',s=>s.talk='busy',s=>s.trip.pending=true,
    (_,d)=>d.items.push(piece(51,'chair',soup.x,soup.y)),(_,d)=>d.items[0].rot=-1,
    (_,d)=>d.items[0].x=COLS,(_,d)=>d.items[0].id=soup.id,
    (_,d)=>d.items[0].type='constructor',(_,d)=>d.wall=99,(_,d)=>d.floor=0.5
  ]){
    const s=structuredClone(good),d=structuredClone(draft)
    change(s,d)
    const before=structuredClone(s)
    assert.ok(quoteFitout(s,d).issue)
    assert.equal(saveFitout(s,d),false)
    assert.deepEqual(s,before)
  }
  assert.equal(saveFitout(careerStart('lease'),draft),false)
  assert.equal(saveFitout(careerStart('partner'),draft),false)
})

test('常客单报价和交付都要核对当前的可用厨具与座位，空铺不能用旧单结账',()=>{
  const s=owner(),key=s.career.recipes[0],old=prepare(s,key)
  assert.equal(old.issue,'')
  const tool=piece(3,'rice',8,0)
  for(const items of [[],[tool],[table,chair,{...tool,rot:2}],[table,{...chair,rot:1},tool]]){
    assert.equal(saveFitout(s,{items,wall:1,floor:1}),true)
    const before=structuredClone(s)
    const issue=inspect(items).checks[0].text
    assert.equal(shiftIssue(s,true),issue)
    assert.equal(quoteTable(s,true,key).issue,issue)
    assert.equal(serveTable(s,old),false)
    assert.deepEqual(s,before)
  }
  assert.equal(saveFitout(s,{items:[table,chair,tool],wall:1,floor:1}),true)
  assert.equal(serveTable(s,quoteTable(s,true,key)),true)
  assert.deepEqual(freeStock(s),{})
})

test('读档拒绝无主、超额家什和不合法布局，保留历史成交价',()=>{
  const s=owner(),draft=fitout(s)
  draft.items.push(soup)
  assert.equal(saveFitout(s,draft),true)
  for(const patch of [
    f=>f.spent=0,f=>f.spent=s.career.shop.capital,f=>f.bought={},
    f=>f.bought.soup=-1,f=>f.bought.unknown=1,f=>f.items[0].x=-1,
    f=>f.items[0].type='missing',f=>f.items[0].id=f.items[1].id,f=>f.items[0].v=5
  ]){
    const copy=structuredClone(s)
    patch(copy.career.shop.fitout)
    assert.equal(validShop(copy),false)
    assert.equal(reload(copy),undefined)
  }
  const closed=careerStart('lease')
  closed.career.shop.fitout=s.career.shop.fitout
  assert.equal(reload(closed),undefined)
  s.career.shop.capital+=1
  s.career.shop.fitout.spent+=1
  assert.deepEqual(reload(s),s)
})

test('转向后占地对调，桌饰随桌移动和收纳，地毯可跨家具，门口不能堵',()=>{
  const tool=piece(3,'rice',10,3)
  let next=tool
  for(let i=0;i<4;i++){
    next=turned(next)
    assert.deepEqual(footprint(next),i%2?{w:3,h:2}:{w:2,h:3})
  }
  assert.deepEqual(next,tool)
  const top=piece(4,'decor',10,5)
  assert.match(problem([],top),/桌上/)
  const items=placed([table],top)
  assert.deepEqual(items[1],{...top,x:table.x,y:table.y})
  assert.ok(problem(items,{...top,id:5}))
  const moved=placed(items,{...table,x:4,y:6})
  assert.deepEqual(moved[1],{...top,x:4,y:6})
  assert.deepEqual(removed(moved,table),[])
  assert.equal(validLayout([...items,piece(6,'rug',6,2)]),true)
  assert.match(problem([],piece(7,'plant',door.x,ROWS-1)),/门口/)
})

test('四向工作面均须从门口可达，贴墙、封路不能使用，重复厨具只记一种做法',()=>{
  const tool=piece(3,'rice',8,4)
  const expected=[{x:9,y:6},{x:7,y:5},{x:9,y:3},{x:10,y:5}]
  for(let rot=0;rot<4;rot++){
    const items=[{...tool,rot}]
    const spot=inspect(items).stations[3]
    assert.deepEqual(spot,expected[rot])
    assert.deepEqual(walkRoute(items,door,spot).at(-1),spot)
  }
  assert.deepEqual(inspect([{...soup,rot:2}]).methods,[])
  const barrier=Array.from({length:COLS/2},(_,x)=>piece(x+10,'plant',x*2,4))
  const items=[...barrier,soup]
  const open=walkable(items)
  assert.equal(open(11,4),false)
  assert.equal(open(11,3),true)
  assert.notDeepEqual(walkRoute(items,door,{x:11,y:3}).at(-1),{x:11,y:3})
  assert.equal(inspect(items).stations[soup.id],undefined)
  assert.match(inspect(items).checks[0].text,/正面不通/)
  assert.deepEqual(inspect([soup,{...soup,id:51,x:5}]).methods,['soup'])
})

test('木椅须面向桌边，最多空一格，可达的一桌一椅一厨具即可营业',()=>{
  const items=[soup,chair,table]
  assert.deepEqual(inspect(items).checks,[])
  const [seat]=inspect(items).seats
  for(const p of [seat.serve,seat.entry])assert.deepEqual(walkRoute(items,door,p).at(-1),p)
  assert.match(inspect([soup,{...chair,rot:1},table]).checks[0].text,/转向/)
  assert.equal(inspect([soup,{...chair,x:4},table]).seats.length,0)
  assert.equal(inspect([...items,piece(4,'plant',7,4,1,1)]).seats.length,0)
  assert.equal(inspect([table,chair]).checks.length,1)
  assert.equal(inspect([]).checks.length,3)
})
