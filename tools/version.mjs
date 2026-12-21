import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'

const journal='docs/release/版本迭代记录.md'
const readJSON=file=>JSON.parse(readFileSync(file,'utf8'))
const versionPattern=/^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)(?:-rc\.[1-9]\d*)?$/

// 以二级标题切分版本，避免示例、历史条目或「已知问题」被误当成本版的更新内容。
export function checkVersion(version,lock,notes){
  if(!versionPattern.test(version))throw new Error('游戏版本应为三段整数，可附加 -rc.N')
  if(lock.version!==version||lock.packages?.['']?.version!==version)
    throw new Error('package-lock.json 顶层及根包版本须与 package.json 一致')
  const sections=notes.replaceAll('\r','').split(/^##[ \t]+/m).slice(1)
  const current=sections.filter(section=>section.split(/\s/,1)[0]===version)
  if(current.length!==1)throw new Error(journal+' 需要且仅需一个版本条目，标题格式为 ## '+version+' · 本次主题')
  const [intro,...parts]=current[0].split(/^###[ \t]+/m)
  if(!/\b\d{4}-\d{2}-\d{2}\b/.test(intro)||!/计划中|开发中|待验收|已验收|已交付|已撤回|已发布|未发布/.test(intro))
    throw new Error(journal+' 请在 '+version+' 标题下写明日期和状态')
  const changes=parts.find(s=>/^本次更新[ \t]*\n/.test(s))
  if(!changes?.split('\n').some(line=>/^[-*]\s+\S/.test(line)&&!/^[-*]\s+(?:待补充|待填写|TODO|TBD|…|—)\s*$/i.test(line)))
    throw new Error(journal+' 请在 '+version+' 的「### 本次更新」下用列表填写具体变化')
  const builds=[...notes.matchAll(/^\|\s*Build (\d+)\s*\|/gm)].map(m=>Number(m[1]))
  if(builds.some(n=>!Number.isSafeInteger(n)||n<1)||new Set(builds).size!==builds.length)
    throw new Error(journal+' 的 Build 编号必须为不重复的正整数')
  return {version,recorded:Math.max(0,...builds)}
}

export function readVersion(){
  return checkVersion(readJSON('package.json').version,readJSON('package-lock.json'),readFileSync(journal,'utf8'))
}

export function nextNumber(recorded,file='dist/build.json'){
  let previous=0
  try{previous=readJSON(file).build}
  catch(error){if(error.code!=='ENOENT')throw error}
  const next=Math.max(recorded,previous)+1
  if(!Number.isSafeInteger(previous)||previous<0||!Number.isSafeInteger(next))
    throw new Error('构建编号无效，请核对 '+file)
  return next
}

// 源码压缩包也能离线构建，但无法确认来源时要明确标为开发包。
export function revision(){
  const git=(...args)=>execFileSync('git',args,{encoding:'utf8',stdio:['ignore','pipe','ignore'],windowsHide:true}).trim()
  try{return {commit:git('rev-parse','HEAD'),dirty:!!git('status','--porcelain')}}
  catch{return {commit:null,dirty:true}}
}

if(import.meta.main){
  const {version,recorded}=readVersion()
  console.log('版本和迭代记录一致',version,'已登记最大构建编号',recorded)
}
