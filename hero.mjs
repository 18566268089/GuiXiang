import {drawNeighbor} from './artwork.mjs'
// 暖色绘本。局部身高约 180，原点为脚底，镜像只改变朝向。
// 第一项为玩家，其后八项按 faces 的两行四格排列。
const cast = [
  // 身高、身宽、头发/亮面、上衣/阴影、下装/阴影、鞋
  [81,21,'#493833','#815e48','#fff5dc','#dcc29d','#51677c','#384d61','#774838'],
  [75,19,'#584034','#966542','#edb356','#cb863c','#617266','#465953','#98573a'],
  [83,23,'#383235','#655047','#fae7c5','#cbac88','#546152','#354a41','#694634'],
  [78,19,'#483331','#7a5642','#fff3de','#ddc8b7','#718687','#4e696d','#743f35'],
  [83,20,'#393439','#655148','#fffaf0','#c0cbd0','#485975','#394557','#473d3c'],
  [76,23,'#473733','#7f6150','#3c6260','#304b4a','#78524a','#553f40','#5b3930'],
  [76,21,'#e9d4b8','#fff1dd','#92694c','#6e4f3c','#655952','#473f3d','#594839'],
  [80,25,'#50403c','#84634e','#596f95','#3e526f','#776554','#554b41','#65432f'],
  [75,19,'#42312f','#78533e','#ef9c88','#bf6c5b','#b77863','#80503f','#944c3d']
]
const {sin,cos,atan2,abs,max,min,PI}=Math
const tau=PI*2, both=[-1,1], chalk='#fff2d6', nut='#754931'
const paths=new Map()
let chalkPattern
// 每一块衣片共用同一张固定笔触，随身体移动。缓存里只放静态路径。
function texture(c){
  if(chalkPattern)return chalkPattern
  const tile=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(96,96):document.createElement('canvas')
  tile.width=tile.height=96
  const t=tile.getContext('2d')
  let seed=43
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  for(let i=0;i<640;i++){
    const x=rand()*96,y=rand()*96,s=i<130?2:1
    t.beginPath()
    t.strokeStyle=rand()<.54?'#fff8e821':'#6d493a1b'
    t.lineWidth=rand()*1.8*s
    t.moveTo(x,y);t.lineTo(x+rand()*3*s,y-rand()*4*s);t.stroke()
  }
  chalkPattern=c.createPattern(tile,'repeat')
  return chalkPattern
}
function brush(c){
  const pigment=texture(c)
  function shape(d){
    if(typeof d==='string'){
      if(!paths.has(d))paths.set(d,new Path2D(d))
      return paths.get(d)
    }
    if(!Array.isArray(d))return d
    const z=new Path2D()
    z.moveTo(d[0],d[1])
    for(let j=2;j<d.length;j+=2)z.lineTo(d[j],d[j+1])
    z.closePath()
    return z
  }
  function fill(d,col,grain=false){
    const z=shape(d)
    c.fillStyle=col;c.fill(z)
    if(grain){c.fillStyle=pigment;c.fill(z)}
  }
  function oval(x,y,rx,ry,col,angle=0){
    c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,angle,0,tau);c.fill()
  }
  function line(col,w,x,y,u,v){
    c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
  }
  function stroke(d,col,w){
    c.strokeStyle=col;c.lineWidth=w;c.stroke(shape(d))
  }
  return {c,fill,oval,line,stroke}
}

