import test from 'node:test'
import assert from 'node:assert/strict'
import {layoutButtons} from '../control-layout.mjs'
import {buttonSizes,controlKeys,mirrorLayout,normalizeButtons} from '../controls-data.mjs'

// 实际按钮尺寸配合短横屏节庆工具条、竖屏底栏、指路牌、编辑栏和手势底边。
function screen(width,height){
 const low=height<=540,dock=low?Math.min(width*.57,390):Math.min(width*.94,376)
 const safe={top:70,right:12,left:12,bottom:low?12:150}
 const obstacles=[
  {x:(width-dock)/2,y:height-78,width:dock,height:66},
  {x:12,y:12,width:135,height:low?95:148},
  {x:width-88,y:12,width:76,height:166},
  {x:width-175,y:12,width:163,height:45},
  low?{x:width/2-81,y:14,width:162,height:60}:{x:10,y:height-138,width:width-20,height:55}
 ]
 return {width,height,safe,obstacles,sizes:buttonSizes(width,height)}
}
const viewports=[[320,568],[360,812],[390,844],[480,320],[568,320],[667,375],[812,375],[844,390],[768,1024],[1024,768]]
const tolerance=1e-7
function check(frame,points){
 const {safe,width,height,sizes}=frame
 const occupied=frame.obstacles.slice()
 for(const key of controlKeys){
  const size=sizes[key],p=points[key]
  const x=p.x-size/2,y=p.y-size/2,label=[key,width,height,x,y].join('/')
  assert.ok(x>=safe.left-tolerance&&x+size<=width-safe.right+tolerance,label)
  assert.ok(y>=safe.top-tolerance&&y+size<=height-safe.bottom+tolerance,label)
  for(const r of occupied)assert.ok(
   x>=r.x+r.width-tolerance||y>=r.y+r.height-tolerance||x+size<=r.x+tolerance||y+size<=r.y+tolerance,
   label+' 覆盖 '+JSON.stringify(r))
  occupied.push({x,y,width:size,height:size})
 }
}
test('预设与左右互换均避开编辑栏、游戏按键、指引、底栏与屏幕边缘',()=>{
 for(const [w,h] of viewports)for(const side of ['left','right']){
  const frame=screen(w,h),p=layoutButtons({...frame,side})
  check(frame,p)
  assert.equal(p.stick.x<w/2,side==='left')
  assert.equal(p.action.x>w/2,side==='left')
  assert.ok(p.bike.y<p.action.y||Math.abs(p.bike.x-w/2)<Math.abs(p.action.x-w/2))
 }
})
test('逐键拖到边界或另一键上，只能移动正在编辑的键',()=>{
 for(const [w,h] of viewports){
  const frame=screen(w,h)
  let p=layoutButtons(frame)
  for(const active of controlKeys){
   for(const q of [{x:0,y:0},{x:1,y:1},{x:1,y:0},{x:0,y:1},{x:.5,y:.5},...Object.values(normalizeButtons(p,w,h))]){
    const positions=normalizeButtons(p,w,h)
    positions[active]=q
    const next=layoutButtons({...frame,positions,active})
    check(frame,next)
    for(const k of controlKeys)if(k!==active)assert.ok(Math.hypot(next[k].x-p[k].x,next[k].y-p[k].y)<tolerance,k+' 随 '+active+' 被推开')
    p=next
   }
  }
 }
})
test('像素和比例往返不得让靠边键跳离原位，镜像后再次切换能回原布局',()=>{
 const frame=screen(812,375)
 const fixed={stick:{x:118,y:240},bike:{x:38,y:249},action:{x:680,y:119}}
 const layout={side:'left',positions:normalizeButtons(fixed,812,375)}
 for(const saved of [layout,mirrorLayout(mirrorLayout(layout))]){
  const p=layoutButtons({...frame,...saved,active:'action'})
  check(frame,p)
  for(const k of controlKeys)assert.ok(Math.hypot(fixed[k].x-p[k].x,fixed[k].y-p[k].y)<tolerance)
 }
})
test('键位可单独跨过中线，保存比例对不同视口重算，不污染另一方向的数据',()=>{
 const f=screen(390,844)
 const positions={stick:{x:.79,y:.42},action:{x:.20,y:.68},bike:{x:.20,y:.55}}
 const old=structuredClone(positions)
 for(const [w,h] of [[390,844],[360,812],[844,390]]){
  const frame=screen(w,h),p=layoutButtons({...frame,positions})
  check(frame,p)
  assert.ok(p.stick.x>w/2&&p.action.x<w/2)
 }
 assert.deepEqual(positions,old)
 const moved=layoutButtons({...f,positions})
 assert.equal(moved.stick.x,positions.stick.x*f.width)
 assert.equal(moved.stick.y,positions.stick.y*f.height)
})
