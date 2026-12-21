// 切配在 720 × 480 案板坐标中计算。所有阈值仅用于这一版试玩。
export const knifeModel={diameter:150, minArea:68, minStroke:14, maxPieces:120, maxHistory:36}
export function hull(pts){
  const sorted=pts.slice().sort((a,b)=>a.x-b.x||a.y-b.y)
  function side(points){
    const list=[]
    for(const p of points){
      while(list.length>1){
        const a=list.at(-2),b=list.at(-1)
        if((b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x)>.001)break
        list.pop()
      }
      list.push(p)
    }
    list.pop()
    return list
  }
  return side(sorted).concat(side(sorted.reverse()))
}
function measure(poly){
  let twice=0,x=0,y=0
  for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length],cross=a.x*b.y-a.y*b.x
    twice+=cross;x+=(a.x+b.x)*cross;y+=(a.y+b.y)*cross
  }
  return {area:Math.abs(twice)/2,x:x/(3*twice),y:y/(3*twice)}
}
function fittedBox(poly){
  // 对每条边试算包围矩形，取面积最小的一个，斜着切的细条也有自己的长短边。
  let best=Infinity,long=0,short=0,across=0
  for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)
    if(d<.01)continue
    const u=dx/d,v=dy/d
    let l=Infinity,r=-Infinity,top=Infinity,bottom=-Infinity
    for(const p of poly){
      const x=p.x*u+p.y*v,y=-p.x*v+p.y*u
      l=Math.min(l,x);r=Math.max(r,x);top=Math.min(top,y);bottom=Math.max(bottom,y)
    }
    const w=r-l,h=bottom-top
    if(w*h<best){
      best=w*h;long=Math.max(w,h);short=Math.min(w,h)
      across=Math.abs(w>h?v:u)
    }
  }
  return {long,short,across}
}
function classify(poly,area){
  const {long:L,short:S,across}=fittedBox(poly), d=knifeModel.diameter
  const breadth=area/L
  if(L<=.56*d&&L<=S*2.1)return 'dice'
  // 横截面两侧仍保持原有粗细的是片。顺着长轴切出的细条，或再分开的窄条，是丝。
  if(across>=.67&&L>=d*.61&&S<=d*.61&&S<=L*.76&&breadth<=.56*d)return 'slice'
  if(L>=.39*d&&L>=S*2.65&&S<=d*.405&&breadth<=d*.345)return 'strip'
  return 'chunk'
}
export function piece(poly,split=true){
  const {x,y,area}=measure(poly)
  const cut=split?classify(poly,area):''
  const shift=split?.055:0
  return {poly,area,cut,dx:(x-365)*shift,dy:(y-234)*shift}
}
export function summarize(parts){
  const amounts={},total=parts.reduce((a,b)=>a+b.area,0)
  for(const p of parts)amounts[p.cut]=(amounts[p.cut]||0)+p.area
  const portions=Object.entries(amounts).sort((a,b)=>b[1]-a[1]).map(([key,area])=>({key,share:area/total}))
  const cut=portions[0].share>.500001?portions[0].key:'mixed'
  return {cut,portions}
}
function splitPiece(p,start,u,v,len,touch){
  const poly=p.poly,sx=start.x-p.dx,sy=start.y-p.dy
  const dist=q=>(q.y-sy)*u-(q.x-sx)*v
  let lo=Infinity,hi=-Infinity
  function intersect(q){
    const t=(q.x-sx)*u+(q.y-sy)*v
    lo=Math.min(lo,t);hi=Math.max(hi,t)
  }
  const pos=[],neg=[]
  for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length]
    const sa=dist(a),sb=dist(b),eps=.0001
    if(sa>=-eps)pos.push(a)
    if(sa<=eps)neg.push(a)
    if(Math.abs(sa)<=eps)intersect(a)
    if((sa>eps&&sb<-eps)||(sa<-eps&&sb>eps)){
      const t=sa/(sa-sb)
      const q={x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t}
      pos.push(q);neg.push(q);intersect(q)
    }
  }
  if(pos.length<3||neg.length<3||hi-lo<5)return null
  const allowance=Math.min(touch?34:23,(hi-lo)*.22)
  if(lo< -allowance||hi>len+allowance)return null
  // 只有刀路触及两边才切开。小碎屑不单独生成，保留原来的食材。
  const minimum=Math.min(measure(pos).area,measure(neg).area)
  if(minimum<knifeModel.minArea)return null
  return {pos,neg,lo,hi}
}
export function planStroke(parts,first,last,touch=false){
  const len=Math.hypot(last.x-first.x,last.y-first.y)
  if(len<knifeModel.minStroke)return null
  const u=(last.x-first.x)/len,v=(last.y-first.y)/len
  const hits=[]
  for(const p of parts){
    const split=splitPiece(p,first,u,v,len,touch)
    if(split)hits.push({p,...split})
  }
  return {hits,u,v,len,first,last}
}
