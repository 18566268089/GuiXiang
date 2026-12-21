import {sprite} from './artwork.mjs'
import {texture,grass,stroke as dab} from './landscape.mjs'
import {rng} from './terrain.mjs'
import {estuary,hill} from './districts-layout.mjs'

const {sin,cos,PI}=Math
function surface(w,h){
 const node=document.createElement('canvas')
 node.width=w;node.height=h
 return node
}
export {dab}
export function strip(c,points,ink,width){
 c.beginPath()
 for(const p of points)c.lineTo(...p)
 c.strokeStyle=ink;c.lineWidth=width;c.stroke()
}
export function cover(c,points,fill){
 c.beginPath()
 for(const p of points)c.lineTo(...p)
 c.closePath();c.fillStyle=fill;c.fill()
}
function flecks(c,random,x,y,w,h,tone,count=24){
 for(let i=0;i<count;i++){
  const t=random()*PI*2,r=Math.sqrt(random())
  dab(c,x+w*r*cos(t),y+h*r*sin(t),2+random()*9,1+random()*2,tone,-.4+random()*.2)
 }
}
function pave(c,a,rand,soil,stone){
 const paint=a.id==='dye'||a.id==='school'?stone:soil
 for(const line of a.road){
  const wide=a.id==='station'&&line===a.road[0]
  const radius=wide?69:a.id==='post'?39:49
  strip(c,line,wide?stone:paint,radius*2)
  for(let i=1;i<line.length;i++){
   const [x,y]=line[i-1],dx=line[i][0]-x,dy=line[i][1]-y,L=Math.hypot(dx,dy)
   for(let j=0;j<L;j+=7){
    const u=x+j*dx/L,v=y+j*dy/L,r=radius+rand()*9+sin(j*.04)*4
    dab(c,u,v,r*1.12,r,wide?stone:paint)
    for(const k of [-1,1]){
     const b=u+k*dy/L*r,d=v-k*dx/L*r
     flecks(c,rand,b,d,14,10,wide?stone:paint,6)
     dab(c,b+rand()*5,d-1,6,1.4,'#ffe3a888',-.28)
    }
   }
  }
 }
 for(const [x,y,w,h] of a.yards){
  dab(c,x,y,w,h,stone)
  for(let n=0;n<100;n++){
   const angle=rand()*PI*2,k=rand()*.11+.87
   dab(c,x+w*cos(angle)*k,y+h*sin(angle)*k,9+rand()*19,5+rand()*10,stone,-.18)
  }
  flecks(c,rand,x,y,w,h,'#ffe7b250',50)
 }
}

// 两岸的石砌边沿始终随河道走，通行边界与水面相差一个脚掌的距离。
function waterways(c,a,season,rand){
 const {channel:w}=a
 const water=texture(c,'materials',2,361)
 const samples=Array.from({length:207},(_,i)=>i*6-8)
 const edge=side=>samples.map(y=>[w.x(y)+side*w.r,y])
 const channel=edge(1).concat(edge(-1).reverse())
 cover(c,channel,water)
 cover(c,channel,'#18595321')
 if(a.dock){
  const inlet=Array.from({length:177},(_,i)=>[i*10-30,estuary(i*10-30)])
  const bay=inlet.concat([[a.w+25,a.h+10],[-30,a.h+10]])
  cover(c,bay,water);cover(c,bay,'#24686928')
  for(let x=0;x<a.w+40;x+=85){
   if(x>327&&x<529||Math.abs(x-w.x(792))<w.r+10)continue
   const y=estuary(x)
   c.save();c.translate(x,y);c.rotate(Math.atan2(estuary(x+40)-estuary(x-40),80))
   sprite(c,'banks',2,0,14,103,25);c.restore()
   if(season!=='冬')sprite(c,'banks',x%2?3:5,x,y+6,95,32)
  }
  const [l,r,t,b]=a.dock
  // 通往渡船的短栈道。纵向木板与原图集中的横向木桥在脚下形成区别。
  c.fillStyle='#284f476b';c.fillRect(l+4,t+30,r-l+5,b-t-15)
  c.save();c.beginPath();c.rect(l,t,r-l,b-t);c.clip()
  for(let y=t;y<b+15;y+=85)sprite(c,'banks',7,(l+r)/2,y+95,r-l+17,108)
  c.restore()
  for(const x of [l,r])for(let y=t+15;y<=b;y+=68){
   c.fillStyle='#795948';c.fillRect(x-5,y-14,10,22)
   dab(c,x,y-15,6,4,'#e1b488')
  }
 }
 for(const dir of [-1,1]){
  for(let y=-20;y<(a.dock?795:a.h+60);y+=72){
   const x=w.x(y)+w.r*dir
   c.save();c.translate(x,y);c.rotate(Math.atan2(68,w.x(y+34)-w.x(y-34)))
   sprite(c,'banks',2,0,14,98,28)
   c.restore()
   if(season!=='冬'&&rand()<.76)sprite(c,'banks',rand()>.5?5:3,x+dir*21,y+5,104,31)
  }
 }
 const y=w.bridge,x=w.x(y)
 dab(c,x,y+15,w.r+59,68,'#3c443a65')
 sprite(c,'banks',0,x,y+69,w.r*2+88,143)
}

