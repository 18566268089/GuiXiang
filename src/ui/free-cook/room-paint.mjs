import {X,Y,CW,CH,COLS,ROWS,door,footprint,support} from '../../systems/career/fitout.mjs'
import {drawCrop,sprite} from '../../shared/artwork.mjs'
import {texture} from '../../shared/landscape.mjs'
import {rng} from '../../shared/terrain.mjs'
import {player} from '../../render/cast.mjs'
import {paint} from './paint.mjs'
import {careerDishes} from '../../data/career.mjs'

// 地板边缘留出木槛。房间从后墙向两边和门前扩，厨具、人物仍按原来的格距绘制。
const wallH=292
export const roomBox={left:X-50,top:Y-wallH,w:COLS*CW+100,h:wallH+ROWS*CH+60}
export const mat={x:X+door.x*CW,y:Y+door.y*CH,w:CW*2,h:CH+48}

// 物件占地以左上格为准。绘制、灯牌和拾取共用同一张投影，脚底落在占地的下边缘。
export function rect(o){
  const {w,h}=footprint(o)
  return {x:X+o.x*CW,y:Y+o.y*CH,w:w*CW,h:h*CH}
}
export function oval(c,x,y,w,h,color){
  c.beginPath()
  c.ellipse(x,y,w,h,0,0,Math.PI*2)
  c.fillStyle=color
  c.fill()
}
function surface(w,h,read=false){
  const el=document.createElement('canvas')
  el.width=w;el.height=h
  const c=el.getContext('2d',{willReadFrequently:read})
  c.imageSmoothingQuality='high'
  return c
}

const furniture={
  table:[['hallDining',0,221,165],['supper',1,211,158]],
  chair:[['supper',3,82,116],['furniture',5,65,65],['furniture',8,113,64]],
  plant:[['furniture',7,84,102],['furniture',11,104,79],['details',5,95,90],
    ['flowers',0,87,96],['hallDining',7,66,62],['hallDining',8,87,93]],
  decor:[['hallDining',1,78,62],['vase',0,64,76],['details',5,76,74],['pastry',0,68,67]]
}
const rugs=[
  [282,268,205,136,true],[269,797,235,116,false],[1032,795,246,115,false],[1050,269,203,134,true]
]
// 每个台面有正、侧、背三帧。右侧朝向由侧面镜像得到。
const stove=['hallKitchen',6,181,151,110,179]
const stations={
  pantry:['hallKitchen',0,173,177,98,206],prep:['hallKitchen',3,176,120,111,156],
  counter:['hallKitchen',9,179,141,104,177],
  soup:stove,rice:stove,cake:stove,steam:stove,
  fry:['hallExtra',0,118,123,98,144],grill:['hallExtra',3,172,125,114,149],bake:['hallExtra',6,173,180,114,190]
}
function frame({type,v=0,rot=0}){
  if(stations[type]){
    const [key,i,w,h,sw,sh]=stations[type]
    return rot%2?[key,i+1,sw,sh,rot===3]:[key,i+(rot===2?2:0),w,h]
  }
  if(type==='rug')return rot?['rug',v,339,313]:['rug',v,rugs[v][4]?365:451,233]
  if(!rot)return furniture[type][v]
  if(type==='plant')return ['hallViews',19,54,95]
  if(v===2)return ['hallViews',18,55,90]
  return rot===2?['hallViews',17,82,116]:['hallViews',16,77,116,rot===3]
}
export function cover(o,items){
  const [,,w,h]=frame(o)
  const table=o.type==='decor'&&support(items,o)
  const r=rect(table||o)
  const foot=r.y+r.h-(table?102:o.type==='rug'?4:1)
  return {left:r.x+(r.w-w)/2,top:foot-h,w,h}
}

