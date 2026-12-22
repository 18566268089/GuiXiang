import {morningCue} from '../systems/story/morning.mjs'
import {cropCatalog} from '../data/catalog.mjs'
// 新版的场景人物以身份取画，动作原画和立绘统一锚在两脚之间。下蹲、探身不拉长到站姿高度。
import {drawCrop} from '../shared/artwork.mjs'
import {frames} from './cast-frames.mjs'
import {dialogue} from '../systems/story/story.mjs'
import {currentCue,partnerOf} from '../systems/story/conversations.mjs'
import {actorName} from '../data/actors.mjs'
import {motion,playerMotion,castTiming} from '../data/animation.mjs'

const {sin,cos,PI,abs}=Math
export const partner=(s,id)=>!!s.talk&&partnerOf(s.talk)===id
const talking=s=>s.talk&&dialogue[s.talk]?.(s)[s.line]?.[0]
function held(sequence,t){
  const total=sequence.reduce((sum,pose)=>sum+pose[0],0)
  let at=t%total
  for(const [duration,...pose] of sequence)if((at-=duration)<0)return pose
  return sequence[0].slice(1)
}

function shadow(c,x,y,r=16){
  c.save()
  c.fillStyle='#5d3f2736'
  c.beginPath();c.ellipse(x-1,y-1,r,r*.24,0,0,2*PI);c.fill()
  c.fillStyle='#50301927'
  c.beginPath();c.ellipse(x-1,y-1,r*.63,r*.13,0,0,2*PI);c.fill()
  c.restore()
}
function draw(c,x,y,left,[name,index,anchor=50,height=81],lift=0){
  const {sheet,frames:rects}=frames[name],rect=rects[index]
  const width=height*rect[2]/rect[3]
  c.save()
  c.translate(x,y+1-lift)
  if(left)c.scale(-1,1)
  c.imageSmoothingEnabled=true
  c.imageSmoothingQuality='high'
  drawCrop(c,sheet,...rect,-width*anchor/100,-height,width,height)
  c.restore()
}

// 只在特定台词里用的动作，停在这一句时不反复拿出纸船或递种子。
function scenePose(s){
  const cue=s.talk==='morning'?morningCue(s.line,'chief'):currentCue(s)
  return cue?motion(cue)[0]:undefined
}
export function resident(c,s,p,npc,id,t){
  const {x,y}=npc
  const engaged=partner(s,id)
  const close=Math.hypot(x-p.x,y-p.y)<castTiming.nearRadius
  const reach=s.talk==='teacher'&&currentCue(s)==='reachBoat'
  const left=engaged||close?!reach&&p.x<x:['tailor','books','market','noodles'].includes(id)
  let pose=held(motion('work',id),t)
  if(engaged){
    pose=scenePose(s)||(talking(s)===actorName(id)?motion('speak',id)[0]:motion('listen',id)[0])
  }else if(close){
    // 人在摊前多站一会儿，街坊也会换个姿势或接着干活。
    const beat=t%castTiming.nearCycle
    if(beat<castTiming.listenEnd)pose=motion('listen',id)[0]
    else if(beat<castTiming.speakEnd)pose=motion('speak',id)[0]
  }
  shadow(c,x,y,id==='tea'?19:15)
  draw(c,x,y,left,pose)
}

export function passer(c,x,y,t){
  shadow(c,x,y)
  // 脚步跟随石板路上的位移，转身时速度自然放缓。
  const i=Math.floor((x-887)/18)%4
  draw(c,x,y,sin(t*.34)>0,motion('passer')[i],i%2?1:0)
}
export function pavilion(c,t){
  shadow(c,736,858,19)
  draw(c,736,858,false,held(motion('pavilion'),t))
}
export function companion(c,x,y,left,xu,phase){
  const step=phase<0?1:Math.floor(phase*2/PI)%4
  shadow(c,x,y)
  draw(c,x,y,left,motion(xu?'teacherCart':'chiefCart')[step])
}

export function children(c,x,y,hop,t){
  if(x!==null){
    shadow(c,x,y,11)
    const i=abs(cos(t*.63))<.21?3:hop>.54?1:hop>.24?2:0
    draw(c,x,y,cos(t*.63)<0,motion('children')[i],hop*11)
  }else{
    shadow(c,684,838,11)
    draw(c,684,838,false,held(motion('playground'),t))
  }
}

