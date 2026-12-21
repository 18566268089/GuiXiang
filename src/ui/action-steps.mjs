import {get,rows} from '../data/tables.mjs'
const rule=get('repairRule',1)
const steps=[...rows('gather')].sort((a,b)=>a.order-b.order).map(row=>get('repairStep',row.stepId).key)
export const jobs={repair:{place:rule.place,steps,result:[rule.result,rule.detail]}}
export const directions=Object.fromEntries(rows('repairStep').map(row=>[row.key,row]))
