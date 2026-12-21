import {districtNames} from './lanes.mjs'
export const specimens={
 home:['庭前海棠','灯下飞蛾'],station:['车前草','老站徽'],alley:['石榴花','木门环'],market:['荠菜','民国秤砣'],
 square:['樟树叶','陶哨'],river:['白鹭','螺蛳'],pond:['蓝蜻蜓','萤火虫'],farm:['紫云英','田蛙'],orchard:['青梅','天牛'],
 woods:['竹节虫','夜鹰'],street:['燕尾蝶','老铜锁'],tea:['山茶花','青釉壶'],dye:['蓝草','绣花绷'],willow:['柳絮','旧船灯'],
 kiln:['石竹','灰釉瓦当'],terrace:['茶籽','蟋蟀'],ferry:['芦苇','夜鹭'],valley:['野百合','山鸮'],coast:['招潮蟹','海螺'],
 county:['爬山虎','铅字'],school:['银杏','铁铃'],island:['黑尾鸥','海星'],post:['山杜鹃','老邮戳']
}
export const fish=['麦穗鱼','鳑鲏','鲫鱼','鲤鱼','青鱼','鳜鱼','白条','黄颡鱼']
export const entries=[...Object.values(specimens).flat(),...fish]
export const look=s=>s.walk.room?'':specimens[s.walk.area]?.[Number(s.minute>=1080)]||''
export function recordFind(s,key){
 const t=s.town
 if(!key||!entries.includes(key)||t.finds.includes(key))return ''
 t.finds.push(key)
 const gift=t.finds.length%5===0
 if(gift)s.bag.明信片=(s.bag.明信片||0)+1
 return '新图鉴 · '+key+(gift?'　集满五种，收到明信片 ×1':'')
}
export function recordFish(s){
 return recordFind(s,fish[2*Math.floor((s.days%12)/3)+(s.minute>=900?1:0)])
}
export function walkPet(s,area){
 const t=s.town,p=t.pets
 if(!p?.follow||p.visited.includes(area))return ''
 p.visited.push(area);t.walks++
 p.bond=Math.min(100,p.bond+2)
 if(p.visited.length%3!==0)return ''
 const item=p.type==='cat'?'野花':'竹材'
 s.bag[item]=(s.bag[item]||0)+1
 return p.name+'在路边发现了'+item+'。'
}
export const tunes=[
 ['屋檐雨','1232121'],['麦浪','35321235'],['接晚班车','13543521'],
 ['灯市','234543132'],['旧渡口','542312153'],['山里回音','5135312315']
]
export function trail(s){
 const t=s.town
 const view=k=>t.finds.includes(k)?k:'···'
 return Object.entries(specimens).map(([id,pair])=>(s.journey.visited.includes(id)?districtNames[id]:'未到访')+'　'+pair.map(view).join(' ／ ')).join('\n')+'\n\n河中鱼类 · '+fish.map(view).join('、')
}
const directions=[[1,0],[0,1],[1,1],[1,-1]]
export function runLength(board,i,side){
 let best=1
 for(const [x,y] of directions){
  let count=1
  for(const k of [-1,1])for(let n=1;n<5;n++){
   const a=i%9+k*n*x,b=Math.floor(i/9)+k*n*y
   if(a<0||a>8||b<0||b>8||board[a+b*9]!==side)break
   count++
  }
  best=Math.max(count,best)
 }
 return best
}
export function replyMove(board){
 let top=-1,move=-1
 for(let i=0;i<81;i++)if(!board[i]){
  const a=runLength(board,i,2),b=runLength(board,i,1)
  const value=(a>=5?10000:b>=5?5000:a*a*17+b*b*16)-Math.abs(4-i%9)-Math.abs(4-Math.floor(i/9))
  if(value>top){top=value;move=i}
 }
 return move
}
