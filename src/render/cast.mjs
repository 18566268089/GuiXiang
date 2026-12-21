import {morningCue} from '../systems/story/morning.mjs'
import {cropCatalog} from '../data/catalog.mjs'
// 新版的场景人物以身份取画，动作原画和立绘统一锚在两脚之间。下蹲、探身不拉长到站姿高度。
import {drawCrop} from '../shared/artwork.mjs'
import {frames} from './cast-frames.mjs'
import {dialogue} from '../systems/story/story.mjs'

const {sin,cos,PI,abs}=Math
// 每帧以原画宽度的百分比指定落脚位置，最后一项是实际画高。
const poses={
  noodles:{
    work:[[2.4,'stationfolk',0,50,81],[1.4,'platform',3,49,82],[2.2,'stationfolk',3,36,79],[1.6,'platform',0,49,82],[1.2,'stationfolk',1,46,82]],
    listen:['platform',1,53,82],speak:['platform',2,34,78]
  },
  driver:{
    work:[[2.5,'platform',7,45,80],[1.7,'platform',4,48,80],[1.8,'stationfolk',5,47,79],[3.4,'platform',5,48,80]],
    listen:['platform',4,49,80],speak:['platform',6,32,80]
  },
  market:{
    work:[[2.3,'stationfolk',9,39,74],[1,'platform',9,41,72],[2.6,'stationfolk',8,39,56],[1.9,'stationfolk',9,39,74],[1.5,'platform',11,50,77]],
    listen:['platform',8,50,77],speak:['platform',10,34,75]
  },
  chief:{
    work:[[2.6,'villagefolk',0,43,76],[1.8,'villagefolk',1,40,71],[3.3,'neighbors',3,51,78]],
    listen:['homecoming',1,49,78],speak:['villagefolk',0,43,76]
  },
  teacher:{
    work:[[3.3,'villagefolk',4,45,80],[1.4,'villagefolk',5,41,80],[3.6,'villagefolk',4,45,80],[2.3,'neighbors',7,40,75]],
    listen:['neighbors',7,40,75],speak:['homecoming',7,56,80]
  },
  hardware:{
    work:[[2.3,'villagefolk',8,46,82],[1.6,'villagefolk',9,45,82],[2.5,'neighbors',11,46,81],[1.6,'neighbors',8,54,82]],
    listen:['neighbors',10,49,82],speak:['neighbors',9,31,82]
  },
  tailor:{
    work:[[2.1,'villagefolk',12,47,77],[1.5,'villagefolk',13,37,77],[1.9,'villagefolk',12,47,77],[1.5,'neighbors',13,33,76]],
    listen:['neighbors',12,56,77],speak:['neighbors',14,32,76]
  },
  tea:{
    work:[[2.4,'riverfolk',12,50,54],[2.1,'riverfolk',13,50,58],[1.9,'riverfolk',14,50,58],[2.8,'riverfolk',13,50,58]],
    listen:['riverfolk',13,50,58],speak:['riverfolk',15,43,58]
  },
  books:{
    work:[[3.1,'riverfolk',8,40,78],[1.7,'riverfolk',9,40,78],[2.2,'riverfolk',8,40,78],[1.6,'riverfolk',10,39,78]],
    listen:['riverfolk',9,40,78],speak:['riverfolk',10,39,78]
  },
  ferry:{
    work:[[3.4,'riverfolk',0,39,81],[1.7,'riverfolk',1,26,78],[3,'riverfolk',3,43,81],[1.3,'riverfolk',0,39,81]],
    listen:['riverfolk',3,43,81],speak:['riverfolk',2,43,81]
  },
  cargoShed:{
    work:[[1.9,'riverfolk',4,38,58],[1.1,'riverfolk',5,36,71],[2.6,'riverfolk',6,46,80],[1.1,'riverfolk',5,36,71],[1.7,'riverfolk',4,38,58],[2.3,'riverfolk',7,48,82]],
    listen:['riverfolk',7,48,82],speak:['riverfolk',6,46,80]
  }
}
const roles={chief:'村长',teacher:'许知书',driver:'司机',noodles:'陈川',market:'收菜人'}
const talks={
  chief:['door','morning','field','seed','water','taught','farmer','kettle','chiefCall'],
  teacher:['teacher','echo','gift','reply','chat','rod','wet','porridge'],
  driver:['outward','returning'],noodles:['parcel','request','address','kitchenVisit','chenChat'],
  market:['ledger','bazaar']
}
export const partner=(s,id)=>!!s.talk&&(s.talk===id||!!talks[id]?.includes(s.talk))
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
function scenePose({talk,line}){
  switch(talk){
    case 'door':
      if(line===0)return ['homecoming',0,35,77]
      if(line===7||line===9)return ['homecoming',3,26,78]
      break
    case 'morning':{
      const action=morningCue(line,'chief')
      if(action==='offerSeeds')return ['homecoming',2,31,75]
      if(action==='pointToSoil')return ['villagefolk',1,40,71]
      break
    }
    case 'field':case 'seed':case 'water':return ['villagefolk',1,40,71]
    case 'teacher':
      if(line===0)return ['homecoming',4,32,55]
      if(line===1)return ['homecoming',5,38,70]
      if([2,3,4,10].includes(line))return ['homecoming',6,49,80]
      break
    case 'outward':if(line===5)return ['stationfolk',7,26,79];break
    case 'parcel':if(line===8)return ['stationfolk',0,50,81];break
    case 'hardware':if(line===1)return ['neighbors',8,54,82];break
    case 'kitchenVisit':if(line===0)return ['stationfolk',3,36,79];break
    case 'bazaar':if(line===0)return ['stationfolk',8,39,56];break
  }
}
export function resident(c,s,p,npc,id,t){
  const set=poses[id],{x,y}=npc
  const engaged=partner(s,id)
  const close=Math.hypot(x-p.x,y-p.y)<105
  const reach=s.talk==='teacher'&&s.line===0
  const left=engaged||close?!reach&&p.x<x:['tailor','books','market','noodles'].includes(id)
  let pose=held(set.work,t)
  if(engaged){
    pose=scenePose(s)||(talking(s)===(npc.speaker||roles[id])?set.speak:set.listen)
  }else if(close){
    // 人在摊前多站一会儿，街坊也会换个姿势或接着干活。
    const beat=t%7
    if(beat<4.2)pose=set.listen
    else if(beat<5.4)pose=set.speak
  }
  shadow(c,x,y,id==='tea'?19:15)
  draw(c,x,y,left,pose)
}

