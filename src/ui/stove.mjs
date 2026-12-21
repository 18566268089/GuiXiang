import {sprite} from '../shared/artwork.mjs'
import {studio} from '../systems/career/workmanship.mjs'
import {sound} from '../audio/sound.mjs'

// 每种菜包含备料判断、火候和收尾。火候走到尽头仍能交菜。
const methods={
  chenDish:['先煸香葱白，面条等水滚。','先下面|煸葱白|先下菜心',1,'捞面烫菜','硬芯未透|面条舒展|面条偏软','葱油','葱香还没出来'],
  xuDish:['薄饼才容易烙脆，萝卜丝留点汁。','挤干压实|厚厚堆起|留汁摊薄',2,'翻面起饼','饼边发白|边缘金黄|饼底焦硬','盐','饼心不够松'],
  bookDish:['南瓜泥细了，压花才清楚。','碾泥压花|切成大块|直接蒸片',0,'揭笼','糕心还湿|花糕蓬松|糕面开裂','糖','花纹有点散'],
  homeDish:['萝卜干先切细，饭粒才均匀。','整块下锅|切细煸香|最后再切',1,'翻炒出锅','饭粒结团|粒粒分明|米饭发硬','酱油','萝卜干有点粗'],
  egg:['蛋液打散，留住嫩香。','打散蛋液|先下整蛋|蛋饭同下',0,'翻炒出锅','蛋液还稀|蛋香四溢|蛋粒偏老','盐','蛋没有炒散']
}
export function buttons(host,names,act){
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
export function slider(host,max,value,change){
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
export function stove(s,dish,customer,{table,tools,next,speech,info,net,done,reduced}){
  const [hint,names,correct,verb,states,flavor,prepFault]=methods[dish.key]
  const a=studio(s,'cook'),scores=[],notes=[]
  const want=[3,5,2,6][customer.guest.id-1]||4
  const [manual,steps]={
    chenDish:['下菜心',1],xuDish:['翻面',1],bookDish:['压花',3],homeDish:['翻炒',3],egg:['打散翻炒',3]
  }[dish.key]
  let assist=false,heat=1,degree=0,phase=0,chosen=-1,actions=0,timing=2,tilt=0
  const press=dish.key==='bookDish',flip=dish.key==='xuDish',greens=dish.key==='chenDish'
  const canvas=document.createElement('canvas')
  canvas.width=820;canvas.height=472;canvas.className='wrPan'
  const c=canvas.getContext('2d')
  table.append(canvas)
  const gauge=document.createElement('div')
  gauge.className='wrGauge';gauge.innerHTML='<span></span><b></b>'
  table.append(gauge);gauge.hidden=true
  const goal=dish.key==='bookDish'?72:dish.key==='xuDish'?51:62
  gauge.firstChild.style.cssText='left:'+(goal-10)+'%;width:20%'
  function draw(){
    c.clearRect(0,0,820,472)
    c.save()
    if(!phase){
      sprite(c,'kitchen',0,410,412,650,355)
      sprite(c,'kitchen',4,650,192,260,80)
    }else{
      sprite(c,'kitchen',phase===1?1:2,410,422,phase===1?615:408,400)
      if(phase===1&&dish.key==='chenDish'){
        c.fillStyle='#e1bb73a6';c.beginPath();c.ellipse(410,221,184,159,0,0,7);c.fill()
      }
    }
    c.filter='brightness('+(phase===1?1.25-degree*.005:1)+')'
    const scale=phase===1?1+degree*.001:1
    if(!phase){
      if(greens)sprite(c,'crops',0,328,341,225,218)
      else if(dish.key==='egg')sprite(c,'meals',2,327,338,212,195)
      else{
        c.fillStyle=press?'#eea439':'#ffeed1'
        for(let i=0;i<32;i++){
          c.beginPath();c.ellipse(315+95*Math.cos(i*4.4),242+67*Math.sin(i*2.8),press?44:36,press?29:6,i*.23,0,7);c.fill()
        }
      }
    }else{
      c.translate(407,220)
      c.rotate(tilt+(flip&&actions?Math.PI:0))
      sprite(c,'meals',dish.tile,0,130,325*scale,262*scale)
      if(greens&&actions)sprite(c,'meals',1,83,104,135,119)
      if(press&&phase===1)for(let i=actions;i<3;i++){
        c.fillStyle='#eeac48';c.beginPath();c.arc([0,-88,89][i],[ -52,60,60][i],67,0,7);c.fill()
      }
    }
    c.restore()
    if(phase===1){
      for(let i=0;i<degree/3;i++){
        const x=410+Math.sin(i*4.3)*148,y=220+Math.cos(i*3.9)*93
        c.beginPath();c.arc(x,y,2+(degree+i)%6,0,7);c.strokeStyle='#fff9cebb';c.lineWidth=2;c.stroke()
      }
      for(let j=-2;j<=2;j++){
        const x=410+j*62
        c.beginPath();c.moveTo(x,172);c.bezierCurveTo(x+44,107,x-40,86,x+Math.sin(degree/8)*18,32)
        c.lineWidth=12;c.strokeStyle='rgba(255,255,245,'+degree/180+')';c.stroke()
      }
      gauge.lastChild.style.left=degree+'%'
      net.textContent=states.split('|')[degree<goal-10?0:degree>goal+10?2:1]
    }
  }
  function finishPrep(score,help=false){
    scores.push(score);if(score<2)notes.push(prepFault)
    sound.fx('wood');phase=1;draw();tools.replaceChildren()
    if(help){assist=true;actions=steps;scores.push(a.trained>=a.practice?2:1);if(a.trained<a.practice)notes.push('帮厨还没掌握火候');return season()}
    gauge.hidden=false
    speech.textContent='② '+dish.label+' · '+states.split('|')[1]+'时'+verb
    const instruction=greens?'白线过半时下菜心，进绿区捞面':flip?'白线走到四分之一翻面，进绿区起饼':press?'上汽前压三朵花，进绿区揭笼':'点锅翻炒三次，进绿区出锅'
    info.textContent=instruction
    function operate(){
      if(actions>=steps||phase!==1)return
      if(greens||flip){
        const diff=Math.abs(degree-(greens?50:25))
        timing=diff<=10?2:diff<=20?1:0
      }
      if(press&&degree>35)timing=Math.min(timing,1)
      actions++;tilt=actions%2 ? .14 : -.1;sound.fx('wood')
      manualButton.textContent=manual+' '+actions+'/'+steps
      manualButton.disabled=actions===steps
      draw()
    }
    canvas.onclick=operate
    canvas.style.cursor='pointer'
    const row=buttons(tools,['停火','小火','中火','大火'],i=>{heat=i;update()})
    function update(){[...row.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===heat)))}
    update()
    const manualButton=buttons(tools,[manual+' 0/'+steps],operate).firstChild
    next.textContent=verb;next.disabled=false
    next.onclick=()=>{
      const diff=Math.abs(degree-goal)
      if(actions<steps){timing=0;notes.push(manual+'没做足')}
      else if(timing<2)notes.push(manual+'的时机不太对')
      scores.push(Math.min(timing,diff<=10?2:diff<=23?1:0))
      if(diff>10)notes.push(states.split('|')[degree<goal?0:2])
      season()
    }
    let last=performance.now()
    function tick(t){
      if(!canvas.isConnected||phase!==1)return
      const dt=Math.min(100,t-last)
      if(t-last>32){
        if(!document.hidden)degree=Math.min(100,degree+dt*heat*(reduced ? .004 : .007))
        last=t;draw()
      }
      if(degree<100)requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }
  function season(){
    phase=2;canvas.onclick=null;canvas.style.cursor='';tilt=0;draw();tools.replaceChildren();gauge.hidden=true
    speech.textContent='③ '+customer.name+'　'+(want<4?'想吃清淡些。':'喜欢浓一些。')
    info.textContent=flavor+' · 客人希望放 '+want+' 小勺'
    net.textContent='左右调整，定好就装盘。'
    const input=slider(tools,8,4,v=>{
      draw()
      for(let i=0;i<v;i++)sprite(c,'kitchen',5,92,130+i*32,132,32)
      return v+' 勺'
    })
    next.disabled=false;next.textContent='装盘'
    next.onclick=()=>{
      const diff=+input.value-want
      scores.push(Math.max(0,2-Math.abs(diff)))
      if(diff)notes.push(flavor+(diff>0?'多了点':'少了点'))
      done({scores,assist,rework:0,notes})
    }
  }
  draw()
  speech.textContent='① '+dish.label+' · '+hint
  info.textContent='选择备料做法';net.textContent=''
  const row=buttons(tools,names.split('|'),i=>{
    chosen=i;next.disabled=false
    Array.from(row.children).forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)))
  })
  next.disabled=true;next.textContent='开火'
  next.onclick=()=>finishPrep(chosen===correct?2:0)
  if(a.n>=a.practice||a.level)buttons(tools,a.level===2?['照熟方备菜','交给帮厨']:['照熟方备菜'],i=>finishPrep(2,!!i))
}
