import test from 'node:test'
import assert from 'node:assert/strict'
import {create,spend} from '../engine.mjs'
import {read,encode,decode} from '../storage.mjs'
import {people} from '../social.mjs'
import {goods} from '../business-data.mjs'
import {roomNames,roomDistrict,nearSite,lanes,adjacent,districtNames,directions,routeTo,validJourney} from '../lanes.mjs'
import {branches,residences,households,extensions,facilities,travelRooms} from '../travel-data.mjs'
import {tide,streamX} from '../travel-map.mjs'
import {study} from '../travel-rooms.mjs'
import {seats,pass,start,distance,lineClear} from '../terrain.mjs'
import {travelAction,validTravel} from '../travel.mjs'
import {townAtlas} from '../atlas.mjs'
import {bookFrames,portraitStyle} from '../artwork.mjs'

function state(id='home'){
 const s=create('浅夏','free')
 const room=roomDistrict[id]?id:'',area=roomDistrict[id]||id
 if(extensions[room])s.town.works[room]=true
 s.walk={...start(),area,room,x:400,y:423}
 s.place=nearSite(area)
 s.journey={visited:[area],paused:false,moved:true,harvested:true,goal:null}
 return s
}
function use(s,id,index=0){
 const o=travelAction(s,{id}).items[index]
 assert.ok(o,id)
 assert.equal(spend(s,o),'',id+'/'+o.label)
 const result=o.run()
 assert.ok(result&&!result.includes('undefined'),id)
 assert.ok(validTravel(s),id)
 return result
}
function restore(s){
 const data=read()
 data.slots[0]=s
 return decode(encode(data)).slots[0]
}

test('房屋、画稿和街坊顺序一一对应，扩建从老宅内进出',()=>{
 assert.equal(Object.keys(roomNames).length,55)
 assert.equal(Object.keys(branches).length,10)
 assert.equal(Object.keys(households).length,32)
 assert.equal(Object.keys(facilities).length,15)
 assert.deepEqual(Object.keys(residences).sort(),people.map(p=>p.id).sort())
 for(const [i,p] of people.entries()){
  const id='house_'+p.id
  assert.equal(roomNames[id],p.name+'家')
  assert.equal(households[id].index,i)
  assert.equal(residences[p.id],roomDistrict[id])
  assert.ok(portraitStyle(i).includes('--faces'+(Math.floor(i/8)||'')+')'))
  if(i>=8)assert.ok(bookFrames['neighbors'+Math.floor(i/8)][i%8])
 }
 const exteriors=Object.values(lanes).flatMap(a=>a.objects.filter(o=>o.type==='enter').map(o=>o.id))
 assert.deepEqual(exteriors.sort(),Object.keys(roomDistrict).filter(k=>!extensions[k]).sort())
 for(const id of Object.keys(extensions)){
  const [x,y]=seats.home.find(row=>row[3]===id)
  assert.ok(pass(x,y+31,'home'))
  assert.equal(roomDistrict[id],'home')
 }
 for(const room of Object.keys(travelRooms)){
  const work=seats[room].find(row=>row[3]==='visit')
  assert.ok(work&&work[4]!==study)
  assert.ok(pass(400,296,room))
  if(!extensions[room])assert.equal(seats[room].filter(r=>r[4]===study).length,1)
 }
})

test('整条支路的路牌、访客落脚点与互动台无遮挡且能往返',()=>{
 for(const [id,[from]] of Object.entries(branches)){
  const a=lanes[id]
  assert.ok(a.doors[from])
  assert.ok(lanes[from].doors[id])
  for(const b of a.buildings)assert.ok(bookFrames[b.art][b.tile])
  const [hx,hy]=a.hub,hub={x:hx,y:hy}
  const gates=Object.values(a.doors).map(([x,y])=>({x,y,type:'gate'}))
  for(const p of [...gates,...a.objects]){
   const why=id+' '+(p.label||'路牌')
   for(const t of a.trees)assert.ok(!(p.y<t.y&&p.y>t.y-t.h&&Math.abs(t.x-p.x)<t.h*.44),why+' 树冠')
   if(p.type==='enter')assert.ok(a.pass(p.x,p.y+44),why+' 门外')
   const dest={x:p.x,y:p.y+(p.type==='enter'?6:16)}
   for(const [begin,end] of [[hub,dest],[dest,hub]]){
    const steps=routeTo({...begin,room:''},end,a)
    assert.ok(steps.length&&distance(steps.at(-1),end)<1,why)
    let prev=begin
    for(const pt of steps){
     assert.ok(lineClear(prev,pt,'',(x,y,r,pad)=>a.pass(x,y,pad)),why+' 撞墙')
     prev=pt
    }
   }
  }
 }
})

test('林塘与海岸的栈桥、风铃谷和柳湾的双桥与洪水绕行',()=>{
 assert.ok(lanes.pond.pass(854,615))
 assert.ok(!lanes.pond.pass(854,650))
 assert.ok(!lanes.pond.pass(770,610))
 for(const id of ['coast','island']){
  const a=lanes[id]
  assert.ok(a.pass(880,1015))
  assert.ok(!a.pass(880,1041))
  for(const x of [280,592,1191])assert.ok(!a.pass(x,tide(x)+10))
 }
 for(const id of ['valley','willow'])for(const y of [371,578,790,971]){
  assert.equal(lanes[id].pass(streamX(y),y),y===578||y===971)
 }
 const s=state()
 s.town.river=3
 for(const [a,b] of [['river','street'],['street','river']]){
  assert.ok(!adjacent(a,s).includes(b))
  assert.ok(directions(s,a,b).includes('market'))
 }
 s.town.works.levee=true
 assert.deepEqual(directions(s,'river','street'),['river','street'])
})

