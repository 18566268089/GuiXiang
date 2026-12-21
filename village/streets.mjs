// 复用「远行」与村里已有的绘本图集。地面笔触在切换街区时绘制一次，
// 灯笼、人物等按脚底排序。店招、遮阳篷和檐下陈设跟着各自的房子淡出。
import {sprite} from '../artwork.mjs'
import {children} from './cast.mjs'
import {texture,stroke as dab,smudge} from '../landscape.mjs'

const {sin,cos,PI}=Math
const at=(x,y)=>({x,y})
const point=(id,x,y,tx,ty,r=75)=>({id,x,y,tx,ty,r})
const bench=(x,y)=>['furniture',8,x,y,116,61]
const flowers=(x,y)=>['furniture',11,x,y,74,57]
const bicycle=(x,y)=>['details',7,x,y,92,67]
const fence=(x,y,w)=>['banks',1,x,y,w,43]
const ink='#664533',cream='#ffedc4',brass='#d59b48'
function line(c,points,paint,width=2){
 c.beginPath()
 for(const [x,y] of points)c.lineTo(x,y)
 c.lineCap=c.lineJoin='round';c.strokeStyle=paint;c.lineWidth=width;c.stroke()
}
function sign(c,x,y,w,title,paint){
 c.save();c.translate(x-w/2,y-16)
 c.fillStyle=ink;c.beginPath();c.roundRect(-1,2,w+2,34,4);c.fill()
 c.fillStyle=paint;c.beginPath();c.roundRect(0,0,w,32,3);c.fill()
 c.strokeStyle='#eacc92';c.lineWidth=1.2;c.strokeRect(3,3,w-6,26)
 c.fillStyle=cream;c.textAlign='center';c.textBaseline='middle'
 c.font='bold 18px KaiTi,STKaiti,serif';c.fillText(title,w/2,17,w-12)
 c.restore()
}
function shade(c,x,y,w,cloth){
 c.save();c.translate(x-w/2,y)
 const step=w/11
 for(let i=0;i<11;i++){
  const left=step*i,u=12+left*(w-24)/w
  c.beginPath();c.moveTo(u,0);c.lineTo(u+(w-24)/11+1,0)
  c.lineTo(left+step+.5,24);c.lineTo(left+step,32)
  c.quadraticCurveTo(left+step/2,41,left,32);c.lineTo(left,24);c.closePath()
  c.fillStyle=i%2?'#efd4a0':cloth;c.fill()
  line(c,[[left,24],[left+step,24]],'#fff4ccac',2)
  line(c,[[left+step*.5,29],[left+step*.5,31]],'#65372925',step*.86)
 }
 line(c,[[11,0],[w-11,0]],ink,3)
 c.restore()
}
function lanterns(c,x,y,w,sag,t){
 c.save();c.translate(x,y)
 const curve=i=>4*sag*i*(1-i)
 line(c,Array.from({length:27},(_,i)=>[w*i/26,curve(i/26)]),'#634129bd',1.6)
 const n=Math.floor(w/78)
 for(let j=0;j<n;j++){
  const u=(j+.5)/n
  c.save();c.translate(w*u,curve(u));c.rotate(.09*sin(j+t*1.8))
  line(c,[[0,0],[0,38]],'#904533',2.4)
  dab(c,0,19,13,14,'#8a442d')
  dab(c,0,18,12,13,'#c8583c')
  dab(c,-2,18,7,13,'#df6e45')
  dab(c,-5,16,2,7,'#ffb563',.12)
  for(const v of [6,31])line(c,[[-6,v],[6,v]],'#f0b457',3)
  line(c,[[0,36],[0,42]],'#ae4026',3)
  c.restore()
 }
 c.restore()
}
function cloth(c,x,y,w,t){
 c.save();c.translate(x,y)
 const colors=['#a14d3a','#d68646','#d6ab54','#799268','#528681','#56738c','#98717a']
 const drop=u=>sin(PI*u)*21
 line(c,Array.from({length:21},(_,i)=>[w*i/20,drop(i/20)]),'#664838',1.8)
 colors.forEach((paint,i)=>{
  const u=(i+1)/8
  c.save();c.translate(w*u,drop(u))
  c.rotate(.24*cos(PI*u)+.09*sin(t*2+i))
  const h=29+sin(i*2)*6
  c.fillStyle=paint;c.fillRect(-11,0,22,h)
  line(c,[[-9,h-5],[9,h-5]],'#ffedbec4')
  line(c,[[-7,3],[-8,h-9]],'#ffedbe52',4)
  line(c,[[1,-3],[1,3]],'#ba8a52',4)
  c.restore()
 })
 c.restore()
}
function tools(c,x,y){
 c.save();c.translate(x,y)
 c.fillStyle='#845331';c.fillRect(-32,-44,64,46)
 for(let i=-29;i<=29;i+=8)line(c,[[i,-43],[i,0]],'#e0a06658',4)
 for(let i=-20;i<26;i+=20){
  line(c,[[i,-33],[i+2,-7]],ink,6)
  line(c,[[i,-33],[i+2,-7]],i===0?'#dc9b56':'#d1bb8c',3)
  line(c,[[i-7,-34],[i+5,-34]],'#414346',9)
  line(c,[[i-8,-36],[i+5,-36]],'#bcbeb6',2)
 }
 line(c,[[-33,-44],[34,-44]],'#cc965a',4)
 line(c,[[-33,1],[34,1]],'#523720',4)
 c.restore()
}
function streetShop(c,sheet,i,x,y,t){
 if(sheet==='cottages'&&i===5){
  shade(c,x,y-130,252,'#51776d')
  sign(c,x,y-150,123,'五 金 铺','#44635b')
  tools(c,x-76,y-19)
 }
 if(sheet==='district'&&i===1)sign(c,x,y-153,126,'裁 缝 铺','#475c7b')
 if(sheet==='houses'&&i===3){
  sign(c,x-21,y-151,106,'热 茶','#8e4935')
  for(let j=0;j<3;j++){
   const k=(j/3+t*.43)%1,u=x-75+j*10,v=y-75-k*41
   c.save();c.globalAlpha*=sin(k*PI)
   c.beginPath();c.moveTo(u,v);c.bezierCurveTo(u+15,v-11,u-7,v-13,u+6,v-30)
   c.strokeStyle='#fffbea';c.lineWidth=3;c.stroke();c.restore()
  }
 }
}
// 两条进出街的主路在茶摊旁汇合。沿房檐留出一整条可走的石板路。
function paving(c,a,rand){
 const stone=texture(c,'stones',0,283)
 c.save()
 c.globalAlpha=.88
 for(let x=0;x<1460;x+=14){
  const y=510+sin(x*.006)*14
  dab(c,x,y,69,85+rand()*9,stone)
 }
 for(const [x,y] of [[480,448],[1050,437],[385,817]])smudge(c,x,y,160,56,stone,rand,120)
 for(let y=532;y<a.h+35;y+=14)dab(c,843+sin(y*.012)*16,y,53+rand()*6,66,stone)
 for(let i=0;i<18;i++){
  const x=i*79+25
  if(x>290&&x<503||x>718&&x<965||x>1200&&x<1360)continue
  sprite(c,'banks',2,x,600+sin(x*.006)*14,84,20)
 }
 c.restore()
}
export const street={
 w:1620,h:1070,seed:1475,
 spawns:{start:at(274,529),town:at(274,529),school:at(834,864)},
 points:[point('go-town',117,522,123,430,86),point('go-school',832,965,835,899,86),
  point('hardware',516,473,465,345),point('tailor',1097,461,1042,332),point('tea',449,865,392,754)],
 lanes:[[[0,517],[284,525],[510,507],[848,498],[1092,511],[1353,526],[1510,495]],
  [[515,460],[516,512],[530,624],[460,733],[450,876],[657,912],[832,916]],
  [[1096,452],[1092,511]],[[825,178],[853,347],[844,506],[858,680],[828,931],[832,1070]],
  [[1278,525],[1264,679],[1217,896],[832,916]],[[1474,506],[1470,898],[1217,896]],
  [[113,517],[143,693],[155,914],[455,883]]],
 buildings:[['cottages',1,173,385,271,228],['cottages',5,462,408,330,258],
  ['houses',5,690,381,223,211],['district',1,1058,393,334,267],
  ['houses',0,1328,393,264,221],['houses',3,313,806,293,257],
  ['cottages',0,1065,804,285,228],['cottages',3,1405,789,250,210]],
 props:[bicycle(229,425),flowers(327,423),['details',8,601,427,73,53],bench(703,429),
  ['districtProps',3,946,427,95,84],['districtProps',1,1202,444,134,111],
  flowers(1320,399),bicycle(1410,423),
  ['furniture',4,571,820,111,102],['furniture',5,651,820,55,49],['furniture',5,515,852,50,45],
  flowers(197,825),fence(293,961,201),fence(591,964,227),flowers(731,950),
  ['furniture',10,976,849,51,43],bench(1117,855),bicycle(1370,831),flowers(1496,791),
  fence(1151,986,225),fence(1397,978,218)],
 trees:[[121,274,1,248],[346,267,0,257],[586,213,3,193],[775,257,1,245],[950,188,0,235],
  [1213,219,5,235],[1451,288,1,263],[1514,464,3,217],[108,734,0,253],[124,976,1,221],
  [681,739,5,252],[753,996,3,166],[933,973,1,192],[1262,693,0,217],[1540,913,5,245]],
 people:{hardware:{x:462,y:442,speaker:'五金铺师傅',age:29},
  tailor:{x:1042,y:429,speaker:'裁缝',age:43},tea:{x:392,y:813,speaker:'茶摊阿伯',age:70}},
 ground:paving,shop:streetShop,
 layers(c,s,p,t,add){
  add(411,()=>lanterns(c,177,244,216,40,t))
  add(401,()=>lanterns(c,690,232,311,46,t))
  add(402,()=>cloth(c,1130,254,244,t))
 }
}

