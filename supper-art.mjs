import {img,sprite} from './artwork.mjs'
import {supperSink} from './terrain.mjs'
import {threadObjects,threadView} from './thread.mjs'
import {luggage,lantern} from './lane-art.mjs'

const {PI,sin,cos}=Math
const dot=(c,x,y,w,h,color,a=0)=>{
 c.beginPath();c.ellipse(x,y,w,h,a,0,PI*2);c.fillStyle=color;c.fill()
}
function local(c,x,y,rotation,fn){
 c.save();c.translate(x,y);c.rotate(rotation);fn();c.restore()
}
function shadow(c,x,y,w,h){dot(c,x+5,y+4,w,h,'#55341645')}
function arrow(c,x,y,angle=0){
 local(c,x,y,angle,()=>{
  c.lineJoin='round';c.lineCap='round';c.setLineDash([])
  c.beginPath();c.moveTo(-16,-14);c.lineTo(0,0);c.lineTo(-16,14)
  c.lineWidth=13;c.strokeStyle='#64402597';c.stroke()
  c.lineWidth=7;c.strokeStyle='#fffbea';c.stroke()
 })
}
function pathHint(c,draw){
 c.save();c.lineCap='round';c.setLineDash([9,12]);c.beginPath();draw()
 c.lineWidth=10;c.strokeStyle='#503e28a1';c.stroke()
 c.lineWidth=5;c.strokeStyle='#fff6cc';c.stroke()
 c.restore()
}
function board(c,s,t){
 shadow(c,380,226,265,133)
 sprite(c,'kitchen',0,380,362,574,294)
 const marks=[465,370,275]
 // 同一根黄瓜按三条刀线分开。已切好的部分换成薄片，保持左侧断面不动。
 const cutX=marks[s.cuts]
 c.save();c.beginPath();c.rect(140,99,(s.cuts?marks[s.cuts-1]:613)-140,186);c.clip()
 sprite(c,'supperPrep',0,381,257,390,89);c.restore()
 for(let i=0;i<s.cuts;i++){
  const x=marks[i]+47
  for(let j=0;j<3;j++){
   const y=244+21*j+sin(i+j)*8
   shadow(c,x+j*10,y-11,39,11)
   local(c,x+j*10,y,-.45+i*.24,()=>sprite(c,'supperPrep',1,0,0,74,55))
  }
 }
 for(let j=s.cuts;j<marks.length;j++){
  const x=marks[j]
  if(j===s.cuts){
   const progress=s.slide
   local(c,x+36,105+145*progress+sin(t*3)*4,-PI*.5,()=>{
    c.globalAlpha=.2;sprite(c,'kitchen',4,-6,6,197,63)
    c.globalAlpha=1;sprite(c,'kitchen',4,0,0,197,63)
   })
   pathHint(c,()=>{c.moveTo(x,136);c.lineTo(x,295)})
   arrow(c,x,297+sin(t*3)*4,PI*.5)
  }else{
   c.save();c.lineWidth=3;c.strokeStyle='#fff8e9c7';c.setLineDash([8,7]);c.beginPath();c.moveTo(x,151);c.lineTo(x,269);c.stroke();c.restore()
  }
 }
}
function tossed(c,x,y,r,mixed){
 const theta=mixed*PI*1.72
 shadow(c,x,y+6,r,r*.89)
 sprite(c,'kitchen',2,x,y+r*.93,r*2,r*1.86)
 dot(c,x,y,r*.68,r*.64,'#ab652454')
 for(let n=0;n<15;n++){
  const a=n*2.4+theta*(1-n*.018)
  const k=(.12+Math.sqrt(n/15)*.48)*r
  const u=x+cos(a)*k,v=y+sin(a)*k*.89
  local(c,u,v,a,()=>{
   sprite(c,'supperPrep',1,0,r*.155,r*.42,r*.31)
   if(n%2)dot(c,r*.08,r*.11,3,.091*r,'#c9432b',.65)
   if(n%3)dot(c,r*.1,-r*.04,4.4,2.2,'#f8e6b6',-.35)
  })
 }
}
function mix(c,s,t){
 const x=380,y=198,r=180
 tossed(c,x,y,r,s.mixed)
 sprite(c,'supperPrep',5,148,320,102,101)
 const a=s.drag?Math.atan2(s.drag.y-y,s.drag.x-x):s.mixed*PI*2-.56
 const u=x+cos(a)*96,v=y+sin(a)*85
 local(c,u,v,-.51,()=>sprite(c,'kitchen',5,83,22,225,59))
 const b=-1.4+s.mixed*PI*2
 pathHint(c,()=>c.ellipse(x,y,149,139,0,b,b+5))
 arrow(c,x+cos(b+5)*149,y+sin(b+5)*139,b+5+PI*.5)
 if(!s.drag)dot(c,x+cos(b)*149,y+sin(b)*139,11+2*sin(t*4),11+2*sin(t*4),'#fff7d7')
}
function plate(c,s,t){
 shadow(c,542,216,155,142)
 sprite(c,'kitchen',2,542,352,311,286)
 const phase=s.slide
 const x=218+324*phase,y=209-sin(phase*PI)*43
 tossed(c,x,y,141,1)
 if(phase<.65){
  pathHint(c,()=>{c.moveTo(326,209);c.lineTo(452,209)})
  arrow(c,453+sin(t*4)*5,209)
 }
}
function sparkle(c,x,y,r){
 c.beginPath()
 for(let i=0;i<8;i++){
  const a=i*PI/4,k=i%2?r*.27:r
  c.lineTo(x+k*cos(a),y+k*sin(a))
 }
 c.closePath();c.fillStyle='#fffbe8';c.fill();c.strokeStyle='#e9bc61';c.lineWidth=2;c.stroke()
}
function basin(c,s,t){
 sprite(c,'supperPrep',3,380,399,678,396)
 for(let i=0;i<2;i++){
  const x=i?519:241,y=202,amount=s.clean[i]
  shadow(c,x,y+9,112,92)
  sprite(c,'kitchen',2,x,y+103,231,208)
  for(let j=0;j<25;j++){
   const a=j*2.4+i*1.9,d=12+Math.sqrt(j/25)*58
   if(j>=Math.floor(amount*25)){
    dot(c,x+cos(a)*d,y+sin(a)*d*.9,9+j%6,6+j%4,'#b47b396e',a)
    if(j%3===1)dot(c,x+cos(a)*d,y+sin(a)*d*.9,5,3,'#7f9449',a)
   }
  }
  if(amount===1){
   sparkle(c,x-47,y-57,16+sin(t*4)*2)
   sparkle(c,x+52,y+38,11+cos(t*3)*2)
  }else if(!s.drag){
   pathHint(c,()=>{c.moveTo(x-59,y+29);c.lineTo(x+52,y-27)})
   arrow(c,x+56,y-30,-.49)
  }
  if(amount>0&&amount<1)for(let n=0;n<18;n++){
   const a=n*2.4+i,r=15+Math.sqrt(n)*17,k=4+n%6
   const u=x+cos(a)*r,v=y+sin(a)*r
   dot(c,u,v,k,k,'#eefafa90');dot(c,u-1,v-2,k*.5,k*.33,'#ffffffd6')
  }
 }
 if(s.drag)sprite(c,'supperPrep',4,s.drag.x,s.drag.y+46,116,106)
 else if(s.step!=='done')sprite(c,'supperPrep',4,377,353,102,96)
}
export function drawSupperStep(c,s,t){
 const a=img.activities,h=a.height/2
 c.drawImage(a,0,h+3,a.width,h-6,0,0,760,400)
 if(s.kind==='wash')basin(c,s,t)
 else if(s.step==='cut')board(c,s,t)
 else if(s.step==='mix')mix(c,s,t)
 else if(s.step==='plate')plate(c,s,t)
 else{
  shadow(c,380,212,173,163)
  sprite(c,'supperPrep',2,380,375,350,345)
  sparkle(c,544,108,19);sparkle(c,207,243,13)
 }
}