function face(T,q,under=false){
  const {c,fill,line,stroke,oval}=T
  const {i,side,back,wave,age,nx,ny,bend,hair,shine,skin,warm,time}=q
  const elderly=age>=65||i===5, broad=i===4||i===6
  const bob=i===0,long=i===2,bun=i===4,braids=i===7, cropped=i===6
  const loose=i===-1||i===1
  const cheeks=side?[1]:both
  c.save()
  c.translate(nx,ny)
  c.rotate(side?bend*.41+(elderly?.09:.015):wave*.037)
  c.translate(side?4:0,-15)
  c.scale(broad?1.21:1.09,1.095)
  // 发髻、长发和短发的轮廓各自独立。
  if(bun){
    const x=side?-17:back?0:-14
    oval(x,6,11,9,hair,-.42)
    line('#ad7b40',2.7,x-13,0,x+3,4)
    oval(x-13,0,3.5,3.8,'#79a089')
    oval(x-14,-1,1.4,1.3,chalk)
  }
  if(long&&(back||under)){
    c.save();c.translate(side?-11:0,-6);c.rotate(.09*wave+(side?.14:0))
    fill('M-15 -3 Q-20 10 -19 18 Q-17 27 -24 44 Q-9 40 -3 47 Q10 42 20 46 Q14 29 17 9 L13 -9 Z',hair,true)
    stroke('M-15 4 Q-17 12 -15 21 Q-13 29 -19 38 M10 8 Q8 26 13 35',shine,2.2)
    c.restore()
  }
  if(under){c.restore();return}
  if(bob){
    const cut='M-17 -7 Q-21 -1 -21 7 Q-19 14 -25 17 Q-20 18 -17 16 Q-16 23 -5 21 L8 20 Q23 23 23 12 Q19 10 19 -2 Q16 -16 5 -18 Z'
    c.save();if(side)c.translate(-5,0)
    fill(cut,hair,true);stroke('M-16 -2 Q-21 5 -17 13 M-16 8 Q-13 13 -15 16 M13 -3 Q19 5 17 15',shine,2);c.restore()
  }
  if(!back){
    const profile='M-15 5 Q-18 -15 5 -15 Q16 -13 16 3 L19 7 L16 8 Q18 19 3 18 Q-14 16 -15 5Z'
    const front='M-17 0 C-14 -22 17 -22 17 2 Q18 18 1 19 Q-18 18 -17 0Z'
    for(const k of cheeks)if(!side)oval(k*16.2,5.5,3.8,4.5,skin,.19*k)
    fill(side?profile:front,skin,true)
    fill(side?'M-12 1 L3 -10 L1 4 Q-4 15 5 18 L-5 15Z':'M-16 1 L-12 -2 Q-14 9 -6 16 L-13 12Z',warm)
    const blink=(time+i*.73+6)%4.19>4.05
    for(const k of cheeks){
      const ex=side?10:k*7.4
      oval(side?4.2:k*10.3,8,4.1,2.9,'#e86e5191',k*-.21)
      line(i===5?chalk:shine,cropped?2.3:1.75,ex-2.6,-1,ex+2.1,-1.45)
      if(blink||i===5||cropped){
        c.beginPath();c.moveTo(ex-2.5,4.8);c.quadraticCurveTo(ex,1.3,ex+2.6,4.8)
        c.strokeStyle='#543126';c.lineWidth=1.8;c.stroke()
      }else oval(ex,4,1.83,2.52,'#432f2b')
      if(i===3){
        oval(ex,4,5.9,5.6,'#ebf7f31c')
        c.beginPath();c.ellipse(ex,4,5.85,5.7,0,0,tau);c.strokeStyle='#534940';c.lineWidth=1.6;c.stroke()
        if(side||k>0)line('#534940',1.5,ex-5.8,3,side?-5:-1.8,2)
        line('#fff8eaad',1.36,ex+1,-.3,ex+3.2,.8)
      }
      if(elderly||i===4)line(warm,1.2,ex+3*k,5,ex+5*k,6)
    }
    if(!side)line('#c67753',1.4,-.5,6,1,7.7)
    if(i===5||cropped){
      const beard=i===5?chalk:hair
      if(i===5)fill(side?'M0 10 Q10 16 16 11 Q16 24 9 24 Q1 22 0 10Z':'M-14 10 Q-5 16 0 14 Q9 15 14 10 Q10 23 0 24 Q-12 21 -14 10Z',beard,true)
      else stroke(side?'M2 14 Q5 18 12 17':'M-11 14 Q0 21 11 14','#775341bc',2.9)
      for(const k of cheeks)oval(side?10:k*4.3,10,5.4,2,beard,side?-.24:k*.26)
    }
    if(bob||braids)fill(side?'M8 11 L15 10 Q13 17 8 11Z':'M-5 11 Q0 12 5 11 Q0 19 -5 11Z','#ad5138')
    else stroke(side?'M8 12 Q11 14 14 11':'M-4 12 Q0 14.6 4 12','#8c462f',1.55)
  }
  const rear='M-18 2 Q-24 -15 -8 -18 Q4 -23 13 -16 Q22 -10 19 4 L16 9 L14 7 Q12 13 13 15 L4 14 L-2 17 Q-8 13 -13 16 L-16 7 L-19 9Z'
  const tuft='M-17 4 Q-22 0 -18 -8 Q-22 -15 -14 -15 Q-12 -20 -6 -18 Q-3 -22 4 -18 Q17 -20 16 -13 Q22 -10 18 -2 L16 4 Q12 2 12 -7 Q10 -1 6 -2 Q7 -6 4 -9 Q-1 -2 -6 0 L-4 -6 L-13 1 L-12 -7Z'
  const curls='M-8 10 Q-9 4 -6 0 L-1 4 L2 -5 Q4 -3 7 -3 Q6 -7 8 -10 Q13 -3 18 -3 L16 -8 Q23 -8 16 -15 Q10 -21 4 -18 Q-2 -23 -8 -18 Q-19 -19 -18 -10 Q-26 -6 -20 -2 Q-25 6 -17 7 Q-17 13 -8 13Z'
  const parted='M-16 6 Q-26 -16 -7 -19 Q1 -22 4 -18 Q19 -19 19 -4 L16 5 Q14 -8 4 -11 Q-1 -4 -9 -2 L-5 -7 Q-13 -5 -16 6Z'
  const neat='M-8 15 Q-24 10 -19 -8 Q-16 -22 2 -19 Q17 -22 19 -5 Q12 -6 9 -11 Q5 -3 -2 0 L-4 6 L-7 4Z'
  const short='M-16 6 L-19 -9 L-14 -14 L-15 -17 L-10 -15 L-8 -19 L-4 -17 L0 -20 L4 -17 L11 -18 L10 -15 L15 -15 L18 -5 L16 2 Q15 -9 8 -11 L6 -8 L1 -12 Q-11 -13 -16 6Z'
  fill(back?rear:side?loose?curls:neat:loose?tuft:cropped||i===5?short:parted,hair,true)
  if(side){
    oval(-5,5,3.9,4.7,skin,-.22)
    line('#bd7759',1.3,-6,4,-4,6)
    if(long||bun||braids)oval(-5,9,1.7,1.7,chalk)
  }
  if(loose||bob)stroke('M-15 -9 Q-17 -21 -5 -18 M1 -16 Q5 -23 11 -19',hair,1.8)
  stroke('M-14 -8 Q-10 -16 -4 -14 M-7 -10 Q-3 -15 3 -15',shine,2.25)
  if(age>=50&&i!==5)stroke(side?'M-12 -4 L-9 2 M-8 -3 L-7 0':'M-17 1 L-15 -7 M16 1 L14 -6','#d2bda8',2.2)
  if(long){
    if(!back)fill(side?'M-8 7 L-12 29 L-15 23 L-13 5Z':'M-16 4 Q-18 12 -16 20 L-18 33 Q-9 22 -14 13Z',hair,true)
    c.save();c.translate(side?-18:back?0:-16,5);c.rotate(.15+wave*.13)
    stroke('M0 0 Q-16 -11 -10 0 Q-7 3 0 0 Q12 -10 10 0 Q7 4 0 0 L-5 16 M0 0 L4 12','#c2573f',3.2)
    oval(0,0,3,2.8,'#df7a4a')
    c.restore()
  }
  if(braids)for(const k of side?[-1]:both){
    c.save();c.translate(k*(side?14:13),8);c.rotate(k*-.08+wave*.17+(side?.2:0))
    for(let j=0;j<5;j++){
      const u=j%2?1:-1
      oval(u,j*5,4.3,5.9,hair,-u*.51)
      line(shine,1.8,u-1,5*j-2,2*u,5*j+1)
    }
    line('#c45948',2.9,-3,22,3,22)
    fill([-2,23,3,23,5,31,-4,29],hair)
    c.restore()
    const x=k*15
    for(let j=0;j<6;j++)oval(x+3.6*cos(j*tau/6),-7+3.6*sin(j*tau/6),2.2,2.3,chalk)
    oval(x,-7,2.6,2.5,'#e8a43e')
  }
  if(i===5){
    fill('M-31 -5 Q-22 -16 -4 -23 Q5 -26 30 -6 Q21 -1 12 -3 Q-6 -7 -31 -5Z','#da9e51',true)
    stroke('M-30 -5 Q-4 -10 29 -5','#fbe1a1',3)
    stroke('M-4 -20 L-18 -10 M0 -20 L-4 -11 M4 -19 L13 -10','#b27437',1.7)
  }
  c.restore()
}

