import { W, buildings, sites, center, riverHalf } from './terrain.mjs'
import { world } from './world-data.mjs'

// 全部动画由世界坐标和传入时间驱动。不积累粒子，不修改存档。
const {sin, cos, PI, abs, max} = Math
const turn = 2 * PI
const inFrame = (cam,x,y,r=45) => x > cam.x-r && x < cam.x+cam.w+r && y > cam.y-r && y < cam.y+cam.h+r
const near = (p,x,y) => p ? Math.max(0,1-Math.hypot(x-p.x,y-p.y)/78) : 0
const dot = (c,x,y,w,h,color,angle=0) => {
  c.beginPath()
  c.ellipse(x,y,w,h,angle,0,turn)
  c.fillStyle=color
  c.fill()
}
function line(c,x,y,xx,yy,width,color) {
  c.beginPath()
  c.moveTo(x,y)
  c.lineTo(xx,yy)
  c.lineWidth=width
  c.strokeStyle=color
  c.stroke()
}
function triangle(c,x,y,u,v,a,b,fill) {
  c.beginPath()
  c.moveTo(x,y)
  c.lineTo(u,v)
  c.lineTo(a,b)
  c.closePath()
  c.fillStyle=fill
  c.fill()
}
function ring(c,x,y,r,a) {
  c.save()
  c.globalAlpha *= a
  c.beginPath()
  c.ellipse(x,y,r,r*.42,0,0,turn)
  c.strokeStyle='#ecfff2'
  c.lineWidth=1.2
  c.stroke()
  c.restore()
}

// 鱼群分段折返，始终留在桥与码头以外的水面。尾摆与转向分别计算。
const pools = [[278,38,2],[742,40,3],[970,25,2],[1122,34,1],[1470,54,3]]
function shoal(c,t,cam,rain) {
  for(const [y0,r,n] of pools) {
    if (!inFrame(cam,center(y0),y0,150)) continue
    for(let j=0;j<n;j++){
      const a=t*.56+y0+j*.47
      const y=y0+r*sin(a)+j*10-4
      const lateral = y0===970 ? 19 + j*22 : (j-1)*17
      const x=center(y)+lateral+riverHalf(y)*(y0===970?.19:.39)*cos(a)
      const wag=sin(t*6+j)*2.3
      c.save()
      c.translate(x,y)
      c.rotate(Math.atan2(r*cos(a),-32*sin(a)))
      c.scale(j?.72:1,j?.72:1)
      c.globalAlpha*=rain?.42:.61
      const color=j===0?'#c17a49':'#386d6b'
      dot(c,-10,1.5+wag,4.6,1.7,color,-.55)
      dot(c,-10,-1.6+wag,4.8,1.9,color,.59)
      dot(c,-1,2,3.1,1.6,color,-.7)
      dot(c,0,0,7.8,3.6,color,.035)
      dot(c,-1,-1.4,3.8,1.45,j===0?'#ffe1a3':'#80aaa1')
      dot(c,4,.7,1.9,1.3,j===0?'#e8b887':'#679488')
      dot(c,5,-.58,.81,.86,'#2f4845')
      c.restore()
    }
    const f=(t*.33+y0*.08)%1
    if(f<.51) ring(c,center(y0)+40,y0-24,3+26*f,.45-.8*f)
  }
}

