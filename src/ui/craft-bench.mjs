import {assess,studio} from '../systems/career/workmanship.mjs'
import {shopRule} from '../systems/career/shop.mjs'
import {ct} from '../data/career.mjs'
import {blueprints,lessonPlan,quoteCraft,finishCraft} from '../systems/career/craft.mjs'
import {sprite,drawCrop} from '../shared/artwork.mjs'
import {icon} from '../shared/icons.mjs'
import {sound} from '../audio/sound.mjs'

function buttons(host,names,act){
  const row=document.createElement('div')
  row.className='wrTools'
  names.forEach((label,i)=>{
    const b=document.createElement('button')
    b.textContent=label;b.type='button';b.onclick=()=>act(i)
    row.append(b)
  })
  host.append(row)
  return row
}
function slider(host,max,value,change){
  const row=document.createElement('div')
  row.className='wrTools'
  row.innerHTML='<input type="range" min="0" aria-label="调整用量或位置"><output></output>'
  const input=row.firstChild
  input.max=max;input.value=value
  input.oninput=()=>{row.lastChild.textContent=change(+input.value)}
  row.onkeydown=e=>{if(e.key.startsWith('Arrow'))e.stopPropagation()}
  host.append(row);input.oninput()
  return input
}

// 同一条笔迹用于落墨、拖动及键盘操作。图纸和工具都铺在 660 × 300 的木案上。
const traces={
  wedge:[
    ['benchWedgeCut',[[148,215],[239,183],[330,151],[421,119],[512,87]]],
    ['benchWedgeSlide',[[125,193],[210,193],[295,193],[380,193],[465,193]]]],
  grip:[
    ['benchGripWrap',[[172,151],[250,118],[330,151],[410,184],[488,151]]],
    ['benchGripSecure',[[238,231],[257,110],[366,66],[396,153],[291,148]]]],
  basket:[
    ['benchBasketWeave',[[135,182],[228,156],[330,182],[432,156],[525,182]]],
    ['benchBasketHandle',[[159,164],[224,77],[330,45],[436,77],[501,164]]]]
}
const deliver={wedge:'benchBring',grip:'benchFit',basket:'benchTrade'}
const ink='#684329',edge='#8b603d',gold='#f6d591',pine='#36634f',red='#a6462b'
function stroke(c,points,color,size){
  c.beginPath()
  for(const [x,y] of points)c.lineTo(x,y)
  c.lineWidth=size;c.strokeStyle=color;c.stroke()
}
function shape(c,d,fill,line=ink,size=2){
  const p=new Path2D(d)
  c.fillStyle=fill;c.fill(p)
  if(line){c.strokeStyle=line;c.lineWidth=size;c.stroke(p)}
}
function dot(c,x,y,r,color){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill()
}
function wash(c,a,b){
  const g=c.createLinearGradient(0,40,0,255)
  g.addColorStop(0,a);g.addColorStop(1,b)
  return g
}
function block(c,x,y,w,h,r,fill){
  c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill()
}

