import assert from 'node:assert/strict'
import test from 'node:test'
import {basket,crops,materials,pace} from '../src/data/data.mjs'
import {act,advance,currentLine,doWork,newGame,restore,sleep,tick,useItem,visible} from '../src/core/state.mjs'
import {adjustLamp,bus,finishObject,meetAtDusk} from '../src/systems/travel/trip.mjs'
import {scenes,passable} from '../src/world/geography.mjs'
import {inventory} from '../src/ui/pack.mjs'
import {goal} from '../src/ui/paper.mjs'
import {world} from '../src/world/world.mjs'
import {encodeProgress} from '../src/save/dialogue-save.mjs'

// 从每一行的存档继续，而非只验证一场对白能否一口气读完。
function resume(s){
  const copy=restore(encodeProgress(s))
  assert.deepEqual(copy,s,[s.day,s.zone,s.trip.stage,s.trip.pending,s.talk,s.line].join('/'))
  assert.deepEqual(currentLine(copy),currentLine(s))
  Object.assign(s,copy)
}
function read(s,id,answer){
  assert.equal(s.talk,id)
  const lines=[]
  while(s.talk===id){
    assert.ok(lines.length<40,id)
    resume(s)
    const [,words,choices]=currentLine(s)
    if(choices){
      assert.equal(choices.length,2)
      const before=JSON.stringify(s)
      advance(s)
      advance(s,2)
      assert.equal(JSON.stringify(s),before)
      assert.ok(answer===0||answer===1)
    }
    lines.push(words)
    advance(s,choices?answer:undefined)
  }
  resume(s)
  return lines.join('\n')
}
function go(s,...zones){
  for(const z of zones){
    act(s,'go-'+z)
    assert.equal(s.zone,z,'行走到'+z)
    resume(s)
  }
}
function refuse(s,zone){
  const before=JSON.stringify(s)
  assert.ok(act(s,'go-'+zone).message)
  assert.equal(JSON.stringify(s),before)
}
function object(s,kind,value){
  assert.equal(s.trip.pending,kind)
  resume(s)
  assert.equal(finishObject(s,kind,value),true)
  const after=JSON.stringify(s)
  assert.equal(finishObject(s,kind,value),false)
  assert.equal(JSON.stringify(s),after)
  resume(s)
}
function cancel(s,kind,action){
  assert.equal(s.trip.pending,kind)
  resume(s)
  const before=JSON.stringify(s)
  tick(s,86400)
  sleep(s)
  assert.deepEqual(act(s,action),{})
  assert.equal(finishObject(s,'unknown'),false)
  assert.equal(JSON.stringify(s),before)
  s.trip.pending=''
  assert.equal(finishObject(s,kind),false)
  resume(s)
  act(s,action)
}
function free(){
  const s=newGame()
  read(s,'arrival')
  go(s,'home')
  act(s,'chief')
  read(s,'door')
  go(s,'hill')
  for(const item of materials)act(s,item)
  go(s,'home')
  assert.equal(act(s,'go-room').open,'repair')
  doWork(s,'repair')
  read(s,'hungry')
  doWork(s,'cook')
  read(s,'night')
  act(s,'bed')
  read(s,'dawn')
  go(s,'home')
  read(s,'morning')
  go(s,'farm')
  read(s,'field')
  for(const id of ['seed','water','taught']){
    act(s,'plot0')
    read(s,id)
  }
  assert.equal(s.phase,'free')
  return s
}
function first(s,plot='plot0'){
  act(s,plot)
  const text=read(s,'first')
  read(s,'kettle')
  assert.equal(s.trip.kettle,true)
  assert.equal(s.trip.chiefPhone,false)
  return text
}
function harvest({meet=false}={}){
  const s=free()
  if(meet){
    go(s,'home','center')
    read(s,'teacher',1)
  }
  go(s,'home','room')
  sleep(s)
  go(s,'home','farm')
  first(s)
  assert.equal(s.harvests,1)
  assert.equal(s.produce.菜心,crops.菜心.yield)
  return s
}
function phone(s){
  act(s,'chief')
  read(s,'chiefCall')
  assert.equal(s.trip.chiefPhone,true)
}
function scoop(s){
  assert.equal(visible(s,'rod'),true)
  act(s,'rod')
  read(s,'rod')
  cancel(s,'pole','rod')
  read(s,'rod')
  object(s,'pole')
  read(s,'wet')
  assert.equal(s.trip.xuPhone,true)
  assert.equal(visible(s,'rod'),false)
}
function earlyNight(s){
  go(s,'home','room')
  const day=s.day
  assert.equal(act(s,'bed').open,'sleep')
  sleep(s)
  assert.equal(s.trip.doze,true)
  assert.equal(s.day,day)
  read(s,'notice')
  assert.equal(s.day,day+1)
  assert.equal(s.trip.noticeDay,day)
  assert.equal(s.trip.stage,'notice')
  assert.equal(s.trip.doze,false)
}
function town(s){
  go(s,'home','station')
  act(s,'go-town')
  assert.equal(s.zone,'station')
  const time=s.minute
  read(s,'outward')
  assert.equal(s.zone,'town')
  assert.equal(s.trip.stage,'out')
  assert.equal(s.minute,time+bus.ride)
}
function meetChen(s,city){
  refuse(s,'station')
  assert.ok(act(s,'noodles').message)
  act(s,'parcel')
  cancel(s,'cargo','parcel')
  object(s,'cargo')
  read(s,'parcel')
  assert.equal(s.trip.stage,'box')
  refuse(s,'station')
  const answer=s.answer
  act(s,'noodles')
  const reply=read(s,'request',city==='truth'?0:1)
  assert.match(reply,city==='truth'?/工作/:/语音/)
  assert.equal(s.trip.city,city)
  assert.equal(s.answer,answer)
  cancel(s,'slips','noodles')
  assert.equal(s.talk,'')
  object(s,'slips')
  assert.match(read(s,'address'),/云州南站/)
  assert.equal(s.trip.stage,'met')
}
function rideHome(s,pickup){
  act(s,'go-station')
  read(s,'returning')
  cancel(s,'phone','go-station')
  read(s,'returning')
  if(!s.trip.chiefPhone)assert.equal(finishObject(s,'phone','chief'),false)
  if(!s.trip.xuPhone)assert.equal(finishObject(s,'phone','xu'),false)
  object(s,'phone',pickup)
  read(s,'call')
  assert.equal(s.zone,'station')
  assert.equal(s.trip.pickup,pickup)
  read(s,'reunion')
  refuse(s,'town')
  go(s,'home')
  const words=read(s,'walkHome')
  assert.match(words,{chief:/明儿/,xu:/两摞/,self:/胶带/}[pickup])
  go(s,'room')
  assert.equal(s.trip.stage,'home')
}
function lamp(s,foot){
  const day=s.day
  assert.equal(visible(s,'lamp'),true)
  assert.ok(act(s,'bed').message)
  sleep(s)
  assert.equal(s.day,day)
  act(s,'lamp')
  cancel(s,'unbox','lamp')
  object(s,'unbox')
  read(s,'light')
  cancel(s,'fold','lamp')
  assert.equal(finishObject(s,'fold','book'),false)
  object(s,'fold',foot)
  assert.match(read(s,'lit'),foot==='ticket'?/三道折痕/:/硬纸片/)
  assert.equal(s.trip.stage,'done')
  assert.equal(s.trip.foot,foot)
  assert.equal(s.trip.light,true)
  assert.equal(s.night,true)
  assert.equal(s.day,day)
  assert.equal(act(s,'lamp').open,'light')
  adjustLamp(s,'switch')
  assert.equal(s.trip.light,false)
  resume(s)
  if(foot==='ticket'){
    assert.ok(adjustLamp(s,'take'))
    assert.equal(s.trip.foot,'')
    resume(s)
    assert.ok(adjustLamp(s,'pad'))
  }else assert.equal(adjustLamp(s,'take'),undefined)
  assert.equal(s.trip.foot,foot)
  resume(s)
}

