// 《回来的车》只用已有绘本图集与 Canvas 笔触。纸箱、灯、车票和小推车共用场景坐标。
// 班车、邮筒和晒布架来源见 docs/design/绘本-远行.md 中 districtProps 登记。
import {resident,passer,pavilion,companion} from './cast.mjs'
import {stageAt} from '../data/maps.mjs'
import {seedOffers} from '../systems/farming/seed-shop.mjs'
import {drawHarvest} from './plots.mjs'
import {hasCue} from '../systems/story/conversations.mjs'
import {drawCrop,sprite} from '../shared/artwork.mjs'
import {stroke as dab} from '../shared/landscape.mjs'
import {lamp} from './trip-object-art.mjs'
import {canScoop} from '../systems/travel/trip.mjs'

const {sin,cos,PI}=Math
const ink='#60412e',wood='#a76235',gold='#efd69d',cream='#ffedbf'
function line(c,points,color,width=2){
 c.beginPath()
 for(const [x,y] of points)c.lineTo(x,y)
 c.lineJoin=c.lineCap='round'
 c.strokeStyle=color;c.lineWidth=width;c.stroke()
}
export function plaque(c,x,y,w,h,title,paint,trim=gold){
 c.save();c.translate(x-w/2,y-h/2)
 c.fillStyle=ink;c.beginPath();c.roundRect(0,3,w,h,4);c.fill()
 c.fillStyle=paint;c.beginPath();c.roundRect(0,0,w,h,4);c.fill()
 c.strokeStyle=trim;c.lineWidth=1.2;c.strokeRect(3,3,w-6,h-6)
 c.textAlign='center';c.textBaseline='middle';c.fillStyle=cream
 c.font='bold '+Math.round(h*.56)+'px KaiTi,STKaiti,serif'
 c.fillText(title,w/2,h*.55,w-12)
 c.restore()
}
function ribbon(c,x,y,x2,y2,t){
 c.save();c.translate(x,y)
 const h=u=>(y2-y)*u+sin(PI*u)*32
 const points=[]
 for(let i=0;i<=20;i++)points.push([(x2-x)*i/20,h(i/20)])
 line(c,points,'#775339a8',1.5)
 for(let i=0;i<9;i++){
  const f=.08+i*.105
  c.save();c.translate((x2-x)*f,h(f));c.rotate(.08*sin(t*2+3*i))
  c.fillStyle=['#a7452e','#d9aa4f','#f6dfae','#4e7768'][i%4]
  c.beginPath();c.moveTo(-9,0);c.lineTo(9,0);c.lineTo(2+sin(t+i)*2,22);c.fill()
  line(c,[[-6,3],[6,3]],'#fff1c4a8',1)
  c.restore()
 }
 c.restore()
}
function steam(c,x,y,t){
 c.save()
 for(let i=0;i<3;i++){
  const k=(t*.54+i*.32)%1,u=x+i*10-10,v=y-k*26
  c.globalAlpha*=sin(k*PI)
  c.strokeStyle='#fff8d7c4';c.lineWidth=2.7
  c.beginPath();c.moveTo(u,v);c.bezierCurveTo(u+13,v-11,u-7,v-15,u+6,v-23);c.stroke()
  c.globalAlpha=1
 }
 c.restore()
}
export function shop(c,sheet,i,x,y,t){
 if(sheet==='district'&&i===0){
  plaque(c,x+12,y-183,131,34,'柳溪客运站','#496b57')
  plaque(c,x-63,y-86,84,27,'行包房','#755239')
 }
 if(sheet==='district'&&i===4){
  plaque(c,x,y-136,137,37,'陈 记 面 馆','#8c4b30')
 }
 if(sheet==='houses'&&i===2){
  plaque(c,x,y-154,120,33,'早 市 鲜 蔬','#486954')
  sprite(c,'crops',7,x+47,y+11,55,49)
 }
}

