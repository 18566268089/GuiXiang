import {rows} from '../data/tables.mjs'

// 图集格序与工作表行序无关。角色改名时仍按原格号取头像。
export const portraitColumns=4
const grid=new Map(rows('actor').filter(a=>a.portrait!==null).map(a=>[a.name,a.portrait]))
const portraitRows=Math.ceil((Math.max(...grid.values())+1)/portraitColumns)

export function portraitStyle(name){
  const i=grid.get(name)
  if(i===undefined)return ''
  const x=i%portraitColumns*100/(portraitColumns-1)
  const y=Math.floor(i/portraitColumns)*100/(portraitRows-1)
  return `background-image:var(--castFaces);background-size:${portraitColumns*100}% ${portraitRows*100}%;background-position:${x}% ${y}%;background-repeat:no-repeat;background-clip:padding-box`
}