// 室内桌椅、水池和桌上的电话用原家具落点排序，互动位置也沿用这些坐标。
const placeSetting=meal=>meal==='waiting'||meal==='carry'
export function supperFurniture(c,s,x,y,type,t){
 if(s.walk.room!=='home')return false
 const a=s.supper
 if(x===supperSink[0]&&y===supperSink[1]){
  shadow(c,x,y-8,37,9)
  sprite(c,'supper',4,x,y+3,85,101)
  if(a?.meal==='wash'){
   sprite(c,'threadProps',2,x-15,y-47,32,23)
   sprite(c,'threadProps',2,x+8,y-45,34,25)
   for(let n=0;n<3;n++)dot(c,x-5,y-66+(t*15+n*3)%9,1.4,2.7,'#b5dcec')
  }else if(a?.meal==='shared'&&!s.days){
   for(const i of [-1,1])sprite(c,'threadProps',2,x+i*16,y-51,30,20)
  }
  return true
 }
 if(!a||type!=='rest'||!['waiting','carry','alone','wash'].includes(a.meal))return false
 const n=placeSetting(a.meal)?0:a.meal==='alone'?2:1
 shadow(c,x,y-6,52,12)
 sprite(c,'supper',n,x,y+5,122,n===0?100:94)
 if(a.meal==='wash'){
  local(c,x-33,y-55,-.24,()=>{
   shadow(c,0,0,16,6)
   sprite(c,'supperPrep',4,0,9,31,21)
  })
 }
 return true
}

