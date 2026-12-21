import {encodeProgress} from '../save/dialogue-save.mjs'
// 存储不可用时保留当前会话的副本，继续允许导出。普通档与 GM 档互不覆盖。
export function createSlots(normalKey,gmKey,restore,storage=()=>globalThis.localStorage){
  const data=new Map()
  const key=gm=>gm?gmKey:normalKey
  return {
    load(){
      for(const id of [normalKey,gmKey]){
        try{
          const raw=storage().getItem(id)
          if(raw&&restore(raw))data.set(id,raw)
        }catch{/* 隐私模式可能禁止访问 localStorage */}
      }
    },
    get hasSave(){return data.has(normalKey)},
    read(gm=false){return restore(data.get(key(gm)))},
    write(state,gm=false){
      const id=key(gm),raw=encodeProgress(state)
      data.set(id,raw)
      try{storage().setItem(id,raw);return true}catch{return false}
    },
    async importFile(file){
      if(!file||file.size>200000)return null
      try{return restore(await file.text())||null}catch{return null}
    },
    download(state,gm=false){
      const raw=state?encodeProgress(state):data.get(key(gm))
      if(!raw)return
      const a=document.createElement('a')
      a.href=URL.createObjectURL(new Blob([raw],{type:'application/json'}))
      a.download=(gm?'归乡·GM-第':'归乡·回村篇-第')+JSON.parse(raw).day+'天.json'
      document.body.append(a);a.click();a.remove()
      setTimeout(()=>URL.revokeObjectURL(a.href),5000)
    }
  }
}
