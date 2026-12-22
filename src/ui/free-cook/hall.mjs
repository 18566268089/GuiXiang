import {dishByKey,methods} from '../../data/free-cook.mjs'
import {drawCrop,sprite} from '../../shared/artwork.mjs'
import {player} from '../../render/cast.mjs'
import {paint,plate} from './paint.mjs'
import {icon} from './ingredients.mjs'

// 绘制、点击、走到灶前都以 1280 × 720 场景的同一组锚点为准。
const seats=[340,632,864,1156],numbers=['壹','贰','叁','肆']
const middle=748
const stationX=method=>middle+(methods.indexOf(method)-(methods.length-1)/2)*143
const at=x=>`left:${x/12.8}%`

function prop(c,key,frame,x,y,w,h,flip=false){
  c.save();c.translate(x,y)
  if(flip)c.scale(-1,1)
  c.beginPath();c.ellipse(0,-4,w*.46,Math.min(9,h*.08),0,0,Math.PI*2)
  c.fillStyle='#482b1f2b';c.fill()
  c.shadowColor='#47271c59';c.shadowOffsetY=6;c.shadowBlur=10
  sprite(c,key,frame,0,0,w,h)
  c.restore()
}
function counter(c,method){
  const x=stationX(method)
  switch(method){
    case 'soup':return prop(c,'hallKitchen',6,x,298,140,120)
    case 'fry':return prop(c,'hallExtra',0,x,298,121,122)
    case 'grill':return prop(c,'hallExtra',3,x,298,135,103)
    case 'bake':return prop(c,'hallExtra',6,x,298,126,133)
    case 'rice':
    case 'cake':
    case 'steam':
      prop(c,'hallKitchen',8,x,298,127,78)
      // 炉门和空石台分别取正、背两面，锅具按台面视角放平。
      c.save();c.beginPath();c.rect(x-62,242,124,58);c.clip()
      sprite(c,'hallKitchen',6,x,298,130,118);c.restore()
      if(method==='rice')sprite(c,'kitchen',1,x,242,107,52)
      if(method==='cake')paint(c,'pan',x,225,131,55)
      if(method==='steam')for(let y=222;y>=198;y-=4)paint(c,'bamboo',x,y,104,50)
  }
}
function patch(c,x,y,w,h,paint){
  const part=document.createElement('canvas')
  part.width=w;part.height=h
  const ctx=part.getContext('2d')
  paint(ctx)
  ctx.globalCompositeOperation='destination-in'
  for(const [dx,dy] of [[w,0],[0,h]]){
    const mask=ctx.createLinearGradient(0,0,dx,dy)
    mask.addColorStop(0,'#fff0');mask.addColorStop(.08,'#fff')
    mask.addColorStop(.92,'#fff');mask.addColorStop(1,'#fff0')
    ctx.fillStyle=mask;ctx.fillRect(0,0,w,h)
  }
  c.drawImage(part,x,y)
}
// 竹帘窗、木地板沿用老屋原画。中间留出走道，把原来的地毯换成同一排地板。
function interior(c){
  drawCrop(c,'materials',4,4,615,615,0,0,1280,720)
  for(let i=0;i<12;i++)sprite(c,'trees',i%6,80+i*115,176,291,285)
  for(let i=0;i<4;i++)sprite(c,'trees',i,84,205+i*185,352,340)
  c.fillStyle='#253e3461';c.fillRect(0,0,1280,720)
  drawCrop(c,'rooms',4,517,760,503,235,16,1026,676)
  patch(c,544,287,408,273,ctx=>{
    for(let i=0;i<4;i++)drawCrop(ctx,'rooms',234,922+(i*13)%35,302,45,0,i*69,408,70)
  })
  patch(c,661,28,174,191,ctx=>{
    for(let i=0;i<3;i++)drawCrop(ctx,'rooms',20,556,51,149,i*58,0,58,191)
  })
  for(const x of [475,1025])sprite(c,'hallExtra',11,x,135,112,89)
  sprite(c,'hallExtra',10,middle,137,135,110)
  for(const x of [601,895]){
    c.fillStyle='#4b3023';c.fillRect(x-1,20,2,56)
    sprite(c,'hallExtra',9,x,125,47,66)
  }
  methods.forEach(key=>counter(c,key))
  for(const x of [486,1010]){
    prop(c,'hallDining',0,x,555,210,157)
    prop(c,'hallDining',1,x,455,69,55)
  }
  seats.forEach((x,i)=>prop(c,'hallViews',16,x+(i%2?7:-7),555,77,116,i%2===0))
  prop(c,'hallKitchen',0,370,677,120,121)
  prop(c,'hallKitchen',9,1126,677,149,118)
  prop(c,'hallDining',7,441,677,54,53)
  prop(c,'hallDining',8,1210,675,56,62)
  sprite(c,'trees',5,102,821,383,350)
  sprite(c,'trees',1,1331,811,298,258)
  const sun=c.createLinearGradient(150,15,790,735)
  sun.addColorStop(0,'#ffefbd1f');sun.addColorStop(.51,'#fff0c807');sun.addColorStop(1,'#9553360c')
  c.fillStyle=sun;c.fillRect(0,0,1280,720)
}
function diningRoom(canvas,orders){
  const scale=globalThis.ART_SCALE<1?1:1.5
  canvas.width=1280*scale;canvas.height=720*scale
  const c=canvas.getContext('2d')
  c.scale(scale,scale);c.imageSmoothingQuality='high'
  interior(c)
  for(const {no,face,guestKey} of orders){
    const i=no-1,look=({driver:1,tailor:2,books:3,ferry:1})[guestKey]??[0,1,3,2,1,3,0,2,2,1][face]??i
    c.save();c.translate(seats[i],549)
    if(i%2)c.scale(-1,1)
    sprite(c,'hallGuests',look*4+1,7,0,77,126)
    c.restore()
  }
}
function owner(el,x,y,dir='right',phase=-1){
  el.style.left=x/12.8+'%';el.style.top=y/7.2+'%'
  const c=el.querySelector('canvas').getContext('2d')
  c.setTransform(2,0,0,2,0,0)
  c.clearRect(0,0,140,160)
  c.translate(70,146);c.scale(1.52,1.52)
  player(c,{},{x:0,y:0,dir,phase},0)
}