// 正背面共用上身时，单独取脚步帧。行李始终留在同一只手，骑车时保留车把和挎包的方向。
function stride(c,p,pose,lift,dir,step,bag,carrying){
  const up=dir==='up',bike=p.ride,loaded=bag||carrying
  const reverse=bike?step>=2:up?p.running&&!loaded&&step===2:step===1||step===2
  if(!loaded&&!reverse)return draw(c,p.x,p.y,false,pose,lift)
  const legs=loaded?playerMotion('walk'+dir)[step]:pose
  const dx=bike?0:loaded?(up?[1,1,-1,-1]:[-1,0,1,-1])[step]:up?-4:0
  const end=p.y+1-lift,split=end-(bike?35:bag?25:loaded?29:p.running&&step===2?29:22)
  function mask(){
    const l=p.x-(bag&&!up?6:22),r=p.x+(bag&&up?7:22)
    c.moveTo(l,split);c.lineTo(r,split)
    c.lineTo(r,end-11);c.lineTo(p.x+22,end-9);c.lineTo(p.x+22,end+1)
    c.lineTo(p.x-22,end+1);c.lineTo(p.x-22,end-9);c.lineTo(l,end-11)
    c.closePath()
  }
  c.save()
  c.beginPath()
  c.rect(p.x-30,p.y-94,60,100)
  mask()
  c.clip('evenodd')
  draw(c,p.x,p.y,false,pose,lift)
  c.restore()
  c.save()
  c.beginPath();mask();c.clip()
  draw(c,p.x+dx,p.y,reverse,legs,lift)
  c.restore()
}
// 动作进度由当前交互控制，自然时钟暂停或读档不会把某个姿势写进存档。
function work(p){
  if(!p.action)return
  if(p.action==='eat')return playerMotion('thought')[0]
  const key=p.action==='harvest'?cropCatalog[p.crop].harvestAction:p.action
  const poses=playerMotion(key),progress=p.elapsed/castTiming.motion
  return (poses.find(([until])=>progress<until)??poses.at(-1)).slice(1)
}
export function player(c,s,p,t,carrying,bag){
  const dir=p.dir==='left'||p.dir==='right'?'side':p.dir
  const left=p.dir==='left',moving=p.phase>=0
  const step=moving?Math.floor(p.phase*2/PI)%4:0
  const pass=step%2
  let pose=work(p),lift=0
  if(!pose){
    if(p.ride){
      pose=playerMotion('ride'+dir)[step]
    }else if(bag||carrying){
      const frames=playerMotion((bag?'bag':'box')+dir)
      pose=frames[dir==='side'&&moving&&!pass?1:0]
      lift=moving?pass*1.8:0
    }else if(moving){
      pose=playerMotion((p.running?'run':'walk')+dir)[step]
      lift=p.running?(pass?0:4):pass*1.4
    }else if(p.leasePose){
      pose=playerMotion(p.leasePose==='listen'?'speak':'listen')[0]
    }else if(s.talk&&dir==='side'){
      const who=talking(s)
      if(s.talk==='teacher'&&currentCue(s)==='reachBoat')pose=playerMotion('reachBoat')[0]
      else if(who===actorName('thought'))pose=playerMotion('thought')[0]
      else pose=playerMotion(who===actorName('player')?'speak':'listen')[0]
    }else pose=held(playerMotion('idle'+dir),t)
  }
  shadow(c,p.x,p.y,p.ride&&dir==='side'?38:16)
  if(moving&&!p.action&&dir!=='side')stride(c,p,pose,lift,dir,step,bag,carrying)
  else draw(c,p.x,p.y,left,pose,lift)
  if(p.action==='eat'){
    const lift=Math.sin(PI*p.elapsed/castTiming.motion)
    c.save()
    c.translate(p.x+15,p.y-44-lift*9)
    c.fillStyle='#f9edc8'
    c.strokeStyle='#996443';c.lineWidth=1
    c.beginPath();c.arc(0,0,8,0,PI);c.fill();c.stroke()
    c.beginPath();c.ellipse(0,0,8,2,0,0,2*PI);c.fillStyle='#e9ba64';c.fill();c.stroke()
    c.strokeStyle='#537384';c.beginPath();c.arc(0,-5,9,.8,PI-.8);c.stroke()
    c.restore()
  }
  if(p.action==='water'&&p.elapsed>castTiming.sprayStart&&p.elapsed<castTiming.sprayEnd){
    c.save();c.fillStyle='#b5e6ef'
    for(let i=0;i<7;i++){
      const k=(p.elapsed*3+i/7)%1
      c.beginPath();c.ellipse(p.x+31+k*12,p.y-23+22*k*k,1,1.8,-.55,0,PI*2);c.fill()
    }
    c.restore()
  }
}