function rug(c,v,w,h){
  const [sx,sy,sw,sh,round]=rugs[v]
  c.beginPath()
  if(round)c.ellipse(w*.5,h*.5,w*.487,h*.485,0,0,Math.PI*2)
  else{
    c.moveTo(w*.056,2);c.lineTo(w*.944,2)
    c.lineTo(w*.99,h-4);c.lineTo(w*.01,h-4);c.closePath()
  }
  c.clip()
  drawCrop(c,'rooms',sx,sy,sw,sh,0,0,w,h)
}
export function threshold(c){
  c.save()
  c.translate(mat.x,mat.y)
  c.save()
  rug(c,1,mat.w,mat.h)
  c.restore()
  c.translate(mat.w/2,mat.h/2)
  c.lineCap='round';c.lineJoin='round'
  c.beginPath()
  for(const y of [-11,4]){
    c.moveTo(-17,y);c.lineTo(0,y+11);c.lineTo(17,y)
  }
  c.lineWidth=10;c.strokeStyle='#4a442bbd';c.stroke()
  c.lineWidth=6;c.strokeStyle='#fff4cd';c.stroke()
  c.restore()
}

// 共用灶身。裁掉原来的汤锅，保留对应朝向的炉门、侧墙或砖背，再叠上玩家购买的厨具。
function cooktop(c,type,i,w,h){
  const side=i===7
  const y=side?77:48
  sprite(c,'hallKitchen',8,w/2,h,w,h-y)
  if(i!==8){
    c.save()
    c.beginPath();c.rect(0,y+34,w,h);c.clip()
    sprite(c,'hallKitchen',i,w/2,h,w,h)
    c.restore()
  }
  const x=w/2,s=side?.72:1
  oval(c,x,y+26,w*.32,10,'#3523185c')
  if(type==='rice')paint(c,'wok',x,y+7,144*s,60)
  if(type==='cake')paint(c,'pan',x,y+9,169*s,71)
  if(type==='steam')for(let dy=0;dy>=-31;dy-=4)paint(c,'bamboo',x,y+8+dy,130*s,57)
}

function drawItem(c,item){
  const [key,i,w,h,flip]=frame(item)
  if(flip){c.translate(w,0);c.scale(-1,1)}
  if(key==='rug'){
    if(item.rot){c.translate(w,0);c.rotate(Math.PI/2);rug(c,i,h,w)}
    else rug(c,i,w,h)
  }else if(stations[item.type]===stove&&item.type!=='soup')cooktop(c,item.type,i,w,h)
  else if(key==='flowers'){
    sprite(c,'hallDining',8,w/2,h,68,65)
    sprite(c,'details',6,w/2,63,87,63)
  }else if(key==='vase'){
    drawCrop(c,'goods1',360,540,180,180,9,34,46,42)
    drawCrop(c,'goods1',180,180,180,180,0,0,64,50)
  }else if(key==='pastry')drawCrop(c,'goods1',720,360,180,180,0,0,w,h)
  else sprite(c,key,i,w/2,h,w,h)
}
export function bitmap(item){
  const [,,w,h]=frame(item)
  const c=surface(w*2,h*2,true)
  c.scale(2,2);drawItem(c,item)
  return c.canvas
}
export function icon(value){
  const item=typeof value==='string'?{type:value}:value
  const [,,w,h]=frame(item)
  const c=surface(128,128),s=128/Math.max(w,h)
  c.translate((128-w*s)/2,(128-h*s)/2)
  c.scale(s,s);drawItem(c,item)
  return c.canvas
}