// 母鸡把头埋到羽毛里再伸颈啄地，小鸡的步频稍快，沿原有路径跟随。
const earth='#b87940', shadow='#6749343d'
function fowl(c,t,x,y,small=false) {
  const dir=cos(t*.66)>0 ? 1 : -1
  const steps=sin(t*(small?13:9)), peck=max(0,sin(t*2.2))**7
  const light=small?'#ffda7b':'#fff5dc'
  const shade=small?'#dda24d':'#d7b085'
  const k=small?.72:1.16
  c.save()
  c.translate(x+sin(t*.66)*17,y+sin(t*.8)*4)
  c.scale(dir*k,k)
  dot(c,0,0,12,3,shadow)
  for(const sign of [-1,1]){
    const dx=sign*(2+2.6*steps),dy=-1-max(0,sign*cos(t*9))*2
    line(c,2*sign,-6,dx,dy,1.7,earth)
    line(c,dx-1,dy,dx+2,dy,1.2,earth)
  }
  c.translate(0,-abs(steps)*1.2)
  if(!small){
    dot(c,-8,-11,8.1,3.4,'#e7bf8f',.52)
    dot(c,-7,-13,8.3,3.4,'#ffeed2',.84)
    dot(c,-6,-14,6.7,2.6,'#fff5df',1.24)
  }
  dot(c,0,-9,9.6,7.4,shade,-.15)
  dot(c,0,-10,9.3,6.55,light,-.15)
  dot(c,-1.7,-9.5,6.3,4.8,small?'#e9a853':'#e7bd8b',-.22)
  dot(c,-1.5,-10.6,6,4,small?'#ffe6a3':'#fffaf0',-.24)
  for(let j=0;j<3;j++)line(c,-5+j*2,-9,-4+j*2,-10.5,1.1,small?'#e4a54daa':'#d8ba96a3')
  const nx=6+peck*5,ny=-15+peck*10
  line(c,5,-10,nx,ny,9.6,light)
  c.translate(nx,ny)
  c.rotate(peck*.85)
  if(!small){
    dot(c,-3,-4,2.1,3.5,'#bf4d37',-.63)
    dot(c,.4,-5.7,2.5,3.8,'#cf5235')
    dot(c,3.3,-4.3,2,3.1,'#e7754a',.42)
    dot(c,3.6,4.5,2,3.6,'#cf593b')
  }
  dot(c,0,.4,6.3,6,light,-.12)
  dot(c,-2,2.1,2.5,1.5,'#f6b56a86')
  triangle(c,4,-.9,10,.8,4,2.7,'#de8d3e')
  dot(c,1.5,-.7,1.28,1.49,'#4c3629')
  dot(c,1.9,-1.25,.37,.48,'#fff3d2')
  c.restore()
}

function rabbit(c,t,x,y,p) {
  const cycle=t%7
  const hop=cycle<1.8 ? abs(sin(cycle*PI/.6)) : 0
  const alert=near(p,x,y)
  c.save()
  c.translate(x+sin(t*.44)*15,y+sin(t*.29)*9)
  c.scale(cos(t*.44)<0?-1.16:1.16,1.16)
  dot(c,0,1,11-hop*2,3,shadow)
  c.translate(0,-hop*6)
  dot(c,-12,-9,3.9,3.9,'#fff7df')
  dot(c,-2,-7,10.2,7.7,'#ba906b',.19)
  dot(c,-2,-7.7,10,7.1,'#e2bc90',.23)
  dot(c,-4,-5,5.8,4.9,'#d4a87e',.1)
  dot(c,-5,-5,5.6,4.7,'#f6dcb2')
  dot(c,-4-hop*4,-1.3,4.5,1.75,'#fff3d9')
  dot(c,5+hop*3,-1.8,4,1.85,'#ffedcc',-.16)
  c.translate(5,-11-alert*3+sin(t*4)*.27)
  for(const k of [-1,1]){
    const tilt=-.52+k*.24+alert*.45+sin(t*1.5+k)*.1
    c.save();c.translate(k*2,-1);c.rotate(tilt)
    dot(c,0,-8,2.8,8.7,'#efc795')
    dot(c,.4,-8.7,2.4,8,'#ffe6bc')
    dot(c,.54,-8.7,1.46,5.9,'#e5a07c')
    c.restore()
  }
  dot(c,0,0,7.2,6.3,'#f3d6a8')
  dot(c,3.7,2.3,4.4,3.3,'#fff0d3')
  dot(c,-1,2,2.4,1.4,'#ec9b709e')
  dot(c,1,-.6,1.5,1.85,'#5c3b30')
  dot(c,1.25,-1,.45,.54,'#fff7dd')
  dot(c,7.5,.8+sin(t*12)*.3,1.2,.92,'#b86654')
  line(c,4,2,9,2.8,.55,'#92603f')
  c.restore()
}

