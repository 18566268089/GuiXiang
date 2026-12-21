import {sprite} from '../shared/artwork.mjs'
import {rng} from '../shared/terrain.mjs'

// 用原青花碗的裁切坐标作画，菜单和端碗时共用同一碗菜。
export function drawBowl(c,id,x,y,w,h){
  const pumpkin=id==='南瓜',random=rng(pumpkin?17:9)
  c.save()
  c.translate(x,y)
  c.scale(w/374,h/340)
  sprite(c,'kitchen',2,0,170,374,340)
  c.translate(-4,-2)
  function oval(u,v,a,b,tone,angle=0){
    c.fillStyle=tone
    c.beginPath()
    c.ellipse(u,v,a,b,angle,0,Math.PI*2)
    c.fill()
  }
  oval(0,0,139,120,'#95541d4d')
  c.clip()
  const broth=c.createRadialGradient(-31,-35,15,0,0,139)
  broth.addColorStop(0,pumpkin?'#ffda73dc':'#ffedbdba')
  broth.addColorStop(.86,pumpkin?'#eda742f2':'#dfa968aa')
  broth.addColorStop(1,pumpkin?'#ac581bbd':'#90582986')
  oval(0,0,139,120,broth)
  for(let i=0;i<(pumpkin?380:120);i++){
    const u=270*random()-135,v=235*random()-118
    oval(u,v,2+random()*5,1+random()*2.5,i%3?'#fff9cf8c':'#a65b183d',random()*3)
  }
  const chunks=pumpkin?
    [[-80,-38,20],[-44,-77,18],[41,-69,17],[80,-23,22],[-9,-20,27],[-62,33,28],[68,46,21],[3,73,20]]:
    [[-72,-54,33],[23,-65,37],[77,-16,32],[-34,-4,39],[-69,58,34],[15,59,36],[67,35,27]]
  for(const [u,v,r] of chunks){
    c.save()
    c.translate(u,v);c.rotate(random()*1.7-1)
    const surface=c.createLinearGradient(0,-r,0,r)
    surface.addColorStop(0,pumpkin?'#ffce4b':'#fffcec')
    surface.addColorStop(1,pumpkin?'#ee7b1a':'#f5dfab')
    oval(1,7,r+7,r*.86,'#a459254e')
    for(const offset of [6,0]){
      c.beginPath()
      if(pumpkin)c.roundRect(-r,-r*.8+offset,2*r,1.6*r,r*.23)
      else c.ellipse(0,offset,r,.8*r,0,0,Math.PI*2)
      c.fillStyle=offset?(pumpkin?'#c2651e':'#c89c61'):surface
      c.fill()
    }
    oval(-.22*r,-.5*r,.53*r,2,'#fffad6aa',-.09)
    for(let i=0;i<12;i++)oval((random()-.5)*r*1.4,(random()-.5)*r,1+random()*4,1,i%3?'#ffffed60':'#9d622615',random()*2)
    c.restore()
  }
  for(let i=0;i<24;i++){
    const u=(random()-.5)*150,v=(random()-.5)*135,t=random()*3
    if(pumpkin)oval(u,v,6,2.7,'#fff9d7cd',t)
    else{
      oval(u,v,7,4,'#467036e0',t)
      oval(u-1,v-1,4,2,'#c1c973d6',t)
    }
  }
  for(let i=0;i<120;i++){
    const a=random()*6.28,r=.85+random()*.15
    oval(139*r*Math.cos(a),120*r*Math.sin(a),1+random()*4,1.5,'#fffad6b0',a+1.57)
  }
  c.restore()
}
