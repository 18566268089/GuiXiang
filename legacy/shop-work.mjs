import {workshop as W} from './business-data.mjs'

// Same coordinates for mouse, touch, drawing and keyboard. No timer or failure penalty.
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n))
export const doors=['street','market','tea']
export const anchors=[160,360,560]
const gateLevels=[242,106,174]
const cutPoints=[248,460,350]
export const weavePath=[[166,207],[305,139],[432,211],[560,147]]
// Different materials dictate the route. The visible marks are also the actual hit targets.
const patterns={
  sow:[[144,163],[278,212],[410,157],[555,210]],
  vine:[[326,271],[258,201],[433,169],[329,99]],
  stitch:[[124,209],[235,142],[350,209],[463,142],[576,209]],
  linen:[[186,243],[183,103],[527,103],[534,243]],
  join:[[150,120],[311,126],[319,237],[548,237]],
  print:[[217,123],[492,123],[490,241],[215,241]],
  press:[[356,95],[214,186],[356,267],[499,186]],
  fold:[[174,241],[360,91],[547,241],[319,241]],
  pot:[[224,98],[358,234],[494,98]],
  weave:weavePath
}
const guidance={
  sow:'按亮点划过土坑，沿垄点种',vine:'从根往上，绕着竹架牵蔓',
  stitch:'跟着亮点穿针，一上一下收紧布边',linen:'沿着床边从左下角开始，抹平床单',
  join:'沿发亮的榫槽滑动，推木条入槽',print:'顺着边角滑动，让染布贴平印板',
  press:'按顺序压住花瓣，让花贴平',fold:'沿着三角折痕划过，收好最后一边',
  pot:'顺着花茎划出一个 V，收进瓶口',
  shade:'左右拉棚布，遮到绿色标记时松开',light:'左右转动灯芯，调到客人要的亮度',
  glaze:'拖着釉刷向右涂，涂到青色刻线就松手'
}
export function workshopGame(q,view){
  const {id,mode,row}=q
  const index=!row||row.base?q.index:id==='inn'?W.layout.indexOf(row.layout):
    id==='garden'?row.family==='水生'?1:row.family==='菌类'?2:0:q.index%3
  let task
  if(id==='garden')task=mode==='harvest'?'harvest':'gate'
  if(id==='inn')task=mode==='tea'?'tea':'desk'
  if(id==='craft')task=index===1&&view.scraps?'weave':'cut'
  if(id==='flower')task=index===0?'wrap':'arch'
  if(mode==='order'&&row&&!row.base)task=row.task
  const pattern=patterns[task]
  const route=pattern&&row&&!row.base&&q.index%2===1&&task!=='vine'&&task!=='linen'&&task!=='weave'?
    pattern.map(([x,y])=>[720-x,y]):pattern
  const target=route?route.at(-1)[0]:{shade:310+q.index%4*75,light:215+q.index%4*95,glaze:331+q.index%3*92,gate:mode==='water'?106:gateLevels[index],desk:anchors[index],cut:cutPoints[index],
    tea:435,harvest:585,arch:360,wrap:500,weave:166}[task]
  const aligned=view.layout===W.layout[index]
  const old=anchors[W.layout.indexOf(view.layout)]
  const waterline=q.wet?(target<130?192:103):(target>220?139:266)
  const start=route?route[0][0]:{shade:123,light:110,glaze:109,gate:waterline,desk:aligned?(index===0?510:110):old||(index===1?184:360),cut:145,tea:170,
    harvest:120,arch:360,wrap:190,weave:166}[task]
  return {task,target,start,route,product:q.index,value:start,x:start,y:104,index,aligned,pressed:false,
    completed:false,mode,step:0,progress:0,error:'',door:doors[1],held:false}
}
export function instruction(g){
  const labels={
    gate:'上下拖动木闸，让水位停在绿色刻度，再松开',
    harvest:'从最左一棵向右划过田垄，把收成装上车',
    desk:g.aligned?'顺着木地板拖动行李，放到原来的桌旁':'左右挪动小桌，移进虚线框后松手',
    tea:'向右倾茶壶，水面到青花刻线时松手',
    cut:'沿竹节旁的虚线，从上往下划一刀',
    weave:'按亮点走向，连续划过四根竹篾',
    wrap:'拖动花头转向右边的虚线圈，顺势包进纸筒',
    arch:'拖动花头，松手挂上你选的屋檐'
  }
  return g.error||guidance[g.task]||labels[g.task]
}
export const keyHint=g=>g.route?'按住右方向键沿亮点推进':({
  cut:'方向键对准竹节，按 E 落刀',weave:'按住右方向键编织',gate:'上下移动，E 合闸',
  harvest:'按住右方向键收割',tea:'左右倾壶，E 放下',desk:'左右移动，E 放下',
  arch:'左右选门，E 挂花',wrap:'左右调朝向，E 扎花'
})[g.task]||'左右调节，按 E 确认'
const radii={shade:43,light:43,glaze:45,gate:33,desk:55,tea:38,cut:52,wrap:58}
function position(g,x,y){
  if(g.task==='gate')return clamp(y,72,276)
  if(g.task==='arch'){
    const i=Math.round(clamp((x-160)/200,0,2))
    g.door=doors[i]
    return anchors[i]
  }
  return clamp(x,100,621)
}
function move(g,x,y){
  g.x=x
  g.y=y
  if(g.route){
    const [tx,ty]=g.route[g.step]||[]
    if(Math.hypot(x-tx,y-ty)<=76)g.step++
    g.progress=g.step/g.route.length
    return
  }
  g.value=position(g,x,y)
  if(g.task==='cut'){
    if(g.top && Math.abs(g.target-x)<=radii.cut)
      g.progress=Math.max(g.progress,clamp((y-g.initial)/115,0,1))
  }
  if(g.task==='harvest'&&g.top&&y>=90)g.progress=Math.max(g.progress,clamp((x-145)/398,0,1))
}
export function onGesture(g,phase,x,y){
  if(g.completed)return
  if(phase==='cancel'){
    g.pressed=false
    g.step=g.progress=0
    return
  }
  if(phase==='start'){
    g.pressed=true
    g.error=''
    g.step=g.progress=0
    g.initial=y
    g.down=[x,y]
    g.top=g.task==='harvest'?x<=225:y<=173&&Math.abs(x-g.target)<87
  }
  if(!g.pressed)return
  move(g,x,y)
  if(phase!=='end')return
  g.pressed=false
  const travel=Math.hypot(x-g.down[0],y-g.down[1])
  if(g.task==='cut'||g.route||g.task==='harvest'){
    g.completed=g.progress>=1
    if(!g.completed)g.error={cut:'从虚线顶端往下划，刀锋要过竹节。',weave:'从左边的亮点起，一笔连到右边。',harvest:'从左边第一棵开始，一直划到最右边。'}[g.task]||'从第一处亮点起笔，一口气划完再松开。'
  }else if(travel<15)g.error='按住拖动一小段，再松开。'
  else if(g.task==='arch'||Math.abs(g.target-g.value)<=radii[g.task])g.completed=true
  else g.error='还差一点，移到发亮的记号处松手。'
}
export function onWorkKey(g,key){
  if(g.completed)return
  const sign=['ArrowLeft','ArrowUp','a','w'].includes(key)?-1:['ArrowRight','ArrowDown','d','s'].includes(key)?1:0
  const enter=[' ','e','Enter'].includes(key)
  if(!sign&&!enter)return
  g.error=''
  if(g.route||g.task==='harvest'){
    if(!sign){g.error=keyHint(g);return}
    if(g.route){
      g.step=clamp(g.step+sign,0,g.route.length)
      g.progress=g.step/g.route.length
    }else g.progress=clamp(g.progress+sign*.125,0,1)
    g.value=145+398*g.progress
    g.completed=g.progress>=1
    return
  }
  if(sign){
    g.held=true
    const p=g.value+sign*(g.task==='arch'?200:25)
    g.value=position(g,p,p)
  }
  if(enter){
    if(g.task==='arch'||Math.abs(g.target-g.value)<=radii[g.task]){
      g.progress=1
      g.completed=true
    }else g.error=keyHint(g)
  }
}
