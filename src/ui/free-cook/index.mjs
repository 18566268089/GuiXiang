import {ingredients,methods,cutName as cuts,dishByKey} from '../../data/free-cook.mjs'
import {showTime} from '../../data/travel.mjs'
import {ct} from '../../data/career.mjs'
import {evaluateMeal,slot} from '../../systems/cooking/free-cook.mjs'
import {knifeModel,piece,planStroke,summarize} from '../../systems/cooking/cut.mjs'
import {freeStock,freeIssue,guessDish,madeDish,serviceSetup} from '../../systems/career/free-service.mjs'
import {tableWork,tableOrder,tableMenu} from '../../systems/career/regular-service.mjs'
import {shiftIssue} from '../../systems/career/shop.mjs'
import {studio} from '../../systems/career/workmanship.mjs'
import {sound} from '../../audio/sound.mjs'
import {sprite as drawSprite} from '../../shared/artwork.mjs'
import {icon,foodArt} from './ingredients.mjs'
import {recipes as freeRecipes,tableRecipes,names,tickets,firstOrder,menu,allMeals,nextOrder,portrait} from './menu.mjs'
import {regularTable} from './regular.mjs'
import {dining} from './dining.mjs'
import {installCounter} from './counter.mjs'
import {market} from './market.mjs'
import {art as artTile,paint,plate,toolArt,usePaint} from './paint.mjs'
import {drawing} from './drawing.mjs'
import {wok} from './wok.mjs'
import {soup} from './soup.mjs'
import {fry} from './fry.mjs'
import {steam} from './steam.mjs'
import {grill} from './grill.mjs'
import {bake} from './bake.mjs'

function utensils(){
  const img={}
  for(const [name,n,w,h] of [
    ['board',0,607,316],['pan',1,557,368],['bowl',2,374,340],['knife',4,623,224],['spoon',5,683,195]
  ]){
    const tile=document.createElement('canvas')
    tile.width=w;tile.height=h
    drawSprite(tile.getContext('2d'),'kitchen',n,w/2,h,w,h)
    img[name]=tile
  }
  return img
}

