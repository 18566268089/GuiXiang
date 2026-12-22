import {img,sprite,drawCrop} from '../shared/artwork.mjs'
import {texture,trails,stroke as dab,smudge,dapple} from '../shared/landscape.mjs'
import {rng} from '../shared/terrain.mjs'

const {sin,cos,PI}=Math
const forest={
 street:[1,0,3,1],school:[5,1,0,5],wharf:[3,0,1,3],
 station:[1,0,5,0],home:[1,0,3,5],hill:[4,3,3,4],farm:[3,0,2,0],center:[1,5,0,3],town:[1,3,0,5]
}
function border(c,a,zone,rand){
 const kinds=forest[zone]
 // 后山与田垄在老屋的正北、正南。沿小径给交界处留出空隙。
 const open=(x,y)=>a.lanes.some(path=>path.some(([u,v])=>Math.abs(u-x)<139&&Math.abs(v-y)<180))
 for(const side of [-1,1]){
  for(let x=12;x<a.w+70;x+=112){
   const y=side<0?0:a.h
   if(open(x,y))continue
   const h=187+rand()*83
   const foot=(side<0?82:a.h+139)+rand()*47
   sprite(c,'trees',kinds[Math.floor(rand()*kinds.length)],x,foot,h,h)
   sprite(c,'banks',3,x-31,foot+4,149,34)
  }
  for(let y=203;y<a.h+88;y+=139){
   const x=side<0?2:a.w
   if(open(x,y))continue
   const h=188+rand()*58
   sprite(c,'trees',kinds[Math.floor(rand()*kinds.length)],x,y,h,h)
   sprite(c,'banks',4,x,y+18,155,35)
  }
 }
}
function daisies(c,x,y,w,rand){
 for(let j=0;j<26;j++){
  const a=rand()*2*PI,r=rand()*w
  const u=x+cos(a)*r,v=y+sin(a)*r*.52
  dab(c,u,v+3,2.2,4.4,'#7d9255b0',-.6)
  dab(c,u+2,v+4,1.7,3.7,'#547047ab',.74)
  if(rand()<.48)continue
  dab(c,u,v,2.8,2.3,j%4?'#fff7d9cb':'#ed9b83d3',-.2)
  dab(c,u,v,1.2,1.2,'#c28a34dc')
 }
}
function water(c,pond,rand){
 const [cx,cy,rx,ry]=pond
 const point=(a,offset)=>[cx+(rx+offset)*cos(a),cy+(ry+offset)*sin(a)]
 dab(c,cx,cy,rx+10,ry+11,'#b1996d')
 dab(c,cx,cy,rx,ry,texture(c,'materials',2,364))
 dab(c,cx,cy,rx,ry,'#20605522')
 // 用轮廓切线旋转石岸，同一椭圆也供移动判定。
 for(let i=0;i<22;i++){
  const a=i*2*PI/22,[x,y]=point(a,0)
  c.save();c.translate(x,y)
  c.rotate(Math.atan2(ry*cos(a),-rx*sin(a)))
  sprite(c,'banks',2,0,11,66,19)
  c.restore()
  if(i===0||i%3===2)continue
  const [u,v]=point(a,9)
  sprite(c,'banks',i%4?5:4,u,v+11,65+rand()*32,28+rand()*14)
 }
 for(const [angle,size] of [[.15,48],[.54,33],[1.8,47],[2.12,26],[3.18,34],[4.24,40]]){
  const [x,y]=point(angle,-20)
  dab(c,x,y,size*.54,size*.14,'#2b5257a1')
  sprite(c,'crops',3,x,y+10,size,size*.73)
 }
}
function mountain(c,rand){
 // 竹坡上的石阶有两处缺口，拾取点旁保留亮土和浅草。
 for(const [x,y] of [[98,401],[206,401],[453,407],[713,423],[840,442],[1043,448],[1157,451]]){
  smudge(c,x+5,y+23,61,16,'#46504357',rand)
  sprite(c,'banks',2,x,y+14,128,44)
  sprite(c,'banks',2,x,y,137,38)
  sprite(c,'banks',3,x,y-18,146,38)
 }
 for(const [x,y] of [[322,429],[579,448],[919,464]])sprite(c,'details',4,x,y,89,82)
 for(const [x,y] of [[246,331],[460,377],[1024,496],[786,692],[443,730],[646,271],[265,565]]){
  sprite(c,'details',1,x,y,76,49)
  sprite(c,'banks',3,x-36,y+4,88,28)
  sprite(c,'details',2,x+34,y+11,36,26)
 }
}
function roadside(c,stone,rand){
 for(let i=0;i<84;i++){
  const x=i*7,y=446+x*.051
  dab(c,x,y,78+rand()*10,66+rand()*9,stone)
 }
 smudge(c,675,405,190,46,stone,rand,130)
 dab(c,685,415,177,53,stone)
 for(let i=0;i<9;i++)sprite(c,'banks',2,i*60,381+i*3.4,70,17)
}
function marketStreet(c,stone,rand){
 // 车站前是贯通东西的石板街，南边的土路仍然能绕回车站。
 for(const [x,y,w,h] of [[416,490,295,112],[878,465,218,89],[1223,785,180,68]]){
  smudge(c,x,y,w,h,stone,rand,140)
  dab(c,x,y,w*.92,h*.92,stone)
 }
 c.lineCap='round'
 c.strokeStyle=stone;c.lineWidth=117
 c.beginPath();c.moveTo(166,527)
 c.bezierCurveTo(460,532,702,489,937,511)
 c.quadraticCurveTo(1164,522,1366,457)
 c.stroke()
 for(let i=0;i<18;i++){
  const x=160+i*72,y=592-31*sin(i*.137)
  if(i<4||i===7||i===8||i===12||i>13)continue
  sprite(c,'banks',2,x,y,76,19)
 }
}
function meadow(c,zone,a){
 const rand=rng(a.seed)
 const turf=texture(c,'materials',0,435)
 c.fillStyle=turf;c.fillRect(0,0,a.w,a.h)
 c.fillStyle=texture(c,zone==='hill'?'fields':'materials',0,263)
 c.globalAlpha=zone==='hill'?.65:.38
 c.fillRect(0,0,a.w,a.h);c.globalAlpha=1
 for(let i=0;i<37;i++){
  const x=rand()*a.w,y=rand()*a.h
  smudge(c,x,y,65,34,i%2?'#325d4f1a':'#f6e7ad2a',rand)
  daisies(c,x,y,37,rand)
 }
 const stone=texture(c,'stones',0,297)
 const earth=texture(c,'materials',1,358)
 const houses=a.buildings.map(([,,x,y,w])=>({x,y,w,id:zone==='town'?'street':''}))
 trails(c,earth,stone,turf,rand,a.lanes,houses)
 if(zone==='town')marketStreet(c,stone,rand)
 if(zone==='station')roadside(c,stone,rand)
 if(zone==='hill')mountain(c,rand)
 if(a.pond)water(c,a.pond,rand)
 for(const {x,y,w} of houses){
  smudge(c,x+15,y-1,w*.49,30,'#58483b4c',rand,87)
  sprite(c,'details',4,x,y+50,69,58)
  sprite(c,'details',6,x-w*.41,y+13,74,55)
  sprite(c,'details',5,x+w*.29,y+11,41,42)
 }
 for(const [sheet,index,x,y,w] of a.props){
  dab(c,x+6,y-1,w*.47,sheet==='banks'?5:8,'#53452f3b')
  if(sheet==='banks')sprite(c,'banks',index===1?4:3,x-w*.19,y+10,w*.72,w*.18)
 }
 for(const [x,y,tile,h] of a.trees){
  dapple(c,{x,y,tile,h},'春',rand)
  sprite(c,'banks',rand()>.75?4:3,x-24,y+17,123,29)
  daisies(c,x+47,y+14,30,rand)
 }
 border(c,a,zone,rand)
 if(zone==='farm'){
  for(const [x,y] of [[720,715],[479,703],[508,361],[727,394],[431,493],[803,524]]){
   sprite(c,'banks',3,x,y,91,29)
  }
  for(let i=0;i<6;i++){
    const x=463+i*56,y=733
    sprite(c,'details',3,x,y,31,31)
  }
 }
 if(a.ground){c.save();a.ground(c,a,rand);c.restore()}
}

