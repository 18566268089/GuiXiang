import {texture,grass,trails,stroke,smudge,dapple} from './landscape.mjs'
import {rng} from './terrain.mjs'
import {sprite} from './artwork.mjs'
import {stream} from './lanes.mjs'
import {paintRegional,regionalLife} from './travel-paint.mjs'

export function paintLane(a,season){
 const canvas=document.createElement('canvas'),c=canvas.getContext('2d')
 canvas.width=a.w;canvas.height=a.h
 const rand=rng(3101+a.h+a.hub[0])
 const turf=texture(c,...grass[season],451)
 c.fillStyle=turf;c.fillRect(0,0,a.w,a.h)
 c.fillStyle=texture(c,...grass[season],281);c.globalAlpha=.36;c.fillRect(0,0,a.w,a.h);c.globalAlpha=1
 const earth=texture(c,'materials',1,379),stone=texture(c,'stones',0,247)
 trails(c,['street','county','alley'].includes(a.id)?stone:earth,stone,turf,rand,a.trails,a.buildings)
 if(a.travel)paintRegional(c,a,season,rand)
 for(const [x,y,w] of a.fence){
  sprite(c,'banks',1,x+w/2,y,w,Math.min(47,w*.28))
  if(season!=='冬')sprite(c,'banks',season==='秋'?5:3,x+w*.38,y+9,w*.75,w*.17)
 }
 for(const t of a.trees)dapple(c,t,season,rand)
 for(const b of a.buildings){
  const {x,y,w}=b
  smudge(c,x+18,y-7,w*.46,23,'#5c463b3e',rand,90)
  sprite(c,'details',4,x,y+43,70,50)
  if(b.id!=='square')sprite(c,'details',5,x+w*.34,y+14,43,48)
  if(season!=='冬')sprite(c,'details',6,x-w*.42,y+16,82,65)
 }
 if(a.bridge){
  for(const [size,col] of [[116,'#a0906b'],[105,texture(c,'materials',2,418)],[105,'#40747125']]){
   c.beginPath()
   for(let y=0;y<a.h+8;y+=5)c.lineTo(stream(a,y)+size,y)
   for(let y=a.h+5;y>=0;y-=5)c.lineTo(stream(a,y)-size,y)
   c.closePath();c.fillStyle=col;c.fill()
  }
  for(let y=0;y<a.h+60;y+=76)for(const side of [-1,1]){
   const x=stream(a,y)+105*side
   c.save();c.translate(x,y);c.rotate(Math.PI*.5-.23*Math.cos(y*.009))
   sprite(c,'banks',2,0,13,107,28);c.restore()
   if(season!=='冬'&&rand()<.78)sprite(c,'banks',rand()<.5?5:3,x+side*29,y+9,93,31)
  }
  const x=stream(a,a.bridge)
  stroke(c,x,a.bridge+32,173,56,'#344e4552')
  sprite(c,'banks',0,x,a.bridge+78,351,160)
  if(a.pier)sprite(c,'banks',7,898,a.pier+48,203,109)
 }
 if(a.id==='farm'){
  for(const [x,y,n] of [[617,643,10],[786,253,5]]){
   c.fillStyle=texture(c,'fields',3,319);c.beginPath();c.roundRect(x,y,n*43,106,12);c.fill()
   for(let k=0;k<2;k++)for(let i=0;i<n;i++)sprite(c,'crops',season==='冬'?6:(k?0:3),x+i*43+22,y+k*47+44,45,44)
  }
 }
 if(a.id==='home')for(const [x,y,w] of [[711,689,117],[983,839,84],[450,934,154],[336,783,107],[586,956,104]]){
  if(season!=='冬')sprite(c,'banks',season==='秋'?5:4,x,y,w,w*.24)
 }
 return canvas
}

export function luggage(c,x,y){
 c.save();c.translate(x,y)
 stroke(c,5,1,19,5,'#3c281950')
 c.lineWidth=2.4;c.strokeStyle='#5c5140';c.strokeRect(-5,-39,11,23)
 c.fillStyle='#a96537';c.beginPath();c.roundRect(-14,-25,29,25,4);c.fill();c.stroke()
 c.fillStyle='#efcf82';c.fillRect(-9,-25,3,24);c.fillRect(6,-25,3,24)
 c.rotate(-.2);c.fillStyle='#fff7d7';c.fillRect(-2,-16,10,7);c.fillStyle='#987252';c.fillRect(0,-14,6,1)
 c.restore()
}

