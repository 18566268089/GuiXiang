import {ingredients,methods,cutName as cuts,dishByKey} from '../../data/free-cook.mjs'
import {showTime} from '../../data/travel.mjs'
import {evaluateMeal,slot,canMake} from '../../systems/cooking/free-cook.mjs'
import {knifeModel,piece,planStroke,summarize} from '../../systems/cooking/cut.mjs'
import {freeIssue,freeStock,quoteOrder,serveOrder} from '../../systems/career/free-service.mjs'
import {sound} from '../../audio/sound.mjs'
import {url,sprite as drawSprite} from '../../shared/artwork.mjs'
import {icon,foodArt} from './ingredients.mjs'
import {recipes,names,tickets,byMethod,firstOrder,menu,allMeals,nextOrder,portrait} from './menu.mjs'
import {market} from './market.mjs'
import {drawing} from './drawing.mjs'
import {wok} from './wok.mjs'
import {soup} from './soup.mjs'
import {fry} from './fry.mjs'
import {steam} from './steam.mjs'
import {grill} from './grill.mjs'
import {bake} from './bake.mjs'

function utensils(){
  const media={},img={}
  for(const [name,atlas,n,w,h] of [
    ['board','kitchen',0,607,316],['pan','kitchen',1,557,368],['bowl','kitchen',2,374,340],
    ['knife','kitchen',4,623,224],['spoon','kitchen',5,683,195],
    ['riceDish','meals',0,310,310],['cakeDish','meals',4,310,310]
  ]){
    const tile=document.createElement('canvas')
    tile.width=w;tile.height=h
    drawSprite(tile.getContext('2d'),atlas,n,w/2,h,w,h)
    img[name]=tile
    if(!['board','knife','spoon'].includes(name))media[name]=tile.toDataURL('image/webp',.92)
  }
  return {img,media}
}