// 山脊南侧是一层层山谷。崖口退进的位置使用与通行检测相同的高度曲线。
function ridge(c,a,rand,season){
 const edge=Array.from({length:203},(_,i)=>[i*9-22,hill(i*9-22)+212])
 c.save()
 c.beginPath()
 for(const p of edge)c.lineTo(...p)
 c.lineTo(a.w,a.h);c.lineTo(0,a.h);c.closePath();c.clip()
 c.fillStyle=season==='冬'?'#e6e4db':'#f5e7c9';c.fillRect(0,0,a.w,a.h)
 const tones=season==='冬'?['#c7cfce','#a6b6be','#849da4','#687d7d']:['#c8d6bd','#abc1ac','#8eab93','#647f71']
 for(let j=0;j<4;j++){
  const line=[]
  for(let x=-13;x<=a.w+16;x+=8){
   const y=667+j*89+54*sin(x*.012+j*2)+102*sin(x*.005+j*1.8)+rand()*8
   line.push([x,y])
  }
  cover(c,line.concat([[a.w+10,a.h],[-10,a.h]]),tones[j])
  for(const [x,y] of line)flecks(c,rand,x,y+15,11,15,tones[j],8)
  for(let i=0;i<19;i++)dab(c,rand()*a.w,720+j*79+rand()*82,45+rand()*165,3+rand()*8,'#fff5d648',-.034)
 }
 for(const [x,y] of edge){
  const h=28+rand()*42
  dab(c,x,y+12,24,h,'#85816d',-.18)
  dab(c,x,y+2,14,rand()*h*.82,'#b9ae88',-.23)
  flecks(c,rand,x,y+8,12,22,'#eee1af5a',6)
 }
 c.restore()
 for(let i=0;i<edge.length;i+=9){
  const [x,y]=edge[i]
  c.save();c.translate(x,y);c.rotate(Math.atan2(hill(x+38)-hill(x-38),76))
  sprite(c,'banks',2,0,12,122,31)
  if(season!=='冬')sprite(c,'banks',3,0,7,120,35)
  c.restore()
 }
}
function playground(c){
 // 石灰粉跳房格与地上的小脚印。
 c.save();c.translate(525,485);c.rotate(-.11)
 let y=0
 for(const n of [1,2,1,1,2,1]){
  for(let i=0;i<n;i++){
   const x=(i-n/2)*32
   strip(c,[[x,y],[x+32,y+1],[x+31,y+22],[x,y+23],[x,y]],'#fff7e0ce',1.9)
   dab(c,x+16,y+11,5,7,'#d1836950',-.2)
  }
  y+=23
 }
 c.restore()
 strip(c,[[627,550],[694,547],[750,551]],'#fff4db8c',2)
}

export function districtGround(a,season){
 const base=surface(a.w,a.h),c=base.getContext('2d')
 c.lineCap=c.lineJoin='round'
 const rand=rng(a.seed)
 c.fillStyle=texture(c,...grass[season],396);c.fillRect(0,0,a.w,a.h)
 c.globalAlpha=.32;c.fillStyle=texture(c,...grass[season],223);c.fillRect(0,0,a.w,a.h);c.globalAlpha=1
 pave(c,a,rand,texture(c,'materials',1,376),texture(c,'stones',0,242))
 if(a.channel)waterways(c,a,season,rand)
 if(a.id==='post')ridge(c,a,rand,season)
 if(a.id==='school')playground(c)
 for(const [x,y,tile,h] of a.trees){
  for(let i=0;i<32;i++){
   const angle=rand()*PI*2,s=rand()*h
   dab(c,x+16+cos(angle)*s*.36,y+9+sin(angle)*s*.14,12+rand()*18,5+rand()*10,'#29463418',-.46)
  }
  flecks(c,rand,x+32,y+9,h*.45,h*.17,'#fff5cb73')
  if(tile===1&&season==='春')flecks(c,rand,x+25,y+25,h*.39,h*.23,'#ffc8cfab',58)
  if(season!=='冬'&&rand()<.63)sprite(c,'banks',rand()>.52?3:4,x-15,y+15,100,31)
 }
 for(const [key,,x,y,w,h] of a.furniture){
  dab(c,x+4,y-5,w*.48,h*.073+3,'#573d2837')
  if(key==='district'){
   dab(c,x+11,y-12,w*.46,26,'#563c272f')
   if(season!=='冬')for(const side of [-1,1])sprite(c,'banks',4,x+side*w*.52,y+3,85,27)
  }
 }
 return base
}
