import {controlKeys as controls} from './controls-data.mjs'

// 与 style.css 触屏工具栏的间隔一致。受限的横屏先收紧间距，保留按键尺寸。
const spacing=8
const clamp=(n,min,max)=>Math.max(min,Math.min(n,max))
const rect=(p,size)=>({x:p.x-size/2,y:p.y-size/2,width:size,height:size})

// 把每块遮挡向外扩半个按键宽，就能用中心点判断整个热区是否可用。
// 离落点最近的可行点，横纵坐标各自只能在落点或某条矩形边界上。
function nearest(target,size,area,blocks,gap){
 const r=size/2,pad=r+gap
 const left=area.left+r,right=area.right-r,top=area.top+r,bottom=area.bottom-r
 if(left>right||top>bottom)return null
 const x0=clamp(target.x,left,right),y0=clamp(target.y,top,bottom)
 // 坐标在像素和比例之间往返时，118 可能变成 117.99999999999999。
 // 不应把这点舍入误差当成重叠，导致贴边的另一个键跳到远处。
 const epsilon=Number.EPSILON*Math.max(area.right,area.bottom)*4
 const xs=[x0],ys=[y0]
 const masks=[]
 for(const b of blocks){
  const x1=b.x-pad,x2=b.x+b.width+pad,y1=b.y-pad,y2=b.y+b.height+pad
  if(x2<=left||x1>=right||y2<=top||y1>=bottom)continue
  masks.push({x1:x1+epsilon,x2:x2-epsilon,y1:y1+epsilon,y2:y2-epsilon})
  if(x1>=left)xs.push(x1)
  if(x2<=right)xs.push(x2)
  if(y1>=top)ys.push(y1)
  if(y2<=bottom)ys.push(y2)
 }
 let best=null,distance=Infinity
 for(const x of xs)for(const y of ys){
  const d=(x-x0)**2+(y-y0)**2
  if(d>=distance||masks.some(b=>x>b.x1&&x<b.x2&&y>b.y1&&y<b.y2))continue
  if(!d)return {x,y}
  best={x,y};distance=d
 }
 return best
}

// 输入是相对整个视口的中心比例；输出为 CSS 像素。布局和编辑预览共用同一规则。
export function layoutButtons({width,height,safe={},sizes,obstacles=[],side='left',positions={},active}){
 const area={left:safe.left||0,top:safe.top||0,right:width-(safe.right||0),bottom:height-(safe.bottom||0)}
 const blocks=obstacles.filter(b=>b&&b.width>0&&b.height>0)
 const left=side==='left'
 const corner=(isLeft,size)=>({x:isLeft?area.left+size/2:area.right-size/2,y:area.bottom-size/2})
 const edge=corner(!left,sizes.action)
 const action=nearest(edge,sizes.action,area,blocks,spacing)||edge
 const targets={
  stick:corner(left,sizes.stick),action:edge,
  bike:{x:action.x,y:action.y-(sizes.action+sizes.bike)/2-spacing}
 }
 for(const id of controls){
  const p=positions[id]
  if(Number.isFinite(p?.x)&&Number.isFinite(p?.y))targets[id]={x:p.x*width,y:p.y*height}
 }
 // 先锁定另外两个键，最后约束正在拖动的键。贴边拖动不能推着邻键一起走。
 function arrange(fixed,gap){
  const order=active?[...controls.filter(id=>id!==active),active]:controls
  const placed={},used=fixed.slice()
  for(const id of order){
   const size=sizes[id]
   if(!size){placed[id]=targets[id];continue}
   const p=nearest(targets[id],size,area,used,gap)
   if(!p)return null
   placed[id]=p
   used.push(rect(p,size))
  }
  return placed
 }
 // 若窗口在旋转过程中小到连 HUD 本身也放不下，仍尽量保留屏内可触的按键。
 return arrange(blocks,spacing)||arrange(blocks,0)||arrange([],0)||targets
}
