import {routes} from './business-data.mjs'
import {kitchenRows,fieldRows,lodgingRows,craftRows,floristRows} from './business-projects.mjs'

export const techniques={
  fry:'大火快炒',simmer:'小火慢煨',steam:'隔水清蒸',bake:'守火烘烤',cold:'轻拌调味',
  gate:'调渠水',sow:'点种',vine:'引蔓上架',shade:'搭遮阳棚',
  desk:'移桌',light:'留灯',linen:'铺床',tea:'沏茶',
  cut:'顺纹开料',weave:'交错编织',join:'拼接',print:'套印',stitch:'缝边',glaze:'上釉',
  wrap:'包花',arch:'搭花廊',press:'压花',pot:'插瓶',fold:'折叶'
}
const initial={
  food:[['fry','加一勺咸肉','咸肉',0],['simmer','添一盘豆腐','豆腐',7],['simmer','面上卧蛋','鸡蛋',3]],
  garden:[['gate','包好鲜菜','竹纸','叶菜'],['gate','湿布包藕','麻布','水生'],['gate','留菌种','木料','菌类']],
  inn:[['desk','给夜客留点心','糯米糕','lamp'],['desk','备足画纸','竹纸','window'],['desk','添一架凉席','苇编席','bed']],
  craft:[['cut','缠提把','棉线'],['cut','印上燕尾','蓝靛'],['cut','雕一块底座','木料']],
  flower:[['wrap','附一张明信片','明信片'],['arch','系布飘带','麻布']]
}
const original=(id,i,row)=>{
  const [task,extra,part,type]=initial[id][i]
  return {...row,task,extra,part,base:true,
    ...(id==='food'?{tile:type}:id==='garden'?{family:type}:id==='inn'?{layout:type}:{})}
}
const rows={
  food:kitchenRows.map(([label,task,needs,time,energy,pay,when,guest,brief,extra,part,tile])=>
    ({label,task,needs,time,energy,pay,when,guest,brief,extra,part,tile})),
  garden:fieldRows.map(([item,family,task,nights,cost,time,energy,pay,when,guest,brief,extra,part])=>
    ({label:'种'+item,item,family,task,nights,cost,time,energy,pay,when,guest,brief,extra,part})),
  inn:lodgingRows.map(([guest,layout,task,nights,cost,time,energy,pay,when,brief,extra,part])=>
    ({label:guest,task,layout,nights,cost,time,energy,pay,when,guest,brief,extra,part})),
  craft:craftRows.map(([label,task,needs,time,energy,pay,when,guest,brief,extra,part])=>
    ({label,task,needs,time,energy,pay,when,guest,brief,extra,part,give:{[label]:1}})),
  flower:floristRows.map(([label,task,needs,time,energy,pay,when,guest,brief,extra,part,keep])=>
    ({label,task,needs,time,energy,pay,when,guest,brief,extra,part,give:keep?{[keep]:1}:undefined,bloom:task==='arch'}))
}
// 每家 22 个项目。未开张也可预览，解锁看实际营业经验和口碑，允许在同一章深耕。
const thresholds=[
  [0,0],[0,0],[0,0],[1,0],[1,0],[2,0],[2,0],[3,0],[3,0],[4,0],[4,0],[5,0],
  [6,0],[6,30],[7,0],[8,34],[9,0],[10,38],[11,0],[12,44],[13,0],[15,50]
]
const books=Object.fromEntries(Object.keys(routes).map(id=>{
  const fixed=routes[id].rows.map((row,i)=>original(id,i,row))
  return [id,[...fixed,...rows[id]].map((row,index)=>{
    const [orders,fame]=thresholds[index]
    return {...row,index,orders,fame,line:row.line||row.brief||''}
  })]
}))
export const catalog=id=>books[id]
export function mealTile(label){return books.food.find(r=>r.label===label)?.tile??0}
export const baseCount=id=>routes[id].rows.length
export function lockFor(shop,row){
  if(!row)return '没有这款样品。'
  if(row.base)return ''
  if(!shop)return '正式开张后可以学习。'
  if(shop.count<row.orders)return '再做 '+(row.orders-shop.count)+' 单'
  const score=shop.trade?.score??Math.min(100,20+shop.count*2)
  if(score<row.fame)return '口碑达到 '+row.fame
  return ''
}
