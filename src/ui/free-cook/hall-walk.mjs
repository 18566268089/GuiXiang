import {walkable,walkRoute,door} from '../../systems/career/fitout.mjs'
import {movement} from '../../input/movement.mjs'
import {pace} from '../../data/data.mjs'
import {sound} from '../../audio/sound.mjs'
import {point,cell} from './room-view.mjs'

const heading=(dx,dy)=>Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up'

// 沿用街道的方向、摇杆和跑步设置。手动移动和点地寻路共用家具占格。
export function walkHall({canvas,items,hero,view,reduced,draw,layoutLabels,exit}){
  const open=walkable(items)
  const canStand=(x,y)=>{const p=cell({x,y});return open(p.x,p.y)}
  if(!Number.isFinite(hero.x)||!canStand(hero.x,hero.y)){
    const y=open(door.x,door.y-1)?door.y-1:door.y
    Object.assign(hero,point(door.x,y),{dir:'up',phase:-1})
  }
  let route=[],finish,foot=0,speed=0
  function stop(){
    route=[];finish=null
    if(hero.phase!==-1){hero.phase=-1;draw()}
  }
  function show(){
    const {x,y}=view.screen(hero.x,hero.y)
    if(x<28||x>canvas.clientWidth-28||y<90||y>canvas.clientHeight-60){
      view.centerOn(hero.x,hero.y)
      layoutLabels()
    }
    draw()
  }
  function go(to,done){
    stop()
    const from=cell(hero),path=walkRoute(items,from,to)
    const end=path.at(-1)||from
    if(done&&(end.x!==to.x||end.y!==to.y))return
    if(reduced||!path.length){
      Object.assign(hero,point(end.x,end.y))
      show();done?.()
      return
    }
    route=path.map(p=>point(p.x,p.y))
    finish=done
    speed=Math.max(pace.walk*1.8,route.length*54)
  }
  function move(dt,vector,run,keys){
    const {x,y}=movement(keys,vector)
    const manual=x||y,ox=hero.x,oy=hero.y
    if(manual){
      route=[];finish=null
      hero.dir=heading(x,y)
      const stride=(run?pace.run:pace.walk)*1.8*dt
      const a=ox+x*stride,b=oy+y*stride
      const horizontal=canStand(a,oy),vertical=canStand(ox,b)
      if(horizontal)hero.x=a
      if(vertical&&(!horizontal||canStand(a,b)))hero.y=b
      const at=cell(hero)
      if(y>.35&&at.y===door.y&&(at.x===door.x||at.x===door.x+1)){
        keys.clear();stop();exit();return
      }
    }else if(route.length){
      let distance=dt*speed
      while(route.length&&distance>0){
        const dx=route[0].x-hero.x,dy=route[0].y-hero.y,d=Math.hypot(dx,dy)
        hero.dir=heading(dx,dy)
        if(d<=distance){Object.assign(hero,route.shift());distance-=d}
        else{hero.x+=dx*distance/d;hero.y+=dy*distance/d;break}
      }
      if(!route.length){
        const done=finish
        finish=null;hero.phase=-1;show();done?.()
        return
      }
    }else return stop()
    const moved=Math.hypot(hero.x-ox,hero.y-oy)
    hero.phase=moved&&!reduced?Math.max(0,hero.phase)+moved*(run?.052:.069)/1.8:-1
    foot+=moved
    if(foot>88){foot=0;sound.fx('step')}
    show()
  }
  return {go,stop,move}
}