function layers(T,q){
  const {c,fill,line,oval,stroke}=T
  const {i,side,back,w,hip,hx,lean,wave,coat,shade,pants,fold}=q
  c.save()
  c.translate(hx,hip);c.rotate(lean)
  const r=side?w*.83:w,f=side?r-4:0
  if([2,4,7].includes(i)){
    c.save()
    c.rotate(side?wave*.07:wave*.035)
    const a=r+10+(side?5+abs(wave)*12:0)
    fill([-r,-8,r,-8,a,48,a*.54,50,1,49,-a*.69,51,-a,48],pants,true)
    fill([-r,-8,-r*.35,-5,-a*.57,49,-a,48],fold)
    line(fold,2,a*.44,21,a*.59,48)
    line('#f6dba161',2,-a*.77,45,a*.9,45)
    c.restore()
  }
  const hem=i===3?26:i===4?12:5
  fill([-r,hem-3,-r+1,-36,-r,-47,-r+6,-54,-4,-57,7,-57,r-4,-52,r,-36,r+2,hem-1,2,hem],coat,true)
  fill([-r,hem-3,-r+1,-46,-r+10,-48,-r+7,-18,-r*.29,hem-1],shade)
  line(shade,1.9,r*.52,-12,r-1,-16)
  if(!back){
    line(shade,1.4,f+1,-44,f,hem-2)
    if(i===0||i===3){
      fill([f-9,-55,f+6,-55,f+2,hem,f-4,hem],i===0?chalk:'#7992b1')
      fill([f-11,-54,f-8,-41,f-13,-40,f-4,-21,f-7,-54],shade)
    }
    if(i===4||i===5){
      line('#efd2a3',1.9,f-6,-55,f+4,-49)
      line('#efd2a3',1.8,f+4,-49,f+4,-4)
      for(let j=0;j<3;j++)line('#efc992',2.3,f,-41+j*13,f+8,-42+j*13)
    }else{
      fill([f-12,-53,f-6,-58,f+1,-48,f-7,-43],i===0?'#ffcc75':chalk)
      if(!side)fill([8,-57,14,-53,9,-43,1,-48],i===0?'#ffcc75':chalk)
      for(let j=0;j<3;j++)oval(f+1,-37+j*13,1.5,1.6,nut)
    }
  }
  if(i===-1){
    const x=side?-r*.87:back?r*.95:-r*.95
    const top=side?4:back?-14:14
    line(nut,6,top,-53,x,-2);line('#cc944f',3.6,top,-53,x,-2)
    c.save();c.translate(x,4);c.rotate((back?-.1:.12)+wave*.12)
    fill('M-14 -12 L13 -12 L14 9 Q10 15 -12 12 Q-16 10 -14 -12Z','#955c38',true)
    fill('M-14 -12 L13 -12 L13 -1 Q4 4 -14 0Z','#d09a54',true)
    line('#f6d49a',1.7,-11,-9,9,-9)
    line(nut,5,0,-3,0,5)
    oval(0,3,2.1,2.1,'#ffe6a4');c.restore()
  }
  if(i===1||i===7){
    const bib=i===1?'#465b4e':'#efd7b5'
    const dark=i===1?'#34493e':'#c79978'
    for(const k of both)line(i===1?nut:bib,4.9,k*r*.59,-53,back?-k*r*.69:k*r*.67,back?-7:-35)
    if(!back){
      const a=side?-r*.3:-r,h=i===1?21:31
      fill([a+4,-37,r-1,-37,r+5,h-2,3,h,a-3,h-2],bib,true)
      line(dark,2.3,a+2,-6,r+2,-7)
      fill([f-11,-4,f+7,-4,f+6,9,f-3,11,f-11,8],dark)
      if(i===1)line('#dfa055',3.8,f+3,-28,f+6,-42)
      oval(a+7,-34,2,2,'#eab665')
    }
    line(bib,4,-r,-8,r,-9)
  }
  if(i===0){
    if(!back){
      for(const k of both)line(nut,3.5,side?k*3:k*11,-50,f+k*8,-23)
      c.save();c.translate(f+(side?5:0),-20+abs(wave)*2);c.rotate(wave*.086)
      fill('M-13 -7 L12 -7 L12 8 L-12 8Z','#45413e',true)
      fill('M-13 -8 L-5 -8 L-3 -11 L5 -11 L7 -8 L12 -8 L12 -5 L-13 -5Z','#e4d8c4')
      oval(1,.7,7.7,7.5,'#ded6bc');oval(1,.7,5.8,5.6,'#3c3939')
      oval(3,-1,2.4,2.1,'#8eafb2')
      c.restore()
    }else fill('M-17 -49 Q0 -59 17 -49 Q4 -20 -17 -49Z','#ce8b38',true)
  }
  if(i===3&&!back){
    c.save();c.translate(f,0)
    stroke('M-8 -54 Q-19 -18 -5 -24 Q6 -28 5 -50','#505768',2.7)
    oval(5,-28,4.6,4.8,'#565f6a');oval(5,-28,2.9,2.7,'#bcd2d7');c.restore()
  }
  if(i===6){
    if(!back)for(const k of side?[1]:both){
      const x=side?f:k*13
      line('#fbe4c6',10,x,-50,x+k,-24)
      line('#8f989c',2,x-4,-28,x+4,-28)
    }
    line('#fbead5',8,-13,-53,13,-53)
  }
  if(i===5){
    line('#365847',7,-10,-53,back?16:-18,-4)
    for(let j=0;j<4;j++)line('#e5c798',1.5,-14,-46+j*10,back?-4+j*6:-10,-41+j*10)
  }
  c.restore()
}

