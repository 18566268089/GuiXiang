import {sprite,bookFrames} from './artwork.mjs'
import {dab,strip,cover} from './districts-ground.mjs'
import {rng} from './terrain.mjs'
import {estuary} from './districts-layout.mjs'

const {PI,sin,cos}=Math
const names=['售票处','柳溪巷七号','柳溪广播站','旧校舍','公共食堂','山中驿站']
const heights=[85,80,79,80,81,85,82,79]
const wash=['#c85f4c','#e6b154','#f2eed7','#6b9a95','#7591b0']
const dyes={yellow:'#f4c44f',blue:'#437bb4'}

function flags(c,x,y,length,time,photos=false){
 const at=t=>y+31*sin(t*PI)
 strip(c,Array.from({length:25},(_,i)=>[x+i/24*length,at(i/24)]),'#715443b8',1.6)
 for(let i=1;i<length/24;i++){
  const t=i*24/length,u=x+t*length,v=at(t),k=4*sin(time*2.1+t*12)
  if(photos){
   c.fillStyle='#fff3d7';c.fillRect(u-8,v,16,21)
   c.fillStyle=wash[i%5];c.fillRect(u-6,v+2,12,14)
   dab(c,u,v+9,3,4,'#fff7df')
  }else cover(c,[[u-10,v-2*cos(PI*t)],[u+9,v+2*cos(PI*t)],[u+k,v+19+k*.5]],wash[i%5])
 }
}
function paper(c,x,y,address=false){
 c.save();c.translate(x,y);c.rotate(-.12)
 for(let i=3;i>=0;i--){
  c.fillStyle=i%2?'#b09169':'#fff6ce'
  c.fillRect(i,i,41,30)
 }
 if(address){
  strip(c,[[0,0],[20,16],[40,0]],'#c4814c',1.4)
  dab(c,21,16,4,4,'#c75537')
 }else{
  strip(c,[[1,23],[13,19],[17,8],[24,15],[39,8]],'#9bbaae',5)
  strip(c,[[5,4],[12,9],[21,8],[29,22],[36,24]],'#bb4f3c',1.7)
  dab(c,5,4,2.8,2.8,'#d05f45')
 }
 c.restore()
}
function station(c,q,g,time,add){
 if(q.route==='steps')for(let i=0;i<8;i++){
  const x=1083+i*33,y=690+sin(i)*2
  cover(c,[[x,y-27],[x+28,y-28],[x+32,y+28],[x+1,y+29]],i%2?'#d8c5a5':'#dfceb0')
  strip(c,[[x,y-27],[x+28,y-28],[x+32,y+28]],'#f4e5c9',2)
 }
 if(q.route==='map'||g==='明信片')add(388,()=>paper(c,907,329))
 if(g==='糯米糕')add(655,()=>sprite(c,'furniture',8,1211,655,110,55))
 if(g==='明信片')add(387,()=>flags(c,891,266,182,time,true))
 if(q.print==='driver')add(385,()=>paper(c,476,253,true))
}
function vat(c,x,y,ink){
 dab(c,x+6,y,30,6,'#7958364c')
 c.fillStyle='#925f3b';c.fillRect(x-24,y-27,48,24)
 dab(c,x,y-5,24,7,'#945f3f')
 for(let i=-18;i<23;i+=8)strip(c,[[x+i,y-22],[x+i,y-3]],'#d29658',2)
 strip(c,[[x-23,y-10],[x,y-7],[x+23,y-10]],'#624d40',3)
 dab(c,x,y-27,25,8,'#eab77c')
 dab(c,x,y-27,21,6,ink)
 dab(c,x+7,y-29,8,1.4,'#fff7de80')
}
function dye(c,q,g,time,add){
 add(424,()=>{vat(c,1036,406,'#d49e47');vat(c,1076,424,'#345883')})
 add(733,()=>vat(c,1240,733,dyes[q.cloth]||'#98758d'))
 if(q.cloth)add(429,()=>{
  const x=1204,y=292,k=sin(time*2)*4
  cover(c,[[x,y],[x+41,y+2],[x+42+k,y+88],[x+3+k,y+91]],dyes[q.cloth])
  for(let i=0;i<4;i++){
   strip(c,[[x+i*10,y+2],[x+3+i*10+k,y+87]],'#fff6cd33',3)
   for(let j=0;j<3;j++)dab(c,x+i*10+k+7,y+80-j*10,2,2,'#fff8dabe')
  }
 })
 if(g==='竹篮')add(675,()=>{
  for(let i=0;i<3;i++){
   const x=466+30*i,y=668+i*4
   c.strokeStyle='#a47033';c.lineWidth=4;c.beginPath();c.arc(x,y-10,14,PI,2*PI);c.stroke()
   dab(c,x,y-5,18,10,'#bf8341')
   dab(c,x,y-11,17,5,'#86582c')
   strip(c,[[x-15,y-6],[x,y-2],[x+15,y-6]],'#edba6f',1.8)
  }
 })
 if(g==='花束')add(410,()=>{
  for(const x of [285,342])strip(c,[[x,410],[312,324]],'#8f6345',5)
  c.fillStyle='#f4e6b4';c.fillRect(287,336,51,45)
  cover(c,[[289,371],[310,349],[335,375]],'#85a581')
  dab(c,324,348,6,6,'#e47855')
 })
}
function waterLight(c,a,time){
 const rnd=rng(a.seed+35)
 for(let i=0;i<106;i++){
  let y=rnd()*a.h,x=a.channel.x(y)+(rnd()-.5)*a.channel.r*1.6
  if(a.dock&&i%2){x=rnd()*a.w;y=estuary(x)+44+rnd()*216}
  if(Math.abs(y-a.channel.bridge)<72||a.dock&&y>735&&x>330&&x<504)continue
  const v=sin(time*1.7+x*.03+y)
  if(v>-.7)dab(c,x+v*6,y,1+(v+1)*6,1,'#fff6db8a',-.07)
 }
}
function ferry(c,q,g,time,add,d){
 const y=928+sin(time*1.7)*2
 dab(c,237,y-6,122,12,'#30575364')
 sprite(c,'districtProps',2,237,y,253,120)
 for(let i=0;i<7;i++)dab(c,117+i*32,y+4+i%2*4,12+sin(time+i)*7,1,'#e6faf1a7')
 // 芦穗沿支汊分成几丛，留出听风的位置。
 const rand=rng(232)
 for(const [x,y] of [[1288,631],[1418,703],[1475,695],[1247,550],[1397,553]])add(y,()=>{
  for(let i=0;i<31;i++){
   const u=x+rand()*70-35,v=y+rand()*14-7,r=rand(),k=sin(time*1.8+u*.05),dx=rand()*22-10+k*6,top=v-28-r*36
   const green=d.season==='春'||d.season==='夏'
   const leaf=green?['#9caa58','#788c4b','#67784a']:['#d2ad69','#b49851','#937646']
   strip(c,[[u,v],[u+dx*.27,v-18],[u+dx,top]],leaf[i%3],1.8)
   if(r>.59)dab(c,u+dx+2,top-3,2.8,10,'#fff0c8',.4+k*.24)
   else cover(c,[[u,v],[u+dx*1.3,v-14],[u+dx*2,v-24]],leaf[(i+1)%3])
  }
 })
 if(q.sound)add(345,()=>{
  for(let i=0;i<3;i++){
   c.beginPath();c.arc(726,166,20+10*i+sin(time*3)*3,-1.38,-.21)
   c.strokeStyle='#ffe5a9de';c.lineWidth=2.6;c.stroke()
  }
 })
 if(g==='茶叶')add(343,()=>sprite(c,'crops',5,654,279,50,44))
 if(g==='鱼汤')add(628,()=>sprite(c,'meals',7,678,607,45,39))
}
function porcelain(c,x,y,drawn){
 dab(c,x,y-1,11,3,'#7b502f82')
 dab(c,x,y-8,15,10,'#fff5d6')
 dab(c,x,y-12,16,5,'#417da4');dab(c,x,y-12,13,3,'#ecdfbe')
 if(drawn)strip(c,[[x-8,y-6],[x+7,y-8],[x,y-3],[x-8,y-6]],'#c65531',1.6)
}
function school(c,q,g,time,add){
 add(378,()=>flags(c,615,195,367,time,g==='木雕'))
 add(491,()=>porcelain(c,321,416,q.seat==='names'))
 if(q.seat==='names')add(680,()=>{
  for(let i=0;i<3;i++)porcelain(c,779+i*36,639+i%2*4,true)
 })
 if(q.seat==='table')add(465,()=>{
  sprite(c,'districtProps',4,1008,465,96,74)
  c.fillStyle='#fff7d5';c.fillRect(989,409,32,21)
  for(let i=0;i<2;i++)strip(c,[[991+i*6,426],[1009+i*6,411]],wash[i],2.5)
 })
 if(g==='桂花酥')add(631,()=>{
  sprite(c,'meals',5,1195,605,44,40)
  for(let i=0;i<6;i++){
   c.fillStyle='#fff4d4';c.fillRect(350+41*i,248,36,36)
   sprite(c,'meals',i,368+41*i,280,31,30)
  }
 })
}
function post(c,q,g,time,add){
 add(441,()=>paper(c,1383,392,true))
 if(q.signboard==='address')add(382,()=>paper(c,1164,315))
 if(q.signboard==='chair')add(633,()=>sprite(c,'furniture',8,964,628,92,48))
 for(let i=0;i<4;i++){
  const x=1680-(time*36+112+i*64)%1850,y=770+sin(x*.012)*22+i%2*25
  const dy=3+sin(time*6+i)*4
  strip(c,[[x-8,y-dy],[x-4,y-4],[x,y],[x+5,y-4],[x+10,y-dy]],'#61695b8d',2.3)
 }
}
const local={station,dye,ferry,school,post}
const chapter={station:0,dye:1,ferry:2,school:3,post:4}

export function localLife(a,c,s,time,d,add,labels,points){
 if(a.channel)waterLight(c,a,time)
 local[a.id](c,s.dialogue||{},s.village?.[chapter[a.id]]?.gift,time,add,d)
 for(const [key,n,x,y,,h] of a.furniture)if(key==='district'){
  let name=names[n]
  if(n===1&&s.village?.[1])name=s.village[1].gift==='竹篮'?'修补工坊':'画室'
  labels.push([name,x,y-h*.84,false,.9])
 }
 for(const {x,y,person:n} of points)if(n!=null)add(y,()=>{
  const [,,w,h]=bookFrames.districtPeople[n],height=heights[n]
  const dx=s.walk.x-x,dy=s.walk.y-y
  const shift=-Math.max(0,42-Math.abs(dx))*Math.max(0,1-Math.abs(dy)/79)
  dab(c,x+shift,y-2,19,5,'#58331247')
  sprite(c,'districtPeople',n,x+shift,y,height*w/h,height)
 })
}
