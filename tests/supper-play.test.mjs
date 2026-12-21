import test from 'node:test'
import assert from 'node:assert/strict'
import {supperMoves} from '../supper-play.mjs'
import {drawSupperStep,supperFurniture,supperCarried,storyItems} from '../supper-art.mjs'
import {bookFrames,img} from '../artwork.mjs'
import {firstSupper,supperMarkers} from '../homecoming.mjs'
import {threadMarkers} from '../thread.mjs'
import {pass,path,distance,lineClear,supperSink,seats} from '../terrain.mjs'

const cycle=(n,f)=>{for(let i=0;i<n;i++)f(i)}

test('下划单次只切一刀，横划、过短、抬起和离开时不误切',()=>{
 const g=supperMoves('cook')
 assert.equal(g.press(16,130),false)
 assert.equal(g.press(366,337),false)
 for(const [x,y] of [[364,158],[366,96],[641,218]]){
  assert.equal(g.press(366,128),true)
  g.release(x,y)
 }
 g.press(370,163);g.drop();g.release(370,288)
 assert.equal(g.state.cuts,0)
 for(const [i,x] of [465,370,275].entries()){
  assert.ok(g.press(x,136));assert.equal(g.press(420,198),false)
  g.act()
  assert.equal(g.state.cuts,i)
  g.move(x,192)
  assert.equal(g.state.cuts,i)
  g.move(x,232);g.move(x,266);g.release(x,290)
  assert.equal(g.state.cuts,i+1)
 }
 assert.equal(g.state.step,'mix')
 assert.equal(g.progress(),0)
})

for(const dir of [-1,1])test('拌菜沿碗转圈越过角度零点，方向 '+dir+'，装盘须拖到碟子才松手',()=>{
 const g=supperMoves('cook')
 cycle(3,g.act)
 assert.equal(g.press(0,0),false)
 g.press(380,198)
 g.move(231,198);g.move(516,198);g.release(380,202)
 assert.equal(g.state.mixed,0)
 for(let half=0;half<2;half++){
  g.press(half?244:516,198)
  cycle(12,i=>{
   const angle=dir*((1+i)*Math.PI/12+half*Math.PI)
   g.move(380+Math.cos(angle)*136,198+Math.sin(angle)*136)
  })
  g.release(half?516:244,198)
  if(!half)assert.ok(g.progress()>.45&&g.progress()<.6)
 }
 assert.equal(g.state.step,'plate')
 assert.equal(g.press(542,206),false)
 g.press(218,209);g.release(220,300)
 assert.equal(g.progress(),0)
 g.press(218,209);g.move(375,204)
 assert.ok(g.progress()>.4&&g.progress()<.55)
 g.drop();g.release(542,206)
 assert.equal(g.state.step,'plate')
 g.press(218,209);g.release(542,206)
 assert.equal(g.state.step,'done')
 assert.equal(g.progress(),1)
 assert.equal(g.press(218,209),false)
})

test('洗碗两只独立，按住不动、跨碗和输入中断都不能洗完整盆',()=>{
 const g=supperMoves('wash')
 assert.equal(g.press(0,0),false)
 g.press(519,202)
 cycle(12,()=>g.move(519,202))
 assert.equal(g.progress(),0)
 g.drop()
 g.press(241,202);g.release(519,202)
 assert.deepEqual(g.state.clean,[0,0])
 for(const x of [519,241]){
  g.press(x,202)
  for(const dx of [80,0,-80,0,80])g.move(x+dx,202)
  g.release(x,202)
  if(x===519){
   assert.deepEqual(g.state.clean,[0,1])
   assert.equal(g.press(x,202),false)
   assert.equal(g.progress(),.5)
  }
 }
 assert.equal(g.state.step,'done')
})

function frameLog(fn){
 const images={...img},calls=[]
 try{
  for(const id of Object.keys(bookFrames))img[id]={id}
  img.activities={id:'activities',width:1536,height:1024}
  const c=new Proxy({
   drawImage(image,x,y,w,h,...rest){
    assert.ok(rest.every(Number.isFinite))
    if(image.id==='activities')return
    const i=bookFrames[image.id].findIndex(b=>[x,y,w,h].every((n,j)=>n===b[j]))
    assert.notEqual(i,-1)
    calls.push(image.id+':'+i)
   },
   createRadialGradient(){return {addColorStop(){}}}
  },{get:(obj,key)=>obj[key]??(()=>{})})
  fn(c)
  return calls
 }finally{
  for(const id of Object.keys(img))delete img[id]
  Object.assign(img,images)
 }
}
test('辅助操作和手势共享步骤，切三下、拌三下、装一次，洗四下；每步取用有效画稿',()=>{
 for(const [kind,expected] of [['cook',['cut','cut','cut','mix','mix','mix','plate','done']],['wash',['wash','wash','wash','wash','done']]]){
  const g=supperMoves(kind)
  for(const step of expected){
   assert.equal(g.state.step,step)
   const frames=frameLog(c=>drawSupperStep(c,g.state,.4))
   assert.ok(frames.some(q=>q.startsWith('supperPrep:')))
   g.act()
  }
  assert.equal(g.state.step,'done')
 }
})
const game=()=>({mode:'life',generation:1,stageIndex:0,days:0,town:{chapters:{}},dialogue:{photo:'tree',seen:{}},
 walk:{room:'home',area:'home',x:355,y:423},home:{},supper:firstSupper()})

