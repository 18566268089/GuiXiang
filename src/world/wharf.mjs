import {rows} from '../data/tables.mjs'
import {zones} from '../data/maps.mjs'
import {buildArea} from './streets.mjs'

const [shore]=rows('mapBank')
export const bank=x=>shore.baseline+shore.ampA*Math.sin(x/shore.periodA)+shore.ampB*Math.sin(x/shore.periodB)
const sections=rows('mapDeck')
export const deck=sections.map(({left,top,right,bottom})=>[left,top,right,bottom])
// 负的端部留距表示两段栈桥的可行走区域重叠。渲染只使用实际木板外框。
function blocked(x,y,pad=0){
 if(y<=bank(x)-shore.margin-pad)return false
 return !sections.some(({left,top,right,bottom,margin,topInset,bottomInset})=>
   x>=left+margin+pad&&x<=right-margin-pad&&
   y>=top+topInset+(topInset?pad:0)&&y<=bottom-bottomInset-Math.sign(bottomInset)*pad)
}
export const wharf={...buildArea(zones.wharf),blocked}
