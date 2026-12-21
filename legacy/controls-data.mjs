// 仅保存移动偏好，不随某个角色的进度变化。无此字段的旧档沿用固定摇杆。
export const controlKeys=['stick','action','bike']
export const defaultLayout=()=>({side:'left',positions:{}})
export const defaultControls=()=>({mode:'stick',stick:'fixed',portrait:defaultLayout(),landscape:defaultLayout()})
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
export const mobileLabels={
 portrait:'竖屏',landscape:'横屏',
 touch:'轻点地面行走。点人物或物件靠近，再点互动键。',
 fixed:'轻推摇杆慢走，推到底跑步。也可点地行走。',
}
export const sizeRules={
 normal:{stick:112,action:78,bike:57},
 narrow:{stick:96,action:72,bike:54},
 low:{stick:92,action:72,bike:52},
 compact:{stick:80,action:64,bike:48},
}
export function buttonSizes(w,h){
 if(h<=360||w<=330)return sizeRules.compact
 if(h<=540)return sizeRules.low
 if(w<=375||h<640)return sizeRules.narrow
 return sizeRules.normal
}
