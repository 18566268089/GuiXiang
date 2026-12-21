// 游人和橘猫。原点在两脚之间，身高按 180 个局部单位构图。
// 头高、胯高、躯干半宽、裤腿宽、勾线、脸与暗面、头发与亮面、上衣与暗面、裤装与暗面、包与暗面、鞋。
const series={
  A:[43,81,20,21,0,'#f6bf8f','#e29470','#423430','#725344','#fff4d8','#d8bb97','#54627a','#39495d','#c78d43','#976037','#774a36'],
  B:[54,73,23,23,3.9,'#ffd29a','#dc8965','#352d3d','#655059','#fff6d9','#cda584','#485773','#303650','#cf9048','#8a4e3a','#6f4436'],
  C:[29,88,17,19,.92,'#f3d4b1','#c28d69','#29282a','#49403a','#f9f6ec','#d8d3c5','#405168','#2e3640','#ce9434','#865424','#333033'],
  D:[44,81,21,22,0,'#ffbe8c','#d8845f','#332b2e','#5c4540','#fff1d4','#d5b589','#465870','#2e3b53','#d1a052','#985b32','#814939'],
  E:[30,89,18,17,1.16,'#d8b092','#b88775','#33303a','#45414a','#48536e','#363d54','#726b68','#534e51','#c6a467','#957750','#423b43'],
  F:[38,76,23,22,2.6,'#ffedcf','#f6bc87','#221f22','#393039','#282631','#201e23','#ecd6af','#dfc6a2','#f2cc7d','#dd9f4f','#241e20'],
  G:[32,87,19,18,0,'#d6a17a','#b87d5d','#282935','#363846','#414b69','#28334e','#655d59','#443f42','#efbf45','#b78936','#35374a'],
}
const all={}
for(const [s,[h,hip,w,leg,l,skin,blush,hair,light,shirt,shade,pant,fold,gold,leather,shoe]] of Object.entries(series)){
  const ink=({B:'#2c2332',C:'#413932',E:'#3c3744',F:'#231e1f'})[s]
  all[s]={s,h,hip,w,leg,l,skin,blush,hair,light,shirt,shade,pant,fold,gold,leather,shoe,ink,
    a:s==='A',b:s==='B',c:s==='C',d:s==='D',e:s==='E',f:s==='F',g:s==='G',jacket:s>='E'}
}
const {PI,sin,cos,abs,max,atan2}=Math
const TAU=2*PI
const vectors=new Map()
const pigment=new Map()
function surface(w,h) {
  const can=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(w,h):document.createElement('canvas')
  can.width=w; can.height=h
  return can
}
// 纹理在每种媒材里只生成一次。笔触跟着对应裁片，不随时间抖动。
function grain(c,s) {
  if(pigment.has(s))return pigment.get(s)
  const board=surface(128,128), g=board.getContext('2d')
  let seed=43
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  for(let i=0;i<4250;i++){
    const big=i<430&&s!=='D'
    g.beginPath()
    g.strokeStyle=rand()<.52?'#fff7df':'#634535'
    g.lineWidth=big?(s==='A'?1+rand()*2:2+rand()*4):.65
    g.globalAlpha=big?(s==='A'?.11:.045):s==='D'?.12:.2
    const x=rand()*128,y=rand()*128
    g.moveTo(x,y);g.lineTo(x+(big?rand()*6:rand()),y-(big?rand()*7:rand()*2));g.stroke()
  }
  const pattern=c.createPattern(board,'repeat')
  pigment.set(s,pattern)
  return pattern
}
function studio(c,p) {
  const texture=p.a||p.c||p.d?grain(c,p.s):null
  function path(d) {
    if(typeof d==='string') {
      if(!vectors.has(d))vectors.set(d,new Path2D(d))
      return vectors.get(d)
    }
    if(!Array.isArray(d))return d
    const z=new Path2D()
    z.moveTo(d[0],d[1])
    for(let i=2;i<d.length;i+=2)z.lineTo(d[i],d[i+1])
    z.closePath()
    return z
  }
  function fill(d,color,layer=false) {
    const z=path(d)
    if(layer&&p.d){
      c.save()
      c.translate(1.9,2.65)
      c.fillStyle='#5f37246a'; c.fill(z)
      c.translate(-1.35,-1.53)
      c.fillStyle='#eed5aa';c.fill(z)
      c.restore()
    }
    c.fillStyle=color;c.fill(z)
    if(layer&&texture){c.fillStyle=texture;c.fill(z)}
    if(layer&&p.l)stroke(z,p.ink,p.l)
  }
  function stroke(d,col,w) {
    c.strokeStyle=col;c.lineWidth=w;c.stroke(path(d))
  }
  const line=(col,w,x,y,a,b)=>{c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()}
  const shape=(d,col)=>fill(d,col,true)
  const oval=(x,y,w,h,col,angle=0,layer=false)=>{
    const d=new Path2D()
    d.ellipse(x,y,w,h,angle,0,TAU)
    fill(d,col,layer)
  }
  return {c,p,fill,stroke,line,shape,oval}
}

