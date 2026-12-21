import {log,date} from './engine.mjs'
import {weekLeads,weekInfo} from './week-state.mjs'
import {balance as B,routes,workshop as W} from './business-data.mjs'
import {shopView,shopStage} from './shop-memory.mjs'
import {shopOrder,shopChannels,rememberPlan,shopManagement} from './shop-orders.mjs'
import {onGesture,workshopGame,onWorkKey,instruction,keyHint} from './shop-work.mjs'
import {paintWork,slots} from './shop-paint.mjs'
import {newPrep,savePrep,prepHelp,handlePrep,prepKey,undoPrep} from './shop-prep.mjs'
import {play} from './play.mjs'
import {needsRepair,tradeMemory} from './trade-arcs-state.mjs'
import {catalog,lockFor} from './shop-catalog.mjs'
import {menuOf,bays,bay,book,unbook,due,traffic,waitNext,planMenu,clockText} from './shop-trade.mjs'
import {world} from './world-data.mjs'
import {sound} from './sound.mjs'
export {shopView,shopHint,dropMeal,validShops} from './shop-memory.mjs'

import {volumes,escape,button,note,materials,bindBookArt,library,toolbox,daily,unitBar,customNote} from './shop-library.mjs'
const sites={farm:'农田',market:'集市',woods:'后山',river:'河埠',street:'老街'}
const clock=s=>Math.floor(s.minute/60)+':'+String(Math.floor(s.minute)%60).padStart(2,'0')
function quoteText(s,q){
  const o=q.option
  const costs=[o.time&&o.time+' 分',o.energy&&'精力 '+o.energy,o.cost&&o.cost+' 元',materials(o.needs)].filter(Boolean)
  return costs.join(' · ')
}

