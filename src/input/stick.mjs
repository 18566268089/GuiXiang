// Distances are CSS pixels. The same margin separates taps from drags and
// filters small thumb movements around the point where the finger landed.
const slop=6,fullPull=.4
const still={x:0,y:0}

export function stickVector(dx,dy,diameter){
 const distance=Math.hypot(dx,dy)
 if(distance<=slop)return still
 const amount=Math.min(1,(distance-slop)/Math.max(1,diameter*fullPull-slop))
 return {x:dx/distance*amount,y:dy/distance*amount}
}

export function bindStick(canvas,control,{controls,paused,interrupt,tap}){
 const knob=control.querySelector('i')
 let owner=null,vector=still

 function engage(){
  const p=owner
  if(p.free){
   control.style.setProperty('--floating-x',p.x+'px')
   control.style.setProperty('--floating-y',p.y+'px')
   control.classList.add('tracking')
  }
  p.active=true
  p.diameter=control.getBoundingClientRect().width
  p.travel=Math.max(0,(p.diameter-knob.getBoundingClientRect().width)/2)
  interrupt()
 }
 function clear(){
  if(!owner)return
  const p=owner
  owner=null
  vector=still
  knob.style.transform='none'
  if(p.free&&p.active){
   control.classList.remove('tracking')
   control.style.removeProperty('--floating-x')
   control.style.removeProperty('--floating-y')
  }
  if(p.surface.hasPointerCapture?.(p.id))p.surface.releasePointerCapture(p.id)
 }
 function press(e,surface){
  if(owner||paused()||e.button!==0)return
  const config=controls?.()||{}
  const enabled=config.enabled!==false&&config.mode!=='touch'
  const fixed=surface===control
  if(fixed&&(!enabled||config.stick==='free'))return
  if(!fixed&&e.pointerType==='mouse'){if(surface===canvas)tap(e);return}
  const right=e.clientX>=canvas.clientWidth/2
  const free=enabled&&config.stick==='free'&&right===(config.side==='right')
  // 店内还可拖动画面。只接管自由摇杆所在的半屏，轻触仍交给场景。
  if(surface!==canvas&&!fixed){
   if(!free)return
   e.stopImmediatePropagation()
  }
  owner={id:e.pointerId,x:e.clientX,y:e.clientY,surface,free,active:false,dragged:false}
  surface.setPointerCapture(e.pointerId)
  if(fixed)engage()
 }
 function move(e){
  if(owner?.id!==e.pointerId)return
  if(paused()){clear();return}
  const dx=e.clientX-owner.x,dy=e.clientY-owner.y
  if(!owner.dragged&&Math.hypot(dx,dy)>slop){
   owner.dragged=true
   if(owner.free)engage()
  }
  if(!owner.active)return
  vector=stickVector(dx,dy,owner.diameter)
  knob.style.transform='translate('+vector.x*owner.travel+'px,'+vector.y*owner.travel+'px)'
 }
 function release(e){
  if(owner?.id!==e.pointerId)return
  const p=owner
  clear()
  if(!paused()&&!p.active&&!p.dragged&&Math.hypot(e.clientX-p.x,e.clientY-p.y)<=slop)tap(e)
 }
 function bind(surface){
  surface.onpointerdown=e=>press(e,surface)
  surface.onpointermove=move
  surface.onpointerup=release
  surface.onpointercancel=surface.onlostpointercapture=e=>{if(owner?.id===e.pointerId)clear()}
  return ()=>{
   if(owner?.surface===surface)clear()
   surface.onpointerdown=surface.onpointermove=surface.onpointerup=surface.onpointercancel=surface.onlostpointercapture=null
  }
 }
 bind(control)
 bind(canvas)
 return {bind,clear,isHolding:()=>!!owner?.active,get vector(){return vector}}
}
