import {mealTile as dishTile} from './shop-catalog.mjs'
import {arcObjects} from './trade-arcs.mjs'
import {supperFurniture,supperCarried,storyItems,storyHeight} from './supper-art.mjs'
import {additions} from './town.mjs'
import {plot,seats,furnitureSize} from './terrain.mjs'
import {luggage,streetLife,lantern} from './lane-art.mjs'
import {drawPerson} from './hero.mjs'
import {outdoors,drawCat} from './ambience.mjs'
import {img,drawTool,drawCrop,sprite,seasonTrees,seasonHouses} from './artwork.mjs'
export {img,url,loadAtlas} from './artwork.mjs'
export {ground} from './landscape.mjs'
import {plotState} from './gardening.mjs'
const rectangle=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
const oval=(c,x,y,w,h,color)=>{
 c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fillStyle=color;c.fill()
}
const line=(c,pts,color,l=1)=>{
 c.beginPath();c.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)c.lineTo(...pts[i])
 c.strokeStyle=color;c.lineWidth=l;c.stroke()
}
export function panel(c,x,y,w,h,r,fill,stroke){
 c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill()
 if(stroke){c.lineWidth=1.4;c.strokeStyle=stroke;c.stroke()}
}
function furniture(c,x,y,i){
 const [w,h]=furnitureSize[i]
 oval(c,x,y-6,w*.42,9,'#4d30233d')
 if(i===9)sprite(c,'details',7,x,y+4,w+9,h)
 else sprite(c,'furniture',i,x,y+4,w,h)
}
function crop(c,index,x,y,w){
 sprite(c,'crops',index,x,y+w*.48,w,w*.91)
}
// 每畦轮廓略有差异，保留原先的交互中心。干地是浅土，翻土后显出垄沟。
function bed(c,s,i,active){
 const [x,y]=plot(i),{state:t,name}=plotState(s,i)
 const raw=t==='raw'
 c.save();c.translate(x,y)
 c.beginPath()
 for(let j=0;j<42;j++){
   const a=j*Math.PI/21,b=Math.sin(j*8.25+i*31)
   const coord=d=>Math.sign(d)*Math.pow(Math.abs(d),.36)
   c.lineTo((25.8+b*1.5)*coord(Math.cos(a)),(23.1+b)*coord(Math.sin(a)))
 }
 c.closePath()
 c.save();c.clip()
 const k=1254/2 // fields 和 materials 共用原图的四分格
 drawCrop(c,'fields',k+14+i%4*94,k+22+Math.floor(i/4)*134,153,131,-29,-26,58,52)
 if(raw){
   c.globalAlpha=.47
   drawCrop(c,'materials',k+17+i%4*121,23+i*29,115,101,-29,-26,58,52)
   c.globalAlpha=1
   for(let j=0;j<7;j++){
     const off=i*7+j
     oval(c,18*Math.sin(off*6.94),15*Math.cos(off*3.55),1+j%3,1.1,j%2?'#9f7053':'#e9c591')
   }
 }else if(t==='wet'){
   rectangle(c,-28,-25,56,50,'#33292da1')
   for(let k=0;k<3;k++)oval(c,9*Math.sin(k*2),k*12-11,8,1,'#b6dada85')
 }
 c.restore()
 c.lineWidth=active?2.6:1.4
 c.strokeStyle=active?'#fff8c4':'#a0794882';c.stroke()
 if(t==='ready'||t==='sown'||t==='wet'){
   oval(c,0,8,19,6,'#432d2570')
   if(t==='ready')crop(c,['时蔬','野花','山果','莲藕','山菇','茶叶'].indexOf(name),0,-6,47)
   else crop(c,6,0,-4,t==='wet'?32:23)
 }
 c.restore()
}
export function label(c,text,x,y,active=false,scale=1){
 c.save();c.translate(Math.round(x),Math.round(y));c.scale(scale,scale)
 c.textAlign='center';c.font='bold 14px "KaiTi","STKaiti","Microsoft YaHei",sans-serif'
 const w=c.measureText(text).width+22
 c.shadowColor='#43291440';c.shadowBlur=4;c.shadowOffsetY=2
 panel(c,-w/2,-24,w,24,9,active?'#476451':'#fffae7f7',active?'#ffedc5':'#b79c74')
 c.shadowColor='transparent';c.fillStyle=active?'#fff8de':'#494130'
 c.fillText(text,0,-7)
 c.restore()
}

