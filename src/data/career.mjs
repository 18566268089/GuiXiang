import {byKey,rows} from './tables.mjs'

export const [careerRule]=rows('careerRule')
export const careerDishes=rows('careerDish')
// 四道手艺菜沿用现有操作，主材和调料键与采购表、自由烹饪共用。
const pairs={
  xuDish:['radish','flour','salt'],
  chenDish:['greens','noodles','soy'],
  bookDish:['pumpkin','flour','sugar'],
  homeDish:['radish','rice','soy']
}
export const regularDishes=Object.fromEntries(careerDishes.map(d=>{
  const [main1,main2,seasoning]=pairs[d.key]
  return [d.key,{...d,main1,main2,seasoning,kind:d.key==='xuDish'?'cake':'rice'}]
}))
export const ct=(key,vars={})=>byKey('careerText',key).text.replace(/\{(\w+)\}/g,(_,name)=>vars[name])
