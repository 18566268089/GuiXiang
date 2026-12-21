import test from 'node:test'
import assert from 'node:assert/strict'
import {districts} from '../districts.mjs'
import {districtNames,routeTo,chapters,lanes,directions} from '../lanes.mjs'
import {gates,landing,waypoint,nextEcho} from '../wayfinder.mjs'
import {distance,lineClear} from '../terrain.mjs'
import {districtKeys} from '../dialogue-scenes.mjs'
import {img,bookFrames} from '../artwork.mjs'
import {estuary,hill} from '../districts-layout.mjs'
import {date} from '../engine.mjs'

const xy=([x,y])=>({x,y})
const visit=(a,from,to)=>{
 const plan=routeTo({...from,room:''},to,a)
 const why=a.id+' ('+from.x+','+from.y+') → ('+to.x+','+to.y+')'
 assert.ok(plan.length,why)
 let last=from
 for(const step of plan){
  assert.ok(lineClear(last,step,'',(x,y,r,pad)=>a.pass(x,y,pad)),why+' 穿过障碍')
  last=step
 }
 assert.ok(distance(last,to)<.1,why+' 落点不可站立')
 return plan
}

test('五个出口、跨区解锁条件与对白章节一一对应',()=>{
 assert.deepEqual(Object.keys(districts),['station','dye','ferry','school','post'])
 const people=[],keys=[]
 for(const a of Object.values(districts)){
  const [back,chapter]=chapters[a.id]
  assert.ok(lanes[back].doors[a.id])
  assert.equal(a.name,districtNames[a.id])
  const objects=a.objects({})
  assert.equal(objects.length,3)
  for(const p of objects){
   assert.equal(p.type,'story');assert.ok(p.label)
   assert.equal(districtKeys[p.id],chapter)
   keys.push(p.id)
   if(p.npc)people.push(a.points.find(q=>q.id===p.id).person)
  }
  objects[0].x=-1
  assert.ok(a.objects({})[0].x>0)
 }
 assert.deepEqual(keys.sort(),Object.keys(districtKeys).filter(id=>id!=='treeBack').sort())
 assert.deepEqual(people.sort(),[0,1,2,3,4,5,6,7])
 assert.equal(bookFrames.districtPeople.length,8)
 assert.ok(distance(xy(districts.station.start),districts.station.objects({})[0])<71)
})

test('午后、傍晚和雨雪天，八位当地人挪了位置也能走到和离开',()=>{
 const days=Array.from({length:240},(_,days)=>({days,seed:1,stageIndex:0,minute:490}))
 const rain=days.find(s=>date(s).weather==='雨'),snow=days.find(s=>date(s).weather==='雪')
 assert.ok(rain&&snow)
 const times=[days[0],{...days[0],minute:660},{...days[0],minute:960},rain]
 for(const a of Object.values(districts)){
  assert.deepEqual(a.objects(rain),a.objects(snow))
  for(const s of times){
   const at=[...a.objects(s),xy(a.gate),xy(a.spawn)]
   for(const p of at)for(const [x,y,,h] of a.trees){
    assert.ok(!(p.y<y&&p.y>y-h-5&&Math.abs(p.x-x)<h*.46),a.name+' 树冠挡住了 '+JSON.stringify(p))
   }
  }
  for(const p of a.objects({}).filter(p=>p.npc)){
   const stops=new Set()
   for(const s of times){
    const all=a.objects(s)
    const here=all.find(q=>q.id===p.id)
    stops.add(here.x+','+here.y)
    assert.ok(all.every(q=>q===here||distance(q,here)>110))
    for(const dy of [0,16,18,24])assert.ok(a.pass(here.x,here.y+dy,5))
    const click={x:here.x,y:here.y+18}
    visit(a,xy(a.spawn),click)
    visit(a,click,xy(a.gate))
   }
   assert.equal(stops.size,4)
  }
 }
})

test('各章开路后可进出，晚间引导仍指向人物的新位置，自由档直接开放',()=>{
 for(const a of Object.values(districts)){
  const [from,stageIndex]=chapters[a.id]
  const near=lanes[from],atHome={area:from,room:''}
  const s={walk:atHome,stageIndex,mode:'life',minute:1080,home:{},journey:{},dialogue:{photo:'tree',seen:{}}}
  const to=()=>gates(s,near).find(g=>g.id===a.id)
  if(stageIndex){
   s.stageIndex--
   assert.equal(to().locked,true)
   assert.deepEqual(directions(s,from,a.id),[])
   s.stageIndex++
  }
  assert.equal(to().locked,false)
  assert.deepEqual(directions(s,from,a.id),[from,a.id])
  const returning=landing(s,near,a.id)
  visit(near,returning,to())
  s.walk={...landing(s,a,from),area:a.id,room:''}
  const back=gates(s,a)
  assert.equal(back.length,1)
  assert.equal(back[0].id,from)
  assert.equal(back[0].locked,false)
  visit(a,s.walk,back[0])
  for(let pending=nextEcho(s,a.id);pending;pending=nextEcho(s,a.id)){
   s.journey.goal=pending
   const goal=waypoint(s,[],a.objects(s))
   assert.ok(goal)
   assert.equal(goal.object.id,s.journey.goal.id)
   visit(a,s.walk,goal)
   s.dialogue.seen[goal.object.id]=true
  }
  s.walk=atHome;s.mode='free';s.stageIndex=0
  assert.equal(to().locked,false)
 }
})