export function passer(c,x,y,t){
  shadow(c,x,y)
  // 脚步跟随石板路上的位移，转身时速度自然放缓。
  const i=Math.floor((x-887)/18)%4
  draw(c,x,y,sin(t*.34)>0,['stationfolk',12+i,50,75],i%2?1:0)
}
export function pavilion(c,t){
  shadow(c,736,858,19)
  draw(c,736,858,false,held([[1.6,'streetlife',10,46,56],[1.4,'streetlife',8,46,57],[3.4,'streetlife',9,46,57],[1.2,'streetlife',8,46,57],[2.1,'streetlife',11,46,57]],t))
}
export function companion(c,x,y,left,xu,phase){
  const step=phase<0?1:[0,1,2,1][Math.floor(phase*2/PI)%4]
  shadow(c,x,y)
  draw(c,x,y,left,['neighbors',(xu?4:0)+step,step===1?35:45,xu?79:78])
}

export function children(c,x,y,hop,t){
  if(x!==null){
    shadow(c,x,y,11)
    const i=abs(cos(t*.63))<.21?3:hop>.54?1:hop>.24?2:0
    draw(c,x,y,cos(t*.63)<0,['streetlife',i,50,i===3?54:51],hop*11)
  }else{
    shadow(c,684,838,11)
    draw(c,684,838,false,held([[2.1,'streetlife',4,50,52],[1.1,'streetlife',5,60,52],[2.7,'streetlife',6,55,52],[1.2,'streetlife',7,59,37]],t))
  }
}