// 三个关节共用膝或肘的切线，裤筒和卷起的袖口随末段一起转向。
function fabric(T,a,m,b,w,v,base,shadow,hem){
  const {fill,line}=T
  const A=atan2(a[0]-m[0],m[1]-a[1]),B=atan2(m[0]-b[0],b[1]-m[1])
  const edge=(p,r,h)=>[p[0]+r*cos(h),p[1]+r*sin(h)]
  const M=(A+B)*.5
  const l=edge(a,-w,A),r=edge(a,w,A),j=edge(m,w,M),k=edge(m,-w,M),t=edge(b,v,B),u=edge(b,-v,B)
  fill([...l,...r,...j,...t,...u,...k],base,true)
  fill([...l,...a,...edge(m,-w*.45,M),...edge(b,-v*.34,B),...u,...k],shadow)
  if(hem){
    const h=[b[0]+sin(B)*5,b[1]-cos(B)*5]
    fill([...edge(h,-v-1,B),...edge(h,v+1,B),...t,...u],hem)
  }
  line('#fff3ce4f',1.8,...j,...edge(m,w*.25,M))
}
function leg(T,q,k){
  const {c,oval,fill,line}=T
  const {i,side,back,hip,hx,w,wave,step,pants,fold,skin,shoe,bend,ride}=q
  const dx=w*.47*k,lift=max(0,k*step),swing=k*wave
  const a=[hx+(side?2*k:dx*.8),hip-4]
  const x=ride?(side?step*k*15:k*14):side?k*3+swing*29:dx*1.14+wave
  const y=ride?-42+15*swing:-5.7-lift*12-(side?0:5*max(0,back?swing:-swing))
  const knee=[(a[0]+x)*.5+(side?(ride?29-swing*6:3+lift*12+bend*16):k*(ride?6:2)),(hip+y)*.52-lift*3]
  const skirt=[2,4,7].includes(i)
  const hem=[x+(knee[0]-x)*.19,y+(knee[1]-y)*.19]
  line(skin,10,...hem,x,y)
  if(skirt)line(skin,10,knee[0]*.72,knee[1]-9,...hem)
  else fabric(T,a,knee,hem,w*.53,w*.43,side&&k<0?fold:pants,fold,'#c4c1ac')
  if(ride){
    line('#725a46',3.8,0,-37,x,y+4)
    line('#5f4b39',4.5,x-5,y+4,x+9,y+4)
  }
  c.save();c.translate(x,y);c.rotate(ride?.12*swing:side?-.28*swing+lift*.23:k*.08)
  fill(side?'M-7 -5 L3 -6 Q6 -3 11 -3 Q18 -2 16 4 L-6 5 Q-9 4 -7 -5Z':'M-6 -5 L6 -5 Q10 5 4 6 L-5 6 Q-10 4 -6 -5Z',shoe,true)
  line('#c89259',2.6,-5,3.6,side?15:5,3.5)
  if(!back)oval(side?6:0,-2,3.5,1.3,'#e5ae75',.16)
  c.restore()
}
function workTool(T,q,x,y){
  const {c,fill,stroke,oval,line}=T
  const {action,bend,fraction}=q
  c.save();c.translate(x,y)
  if(action==='harvest'){
    c.rotate(.2-bend*.5)
    oval(6,-7,13,11,'#de7041');oval(10,-8,7,8,'#e88c48')
    oval(11,-12,3,1.5,'#ffc282',.6)
    oval(1,-20,4,9,'#53764b',-.7);oval(12,-20,4,8,'#8b9d58',.91)
  }else if(action==='water'){
    c.rotate(bend*.23)
    stroke('M-7 8 Q-8 -11 6 -3 Q17 1 14 8','#4e807e',4)
    fill('M10 12 Q23 15 36 4 L38 8 L14 24Z','#588989')
    fill('M32 4 L39 1 L43 10 L36 11Z','#6a8080')
    fill('M-10 5 Q4 2 20 5 L19 26 Q6 29 -8 26Z','#77a8a0',true)
    fill('M-10 5 L-2 5 L0 27 L-8 26Z','#4a817e')
    line('#cae1ca',3,-7,8,17,8)
    for(let j=0;j<6;j++){
      const t=(j/6+fraction*2)%1
      const u=41+t*14+j%3*2,v=7+t*t*29
      oval(u,v,2,3.5,'#6da7b1',-.51);oval(u+.6,v,1.1,2,'#d8f2ed',-.52)
    }
  }else if(action==='wood'||action==='hoe'){
    c.rotate(-.97+bend*1.89)
    line('#895938',6,-14,0,48,0);line('#d79b59',3,-14,-1,47,-1)
    fill(action==='wood'?'M36 -7 L49 -7 Q49 9 59 17 Q49 25 31 21 L38 7Z':'M39 -3 L47 -3 L48 9 L57 23 L36 23 L40 9Z','#718387',true)
    line('#d4d6bd',3.4,36,21,55,20)
  }
  c.restore()
}