function pocketPhone(c,x,y,lamp){
 local(c,x,y,.29,()=>{
  c.fillStyle='#3f3931';c.beginPath();c.roundRect(-10,-32,21,35,5);c.fill()
  c.fillStyle=lamp?'#c9f3b8':'#71958c';c.fillRect(-7,-28,15,16)
  c.fillStyle='#ead9bf'
  for(let n=0;n<6;n++)c.fillRect(-6+n%3*5,-9+Math.floor(n/3)*5,3,3)
 })
}
function stub(c,x,y){
 local(c,x,y,-.12,()=>{
  c.fillStyle='#7b462e7a';c.fillRect(-13,-5,27,13)
  c.fillStyle='#ffcfad';c.fillRect(-13,-7,27,13)
  c.fillStyle='#ae5642';c.fillRect(-10,-5,19,2);c.fillRect(-10,1,12,1)
  for(let n=0;n<5;n++)c.fillRect(6,n*2-5,.8,1)
 })
}
function printed(c,x,y,size){
 sprite(c,'threadProps',5,x,y,size,size*1.04)
 // 故事中的两圈波纹也出现在相纸上。
 c.save();c.translate(x,y-size*.4);c.scale(size/40,size/40)
 for(const i of [-1,1])for(const k of [4,8]){
  c.strokeStyle='#fffef4cb';c.lineWidth=1.2;c.beginPath()
  c.ellipse(i*7.5,i*1.8,k,k*.38,0,0,2*PI);c.stroke()
 }
 c.restore()
}
function homeItems(c,s,markers,t,add){
 const a=s.supper
 if(!a)return
 if(['carry','waiting','alone','wash'].includes(a.meal))add(289,()=>{
  const x=a.meal==='alone'?254:240
  shadow(c,x,285,25,6);sprite(c,'supper',3,x,291,49,69)
 })
 const ticket=markers.some(o=>o.id==='supper:ticket')
 const live=markers.some(o=>o.id==='chron:0')
 if(s.week?.read&&!live&&!ticket)add(194,()=>{
  local(c,401,153,.12,()=>{
   sprite(c,'hobbies',6,0,0,43,32)
   dot(c,1,-14,4,4,'#b45634')
  })
 })
 if(a.meal==='kept'&&!s.days)add(160,()=>sprite(c,'threadProps',2,71,146,38,28))
 if(ticket||live||a.walk==='private'||a.seat==='later'||a.meal==='shared'&&!s.days)add(194,()=>{
  if(a.walk==='private')local(c,361,142,-.12,()=>printed(c,0,2,34))
  if(a.seat==='later')stub(c,440,158)
  if(ticket||live||a.meal==='shared'&&!s.days)sprite(c,'supper',5,407,148,42,35)
  if(live)dot(c,401,123,3.7+.7*sin(3*t),3.4,'#eaffbd')
 })
}
export function supperCarried(c,s,p,t){
 if(s.supper?.meal==='carry'&&p.room==='home'&&!s.home.service){
  sprite(c,'supperPrep',2,p.x+(p.dir==='left'?-20:20),p.y-30,41,25)
 }
 if(s.supper?.walk==='carry'){
  const dx=p.dir==='left'?17:-17
  local(c,p.x+dx,p.y-11,.06*sin(t*2),()=>sprite(c,'threadProps',4,0,0,32,26))
 }
}

