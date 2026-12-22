import {drawScene,scenes} from './scenes.mjs'

// 从实际街道取景。只移动镜头里的两个人，不改变玩家在地图上的位置、朝向或骑车状态。
export function drawLease(canvas,s,pose,dialogueTop){
  const {width:w,height:h}=canvas.getBoundingClientRect()
  if(!w||!h)return
  const area=scenes.street,shop=area.points.find(a=>a.id==='ownShop')
  const compact=h<=510,margin=compact?154:w<=760?258:Math.min(388,Math.max(287,w*.172+h*.05))
  const feet=Math.min(dialogueTop-(compact?19:28),Math.max(h-margin,h*.48))
  const zoom=Math.max(w/area.w,h/area.h,Math.min(w/248,(feet-(compact?4:34))/309))
  const x=Math.min(0,Math.max(w-area.w*zoom,w/2-shop.tx*zoom))
  const y=Math.min(0,feet-(shop.y+4)*zoom)
  const ratio=Math.min(devicePixelRatio,2,3200/Math.max(w,h))
  canvas.width=Math.round(w*ratio)
  canvas.height=Math.round(h*ratio)
  const c=canvas.getContext('2d')
  c.scale(ratio,ratio)
  c.save()
  c.translate(x,y);c.scale(zoom,zoom)
  c.imageSmoothingQuality='high'
  drawScene(c,s,{x:shop.tx+35,y:shop.y,dir:'left',phase:-1,leasePose:pose},0,true)
  c.restore()
  // 极矮横屏下镜头可能看到地图南沿，在纸框背后渐隐。
  const edge=y+area.h*zoom
  if(edge<h+100){
    const shade=c.createLinearGradient(0,edge-100,0,edge)
    shade.addColorStop(0,'#6d614200')
    shade.addColorStop(1,'#6d6142')
    c.fillStyle=shade
    c.fillRect(0,edge-100,w,h)
  }
}
