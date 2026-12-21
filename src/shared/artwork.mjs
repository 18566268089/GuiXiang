import {rows,get} from '../data/tables.mjs'
// 开发服务器与两种离线包共用图集名称和原图裁剪坐标。
export const url=k=>globalThis.ART?.[k]||'/art/'+k+'.webp'
export const img={}

// 手机版图集长宽减半，世界坐标、碰撞范围和绘制大小沿用原版。
const scale=globalThis.ART_SCALE||1

// 图集坐标取自原稿，名称与资源清单一致。
const frames=Object.create(null)
for(const frame of rows('sprite')){
  const key=get('atlas',frame.atlasId).key
  const list=frames[key]??=[]
  list[frame.frame]=[frame.x,frame.y,frame.width,frame.height]
}

export function drawCrop(c,key,sx,sy,sw,sh,x,y,w,h){
  c.drawImage(img[key],sx*scale,sy*scale,sw*scale,sh*scale,x,y,w,h)
}
// 图集坐标是每幅画的实际边界。世界中的坐标对应画面底部中心。
export function sprite(c,key,i,x,y,w,h){
  drawCrop(c,key,...frames[key][i],x-w/2,y-h,w,h)
}