const teacherNotes={ye:'叶姨在看摊',player:'白梨的围裙',closed:'花摊今日歇业',open:'花摊围裙'}
const tradeTiles={box:[0,52,38],radio:[1,52,53],basket:[2,63,54],sign:[3,54,63],cloth:[4,53,58],vase:[5,42,58]}
const weekTiles=Object.values(tradeTiles)
const threadSize={watch:78,meet:51,shop:79,supper:71,reply:42,use:73,parcel:47}
export const storyHeight=(o,area)=>o.id?.startsWith('thread:')?threadSize[o.id.slice(7)]||47:
 o.id==='trade:flower'&&area==='station'?92:o.id?.startsWith('trade:')||o.id==='week:help'?62:o.id==='supper:walk'?49:44
const isTarget=(stage,o)=>stage.target?.object?.id===o.id||stage.target?.goal?.id===o.id

function threadItem(c,o,v,t){
 const id=o.id.slice(7),{x,y}=o
 shadow(c,x,y-4,22,6)
 switch(id){
 case 'watch':
  sprite(c,'threadProps',0,x+12,y,52,75)
  if(v.stall==='closed'){
   c.fillStyle='#814728';c.fillRect(x-19,y-35,59,25)
   c.fillStyle='#fff4c5';c.font='bold 14px KaiTi';c.fillText('歇业',x-2,y-17)
  }
  break
 case 'meet':
  luggage(c,x-7,y)
  sprite(c,'tradeProps',5,x+13,y-12,29,37)
  break
 case 'shop':
  sprite(c,'banks',6,x,y,92,74)
  sprite(c,'threadProps',1,x-(v.key==='shared'?12:0),y-14,29,40)
  if(v.key==='shared')sprite(c,'threadProps',1,x+13,y-15,26,36)
  break
 case 'supper':
  sprite(c,'supper',v.dinner==='kept'?1:v.dinner==='covered'||v.dinner==='warned'?2:0,x,y,84,68)
  break
 case 'reply':pocketPhone(c,x,y-3,true);dot(c,x+4,y-26,4+sin(t*3),4,'#f8f1b3');break
 case 'use':
  if(v.bowl==='shelf'){
   sprite(c,'furniture',8,x,y,77,42)
   sprite(c,'threadProps',2,x,y-31,41,35)
  }else{
   sprite(c,'supper',1,x,y,86,56)
   sprite(c,'threadProps',2,x-17,y-34,30,26)
   sprite(c,'threadProps',2,x+14,y-38,36,31)
  }
  break
 case 'parcel':sprite(c,'threadProps',3,x,y,57,45);break
 }
}
export function storyItems(c,s,stage,t,add,labels,trades){
 const p=s.walk,markers=stage.markers||[]
 if(p.room){
  if(p.room==='home')homeItems(c,s,markers,t,add)
  return
 }
 const view=threadView(s)
 const threads=new Map(threadObjects(s,p.area).map(o=>[o.id,o]))
 for(const m of markers){
  if(m.id?.startsWith('thread:'))threads.set(m.id,m)
  if(m.id==='week:help')add(m.y,()=>{
   const [frame,w,h]=weekTiles[m.tile]
   shadow(c,m.x,m.y-3,w*.46,6)
   sprite(c,'tradeProps',frame,m.x,m.y,w,h)
  })
  if(m.id==='week:reply')add(m.y,()=>{
   shadow(c,m.x,m.y-2,26,6)
   local(c,m.x,m.y,-.12,()=>{
    sprite(c,'hobbies',6,0,0,57,41)
    dot(c,1,-17,5,5,'#b45634')
    dot(c,1,-18,2,2,'#f0ac67')
   })
  })
  if(m.id==='supper:walk')add(m.y,()=>{
   shadow(c,m.x,m.y,25,5)
   sprite(c,'threadProps',4,m.x,m.y,54,45)
  })
  if(m.id==='supper:bank')add(m.y,()=>{
   for(const i of [-1,1])dot(c,m.x+i*12,m.y-5,8,14,'#f7e3a49b',i*.19)
  })
  if(m.id==='supper:print')add(m.y,()=>{
   sprite(c,'hobbies',6,m.x+10,m.y+5,45,32)
   local(c,m.x-9,m.y,-.19,()=>printed(c,0,0,34))
  })
 }
 for(const [id,o] of threads){
  add(o.y,()=>{c.save();threadItem(c,o,view,t);c.restore()})
  if(!markers.some(m=>m.id===id)&&!isTarget(stage,o)){
   const text={'thread:watch':teacherNotes[view.stall],'thread:shop':view.key==='shared'?'共用的钥匙':'白梨的钥匙',
    'thread:supper':view.dinner==='kept'?'一起吃过的晚饭':'留过的位子',
    'thread:use':view.bowl==='shelf'?'留在柜上的碗':'还在用的青边碗','thread:parcel':view.passed||'留给后来人的位置'}[id]
   if(text)labels.push([text,o.x,o.y-storyHeight(o)-9,false,.87])
  }
 }
 for(const o of trades){
  const frame=tradeTiles[o.kind]
  if(!frame)continue
  const [n,w,h]=frame,id='trade:'+o.id
  const ledge=p.area==='station'&&o.kind==='vase'
  add(o.y,()=>{
   shadow(c,o.x,o.y-3,w*.46,6)
   if(ledge)sprite(c,'furniture',5,o.x,o.y,42,39)
   sprite(c,'tradeProps',n,o.x,o.y-(ledge?29:0),w,h)
   if(o.kind==='sign'&&o.caption==='引路灯')lantern(c,o.x+18,o.y-38,.75)
  })
  if(o.caption&&!markers.some(m=>m.id===id&&m.x===o.x)&&!isTarget(stage,{id}))labels.push([o.caption,o.x,o.y-h-(ledge?39:10),false,.86])
 }
 if(p.area==='home'&&s.supper){
  if(s.supper.seat==='keep'&&s.stageIndex===0)add(744,()=>stub(c,638,738))
  if(s.supper.meal==='returned'&&s.days<=1)add(765,()=>{
   shadow(c,501,754,25,6)
   sprite(c,'tradeProps',4,501,765,49,46)
   if(!s.days)stub(c,504,743)
   else local(c,511,739,-.34,()=>{
    for(const i of [0,5]){
     c.fillStyle='#743d22';c.fillRect(i,-19,3,34)
     c.fillStyle='#efc385';c.fillRect(i,-18,2,32)
    }
   })
  })
 }
 if(p.area==='station'&&s.supper?.walk==='station'){
  add(390,()=>{c.fillStyle='#7f5738';c.fillRect(1029,229,37,38);printed(c,1047,265,32)})
  labels.push(['同行的河埠照',1047,220,false,.85])
 }
}