// 三种工件共用图纸小样和交货预览。图样的遮挡次序体现绳结、经纬和楔形斜面。
function workpiece(c,key,step=2,progress=1){
  if(key==='wedge'){
    const cutting=step===0
    if(step===1){
      drawCrop(c,'cottages',1183,786,174,168,418,-52,316,306)
      c.translate(340*progress+303,111);c.scale(-.5,.5)
    }
    if(cutting)shape(c,'M148 87L171 65H534L512 87Z','#efc588')
    else shape(c,'M148 215L512 87L534 65L171 193Z','#f4cb86')
    const board=new Path2D(cutting?'M148 87H512V215H148Z':'M148 215L512 87V215Z')
    c.save();c.clip(board);drawCrop(c,'materials',640,738,570,96,148,87,364,128);c.restore()
    c.strokeStyle=ink;c.lineWidth=3;c.stroke(board)
    shape(c,'M512 87L534 65V194L512 215Z','#a36e40')
    for(let y=100;y<208;y+=14)stroke(c,[[517,y],[529,y-13]],'#efc885a8',2)
    if(cutting){
      stroke(c,[[148,215],[148+364*progress,215-128*progress]],ink,6)
      const x=148+364*progress,y=215-128*progress
      c.translate(x,y);c.rotate(-.34)
      shape(c,'M-78 -12V-45L50 -60L78 -21L55 -12Z','#e4decd')
      shape(c,'M55 -18L32 -64L42 -75H90L98 -56L82 -16Z M65 -28L75 -36L70 -57L56 -54Z','#984f31')
      for(let u=-76;u<53;u+=9)stroke(c,[[u,-13],[u+4,-7],[u+8,-13]],'#786457',2)
    }else{
      dot(c,473,174,12,ink)
      stroke(c,[[472,176],[500,178],[565,175],[578,198],[559,208],[533,196],[517,178]],red,9)
      stroke(c,[[475,173],[561,173]],'#e98e50',3)
    }
    return
  }
  if(key==='grip'){
    const curve=[[113,259],[113,156],[146,137],[513,137],[547,161],[547,259]]
    stroke(c,curve,ink,45);stroke(c,curve,'#67827a',39);stroke(c,curve,'#b7c2aa',23)
    for(const x of [112,547]){
      block(c,x-32,219,64,47,6,'#65726b');dot(c,x,241,11,'#b7c6b7');dot(c,x,241,7,edge)
    }
    const n=step===0?Math.round(progress*24):24
    for(let i=0;i<n;i++){
      const x=163+i*13
      const thread=[[x,174],[x+11,118],[x+21,110]]
      stroke(c,thread,ink,18);stroke(c,thread,i%6===0?pine:'#c28947',15)
      stroke(c,[[x-1,165],[x+8,117]],i%6===0?'#97b9a0':gold,5)
    }
    if(step===1){
      const loop=traces.grip[1][1].slice(0,1+progress*4)
      stroke(c,loop,ink,18);stroke(c,loop,'#cf934a',13);stroke(c,loop,gold,4)
    }else if(step===2){
      const knot=new Path2D('M279 184C291 132 337 134 356 128C390 118 360 82 342 103S316 147 300 136C268 111 294 79 319 114S355 154 373 176')
      for(const [color,width] of [[ink,19],[pine,15],['#83b599',4]]){
        c.strokeStyle=color;c.lineWidth=width;c.stroke(knot)
      }
      stroke(c,[[318,123],[330,140]],ink,21);stroke(c,[[318,123],[330,140]],'#dfa45a',17)
      stroke(c,[[317,125],[328,139]],gold,6)
    }
    return
  }
  const handle=traces.basket[1][1].slice(0,step===2?5:step===1?1+progress*4:0)
  stroke(c,handle,ink,22);stroke(c,handle,'#c98941',17);stroke(c,handle,gold,5)
  shape(c,'M128 134Q330 83 532 134L487 253Q330 285 173 253Z','#b4763c')
  for(let i=0;i<=20;i++){
    const x=142+i*18.8
    stroke(c,[[x,143],[330+(x-330)*.82,252]],i%2?'#dfac60':'#d79d53',12)
  }
  for(let i=0;i<6;i++){
    if(i===1&&step===0)continue
    const y=152+i*18,w=187-i*6
    for(let j=0;j<20;j++){
      const x=330-w+j*w/10,dy=Math.sin(j*Math.PI/20)*19
      stroke(c,[[x,y+dy],[x+w/10,y+dy]],(i+j)%2?'#efc679':'#ad6c37',13)
    }
  }
  for(const side of [-1,1]){
    stroke(c,[[128,134],[233,134+side*14],[330,134+side*20],[427,134+side*14],[532,134]],ink,15)
    stroke(c,[[128,134],[233,134+side*14],[330,134+side*20],[427,134+side*14],[532,134]],gold,10)
  }
  if(step===0)stroke(c,traces.basket[0][1].slice(0,1+progress*4),'#f8ce79',12)
}

function plank(c){
  drawCrop(c,'materials',635,635,608,360,0,0,660,300)
  block(c,0,0,660,300,0,wash(c,'#ffeaae36','#54250745'))
  c.save();c.translate(-12,63);c.rotate(-.19)
  block(c,0,0,326,40,3,'#7146268f')
  block(c,0,-5,322,39,3,'#e0ae68')
  for(let x=5;x<319;x+=5)block(c,x,-4,1,x%25?7:17,0,ink)
  c.restore()
  c.save();c.translate(637,225);c.rotate(.32)
  block(c,-17,-17,34,155,5,'#994f2e');block(c,-10,-15,10,142,4,'#c87f42')
  block(c,-59,-42,115,49,6,'#49544c');block(c,-52,-35,98,16,4,'#788375')
  c.restore()
}

