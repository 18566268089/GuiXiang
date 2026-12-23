import {paint} from './paint.mjs'
import {hull} from '../../systems/cooking/cut.mjs'

export function drawing(c,img){
  function at(x,y,a,draw){
    c.save();c.translate(x,y);c.rotate(a);draw();c.restore()
  }
  function oval(x,y,w,h,color,a=0,edge=null,l=1){
    c.beginPath();c.ellipse(x,y,w,h,a,0,2*Math.PI);c.fillStyle=color;c.fill()
    if(edge){c.strokeStyle=edge;c.lineWidth=l;c.stroke()}
  }
  function shape(path,fill,stroke,w=1){
    const p=new Path2D(path)
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke(p)}
  }
  function grad(x,y,x2,y2,...colors){
    const g=c.createLinearGradient(x,y,x2,y2)
    colors.forEach((stop,i)=>g.addColorStop(i/(colors.length-1),stop));return g
  }
  function sprite(name,x,y,w,h){
    if(img[name]?.width)c.drawImage(img[name],x-w/2,y-h/2,w,h)
  }
  function sketch(cut,id){
    const [,b,h,s]=palette[id]
    const edge=palette[id][0],block=(x,y)=>`<g transform="translate(${x},${y})"><path d="M0 5 9 0 18 5 18 15 9 20 0 15Z" fill="${b}" stroke="${edge}" stroke-width="1.2"/><path d="m0 5 9 4 9-4-9-5Z" fill="${s}"/><path d="m0 5 9 4v11l-9-5Z" fill="${edge}" opacity=".42"/><path d="m2 5 7-3 5 2" fill="none" stroke="${h}" stroke-width="1.4"/></g>`
    let part=cut==='strip'?[0,1,2,3].map((n)=>`<rect x="7" y="${6+n*7}" width="38" height="5.7" rx="2" fill="${s}" stroke="${edge}" stroke-width="1.1" transform="rotate(${-20+n*3} 26 20)"/>`).join(''):
      cut==='slice'?[0,1,2].map(n=>`<g transform="translate(${14+n*12} ${18+n*3}) rotate(24)"><ellipse cy="3" rx="10" ry="13" fill="${b}" stroke="${edge}"/><ellipse rx="10" ry="13" fill="${s}" stroke="${edge}"/><ellipse rx="6" ry="8" fill="${h}" opacity=".8"/></g>`).join(''):
      cut==='chunk'?`<g transform="scale(1.32)">${block(2,9)+block(20,4)}</g>`:block(14,2)+block(29,14)+block(6,17)
    return `<svg viewBox="0 0 54 42" aria-hidden="true">${part}</svg>`
  }
  // 新菜的色板依次是轮廓、底色、高光和刀口的颜色。
  const newPalette={
    greens:['#416132','#82994c','#e2ecad','#bbd66f'],
    tomato:['#a62d1d','#ed3927','#ffd074','#ff7544'],
    chicken:['#ab5b45','#ee9478','#fff0ce','#ffbcaa'],
    tofu:['#9f7749','#f0d5a0','#fffced','#fff5d4'],
    pumpkin:['#9f531b','#f49218','#ffe79d','#ffbc36'],
    potato:['#925024','#dd9f50','#ffe2a1','#ffda81'],
    mushroom:['#5b2c19','#975027','#ffe09d','#e2bc80']
  }
  const palette={...newPalette,carrot:['#b43a0a','#ed6c11','#ffbd45','#ff9833'],radish:['#b3ac88','#f5edce','#fffff4','#fff9dd'],ham:['#9e3b32','#e86861','#ffb498','#fc9081'],apple:['#a33520','#d63c24','#ffbb64','#ffe3a0']}
  function smallGarnish(id,cut){
    const [edge,mid,hi,core]=newPalette[id]
    const w=cut==='strip'?18:cut==='dice'?7:12,h=cut==='strip'?3:cut==='dice'?7:9
    if(id==='greens'&&(!cut||cut==='chunk')){
      shape('M-17 1Q-6 -14 9 -8Q22 -4 15 5Q3 15 -17 1Z',mid,edge,1.5)
      shape('M-18 1Q-7 -1 8 0',null,core,3)
    }else if(cut==='slice'){
      oval(0,2,16,12,mid,0,edge,1.5);oval(0,0,16,11,core,0,hi,1.6)
    }else{
      c.fillStyle=mid;c.strokeStyle=edge;c.lineWidth=1.5;c.beginPath()
      c.roundRect(-w,-h,w*2,h*2,Math.min(w,h)*.32);c.fill();c.stroke()
      shape('M'+(2-w)+' '+(2-h)+'h'+(w*1.44),null,hi,1.8)
    }
  }
  // 主视图仍使用 720 × 480 的逻辑坐标。标定的是图格的宽高，留白不计入可切面积。
  const extent={tomato:[306,268],greens:[370,370],radish:[475,387],carrot:[450,413],ham:[442,323],
    apple:[362,310],chicken:[419,304],tofu:[466,305],pumpkin:[458,363],potato:[438,310],mushroom:[332,292]}
  function whole(id,ctx=c){
    const [w,h]=extent[id]
    paint(ctx,id==='tomato'?'half':id==='greens'?id:'cut-'+id,365,id==='tomato'?229:id==='radish'?220:234,w,h)
  }
  function outline(id){
    // 只在首次拿起这份食材时扫描一次。相同画面用于每一刀的裁切。
    const temp=document.createElement('canvas')
    temp.width=720;temp.height=480
    const ctx=temp.getContext('2d')
    whole(id,ctx)
    const pixels=ctx.getImageData(0,0,720,480).data
    const points=[]
    for(let y=0;y<480;y+=2){
      let first=-1,last=-1
      for(let x=0;x<720;x++)if(pixels[(y*720+x)*4+3]>120){
        if(first<0)first=x
        last=x
      }
      if(first>=0)points.push({x:first,y},{x:last,y})
    }
    return hull(points)
  }
  return {c,at,oval,shape,grad,sprite,sketch,newPalette,palette,smallGarnish,outline,whole}
}