for(const a of Object.values(districts)){
 test(a.name+' · 出生、返回、全部剧情点可双向步行，支持点地和引导线落脚偏移',()=>{
  const exit=xy(a.gate),spawn=xy(a.spawn)
  const stops=[spawn,exit,...a.objects({})]
  if(a.start)stops.push(xy(a.start))
  for(const p of stops){
   assert.ok(a.pass(p.x,p.y,5),a.id+' '+JSON.stringify(p))
   for(const q of stops)if(p!==q)visit(a,p,q)
   for(const offset of [16,18,24]){
    const click={x:p.x,y:p.y+offset}
    assert.ok(a.pass(click.x,click.y),a.id+' '+JSON.stringify(click))
    visit(a,spawn,click)
    visit(a,click,exit)
   }
  }
 })
 test(a.name+' · 边界、树干、房屋及家具不能穿过',()=>{
  for(const [x,y] of [[NaN,450],[Infinity,400],[-6,255],[0,500],[a.w,400],[290,0],[720,a.h]])assert.equal(a.pass(x,y),false)
  for(const [x,y] of a.trees)assert.equal(a.pass(x,y-12),false)
  for(const [,,x,y] of a.furniture)assert.equal(a.pass(x,y-10),false)
 })
}
test('衣料与芦苇要走桥，水上只允许走栈道和桥面',()=>{
 for(const [a,id] of [[districts.dye,'dye'],[districts.ferry,'reeds']]){
  const {bridge,x,r}=a.channel
  for(const y of [bridge-130,bridge+120])assert.equal(a.pass(x(y),y),false)
  assert.ok(a.pass(x(bridge),bridge))
  assert.equal(a.pass(x(bridge+44),bridge+44,5),false)
  const start=xy(a.spawn),end=a.objects({}).find(p=>p.id===id)
  assert.ok(start.x<x(bridge)-r&&end.x>x(bridge)+r)
  const steps=visit(a,start,end)
  assert.ok(steps.length>1)
 }
 const a=districts.ferry
 for(const x of [230,531,927,1362])assert.equal(a.pass(x,estuary(x)+36),false)
 for(let y=776;y<=965;y++)assert.ok(a.pass(420,y))
 assert.equal(a.pass(420,976),false)
})
test('邮路上方的密林和下方的山谷都不可作为捷径',()=>{
 for(let x=140;x<1480;x+=31){
  assert.equal(districts.post.pass(x,hill(x)-177),false)
  assert.equal(districts.post.pass(x,hill(x)+195),false)
 }
})

// 在 Node 里验证四季渲染调用、画布堆栈和所用图集。像素及遮挡另由浏览器实景检查。
test('五地四季绘制和两组返场变化均使用有效图集、有限坐标',()=>{
 const previous=globalThis.document,backup={...img}
 const tally={}
 let depth=0,changed=0
 const c=new Proxy({
  save(){depth++},restore(){assert.ok(--depth>=0)},createPattern(){return '#ddd'},
  drawImage(source,...args){
   assert.ok(source,JSON.stringify(args))
   assert.ok(args.every(Number.isFinite))
   if(source.id)tally[source.id]=(tally[source.id]||0)+1
  }
 },{get:(t,k)=>t[k]??(()=>{changed++})})
 try{
  for(const id of [...Object.keys(bookFrames),'materials','fields','stones'])img[id]={id,width:1536,height:1024}
  globalThis.document={createElement:()=>({getContext:()=>c})}
  for(const a of Object.values(districts))for(const season of '春夏秋冬'){
   const ground=a.ground(season)
   assert.equal(ground.width,a.w);assert.equal(ground.height,a.h)
   const variants=[
    [{},[]],
    [{route:'map',print:'driver',cloth:'blue',sound:'market',seat:'table',signboard:'address'},['明信片','竹篮','茶叶','桂花酥']],
    [{route:'steps',cloth:'yellow',sound:'reed',seat:'names',signboard:'chair'},['糯米糕','花束','鱼汤','木雕']]
   ]
   const counts=[]
   for(const [dialogue,gifts] of variants){
    const walk=xy(a.spawn)
    const state={walk,dialogue,village:gifts.map(gift=>({gift}))}
    const draw=[],labels=[]
    changed=0
    for(const key of Object.keys(tally))tally[key]=0
    a.draw(c,state,9,{season},(y,fn)=>draw.push([y,fn]),labels)
    for(const [,fn] of draw.sort(([y],[z])=>y-z))fn()
    assert.equal(depth,0)
    assert.equal(tally.districtPeople,a.objects(state).filter(p=>p.npc).length)
    assert.equal(tally.district,a.id==='school'?2:1)
    assert.ok(tally.districtProps>0)
    assert.ok(labels.every(([name,x,y])=>name&&Number.isFinite(x+y)))
    counts.push(changed+Object.values(tally).reduce((n,v)=>n+v,0))
   }
   assert.notEqual(counts[1],counts[0])
   assert.notEqual(counts[2],counts[0])
  }
 }finally{
  if(previous===undefined)delete globalThis.document
  else globalThis.document=previous
  for(const key of Object.keys(img))delete img[key]
  Object.assign(img,backup)
 }
})
