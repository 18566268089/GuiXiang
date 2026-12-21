import {rows,get} from './tables.mjs'

export const [castTiming]=rows('castTiming')

// 先按人物和动作索引，再按表中的顺序取帧。图集裁切坐标仍由制图工具生成。
const groups=new Map()
for(const row of [...rows('castPose')].sort((a,b)=>a.order-b.order)){
  const actor=row.actorId===null?'scene':get('actor',row.actorId).key
  if(!groups.has(actor))groups.set(actor,new Map())
  const motions=groups.get(actor)
  if(!motions.has(row.key))motions.set(row.key,[])
  const pose=Object.freeze([get('castSheet',row.sheetId).key,row.frame,row.anchor,row.height])
  const limit=row.seconds??row.until
  motions.get(row.key).push(limit===null?pose:Object.freeze([limit,...pose]))
}
for(const motions of groups.values())for(const frames of motions.values())Object.freeze(frames)

export function motion(key,actor='scene'){
  const poses=groups.get(actor)?.get(key)
  if(!poses)throw new Error('缺少动作序列 '+actor+'/'+key)
  return poses
}
export const playerMotion=key=>motion(key,'player')