export function lantern(c,x,y,scale=1){
 c.save();c.translate(x,y);c.scale(scale,scale)
 const g=c.createRadialGradient(0,-1,4,0,-1,64)
 g.addColorStop(0,'#fff4a6dd');g.addColorStop(.46,'#ffc33a55');g.addColorStop(1,'#ffcb6900')
 c.fillStyle=g;c.fillRect(-64,-65,128,128)
 c.fillStyle='#61482e';c.fillRect(-1,-23,2,46);c.fillRect(-8,-16,16,32)
 stroke(c,0,0,13,15,'#ac6330')
 stroke(c,0,-.5,12.1,13.7,'#f39548')
 stroke(c,-1,-1,8.6,13,'#fbc267')
 stroke(c,-1,-2,5,12,'#ffe794')
 for(let i=-2;i<=2;i++){
  const w=11.5-i*i*.9
  c.strokeStyle='#9b632f6e';c.lineWidth=.83;c.beginPath()
  c.moveTo(-w,i*5);c.quadraticCurveTo(0,i*5+2,w,i*5);c.stroke()
 }
 c.fillStyle='#a4442a';c.fillRect(-1.5,17,3,7)
 c.restore()
}

export function streetLife(c,a,s,time,add,labels,shop){
 if(a.travel){regionalLife(c,a,s,time,add,labels);return}
 const q=s.dialogue,m=q.shop||{}
 const keepsake=(id,value)=>m[id]?.choice===value
 if(a.bridge)for(let i=0;i<96;i++){
  const y=(i*137.13+time*12)%a.h,x=stream(a,y)+Math.sin(i*7)*89
  if(Math.abs(y-a.bridge)>68&&(!a.pier||Math.abs(y-a.pier)>39))stroke(c,x,y,5+Math.sin(time*2+i)*4,.9,'#eefffaae')
 }
 if(a.id==='street'&&m.qiao){
  add(478,()=>{
   for(let i=0;i<(m.qiao.again?2:1);i++){
    c.save();c.translate(343+31*i,418);c.rotate(i?.07:-.07)
    c.fillStyle='#735438';c.fillRect(-17,-5,33,42)
    c.fillStyle='#fff9df';c.fillRect(-15,-3,29,38)
    c.fillStyle='#c8c6ae';c.fillRect(-12,0,23,26)
    sprite(c,'furniture',keepsake('qiao','chair')?5:4,0,23,19,17)
    c.restore()
   }
  })
 }
 if(a.id==='square'){
  if(keepsake('shu','return'))add(706,()=>sprite(c,'furniture',1,864,706,81,63))
  add(504,()=>sprite(c,'banks',6,881,510,98,71));labels.push(['镇上布告',881,453])
  add(637,()=>{
   c.fillStyle='#fff3ce';c.fillRect(306,593,36,25);c.fillStyle='#553d28';c.font='18px KaiTi';c.fillText('禾',316,612)
   if(!q.he&&s.stageIndex===0){
    c.save();c.translate(394+5*Math.sin(time),644+5*Math.sin(3*time));c.rotate(.3);c.fillStyle='#fff9e7';c.fillRect(-13,-10,27,21);c.restore()
   }
  })
 }
 if(a.id==='woods'){
  add(490,()=>sprite(c,'banks',6,690,489,101,78));labels.push(['竹林',690,437])
 }
 if(a.id==='home'){
  if(s.town?.chapters[19]===0)add(753,()=>{
   const on=s.minute>=1060
   stroke(c,654,683,15,17,on?'#f7be64':'#cd8461')
   c.fillStyle='#805638';c.fillRect(644,665,21,4);c.fillRect(649,699,11,3)
   if(on){const g=c.createRadialGradient(655,684,1,655,684,75);g.addColorStop(0,'#ffdb82');g.addColorStop(1,'#ffe27700');c.fillStyle=g;c.fillRect(580,609,150,150)}
  })
  if(s.town?.chapters[39]===1)add(761,()=>{c.fillStyle='#976649';c.fillRect(614,724,6,37);c.fillRect(580,724,40,6)})
  if(q.photo==='tree')add(643,()=>{c.fillStyle='#fffae0';c.fillRect(343,598,25,3)})
  if(!q.photo&&q.gate)add(810,()=>{stroke(c,547,802,25,10,'#fff2b598');stroke(c,382,685,26,10,'#fff2b598')})
  if(s.village?.[0])add(968,()=>sprite(c,'furniture',8,764,970,98,63))
 }
 if(a.id==='river'){
  // 临时把木凳摆到柳荫下。拿走相机包以后，长凳仍留在原来的歇脚点。
  if(s.supper&&!s.supper.walk&&s.mode==='life'&&s.generation===1&&!s.stageIndex&&q.photo)
   add(555,()=>sprite(c,'furniture',8,399,555,87,47))
  if(s.town?.works.levee){
   add(718,()=>{for(let x=887;x<1160;x+=44){c.fillStyle='#855336';c.fillRect(x,683,8,38);c.fillStyle='#e4b377';c.fillRect(x-2,683,12,5)}
    c.fillStyle='#aa754d';c.fillRect(883,688,280,8)})
  }else if(s.town?.river===3){
   for(let j=0;j<4;j++)stroke(c,1014+j*6,733+j*17,138+Math.cos(j+time)*5,14,'#649d9bb8')
  }
  if(keepsake('he','reed')){
   add(675,()=>{
    for(let n=0;n<4;n++){
     c.strokeStyle='#747345';c.lineWidth=3
     c.beginPath();c.moveTo(346,675);c.lineTo(329+n*11+Math.sin(time)*3,635+n*3);c.stroke()
     stroke(c,329+n*11+Math.sin(time)*3,635+n*3,4,10,'#ad754a',-.25)
    }
    c.fillStyle='#cb5840';c.fillRect(338,652,17,6)
   })
   labels.push(['何伯的记号',318,622])
  }
  add(372,()=>{
   c.fillStyle='#896345';c.fillRect(505,316,5,59);c.fillRect(666,316,5,59)
   c.strokeStyle='#79502c';c.lineWidth=2;c.beginPath();c.moveTo(505,324);c.quadraticCurveTo(591,345,666,324);c.stroke()
   for(let i=0;i<5;i++){
    c.save();c.translate(528+i*29,328+6*Math.sin(i*.77));c.rotate(.08*Math.cos(i*5+time*2))
    c.fillStyle='#fffdf0';c.fillRect(-11,0,22,25);c.fillStyle=['#acba9b','#cab496','#9aafa3'][i%3];c.fillRect(-9,2,18,17)
    c.fillStyle='#875c3c';c.fillRect(0,-3,3,6);c.restore()
   }
  })
 }
 if(a.id==='market'){
  if(s.town?.works.awning)add(547,()=>{
   for(let i=0;i<8;i++){c.fillStyle=i%2?'#b06347':'#f2d794';c.fillRect(593+34*i,498,34,53);stroke(c,610+34*i,551,17,8,c.fillStyle)}
  })
  if(m.song)add(667,()=>sprite(c,'meals',0,310,636,40,38))
  if(m.li)add(719,()=>sprite(c,'details',6,809,720,61,45))
  for(let i=0;i<4;i++)add(670,()=>sprite(c,'crops',1,629+51*i,671,49,54))
  labels.push(['春信花铺',720,607])
 }
 if(a.id==='farm'){
  const channel=s.arcs?.garden,wet=shop.garden.wet||s.town?.works.canal||channel
  labels.push([wet?'湿田 · 水渠':'农园 · 水渠',865,561])
  c.fillStyle=wet?'#82b1ac':'#ae855f';c.fillRect(618,691,426,10)
  if(wet){
   for(let i=0;i<13;i++)stroke(c,622+(i*69+time*16)%410,694+i%5,4+i%5,.8,'#e8ffffc7')
   if(channel){
    const joined=channel.choice===0&&['echo','returned','done'].includes(channel.phase)
    const amount=joined?2:1
    for(let i=0;i<amount;i++)for(const y of [674,722]){
     const x=1024-i*43
     stroke(c,x,y,22,17,'#482e2970')
     for(let j=-1;j<2;j++)stroke(c,x+j*12,y+12-j*3,5.8,1.4,'#98c9c69c',-.15)
     if(joined)sprite(c,'crops',6,x,y+8,31,29)
    }
   }
  }
 }
 if(a.id==='tea'&&shop.inn.occupied)add(458,()=>lantern(c,831,361))
 if(a.id==='tea'&&m.tao){
  add(649,()=>{
   c.fillStyle='#fff7c6';c.fillRect(959,610,33,18);c.strokeStyle='#bc8850';c.lineWidth=2
   c.beginPath();c.moveTo(961,624);c.lineTo(974,616);c.lineTo(989,620);c.stroke()
  })
 }
 if(shop.flower.garland===a.id){
  const b=a.buildings[0]
  if(b)add(b.y+4,()=>{for(let k=0;k<8;k++)sprite(c,'crops',1,b.x-105+k*31,b.y-85+20*Math.sin(k*.45),34,40)})
 }
}