function customer(c,s,stage,time,add,labels){
 const placed=stage.paid,elapsed=placed?time-placed.at:Infinity
 const live=stage.shop.food
 for(const seat of live.tables||[]){
  const x=seat.table===2?475:162,y=seat.table===2?316:331
  if(seat.ready)continue
  if(!seat.canClear)add(y,()=>seat.person==='yan'?drawPerson(c,x,y,'down',-1,3,32,'',time):sprite(c,'districtPeople',seat.table===1?1:6,x,y,59,91))
  add(y+36,()=>seat.canClear?oval(c,x,y+12,16,6,'#efe7ce'):sprite(c,'meals',dishTile(seat.label),x,y+21,48,39))
  labels.push([seat.canClear?'可清台':seat.guest,x,y-92,false,.87])
 }
 const guest=s.home.service||stage.waiting||(placed?.box?placed:null)
 if(!guest||elapsed>6&&guest===placed)return
 const box=guest===placed&&placed.box
 const walking=guest===placed&&elapsed>(box?.54:3.8)
 const ratio=walking?Math.min(1,(elapsed-(box?.54:3.8))/(box?1.35:2.15)):0
 if(ratio>=1||stage.still&&guest===placed)return
 const right=(guest.table||live.table)===2,x=box?552-ratio*155:right?475:162,y=box?410+ratio*88:right?316:331
 add(y,()=>{
  if(guest.person==='yan'||!guest.fresh&&!guest.guest)drawPerson(c,x,y,'down',walking?elapsed*10:-1,guest.person==='yan'?3:5,guest.person==='yan'?32:64,'',stage.still?0:time)
  else sprite(c,'districtPeople',[1,3,6][s.days%3],x,y,59,91)
  if(box)panel(c,x+5,y-39,23,16,3,'#e9e4cf','#3b737e')
 })
 if(guest===placed&&!box){
  add(366,()=>sprite(c,'meals',dishTile(placed.label),154,349,48,39))
 }else if(!s.home.service&&!walking)labels.push([guest.guest||'客人',x,y-90])
}
function light(c,x,y,r,a){
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,'rgba(255,194,73,'+a+')');g.addColorStop(1,'#ffc05200')
 rectangle(c,x-r,y-r,r*2,r*2,g)
}
export function drawWorld(c,s,npcs,cam,base,time,d,stage){
 const {area,shop}=stage,buildings=area.buildings||[]
 const {x:x0,y:y0,w,h,zoom}=cam,p=s.walk,room=p.room
 const visible=(x,y)=>x>x0-220&&x<x0+w+220&&y>y0-120&&y<y0+h+350
 c.save();c.scale(zoom,zoom);c.translate(-x0,-y0)
 if(room||x0<0||y0<0){
   const falloff=c.createRadialGradient(395,265,200,395,265,832)
   falloff.addColorStop(0,'#756045');falloff.addColorStop(1,'#302e2b')
   rectangle(c,x0,y0,w,h,falloff)
   c.shadowColor='#211511c4';c.shadowBlur=29;c.shadowOffsetY=8
 }
 c.drawImage(base,0,0);c.shadowColor='transparent';c.shadowBlur=0;c.shadowOffsetY=0
 let entities=[],labels=[]
 const add=(z,fn)=>entities.push({z,fn})
 const clock=stage.still?0:time
 storyItems(c,s,stage,clock,add,labels,arcObjects(s,p.area,room))
 if(!room&&!area.draw&&!stage.still)outdoors(c,s,d,time,cam,'ground',area)
  if(stage.target?.plan?.length){
   const pts=[[p.x,p.y],...stage.target.plan.map(v=>[v.x,v.y])]
   c.save();c.lineCap='round';c.setLineDash([2,16]);c.lineDashOffset=stage.still?0:-time*16
   line(c,pts,'#685329b0',7);line(c,pts,'#fff6b3',4);c.restore()
  }
 if(!room){
  if(area.draw)area.draw(c,s,stage.still?0:time,d,add,labels,visible)
  else streetLife(c,area,s,stage.still?0:time,add,labels,shop)
  const trees=seasonTrees(d.season),houses=seasonHouses(d.season)
  for(const t of area.draw?[]:area.trees)if(visible(t.x,t.y))add(t.y,()=>{
   const behind=a=>a.y<t.y&&a.y>t.y-t.h+13&&Math.abs(a.x-t.x)<t.h*.42
   const coversMarker=stage.markers.some(o=>o.type==='story'&&behind(o))
   c.globalAlpha=(behind(p)||coversMarker) ? .13 : npcs.some(behind) ? .33 : 1
   const size=area.id==='home'&&t.x===357&&t.y===642?[119,169,212,254,282][s.stageIndex]:t.h
   sprite(c,trees,t.tile,t.x,t.y,size*1.03,size)
   c.globalAlpha=1
  })
  for(const b of buildings)if(visible(b.x,b.y)) {
   const {x,y,w:width,h:height,tile,id}=b
   add(y-2,()=>{
    if(p.y<y-4&&p.y>y-height-6&&Math.abs(p.x-x)<width*.49)c.globalAlpha=.42
    sprite(c,b.art||houses,tile,x,y+4,tile===0?width*1.09:width,height);c.globalAlpha=1
   })
   labels.push([b.name,x,y-height*.75+4,false,.93])
  }
  for(const [x,y,i] of area.props||[]){
   if(i===9&&p.ride||i===10&&s.town?.pets?.type==='cat')continue
   if(visible(x,y))add(y,()=>i===10?drawCat(c,x,y,stage.still?0:time,p,s.home.cat===s.days):furniture(c,x,y,i))
  }
  for(const o of stage.markers){
   const {x,y}=o
   if(o.type==='gate'){
    if(!o.locked)add(y-10,()=>sprite(c,'banks',6,x,y-9,76,59))
    else add(y-10,()=>sprite(c,'banks',1,x,y,98,39))
    if(stage.target?.object!==o)labels.push([o.locked?o.short:o.sign,x,y-(o.locked?41:63),false,.96])
   }else{
    if(o.id==='paper')add(602,()=>{
     c.save();c.translate(330,600);c.scale(.72,.72);drawPerson(c,0,0,'down',-1,1,12,'',time);c.restore()
    })
    if(o.id.startsWith('chron:')||o.id.startsWith('fleck:')||o.id.startsWith('life:')){
     add(y-1,()=>{
      oval(c,x,y,15,5,'#42321d44')
      if(o.id==='chron:0'&&s.supper)sprite(c,'supper',5,x,y,46,38)
      else if(o.id.startsWith('life:'))sprite(c,'details',0,x,y,46,40)
      else if(img.hobbies)sprite(c,'hobbies',o.id.startsWith('chron:')?6:7,x,y,39,34)
      else sprite(c,'details',3,x,y,32,26)
     })
    }
    const h=o.npc?111:storyHeight(o,area.id)
    if(stage.target?.object!==o)star(c,x,y-h+Math.sin(time*2)*3,6)
    if(o.caption&&stage.target?.object!==o)labels.push([o.caption,x,y-h-11,false,.9])
   }
  }
  if(area.id==='home')for(let i=0;i<12;i++)bed(c,s,i,stage.near?.index===i&&stage.near.type==='plot')
  for(const a of stage.pickups)if(visible(a.x,a.y)){
   const {y,kind}=a
   const x=a.x
   oval(c,x,y,14,5,'#4d432540')
   const i={'竹材':0,'河石':1,'山菇':2,'野花':3}[kind]
   sprite(c,'details',i,x,y+3,36,i===1?20:30)
   star(c,x,y-33,3+2*Math.cos(time*3+x))
  }
  }
  for(const a of npcs)if(visible(a.x,a.y)){
    add(a.y,()=>drawPerson(c,a.x,a.y,a.dir,a.phase,a.index,a.age,'',stage.still?0:time))
    if(stage.target?.object!==a)labels.push([a.name,a.x,a.y-88,false,.92])
    if(stage.greet?.id===a.id)labels.push([stage.greet.line,a.x,a.y-118,true,.96])
  }
 if(room){
  for(const [x,y,i,type] of seats[room])if(!additions[type])add(y,()=>supperFurniture(c,s,x,y,type,clock)||drawTool(c,room,x,y,type)||furniture(c,x,y,i))
  const homeMarkers=room==='home'?stage.markers:[]
  for(const o of homeMarkers){
   if(stage.target?.object===o||stage.near===o)continue
   const h=o.id==='supper:wash'?102:o.id==='supper:cook'?108:96
   labels.push([o.caption||o.label,o.x,o.y-h-7,false,.9])
   if(!stage.photograph)star(c,o.x+33,o.y-h+17+Math.sin(clock*2)*3,5)
  }
  const radio=stage.radio
  if(radio){
   const {x,y}=radio
   add(y,()=>{
    panel(c,x-23,y-29,46,28,4,'#915f44','#573f32')
    panel(c,x-19,y-26,25,21,2,'#e2bb80')
    for(let n=0;n<5;n++)line(c,[[x-16+n*4,y-24],[x-16+n*4,y-6]],'#a88351')
    oval(c,x+14,y-18,5,5,'#563729')
   })
   labels.push(['收音机',x,y-38])
  }
  if(room==='home')for(const {x,y,i} of s.home.deco||[])add(y,()=>furniture(c,x,y,i))
  if(room==='tea'&&shop.inn.occupied){
   add(237,()=>{
    luggage(c,72,228)
    lantern(c,231,149)
   })
   if(shop.inn.layout)add(366,()=>sprite(c,'details',5,229,343,31,33))
   labels.push([shop.inn.label,132,154])
  }
  if(room==='workshop'){
   if(shop.craft.scraps)add(234,()=>sprite(c,'details',0,188,182,46,31))
   if(shop.craft.display)labels.push([shop.craft.display,616,159])
  }
  if(room==='street'){
   const ch=s.dialogue.shop
   if(ch?.mu){
    const [x,y]=ch.mu.choice==='foot'?[640,397]:[452,488]
    add(y,()=>panel(c,x,y,19,6,2,'#976339','#724326'))
   }
   if(ch?.song)add(403,()=>sprite(c,'meals',0,ch.song.choice==='door'?484:650,378,36,31))
   const guest=shop.food
   customer(c,s,stage,time,add,labels)
   if(guest.broth)add(219,()=>sprite(c,'meals',7,169,188,41,39))
   if(guest.box)add(392,()=>{panel(c,606,341,59,26,4,'#9b603f','#503421');panel(c,609,337,53,9,3,'#f1bb76')})
   if(s.home.service){
    const dirty=s.home.service.step==='tidy'
    const right=s.home.service.table===2
    labels.push([dirty?'清台收款':'上菜',right?475:161,right?227:242,true])
    if(dirty)add(366,()=>{oval(c,right?475:156,right?322:337,16,6,'#fff1d2');oval(c,right?475:156,right?322:337,11,4,'#cdc5ab')})
   }
  }
  for(const [x,y,i,type,what] of seats[room])if(type&&Math.hypot(x-p.x,y-p.y)>92){
    if(homeMarkers.some(o=>o.x===x&&o.y===y))continue
    if(type==='inn'&&shop.inn.occupied)continue
    if(type==='hall'||type==='hall2'){
     const n=type==='hall'?1:2
     if(shop.food.tables?.some(t=>!t.ready&&t.table===n)||(s.home.service?.table||shop.food.table||1)===n&&(s.home.service||stage.waiting))continue
    }
    if(additions[type]){
     labels.push([additions[type][0]+(s.town.works[type]?'':' · 修缮'),x,y-44,false,.83]);continue
    }
    if(stage.target?.object?.type===type)continue
    labels.push([what.split(' · ')[0],x,type==='hall'?242:y-furnitureSize[i][1]*.85+2,false,.9])
  }
 }
 if(stage.target){
  const t=stage.target,o=t.object
  const lift=o?.npc||o?.type==='npc'?96:o?.type==='exit'?14:o?.type==='story'&&room?115:
   o?.type==='story'?Math.max(72,storyHeight(o,area.id)+16):72
  labels.push([o?.sign||t.short||t.label,o?.x??t.x,(o?.y??t.y)-lift,true,1])
 }
 if(stage.dest){
  const {x,y}=stage.dest
  c.strokeStyle='#fffcbe';c.lineWidth=2;c.beginPath();c.ellipse(x,y,11,5,0,0,Math.PI*2);c.stroke()
 }
 if(!room&&s.town?.pets&&img.hobbies){
  const companion=s.town.pets
  const pet=companion.follow?stage.pet:area.id==='home'?{x:495,y:805}:null
  if(pet)add(pet.y,()=>{
   c.save();c.translate(pet.x,pet.y)
   if(pet.dir==='left')c.scale(-1,1)
   const bounce=stage.phase<0||stage.still?0:Math.abs(Math.sin(time*12))*3
   oval(c,0,0,18,5,'#53442644')
   sprite(c,'hobbies',companion.type==='cat'?5:4,0,-bounce,43,41)
   c.restore()
  })
 }
 add(p.y,()=>{
  const tray=s.home.service?.step==='carry'
  const dinner=room==='home'&&s.supper?.meal==='carry'
  drawPerson(c,p.x,p.y,p.dir,stage.phase,-1,d.age,stage.action,stage.still?0:time,p.ride,stage.burst?time-stage.burst.start:0,tray||dinner)
  if(!s.dialogue.photo&&!room)luggage(c,p.x+(p.dir==='right'?-28:28),p.y+1)
  if(tray)sprite(c,'meals',dishTile(s.home.service.label),p.x+(p.dir==='left'?-21:21),p.y-33,39,32)
  if(s.supper)supperCarried(c,s,p,clock)
 })
 entities.sort((a,b)=>a.z-b.z).forEach(e=>e.fn())
 // 晴天给朝阳一侧加一层薄暖光。傍晚淡出，保留夜灯和雨雪的独立色温。
 if(!room&&d.weather==='晴'&&s.minute<1110){
   const sun=c.createLinearGradient(x0,y0,x0+w*.86,y0+h*.51)
   sun.addColorStop(0,'#fff1ce29');sun.addColorStop(.68,'#ffe7b709');sun.addColorStop(1,'#fff7da00')
   c.globalAlpha=Math.min(1,(1110-s.minute)/120)
   rectangle(c,x0,y0,w,h,sun);c.globalAlpha=1
 }
 const dark=Math.max(0,Math.min(1,(s.minute-1020)/170))
 if(dark||d.weather==='雨'||d.weather==='阴'){
  rectangle(c,x0,y0,w,h,'rgba(25,34,73,'+((room?.32:.60)*dark+(room?0:d.weather==='雨'?.18:d.weather==='阴'?.08:0))+')')
  if(dark){
   c.globalCompositeOperation='screen'
   if(room){light(c,400,196,320,.45);light(c,125,130,180,.5)}
   else for(const {x,y,id} of buildings)if(visible(x,y)){
     light(c,x,y-38,142,dark*.42)
     if(id==='home'){
       for(const side of [-1,1]){
         const cx=x+side*100
         light(c,cx,y-100,65,dark*.4)
         for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)
           rectangle(c,cx+i*11-4,y-111+j*12,8,10,'rgba(255,187,76,'+dark*.41+')')
       }
     }
   }
   light(c,p.x,p.y-33,135,.19*dark);c.globalCompositeOperation='source-over'
  }
 }
 if(!room&&!area.draw&&!stage.still)outdoors(c,s,d,time,cam,'air',area)
 if(stage.photograph){c.restore();return}
 const boxes=[]
 for(const args of labels.sort((a,b)=>Number(!!b[3])-Number(!!a[3]))){
  const [text,x,y]=args
  if(Math.abs(x-p.x)<(text.length*7+39)&&y>p.y-85&&y<p.y+26)args[2]=p.y-92
  if(y<y0+22||y>y0+h-15||x<x0+12||x>x0+w-12)continue
  const half=(text.length*7+14)*(args[4]||1)
  args[1]=Math.max(x0+half+4,Math.min(x0+w-half-4,x))
  for(let k=0;k<3&&boxes.some(([u,v,r])=>Math.abs(args[1]-u)<half+r&&Math.abs(args[2]-v)<27);k++)args[2]-=28
  if(args[2]<y0+27)continue
  boxes.push([args[1],args[2],half])
  label(c,...args)
 }
 if(stage.near)star(c,stage.near.x+(Math.abs(p.x-stage.near.x)<20&&Math.abs(p.y-stage.near.y)<48?27:0),stage.near.y-(stage.near.type==='npc'||stage.near.npc?119:37)+3*Math.sin(time*3),7)
 if(stage.burst&&time-stage.burst.start<.72){
  const {start,x,y}=stage.burst,k=(time-start)/.72
  c.globalAlpha=1-k
  for(let i=0;i<8;i++)star(c,x+Math.cos(i*7)*k*52,y-Math.sin(k*3)*48+Math.sin(i*7)*k*30,4)
  c.globalAlpha=1
 }
 c.restore()
}
function star(c,x,y,r){
 c.beginPath()
 for(let i=0;i<8;i++){
  let a=Math.PI/4*i,l=i%2?r*.33:r
  c.lineTo(x+l*Math.cos(a),y+l*Math.sin(a)*1.35)
 }
 c.closePath();c.fillStyle='#ffffbf';c.fill();c.strokeStyle='#d69134';c.lineWidth=.8;c.stroke()
}
export function atmosphere(c,w,h,t,season,weather,night){
 const rain=weather==='雨',snow=weather==='雪',fall=season==='秋'
 const amount=rain?190:snow?115:33
 for(let i=0;i<amount;i++){
  const x=((i*311.47+t*(rain?-100:19+i%4)+35*Math.sin(t+i))%(w+100)+w+100)%(w+100)-50
  const y=(i*273.15+t*(rain?525:snow?41:18+i%7))%(h+20)-10
  if(rain)line(c,[[x,y],[x-3,y+14]],'#e0f2ff8c',1.5)
  else if(night&&!snow)light(c,x,y,6,.45+.22*Math.sin(i+t*2))
  else if(snow)oval(c,x,y,2,2,'#ffffffe0')
  else{
   c.save();c.translate(x,y);c.rotate(t+i);oval(c,0,0,3+i%3,1.8,fall?'#e1793ebb':season==='春'?'#ffdfeddb':'#f7eea9cc');c.restore()
  }
 }
}
