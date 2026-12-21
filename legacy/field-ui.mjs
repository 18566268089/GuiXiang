import {cropStyle,frameStyle,toolIndex,url} from './artwork.mjs'
import {sites} from './terrain.mjs'
import {roomView} from './travel-rooms.mjs'
import {drawing,bindGoodsArt} from './satchel.mjs'

// 原图上的安全裁切区。手机包继续用同样的相对坐标，按需加载，避免增加进镇等待。
const frames=[
 [3,8,352,369],[385,20,315,347],[727,39,330,318],[1086,6,357,359],
 [3,389,350,320],[368,376,352,337],[737,367,338,349],[1081,378,362,332],
 [13,729,344,338],[364,733,348,333],[718,728,335,339],[1084,730,358,330]
]
function art(key,i){
 const style=key==='encounters'?cropStyle(frames[i],1448,1086):frameStyle(key,i)
 return '<i aria-hidden="true" class="fieldSprite" data-art="'+key+'" style="'+style+'background-image:var(--field-'+key+')"></i>'
}
const tool=i=>art('encounters',i)
const mapView={alley:'home',pond:'river',orchard:'farm',willow:'market',kiln:'street',terrace:'farm',valley:'woods',coast:'river',county:'square',island:'river'}
const sitesByName=Object.keys(sites)
function scenery(kind,id,s){
 if(id==='craft')return ['benchTop',1,1,0]
 if(id==='fish'||id==='river')return ['activities',1,2,0]
 if(kind==='bench')return ['activities',1,2,1]
 const area=kind==='repair'?s.walk.area:id
 if(kind==='place'||mapView[id]||kind==='repair'&&!s.walk.room)return ['places',2,4,Math.max(0,sitesByName.indexOf(mapView[area]||area))]
 const n=roomView(s.walk.room||id)
 return [n<4?'rooms':'innerViews',2,2,n%4]
}
function backdrop(kind,id,s){
 const [name,cols,rows,n]=scenery(kind,id,s)
 const ratio=rows===cols&&cols===2?1.5:2
 return '<div class="fieldWindow" aria-hidden="true" style="--ratio:'+ratio+'"><div class="fieldView" data-art="'+name+'" style="background-image:var(--field-'+name+');background-size:'+100*cols+'% '+100*rows+'%;background-position:'+100*(n%cols)+'% '+100*Math.floor(n/cols)/Math.max(rows-1,1)+'%"></div></div>'
}
const gear={store:0,flowers:3,workshop:7,craft:7,fish:8}
const delayed={pottery:['陶茶盏','荷叶碟'],greenhouse:['番茄','野花'],nursery:['时蔬','南瓜']}
function object(kind,id,o,i,s){
 if(kind==='repair')return tool(7)
 if(kind==='decor')return art('furniture',o.furniture??s.home.deco.at(-1).i)
 if(o.menu in gear)return tool(gear[o.menu])
 if(o.festival)return drawing('花灯')
 const material=Object.keys(o.needs||{})[0]
 switch(id){
  case 'market':return tool(o.icon==='food'?2:1)
  case 'fish':return tool(8+i)
  case 'craft':return tool(4+i)
  case 'cook':return o.product?drawing(o.product):art(o.needs?.面粉?'meals':'supperPrep',o.needs?.面粉?3:2)
  case 'street':return o.icon==='camera'?art('hobbies',0):o.time?tool(0):art('hobbies',6)
  case 'river':return o.product?drawing(o.product):art('furniture',8)
  case 'tea':return o.icon==='chat'?art('hobbies',3):o.icon==='work'?tool(11):drawing('陶茶盏')
  case 'square':return material?drawing(material):o.energy?art('benches',5):art('hobbies',2)
  case 'farm':if(o.icon==='work')return art('tradeProps',2);break
  case 'alley':if(!i)return drawing('陶茶盏');break
  case 'pond':if(o.play)return tool(8);break
  case 'island':if(i)return art('benches',3);break
  case 'depot':if(i)return tool(11);break
  case 'theatre':if(!i)return art('benches',5);break
  case 'sail':if(i)return drawing('竹笼灯');break
  case 'attic':return drawing(o.product||material)
 }
 if(o.product)return drawing(o.product)
 if(delayed[id])return drawing(delayed[id][i])
 if(o.icon==='book')return art('furniture',3)
 if(material)return drawing(material)
 if(id in toolIndex)return art('benches',toolIndex[id])
 return art('hobbies',6)
}

const hints={
 market:'去红棚下买菜，或挑一件别的事做。',craft:'拿起工具，先看看手边的材料。',cook:'挑一道想做的，看看还缺哪样。',fish:'选好钓具就下竿，中途收手不扣材料。',
 decor:'拿起一件到屋里找地方，放好才付钱。',attic:'选一件，连同今天的手记一起收好。'
}
const prompts={cook:'下厨',craft:'动手做',decor:'拿去摆放',attic:'放进箱子'}

