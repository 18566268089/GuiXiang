import {drawPerson} from './hero.mjs'
import {img,sprite} from './artwork.mjs'

// 相纸只在打开日记或小桥翻面时显影。画面由原角色和地图绘制，存档仅留选择。
const cache=new Map()
function print(photo,age){
  if(typeof document==='undefined')return ''
  const key=photo+(age>=65?'old':'young')
  if(cache.has(key))return cache.get(key)
  const sheet=document.createElement('canvas')
  sheet.width=800;sheet.height=470
  const c=sheet.getContext('2d')
  if(!c)return ''
  c.scale(2,2);c.lineJoin='round';c.lineCap='round'
  const rect=(x,y,w,h,color,r=0)=>{
    c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
  }
  const oval=(x,y,w,h,color,a=0)=>{
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,a,0,Math.PI*2);c.fill()
  }
  const line=(x,y,x2,y2,color,w=1)=>{
    c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke()
  }
  const sand='#f3e0b7',wood='#815039',shadow='#58322238'
  const toss=n=>Math.abs(Math.sin(n*35.6)*123.45)%1
  if(photo==='tree'){
    rect(0,0,400,235,'#e9e3be')
    rect(0,152,400,83,'#d2cf88')
    oval(186,219,172,49,sand)
    if(img.trees){
      sprite(c,'trees',0,371,168,170,185)
      sprite(c,'trees',1,326,153,116,132)
      sprite(c,'trees',0,81,164,241,222)
    }
    if(img.houses)sprite(c,'houses',0,31,178,280,205)
    rect(0,0,400,235,'#fff1ce53')
    // 箱子的旧包角、提手和前袋。
    oval(117,209,58,6,shadow)
    rect(108,150,22,15,wood,5);rect(112,154,14,10,sand,3)
    rect(86,159,66,50,wood,6);rect(87,159,62,47,'#bf7946',6)
    rect(92,165,50,34,'#dc9957',5)
    for(const x of [99,131]){
      rect(x,159,6,47,'#955532',3);rect(x-2,175,10,8,'#fee1a1',2)
    }
    c.save();c.translate(187,209);c.scale(2.18,2.18)
    drawPerson(c,0,0,'down',-1,-1,age,'',1);c.restore()
    // 小树稍过肩，粉笔印留在树干上。
    oval(271,207,50,7,shadow)
    line(269,206,262,123,'#805335',11);line(269,206,265,123,'#b17943',5)
    line(267,168,248,145,'#8e693a',5);line(264,139,285,112,'#8e693a',6)
    for(let i=0;i<110;i++){
      const t=i*2.4,r=Math.sqrt(i/110)
      const x=268+Math.cos(t)*r*49,y=116+Math.sin(t)*r*36
      oval(x,y,4+toss(i)*6,3+toss(i+7)*4,['#91a253','#96a14a','#baca6a','#d4d676','#7c9454'][i%5],t)
    }
    line(261,157,272,156,'#fffbe2',3)
    for(let i=0;i<100;i++){
      const x=toss(i+1)*400,y=174+62*toss(i+6)
      if(x>65&&x<307)continue
      line(x,y,x+6*toss(i)-2,y-9*toss(i+12),'#929954aa',2)
      if(i%3===0)oval(x,y-7,3,2,'#fff8c9')
    }
  }else{
    // 日光从门外斜斜落下。镜头只拍到裤脚和鞋，屋里的行李不入画。
    rect(0,0,400,235,'#caae84')
    for(let i=0;i<7;i++){
      const x=i*67-30
      rect(x,0,66,44,i%2?'#a47951':'#ae825b')
      line(x,0,x,43,'#815538')
    }
    for(let i=0;i<4;i++){
      const y=75+60*i
      line(0,y,400,y,'#a68a66',3)
      for(let j=0;j<4;j++)line(j*129+(i%2)*70,y,j*129+(i%2)*70,y+59,'#ac8e6a',2)
    }
    rect(0,35,400,38,wood)
    rect(0,36,400,21,'#bd8857')
    for(let i=0;i<27;i++)line(toss(i)*420,37+i%21,toss(i)*420+17,38+i%21,'#f6d18d3d')
    line(0,57,400,57,'#efd198',3)
    rect(0,73,400,10,shadow)
    for(const x of [-2,364]){
      rect(x,0,38,91,'#653c2d')
      rect(x+4,0,20,82,'#9d5c38')
      rect(x-8,78,58,29,'#926c55',3)
    }
    for(let i=0;i<74;i++){
      const x=toss(i)*400,y=81+toss(i+3)*154
      oval(x,y,1+4*toss(i+2),1,'#8d643b48')
      if(i%4===0)oval(x,y,3,6,i%8?'#f1cb72':'#9b9c58',i)
    }
    for(const [x,y,a] of [[148,163,-.12],[235,178,1.18]]){
      c.save();c.translate(x,y);c.rotate(a)
      oval(-7,-19,34,66,shadow)
      rect(-27,-85,54,115,'#493022',26)
      rect(-27,-84,54,108,'#e3bc83',25)
      rect(-26,-82,52,104,'#7c4228',24)
      rect(-23,-80,46,78,'#9b5632',23)
      oval(-3,-62,18,14,'#b67549');oval(-10,-69,8,4,'#dc995e',-.45)
      oval(0,0,20,18,'#56311c')
      oval(0,-1,16,15,'#f8e8c6')
      for(let i=0;i<3;i++){
        line(-13,-44+i*9,12,-40+i*9,'#ffdc9c',2.5)
        line(-12,-39+i*9,12,-46+i*9,'#eec08a',2)
      }
      c.restore()
      c.save();c.translate(x,y);c.rotate(x<180?.05:-.21)
      rect(-26,-3,52,102,'#374958',4);rect(-19,1,43,98,'#506573',6)
      rect(-29,-8,58,21,'#34495b',4);rect(-28,-8,55,15,'#647989',4)
      line(-18,18,-11,94,'#829194',3);c.restore()
    }
  }
  const sun=c.createLinearGradient(0,28,377,210)
  sun.addColorStop(0,'#fff5bf52');sun.addColorStop(.53,'#ffe2ad10');sun.addColorStop(1,'#9f633832')
  rect(0,0,400,235,sun)
  const result=sheet.toDataURL('image/jpeg',.94)
  cache.set(key,result)
  return result
}

export function albumPhoto(s,preview=false){
  const d=s.dialogue
  if(!['tree','shoes'].includes(d?.photo))return ''
  if(!preview&&d.print==='later')return '<p class="storySlip">回乡照暂存在小桥那里。</p>'
  const tree=d.photo==='tree'
  const folded=!tree&&!preview&&!d.print
  const caption=tree?'树下 · 量身高的那天':folded?'门槛 · 相纸还在小桥手里':'门槛 · 没有裁掉的那一角'
  const src=print(d.photo,d.photoAge||25)
  return '<figure class="storyPhoto'+(folded?' folded':'')+'"><div>'+
    (src?'<img src="'+src+'" alt="'+(tree?'小树梢和肩头差不多高':folded?'门槛边的鞋尖':'一只鞋尖朝家，一只朝路口')+'">':'')+
    '</div><figcaption>'+caption+'</figcaption></figure>'
}
