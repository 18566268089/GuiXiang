import {W,H,RW,RH,buildings,bridges,paths,center,riverHalf,treeList,rng} from './terrain.mjs'
import {img,sprite} from './artwork.mjs'
import {roomView,additions} from './travel-rooms.mjs'
import {households,facilities} from './travel-data.mjs'

const {cos,sin,PI}=Math
const shore=(y,side)=>center(y)+side*riverHalf(y)
const grass={春:['materials',0],夏:['fields',0],秋:['fields',1],冬:['fields',2]}

function texture(c,name,index,size){
  const tile=document.createElement('canvas')
  tile.width=tile.height=2*size
  const source=img[name], side=source.width/(name==='stones'?1:2)
  const t=tile.getContext('2d')
  t.imageSmoothingQuality='high'
  // 镜像衔接边缘。第二层使用不同的比例和起点打散重复结构。
  for(let i=0;i<2;i++)for(let j=0;j<2;j++){
    t.setTransform(i?-1:1,0,0,j?-1:1,i*size*2,j*size*2)
    t.drawImage(source,side*(index%2)+6,side*Math.floor(index/2)+6,side-12,side-12,0,0,size,size)
  }
  return c.createPattern(tile,'repeat')
}
function stroke(c,x,y,w,h,col,r=0){
  c.beginPath();c.ellipse(x,y,w,h,r,0,PI*2)
  c.fillStyle=col;c.fill()
}
function smudge(c,x,y,rx,ry,col,rng,amount=32){
  // 有缺口的色块，让光斑停留在纹理上。
  c.beginPath()
  for(let i=0;i<amount;i++){
    const t=rng()*PI*2, k=Math.sqrt(rng()),a=x+k*cos(t)*rx,b=y+k*sin(t)*ry
    c.moveTo(a,b);c.ellipse(a,b,(.08+rng()*.27)*rx,(.07+rng()*.29)*ry,-.26+rng()*.35,0,PI*2)
  }
  c.fillStyle=col;c.fill()
}
function extensionDoors(c){
  for(const [x,y,,k] of additions){
    stroke(c,x+3,y,46,9,'#4629143b')
    const [i,w,h]={attic:[0,92,101],studio:[1,76,119],greenhouse:[2,94,109]}[k]
    sprite(c,'thresholds',i,x,y,w,h)
  }
}
function indoorDetails(c,room){
  const family=households[room]
  if(family){
    // 每一家有不同配色和朝向的编织席。海岸住家沿用海景窗。
    const i=family.index,flip=i%2
    c.save();c.translate(flip?473:327,332)
    c.globalAlpha=.73
    c.fillStyle=['#ac644b','#317e74','#8d9d6b','#54708b','#c7985a','#b47675','#825746','#a28559'][i%8]
    const a=127+i%7*9,b=40+i%3*5
    c.beginPath();c.roundRect(-a,-b,a*2,b*2,7);c.fill()
    c.strokeStyle='#f6e1ae';c.lineWidth=2.3;c.strokeRect(-a+7,-b+5,a*2-14,b*2-10)
    for(let n=0;n<8;n++)for(const d of [-1,1])c.fillRect((a-3)*d-4,-b+6+n*8,9,3)
    for(let j=-3;j<=3;j++){
      c.beginPath();c.moveTo(j*31-10,0);c.lineTo(j*31,-9);c.lineTo(j*31+10,0);c.lineTo(j*31,9);c.closePath();c.stroke()
    }
    c.restore()
  }
  if(room==='cinema'||room==='theatre'){
    c.fillStyle='#673521';c.fillRect(234,10,332,123)
    c.fillStyle='#ffefc8';c.fillRect(240,15,320,110)
    c.save();c.beginPath();c.rect(240,15,320,110);c.clip()
    for(let i=0;i<6;i++)stroke(c,220+78*i,127,82,41+i%3*11,i%2?'#b3c8a6':'#91b3ae')
    stroke(c,430,50,19,19,'#f9ac7e')
    sprite(c,'districtProps',2,395,126,121,54)
    c.restore()
    for(const x of [224,530])for(let i=0;i<5;i++){
     c.fillStyle=i%2?'#a44331':'#bc5535';c.fillRect(x+i*9,0,10,141-i%2*4)
    }
  }
  if(facilities[room]||room==='greenhouse'){
   const flag=['nursery','greenhouse','bakery'].includes(room)
   for(const x of [80,716]){
    if(flag)sprite(c,'details',6,x,156,105,68)
    else sprite(c,'details',5,x,146,40,51)
   }
  }
}
function roomFloor(c,room){
  const original=['home','street','tea','farm'].indexOf(room==='workshop'?'farm':room)
  const n=original<0?roomView(room):original, i=n%4
  const source=n<4?img.rooms:img.innerViews
  const w=source.width/2,h=source.height/2
  const x=i%2*w+3,y=Math.floor(i/2)*h+3
  // 将墙根对齐可通行区的上边界，地面的出口落在下面正中间。
  const sill=Math.round(h*.395)
  c.drawImage(source,x,y,w-6,sill,0,0,RW,150)
  c.drawImage(source,x,y+sill,w-6,h-sill-6,0,150,RW,RH-150)
  if(room==='home')extensionDoors(c)
  if(original<0)indoorDetails(c,room)
  c.beginPath();c.moveTo(343,472);c.lineTo(457,472);c.lineTo(466,515);c.lineTo(334,515);c.closePath()
  c.fillStyle='#6b7763';c.fill();c.strokeStyle='#e3c697';c.lineWidth=2.5;c.stroke()
  for(const side of [-1,1]){
    c.beginPath()
    for(let i=0;i<10;i++){c.moveTo(400+side*(49+i*.7),477+i*3.6);c.lineTo(400+side*(44+i*.7),477+i*3.6)}
    c.stroke()
  }
  c.strokeStyle='#fff2cd';c.lineWidth=3;c.beginPath();c.moveTo(387,490);c.lineTo(400,500);c.lineTo(413,490);c.stroke()
}

