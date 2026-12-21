import {frames} from './atlas-layout.mjs'
import {seats} from './terrain.mjs'

// 开发服务器与两种离线包共用图集名称和原图裁剪坐标。
export const url=k=>window.ART?.[k]||'art/'+k+'.webp'
export const img={}
export const seasonTrees=season=>({春:'trees',夏:'summertrees',秋:'falltrees',冬:'snowtrees'})[season]
export const seasonHouses=season=>season==='冬'?'snowhouses':'houses'
const extras={
  banks:[[52,76,680,195],[792,92,714,165],[43,348,697,144],[798,323,702,153],
    [31,538,717,162],[784,496,721,216],[210,729,345,267],[910,748,457,247]],
  details:[[49,94,355,257],[450,103,350,240],[861,92,344,258],
    [37,435,362,367],[458,448,327,351],[851,443,362,362],
    [16,857,384,323],[408,880,423,303],[848,899,375,278]],
  kitchen:[[87,49,607,316],[863,19,557,368],[201,393,374,340],
    [849,421,622,274],[80,765,623,224],[802,762,683,195]],
  meals:[[39,41,367,359],[426,41,397,365],[837,42,395,356],
    [20,424,402,385],[433,421,388,388],[838,425,386,372],
    [16,881,415,283],[433,830,386,377],[831,832,392,378]]
}
export const bookFrames={...frames,...extras}
const sheets=[...Object.keys(bookFrames),'materials','fields','rooms','innerViews','activities','stones']

// 等待浏览器确认图片可用，不强制整座小镇的所有像素同时驻留内存。
function readSheet(src){
  return new Promise((resolve,reject)=>{
    const source=new Image()
    const timer=setTimeout(()=>finish(false),12000)
    function finish(ok){
      clearTimeout(timer)
      source.onload=source.onerror=null
      if(ok&&source.naturalWidth&&source.naturalHeight)resolve(source)
      else reject(new Error('图片未能读取'))
    }
    source.onload=()=>finish(true)
    source.onerror=()=>finish(false)
    try{source.src=src}catch{finish(false)}
  })
}

// 离线文件没有可请求的 art 目录。内嵌地址失败时改用同一份数据创建临时地址。
function retrySource(src){
  if(!src.startsWith('data:'))return src+'?retry='+Date.now()
  try{
    const type=src.slice(5,src.indexOf(';'))
    const bytes=Uint8Array.from(atob(src.slice(src.indexOf(',')+1)),c=>c.charCodeAt(0))
    return URL.createObjectURL(new Blob([bytes],{type}))
  }catch{return src}
}
async function readWithRetry(name){
  const src=url(name)
  try{return await readSheet(src)}catch{
    const retry=retrySource(src)
    try{return await readSheet(retry)}
    catch{
      const ext=src.startsWith('data:image/png')?'png':src.startsWith('data:image/jpeg')?'jpg':'webp'
      throw new Error(name+'.'+ext)
    }finally{
      if(retry.startsWith('blob:'))URL.revokeObjectURL(retry)
    }
  }
}
export async function loadAtlas(progress=()=>{}){
  const queue=sheets.filter(name=>!img[name])
  let count=sheets.length-queue.length,failed
  async function next(){
    while(queue.length&&!failed){
      const name=queue.shift()
      try{
        img[name]=await readWithRetry(name)
        progress(++count,sheets.length)
      }catch(error){failed??=error}
    }
  }
  await Promise.all([next(),next()])
  if(failed)throw failed
}

// 手机版图集长宽减半，世界坐标、碰撞范围和绘制大小沿用原版。
const scale=globalThis.ART_SCALE||1
// 多端图集共用的百分比裁切，背景地址只在容器上绑定一次。
export function cropStyle([x,y,w,h],W,H){
 return 'aspect-ratio:'+w+'/'+h+';background-size:'+100*W/w+'% '+100*H/h+'%;background-position:'+(W===w?0:100*x/(W-w))+'% '+(H===h?0:100*y/(H-h))+'%;'
}
export function frameStyle(key,i){
 const sheet=img[key],frame=bookFrames[key]?.[i]
 return sheet?.naturalWidth&&frame?cropStyle(frame,sheet.naturalWidth/scale,sheet.naturalHeight/scale):''
}
export function drawCrop(c,key,sx,sy,sw,sh,x,y,w,h){
  c.drawImage(img[key],sx*scale,sy*scale,sw*scale,sh*scale,x,y,w,h)
}
// 图集坐标是每幅画的实际边界。世界中的坐标对应画面底部中心。
export function sprite(c,key,i,x,y,w,h){
  drawCrop(c,key,...bookFrames[key][i],x-w/2,y-h,w,h)
}

export const toolIndex={
 cinema:0,pottery:1,bakery:2,observatory:3,press:4,theatre:5,nursery:6,greenhouse:6,
 boathouse:7,attic:8,dockyard:9,glaze:10,teaWorks:11,studio:4,
 house_qiao:0,house_wei:0,house_tang:1,house_xun:2,house_fen:4,house_mei:5,
 house_song:6,house_xi:6,house_li:6,house_he:7,house_bao:9,house_yuan:9,
 house_tao:10,house_chuan:11
}
export function drawTool(c,room,x,y,type){
 const i=toolIndex[room]
 if(type!=='visit'||i===undefined||seats[room][0][0]!==x)return false
 const [,,w,h]=bookFrames.benches[i],size=Math.min(131/w,130/h)
 c.fillStyle='#59432746';c.beginPath();c.ellipse(x+5,y-5,w*size*.45,10,0,0,Math.PI*2);c.fill()
 sprite(c,'benches',i,x,y,w*size,h*size)
 return true
}

export function portraitStyle(index){
 const n=index%8,group=Math.floor(index/8)
 return 'background-image:var(--faces'+(group||'')+');background-position:'+n%4*100/3+'% '+Math.floor(n/4)*100+'%'
}
export function drawNeighbor(c,x,y,dir,phase,index,age){
 const sheet='neighbors'+Math.floor(index/8),i=index%8
 const frame=bookFrames[sheet]?.[i]
 if(!frame)return
 const h=age<17?61:age>70?74:80+index%4
 const w=h*frame[2]/frame[3]
 const step=phase<0?0:Math.abs(Math.sin(phase))*2
 c.save()
 c.translate(x,y)
 c.beginPath();c.ellipse(0,-1,17-step,5,0,0,Math.PI*2)
 c.fillStyle='#46302144';c.fill()
 if(dir==='left')c.scale(-1,1)
 sprite(c,sheet,i,0,-step,w,h)
 c.restore()
}