test('未见许知书也能空手进镇，晚进屋触发通知，错过班车可再去，自己接箱子当天点灯',()=>{
  const s=harvest()
  assert.equal(s.met,false)
  go(s,'home','station')
  refuse(s,'town')
  tick(s,86400)
  go(s,'home','room')
  read(s,'notice')
  assert.equal(s.day,3)
  go(s,'home','station')
  refuse(s,'town')
  go(s,'home','room')
  sleep(s)
  go(s,'home','station')
  tick(s,86400)
  refuse(s,'town')
  go(s,'home','room')
  sleep(s)
  town(s)
  const day=s.day,cash=s.cash
  act(s,'market')
  read(s,'bazaar')
  meetChen(s,'away')
  act(s,'noodles')
  read(s,'kitchenVisit')
  act(s,'noodles')
  assert.match(read(s,'chenChat'),/回城/)
  tick(s,86400)
  assert.equal(s.minute,bus.lastBack)
  rideHome(s,'self')
  lamp(s,'paper')
  assert.equal(s.day,day)
  assert.equal(s.cash,cash)
  assert.equal(s.met,false)
  sleep(s)
  go(s,'home','station','town','station','home','center')
  read(s,'teacher',0)
  assert.equal(s.trip.city,'away')
  assert.equal(s.trip.stage,'done')
})