// 点未决的物件只更新桌边的便签。进下一处，以及已经标明消耗的单一操作沿用原事件委派。
export function renderField({layer,sp,s,id,nested,scroll,esc,icon,costNote,unavailable,clk,tap}){
 const {kind,shelf}=sp.encounter,items=sp.items||[],count=items.length
 const full=id==='attic'&&count>6,compact=count>3
 const instant=o=>o.menu||id==='fish'||count===1&&!(kind==='visit'&&id==='attic'&&o.needs)
 const single=count===1
 const command=(cmd,label)=>'<button type="button" data-cmd="'+cmd+'" aria-label="'+label+'" title="'+label+'">'+icon(cmd)+'</button>'
 const meta=o=>[o.desc,costNote(o)].filter(Boolean).map(esc).join('　')
 const badge=o=>o.menu?icon('arrow'):unavailable(o)&&!instant(o)?'<em>!</em>':''
 const detail=o=>[o.desc,costNote(o)].filter(Boolean).map(t=>t.split(' · ').map(part=>'<span>'+esc(part)+'</span>').join(' · ')).join('<br>')
 function choice(o,i){
  const direct=instant(o),no=unavailable(o)
  const caption=direct&&!o.menu?'<small>'+detail(o)+'</small>'+(no?'<small class="reason">'+esc(no)+'</small>':''):''
  const label=full?Object.keys(o.needs||{})[0]||o.label:o.label
  const mark=direct?no?' disabled':'':' data-inspect aria-pressed="false"'
  return '<button type="button" class="option fieldObject" data-option="'+i+'"'+mark+' aria-label="'+esc([o.label,direct&&meta(o),no].filter(Boolean).join('，'))+'">'+
   '<span class="fieldStill">'+object(kind,id,o,i,s)+'</span>'+
   '<span class="fieldTag"><b>'+esc(label)+badge(o)+'</b>'+caption+'</span></button>'
 }
 const empty=shelf?art('hobbies',6):id in toolIndex?art('benches',toolIndex[id]):kind==='repair'?tool(7):art('furniture',1)
 const contents=count?items.map(choice).join(''):'<div class="fieldQuiet">'+empty+'</div>'
 const subtitle=sp.sub&&kind!=='place'?'<span>'+esc(id==='fish'?hints.fish:sp.sub)+'</span>':''
 const intro=sp.text?'<div class="fieldStory">'+esc(sp.text)+'</div>':''
 const title=sp.title+(kind==='visit'&&sp.sub?' · '+sp.sub:'')
 const stats='<span>'+icon('clock')+clk(s.minute)+'</span><span>'+icon('energy')+s.energy+'</span><span>'+icon('smile')+s.mood+'</span><span>'+icon('coin')+s.money.toLocaleString('zh-CN')+'</span>'
 const layout=[kind,'scene-'+id,full?'stocked':'',compact?'crowded':'',!count?'quiet':'',single?'solo':''].join(' ')
 layer.innerHTML='<article id="field" class="'+esc(layout)+'" role="dialog" aria-modal="true" aria-label="'+esc(sp.title)+'">'+
   '<header>'+(nested?command('back','返回'):'<i aria-hidden="true"></i>')+'<h2>'+esc(title)+'</h2>'+command('close','离开')+'</header>'+
   '<div class="fieldStats">'+stats+'</div>'+
   '<div id="sheet"><div class="fieldStage">'+backdrop(kind,id,s)+
   (sp.eyebrow?'<div class="fieldDate">'+esc(sp.eyebrow)+'</div>':'')+
   (kind==='visit'?'':subtitle?'<div class="fieldSubtitle">'+subtitle+'</div>':'')+
   intro+'<div class="fieldDisplay'+(count===4?' four':'')+'">'+contents+'</div></div></div>'+
   (items.some(o=>!instant(o))?'<footer aria-live="polite"></footer>':'')+'</article>'
 const field=layer.firstElementChild,slip=field.querySelector('footer'),sheet=field.querySelector('#sheet')
 const names=new Set([...field.querySelectorAll('[data-art]')].map(el=>el.dataset.art))
 for(const name of names)field.style.setProperty('--field-'+name,'url("'+url(name)+'")')
 if(slip||field.querySelector('.bagDrawing'))bindGoodsArt(field)
 function pick(index){
  const o=items[index]
  for(const b of field.querySelectorAll('[data-inspect]'))b.setAttribute('aria-pressed',Number(b.dataset.option)===index)
  if(!o||instant(o)){
   const hint=hints[id]||hints[kind]||'点一件物品，看看能做什么。'
   slip.innerHTML='<div class="fieldHint">'+icon('leaf')+'<div><b>'+esc(hint)+'</b>'+(kind==='place'?'<small>'+esc(sp.sub)+'</small>':'')+'</div></div>'
   return
  }
  sp.held=o.label
  const reason=unavailable(o),materials=Object.entries(o.needs||{})
  const parts=materials.map(([name,n])=>{
   const have=s.bag[name]||0
   return '<span'+(have<n?' class="short"':'')+'>'+drawing(name)+esc(name)+' '+have+'/'+n+'</span>'
  }).join('')
 const label=kind==='decor'?(o.furniture==null?'收回':'拿去摆放'):prompts[id]||'就做这件'
  const cost=costNote({...o,needs:undefined})
  slip.innerHTML='<div class="fieldQuote"><strong>'+esc(o.label)+'</strong>'+(cost?'<span>'+esc(cost)+'</span>':'')+
   (parts?'<div class="fieldNeeds" aria-label="手边数量和所需数量">'+parts+'</div>':'')+
   (o.desc?'<small>'+esc(o.desc)+'</small>':'')+(reason?'<b class="fieldReason">'+esc(reason)+'</b>':'')+'</div>'+
   '<button type="button" data-execute="'+index+'"'+(reason?' disabled':'')+'>'+esc(reason?'暂时不行':label)+'</button>'
 }
 if(slip)pick(items.findIndex(o=>o.label===sp.held))
 sheet.scrollTop=scroll
 field.onclick=e=>{
  const el=e.target.closest('[data-inspect]')
  if(!el)return
  e.stopPropagation()
  tap()
  pick(Number(el.dataset.option))
  // 键盘可以顺着实物继续浏览，也可直接按下执行键。
  if(e.detail===0)slip.querySelector('button:enabled')?.focus({preventScroll:true})
 }
 const focus=field.querySelector('[aria-pressed=true]')||field.querySelector('.fieldObject:enabled')||field.querySelector('[data-cmd=close]')
 focus.focus({preventScroll:true})
 return true
}