function pawprints(c,x,y,angle,wet) {
  c.save()
  c.translate(x,y)
  c.rotate(angle)
  c.fillStyle=wet?'#61402965':'#82522c40'
  c.beginPath()
  for(let i=0;i<5;i++){
    const u=i*12, v=i%2?2:-2
    c.moveTo(u+2.4,v)
    c.ellipse(u,v,2.4,2.9,0,0,turn)
    for(let k=-1;k<=1;k++) {
      const tx=u+4-Math.abs(k),ty=v+k*2.8
      c.moveTo(tx+1,ty)
      c.ellipse(tx,ty,1,1.1,0,0,turn)
    }
  }
  c.fill()
  c.restore()
}

// 低空蝴蝶受靠近的玩家惊动，夜间只在草丛里亮起小簇萤火。
const patches=[[343,737],[664,698],[979,799],[727,427],[851,1409],[2022,821],[1568,829],[2065,395],[1160,1064]]
const wingColor=['#fff8cd','#f5af76','#fadb8a']
function meadow(c,t,cam,p,night) {
  for(let i=0;i<patches.length;i++) {
    const [x0,y0]=patches[i]
    if(!inFrame(cam,x0,y0,100))continue
    if(night){
      for(let j=0;j<4;j++) {
        const f=t*1.68+i*4+j*3.8
        const w=.5+.5*sin(f)
        const x=x0+sin(f*.41+j)*37
        const y=y0+cos(f*.31+j)*17-sin(f*.87)*4
        c.save()
        c.globalAlpha*=w*.84
        dot(c,x,y,6,6,'#c7fd7b38')
        dot(c,x,y,1.5,1.5,'#fcffb2')
        c.restore()
      }
    }else{
      const u=t+i*13
      const height=near(p,x0,y0)*22
      const x=x0+sin(u*.9)*16+cos(u*.35)*17, y=y0-11+sin(u*1.64)*6+sin(u*.5)*8
      dot(c,x+3,y+15,3.5,1.6,'#222a1830')
      c.save()
      c.translate(x,y-height)
      c.rotate(sin(u*.7)*.66)
      const wing=1.2+Math.abs(sin(u*10))*3
      for(const k of [-1,1]){
        dot(c,k*wing,-2,wing,4.1,'#b47d51d6',k*.69)
        dot(c,k*wing,-2,wing*.86,3.45,wingColor[i%3],k*.69)
        dot(c,k*wing*.76,1.8,wing*.72,2.5,'#fff0b6',k*.34)
        dot(c,k*wing*1.31,-2.6,.92,1,'#a96841a6')
      }
      line(c,0,-2,0,2.8,1.1,'#79553e')
      c.restore()
    }
  }
}

function smoke(c,t,cam,minute,houses) {
  for(const b of houses) {
    if(!['home','street','tea'].includes(b.id))continue
    if(b.id==='home' && ![7,8,11,12,17,18,19].includes(Math.floor(minute/60)))continue
    const x=b.x+b.w*.24, y=b.y-b.h*.78
    if(!inFrame(cam,x,y,110))continue
    for(let k=0;k<6;k++) {
      const f=(t*.21+k/6+x)%1
      const r=4+f*11
      c.save()
      c.globalAlpha*=Math.min(1,f*12)*(1-f)*.28
      dot(c,x+f*24+sin(t*1.1-f*8)*f*8,y-f*82,r,r*1.4,'#fffaf0',.3)
      c.restore()
    }
  }
}

function swallows(c,t,cam) {
  const u=(t+7)%40
  if(u>27)return
  const x = u*110 - 80, y = 836 + sin(t*.32)*68 - u*4
  if(!inFrame(cam,x,y,130) || x>W+100)return
  for(const [a,b] of [[0,0],[-42,24],[-69,-17]]) {
    const xx=x+a, yy=y+b+sin(t*2+a)*6
    const wing=sin(t*12+a)*4
    c.beginPath()
    c.moveTo(xx-7,yy-6-wing)
    c.quadraticCurveTo(xx-1,yy-5,xx+1,yy)
    c.quadraticCurveTo(xx+7,yy-5,xx+12,yy+wing-1)
    c.quadraticCurveTo(xx+6,yy-2,xx+1,yy+3)
    c.closePath()
    c.fillStyle='#474348cf'
    c.fill()
    line(c,xx+2,yy,xx-6,yy+4,1.1,'#454350db')
  }
}

