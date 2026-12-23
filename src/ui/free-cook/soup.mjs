import {paint} from './paint.mjs'

export function soup(scene){
  const {c,at,shape,oval,grad,find,beep,sprite,smallGarnish}=scene
  // 汤锅和蒸蛋使用同一批虾仁与葱花绘制函数。
  function prawnArt(x,y,scale,angle,hot=1){
    at(x,y,angle,()=>{
      c.scale(scale,scale)
      // 裁出蒸蛋碗里的单只虾仁，虾身随受热从灰粉转橙。
      const curl=new Path2D('M-28 -6C-10 -35 33 -27 29 6Q28 26 8 25Q-6 24 -6 10Q-6 4 3 1Q-7 -3 -13 6Q-17 11 -29 5Z')
      c.save();c.translate(0,2);c.fillStyle='#7e422bcc';c.fill(curl);c.restore()
      c.clip(curl)
      paint(c,'steam',-5,34,209,209)
      c.globalAlpha*=Math.max(0,.43-hot)
      c.fillStyle='#897979'
      c.fill(curl)
    })
  }
  function scallion(x,y,n=16,w=120,h=78){
    for(let i=0;i<n;i++)at(x+w*Math.sin(2.4*i+5)*Math.sqrt((i+.7)/n),y+h*Math.cos(2.4*i+5)*Math.sqrt((i+.7)/n),i,()=>{
      oval(1,1,5.6,3.8,'#527332')
      oval(0,0,5.3,3.5,i%3?'#779447':'#91a650');oval(0,0,3.3,1.7,'#cfda86')
    })
  }
  function vapor(x,y,strength=1){
    for(let i=0;i<8;i++){
      const u=(scene.time*.48+i/8)%1
      at(x+143*Math.sin(i*25.7)-9*Math.cos(u*6),y-u*94+13*Math.sin(i*91),.03,()=>{
        c.globalAlpha=.33*strength*(1-u)
        const mist=c.createRadialGradient(0,0,0,0,0,26)
        mist.addColorStop(0,'#fff9e5')
        mist.addColorStop(1,'#fff9e500')
        c.scale(.74+u,1.9+u)
        c.fillStyle=mist;c.fillRect(-26,-26,52,52)
      })
    }
  }
  // 汤和蒸菜共用切面贴图，位移取决于搅拌或沸腾程度。
  function chickenPieces(progress,wet=1,broth=false){
    const soy=find('soy'),chili=find('chili'),carrot=find('carrot')
    const mushroom=find('mushroom')?.cut||'whole'
    const chicken=find('chicken')?.cut||'chunk'
    const cooked=progress>.5,jiggle=broth?Math.min(1,progress*3):0
    function piece(x,y,a,i,draw){
      const spin=(1-wet)*(3.3+Math.cos(i)*.7)
      const shift=spin*.22+(broth?0:1.45)
      at(x*Math.cos(shift)-y*Math.sin(shift)+(jiggle?jiggle*Math.sin(scene.time*2+i)*4:0),
         y*Math.cos(shift)+x*Math.sin(shift)*.62+(jiggle?jiggle*Math.cos(scene.time*1.7+i)*4:0),
         a+spin,()=>{
           if(!broth)c.scale(1.13,1.02)
           draw()
         })
    }
    const size=chicken==='dice'?.68:chicken==='strip'?.75:1
    const count=size<1?16:10
    for(let j=0;j<count;j++){
      const a=j*2.4,r=Math.sqrt((j+.35)/count)
      piece(Math.cos(a)*116*r,Math.sin(a)*79*r,a*.4,j,()=>{
        c.scale(size*(chicken==='strip'?1.72:1),size*(chicken==='strip'?.44:chicken==='slice'?.73:1))
        oval(0,7,31,21,'#6f301754')
        c.clip(new Path2D('M-30 -5L-25 -16Q-21 -24 -10 -21L10 -24Q23 -25 29 -12L28 2L31 12Q24 21 14 23L-11 26L-27 19Z'))
        paint(c,'cut-chicken',12,2,130,135)
        c.save()
        c.globalAlpha*=Math.min(1,progress)
        paint(c,'steamedChicken',-7,-60,303,303)
        c.restore()
        if(soy)oval(3,-5,21,10,'#a44d183b',-.25)
        for(let i=0;i<7;i++)oval(Math.cos(i*5)*16,Math.sin(i*5)*9,1.6,1.1,'#9c562e61')
      })
    }
    const small=mushroom==='dice'||mushroom==='strip'
    for(let j=0;j<(small?9:4);j++){
      const a=j*2.4+.38, r=small?Math.sqrt((j+.4)/9):[.82,.85,.84,.31][j]
      piece(Math.cos(a)*126*r,Math.sin(a)*81*r,a*.85,j+9,()=>{
        if(small)c.scale(.62,mushroom==='strip'?.42:.6)
        oval(0,8,34,23,'#6929125c')
        if(mushroom==='slice'||small){
          c.clip(new Path2D('M-37 5Q-33 -20 -4 -21Q28 -23 34 4L11 5L11 24Q3 27 -10 24L-10 5Z'))
          paint(c,'cut-mushroom',0,9,98,90)
          return
        }
        paint(c,'cut-mushroom',0,0,82,78)
      })
    }
    if(carrot)for(let i=0;i<9;i++){
      const a=i*2.4+.9,r=.37+.61*(i%5)/4
      piece(129*Math.cos(a)*r,85*Math.sin(a)*r,a,i+6,()=>{
        if(carrot.cut==='strip')c.scale(1.7,.43)
        if(carrot.cut==='chunk')c.scale(1.45,1.4)
        c.beginPath()
        if(carrot.cut==='slice')c.ellipse(0,0,18,12,0,0,Math.PI*2)
        else c.roundRect(-11,-10,22,21,3)
        c.clip()
        paint(c,'cut-carrot',8,-2,66,78)
      })
    }
    if(chili)for(let i=0;i<11;i++){
      const a=i*2.4, r=Math.sqrt((i+.7)/11)
      piece(119*Math.cos(a)*r,83*Math.sin(a)*r,a,i,()=>{
        oval(1,2,10,6,'#90241b')
        oval(0,0,10,6,'#ff4521',0,'#b62a11',1)
        oval(0,0,5.7,3,'#87211c')
        oval(-2,1,2.7,1.6,'#ffdb8d')
      })
    }
    if(cooked)scallion(0,0,16,125,75)
  }
  function soupGame(recipeId='soup'){
    const tomato=recipeId==='tomatoSoup', chicken=recipeId==='chickenSoup'
    let phase='water',water=0,temp=0,heat=0,high=true,pouring=false,stream=0,swipe=null
    const foam=tomato?[]:[{x:236,y:181},{x:380,y:258},{x:277,y:282}]
    const petals=[], eggCount=36
    let eggDrip=0, eggTime=0, lastEgg=null
    const pouringZone=p=>p.x>495&&p.y<372
    const floating=f=>({x:f.x+13*Math.sin(scene.time*1.4+f.x),y:f.y+9*Math.cos(scene.time*1.5+f.y)})
    function drip(pt){
      if(phase!=='simmer'||high||petals.length>=eggCount)return
      const x=pt.x-295,y=pt.y-221
      if(Math.hypot(x/162,y/110)>1)return
      if(lastEgg&&Math.hypot(x-lastEgg.x,y-lastEgg.y)<11)return
      lastEgg={x,y}
      petals.push(lastEgg)
      eggDrip=.31
      if(petals.length===eggCount)beep('add')
    }
    function skim(pt){
      if(tomato){drip(pt);return}
      swipe=pt
      if(phase!=='simmer')return
      for(const f of foam){
        const q=floating(f)
        if(!f.done&&Math.hypot(pt.x-q.x,pt.y-q.y)<52){f.done=true;beep('add')}
      }
    }
    function pour(amount){
      if(water>=.82)return
      water=Math.min(.82,water+amount);stream=.33
    }
    function press(key){
      if(key==='ladle'&&(phase==='water'||phase==='simmer'))pour(.31)
      if(key==='ignite'&&water>=.60&&phase==='water'){phase='boil';pouring=false;beep('swish')}
      if(key==='heat'&&phase==='simmer')high=!high
      if(key==='pourEgg'&&tomato&&phase==='simmer'&&!high){
        for(let i=0;i<12;i++){
          const a=petals.length*2.4,r=Math.sqrt((petals.length+.5)/eggCount)
          drip({x:295+147*r*Math.cos(a),y:221+101*r*Math.sin(a)})
        }
        beep('swish')
      }
      if(key==='skim'){
        const f=foam.find(f=>!f.done)
        if(f){skim(floating(f));swipe=null}
      }
    }
    function down(pt){
      if((phase==='water'||phase==='simmer'&&water<.29)&&pouringZone(pt)){pouring=true;pour(.1)}
      else if(phase==='simmer')skim(pt)
    }
    function move(pt,prev){
      if(phase!=='simmer'||pouring)return
      const dist=Math.ceil(Math.hypot(pt.x-prev.x,pt.y-prev.y)/(tomato?6:16))
      for(let i=1;i<=dist;i++)skim({x:prev.x+(pt.x-prev.x)*i/dist,y:prev.y+(pt.y-prev.y)*i/dist})
    }
    function cancel(){pouring=false;swipe=null;lastEgg=null}
    function tick(dt){
      stream=Math.max(0,stream-dt)
      eggDrip=Math.max(0,eggDrip-dt)
      if((phase==='water'||phase==='simmer')&&pouring)pour(dt*.43)
      if(phase==='boil'){
        temp=Math.min(1,temp+dt*.27)
        if(temp>=1){phase='simmer';beep('add')}
      }else if(phase==='simmer'){
        water=Math.max(0,water-dt*(high?.067:.013))
        heat=Math.min(.78,heat+dt*(high?.03:chicken?.082:.126))
        if(tomato&&petals.length===eggCount&&!high)eggTime+=dt
        if(water===0)phase='dry'
        else if(heat>=.60&&!high&&(tomato?eggTime>=1.6:foam.every(f=>f.done))){phase='done';beep('add')}
      }
    }
    function status(){
      const left=foam.filter(f=>!f.done).length, done=phase==='done'
      let label='加水',hint=water>=.6?'水够了，可以点火':'按住右边的水壶往锅里加水'
      let tips='按住水壶，或分次舀水。水量进入绿色区就能开火。',buttons=[['ladle','舀一勺',water>=.82],['ignite','点火',water<.6]]
      if(phase==='boil'){
        label='大火煮开';hint=tomato?'等番茄汤煮开，再转小火淋蛋液':'汤快开了，留意锅里冒出的浮沫'
        tips=tomato?'等汤煮开转小火，在锅里划圈，让蛋液沿着你划过的地方落下。':'先把汤煮开。水滚了就转小火，留出时间撇沫。';buttons=[]
      }else if(phase==='simmer'){
        label=high?'沸腾':'小火慢煮'
        hint=high?'汤沸了，转小火留住汤汁':left?'划过白色浮沫，撇净剩下的'+left+'处':chicken?'小火慢炖，等鸡肉熟透':'小火煮透萝卜，等汤味融在一起'
        if(water<.19)hint='汤快干了，快补点水！'
        tips='汤滚后点转小火。用指尖或鼠标划过浮沫就能撇掉。大火留得太久，汤会烧干。'
        buttons=[['heat',high?'转小火':'转大火'],water<.29?['ladle','补水']:['skim','撇一勺',!left]]
        if(tomato){
          const full=petals.length>=eggCount
          label=high?'汤沸了':full?'煮蛋花':'淋蛋液'
          if(water>=.19)hint=high?'汤沸了，转小火':full?'蛋液淋完了，等蛋花浮起来':'在锅里划圈，边划边淋蛋液'
          tips='转小火后在汤面划圈，或点「淋蛋液」分次倒入。蛋液会沿着轨迹展开，等蛋花凝固就好了。'
          if(water>=.29)buttons[1]=['pourEgg','淋蛋液',high||full]
        }
      }else if(done){label='汤好了';hint=tomato?'金黄的蛋花浮起来了':chicken?'浮沫撇净，鸡汤炖好了':'浮沫撇净，萝卜煮透了';tips='已经熄火，可以上菜了。';buttons=[]}
      const meters=[['水量',water]]
      if(phase!=='water')meters.push(phase==='boil'?['升温',temp,'progress']:tomato&&petals.length<eggCount?['淋蛋液',petals.length/eggCount,'progress']:['熟度',heat])
      return {label,hint,tips,meters,buttons,ready:done,burnt:phase==='dry',reason:'汤汁烧干了。汤开后及时转小火，水少了记得补水。',warn:phase==='simmer'&&(high||water<.19)}
    }
    function tomatoEgg(){
      const kind=find('tomato')?.cut||'chunk'
      const count=kind==='strip'?18:kind==='dice'?22:kind==='slice'?5:7
      for(let i=0;i<count;i++){
        const a=i*2.4-.4,r=Math.sqrt((i+.8)/count),x=temp*4*Math.cos(scene.time*2+i)
        at(121*r*Math.cos(a)+x,78*r*Math.sin(a)+x,a-.32,()=>{
          if(kind==='slice')return paint(c,'half',0,0,81,74)
          if(kind==='strip')c.scale(1.9,.48)
          if(kind==='dice'||kind==='strip'){
            c.clip(new Path2D('M-11 -11L12 -10 11 12 -13 10Z'))
            paint(c,'half',-4,1,46,47)
          }else{
            c.clip(new Path2D('M-40 -10Q-6 -29 39 -7C39 16 12 35 -8 30Q-39 24 -40 -10Z'))
            paint(c,'half',0,-10,95,105)
          }
        })
      }
      for(let i=0;i<petals.length;i++){
        const a=i*2.4,r=Math.sqrt((i+.6)/eggCount)
        const x=147*r*Math.cos(a),y=95*r*Math.sin(a)
        const p=petals[i],v=Math.min(.46,(petals.length-i)*.013+eggTime*.19)
        const px=p.x+(x-p.x)*v+3*Math.sin(scene.time*1.3+i)
        const py=p.y+(y-p.y)*v+3*Math.cos(scene.time*1.09+i)
        at(px,py,a*.83,()=>{
          c.scale(.68+.35*Math.abs(Math.sin(a)),.73)
          shape('M-24 1Q-16 -14 -8 -9Q1 -16 7 -8Q13 -10 24 -4Q15 0 12 7Q1 15 -11 7Q-16 4 -24 1Z',
            grad(-3,-10,6,11,'#ffffdb','#ffe985','#ffcd43'),'#e99a23',1.2)
          shape('M-15 -1Q-9 -6 -4 -1T13 -3',null,'#fff7bf',2.6)
        })
      }
      if(find('pea'))for(let i=0;i<11;i++){
        const a=i*2.4
        oval(117*Math.cos(a),75*Math.sin(a),7,7,'#9dc443',0,'#4d862d',2)
        oval(117*Math.cos(a)-2,75*Math.sin(a)-3,2,1.4,'#e7ffaa')
      }
      if(eggTime>.5)scallion(0,0,14,126,79)
    }
    function ingredients(){
      if(tomato)return tomatoEgg()
      if(chicken)return chickenPieces(heat,1,true)
      const kind=find('radish')?.cut||'chunk'
      const n=kind==='strip'?28:kind==='dice'?18:8
      for(let i=0;i<n;i++){
        const a=i*2.4,r=Math.sqrt((i+.5)/n)
        const offset=temp*Math.sin(scene.time*2+i)*4
        at(129*r*Math.cos(a)+offset,84*r*Math.sin(a)+offset,a*.6,()=>{
          if(kind==='strip')c.scale(1.76,.21)
          if(kind==='dice')c.scale(.53,.55)
          c.beginPath()
          if(kind==='slice')c.ellipse(0,0,32,23,0,0,Math.PI*2)
          else c.roundRect(-27,-21,54,44,5)
          c.clip()
          paint(c,'cut-radish',12,-3,118,138)
        })
      }
      for(const a of [.4,2.5,4.65])prawnArt(Math.cos(a)*89,Math.sin(a)*61,1.04,a,heat)
      if(find('pea'))for(let i=0;i<10;i++)oval(Math.cos(i*7)*109,Math.sin(i*7)*76,7,7,'#82b043',0,'#4b8033',1.6)
      if(heat>.4)scallion(0,0,21,130,88)
    }
    function stock(){
      if(tomato)return grad(0,-122,45,119,'#cb3c19','#ff9050','#ee5622')
      if(chicken)return grad(0,-115,37,123,'#9b4c19','#f6b64d','#b05822')
      return grad(0,-116,47,107,'#b77332','#fbd079','#ce8538')
    }
    function eggBowl(){
      const p=petals[petals.length-1], pouring=p&&eggDrip>0
      const x=pouring?295+p.x+75:584,y=pouring?221+p.y-59:209
      if(pouring){
        shape('M'+(x-48)+' '+(y+6)+'q-31 9 -27 53',null,'#fff5a5',10)
        shape('M'+(x-48)+' '+(y+6)+'q-31 9 -27 53',null,'#ffc028',6)
      }
      at(x,y,pouring?-.51:0,()=>{
        paint(c,'bowl',0,0,156,134)
        if(petals.length<eggCount){
          const v=1-petals.length/eggCount
          oval(0,12*(1-v),53*Math.sqrt(v),39*Math.sqrt(v),grad(-33,-29,6,33,'#ffef8a','#ffbf24','#e79510'),0,'#c47713',2)
          if(v>.6)shape('M-30 -17Q-15 -32 14 -27',null,'#fffac6',4)
        }
      })
    }
    function kettle(){
      const tilt=stream>0?-.46:0
      at(588,210,tilt,()=>{
        c.shadowColor='#572b1669';c.shadowOffsetY=10;c.shadowBlur=9
        shape('M49 -45C147 -78 135 80 54 47',null,grad(61,-46,117,63,'#5a4b39','#cba167','#423a2e'),15)
        shape('M-60 -29Q-93 -28 -119 -77L-146 -68Q-126 13 -56 14Z',grad(-132,-75,-80,0,'#f2e9c4','#86aeae','#45676b'),'#485753b5',2)
        oval(0,8,74,80,grad(-59,-52,45,80,'#fdf5dc','#a6c3b9','#598486','#365555'),0,'#4b55558c',2)
        c.shadowColor='transparent'
        paint(c,'bowl',-6,-10,147,151)
        oval(-7,-11,45,46,grad(-45,-56,22,54,'#f0f1d284','#79a4a5b0','#508081bc'))
        oval(-8,-15,17,17,'#385250',0,'#ead9ab',3)
        oval(-14,-22,6,5,'#b3c3a8')
      })
      if(stream>0)shape('M432 203Q389 183 339 255',null,'#b3eefbce',12)
    }
    function draw(){
      const fire=phase==='boil'||phase==='simmer'
      at(295,221,0,()=>{
        if(fire)for(let i=0;i<17;i++)at(163*Math.cos(i*.196),96*Math.sin(i*.196)+116,0,()=>{
          const flicker=Math.cos(scene.time*11+i*4)
          const glow=c.createRadialGradient(0,0,1,0,0,26)
          glow.addColorStop(0,high?'#ffdb88':'#befafe')
          glow.addColorStop(.54,high?'#ff9e39':'#4fbdcc')
          glow.addColorStop(1,high?'#ef6b1d00':'#2c82bc00')
          c.scale(1,(high?1.2:.7)+flicker*.24)
          c.fillStyle=glow;c.fillRect(-26,-26,52,52)
        })
        paint(c,'pot',6,25,681,522)
        c.beginPath();c.ellipse(0,-3,166,105,0,0,Math.PI*2);c.clip()
        if(!water)oval(0,0,170,117,'#a07a5864')
        if(water>0){
          const w=Math.min(1,water/.78)
          c.save()
          c.globalAlpha=.55+.28*w
          oval(0,8,128+44*w,77+34*w,stock(),0,'#ffdfa989',2)
          c.restore()
        }
        ingredients()
        const greens=find('greens')
        if(greens)for(let i=0;i<8;i++){
          const a=i*2.4,r=112+temp*Math.sin(scene.time*2+i)*5
          at(r*Math.cos(a),r*.62*Math.sin(a),a,()=>smallGarnish('greens',greens.cut))
        }
        if(water>0){
          oval(0,0,167,124,'#ffc65726')
          for(let j=0;j<58;j++){
            const a=j*2.4,r=Math.sqrt(j/58),u=fire?(scene.time*(high?1.4:.64)+j*.62)%1:.45
            oval(173*r*Math.cos(a),120*r*Math.sin(a)-u*8,1+u*temp*6,1+u*temp*4,'#ffdf7b44',0,'#fffcd5b8',1.65)
          }
        }
      })
      if(phase==='simmer')for(const f of foam){
        if(f.done)continue
        const q=floating(f)
        for(let j=0;j<32;j++){
          let angle=j*1.87,scale=Math.sqrt(j/32)
          oval(q.x+Math.cos(angle)*32*scale,q.y+Math.sin(angle)*22*scale,9+j%5,8+j%4,'#fffdf0',0,'#dfb376',1.4)
        }
      }
      if(temp>.4)vapor(273,129,temp*.86)
      if(phase==='water'||phase==='simmer'&&(water<.29||pouring))kettle()
      else if(tomato)eggBowl()
      else{
        at(swipe?swipe.x:578,swipe?swipe.y:265,swipe?-.68:-1.31,()=>{
          c.save()
          c.beginPath();c.rect(43,-10,142,20);c.clip()
          sprite('spoon',56,0,253,72)
          c.restore()
          oval(0,0,53,48,'#cee4dc45',0,'#65594a',4)
          for(let j=-4;j<=4;j++){
            const r=Math.sqrt(46*46-j*j*100)
            shape('M'+(-r)+' '+j*10+'h'+(r*2),null,'#978461',1.5)
            shape('M'+j*10+' '+(-r)+'v'+(2*r),null,'#ffefc2',1.5)
          }
          oval(0,0,49,45,'transparent',0,'#f9edce',3)
        })
      }
    }
    return {draw,status,tick,press,down,move,cancel,up:cancel}
  }
  return {soupGame,prawnArt,scallion,vapor,chickenPieces}
}