function track(c,points,index){
  c.save()
  stroke(c,points,'#473521a8',9)
  c.setLineDash([10,11]);stroke(c,points,'#fff4c9',4);c.setLineDash([])
  stroke(c,points.slice(0,index+1),pine,7)
  for(let i=0;i<points.length;i++){
    const [x,y]=points[i],lead=i===index+1,head=i===index
    if(lead)dot(c,x,y,32,'#ffefb153')
    dot(c,x,y,head||lead?20:11,ink)
    dot(c,x,y,head||lead?18:9,'#fff8d4')
    dot(c,x,y,head||lead?14:6,i<=index?pine:lead?red:'#daaa5b')
    if(head){
      const [u,v]=points[i+1]
      c.save();c.translate(x,y);c.rotate(Math.atan2(v-y,u-x))
      stroke(c,[[-3,-7],[5,0],[-3,7]],'#fff7d3',3);c.restore()
    }
  }
  c.restore()
}

function paper(canvas,plan){
  const c=canvas.getContext('2d')
  c.lineJoin=c.lineCap='round'
  c.save();c.translate(-33,0);c.scale(.6,.6)
  workpiece(c,plan.key)
  c.restore()
}

export function renderBench(host,s,{close,commit,reduced=false}){
  const specs={
    wedge:[
      ['量门缝','门底离地 6 分，木料照这个厚度画线。',6,'木楔和门缝不合'],
      ['磨斜面','斜面留 4 格，磨过头就会打滑。',4,'斜面有些滑'],
      ['试推木门','推至门下第 7 格，留出取楔的地方。',7,'木门还在晃']],
    grip:[
      ['裁软绳','量得握把长 8 寸，按刻度裁绳。',8,'掌心还有一段硌手'],
      ['缠紧','绕线收至第 6 格，别勒扁软绳。',6,'缠绳松紧不匀'],
      ['提壶试握','掌心在正中，绳结挪到第 2 格。',2,'绳结硌着手心']],
    basket:[
      ['挑竹篾','筐底要密，挑 3 分宽的篾条。',3,'菜心从筐底漏了'],
      ['立壁收口','筐口收紧至第 7 格，装菜才不散。',7,'筐边撑开了'],
      ['装菜试提','两边分量一样，提手对准中线。',5,'提起来往一边歪']]
  }
  let work,result,index,amountNow,goal,errors,custom=false
  const c=s.career,first=()=>!c.made[lessonPlan.key]
  let plan=first()?lessonPlan:blueprints.find(p=>!c.made[p.key])||blueprints.at(-1)
  let receipt,step=0,mark=0,mode='pick',drag=null
  host.innerHTML=`<article id="craftBench" role="dialog" aria-modal="true" aria-labelledby="craftTitle">
    <header><h2 id="craftTitle"></h2><span>${icon('coin')}<b></b></span>
      <button class="round" type="button" data-exit>${icon('close')}</button></header>
    <section class="benchPlank">
      <canvas width="1320" height="600" aria-hidden="true"></canvas>
      <aside class="wrPattern"><canvas width="330" height="180"></canvas><div><b></b><p></p></div></aside>
      <div class="wrProgress"></div>
      <div class="benchPapers"></div>
      <button class="benchTrace" type="button" aria-describedby="benchTip" hidden></button>
    </section>
    <div class="benchPad">
      <strong aria-live="polite"></strong>
      <p id="benchTip"></p>
      <div class="wrMeasure"></div><div class="benchPrice"></div>
      <p class="benchError" role="alert"></p>
      <footer><button class="secondary" type="button" data-leave></button>
      <button class="primary" type="button" data-action></button></footer>
    </div></article>`
  const root=host.firstElementChild,q=sel=>root.querySelector(sel)
  const tools=q('.wrMeasure')
  const table=q('.benchPlank'),papers=q('.benchPapers'),trace=q('.benchTrace')
  const main=q('[data-action]'),back=q('[data-leave]'),error=q('.benchError')
  const ctx=q('canvas').getContext('2d')
  ctx.scale(2,2);ctx.lineJoin=ctx.lineCap='round'
  q('h2').textContent=studio(s,'craft').level?'小满的工坊':ct('benchTitle')
  q('[data-exit]').setAttribute('aria-label',ct('benchClose'))
  q('[data-exit]').onclick=close
  const focus=el=>el.focus({preventScroll:true})
  function setMark(e){
    if(mode!=='measure'||!e.isPrimary)return
    const r=table.getBoundingClientRect(),width=Math.min(r.width,r.height*2.2)
    const x=(e.clientX-r.left-(r.width-width)/2)*660/width
    const input=tools.querySelector('input')
    input.value=Math.round((x-80)/50);input.oninput()
  }
  table.onpointerdown=e=>{
    if(mode==='measure'&&e.target!==trace){table.setPointerCapture(e.pointerId);setMark(e)}
  }
  table.onpointermove=e=>{if(table.hasPointerCapture(e.pointerId))setMark(e)}
  const active=()=>traces[plan.key][step]
  function paint(){
    plank(ctx)
    if(mode!=='pick'){
      ctx.save()
      ctx.shadowColor='#42220f66';ctx.shadowBlur=7;ctx.shadowOffsetY=5
      const placed=plan.lesson&&(mode==='done'||mode==='finish')
      const testing=mode==='finish'||mode==='done'
      if(mode==='measure'&&index===2){
        ctx.translate(330,150);ctx.rotate((amountNow-goal)*.037);ctx.translate(-330,-150)
      }
      if(testing&&work?.scores[2]<2){ctx.translate(330,150);ctx.rotate(.14);ctx.translate(-330,-150)}
      const fraction=mode==='work'?mark/(active()[1].length-1):mode==='measure'&&index<2?amountNow/10:1
      workpiece(ctx,plan.key,placed?1:step,fraction)
      if((testing||index===2&&mode==='measure')&&plan.key==='basket'){
        for(let i=0;i<5;i++)sprite(ctx,'crops',0,214+i*56,i===0&&!work.scores[0]?290:146-i%2*20,62,64)
      }
      ctx.restore()
      if(mode==='work')track(ctx,active()[1],mark)
    }
    if(mode==='measure'){
      block(ctx,64,229,532,57,8,'#ffdf9f')
      for(let i=0;i<=10;i++){
        const x=80+i*50
        stroke(ctx,[[x,230],[x,245]],ink,2)
        ctx.fillStyle=ink;ctx.font='bold 19px sans-serif';ctx.textAlign='center';ctx.fillText(i,x,271)
      }
      const x=80+amountNow*50
      stroke(ctx,[[x,76],[x,240]],red,4)
      dot(ctx,x,232,8,red)
    }
    ctx.save();ctx.globalCompositeOperation='multiply';ctx.globalAlpha=.16
    drawCrop(ctx,'materials',632,2,616,620,0,0,660,300)
    ctx.restore()
  }
  function choice(p){
    const b=document.createElement('button')
    b.type='button';b.dataset.plan=p.key
    b.innerHTML='<canvas width="330" height="180" aria-hidden="true"></canvas><b></b><small></small>'
    b.querySelector('b').textContent=p.label
    paper(b.querySelector('canvas'),p)
    b.onclick=()=>{sound.fx('letter');plan=p;show()}
    papers.append(b)
    return {p,b}
  }
  const slips=blueprints.map(choice)
  function show(){
    const study=!plan.lesson&&!c.plans.includes(plan.key)
    const already=!!c.made[plan.key]&&plan.key!=='basket'
    const amount=plan.lesson?ct('benchFree',plan):ct('benchSupply',plan)+(plan.pay?'　'+ct('benchSell',plan):'')
    let title=plan.label,tip=plan.desc,price=amount,action=''
    tools.replaceChildren()
    root.dataset.step=mode
    const pattern=q('.wrPattern'),progress=q('.wrProgress')
    pattern.hidden=progress.hidden=mode==='pick'
    if(mode!=='pick'){
      const preview=pattern.querySelector('canvas')
      preview.getContext('2d').clearRect(0,0,330,180)
      paper(preview,plan)
      pattern.querySelector('b').textContent=plan.label+' · 样图'
      pattern.querySelector('p').textContent=plan.desc
      progress.replaceChildren()
      for(const [i,[label]] of specs[plan.key].entries()){
        const b=document.createElement('span')
        b.textContent=(i<index||mode==='done'||mode==='finish'?'✓ ':i+1+' ')+label
        if(i===index)b.setAttribute('aria-current','step')
        progress.append(b)
      }
    }
    papers.hidden=mode!=='pick';trace.hidden=mode!=='work'
    main.hidden=mode==='work';back.hidden=mode==='pick'||mode==='done'
    main.disabled=false;error.textContent=''
    q('header b').textContent=ct('benchMoney',{cash:s.cash})
    if(mode==='pick'){
      for(const {p,b} of slips){
        b.hidden=first()&&!p.lesson
        b.setAttribute('aria-pressed',String(plan===p))
        b.querySelector('small').textContent=ct(c.made[p.key]&&p.key!=='basket'?
          p.lesson?'benchPlaced':'benchEquipped':p.lesson?'benchLesson':c.plans.includes(p.key)?'benchReady':'benchTeach',p)
      }
      if(already){
        title=ct(plan.lesson?'benchPlaced':'benchEquipped');main.hidden=true;price=ct('benchTaught')
      }else{
        receipt=quoteCraft(s,plan.key,study)
        error.textContent=receipt.reason;main.disabled=!!receipt.reason
        if(study)price=ct('benchLearn')+'　'+amount
        action=ct(study?'benchStudy':plan.lesson?'benchStart':'benchReady',plan)
        if(plan.lesson)title=ct('benchFirst')
        const a=studio(s,'craft')
        if(!study&&!receipt.reason&&plan.key==='basket'&&a.level){
          const row=buttons(tools,['日常菜筐','定制偏筐'],i=>{custom=!!i;show()})
          row.children[Number(custom)].setAttribute('aria-pressed','true')
          if(custom)tip='菜贩要偏把筐，优良以上另加 '+shopRule.favoriteBonus+' 元。'
        }
      }
    }else if(mode==='measure'){
      const spec=specs[plan.key][index],a=studio(s,'craft')
      title=(index+1)+' / 3　'+spec[0]
      tip=work.custom&&index===2?'菜贩把重菜放右边，提手移到第 7 格。':spec[1]
      price='拖动尺标，或点按刻度'
      action=['落料','定型','试用'][index]
      slider(tools,10,amountNow,n=>{amountNow=n;paint();return '第 '+n+' 格'})
      if(!index&&a.n>=a.practice)buttons(tools,a.level===2?['照样落料','让学徒做']:['照样落料'],i=>{
        amountNow=goal;work.assist=!!i;measureDone()
      })
    }else if(mode==='work'){
      title=ct('benchStage',{step:step+1,action:ct(active()[0])})
      tip='从箭头沿虚线划，或依次点亮红点。键盘可按 E。'
      trace.setAttribute('aria-label',title)
    }else if(mode==='finish'){
      title='试用 · '+result.grade
      tip=errors.join('，')||({basket:'提手平稳，一筐菜装得结结实实。',wedge:'推了几下，门稳稳停住了。',grip:'提壶走了两步，握把贴手。'})[plan.key]
      price='材料 '+(plan.cost+result.fee)+' 元　交付 '+(plan.pay+result.delta)+' 元'
      action=ct(deliver[plan.key])
      if(errors.length&&!work.rework){
        const b=buttons(tools,['返工一次 · '+shopRule.markup+' 元'],()=>start(1)).firstChild
        b.disabled=s.cash<plan.cost+shopRule.markup
      }
    }else{
      title=result.grade+' · '+ct('benchDone');price=errors.join('，')
      tip=plan.lesson?ct('benchMention'):ct(plan.key==='grip'?'benchGripLog':'benchBasketLog',{...plan,net:plan.pay+result.delta-plan.cost-result.fee})
      action=ct('benchReturn')
    }
    q('strong').textContent=title
    q('#benchTip').textContent=tip
    q('.benchPrice').textContent=price
    main.textContent=action
    back.textContent=ct('benchLater')
    paint()
  }
  function start(rework){
    work={scores:[],rework,assist:false,custom:plan.key==='basket'&&custom}
    errors=[];step=mark=0;measure(0)
  }
  function measure(n){
    index=n;mode='measure';amountNow=0
    goal=work.custom&&n===2?7:specs[plan.key][n][2]
    show();focus(tools.querySelector('input'))
  }
  function measureDone(){
    const score=Math.max(0,2-Math.abs(goal-amountNow))
    work.scores.push(score)
    if(score<2)errors.push(specs[plan.key][index][3])
    if(index===2){
      result=assess(s,'craft',plan.key,work)
      mode='finish';show();focus(main);return
    }
    if(work.assist){
      const trained=studio(s,'craft').trained>=studio(s,'craft').practice
      work.scores.push(trained?2:1)
      if(!trained)errors.push('学徒收口还不够齐')
      step=2;return measure(2)
    }
    mode='work';show();focus(trace)
  }
  function reset(){
    work=null
    drag=null;mode='pick';show()
    focus(main.disabled||main.hidden?q('[aria-pressed="true"]'):main)
  }
  function accept(){
    const message=finishCraft(s,receipt,receipt.study?undefined:work)
    if(!message){reset();error.textContent=ct('benchInvalid');return}
    sound.fx(receipt.study||plan.pay?'coin':'success')
    mode=receipt.study?'pick':'done';show()
    if(!main.disabled)focus(main)
    commit(message)
  }
  back.onclick=reset
  main.onclick=()=>{
    if(mode==='done'){
      plan=blueprints.find(p=>!c.made[p.key])||plan
      return reset()
    }
    if(mode==='measure')return measureDone()
    if(mode==='finish'||receipt.study)return accept()
    if(mode!=='pick')return
    sound.fx('wood');start(0)
  }
  function advance(){
    if(mode!=='work')return
    if(++mark<active()[1].length-1){sound.fx('wood');paint();return}
    mark=0;step++;drag=null;sound.fx('confirm')
    measure(step)
    if(!reduced)table.animate([{opacity:.65},{opacity:1}],{duration:170})
  }
  function move(e){
    if(mode!=='work')return
    const r=trace.getBoundingClientRect(),points=active()[1]
    const x=e.clientX-r.left,y=e.clientY-r.top,radius=Math.max(22,r.width*.054)
    const target=i=>[points[i][0]*r.width/660,points[i][1]*r.height/300]
    if(e.type==='pointerdown'){
      const near=([u,v])=>Math.hypot(x-u,y-v)<=radius
      if(drag||!near(target(mark))&&!near(target(mark+1)))return
      drag={id:e.pointerId,x,y};trace.setPointerCapture(drag.id)
    }
    if(e.pointerId!==drag?.id)return
    // 触屏快速划过时，连续两个事件之间可能跨过好几枚圆钉。
    const dx=x-drag.x,dy=y-drag.y,distance2=dx*dx+dy*dy
    while(drag){
      const [u,v]=target(mark+1)
      const t=distance2?Math.min(1,Math.max(0,((u-drag.x)*dx+(v-drag.y)*dy)/distance2)):0
      if(Math.hypot(drag.x+dx*t-u,drag.y+dy*t-v)>radius)break
      advance()
    }
    if(drag)drag={id:e.pointerId,x,y}
  }
  trace.onpointerdown=trace.onpointermove=move
  trace.onpointerup=e=>{move(e);if(drag?.id===e.pointerId)drag=null}
  trace.onlostpointercapture=trace.onpointercancel=e=>{if(drag?.id===e.pointerId)drag=null}
  trace.onclick=e=>{if(e.detail===0)advance()}
  root.onkeydown=e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return
    if(mode==='work'&&e.key.startsWith('Arrow')){
      const points=active()[1],[x,y]=points[mark],[u,v]=points[mark+1]
      const moves={ArrowRight:u-x,ArrowLeft:x-u,ArrowDown:v-y,ArrowUp:y-v}
      e.preventDefault();if(!e.repeat&&moves[e.key]>0)advance()
    }else if(mode==='pick'&&!first()&&['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault()
      const next=(blueprints.indexOf(plan)+(e.key==='ArrowRight'?1:-1)+slips.length)%slips.length
      slips[next].b.click();focus(slips[next].b)
    }else if(e.key.toLowerCase()==='e'){
      e.preventDefault()
      if(e.repeat)return
      if(mode==='work')advance()
      else if(!main.hidden)main.click()
    }
  }
  reset()
}
