import {charts,estuary,hill,stops} from './districts-layout.mjs'
import {districtGround} from './districts-ground.mjs'
import {localLife} from './districts-life.mjs'
import {sprite,seasonTrees} from './artwork.mjs'
import {rng} from './terrain.mjs'
import {date} from './engine.mjs'

// 区域外围和水岸只认一套边界。木桥可以两头走，栈桥只从岸边进入。
function land(id,a,x,y,pad){
 if(x<79+pad||x>a.w-80-pad||y<137+pad||y>a.h-63-pad)return false
 if(id==='post'&&(y>hill(x)+194-pad||y<hill(x)-176+pad))return false
 if(a.channel&&Math.abs(x-a.channel.x(y))<=a.channel.r+6+pad&&Math.abs(y-a.channel.bridge)>46-pad)return false
 if(a.dock&&y>estuary(x)-11-pad){
  const [l,r,t,b]=a.dock
  return x>=l+pad&&x<=r-pad&&y>=t&&y<=b-pad
 }
 return true
}

// 树干和桌腿挡住脚下，树冠在角色经过时让开。出口朝下留出点击走近的位置。
function scenery(id,a){
 const random=rng(a.seed)
 const trees=a.trees.slice()
 for(let i=0;i<750;i++){
  const x=Math.round(random()*a.w),y=Math.round(random()*a.h)
  if(x>121&&x<a.w-104&&y>175&&y<a.h-53&&!(id==='post'&&y<hill(x)-152))continue
  if(id==='ferry'&&y>estuary(x)-45||id==='post'&&y>hill(x)+147)continue
  if(a.channel&&Math.abs(x-a.channel.x(y))<a.channel.r+28)continue
  if(trees.some(([u,v])=>Math.hypot(x-u,y-v)<82))continue
  if(a.furniture.some(([,,u,v,w,h])=>Math.abs(x-u)<w/2+34&&y<v+80&&y>v-h*.72))continue
  if([a.spawn,a.gate,a.start].some(p=>p&&Math.hypot(x-p[0],y-p[1])<(y>p[1]?257:164)))continue
  if(a.points.some(p=>Math.hypot(x-p.x,y-p.y)<160))continue
  const kind=id==='post'?[3,4,4,0,1]:[0,1,2,3,4]
  trees.push([x,y,kind[i%kind.length],138+Math.floor(random()*91)])
 }
 return trees
}

function prepare(id,layout){
 const trees=scenery(id,layout)
 const a={...layout,id,trees,hub:layout.spawn}
 const schedules=[a.points,...[0,1,2].map(i=>a.points.map(p=>{
  if(p.person==null)return p
  const [x,y]=stops[p.person][i]
  return {...p,x,y}
 }))]
 const schedule=(s,weather)=>schedules[weather==='雨'||weather==='雪'?3:s?.minute>=960?2:s?.minute>=660?1:0]
 const walls=trees.map(([x,y])=>[x-19,y-25,x+19,y+2])
 for(const [set,n,x,y,w,h] of a.furniture){
  const size=set==='district'?[.43,.61]:set==='banks'&&n===1?[.48,.32]:
   set==='districtProps'&&n===0?[.47,.61]:[.41,.42]
  walls.push([x-w*size[0],y-h*size[1]-4,x+w*size[0],y-3])
 }
 // 按列分桶，长距离点地寻路时不用对每棵树重复检测。
 const columns=Array.from({length:Math.ceil(a.w/96)},(_,k)=>walls.filter(([l,,r])=>r>k*96-24&&l<(k+1)*96+24))
 a.pass=(x,y,pad=0)=>{
  if(!Number.isFinite(x+y)||!land(id,a,x,y,pad))return false
  const candidates=pad>24?walls:columns[Math.floor(x/96)]
  for(const [l,t,r,b] of candidates)if(x>=l-pad&&y>=t-pad&&x<=r+pad&&y<=b+pad)return false
  return true
 }
 a.objects=s=>schedule(s,s?.days>0?date(s).weather:'晴').map(({x,y,id,label,person})=>({
  x,y,type:'story',id,label,caption:label,npc:person!=null
 }))
 a.ground=season=>districtGround(a,season)
 a.draw=(c,s,time,d,add,labels,visible=()=>true)=>{
  const p=s.walk
  const points=schedule(s,d.weather)
  for(const [x,y,tile,h] of trees){
   if(!visible(x,y))continue
   add(y,()=>{
    const behind=q=>q.y<y&&q.y>y-h-5&&Math.abs(q.x-x)<h*.46
    c.save()
    if(behind(p))c.globalAlpha=.13
    else if(points.some(behind))c.globalAlpha=.37
    sprite(c,seasonTrees(d.season),tile,x,y,h*1.03,h)
    c.restore()
   })
  }
  for(const [key,tile,x,y,w,h] of a.furniture){
   if(!visible(x,y))continue
   add(y-2,()=>{
    c.save()
    if(p.y<y-3&&p.y>y-h-8&&Math.abs(p.x-x)<w*.48)c.globalAlpha=.35
    sprite(c,key,tile,x,y,w,h)
    c.restore()
   })
  }
  localLife(a,c,s,time,d,add,labels,points)
 }
 return a
}

export const districts=Object.fromEntries(Object.entries(charts).map(([id,a])=>[id,prepare(id,a)]))