function marketLights(c,t,night,season) {
  const [x,y]=[629,427]
  const dark = '#8c4c32'
  const colors=['#ce684d','#eebf66','#639b85','#e69872']
  c.save()
  c.translate(x,y-123)
  c.beginPath()
  c.moveTo(-114,0)
  c.quadraticCurveTo(0,40,114,0)
  c.lineWidth=1.25
  c.strokeStyle=dark
  c.stroke()
  for(let i=-5;i<=5;i++){
    c.save()
    c.translate(i*21,20*(1-(21*i/114)**2))
    c.rotate(sin(t*2+i*.42)*.08)
    if (i%2 && season!=='冬') {
      triangle(c,-5,0,5,0,1,11,colors[(i+5)%4])
    } else {
      if(night)dot(c,0,8,12,12,'#ffc76826')
      line(c,0,0,0,18,1.7,'#ad4434')
      dot(c,0,8,6.5,7,dark)
      dot(c,0,8,5.7,6.4,night?'#ef8152':'#d76040')
      dot(c,0,8,2.9,6,night?'#ffd891':'#ef9152')
      line(c,-2,2,2,2,1.7,dark)
      line(c,-2,14,2,14,1.7,dark)
    }
    c.restore()
  }
  c.restore()
  if(!night || (season!=='夏' && season!=='冬'))return
  const burst=Math.floor(t/6), fraction=(t%6)*.72
  if(fraction>1)return
  const cx=x+(burst%2?160:-148),cy=y-262+sin(burst)*24
  const radius=56*(1-(1-fraction)**3)
  c.save()
  c.globalAlpha*=sin(fraction*PI)*.72
  for(let i=0;i<16;i++){
    const r=radius*(i%2?.7:1), a=i*turn/16
    const u=cx+cos(a)*r,v=cy+sin(a)*r+fraction*fraction*29
    line(c,u,v,u-5*cos(a),v-5*sin(a),1.7,i%2?'#ffe49b':'#ff996d')
    dot(c,u,v,1.4,1.4,'#fff8be')
  }
  c.restore()
}