function arm(T,q,k){
  const {fill,oval,line}=T
  const {side,back,hip,hx,nx,ny,coat,shade,skin,warm,w,bend,tool,ride,wave,carry}=q
  const a=[nx+(side?3*k:k*w*.77),ny+12+k*wave]
  let x=side?a[0]-k*wave*31+4:hx+k*(w+8)+wave*2
  let y=hip+10+(side?-wave*wave*8:k*wave*(back?-1:1)*8)
  const work=tool&&k>0,hold=carry&&!tool&&k>0
  if(work){
    x=(side?nx+27:32)+bend*5
    y=hip-12+bend*15
  }else if(hold){x=39;y=-78}
  else if(ride){x=side?39:k*25;y=back?-102:-96}
  const reach=work||hold||ride
  const elbow=[(a[0]+x)*.5+(side?-5:k*4),(a[1]+y)*.5+(reach?11:3)]
  const far=side&&k<0
  line(far?warm:skin,9.8,...elbow,x,y)
  const m=[(a[0]+elbow[0])*.5-1,(a[1]+elbow[1])*.5]
  fabric(T,a,m,elbow,8,7,far?shade:coat,shade,'#f1ddbd')
  oval(a[0],a[1]+1,8.1,7.6,far?shade:coat)
  if(work)workTool(T,q,x,y)
  if(hold){
    oval(45,y,34,6,'#824b30')
    oval(45,y-2,34,4,'#cd8d54')
    fill([12,y-3,78,y-3,75,y,16,y],'#dca96d')
  }
  oval(x,y+1,5.9,6.6,skin,.14)
  oval(x+(side?3.9:-k*3.8),y-1.4,2.7,4,skin)
}
function bicycle(T,q){
  const {c,fill,line,stroke,oval}=T
  const {side,back,wave,step}=q
  const teal='#4f7e79',glint='#93b6a3',steel='#776b60'
  if(side){
    for(const x of [-48,51]){
      c.save();c.translate(x,-35)
      for(let j=0;j<8;j++){
        const u=j*PI/8+atan2(wave,step)
        const a=32*cos(u),b=32*sin(u)
        line('#786d5d9e',1.25,-a,-b,a,b)
      }
      c.beginPath();c.arc(0,0,33,0,tau)
      c.strokeStyle='#5f5953';c.lineWidth=5;c.stroke()
      c.strokeStyle='#c2b79b';c.lineWidth=1.8;c.stroke()
      stroke('M-35 -4 Q-29 -44 12 -34',teal,4)
      oval(0,0,5.5,5.5,steel)
      c.restore()
    }
    stroke('M-48 -35 L-17 -74 L0 -37 Z M-23 -91 L0 -37 Q28 -40 36 -70 M-13 -64 Q14 -62 35 -76 M51 -35 L34 -78',teal,6)
    stroke('M-12 -65 Q15 -64 33 -76 M-49 -37 L-2 -37',glint,2.4)
    stroke('M35 -75 L31 -95 L41 -96',steel,5.3)
    line(nut,6,30,-95,44,-96)
    line(teal,4,-73,-74,-30,-74)
    line(steel,2,-58,-74,-48,-39)
    line('#b98a51',3,37,-79,62,-82)
    fill('M42 -96 L73 -96 L70 -74 Q55 -71 47 -75Z','#b48252',true)
    stroke('M43 -95 L73 -95 M46 -85 L71 -85 M49 -78 L69 -78','#e0ae69',2.9)
    oval(-22,-91,14,5,'#835538')
    oval(0,-37,10,10,teal);oval(0,-37,7,7,glint)
  }else{
    line(teal,7,0,-99,0,-24)
    oval(0,-28,5,28,'#63574c')
    oval(0,-32,2,22,'#c6bba4')
    stroke('M-25 -96 Q0 -88 25 -96',steel,5.3)
    for(const k of both)line(nut,6,k*19,-96,k*28,-96)
    if(back){
      fill('M-12 -76 L12 -76 L11 -54 L-11 -54Z',teal)
      line(glint,3.5,-10,-73,10,-73)
    }
  }
}

