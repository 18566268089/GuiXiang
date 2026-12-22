import {scenes as maps} from '../world/geography.mjs'
import {stageAt} from '../data/maps.mjs'
import {streetArt,schoolArt} from './streets.mjs'
import {wharfArt} from './wharf.mjs'
import {resident,player,partner} from './cast.mjs'
import {drawCrop,sprite} from '../shared/artwork.mjs'
import {stroke as dab} from '../shared/landscape.mjs'
import {paintFloor} from './scenery.mjs'
import {drawPlots} from './plots.mjs'
import {atmosphere} from '../shared/paint.mjs'
import {enabled,foragePoint,band} from '../systems/life/diet.mjs'
import {dateOf} from '../systems/life/life.mjs'
import {tripLayers,desk,litWindow,shop,pole,noodleTray,seedTray} from './trip-art.mjs'
export {passable} from '../world/geography.mjs'

// 绘制函数只挂到渲染使用的副本，碰撞和存档始终读取纯地图数据。
export const scenes={
 ...maps,
 street:{...maps.street,...streetArt},
 school:{...maps.school,...schoolArt},
 wharf:{...maps.wharf,...wharfArt},
}

const {sin,cos,PI,abs}=Math
function glow(c,x,y,r,center,edge='#ffe1a500'){
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,center);g.addColorStop(1,edge)
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
function lantern(c,x,y,scale){
 c.save();c.translate(x,y);c.scale(scale,scale)
 glow(c,0,-1,64,'#ffd77edb')
 c.fillStyle='#784125';c.fillRect(-7,-18,14,36)
 c.fillStyle='#a85f2e';c.fillRect(-2,14,4,12)
 dab(c,0,0,13,16,'#a96129')
 dab(c,0,0,12,15,'#ffb84b')
 dab(c,-1,0,8,13,'#ffe795')
 dab(c,-2,-1,5,11,'#fff2bd')
 c.strokeStyle='#a9592866'
 for(let i=-2;i<=2;i++){
  const w=12-i*i
  c.beginPath();c.moveTo(-w,i*5);c.quadraticCurveTo(0,i*5+3,w,i*5);c.stroke()
 }
 c.restore()
}
function brokenWindow(c,repaired,t){
 c.save();c.translate(455,321)
 if(!repaired){
  c.fillStyle='#352b21a0';c.fillRect(-29,-16,60,44)
  c.strokeStyle='#583a27a6';c.lineWidth=2;c.beginPath()
  c.moveTo(-35,-11);c.lineTo(-46,0);c.lineTo(-45,6);c.lineTo(-52,16);c.stroke()
 }
 for(let i=0;i<3;i++){
  if(!repaired&&i===1)continue
  c.save();c.translate(0,-10+i*15)
  c.rotate(repaired?-.01: i===2?.24:-.15+.03*sin(4*t))
  c.fillStyle='#644634';c.fillRect(-36,-7,72,16)
  drawCrop(c,'materials',647+i*27,686+i*53,490,54,-36,-7,72,13)
  for(const x of [-29,29])dab(c,x,0,1.4,1.4,'#553e2d')
  c.restore()
 }
 c.restore()
 if(!repaired){
  sprite(c,'banks',3,443,441,143,43)
  sprite(c,'banks',5,634,440,101,47)
 }else sprite(c,'details',5,486,439,42,40)
}
function plank(c){
 c.fillStyle='#70401d';c.fillRect(-36,-9,72,22)
 drawCrop(c,'materials',662,864,530,97,-36,-9,72,18)
 c.fillStyle='#9f6235';c.fillRect(-36,10,72,2)
 for(const x of [-31,31])dab(c,x,-1,1.4,1.7,'#805038')
}
function find(c,{id,x,y},t){
 c.save();c.translate(x,y-6)
 dab(c,0,0,32,7,'#61432654')
 glow(c,0,-8,42,'#ffefaac0')
 if(id==='vine'){
  for(let i=0;i<7;i++){
   c.beginPath();c.ellipse(i%2*5-3,-11+i,23+i*.65,13,.07*i,0,2*PI)
   c.lineWidth=3.2;c.strokeStyle=['#6b5126','#828333','#a98a47'][i%3];c.stroke()
   dab(c,-18+i*6,-17+i*3,9,4,i%2?'#648143':'#92a255',i)
  }
  c.fillStyle='#edbd6f';c.fillRect(22,-20,4,28)
 }else{
  c.rotate(-.28+Number(id.at(-1))*.20);plank(c)
 }
 const r=3.9+1.6*sin(t*4+x)
 c.translate(27,-25)
 c.fillStyle='#fffdd4';c.beginPath()
 for(let i=0;i<8;i++){
  const a=i*PI/4,d=i%2?r*.35:r
  c.lineTo(cos(a)*d,sin(a)*d*1.36)
 }
 c.fill();c.restore()
}
function boat(c,x,y,t){
 c.save();c.translate(x,y);c.rotate(sin(t*1.7)*.06)
 dab(c,2,3,27,5,'#355f5d62')
 for(const [col,points] of [
  ['#dbc9a2',[[-23,-10],[24,-10],[12,2],[-13,1]]],
  ['#fffde1',[[-23,-10],[3,0],[-12,1]]],
  ['#fff7dc',[[-10,-5],[3,-22],[11,-5]]],
  ['#ecd8b4',[[3,-22],[3,-5],[11,-5]]],
  ['#fffde7',[[24,-10],[5,1],[12,2]]]
 ]){
  c.beginPath();for(const point of points)c.lineTo(...point)
  c.closePath();c.fillStyle=col;c.fill()
 }
 c.restore()
}
function ripples(c,[cx,cy],t,met,showBoat){
 const x=cx+(met?65:-92)+38*sin(t*.28),y=cy-12+21*cos(t*.32)
 for(let i=0;i<5;i++){
  const k=(i*.31+t*.38)%1
  const u=i?cx+118*cos(i*2):x,v=i?cy+65*sin(i*2):y
  c.beginPath();c.ellipse(u,v,4+25*k,3+9*k,0,0,2*PI)
  c.lineWidth=1.7;c.strokeStyle='rgba(235,255,234,'+((1-k)*.72)+')';c.stroke()
 }
 if(showBoat)boat(c,x,y,t)
}
function oldTicket(c){
 c.save();c.translate(287,309);c.rotate(.27)
 c.fillStyle='#ffdfa0';c.fillRect(-25,-7,33,17)
 c.fillStyle='#a76840';c.fillRect(-21,-3,24,2);c.fillRect(-21,2,18,1)
 dab(c,9,3,13,9,'#d5b694')
 dab(c,9,-1,14,6,'#fff9de');dab(c,9,-1,11,4,'#bba99d')
 c.restore()
}
function motes(c,a,t,night){
 for(let i=0;i<43;i++){
  const x=(i*389+t*(16+i%8)+16*sin(t+i))%(a.w+60)-30
  const y=(i*167+t*(14+i%11))%(a.h+40)-20
  if(night)glow(c,x,y,6+2*sin(i+t),'#ffefa0d6')
  else dab(c,x,y,1.5+i%3,1.5,i%2?'#fff2e0bb':'#f9c8c6cc',i+t)
 }
}
function facing(a,b){
 const x=b.x-a.x,y=b.y-a.y
 return abs(x)>abs(y)*.7?x<0?'left':'right':y<0?'up':'down'
}
function sign(c){
 c.save()
 c.fillStyle='#4a6958';c.strokeStyle='#73583c';c.lineWidth=2
 c.beginPath();c.roundRect(704,188,99,31,3);c.fill();c.stroke()
 c.strokeStyle='#f2dcad';c.lineWidth=1;c.strokeRect(707,191,93,25)
 c.fillStyle='#fff6ce';c.font='bold 17px KaiTi, STKaiti, serif';c.textAlign='center'
 c.fillText('柳 溪 村',754,210)
 c.restore()
}
function basket(c,crate,x,y){
 if(Object.values(crate).some(n=>n>0)){
  sprite(c,'crops',7,x,y,66,65)
  return
 }
 // 装筐前先摆空筐，收走的次日恢复原状。
 c.save();c.translate(x,y)
 c.beginPath();c.ellipse(0,-30,19,30,0,0,PI*2)
 c.lineWidth=5;c.strokeStyle='#a96937';c.stroke()
 c.lineWidth=2;c.strokeStyle='#ebbc74';c.stroke()
 c.fillStyle='#9a562a';c.beginPath();c.roundRect(-28,-28,56,29,[0,0,14,14]);c.fill()
 for(let i=0;i<6;i++){
  dab(c,0,-5-5*i,24+i,6,'#a66535')
  dab(c,0,-7-5*i,24+i,6,'#d5934b')
 }
 dab(c,0,-32,26,6,'#77452c')
 for(let i=-2;i<=2;i++){
  c.strokeStyle='#edc082';c.lineWidth=2.6
  c.beginPath();c.moveTo(i*10,-27+i*i);c.lineTo(i*9,-4);c.stroke()
 }
 c.restore()
}
function sparrows(c,p,t){
 for(let j=0;j<2;j++){
  const x=j?847:880,y=j?516:505
  const shy=Math.max(0,1-Math.hypot(x-p.x,y-p.y)/166)
  const hop=3.5*Math.max(0,sin(t*4+j))**5
  c.save();c.translate(x+shy*103,y-51*shy)
  dab(c,0,1,11,2,'#53453742')
  c.translate(0,-hop-7-shy*33)
  c.scale(j?-1:1,1)
  dab(c,-9,-1,7,2,'#6a4b3b',.36)
  dab(c,0,0,7.6,6.1,'#7e5d49')
  dab(c,3,2,5,3,'#f5d692')
  dab(c,5,-5,5,5,'#9b6440')
  dab(c,6,-6,1.2,1.2,'#382e26')
  dab(c,10,-4,2.6,1,'#764816')
  dab(c,-3,-2-6*shy,6+shy*6,3.6,'#594336',shy*sin(t*22)*1.4)
  c.restore()
 }
}
function illumination(c,s,a,t){
 if(s.zone==='room'){
  if(s.night){
   const middle=a.w/2,stove=a.points.find(q=>q.id==='stove')
   const g=c.createRadialGradient(middle,a.h*.45,36,middle,a.h*.47,Math.hypot(a.w,a.h)*.48)
   g.addColorStop(0,'#ffb45814');g.addColorStop(.48,'#622e222d');g.addColorStop(1,'#191c49cb')
   c.fillStyle=g;c.fillRect(0,0,a.w,a.h)
   glow(c,282,167,204+5*sin(t*4),'#ffb4474b')
   if(enabled(s)?band(s).key!=='full':s.lastMeal!==s.day)glow(c,stove.x,stove.y-82,155+5*sin(t*5),'#ffc25669')
   c.strokeStyle='#44311f';c.lineWidth=2;c.beginPath()
   c.moveTo(middle,0);c.lineTo(middle,55);c.moveTo(301,0);c.lineTo(301,111);c.stroke()
   lantern(c,middle,75,1.2)
   lantern(c,301,122,.66)
  }else{
   glow(c,a.w*.225,161,201,'#fff5cb59')
   glow(c,a.w*.75,156,174,'#fff0aa4b')
  }
  return
 }
 if(s.night){
  c.fillStyle='#191f4e6e';c.fillRect(0,0,a.w,a.h)
  for(const [,,x,y,w] of a.buildings){
   lantern(c,x-w*.17,y-115,.8)
   glow(c,x,y-60,148,'#ffbf5383')
  }
 }else{
  const sun=c.createLinearGradient(280,0,740,a.h)
  sun.addColorStop(0,'#fff3c229');sun.addColorStop(.45,'#fff5c903')
  sun.addColorStop(1,s.zone==='hill'?'#27493f32':'#27534517')
  c.fillStyle=sun;c.fillRect(0,0,a.w,a.h)
 }
}
function person(c,s,p,t){
 const bag=s.phase==='arrival'||s.phase==='door'
 const loads=s.phase==='gather'&&s.picked.length>0&&!p.action
 const carrying=!p.ride&&((s.zone==='town'&&['box','met'].includes(s.trip?.stage))||
   (s.trip?.stage==='back'&&s.trip.pickup==='self'&&['home','station'].includes(s.zone)))
 player(c,s,p,t,carrying,bag)
 if(loads){
  const count=s.picked.filter(id=>id.startsWith('wood')).length
  c.save()
  c.translate(p.x+(p.dir==='left'?-18:18),p.y-30+(p.phase<0?0:sin(p.phase)))
  c.rotate(p.dir==='left'?.25:-.25)
  c.scale(.59,.54)
  for(let i=0;i<count;i++){
   c.translate(i%2?3:-3,-8)
   plank(c)
  }
  if(s.picked.includes('vine')){
   for(let i=0;i<3;i++){
    c.beginPath();c.ellipse(10+i*3,4,12,18+i,.22,0,PI*2)
    c.lineWidth=3;c.strokeStyle=['#67542d','#828041','#aea04e'][i];c.stroke()
   }
  }
  c.restore()
 }
}
export function drawScene(c,s,p,t,reduced){
 const a=scenes[s.zone]
 if(reduced)t=0
 c.save()
 paintFloor(c,s.zone,a,s.night,scenes.home)
 const layers=[]
 const add=(z,paint)=>layers.push({z,paint})
 const obscures=(x,y,w,h)=>p.y<y&&p.y>y-h+4&&abs(p.x-x)<w*.48
 if(s.zone==='station'&&!s.night)sparrows(c,p,t)
 if(s.zone==='hill'&&s.day===1)for(const point of a.points){
  if(point.id.startsWith('go-')||s.picked.includes(point.id))continue
  find(c,point,t)
 }
 if(s.zone==='hill'&&enabled(s)&&s.foragedDay!==s.day){
  const {x,y}=a.points.find(point=>point.id===foragePoint)
  dab(c,x,y,42,10,'#61432640')
  glow(c,x,y-17,48,'#ffefaac0')
  for(let i=0;i<12;i++){
   const angle=i*2.4
   dab(c,x+cos(angle)*24,y-18+sin(angle)*13,18,8,i%2?'#678548':'#9da355',angle)
   if(i%2){
    const fx=x+cos(angle)*19,fy=y-21+sin(angle)*12
    dab(c,fx,fy+1,6,6,'#a15f29')
    dab(c,fx,fy,5,5,'#e79c37')
    dab(c,fx-2,fy-2,2,1.5,'#ffe5a2')
   }
  }
  glow(c,x+20,y-43,7+sin(t*4)*2,'#ffffcf')
 }
 if(s.zone==='farm')drawPlots(c,s,a.points,t)
 if(a.pond)ripples(c,a.pond,t,s.met,s.talk!=='teacher')
 tripLayers(c,s,p,t,add)
 a.layers?.(c,s,p,t,add)
 if(s.zone==='center')add(520,()=>pole(c,s,t,boat))
 for(const [x,y,i,h] of a.trees||[])add(y,()=>{
   if(obscures(x,y,h,h))c.globalAlpha=.24
   sprite(c,'trees',i,x,y,h*1.02,h)
   c.globalAlpha=1
 })
 for(const [sheet,i,x,y,w,h] of a.buildings||[])add(y-2,()=>{
   if(obscures(x,y,w,h))c.globalAlpha=.39
   sprite(c,sheet,i,x,y,w,h)
   if(s.zone==='home')brokenWindow(c,s.day>1||s.night,t)
   if(s.zone==='station')sign(c)
   if(s.zone==='town')shop(c,sheet,i,x,y,t)
   a.shop?.(c,sheet,i,x,y,t)
   if(s.zone==='center'&&s.echo&&i===0)boat(c,x-71,y-59,0)
   c.globalAlpha=1
 })
 for(const [sheet,i,x,y,w,h,prop] of a.props)add(y,()=>{
   if(obscures(x,y,w,h))c.globalAlpha=.5
   sprite(c,sheet,i,x,y,w,h)
   if(prop==='noodles')noodleTray(c,x,y,t)
   if(prop==='seedShop')seedTray(c,x,y)
   if(s.zone==='room'&&sheet==='supper'&&i===1&&(s.phase==='sleep'||s.day>1)){
     if(['home','done'].includes(s.trip?.stage))desk(c,s,t,glow)
     else oldTicket(c)
   }
   if(s.zone==='farm'&&sheet==='furniture'&&i===8)basket(c,s.crate,x,y-40)
   c.globalAlpha=1
 })
 let host=stageAt(s.zone,'driver',s.talk)
 for(const [kind,npc] of Object.entries(a.people||{})){
  if(s.zone==='home'&&!['door','morning'].includes(s.phase))continue
  if(s.phase==='morning'&&!s.bamboo)sprite(c,'details',0,npc.x-30,npc.y+2,48,36)
  const at=stageAt(s.zone,kind,s.talk)??npc
  add(at.y,()=>resident(c,s,p,at,kind,t))
  if(partner(s,kind))host=at
 }
 if(host&&!p.action){
  // 交谈时在身旁停好自行车。对话结束再继续骑行，不修改玩家的骑行设置。
  if(p.ride){
   const bikeX=p.x+(p.x<host.x?-59:59)
   add(p.y-3,()=>sprite(c,'details',7,bikeX,p.y-3,91,65))
  }
  add(p.y,()=>person(c,s,{...p,dir:facing(p,host),ride:false,phase:-1},t))
 }else add(p.y,()=>person(c,s,p,t))
 layers.sort((a,b)=>a.z-b.z)
 for(const layer of layers)layer.paint()
 illumination(c,s,a,t)
 if(s.zone==='home'&&s.trip?.light&&!obscures(556,442,356,276))litWindow(c,t,glow)
 if(s.zone==='room'&&s.trip?.stage==='done'&&s.trip.light)glow(c,278,272,115,'#ffda684f')
 if(s.zone!=='room'){
  const {season,weather}=dateOf(s)
  if(weather!=='晴'){
   c.fillStyle=weather==='雪'?'#f3f8ff30':'#53658229'
   c.fillRect(0,0,a.w,a.h)
  }
  if(!reduced){
   if(weather==='雪'||weather==='雨'||season==='秋')atmosphere(c,a.w,a.h,t,season,weather,s.night)
   else motes(c,a,t,s.night)
  }
 }
 c.restore()
}
