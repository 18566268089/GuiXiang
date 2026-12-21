// 开发服与浏览器测试共享文件白名单。配置源表、存档、工具和备份不对外提供。
import {readFile} from 'node:fs/promises'

const mime={html:'text/html; charset=utf-8',css:'text/css',mjs:'text/javascript',webp:'image/webp',json:'application/json'}
export function webPath(path,legacy=false){
  if(/^\/art\/[\w-]+\.webp$/.test(path))return 'assets/atlas/'+path.slice(5)
  if(legacy){
    if(path==='/')return 'legacy/index.html'
    if(/^\/[\w-]+\.(?:html|css|mjs)$/.test(path))return 'legacy'+path
    return
  }
  if(['/','/index.html','/src/','/village/','/village/index.html'].includes(path))return 'src/index.html'
  if(/^\/src\/(?:[\w-]+\/)*[\w-]+\.(?:html|css|mjs)$/.test(path))return path.slice(1)
  if(path==='/config/generated/sources.mjs'||/^\/config\/generated\/[\w-]+\.json$/.test(path))return path.slice(1)
}
export async function webFile(path,legacy=false){
  const file=webPath(path,legacy)
  if(!file)return
  try{
    return {body:await readFile(file),contentType:mime[file.split('.').pop()]}
  }catch(err){if(err.code!=='ENOENT')throw err}
}
