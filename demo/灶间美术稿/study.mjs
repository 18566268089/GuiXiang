// 审稿只演示阿梨这一桌，直接复用同一套自由切配算法。无存档、无游戏状态写入。
import {knifeModel,piece,planStroke,summarize} from '../../src/systems/cooking/cut.mjs'
const {rects,sheets,list,ticket,ingredients,fee,extra}=ART
const $=s=>document.querySelector(s)
const view=$('#view'),slip=$('#slip'),toast=$('#toast')
const tool=['wok','pan','pot','fryer','bamboo','barbecue','oven']
const nav={menu:'菜单',stock:'备货',cut:'切配',wok:'翻炒',serve:'上桌'}
const price=id=>ingredients.find(i=>i.key===id).cost
const text=id=>ingredients.find(i=>i.key===id).label
const base=price('tomato')+price('egg')
let step='cut',way=0,choice=0,withSugar=true,sweet=false,egg=false,fold=0,history=[],alertTime
const total=()=>base+(withSugar?price('sugar'):0)
const income=()=>base+fee+(sweet?price('sugar')+extra:0)
const money=()=>332-(['menu','stock'].includes(step)?0:total())+(step==='serve'?income():0)
const paths={
 back:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',cross:'M5 5l14 14M5 19L19 5',
 book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14M5 9h4m6 0h4',
 time:'M12 2a10 10 0 1 0 .01 0M12 6v6l4 2',
 cash:'M12 2a10 10 0 1 0 .01 0M9 9h6v6H9z',
 undo:'M8 4L2 10l6 6M3 10h10q8 0 8 6v3',
 check:'M4 12l5 5L20 6',
 reload:'M3 4v6h6M3 10a9 9 0 1 1 1 7',
 arrow:'M3 12h17M14 6l6 6-6 6',
 fire:'M11 2Q11 7 6 10C1 16 6 22 12 22C19 22 23 14 18 9L16 12Q16 5 11 2ZM12 14Q6 21 12 22Q18 21 12 14Z',
 chop:'M8 7L2 13l7 7 8-8-5-5 6-5 3 3-7 5M5 15l6-6'
}
const icon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true" width="21" height="21" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85"><path d="${paths[k]}"/></svg>`
for(const [k,s] of Object.entries(sheets))document.documentElement.style.setProperty('--'+k,'url("'+s.url+'")')
function art(tag,cls=''){
  const [key,x,y,w,h]=rects[tag],{width,height}=sheets[key]
  return `<i aria-hidden="true" class="art ${cls}" style="--im:var(--${key});--sz:${width/w*100}% ${height/h*100}%;--at:${x/(width-w)*100||0}% ${y/(height-h)*100||0}%;--ar:${w}/${h}"></i>`
}
function freestanding(id,cls=''){return `<span class="object ${cls}">${art(id)}</span>`}
function plate(id){
  const content={rice:'riceMeal',cake:'radishCake',tomatoEgg:'finished'}[id]
  return `<span class="plate">${content?art('bowl')+art(content,'food'):art(id,'china')}</span>`
}
function hint(line){
 clearTimeout(alertTime)
 toast.textContent=line;toast.classList.add('show')
 alertTime=setTimeout(()=>toast.classList.remove('show'),2100)
}
function bar(){
 const title=step==='menu'?'小馆菜簿':step==='stock'?'开门备货':'东门小馆'
 return `<header>
  <div class="place"><button data-do="back" aria-label="${step==='menu'?'回到切配':'返回'}">${icon('back')}</button><h1>${title}</h1></div>
  <nav aria-label="查看各幕">${Object.entries(nav).map(([k,t])=>`<button data-screen="${k}" ${step===k?'aria-current="page"':''}>${t}</button>`).join('')}</nav>
  <div class="purse"><span>${icon('time')}${step==='serve'?'08:15':'07:35'}</span><span>${icon('cash')}${money()} 元</span></div>
 </header>`
}
const note=()=>`<div class="note">
  <i class="portrait"></i><div><strong>${ticket.who}</strong><span>${ticket.line}</span></div>
  <button data-do="recipe">${icon('book')}菜谱</button>
