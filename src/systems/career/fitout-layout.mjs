import {catalog,COLS,ROWS} from '../../data/fitout.mjs'

// rot 从面向玩家开始顺时针计数。没有方向的物件只有默认朝向。
export function turns(item){
  const n=catalog[item.type].turns
  return Array.isArray(n)?n[item.v??0]:n??1
}

export function footprint(item){
  const d=catalog[item.type]
  const {w,h}=d.sizes?.[item.v??0]??d
  return item.rot===1||item.rot===3?{w:h,h:w}:{w,h}
}

// 仅给连续旋转的预览保留原中心。边界裁正和半格取整不累积到下一转，
// 一旦拖动或换样就改用新中心。临时中心不进入布局、撤销或存档。
const pivots=new WeakMap()
export function turned(item){
  const n=turns(item)
  if(n===1)return {...item}
  const next={...item,rot:((item.rot??0)+1)%n}
  const before=footprint(item),after=footprint(next)
  const last=pivots.get(item)
  const keep=last&&last.x===item.x&&last.y===item.y&&last.v===item.v
  const cx=keep?last.cx:item.x+before.w/2,cy=keep?last.cy:item.y+before.h/2
  // 半格时正面与侧面反向取整，分次确认后再转也不会持续向左上偏移。
  const snap=next.rot%2?Math.floor:Math.ceil
  next.x=Math.max(0,Math.min(COLS-after.w,snap(cx-after.w/2)))
  next.y=Math.max(0,Math.min(ROWS-after.h,snap(cy-after.h/2)))
  pivots.set(next,{x:next.x,y:next.y,v:next.v,cx,cy})
  return next
}

function covers(table,p){
  const {x,y}=table,{w,h}=footprint(table)
  return p.x>=x&&p.x<x+w&&p.y>=y&&p.y<y+h
}

// 任意桌面格都能落下摆件。只在放好时统一记录到桌子的左上格。
export function support(items,item){
  return items.find(o=>catalog[o.type].surface&&covers(o,item))
}

const isTop=o=>catalog[o.type].layer==='top'
const same=(a,b)=>a.id!==undefined&&a.id===b.id

export function problem(items,item,cols=COLS,rows=ROWS){
  const {type,x,y,v=0,rot=0}=item
  if(typeof type!=='string'||!Object.hasOwn(catalog,type))return '没有这种物件'
  const {variants,layer}=catalog[type]
  if(!Number.isInteger(v)||v<0||v>=(variants?.length??1))return '没有这种样式'
  if(!Number.isInteger(rot)||rot<0||rot>=turns(item))return '没有这个朝向'
  const {w,h}=footprint(item)
  if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x+w>cols||y+h>rows)return '超出房间'
  if(layer==='top'){
    const table=support(items,item)
    if(!table)return '请放在桌上'
    const other=items.find(o=>!same(item,o)&&isTop(o)&&covers(table,o))
    return other?'桌上已有'+catalog[other.type].name:''
  }
  if(!layer&&y+h===rows&&x<=cols/2&&x+w>cols/2-1)return '请留出门口'
  for(const other of items){
    if(same(item,other))continue
    if(catalog[other.type].layer!==layer)continue
    const size=footprint(other)
    if(x<other.x+size.w&&x+w>other.x&&y<other.y+size.h&&y+h>other.y){
      return '这里已有'+catalog[other.type].name
    }
  }
  return ''
}

// 依原坐标找桌上的摆件。拖动中的预览坐标不能用来判断旧的归属。
function companion(items,item){
  const old=items.find(o=>same(item,o))
  if(old&&catalog[old.type].surface)return items.find(o=>isTop(o)&&covers(old,o))
}

export function placed(items,item){
  if(problem(items,item))return [...items]
  const table=isTop(item)&&support(items,item)
  const next=table?{...item,x:table.x,y:table.y}:{...item}
  const top=companion(items,item)
  if(!items.some(o=>same(o,item)))return [...items,next]
  return items.map(o=>{
    if(same(o,item))return next
    if(o===top)return {...o,x:item.x,y:item.y}
    return o
  })
}

export function removed(items,item){
  const top=companion(items,item)
  return items.filter(o=>!same(o,item)&&o!==top)
}

export function validLayout(items,cols=COLS,rows=ROWS){
  if(!Array.isArray(items)||items.length>cols*rows*3)return false
  // 先验证记录，再用完整布局核对桌面支撑，不要求桌子排在摆件之前。
  const ids=new Set()
  for(const item of items){
    if(!Number.isSafeInteger(item?.id)||item.id<1||item.id===Number.MAX_SAFE_INTEGER||ids.has(item.id))return false
    if(typeof item.type!=='string'||!Object.hasOwn(catalog,item.type)||!Number.isInteger(item.v))return false
    if(!Number.isInteger(item.x)||!Number.isInteger(item.y))return false
    ids.add(item.id)
  }
  return items.every(item=>!problem(items,item,cols,rows))
}

const distance2=(p,x,y)=>(p.x-x)**2+(p.y-y)**2
function nearest(point,accept){
  let best=null,d=Infinity
  for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){
    const next=distance2(point,x,y)
    if(next<d&&accept(x,y)){
      best={x,y}
      d=next
    }
  }
  return best
}

export function findSpace(items,item,x,y){
  return nearest({x,y},(x,y)=>!problem(items,{...item,x,y}))
}

export function walkable(items){
  const solid=new Uint8Array(COLS*ROWS)
  for(const item of items){
    if(catalog[item.type].layer)continue
    const {x,y}=item,{w,h}=footprint(item)
    for(let row=y;row<y+h;row++)solid.fill(1,row*COLS+x,row*COLS+x+w)
  }
  return (x,y)=>Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&x<COLS&&y>=0&&y<ROWS&&!solid[y*COLS+x]
}

export function nearestGround(items,point){
  return nearest(point,walkable(items))
}

const steps=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]

// 按步数广度优先，点在家具或隔断后方时，走到能到达的最近一格。
export function walkRoute(items,from,to){
  const open=walkable(items)
  if(!open(from.x,from.y))return []
  const queue=[{x:from.x,y:from.y,parent:null}]
  const seen=new Uint8Array(COLS*ROWS)
  seen[from.y*COLS+from.x]=1
  let best=queue[0],d=Infinity
  for(let i=0;i<queue.length;i++){
    const p=queue[i],dist=distance2(to,p.x,p.y)
    if(dist<d){best=p;d=dist}
    if(d===0)break
    for(const [dx,dy] of steps){
      const x=p.x+dx,y=p.y+dy,key=y*COLS+x
      if(!open(x,y)||seen[key])continue
      if(dx&&dy&&(!open(x,p.y)||!open(p.x,y)))continue
      seen[key]=1
      queue.push({x,y,parent:p})
    }
  }
  const route=[]
  for(let p=best;p.parent;p=p.parent)route.push({x:p.x,y:p.y})
  return route.reverse()
}