test('留村长电话、提早睡觉、竹筐结款与过秤簿，陈川知道退租后，车票可反复取用',()=>{
  const s=harvest()
  phone(s)
  const cash=s.cash
  useItem(s,'pack','菜心')
  earlyNight(s)
  assert.deepEqual(s.trip.sale,{day:4,goods:{...basket(),菜心:1}})
  assert.equal(s.cash,cash+crops.菜心.price)
  town(s)
  act(s,'market')
  cancel(s,'ledger','market')
  object(s,'ledger')
  assert.match(read(s,'ledger'),/一把/)
  assert.equal(s.trip.readSale,true)
  const n=s.entries.length
  act(s,'market')
  object(s,'ledger')
  read(s,'ledger')
  assert.equal(s.entries.length,n)
  assert.equal(s.cash,cash+crops.菜心.price)
  meetChen(s,'truth')
  act(s,'noodles')
  read(s,'kitchenVisit')
  act(s,'noodles')
  assert.match(read(s,'chenChat'),/从村里/)
  rideHome(s,'chief')
  lamp(s,'ticket')
  assert.equal(s.day,4)
})

test('保留许老师初遇回答，先回礼再捞船。自己炒过菜，能先认出切口，回村可邀她来接',()=>{
  const s=harvest({meet:true})
  go(s,'home','center')
  act(s,'teacher')
  read(s,'echo')
  assert.ok(useItem(s,'gift','菜心'))
  read(s,'gift')
  go(s,'home','room')
  assert.ok(useItem(s,'meal','菜心'))
  sleep(s)
  read(s,'notice')
  go(s,'home','center')
  assert.equal(visible(s,'rod'),false)
  const seeds=s.seeds.南瓜
  act(s,'teacher')
  read(s,'reply')
  scoop(s)
  assert.equal(s.seeds.南瓜,seeds+1)
  go(s,'home','room')
  town(s)
  meetChen(s,'away')
  assert.equal(s.answer,1)
  act(s,'noodles')
  assert.match(read(s,'kitchenVisit'),/我自己炒过/)
  rideHome(s,'xu')
  lamp(s,'ticket')
})

