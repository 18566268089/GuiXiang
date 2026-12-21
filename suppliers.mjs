import {goods} from './business-data.mjs'
// 约定锁定今日的进货价，明早开始分批送来。通过个人作息寻人，不在产业页远程签约。
export const suppliers={
 song:['时蔬','我早上下田，给你单留一筐。菜刚拔出来时，根上还得带点土。'],
 he:['鲜鱼','有水就有鱼。要是漫了桥，我把鱼养在篓里，水退了给你送来。'],
 li:['野花','每天早上挑两枝最精神的留给你。花脚我替你裹好湿棉。'],
 mu:['竹材','一起去坡上选竹。挑好的我晾在廊下，送过去时剖成对半。'],
 tao:['茶叶','头一泡给客人，碎末用来煮蛋。你那间屋子能香到第二天。']
}
const terms=(s,id)=>{
 const r=s.social.byId[id],item=suppliers[id][0]
 const qty=r.bond>=35?3:2
 const dayPrice=Math.round(goods[item].price*(s.town?.prices?.[item]||100)/100)
 const cost=Math.ceil(dayPrice*qty*3*(r.bond>=35?.85:.93))
 return {qty,cost,item}
}
export function orderStatus(s,id){
 const current=s.town?.supply?.[id]
 if(current)return '还剩 '+current.left+' 批 · 每批 '+suppliers[id][0]+' ×'+current.qty
 const {qty,item,cost}=terms(s,id)
 return item+' ×'+qty+' / 天 · 连送三批共 '+cost+' 元'
}
export function supplierPage(s,id){
 const t=s.town,r=s.social.byId[id],{qty,cost,item}=terms(s,id)
 const active=t.supply?.[id]
 return {title:'约好明天的货',person:id,encounter:{kind:'supply',id},sub:r.name,text:'“'+suppliers[id][1]+'”\n\n'+orderStatus(s,id)+'。'+(active?'下批送到时会在镇报留言。':'提前按今天的行价结算，明早起送。好感达到 35 时，改送大份并进一步优惠。'),
  items:active?[]:[{label:'握手订下三批',icon:'work',desc:item+' 共 '+qty*3+' 份',time:20,cost,
   get disabled(){return t.supply?.[id]?'约好的这批还没送完。':r.bond<5?'先聊一聊，好感达到 5 即可约货。':''},
   run(){t.supply??={};t.supply[id]={qty,left:3};return r.name+'写下明早的约定。以后到「产业」能查到余下几批。'}}],
  refresh:()=>supplierPage(s,id)}
}
export function supplyMorning(s){
 const lines=[]
 for(const [id,o] of Object.entries(s.town.supply||{})){
  const r=s.social.byId[id],item=suppliers[id][0]
  if(id==='he'&&s.town.river===3&&!s.town.works.levee){lines.push(r.name+'来信，今天桥上漫水，鲜鱼顺延一日。');continue}
  s.bag[item]=(s.bag[item]||0)+o.qty
  if(!--o.left){delete s.town.supply[id];r.bond=Math.min(100,r.bond+2)}
  lines.push(r.name+'送来'+item+' ×'+o.qty+'。'+(o.left?'还有 '+o.left+' 批。':'这次约定已送完，好感 +2。'))
 }
 return lines
}
export const validSupplies=t=>!t||t.supply===undefined||!!t.supply&&typeof t.supply==='object'&&!Array.isArray(t.supply)&&
 Object.entries(t.supply).every(([k,v])=>Object.hasOwn(suppliers,k)&&v&&[2,3].includes(v.qty)&&[1,2,3].includes(v.left))
