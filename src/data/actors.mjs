import {rows} from './tables.mjs'

const actors=new Map(rows('actor').map(row=>[row.key,row]))
export function actor(key){
  const row=actors.get(key)
  if(!row)throw new Error('缺少人物配置 '+key)
  return row
}
export const actorName=key=>actor(key).name
