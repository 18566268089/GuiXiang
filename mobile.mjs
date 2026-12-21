import {layoutButtons} from './control-layout.mjs'
import {defaultControls,defaultLayout,buttonSizes,orientation,controlKeys,mirrorLayout,normalizeButtons,mobileLabels as labels} from './controls-data.mjs'
import {icon} from './icons.mjs'

const touchScreen=matchMedia('(pointer:coarse), (any-pointer:coarse), (max-width:760px)')
export const mobileScreen=()=>touchScreen.matches
const axis=()=>orientation(innerWidth,innerHeight)
const bicycle='<svg class="ic" aria-hidden="true" viewBox="0 0 28 24"><circle cx="6" cy="16" r="4.6"/><circle cx="22" cy="16" r="4.6"/><path d="m6 16 5-8h8l-5 8H6m8 0L9 5M6 5h6m10 11L18 3h4"/></svg>'
const cross='<svg class="ic" aria-hidden="true" viewBox="0 0 24 24"><path d="M3 8h17l-4-4M21 16H4l4 4"/></svg>'
export const padIcon='<svg class="ic" aria-hidden="true" viewBox="0 0 24 24"><path d="M8 4h8q4 0 5 7l1 7q-1 4-5-1l-1-1H8l-2 2q-5 5-4-3l1-5q1-6 5-6ZM6 10h5M8.5 7.5v5M15 11h.3M18 8h.3"/></svg>'
export const bikeButton='<button type="button" data-cmd="ride" class="ride-action">'+bicycle+'<span>找车</span></button>'
const names={stick:'摇杆',action:'互动',bike:'骑车'}
const blank=defaultControls()
const node=id=>document.getElementById(id)
const rect=el=>el.getBoundingClientRect()
const copy=c=>JSON.parse(JSON.stringify(c))
const picked=(a,b)=>a===b?'true':'false'
function put(el,points,sizes){
 for(const k of controlKeys){
  el.style.setProperty('--'+k+'-x',points[k].x+'px')
  el.style.setProperty('--'+k+'-y',points[k].y+'px')
  el.style.setProperty('--'+k+'-d',sizes[k]+'px')
 }
}
function frame(root){
 const width=root.clientWidth,height=root.clientHeight,wide=height<=540
 const inset=rect(node('control-safe'))
 const safe={left:inset.left,right:width-inset.right,top:inset.top+(wide?50:96),bottom:height-inset.bottom}
 const sizes=buttonSizes(width,height)
 const obstacles=[]
 const room=root.classList.contains('game')
 if(!wide&&width<=760)safe.bottom+=133
 if(room){
  for(const el of root.querySelectorAll('.calendar,.meters,.right-tools,.loc,.letters,.dock,#guide:not(:empty)')){
   const b=rect(el)
   if(b.height&&b.width)obstacles.push(b)
  }
 }else{
  // 标题页编辑时也留出游戏的底栏、指引和镇报位置。
  const h=wide?62:84,w=Math.min(width*.57,wide?390:480)
  obstacles.push({x:(width-w)/2,y:inset.bottom-h,width:w,height:h})
  obstacles.push({x:inset.right-74,y:inset.top+50,width:74,height:116})
 }
 return {width,height,safe,sizes,obstacles}
}
export function mobileUI({root,read,write,show,refresh,pause,resetInput}){
 root.insertAdjacentHTML('beforeend','<div id="control-safe" aria-hidden="true"></div>')
 const config=()=>read()||blank
 let actualSide='',editor=null,queued=false
 function current(){
  const c=config()
  return {mode:c.mode,stick:c.stick,enabled:mobileScreen(),side:actualSide||c[axis()].side}
 }
 function apply(){
  const c=config(),p=c[axis()]
  root.dataset.movement=c.mode
  root.dataset.stick=c.stick
  root.toggleAttribute('data-mobile',mobileScreen())
  if(!mobileScreen()||!root.classList.contains('game')){actualSide=p.side;return}
  const bounds=frame(root)
  const points=layoutButtons({...bounds,...p})
  put(root,points,bounds.sizes)
  actualSide=points.stick.x>bounds.width/2?'right':'left'
 }
 function schedule(){
  if(queued)return
  queued=true;requestAnimationFrame(()=>{queued=false;apply()})
 }
 function resize(){
  resetInput()
  apply()
  if(editor)editor.resize()
  else if(root.querySelector('.paper.mobile-menu'))refresh()
 }
 addEventListener('resize',resize)
 touchScreen.addEventListener('change',resize)
 function rideStatus(s){
  const button=root.querySelector('.ride-action')
  if(!button)return
  const tag=s.walk.room?'indoors':s.walk.ride?'on':s.home.bike?'off':'find'
  if(tag===button.dataset.ride)return
  const title={indoors:'出门骑',on:'下车',off:'骑车',find:'找车'}[tag]
  button.dataset.ride=tag
  button.querySelector('span').textContent=title
  button.disabled=tag==='indoors'
  button.setAttribute('aria-label',tag==='indoors'?'出门后可骑车':title)
 }
 function intro(short=false){
  const {mode,stick,side}=current()
  if(mode==='touch')return short?'点右侧地面走，靠近后点互动':'轻点地面走过去，靠近后点互动'
  const where=side==='left'?'左':'右'
  if(stick==='free')return short?where+'半屏向右拖 · 靠近后互动':where+'半屏拖动移动，松手停下，靠近后点互动'
  return short?'摇杆向右推 · 靠近后互动':'轻推摇杆走，推到底跑，也可点地面行走'
 }
 function save(c){
  resetInput();write(c);apply();refresh()
 }
 const pair=(label,field,value,options)=>'<section class="modeGroup"><h3>'+label+'</h3><div role="group" aria-label="'+label+'">'+options.map(([k,t])=>'<button type="button" data-'+field+'="'+k+'" aria-pressed="'+picked(value,k)+'">'+t+'</button>').join('')+'</div></section>'
 function panel(){
  const c=config(),o=axis(),p=c[o],isStick=c.mode==='stick'
  const right=(p.positions.stick?.x??(p.side==='left'?0:1))>.5
  const text=isStick?(c.stick==='free'?(right?'右':'左')+'半屏拖动唤出摇杆，松手隐藏。轻点也能行走。':labels.fixed):labels.touch
  const custom=!!Object.keys(p.positions).length
  const tag=custom?'自定义':p.side==='left'?'标准':'左右互换'
  const body='<div class="padMode">'+pair('移动方式','mode',c.mode,[['touch','触屏模式'],['stick','摇杆模式']])+
   (isStick?pair('摇杆类型','stick',c.stick,[['fixed','固定摇杆'],['free','自由摇杆']]):'')+
   '<p class="moveTip">'+text+'</p></div>'+
   '<section class="padLayout"><h3>键位布局 <small>'+labels[o]+' · '+tag+'</small></h3>'+
   '<button type="button" data-layout="edit" class="editPads">'+padIcon+'拖动调整键位'+icon('arrow')+'</button>'+
   '<div class="padTools"><button type="button" data-layout="mirror">'+cross+'左右互换</button><button type="button" data-layout="reset">恢复默认</button></div>'+
   '<p class="moveTip">'+labels[o]+'布局单独保存，'+(o==='portrait'?'横屏':'竖屏')+'不变。'+(!isStick?'摇杆已隐藏，仍可预先安排位置。':c.stick==='free'?'摇杆放在哪一侧，就从那半屏拖动。':'')+'</p></section>'
  return {title:'移动与按键',kind:'mobile-menu',body,refresh:panel,mount(){
   const el=root.querySelector('.mobile-menu .sheetContent')
   el.onclick=e=>{
    const b=e.target.closest('button')
    if(!b)return
    e.stopPropagation()
    const {mode,stick,layout}=b.dataset
    if(layout==='edit'){openEditor();return}
    const next=copy(config())
    if(mode)next.mode=mode
    if(stick)next.stick=stick
    if(layout==='mirror')next[o]=mirrorLayout(next[o])
    if(layout==='reset')next[o]=defaultLayout()
    save(next)
    const field=mode?'mode':stick?'stick':'layout'
    root.querySelector('.mobile-menu [data-'+field+'="'+b.dataset[field]+'"]')?.focus({preventScroll:true})
   }
  }}
 }

 function openEditor(){
  if(editor)return
  const draft=copy(config()),layer=node('layer')
  const host=document.createElement('section')
  const abort=new AbortController()
  let screen,bounds,points,drag=null
  host.id='layout-editor'
  host.setAttribute('role','dialog')
  host.setAttribute('aria-modal','true')
  host.setAttribute('aria-label','调整键位')
  host.innerHTML='<header><div class="padInfo"><strong></strong><small>拖动按键到顺手的位置</small></div>'+
   '<div class="padStrip"><button type="button" data-edit="cancel">取消</button>'+
   '<button type="button" data-edit="mirror">'+cross+'左右互换</button><button type="button" data-edit="reset">重置</button>'+
   '<button type="button" data-edit="save">完成</button></div></header>'+
   controlKeys.map(k=>'<button type="button" data-pad="'+k+'" aria-label="拖动'+names[k]+'">'+(k==='stick'?'<i></i>':k==='bike'?bicycle:icon('leaf'))+'<span>'+names[k]+'</span></button>').join('')
  pause(true);layer.hidden=true;root.classList.add('editing-pads')
  root.appendChild(host)
  function draw(){
   put(host,points,bounds.sizes)
   host.querySelector('strong').textContent=labels[screen]+'键位'
  }
  function release(){
   if(!drag)return
   const {el,id}=drag
   drag=null
   el.classList.remove('moving')
   if(el.hasPointerCapture(id))el.releasePointerCapture(id)
  }
  function redraw(){
   release()
   screen=axis()
   bounds=frame(root)
   points=layoutButtons({...bounds,...draft[screen]})
   draw()
  }
  function move(key,x,y){
   const positions=normalizeButtons({...points,[key]:{x,y}},bounds.width,bounds.height)
   points=layoutButtons({...bounds,positions,active:key,side:draft[screen].side})
   draft[screen]={side:points.stick.x>bounds.width/2?'right':'left',positions:normalizeButtons(points,bounds.width,bounds.height)}
   draw()
  }
  function exit(commit){
   release();abort.abort()
   host.remove();editor=null;root.classList.remove('editing-pads')
   layer.hidden=false;pause(false)
   if(commit)save(draft)
   else refresh()
   root.querySelector('[data-layout="edit"]')?.focus({preventScroll:true})
  }
  editor={resize:redraw}
  host.onpointerdown=e=>{
   const el=e.target.closest('[data-pad]')
   if(!el||drag||e.button!==0)return
   e.preventDefault()
   const key=el.dataset.pad
   drag={key,el,id:e.pointerId,x:e.clientX-points[key].x,y:e.clientY-points[key].y}
   el.setPointerCapture(e.pointerId);el.classList.add('moving')
  }
  host.onpointermove=e=>{
   if(e.pointerId===drag?.id)move(drag.key,e.clientX-drag.x,e.clientY-drag.y)
  }
  host.onpointerup=host.onlostpointercapture=host.onpointercancel=e=>{if(drag?.id===e.pointerId)release()}
  // 连续拖动后浏览器可能省略紧接着的 click。只在原工具键内抬手时确认一次。
  host.addEventListener('touchend',e=>{
   const b=e.target.closest('[data-edit]')
   if(!b||!e.cancelable)return
   const t=e.changedTouches[0]
   e.preventDefault()
   if(!drag&&b.contains(document.elementFromPoint(t.clientX,t.clientY)))b.click()
  },{passive:false})
  host.onclick=e=>{
   e.stopPropagation()
   const op=e.target.closest('[data-edit]')?.dataset.edit
   if(op==='save'||op==='cancel'){exit(op==='save');return}
   if(op==='reset'||op==='mirror'){
    draft[screen]=op==='reset'?defaultLayout():mirrorLayout(draft[screen])
    redraw()
   }
  }
  window.addEventListener('keydown',e=>{
   if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();exit(false);return}
   const k=e.target.dataset.pad
   const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
   if(k&&delta){
    e.preventDefault()
    const step=e.shiftKey?1:6
    move(k,points[k].x+step*delta[0],points[k].y+step*delta[1])
   }
  },{capture:true,signal:abort.signal})
  window.addEventListener('blur',release,{signal:abort.signal})
  redraw();host.querySelector('[data-edit=save]').focus({preventScroll:true})
 }
 return {apply,current,rideStatus,schedule,intro,settings:()=>show(panel())}
}
