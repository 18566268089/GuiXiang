import {byKey,get,related,rows} from './tables.mjs'
import {actor} from './actors.mjs'
import {phrase} from './travel.mjs'

const [rule]=rows('propRule')
export const propRule=Object.freeze({...rule,closeLabel:phrase(rule.closeLabel)})
export const propCaptions=Object.freeze(Object.fromEntries(rows('propCaption').filter(row=>row.sceneId!==null).map(row=>[
  row.key,phrase(row.text,{player:actor('player').fullName})
])))
export const propLabel=(key,values)=>phrase(byKey('propCaption',key).text,values)

const sorted=(table,key,id)=>[...related(table,key,id)].sort((a,b)=>a.rank-b.rank)
function target(row){
  const face=row.actorId===null?undefined:get('actor',row.actorId).name
  const {key:id,x,y,w,h,dx,dy,effect}=row
  return Object.freeze({id,x,y,w,h,dx,dy,effect,face,
    label:phrase(row.label,{actor:face}),retry:phrase(row.retry)})
}

function scene(row){
  const steps=sorted('propStep','sceneId',row.id)
  const lines=steps.map(step=>{
    const args={step:step.rank,total:steps.length}
    return Object.freeze({
      hint:phrase(step.hint),label:phrase(step.label),progress:phrase(row.progress,args),
      variant:step.variant,altHint:phrase(step.altHint),altProgress:phrase(step.altProgress,args),
      delayMs:step.delayMs,reminder:phrase(step.reminder),
      targets:Object.freeze(sorted('propTarget','stepId',step.id).map(target))
    })
  })
  return Object.freeze({place:phrase(row.place),title:phrase(row.title),steps:Object.freeze(lines)})
}

export const propScenes=Object.freeze(Object.fromEntries(rows('propScene').map(row=>[
  get('tripAction',row.actionId).key,scene(row)
])))