function interior(c,a,night){
 // 仅裁出原图老屋的墙与地板。庭院的方向由门垫朝向表示。
 const w=img.rooms.width/2,h=img.rooms.height/2,sill=Math.round(h*.395)
 c.drawImage(img.rooms,3,3,w-6,sill,0,0,a.w,150)
 c.drawImage(img.rooms,3,sill+3,w-6,h-sill-6,0,150,a.w,a.h-150)
 // 窗棂和木板在原画宽度 800 的坐标下绘制，随墙面等比横移。
 c.save();c.scale(a.w/800,1)
 if(night){
  for(const x of [82,535]){
   c.fillStyle='#14254fc2'
   c.fillRect(x,32,197,91)
   for(let j=0;j<14;j++)dab(c,x+8+j*14,38+j*23%77,1.2,1.1,'#fffcd6bc')
   for(const u of [x+1,x+57,x+141,x+194]){
    c.fillStyle='#553c32';c.fillRect(u,31,4,94)
   }
  }
  // 原画有窗棂落在地板上的日影。入夜时局部压暗，让提灯成为主要光源。
  const twilight=c.createLinearGradient(0,155,0,394)
  twilight.addColorStop(0,'#24234592');twilight.addColorStop(1,'#2823440a')
  c.fillStyle=twilight;c.fillRect(0,155,800,240)
 }
 for(let i=0;i<3;i++){
  const y=71+i*18
  c.fillStyle='#5c3f30';c.fillRect(78,y,204,18)
  drawCrop(c,'materials',649+i*24,686+i*53,490,54,79,y,202,16)
  for(const x of [88,273])dab(c,x,y+7,1.9,1.8,'#604332')
 }
 c.restore()
 for(const [,,x,y,w] of a.props)dab(c,x+6,y-3,w*.48,10,'#482d2247')
 const door=a.points.find(q=>q.id==='go-home')
 c.save();c.translate(door.x,door.y)
 c.fillStyle='#5c7668';c.strokeStyle='#fee4a9';c.lineWidth=2
 c.beginPath();c.roundRect(-59,-18,118,49,4);c.fill();c.stroke()
 c.beginPath()
 for(const x of [-55,47])for(let y=-13;y<31;y+=5){
  c.moveTo(x,y);c.lineTo(x+8,y-1)
 }
 c.moveTo(-16,2);c.lineTo(0,13);c.lineTo(16,2)
 c.stroke();c.restore()
}

