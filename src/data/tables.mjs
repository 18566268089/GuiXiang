// 静态导入允许 esbuild 将同一批数据放进离线 HTML，无需从 file:// 发请求。
import manifest from '../../config/generated/manifest.json' with {type:'json'}
import item from '../../config/generated/item.json' with {type:'json'}
import reward from '../../config/generated/reward.json' with {type:'json'}
import rewardLine from '../../config/generated/rewardLine.json' with {type:'json'}
import crop from '../../config/generated/crop.json' with {type:'json'}
import farmRule from '../../config/generated/farmRule.json' with {type:'json'}
import story from '../../config/generated/story.json' with {type:'json'}
import node from '../../config/generated/node.json' with {type:'json'}
import cue from '../../config/generated/cue.json' with {type:'json'}

const sources={item,reward,rewardLine,crop,farmRule,story,node,cue}
const indexes=new Map()
const empty=Object.freeze([])
export const contentVersion=manifest.contentVersion
if(manifest.schemaVersion!==1||!contentVersion||Object.keys(manifest.tables).length!==Object.keys(sources).length)
  throw new Error('配置版本或表清单不匹配，请重新导表')

for(const [name,list] of Object.entries(sources)){
  const meta=manifest.tables[name]
  if(meta?.file!==name+'.json'||!Array.isArray(list)||list.length!==meta.rowCount)
    throw new Error('配置文件或行数不匹配 '+name)
  const byId=new Map()
  for(const row of list){
    if(!Number.isSafeInteger(row.id)||row.id<=0||byId.has(row.id))throw new Error('配置主键错误 '+name+'/'+row.id)
    byId.set(row.id,Object.freeze(row))
  }
  indexes.set(name,{list:Object.freeze(list),byId,relations:new Map()})
}

function table(name){
  if(!indexes.has(name))throw new Error('未登记配置表 '+name)
  return indexes.get(name)
}
export function rows(name){return table(name).list}
export function get(name,id){
  const record=table(name).byId.get(id)
  if(!record)throw new Error('缺少配置 '+name+'/'+id)
  return record
}
for(const [name,key] of [['rewardLine','rewardId'],['rewardLine','itemId'],['cue','nodeId'],['node','storyId'],['story','trigger']]){
  const groups=new Map()
  for(const row of rows(name)){
    const id=row[key]
    if(!groups.has(id))groups.set(id,[])
    groups.get(id).push(row)
  }
  for(const group of groups.values())Object.freeze(group)
  table(name).relations.set(key,groups)
}
export function related(name,key,id){
  const groups=table(name).relations.get(key)
  if(!groups)throw new Error('未登记配置关联 '+name+'.'+key)
  return groups.get(id)??empty
}
