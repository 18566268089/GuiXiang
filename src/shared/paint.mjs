const rectangle=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
const oval=(c,x,y,w,h,color)=>{
 c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fillStyle=color;c.fill()
}
const line=(c,pts,color,l=1)=>{
 c.beginPath();c.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)c.lineTo(...pts[i])
 c.strokeStyle=color;c.lineWidth=l;c.stroke()
}
function light(c,x,y,r,a){
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,'rgba(255,194,73,'+a+')');g.addColorStop(1,'#ffc05200')
 rectangle(c,x-r,y-r,r*2,r*2,g)
}

export function atmosphere(c,w,h,t,season,weather,night){
 const rain=weather==='雨',snow=weather==='雪',fall=season==='秋'
 const amount=rain?190:snow?115:33
 for(let i=0;i<amount;i++){
  const x=((i*311.47+t*(rain?-100:19+i%4)+35*Math.sin(t+i))%(w+100)+w+100)%(w+100)-50
  const y=(i*273.15+t*(rain?525:snow?41:18+i%7))%(h+20)-10
  if(rain)line(c,[[x,y],[x-3,y+14]],'#e0f2ff8c',1.5)
  else if(night&&!snow)light(c,x,y,6,.45+.22*Math.sin(i+t*2))
  else if(snow)oval(c,x,y,2,2,'#ffffffe0')
  else{
   c.save();c.translate(x,y);c.rotate(t+i);oval(c,0,0,3+i%3,1.8,fall?'#e1793ebb':season==='春'?'#ffdfeddb':'#f7eea9cc');c.restore()
  }
 }
}