// 圆凳、长凳按配对的桌子确定坐姿。来自各个方向的订单气泡都对准人物头顶。
function sitting({chair,table}){
  const a=rect(chair),b=rect(table)
  const x=a.x+a.w/2,dx=b.x+b.w/2-x,dy=b.y+b.h/2-a.y-a.h/2
  const rot=!chair.v?chair.rot??0:Math.abs(dx)>Math.abs(dy)?dx<0?1:3:dy>0?0:2
  const pose=[2,1,3,1][rot]
  return {x:x+(pose===1?rot===1?-14:14:0),y:a.y+a.h-(pose===3?43:6),
    w:pose===1?77:60,h:pose===3?103:126,pose,flip:rot===1}
}
export function guestPoint(seat){
  const {x,y,h}=sitting(seat)
  return {x,y:y-h-5}
}
export function customer(c,g){
  const {x,y,w,h,pose,flip}=sitting(g.seat)
  const look=({driver:1,tailor:2,books:3,ferry:1})[g.guestKey]??[0,1,3,2,1,3,0,2,2,1][g.face]??0
  c.save();c.translate(x,y)
  if(flip)c.scale(-1,1)
  sprite(c,'hallGuests',look*4+pose,0,0,w,h)
  c.restore()
}
export function owner(c,hero,dish){
  c.save();c.translate(hero.x,hero.y)
  c.scale(1.8,1.8)
  player(c,{},{x:0,y:0,dir:hero.dir??'down',phase:hero.phase??-1},0)
  c.restore()
  if(!dish)return
  const x=hero.x+(hero.dir==='left'?-29:29),y=hero.y-68
  const special=careerDishes.find(d=>d.key===dish)
  if(special||['rice','cake','tomatoEgg'].includes(dish)){
    paint(c,'bowl',x,y,60,40)
    if(dish==='tomatoEgg')paint(c,'finished',x,y-5,50,34)
    else sprite(c,'meals',special?.tile??(dish==='rice'?0:4),x,y+9,45,29)
  }else paint(c,dish,x,y,62,54)
}

// 沿木板接缝补上原图地毯的位置，确保购买的地毯可以移动。墙面和地面各自换装。
function patch(c,x,y,w,h,draw){
  const p=surface(w,h)
  draw(p)
  p.globalCompositeOperation='destination-in'
  for(const [dx,dy] of [[w,0],[0,h]]){
    const mask=p.createLinearGradient(0,0,dx,dy)
    mask.addColorStop(0,'#fff0');mask.addColorStop(.08,'#fff')
    mask.addColorStop(.92,'#fff');mask.addColorStop(1,'#fff0')
    p.fillStyle=mask;p.fillRect(0,0,w,h)
  }
  c.drawImage(p.canvas,x,y)
}
function room(wall,floor,night){
  const {w,h}=roomBox,c=surface(w,h)
  c.scale(w/1260,wallH/230)
  const crop=(ctx,i,x,y,w,h,dx,dy,dw,dh)=>{
    const n=[0,2,1,3][i]
    drawCrop(ctx,'rooms',768*(n%2)+x,Math.floor(n/2)*512+y,w,h,dx,dy,dw,dh)
  }
  crop(c,wall,4,5,760,205,0,0,1260,230)
  c.save()
  c.translate(0,230)
  c.scale(1,(h-wallH)*230/(500*wallH))
  c.translate(0,-230)
  crop(c,floor,4,210,760,298,0,230,1260,500)
  patch(c,381,299,498,285,p=>{
    for(let n=0;n<4;n++)crop(p,floor,234,410+(n*13)%35,302,45,0,n*74,498,75)
  })
  c.restore()
  if(wall===1){
    patch(c,538,10,214,204,p=>{
      for(let n=0;n<3;n++)crop(p,wall,20,44,51,149,n*72,0,72,204)
    })
    sprite(c,'hallExtra',10,630,149,169,137)
  }
  const shade=c.createLinearGradient(0,230,0,308)
  shade.addColorStop(0,'#4927173d');shade.addColorStop(1,'#4a2a1a00')
  c.fillStyle=shade;c.fillRect(18,230,1224,78)
  if(night){c.fillStyle='#32234655';c.fillRect(0,0,1260,730)}
  for(const x of [295,975])sprite(c,'hallExtra',11,x,128,137,96)
  for(const x of [450,811]){
    c.fillStyle='#4b3023';c.fillRect(x-1.5,4,3,45)
    if(night){
      const glow=c.createRadialGradient(x,81,0,x,81,242)
      glow.addColorStop(0,'#ffdf93bb');glow.addColorStop(1,'#ffbb4500')
      c.fillStyle=glow;c.fillRect(x-242,0,484,323)
    }
    sprite(c,'hallExtra',9,x,130,63,88)
  }
  return c.canvas
}

