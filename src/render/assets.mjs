// 新篇只加载用到的图集。离线包的图片与脚本都在同一份文件里。
import {img} from '../shared/artwork.mjs'
export const atlas='materials stones fields trees houses cottages banks details rooms district districtProps furniture supper crops kitchen meals activities castHome castTown'.split(' ')
export const art=[...atlas,'cover','logo','props','satchel','goods1','goods2','goods3','goods4','castFaces']
export function source(name){return globalThis.ART?.[name]||'/art/'+name+'.webp'}
function read(src){
  return new Promise((resolve,reject)=>{
    const image=new Image()
    const timeout=setTimeout(()=>done(false),15000)
    function done(ok){
      clearTimeout(timeout)
      image.onload=image.onerror=null
      if(ok&&image.naturalWidth)resolve(image)
      else reject()
    }
    image.onload=()=>done(true)
    image.onerror=()=>done(false)
    image.src=src
  })
}
export async function load(progress){
  const queue=atlas.filter(name=>!img[name])
  let loaded=atlas.length-queue.length
  async function run(){
    while(queue.length){
      const n=queue.shift(),src=source(n)
      try{img[n]=await read(src)}
      catch{
        let retry=src
        try{
          if(src.startsWith('data:')){
            const bytes=Uint8Array.from(atob(src.split(',')[1]),c=>c.charCodeAt(0))
            retry=URL.createObjectURL(new Blob([bytes],{type:src.slice(5,src.indexOf(';'))}))
          }
          img[n]=await read(retry)
        }catch{throw new Error(n)}
        finally{if(retry.startsWith('blob:'))URL.revokeObjectURL(retry)}
      }
      progress(++loaded,atlas.length)
    }
  }
  await Promise.all([run(),run()])
}
