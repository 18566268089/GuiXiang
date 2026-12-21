import {rows,get} from '../data/tables.mjs'
export const preset=get('controlPreset',1)
// 仅保存移动偏好，不随某个角色的进度变化。无此字段的旧档沿用固定摇杆。
export const controlKeys=['stick','action','bike']
export const defaultLayout=()=>({side:preset.side,positions:{}})
export const defaultControls=()=>({mode:preset.mode,stick:preset.stick,portrait:defaultLayout(),landscape:defaultLayout()})
const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)
const coordinate=v=>Number.isFinite(v)&&v>=0&&v<=1
export function validControls(c){
 if(c===undefined)return true
 return record(c)&&['stick','touch'].includes(c.mode)&&['fixed','free'].includes(c.stick)&&
  [c.portrait,c.landscape].every(p=>record(p)&&['left','right'].includes(p.side)&&record(p.positions)&&
   Object.entries(p.positions).every(([k,v])=>controlKeys.includes(k)&&record(v)&&coordinate(v.x)&&coordinate(v.y)))
}
export const orientation=(width,height)=>width>height?'landscape':'portrait'
export const mirrorLayout=p=>({
 side:p.side==='left'?'right':'left',
 positions:Object.fromEntries(Object.entries(p.positions).map(([k,point])=>[k,{x:1-point.x,y:point.y}]))
})
export function normalizeButtons(points,width,height){
 const relative=(value,total)=>Math.max(0,Math.min(1,value/total))
 return Object.fromEntries(controlKeys.map(k=>[k,{x:relative(points[k].x,width),y:relative(points[k].y,height)}]))
}
export const mobileLabels=Object.fromEntries(rows('mobileLabel').map(r=>[r.key,r.text]))
export const sizeRules=Object.fromEntries(rows('buttonSize').map(({key,stick,action,bike})=>[key,{stick,action,bike}]))
const profiles=[...rows('buttonSize')].reverse()
export function buttonSizes(w,h){
  const rule=profiles.find(r=>(r.maxWidth!==null&&w<=r.maxWidth)||(r.maxHeight!==null&&h<=r.maxHeight))
  return sizeRules[rule?.key??'normal']
}
