import {sprite,drawCrop} from '../shared/artwork.mjs'
import {texture,stroke as dab,smudge} from '../shared/landscape.mjs'
import {plaque,parcel} from './trip-art.mjs'
import {bank,deck,wharf} from '../world/wharf.mjs'

const {sin,cos}=Math
export const wharfArt={ground,layers}

function river(c,a,rand){
 c.save()
 c.beginPath()
 c.moveTo(0,a.h)
 for(let x=0;x<=a.w;x+=8)c.lineTo(x,bank(x))
 c.lineTo(a.w,a.h);c.clip()
 c.fillStyle=texture(c,'materials',2,421);c.fillRect(0,550,a.w,a.h)
 const shade=c.createLinearGradient(0,594,0,a.h)
 shade.addColorStop(0,'#37564cad');shade.addColorStop(.45,'#315f6d19');shade.addColorStop(1,'#4377944f')
 c.fillStyle=shade;c.fillRect(0,550,a.w,a.h)
 // 透过浅水看得到柳树的倒影，远离石岸的水面留给流光。
 for(const [x,y,i,h] of a.trees){
  if(y<490)continue
  c.save();c.translate(x,bank(x)+22);c.scale(1.14,-.59)
  c.globalAlpha=.25;sprite(c,'trees',i,0,0,h,h);c.restore()
 }
 for(let i=0;i<305;i++){
  const x=rand()*a.w,y=bank(x)+rand()*485
  dab(c,x,y,3+rand()*26,.4+rand()*1.6,i%3?'#fff9d440':'#25595827',.06*rand()-.03)
 }
 for(const [l,t,r,b] of deck){
  c.fillStyle='#25505b83'
  for(let y=t+24;y<b+23;y+=4)c.fillRect(l+8+rand()*5,y,r-l+rand()*7,4)
  for(let i=0;i<43;i++)dab(c,l+rand()*(r-l),b+24+rand()*8,4+rand()*13,1,'#28646752')
 }
 c.restore()
}

function stoneBank(c,a,rand){
 for(let x=15;x<a.w+80;x+=88){
  if(Math.abs(x-805)<80)continue
  c.save();c.translate(x,bank(x))
  c.rotate(Math.atan((bank(x+44)-bank(x-44))/88))
  sprite(c,'banks',2,0,16,100,33)
  sprite(c,'banks',2,0,3,100,30)
  sprite(c,'banks',rand()<.25?4:3,-6,-14,93,26)
  c.restore()
 }
 for(const x of [31,91,191,338,455,644,991,1210,1365,1462,1578]){
  const y=bank(x)
  dab(c,x,y+17,58,9,'#314d448a')
  sprite(c,'banks',5,x,y+22,122,50)
 }
 for(const [x,y,size] of [[50,740,84],[123,713,66],[173,752,42],[306,677,46],
    [1066,710,50],[1134,679,61],[1430,760,62],[1501,744,79],[1546,803,42],[1595,774,82]]){
  dab(c,x,y,size*.52,size*.13,'#2b525778')
  sprite(c,'crops',3,x,y+7,size,size*.72)
 }
}