const idle={
  side:[[5.3,'xiaoman',5],[1.7,'steps',10],[2.8,'xiaoman',5],[1.1,'steps',11,46,80]],
  down:[[6.1,'xiaoman',0],[1.2,'steps',2,55,80],[2.3,'steps',3],[3.3,'xiaoman',0]],
  up:[[5.2,'xiaoman',10],[1.2,'steps',6,42,81],[4,'xiaoman',10],[2.3,'steps',7]]
}
const walk={
  side:[['xiaoman',6],['xiaoman',7],['steps',8,46],['xiaoman',9]],
  up:[['xiaoman',11],['xiaoman',12],['steps',4,55],['steps',5]],
  down:[['xiaoman',1],['xiaoman',2],['steps',0],['steps',1]]
}
const run={
  side:[['homeward',0,46,78],['homeward',1,56,80],['homeward',2,47,76],['homeward',3,51,80]],
  up:[['homeward',6],['xiaoman',12],['homeward',7],['steps',5]],
  down:[['homeward',4],['xiaoman',2],['homeward',5],['steps',1]]
}
// 正背面共用上身时，单独取脚步帧。行李始终留在同一只手，骑车时保留车把和挎包的方向。
function stride(c,p,pose,lift,dir,step,bag,carrying){
  const up=dir==='up',bike=p.ride,loaded=bag||carrying
  const reverse=bike?step>=2:up?p.running&&!loaded&&step===2:step===1||step===2
  if(!loaded&&!reverse)return draw(c,p.x,p.y,false,pose,lift)
  const legs=loaded?walk[dir][step]:pose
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
  const f=p.elapsed/.57
  if(p.action==='hoe')return f<.16?['journey',0,34,79]:f<.38?['journey',1,34,83]:
    f<.72?['journey',2,32,68]:['journey',3,31,77]
  if(p.action==='water')return f<.2||f>.86?['journey',4,31,81]:['journey',5,29,74]
  if(p.action==='sow')return f<.13?['fieldwork',0,48,79]:f<.33||f>.88?['fieldwork',1,42,68]:
    f<.57?['fieldwork',2,35,56]:['fieldwork',3,35,54]
  if(p.action==='gather')return f<.2||f>.86?['homeward',10,45,77]:['homeward',11,35,59]
  if(p.action==='harvest'){
    if(f<.18)return ['fieldwork',1,42,68]
    const low=f<.62
    const action=cropCatalog[p.crop].harvestAction
    if(action==='pickChoy')return low?['journey',6,30,55]:['journey',7,39,80]
    const offset=action==='pullRadish'?4:6
    return ['fieldwork',low?offset:offset+1,low?36:39,low?56:80]
  }
}
export function player(c,s,p,t,carrying,bag){
  const dir=p.dir==='left'||p.dir==='right'?'side':p.dir
  const left=p.dir==='left',moving=p.phase>=0
  const step=moving?Math.floor(p.phase*2/PI)%4:0
  const pass=step%2
  let pose=work(p),lift=0
  if(!pose){
    if(p.ride){
      pose=['journey',dir==='up'?11:dir==='down'?10:8+Math.floor(step/2),50,87]
    }else if(bag||carrying){
      const base=bag?'fieldwork':'homeward'
      if(dir==='side')pose=bag?['fieldwork',moving&&!pass?10:9,49,82]:
        ['homeward',moving&&!pass?13:12,moving&&!pass?45:30,81]
      else pose=[base,bag?dir==='up'?11:8:dir==='up'?15:14,bag?dir==='up'?39:65:50,82]
      lift=moving?pass*1.8:0
    }else if(moving){
      pose=(p.running?run:walk)[dir][step]
      lift=p.running?(pass?0:4):pass*1.4
    }else if(s.talk&&dir==='side'){
      const who=talking(s)
      if(s.talk==='teacher'&&s.line===0)pose=['homeward',10,45,77]
      else if(who==='心里话')pose=['steps',11,46,80]
      else pose=who==='我'?['homeward',9,31]:['homeward',8]
    }else pose=idle[dir]?held(idle[dir],t):['xiaoman',0]
  }
  shadow(c,p.x,p.y,p.ride&&dir==='side'?38:16)
  if(moving&&!p.action&&dir!=='side')stride(c,p,pose,lift,dir,step,bag,carrying)
  else draw(c,p.x,p.y,left,pose,lift)
  if(p.action==='water'&&p.elapsed>.11&&p.elapsed<.49){
    c.save();c.fillStyle='#b5e6ef'
    for(let i=0;i<7;i++){
      const k=(p.elapsed*3+i/7)%1
      c.beginPath();c.ellipse(p.x+31+k*12,p.y-23+22*k*k,1,1.8,-.55,0,PI*2);c.fill()
    }
    c.restore()
  }
}