// 箱角的灯泡记号、纸胶带与归途中的实物一致。
export function parcel(c,x,y,k=1){
 c.save();c.translate(x,y);c.scale(k,k)
 dab(c,1,0,34,6,'#502f2252')
 c.fillStyle=ink;c.fillRect(-29,-35,58,35)
 drawCrop(c,'materials',693,824,253,40,-28,-34,56,32)
 c.fillStyle='#d19a5edb';c.fillRect(-28,-34,56,32)
 c.fillStyle='#efbf79';c.beginPath();c.moveTo(-29,-35);c.lineTo(-21,-45)
 c.lineTo(24,-45);c.lineTo(29,-35);c.fill()
 c.fillStyle='#f9e3b0';c.fillRect(-6,-44,12,23)
 c.fillStyle='#bd824d';c.fillRect(-29,-35,58,2)
 c.fillStyle='#fff2cd';c.fillRect(8,-27,15,10)
 line(c,[[10,-24],[20,-24]],wood,1.5)
 line(c,[[10,-20],[16,-20]],wood,1)
 c.translate(-16,-13);c.rotate(.22)
 c.strokeStyle='#6c553d';c.lineWidth=1.5;c.beginPath();c.arc(0,-3,5.5,2,2*PI+1.2);c.stroke()
 line(c,[[-2,2],[-2,4],[2,4],[2,2]],'#6c553d',1.6)
 line(c,[[-2,7],[2,7]],'#6c553d',1.5)
 c.restore()
}
export function noodleTray(c,x,y,t){
 sprite(c,'kitchen',2,x,y-36,35,20)
 sprite(c,'meals',3,x,y-38,28,21)
 steam(c,x,y-51,t)
}
// 沿用田里成熟时的菜样做纸袋图签，让买种和收菜时看到的品种一致。
const bands=['#728346','#ae5340','#bc792e']
const packets=seedOffers.slice(0,bands.length)
export function seedTray(c,x,y){
 c.save();c.translate(x,y-54)
 dab(c,0,3,54,6,'#65331865')
 // 靛青布垂到桌沿，压在木匣下。
 drawCrop(c,'activities',1053,650,159,134,-36,0,72,35)
 c.fillStyle='#416862bf';c.fillRect(-36,0,72,35)
 line(c,[[-35,32],[35,32]],'#f7e7b7',1)
 sprite(c,'crops',6,0,30,24,20)
 c.fillStyle='#764428';c.fillRect(-50,-25,100,27)
 for(const [i,{name}] of packets.entries()){
  c.save();c.translate((i-1)*31,0);c.rotate((i-1)*.055)
  c.fillStyle='#7b4d2cb0';c.fillRect(-13,-41,29,44)
  drawCrop(c,'materials',721+82*i,61,77,125,-14,-42,28,44)
  c.fillStyle='#ffebb66e';c.fillRect(-14,-42,28,44)
  c.fillStyle=bands[i];c.fillRect(-14,-37,28,5)
  line(c,[[-14,-39],[14,-39]],'#fff2c2')
  line(c,[[-13,-42],[-13,-34],[-10,-31],[-10,-10]],'#fff4ce7a',1.6)
  dab(c,0,-18,12,12,'#ffedb1')
  c.translate(0,-14);c.scale(.38,.38);drawHarvest(c,name)
  c.restore()
 }
 drawCrop(c,'materials',798,768,368,44,-51,-6,102,12)
 line(c,[[-51,-6],[51,-6]],'#976239',1)
 for(const i of [-1,1])dab(c,i*47,0,1.4,1.4,ink)
 c.restore()
}
function handcart(c,x,y,side,sway){
 c.save();c.translate(x,y);c.scale(side,1);c.rotate(sway*.035)
 dab(c,8,1,41,6,'#56372239')
 line(c,[[-7,-16],[-48,-36],[-59,-36]],ink,6)
 line(c,[[-7,-18],[-48,-38],[-59,-38]],'#d39a59',2)
 for(const k of [4,25]){
  dab(c,k,-10,12,12,'#573f30')
  dab(c,k,-10,9,9,'#aa875e')
  dab(c,k,-10,4,4,'#614734')
 }
 c.fillStyle='#765237';c.fillRect(-28,-22,73,10)
 drawCrop(c,'materials',664,747,303,44,-27,-22,71,8)
 parcel(c,8,-22,.85)
 c.fillStyle='#87582c';c.fillRect(-29,-30,76,10)
 c.fillStyle='#d59e57';c.fillRect(-28,-29,74,6)
 for(const x of [-24,41])dab(c,x,-26,1.8,1.8,ink)
 c.restore()
}