// 时间、骑行和动作秒数由场景传入。保留原八参调用，无内部计时器。
export function drawPerson(ctx,x,y,dir='down',phase=-1,index=-1,age=25,action='',time=0,ride=false,elapsed=.24,carry=false){
  if(index>=8)return drawNeighbor(ctx,x,y,dir,phase,index,age)
  const i=cast[index+1]?index:-1
  const [height,w,base,light,coat,shade,pants,fold,shoe]=cast[i+1]
  const side=dir==='left'||dir==='right',back=dir==='up',old=age>=65,tan=i===5||i===6
  const fraction=min(1,max(0,elapsed/.48)),tool=['harvest','hoe','wood','water'].includes(action)
  const bend=tool?sin(PI*fraction):0
  const wave=phase<0?(ride?.76:0):sin(phase),step=phase<0?(ride?.65:0):cos(phase)
  const hx=ride?(side?-20:0):side?-1-bend*7:wave*1.7
  const hip=ride?-89+abs(wave)*1.4:-80+19*bend-abs(wave)*2
  const lean=side?(ride?.34:.07+abs(wave)*.04+(.53*bend)+(old?.09:0)):-wave*.033
  const nx=hx+sin(lean)*61
  const ny=hip-cos(lean)*61+sin(time*2.5+i)*.87+(side?0:bend*9)
  const q={i,side,back,age,time,hx,hip,nx,ny,lean,wave,step,w,coat,shade,pants,fold,shoe,
    ride,carry,action,tool,bend,fraction,hair:old&&i!==5?'#88776c':base,shine:old?'#f2dfc4':light,
    skin:tan?'#e3a171':'#fbc293',warm:tan?'#ba7751':'#df906d'}
  const k=height/180*(age<18?.86:old&&i!==5?.964:1)
  ctx.save()
  try{
    ctx.translate(x,y);ctx.scale(dir==='left'?-k:k,k)
    ctx.lineJoin=ctx.lineCap='round'
    const T=brush(ctx)
    T.oval(-5,-2,side?(ride?82:34):27,6,'#67402d41',-.04)
    T.oval(-18,-6,side?38:28,8,'#59433524',.12)
    if(ride&&side){leg(T,q,-1);bicycle(T,q)}
    else {
      if(ride&&!back)bicycle(T,q)
      leg(T,q,-1)
    }
    leg(T,q,1)
    if(ride&&back)bicycle(T,q)
    if(side||back)arm(T,q,-1)
    if(i===2&&!back)face(T,q,true)
    layers(T,q)
    T.line(q.skin,11,nx,ny-6,nx-sin(lean)*4,ny+8)
    if(!side&&!back)arm(T,q,-1)
    arm(T,q,1)
    face(T,q)
    if(ride&&!side&&!back){
      T.fill('M-19 -94 L19 -94 L15 -71 Q0 -66 -15 -71Z','#b48252',true)
      T.stroke('M-19 -94 L19 -94 M-16 -83 L16 -83 M-14 -75 L14 -75','#e0ae69',3.4)
      T.oval(0,-69,6,6,'#fce4a8')
    }
  }finally{ctx.restore()}
}