test('逐户帮忙消耗实物、增加对应好感，在下一天才读到各自的回音',()=>{
 const replies=new Set()
 for(const [key,v] of Object.entries(households)){
  const s=state(key)
  delete s.bag[v.material]
  const page=travelAction(s,{id:key})
  assert.ok(spend(s,page.items[0]).startsWith('还缺'))
  assert.equal(s.travel,undefined)
  s.bag[v.material]=1
  use(s,key)
  assert.equal(s.bag[v.material],undefined)
  assert.ok(s.social.byId[v.id].bond>0)
  assert.deepEqual(page.refresh().items,[])
  assert.ok(!travelAction(s,{id:key,label:study}).text.includes(v.reply))
  s.days+=1
  const reply=travelAction(s,{id:key,label:study}).text
  assert.ok(reply.includes(v.reply))
  replies.add(v.reply)
 }
 assert.equal(replies.size,32)
})

test('60 个新地点的每项行动均有可用时机，物品可以保存并重读',()=>{
 const ids=[...Object.keys(branches),...Object.keys(travelRooms)]
 assert.equal(ids.length,60)
 for(const key of ids){
  const s=state(key)
  const shifts=[420,1080]
  const seen=new Set()
  for(const minute of shifts){
   s.minute=minute
   const sp=travelAction(s,{id:key})
   assert.ok(sp.items.length&&sp.text&&sp.title,key)
   for(const [n,o] of sp.items.entries()){
    if(o.disabled||seen.has(o.label))continue
    const t=structuredClone(s)
    for(const [k,j] of Object.entries(o.needs||{})){
     assert.ok(goods[k],key+'/'+k)
     t.bag[k]=j
    }
    use(t,key,n);seen.add(o.label)
    for(const k of Object.keys(t.bag))assert.ok(goods[k],key+'/'+k)
    assert.deepEqual(restore(t).travel,t.travel,key)
   }
  }
  for(const o of travelAction(s,{id:key}).items)assert.ok(seen.has(o.label),key+'/'+o.label)
 }
})

test('同一批陶器、果蔬和花苗不得当日领取或重领，旧箱子能取回原物',()=>{
 for(const [id,item,result] of [['pottery','陶土','陶茶盏'],['nursery','时蔬','时蔬'],['greenhouse','时蔬','番茄']]){
  const s=state(id)
  s.bag={[item]:2}
  use(s,id)
  const before=s.bag[result]||0
  assert.ok(travelAction(s,{id}).items[0].disabled)
  const t=restore(s)
  t.days++
  const old=travelAction(t,{id}).items[0]
  use(t,id)
  const after=t.bag[result]
  assert.ok(after>before)
  old.run()
  assert.equal(t.bag[result],after)
 }
 const s=state('attic')
 s.bag={油纸伞:1}
 use(s,'attic')
 assert.equal(s.bag.油纸伞,undefined)
 const t=restore(s)
 t.days++
 use(t,'attic')
 assert.equal(t.bag.油纸伞,1)
 assert.equal(t.travel.box,undefined)
})

test('缺省旅途档兼容，拒绝未知地点、未来记录、非法批次和虚构旧物',()=>{
 const s=state()
 assert.ok(validTravel(s))
 for(const records of [
  {bad:{day:0,count:1,note:'A'}},{pond:{day:5,count:1,note:'A'}},
  {pond:{day:0,count:1,note:'A',batch:'芽'}},{pottery:{day:0,count:1,note:'A',batch:'灯'}},
 ]){
  s.travel={records}
  assert.equal(validTravel(s),false)
  assert.throws(()=>restore(s))
 }
 s.travel={records:{attic:{day:0,count:1,note:'A'}},box:{day:0,item:'金块',line:''}}
 assert.equal(validTravel(s),false)
})

test('地图覆盖 23 地、55 门，锁定章节和修缮状态正确，读档后保留路线',()=>{
 const s=state()
 s.mode='life';s.town.river=3
 s.journey.goal={kind:'story',id:'room:house_xi',area:'orchard',label:'周溪家'}
 const html=townAtlas(s,'春')
 assert.ok(html.includes('涨水封路')&&html.includes('周溪家')&&html.includes('田埂 → 果林'))
 for(const id of Object.keys(districtNames))assert.equal(html.split('data-where="'+id+'"').length,2,id)
 for(const id of Object.keys(roomDistrict))assert.equal(html.split('data-room="'+id+'"').length,2,id)
 assert.match(html,/data-where="island"[^>]+disabled/)
 assert.match(html,/data-room="greenhouse" disabled/)
 s.mode='free';s.town.works.greenhouse=true
 const next=townAtlas(s,'冬')
 assert.doesNotMatch(next,/data-room="greenhouse" disabled/)
 assert.doesNotMatch(next,/data-where="island"[^>]+disabled/)
 assert.equal(restore(s).journey.goal.id,'room:house_xi')
 for(const prefix of ['chron:','fleck:','life:']){
  s.journey.goal.id=prefix+'a'
  assert.ok(validJourney(s))
 }
})