// 弯曲的袖管和裤筒使用同一组关节，两个节段在肘膝处共享一对外缘。
function fabric(T,a,m,b,w,v,u,base,shadow,flap=false) {
  const {p,shape,fill,line}=T
  const A=atan2(a[0]-m[0],m[1]-a[1]), B=atan2(m[0]-b[0],b[1]-m[1]), M=(A+B)*.5
  const edge=(q,r,ang)=>[q[0]+r*cos(ang),q[1]+r*sin(ang)]
  const l=edge(a,-w,A), r=edge(a,w,A),j=edge(m,v,M),k=edge(m,-v,M),t=edge(b,u,B),q=edge(b,-u,B)
  const outline=[...l,...r,...j,...t,...q,...k]
  if(!p.g)outline.push(...edge(a,-w*.78,A))
  shape(outline,base)
  if(!p.f){
    fill([...l,...a,...edge(m,-v*.36,M),...edge(b,-u*.48,B),...q,...k],shadow)
    if(p.g)fill([...j,...b,...q,...m],shadow)
  }
  if(flap){
    const raised=[b[0]+sin(B)*5,b[1]-cos(B)*5]
    const hi=edge(raised,u+1,B),lo=edge(raised,-u-1,B)
    const rim=p.jacket?p.f?'#fbebce':p.pant:p.d?'#9dafa9':p.a?'#8d98a1':p.shirt
    fill([...lo,...hi,...t,...q],rim)
    if(p.l)line(p.ink,p.l*.59,...lo,...hi)
  }
  if(p.c||p.e||p.f) {
    const ink=p.c?'#201e1caa':p.f?p.ink:'#38334299'
    line(ink,p.c?.87:p.f?1.8:.7,...j,...edge(m,-.46*v,M))
    line(ink,p.c?.68:1,k[0],k[1]+1,k[0]+3,k[1]+3)
    if(p.c)line('#ede8d995',.8,j[0]-2,j[1]+2,t[0]-2,t[1]-5)
  }
}

function boot(T,x,y,side,angle,back) {
  const {p,c,shape,fill,line}=T
  c.save()
  c.translate(x,y);c.rotate(angle);c.scale(p.f?1.27:p.e?.9:1,p.f?1.18:1)
  if(p.g){
    shape(side?[-6,-5,5,-5,16,0,15,5,-7,5]:[-6,-5,6,-5,7,4,2,6,-6,5],p.shoe)
    fill(side?[-7,3,16,3,15,6,-7,6]:[-6,2,7,2,7,5,-6,5],'#d9cdbb')
  }else{
    const foot=side?'M-6 -5 L3 -6 Q6 -3 11 -3 Q18 -2 16 4 L-6 5 Q-9 4 -6 -5Z':
      'M-5 -5 L5 -5 Q10 5 4 6 L-5 6 Q-10 4 -5 -5Z'
    shape(foot,p.shoe)
    line(p.f?'#f9e6bf':p.jacket?'#d4ccba':p.c?'#272328':'#c48751',p.c?1.6:2.1,-5,3.6,side?15:5,3.4)
    if(!back&&!p.f)line(p.jacket?'#d2cdc2':'#daa66d',1.6,side?5:-3,-2,side?9:3,-1)
    if(p.f&&side)line('#221e20',2.2,-8,6,16,6)
  }
  c.restore()
}

function trousers(T,k,pose) {
  const {p,line}=T, {hip,side,back,wave,step,squat,hipsX}=pose
  const swing=k*wave, forward=side?1:back?-1:1
  const lift=max(0,k*step)
  const dx=(p.w*.47)*k
  const ankleX=side?(k*4+swing*p.hip*.361):dx*1.2+k*2+wave
  const ankleY=-5.5-lift*12-(side?0:5*max(0,-swing*forward))
  const a=[hipsX+(side?2*k:dx*.82),hip-4]
  const ankle=[ankleX,ankleY]
  const knee=[(a[0]+ankleX)*.5+(side?(3+lift*13+squat*17):k*(2+squat*5)),(hip+ankleY)*.52-lift*3]
  const crop=p.jacket?13:p.c?9:8
  const hem=[ankleX+(knee[0]-ankleX)*.12,ankleY-crop]
  const w=p.leg*.5
  if(p.f||p.b||p.c||p.e)line(p.ink,(p.e?8:10)+p.l*1.5,...hem,...ankle)
  line(p.skin,p.e?8:10,...hem,...ankle)
  if(p.jacket)line(p.f?p.ink:'#d9d2be',p.f?9:8,ankleX,ankleY-5,...ankle)
  fabric(T,a,knee,hem,w*1.1,w*.96,w*.85,k<0&&!p.f?p.fold:p.pant,p.fold,true)
  boot(T,ankleX,ankleY,side,side?-.27*swing+lift*.22:k*.08,back)
}

