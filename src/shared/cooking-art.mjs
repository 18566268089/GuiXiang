import {img,sprite} from './artwork.mjs'

// 画布逻辑尺寸 720 × 360，食材、火焰和厨具跟随当前步骤绘制。
const tau=2*Math.PI
const {sin,cos}=Math
const fade=(c,y,h,...colors)=>{
  const ramp=c.createLinearGradient(0,y,0,h)
  colors.forEach((col,k)=>ramp.addColorStop(k/(colors.length-1),col))
  return ramp
}
function oval(c,x,y,w,h,color,angle=0){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,angle,0,tau);c.fill()
}
function rect(c,x,y,w,h,color,r=0){
  c.fillStyle=color
  if(!r)c.fillRect(x,y,w,h)
  else {c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
}
function shape(c,d,color,outline,width=1){
  const p=new Path2D(d)
  if(color){c.fillStyle=color;c.fill(p)}
  if(outline){c.strokeStyle=outline;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.stroke(p)}
}
function local(c,x,y,r,scale,fn){
  c.save();c.translate(x,y);c.rotate(r);c.scale(scale,scale);fn();c.restore()
}
function backdrop(c,position){
  const a=img.activities, half=a.height/2
  c.drawImage(a,0,position*half+3,a.width,half-6,-20,0,760,360)
}

function chopping(c,g,tuning) {
  const sweet=/酥|梅/.test(g.label)
  const cut=g.cuts
  const start=269+(tuning.cuts-g.cutCount)*19.5
  const x=start+18+cut*39, shift=sin(g.slice/tuning.bladeCooldown*Math.PI)
  const blade=x+86*(g.value-.5)*(1-shift)
  const edge=24*shift
  c.save()
  c.shadowColor='#48351d82';c.shadowBlur=12;c.shadowOffsetY=7
  sprite(c,'kitchen',0,360,305,444,269)
  c.restore()
  for(let i=0;i<g.cutCount+1;i++) {
    const chopped=i<cut
    const offset=chopped?-12*(cut-i):0
    local(c,start+i*39+offset,186+(chopped?8*sin(i*13)-edge*(i===cut-1):0),chopped?.32*sin(i*5):0,1,()=>{
      if(/莲藕|鱼汤/.test(g.label)){
        oval(c,1,6,23,36,'#7642244d')
        oval(c,0,0,24,35,'#ba8154')
        oval(c,0,-4,23,34,'#f2d698')
        oval(c,0,-6,20,30,'#fff1cc')
        for(let j=0;j<7;j++)oval(c,13*cos(j*tau/7),-6+21*sin(j*tau/7),3,5,'#a8794c')
        oval(c,0,-6,3,5,'#c18b52')
      }else if(/山菇/.test(g.label)){
        for(const y of [-24,20]){
          oval(c,2,y+4,22,20,'#6d391c48')
          rect(c,-8,y,16,21,'#f0d3a2',5)
          oval(c,0,y-6,22,18,fade(c,y-23,y+11,'#df9e63','#ae6233','#73401f'))
          if(chopped)oval(c,3,y+1,18,8,'#f9d6a4')
          else shape(c,'M-10 '+(y-13)+'l17 12m0 -12l-17 12',null,'#f6c586',3)
        }
      }else if(/番茄|草莓|虾仁|南瓜|红薯|茄|豆腐|萝卜/.test(g.label)){
        const body=/豆腐|萝卜/.test(g.label)?'#fff3ce':/茄盒|红薯/.test(g.label)?'#924469':
          /南瓜/.test(g.label)?'#fb9d28':'#cf4936'
        oval(c,1,5,25,40,'#6d311c48')
        oval(c,0,1,24,38,body)
        oval(c,-3,-3,18,30,'#ffeed257')
        if(chopped)for(let n=0;n<5;n++)oval(c,sin(n*1.25)*11,cos(n*1.25)*17,3,5,'#fff3c9')
      }else if(!sweet) {
        for(let j=0;j<3;j++){
          const t=26*(j-1)
          rect(c,-21,t-8,43,25,'#78562840',10)
          rect(c,-21,t-12,43,24,fade(c,t-12,t+12,'#44733d','#a5bd52','#58863d'),4)
          rect(c,-20,t-8,41,4,'#e4e78caa',3)
          if(chopped || i===g.cutCount){
            oval(c,18,t,7,12,'#e2ec94');oval(c,18,t,3,8,'#9db749')
          }
        }
      } else {
        oval(c,1,7,22,20,'#98591b50')
        oval(c,0,0,21,24,chopped?'#96a435':'#97ab3e')
        oval(c,0,-4,18,19,chopped?'#ffe39e':'#becc62')
        oval(c,-2,-4,6,8,chopped?'#b38a4c':'#e2e786')
      }
    })
  }
  if(cut>=g.cutCount)return
  c.setLineDash([6,6])
  shape(c,`M${x} 119v140`,null,'#fff7ce',4)
  c.setLineDash([])
  shape(c,`M${x-10} 255l10 11 10 -11`,null,'#fff7ce',5)
  local(c,blade,146+edge,-Math.PI/2-.04,1,()=>{
    c.shadowColor='#4d3c2a64';c.shadowOffsetX=5;c.shadowBlur=6
    sprite(c,'kitchen',4,0,14,206,58)
  })
}
const absSin=x=>Math.abs(sin(x))
function dish(c,label,done,tile){
  // 在锅里和装盘后使用同一道菜。火候和搅动由上层独立绘制。
  const index=tile??(/鱼汤/.test(label)?7:/鱼/.test(label)?6:/酥/.test(label)?5:
    /面饼/.test(label)?4:/面/.test(label)?3:/蛋/.test(label)?2:
    /梅/.test(label)?8:/菜饭/.test(label)?0:1)
  if(index===7||index===8){
    oval(c,360,179,129,83,fade(c,101,255,...(index===8?['#ba7c38','#e8b857','#f3ca89']:['#cca474','#f1dcae','#fff3d6'])))
  }
  const w=index===6?275:done?238:249
  sprite(c,'meals',index,360,index===6?242:266,w,index===6?144:181)
  if(index===3&&/蛋/.test(label))sprite(c,'meals',2,401,212,100,80)
}
function steam(c,t,x,y,amount){
  for(let n=0;n<7;n++){
    const u=(n*.3+t*.58)%1
    c.globalAlpha=amount*(1-u)*.48
    const a=x+sin(n*13)*84+cos(t+n)*20
    shape(c,`M${a} ${y-u*89}q24 -16 0 -34t1 -32`,null,'#fff5d9',8+u*13)
  }
  c.globalAlpha=1
}
function stove(c,g){
  const done=g.state==='win'
  const t=g.motion,power=done?0:g.value
  oval(c,362,241,done?162:183,72,'#42291863')
  if(!done){
    oval(c,360,246,143,73,'#2e2d24')
    oval(c,360,256,123,52,'#100f0e')
    for(let j=0;j<22;j++){
      const x=360+161*cos(j*.145)
      const y=233+72*sin(j*.145)
      const len=18+power*(46+13*sin(t*14+j))
      shape(c,`M${x-10} ${y}q-9 -11 14 ${-len}q11 ${len-9} 6 ${len}Z`,'#e95622')
      oval(c,x,y-8,6,11,'#ffcb51',sin(j*t)*.2)
    }
  }
  if(!done)sprite(c,'kitchen',1,360,287,451,249)
  else if(!g.drawDish)sprite(c,'kitchen',2,360,310,366,268)
  if(g.drawDish)g.drawDish(c,done)
  else dish(c,g.label,done,g.tile)
  if(!done){
    local(c,360+78*cos(t*3)*power,167+30*sin(t*3)*power,-Math.PI/2-.45,.9,()=>{
      sprite(c,'kitchen',5,70,27,222,61)
    })
    for(let n=0;n<24;n++){
      const size=2+4*power*absSin(t*6+n)
      oval(c,360+115*sin(n),180+65*cos(n*3),size,size*.8,'#fff5c0bb')
    }
  }
  steam(c,t,360,139,done?.88:power)
}

export function kitchen(c,g,tuning) {
  backdrop(c,1)
  if(g.state==='cut')chopping(c,g,tuning)
  else stove(c,g)
}