// 只省略点单原话里已经写在标题的菜名。熟客的偏好仍然保密。
function request({line,label}){
  const [before,after]=line.split(label)
  return after?.replace(/^[，、 ]+|[。！ ]+$/g,'')||before.split('，')[0]||line
}
function guest(order,selected,serving){
  const {id,who,label,line,no}=order
  const number=`<b>${numbers[no-1]}</b>`
  const active=selected===id?'true':'false'
  const title=`${serving?'送给':'查看'}${who}，${line}`
  return {
    ticket:`<button data-ticket="${id}" aria-pressed="${active}" aria-label="${title}">
      ${number}<span><strong>${label}</strong> · ${who}<em>${line}</em></span></button>`,
    seat:`<button data-guest="${id}" style="${at(seats[no-1])}" aria-pressed="${active}" aria-label="${title}">
      <span class="guestWish">${number}<span><strong>${label}</strong><em>${request(order)}</em></span></span></button>`
  }
}
function shopSpots({guest,wish,bookLabel}){
  return `<button data-spot="0" style="${at(370)}"><span>食材架</span></button>
    <button data-spot="2" style="${at(1126)}"><span>${bookLabel||'账本'}</span></button>
    ${!guest?'':`<button data-spot="3" style="${at(seats[0])}" aria-label="${guest}，${wish}">
      <span class="guestWish"><strong>${guest} · 接单</strong></span></button>`}`
}
function shopList({guest,wish}){
  return `<div class="hallCount">${icon('dish')} 常客点单</div>
    <div class="hallList">
      ${!guest?`<p>${wish}</p>`:`<button data-spot="1"><span><strong>${guest}</strong><em>${wish}</em></span></button>`}
      <button data-free-cook="service">自由营业</button>
    </div>`
}
export function mountHall(el,{orders,selected,resume,ready,readyKey,venue,balance,onStation,onGuest,onBack,onReturn,reduced=false,beforeOpen}){
  const serving=!!ready,chosen=orders.find(o=>o.id===selected)
  const guests=orders.map(o=>guest(o,selected,serving))
  const stations=methods.map(k=>`<button data-station="${k}" style="${at(stationX(k))}"
    aria-label="前往${dishByKey[k].tool}" aria-pressed="${chosen?.method===k}">
    <span>${dishByKey[k].tool}${resume===k?'<small>续做</small>':''}</span></button>`)
  const dish=readyKey&&dishByKey[readyKey]?plate(readyKey):''
  const hint=serving?`${dish}<span><strong>${ready}</strong><em>点一位客人送餐</em></span><button data-return-station>回灶前</button>`:
    !orders.length?'今天的客人都吃上了':chosen?`${chosen.who}想吃${chosen.label}　·　可用${chosen.tool}`:'点窗下的操作台，走过去备菜'
  el.innerHTML=`<div class="hallScene">
      <canvas class="hallRoom" aria-label="${venue}，窗下七台灶，堂中两桌四座"></canvas>
      <div class="hallOwner"><canvas width="280" height="320"></canvas>${dish}</div>
      ${serving||(!orders.length&&!beforeOpen)?'':stations.join('')}
      ${beforeOpen?shopSpots(beforeOpen):guests.map(g=>g.seat).join('')}
    </div>
    <aside class="hallSlip">
      <header><b>面</b><div><h2>${venue}</h2><em>${balance.replaceAll('　',' ').replace(' 元','&nbsp;元')}</em></div></header>
      ${beforeOpen?shopList(beforeOpen):`<div class="hallCount">${icon('dish')} 待上菜 <b>${orders.length}</b></div>
      <div class="hallList">${guests.map(g=>g.ticket).join('')||'<p>暂无点单</p>'}</div>`}
    </aside>
    ${beforeOpen?'<button data-close-hall data-return>‹ 回街上</button>':
      `<button data-close-hall>打烊</button><div class="hallHint" role="status">${hint}</div>`}`
  el.classList.toggle('offering',serving)
  el.classList.toggle('beforeOpen',!!beforeOpen)
  diningRoom(el.querySelector('.hallRoom'),beforeOpen?.guest?[{no:1,face:2,guestKey:beforeOpen.guestKey}]:orders)
  const hero=el.querySelector('.hallOwner'),host=el.getRootNode().host||el
  let frame,x=middle,y=550
  owner(hero,x,y)
  // 餐桌之间只留一条通道。先走回过道，沿过道换排，最后横向靠近目标。
  function walk(tx,ty,arrive){
    function finish(){
      frame=null;x=tx;y=ty
      owner(hero,x,y,ty<400?'up':tx>middle?'right':'left')
      el.classList.remove('walking')
      arrive?.()
    }
    const across=y===ty?x:middle
    const first=Math.abs(x-across),second=first+Math.abs(ty-y),distance=second+Math.abs(tx-across)
    if(!distance||reduced||matchMedia('(prefers-reduced-motion: reduce)').matches)return finish()
    el.classList.add('walking')
    const start=performance.now()
    function step(now){
      if(!el.isConnected)return
      const d=Math.max(0,now-start)/Math.min(800,distance*2.25)*distance
      if(d>=distance)return finish()
      if(d<first)owner(hero,x+Math.sign(across-x)*d,y,x>across?'left':'right',d*.055)
      else if(d<second)owner(hero,across,y+Math.sign(ty-y)*(d-first),ty>y?'down':'up',d*.055)
      else owner(hero,across+Math.sign(tx-across)*(d-second),ty,tx<across?'left':'right',d*.055)
      frame=requestAnimationFrame(step)
    }
    frame=requestAnimationFrame(step)
  }
  function click(e){
    const button=e.target.closest('button')
    if(frame)return
    if(!button){
      if(serving||!e.target.matches('.hallRoom'))return
      const rect=e.target.getBoundingClientRect()
      const px=(e.clientX-rect.left)*1280/rect.width,py=(e.clientY-rect.top)*720/rect.height
      if(px<235||px>1261||py<298||py>680)return
      if(py<400)walk(Math.max(295,Math.min(1200,px)),345)
      else if(py>560)walk(Math.max(480,Math.min(1000,px)),620)
      else walk(middle,py)
      return
    }
    const {station,guest,ticket,spot,freeCook}=button.dataset
    if(station)walk(stationX(station),345,()=>onStation(station))
    else if(guest||ticket)onGuest(Number(guest||ticket))
    else if(spot==='0')walk(480,620,beforeOpen.onPantry)
    else if(spot==='2')walk(1000,620,beforeOpen.onBook)
    else if(spot==='1'||spot==='3')walk(seats[0],345,beforeOpen.onRegular)
    else if(freeCook)beforeOpen.onOpen()
    else if(button.hasAttribute('data-return-station'))onReturn()
    else if(button.hasAttribute('data-close-hall'))onBack()
  }
  // 方向键和 WASD 在同一排切换目标，E 与点击共用入口。
  const rows=['[data-station]','[data-guest],[data-spot="3"]','[data-spot="0"],[data-spot="2"]']
    .map(query=>[...el.querySelectorAll(query)].sort((a,b)=>parseFloat(a.style.left)-parseFloat(b.style.left)))
    .filter(row=>row.length)
  function keydown(e){
    const key=e.key.toLowerCase(),target=e.composedPath()[0]
    if(e.ctrlKey||e.altKey||e.metaKey||!rows.length||!(target===host||el.contains(target)))return
    const current=rows.findIndex(row=>row.includes(target))
    if(key==='e'&&!e.repeat){
      if(target.matches('button'))target.click()
      else if(beforeOpen)(el.querySelector('[data-spot="3"]')||el.querySelector('[data-free-cook]')).click()
      else rows[0][0].focus()
      return
    }
    const move={a:[-1,0],d:[1,0],w:[0,-1],s:[0,1],arrowleft:[-1,0],arrowright:[1,0],arrowup:[0,-1],arrowdown:[0,1]}[key]
    if(!move)return
    e.preventDefault()
    const [dx,dy]=move,row=rows[current<0?(dy<0?0:rows.length-1):(current+dy+rows.length)%rows.length]
    const from=current<0?middle/12.8:parseFloat(target.style.left)
    const delta=b=>Math.abs(parseFloat(b.style.left)-from)
    const closest=row.reduce((a,b)=>delta(a)<delta(b)?a:b)
    row[(row.indexOf(closest)+dx+row.length)%row.length].focus({preventScroll:true})
  }
  el.addEventListener('click',click)
  host.addEventListener('keydown',keydown)
  host.focus({preventScroll:true})
  return ()=>{
    cancelAnimationFrame(frame)
    host.removeEventListener('keydown',keydown)
    el.removeEventListener('click',click)
    el.classList.remove('walking','offering','beforeOpen')
  }
}