// 头部以鼻尖和耳朵定位朝向。各方向重画侧脸与发际线，背面没有五官。
function portrait(T,pose,time) {
  const {p,c,shape,fill,line,oval,stroke}=T
  const {side,back,neckX,neckY,squat,wave}=pose
  c.save()
  const scale=p.h/42
  c.translate(neckX,neckY)
  c.rotate((side?.41*squat:wave*.034)+(p.f&&side?.14:0))
  c.scale(scale,scale)
  c.translate(side?3+squat*4:0,-15+2*squat)
  const round=p.a||p.d||p.b
  const earX=side?-6:0
  if(p.g){
    fill(side?[-14,-8,12,-12,16,3,14,15,6,20,-6,17,-15,8]:
      [-13,-10,11,-11,17,0,13,14,2,19,-10,15,-16,4],p.skin)
    fill(side?[-11,-2,1,6,6,20,-9,15]:[-13,-10,1,0,2,19,-10,15,-16,4],p.blush)
    if(side)fill([13,1,18,8,13,10],p.skin)
    if(!back)for(const k of side?[1]:[-1,1])line(p.hair,1.8,k*(side?12:7),4,k*(side?12:7),5)
    fill(back?[-19,-10,-8,-19,10,-18,18,-11,17,10,4,17,-13,15,-19,6]:
      side?[-17,-10,-8,-19,8,-19,20,-12,13,-3,5,-5,0,5,-7,5,-9,14,-17,9,-21,-5]:
      [-18,-11,-6,-20,11,-18,20,-10,14,6,11,-4,-6,-1,-10,-5,-13,4,-20,-3],p.hair)
    fill([-17,-10,-6,-20,10,-18,16,-12,-4,-7],p.light)
    if(side)fill([-7,0,-2,0,-1,8,-5,9],p.skin)
    c.restore()
    return
  }
  if(!back){
    const profile=p.f?'M-14 6 L-10 -13 Q18 -22 15 1 Q26 6 24 10 Q24 13 16 11 L13 18 Q2 23 -8 14Z':
      round?'M-15 5 Q-18 -15 5 -15 Q16 -13 16 3 L19 7 L16 8 Q18 19 3 18 Q-14 16 -15 5Z':
      'M-12 4 L-10 -11 Q4 -18 15 -8 L14 2 L18 8 L14 9 L12 17 Q11 20 6 19 L-8 12Z'
    const front=round?'M-17 0 C-14 -22 17 -22 17 2 Q18 18 1 19 Q-18 18 -17 0Z':
      'M-15 0 Q-15 -16 1 -16 Q14 -14 15 2 L11 13 Q4 20 0 20 Q-8 17 -13 12Z'
    shape(side?profile:front,p.skin)
    if(!p.f)fill(side?'M-12 1 L3 -10 L1 4 Q-4 15 5 18 L-5 15Z':'M-15 1 L-11 -3 Q-13 10 -6 16 L-12 13Z',p.blush)
    const blink=(time%4.33)>4.19
    for(const k of side?[1]:[-1,1]){
      const ex=side?10:k*7.1
      if(!p.f)line(p.hair,p.e?1.2:1.5,ex-2,-.2,ex+2,-.65)
      if(blink)line(p.hair,1.3,ex-2,4,ex+1.7,4)
      else oval(ex,4,p.b?2.25:p.f?1.8:1.26,p.b?3.1:p.e?1.7:2.2,p.ink||'#342728')
      if(p.a||p.d||p.b)oval(side?5:k*9.7,9,3.6,2.1,'#dc665590',k*-.18)
    }
    if(!side&&p.f)shape('M0 3 Q7 9 2 10 Q-3 10 -1 8',p.skin)
    if(!side&&!round&&!p.f)line('#a86b58',.86,0,5,-.7,8)
    stroke(side?'M9 12 Q11 13 14 11':'M-3 12 Q0 14 3 12',p.f?p.ink:'#914e37',p.f?2:1.15)
    for(const k of side?[1]:[-1,1]){
      const x=side?earX:k*15.1
      oval(x,5,3.4,4.6,p.skin,-.28*k)
      line(p.f?p.ink:'#b2735c',1,x-1,4,x+.6,6)
    }
  }
  const rear='M-18 2 Q-25 -15 -9 -18 Q4 -23 13 -16 Q22 -10 18 4 L16 9 L12 7 Q10 14 13 15 L4 14 L-2 17 Q-8 13 -13 16 L-16 7 L-19 9Z'
  const sideHair='M-8 10 Q-9 4 -6 0 L-1 4 L2 -5 Q4 -3 7 -3 Q6 -7 8 -10 Q13 -3 18 -3 L16 -8 Q23 -8 16 -15 Q10 -21 4 -18 Q-2 -23 -8 -18 Q-19 -19 -18 -10 Q-26 -6 -20 -2 Q-25 6 -17 7 Q-17 13 -8 13Z'
  const frontHair='M-17 4 Q-22 1 -18 -8 Q-22 -15 -14 -15 Q-12 -20 -6 -18 Q-3 -22 4 -18 Q17 -20 16 -13 Q22 -10 18 -2 L16 4 Q12 2 12 -7 Q10 -1 6 -2 Q7 -6 4 -9 Q-1 -2 -6 0 L-4 -6 L-13 1 L-12 -7Z'
  const inkTuft='M-12 -9 L-25 -8 L-17 -13 L-22 -17 L-9 -15 Q-7 -23 5 -20 L0 -17 L11 -19 L7 -14Z'
  const waveHair='M-11 -12 Q-22 -19 -11 -16 Q-10 -21 0 -20 Q5 -19 8 -16 L6 -13Z'
  shape(back?rear:side?sideHair:frontHair,p.hair)
  if(!p.e)fill(p.c||p.b||p.f||p.d?inkTuft:waveHair,p.hair)
  if(p.a){
    for(const [x,y,r] of [[-9,-14,6],[-18,-7,5],[-18,2,5],[-14,7,4.8]])oval(x,y,r,r,p.hair)
  }
  if(p.c||p.d||p.f) {
    for(let i=0;i<4;i++)fill([-17+i*5,-8,-23+i*5,-15+i%2*6,-10+i*4,-13],p.hair)
    if(!back)fill('M8 -13 Q11 -6 6 -2 Q8 -5 4 -9Z',p.hair)
  }
  if(!p.f) {
    stroke('M-14 -8 Q-10 -16 -4 -14 M-6 -10 Q-3 -15 3 -15',p.light,p.a?2.6:1.7)
    if(back)stroke('M-11 -5 Q-14 5 -8 10 M9 -6 Q13 1 8 10',p.light,1.55)
  }
  if(p.c||p.f){
    stroke('M-15 -11 Q-19 -12 -23 -5 M-6 -14 Q-8 -23 4 -21 M4 -15 Q16 -24 19 -12',p.hair,p.f?2.1:1.05)
    if(p.c)stroke('M-12 -11 Q-20 -11 -20 1 M-16 -7 L-19 10 M-13 -9 L-16 9',p.hair,.72)
  }
  c.restore()
}

