import {enabled,foragePoint,mealText} from '../systems/life/diet.mjs'
import {drawScene,scenes,passable} from '../render/scenes.mjs'
import {moveTo,setFacing} from '../core/commands.mjs'
import {hasCue} from '../systems/story/conversations.mjs'
import {castTiming} from '../data/animation.mjs'
import {path,distance} from '../shared/terrain.mjs'
import {sound} from '../audio/sound.mjs'
import {icon} from '../shared/icons.mjs'
import {locations,pace} from '../data/data.mjs'
import {movement} from '../input/movement.mjs'
import {block,visible,nextJob,ready} from '../core/state.mjs'
import {footways,isTown,mapText,pointLabel} from '../data/maps.mjs'
import {actorName} from '../data/actors.mjs'
import {ct} from '../data/career.mjs'
const clamp=(a,m,M)=>Math.max(m,Math.min(M,a))
// 标签可以绕过顶栏、底栏和人物，在窄屏上也要保留独立的点击区域。
function labelPosition(sx,sy,w,h,half,boxes){
  const x=clamp(sx,half,w-half),y=clamp(sy,24,h-24)
  const free=(a,b)=>!boxes.some(r=>a>r.left-half&&a<r.right+half&&b>r.top-24&&b<r.bottom+24)
  if(free(x,y))return [x,y]
  const xs=[x,half,w-half],ys=[y,24,h-24]
  for(const r of boxes){
    xs.push(r.left-half,r.right+half)
    ys.push(r.top-24,r.bottom+24)
  }
  let best,score=Infinity
  for(const a of xs){
    if(a<half||a>w-half)continue
    for(const b of ys){
      if(b<24||b>h-24)continue
      const d=(a-x)**2+(b-y)**2
      if(d<score&&free(a,b)){best=[a,b];score=d}
    }
  }
  return best
}
export function nameOf(s,id){
  if(!id)return ''
  if(id==='ownShop'&&s.career.shop.opened)return ct('noteShop')
  if(enabled(s)&&id===foragePoint)return mealText('pickFruit')
  if(id.startsWith('plot'))return nextJob(s.plots[Number(id.slice(4))])
  if(id==='chief'||id==='teacher')return actorName(id)
  let when=''
  if(id==='lamp')when=s.trip.stage==='done'?'done':s.trip.opened?'opened':s.night?'night':''
  if(id==='go-room')when=s.day>1?'day':ready(s)?'ready':''
  return pointLabel(s.zone,id,when)??(id.startsWith('go-')?locations[id.slice(3)]:undefined)
}
export function world(canvas,layer,{act,toast}){
  const ctx=canvas.getContext('2d',{alpha:false})
  let s,route=[],target='',camera={},signs=[],focus='',stamp='',foot=0,hudBoxes=[]
  const p={phase:-1,ride:false,action:'',elapsed:0},keys=new Set()
  const area=()=>scenes[s.zone]
  const points=()=>area().points.filter(q=>visible(s,q.id))
  const point=id=>points().find(q=>q.id===id)
  const stop=()=>{keys.clear();route=[];target='';p.phase=-1}
  function reset(state,riding=false){
    s=state
    stop()
    Object.assign(p,s.pos,{dir:s.dir,ride:riding&&s.phase==='free'&&s.zone!=='room',action:''})
    stamp=''
  }
  function closest(){
    let nearest,dist=Infinity
    for(const a of points()){
      const d=distance(a,p)
      if(d<=a.r&&d<dist){nearest=a;dist=d}
    }
    return nearest?.id||''
  }
  function animate(action,crop){
    Object.assign(p,{ride:false,action,crop,elapsed:0,dir:'right'})
    setFacing(s,p.dir)
  }
  function interact(id=closest()){
    if(!id)return toast(mapText('approach'))
    stop()
    const a=point(id)
    if(!a)return
    if(distance(a,p)>a.r+1)return walk(id)
    act(id)
  }
  function walk(id,where){
    let end=id?point(id):where
    if(!end)return
    stop()
    // 站在田垄左侧动手，给锄头和幼苗留出位置。
    if(id.startsWith('plot'))end={x:end.x-46,y:end.y+12}
    if(id&&distance(end,p)<22)return interact(id)
    route=path(p,end,s.zone,(x,y,z,pad)=>passable(z,x,y,pad))
    target=id
    if(!route.length){target='';if(id&&distance(end,p)<=end.r)interact(id)}
  }
  function tap(e){
    const worldAt={x:(e.clientX-camera.x)/camera.k,y:(e.clientY-camera.y)/camera.k}
    if(s.zone==='room'){
      const {x,y}=worldAt,{w,h}=area(),door=point('go-home')
      if(door&&y>=door.y-18&&y<=h+150&&Math.abs(x-door.x)<door.r)return walk(door.id)
      if(x<0||x>w||y<0||y>h)return
    }
    const a=points().map(q=>{
      const d=distance(worldAt,q),v=distance(worldAt,{x:q.tx,y:(q.ty+q.y)*.5})
      return {id:q.id,d:Math.min(d,v)}
    }).sort((a,b)=>a.d-b.d)[0]
    walk(a&&a.d<=50?a.id:'',worldAt)
  }
  function move(dt,vector,run){
    let {x,y}=movement(keys,vector)
    const manual=x||y
    if(manual){route=[];target=''}
    if(p.action)return
    p.running=!!run&&!p.ride
    const speed=p.ride?pace.ride:run?pace.run:pace.walk
    let stride=speed*dt
    if(route.length){
      const d=distance(route[0],p)||1
      x=(route[0].x-p.x)/d;y=(route[0].y-p.y)/d
      stride=Math.min(stride,d)
    }
    if(x||y){
      p.dir=Math.abs(x)>Math.abs(y)?x>0?'right':'left':y>0?'down':'up'
      const xx=p.x+x*stride,yy=p.y+y*stride
      if(passable(s.zone,xx,yy)){p.x=xx;p.y=yy}
      else if(passable(s.zone,xx,p.y))p.x=xx
      else if(passable(s.zone,p.x,yy))p.y=yy
      else if(route.length)stop()
      const moved=Math.hypot(p.x-s.pos.x,p.y-s.pos.y)
      p.phase=moved?Math.max(0,p.phase)+moved*(p.ride?.031:p.running?.052:.069):-1
      foot+=moved
      if(foot>49){foot=0;if(!p.ride)sound.fx('step')}
      moveTo(s,p)
    }else p.phase=-1
    if(s.zone==='home'&&s.phase==='door'&&distance(point('chief'),p)<=80)return interact('chief')
    if(manual&&(!isTown(s.zone)||s.trip.stage==='done')){
      const vector={up:-y,down:y,left:-x,right:x}
      for(const [zone,dir] of Object.entries(footways[s.zone])){
        const exit=point('go-'+zone)
        if(vector[dir]>.35&&distance(exit,p)<39)return interact(exit.id)
      }
    }
    if(route.length&&distance(route[0],p)<.65){
      route.shift()
      if(!route.length&&target){const id=target;target='';if(point(id)&&distance(point(id),p)<=point(id).r)interact(id)}
    }
  }
  function view(w,h){
    const a=area()
    if(s.zone==='room'){
      // 横屏让门垫留在快捷栏上方。窄屏保证人物大小，横向跟随到两面墙。
      const k=Math.min(h*.82/a.h,Math.max(w*.90/a.w,Math.min(.7,w/(a.w*.75))))
      const x=a.w*k<=w?(w-a.w*k)/2:clamp(w/2-p.x*k,w*.96-a.w*k,w*.04)
      const y=h*(w<h||h<=540 ? .45 : .475)-a.h*k/2
      return {k,x,y}
    }
    const k=Math.max(w/a.w,h/a.h,Math.min(w/930,h/665),Math.min(.95,Math.max(h/1000,w/960)))
    // 手机横放时，田边的村长在玩家上方，给顶栏下沿多留一点空间。
    const anchor=s.talk?.42:s.zone==='farm'&&h<=540&&w>h?.57:.53
    const x=clamp(w/2-p.x*k,w-a.w*k,0),y=clamp(h*anchor-p.y*k,h-a.h*k,0)
    return {k,x,y}
  }
  function marks(w,h,near,mobile){
    const {x,y,k}=camera
      const signature=[w,h,s.zone,s.phase,s.night,s.picked.length,s.foragedDay,focus,near,s.trip.stage,s.trip.opened,s.career.shop.opened,s.echo,s.trip.xuPhone,s.replied,s.plots.map(nextJob).join('')].join(':')
    if(signature!==stamp){
      stamp=signature
      hudBoxes=[...document.querySelectorAll('#date,.meters,#tools,#letters,#location,#intent,#packet,#dock,#pc,#interact,.vc-play [data-vkey]')].filter(n=>n.offsetWidth).map(n=>n.getBoundingClientRect())
      const importance=q=>q.id===focus?2:q.id===near?1:0
      signs=points().filter(q=>!q.id.startsWith('plot')||importance(q)).sort((a,b)=>importance(b)-importance(a))
      layer.innerHTML=signs.map(q=>{
        const id=q.id,goal=id===focus,exit=id.startsWith('go-')
        const locked=exit&&block(s,id.slice(3))
        const sym=goal?icon('pin'):locked?icon('lock'):''
        return `<button class="mark ${goal?'goal':''} ${id===near?'near':''}" data-point="${id}"><span>${sym}${nameOf(s,id)}</span></button>`
      }).join('')
      for(const el of layer.children)el._half=Math.ceil(el.offsetWidth/2)+4
    }
    const occupied=hudBoxes.slice()
    const personBox=({x:u,y:v})=>occupied.push({left:x+(u-19)*k,right:x+(u+19)*k,top:y+(v-83)*k,bottom:y+v*k})
    personBox(p)
    for(const [id,npc] of Object.entries(area().people||{}))if(visible(s,id))personBox(npc)
    for(let i=0;i<signs.length;i++){
      const q=signs[i],el=layer.children[i],goal=q.id===focus
      let sx=x+q.tx*k,sy=y+q.ty*k
      const plot=q.id.startsWith('plot')
      if(plot){
        sy=y+q.y*k-60*k
        if(Math.abs(p.x-q.x)<65&&Math.abs(p.y-q.y)<65){
          if(Math.abs(p.x-q.x)<32)sy=y+q.y*k+40*k
          else sx+=(p.x<q.x?1:-1)*26
        }
      }
      el.hidden=!goal&&(sx<-4||sx>w+4||sy<-55||sy>h-16)
      if(el.hidden)continue
      const lo=el._half
      const at=labelPosition(sx,sy,w,h,lo,occupied)
      if(!at&&!goal){el.hidden=true;continue}
      const [px,py]=at||labelPosition(sx,sy,w,h,lo,hudBoxes)||[w/2,h/2]
      const edge=px!==sx||py!==sy
      occupied.push({left:px-lo,right:px+lo,top:py-21,bottom:py+21})
      el.classList.toggle('edge',edge&&goal)
      if(goal){
        const arrow=edge&&Math.hypot(px-sx,py-sy)>24
        if(el.dataset.arrow!==String(arrow)){
          el.dataset.arrow=arrow
          el.querySelector('svg').outerHTML=icon(arrow?'arrow':'pin')
        }
        if(arrow)el.querySelector('svg').style.rotate=Math.atan2(sy-py,sx-px)+'rad'
      }
      el.style.left=px+'px';el.style.top=py+'px'
      el.style.zIndex=goal?'3':near===q.id?'2':'1'
    }
  }
  function draw(t,dt,reduced,mobile,goal){
    focus=goal
    if(p.action){p.elapsed+=dt;if(p.elapsed>castTiming.motion)p.action=''}
    const w=innerWidth,h=innerHeight,dpr=Math.min(devicePixelRatio||1,mobile?1.6:2)
    if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)
    }
    // 最后两句把视线移到门外，回看当初修好的那扇窗。实际角色仍在桌前。
    if(s.talk==='lit'&&hasCue(s,'windowLit')){
      const scale=Math.max(w/890,h/585)
      ctx.setTransform(scale*dpr,0,0,scale*dpr,(w*.5-455*scale)*dpr,(h*.39-321*scale)*dpr)
      drawScene(ctx,{...s,zone:'home',night:true},{...p,x:-200,y:-200},t,reduced)
      return
    }
    camera=view(w,h)
    const {x,y,k}=camera
    ctx.setTransform(k*dpr,0,0,k*dpr,x*dpr,y*dpr)
    drawScene(ctx,s,p,t,reduced)
    if(route.length){
      ctx.save()
      ctx.strokeStyle='#fff7cedb';ctx.lineWidth=4/k;ctx.lineCap='round'
      ctx.setLineDash([2/k,10/k]);ctx.beginPath();ctx.moveTo(p.x,p.y)
      route.forEach(q=>ctx.lineTo(q.x,q.y));ctx.stroke()
      const last=route.at(-1)
      ctx.setLineDash([]);ctx.beginPath();ctx.ellipse(last.x,last.y,11,6,0,0,Math.PI*2);ctx.stroke()
      ctx.restore()
    }
    if(!layer.hidden)marks(w,h,closest(),mobile)
  }
  return {reset,move,draw,stop,tap,interact,walk,animate,keys,p,closest,reflow:()=>{stamp=''}}
}