// 从室内看见的院子沿用屋外地表和树木，出门小径与门垫对齐。
function courtyard(home,night){
 const canvas=document.createElement('canvas')
 canvas.width=home.w;canvas.height=home.h
 const c=canvas.getContext('2d')
 meadow(c,'home',home)
 for(const [sheet,i,x,y,w,h] of home.props)if(sheet==='banks'&&i!==6)sprite(c,sheet,i,x,y,w,h)
 for(const [x,y,i,h] of home.trees)sprite(c,'trees',i,x,y,h*1.02,h)
 c.fillStyle=night?'#111b3fc4':'#203c326e'
 c.fillRect(0,0,home.w,home.h)
 return canvas
}

// 静景只保留当前地图，安卓端切区时可回收旧地表和多种纹理。
let cache
export function paintFloor(c,zone,a,night,home){
 const edge=zone==='room'?32:0
 if(cache?.zone!==zone||cache.night!==night){
  const canvas=document.createElement('canvas')
  canvas.width=a.w+2*edge;canvas.height=a.h+2*edge
  const layer=canvas.getContext('2d')
  layer.imageSmoothingQuality='high'
  if(zone==='room'){
   layer.translate(edge,edge)
   layer.shadowColor='#301d1ade';layer.shadowBlur=22;layer.shadowOffsetY=9
   layer.fillStyle='#603e29';layer.fillRect(0,0,a.w,a.h)
   layer.shadowColor='transparent'
   interior(layer,a,night)
  }else meadow(layer,zone,a)
  cache={zone,night,canvas}
 }
 if(zone==='room'){
  const yard=cache.yard??=courtyard(home,night)
  const [,,x,y]=home.buildings[0],m=c.getTransform()
  const cx=a.w/2,cy=a.h
  // 超宽屏和竖屏也让院子铺到画布边缘，室内层保持原来的世界坐标。
  const k=Math.max(2.05,(m.e/m.a+cx)/x,((c.canvas.width-m.e)/m.a-cx)/(home.w-x),
   (m.f/m.d+cy)/y,((c.canvas.height-m.f)/m.d-cy)/(home.h-y))
  c.drawImage(yard,cx-x*k,cy-y*k,home.w*k,home.h*k)
 }
 c.drawImage(cache.canvas,-edge,-edge)
}