test('首次收菜可以拖到南瓜成熟。隔日赴约用上回，当晚送南瓜喝粥不再扣收成',()=>{
  const s=free()
  useItem(s,'seed','南瓜')
  act(s,'plot1')
  act(s,'plot1')
  act(s,'plot1')
  go(s,'home','center')
  read(s,'teacher',0)
  for(let i=0;i<crops.南瓜.nights;i++){
    go(s,'home','room')
    sleep(s)
    go(s,'home','farm')
    if(s.plots[1].stage==='growing')act(s,'plot1')
  }
  assert.doesNotMatch(first(s,'plot1'),/昨天/)
  go(s,'home','center')
  act(s,'teacher')
  assert.match(read(s,'echo'),/上回/)
  assert.ok(useItem(s,'gift','南瓜'))
  read(s,'gift')
  const early=restore(JSON.stringify(s))
  assert.equal(act(early,'teacher').open,'invite')
  assert.equal(early.night,false)
  assert.ok(meetAtDusk(early))
  assert.equal(early.night,true)
  read(early,'porridge')
  assert.equal(meetAtDusk(early),false)
  assert.equal(early.lastMeal,s.day)
  assert.deepEqual(early.produce,s.produce)
  tick(s,86400)
  act(s,'teacher')
  read(s,'porridge')
  assert.equal(s.lastMeal,s.day)
  assert.equal(s.trip.porridgeDay,s.day)
  assert.equal(s.produce.南瓜,crops.南瓜.yield-1)
  act(s,'teacher')
  assert.notEqual(s.talk,'porridge')
})

test('没有 trip 的回村旧存档可继续。已经收菜的立即接通知，不补造历史小票',()=>{
  const early=free()
  delete early.trip
  const fresh=restore(JSON.stringify(early))
  assert.equal(fresh.trip.stage,'start')
  assert.equal(fresh.trip.legacy,false)
  const previous=harvest()
  useItem(previous,'pack','菜心')
  earlyNight(previous)
  go(previous,'home','farm')
  delete previous.trip
  const s=restore(JSON.stringify(previous))
  assert.equal(s.trip.legacy,true)
  assert.equal(s.trip.sale,null)
  go(s,'home','room')
  assert.equal(s.night,false)
  read(s,'notice')
  assert.equal(s.trip.legacy,false)
  assert.equal(s.trip.noticeDay,s.day)
  assert.equal(s.cash,previous.cash)
  assert.deepEqual(s.produce,previous.produce)
})

test('错配的场景、实物、联系人和无凭证过秤簿均拒绝读档',()=>{
  const s=harvest()
  earlyNight(s)
  town(s)
  act(s,'parcel')
  for(const broken of [
    {pending:'fold'},{pending:'ledger'},{pending:'phone'},{stage:'back'},
    {pickup:'xu'},{chiefPhone:true,kettle:false},{xuPhone:true},
    {sale:{day:s.day,goods:basket()}},{sale:{day:s.day,goods:{...basket(),萝卜:-1}}}
  ]){
    assert.equal(restore(JSON.stringify({...s,trip:{...s.trip,...broken}})),undefined)
  }
})

test('不能跳过陈川的回答读入后半段对白，也不能靠提前写入答案改变他所知的事',()=>{
  const s=harvest()
  earlyNight(s)
  town(s)
  act(s,'parcel')
  object(s,'cargo')
  read(s,'parcel')
  act(s,'noodles')
  while(!currentLine(s)[2]){
    assert.equal(s.talk,'request')
    resume(s)
    advance(s)
  }
  const broken=city=>restore(JSON.stringify({...s,trip:{...s.trip,city}}))
  assert.equal(broken('truth'),undefined)
  advance(s,1)
  resume(s)
  assert.equal(broken(''),undefined)
  read(s,'request')
  object(s,'slips')
  assert.equal(s.talk,'address')
  assert.equal(broken(''),undefined)
})

test('还有回礼时不提前捞船，已经互留电话后也不能重复读入捞船现场',()=>{
  const s=harvest({meet:true})
  go(s,'home','center')
  act(s,'teacher')
  read(s,'echo')
  useItem(s,'gift','菜心')
  read(s,'gift')
  earlyNight(s)
  go(s,'home','center')
  const broken=()=>restore(JSON.stringify({...s,trip:{...s.trip,pending:'pole'}}))
  assert.equal(broken(),undefined)
  act(s,'teacher')
  read(s,'reply')
  scoop(s)
  assert.equal(broken(),undefined)
})

