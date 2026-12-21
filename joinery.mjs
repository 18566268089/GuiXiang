import {onGesture,workshopGame,onWorkKey,instruction,keyHint} from './shop-work.mjs'
import {paintWork} from './shop-paint.mjs'
import {sound} from './sound.mjs'
// 社区修缮沿用店里学过的手法。在成功回调前不扣钱物，收起时只丢弃现场手势。
const chores={
 levee:['join','把桥面木板嵌回去'],canal:['gate','把渠水引向田垄'],awning:['shade','铺开集市的新雨棚'],
 pavilion:['weave','编好观鸟亭的竹帘'],kilnFire:['glaze','修补第一块釉瓦']
}
export function workshop(id,win){
 const [task,title]=chores[id],view={},q={mode:'order',row:{task},id:task==='gate'||task==='shade'?'garden':'craft',index:0}
 const g=workshopGame(q,view)
 let active=false
 return {title,body:'<div class="workbench"><canvas width="1008" height="504" tabindex="0" aria-label="'+title+'"></canvas><p role="status"></p><small>'+keyHint(g)+'</small></div>',mount(){
  const canvas=document.querySelector('.workbench canvas'),c=canvas.getContext('2d')
  const redraw=()=>{
   if(g.completed){sound.fx('success');win();return}
   paintWork(c,q.id,q,view,g,0)
   canvas.nextElementSibling.textContent=instruction(g)
  }
  const drag=(e,phase)=>{
   if(phase==='start'){
    if(active!==false)return
    active=e.pointerId;canvas.setPointerCapture(active)
   }
   if(active!==e.pointerId||g.completed)return
   const b=canvas.getBoundingClientRect()
   onGesture(g,phase,(e.clientX-b.left)*720/b.width,(e.clientY-b.top)*360/b.height)
   if(phase==='end'||phase==='cancel')active=false
   redraw()
  }
  canvas.onpointerdown=e=>drag(e,'start')
  canvas.onpointermove=e=>drag(e,'move')
  canvas.onpointerup=e=>drag(e,'end')
  canvas.onpointercancel=e=>drag(e,'cancel')
  canvas.onkeydown=e=>{
   if(e.key==='Escape'||g.completed)return
   e.preventDefault();onWorkKey(g,e.key);redraw()
  }
  canvas.focus({preventScroll:true});redraw()
 }}
}
