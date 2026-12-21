import {activeLines} from '../systems/story/conversations.mjs'

// 运行时的行序只用于屏幕翻页。普通档、GM 和手动导出都保存当前分支的稳定对白 ID。
export function encodeProgress(s){
  if(!s.talk||s.talk==='morning')return JSON.stringify(s)
  const line=activeLines(s)[s.line]
  if(!line)throw new Error('无法定位对白 '+s.talk+'/'+s.line)
  return JSON.stringify({...s,dialogueId:line.id})
}

// 在已恢复的回答、作物名称和重访进度下查找。禁止在当前分支恢复其他分支的对白。
export function restoreDialogue(s){
  const hasId=Object.hasOwn(s,'dialogueId')
  if(!s.talk||s.talk==='morning')return !hasId
  const lines=activeLines(s)
  const index=lines.findIndex(row=>hasId?row.id===s.dialogueId:row.legacyLine===s.line)
  if(index<0)return false
  if(s.talk==='teacher'&&(index>lines.findIndex(row=>row.text===null))!==(s.answer!==-1))return false
  s.line=index
  delete s.dialogueId
  return true
}