function trails(c,earth,stone,turf,rand,roads=paths,blocks=buildings){
  // 先穿过所有路段铺路，再在路肩点草。各段共享同一纹理原点。
  const fringe=[]
  function trail(points,fill,span){
    for(let i=0;i<points.length;i++){
      const [x,y]=points[i]
      stroke(c,x,y,span*1.12,span,fill)
      if(i===0)continue
      const [x0,y0]=points[i-1],L=Math.hypot(x-x0,y-y0)
      const dx=(x-x0)/L,dy=(y-y0)/L
      c.beginPath()
      for(let j=0;j<=L;j+=4){
        const a=x0+j*dx,b=y0+j*dy, r=span+6*sin(.029*j)+3*sin(.085*j)+rand()*6
        c.moveTo(a+r,b);c.ellipse(a,b,r*1.07,r,0,0,PI*2)
        const k=rand()<.5?-1:1
        fringe.push([a-k*dy*(r+4),b+k*dx*(r+4),fill])
      }
      c.fillStyle=fill;c.fill()
    }
  }
  for(const path of roads)trail(path,earth,44)
  for(const b of blocks){
    const urban=['market','street','square','tea','county','willow','alley'].includes(b.id)
    const mat=urban?stone:earth
    if(urban){
      const y=b.y+17,w=b.w*.57
      trail([[b.x-w*.56,y],[b.x+w*.56,y]],mat,65)
      smudge(c,b.x,y,w,68,mat,rand,115)
    }else{
      smudge(c,b.x,b.y+10,b.w*.48,60,mat,rand,135)
      stroke(c,b.x,b.y+15,75,56,mat)
    }
  }
  for(const [x,y,fill] of fringe){
    const r=rand()
    stroke(c,x,y,4+rand()*9,1.3+rand()*2.8,r<.88?fill:turf,-.38)
    if(r>.18)stroke(c,x+10,y+4,rand()*4+1,1.5,r>.69?'#f8e9b97a':'#92805961',-.33)
  }
}
function waterway(c,water,season,rand){
  const winter=season==='冬'
  function river(extent,fill){
    c.beginPath()
    for(let y=0;y<H+6;y+=5)c.lineTo(shore(y,1)+extent,y)
    for(let y=H+5;y>=0;y-=5)c.lineTo(shore(y,-1)-extent,y)
    c.closePath();c.fillStyle=fill;c.fill()
  }
  river(11,'#9a9375');river(0,water);river(0,'#40747122')
  for(const dir of [-1,1]){
    // 岸石顺着水流转向，花叶保持竖直生长。
    for(let y=-42;y<H+60;y+=74){
      const x=shore(y,dir)
      c.save();c.translate(x,y)
      c.rotate(Math.atan2(80,shore(y+40,dir)-shore(y-40,dir)))
      stroke(c,1,dir*5,58,16,'#244d484d')
      sprite(c,'banks',2,0,13,102,28)
      c.restore()
      const w=58+rand()*90
      if(!winter&&rand()<.73)sprite(c,'banks',rand()>.45?5:3,x+dir*21,y+12,w,w*.35)
      if(winter)smudge(c,x+dir*6,y,11,38,'#f5f1ecb3',rand,28)
    }
  }
  for(const y of bridges){
    const x=center(y)
    stroke(c,x,y+28,166,64,'#36494250')
    sprite(c,'banks',0,x,y+76,335,157)
  }
  stroke(c,1156,990,91,36,'#3446415a')
  sprite(c,'banks',7,1156,1026,185,100)
}
function dapple(c,t,season,rand){
  const {x,y,h}=t,wet=season==='冬'
  const cool=wet?'#7a829d2e':'#2a544337'
  smudge(c,x+21,y+4,h*.46,h*.17,cool,rand,54)
  smudge(c,x+31,y+8,h*.37,h*.115,cool,rand,48)
  stroke(c,x+7,y-1,h*.14,h*.044,'#533c2736')
  for(let i=0;i<21;i++){
    const a=x+(rand()-.28)*h,b=y+rand()*h*.34-h*.13
    stroke(c,a,b,2+rand()*10,1+rand()*3,i%4?'#fff3bd42':'#fcf2cf81',-.54)
  }
  if(t.tile===1&&season==='春'){
    for(let i=0;i<92;i++){
      const r=rand()*PI*2,f=rand()*.56
      stroke(c,x+h*f*cos(r)+39,y+h*f*sin(r)*.47+34,1+rand()*3,1+rand(),i%3?'#ffd0d0ab':'#fff2dfbb',rand()*3)
    }
  }
}
function garden(c,season,rand){
  const winter=season==='冬'
  for(const [x,y,w] of [[276,748,123],[728,675,199],[907,848,108],[322,957,160],[679,404,155],
    [1960,334,144],[760,1410,207],[2015,821,102],[2067,1057,179]]){
    sprite(c,'banks',1,x+w/2,y,w,Math.min(47,w*.26))
  }
  for(const [x,y,i,w] of [[383,750,6,83],[266,850,5,43],[789,329,8,76],[641,327,5,42],
    [1860,1247,8,58],[2031,806,6,90],[2312,810,5,54],[512,1297,6,83],[710,1298,5,50]]){
    if(winter&&i===6)continue
    sprite(c,'details',i,x,y,w,i===5?1.14*w:w*.78)
  }
  if(!winter){
    for(const [x,y,w] of [[785,690,135],[940,838,92],[346,965,108],[460,931,154],[393,768,112],
      [973,693,78],[164,845,182],[619,974,137],[631,414,131],[1120,882,143],[1994,827,135],[856,1385,170]]){
      const i=season==='秋'?5:rand()<.6?3:4
      sprite(c,'banks',i,x,y,w,w*.255)
    }
  }
}
// 只在进出房间和换季时绘制一次。视角、角色以及动态物件由 paint.mjs 合成。
export function ground(room,season){
  const base=document.createElement('canvas')
  base.width=room?RW:W;base.height=room?RH:H
  const c=base.getContext('2d')
  if(room){roomFloor(c,room);return base}
  const rand=rng(7746),green=grass[season]
  const turf=texture(c,...green,451)
  c.fillStyle=turf;c.fillRect(0,0,W,H)
  c.fillStyle=texture(c,...green,281);c.globalAlpha=.37;c.fillRect(0,0,W,H);c.globalAlpha=1
  const earth=texture(c,'materials',1,379),stone=texture(c,'stones',0,247)
  trails(c,earth,stone,turf,rand)
  waterway(c,texture(c,'materials',2,431),season,rand)
  for(const t of treeList)dapple(c,t,season,rand)
  for(const b of buildings){
    const {x,y,w,id}=b
    smudge(c,x+18,y-7,w*.46,23,'#5c463b3e',rand,90)
    if(id==='home'||id==='farm'||id==='tea')sprite(c,'details',4,x,y+44,70,50)
  }
  garden(c,season,rand)
  return base
}
export {texture,grass,trails,stroke,smudge,dapple}