function satchel(T,x,y,angle) {
  const {p,c,fill,shape,stroke,line,oval}=T
  c.save(); c.translate(x,y); c.rotate(angle)
  const k=p.f?1.23:p.e?.85:p.c?.88:1
  c.scale(k,k)
  if(p.g){
    fill([-12,-11,9,-13,13,-9,12,11,-11,12],p.gold)
    fill([-12,-11,-6,-9,-5,12,-11,12],p.leather)
    fill([-12,-11,-6,-9,13,-9,9,-13], '#f7db84')
  }else{
    shape(p.f?'M-14 -10 L13 -10 L11 8 Q-1 15 -14 9Z':'M-12 -11 L12 -11 L13 8 Q9 13 -11 11 Q-14 8 -12 -11Z',p.f?'#f7dc9e':p.leather)
    shape(p.f?'M-14 -10 L13 -10 L12 2 L-13 3Z':'M-12 -11 L12 -11 L12 -1 Q5 4 -12 0Z',p.gold)
    if(p.f) {
      oval(1,1,6.6,5.6,'#ed723e')
      fill([-3,-6,1,-3,6,-5,3,-2,0,-1,-6,-4],p.ink)
    }else{
      line('#f5c785',1,-10,-8,9,-8)
      line(p.leather,4.2,0,-3,0,4)
      oval(0,2.6,1.65,1.65,'#efe2b3')
      if(p.c)stroke('M-8 9 Q0 10 9 8 M-8 5 L-10 9','#674231',.85)
    }
  }
  c.restore()
}