// 堂后临河，门前的小径通往石板街。远景单独缓存，换墙纸或拖动物件时不必重画。
export function garden(){
  const c=surface(1440,1920),random=rng(271)
  c.scale(.4,.4);c.translate(1080,2010)
  c.fillStyle=texture(c,'materials',0,361)
  c.fillRect(-1080,-2010,3600,4800)
  const trees=[]
  function grove(x,y,w,h,min,max){
    for(let i=x;i<x+w;i+=min*.54){
      const tile=[0,0,1,2,3,5,5][Math.floor(random()*7)]
      trees.push({x:i+random()*56,y:y+random()*h,h:min+random()*(max-min),tile})
    }
  }
  for(let y=-1940;y<-850;y+=215)grove(-1150,y,3790,90,315,520)
  c.fillStyle=texture(c,'materials',2,457)
  c.fillRect(-1080,-760,3600,515)
  for(let x=-1120;x<2710;x+=165){
    sprite(c,'banks',2,x,-734,182,53)
    sprite(c,'banks',random()>.8?4:3,x,-763,179,48)
    sprite(c,'banks',5,x,-224+random()*30,197,66)
  }
  c.save();c.globalAlpha=.26;c.translate(823,-1031);c.scale(1,-.65)
  sprite(c,'districtProps',2,0,-832,329,159)
  c.restore()
  sprite(c,'districtProps',2,823,-493,329,159)
  grove(-1260,-175,4040,98,230,405)
  for(let y=20;y<820;y+=183){
    grove(-1210,y,1380,93,361,552)
    grove(1262,y,1430,117,347,538)
  }

  c.fillStyle=texture(c,'stones',0,470)
  c.fillRect(-1080,1159,3600,396)
  for(let x=-1080;x<=2600;x+=150){
    sprite(c,'banks',2,x,1180,169,52)
    sprite(c,'banks',3,x,1582,181,70)
    if(x<524||x>915)sprite(c,'banks',random()>.65?4:3,x,1161,181,55)
  }
  for(const x of [126,471,970,1317])sprite(c,'banks',1,x,1010,358,84)
  for(let i=0;i<3;i++)sprite(c,'details',4,717+Math.sin(i*3)*33,895+i*142,153,159)
  sprite(c,'details',7,470,1074,185,141)
  sprite(c,'details',6,1001,1061,162,143)
  for(let y=1800;y<3200;y+=238)grove(-1310,y,4060,169,420,662)
  trees.sort((a,b)=>a.y-b.y)
  for(const t of trees){
    oval(c,t.x,t.y,t.h*.35,t.h*.098,'#2748343a')
    sprite(c,'trees',t.tile,t.x,t.y,t.h,t.h)
  }
  const shade=c.createLinearGradient(0,-1400,0,2280)
  shade.addColorStop(0,'#233935b5');shade.addColorStop(.49,'#2339355c');shade.addColorStop(1,'#233935b5')
  c.fillStyle=shade;c.fillRect(-1080,-2010,3600,4800)
  return c.canvas
}
export function backdrop(wall=1,floor=1,night=false){
  const {w,h}=roomBox,c=surface(w+580,h+193)
  c.translate(290,0)
  for(let i=-7;i<=7;i++)if(Math.abs(i)>1)sprite(c,'banks',3,w/2+i*120,h+34,176,74)
  c.shadowColor='#301d1ace';c.shadowBlur=25;c.shadowOffsetY=13
  c.drawImage(room(wall,floor,night),0,0)
  c.shadowColor='transparent'
  for(const [x,y,size,i] of [[-73,79,301,5],[90,133,255,0],[w-89,138,219,0],[w+99,73,331,1]])
    sprite(c,'trees',i,x,h+y,size,size)
  return c.canvas
}
