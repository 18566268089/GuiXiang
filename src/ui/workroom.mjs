import {sprite,drawCrop} from '../shared/artwork.mjs'
import {player,resident} from '../render/cast.mjs'
import {showTime} from '../data/travel.mjs'
import {mountHall} from './free-cook/hall.mjs'
import {usePaint} from './free-cook/paint.mjs'
import {get} from '../data/tables.mjs'
import {ct} from '../data/career.mjs'
import {studio,improve,specialize} from '../systems/career/workmanship.mjs'
import {nextGuest,knownDishes,shiftIssue} from '../systems/career/shop.mjs'
import {freeIssue,serviceSetup} from '../systems/career/free-service.mjs'
import {blueprints} from '../systems/career/craft.mjs'
import {renderPartnerShop} from './partner-shop.mjs'
import {renderBench} from './craft-bench.mjs'
import {sound} from '../audio/sound.mjs'

export function enterRoom(host,s,{mode,close,commit,freeCook,attachHall,reduced}){
  const craft=mode==='bench',own=mode==='lease',trade=craft?'craft':'cook'
  const hero={},p={x:.5,y:.78,dir:'up',phase:-1}
  const title=()=>craft?(studio(s,trade).level?'小满的工坊':'老张的五金铺'):own?ct('shopOwn'):'陈记面馆'
  function station(practice=false){
    const options={close:room,commit,independent:own,practice:practice===true,reduced}
    if(craft)renderBench(host,s,options)
    else renderPartnerShop(host,s,options)
  }
  function openCook(practice,initialTool){
    sound.fx('tap')
    freeCook({mode:practice?'practice':'service',own,hero,initialTool,close:practice?()=>book(true):room})
  }
  // 开门前仍能接常客、查账和试菜，营业期间沿用同一间堂屋。
  function restaurant(){
    const root=document.createElement('section')
    root.id='workroom';root.tabIndex=-1
    root.className='restaurant'
    const shadow=root.attachShadow({mode:'open'})
    const template=document.getElementById('freeCookTemplate').content
    for(const link of template.querySelectorAll('link,style'))shadow.append(link.cloneNode(true))
    const hall=document.createElement('div')
    hall.id='hall';shadow.append(hall)
    usePaint(root)
    host.replaceChildren(root)
    const guest=nextGuest(s,own),closed=shiftIssue(s,own),a=studio(s,trade)
    const wish=closed&&!freeIssue(s,own)?'今天的常客单已满，还可以自由营业。':closed||guest.wish
    const depart=fn=>()=>{dispose();fn()}
    const open=method=>{dispose();openCook(false,method)}
    const dispose=mountHall(hall,{s,own,hero,venue:title(),orders:[],reduced,
      attachHall,onBack:depart(close),onDoor(after){dispose();close();after?.()},
      beforeOpen:{guest:closed?'':guest.name,guestKey:closed?'':get('actor',guest.guest.actorId).key,
        wish,onOpen:open,onRegular:depart(station),
        onFinish(saved){
          dispose()
          if(saved){commit();delete hero.x}
          room()
        },
        bookLabel:own&&a.level<2&&a.n>=a.need&&a.last?'账本 · 可升级':'账本',
        onBook:depart(()=>book(false)),onPantry:depart(()=>book(true))}})
    root.addEventListener('back',dispose.back)
    root.focus({preventScroll:true})
  }
  function frame(){
    host.innerHTML=`<section id="workroom" tabindex="-1">
      <header><button data-return>‹ 回街上</button><h2>${title()}</h2><span>${showTime(s.minute)}　体力 ${s.energy}　${s.cash} 元</span></header>
      <div class="wrFloor"></div><footer></footer></section>`
    const root=host.firstElementChild
    root.querySelector('button').onclick=close
    root.focus()
    return root
  }
  function book(stock){
    const root=frame(),a=studio(s,trade),c=s.career,v=c.shop
    const labels=craft?blueprints:knownDishes(s)
    const back=root.querySelector('button')
    back.textContent='‹ 返回';back.onclick=room
    const area=root.querySelector('.wrFloor')
    area.className='wrBook'
    const list=stock?(craft?labels.map(b=>b.label+'　'+(c.plans.includes(b.key)?'已学':'跟老张学')+'　用料 '+b.cost+' 元'):
      Object.entries(s.produce).map(([k,n])=>k+'　库存 '+n+' 份')):
      labels.map(b=>b.label+'　'+(a.best[b.key]||'尚无记录'))
    const last=a.last
    const revenue=craft?c.craftSales:v.receipts,cost=craft?c.craftCost:v.purchases+v.capital
    const add=craft?'加长木案 · 接定制竹筐':'挂招牌 · 选一道招牌菜加价'
    const helper=craft?'收学徒':'请帮厨'
    area.innerHTML=`<article><h2>${stock?(craft?'图纸与用料':'食材架'):'手艺账本'}</h2>
      <p>${craft?'完工':'接待'} ${a.n} 次　${a.n>=a.practice?'已熟练':'再做 '+(a.practice-a.n)+' 次可简化备料'}</p>
      <div></div>${stock?'':`<p>累计收款 ${revenue} 元 · 支出 ${cost+a.spent} 元（${craft?'含扩建 '+a.spent:'含添置家什 '+(v.fitout?.spent||0)} 元）</p>
      <p>${last?'上次交付　'+labels.find(x=>x.key===last.id)?.label+' · '+last.grade+' · 净得 '+last.net+' 元':'尚未交付'}</p>
      <p>${a.level?craft?'已扩建　':'已挂招牌　':''}${a.level===2?helper+' · 已带教 '+a.trained+' 次，可代做两道工序':!craft&&!own?'独立开店后可扩建':a.level?helper:add}</p>`}</article>`
    for(const line of list){
      const row=document.createElement('p');row.textContent=line;area.querySelector('div').append(row)
    }
    if(!stock&&own&&a.level){
      const box=document.createElement('div')
      box.className='wrTools'
      for(const dish of labels){
        const b=document.createElement('button')
        b.textContent=(dish.key===a.special?'招牌 · ':'')+dish.label
        b.setAttribute('aria-pressed',String(dish.key===a.special))
        b.onclick=()=>{if(specialize(s,dish.key)){commit('招牌换成了'+dish.label);book(false)}}
        box.append(b)
      }
      area.querySelector('article').append('选择招牌菜，接单时加价',box)
    }
    const footer=root.querySelector('footer')
    footer.innerHTML='<button data-start>去'+(craft?'工作台':'接单')+'</button>'
    footer.firstChild.onclick=station
    if(!craft&&serviceSetup(s,own).issue){
      footer.firstChild.textContent='回店布置'
      footer.firstChild.onclick=room
    }
    if(stock&&!craft){
      const practice=document.createElement('button')
      practice.textContent='试做蛋炒饭';practice.onclick=()=>station(true)
      const free=document.createElement('button')
      free.dataset.freeCook='practice';free.textContent='自由试菜';free.onclick=()=>openCook(true)
      footer.append(free,practice)
    }
    if(!stock&&(craft||own)&&a.level<2){
      const b=document.createElement('button')
      b.textContent=(a.level?helper:craft?'扩建':'挂招牌')+' '+a.fee+' 元 · 需 '+a.need+' 次'
      b.disabled=a.n<a.need||s.cash<a.fee||!a.last
      b.onclick=()=>{const msg=improve(s,trade);if(msg){commit(msg);book(false)}}
      footer.append(b)
    }
  }
  function room(){
    if(!craft)return restaurant()
    const root=frame(),floor=root.querySelector('.wrFloor'),footer=root.querySelector('footer')
    const a=studio(s,trade)
    const spots=[
      ['图纸架',.16,.37,()=>book(true)],
      ['工作台',.5,.37,station],
      [a.level!==2&&a.n>=a.need&&a.last?'账本 · 可升级':'账本',.84,.37,()=>book(false)],
      ['接委托',.18,.85,station]
    ]
    floor.innerHTML='<canvas></canvas>'
    const canvas=floor.firstChild,ctx=canvas.getContext('2d')
    footer.innerHTML='<span></span><button data-start></button>'
    const action=footer.lastChild
    footer.firstChild.textContent=s.career.made.wedge?'挑一张图纸，做件趁手的东西。':'老张　先给门配块合适的木楔。'
    let goal,last=0,near=spots[3],keys=new Set(),w,h
    function go(x,y,spot){
      goal={x,y,spot};root.focus({preventScroll:true})
    }
    for(const [i,spot] of spots.entries()){
      const [name,x,y]=spot,b=document.createElement('button')
      b.dataset.spot=i;b.textContent=name
      b.style.left=(i===2 ? .82 : x)*100+'%';b.style.top=(y-.21)*100+'%'
      b.onclick=()=>go(i===3 ? .32 : x,i===3 ? .79 : .47,spot)
      floor.append(b)
    }
    action.onclick=()=>floor.querySelector('[data-spot="'+spots.indexOf(near)+'"]').click()
    canvas.onclick=e=>{
      const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height
      const i=spots.findIndex(([,u,v])=>Math.abs(u-x)<.13&&y<v+.03&&y>v-.24)
      if(i>=0)return floor.querySelector('[data-spot="'+i+'"]').click()
      go(x,Math.min(.96,Math.max(.44,y)))
    }
    const dir={w:[0,-1],s:[0,1],a:[-1,0],d:[1,0],arrowleft:[-1,0],arrowright:[1,0],arrowup:[0,-1],arrowdown:[0,1]}
    root.onkeydown=e=>{
      const key=e.key.toLowerCase()
      if(dir[key]){e.preventDefault();keys.add(key);goal=null}
      if(key==='e'&&!e.repeat)(e.target.closest('[data-free-cook]')||action).click()
    }
    root.onkeyup=e=>keys.delete(e.key.toLowerCase())
    root.onfocusout=()=>keys.clear()
    function tick(t){
      if(!root.isConnected)return
      const dt=Math.min(.05,(t-last)/1000)
      if(dt<.026)return requestAnimationFrame(tick)
      last=t
      if(document.hidden)keys.clear()
      const ratio=floor.clientWidth/Math.max(1,floor.clientHeight)
      h=ratio<1?680:510;w=h*ratio
      if(canvas.width!==Math.round(w*1.65)||canvas.height!==Math.round(h*1.65)){
        canvas.width=Math.round(w*1.65);canvas.height=Math.round(h*1.65)
      }
      let dx=0,dy=0
      for(const key of keys){dx+=dir[key][0];dy+=dir[key][1]}
      if(goal){dx=(goal.x-p.x)*w;dy=(goal.y-p.y)*h}
      const dist=Math.hypot(dx,dy),speed=dt*Math.max(320,w*.55)
      if(goal&&(dist<=speed||reduced)){
        p.x=goal.x;p.y=goal.y
        const spot=goal.spot;goal=null
        if(spot){sound.fx('tap');return spot[3]()}
      }else if(dist){
        p.dir=Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up'
        p.phase+=dt*14
        p.x+=dx/dist*speed/w;p.y+=dy/dist*speed/h
      }else p.phase=-1
      p.x=Math.max(.05,Math.min(.95,p.x));p.y=Math.max(.43,Math.min(.96,p.y))
      if(p.y>.68&&p.y<.89&&p.x<.3){p.x=.3;if(goal&&goal.x<.3)goal.x=.3}
      near=spots.reduce((a,b)=>distance(a)<distance(b)?a:b)
      function distance([,x,y]){return Math.hypot((x-p.x)*w,(y-p.y)*h)}
      if(action.textContent!==near[0]+'  ›')action.textContent=near[0]+'  ›'
      const c=ctx
      c.setTransform(1.65,0,0,1.65,0,0)
      const sx=770,sy=2
      drawCrop(c,'rooms',sx,sy,764,201,0,0,w,h*.32)
      drawCrop(c,'rooms',sx,sy+201,764,306,0,h*.32,w,h*.68)
      const scale=Math.min(1.22,w/435)
      const item=(id,x,y,size)=>sprite(c,'furniture',id,w*x,h*y,size*scale,size*scale)
      const actor=(id,x,y)=>{c.save();c.translate(x*w,y*h);c.scale(scale,scale)
        resident(c,s,{x:(p.x-x)*w,y:(p.y-y)*h},{x:0,y:0},id,t/1000);c.restore()}
      item(3,.16,.39,112)
      item(1,.5,.4,132)
      item(1,.84,.39,102)
      item(7,.94,.65,82)
      item(11,.84,.98,98)
      actor('hardware',.67,.43)
      if(a.level)item(8,.79,.73,115)
      if(a.level===2)actor('tea',.76,.67)
      actor('market',.255,.8)
      item(8,.13,.9,94)
      drawCrop(c,'kitchen',80,765,590,188,.13*w-38*scale,.81*h,76*scale,24*scale)
      if(goal){c.strokeStyle='#fff3c3';c.lineWidth=2;c.beginPath();c.ellipse(goal.x*w,goal.y*h,14,5,0,0,7);c.stroke()}
      c.save();c.translate(p.x*w,p.y*h);c.scale(scale*1.12,scale*1.12)
      player(c,s,{...p,x:0,y:0},t/1000);c.restore()
      requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }
  room()
}