function returnToTown(foot='ticket'){
  const s=harvest()
  earlyNight(s)
  town(s)
  meetChen(s,'away')
  rideHome(s,'self')
  lamp(s,foot)
  sleep(s)
  go(s,'home','station','town')
  return s
}
const amount=(s,name)=>inventory(s).filter(i=>i.name===name).reduce((n,i)=>n+i.count,0)

test('键盘步行、摇杆骑行都能沿镇内八个路口穿过街区，停下不会被弹回',()=>{
  const start=returnToTown()
  const exits=[
    ['town','street','d',1,0],['town','wharf','s',0,1],
    ['street','town','a',-1,0],['street','school','s',0,1],
    ['school','street','w',0,-1],['school','wharf','a',-1,0],
    ['wharf','town','w',0,-1],['wharf','school','d',1,0]
  ]
  for(const [from,to,key,dx,dy] of exits)for(const analog of [false,true]){
    const s=structuredClone(start)
    if(from==='school')go(s,'street','school')
    else if(from!=='town')go(s,from)
    const road=scenes[from].points.find(p=>p.id==='go-'+to)
    s.pos={x:road.x-60*dx,y:road.y-60*dy}
    assert.ok(passable(from,s.pos.x,s.pos.y))
    const scene=world({getContext:()=>null},null,{act:id=>{
      act(s,id)
      scene.reset(s,analog)
    }})
    scene.reset(s,analog)
    if(!analog)scene.keys.add(key)
    const idle={x:0,y:0}
    for(let i=0;i<30&&s.zone===from;i++)scene.move(1/60,analog?{x:dx,y:dy}:idle,false)
    scene.move(1/60,idle,false)
    assert.equal(s.zone,to,from+' → '+to)
    assert.deepEqual(s.pos,scenes[to].spawns[from])
    resume(s)
  }
})

test('旧存档补齐走访进度，初次进镇取件前和见过陈川后都要先回家点灯',()=>{
  const oldSave=s=>restore(JSON.stringify({...s,walks:undefined}))
  const s=harvest()
  assert.deepEqual(oldSave(s),s)
  earlyNight(s)
  town(s)
  assert.deepEqual(s.walks,{visited:['town'],seen:[],rubber:false})
  assert.deepEqual(oldSave(s),s)
  for(const exit of ['street','wharf'])refuse(s,exit)
  assert.equal(goal(s).id,'parcel')
  meetChen(s,'away')
  for(const exit of ['street','wharf'])refuse(s,exit)
  rideHome(s,'self')
  lamp(s,'paper')
  const migrated=oldSave(s)
  assert.deepEqual(migrated,s)
  sleep(migrated)
  go(migrated,'home','station','town','wharf')
  assert.deepEqual(migrated.walks.visited,['town','wharf'])
})