function shirt(T,pose) {
  const {p,c,shape,line,fill,stroke}=T
  const {hipsX,hip,lean,length,side,back,neckX,neckY}=pose
  const w=(side?.82:1)*p.w
  const y=-length+8
  c.save()
  c.translate(hipsX,hip)
  c.rotate(lean)
  if(p.jacket) shape([-w+3,-12,w-3,-12,w,4,1,6,-w,4],'#eee6d3')
  const body=p.g?[-w,-5,-w+1,y+4,0,y-4,w,y+4,w-2,-4,-1,-1]:
    [-w,1,-w+2,-length*.47,-w,y+9,-w+6,y+1,-4,y-2,6,y-3,w-3,y+1,w-2,y+17,w,-6,w+2,p.jacket?-3:3,2,p.jacket?-1:5]
  shape(body,p.shirt)
  if(!p.f){
    fill([-w,1,-w+3,y+9,-w+12,y+4,-w+8,y+25,-w*.46,-11,-3,2],p.shade)
    if(p.g)fill([-w,y+6,-w+7,y+1,2,y-4,w,y+4,2,y+8],'#58637e')
  }
  if(!back){
    const bias=side?w-5:0
    if(p.jacket){
      const tee=side?[w-4,y-1,w,y+5,w,-6,w-4,-19]:[-8,y,-2,y+4,8,y,3,-3,-4,-3]
      fill(tee,'#ece6d7')
      if(!p.g)line('#34304489',1.8,bias-3,y+6,bias-2,-2)
      if(p.e&&!side)stroke('M-14 -21 L-10 -15 M10 -18 L14 -23',p.ink,1.2)
    } else {
      line(p.c?'#a39383':p.shade,1.25,bias+1,y+4,bias,-3)
      if(!p.c)for(let i=1;i<=3;i++)line(p.leather,1.2,bias+1,y+12*i,bias+2,y+12*i)
      if(!side&&!p.a)line(p.shade,1.35,6,y+16,13,y+16)
    }
    fill([bias-9,y,bias+7,y-2,bias+1,y+8],p.skin)
    const collar=p.jacket?p.shade:p.a?'#fff8e3':'#fffbec'
    shape([bias-11,y+1,bias-6,y-4,bias+1,y+7,bias-7,y+12],collar)
    if(!side)shape([8,y-4,14,y+1,9,y+10,1,y+7],collar)
  }
  if(p.c||p.e){
    line(p.ink,.92,-w+3,-9,-w+9,-13)
    line(p.ink,.72,-w+3,-8,-w+8,-9)
    line(p.ink,.78,w-7,-6,w-3,-2)
  }
  c.restore()
  // 一侧是肩带，另一侧露出包盖，转身时换到远胯。
  const strapX=neckX+(side?5:back?-w*.67:w*.67)
  const satX=hipsX+(side?-w*.74:back?w*.87:-w*.87)
  const satY=hip+6
  line(p.ink||p.leather,p.f?5:p.g?3:4.5,strapX,neckY+6,satX,satY-4)
  line(p.gold,p.f?2.7:p.jacket?2.1:3.1,strapX,neckY+6,satX,satY-4)
  satchel(T,satX,satY,side?.18+pose.wave*.11:(back?-.1:.08)+pose.wave*.065)
}

function basket(T,pose) {
  const {p,c,line,shape,fill,oval}=T
  c.save()
  c.translate(pose.bx,pose.by)
  c.rotate(.035*pose.wave)
  const rim=p.jacket?p.g?'#edbd43':'#d8a64e':'#bb743d'
  const dark=p.g?'#ad8132':p.f?'#221f22':'#794c2b'
  const cinch=p.g?'#d8a43e':p.f?'#ffe3ac':'#cc9855'
  const w=pose.side?20:25
  shape([-w,-7,w,-7,w-3,10,-w+3,10],dark)
  const greens=p.f?['#91ab79','#a4b988','#acc194']:['#638547','#47745a','#96b65d']
  for(let i=0;i<7;i++) {
    const u=(i%4-1.5)*w*.46 + (i<4?0:4)
    const r=u/w*.81+(i%2?.13:-.12)
    const v=(i<4?-17:-9)-(i%3)*2
    if(p.g)fill([u-4,v,u,v-6,u+6,v-4,u+5,-6,u-6,-4],greens[i%3])
    else {
      oval(u,v,5.1,9.2,greens[i%3],r,p.f)
      line('#dce0a5',1.7,u,-3,u+sin(r)*3.6,v-2)
    }
  }
  shape([-w,-7,0,-5,w,-7,w-3,11,3,13,-w+3,11],cinch)
  if(p.g)fill([-w,-7,-10,-6,-9,12,-w+3,11],dark)
  else if(!p.f)for(let i=-2;i<3;i++)line('#87512894',1.35,i*7,-3,i*6,9)
  for(const y of [-6,1,8])line(rim,p.g?3.5:2.4,-w+(y+6)*.14,y,w-(y+6)*.14,y)
  if(!p.g)line('#ffe5ab',1,-w,-7,w,-7)
  c.restore()
}

