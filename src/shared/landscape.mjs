import {img} from './artwork.mjs'

const {cos,sin,PI}=Math

export function texture(c,name,index,size){
  const tile=document.createElement('canvas')
  tile.width=tile.height=2*size
  const source=img[name], side=source.width/(name==='stones'?1:2)
  const t=tile.getContext('2d')
  t.imageSmoothingQuality='high'
  // 镜像衔接边缘。第二层使用不同的比例和起点打散重复结构。
  for(let i=0;i<2;i++)for(let j=0;j<2;j++){
    t.setTransform(i?-1:1,0,0,j?-1:1,i*size*2,j*size*2)
    t.drawImage(source,side*(index%2)+6,side*Math.floor(index/2)+6,side-12,side-12,0,0,size,size)
  }
  return c.createPattern(tile,'repeat')
}
export function stroke(c,x,y,w,h,col,r=0){
  c.beginPath();c.ellipse(x,y,w,h,r,0,PI*2)
  c.fillStyle=col;c.fill()
}
export function smudge(c,x,y,rx,ry,col,rng,amount=32){
  // 有缺口的色块，让光斑停留在纹理上。
  c.beginPath()
  for(let i=0;i<amount;i++){
    const t=rng()*PI*2, k=Math.sqrt(rng()),a=x+k*cos(t)*rx,b=y+k*sin(t)*ry
    c.moveTo(a,b);c.ellipse(a,b,(.08+rng()*.27)*rx,(.07+rng()*.29)*ry,-.26+rng()*.35,0,PI*2)
  }
  c.fillStyle=col;c.fill()
}

export function trails(c,earth,stone,turf,rand,roads,blocks){
  // 先穿过所有路段铺路，再在路肩点草。各段共享同一纹理原点。
  const fringe=[]
  function trail(points,fill,span){
    for(let i=0;i<points.length;i++){
      const [x,y]=points[i]
      stroke(c,x,y,span*1.12,span,fill)
      if(i===0)continue
      const [x0,y0]=points[i-1],L=Math.hypot(x-x0,y-y0)
      const dx=(x-x0)/L,dy=(y-y0)/L
      c.beginPath()
      for(let j=0;j<=L;j+=4){
        const a=x0+j*dx,b=y0+j*dy, r=span+6*sin(.029*j)+3*sin(.085*j)+rand()*6
        c.moveTo(a+r,b);c.ellipse(a,b,r*1.07,r,0,0,PI*2)
        const k=rand()<.5?-1:1
        fringe.push([a-k*dy*(r+4),b+k*dx*(r+4),fill])
      }
      c.fillStyle=fill;c.fill()
    }
  }
  for(const path of roads)trail(path,earth,44)
  for(const b of blocks){
    const urban=b.id==='street'
    const mat=urban?stone:earth
    if(urban){
      const y=b.y+17,w=b.w*.57
      trail([[b.x-w*.56,y],[b.x+w*.56,y]],mat,65)
      smudge(c,b.x,y,w,68,mat,rand,115)
    }else{
      smudge(c,b.x,b.y+10,b.w*.48,60,mat,rand,135)
      stroke(c,b.x,b.y+15,75,56,mat)
    }
  }
  for(const [x,y,fill] of fringe){
    const r=rand()
    stroke(c,x,y,4+rand()*9,1.3+rand()*2.8,r<.88?fill:turf,-.38)
    if(r>.18)stroke(c,x+10,y+4,rand()*4+1,1.5,r>.69?'#f8e9b97a':'#92805961',-.33)
  }
}

export function dapple(c,t,season,rand){
  const {x,y,h}=t,wet=season==='冬'
  const cool=wet?'#7a829d2e':'#2a544337'
  smudge(c,x+21,y+4,h*.46,h*.17,cool,rand,54)
  smudge(c,x+31,y+8,h*.37,h*.115,cool,rand,48)
  stroke(c,x+7,y-1,h*.14,h*.044,'#533c2736')
  for(let i=0;i<21;i++){
    const a=x+(rand()-.28)*h,b=y+rand()*h*.34-h*.13
    stroke(c,a,b,2+rand()*10,1+rand()*3,i%4?'#fff3bd42':'#fcf2cf81',-.54)
  }
  if(t.tile===1&&season==='春'){
    for(let i=0;i<92;i++){
      const r=rand()*PI*2,f=rand()*.56
      stroke(c,x+h*f*cos(r)+39,y+h*f*sin(r)*.47+34,1+rand()*3,1+rand(),i%3?'#ffd0d0ab':'#fff2dfbb',rand()*3)
    }
  }
}