export function openShop(s,id,done,persist=()=>{}){
  if(!Object.hasOwn(routes,id)||s.ended||s.event||document.getElementById('shopfront')){done('');return}
  const route=routes[id], root=document.getElementById('root'), host=document.createElement('div')
  const abort=new AbortController()
  const compact=window.matchMedia('(prefers-reduced-motion: reduce)').matches||root?.classList.contains('reduced')
  const listen=(node,type,fn)=>node.addEventListener(type,fn,{signal:abort.signal})
  const before=document.activeElement
  host.id='shopfront'
  host.setAttribute('role','dialog')
  host.setAttribute('aria-modal','true')
  host.setAttribute('aria-label',route.name)
  host.innerHTML='<article class="sh-paper"><header><div class="sh-name"></div><div class="sh-stats"></div><div class="sh-tabs"></div>'+
    button('exit','×','sh-exit')+'</header><div class="sh-body"><section class="sh-left"><canvas width="1152" height="576" tabindex="0"></canvas>'+
    '<div class="sh-guide"></div><div class="sh-channels"></div></section><section class="sh-right"><div class="sh-copy"></div>'+
    '<div class="sh-commands"></div></section></div><div class="sh-spread"></div></article>'
  document.body.append(host)
  const get=sel=>host.querySelector(sel)
  const canvas=get('canvas'),c=canvas.getContext('2d'),copy=get('.sh-copy'),actions=get('.sh-commands'),guide=get('.sh-guide')
  const channels=get('.sh-channels'),tabs=get('.sh-tabs')
  get('.sh-name').textContent=route.name
  get('.sh-exit').setAttribute('aria-label','离开工位')
  const plan=s.business.plan
  const owner=s.business.shops[id]
  const resumed=plan?.id===id&&!lockFor(owner,catalog(id)[plan.index])
  const pickSlot=shop=>Math.max(0,bays(shop).findIndex(u=>!u.crop&&!u.room))
  let index=resumed?plan.index:shopView(s,id).nextIndex,channel='local',shop,view,q,mode='bench',game=null,board=null
  if(id==='craft'&&needsRepair(s)&&!resumed){channel='repair';index=0}
  let custom=resumed&&!!plan.custom,slot=resumed?plan.slot??0:pickSlot(owner),menu=[],crowd
  const spread=get('.sh-spread')
  let browsing=index,tool=0,artReady=false
  let confirm=null,notice='',pointer=null,hover,finished=false,mini=false,frame=0,readyAt=0
  const draw=t=>paintWork(c,id,q,view,game,compact?0:t/1000,hover,board)
  const needsPrep=()=>id==='food'&&q&&!q.skip&&!shop?.scene?.recipes?.includes(index)
  function loop(t){
    if(finished)return
    if(!mini&&!document.hidden&&game?.completed&&t>=readyAt)complete()
    if(!mini&&!document.hidden&&!finished&&mode==='bench')draw(t)
    if(!finished)frame=requestAnimationFrame(loop)
  }
  function finish(line='',place='',help=false){
    if(finished)return
    finished=true
    cancelAnimationFrame(frame)
    abort.abort()
    host.remove()
    if(before?.isConnected)before.focus({preventScroll:true})
    done(line,place,help)
  }
  function commitStep(entry){
    const n=bays(shop).length
    const {line,error}=entry.finish()
    if(error){notice=error;render();return}
    if(bays(shop).length>n)slot=n
    if(line)log(s,line)
    notice=line
    channel='local'
    mode='bench'
    confirm=null
    sound.fx('coin')
    persist()
    render()
  }
  const confirmation=()=>note(confirm.entry.option.cost?'确认开支':'确认安排','sh-title')+note(confirm.text)+note(quoteText(s,confirm.entry),'sh-highlight')
  const confirmationKeys=()=>button('yes','确认','sh-primary')+button('back','返回')
  function management(){
    const items=shopManagement(s,id)
    const balance=shop.received-shop.paid
    const costs=items[tool]?quoteText(s,items[tool]):''
    const tools=confirm?'<div class="sh-reading">'+confirmation()+'</div><div class="sh-commands">'+confirmationKeys()+'</div>':
      toolbox(id,shop,items,tool,costs)
    return '<section class="sh-register"><div class="sh-heading"><h3>账本</h3>'+note(B.levels[shop.level].title,'sh-stamp')+'</div>'+
      '<div class="sh-archive sh-ledger" tabindex="0">'+
      note('到账 '+shop.received+' 元　投入 '+shop.paid+' 元')+
      note('合计 '+(balance>0?'+':'')+balance+' 元 · 亲手接了 '+shop.count+' 单','sh-highlight')+
      daily(s,shop)+note('行囊里的采买另计。休息不扣租金，店长仅在空档日入账。','sh-story')+
      note(s.arcs?.[id]?tradeMemory({arcs:{[id]:s.arcs[id]}}):'','sh-story')+
      note(view.last,'sh-story')+'</div></section><section class="sh-preview sh-equipment" aria-live="polite">'+
      note(notice,'sh-notice')+tools+'</section>'
  }
  function showBook(){
    if(!artReady){bindBookArt(host);artReady=true}
    const old=get('.sh-archive'),offset=old?.scrollTop||0
    spread.innerHTML=mode==='catalog'?library(s,id,index,notice,browsing,q?.custom??custom):management()
    const archive=get('.sh-archive'),pressed=get('.sh-card[aria-pressed="true"]')
    archive.scrollTop=offset
    if(!old&&pressed&&archive.contains(pressed))pressed.scrollIntoView({block:'nearest'})
    const target=confirm?get('[data-action="back"]'):pressed||archive
    target.focus({preventScroll:true})
  }
  const errand=()=>s.week?.trade===id&&weekLeads(s).find(g=>g.id==='week:help')
  function showChoices(){
    let html=''
    if(!shop){
      const open=shopManagement(s,id)[0]
      const request=errand()
      html=(request?button('week-help','去帮'+weekInfo(s).name,'sh-primary'):'')+
        button('start',view.tried?'再试一次':'免费试工',request?'':'sh-primary')+button('buy','开张 · '+open.option.cost+' 元','',!!open.blocked)
      if(open.blocked)copy.innerHTML+=note(open.blocked,'sh-reason')
    }else if(q){
      let label=q.skip?'照此交代':id==='food'?(needsPrep()?'备菜 · ':'照旧开火 · ')+q.title:q.verb
      if(q.missing&&q.mode==='order')label='请人代购 · '+q.option.cost+' 元'
      html=button('start',label,'sh-primary',!!q.blocked)
      if(q.repair){
        actions.innerHTML=html+button('local','先接普通订单')
        return
      }
      if(id==='craft'&&needsRepair(s))html+=button('repair','先修样件')
      if(q.mode==='order'&&!crowd.accepting&&crowd.next>s.minute&&crowd.next<world.bedtime)
        html=button('wait','等到 '+clockText(crowd.next),'sh-primary')
      if(q.mode==='order'&&!q.appointment&&crowd.reservations)
        html+=button('pick-'+due(s,shop).index,'查看今日预订')
      if(q.missing)html+=button('source','去'+sites[q.source||'market']+'找'+q.missing)
      if(q.blocked&&q.mode==='order'&&!q.missing)html+=button('plan','留下备货打算')
    }else{
      html=button('ledger',view.retired?'恢复经营':'看看账本与设备','sh-primary')+button('exit','回街上')
    }
    actions.innerHTML=html
  }
  function refreshGuide(){
    if(board){
      guide.innerHTML=note(prepHelp(board),'sh-instruction')+
        note(board.staged?'按 E 开火':'E 拿起 · → 移动 · E 放下 · 退格撤回','sh-keys')
      return
    }
    if(game){
      guide.innerHTML=note(game.completed?'做成了！':instruction(game),'sh-instruction')+note(keyHint(game),'sh-keys')
      return
    }
    if(q?.repair&&mode==='bench'){
      guide.innerHTML=note('修好顾客带回的样件 · '+q.verb,'sh-instruction')
      return
    }
    if(mode==='ledger'||confirm||!q||q.mode!=='order'){
      guide.innerHTML=note(view.display||view.label,'sh-instruction')
      return
    }
    guide.innerHTML=note((id==='food'?'移动菜篮，备好':'挑选')+q.title+' · 左右切换','sh-instruction')
  }
  function render(){
    view=shopView(s,id)
    shop=s.business.shops[id]
    const unit=bay(shop,slot)
    crowd=traffic(s,id)
    if(slot&&unit)view={...view,...unit.scene,crop:unit.crop?.item||'',ready:!!unit.crop&&!unit.crop.left,
      layout:unit.scene.layout||'',display:unit.scene.display||'',wet:!!unit.scene.wet}
    menu=menuOf(id,shop)
    if(!menu.includes(index))menu=[index,...menu].slice(0,3)
    if(channel==='repair')view.menu=[0,1,2]
    else view.menu=menu
    if(!shopChannels(s,id,index,slot).some(([k])=>k===channel))channel='local'
    q=shopOrder(s,id,index,channel,{custom,slot})
    const d=date(s)
    get('.sh-stats').textContent=clock(s)+'　'+s.money+' 元　精力 '+s.energy
    tabs.innerHTML=!game&&!board&&!confirm?button('catalog',mode==='catalog'?'回工位':volumes[id])+
      (shop?button('ledger',mode==='ledger'?'回工位':'账本'):''):''
    get('.sh-paper').classList.toggle('sh-library',mode!=='bench')
    if(mode!=='bench'){
      actions.innerHTML=''
      showBook()
      return
    }
    if(spread.childElementCount){
      spread.innerHTML=''
      canvas.focus({preventScroll:true})
    }
    canvas.setAttribute('aria-label',q?.title||route.name)
    channels.innerHTML=''
    actions.innerHTML=''
    refreshGuide()
    get('.sh-paper').classList.toggle('sh-working',!!game)
    if(confirm){
      copy.innerHTML=confirmation()
      actions.innerHTML=confirmationKeys()
    }else if(board){
      const greeting=board.staged
        ?'<div class="sh-person">'+note(q.guest+'　'+q.words)+'</div>'
        :note(q.trial?'先拿师傅的材料试试。':'篮里放齐，就把菜篮挪到灶边。')
      copy.innerHTML=note(board.staged?'门帘掀开了':'案板上的'+q.title,'sh-title')+greeting+
        note(board.items.map(k=>(board.packed.includes(k)?'✓ ':'○ ')+k).join('　'),'sh-highlight')+
        note(board.staged?(q.trial?'样品交给师傅。':'端去客桌，或装进门边的饭盒。'):'出锅时才会扣料。没开火前，随时可以换菜。','sh-story')+
        note(quoteText(s,q),'sh-cost')+note(q.summary)
      actions.innerHTML=(board.staged?button('fire','开火 · '+q.title,'sh-primary'):'')+
        (board.staged||board.packed.length?button('undo','撤回'):'')+button('back','换菜')
    }else if(game){
      const lesson={gate:'让水浸到苗根，青菜畦浅一些，莲藕田深一些。',desk:'窗边留给画画的人，床边放一盏灯。',cut:'切口别压着竹节，余下的短篾还能接着用。',wrap:'贴着纸筒的边转一转，别把花头压住。'}
      copy.innerHTML=note(q.title,'sh-title')+note(q.trial?lesson[game.task]||q.words:q.guest+'　'+q.words,'sh-story')+note(q.summary,'sh-highlight')+
        note(q.trial?'先练练手，做完给师傅留个样。':'完成时才结算。放下工具可以重新安排。')
      actions.innerHTML=button('back','放下工具')
    }else if(!q){
      const rest=view.retired?'竹椅搬到屋檐下，过路人坐在这里躲雨、听戏。':'还有菜没送到，先去招呼桌上的客人。'
      copy.innerHTML=note(view.label,'sh-title')+note(notice||view.last||rest,'sh-story')+
        note(view.display)+note(rest)+note(shopsNext(id,shop.scene),'sh-highlight')
      showChoices()
    }else{
      const options=shopChannels(s,id,index,slot)
      if(options.length>1&&!q.repair){
        const selected=options.findIndex(([k])=>k===channel)
        channels.innerHTML=button('prev','‹')+'<b>'+escape(options[selected][1])+'</b>'+button('next','›')
        channels.children[0].setAttribute('aria-label','上一个安排')
        channels.children[2].setAttribute('aria-label','下一个安排')
      }
      const title=q.trial?'借场试工 · '+q.title:q.title
      const face=q.person==='yan'?'<span class="sh-portrait"></span>':''
      const shortfall=q.missing&&q.mode==='order'?'缺'+q.missing+'，代购整套'+materials(q.needs)+'，不扣行囊。':''
      const details=quoteText(s,q)
      const cue=q.repair?'手作坊 · 回来试提的客人':q.trial?'免费试工 · '+volumes[id]+'里可看全部 '+catalog(id).length+' 项':
        q.mode==='order'?['口碑 '+view.score,crowd.explain,id==='food'&&crowd.table?crowd.table+' 号桌':''].filter(Boolean).join(' · '):view.label
      const tip=shop&&shop.count<2&&s.arcs?.[id]?.phase!=='work'?['garden','inn'].includes(id)?'进账本可加'+(id==='inn'?'客房':'田块')+'。':'打开'+volumes[id]+'可换招牌、约明天的单。':''
      copy.innerHTML=unitBar(shop,id,slot)+note([W.customer[shopStage(s)][0],d.season+' · '+d.weather,cue].join('　'),'sh-stamp')+
        note(title,'sh-title')+'<div class="sh-person">'+face+note(needsPrep()&&!q.trial&&q.person==='yan'&&!shop.scene?.yanVisits?
          '拿饭盒的人在帘外敲了两下。“刚开张？有口热的就成。”':q.guest+'　'+q.words)+'</div>'+
        note(notice||tip,'sh-notice')+note(q.notes.join('。'),'sh-story')+customNote(s,q)+
        note(shortfall)+note(q.summary,'sh-highlight')+note(details,'sh-cost')+note(q.blocked,'sh-reason')
      const request=q.trial&&errand()
      if(request){
        const info=weekInfo(s)
        copy.innerHTML=note('试工完成 · 样品已留在店里','sh-stamp')+
          note(info.name+'想请你搭把手','sh-title')+note(info.request,'sh-story')+
          note(request.desc,'sh-notice')+note('免费试工。想再练一次也行。')
        guide.innerHTML=note(request.label,'sh-instruction')+note('按 E 去帮忙','sh-keys')
      }
      showChoices()
      if(q.person==='yan')get('.sh-portrait').style.backgroundImage=root?.style.getPropertyValue('--faces')||''
    }
    copy.scrollTop=0
    draw(performance.now())
  }
  function shopsNext(id,a={}){
    const tips=[]
    if(a.broth)tips.push('汤底收在罐里，下一锅面会快些。')
    if(a.scraps)tips.push('短篾捆好了，下回可以拼风筝。')
    if(a.garland)tips.push('明天能拆花扎束，也能留下旧架迎客。')
    if(a.favor)tips.push('染坊答应下次来搭手。')
    if(a.notice)tips.push('再开门时，记得看一眼窗边和矮柜。')
    return tips.join('')
  }
  function choose(n){
    if(!q||q.mode!=='order'||mode!=='bench'||confirm||game||board||mini)return
    if(channel==='repair')channel='local'
    index=menu[(n+menu.length)%menu.length]
    custom=false
    notice=''
    render()
  }
  function begin(){
    if(!q||q.blocked||game||mini)return
    notice=''
    if(q.skip){complete();return}
    if(id==='food'){
      if(needsPrep()&&!board){
        board=newPrep(s,q)
        board.started=compact?-1:performance.now()/1000
        canvas.focus({preventScroll:true})
        render()
        return
      }
      if(board&&!board.staged)return
      mini=true
      host.hidden=true
      play('cook',q.title,ok=>{
        mini=false
        host.hidden=false
        if(ok)complete()
        else {
          if(!q.trial&&!board)rememberPlan(s,q)
          persist()
          notice='火还没开，原料都在。可以再挑一道菜。'
          render()
        }
      },{task:q.row.task,tile:q.row.tile,familiar:shop?.scene?.recipes?.includes(index),assisted:view.level>=2,broth:index===2&&view.broth})
    }else{
      game=workshopGame(q,view)
      canvas.focus({preventScroll:true})
      render()
    }
  }
  function complete(){
    const result=q.finish({door:game?.door})
    const trial=q.trial
    game=board=null
    if(result.error){notice=result.error;render();return}
    sound.fx(trial?'success':'coin')
    if(trial){
      log(s,result.line)
      persist()
      notice=result.line
      render()
    }else finish(result.line)
  }
  function back(){
    if(game?.completed)return
    if(board){
      board=null
      if(!q.trial&&s.business.plan?.id===id)delete s.business.plan
      persist()
      render()
    }else if(confirm){confirm=null;render()}
    else if(game||mode==='ledger'||mode==='catalog'){game=null;mode='bench';render()}
    else finish()
  }
  function handle(key){
    if(finished||mini||game?.completed)return
    if(key==='exit'){finish();return}
    if(key==='week-help'&&errand()){finish('','',true);return}
    if(key==='back'){back();return}
    if(board){
      if(key==='undo'){undoPrep(board);changeBoard()}
      if(key==='fire'&&board.staged)begin()
      return
    }
    if(key==='yes'&&confirm){
      const c=confirm
      confirm=null
      if(c.delivery)begin()
      else commitStep(c.entry)
      return
    }
    if(game||confirm)return
    if(key==='catalog'||key==='ledger'){
      mode=mode===key?'bench':key
      browsing=index
      tool=0
      spread.innerHTML=''
      notice=''
      render()
      if(mode==='bench')canvas.focus({preventScroll:true})
      return
    }
    if(key.startsWith('inspect-')||key.startsWith('tool-')){
      const n=Number(key.split('-')[1])
      if(mode==='catalog')browsing=n
      else tool=n
      notice=''
      showBook()
      return
    }
    if(key==='wait'||key.startsWith('pick-')||key.startsWith('book-')||key.startsWith('cancel-')){
      const n=Number(key.split('-')[1])
      // 从当前招牌的详情回工位，不重新排列菜单，也不改掉定制和客源。
      if(mode==='catalog'&&key.startsWith('pick-')&&n===index&&menuOf(id,shop)[0]===n){
        mode='bench';notice='';render();return
      }
      const result=key==='wait'?waitNext(s,id):key.startsWith('pick-')?planMenu(s,id,n):
        key.startsWith('cancel-')?unbook(s,id,n):book(s,id,n,n===index&&(q?.custom??custom))
      notice=result.line||result.error
      if(!result.error){
        if(key.startsWith('pick-')){
          if(index!==n)custom=false
          index=n;mode='bench';slot=pickSlot(shop);channel='local'
        }
        persist()
      }
      render()
      return
    }
    if(key.startsWith('slot-')){
      const n=Number(key.split('-')[1])
      if(!bay(shop,n))return
      slot=n;notice='';channel='local';render();return
    }
    if(key==='repair'||key==='local'){
      channel=key
      if(key==='repair')index=0
      notice='';render();return
    }
    if(key==='custom'){custom=!custom;notice='';render();return}
    if(key==='buy'||key.startsWith('manage-')){
      const entry=shopManagement(s,id)[key==='buy'?0:Number(key.split('-')[1])]
      if(!entry||entry.blocked)return
      if(entry.option.confirm){confirm={entry,text:entry.option.confirm};render()}
      else commitStep(entry)
      return
    }
    if(!q||mode!=='bench')return
    if(key==='next'||key==='prev'){
      const opts=shopChannels(s,id,index,slot)
      const n=opts.findIndex(([k])=>k===channel)
      channel=opts[(n+(key==='next'?1:-1)+opts.length)%opts.length][0]
      notice=''
      render()
    }else if(key==='source'||key==='plan'){
      const line=rememberPlan(s,q)||'茶馆的客人还在，带一份茶叶回来。'
      finish(line,key==='source'?q.source||'market':'')
    }else if(key==='start'&&!q.blocked){
      if(q.missing){
        confirm={entry:q,delivery:true,text:'整套代购'+materials(q.needs)+'，共 '+q.option.cost+' 元，含 '+B.rushFee+' 元跑腿费。做完才扣钱，行囊原料保留。'}
        render()
      }else begin()
    }
  }
  function checkGame(){
    if(!game)return
    if(game.completed){readyAt=performance.now()+(compact?0:420);sound.fx('success')}
    refreshGuide()
  }
  function changeBoard(){
    savePrep(s,q,board)
    persist()
    board.started=compact?-1:performance.now()/1000
    sound.fx(board.staged?'door':'wood')
    render()
  }
  function track(e,phase){
    if(mini||finished||confirm||mode!=='bench'||!q||game?.completed)return
    if(phase==='start'){
      if(e.button!==0||pointer!==null)return
      pointer=e.pointerId
      canvas.setPointerCapture(pointer)
    }else if(pointer!==e.pointerId)return
    e.preventDefault()
    const r=canvas.getBoundingClientRect()
    const x=(e.clientX-r.left)*720/r.width,y=(e.clientY-r.top)*360/r.height
    if(board){
      if(handlePrep(board,phase,x,y))changeBoard()
      else if(phase!=='move')refreshGuide()
    }else if(game){
      onGesture(game,phase,x,y)
      checkGame()
    }else if(q.mode==='order'&&!q.repair){
      hover=Math.max(90,Math.min(630,x))
      const X=slots(id,menu)
      const nearest=X.reduce((a,v,i)=>Math.abs(x-v)<Math.abs(x-X[a])?i:a,0)
      if(index!==menu[nearest]&&phase!=='cancel')choose(nearest)
    }
    if(phase==='cancel'||phase==='end'){hover=undefined;pointer=null}
  }
  listen(host,'click',e=>{
    const b=e.target.closest('button[data-action]')
    if(!b||b.disabled)return
    const read=b.classList.contains('sh-card')&&e.detail===0
    handle(b.dataset.action)
    if(read)get('.sh-reading')?.focus({preventScroll:true})
  })
  for(const [evt,phase] of [['pointerdown','start'],['pointermove','move'],['pointerup','end'],['pointercancel','cancel'],['lostpointercapture','cancel']])
    listen(canvas,evt,e=>track(e,phase))
  listen(canvas,'contextmenu',e=>e.preventDefault())
  listen(window,'keydown',e=>{
    if(mini||finished||e.altKey||e.ctrlKey||e.metaKey||game?.completed)return
    const k=e.key.length===1?e.key.toLowerCase():e.key
    if(k==='Tab'){
      const controls=[...host.querySelectorAll('button:not(:disabled),[tabindex="0"]')].filter(el=>el.getClientRects().length)
      const at=controls.indexOf(document.activeElement)
      if(at<0||at===0&&e.shiftKey||at===controls.length-1&&!e.shiftKey){
        e.preventDefault()
        controls[e.shiftKey?controls.length-1:0]?.focus()
      }
      return
    }
    if(k==='Escape'){e.preventDefault();back();return}
    if(mode!=='bench')return
    if(board&&k==='Backspace'){e.preventDefault();handle('undo');return}
    if(!game&&e.target.tagName==='BUTTON'&&(k==='Enter'||k===' '))return
    if(!['a','d','w','s','e',' ','Enter','ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(k))return
    e.preventDefault()
    if(board){
      if(e.repeat)return
      if(board.staged&&[' ','Enter','e'].includes(k))begin()
      else if(prepKey(board,k))changeBoard()
      else refreshGuide()
      return
    }
    if(game){onWorkKey(game,k);checkGame();return}
    if(e.repeat)return
    if(k==='ArrowLeft'||k==='a')choose(menu.indexOf(index)-1)
    else if(k==='ArrowRight'||k==='d')choose(menu.indexOf(index)+1)
    else if(k==='ArrowUp'||k==='w')handle('prev')
    else if(k==='ArrowDown'||k==='s')handle('next')
    else handle(confirm?'yes':q?.trial&&errand()?'week-help':'start')
  })
  render()
  if(plan?.id==='food'&&plan.id===id&&plan.packed?.length&&needsPrep()&&!q.trial&&!q.missing&&!q.blocked)begin()
  canvas.focus({preventScroll:true})
  frame=requestAnimationFrame(loop)
  return ()=>finish()
}
