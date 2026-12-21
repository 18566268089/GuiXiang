import {byKey,rows} from './tables.mjs'

export const [careerRule]=rows('careerRule')
export const careerDishes=rows('careerDish')
export const ct=(key,vars={})=>byKey('careerText',key).text.replace(/\{(\w+)\}/g,(_,name)=>vars[name])
