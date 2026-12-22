import {rows} from './tables.mjs'
import {methods} from './free-cook.mjs'

// 物件以占地左上格为原点。转向只影响占地和操作面，画面可以高过占地。
export const COLS=20,ROWS=11,CW=58,CH=40,X=140,Y=248
export const walls=['桃花窗','竹帘窗','蓝布帘','麦穗窗']
export const floors=['浅樱木','暖栗木','深桃木','浅榉木']
const furniture={
  table:{w:4,h:3,surface:true,variants:['方桌','圆桌']},
  chair:{w:2,h:2,turns:[4,1,2],sizes:{2:{w:2,h:1}},variants:['木椅','圆凳','长凳']},
  plant:{w:2,h:1,turns:[1,2,1,1,1,1],sizes:{4:{w:1,h:1}},variants:['绿萝','花箱','盆景','花缸','菜篮','水缸']},
  decor:{w:1,h:1,layer:'top',variants:['调味架','插花','小盆景','点心盒']},
  rug:{w:8,h:6,turns:[1,2,2,1],layer:'rug',variants:['桃花圆毯','竹青花毯','草编席','红边圆毯']}
}
export const catalog=Object.freeze(Object.fromEntries(rows('shopFurniture').map(({key,label,price})=>{
  const shape=furniture[key]??{w:key==='fry'?2:3,h:2,turns:4,work:true}
  const item={name:label,price,...shape}
  if(methods.includes(key))item.method=key
  return [key,Object.freeze(item)]
})))

// 这批家什随盘铺一同交付。旧档没有布置记录时也按同一清单起步。
export const opening=()=>[
  ['pantry',0,0],['prep',4,0],['rice',7,0],['counter',16,0],
  ['plant',18,3],['plant',0,9,1],
  ['table',2,5],['chair',0,6,0,3],['chair',6,6,0,1],
  ['table',14,5],['chair',12,6,0,3],['chair',18,6,0,1],
  ['decor',14,5],['decor',2,5],['plant',3,1,4],['plant',18,10,5]
].map(([type,x,y,v=0,rot=0],i)=>({id:i+1,type,x,y,v,rot}))
