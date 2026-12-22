import {catalog,COLS,ROWS} from '../../data/fitout.mjs'
import {footprint} from './fitout-layout.mjs'

export const door={x:9,y:ROWS-1}
const dirs=[[0,1],[-1,0],[0,-1],[1,0]]

// 沿物件真实占地取外侧一圈格子，不把对角算作相邻。
function side(o,[dx,dy]){
  const {w,h}=footprint(o)
  const x=o.x+(dx>0?w:dx),y=o.y+(dy>0?h:dy)
  return Array.from({length:dx?h:w},(_,i)=>({x:x+(dx?0:i),y:y+(dy?0:i)}))
}
const around=o=>dirs.flatMap(dir=>side(o,dir))
function center(o){
  const {w,h}=footprint(o)
  return {x:o.x+(w-1)/2,y:o.y+(h-1)/2}
}
const distance=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2

function floor(items){
  const solid=Array.from({length:ROWS},()=>Array(COLS).fill(null))
  for(const o of items){
    if(catalog[o.type].layer)continue
    const {w,h}=footprint(o)
    for(let y=o.y;y<o.y+h;y++)for(let x=o.x;x<o.x+w;x++){
      if(solid[y]?.[x]===null)solid[y][x]=o
    }
  }
  // walkRoute 只有两侧都空时才能斜走，因此四方向遍历即可求出相同的可达范围。
  // 只接受实际连通的目标格，不把走到附近的结果当成可用位置。
  const steps=Array.from({length:ROWS},()=>Array(COLS).fill(Infinity))
  const queue=[]
  function visit(x,y,n){
    if(solid[y]?.[x]!==null||steps[y][x]!==Infinity)return
    steps[y][x]=n
    queue.push({x,y})
  }
  visit(door.x,door.y,0)
  for(let i=0;i<queue.length;i++){
    const {x,y}=queue[i]
    for(const [dx,dy] of dirs)visit(x+dx,y+dy,steps[y][x]+1)
  }
  function usable(points,focus){
    return points.filter(p=>Number.isFinite(steps[p.y]?.[p.x])).sort((a,b)=>
      distance(a,focus)-distance(b,focus)||steps[a.y][a.x]-steps[b.y][b.x])[0]
  }
  return {solid,usable}
}

// 从每把椅子的边缘向外看，最近一格可直接是餐桌，也可隔一个空格。
function match(chair,{solid,usable}){
  const candidates=new Map()
  let blocked=false,wrongWay=false
  for(const [rot,dir] of dirs.entries()){
    const [dx,dy]=dir
    for(const {x,y} of side(chair,dir)){
      const first=solid[y]?.[x]
      const table=first?.type==='table'?first:solid[y+dy]?.[x+dx]
      if(table?.type!=='table')continue
      if(first&&first!==table){blocked=true;continue}
      if(!chair.v&&rot!==(chair.rot??0)){wrongWay=true;continue}
      candidates.set(table,first?0:1)
    }
  }
  if(!candidates.size){
    if(wrongWay)return {rank:2,id:chair.id,text:'把木椅转向餐桌'}
    if(blocked)return {rank:1,id:chair.id,text:'桌椅之间有阻挡'}
    return {rank:0,id:chair.id,text:'座椅靠近桌边，最多隔一格'}
  }
  const entry=usable(around(chair),door)
  if(!entry)return {rank:3,id:chair.id,text:'顾客走不到座椅旁'}
  const pos=center(chair)
  const sorted=[...candidates.keys()].sort((a,b)=>candidates.get(a)-candidates.get(b)||
    distance(center(a),pos)-distance(center(b),pos)||a.id-b.id)
  for(const table of sorted){
    const serve=usable(around(table),pos)
    if(serve)return {chair,table,entry,serve}
  }
  return {rank:3,id:sorted[0].id,text:'上菜走不到桌边'}
}

export function inspect(items){
  const room=floor(items),seats=[],checks=[],stations={}
  const methods=new Set()
  let firstTool
  for(const o of items){
    const {work,method}=catalog[o.type]
    if(!work)continue
    if(method)firstTool??=o
    const spot=room.usable(side(o,dirs[o.rot??0]),center(o))
    if(!spot)continue
    stations[o.id]=spot
    if(method)methods.add(method)
  }
  if(!methods.size){
    if(firstTool)checks.push({id:firstTool.id,text:catalog[firstTool.type].name+'正面不通'})
    else checks.push({id:0,text:'缺少厨具'})
  }
  const chairs=items.filter(o=>o.type==='chair')
  const hasTable=items.some(o=>o.type==='table')
  if(!hasTable)checks.push({id:0,text:'缺少餐桌'})
  if(!chairs.length)checks.push({id:0,text:'缺少座椅'})
  if(hasTable&&chairs.length){
    let issue
    for(const chair of chairs){
      const result=match(chair,room)
      if(result.table)seats.push(result)
      else if(!issue||result.rank>issue.rank)issue=result
    }
    // 只要有一组可用桌椅即可，其余问题不拦开店。
    if(!seats.length)checks.push({id:issue.id,text:issue.text})
  }
  return {seats,checks,stations,methods:[...methods]}
}
