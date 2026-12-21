// 七幅底图共用 1600 × 900 坐标。按绝对时间取样，暂停、切画和重玩均不积累粒子。
const { sin, cos, PI } = Math
const cycle = x => x - Math.floor(x)
const pulse = p => sin(PI * p) ** 2
const snap = x => Math.round(x / 3) * 3

// 水光的锚点避开岸线、桥面和垂柳，B 的岸边花丛比其余三景更低。
const glints = {
  A: [[333,838],[406,865],[509,811],[667,853],[754,821],[819,875],[953,847],[1061,814],[1464,770],[1528,743]],
  B: [[348,834],[520,838],[596,852],[643,821],[676,801],[714,823],[831,802],[972,817],[1051,797],[1474,814]],
  C: [[165,806],[308,860],[452,830],[633,848],[756,870],[914,813],[1023,852],[1101,823],[1470,789],[1546,770]],
  D: [[272,841],[359,806],[514,842],[683,823],[794,854],[923,823],[1052,851],[1110,811],[1472,820],[1543,787]],
  G: [[54,614],[101,565],[156,608],[198,646],[75,741],[176,800],[242,824],[315,867]],
}
const eddies = {
  A: [[404,845],[755,833],[1048,852]],
  B: [[401,820],[654,866],[1006,806]],
  C: [[225,859],[555,822],[955,848]],
  D: [[315,850],[642,852],[926,827]],
}
const petalColors = {
  A:['#ffd7ce','#f9989b'], B:['#ffb9c1','#f07995'],
  C:['#e8a395','#b6554b'], D:['#ffb6b5','#dd706d'],
}

function line(c, color, width, x, y, dx, dy, lift) {
  const path = new Path2D()
  path.moveTo(x,y)
  path.quadraticCurveTo(x+dx/2,y+lift,x+dx,y+dy)
  c.strokeStyle=color
  c.lineWidth=width
  c.stroke(path)
}

function glimmer(c,id,t,alpha) {
  glints[id].forEach(([x,y],i)=>{
    const u=cycle(t/(2.4+i%3*.6)+i*.382)
    if(u>.58)return
    const k=pulse(u/.58)
    c.globalAlpha=alpha*k*(id==='C'?.42:.72)
    const length=10+(i%4)*6
    if(id==='B'){
      c.fillStyle='#fffada'
      const px=snap(x+u*12)
      c.fillRect(px,snap(y),snap(length*k),3)
      if(k>.69)c.fillRect(px-9,snap(y)+6,6,3)
    }else if(id==='D'||id==='G'){
      const shape=new Path2D()
      const left=x+u*16, w=length*(.6+k)
      const slope=id==='G'?.26:.04
      shape.moveTo(left,y)
      shape.lineTo(left+w*.36,y-2)
      shape.lineTo(left+w,y+w*slope)
      shape.lineTo(left+w*.49,y+w*slope+2)
      c.fillStyle=id==='G'?'#d1e3d5':'#fff0c6'
      c.fill(shape)
    }else{
      line(c,'#fffae6',id==='C'?1.8:2.7,x-10+u*18,y,length*k,-1,1.9)
      if(i%2)line(c,'#fff4da',1.6,x-8,y+5,9*k,0,-1)
    }
  })
}

function ripple(c,id,x,y,p,size,alpha) {
  if(p<0||p>=1)return
  const w=4+size*p
  c.globalAlpha=alpha*(1-p)*Math.min(1,p*7)
  if(id==='B'){
    c.fillStyle='#effbce'
    const dx=snap(w),dy=snap(w*.18)
    for(const dir of [-1,1]) {
      c.fillRect(snap(x-dx/2),snap(y)+dy*dir,dx,3)
      c.fillRect(snap(x)+dx*dir-3,snap(y),6,3)
    }
  }else if(id==='D'){
    line(c,'#ffedbf',2,x-w,y,w*2,1,w*.24)
    line(c,'#ffedbf',1.7,x-w*.75,y-2,w,0,-w*.25)
  }else{
    const path=new Path2D()
    path.ellipse(x,y,w,w*.19,-.024,.18,PI*.94)
    path.moveTo(x-w*.9,y-.9)
    path.quadraticCurveTo(x,y-w*.35,x+w*.68,y-2)
    c.strokeStyle=id==='C'?'#fffae6':'#fffcf1'
    c.lineWidth=id==='E'?1.8:2
    c.stroke(path)
  }
}

