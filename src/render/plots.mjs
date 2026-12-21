import {sprite,drawCrop} from '../shared/artwork.mjs'
import {stroke as dab} from '../shared/landscape.mjs'
import {crops} from '../data/data.mjs'

const {sin,cos,PI}=Math
function stake(c){
 for(const side of [-1,1]){
  c.save();c.translate(side*33,21);c.rotate(-side*.17)
  c.fillStyle='#835532';c.fillRect(-2,-60,5,59)
  c.fillStyle='#d0aa56';c.fillRect(-1,-60,2,59)
  for(let y=-55;y<-5;y+=14){
   c.fillStyle='#74532e';c.fillRect(-3,y,7,1.4)
   c.fillStyle='#dfbc79';c.fillRect(-3,y+1,7,1.4)
  }
  c.restore()
 }
 c.fillStyle='#906131';c.fillRect(-31,-34,62,5)
 c.fillStyle='#d2b369';c.fillRect(-31,-34,62,2)
}
export function drawHarvest(c,crop){
 const style=crops[crop].fieldStyle
 if(style==='choy')sprite(c,'crops',0,0,18,57,55)
 else if(style==='pumpkin'){
  for(let i=-2;i<=2;i++)dab(c,i*7,2,11,17-i*i*.6,'#ac6528',-.12*i)
  for(let i=-2;i<=2;i++)dab(c,i*7,0,8,14-i*i*.64,i===0?'#ffc14b':'#ee9133',-.12*i)
  dab(c,0,-15,3.7,7,'#52693c',-.38)
  dab(c,-10,-20,10,4,'#829949',.31)
  dab(c,-1,-4,2,6,'#ffdf94',.13)
 }else{
  c.save();c.translate(-6,-3);c.rotate(.4)
  dab(c,6,3,11,15,'#f2dfbd');dab(c,7,0,11,14,'#fff8d5')
  for(let i=-2;i<=2;i++)dab(c,6+i*6,-16,5,13,i%2?'#87a33f':'#68803a',.44*i)
  dab(c,3,-4,3,1,'#c7ac89');dab(c,11,4,4,1,'#ddc5a1')
  c.restore()
 }
}
function field(c,p,i,t){
 const wild=p.stage==='wild',ripe=p.stage==='ripe'
 // 同一块地从长草、翻土到浇湿，轮廓不变。
 c.beginPath()
 for(let k=0;k<54;k++){
  const a=k*PI/27,d=sin(k*2.33+i*1.41)
  const edge=v=>Math.sign(v)*Math.pow(Math.abs(v),.38)
  c.lineTo((49+d*1.8)*edge(cos(a)),(39+d)*edge(sin(a)))
 }
 c.closePath();c.save();c.clip()
 drawCrop(c,'fields',660+i%3*117,663+Math.floor(i/3)*175,180,147,-54,-43,108,86)
 if(wild){
  c.globalAlpha=.58
  drawCrop(c,'materials',650+i%3*114,74+i*57,145,128,-54,-43,108,86)
 }else if(p.wet){
  c.fillStyle='#36292c7d';c.fillRect(-56,-45,112,90)
  for(let k=0;k<7;k++)dab(c,27*sin(2*k),k*9-29,10,1.5,'#b6dada73')
 }
 c.restore()
 c.strokeStyle=ripe?'#f6da95':'#775b3977';c.lineWidth=ripe?2.5:1.6;c.stroke()
 if(p.stake)stake(c)
 if(wild){
  sprite(c,'banks',3,-4,-1,93,32)
  sprite(c,'banks',3,4,20,91,31)
  sprite(c,'banks',3,0,34,93,27)
 }else if(p.crop){
  dab(c,0,14,25,7,'#341d1f59')
  if(ripe){
   drawHarvest(c,p.crop)
   const d=3+sin(t*4+i)
   dab(c,26,-19,1.4,d*2,'#fff9a7');dab(c,26,-19,d,1,'#fff9a7')
  }else{
   const size=22+32*p.age/crops[p.crop].nights
   sprite(c,'crops',6,0,12,size,size*.88)
  }
 }
}
export function drawPlots(c,s,points,t){
 for(const {id,x,y} of points){
  if(!id.startsWith('plot'))continue
  const i=Number(id.slice(4)),p=s.plots[i]
  c.save();c.translate(x,y);field(c,p,i,t);c.restore()
 }
}