// 仅在进入灶间时创建画布和订单。案板、火候、切片缓存随离场释放。
export function mountFreeCook(host,s,{mode,own=false,hero={},initialTool,reduced=false,close,commit,meal,done,attachHall,quit}){
  const restaurant=mode==='service'||mode==='regular',home=mode==='meal',practice=mode==='practice'
  const recipes=restaurant?{...freeRecipes,...tableRecipes}:freeRecipes
  const counter=!home
  const venue=home?'老屋灶台':restaurant?(own?ct('shopOwn'):'陈记面馆'):'自由试菜'
  const panel=document.createElement('section')
  panel.id='freeCook';panel.tabIndex=-1;panel.setAttribute('aria-label',venue)
  const root=panel.attachShadow({mode:'open'})
  root.append(document.getElementById('freeCookTemplate').content.cloneNode(true))
  usePaint(panel)
  host.replaceChildren(panel)
  panel.focus({preventScroll:true})
  const $=id=>root.getElementById(id),surface=$('surface'),c=surface.getContext('2d'),pop=$('popup')
  $('venue').textContent=venue
  $('app').classList.toggle('family',home)
  const art=drawing(c,utensils())
  const {at,shape,oval,whole,outline,sketch,sprite,grad,palette}=art
  const cleared=new Set(),labels=['主材','配菜','调料']
  let order,items=[],stage='prep',board,pan,drag=null,audioOn=true,noticeTime,dialogType='',t=0
  const app=$('app')
  let lastFrame=0
  // 两个店内入口都从同一库存取料，只有独立练习提供全套食材。
  let opened=false,stock=practice?Object.fromEntries(ingredients.map(i=>[i.key,1])):freeStock(s),finished=false
  let method,zone='prep',plated
  const updateCounter=counter?installCounter($,restaurant,recipes):null
  const roomOptions={s,own,hero,venue,reduced,attachHall,$,commit,show,beep,leave,exit,
    hide(){cancelHand();app.hidden=true;lastFrame=0},
    start, resume(ready,ref){if(ref)order=ref;app.hidden=false;switchZone(ready||order.bill?'cook':'prep')},
    updateStock(){stock=freeStock(s)}
  }
  const diningRoom=restaurant?dining(roomOptions):null
  const regularRoom=restaurant?regularTable(roomOptions):null
  const setup=restaurant?serviceSetup(s,own):null
  const learned=restaurant&&!shiftIssue(s,own)?tableMenu(s,setup):[]
  // 订单只在同一盘食材有多种做法时优先匹配。无订单时仍可按手艺菜的主材认菜。
  function inferred(tray=items){
    const free=guessDish({kind:method,items:tray},order.dish)
    if(!restaurant||opened)return free
    const pairs=learned.filter(d=>(d.kind===method||d.key==='xuDish'&&method==='rice'&&!setup.methods.includes('cake'))&&
      [d.main1,d.main2].every(id=>tray.some(it=>it.id===id)))
    return pairs.find(d=>d.key===order.dish)?.key||free||pairs[0]?.key
  }
  const targetDish=()=>inferred()||(order.bill||method===currentMethod()?order.dish:method)
  const locked=()=>stage!=='prep'&&stage!=='tools'
  const processing=()=>stage==='mix'||stage==='shape'||stage==='special'&&special.status().preparing
  const cookingKind=()=>counter?recipes[targetDish()].kind||method:currentMethod()
  const processName=()=>method==='bake'?'成型':method==='steam'||cookingKind()==='cake'?'拌制':''
  const current=()=>recipes[order.dish]
  const currentMethod=()=>current().method
  const activeMeal=()=>counter?pan.dish:pan.kind===currentMethod()?order.dish:pan.kind
  const category=id=>slot(counter?recipes[pan?.dish||targetDish()]:current(),id)
  const tools=setup?.methods||methods
  const available=id=>home?current().key.includes(id):stock[id]>0
  const kitchenMenu=menu({$,show,mode,cleared})
  const find=id=>items.find(x=>x.id===id)
  const foodLabel=it=>names[it.id]+(it.cut==='mixed'?'混切':it.cut?cuts[it.cut][1]:'')
  const hasSpace=id=>!!find(id)||items.filter(x=>category(x.id)===category(id)).length<2
  const signal=new AbortController()
  function exit(eat=false,afterDoor){
    if(finished||!panel.isConnected)return
    finished=true
    diningRoom?.clear()
    regularRoom?.clear()
    signal.abort()
    clearTimeout(noticeTime)
    if(pop.open)pop.close()
    if(afterDoor){quit();afterDoor()}
    else if(eat)done()
    else close()
  }
  function beep(kind='tap'){
    if(audioOn)sound.fx(({cut:'wood',win:'success',fail:'tap',add:'letter',swish:'wood'})[kind]||'tap')
  }
  function homeMealUI(){
    $('face').style.cssText=portrait(order)
    $('mealName').textContent=current().name
    $('balance').textContent=showTime(s.minute)+'　'+s.cash+' 元'
    $('words').innerHTML='<strong>给自己做一顿</strong><span>'+current().name+' · '+(meal==='egg'?'鸡蛋和米饭已备好':'面粉由家里提供，开饭时扣白萝卜')+'</span>'
  }
  function shopping(){
    const key=order&&inferred()
    const dish=dishByKey[key]||learned.find(d=>d.key===key)
    market({s,own,dish,show,pop,commit,
      store:order&&(()=>{
        stock=freeStock(s)
        if(order.bill)Object.assign(order,tableOrder(s,own,order.dish))
        refresh()
      }),
      openDay:order?.bill?null:(cost,selected)=>{
        opened=true;stock=freeStock(s)
        diningRoom.open(cost,selected?firstOrder(selected):undefined)
      }})
  }
  function start(ref,station=recipes[ref.dish].method){
    if(!tools.includes(station))return
    cancelHand();pop.close()
    method=station;order=ref
    if(restaurant)stock=freeStock(s)
    app.hidden=false;panel.scrollTop=0;lastFrame=0
    items=[];stage='prep';pan=null;drag=null;zone='prep';plated=null;special=null
    drafts.clear()
    if(home)homeMealUI()
    $('stock').scrollLeft=0
    loadBoard(home&&current().board&&available(current().board)?current().board:null)
  }
  function choosePractice(id){
    if(!practice||!tickets[id])return
    if(stage!=='result'&&items.length){
      const name=recipes[tickets[id].dish].name
      return show('换做'+name+'？',`<p>更换练习会清空这份试菜的备菜盘和火候。</p><div class="resultFoot"><button class="secondary" data-do="close">继续做</button><button class="cta" data-do="order" data-id="${id}">换一道</button></div>`)
    }
    start(tickets[id])
  }
  function leave(){
    if(opened)return diningRoom.closeDay()
    if(order?.bill&&app.hidden)return regularRoom.backToStation()
    if((restaurant||stage!=='result')&&(items.length||[...drafts.values()].some(b=>b.cut))){
      return show('离开灶台？','<p>这份菜的制作进度会清空，不扣食材。</p><div class="resultFoot"><button class="secondary" data-do="close">继续做</button><button class="cta" data-do="exit">离开</button></div>')
    }
    exit()
  }
  function back(){
    if(pop.open){
      if(dialogType==='failed')return rework()
      if(dialogType!=='result')return pop.close()
      return exit()
    }
    if(opened)return app.hidden?leave():returnToHall()
    leave()
  }
  panel.addEventListener('back',back)
  // 选料会重绘货架，刚点过的按钮移除后浏览器会把焦点退回 body。
  document.addEventListener('keydown',e=>{
    if((opened||order?.bill)&&!$('hall').hidden&&!pop.open)return
    if(!panel.isConnected||(e.target!==panel&&e.target!==document.body))return
    e.stopPropagation()
    if(e.key==='Escape'){e.preventDefault();if(!e.repeat)back()}
    else if(counter&&!app.hidden&&!pop.open&&['1','2','3'].includes(e.key)&&!e.altKey&&!e.ctrlKey&&!e.metaKey){
      e.preventDefault();switchZone(['prep','process','cook'][+e.key-1])
    }
  },{signal:signal.signal})
  function serve(){
    if(stage==='result'||!pan||(!pan.burnt&&!(special?special.status().ready:ready())))return
    pan.fire=false;stage='result';drag=null
    const mealData={items,kind:pan.kind,burnt:pan.burnt,reason:pan.reason}
    if(restaurant){
      const hand=tableRecipes[pan.dish]
      if(hand)Object.assign(mealData,{overheated:Math.max(pan.hot,...pan.heat)>=tuning.danger,assist:pan.assist})
      const check=hand?tableWork(s,pan.dish,mealData):null
      const dish=hand?check.ok&&pan.dish:madeDish(mealData,pan.dish)
      if(dish){
        const recipient=hand?(order.bill&&dish===order.dish?order:tableOrder(s,own,dish)):null
        plated={...mealData,dish,recipient:recipient?.who,table:recipient}
        beep('add');switchZone('cook')
      }else{
        const failed=check||evaluateMeal(firstOrder(pan.dish),mealData)
        beep('fail')
        show(failed.title,`<p>${failed.reason}</p><p>这份没有上桌，不扣食材。可以换料重做。</p>
          <div class="resultFoot"><button class="secondary" data-do="retryHall">回面馆</button><button class="cta" data-do="rework">重新备菜</button></div>`,'failed')
      }
      return
    }
    review(mealData)
  }
  function review(mealData){
    // 未指定练习题时按实际用料认菜，不用虚构客人的口味评价试菜。
    const key=order.id?order.dish:pan.dish
    const v=evaluateMeal(order.id||firstOrder(key),mealData)
    if(v.ok)cleared.add(key)
    beep(v.ok?'win':'fail')
    const guest=practice&&order.id
    const title=v.title+(guest?' · '+v.grade:'')
    const who=home?'家常饭':guest?`<i class="portrait" style="${portrait(order)}"></i>${order.who}`:'自由试菜'
    const feedback=v.ok&&!home&&!guest?'这份练习不扣库存，也不计入营业收入。':v.reason
    const actions=home?
      `<button class="cta" data-do="${v.ok?'eat':'retry'}">${v.ok?'开饭':'重新做'}</button><button class="secondary" data-do="exit">返回灶台</button>`:
      `<div class="resultFoot"><button class="secondary" data-do="exit">结束试菜</button>
        <button class="cta" data-do="retry">${v.ok?'再做一份':'重新做'}</button></div>
        <button data-do="next">下一单 ${icon('arrow')}</button>`
    show(home?(v.ok?'饭做好了':'再试一次'):guest?'饭后评价':'试菜结果',`<div class="serving">
      ${v.ok?plate(key):''}<div class="receiptPaper"><div class="result">
      <div class="guest">${who}<strong>${guest?v.grade:v.ok?'做好了':'重做'}</strong></div>
      <p>${feedback}</p><h2 class="${v.ok?'':'bad'}">${title}</h2></div>
      <div class="review"><div>本次用料　${items.map(foodLabel).join('、')}</div>${v.note&&guest?'<div>'+v.note+'</div>':''}</div>
      </div></div><div class="servedActions">${actions}</div>`,'result')
    $('balance').textContent=showTime(s.minute)+'　'+s.cash+' 元'
  }
  root.querySelectorAll('[data-ico]').forEach(el=>el.outerHTML=icon(el.dataset.ico==='volume'?'sound':el.dataset.ico))
  const tuning={riceSeconds:8,burnSeconds:17,sideSeconds:11,gold:.60,danger:.86,flipSeconds:.46,mixDistance:720}
  function toast(msg){
    clearTimeout(noticeTime);$('notice').textContent=msg;$('notice').classList.add('on')
    noticeTime=setTimeout(()=>$('notice').classList.remove('on'),1850)
  }
  const group=s=>`<div class="group">${s}</div>`
  function tile(id,act='pick'){
    const state=find(id)?'chosen':board?.id===id?'active':drafts.get(id)?.history.length?'draft':''
    const label=names[id]+(counter&&stock[id]>1?' ×'+stock[id]:'')
    const image=id==='egg'?`<span class="eggs">${artTile('bowl')}${foodArt(id)}</span>`:foodArt(id)
    return `<button class="pick ${state}" data-do="${act}" data-id="${id}" aria-label="${names[id]}" aria-pressed="${!!find(id)}">${image}<span class="paperTag">${find(id)?icon('tick'):''}${label}</span></button>`
  }
  const shelf=()=>ingredients.filter(i=>available(i.key))
  function stockUI(){
    const ids=shelf(),more=ids.filter(i=>i.key!==board.id)
    const small=more.length<=2
    const arranged=small?more:[...ids].sort((a,b)=>category(a.key)-category(b.key))
    const rack=$('stock'),scroll=rack.scrollLeft
    rack.className=small?'handful':'spread'
    rack.innerHTML=arranged.map(i=>tile(i.key)).join('')
    rack.scrollLeft=scroll
    $('app').classList.toggle('many',!small)
    $('pantry').hidden=home
  }
  function pantry(){
    const ids=shelf()
    const groups=labels.map((label,n)=>{
      const list=ids.filter(i=>category(i.key)===n)
      if(!list.length)return ''
      return group(label)+`<div class="foodgrid">${list.map(i=>tile(i.key,'fromSlot')).join('')}</div>`
    })
    show('食材篮',groups.join('')+'<p>点选食材取用，打勾的已在备菜盘里。</p>','basket')
  }
  function trayUI(){
    $('tray').innerHTML=`<button class="trayLink" data-do="tray" aria-label="查看备菜盘，已有 ${items.length} 份">${icon('dish')}<span>备菜盘</span>${items.length}</button>`+
      (stage==='prep'?`<button class="cta" data-do="stove">去灶台 ${icon('arrow')}</button>`:'')
  }
  function suggest(index){
    const options=Object.keys(names).filter(id=>available(id)&&category(id)===index&&!find(id))
    if(!options.length)return toast(counter?'这一栏没有其他存货了':'可选的食材都在盘里了')
    const tiles=options.map(id=>`<button class="pick" data-do="fromSlot" data-id="${id}">${foodArt(id)}<span>${names[id]}</span></button>`).join('')
    show('选取'+labels[index],`<div class="foodgrid">${tiles}</div>`)
  }
  function showTray(){
    const locked=stage!=='prep'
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
    show(locked?'本单用料':'备菜盘',slots+clear,'tray')
  }
  function returnToHall(){
    if(!opened)return leave()
    if(plated)return diningRoom.send(plated)
    diningRoom.toHall(!!items.length)
  }
  function switchZone(next){
    if(app.hidden||!['prep','process','cook'].includes(next))return
    cancelHand();zone=next;lastFrame=0
    if(!locked()){
      pan=null;stage='prep'
      if(next==='cook')return enterStove()
      if(next==='process'&&!board.id)return loadBoard(items.find(it=>palette[it.id])?.id||null)
    }
    refresh()
  }
  function changeStock(id){
    if(locked()||!available(id)||zone!=='prep')return
    if(find(id)){
      drafts.delete(id)
      items=items.filter(x=>x.id!==id)
      if(board.id===id)return loadBoard(null)
    }else{
      const candidate=[...items,{id,cut:''}]
      const recipe=recipes[inferred(candidate)||targetDish()]
      const sizes=[0,0,0]
      for(const it of candidate)sizes[slot(recipe,it.id)]++
      const over=sizes.findIndex(n=>n>2)
      if(over>=0)return toast(labels[over]+'最多两种，先放回一种')
      items=candidate;beep('add')
    }
    refresh()
  }
  function rework(){
    pop.close();cancelHand();pan=null;special=null;plated=null;stage='prep';switchZone('prep')
  }
  function counterUI(){
    const view=zone==='prep'?'shelf':zone==='process'&&!processing()?'cut':
      zone==='cook'&&plated?'plate':zone==='cook'&&processing()?'waiting':'game'
    updateCounter({zone,method,order,opened,stock,items,board,category,foodLabel,locked:locked(),
      view,process:stage==='shape'?'成型':processName(),dish:pan?.dish||targetDish(),plated})
    if(view!=='game')return
    $('mealName').textContent=recipes[pan.dish].name
    $('material').disabled=true
    if(stage==='special')specialPanel()
    else stoveUI()
    $('tray').innerHTML=`<button class="trayLink" data-do="tray" aria-label="查看本单用料">${icon('dish')}${items.length}</button>`
  }
  function refresh(){
    $('app').dataset.stage=stage
    if(counter){
      $('progress').innerHTML='';$('progress').removeAttribute('title');$('hint').className=''
      return counterUI()
    }
    $('app').classList.toggle('isCook',stage!=='prep')
    $('app').classList.remove('many')
    $('prepTab').classList.toggle('here',stage==='prep')
    $('cookTab').classList.toggle('here',stage!=='prep')
    $('cookTab').textContent=stage==='prep'?'灶台':recipes[pan.kind].way
    $('material').disabled=stage!=='prep'||!board.id
    $('pantry').hidden=stage!=='prep'||home
    $('progress').innerHTML=''
    $('progress').removeAttribute('title')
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
    if(counter)return show(order.bill?'常客点单':restaurant?'面馆怎么忙':'试菜怎么做',`<div class="steps">
      ${!app.hidden&&$('progress').title?'<p><b>灶前做法</b><br>'+$('progress').title+'</p>':''}
      ${practice?'<p><b>试菜</b>　食材随意取用，不花钱，不消耗库存。点菜谱可以换菜和厨具。</p>':
        '<p><b>食材架</b>　店里共用一份库存。开门前点备货，确认入库时付钱或转入自家菜。送餐后才扣掉盘中的用料。</p>'}
      ${restaurant&&own?'<p><b>布置</b>　开门前点「布置店铺」选购厨具，留出操作的一面。方向键走动，靠近后按 E 互动。</p>':''}
      ${order.bill?'<p><b>常客</b>　纸签上是客人的需求。主材、配菜和调料各可选两种，装盘后点客人送餐。</p>':restaurant?'<p><b>开门</b>　开门后不补货。点气泡看口味，点厨具走过去。想练习可从店内食材架进入自由试菜。</p>':''}
      <p><b>备菜</b>　点架上的食材取放，主材、配菜、调料各两种。参考单不会替你选料。</p>
      <p><b>处理</b>　点盘中的食材，划过案板下刀，切法自动记下。做饼、蒸蛋等可在这里拌制或成型。不用处理的直接去烹饪区。</p>
      <p><b>烹饪</b>　按 1、2、3 或点顶部切换。离开当前区域时暂停。${opened?'回面馆后从原台续做，换台需放弃这份进度。':''}</p>
      ${opened?'<p><b>送餐</b>　装盘后选一位客人，按实际收菜人的口味结账。错送仍会扣料和计时。打烊后余料保留。</p>':''}</div>
      <button class="cta" data-do="close">知道了</button>`)
    show('灶台怎么玩',`<div class="steps">${!app.hidden&&stage==='special'&&$('progress').title?'<p><b>当前做法</b><br>'+$('progress').title+'</p>':''}<p><b>一 · 挑选食材</b><br>点桌上的食材取料。鸡蛋、米饭、虾仁、青豆和调料等直接入盘。取出需切配的食材时，会自动放到案板上。点备菜盘里的材料可移除。切过的食材会保留，换回来还能接着切。</p>
    <p><b>二 · 动手切配</b><br>按住划过食材，松开下刀。一刀能切过多块，也能只切一块。片、丝、丁、块按形状和分量判断。切好后放入备菜盘。点下方切配结果可查看辨认方式。</p>
    <p><b>三 · 下锅</b><br>去灶台挑选厨具，按每道菜的做法烹饪。注意食材颜色和火候提示，装盘上菜后可以查看客人的评价。</p>
    <p>这顿饭使用家里的主材，点开饭才会消耗。打开菜谱或切出页面时暂停加热。</p></div><button class="cta" data-do="close">知道了</button>`)
  }

  const drafts=new Map()
  const forms={slice:'片',strip:'丝',dice:'丁',chunk:'块',mixed:'混切'}
  function loadBoard(id){
    if(id===null){board={id:null,history:[]};drag=null;refresh();return}
    if(!drafts.has(id))drafts.set(id,{id,pieces:[piece(outline(id),false)],history:[],done:false,cut:'',portions:[],stroke:null})
    board=drafts.get(id);still=null;drag=null
    refresh()
  }
  function detect(){
    const b=board
    const {cut,portions}=summarize(b.pieces)
    b.cut=cut;b.portions=portions;still=null
    if(counter){
      Object.assign(find(b.id),{cut,portions})
      return refresh()
    }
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
    if(counter)Object.assign(find(board.id),{cut:'',portions:[]})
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
    if(pending.length===1&&pending[0]===board&&category(board.id)===0&&hasSpace(board.id)){
      packCut()
      enterStove()
      return
    }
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
    $('undo').hidden=false;$('undo').disabled=!b.cut
    const form=b.cut==='mixed'?'混切':b.cut?foodLabel(b):'自由切配'
    $('material').textContent=b.done?foodLabel(b)+' · 已入盘':form==='自由切配'?names[b.id]+' · '+form:form
    const action=!b.cut?'':b.done?`<button class="secondary" data-do="resume">${icon('knife')}取回再切</button>`:`<button class="cta" data-do="pack" ${b.cut?'':'disabled'}>${icon('dish')}入盘</button>`
    $('actions').innerHTML=`<button class="secondary" data-do="undo" title="撤销上一次切割" ${b.history.length?'':'disabled'}>${icon('undo')}撤一刀</button>
      ${action}`
    let hint=$('hint')
    hint.className=''
    if(b.done)hint.innerHTML=icon('tick')+foodLabel(b)+'已入盘，可以继续选料'
    else if(!b.cut)hint.innerHTML='划过食材，自由下刀。点桌上的食材入盘。'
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
  // 案板只缓存当前一份的像素，换菜时仅保留各份切配的几何数据。
  let textureId,texture,still
  function setupTexture(){
    if(textureId!==board.id){
      textureId=board.id
      whole(board.id)
      texture=backgroundLayer()
      still=null
    }
    return texture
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
    const [edge]=palette[board.id],r=Math.min(1,Math.sqrt(p.area)/31)
    const base=c.getTransform()
    c.translate(p.dx,p.dy)
    c.save()
    c.translate(0,2*r);c.globalAlpha=.34;c.fillStyle=edge;c.fill(path);c.restore()
    c.save();c.clip(path)
    const xs=p.poly.map(pt=>pt.x),ys=p.poly.map(pt=>pt.y)
    const x=Math.floor(Math.min(...xs))-1,y=Math.floor(Math.min(...ys))-1
    const w=Math.ceil(Math.max(...xs)-x)+1,h=Math.ceil(Math.max(...ys)-y)+1
    c.drawImage(tex,x*2,y*2,w*2,h*2,x,y,w,h)
    c.lineWidth=1.6*r;c.strokeStyle='#fff8dc80';c.stroke(path)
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
    if(!board.id){if(!counter)drawDirect();return}
    const b=board,tex=setupTexture()
    const since=b.stroke?t-b.stroke.when:10,move=since<.18?Math.sin(since/.18*Math.PI):0
    if(b.cut&&!still&&!move){renderPieces(tex,0);still=backgroundLayer()}
    if(!counter){
      c.save();c.shadowColor='#34140794';c.shadowOffsetY=18;c.shadowBlur=26
      sprite('board',360,234,718,383);c.restore()
    }
    c.save()
    c.shadowColor='#58240869';c.shadowOffsetY=6;c.shadowBlur=8
    if(!b.cut)c.drawImage(tex,0,0,720,480)
    else if(move){c.shadowColor='transparent';renderPieces(tex,move)}
    else c.drawImage(still,0,0,720,480)
    c.restore()
    if(move){
      const s=b.stroke
      at(s.first.x,s.first.y,Math.atan2(s.v,s.u),()=>{
        c.globalAlpha=1-since/.18
        for(const h of s.hits)shape('M'+h.lo+' 0H'+h.hi,null,'#fff6c9',6)
      })
    }
    let x=551,y=65,a=-.13
    if(move){
      const s=b.stroke,m=s.hits[Math.floor(s.hits.length/2)]
      const x0=(m.hi+m.lo)/2
      x=s.first.x+x0*s.u;y=s.first.y+x0*s.v
      a=Math.atan2(s.v,s.u)
      if(Math.cos(a)<0)a+=Math.PI
      x+=46*Math.cos(a)+39*Math.sin(a);y+=46*Math.sin(a)-39*Math.cos(a)
    }
    if(!counter||move)at(x,y,a,()=>{
      c.shadowColor='#3715057d';c.shadowOffsetY=11-move*8;c.shadowBlur=10
      sprite('knife',0,0,285-move*22,102-move*7)
    })
    if(drag)drawDrag()
  }

  function enterStove(){
    if(stage!=='prep')return
    if(!items.length&&!counter){toast('备菜盘还是空的，先选食材或完成切配');return}
    stage='tools';drag=null
    pan={kind:cookingKind(),dish:counter?targetDish():order.dish,heat:[0,0],side:0,flip:0,fire:false,burnt:false,stir:0,angle:0,tip:'',stirred:0,hot:0,mix:0,pressed:0,lastSound:-1,spoonX:456,spoonY:283}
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
    stage='cook';pan.fire=true;drag=null;zone='cook';refresh();beep('swish')
  }
  function startPan(assist=false){
    const issue=restaurant&&!opened&&freeIssue(s,own)
    if(issue)return toast(issue)
    if(tableRecipes[pan.dish]){
      if(!inferred()){switchZone('prep');return toast('主材还没配齐，可查看菜谱或先备货')}
      if(assist&&studio(s,'cook').level===2){
        pan.assist=true;pan.heat.fill(tuning.gold)
        return serve()
      }
    }
    if(counter){
      if(!items.length){switchZone('prep');return toast('先从架上取些食材')}
      zone=processName()?'process':'cook'
    }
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
      if(p.mix>=1){stage='shape';if(activeMeal()==='eggTofu')p.pressed=1;drag=null;beep('add');refresh()}
    }else if(onStove()&&riceMode()&&p.fire){
      p.stirred+=dist;p.hot=Math.max(0,p.hot-dist*.00115)
    }
  }
  function stoveUI(){
    const p=pan
    $('stock').innerHTML=''
    $('stock').className=''
    $('progress').className='working'
    $('undo').hidden=true
    if(stage==='tools'){toolPanel();return}
    $('progress').classList.toggle('progressOnly',stage==='mix'||stage==='shape')
    $('progress').classList.toggle('wok',onStove()&&riceMode())
    let txt=stage==='mix'?'在碗里滑动，把食材和面粉拌匀。':stage==='shape'?'按住面团，压成一张圆饼。':riceMode()?'长距离划动锅铲，让米饭受热均匀。停留太久会糊锅。':'一面变金黄就翻面，煎到两面都熟即可出锅。'
    if(riceMode()&&activeMeal()!=='rice')txt='沿锅底来回翻炒，让食材均匀受热。停留太久会糊锅。'
    if(activeMeal()==='eggTofu'&&!onStove())txt='在碗里拖动，让豆腐片裹满蛋液。裹好就能开火下锅。'
    $('progress').title=txt
    $('progress').innerHTML=`<div class="meter"><span id="firstLabel"></span><div id="firstMeter"></div></div><div class="meter" id="secondRow"><span id="secondLabel"></span><div id="secondMeter"></div></div>`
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
    paint(c,'pan',46,-5,599,516)
  }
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
    // 手柄随木铲在锅内的位置偏转，避免碰到画布边缘。
    const angle=Math.atan2(426-p.spoonY,668-p.spoonX)
    at(p.spoonX,p.spoonY,angle,()=>{c.shadowColor='#31190767';c.shadowBlur=8;c.shadowOffsetY=6;sprite('spoon',84,0,252,69)})
  }
  function drawStove(){
    if(counter&&stage==='tools'&&processName()){
      if(tableRecipes[pan.dish]&&method==='rice')sprite('pan',360,217,584,395)
      else paint(c,pan.kind==='bake'?'oven':pan.kind==='cake'?'pan':'bamboo',360,235,492,432)
      return
    }
    if(stage==='tools'&&factories[pan.kind]){drawPreview();return}
    if(stage==='mix'||stage==='shape'){mixingBowl();return}
    const p=pan
    at(360,217,0,()=>{
      c.save()
      c.shadowColor=p.fire?'#b6572599':'#51362865';c.shadowBlur=p.fire?36:18;c.shadowOffsetY=12
      if(riceMode()||tableRecipes[pan.dish]&&method==='rice')sprite('pan',0,0,584,395)
      else skillet()
      c.restore()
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
  const {drawPanFood,extrasWok,newPanFood,mixNewFood}=wok(scene)
  let special=null,specialStamp=''
  function cancelHand(){if(drag&&special)special.cancel?.();drag=null}
  function directUI(){
    $('material').textContent='直接取料';$('undo').hidden=true
    $('hint').innerHTML=current().key.every(find)?icon('tick')+'主材已备齐，可继续选料或去灶台':icon('dish')+'主材不用切，点一下放入备菜盘'
    $('actions').innerHTML=''
  }
  function directPress(pt){
    if(Math.abs(pt.y-228)>107)return
    const n=pt.x<360?0:1
    if(Math.abs(pt.x-(n?494:226))<=113)take(current().key[n])
  }
  function drawDirect(){
    c.save();c.shadowColor='#39160c96';c.shadowOffsetY=14;c.shadowBlur=21
    sprite('board',360,234,718,383);c.restore()
    current().key.forEach((id,n)=>{
      const x=n?494:226,y=221
      c.save();c.shadowColor='#4e170b6b';c.shadowOffsetY=11;c.shadowBlur=10;sprite('bowl',x,y,253,227);c.restore()
      paint(c,id,x,y-6,178,163)
      if(find(id)){
        oval(x+72,y+53,22,22,'#215743',0,'#fff4ce',3)
        at(x+72,y+53,0,()=>shape('M-11 0L-2 8 12 -9',null,'#ffefbe',5))
      }
    })
  }
  function drawPreview(){
    c.save()
    if(pan.preview.preview)pan.preview.preview()
    else pan.preview.draw()
    c.restore()
  }
  function initStations(){
    if(mode==='regular')regularRoom.begin()
    else if(home)start(tickets[firstOrder(meal==='egg'?'rice':'cake')])
    else if(restaurant&&!initialTool)shopping()
    else start({dish:initialTool||'rice'})
    requestAnimationFrame(frame)
  }
  function toolPanel(){
    const k=pan.kind,r=recipes[activeMeal()]
    pan.preview=factories[k]?.(activeMeal())
    if(counter){
      $('undo').hidden=true
      const tool=recipes[method].tool
      $('material').textContent=tool
      $('hint').textContent=items.length?tool+'已就位，点厨具开始制作':'备菜盘还是空的'
      $('actions').innerHTML=`<button class="secondary" data-do="zone" data-id="prep">返回备菜</button>
        ${tableRecipes[pan.dish]&&studio(s,'cook').level===2?'<button class="secondary" data-do="assist">请帮厨</button>':''}
        <button class="cta fire" data-do="fire">${icon('flame')}${items.length?processName()?'去处理区'+processName():r.go:'去取料'}</button>`
      return
    }
    $('undo').hidden=true;$('stock').className='utensil'
    $('stock').innerHTML=`<div class="toolList">${methods.map(id=>`<button class="method ${id===k?'sel':''}" data-do="tool" data-id="${id}" aria-pressed="${id===k}">${toolArt(id)}<b>${recipes[id].tool}</b></button>`).join('')}</div>`
    const list=$('stock').firstElementChild,button=list.querySelector('.sel')
    list.scrollLeft=button.offsetLeft-(list.clientWidth-button.offsetWidth)/2
    $('cookTab').textContent=recipes[k].way
    $('material').textContent=r.way+' · '+r.tool
    $('hint').textContent=r.tool+'已就位，确认用料后开始制作'
    $('actions').innerHTML=`<button class="secondary" data-do="back">返回备菜</button><button class="cta fire" data-do="fire">${icon('flame')}${r.go}</button>`
  }
  function launchSpecial(){
    cancelHand();special=factories[pan.kind](activeMeal());stage='special';refresh();beep('swish')
  }
  function specialPanel(){
    $('undo').hidden=true
    $('stock').innerHTML=''
    $('stock').className=''
    $('progress').className='working'
    $('progress').innerHTML='<div id="meterSet"></div>'
    specialStamp='';syncSpecial()
  }
  function syncSpecial(){
    if(stage!=='special')return
    const info=special.status()
    if(counter&&zone!==(info.preparing?'process':'cook')){
      zone=info.preparing?'process':'cook'
      refresh();return
    }
    if(info.burnt){pan.burnt=true;pan.reason=info.reason||'这份'+current().name+'火候过了，下次早点收火。';serve();return}
    const meters=info.meters||[],buttons=info.buttons||[]
    const stamp=JSON.stringify([info.label,buttons.map(x=>x.slice(0,2)),meters.map(a=>a[0])])
    if(stamp!==specialStamp){
      specialStamp=stamp
      $('actions').innerHTML=buttons.map(([id,title])=>`<button class="secondary" data-do="game" data-id="${id}">${title}</button>`).join('')+'<button class="cta" data-do="serve" id="serve">装盘上菜</button>'
      if(counter&&info.preparing)$('serve').hidden=true
      $('meterSet').innerHTML=meters.map(([text],i)=>`<div class="meter"><span>${text}</span><div id="heat${i}"></div></div>`).join('')
      $('material').textContent=info.label
    }
    if($('progress').title!==info.tips)$('progress').title=info.tips||''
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
  surface.addEventListener('touchstart',e=>e.preventDefault(),{passive:false})
  surface.addEventListener('pointerdown',e=>{
    if(e.button!==0||drag||pop.open||stage==='result'||counter&&!canInteract())return
    const pt=position(e)
    if(stage==='special'){
      e.preventDefault();surface.setPointerCapture(e.pointerId)
      drag={pointer:e.pointerId,first:pt,last:pt,moved:false}
      special.down?.(pt);return
    }
    if(stage==='prep'){
      if(!board.id){if(!counter)directPress(pt);return}
      if(board.done){toast('已放入备菜盘，点「取回再切」继续');return}
    }else if(stage==='tools'&&counter){startPan();return}
    else if(stage==='tools'){toast('点下方「'+recipes[activeMeal()].go+'」开始');return}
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
    if(stage==='prep'||app.hidden||pop.open||counter&&!canInteract())return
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
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&!pop.open&&!app.hidden&&stage==='prep'&&(!counter||zone==='process')){e.preventDefault();undoSlice()}
  })
  function counterAction(act,id){
    if(order?.bill&&!opened){
      if(act==='book'){regularRoom.book();return true}
      if(act==='regularRecipe'){
        if(id===order.dish)pop.close()
        else if(items.length)show('换做'+recipes[id].name+'？',`<p>换菜会清空当前的备菜盘和火候，不扣料。</p><div class="resultFoot"><button class="secondary" data-do="close">继续做</button><button class="cta" data-do="changeRecipe" data-id="${id}">换一道</button></div>`)
        else regularRoom.begin(id)
        return true
      }
      if(act==='changeRecipe'||act==='quick'){regularRoom.begin(id||undefined);return true}
    }
    if(opened&&diningRoom.action(act,id))return true
    switch(act){
      case 'hall':returnToHall();break
      case 'zone':switchZone(id);break
      case 'book':kitchenMenu.book(freeRecipes[targetDish()]?targetDish():method);break
      case 'assist':startPan(true);break
      case 'take':changeStock(id);break
      case 'piece':
        if(locked())toast('已经下锅，重做这份才能改动')
        else if(!palette[id])toast(names[id]+'不用切')
        else loadBoard(id)
        break
      case 'returnAll':items=[];drafts.clear();loadBoard(null);break
      case 'combine':enterStove();startPan();break
      case 'redo':show('重做这份？',`<p>保留备菜盘和刀工，清空这次拌制和火候进度。不会扣料。</p>
        <div class="resultFoot"><button class="secondary" data-do="close">继续做</button><button class="cta" data-do="rework">重做</button></div>`);break
      case 'rework':case 'resetPan':rework();break
      case 'retryHall':rework();returnToHall();break
      case 'send':
        if(!plated)break
        if(plated.table){
          order=plated.table
          regularRoom.send(plated,order)
        }else if(opened)diningRoom.send(plated)
        else{
          opened=true
          diningRoom.open(0,firstOrder(plated.dish),plated)
        }
        break
      default:return false
    }
    return true
  }
  root.addEventListener('click',e=>{
    const el=e.target.closest('button[data-do]')
    if(finished||!panel.isConnected||!el||el.disabled||pop.open&&!pop.contains(el))return
    if(el===pendingTap)pendingTap=null
    const {do:act,id}=el.dataset
    if(act!=='sound'&&act!=='pick'&&act!=='take')beep()
    if(counter&&counterAction(act,id))return
    switch(act){
      case 'close':pop.close();break
      case 'help':help();break
      case 'book':kitchenMenu.book(order.dish);break
      case 'exit':exit();break
      case 'leave':leave();break
      case 'eat':if(home&&stage==='result')exit(true);break
      case 'stock':if(restaurant&&!opened)shopping();break
      case 'selectMeal':choosePractice(+id);break
      case 'random':{
        const unseen=allMeals.filter(k=>!cleared.has(k)),pool=unseen.length?unseen:allMeals
        choosePractice(firstOrder(pool[Math.floor(Math.random()*pool.length)]));break
      }
      case 'game':if(stage==='special'){special.press?.(id);syncSpecial()}break
      case 'sound':
        audioOn=!audioOn;el.innerHTML=icon(audioOn?'sound':'mute')
        el.setAttribute('aria-label',audioOn?'关闭音效':'开启音效')
        if(audioOn)beep();break
      case 'order':if(practice)start(tickets[+id]);break
      case 'next':if(practice)start(tickets[nextOrder(order.id||firstOrder(pan.dish))]);break
      case 'retry':start(order,method);break
      case 'pick':take(id);break
      case 'pantry':pantry();break
      case 'tray':showTray();break
      case 'remove':removeItem(id);showTray();break
      case 'clear':pop.close();items=[];drafts.clear();loadBoard(board.id);break
      case 'suggest':suggest(+id);break
      case 'fromSlot':pop.close();take(id);break
      case 'undo':undoSlice();break
      case 'reCut':resetSlice();break
      case 'pack':packCut();break
      case 'resume':resumeSlice();break
      case 'guide':shapeGuide();break
      case 'ignore':pop.close();enterStove();break
      case 'draft':pop.close();loadBoard(id);break
      case 'station':case 'stove':if(stage==='prep')checkDrafts();else showTray();break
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
  pop.addEventListener('close',()=>{
    if(pop.open||finished)return
    if(dialogType==='failed'&&stage==='result')rework()
    if(dialogType==='market'&&!opened&&!order)return exit()
  })
  pop.addEventListener('click',e=>{
    if(e.target!==pop||dialogType==='result')return
    const r=pop.getBoundingClientRect()
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)pop.close()
  })
  document.addEventListener('visibilitychange',()=>{lastFrame=0;cancelHand()},{signal:signal.signal})
  function canInteract(){
    return stage==='prep'?zone==='process'&&!!board.id:stage!=='result'&&$('app').dataset.view==='game'
  }
  function frame(ms){
    if(!panel.isConnected||finished){signal.abort();return}
    requestAnimationFrame(frame)
    if(app.hidden||pop.open||document.hidden||stage==='result'||counter&&!canInteract()){lastFrame=0;return}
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
  try{initStations()}catch(error){
    console.error(error)
    if(panel.isConnected&&!finished)show('灶台暂时没准备好','<button class="cta" data-do="exit">返回</button>','result')
  }
}