test('点灯后顺逆各走一圈，八个出口按来路落脚，九处见闻逐句续读，重访不重复记事和领物',()=>{
  const s=returnToTown()
  const {cash,minute}=s
  const stops={street:['hardware','tailor','tea'],school:['bell','books','mail'],wharf:['ferry','cargoShed','pier']}
  function walk(to,dir){
    const from=s.zone
    go(s,to)
    assert.deepEqual(s.pos,scenes[to].spawns[from],from+' → '+to)
    assert.ok(passable(to,s.pos.x,s.pos.y))
    assert.equal(s.dir,dir)
    assert.equal(s.minute,minute)
    assert.equal(s.cash,cash)
    if(to!=='town'){
      assert.deepEqual(act(s,'go-station'),{})
      assert.equal(s.zone,to)
    }
  }
  assert.equal(goal(s).id,'go-street')
  const seen=[],firstVisit={}
  for(const [zone,dir] of [['street','right'],['school','down'],['wharf','left'],['town','up']]){
    walk(zone,dir)
    for(const id of stops[zone]||[]){
      assert.equal(goal(s).id,id)
      act(s,id)
      assert.deepEqual(s.walks.seen,seen)
      if(id==='hardware')assert.equal(amount(s,'橡胶皮'),0)
      firstVisit[id]=read(s,id)
      if(id==='books'){
        assert.ok(read(s,'cookBook').length>0)
        assert.deepEqual(s.career.recipes,['bookDish'])
      }
      assert.ok(firstVisit[id].length>0)
      seen.push(id)
      assert.deepEqual(s.walks.seen,seen)
      assert.equal(amount(s,'橡胶皮'),1)
    }
  }
  assert.deepEqual(s.walks.visited,['town','street','school','wharf'])
  assert.equal(s.walks.seen.length,9)
  assert.equal(goal(s).id,'go-station')
  const {entries,walks}=structuredClone(s)
  for(const [zone,dir] of [['wharf','down'],['school','right'],['street','up'],['town','left']]){
    walk(zone,dir)
    for(const id of stops[zone]||[]){
      act(s,id)
      const reply=read(s,id)
      assert.ok(reply.length>0)
      assert.notEqual(reply,firstVisit[id],id)
    }
  }
  assert.deepEqual(s.walks,walks)
  assert.deepEqual(s.entries,entries)
  assert.equal(amount(s,'橡胶皮'),1)
})

for(const foot of ['ticket','paper'])test('橡胶皮换下'+(foot==='ticket'?'车票':'硬纸片')+'，车票只留一张，五金铺不再给第二块',()=>{
  const s=returnToTown(foot)
  go(s,'street')
  act(s,'hardware')
  read(s,'hardware')
  assert.equal(adjustLamp(s,'rubber'),undefined)
  go(s,'town','station','home','room')
  assert.equal(goal(s).id,'lamp')
  assert.equal(amount(s,'车票'),foot==='ticket'?0:1)
  assert.equal(amount(s,'橡胶皮'),1)
  assert.ok(adjustLamp(s,'rubber'))
  resume(s)
  assert.equal(s.trip.foot,'rubber')
  assert.equal(amount(s,'车票'),1)
  assert.equal(amount(s,'橡胶皮'),0)
  assert.equal(adjustLamp(s,'rubber'),undefined)
  assert.equal(adjustLamp(s,'take'),undefined)
  assert.equal(restore(JSON.stringify({...s,walks:{...s.walks,rubber:true}})),undefined)
  sleep(s)
  go(s,'home','station','town','street')
  act(s,'hardware')
  read(s,'hardware')
  assert.deepEqual(s.walks.seen,['hardware'])
  assert.equal(amount(s,'橡胶皮'),0)
  assert.equal(s.trip.foot,'rubber')
})

test('三区都在末班车前切换回程指引，时间到顶后还能按指引逐街走回车站并坐车回村',()=>{
  const start=returnToTown()
  for(const route of [['street'],['street','school'],['wharf']]){
    const s=structuredClone(start)
    go(s,...route)
    tick(s,(bus.warn-1-s.minute)/pace.dayRate)
    assert.notEqual(goal(s).target,'go-station')
    tick(s,1/pace.dayRate)
    assert.equal(goal(s).target,'go-station')
    tick(s,86400)
    assert.equal(s.minute,bus.lastBack)
    resume(s)
    assert.equal(restore(JSON.stringify({...s,minute:bus.lastBack+1})),undefined)
    for(let i=0;i<route.length;i++){
      const guide=goal(s)
      assert.equal(guide.target,'go-station')
      assert.match(guide.detail,/18:10/)
      const next=guide.id.slice(3)
      if(s.zone==='school')assert.ok(['street','wharf'].includes(next))
      else assert.equal(next,'town')
      go(s,next)
      tick(s,86400)
      assert.equal(s.minute,bus.lastBack)
    }
    assert.equal(s.zone,'town')
    assert.equal(goal(s).id,'go-station')
    go(s,'station')
    assert.equal(s.minute,bus.lastBack+bus.ride)
    assert.equal(s.day,start.day)
  }
})