// 仅在进入灶间时创建画布和订单。案板、火候、切片缓存随离场释放。
export function mountFreeCook(host,s,{mode,own=false,close,commit,meal,done}){
  const service=mode==='service',home=mode==='meal'
  const venue=home?'老屋灶台':service?(own?'东门小馆':'陈记面馆'):'自由试菜'
  const panel=document.createElement('section')
  panel.id='freeCook';panel.tabIndex=-1;panel.setAttribute('aria-label',venue)
  const root=panel.attachShadow({mode:'open'})
  root.append(document.getElementById('freeCookTemplate').content.cloneNode(true))
  panel.style.setProperty('--bench','url("'+url('benchTop')+'")')
  panel.style.setProperty('--faces','url("'+url('faces')+'")')
  host.replaceChildren(panel)
  panel.focus({preventScroll:true})
  const $=id=>root.getElementById(id),surface=$('surface'),c=surface.getContext('2d'),pop=$('popup')
  $('venue').textContent=venue
  $('app').classList.toggle('family',home)
  const {img,media}=utensils(),art=drawing(c,img)
  const {at,shape,oval,whole,outline,sketch,sprite,grad,palette}=art
  const cleared=new Set(),labels=['主材','配菜','调料']
  let order,items=[],stage='prep',board,pan,drag=null,audioOn=true,noticeTime,dialogType='',t=0
  let inMenu=true,resume=false,menuScroll=0,boardScroll=0,lastFrame=0
  let opened=false,stock=freeStock(s),bill,turns=0,income=0,spent=0,finished=false
  const current=()=>recipes[order.dish]
  const currentMethod=()=>current().method
  const activeMeal=()=>pan.kind===currentMethod()?order.dish:pan.kind
  const category=id=>slot(current(),id)
  const canServe=key=>!service||!opened||canMake(dishByKey[key],stock)
  const available=id=>home?current().key.includes(id):!service||stock[id]>0
  const kitchenMenu=menu({$,media,show,cleared,mode,opened:()=>opened,canServe,stock:()=>stock})
  const find=id=>items.find(x=>x.id===id)
  const foodLabel=it=>names[it.id]+(it.cut==='mixed'?'混切':it.cut?cuts[it.cut][1]:'')
  const hasSpace=id=>!!find(id)||items.filter(x=>category(x.id)===category(id)).length<2
  const signal=new AbortController()
  function exit(eat=false){
    if(finished||!panel.isConnected)return
    finished=true
    signal.abort()
    clearTimeout(noticeTime)
    if(pop.open)pop.close()
    if(eat)done()
    else close()
  }
  function beep(kind='tap'){
    if(audioOn)sound.fx(({cut:'wood',win:'success',fail:'tap',add:'letter',swish:'wood'})[kind]||'tap')
  }
  function orderUI(){
    $('methods').hidden=home
    root.querySelector('.switch').hidden=home
    if(!home)$('methods').innerHTML=methods.map((key,i)=>`<button data-do="way" data-id="${i}" class="${key===currentMethod()?'now':''}" aria-label="${recipes[key].way} · 选菜" aria-pressed="${key===currentMethod()}">${recipes[key].way}${byMethod(key).every(m=>cleared.has(m))?'<sup>✓</sup>':''}</button>`).join('')
    $('face').style.cssText=portrait(order)
    $('words').innerHTML=home?'<strong>给自己做一顿</strong><p>'+current().name+' · '+(meal==='egg'?'鸡蛋和米饭已备好':'面粉由家里提供，开饭时扣白萝卜')+'</p>':
      `<strong>${order.who}<small>${order.regular?'熟客':'点单'}</small>${service?showTime(s.minute)+' · '+s.cash+' 元':'试菜不扣料'}</strong><p>${order.line.replace(current().name,'<b>'+current().name+'</b>')}</p>`
  }
  function catalog(back=true){
    cancelHand()
    if(pop.open)pop.close()
    boardScroll=panel.scrollTop
    resume=back&&stage!=='result'&&!!order
    inMenu=true;$('app').hidden=true;$('catalog').hidden=false
    const label=service?showTime(s.minute)+' · '+s.cash+' 元'+(opened?' · 可售 '+allMeals.filter(canServe).length+' 种':''):
      '已做成 <b>'+cleared.size+'</b> / '+allMeals.length
    kitchenMenu.catalog(resume,label)
    panel.scrollTop=menuScroll
  }
  function leaveCatalog(){
    if(!resume)return
    menuScroll=panel.scrollTop;inMenu=false;$('catalog').hidden=true;$('app').hidden=false
    lastFrame=0;panel.scrollTop=boardScroll
  }
  function shopping(key){
    market({s,own,dish:dishByKey[key],show,pop,commit,openDay(cost,selected){
      opened=true;spent=cost;stock=freeStock(s)
      if(selected)start(firstOrder(selected))
      else catalog(false)
    }})
  }
  function start(id){
    const next=tickets[id]
    if(!next||!canServe(next.dish))return
    if(service){
      if(!opened)return shopping(next.dish)
      bill=quoteOrder(s,own,id)
      if(bill.issue)return show('暂时不能接单','<p>'+bill.issue+'</p><button class="cta" data-do="exit">回饭铺</button>')
    }
    if(inMenu)menuScroll=panel.scrollTop
    inMenu=false;resume=false;$('catalog').hidden=true;$('app').hidden=false;panel.scrollTop=0;lastFrame=0
    special=null;drafts.clear()
    pop.close();order=next;items=[];stage='prep';pan=null;drag=null
    orderUI()
    const idOnBoard=current().board
    loadBoard(idOnBoard&&available(idOnBoard)?idOnBoard:null)
  }
  function fromMenu(id){
    if(resume&&inMenu&&id===order.id){pop.close();leaveCatalog();return}
    if((!inMenu||resume)&&stage!=='result'&&(items.length||[...drafts.values()].some(b=>b.cut))){
      const name=recipes[tickets[id].dish].name
      show('接下'+name+'这单？',`<p>换单会清空这次备菜和烹饪进度。食材可以重新取用。</p><div class="resultFoot"><button class="secondary" data-do="close">先不换</button><button class="cta" data-do="order" data-id="${id}">接单</button></div>`)
    }else start(id)
  }
  function leave(){
    if(service&&opened)return show('今天打烊吗？',`<p>本轮接待 ${turns} 桌，收款 ${income} 元，开门备货支出 ${spent} 元。剩余库存会保留。${!inMenu||resume?'正在做的这份会取消，不扣食材。':''}</p>
      <div class="resultFoot"><button class="secondary" data-do="close">继续营业</button><button class="cta" data-do="exit">打烊回店</button></div>`)
    if((!inMenu||resume)&&(items.length||[...drafts.values()].some(b=>b.cut))){
      return show('离开灶台？','<p>这份菜的制作进度会清空，不扣食材。</p><div class="resultFoot"><button class="secondary" data-do="close">继续做</button><button class="cta" data-do="exit">离开</button></div>')
    }
    exit()
  }
  function back(){
    if(pop.open){
      if(dialogType!=='result')return pop.close()
      if(home||closedReason())return exit()
      return catalog(false)
    }
    if(inMenu&&resume)return leaveCatalog()
    if(!inMenu&&!home)return catalog()
    leave()
  }
  panel.addEventListener('back',back)
  root.addEventListener('keydown',e=>{
    e.stopPropagation()
    if(e.key==='Escape'){e.preventDefault();if(!e.repeat)back()}
  })
  function closedReason(){
    return service&&(freeIssue(s,own)||(!allMeals.some(canServe)?'主材售罄，自动打烊。':''))
  }
  function serve(){
    if(stage==='result'||!pan||(!pan.burnt&&!(special?special.status().ready:ready())))return
    pan.fire=false;stage='result';drag=null
    const mealData={items,kind:pan.kind,burnt:pan.burnt,reason:pan.reason}
    const v=evaluateMeal(order.id,mealData)
    let receipt=''
    if(service&&v.ok){
      const paid=serveOrder(s,bill,mealData)
      if(!paid)return show('本单未结算','<p>订单或库存有变化，请回店重新接单。</p><button class="cta" data-do="exit">回饭铺</button>','result')
      turns++;income+=paid.net;stock=freeStock(s);commit()
      receipt=`<div class="receipt">餐费 ${paid.price} 元${paid.bonus?'（含口味奖 '+paid.bonus+' 元）':''}${paid.share?' · 分成 '+paid.share+' 元':''} · 到账 ${paid.net} 元</div>`
    }
    const pic=v.ok?`<div class="dishArt"><img alt="" src="${media.bowl}"><img alt="${v.title}" src="${media[order.dish+'Dish']}"></div>`:''
    if(v.ok)cleared.add(order.dish)
    beep(v.ok?'win':'fail')
    const closing=closedReason()
    const remark=home?(v.ok?current().taste:v.reason):order.who+'「'+v.reason+'」'
    const title=v.title+(home?'':' · '+v.grade)
    let actions=''
    if(closing)actions=`<p>${closing} 本轮接待 ${turns} 桌，收款 ${income} 元，备货支出 ${spent} 元。</p><button class="cta" data-do="exit">回饭铺</button>`
    else if(home)actions=`<button class="cta" data-do="${v.ok?'eat':'retry'}">${v.ok?'开饭':'重新做'}</button><button class="resultMenu" data-do="exit">返回灶台</button>`
    else actions=`<div class="resultFoot">${canServe(order.dish)?'<button class="secondary" data-do="retry">'+(v.ok?'再做一份':'重新做')+'</button>':''}
      <button class="cta" data-do="next">下一单 ${icon('arrow')}</button></div><div class="resultLinks">
      <button data-do="switch">回到菜单</button><button data-do="exit">${service?'打烊回店':'结束试菜'}</button></div>`
    show(home?(v.ok?'饭做好了':'再试一次'):'饭后评价',`<div class="result">${pic}<h2 class="${v.ok?'':'bad'}">${title}</h2><p>${remark}</p></div>
      <div class="review"><div><b>本单用料　</b>${items.map(foodLabel).join('、')}</div>${v.note&&!home?'<div>'+v.note+'</div>':''}${receipt}${service&&!v.ok?'<div>本单没有收款，也没有扣料。</div>':''}</div>${actions}`,'result')
  }
  root.querySelectorAll('[data-ico]').forEach(el=>el.outerHTML=icon(el.dataset.ico==='volume'?'sound':el.dataset.ico))
  const tuning={riceSeconds:8,burnSeconds:17,sideSeconds:11,gold:.60,danger:.86,flipSeconds:.46,mixDistance:720}
  function toast(msg){
    clearTimeout(noticeTime);$('notice').textContent=msg;$('notice').classList.add('on')
    noticeTime=setTimeout(()=>$('notice').classList.remove('on'),1850)
  }
  const heading=(ico,s,rest='')=>`<h2 class="sectionTitle">${icon(ico)}${s}${rest}</h2>`
  const group=s=>`<div class="group">${s}</div>`
  function stockUI(){
    const tile=id=>`<button data-do="pick" data-id="${id}" class="pick ${find(id)?'chosen':board?.id===id?'active':drafts.get(id)?.history.length?'draft':''}" aria-label="${names[id]}" aria-pressed="${!!find(id)}">${foodArt(id)}<span>${names[id]}${service?' ×'+stock[id]:''}</span>${find(id)?'<em>✓</em>':''}</button>`
    const ids=ingredients.filter(it=>available(it.key))
    const groupTiles=spice=>ids.filter(it=>(it.kind==='spice')===spice).map(it=>tile(it.key)).join('')
    const food=groupTiles(false),spices=groupTiles(true),few=ids.length<=6
    const note=few?`<div class="basketNote"><b>${current().name}</b><p>${current().how}</p></div>`:''
    $('stock').className='paper stock'+(few?' smallStock':'')
    $('stock').innerHTML=heading('basket','食材篮')+group('食材')+`<div class="foodgrid">${food}</div>`+
      (spices?group('调料')+'<div class="foodgrid spice">'+spices+'</div>':'')+note+'<div class="tiny">点选取料，切好后放入备菜盘</div>'
  }
  function suggest(index){
    const options=Object.keys(names).filter(id=>available(id)&&category(id)===index&&!find(id))
    if(!options.length)return toast(service?'这一栏没有其他存货了':'可选的食材都在盘里了')
    const tiles=options.map(id=>`<button class="pick" data-do="fromSlot" data-id="${id}">${foodArt(id)}<span>${names[id]}</span></button>`).join('')
    show('选取'+labels[index],`<div class="foodgrid">${tiles}</div>`)
  }
  function trayUI(){
    let locked=stage!=='prep'
    let slots=(home?labels.slice(0,1):labels).map((label,i)=>{
      const arr=items.filter(x=>category(x.id)===i)
      const hint=i===0?'主材':label+'可选'
      return group(label)+`<div class="pair">${[0,1].map(n=>{
        const x=arr[n],content=x?trayArt(x)+`<span>${foodLabel(x)}</span>`+(locked?'':'<em>×</em>'):`<b>＋</b><span>${hint}</span>`
        if(locked)return `<div class="slot ${x?'has':''}">${content}</div>`
        return `<button class="slot ${x?'has':''}" data-do="${x?'remove':'suggest'}" data-id="${x?.id||i}" aria-label="${x?'移除'+foodLabel(x):'选择'+label}">${content}</button>`
      }).join('')}</div>`
    }).join('')
    const clear=locked?'':'<button id="clear" data-do="clear">清空</button>'
    const button=locked?`<button class="secondary" data-do="book">${icon('book')}查看菜谱</button>`:`<button class="cta" data-do="stove">去灶台 ${icon('arrow')}</button>`
    $('tray').innerHTML=heading('dish',locked?'本单用料':'备菜盘',clear)+slots+button
  }
  function refresh(){
    $('app').classList.toggle('isCook',stage!=='prep')
    $('prepTab').classList.toggle('here',stage==='prep');$('cookTab').classList.toggle('here',stage!=='prep')
    $('hint').className=''
    if(stage==='prep'){stockUI();cutUI()}else if(stage==='special'){specialPanel()}else{stoveUI()}
    trayUI()
  }
  function take(id){
    if(!available(id))return
    if(palette[id]){
      if(board.id!==id)loadBoard(id)
      else if(board.done)resumeSlice()
      else toast('已放在案板上，按住划过食材即可')
      return
    }
    if(!hasSpace(id)){toast(labels[category(id)]+'最多两种，先从盘中移除一种');return}
    if(find(id)){removeItem(id);return}
    items.push({id,cut:''});beep('add');stockUI();trayUI();if(!board.id)cutUI()
  }
  function removeItem(id){
    items=items.filter(x=>x.id!==id)
    const draft=drafts.get(id)
    if(draft)draft.done=false
    refresh()
  }
  function show(title,html,type='info'){
    cancelHand();pop.dataset.type=type;dialogType=type;$('notice').classList.remove('on')
    pop.innerHTML=`<div class="dialogTop"><h2>${title}</h2>${type==='result'?'':'<button data-do="close" aria-label="关闭">'+icon('close')+'</button>'}</div>`+html
    if(!pop.open)pop.showModal()
    pop.scrollTop=0
  }
  function help(){
    const guide=service?'选菜后先备货，开门后不能补货。按盘中份数扣库存，上菜时计时收款。卖完或提前打烊，余料会保留。':home?'这顿饭使用家里的主材，点开饭才会消耗。':'试菜已备足食材，不消耗游戏时间、体力或库存。'
    show('灶台怎么玩',`<div class="steps"><p><b>一 · 挑选食材</b><br>点食材篮取料。鸡蛋、米饭、虾仁、青豆和调料等直接入盘。取出需切配的食材时，会自动放到案板上。点备菜盘里的材料可移除。切过的食材会保留，换回来还能接着切。</p>
    <p><b>二 · 动手切配</b><br>按住划过食材，松开下刀。一刀能切过多块，也能只切一块。片、丝、丁、块按形状和分量判断。切好后记得放入备菜盘。点案板下方的结果可以看辨认方式。</p>
    <p><b>三 · 下锅</b><br>去灶台挑选厨具，按每道菜的做法烹饪。注意食材颜色和火候提示，装盘上菜后可以查看客人的评价。</p>
    <p>${guide}打开菜谱或切出页面时暂停加热。</p></div><button class="cta" data-do="close">知道了</button>`)
  }

  const drafts=new Map(),textures=new Map()
  const forms={slice:'片',strip:'丝',dice:'丁',chunk:'块',mixed:'混切'}
  function loadBoard(id){
    if(id===null){board={id:null,history:[]};drag=null;refresh();return}
    if(!drafts.has(id))drafts.set(id,{id,pieces:[piece(outline(id),false)],history:[],done:false,cut:'',portions:[],stroke:null})
    board=drafts.get(id);drag=null
    refresh()
  }
  function detect(){
    const b=board
    const {cut,portions}=summarize(b.pieces)
    b.cut=cut;b.portions=portions;b.cache=null
    cutUI()
  }
  function finishStroke(stroke){
    if(!stroke){toast('按住划过食材，松开才下刀');return}
    const {hits}=stroke
    if(!hits.length){toast('这一刀没切开，试着从一边划到另一边');return}
    if(board.pieces.length+hits.length>knifeModel.maxPieces){toast('已经切得很碎了，可以入盘或撤一刀');return}
    $('notice').classList.remove('on')
    const next=[],motion=new Map()
    for(const p of board.pieces){
      const hit=hits.find(h=>h.p===p)
      if(!hit){next.push(p);continue}
      const left=piece(hit.pos),right=piece(hit.neg)
      next.push(left,right);motion.set(left,1);motion.set(right,-1)
    }
    if(board.history.length>=knifeModel.maxHistory)board.history.shift()
    board.history.push(board.pieces)
    board.pieces=next;board.stroke={...stroke,when:t,motion}
    beep('cut');detect()
  }
  function undoSlice(){
    if(!board.history.length)return
    if(board.done)resumeSlice()
    board.pieces=board.history.pop();board.stroke=null
    detect()
  }
  function resetSlice(){
    if(board.done)items=items.filter(x=>x.id!==board.id)
    drafts.delete(board.id);loadBoard(board.id)
  }
  function packCut(){
    if(!board.cut||board.done)return
    if(!hasSpace(board.id)){toast(labels[category(board.id)]+'已满，请先从盘中移除一种');return}
    const {id,cut,portions}=board
    items.push({id,cut,portions})
    board.done=true;beep('add');refresh()
  }
  function resumeSlice(){
    if(!board.done)return
    items=items.filter(x=>x.id!==board.id)
    board.done=false;refresh()
  }
  function checkDrafts(){
    if(stage!=='prep')return
    const pending=[...drafts.values()].filter(b=>b.cut&&!b.done)
    if(!pending.length){enterStove();return}
    const list=pending.map(b=>foodLabel(b)).join('、')
    show('案板上还有食材',`<p>${list}还没放进备菜盘。只有盘里的食材会下锅。</p><div class="resultFoot">${items.length?'<button class="secondary" data-do="ignore">只用盘里的</button>':''}<button class="cta" data-do="draft" data-id="${pending[0].id}">回案板看看</button></div>`)
  }
  function trayArt(it){
    return it.cut&&it.cut!=='mixed'?sketch(it.cut,it.id):foodArt(it.id)
  }
  function cutUI(){
    if(!board.id){directUI();return}
    const b=board
    $('material').textContent=names[b.id]+(b.done?' · 已入盘':'')
    $('undo').hidden=false;$('undo').disabled=!b.cut
    const form=b.cut==='mixed'?'混切':b.cut?foodLabel(b):'自由切配'
    const info=b.cut?trayArt(b):icon('knife')
    const action=b.done?`<button class="secondary" data-do="resume">${icon('knife')}取回再切</button>`:`<button class="cta" data-do="pack" ${b.cut?'':'disabled'}>${icon('dish')}放入备菜盘</button>`
    $('actions').innerHTML=`<button class="secondary" data-do="undo" title="撤销上一次切割" ${b.history.length?'':'disabled'}>${icon('undo')}撤一刀</button>
      <button class="shapeInfo" data-do="guide" title="查看形状判定" aria-label="查看形状判定">${info}<span>${form}</span>${icon('help')}</button>${action}`
    let hint=$('hint')
    hint.className=''
    if(b.done)hint.innerHTML=icon('tick')+foodLabel(b)+'已入盘，可以继续选料'
    else if(!b.cut)hint.innerHTML=icon('knife')+'按住划过食材，松开下刀'
    else{
      hint.className='pieces'
      const unit={slice:'片',strip:'条丝',dice:'粒丁',chunk:'块'}
      hint.innerHTML=b.portions.map(({key})=>{
        const count=b.pieces.filter(p=>p.cut===key).length
        return `<span class="${key===b.cut?'primary':''}">${count} ${unit[key]}</span>`
      }).join('<b>·</b>')
    }
  }
  function shapeGuide(){
    const lines={slice:'沿横截面切下的薄片，斜片也算。',strip:'顺着食材切出的细长条，切得太宽会算块。',dice:'小而接近方形的碎块，先切条再改刀也行。',chunk:'个头较大或还很厚的块，可以接着分切。'}
    show('怎么认刀法',`<p>你划过的起点和终点决定刀口。刀口穿过哪几块，就切开哪几块。</p><div class="guideList">${Object.entries(lines).map(([id,msg])=>`<div>${sketch(id,board.id)}<b>${forms[id]}</b><span>${msg}</span></div>`).join('')}</div>
    <p>案板上显示切出的数量，整份按面积算分量。分量超过一半的形状会标成金色。没有一种过半就算混切。切法不单独打分。</p>
    <button class="cta" data-do="close">继续切配</button>`)
  }
  function backgroundLayer(){
    const v=document.createElement('canvas');v.width=surface.width;v.height=surface.height
    v.getContext('2d').drawImage(surface,0,0)
    c.clearRect(0,0,720,480)
    return v
  }
  function setupTexture(){
    if(textures.has(board.id))return textures.get(board.id)
    whole(board.id,true);const start=backgroundLayer()
    whole(board.id,false);const clean=backgroundLayer()
    const v={start,clean}
    textures.set(board.id,v);return v
  }
  function trace(p){
    const path=new Path2D()
    path.moveTo(p.poly[0].x,p.poly[0].y)
    for(let i=1;i<p.poly.length;i++)path.lineTo(p.poly[i].x,p.poly[i].y)
    path.closePath()
    return path
  }
  function cropPiece(p,path,tex){
    // 收进刀口少许，露出木板。保留原来的皮纹与切口。
    const [edge,mid,hi,core]=palette[board.id],r=Math.min(1,Math.sqrt(p.area)/31)
    const base=c.getTransform()
    c.translate(p.dx,p.dy)
    c.save()
    c.translate(0,5*r);c.fillStyle=edge;c.fill(path)
    c.strokeStyle='#51200b73';c.lineWidth=1.2;c.stroke(path);c.restore()
    c.save();c.clip(path)
    c.fillStyle=mid;c.fill(path)
    const xs=p.poly.map(pt=>pt.x),ys=p.poly.map(pt=>pt.y)
    const x=Math.floor(Math.min(...xs))-1,y=Math.floor(Math.min(...ys))-1
    const w=Math.ceil(Math.max(...xs)-x)+1,h=Math.ceil(Math.max(...ys)-y)+1
    c.drawImage(tex,x*2,y*2,w*2,h*2,x,y,w,h)
    c.fillStyle=core+(board.id==='radish'?'24':'33');c.fill(path)
    c.lineWidth=7.6*r;c.strokeStyle=hi+'bd';c.stroke(path)
    c.lineWidth=2.65*r;c.strokeStyle=edge;c.stroke(path)
    c.restore();c.setTransform(base)
  }
  function renderPieces(tex,kick){
    const {pieces,stroke}=board
    const render=pieces.map(p=>({part:p,path:trace(p),dir:kick?stroke.motion.get(p)||0:0}))
    for(const {part:p,path,dir} of render){
      c.save()
      if(dir)c.translate(-stroke.v*dir*kick*4,stroke.u*dir*kick*4-kick*2)
      cropPiece(p,path,tex)
      c.restore()
    }
  }
  function drawDrag(){
    const {first,last,preview}=drag
    const angle=Math.atan2(last.y-first.y,last.x-first.x)
    const length=Math.hypot(last.x-first.x,last.y-first.y)
    const hits=preview?.hits||[]
    at(first.x,first.y,angle,()=>{
      c.shadowColor='#2511069c';c.shadowBlur=5;c.shadowOffsetY=2
      shape('M0 0H'+length,null,'#562b1788',7)
      shape('M0 0H'+length,null,'#fffbdd',2)
      for(const hit of hits){
        shape('M'+hit.lo+' 0H'+hit.hi,null,'#fffce6',7)
        shape('M'+hit.lo+' 0H'+hit.hi,null,'#39a079',3.3)
      }
      oval(0,0,4.6,4.6,'#fffcda');oval(length,0,6,6,hits.length?'#78d6a0':'#f6ca69',0,'#fff6c4',2)
    })
    if(hits.length){
      const msg='切开 '+hits.length+' 块'
      const x=Math.max(92,Math.min(628,last.x)),y=Math.max(100,Math.min(357,last.y-48))
      at(x,y,0,()=>{
        c.fillStyle='#173f32ed';c.beginPath();c.roundRect(-57,-20,114,40,20);c.fill()
        c.font='bold 20px "Microsoft YaHei",sans-serif';c.fillStyle='#fff2ce';c.textAlign='center';c.textBaseline='middle';c.fillText(msg,0,0)
      })
    }
  }
  function drawBoard(){
    if(!board.id){drawDirect();return}
    const b=board,tex=setupTexture()
    const since=b.stroke?t-b.stroke.when:10,move=since<.18?Math.sin(since/.18*Math.PI):0
    if(b.cut&&!b.cache&&!move){renderPieces(tex.clean,0);b.cache=backgroundLayer()}
    c.save();c.shadowColor='#34140794';c.shadowOffsetY=18;c.shadowBlur=26
    sprite('board',360,236,718,455);c.restore()
    c.save()
    c.shadowColor='#58240869';c.shadowOffsetY=6;c.shadowBlur=8
    if(!b.cut)c.drawImage(tex.start,0,0,720,480)
    else if(move){c.shadowColor='transparent';renderPieces(tex.clean,move)}
    else c.drawImage(b.cache,0,0,720,480)
    c.restore()
    if(move){
      const s=b.stroke
      at(s.first.x,s.first.y,Math.atan2(s.v,s.u),()=>{
        c.globalAlpha=1-since/.18
        for(const h of s.hits)shape('M'+h.lo+' 0H'+h.hi,null,'#fff6c9',6)
      })
    }
    let x=437,y=84,a=-.13
    if(move){
      const s=b.stroke,m=s.hits[Math.floor(s.hits.length/2)]
      const x0=(m.hi+m.lo)/2
      x=s.first.x+x0*s.u;y=s.first.y+x0*s.v
      a=Math.atan2(s.v,s.u)
      if(Math.cos(a)<0)a+=Math.PI
      x+=46*Math.cos(a)+39*Math.sin(a);y+=46*Math.sin(a)-39*Math.cos(a)
    }
    at(x,y,a,()=>{
      c.shadowColor='#3715057d';c.shadowOffsetY=11-move*8;c.shadowBlur=10
      sprite('knife',0,0,252-move*22,86-move*7)
    })
    if(drag)drawDrag()
  }

  function enterStove(){
    if(stage!=='prep')return
    if(!items.length){toast('备菜盘还是空的，先选食材或完成切配');return}
    stage='tools';drag=null
    pan={kind:currentMethod(),heat:[0,0],side:0,flip:0,fire:false,burnt:false,stir:0,angle:0,tip:'',stirred:0,hot:0,mix:0,pressed:0,lastSound:-1,spoonX:456,spoonY:283}
    refresh()
  }
  function backToPrep(){
    if(stage==='prep')return
    const go=()=>{stage='prep';drag=null;special=null;pan=null;refresh()}
    if(['mix','cook','shape','special'].includes(stage)){
      show('回到案板？','<p>备菜盘里的食材会保留，锅里的进度会重置。</p><div class="resultFoot"><button data-do="close" class="secondary">继续做</button><button class="cta" data-do="resetPan">重新备菜</button></div>');return
    }
    go()
  }
  const riceMode=()=>pan.kind==='rice'
  const ready=()=>!!pan&&!pan.burnt&&!pan.flip&&pan.heat[0]>=tuning.gold&&(riceMode()||pan.heat[1]>=tuning.gold)
  const onStove=()=>stage==='cook'
  function startCooking(){
    stage='cook';pan.fire=true;drag=null;refresh();beep('swish')
  }
  function startPan(){
    if(factories[pan.kind]){launchSpecial();return}
    if(pan.kind==='cake'){stage='mix';refresh()}
    else startCooking()
  }
  function flipCake(){
    if(!onStove()||riceMode()||pan.flip)return
    pan.flip=.001;beep('swish')
  }
  function swish(dx,dy){
    const p=pan, dist=Math.min(Math.hypot(dx,dy),200)
    if(t-p.lastSound>.28){beep('swish');p.lastSound=t}
    p.angle=Math.atan2(dy,dx);p.stir=Math.min(1,p.stir+dist/80)
    if(stage==='mix'){
      p.mix=Math.min(1,p.mix+dist/tuning.mixDistance)
      if(p.mix>=1){stage='shape';if(activeMeal()==='eggTofu')p.pressed=1;drag=null;beep('add');stoveUI()}
    }else if(onStove()&&riceMode()&&p.fire){
      p.stirred+=dist;p.hot=Math.max(0,p.hot-dist*.00115)
    }
  }
  function stoveUI(){
    const p=pan
    $('stock').className='paper stock heating '+(stage==='tools'?'':'working');$('undo').hidden=true
    if(stage==='tools'){toolPanel();return}
    $('stock').classList.toggle('progressOnly',stage==='mix'||stage==='shape')
    $('stock').classList.toggle('wok',onStove()&&riceMode())
    let txt=stage==='mix'?'在碗里滑动，把食材和面粉拌匀。':stage==='shape'?'按住面团，压成一张圆饼。':riceMode()?'长距离划动锅铲，让米饭受热均匀。停留太久会糊锅。':'一面变金黄就翻面，煎到两面都熟即可出锅。'
    if(riceMode()&&activeMeal()!=='rice')txt='沿锅底来回翻炒，让食材均匀受热。停留太久会糊锅。'
    if(activeMeal()==='eggTofu'&&!onStove())txt='在碗里拖动，让豆腐片裹满蛋液。裹好就能开火下锅。'
    $('stock').innerHTML=heading('pan','掌握火候')+`<div class="method sel"><img alt="" src="${riceMode()?media.pan:flatPanIcon}"><b>${recipes[p.kind].tool}</b></div><div class="cooktips">${txt}</div>`+
      group(onStove()?'火候 · 绿色区可出锅':'准备下锅')+`<div class="meter"><span id="firstLabel"></span><div id="firstMeter"></div></div><div class="meter" id="secondRow"><span id="secondLabel"></span><div id="secondMeter"></div></div>`
    $('material').textContent=stage==='mix'?'拌制':stage==='shape'?'成型':riceMode()?'翻炒':'煎饼'
    if(activeMeal()==='eggTofu')$('material').textContent=onStove()?'煎豆腐':'裹蛋液'
    if(activeMeal()==='pumpkinPan'&&stage==='mix')$('material').textContent='拌南瓜泥'
    $('actions').innerHTML=onStove()?`<button class="secondary" data-do="power" id="power"></button>${riceMode()?'':'<button data-do="flip" class="secondary">'+icon('flip')+'翻面</button>'}<button data-do="serve" id="serve" class="cta">装盘上菜</button>`:
      `<button data-do="resetPan" class="secondary">返回备菜</button><button class="cta" data-do="startCake" id="startCake" disabled>开火下锅</button>`
    p.tip='';updateControls()
  }
  function updateControls(){
    const p=pan,done=ready(),rice=riceMode(),side=p.side
    let info='',warn=false
    if(stage==='mix')info='在碗里搅拌，把食材拌匀'
    if(stage==='shape')info=p.pressed>=1?'饼压好了，开火下锅吧':'按住面团，把它压成圆饼'
    if(activeMeal()==='eggTofu'&&!onStove())info=stage==='mix'?'来回拖动，给豆腐片裹上蛋液':'裹好了，开火下锅吧'
    if(onStove()){
      const val=Math.max(...p.heat,p.hot)
      warn=p.fire&&(rice?val:p.heat[side])>=tuning.danger
      if(!p.fire)info=done?'已关火，现在可以上菜':'已关火，点开火继续烹饪'
      else if(warn)info=done?'快糊了，关火或马上上菜！':rice?'锅底冒烟了，快翻炒！':'这一面快糊了，快翻面！'
      else if(done)info='火候正好，可以装盘上菜了'
      else if(!rice)info=p.flip?'正在翻面':p.heat[side]>=tuning.gold?'这面金黄了，向上划或点翻面':'等这一面煎至金黄'
      else info=p.hot>.57?'锅底发烫了，赶快翻炒':'按住锅铲，在锅里来回拖动'
    }
    if(info!==p.tip){
      p.tip=info;$('hint').textContent=info;$('hint').classList.toggle('warn',warn)
      if(onStove()){
        $('power').innerHTML=icon('flame')+(p.fire?'关火':'开火')
        $('serve').disabled=!done
      }
    }
    const val=(id,k)=>$(id+'Meter').style.setProperty('--value',Math.min(100,k*100)+'%')
    if(onStove()){
      $('firstLabel').textContent=rice?'熟度':(side?'正面':'正面 · 煎')
      $('secondLabel').textContent=rice?'锅温':(side?'反面 · 煎':'反面')
      val('first',p.heat[0]);val('second',rice?p.hot:p.heat[1])
    }else{
      $('firstLabel').textContent=activeMeal()==='eggTofu'?'裹蛋液':stage==='mix'?'拌匀':'压饼'
      val('first',stage==='mix'?p.mix:p.pressed)
      $('secondRow').hidden=true;$('startCake').disabled=p.pressed<1
    }
  }
  function heatStep(dt){
    const p=pan
    p.stir=Math.max(0,p.stir-dt*2.8)
    if(stage==='shape'&&drag&&p.pressed<1){
      p.pressed=Math.min(1,p.pressed+dt*1.42)
      if(p.pressed===1)beep('add')
    }
    if(p.flip){
      p.flip+=dt/tuning.flipSeconds
      if(p.flip>=1){p.flip=0;p.side=1-p.side}
    }
    if(p.fire&&stage==='cook'){
      if(riceMode()){
        p.hot+=dt/tuning.burnSeconds
        p.heat[0]=Math.min(.18+p.stirred/2200,p.heat[0]+dt/tuning.riceSeconds*(1+p.stir*.55))
        if(p.heat[0]>=.73)p.heat[0]=Math.max(.73,p.hot)
      }else if(!p.flip)p.heat[p.side]+=dt/tuning.sideSeconds
      if(Math.max(...p.heat,p.hot)>=1){p.burnt=true;serve();return}
    }
    if(stage!=='tools')updateControls()
  }
  function skillet(){
    shape('M145 7 306 71Q330 85 310 103L142 59Z','#403126','#231f1c',6)
    shape('M197 34 310 76Q325 84 310 90L196 52Z',grad(200,30,196,57,'#dfae6d','#a45c32','#774123'),'#67361d',3)
    oval(298,80,8,5,'#3d291b')
    oval(0,0,218,176,grad(-90,-160,120,164,'#9e7760','#5f483b','#3f2b20'),0,'#412c1e',4)
    oval(0,-6,213,169,grad(-88,-162,91,151,'#b1a591','#343331','#61594c'),0,'#d1b890',5)
    oval(0,-5,192,149,grad(0,-132,0,147,'#292822','#524c42','#302e29'),0,'#675c50',3)
    for(let n=0;n<420;n++){
      const d=Math.sqrt((n+1)/420)
      oval(186*d*Math.cos(n*23),147*d*Math.sin(n*23),1.6,.97,n%2?'#15151140':'#fce6be22')
    }
  }
  function makeFlatIcon(){
    c.save();c.setTransform(1,0,0,1,0,0);c.translate(262,191);skillet();c.restore()
    const mini=document.createElement('canvas');mini.width=303;mini.height=194
    mini.getContext('2d').drawImage(surface,0,0,606,388,0,0,303,194)
    return mini.toDataURL()
  }
  const flatPanIcon=makeFlatIcon()
  function mixingBowl(){
    const p=pan
    if(activeMeal()==='eggTofu'||activeMeal()==='pumpkinPan'){mixNewFood();return}
    c.save();c.shadowColor='#2f130a9f';c.shadowOffsetY=16;c.shadowBlur=20
    sprite('bowl',360,212,448,405);c.restore()
    at(360,213,0,()=>{
      const press=p.pressed, mixing=stage==='mix', flatten=mixing?0:press
      oval(0,8,mixing?149:84+61*flatten,mixing?106:74+30*flatten,'#bc8044')
      oval(0,-3,mixing?149:84+61*flatten,mixing?111:83+26*flatten,grad(-44,-94,40,95,'#fff1c1','#ecc68f','#c88f50'),0,'#f2d094',6)
      for(let i=0;i<128;i++){
        const mov=6*p.mix, a=i*3.8+mov*(1+Math.cos(i)*.3),r=Math.sqrt((i+1)/128)
        const x=r*(mixing?136:73+55*flatten)*Math.cos(a),y=r*(mixing?93:69+23*flatten)*Math.sin(a)
        at(x,y,a+mov,()=>{
          const rad=find('radish'),col=i%4===0?'#91a751':i%3?'#fff9df':'#fae2b9'
          if(rad?.cut==='strip')shape('M-13 -4 Q2 3 13 -3',null,col,5)
          else oval(0,0,7,4,col)
        })
      }
      if(mixing){
        for(let i=0;i<6;i++)oval(Math.cos(i*1.04+p.mix*11)*68,Math.sin(i*1.04+p.mix*11)*46,50*(1-p.mix)+1,36*(1-p.mix)+1,'#fff8e3d6')
      }
    })
    if(stage==='mix')woodSpoon()
  }
  function woodSpoon(){
    const p=pan
    at(p.spoonX,p.spoonY,-.60,()=>{c.shadowColor='#31190767';c.shadowBlur=8;c.shadowOffsetY=6;sprite('spoon',102,0,302,82)})
  }
  function drawStove(){
    if(stage==='tools'&&factories[pan.kind]){drawPreview(pan.kind);return}
    if(stage==='mix'||stage==='shape'){mixingBowl();return}
    const p=pan
    at(360,217,0,()=>{
      c.save();c.shadowColor='#331506aa';c.shadowBlur=22;c.shadowOffsetY=14
      oval(0,21,244,185,'#28261f',0,'#28221e',5);c.restore()
      oval(0,14,233,180,'#504234',0,'#95745a',7)
      oval(0,8,224,176,p.fire?'#ea6423':'#1f1915')
      if(p.fire)for(let i=0;i<31;i++){
        const a=i*Math.PI*2/31
        at(Math.cos(a)*214,Math.sin(a)*167+11,a+Math.PI/2,()=>{
          const L=21+10*Math.sin(t*12+i*15)
          shape(`M-14 15Q-16 -8 8 -${L}Q4 0 14 16Z`,'#eb6520')
          oval(0,5,7,18,'#ffcf52',.3)
        })
      }
      if(riceMode())sprite('pan',0,0,584,395)
      else skillet()
      if(onStove()){
        if(extrasWok.has(activeMeal()))newPanFood()
        else drawPanFood(c,{kind:p.kind,items,heat:p.heat[p.side],flip:p.flip,side:p.side,stir:p.stir,angle:p.angle,t,fire:p.fire})
        if(p.fire)for(let n=0;n<7;n++){
          const u=(n*.31+t*.58)%1,x=122*Math.sin(n*8),y=-47+25*Math.sin(n)-u*108
          at(x,y,0,()=>{
            c.globalAlpha=(1-u)*.43;shape('M0 20Q-18 9 0 -8T0 -35',null,Math.max(p.hot,p.heat[p.side])>=.86?'#514331':'#fff9e3',7+u*11)
          })
        }
      }
    })
    if(riceMode()&&onStove())woodSpoon()
  }

  // 五种专用厨具各自管理手势、火候和动画，炒锅与平底锅共用翻炒/翻面逻辑。
  const scene={...art,get time(){return t},get items(){return items},get pan(){return pan},
    get stage(){return stage},find,recipes,category,beep,toast,activeMeal,riceMode,woodSpoon}
  Object.assign(scene,soup(scene))
  const factories={soup:scene.soupGame,fry:fry(scene),steam:steam(scene),grill:grill(scene),bake:bake(scene)}
  const {drawWokDish,drawPanFood,extrasWok,newPanFood,mixNewFood}=wok(scene)
  const toolImages={rice:media.pan,cake:flatPanIcon},previews={}
  let special=null,specialStamp=''
  function cancelHand(){if(drag&&special)special.cancel?.();drag=null}
  function directUI(){
    $('material').textContent='直接取料';$('undo').hidden=true
    $('hint').innerHTML=current().key.every(find)?icon('tick')+'主材已备齐，可继续选料或去灶台':icon('dish')+'主材不用切，点一下放入备菜盘'
    $('actions').innerHTML=current().key.map(id=>`<button data-do="pick" data-id="${id}" class="${find(id)?'cta':'secondary'}">${find(id)?icon('tick'):''}${names[id]}${find(id)?'已入盘':'入盘'}</button>`).join('')+'<button data-do="book" class="secondary">看菜谱</button>'
  }
  function directPress(pt){
    if(Math.abs(pt.y-228)>107)return
    const n=pt.x<360?0:1
    if(Math.abs(pt.x-(n?494:226))<=113)take(current().key[n])
  }
  function drawDirect(){
    c.save();c.shadowColor='#39160c96';c.shadowOffsetY=14;c.shadowBlur=21
    sprite('board',360,236,718,455);c.restore()
    current().key.forEach((id,n)=>{
      const x=n?494:226,y=221
      c.save();c.shadowColor='#4e170b6b';c.shadowOffsetY=11;c.shadowBlur=10;sprite('bowl',x,y,253,227);c.restore()
      sprite('icon'+id,x,y-6,173,148)
      if(find(id)){
        oval(x+72,y+53,22,22,'#215743',0,'#fff4ce',3)
        at(x+72,y+53,0,()=>shape('M-11 0L-2 8 12 -9',null,'#ffefbe',5))
      }
    })
  }
  function drawPreview(k){
    c.save()
    const view=pan?.preview||previews[k]
    if(view.preview)view.preview();else view.draw()
    c.restore()
  }
  function captureImage(fn,sx,sy,w,h,width){
    c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,720,480)
    c.lineCap='round';c.lineJoin='round';c.save();fn();c.restore()
    const small=document.createElement('canvas');small.width=width;small.height=Math.round(width*h/w)
    const g=small.getContext('2d');g.imageSmoothingQuality='high'
    g.drawImage(surface,sx*2,sy*2,w*2,h*2,0,0,width,small.height)
    return small.toDataURL('image/webp',.92)
  }
  async function initStations(){
    for(const id of ['egg','rice','flour','shrimp']){
      const im=new Image(200,168)
      im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(foodArt(id).replace('<svg ','<svg width="200" height="168" '))
      img['icon'+id]=im
    }
    await Promise.all(Object.values(img).map(im=>im.decode?.().catch(()=>{})))
    if(!panel.isConnected||finished)return
    for(const [k,factory] of Object.entries(factories)){
      const scene=previews[k]=factory()
      toolImages[k]=captureImage(()=>drawPreview(k),20,19,680,401,245)
      media[k+'Dish']=captureImage(()=>at(360,222,0,()=>scene.dish()),199,88,322,268,342)
    }
    for(const id of allMeals){
      if(media[id+'Dish'])continue
      const r=recipes[id],scene=factories[r.method]?.(id)
      media[id+'Dish']=captureImage(()=>at(360,222,0,()=>{
        if(scene)scene.dish()
        else drawWokDish(id)
      }),199,88,322,268,342)
    }
    if(home)start(firstOrder(meal==='egg'?'rice':'cake'))
    else catalog(false)
    requestAnimationFrame(frame)
  }
  function toolPanel(){
    const k=pan.kind,r=recipes[activeMeal()]
    pan.preview=factories[k]?.(activeMeal())
    $('undo').hidden=true;$('stock').className='paper stock heating utensil'
    $('stock').innerHTML=heading('pan','选择厨具')+`<div class="toolList">${methods.map(id=>`<button class="method ${id===k?'sel':''}" data-do="tool" data-id="${id}" aria-pressed="${id===k}"><img src="${toolImages[id]}" alt=""><b>${recipes[id].tool}</b></button>`).join('')}<button data-do="book" class="method recipeTool">${icon('book')}菜谱</button></div>`
    $('material').textContent=r.way+' · '+r.tool
    $('hint').textContent=r.tool+'已就位，确认用料后开始制作'
    $('actions').innerHTML=`<button class="secondary" data-do="back">返回备菜</button><button class="cta fire" data-do="fire">${icon('flame')}${r.go}</button>`
  }
  function launchSpecial(){
    cancelHand();special=factories[pan.kind](activeMeal());stage='special';refresh();beep('swish')
  }
  function specialPanel(){
    $('undo').hidden=true;$('stock').className='paper stock heating working extra'
    $('stock').innerHTML=heading('pan',recipes[pan.kind].tool)+`<div class="method sel"><img alt="" src="${toolImages[pan.kind]}"><b id="phaseName"></b></div><p class="cooktips" id="instructions"></p><div id="meterSet"></div>`
    specialStamp='';syncSpecial()
  }
  function syncSpecial(){
    if(stage!=='special')return
    const info=special.status()
    if(info.burnt){pan.burnt=true;pan.reason=info.reason||'这份'+current().name+'火候过了，下次早点收火。';serve();return}
    const meters=info.meters||[],buttons=info.buttons||[]
    const stamp=JSON.stringify([info.label,buttons.map(x=>x.slice(0,2)),meters.map(a=>a[0])])
    if(stamp!==specialStamp){
      specialStamp=stamp
      $('actions').innerHTML=buttons.map(([id,title])=>`<button class="secondary" data-do="game" data-id="${id}">${title}</button>`).join('')+'<button class="cta" data-do="serve" id="serve">装盘上菜</button>'
      $('meterSet').innerHTML=meters.map(([text],i)=>`<div class="meter"><span>${text}</span><div id="heat${i}"></div></div>`).join('')
      $('phaseName').textContent=info.label;$('material').textContent=info.label
    }
    if($('instructions').textContent!==info.tips)$('instructions').textContent=info.tips
    if($('hint').textContent!==info.hint)$('hint').textContent=info.hint
    $('hint').classList.toggle('warn',!!info.warn)
    buttons.forEach(([,name,off],i)=>{$('actions').children[i].disabled=!!off})
    $('serve').disabled=!info.ready
    meters.forEach(([,v,mode],i)=>{
      const el=$('heat'+i)
      el.style.setProperty('--value',Math.min(100,Math.max(0,v*100))+'%')
      el.classList.toggle('filled',mode==='progress')
    })
  }

  function position(e){
    const r=surface.getBoundingClientRect()
    return {x:(e.clientX-r.left)*720/r.width,y:(e.clientY-r.top)*480/r.height}
  }
  const nearPan=pt=>Math.hypot((pt.x-360)/238,(pt.y-215)/194)<1.06
  function moveSpoon(pt){
    const dx=pt.x-360,dy=pt.y-213
    const scale=Math.max(1,Math.hypot(dx/160,dy/114))
    pan.spoonX=360+dx/scale;pan.spoonY=213+dy/scale
  }
  surface.addEventListener('pointerdown',e=>{
    if(e.button!==0||drag||pop.open||stage==='result')return
    const pt=position(e)
    if(stage==='special'){
      e.preventDefault();surface.setPointerCapture(e.pointerId)
      drag={pointer:e.pointerId,first:pt,last:pt,moved:false}
      special.down?.(pt);return
    }
    if(stage==='prep'){
      if(!board.id){directPress(pt);return}
      if(board.done){toast('已放入备菜盘，点「取回再切」继续');return}
    }else if(stage==='tools'){toast('点下方「'+recipes[activeMeal()].go+'」开始');return}
    else if(!nearPan(pt))return
    e.preventDefault()
    surface.setPointerCapture(e.pointerId)
    drag={pointer:e.pointerId,first:pt,last:pt,moved:false}
    if(stage==='mix'||onStove()&&riceMode())moveSpoon(pt)
  })
  function pointerMove(e){
    if(drag?.pointer!==e.pointerId)return
    const pt=position(e),{first,last}=drag, dx=pt.x-last.x,dy=pt.y-last.y
    drag.last=pt
    if(stage==='special'){special.move?.(pt,last);return}
    if(Math.hypot(pt.x-first.x,pt.y-first.y)>10)drag.moved=true
    if(stage==='prep'){
      drag.preview=planStroke(board.pieces,first,pt,e.pointerType==='touch')
    }else if(onStove()&&!riceMode()){
      if(first.y-pt.y>58){flipCake();drag=null}
    }else if(stage==='mix'||onStove()){
      if(nearPan(pt)){
        moveSpoon(pt)
        if(nearPan(last))swish(dx,dy)
      }
    }
  }
  surface.addEventListener('pointermove',pointerMove)
  surface.addEventListener('pointerup',e=>{
    if(drag?.pointer!==e.pointerId)return
    pointerMove(e)
    if(!drag)return
    const {preview,moved,last}=drag;drag=null
    if(stage==='special'){special.up?.(last);return}
    if(stage==='prep'){
      finishStroke(preview)
    }else if(!moved&&(stage==='mix'||onStove()&&riceMode()))swish(150,0)
    else if(!moved&&onStove())flipCake()
  })
  for(const evt of ['lostpointercapture','pointercancel'])surface.addEventListener(evt,e=>{if(drag?.pointer===e.pointerId)cancelHand()})
  surface.addEventListener('keydown',e=>{
    if(e.key!==' '&&e.key!=='Enter')return
    e.preventDefault()
    if(stage==='prep'||inMenu||pop.open)return
    else if(stage==='mix'||onStove()&&riceMode())swish(186,0)
    else if(stage==='shape'){pan.pressed=1;updateControls()}
    else if(onStove())flipCake()
  })
  // 滑动后马上点按时，部分触屏浏览器只派发 pointerup。等原生点击结束后再补一次。
  let touchButton, pendingTap
  root.addEventListener('pointerdown',e=>{
    if(e.pointerType!=='touch')return
    const btn=e.target.closest('button[data-do]')
    touchButton=btn?{btn,x:e.clientX,y:e.clientY,id:e.pointerId}:null
  })
  root.addEventListener('pointerup',e=>{
    if(!touchButton||touchButton.id!==e.pointerId)return
    const {btn,x,y}=touchButton;touchButton=null
    if(Math.hypot(e.clientX-x,e.clientY-y)>12||!btn.contains(root.elementFromPoint(e.clientX,e.clientY)))return
    pendingTap=btn
    setTimeout(()=>{
      if(pendingTap===btn&&btn.isConnected&&!btn.disabled){
        pendingTap=null;btn.click()
      }
    },125)
  })
  // 入盘会刷新案板和食材篮。先提交这次点按，避免紧接着选料时覆盖它。
  $('actions').addEventListener('touchend',e=>{
    const btn=pendingTap
    if(!e.cancelable||e.touches.length||btn?.dataset.do!=='pack'||!btn.contains(e.target))return
    e.preventDefault()
    pendingTap=null
    btn.click()
  },{passive:false})
  root.addEventListener('keydown',e=>{
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&!pop.open&&!inMenu&&stage==='prep'){e.preventDefault();undoSlice()}
  })
  root.addEventListener('click',e=>{
    const el=e.target.closest('button[data-do]')
    if(finished||!panel.isConnected||!el||el.disabled||pop.open&&!pop.contains(el))return
    if(el===pendingTap)pendingTap=null
    const {do:act,id}=el.dataset
    if(act!=='sound'&&act!=='pick')beep()
    switch(act){
      case 'close':pop.close();break
      case 'help':help();break
      case 'book':kitchenMenu.book(order.dish);break
      case 'exit':exit();break
      case 'leave':leave();break
      case 'eat':if(home&&stage==='result')exit(true);break
      case 'stock':if(service&&!opened)shopping();break
      case 'switch':catalog(stage!=='result');break
      case 'guests':kitchenMenu.chooseOrder();break
      case 'selectMeal':fromMenu(+id);break
      case 'leaveMenu':leaveCatalog();break
      case 'random':{
        const onSale=allMeals.filter(canServe),unseen=onSale.filter(k=>!cleared.has(k)),pool=unseen.length?unseen:onSale
        start(firstOrder(pool[Math.floor(Math.random()*pool.length)]));break
      }
      case 'way':kitchenMenu.chooseWay(+id);break
      case 'game':if(stage==='special'){special.press?.(id);syncSpecial()}break
      case 'sound':
        audioOn=!audioOn;el.innerHTML=icon(audioOn?'sound':'mute')
        el.setAttribute('aria-label',audioOn?'关闭音效':'开启音效')
        if(audioOn)beep();break
      case 'order':start(+id);break
      case 'next':start(nextOrder(order.id,canServe));break
      case 'retry':start(order.id);break
      case 'pick':take(id);break
      case 'remove':removeItem(id);break
      case 'clear':items=[];drafts.clear();loadBoard(board.id);break
      case 'suggest':suggest(+id);break
      case 'fromSlot':pop.close();take(id);break
      case 'undo':undoSlice();break
      case 'reCut':resetSlice();break
      case 'pack':packCut();break
      case 'resume':resumeSlice();break
      case 'guide':shapeGuide();break
      case 'ignore':pop.close();enterStove();break
      case 'draft':pop.close();loadBoard(id);break
      case 'stove':checkDrafts();break
      case 'back':backToPrep();break
      case 'resetPan':pop.close();stage='tools';backToPrep();break
      case 'tool':pan.kind=id;stoveUI();break
      case 'fire':startPan();break
      case 'startCake':if(pan.pressed===1)startCooking();break
      case 'flip':flipCake();break
      case 'power':pan.fire=!pan.fire;pan.tip='';updateControls();break
      case 'serve':serve();break
    }
  })
  pop.addEventListener('cancel',e=>{if(dialogType==='result')e.preventDefault()})
  pop.addEventListener('click',e=>{
    if(e.target!==pop||dialogType==='result')return
    const r=pop.getBoundingClientRect()
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)pop.close()
  })
  document.addEventListener('visibilitychange',()=>{lastFrame=0;cancelHand()},{signal:signal.signal})
  function frame(ms){
    if(!panel.isConnected||finished){signal.abort();return}
    requestAnimationFrame(frame)
    if(inMenu||pop.open||document.hidden||stage==='result'){lastFrame=0;return}
    if(lastFrame&&ms-lastFrame<1000/45)return
    const dt=lastFrame?Math.min(.085,(ms-lastFrame)/1000):0
    lastFrame=ms;t+=dt
    if(stage==='special'){special.tick(dt);syncSpecial()}else if(pan)heatStep(dt)
    if(stage==='result')return
    c.setTransform(2,0,0,2,0,0);c.lineCap='round';c.lineJoin='round'
    c.clearRect(0,0,720,480)
    if(stage==='prep')drawBoard()
    else if(stage==='special'){c.save();special.draw();c.restore()}
    else drawStove()
  }
  initStations().catch(error=>{
    console.error(error)
    if(panel.isConnected&&!finished)show('灶台暂时没准备好','<button class="cta" data-do="exit">返回</button>','result')
  })
}
