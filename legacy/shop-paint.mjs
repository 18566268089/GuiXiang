import {img,sprite} from './artwork.mjs'
import {catalog,techniques} from './shop-catalog.mjs'
import {routes,workshop as W} from './business-data.mjs'
import {anchors,doors,weavePath} from './shop-work.mjs'
import {prepY} from './shop-prep.mjs'
import {drawPerson} from './hero.mjs'

const cream='#fff6d7', green='#264b3e', honey='#ffdd82'
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n))
const tile=(c,k,i,x,y,w,h=w)=>{if(img[k]?.width)sprite(c,k,i,x,y,w,h)}
function rect(c,x,y,w,h,color,r=10){
  c.fillStyle=color
  c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
}
function oval(c,x,y,w,h,color){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill()
}
function path(c,pts,color,width=4,dash=[]){
  c.beginPath()
  pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))
  c.lineWidth=width;c.lineCap='round';c.strokeStyle=color;c.setLineDash(dash);c.stroke()
  c.setLineDash([])
}
function tag(c,line,x,y,light=false,size=22){
  c.font='bold '+size+'px "Microsoft YaHei",sans-serif'
  c.textAlign='center';c.textBaseline='middle'
  const w=c.measureText(line).width+31
  rect(c,x-w/2,y-size*.86,w,size*1.72,light?cream:green,22)
  c.fillStyle=light?green:cream
  c.fillText(line,x,y+1)
}
function point(c,x,y,t,solid=false){
  oval(c,x,y,22+Math.sin(t*4)*4,22+Math.sin(t*4)*4,'#fff3bb66')
  oval(c,x,y,14,14,solid?honey:cream)
  oval(c,x,y,8,8,solid?'#ac571f':'#478665')
}
function backdrop(c,id){
  rect(c,0,0,720,360,'#af8951',0)
  const table=img.activities,room=img.rooms
  if(id==='inn'&&room?.width)c.drawImage(room,4,room.height*.5+5,room.width*.5-8,room.height*.44,0,0,720,360)
  else if(table?.width)c.drawImage(table,0,(id==='garden'?0:table.height*.5)+4,table.width,table.height*.5-8,0,0,720,360)
  if(id==='garden'){
    soil(c,-1,183,722,180)
    for(const x of [92,274,456,638])tile(c,'banks',4,x,201,202,48)
  }
  rect(c,0,0,720,360,'#361d1312',0)
}
function soil(c,x,y,w,h){
  const f=img.fields
  if(f?.width)c.drawImage(f,f.width*.51,f.height*.53,f.width*.47,f.height*.42,x,y,w,h)
  else rect(c,x,y,w,h,'#aa7852',4)
}
function luggage(c,x,y){
  rect(c,x-26,y-93,52,34,'#78402c')
  rect(c,x-17,y-87,34,21,'#e6cf9d')
  rect(c,x-66,y-79,132,79,'#7f452e')
  rect(c,x-62,y-77,124,69,'#bb824b')
  rect(c,x-62,y-77,124,28,'#dea266')
  path(c,[[x-60,y-50],[x+60,y-50]],'#824631',4)
  for(const shift of [-36,29]){
    rect(c,x+shift,y-78,10,73,'#633d26',2)
    rect(c,x+shift-2,y-46,14,12,'#e6c18a',2)
  }
  rect(c,x-11,y-58,22,14,'#edcb88',3)
}
function kite(c,x,y,size){
  const d=size/2
  c.save();c.translate(x,y-d);c.rotate(-.25)
  c.beginPath();c.moveTo(0,-d);c.lineTo(d*.87,-d*.22);c.lineTo(0,d);c.lineTo(-d*.87,-d*.22);c.closePath()
  c.fillStyle='#db7044';c.fill()
  path(c,[[0,-d],[0,d]],'#f4cb88',5)
  path(c,[[-.84*d,-d*.22],[.84*d,-d*.22]],'#936539',5)
  path(c,[[0,d],[20,d+7],[13,d+17],[36,d+30]],cream,3)
  for(const dx of [-1,1])oval(c,dx*d*.33,0,12,17,'#efeac4')
  c.restore()
}
function pole(c,x,y,w,h){
  const grad=c.createLinearGradient(x,y,x,y+h)
  grad.addColorStop(0,'#6f8134');grad.addColorStop(.3,'#dee188')
  grad.addColorStop(.72,'#95a247');grad.addColorStop(1,'#536733')
  rect(c,x,y,w,h,grad,h/3)
  for(let j=x+38;j<x+w-8;j+=113){
    rect(c,j,y-1,5,h+2,'#516a2f',2)
    rect(c,j+4,y,3,h,'#e8df98',2)
  }
}
const cropFrame=[0,3,4]
export const slots=(id,menu)=>(menu||routes[id].rows).length===2?[235,485]:anchors
const cropIndex=row=>row?.family==='水生'?3:row?.family==='菌类'?4:row?.family==='菊科'?1:0
function sample(c,id,row,x,y){
  if(id==='food'){
    tile(c,'kitchen',2,x,y,128,73)
    tile(c,'meals',row.tile,x,y-10,127,91)
  }else if(id==='inn')product(c,id,W.layout.indexOf(row.layout),x,y)
  else if(id==='garden')ingredient(c,row.item,x,y-44,1.16)
  else if(id==='flower'){
    if(row.bloom)tile(c,'furniture',11,x,y,145,114)
    else{
      for(let i=-1;i<2;i++){
        path(c,[[x,y],[x+i*31,y-66]],'#456234',6)
        tile(c,'crops',1,x+i*31,y-23-(1-Math.abs(i))*16,80,70)
      }
      if(row.task==='pot')tile(c,'kitchen',2,x,y,94,52)
      else rect(c,x-16,y-18,32,12,'#b54b3a',6)
    }
  }else if(row.task==='glaze')tile(c,'kitchen',2,x,y,132,95)
  else if(row.task==='stitch'||row.task==='print'){
    rect(c,x-54,y-86,108,84,'#40647d')
    for(let j=0;j<3;j++)for(let k=0;k<4;k++)oval(c,x-39+k*26,y-69+j*25,4,4,cream)
  }else{
    tile(c,'kitchen',0,x,y,131,84)
    for(let j=0;j<3;j++)pole(c,x-59,y-73+j*19,119,15)
  }
}
function product(c,id,index,x,y){
  const row=catalog(id)[index]
  if(!row.base)return sample(c,id,row,x,y)
  if(id==='food'){
    if(index===1){
      tile(c,'crops',3,x,y-19,100)
      tile(c,'kitchen',3,x-12,y,128,56)
    }else if(index===0)tile(c,'crops',0,x,y,123)
    else {
      tile(c,'crops',4,x,y,121)
      oval(c,x+31,y-17,20,25,'#f4e1b1')
    }
  }else if(id==='garden')tile(c,'crops',cropFrame[index],x,y,114)
  else if(id==='inn'){
    if(index===0)luggage(c,x,y-8)
    else tile(c,'furniture',index===1?1:0,x,y,127,111)
  }
  else if(id==='craft'){
    if(index===0)tile(c,'crops',7,x,y,116)
    else if(index===1)kite(c,x,y-10,100)
    else {
      tile(c,'kitchen',0,x,y,145,93)
      path(c,[[x-44,y-36],[x-21,y-62],[x+19,y-62],[x+42,y-36]],'#70482e',7)
      path(c,[[x-45,y-24],[x+44,y-24]],'#164842',4)
    }
  }else tile(c,index?'furniture':'crops',index?11:1,x,y,index?156:113,108)
}
const labels={
  food:['家常菜饭','莲藕鱼汤','山菇蛋面'],garden:['时蔬','莲藕','山菇'],
  inn:['过路客','写生小队','避暑家庭'],craft:['竹篮','燕子风筝','木雕'],flower:['花束','花廊']
}
function selection(c,id,q,view,t,hover){
  if(q?.repair){
    tile(c,'kitchen',0,360,317,463,240)
    tile(c,'crops',7,360,250,189,154)
    path(c,[[309,157],[335,123],[375,116],[403,144]],'#704631',18)
    path(c,[[326,132],[353,119],[383,125]],'#425f78',24)
    tag(c,q.title,360,49)
    tag(c,'沿记号处理常握的地方',360,307,true)
    return
  }
  if(!q||q.mode!=='order'){
    if(id==='inn'){
      tile(c,'furniture',0,475,293,260,216)
      tile(c,'furniture',1,183,236,218,162)
      if(q)tile(c,'furniture',4,257,342,169,120)
    }else if(id==='garden'){
      for(let k=0;k<3;k++)tile(c,'crops',view.ready?cropIndex(catalog(id).find(r=>r.item===view.crop)):6,anchors[k],261,124)
    }else if(id==='craft')tile(c,'crops',7,360,280,223)
    else if(id==='flower')tile(c,'furniture',11,360,275,240,189)
    else {
      tile(c,'furniture',2,360,295,330,240)
      if(view.box)tile(c,'kitchen',2,560,266,121,94)
    }
    tag(c,view.display||view.label,360,50,true,23)
    return
  }
  const menu=view.menu||routes[id].rows.map((_,i)=>i)
  for(const [pos,x] of slots(id,menu).entries()){
    const i=menu[pos]
    const selected=q.index===i
    const y=selected?197+3*Math.sin(t*2.8):213
    rect(c,x-92,63,184,208,selected?'#fbecc9ed':'#ead1a6a8',18)
    if(selected){
      c.strokeStyle='#fffbde';c.lineWidth=6;c.stroke()
      rect(c,x-36,52,72,19,'#b15a37',10)
    }
    oval(c,x,y,64,11,'#753f2a28')
    product(c,id,i,x,y)
    const name=labels[id][i]||catalog(id)[i].label
    tag(c,name,x,239,!selected,Math.min(23,Math.floor(150/name.length)))
  }
  if(id==='food'){
    const x=hover??slots(id,menu)[Math.max(0,menu.indexOf(q.index))]
    tile(c,'crops',7,x,354,98,75)
  }else if(q.row&&!q.row.base)tag(c,techniques[q.row.task]+(q.row.nights?' · '+q.row.nights+' 夜':''),360,314)
  else if(view.display)tag(c,view.display,360,314)
  else tag(c,{inn:['住一夜','住两夜','住三夜'][q.index],garden:['一夜可收','两夜可收','两夜可收'][q.index],
    craft:['竹篾交织','顺风起飞','沿木纹刻'][q.index],flower:q.index?'沿檐搭架':'顺着花头扎束'}[id],360,314)
}
function gate(c,g,t){
  const y=g.value
  const fill=c.createLinearGradient(0,y,0,305)
  fill.addColorStop(0,'#a7d2bf');fill.addColorStop(1,'#43867e')
  rect(c,158,79,496,221,'#6e4329')
  rect(c,162,81,488,215,'#e3b26d')
  soil(c,168,87,476,203)
  for(let x=205;x<629;x+=49)tile(c,'crops',6,x,145,48,41)
  c.save();c.globalAlpha=.89
  rect(c,168,y,476,Math.max(0,289-y),fill,1)
  c.restore()
  for(let i=0;i<9;i++){
    const x=181+((i*52+t*16)%417),v=y+5+(281-y)*((i%4)/4)
    path(c,[[x,v],[x+18,v+2],[x+32,v]],'#e6f8d599',3)
  }
  for(let i=0;i<3;i++){
    const x=284+i*119
    oval(c,x,239,59,12,'#39241955')
    tile(c,'crops',cropFrame[g.index],x,246+Math.sin(i+t)*3,106)
  }
  rect(c,73,54,118,253,'#59321f',7)
  rect(c,88,66,89,228,'#c39959',5)
  for(let j=0;j<7;j++){
    const top=76+j*33
    path(c,[[90,top],[174,top]],'#6b3e24',4)
    path(c,[[91,top+3],[173,top+3]],'#f3ce8e',2)
    path(c,[[97,top+12],[136,top+14],[170,top+10]],'#85532c70',2)
  }
  rect(c,79,g.target-23,574,46,'#3d8d58a8',5)
  path(c,[[87,g.target],[674,g.target]],cream,4,[9,10])
  rect(c,56,y-16,151,32,'#533121')
  rect(c,61,y-17,140,23,'#ecb665')
  for(const x of [78,183])oval(c,x,y-6,6,6,'#77552d')
  point(c,131,y-5,t)
  tag(c,Math.abs(y-g.target)<=33?'水线到了，松手':y>g.target?'向上提闸':'往下压闸',375,41)
}
function harvest(c,g,t){
  for(let i=0;i<4;i++){
    const x=151+i*136
    if(g.progress<(i+1)/4){
      oval(c,x,263,56,10,'#513b2077')
      tile(c,'crops',cropFrame[g.index],x,263,129)
    }else tile(c,'crops',cropFrame[g.index],606-i*19,143,57)
  }
  path(c,[[142,211],[585,211]],cream,6,[9,10])
  point(c,145+g.progress*398,211,t)
  tile(c,'crops',7,577,160,108)
  tag(c,'沿着田垄收进菜筐',320,55)
}
function desk(c,g,t){
  const target=g.target
  tile(c,'furniture',0,613,228,170,147)
  tile(c,'furniture',7,75,182,90,105)
  rect(c,target-84,148,168,142,'#faf9ae77')
  c.strokeStyle=cream;c.setLineDash([11,6]);c.lineWidth=5;c.stroke();c.setLineDash([])
  if(g.aligned)tile(c,'furniture',1,target,239,182,140)
  if(g.aligned)luggage(c,g.value,295)
  else tile(c,'furniture',1,g.value,280,178,136)
  point(c,g.value,243,t)
  tag(c,W.desk[g.index],target,111)
}
function tea(c,g,t){
  tile(c,'furniture',4,415,352,400,247)
  tile(c,'kitchen',2,404,301,210,134)
  const amount=clamp((g.value-155)/339,0,1)
  oval(c,404,236,Math.max(6,amount*100),Math.max(4,amount*36),'#ac712d')
  if(g.pressed||g.held)path(c,[[279,154],[340,172],[402,232]],'#efb65a',7)
  c.save();c.translate(210,129);c.rotate(amount*.75)
  oval(c,0,0,65,49,'#fdf7da')
  oval(c,2,-45,36,8,'#557789')
  path(c,[[31,-3],[64,-7],[85,-36]],'#fdf3d0',21)
  c.restore()
  path(c,[[146,319],[585,319]],green,13)
  path(c,[[399,319],[471,319]],'#a7e687',13)
  point(c,g.value,319,t)
}
function cut(c,g,t){
  const x=g.target
  tile(c,'kitchen',0,357,323,590,291)
  if(g.index===2){
    for(let j=0;j<4;j++)path(c,[[134,157+j*16],[547,134+j*19]],'#925f39',4)
  }else{
    for(let j=0;j<3;j++)pole(c,126,111+42*j,465,37)
  }
  rect(c,x-19,67,38,223,'#46764ac7')
  path(c,[[x,85],[x,287]],cream,5,[7,9])
  const y=75+g.progress*162
  if(g.progress)path(c,[[x,98],[x,y]],'#3f2416',7)
  tile(c,'kitchen',4,g.value+55,y+24,177,47)
  point(c,x,y,t)
  tag(c,'从上往下切',x,316)
}
function weave(c,g,t){
  tile(c,'kitchen',0,357,329,610,301)
  for(const [x] of weavePath){
    c.save();c.translate(x,174);c.rotate(Math.PI/2);pole(c,-120,-16,240,32);c.restore()
  }
  path(c,weavePath,cream,6,[7,9])
  if(g.step>0)path(c,weavePath.slice(0,g.step),'#855130',16)
  if(g.step>0)path(c,weavePath.slice(0,g.step),honey,10)
  if(g.step<weavePath.length)point(c,...weavePath[g.step],t,true)
  tag(c,'一上一下穿过竹篾',360,310)
}
function flowers(c,g,t){
  const arch=g.task==='arch'
  if(arch){
    for(let i=0;i<3;i++){
      const x=anchors[i]
      tile(c,'houses',[3,2,5][i],x,186,174,144)
      tag(c,W.doors[doors[i]],x,202,g.door!==doors[i],20)
    }
    tile(c,'crops',1,g.value,142+5*Math.sin(t*2),111,100)
  }else{
    oval(c,500,123,68,68,'#f8f0b94a')
    c.strokeStyle=cream;c.lineWidth=4;c.setLineDash([6,8]);c.stroke();c.setLineDash([])
    point(c,500,123,t)
  }
  const v=arch?clamp((g.value-360)*.48,-90,90):clamp(g.value-360,-188,200)
  c.save()
  c.translate(360,319)
  c.rotate(Math.atan2(v,arch?76:174))
  const h=arch?86:220
  for(let i=-1;i<=1;i++){
    path(c,[[i*8,0],[i*42,-h]],'#5b8141',7)
    tile(c,'crops',1,i*43,-h+39+22*Math.abs(i),98,86)
  }
  c.beginPath();c.moveTo(-52,-81);c.lineTo(46,-81);c.lineTo(18,21);c.lineTo(-12,25);c.closePath()
  c.fillStyle='#f3ddae';c.fill()
  path(c,[[-28,-24],[31,-24]],'#b04333',9)
  c.restore()
}
function ingredient(c,k,x,y,size=1){
  c.save();c.translate(x,y);c.scale(size,size)
  oval(c,0,27,55,11,'#4c2a1933')
  if(!['时蔬','山菇','鲜鱼','鸡蛋','莲藕'].includes(k)){
    tile(c,'kitchen',2,0,42,115,68)
    const grain=/稻米|小麦|黄豆|糯米|面粉|玉米/.test(k)
    const pigment=/番茄|草莓|咸肉|虾仁/.test(k)?'#cb5c40':/红薯|茄子|蓝靛/.test(k)?'#784977':
      /豆腐|糯米|稻米|面粉|萝卜/.test(k)?'#fff3d4':/南瓜|桂花|菊花|玉米|小麦|黄豆/.test(k)?'#edaa3f':
      /红糖|芝麻/.test(k)?'#9a523b':'#62914e'
    for(let i=0;i<(grain?35:6);i++){
      const dx=Math.sin(i*5)*32,dy=Math.cos(i*1.3)*9-7
      oval(c,dx,dy,grain?7:17,grain?9:19,pigment)
      oval(c,dx-4,dy-5,grain?2:5,grain?3:6,'#fff8b851')
    }
    if(/花/.test(k))tile(c,'crops',1,0,23,92,87)
  }
  if(k==='时蔬')tile(c,'crops',0,0,33,103,94)
  if(k==='山菇')tile(c,'crops',4,0,35,105,88)
  if(k==='鲜鱼')tile(c,'kitchen',3,0,25,145,61)
  if(k==='鸡蛋'){
    for(const dx of [-24,15]){
      oval(c,dx,0,27,34,'#d7a262')
      oval(c,dx-2,-2,25,31,'#f5d2a0')
      oval(c,dx-8,-16,9,7,'#ffebc9')
    }
  }
  if(k==='莲藕'){
    for(const dx of [-23,14]){
      oval(c,dx,-3,37,33,'#a1744b')
      oval(c,dx,-7,38,32,'#e5c18c')
      oval(c,dx+1,-10,35,28,'#fbebc9')
      for(let n=0;n<7;n++)oval(c,dx+21*Math.cos(n*.898),-10+16*Math.sin(n*.898),5,5,'#c49664')
      oval(c,dx,-10,4,4,'#ba8455')
    }
  }
  c.restore()
}
function basket(c,p,x,y,scale=1){
  c.save();c.translate(x,y);c.scale(scale,scale)
  oval(c,0,68,86,15,'#3b1c163b')
  for(const [color,width] of [['#804e2f',15],['#d7a15b',9],['#eec57a',3]]){
    c.beginPath();c.ellipse(0,-10,70,78,0,Math.PI,Math.PI*2)
    c.strokeStyle=color;c.lineWidth=width;c.stroke()
  }
  oval(c,0,-1,99,38,'#88542f')
  oval(c,0,0,92,33,'#664124')
  for(const [i,k] of p.packed.entries())ingredient(c,k,(i-(p.packed.length-1)/2)*Math.min(63,159/p.packed.length),-25,p.packed.length>2?.51:.84)
  for(let j=0;j<6;j++){
    const w=92-j*3
    oval(c,0,13+j*8,w,23,'#91552a')
    oval(c,0,16+j*8,w,22,j%2?'#c98c47':'#e7af61')
  }
  for(let x=-80;x<90;x+=19)path(c,[[x,11],[x*.85,58]],'#9466388a',5)
  path(c,[[-95,0],[-73,13],[-28,21],[39,21],[75,12],[94,0]],'#ffde9d',8)
  rect(c,-10,25,21,40,'#a24832',3)
  c.restore()
}
function enamel(c,x,y){
  c.save();c.translate(x,y)
  rect(c,-45,-23,90,39,'#496e85')
  rect(c,-42,-19,84,30,'#f2e7ce')
  oval(c,0,-19,45,10,'#315870')
  oval(c,0,-21,41,8,'#fff7db')
  path(c,[[-12,-22],[-11,-30],[12,-30],[13,-22]],'#385776',5)
  c.fillStyle='#955437';c.font='bold 21px KaiTi';c.textAlign='center';c.textBaseline='middle'
  c.fillText('砚',0,-4);c.restore()
}
function greet(c,p,q,t){
  const enter=Math.min(1,Math.max(0,(t-p.started)*1.2))
  const room=img.rooms
  if(room?.width)c.drawImage(room,room.width*.5+3,4,room.width*.5-7,room.height*.43,0,0,720,360)
  tile(c,'furniture',2,546,285,270,208)
  basket(c,p,506,217,.53)
  tile(c,'furniture',5,207,310,96,90)
  const x=205-(1-enter)*122
  const yan=q.person==='yan'
  c.save();c.translate(x,295);c.scale(2,2)
  drawPerson(c,0,0,enter===1?'down':'right',enter===1?-1:t*5,yan?3:5,yan?32:50,'',t)
  c.restore()
  tile(c,'furniture',4,304,345,225,147)
  if(yan)enamel(c,349,263-Math.sin(enter*Math.PI)*17)
  tag(c,q.guest,x,71,true)
}
function prep(c,p,q,t){
  if(p.staged){greet(c,p,q,t);return}
  tile(c,'kitchen',0,124,293,221,233)
  tile(c,'furniture',2,581,269,217,177)
  const full=p.items.length===p.packed.length
  const target=full?586:350
  rect(c,target-94,86,188,179,'#fffac221',20)
  c.strokeStyle='#fff7d1';c.setLineDash([9,9]);c.lineWidth=4;c.stroke();c.setLineDash([])
  for(const [i,k] of p.items.entries()){
    const y=prepY(p,i)
    if(!p.packed.includes(k)&&p.hold!==k){
      if(i===p.selected&&!p.hold)oval(c,125,y-2,83,51,'#f6edac65')
      const many=p.items.length>2
      ingredient(c,k,many?80:125,y,many?.58:p.items.length===1?1.23:.86)
      tag(c,k,many?156:125,many?y:y+44,true,19)
    }
  }
  if(p.hold!=='菜篮')basket(c,p,350,185,.9)
  if(!p.hold){
    const x=full?440:207
    path(c,[[x,176],[x+48,176]],cream,6)
    path(c,[[x+35,163],[x+48,176],[x+35,189]],cream,6)
    point(c,full?350:125,full?176:prepY(p,p.selected),t)
  }
  if(p.items.length<3)tag(c,'原料',125,38)
  tag(c,'菜篮 '+p.packed.length+'/'+p.items.length,350,38)
  tag(c,'灶台',586,38)
  if(p.hold==='菜篮')basket(c,p,p.x,p.y,.95)
  else if(p.hold)ingredient(c,p.hold,p.x,p.y,1.09)
}
function tracing(c,g,t){
  const points=g.route
  const ink=g.task==='vine'||g.task==='sow'?'#578348':g.task==='stitch'?'#d65035':'#bb8042'
  if(g.task==='vine'){
    for(const x of [257,465])pole(c,x,64,22,240)
    for(const y of [95,169,221])pole(c,210,y,300,18)
  }else if(g.task==='sow'){
    soil(c,69,82,580,204)
    for(const [i,[x,y]] of points.entries()){
      oval(c,x,y,31,20,'#643f29')
      if(i<g.step)tile(c,'crops',6,x,y+8,73,59)
    }
  }else if(g.task==='linen'||g.task==='stitch'||g.task==='print'){
    rect(c,98,70,524,221,'#5d4b35')
    rect(c,103,67,514,213,g.task==='linen'?'#abbb8a':'#496d83')
    for(let k=0;k<4;k++)path(c,[[112,93+44*k],[211,80+44*k],[417,109+44*k],[604,89+44*k]],'#f4d7a651',6)
    if(g.task==='linen')rect(c,124,90,104,159,'#ece4bd',18)
    if(g.task==='print')for(const [x,y] of points.slice(0,g.step))tile(c,'crops',1,x,y+41,95)
  }else if(g.task==='pot'){
    tile(c,'kitchen',2,360,306,181,117)
    for(const [x,y] of [points[0],points.at(-1)])tile(c,'crops',1,x,y+43,122)
  }else if(g.task==='join'){
    tile(c,'kitchen',0,360,308,599,269)
    path(c,points,'#633522',46)
  }else{
    rect(c,113,64,494,226,g.task==='fold'?'#708d4c':'#efdaab')
    if(g.task==='press')for(const [x,y] of points)tile(c,'crops',1,x,y+45,96,84)
  }
  path(c,points,'#55412c88',10)
  path(c,points,cream,5,[7,10])
  if(g.step>1)path(c,points.slice(0,g.step),ink,12)
  for(let i=0;i<points.length;i++){
    const [x,y]=points[i]
    if(g.step===i)point(c,x,y,t,true)
    else oval(c,x,y,11,11,g.step>i?honey:cream)
  }
  tag(c,techniques[g.task]+' · '+g.step+' / '+points.length,360,36)
}
function adjust(c,g,t){
  const progress=clamp((g.value-100)/521,0,1)
  if(g.task==='light'){
    rect(c,0,0,720,360,'rgba(23,32,50,'+(.72-.45*progress)+')',0)
    oval(c,360,187,43+progress*189,35+progress*133,'#ffe7a945')
    oval(c,360,194,38+progress*85,39+progress*64,'#ffefc55e')
    rect(c,312,258,96,13,'#714628',4)
    rect(c,344,176,32,83,cream,6)
    oval(c,360,161-24*progress,11+6*progress,20+24*progress,'#ffbd4b')
    oval(c,360,167-19*progress,7,14+16*progress,'#fffed7')
  }else if(g.task==='shade'){
    for(let i=0;i<5;i++)tile(c,'crops',6,162+100*i,263,121)
    for(const x of [104,594])pole(c,x,95,24,164)
    rect(c,105,101,g.value-89,161,'#25351f64')
    for(let x=104;x<g.value;x+=17)pole(c,x,75,17,82)
  }else{
    tile(c,'kitchen',2,360,284,417,212)
    path(c,[[117,181],[g.value,181]],'#306c7888',36)
    pole(c,g.value-9,53,21,119)
    rect(c,g.value-16,154,36,37,'#274d57',3)
  }
  path(c,[[100,305],[621,305]],green,15)
  path(c,[[g.target-43,305],[g.target+43,305]],'#b4e7ae',15)
  point(c,g.value,305,t)
  tag(c,techniques[g.task]+' · '+(Math.abs(g.target-g.value)<=43?'刚刚好，松手':'沿刻度左右拖动'),360,40)
}
const painters={gate,harvest,desk,tea,cut,weave,arch:flowers,wrap:flowers}
export function paintWork(c,id,q,view,game,time,hover,board){
  c.save()
  c.setTransform(c.canvas.width/720,0,0,c.canvas.height/360,0,0)
  backdrop(c,id)
  if(board)prep(c,board,q,time)
  else if(game){
    const draw=painters[game.task]||(game.route?tracing:adjust)
    draw(c,game,time)
    if(game.completed&&id==='craft'){
      rect(c,197,69,326,230,'#fffae3ed',15)
      product(c,id,game.product,360,223)
      tag(c,q?.repair?'样件修好了':'手里多了一件'+(labels.craft[game.product]||catalog(id)[game.product].label),360,261)
    }
  }
  else selection(c,id,q,view,time,hover)
  c.restore()
}