function arm(T,k,pose) {
  const {p,stroke,fill,line,oval}=T
  const {side,back,squat,neckX,neckY,hip,hipsX,carry,bx,by,wave}=pose
  const nearer=side&&k===1
  const a=[neckX+(side?k*4:k*p.w*.76)-squat*3,neckY+13+k*wave*1.2]
  const hand=[0,0]
  let elbow
  if(carry) {
    hand[0]=bx+(side?-k*13:k*23)
    hand[1]=by+4
    elbow=[a[0]+(side?3:k*11),a[1]+(hand[1]-a[1])*.67+7]
  }else{
    hand[0]=side ? a[0]-k*wave*35+3+squat*21 : hipsX+k*(p.w+9)+wave*3
    hand[1]=hip+12+(side?-wave*wave*9:k*wave*(back?-1:1)*9)+squat*20
    elbow=[(a[0]+hand[0])*.5+(side?-4:k*3),(a[1]+hand[1])*.5+3]
  }
  const wide=p.f?7.2:p.b?7.7:p.e||p.c?5:6.4
  const far=side&&!nearer
  if(p.g){
    const b=elbow
    const z=hand
    const u=atan2(b[0]-z[0],z[1]-b[1])
    const dx=cos(u)*4,dy=sin(u)*4
    fill([b[0]-dx,b[1]-dy,b[0]+dx,b[1]+dy,z[0]+dx,z[1]+dy,z[0]-dx,z[1]-dy],far?p.blush:p.skin)
  }else{
    if(p.l)line(p.ink,wide*1.35+p.l*2,...elbow,...hand)
    line(far?p.blush:p.skin,wide*1.35,...elbow,...hand)
  }
  const m=[(a[0]+elbow[0])*.5-1,(a[1]+elbow[1])*.5]
  fabric(T,a,m,elbow,wide*1.12,wide*1.28,wide,far?p.shade:p.shirt,p.shade,false)
  const tilt=atan2(a[0]-elbow[0],elbow[1]-a[1])
  if(!p.g) {
    const cuff=p.jacket?p.f?'#3b3740':'#61687d':'#fbefd5'
    line(cuff,3.6,elbow[0]-cos(tilt)*wide,elbow[1]-sin(tilt)*wide,elbow[0]+cos(tilt)*wide,elbow[1]+sin(tilt)*wide)
    if(p.c||p.e)line(p.ink,1,elbow[0]-wide,elbow[1]-3,elbow[0]+wide,elbow[1]-3)
    oval(a[0],a[1]+1,wide*1.06,wide*.86,far?p.shade:p.shirt)
    const h=p.f?7.8:p.e?4.35:p.b?6:5.2
    oval(...hand,h,h*1.1,p.skin,.14,p.f||p.b)
    oval(hand[0]+(side?3:-k*3),hand[1]-2,h*.52,h*.69,p.skin)
    if(p.c||p.e||p.f||p.d)line(p.ink||p.blush,p.f?1.38:.85,hand[0]+1,hand[1]+1,hand[0],hand[1]+3)
    if(p.f)stroke([hand[0]-4,hand[1]-5,hand[0]-.6,hand[1]-3.5,hand[0]-1,hand[1]],p.ink,1)
  }else{
    fill([hand[0]-5,hand[1]-4,hand[0]+4,hand[1]-5,hand[0]+5,hand[1]+3,hand[0]-2,hand[1]+5],p.skin)
  }
}

function shadow(T,side,dir) {
  const {p,fill,oval,stroke}=T
  if(p.g) {
    T.c.save()
    if(dir==='left')T.c.scale(-1,1)
    fill([-20,-3,10,2,66,-17,69,-29,59,-36,45,-34,22,-25],'#35385499')
    T.c.restore()
  }else if(p.f){
    stroke('M-31 3 Q-21 6 -6 4 M14 4 L25 3 M-27 0 L-24 0',p.ink,1.9)
  }else{
    oval(-4,-3,side?36:28,6.4,p.c?'#6354483b':'#54362d37',-.05)
    if(p.c)stroke('M-45 -2 Q-26 2 -16 -3 M-30 3 L-3 2','#4f393d65',1.6)
    if(p.a||p.e)oval(-20,-7,31,7,p.e?'#3b37562b':'#59463621',.12)
  }
}

function body(T,o) {
  const {p}=T
  const side=o.dir==='right'||o.dir==='left', back=o.dir==='up'
  const step=o.phase<0?0:cos(o.phase)
  const wave=o.phase<0?(side?.33:0):sin(o.phase)
  const squat=o.action||0
  const hipsX=(side?-1-squat*9:wave*1.65)
  const hip=-p.hip+30*squat-abs(wave)*2
  const length=180-p.hip-.87*p.h
  const lean=side?.08+abs(wave)*.035+(p.f?.13:0)+(o.carry?.06:0)+squat*.78:-wave*.035
  const nx=hipsX+sin(lean)*length
  const ny=hip-cos(lean)*length+sin(o.time*2.7)*.72+(side?0:squat*16)
  const pose={side,back,wave,step,hip,hipsX,lean,length,squat,neckX:nx,neckY:ny,carry:o.carry,
    bx:side?nx+36:nx,by:side?ny+42+squat*8:ny+(back?26:49)+squat*12}
  shadow(T,side,o.dir)
  trousers(T,-1,pose); trousers(T,1,pose)
  if(side||back)arm(T,-1,pose)
  if(back&&o.carry){basket(T,pose);arm(T,1,pose)}
  // 侧身时近臂压住肩包，远臂落在躯干与菜筐后。
  shirt(T,pose)
  T.line(p.skin,p.h*.25,nx,ny-5,nx+sin(lean)*-6,ny+7)
  if(o.carry&&!back)basket(T,pose)
  if(!side&&!back)arm(T,-1,pose)
  if(!(back&&o.carry))arm(T,1,pose)
  if(p.b)pixelHead(T.c,pose,o.time)
  else portrait(T,pose,o.time)
}

