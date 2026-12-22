import {rows} from './tables.mjs'
import {methods} from './free-cook.mjs'

// 物件以占地左上格为原点。转向只影响占地和操作面，画面可以高过占地。
export const COLS=26,ROWS=14,CW=58,CH=40,X=140,Y=248
export const door=Object.freeze({x:COLS/2-1,y:ROWS-1})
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
  ['pantry',3,0],['prep',7,0],['rice',10,0],['counter',19,0],
  ['plant',24,3],['plant',0,12,1],
  ['table',3,7],['chair',1,8,0,3],['chair',7,8,0,1],
  ['table',19,7],['chair',17,8,0,3],['chair',23,8,0,1],
  ['decor',19,7],['decor',3,7],['plant',6,1,4],['plant',24,13,5]
].map(([type,x,y,v=0,rot=0],i)=>({id:i+1,type,x,y,v,rot}))