// 花卷在门前等人。用玩家的距离唤起抬头和轻蹭，撸过后跟随原有的每日标记熟睡。
// 立足点随步伐只在交互范围内小幅移动，不改变场景寻路或存档。
export function drawCat(c,x,y,t=0,p,sleeping=false){
  const close=near(p,x,y)
  const travel=Math.sin(t*.42)
  const toward=sleeping?1:close>.1 ? (p.x>=x?1:-1) : cos(t*.42)<0?-1:1
  const move=sleeping?0:(1-close)*travel*11
  const sway=sin(t*2.7), lift=close*4, ginger='#e6984f',stripe='#b86333',cream='#fff0cc'
  const step=sin(t*5.3)*(1-close), bend=cos(t*5.3)*(1-close)
  c.save()
  c.translate(x+move,y-1)
  c.lineCap='round';c.lineJoin='round'
  c.scale(toward,1)
  dot(c,0,0,19,3,'#7551344f')
  if(sleeping){
    c.translate(0,.45*sway)
    dot(c,-1,-8,18,10,ginger,-.06)
    dot(c,-2,-8,13,7,'#f5b868')
    for(let j=0;j<4;j++)dot(c,-14+j*5,-13.1-sin(j)*2,1.5,3.1,stripe,j*.28+.1)
    dot(c,4,-6,9,5,cream)
    c.beginPath();c.moveTo(-14,-12);c.bezierCurveTo(-24,-2,-10,2,6,-2)
    c.strokeStyle='#d68143';c.lineWidth=4.7;c.stroke()
    line(c,-1,-1,5,-2,4.7,cream)
    c.translate(10,-10);c.rotate(.21)
  }else{
    c.save();c.translate(-12,-10)
    c.rotate(.16*sway)
    c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-10,-3,-1,-21,-9,-17)
    c.lineWidth=4.8;c.strokeStyle=ginger;c.stroke()
    line(c,-5,-7,-5,-8,4.7,stripe)
    line(c,-5.5,-13,-5.6,-14,4.5,stripe)
    line(c,-8,-17,-10,-15,4.3,cream)
    c.restore()
    for(const k of [-1,1]){
      if(k>0){
        dot(c,0,-10,14.3,6.8,ginger,-.08)
        dot(c,4,-7,9.5,3.9,cream)
        dot(c,-8,-10,5.6,6.1,ginger,-.3)
        for(let j=0;j<4;j++)triangle(c,-9+5*j,-16,-6+5*j,-16,-6+5*j,-11,stripe)
      }
      for(const leg of [-1,1]){
        const toe=leg*9.6+k*1.4+step*k*leg*3.6,ty=-1.6-2*max(0,k*leg*bend)
        line(c,leg*9+k,-9,toe,ty,3.9,k>0?ginger:stripe)
        dot(c,toe+1,ty,2.4,1.8,k>0?cream:'#d2a574')
      }
    }
    c.translate(12,-15-lift-abs(step)*.55+sway*.65)
    c.rotate(sway*.09-close*.16)
  }
  const front=close>.23||sleeping
  for(const k of [-1,1]){
    triangle(c,k*6,-1,k*6,-8,k*1,-4,ginger)
    triangle(c,k*5,-2,k*5,-6,k*3,-4,'#c87860')
  }
  dot(c,0,0,7.2,6.2,ginger,-.11)
  for(let j=-1;j<2;j++)triangle(c,2.6*j-1,-5.5,2.6*j+1,-5.5,2.6*j,-2.7,stripe)
  const nose=front?0:4.1
  dot(c,nose,2.6,4.7,3.3,cream)
  for(const k of front?[-1,1]:[1]){
    const ex=k*3.2
    if(sleeping||t%4.2>4.03)line(c,ex-1,0,ex+1,.25,1.25,'#563326')
    else dot(c,ex,-.5,.94,1.42,'#483023')
    line(c,nose+k*3,2.2,nose+k*7,1.7,.65,'#80502e')
    line(c,nose+k*3,3.6,nose+k*7,4.3,.6,'#80502e')
  }
  dot(c,nose,1.8,1,.84,'#b86253')
  c.restore()
}

export function outdoors(ctx,s,d,time,cam,layer,area) {
  const p=s.walk, rain=d.weather==='雨', winter=d.season==='冬', night=s.minute>=1110
  ctx.save()
  ctx.lineCap='round'
  if(layer==='ground'){
    if(area.bridge){ctx.save();ctx.translate(-266,0);shoal(ctx,time,cam,rain);ctx.restore()}
    if(area.id==='home'&&inFrame(cam,479,832,75))pawprints(ctx,499,847,-2.78,rain||winter)
    if(inFrame(cam,2060,390,80))pawprints(ctx,2029,414,-.55,rain||winter)
    if(!night && !rain){
      if(area.id==='farm'&&inFrame(cam,733,389,90)){
        fowl(ctx,time,722,378)
        fowl(ctx,time-.6,742,395,true)
        fowl(ctx,time-1.5,766,409,true)
      }
      if(area.id==='home'&&inFrame(cam,408,886,60))fowl(ctx,time+4,408,886)
      if(area.id==='woods')rabbit(ctx,time,777,607,p)
    }
  }else if(layer==='air'){
    smoke(ctx,time,cam,s.minute,area.buildings)
    if(!rain && !winter){
      meadow(ctx,time,cam,p,night)
      if(!night)swallows(ctx,time,cam)
    }
    if(d.day===world.fairDay && area.id==='square')marketLights(ctx,time,night,d.season)
  }
  ctx.restore()
}

