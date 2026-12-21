import {sprite} from './artwork.mjs'
import {texture,stroke,smudge} from './landscape.mjs'
import {streamX,tide} from './travel-map.mjs'
import {households} from './travel-data.mjs'

const {sin,cos,PI}=Math
function bridge(c,a,season,rand){
 for(const [half,col] of [[104,'#b09873'],[94,texture(c,'materials',2,326)],[94,a.id==='valley'?'#17697436':'#69978321']]){
  c.beginPath()
  for(let y=0;y<=a.h+5;y+=5)c.lineTo(streamX(y)+half,y)
  for(let y=a.h+5;y>=0;y-=5)c.lineTo(streamX(y)-half,y)
  c.closePath();c.fillStyle=col;c.fill()
 }
 for(let y=-22;y<a.h+70;y+=83)for(const d of [-1,1]){
  const x=streamX(y)+94*d
  c.save();c.translate(x,y);c.rotate(PI*.5-.33*cos(y*.006))
  sprite(c,'banks',2,0,14,116,31);c.restore()
  if(rand()<.84&&season!=='冬')sprite(c,'banks',season==='秋'?5:3,x+d*21,y+6,93,32)
 }
 for(const y of [578,971]){
  const x=streamX(y)
  stroke(c,x,y+28,128,44,'#3e584955')
  sprite(c,'banks',0,x,y+68,287,143)
 }
}
function pier(c,x,y,w,h){
 stroke(c,x+6,y+h-6,w*.55,14,'#3e634b4f')
 sprite(c,'thresholds',3,x,y+h,w*1.13,h+8)
}
function pond(c,season,rand){
 const x=857,y=679
 stroke(c,x,y,357,196,'#9b895e')
 stroke(c,x,y,349,187,texture(c,'materials',2,346))
 stroke(c,x,y,349,187,'#236e7824')
 for(let i=0;i<28;i++){
  const t=i*PI/14,u=x+349*cos(t),v=y+187*sin(t)
  c.save();c.translate(u,v);c.rotate(Math.atan2(187*cos(t),-349*sin(t)))
  sprite(c,'banks',2,0,12,121,29);c.restore()
  if(season!=='冬'&&rand()<.86)sprite(c,'banks',season==='秋'?5:3,u,v+14,92,41)
 }
 if(season!=='冬')for(let i=0;i<54;i++){
  const u=673+cos(i*2.7)*76+rand()*39,v=654+sin(i*3.02)*55+rand()*48
  stroke(c,u,v,14,6,i%2?'#3b806a':'#7b9d4d',-.12)
  stroke(c,u,v-2,10,4,'#b2c46e',-.12)
  if(i%9===0&&season==='夏')for(let k=-2;k<=2;k++)stroke(c,u+3*k,v-10+Math.abs(k),3,7,'#f6bbbc',k*.5)
 }
 pier(c,854,461,85,172)
 sprite(c,'districtProps',2,1024,708,192,92)
}
function beach(c,a,rand){
 for(const [offset,col] of [[-98,texture(c,'materials',1,235)],[-93,'#ffe8b66c'],[-13,'#c4a17264'],[0,texture(c,'materials',2,355)],[0,'#00638c42']]){
  c.beginPath();c.moveTo(0,a.h)
  for(let x=0;x<=a.w;x+=5)c.lineTo(x,tide(x)+offset)
  c.lineTo(a.w,a.h);c.closePath();c.fillStyle=col;c.fill()
 }
 for(let i=0;i<560;i++){
  const x=rand()*a.w,y=tide(x)
  stroke(c,x,y-12-rand()*79,1+rand()*3,.9+rand()*1.7,i%2?'#fff7daab':'#a4785559',-.48)
  stroke(c,x,y+rand()*12,6+rand()*14,1.1+rand()*3,'#f1fff8c1',i%2?.08:-.09)
 }
 pier(c,880,787,116,241)
 sprite(c,'districtProps',2,a.id==='coast'?1064:695,1013,227,109)
 for(const x of [155,1343,1465,1593,251])sprite(c,'banks',2,x,tide(x)+5,153,35)
}
function teaRows(c,season){
 const soil=texture(c,'fields',3,258)
 for(const [x,y,n] of [[325,532,7],[1000,793,8],[1066,849,7],[323,815,4]]){
  c.fillStyle=soil;c.beginPath();c.roundRect(x,y,n*48,58,30);c.fill()
  for(let i=0;i<n;i++)sprite(c,'crops',season==='冬'?6:5,x+23+i*48,y+50,61,63)
 }
}
function wire(c,x,y,w,t,items){
 c.fillStyle='#86532f';c.fillRect(x-3,y-80,6,80);c.fillRect(x+w-3,y-80,6,80)
 c.beginPath();c.moveTo(x,y-76);c.quadraticCurveTo(x+w/2,y-55,x+w,y-76);c.lineWidth=2;c.strokeStyle='#683d22';c.stroke()
 for(let i=1;i<=items;i++){
  const p=i/(items+1)
  c.save();c.translate(x+w*p,y-76+42*p*(1-p));c.rotate(.06*sin(t+2*i))
  c.fillStyle=['#c64f33','#f9de9e','#3b7a69','#557495'][i%4]
  c.fillRect(-12,0,24,34);c.fillStyle='#fff6ce';c.fillRect(-12,25,24,3)
  c.fillStyle='#834129';c.fillRect(-6,-4,3,7);c.fillRect(4,-4,3,7)
  c.restore()
 }
}
export function paintRegional(c,a,season,rand){
 c.save()
 switch(a.id){
 case 'pond':pond(c,season,rand);break
 case 'willow':case 'valley':bridge(c,a,season,rand);break
 case 'coast':case 'island':beach(c,a,rand);break
 case 'terrace':teaRows(c,season);break
 case 'orchard':
  for(let i=0;i<13;i++){
   const x=195+i*41,y=820+sin(i)*19
   if(season!=='冬')sprite(c,'banks',season==='秋'?5:4,x,y,97,27)
  }
  for(const x of [1080,1268,1481])sprite(c,'banks',4,x,587,178,43)
  break
 case 'kiln':
  for(let i=0;i<17;i++)smudge(c,709+rand()*507,718+rand()*205,83,47,'#b36f4b24',rand,18)
  for(const x of [388,708,1157,1468])sprite(c,'details',1,x,904,87,56)
  break
 case 'county':
  for(const x of [206,565,1012,1462])sprite(c,'banks',4,x,517,142,37)
  break
 case 'alley':
  for(const [x,y] of [[1158,681],[429,710],[543,967],[1130,352]])sprite(c,'banks',4,x,y,131,37)
  break
 }
 c.restore()
}
function shimmer(c,a,t){
 const stream=a.id==='willow'||a.id==='valley'
 for(let i=0;i<63;i++){
  let x,y
  if(stream){
   y=(i*137+t*11)%a.h;x=streamX(y)+sin(i*7)*76
   if(Math.abs(y-578)<78||Math.abs(y-971)<78)continue
  }else if(a.id==='pond'){
   x=857+cos(i*1.81)*300*sin(i*.6);y=679+sin(i*1.81)*158
   if(x>806&&x<902&&y<652||x>914&&y<722&&y>604)continue
  }else{
   x=i*139%a.w;y=tide(x)+21+i*47%258+sin(t*1.1+i)*5
   if(x>565&&x<1190&&y<1038)continue
  }
  stroke(c,x,y,5+sin(t*1.8+i)*3,1.2,'#f0ffffac')
 }
}
function egret(c,x,y,t){
 const tilt=sin(t+.01*x)
 for(const d of [-1,1]){
  c.fillStyle='#895a3c';c.fillRect(x+d*3,y-19,1.3,18)
 }
 stroke(c,x,y-18,14,7,'#fffcec',-.15)
 stroke(c,x-8,y-24,3.5,11,'#fffbea',-.22+tilt*.13)
 stroke(c,x-10-tilt*2,y-34,6,4,'#fffef0')
 stroke(c,x-17-tilt*2,y-34,8,1.5,'#a66319')
 stroke(c,x-11-tilt*2,y-35,1.2,1.2,'#614230')
}
export function regionalLife(c,a,s,time,add,labels){
 const id=a.id,works=s.town?.works||{}
 const record=s.travel?.records||{}
 if(['pond','willow','valley','coast','island'].includes(id))shimmer(c,a,time)
 const spot=a.objects.find(o=>o.type==='visit'),{x,y}=spot
 const done=record[id]?.day===s.days
 labels.push([spot.label+(done?' · 明日再来':''),x,y-58,false,.89])
 if(!done)add(y-23,()=>{
  c.save();c.translate(x,y-29+sin(time*2)*2);c.rotate(PI/4)
  c.fillStyle='#fff8d8';c.fillRect(-6,-6,12,12);c.strokeStyle='#a76730';c.lineWidth=2;c.strokeRect(-6,-6,12,12);c.restore()
 })
 for(const b of a.buildings){
  const r=record[b.room]
  if(!r||r.day===s.days||(!r.batch&&!households[b.room]))continue
  add(b.y+1,()=>{
   c.save();c.translate(b.x+45,b.y-12);c.rotate(.1)
   c.fillStyle='#80482e';c.fillRect(-14,-10,28,20)
   c.fillStyle='#fff8d9';c.fillRect(-13,-9,26,18)
   c.strokeStyle='#ad7558';c.lineWidth=1;c.beginPath();c.moveTo(-13,-9);c.lineTo(0,2);c.lineTo(13,-9);c.stroke()
   stroke(c,0,1,3,3,'#ae3420');c.restore()
  })
 }
 if(id==='pond'){
  add(730,()=>{const y=715+sin(time*2)*3;stroke(c,879,y,12,3,'#d9fff87b');stroke(c,879,y-4,3,6,'#ea6549')})
  if(works.pavilion)add(873,()=>sprite(c,'thresholds',5,1052,873,136,128))
  for(const [u,v] of [[555,672],[616,786]])add(v,()=>egret(c,u,v,time))
 }
 if(id==='valley'){
  add(794,()=>wire(c,348,794,106,time,3))
  add(530,()=>{sprite(c,'details',1,599,521,86,54);sprite(c,'details',1,692,538,55,36)})
 }
 if(id==='alley')add(682,()=>wire(c,1071,682,208,time,6))
 if(id==='willow')add(689,()=>wire(c,1174,690,196,time,5))
 if(id==='coast'||id==='island'){
  for(const [u,v] of [[342,843],[1571,872],[1190,843],[660,821]])add(v,()=>egret(c,u,v,time))
  if(id==='coast'&&s.minute>=1020){
   add(424,()=>{
    const glow=c.createRadialGradient(1586,206,4,1586,206,95)
    glow.addColorStop(0,'#fffbc8ad');glow.addColorStop(1,'#fbe39900');stroke(c,1586,206,95,91,glow)
   })
  }
 }
 if(id==='orchard')add(928,()=>{
  for(const u of [572,638]){
   sprite(c,'thresholds',4,u,921,83,82)
   for(let j=0;j<4;j++)stroke(c,u-21+j*11+sin(time*2+j)*8,841+cos(time*3+j)*11,3.4,2,'#d28514')
  }
 })
 if(id==='terrace')add(667,()=>sprite(c,'crops',5,440,656,87,69))
 if(id==='county')add(588,()=>sprite(c,'banks',6,1071,588,83,64))
 if(id==='kiln'){
  add(847,()=>sprite(c,'details',1,972,847,63,42))
  if(works.kilnFire)add(963,()=>sprite(c,'benches',1,714,960,75,72))
 }
}