// 每块板各取一段木纹。缆桩伸出木板，按人物脚下的深度单独排序。
function landing(c,rand){
 const [l,t,r]=deck[0]
 const paving=texture(c,'stones',0,290)
 for(let i=0;i<5;i++){
  const x=l-19+i*3,y=t+i*14,w=r-l+38-i*6
  c.fillStyle='#927356';c.fillRect(x,y+2,w,14)
  c.fillStyle=paving;c.fillRect(x,y,w,12)
  c.fillStyle='#ffedbf78';c.fillRect(x,y,w,1.6)
  for(const u of [x+43+i*13,x+w-46+i*3]){
   c.fillStyle='#725d4b91';c.fillRect(u,y,2,12)
  }
  for(const u of [x,x+w])dab(c,u,y+12,6,3,'#8c894e9a')
 }
 for(const [left,top,right,bottom] of deck){
  const width=right-left,start=top===t?t+70:top
  c.fillStyle='#5e402d';c.fillRect(left,start,width,bottom-start+8)
  for(let y=start;y<bottom;y+=18){
   const h=Math.min(18,bottom-y)
   if(h<3)continue
   const x=left+Math.round(rand()*3)
   drawCrop(c,'materials',641+Math.floor(rand()*94),660+Math.floor(rand()*438),450,40,x,y,width-3,h-1)
   c.fillStyle='#fff0cd5e';c.fillRect(x,y,width-3,1.7)
   for(const u of [x+13,right-15])dab(c,u,y+h*.52,1.75,1.25,'#5e493c')
  }
  for(let i=0;i<40;i++){
   const x=left+6+rand()*(width-13),y=start+rand()*(bottom-start)
   dab(c,x,y,3+rand()*9,.8,i%2?'#86523740':'#fff3c23d',rand()*.09)
  }
 }
}
function ground(c,a,rand){
 const stone=texture(c,'stones',0,314)
 smudge(c,1123,402,188,51,stone,rand,116)
 smudge(c,799,501,107,48,stone,rand,85)
 river(c,a,rand)
 stoneBank(c,a,rand)
 landing(c,rand)
}
function post(c,x,y){
 dab(c,x+6,y,17,6,'#44281667')
 c.fillStyle='#684329';c.fillRect(x-9,y-46,18,46)
 drawCrop(c,'materials',743,778,50,160,x-8,y-46,15,45)
 c.fillStyle='#67412772';c.fillRect(x+1,y-46,6,45)
 c.fillStyle='#ffddae8f';c.fillRect(x-6,y-46,3,45)
 for(let b=0;b<4;b++){
  dab(c,x,y-21-4*b,11,4,'#755336')
  dab(c,x,y-22-4*b,11,3,'#d9b27a')
 }
 dab(c,x,y-46,10,6,'#795433')
 dab(c,x,y-47,9,5,'#e2bc84')
 dab(c,x,y-47,6,3.5,'#ae794e')
 dab(c,x,y-47,4,2.4,'#d3a270')
}
function rope(c,x,y,u,v,sag,bend=0){
 c.beginPath();c.moveTo(x,y);c.quadraticCurveTo((x+u)/2+bend,(y+v)/2+sag,u,v)
 c.strokeStyle='#684125';c.lineWidth=4;c.stroke()
 c.strokeStyle='#d6ad74';c.lineWidth=2;c.stroke()
}
function ferry(c,t){
 const x=521+2*sin(.95*t),y=786+2*cos(t*1.4)
 dab(c,x,y-3,110,15,'#264b4673')
 c.save();c.translate(x,y-4);c.scale(1,-.48)
 c.globalAlpha=.25;sprite(c,'districtProps',2,0,0,267,128);c.restore()
 rope(c,x+108,y-35,731,681,57)
 sprite(c,'districtProps',2,x,y,267,128)
}
function shimmer(c,t){
 for(let i=0;i<92;i++){
  const x=(i*249.8+t*(6+i%6))%wharf.w,y=684+(i*57.6)%391
  if(x>647&&x<963&&y<960)continue
  const w=.5+.5*sin(i*21+t*1.47)
  dab(c,x,y,1+w*14,.6+w*.6,'#fffbd475')
  if(w>.8)dab(c,x+7,y+4,5,1,'#fffbdaaa')
 }
 for(let i=0;i<17;i++){
  const x=(t*(12+i%4)+i*358)%wharf.w,y=814+i*128%234+sin(t+i)*3
  if(x>658&&x<948&&y<938)continue
  dab(c,x-5,y+2,10,1,'#fffbe287')
  dab(c,x,y,4.5,2.2,'#f5b8a7',sin(t*.86+i)*.65)
 }
}
function layers(c,s,p,t,add){
 add(352,()=>{
  if(p.y<352&&p.y>118&&Math.abs(p.x-1120)<163)c.globalAlpha=.39
  plaque(c,1142,216,118,33,'柳 溪 货 栈','#48645c')
  c.globalAlpha=1
 })
 add(380,()=>{
  parcel(c,1219,367,.93)
  parcel(c,1219,332,.68)
  parcel(c,1187,379,.78)
 })
 c.save()
 shimmer(c,t)
 ferry(c,t)
 for(const x of [731,879]){
  const bend=x<805?-10:10
  rope(c,x,588,x,678,8,bend)
  rope(c,x,678,x,767,8,bend)
  for(const y of [616,706,795])add(y,()=>post(c,x,y))
 }
 c.restore()
 for(const x of [677,933])for(const y of [811,914])add(y,()=>post(c,x,y))
}