function tabby(T,o) {
  const {p,c,oval,stroke,line,fill,shape}=T
  const side=o.dir==='left'||o.dir==='right',back=o.dir==='up'
  const ginger=p.c?'#c28d58':p.d?'#efa855':'#efa354'
  const stripe=p.c?'#824e32':'#bb672f'
  const cream=p.c?'#fffaf0':'#fff1d0'
  const walk=o.phase<0?0:sin(o.phase), lift=o.phase<0?0:cos(o.phase)
  const twitch=sin(o.time*2.5)
  oval(-1,-3,side?45:17,5,'#47372c41')
  const tail=()=>{
    c.save()
    c.translate(side?-29:back?-3:4,back?-16:-23)
    c.rotate(twitch*.135)
    const d='M0 0 Q-15 -4 -12 -25 Q-9 -50 -23 -41 Q-27 -38 -24 -34'
    if(p.l)stroke(d,p.ink,8+p.l*2)
    if(p.d)stroke(d,'#e0b372',9)
    stroke(d,ginger,7.5)
    stroke('M-12 -16 L-12 -19 M-11 -29 L-11 -31 M-16 -42 L-18 -43',stripe,7.7)
    stroke('M-23 -41 Q-27 -38 -24 -34',cream,7.5)
    c.restore()
  }
  if(!back)tail()
  for(const k of [-1,1]){
    if(k>0){
      c.save(); c.translate(0,-abs(walk)*1.6)
      oval(0,-24,side?33:15,side?14:20,ginger,0,true)
      oval(side?8:0,-18,side?20:12,8,back?ginger:cream)
      if(side){
        for(const j of [-18,-7,5,16])fill([j-3,-36,j+3,-36,j+1,-24],stripe)
      }else{
        for(const j of [-9,5])line(stripe,2.6,j,-35,j+3,-27)
      }
      c.restore()
    }
    for(const leg of [-1,1]){
      const phase=walk*k*leg
      const x=side?leg*21+k*3:7*leg
      const y=-4-max(0,k*lift*leg)*5-(side?0:k<0?6:0)
      const toe=x+(side?phase*10:phase*2)
      if(p.l)line(p.ink,7.6+p.l*1.7,x,-21,toe,y)
      line(k===1?ginger:stripe,7.5,x,-21,toe,y)
      oval(toe+(side?1.6:0),y,5.15,3.9,k===1?cream:'#d9b188')
    }
  }
  c.save()
  c.translate(side?33:0,(back?-38:-33)-abs(lift)*2+sin(o.time*3))
  c.rotate(twitch*.045)
  for(const k of [-1,1]){
    shape([k*13,-3,k*12,-18,k*2,-8],ginger)
    fill([k*11,-6,k*11,-14,k*6,-9],'#d27a60')
  }
  oval(0,-1,15,12.8,ginger,0,true)
  for(const j of [-1,0,1])fill([j*5-2,-12,j*5+2,-12,j*5,-6],stripe)
  if(!back){
    const nose=side?9:0
    oval(nose,4,9.6,6.7,cream)
    for(const k of side?[1]:[-1,1]){
      const x=side?6:k*6.8
      oval(x,-1,1.9,2.8,'#442a21')
      oval(x+.5,-1.8,.6,.8,cream)
    }
    fill([nose-1,2,nose+3,2,nose+1,4.6],stripe)
    if(!p.b) {
      for(const k of [-1,1]) {
        line('#8c522f',.7,nose+k*5,5,nose+k*15,4)
        line('#8c522f',.6,nose+k*5,6,nose+k*16,8)
      }
    }
  }
  c.restore()
  if(back)tail()
}

