import {walkable,walkRoute,door} from '../../systems/career/fitout.mjs'
import {point,cell} from './room-view.mjs'

const moves={
  arrowleft:[-1,0],a:[-1,0],arrowright:[1,0],d:[1,0],
  arrowup:[0,-1],w:[0,-1],arrowdown:[0,1],s:[0,1]
}
const heading=(dx,dy)=>Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up'

// 按住方向键逐格走。直接点目标时使用和布置检查相同的占格与通道。
export function walkHall({canvas,items,hero,view,reduced,draw,layoutLabels,paused,interact,signal}){
  const open=walkable(items),keys=new Set()
  const here=()=>cell(hero)
  if(!Number.isFinite(hero.x)||!open(here().x,here().y)){
    const y=open(door.x,door.y-1)?door.y-1:door.y
    Object.assign(hero,point(door.x,y),{dir:'up',phase:-1})
  }
  let route=[],finish,step,frame,time,pace
  function stop(){
    keys.clear()
    cancelAnimationFrame(frame)
    route=[];finish=step=frame=time=null
    hero.phase=-1
  }
  function next(){
    const from=here()
    let dest=route.shift()
    if(!dest&&keys.size){
      const [dx,dy]=moves[[...keys].at(-1)]
      dest={x:from.x+dx,y:from.y+dy}
      hero.dir=heading(dx,dy)
      if(!open(dest.x,dest.y))dest=null
    }
    if(!dest){
      const done=finish
      stop();draw();done?.()
      return
    }
    const p=point(dest.x,dest.y)
    hero.dir=heading(p.x-hero.x,p.y-hero.y)
    step={x:hero.x,y:hero.y,to:p,t:0}
    frame=requestAnimationFrame(tick)
  }
  function tick(now){
    if(paused()||!canvas.isConnected){stop();return}
    const dt=time?Math.min(now-time,60):16
    time=now
    const f=step.t=Math.min(1,step.t+dt/pace)
    hero.x=step.x+(step.to.x-step.x)*f
    hero.y=step.y+(step.to.y-step.y)*f
    hero.phase=reduced?-1:now*.019
    const {x,y}=view.screen(hero.x,hero.y)
    if(x<26||x>canvas.clientWidth-26||y<88||y>canvas.clientHeight-14){
      view.centerOn(hero.x,hero.y)
      layoutLabels()
    }
    draw()
    if(f===1)next()
    else frame=requestAnimationFrame(tick)
  }
  function go(to,done){
    stop()
    const from=here()
    route=walkRoute(items,from,to)
    const end=route.at(-1)||from
    if(done&&(end.x!==to.x||end.y!==to.y))return
    if(reduced||!route.length){
      Object.assign(hero,point(end.x,end.y))
      draw();done?.()
      return
    }
    finish=done
    pace=Math.min(116,940/route.length)
    next()
  }
  function keydown(e){
    if(e.ctrlKey||e.metaKey||e.altKey||paused()||!canvas.isConnected)return
    const key=e.key.toLowerCase()
    if(key==='e'){
      e.preventDefault()
      if(!e.repeat)interact(here())
      return
    }
    if(!Object.hasOwn(moves,key))return
    e.preventDefault()
    if(e.repeat||keys.has(key))return
    if(!keys.size&&step)stop()
    keys.add(key)
    pace=122
    if(!step)next()
  }
  window.addEventListener('keydown',keydown,{signal,capture:true})
  window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()),{signal})
  window.addEventListener('blur',stop,{signal})
  signal.addEventListener('abort',stop,{once:true})
  return {go,stop}
}