test('入屋点、白梨、饭桌、水池、灶台和票根在老宅内可双向走到，旧家具互动保留',()=>{
 const s=game()
 const places=new Map()
 for(const meal of ['waiting','carry','wash','alone','shared']){
  s.supper.meal=meal
  s.days=meal==='alone'?1:0
  for(const o of supperMarkers(s,'home','home'))places.set(o.id,o)
 }
 assert.deepEqual([...places.keys()].sort(),['chron:0','supper:bowl','supper:cook','supper:table','supper:talk','supper:ticket','supper:wash'])
 const points=[{x:355,y:423},{x:400,y:423},{x:213,y:323}]
 for(const {x,y} of places.values()){
  assert.ok(seats.home.some(([u,v])=>u===x&&v===y))
  points.push({x,y:y+20})
 }
 for(const origin of points){
  assert.ok(pass(origin.x,origin.y,'home'))
  for(const target of points){
   if(distance(origin,target)<.01)continue
   const steps=path(origin,target,'home')
   assert.ok(steps.length)
   assert.ok(distance(steps.at(-1),target)<1)
   let prev=origin
   for(const next of steps){assert.ok(lineClear(prev,next,'home'));prev=next}
  }
 }
 assert.ok(seats.home.includes(supperSink))
})

test('餐桌、椅子、碗和端的菜按饭约变化，旧档保持原有茶桌',()=>{
 const s=game()
 for(const [meal,tile] of [['waiting',0],['carry',0],['wash',1],['alone',2],['shared',null],['returned',null],['missed',null]]){
  s.supper.meal=meal
  const before=JSON.stringify(s)
  const calls=frameLog(c=>{
   assert.equal(supperFurniture(c,s,310,327,'rest',1),tile!==null)
   assert.equal(supperFurniture(c,s,282,202,undefined,1),true)
   supperCarried(c,s,s.walk,1)
   storyItems(c,s,{markers:supperMarkers(s,'home','home')},1,(_,fn)=>fn(),[],[])
  })
  if(tile!==null)assert.ok(calls.includes('supper:'+tile))
  assert.equal(calls.includes('supper:3'),tile!==null)
  assert.equal(calls.includes('supperPrep:2'),meal==='carry')
  assert.equal(calls.filter(q=>q==='threadProps:2').length,['wash','shared'].includes(meal)?2:0)
  assert.equal(JSON.stringify(s),before)
 }
 delete s.supper
 frameLog(c=>assert.equal(supperFurniture(c,s,310,327,'rest',1),false))
})

test('五章故事点和常驻物件只绘一次，五业六种实物各有画稿，保留原始标记',()=>{
 const s=game()
 s.walk.room=''
 s.thread={key:'li',stall:'closed',away:0,trial:'cover',dinner:'promise',due:0,bowl:'use',deliveryDay:0}
 s.stageIndex=4
 for(const [area,id,expected] of [['market','thread:watch','threadProps:0'],['dye','thread:shop','threadProps:1'],
  ['tea','thread:supper','supper:0'],['school','thread:use','threadProps:2'],['post','thread:parcel','threadProps:3']]){
  s.walk.area=area
  const markers=threadMarkers(s,area)
  assert.ok(markers.some(m=>m.id===id))
  const labels=[]
  const draw=frameLog(c=>storyItems(c,s,{markers},0,(_,fn)=>fn(),labels,[]))
  assert.equal(draw.filter(q=>q===expected).length,area==='school'?2:1)
  assert.deepEqual(labels,[])
 }
 s.walk.area='street'
 const kinds=['box','radio','basket','sign','cloth','vase']
 const objects=kinds.map((kind,i)=>({id:kind,kind,x:i*42,y:90,caption:kind==='sign'?'引路灯':kind}))
 const markers=objects.map(o=>({id:'trade:'+o.id,x:o.x,label:o.caption}))
 const before=JSON.stringify(markers),labels=[]
 const draws=frameLog(c=>storyItems(c,s,{markers},0,(_,fn)=>fn(),labels,objects))
 assert.deepEqual(draws,kinds.map((q,i)=>'tradeProps:'+i))
 assert.deepEqual(labels,[])
 assert.equal(JSON.stringify(markers),before)
})