function petal(c,id,t,i,front,alpha) {
  const pixel=id==='B',paper=id==='D',ink=id==='C'
  const age=cycle(t/(7.5+i%4)+.201*i)
  const a=age*PI*5+i*2.71
  const x=58+((i*107)%358)+age*(174+81*(i%4))+sin(a)*32
  const y=47+(i*61)%172+age*455+cos(a*.67)*15
  const [light,dark]=petalColors[id]
  c.globalAlpha=alpha*(ink?.63:.88)*Math.min(1,age*7,(1-age)*8)
  if(pixel){
    const px=snap(x),py=snap(y)
    c.fillStyle=dark
    c.fillRect(px,py+3,6,3)
    c.fillStyle=light
    c.fillRect(px+(sin(a)>0?3:0),py,sin(a)>.5?9:6,3)
    return
  }
  c.save()
  c.translate(x,y)
  c.rotate(.65*sin(a)+a*.4)
  const scale=(front?1.15:.82)*(paper?1.26:1)
  c.scale(scale,scale*(.32+.68*Math.abs(cos(a))))
  const p=new Path2D()
  p.moveTo(-7,0)
  p.bezierCurveTo(-1,-5,5,-6,7,-2)
  p.lineTo(5,0)
  p.bezierCurveTo(9,3,3,6,-7,0)
  if(paper){
    c.translate(1.7,2.5)
    c.fillStyle='#8454386e'
    c.fill(p)
    c.translate(-1.7,-2.5)
  }
  c.fillStyle=ink?dark:light
  c.fill(p)
  line(c,ink?light:dark,paper?1.8:1.1,-6,0,9,.4,1)
  c.restore()
}

function steam(c,x,y,t,h,alpha,flat=false) {
  for(let i=0;i<3;i++) {
    const f=cycle(t/3.6+i/3),u=x+(i-1)*5+f*8+4*sin(f*7+i)
    const v=y-f*h
    c.globalAlpha=alpha*pulse(f)
    if(flat) {
      const p=new Path2D()
      p.moveTo(u,v)
      p.lineTo(u+4,v-8)
      p.lineTo(u+2,v-16)
      p.lineTo(u+7,v-9)
      p.lineTo(u+3,v)
      c.fillStyle='#f9efda'
      c.fill(p)
    } else {
      line(c,'#fff9ea',3+f*4,u,v,3,-12,-9)
      line(c,'#fff9ea',2+f*3,u+3,v-12,-2,-11,-7)
    }
  }
}

function rainAfter(c,t,alpha) {
  // 排水管口在 (970,350)，水珠加速下落，着地后才展开水圈。
  const phase=cycle(t/3.4)
  if(phase<.26) {
    const fall=Math.max(0,(phase-.2)/.06)
    const p=new Path2D()
    p.ellipse(970+fall*1.6,353+fall*fall*17,1.65,1+phase*12,-.05,0,PI*2)
    c.globalAlpha=alpha*Math.min(1,phase*9)*.86
    c.fillStyle='#e4eef3'
    c.fill(p)
  }
  ripple(c,'E',972,371,(phase-.26)*2.5,13,alpha*.62)
  ripple(c,'E',235,621,cycle(t/6.8)*2.4,38,alpha*.53)
  ripple(c,'E',339,640,cycle(t/6.8+.48)*2.6,29,alpha*.46)
  steam(c,222,256,t,49,alpha*.3)
}

function market(c,t,step,alpha) {
  // 留出大块纸白，两处手绘短线轮流出现。
  const peck=cycle(t/5.7)
  if(peck<.17){
    const k=pulse((peck/.17*2)%1)
    c.globalAlpha=alpha*k*.82
    line(c,'#36281f',3,181,748,8*k,-11*k,-5*k)
    line(c,'#36281f',3,188,755,13*k,-4*k,-2*k)
  }
  const weigh=cycle(t/(step===2?5.4:7)+.47)
  if(weigh<.12) {
    const k=pulse(weigh/.12)
    c.globalAlpha=alpha*k*.83
    line(c,'#302419',3.5,1089,401,-11*k,-19*k,-10*k)
    line(c,'#302419',3,1081,410,-19*k,-6*k,-2*k)
  }
}

export function atmosphere(c,id,time,step,layer) {
  if(!Number.isFinite(time) || (layer!=='back' && layer!=='front'))return
  const front=layer==='front', alpha=c.globalAlpha
  c.save()
  try {
    c.lineCap='round'
    if(Object.hasOwn(eddies,id)){
      const t=id==='B'?Math.floor(time*12)/12:time
      if(!front){
        glimmer(c,id,t,alpha)
        eddies[id].forEach(([x,y],i)=>{
          const p=cycle(t/9+i/3)*3.7
          ripple(c,id,x,y,p,39,alpha*.46)
          ripple(c,id,x,y,p-.22,27,alpha*.28)
        })
      }
      for(let i=front?6:0;i<(front?8:6);i++)petal(c,id,t,i,front,alpha)
    }else if(!front){
      if(id==='E')rainAfter(c,time,alpha)
      if(id==='F')market(c,time,step,alpha)
      if(id==='G'){
        glimmer(c,'G',time,alpha)
        steam(c,761,191,time,24,alpha*.31,true)
        steam(c,995,248,time+.8,23,alpha*.27,true)
      }
    }
  } finally {
    c.restore()
  }
}
