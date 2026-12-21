import {rows} from '../data/tables.mjs'
import {zones} from '../data/maps.mjs'
import {buildArea} from './streets.mjs'
import {wharf} from './wharf.mjs'

export const scenes=Object.fromEntries(rows('zone').map(zone=>
  [zone.key,zone.key==='wharf'?wharf:buildArea(zone)]
))

// 固体区域按脚底与物件接地面计算，树冠、屋檐允许从背后绕过。
function bounds([key,,x,y,w,h]){
 const large=['houses','cottages','district'].includes(key)
 const span=w*(large?.425:.43)
 const height=h*(large?.66:key==='banks'?.21:.42)
 return [x-span-5,y-height-5,x+span+5,y+3]
}
for(const [zone,area] of Object.entries(scenes)){
 area.walls=[...(area.buildings||[]),...area.props].map(bounds)
 if(area.extraWalls)area.walls.push(...area.extraWalls)
 for(const [x,y] of area.trees||[])area.walls.push([x-16,y-21,x+16,y+3])
 for(const {x,y,zoneId,solid} of rows('mapResident')){
  if(!solid||zoneId!==zones[zone].id)continue
  area.walls.push([x-20,y-16,x+20,y+6])
 }
}
export function passable(zone,x,y,pad=0){
 const a=scenes[zone]
 if(!a||!Number.isFinite(x+y))return false
 const {side,top,bottom}=zones[zone]
 if(x<side||x>a.w-side||y<top||y>a.h-bottom)return false
 if(a.blocked?.(x,y,pad))return false
 if(a.pond){
   const [cx,cy,rx,ry]=a.pond
   if(Math.hypot((x-cx)/(rx+10+pad),(y-cy)/(ry+8+pad))<1)return false
 }
 return !a.walls.some(([l,t,r,b])=>x>=l-pad&&x<=r+pad&&y>=t-pad&&y<=b+pad)
}
