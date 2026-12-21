import {sprite,drawCrop} from '../artwork.mjs'
import {texture,stroke as dab,smudge} from '../landscape.mjs'
import {plaque,parcel} from './trip-art.mjs'

const {sin,cos}=Math
const bank=x=>615+19*sin(x/143)+13*sin(x/89)
const deck=[[723,535,887,800],[668,800,942,921]]
// 石岸、木板与可行走范围共用同一条轮廓。栈桥两段接缝处不内缩。
function blocked(x,y,pad=0){
 if(y<=bank(x)-8-pad)return false
 return !deck.some(([l,t,r,b],i)=>x>=l+14+pad&&x<=r-14-pad&&
   y>=(i?t+9+pad:t)&&y<=(i?b-8-pad:b+10+pad))
}

const arrival={x:763,y:338}
const boatman={x:658,y:565},porter={x:1055,y:416}
const stop=(id,x,y,tx,ty,r=76)=>({id,x,y,tx,ty,r})
export const wharf={
 w:1640,h:1080,seed:936,
 spawns:{start:{...arrival},town:arrival,school:{x:1365,y:458}},
 points:[
  stop('go-town',763,182,763,105,86),stop('go-school',1494,458,1494,374,86),
  stop('ferry',715,550,boatman.x,boatman.y-101),
  stop('pier',807,871,807,793),
  stop('cargoShed',1112,410,porter.x,porter.y-101)
 ],
 lanes:[
  [[763,0],[763,182],[763,338],[802,446],[803,550],[805,608]],
  [[266,332],[311,452],[515,458],[802,446],[991,439],[1112,410],[1281,448],[1494,458],[1640,458]],
  [[503,343],[515,458],[715,550],[803,550]]
 ],
 buildings:[
  ['cottages',5,266,332,261,199],['cottages',4,503,343,246,200],
  ['houses',1,1120,352,339,238]
 ],
 props:[
  ['details',8,151,388,76,62],['details',7,412,379,76,59],
  ['districtProps',1,404,559,114,86],['banks',1,519,551,138,39],
  ['details',6,234,564,83,64],['details',0,588,578,64,44],
  ['details',0,953,374,66,48],['details',0,1004,385,53,40],
  ['banks',1,1343,340,152,41],['details',8,1306,369,85,62],
  ['furniture',8,1187,565,112,58],['banks',1,1024,537,139,36],
  ['banks',6,678,317,81,64],['banks',6,1501,414,81,64]
 ],
 trees:[
  [102,317,3,196],[180,218,1,232],[386,193,0,207],[629,278,1,193],
  [901,236,3,203],[1017,178,0,218],[1297,222,1,199],[1474,310,0,225],
  [139,558,5,246],[298,593,1,173],[583,503,0,158],
  [947,532,1,152],[1342,599,5,219],[1544,575,3,166]
 ],
 people:{ferry:{...boatman,speaker:'船工',age:68},cargoShed:{...porter,speaker:'货栈小哥',age:27}},
 extraWalls:[[1160,352,1248,381]],
 ground,layers,blocked
}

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