</div>`
const primary=(doIt,title)=>`<button class="primary" data-do="${doIt}">${title} ${icon('arrow')}</button>`
function footer(name,hint,controls){
  return `<footer><div class="brief"><h2>${name}</h2><p>${hint}</p></div><div class="actions">${controls}</div></footer>`
}
const description=d=>`<div class="pair">${[d.main1,d.main2].map(k=>`<span>${art(k)}${text(k)}${d.cutFood===k?' · '+({dice:'切丁',slice:'切片',strip:'切丝',chunk:'切块'})[d.cut]:''}</span>`).join('<em>＋</em>')}</div>`
function book(){
 const d=list[choice],active=choice===0
 return `<main class="library"><section class="paper">
  <div class="ways">${tool.map((k,i)=>`<button data-way="${i}" aria-pressed="${i===way}">${freestanding(k)}<span>${list[3*i].way}</span></button>`).join('')}</div>
  <div class="bookHead"><span></span><b>${d.tool}</b><span></span></div>
  <div class="dishes">${list.slice(3*way,3*way+3).map((r,j)=>`<button data-dish="${3*way+j}" aria-pressed="${choice===3*way+j}">
    ${plate(r.key)}<span class="name">${r.label}</span>${description(r)}
  </button>`).join('')}</div>
 </section></main>
 ${footer(d.label,d.how,`<button data-do="recipe">${icon('book')}菜谱</button>`+(active?primary('stock','开门备货'):primary('sample','回到示例菜')))}`
}
function inventory(){
 const row=k=>`<div class="entry">${art(k)}<strong>${text(k)}</strong><small>一份</small><b>${price(k)} 元</b></div>`
 return `<main class="shop"><section class="paper lists">
 <div class="market">
 <h2>食材架</h2><div class="shelf">${ingredients.map(({key:k,label,cost})=>{
 const required=['tomato','egg'].includes(k),inCart=required||k==='sugar'&&withSugar
 return `<button data-food="${k}" ${k==='sugar'?'aria-pressed="'+withSugar+'"':''} class="${inCart?'chosen':''}">
 ${art(k)}<span>${label}</span><small>${cost} 元</small>${inCart?icon('check'):''}</button>`}).join('')}</div>
 </div>
 <div class="receipt"><h2>备货单<span>番茄炒蛋</span></h2>
 ${row('tomato')+row('egg')}<button data-do="sugar" aria-label="切换糖" aria-pressed="${withSugar}">${withSugar?row('sugar')+'<em>−</em>':'＋ 添一份糖'}</button>
 <div class="sum">合计 <b>${total()} 元</b></div><p>开门后不补货。没用完的食材，下次开店还能用。</p>
 </div></section></main>
 ${footer('番茄炒蛋','两样主材已备好，点糖罐可添减调料。',`<button data-screen="menu">返回菜单</button>`+primary('open','付 '+total()+' 元开门'))}`
}
function side(k,on,label,inner){
 return `<button class="side ${k}" data-do="${k}" aria-pressed="${on}">${inner}<span>${on?icon('check'):''}${label}</span></button>`
}
function boardFooter(){
 const cut=history.length?({dice:'丁',slice:'片',strip:'丝',chunk:'块',mixed:'混切'})[summarize(history.at(-1)).cut]:''
 const mark=cut?'番茄 · '+cut:'自由切配'
 const instruction=!history.length?'划过番茄，自由下刀。点选桌上的食材入盘。':(egg?'主材已齐。'+(withSugar?'点糖罐可调整口味。':'可以下锅了。'):'番茄切好了，点鸡蛋入盘。')
 return footer('番茄炒蛋<span>'+mark+'</span>',instruction,`<button data-do="undo" ${!history.length?'disabled':''}>${icon('undo')}撤一刀</button>`+primary('stove','去灶台'))
}
function board(){
 return `<main class="table">${note()}
 <div class="set">
 <div class="chopping">${art('board')}${art('knife','blade')}<canvas id="cutting" width="1280" height="666" aria-label="在番茄上划刀"></canvas></div>
 ${side('egg',egg,'鸡蛋',`<div class="eggs">${art('bowl')+art('egg','two')}</div>`)}
 ${withSugar?side('sugar',sweet,'糖',art('sugar')):''}
 </div></main>
 ${boardFooter()}`
}
function wokFooter(){
 const tips=['在锅里划动木铲，翻动番茄和嫩蛋。','把锅底的嫩蛋翻上来。','再翻一翻，让鸡蛋裹上番茄汁。','蛋块裹上了番茄汁，趁热出锅。']
 return footer('番茄炒蛋<span>炒锅</span>',tips[Math.min(fold,3)],`<button data-screen="cut">回案板</button>`+primary(fold>=3?'serve':'stir',fold>=3?'装盘上菜':'翻炒'))
}
function skillet(){
 return `<main class="table">${note()}<div class="set">
   <div data-fold="${fold}" class="skillet ${fold>=3?'cooked':''}" role="img" aria-label="沿锅面拖动翻炒">${art('wok')}${art('folds','folds')+art('wedges','wedges')+art('finished','done')+art('spoon','ladle')}<svg class="steam" viewBox="0 0 180 92" aria-hidden="true"><path d="M22 88C43 62 2 55 25 20"/><path d="M90 76C107 48 65 39 91 6"/><path d="M155 88C174 68 138 55 154 26"/></svg></div>
 </div></main>
 ${wokFooter()}`
}
function dinner(){
 return `<main class="table"><div class="served">
 ${plate('tomatoEgg')}
 <div class="summary"><div class="letter">
 <div class="guest"><i class="portrait"></i><b>${ticket.who}</b><strong>${sweet?'完美':'满意'}</strong></div>
 <p>${sweet?list[0].taste:'要是酸里再带点甜，就更合我口味了。'}</p>
 <hr><div class="line"><b>番茄炒蛋</b><span>${base+fee+(sweet?price('sugar'):0)} 元</span></div>
 ${sweet?`<div class="line"><span>口味奖</span><span>${extra} 元</span></div>`:''}
 <div class="sum">到账 <b>${income()} 元</b></div>
 </div></div>
 </div></main>
 ${footer('今日打烊','主材售罄，今日接待一桌。',`<button data-do="restart">${icon('reload')}再做一次</button>`+primary('menu','翻看菜单'))}`
}
function recipe(){
 const i=step==='menu'?choice:0,d=list[i]
 slip.innerHTML=`<button data-do="close" aria-label="收起菜谱">${icon('cross')}</button>
 <small>东门小馆&ensp;·&ensp;手写菜谱</small><h2>${d.label}</h2>${plate(d.key)}${description(d)}
 <p>${d.how}</p><button class="primary" data-do="close">收起菜谱</button>`
 slip.showModal()
}
function draw(){
 view.dataset.step=step
 view.innerHTML=bar()+({menu:book,stock:inventory,cut:board,wok:skillet,serve:dinner})[step]()
 if(step==='cut')bindKnife()
 if(step==='wok')bindStir()
}
function go(k){
 if(slip.open)slip.close()
 if(k==='menu'&&step!=='menu'){choice=0;way=0}
 step=k
 window.history.replaceState(null,'','#'+k)
 toast.classList.remove('show')
 draw()
}
function reset(){
 history=[];sweet=false;egg=false;fold=0
}
function act(k){
 switch(k){
 case 'back':return go(({menu:'cut',stock:'menu',cut:'menu',wok:'cut',serve:'menu'})[step])
 case 'close':return slip.close()
 case 'sample':way=choice=0;draw();return
 case 'recipe':return recipe()
 case 'restart':case 'open':reset();return go('cut')
 case 'sugar':if(step==='stock'){
   withSugar=!withSugar
   if(!withSugar)sweet=false
 }else sweet=!sweet
 break
 case 'egg':egg=!egg;break
 case 'undo':history.pop();break
 case 'stove':
  if(!history.length)return hint('用鼠标或手指划过整片番茄。')
  if(!egg)return hint('再点一下左边的鸡蛋。')
  fold=0;return go('wok')
 case 'stir':fold++;break
 default:if(Object.hasOwn(nav,k))return go(k)
 }
 draw()
}
document.addEventListener('click',e=>{
 const el=e.target.closest('button')
 if(!el)return
 const d=el.dataset
 if(d.screen)return go(d.screen)
 if(d.food)return d.food==='sugar'?act('sugar'):hint(['egg','tomato'].includes(d.food)?'这份主材已备好。':'本页试做番茄炒蛋，可点糖罐添减调料。')
 if(d.way!==undefined){way=Number(d.way);choice=way*3;draw();return}
 if(d.dish!==undefined){
   if(choice===Number(d.dish))return recipe()
   choice=Number(d.dish);draw();return
 }
 act(d.do)
})
document.addEventListener('keydown',e=>{
 if(slip.open)return
 if(e.key==='Escape')act('back')
 if('12345'.includes(e.key)&&e.key.length===1)go(Object.keys(nav)[Number(e.key)-1])
})
slip.addEventListener('click',e=>{
 const r=slip.getBoundingClientRect()
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)slip.close()
})
// 由食材切面做画布剪裁，刀口不在绘图中预制。
const tomato=new Image()
tomato.src=sheets.tomato.url
const whole=piece(Array.from({length:60},(_,i)=>{
 const angle=Math.PI*i/30
 return {x:365+132*Math.cos(angle),y:234+104*Math.sin(angle)}
}),false)
function claimSwipe(target){
 // 切菜和拖锅铲全程由指针事件处理。阻止浏览器把快速划动识别成页面滚动。
 target.addEventListener('touchstart',e=>e.preventDefault(),{passive:false})
}
function bindKnife(){
 const canvas=$('#cutting'),c=canvas.getContext('2d')
 claimSwipe(canvas)
 let parts=history.at(-1)||[whole]
 const point=e=>{
  const b=canvas.getBoundingClientRect()
  return {x:365+(e.clientX-b.left-b.width/2)*720/b.width,y:234+(e.clientY-b.top-b.height*.535)*375/b.height}
 }
 let start,active
 function paint(end){
  c.clearRect(0,0,1280,666)
  c.save();c.translate(640,356.31);c.scale(1280/720,666/375);c.translate(-365,-234)
  for(const p of parts){
   c.save()
   c.translate(p.dx,p.dy)
   if(parts.length>1){
    c.beginPath()
    for(const q of p.poly)c.lineTo(q.x,q.y)
    c.closePath();c.clip()
   }
   c.drawImage(tomato,512,0,512,512,212,95,306,268)
   c.restore()
  }
  if(end&&start){
    c.strokeStyle='#fff6df';c.lineWidth=2.4;c.lineCap='round'
    c.shadowColor='#472717';c.shadowBlur=5
    c.beginPath();c.moveTo(start.x,start.y);c.lineTo(end.x,end.y);c.stroke()
  }
  c.restore()
 }
 if(tomato.complete)paint();else tomato.onload=()=>paint()
 canvas.onpointerdown=e=>{
  if(active!=null||e.button!==0)return
  active=e.pointerId;canvas.setPointerCapture(active);start=point(e)
 }
 canvas.onpointermove=e=>{if(active===e.pointerId)paint(point(e))}
 canvas.onpointercancel=()=>{start=active=null;paint()}
 canvas.onpointerup=e=>{
  if(active!==e.pointerId)return
  const hit=planStroke(parts,start,point(e),e.pointerType!=='mouse')?.hits||[]
  start=active=null
  if(!hit.length){paint();return hint('从一头划到另一头，穿过番茄再松开。')}
  if(history.length>=knifeModel.maxHistory||parts.length+hit.length>knifeModel.maxPieces){paint();return hint('已经切得很细了。')}
  history.push(parts.flatMap(p=>{
    const split=hit.find(v=>v.p===p)
    return split?[piece(split.pos),piece(split.neg)]:p
  }))
  parts=history.at(-1)
  paint()
  $('footer').outerHTML=boardFooter()
 }
}
function bindStir(){
 const pan=$('.skillet')
 claimSwipe(pan)
 let prev=null,distance=0
 pan.onpointerdown=e=>{pan.setPointerCapture(e.pointerId);prev=e}
 pan.onpointermove=e=>{
  if(!prev)return
  const box=pan.getBoundingClientRect()
  distance+=Math.hypot(e.clientX-prev.clientX,e.clientY-prev.clientY)
  prev=e
  pan.style.setProperty('--turn',Math.min(1,Math.max(0,(e.clientX-box.left)/box.width))*68-34+'deg')
  if(distance>box.width*.32&&fold<3){
   distance=0;fold++
   pan.dataset.fold=fold
   if(fold===3)pan.classList.add('cooked')
   $('footer').outerHTML=wokFooter()
  }
 }
 pan.onpointerup=pan.onpointercancel=()=>{prev=null;pan.style.removeProperty('--turn')}
}
step=Object.hasOwn(nav,location.hash.slice(1))?location.hash.slice(1):'cut'
if(step==='serve'||step==='wok'){egg=true;sweet=true;fold=3}
draw()
