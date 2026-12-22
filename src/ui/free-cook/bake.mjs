import {paint} from './paint.mjs'

export function bake(scene){
  const {c,at,shape,oval,grad,sprite,beep,toast}=scene
  // 烘焙。压模位置保留在面皮上，烤盘推拉决定何时受热。
  function bakeGame(recipeId='bake'){
    const pumpkin=recipeId==='pumpkinCookie',ham=recipeId==='hamPastry'
    const pastryName=pumpkin?'南瓜曲奇':ham?'火腿酥饼':'苹果小饼'
    const filling=pumpkin?'南瓜泥':ham?'火腿丁':'苹果果肉'
    const cutter=pumpkin?'花形':ham?'方形':'圆形'
    const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v))
    const {PI,sin,cos,hypot}=Math
    const turn=PI*2, bakeSeconds=pumpkin?10.4:ham?12.4:11.5, golden=.6, dark=.86
    const distance=580, stamps=[], home={x:360,y:222}
    const pin={...home,spin:0}
    let phase='roll',time=0,lastSound=-2,flat=0,heat=0,slide=0,contact=null
    let punch=null,bounce=0,rollerAction=0,signal=false

    // 以模具半径收缩可压范围。边缘允许少量吸附，触屏也容易落模。
    function locate(pt){
      const dx=pt.x-home.x,dy=pt.y-home.y,q=hypot(dx/211,dy/95)
      const x=home.x+dx/Math.max(q,1),y=home.y+dy/Math.max(q,1)
      const overlap=stamps.some(s=>hypot((s.x-x)/105,(s.y-y)/89)<1)
      return {x,y,valid:q<1.56&&!overlap,overlap}
    }
    function suggest(){
      for(const y of [222,158,284])for(const x of [235,360,485,174,548,301,420]){
        const pt=locate({x,y})
        if(pt.valid)return pt
      }
    }
    function advance(amount){
      if(phase!=='roll')return
      flat=clamp(flat+amount/distance)
      if(flat>=1){phase='stamp';rollerAction=0;beep('add')}
      else if(time-lastSound>.23){lastSound=time;beep('swish')}
    }
    function place(pt){
      if(!pt?.valid){toast(pt?.overlap?'这里已经压过了，换个空位吧':'把模具放在面皮里');return}
      stamps.push({...pt,when:time})
      bounce=.24;beep('cut')
      if(stamps.length===3)phase='tray'
    }
    function insert(){
      phase='in';contact=null;beep('swish')
    }
    function extract(){
      phase='out';contact=null;beep('swish')
    }
    function press(key){
      contact=null;punch=null
      if(key==='rollOnce'&&phase==='roll'){
        rollerAction=.29;advance(distance/4)
      }else if(key==='stampOne'&&phase==='stamp')place(suggest())
      else if(key==='stampUndo'&&stamps.length&&['stamp','tray'].includes(phase)){
        stamps.pop();phase='stamp';bounce=0
      }else if(key==='insertTray'&&(phase==='tray'||phase==='cool'&&heat<golden))insert()
      else if(key==='removeTray'&&phase==='oven')extract()
    }
    function down(pt){
      if(pt.x<38||pt.x>683||pt.y<39||pt.y>408)return
      if(phase==='roll'){
        rollerAction=0
        pin.x=clamp(pt.x,200,520);pin.y=clamp(pt.y,105,326)
      }else if(phase==='stamp')punch=locate(pt)
      else if(!['tray','oven','cool'].includes(phase)||phase==='cool'&&heat>=golden)return
      contact={...pt,phase,travel:0}
    }
    function move(pt,prev){
      if(!contact||phase!==contact.phase)return
      if(phase==='roll'){
        const dx=pt.x-prev.x,dy=pt.y-prev.y
        pin.x=clamp(pt.x,200,520);pin.y=clamp(pt.y,105,326)
        pin.spin+=dy*.035+dx*.012
        if(pt.x>28&&pt.x<695&&pt.y>28&&pt.y<420){
          const d=Math.min(310,hypot(dx,dy))
          contact.travel+=d
          if(d>0)advance(d)
        }
      }else if(phase==='stamp')punch=locate(pt)
      else if(phase==='oven'){
        if(pt.y-contact.y>57)extract()
      }else{
        slide=clamp((contact.y-pt.y)/138)
        if(slide>.88)insert()
      }
    }
    function up(pt){
      if(contact?.phase===phase){
        if(phase==='stamp')place(locate(pt))
        else if(phase==='roll'&&contact.travel<8)press('rollOnce')
        else if(phase==='tray'||phase==='cool'){
          if(slide>=.36||contact.y-pt.y>48)insert()
          else toast('从烤盘向上推入烤箱')
        }else if(phase==='oven'&&pt.y-contact.y>48)extract()
      }
      cancel()
    }
    function cancel(){contact=null;punch=null}
    function tick(dt){
      time+=dt;bounce=Math.max(0,bounce-dt)
      if(rollerAction>0){
        rollerAction=Math.max(0,rollerAction-dt)
        pin.x=360;pin.y=222-83*sin(rollerAction/.29*turn);pin.spin+=dt*16
      }
      if(phase==='in'){
        slide=clamp(slide+dt*2.8)
        if(slide===1){phase='oven';beep('add')}
      }else if(phase==='out'||!contact&&(phase==='tray'||phase==='cool')){
        slide=clamp(slide-dt*3)
        if(!slide&&phase==='out'){phase='cool';beep('add')}
      }else if(phase==='oven'){
        heat=clamp(heat+dt/bakeSeconds)
        if(!signal&&heat>=golden){signal=true;beep('add')}
      }
    }
    function status(){
      const done=heat>=golden,hot=heat>=dark,ready=phase==='cool'&&done&&heat<1
      let label,hint,tips,meters,buttons=[]
      if(phase==='roll'){
        label='擀面';hint='按住擀面杖，来回拖动擀开面团'
        tips='按住擀面杖来回拖动，把拌了'+filling+'的面团擀成一张薄面皮。'
        meters=[['擀开',flat,'progress']];buttons=[['rollOnce','擀一下',false]]
      }else if(phase==='stamp'){
        label='压模';hint='点面皮空白处压出'+pastryName+'，按住可挪动模具'
        tips='用'+cutter+'模具压出三块'+pastryName+'。在面皮上找一处空位，松开就压下去。'
        meters=[['饼胚',stamps.length/3,'progress']]
        buttons=[['stampUndo','撤一块',!stamps.length],['stampOne','压一块',false]]
      }else{
        label=phase==='oven'?'烘烤':phase==='cool'||phase==='out'?'出炉':'入炉'
        meters=[['上色',heat]]
        tips='往上推烤盘，看到'+pastryName+'膨起、边缘上色，往下拉出炉。取早了还能放回去烤。'
        if(phase==='tray'){
          hint='向上推烤盘，把三块'+pastryName+'送进烤箱'
          buttons=[['stampUndo','撤一块',false],['insertTray','送入烤箱',false]]
        }else if(phase==='oven'){
          hint=hot?'快烤焦了，马上拉出烤盘！':done?'金黄酥脆，向下拉出烤盘！':'等'+pastryName+'膨起上色，再向下拉出烤盘'
          buttons=[['removeTray','拉出烤盘',false]]
        }else if(phase==='cool'){
          hint=ready?pastryName+'出炉啦，可以装盘上菜了':'还没烤透，向上推回烤箱再烤一会儿'
          if(!ready)buttons=[['insertTray','继续烘烤',false]]
        }else hint=phase==='in'?'烤盘送入烤箱……':pastryName+'出炉……'
      }
      return {label,hint,tips,meters,buttons,ready,preparing:phase==='roll'||phase==='stamp',
        burnt:heat>=1,warn:phase==='oven'&&hot,reason:pastryName+'烤焦了，下次边缘上色就拉出烤盘。'}
    }

    function box(x,y,w,h,r,fill,stroke,width=1.5){
      c.beginPath();c.roundRect(x,y,w,h,r)
      if(fill){c.fillStyle=fill;c.fill()}
      if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
    }
    function glow(x,y,r,a,b){
      const g=c.createRadialGradient(x,y,0,x,y,r)
      g.addColorStop(0,a);g.addColorStop(1,b)
      return g
    }
    function fillingBit(x,y,a,size){
      at(x,y,a,()=>{
        c.scale(size,size)
        c.beginPath()
        if(pumpkin)c.ellipse(0,0,8,5,0,0,turn)
        else c.roundRect(-7,-6,14,12,3)
        c.clip()
        if(ham)paint(c,'cut-ham',0,0,27,32)
        else if(pumpkin)paint(c,'cut-pumpkin',0,-2,23,29)
        else paint(c,'cut-apple',0,8,39,39)
      })
    }
    function dough(){
      sprite('board',360,223,654,376)
      for(let i=0;i<175;i++){
        const a=i*13.2,r=.75+(i%21)*.012
        oval(360+cos(a)*300*r,224+sin(a)*164*r,i%5+.65,i%3+.64,'#ffefc598',i)
      }
      const w=133+flat*141,h=101+flat*54,lift=36-flat*28
      at(360,222,0,()=>{
        oval(3,6,w+6,h+8,'#542d1660')
        oval(0,0,w,h,grad(0,-h,0,h,'#f9d794','#ce904e','#b66f3c'),0,'#7c421e',2.8)
        const doughTone=pumpkin?['#ffdb7f','#ffbb4e','#ffa630','#d4752b']:['#fff5cc','#ffe3a2','#f7cd84','#da9954']
        oval(0,-lift,w,h,grad(-60,-150,80,141,...doughTone),0,'#af6c36',2.4)
        oval(0,-lift,w-5,h-5,glow(-60,-58,230,'#fff4c9a8','#fff4c910'),0,'#fff8db8c',3)
        c.save()
        c.beginPath();c.ellipse(0,-lift,w-3,h-4,0,0,turn);c.clip()
        c.globalAlpha=.38
        paint(c,pumpkin?'cut-pumpkin':'cut-potato',0,-lift+(pumpkin?h*.6:0),w*3,h*6)
        c.restore()
        for(let i=0;i<226;i++){
          const a=i*2.39996+.65*sin(i*5.38),r=Math.sqrt((i+1)/236),x=r*(w-6)*cos(a),y=r*(h-5)*sin(a)-lift
          if(i%7===0)fillingBit(x,y,a,.7+.045*(i%8))
          else if(ham&&i%5===0)oval(x,y,2.2,1.2,'#577439',a)
          else oval(x,y,.7+i%4,.6+i%2,i%3?'#c07e352f':'#fff9dfb3',a)
        }
      })
    }
    function arrow(x,y,down=false){
      at(x,y+(down?1:-1)*3*sin(time*4),down?PI:0,()=>{
        const arrowPath='M-20 0L0 -16L20 0M-20 15L0 -1L20 15'
        shape(arrowPath,null,'#79441e9c',10)
        shape(arrowPath,null,'#fffbcc',6)
      })
    }
    function roller(){
      at(pin.x,pin.y,-.072,()=>{
        oval(3,22,179,33,'#5e321e48')
        box(-193,-12,386,24,12,grad(0,-12,0,12,'#8e4622','#eba859','#b1602e','#814120'),'#63331e',2.5)
        for(const side of [-1,1]){
          box(side*144-5,-14,10,28,4,'#714125','#65321e')
          box(side*144-3,-13,5,25,2,grad(0,-13,0,12,'#ffd584','#b97837','#804222'))
          box(side*166-14,-7,28,4,2,'#ffcb88')
        }
        box(-133,-33,266,66,12,grad(0,-33,0,33,'#a65926','#ffd894','#f5bc6a','#d48439','#8d421d'),'#703815b3',1.6)
        c.save()
        c.beginPath();c.roundRect(-133,-33,266,66,12);c.clip()
        c.globalAlpha=.54
        sprite('board',0,sin(pin.spin)*19,317,155)
        c.restore()
        for(let n=0;n<9;n++){
          const a=pin.spin+n*.7
          if(cos(a)<=0)continue
          const y=sin(a)*28
          at(0,y,0,()=>shape('M-111 0Q-62 -4 -19 0T107 0',null,n%2?'#85411958':'#fffbd859',1.7))
        }
        for(const x of [-122,-116,116,122])box(x-1,-31,2,62,1,'#8b4f2b86')
        box(-106,-23,163,5,3,'#fff3c38c')
      })
      if(!contact&&!rollerAction){arrow(360,126);arrow(360,319,true)}
    }

    // 模具和饼胚共用轮廓。
    const edge=new Path2D()
    if(ham)edge.roundRect(-46,-46,92,92,12)
    else for(let i=0;i<144;i++){
      const a=i*turn/144,r=pumpkin?46+5.5*cos(7*a):48.4+2.3*cos(12*a)
      if(!i)edge.moveTo(r,0)
      else edge.lineTo(r*cos(a),r*sin(a))
    }
    edge.closePath()
    function pastry(x,y,s,fill,line,width=1.6){
      at(x,y,0,()=>{
        c.scale(s,s*.83)
        if(fill){c.fillStyle=fill;c.fill(edge)}
        if(line){c.strokeStyle=line;c.lineWidth=width;c.stroke(edge)}
      })
    }
    function stampView(){
      for(const [n,s] of stamps.entries()){
        const depth=n===stamps.length-1?bounce*10:0
        pastry(s.x,s.y,1.01,'#67391495','#ac692e',1.5)
        const base=pumpkin?grad(0,-47,20,43,'#ffdc69','#ffb941','#e68920'):grad(0,-47,20,43,'#fff6d6','#ffe3a6','#edb36f')
        pastry(s.x,s.y-3+depth,.94,base,'#ffeba8',2)
        pastry(s.x,s.y-3+depth,.76,null,'#d39651',2)
        for(let j=0;j<5;j++)fillingBit(s.x+21*cos(j*1.3),s.y+15*sin(j*1.3),j,.84)
      }
      const loc=punch||suggest()
      if(loc&&phase==='stamp'){
        const {x,y,valid}=loc
        if(!punch){
          c.save();c.globalAlpha=.65+.18*sin(time*4);c.setLineDash([6,5])
          pastry(x,y,1,'#ffffcc87','#8a451f',4);c.restore()
          at(x,y,0,()=>shape('M-10 0H10M0 -10V10',null,'#9f612b',4))
        }else{
          pastry(x,y,1,'#fff8cf40',valid?'#316a4e':'#bb361b',5)
          for(const off of [-4,-9,-14])pastry(x,y+off,1,'#a5936d48','#716049',6)
          pastry(x,y-17,1,null,grad(-50,-40,50,35,'#ffe3a4','#8e6243','#ffdf93','#916444','#ffdf99'),7)
          pastry(x,y-19,1,null,'#fff1b9',2.2)
        }
      }
    }

    // 面皮和烤好的酥饼共用压模轮廓，表面纹理从对应的成品原画取样。
    function biscuit(x,y,scale,brown,angle){
      at(x,y,angle,()=>{
        const rise=clamp(brown*1.65),tan=clamp((brown-.23)*1.66),burn=clamp((brown-.83)*5.88)
        c.scale(scale*(.89+.11*rise),scale*(.84+.16*rise))
        if(ham)box(-46,-28,92,81,12,'#58280f59')
        else oval(0,11,51,39,'#58280f59')
        pastry(0,8,1,grad(-30,-12,55,25,'#e19540','#b15b1d','#954012'),'#76311a')
        if(ham)for(let j=0;j<4;j++)pastry(0,7-j*3,1,null,j%2?'#ad521f':'#ffd778',2)
        c.translate(0,-7*rise)
        pastry(0,2,1,grad(0,-40,0,40,'#eab06a','#f1b75e','#bb651d'),'#914822')
        pastry(0,0,.98,pumpkin?glow(-12,0,45,'#ffdf68','#f9a020'):grad(-26,-44,15,39,'#fff8d2','#ffe6a9','#f5ce7c'),'#ffe6aa')
        c.save()
        c.scale(.98,.81)
        c.clip(edge)
        c.globalAlpha=.46+tan*.54
        if(pumpkin)paint(c,recipeId,-5,104,374,374)
        else if(ham){
          c.rotate(-.42)
          paint(c,recipeId,-34,56,318,318)
        }else paint(c,recipeId,-12,59,298,298)
        c.restore()
        if(burn>0){c.globalAlpha=burn*.9;pastry(0,1,1,'#41200c')}
      })
    }
    function tray(p,h){
      at(360-55*p,321-90*p,0,()=>{
        c.scale(1.09-.29*p,1-.22*p)
        box(-222,-57,444,122,18,'#392926','#493326',3)
        box(-222,-67,444,122,18,grad(-120,-60,0,65,'#d1c0ac','#896e5a','#584a40','#ccc1ac'),'#43312b',3)
        box(-210,-58,420,105,14,'#59514a','#382a24',3)
        box(-198,-53,396,95,10,grad(0,-54,0,47,'#efc88e','#ffeac1','#d19962'),'#a97a48')
        for(let i=-1;i<=1;i++)biscuit(126*i,-7,1.12,h,i*.16)
        box(-59,46,118,19,8,grad(0,46,0,66,'#ffe7aa','#cb8746','#94562c'),'#523221',2)
      })
    }
    function oven(previewOnly=false){
      const baking=phase==='oven'&&!previewOnly,p=previewOnly?1:slide
      const lit=baking||previewOnly
      paint(c,'oven',361,213,664,548)
      if(lit){
        box(132,117,362,185,25,grad(0,117,0,302,'#f977296b','#ff842310','#ffa02f65'))
        for(let i=0;i<2;i++){
          const y=144+i*136
          box(153,y-18,319,38,15,grad(0,y-18,0,y+20,'#fb571600','#ff69119a','#fb571600'))
          box(160,y-1,305,3,1.5,'#ffdb87')
        }
      }
      if(p===1&&!previewOnly)tray(1,heat)
      if(baking&&heat>=dark)for(let i=0;i<6;i++){
        const u=(time*1.1+i*.17)%1
        at(160+57*i,197-51*u,0,()=>{
          c.globalAlpha=1-u
          shape('M0 0Q19 -10 0 -26T6 -47',null,'#b4a59180',7)
        })
      }
      for(const y of [152,233]){
        at(568,y,y===152?(lit?1.24:-1.8):heat*4.2-2,()=>box(-2,-21,4,13,2,'#ffefbd'))
      }
      oval(568,293,10,10,lit?'#f58736':'#965439',0,'#fee3b5',2)
      oval(566,291,4,3,'#ffdb92')
      if(p<1){
        tray(p,heat)
        if(!contact&&(phase==='tray'||phase==='cool'&&heat<golden))arrow(360,210)
        if(phase==='cool'&&heat>=golden)for(let i=0;i<4;i++){
          const u=(time*.87+i*.23)%1
          at(141+117*i,247-u*69,0,()=>{
            c.globalAlpha=.66*(1-u);shape('M0 0Q19 -10 0 -26T6 -47',null,'#fff8df',6)
          })
        }
      }else if(baking&&heat>=golden)arrow(318,289,true)
    }
    function preview(){oven(true)}
    function draw(){
      c.save();c.lineCap='round';c.lineJoin='round'
      if(phase==='roll'||phase==='stamp'||phase==='tray'&&bounce>0){
        dough()
        if(phase==='roll')roller()
        else stampView()
      }else oven()
      c.restore()
    }
    return {draw,preview,down,move,up,cancel,press,tick,status}
  }
  return bakeGame
}
