import {households,facilities,extensions} from './travel-data.mjs'

// 室内 800×544，入口和住户的落脚区留白。每户保留书桌和屋主回信，交换实物在桌前办理。
export const additions=[[90,304,5,'attic','阁楼'],[517,206,5,'studio','书房'],[719,314,5,'greenhouse','温室']]
export const tools={
 reading:'借阅台',boathouse:'修网架',nursery:'温床',depot:'票夹',kitchenhall:'大蒸笼',
 pottery:'拉坯台',glaze:'试釉柜',teaWorks:'焙茶锅',observatory:'观测台',sail:'灯室值班簿',dockyard:'修船案',
 cinema:'放映机',press:'字模台',theatre:'鼓架',bakery:'烤炉',attic:'旧行李箱',studio:'拓印台',greenhouse:'育苗盘'
}
export const study='看访客簿'
export const workPlace=(k,x,y,i)=>[x,y,i,'visit',households[k]?.object||tools[k]]
const diary=(x,y)=>[x,y,3,'visit',study]
const seat=(x,y)=>[x,y,8,'bench','歇一会儿']
export function indoorSeats(){
 const plans={}
 for(const [k,r] of Object.entries(households)){
  const a=r.index%4,b=Math.floor(r.index/4),left=b%2===0
  const x=left?138:647,u=left?657:141
  const desk=[1,4,1,6][a],extra=[7,11,7,6,3,8,9,7][b]
  const room=[workPlace(k,x,219+(b%3)*11,desk),diary(u,208+a*6)]
  // 中间过道和住户位置 (400,296) 不放阻挡物。
  room.push([409+(b-3)*13,202,[0,6,2,0][a]], [x+(left?15:-15)*a,398+(b*9)%29,extra])
  room.push(a===1?[u,397,7]:[u+(left?-49:49),397,4])
  if(a===2)room.push([u,464,5])
  plans[k]=room
 }
 for(const [k,[,,,theme]] of Object.entries(facilities)){
  const flipped=['reading','observatory','depot','pottery','sail','bakery','cinema'].includes(k)
  const x=flipped?641:158,u=flipped?156:655
  const work=[2,1,4,11,1,6][theme]
  const room=[workPlace(k,x,225,work),diary(u,223),seat(u,405)]
  if(k==='cinema'||k==='theatre')room.push([338,206,8],[x,399,8],[466,213,5])
  else if(k==='nursery')room.push([333,223,11],[448,223,7],[517,414,11],[135,406,7])
  else if(k==='pottery'||k==='kitchenhall'||k==='teaWorks'||k==='bakery')room.push([406,217,2],[x,389,4],[x,453,5])
  else room.push([414,204,[6,3,7,11,9,1][theme]],[x,403,theme===5?9:7])
  plans[k]=room
 }
 plans.attic=[workPlace('attic',203,336,6),[108,214,3],[410,219,0],[688,393,7],[641,211,1,'journal','翻开日记']]
 plans.studio=[workPlace('studio',380,219,1),[157,221,3],[643,222,3],[186,384,4],[658,393,7],[277,381,5]]
 plans.greenhouse=[workPlace('greenhouse',252,313,11),[112,206,7],[428,213,11],[588,328,7],[178,422,11],[690,409,11],[646,209,1,'seeds','种子袋']]
 return plans
}
export const roomView=k=>{
 if(k in extensions)return {greenhouse:4,studio:7,attic:5}[k]
 if(households[k]){
  const {area,index}=households[k]
  if(['island','coast'].includes(area))return 6
  return [0,5,7,0,2,3,3,4,5,1,4,7,3,2,0,1,0,2,7,0,2,6,7,5,3,5,2,0,1,1,7,6][index]
 }
 return [1,7,5,4,6,5][facilities[k]?.[3]]??0
}