// 像素画只在原生小画布上着色。固定色板、硬边与逐格步态，不使用屏幕空间滤镜。
const bangs=[
  '     ##  ###    ',
  '  ###hh##hhh##  ',
  ' #hhhhhhhhhhhh# ',
  '##hLLLhhhhLLhh# ',
  ' #hhhhLLhhhhhhh#',
]
const pixelFaces={
  down:[...bangs,
    '#hhhhhhffhhfhh# ',
    ' #hhffhfffhffh# ',
    ' #hhfffffffffh# ',
    ' #rf#fffff#ffr# ',
    ' #rf#fffff#ffr# ',
    '  #frffffffrf#  ',
    '   #fffrrfff#   ',
    '    #rffffr#    ',
    '     ######     ',
  ],
  up:[...bangs,
    '#hhhhhhhhhhhhh##',
    ' #hLhhhhhhhhhh# ',
    ' #hhhhhhhhhhLh# ',
    ' #rhhhhhhhhhhr# ',
    ' #r#hhhhhhhh#r# ',
    '  #hhhhhhhhhh#  ',
    '  #h##hhhhh#h#  ',
    '   #  ##### #   ',
    '      rrrr      ',
  ],
  side:[...bangs,
    '##hhhhhhhhffhh# ',
    ' #hhhhhhfffrfh# ',
    ' #hhhhhhfffff#  ',
    ' #hhhrrhf#fff#  ',
    '  #hhrfff#ffff# ',
    '  #hhrffrrfff#  ',
    '   ##rfffffff#  ',
    '     ##rffff#   ',
    '       #####    ',
  ],
}
const pixelInk={'#':'#2b2432',h:'#403141',L:'#635059',f:'#ffd29a',r:'#d59778'}
function pixelHead(c,{neckX,neckY,side,back},time){
  const rows=pixelFaces[side?'side':back?'up':'down']
  const {e,f}=c.getTransform()
  const x=Math.round(e+neckX*.25+(side?1.5:0))-8
  const y=Math.round(f+neckY*.25)-12
  c.save()
  c.resetTransform()
  for(let row=0;row<rows.length;row++)for(let j=0;j<rows[row].length;j++){
    let k=rows[row][j]
    if(k===' ')continue
    if(!back&&row===8&&j>3&&j<12&&k==='#'&&time%4.33>4.19)k='f'
    c.fillStyle=pixelInk[k]
    c.fillRect(x+j,y+row,1,1)
  }
  c.restore()
}
const pixels=new Map()
const palette=['2b2432','403141','635059','775040','9c5e39','ca883f','edab54','ffd29a',
  'fff5d5','e6ca9f','d59778','536281','35405b','304c40','589054','96b65d','b8704e']
  .map(x=>[0,2,4].map(i=>parseInt(x.slice(i,i+2),16)))
function pixelDraw(c,o,isCat) {
  const W=isCat?48:74,H=isCat?29:58
  const rise=isCat?23:45
  const phase=o.phase<0?-1:Math.round(o.phase/TAU*16)%16
  const bend=Math.round(o.action*10)||0
  const motion=isCat?Math.round(sin(o.time*2.5)*2):Number((o.time%4.33)>4.19)
  const key=[isCat,o.dir,phase,bend,o.carry,motion].join(',')
  let sprite=pixels.get(key)
  if(!sprite){
    sprite=surface(W,H)
    const g=sprite.getContext('2d',{willReadFrequently:true})
    g.save()
    g.translate(W/2,H-4)
    g.scale(rise/(isCat?72:180),rise/(isCat?72:180))
    g.lineJoin=g.lineCap='round'
    const args={...o,action:bend/10,phase:phase<0?-1:phase*TAU/16}
    ;(isCat?tabby:body)(studio(g,all.B),args)
    g.restore()
    const image=g.getImageData(0,0,W,H)
    const a=image.data
    for(let n=0;n<a.length;n+=4) {
      if(a[n+3]<85){
        a[n+3]=a[n+3]>24&&n>W*(H-7)*4?70:0
        continue
      }
      let error=Infinity,result=palette[0]
      for(const col of palette){
        const distance=(col[0]-a[n])**2+(col[1]-a[n+1])**2+(col[2]-a[n+2])**2
        if(distance<error){error=distance;result=col}
      }
      a[n]=result[0];a[n+1]=result[1];a[n+2]=result[2];a[n+3]=255
    }
    g.putImageData(image,0,0)
    if(pixels.size>=156)pixels.delete(pixels.keys().next().value)
    pixels.set(key,sprite)
  }
  const k=o.height/rise
  c.imageSmoothingEnabled=false
  c.drawImage(sprite,-W*k/2,(4-H)*k,W*k,H*k)
}

function draw(c,o,cat=false){
  c.save()
  try{
    c.translate(o.x,o.y)
    if(o.dir==='left')c.scale(-1,1)
    if(o.style==='B')return pixelDraw(c,o,cat)
    const k=o.height/(cat?72:180)
    c.scale(k,k)
    c.lineJoin=c.lineCap='round'
    const T=studio(c,all[o.style]||all.A)
    if(cat)tabby(T,o)
    else body(T,o)
  }finally{c.restore()}
}
export function drawActor(c,o){draw(c,o)}
export function drawCat(c,o){draw(c,o,true)}