function wateringCan(c,x,y,t){
 c.save();c.translate(x,y)
 dab(c,0,3,23,5,'#60482d51')
 line(c,[[-11,-18],[-9,-32],[7,-33],[12,-20]],ink,4)
 line(c,[[-11,-18],[-9,-32],[7,-33],[12,-20]],'#ad9971',2)
 line(c,[[-7,-7],[-23,-20]],'#766249',8)
 line(c,[[-8,-9],[-23,-21]],'#b4ad86',4)
 line(c,[[-26,-17],[-20,-25]],ink,4)
 c.fillStyle='#595946';c.fillRect(-14,-20,29,21)
 drawCrop(c,'materials',653,641,152,97,-13,-20,26,18)
 c.fillStyle='#849284cd';c.fillRect(-13,-20,26,18)
 dab(c,0,-20,14,4,'#afae87');dab(c,0,-20,10,3,'#605c44')
 dab(c,6,6+(t*18)%5,1.4,2.9,'#a4d2dacc')
 c.restore()
}
export function pole(c,s,t,boat){
 const raised=s.talk==='wet'
 const active=raised||s.talk==='rod'||s.trip?.pending==='pole'
 if(!active&&(!s.trip||!canScoop(s)))return
 const x=raised?572:596, y=raised?462:557+3*sin(t*2)
 const shaft=active?[[390,402],[522,470],[x,y]]:[[350,413],[333,290]]
 c.save()
 line(c,shaft,ink,5)
 line(c,shaft,'#e7bc68',2.4)
 if(active){
  line(c,[[x,y],[x+6,y+10],[x+17,y+3]],ink,2)
  boat(c,x+14,y+8,t)
 }
 c.restore()
}

export function tripLayers(c,s,p,t,add){
 const trip=s.trip
 if(s.zone==='town'){
  add(401,()=>ribbon(c,548,225,763,201,t))
  add(401,()=>ribbon(c,1032,272,1198,253,t+.25))
  if(trip?.stage==='out')add(399,()=>parcel(c,473,399,.97))
  // 站前行人沿石板路来往，不参与互动，不堵住客运站出口。
  const x=1110+223*cos(t*.34)
  add(519,()=>passer(c,x,519,t))
  add(858,()=>pavilion(c,t))
 }
 if(!trip)return
 if(s.zone==='station'&&trip.stage!=='start'){
  add(460,()=>{
   c.save()
   if(p.x>162&&p.x<371&&p.y<=460&&p.y>327)c.globalAlpha=.45
   sprite(c,'districtProps',0,267,460,209,133)
   c.restore()
  })
  const driver=stageAt('station','driver','outward')
  add(driver.y,()=>resident(c,s,p,driver,'driver',t))
 }
 if(s.zone==='farm'&&s.harvests>0)add(393,()=>wateringCan(c,335,393,t))
 if(trip.stage==='back'&&['home','station'].includes(s.zone)&&trip.pickup&&trip.pickup!=='self'){
  const xu=trip.pickup==='xu',sign=p.x>221?-1:1
  const x=p.x+sign*64,y=p.y+6
  add(y,()=>companion(c,x,y,sign<0,xu,p.phase))
  add(y+6,()=>handcart(c,x+sign*77,y+6,sign,xu&&p.phase>=0?sin(p.phase):0))
 }
}

// 修过的三块木板先保留在左半窗，右侧能透出灯光。
export function litWindow(c,t,glow){
 c.save()
 c.translate(455,321)
 glow(c,12,0,92,'#ffb44893')
 c.fillStyle='#5b3b2a';c.fillRect(-2,-23,40,49)
 c.fillStyle='#ffc061';c.fillRect(0,-21,35,45)
 glow(c,15,8,26,'#fff5b4ef')
 for(const y of [-7,9])line(c,[[0,y],[36,y]],'#975225',2)
 line(c,[[17,-21],[17,23]],'#975225',2)
 c.fillStyle='#965f39';c.fillRect(-1,-22,3,45)
 c.fillStyle='#64381e';c.fillRect(-3,23,46,4)
 glow(c,18,2,36+2*sin(t*2),'#ffea9146')
 c.restore()
}

export function desk(c,s,t,glow){
 const trip=s.trip
 if(trip.stage==='home'&&!trip.opened){parcel(c,284,316,1.03);return}
 const on=trip.light||trip.pending==='fold'||s.talk==='light'&&hasCue(s,'lightOn')
 c.save();c.translate(278,307)
 // 缺少垫脚时有很轻的摇晃。车票夹在底座和桌面之间。
 if(on){
  glow(c,0,-23,119,'#ffc26169')
  dab(c,4,-2,51,19,'#ffec947c',-.09)
 }
 if(trip.foot){
  c.fillStyle=trip.foot==='rubber'?'#514740':trip.foot==='ticket'?'#e58952':'#c28b46';c.fillRect(6,-1,21,7)
  c.fillStyle='#ffebbd';c.fillRect(6,0,21,2)
 }
 lamp(c,0,0,.224,on,trip.foot?0:.065*sin(t*2))
 c.restore()
}
