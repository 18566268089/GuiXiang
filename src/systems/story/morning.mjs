import {get,related} from '../../data/tables.mjs'
import {actorName} from '../../data/actors.mjs'

// 展示顺序只由剧情入口和下一句决定，表中插行和排序均不影响节点身份。
export const [morning]=related('story','trigger','morningAtDoor')
export function followStory(story,readNode){
  const path=[],seen=new Set()
  for(let id=story.entryId;id!==null;){
    const node=readNode(id)
    if(seen.has(id)||node.storyId!==story.id)throw new Error('剧情链错误 node/'+id)
    seen.add(id)
    path.push(node)
    id=node.nextId
  }
  return Object.freeze(path)
}
export const morningNodes=followStory(morning,id=>get('node',id))
const lines=Object.freeze(morningNodes.map(node=>Object.freeze([node.speaker===null?'':actorName(node.speaker),node.text])))
export const morningLines=()=>lines
export const morningCue=(line,actor)=>related('cue','nodeId',morningNodes[line].id).find(cue=>cue.actor===actor)?.action