// 操场内圈留给孩子的粉笔画。跑道是一圈褪色的白线，没有实体阻挡。
function schoolyard(c,a,rand){
 c.save()
 const earth=texture(c,'materials',1,307)
 smudge(c,481,780,326,154,earth,rand,215)
 for(let i=0;i<3;i++){
  const inset=15*i
  c.beginPath();c.roundRect(181+inset,656+inset,600-inset*2,261-inset*2,131-inset)
  if(i===0){
   c.fillStyle=earth;c.fill()
   c.fillStyle='#bd6d3233';c.fill()
  }
  c.strokeStyle='#fff7d1bd';c.lineWidth=3.2;c.stroke()
 }
 for(let j=0;j<3;j++)line(c,[[328+j*16,655],[328+j*16,686]],'#fff7d1ad',3)
 for(let j=0;j<337;j++)dab(c,185+rand()*591,650+rand()*266,rand()*8+2,rand()*3,rand()<.48?'#f3daad59':'#bc976435',-.13)
 const chalk=['#fcf6d8','#c16d53','#688884','#fff4ba']
 c.translate(358,791);c.rotate(-.095)
 c.textAlign='center';c.textBaseline='middle';c.font='bold 17px serif'
 let n=0
 for(let i=0;i<6;i++){
  const count=i%2+1
  for(let j=0;j<count;j++){
   const u=i*38,v=j*32-count*16+rand()*3
   line(c,[[u,v],[u+37,v+1],[u+37,v+32],[u,v+31],[u,v]],chalk[0],3)
   c.fillStyle=chalk[++n%2+1];c.fillText(n,u+18,v+17)
  }
 }
 c.translate(320,0)
 line(c,[[-28,15],[-27,-13],[0,-32],[27,-11],[26,14],[-28,15]],chalk[0],3)
 line(c,[[-35,-7],[0,-34],[33,-8]],chalk[1],4)
 line(c,[[-9,14],[-9,-5],[6,-5],[6,15]],chalk[2],3)
 dab(c,43,-39,11,11,'#edb957')
 for(let i=0;i<8;i++)line(c,[[43+cos(i*PI/4)*15,-39+sin(i*PI/4)*15],
  [43+cos(i*PI/4)*19,-39+sin(i*PI/4)*19]],chalk[3],3)
 c.restore()
}
function wall(c,x,y,w){
 c.save();c.translate(x,y)
 c.fillStyle='#d8bc8c';c.fillRect(0,-71,w,69)
 c.fillStyle='#eed8a9';c.fillRect(0,-59,w,46)
 line(c,[[0,-67],[w,-67]],'#666457',9)
 for(let i=3;i<w;i+=8)line(c,[[i,-72],[i-3,-66]],'#918a70',4)
 for(let i=6;i<w;i+=70){
  line(c,[[i,-71],[i,-3]],'#c88861',11)
  line(c,[[i-6,-72],[i+6,-72]],'#6c6659',5)
 }
 for(let i=45;i<w;i+=99)sprite(c,'banks',2,i,5,107,21)
 for(let i=2;i<w;i+=41){
  const length=12+sin(i)*8
  line(c,[[i,-62],[i+2,length-62]],'#5e784b',1.7)
  for(let j=0;j<length;j+=6)dab(c,i+(j%12?-1:4),j-60,3,6,j%12?'#7d8f50':'#91a95a',j%12?.65:-.88)
 }
 c.restore()
}
function schoolShop(c,sheet,i,x,y,t){
 if(sheet==='district'&&i===3){
  sign(c,x,y-158,142,'柳 溪 学 堂','#823f2d')
  // 钟垂在门边，下面一截拉绳随风动。
  c.save();c.translate(x+71,y-113);c.rotate(.035*sin(t*1.1))
  line(c,[[0,0],[0,76],[3*sin(t*1.2),91]],ink,2)
  dab(c,0,40,5,6,ink)
  dab(c,0,27,14,15,'#895224')
  dab(c,-1,26,11,14,brass)
  dab(c,-5,25,2,7,cream,.27)
  line(c,[[-14,37],[14,37]],ink,7)
  line(c,[[-14,35],[14,35]],brass,5)
  c.restore()
 }
 if(sheet==='district'&&i===2)sign(c,x,y-125,113,'广 播 站','#4d6b56')
}
function books(c){
 // 两边的书架分别挡住柜脚，摊布下留出空当。
 for(const x of [1093,1303])line(c,[[x,606],[x,745]],ink,6)
 shade(c,1198,594,264,'#7d8d67')
 sign(c,1198,588,109,'旧 书 摊','#52614c')
 // 靠右一架贴着一页旧画报。
 c.save();c.translate(1270,674);c.rotate(.07)
 c.fillStyle='#9d6743';c.fillRect(-17,-23,42,52)
 c.fillStyle='#ffe6b3';c.fillRect(-19,-26,42,52)
 c.fillStyle='#94a7a0';c.fillRect(-15,-20,34,31)
 dab(c,8,-11,6,6,'#fece7d')
 line(c,[[-13,5],[-3,-3],[6,5],[14,2]],'#697c57',6)
 line(c,[[-10,16],[14,16]],'#967249',2)
 line(c,[[-3,21],[8,21]],'#b28d5a',1.5)
 c.restore()
}
function playground(c,p,t,add){
 const hop=Math.abs(sin(t*4.2))
 const run=sin(t*.63)
 const x=460+run*95,y=777-run*9
 add(y,()=>children(c,x,y,hop,t))
 add(838,()=>children(c,null,838,0,t))
}
export const school={
 w:1530,h:1040,seed:1817,
 spawns:{start:at(808,301),street:at(808,301),wharf:at(268,527)},
 points:[point('go-street',811,169,811,94,86),point('go-wharf',122,514,128,428,86),
  point('bell',495,470,490,322),point('mail',1122,467,1114,359),point('books',1235,853,1195,718)],
 lanes:[[[806,0],[812,215],[796,372],[817,525],[853,686],[877,884],[1147,903],[1343,880]],
  [[0,508],[231,524],[462,521],[817,525],[1101,503],[1405,521],[1394,731],[1343,880]],
  [[442,408],[471,520]],[[1116,437],[1101,503]],
  [[1235,818],[1229,891]],[[398,520],[417,674]]],
 buildings:[['district',3,419,395,397,308],['district',2,1231,387,299,253]],
 props:[bicycle(311,427),flowers(586,412),bench(677,423),flowers(1009,402),
  ['districtProps',5,1114,437,49,101],bicycle(1343,422),
  bench(935,661),flowers(1066,773),['furniture',3,1141,751,104,125],
  ['furniture',3,1256,750,102,122],['districtProps',4,1136,812,108,98],
  ['furniture',5,1319,791,54,43],['furniture',10,1280,801,50,43],
  fence(312,964,212),fence(529,964,213),fence(717,966,162),fence(1112,964,199),
  fence(1311,963,197)],
 trees:[[152,371,5,257],[277,215,1,231],[563,186,0,239],[673,322,0,239],
  [934,227,1,253],[1002,350,3,216],[1343,241,0,232],[1457,382,5,262],
  [112,681,1,225],[126,915,3,199],[935,628,0,225],[1072,700,5,239],
  [1233,662,0,268],[1446,779,1,211],[906,1040,1,203],[1462,1005,5,270]],
 people:{books:{x:1195,y:787,speaker:'书摊摊主',age:49}},
 extraWalls:[[89,377,246,403],[576,374,730,400]],
 ground:schoolyard,shop:schoolShop,
 layers(c,s,p,t,add){
  add(392,()=>wall(c,84,397,169))
  add(392,()=>wall(c,577,394,151))
  add(752,()=>{
   c.save()
   if(p.x>1060&&p.x<1333&&p.y>572&&p.y<750)c.globalAlpha=.4
   books(c);c.restore()
  })
  playground(c,p,t,add)
 }
}
