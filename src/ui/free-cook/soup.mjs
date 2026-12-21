export function soup(scene){
  const {c,at,shape,oval,grad,find,beep}=scene
  // 汤锅和蒸蛋使用同一批虾仁与葱花绘制函数。
  function prawnArt(x,y,scale,angle,hot=1){
    at(x,y,angle,()=>{
      c.scale(scale,scale)
      const cooked=hot>.35, rim=cooked?'#c05d30':'#9b7963',a=cooked?'#f2733a':'#cfada0'
      shape('M-8 18Q-26 8 -41 16L-32 24 -35 37Q-12 33 -8 18Z',a,rim,2)
      for(let i=0;i<8;i++){
        const q=2.92+i*.56,r=20.5-i*.62
        at(Math.cos(q)*r,Math.sin(q)*r,q,()=>{
          oval(0,2,14-i*.92,9,rim)
          oval(0,0,14-i*.92,9,grad(0,-9,0,10,'#fff5de',cooked?'#ffbf87':'#e3c7bd',a))
          oval(-2,-3,9-i*.55,2.4,'#fff7dcaf')
        })
      }
      oval(-17,1,9,10,a)
      oval(-21,-3,5,2.6,'#fff0cd')
    })
  }
  function scallion(x,y,n=16,w=120,h=78){
    for(let i=0;i<n;i++)at(x+w*Math.sin(7.83*i+5)*Math.sqrt((i+.7)/n),y+h*Math.cos(7.83*i+5)*Math.sqrt((i+.7)/n),i,()=>{
      oval(1,1.5,6,3.8,'#397333')
      oval(0,0,6,3.6,'#84ac3f',0,'#4d7626',1.3);oval(0,0,3.9,1.9,'#ebeca6')
    })
  }
  function vapor(x,y,strength=1){
    for(let i=0;i<8;i++){
      const u=(scene.time*.48+i/8)%1
      at(x+143*Math.sin(i*25.7)-9*Math.cos(u*6),y-u*94+13*Math.sin(i*91),.03,()=>{
        c.globalAlpha=.45*strength*(1-u)
        shape('M0 10Q-12 -2 -4 -10T-4 -34',null,'#fff9dd',9+u*8)
      })
    }
  }
  // 汤和蒸菜里的香菇、鸡块。固定成品图不依赖备菜盘。
  function chickenPieces(fixed, progress, wet=1, broth=false){
    const soy=!fixed&&find('soy'), chili=!fixed&&find('chili'), carrot=!fixed&&find('carrot')
    const mushroom=fixed?'whole':find('mushroom')?.cut||'whole'
    const chicken=fixed?'chunk':find('chicken')?.cut||'chunk'
    const cooked=progress>.5, jiggle=broth&&!fixed?Math.min(1,progress*3):0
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
        const edge=cooked?'#a15824':'#b86243'
        shape('M-30 -5L-25 -16Q-21 -24 -10 -21L10 -24Q23 -25 29 -12L28 2L31 12Q24 21 14 23L-11 26L-27 19Z',
          grad(0,-25,0,25,'#fef2cc',cooked?'#e9b15f':'#f4ac89',soy?'#a45122':edge),edge,2)
        shape('M-26 -7Q-26 -18 -9 -19Q16 -27 25 -12L26 2Q24 9 10 10L-17 13Z',
          grad(-8,-18,8,13,'#fff5cd',cooked?'#ffe4a4':'#ffc6ad',cooked?'#eeb863':'#e88974'))
        shape('M-21 -6Q-18 -15 -5 -14M-8 17L-5 23M3 15L5 20M17 13L19 17',null,'#fff4d4',2.5)
        shape('M-15 11Q-7 -4 9 -12M-9 12Q-2 2 20 -8M-1 11Q6 4 19 2',null,'#c373324f',1.35)
        if(chicken==='chunk'&&j%3===0){
          oval(-9,-4,10,9,cooked?'#cd8a40':'#d5937a')
          oval(-9,-5,8,7,'#fff2ce')
          oval(-9,-5,4,3,'#ae5634')
        }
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
          shape('M-37 5Q-33 -20 -4 -21Q28 -23 34 4L11 5L11 24Q3 27 -10 24L-10 5Z','#fde9ab','#81451d',2.2)
          shape('M-37 5Q-33 -20 -4 -21Q28 -23 34 4Q-4 -28 -37 5Z','#77331e')
          for(let i=-2;i<=2;i++)shape('M'+i*11+' -4L'+i*5+' 4',null,'#be823d',1.6)
          return
        }
        oval(0,4,33,26,'#f5d591',0,'#6f3a1e',2)
        oval(0,-2,33,25,grad(2,-28,-8,19,'#dc9860','#97522c','#632e18','#481c15'),0,'#5e2b13',2.4)
        for(let k=0;k<3;k++)at(0,-4,k*Math.PI/3,()=>{
          shape('M-24 0Q-8 -5 0 -4L24 0Q7 3 0 4Z','#f4ce86')
          shape('M-19 0H19',null,'#fff0bf',1.4)
        })
        shape('M-25 -12Q-17 -21 -9 -21',null,'#ffdfa58c',3)
      })
    }
    if(carrot)for(let i=0;i<9;i++){
      const a=i*2.4+.9,r=.37+.61*(i%5)/4
      piece(129*Math.cos(a)*r,85*Math.sin(a)*r,a,i+6,()=>{
        if(carrot.cut==='slice'){
          oval(0,0,18,12,'#fc8124',0,'#bc5313',2);oval(0,-1,10,7,'#ffac36')
        }else{
          if(carrot.cut==='strip')c.scale(1.7,.43)
          if(carrot.cut==='chunk')c.scale(1.45,1.4)
          shape('M-11 -9L10 -11L12 9L-8 11Z','#f78016','#be4e10',1.6)
          shape('M-10 -8L9 -10L5 -5L-8 -3Z','#ffcf60')
        }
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
    if(fixed||cooked)scallion(0,0,16,125,75)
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
    function tomatoEgg(fixed){
      const kind=fixed?'chunk':find('tomato')?.cut||'chunk'
      const count=kind==='strip'?18:kind==='dice'?22:kind==='slice'?5:7
      for(let i=0;i<count;i++){
        const a=i*2.4-.4,r=Math.sqrt((i+.8)/count),x=fixed?0:temp*4*Math.cos(scene.time*2+i)
        at(121*r*Math.cos(a)+x,78*r*Math.sin(a)+x,a-.32,()=>{
          const skin=grad(-12,-24,11,25,'#ff9256','#ed3b1a','#af2712')
          if(kind==='slice'){
            oval(0,0,35,29,skin,0,'#a82917',2.7)
            oval(0,-2,30,24,'#ff8751')
            for(let j=0;j<4;j++)at(0,-2,j*1.57,()=>{
              oval(15,0,7,10,'#dd431c')
              for(let k=-1;k<2;k++)oval(15,k*5,2.4,1.3,'#ffdc76',k*.4)
            })
            return
          }
          if(kind==='dice'||kind==='strip'){
            if(kind==='strip')c.scale(1.9,.48)
            shape('M-11 -11L12 -10 11 12 -13 10Z',skin,'#ae250e',1.7)
            shape('M-9 -8L9 -8 6 -2 -8 3Z','#ffa669')
            return
          }
          shape('M-40 -9Q-1 48 39 -6C41 18 12 35 -8 30Q-39 24 -40 -9Z',skin,'#b62610',2)
          shape('M-40 -10Q-6 -29 39 -7Q11 43 -25 17Q-36 10 -40 -10Z','#fa5b24','#b52a0f',2)
          shape('M-35 -8Q-5 -22 32 -6Q5 -6 -9 12Q-12 -4 -35 -8Z','#ffbc67')
          for(let j=0;j<5;j++){
            const u=j*10-23
            oval(u,2+Math.cos(j*.9-2)*6,4,2,'#ffdc80',j*.2)
          }
          shape('M-29 -10Q-18 -16 -3 -15',null,'#ffe0a6',2.3)
        })
      }
      for(let i=0;i<(fixed?eggCount:petals.length);i++){
        const a=i*2.4,r=Math.sqrt((i+.6)/eggCount)
        const x=147*r*Math.cos(a),y=95*r*Math.sin(a)
        let px=x,py=y
        if(!fixed){
          const p=petals[i],v=Math.min(.46,(petals.length-i)*.013+eggTime*.19)
          px=p.x+(x-p.x)*v+3*Math.sin(scene.time*1.3+i)
          py=p.y+(y-p.y)*v+3*Math.cos(scene.time*1.09+i)
        }
        at(px,py,a*.83,()=>{
          c.scale(.68+.35*Math.abs(Math.sin(a)),.73)
          shape('M-24 1Q-16 -14 -8 -9Q1 -16 7 -8Q13 -10 24 -4Q15 0 12 7Q1 15 -11 7Q-16 4 -24 1Z',
            grad(-3,-10,6,11,'#ffffdb','#ffe985','#ffcd43'),'#e99a23',1.2)
          shape('M-15 -1Q-9 -6 -4 -1T13 -3',null,'#fff7bf',2.6)
        })
      }
      if(!fixed&&find('pea'))for(let i=0;i<11;i++){
        const a=i*2.4
        oval(117*Math.cos(a),75*Math.sin(a),7,7,'#9dc443',0,'#4d862d',2)
        oval(117*Math.cos(a)-2,75*Math.sin(a)-3,2,1.4,'#e7ffaa')
      }
      if(fixed||eggTime>.5)scallion(0,0,14,126,79)
    }
    function ingredients(fixed){
      if(tomato)return tomatoEgg(fixed)
      if(chicken)return chickenPieces(fixed,fixed?1:heat,1,true)
      const kind=fixed?'chunk':find('radish')?.cut||'chunk',hot=fixed?1:heat
      const n=kind==='strip'?28:kind==='dice'?18:8
      for(let i=0;i<n;i++){
        const a=i*2.4,r=Math.sqrt((i+.5)/n)
        const offset=fixed?0:temp*Math.sin(scene.time*2+i)*4
        at(129*r*Math.cos(a)+offset,84*r*Math.sin(a)+offset,a*.6,()=>{
          const face=grad(0,-25,8,16,'#ffffff','#fffee1','#e7d5a0')
          if(kind==='slice')oval(0,0,32,23,face,0,'#c8af6e',2)
          else{
            if(kind==='strip')c.scale(1.76,.21)
            if(kind==='dice')c.scale(.53,.55)
            shape('M-26 -18L20 -24 30 11 22 24 -22 25 -29 -7Z','#bd985b','#ae8647',1.6)
            shape('M-26 -18L20 -24 30 11 -17 16Z',face)
            shape('M-26 -18L-17 16 -22 25 -29 -7Z','#d6d29a')
            shape('M-20 -15L13 -19',null,'#ffffff',3.5)
          }
        })
      }
      for(const a of [.4,2.5,4.65])prawnArt(Math.cos(a)*89,Math.sin(a)*61,1.04,a,hot)
      if(!fixed&&find('pea'))for(let i=0;i<10;i++)oval(Math.cos(i*7)*109,Math.sin(i*7)*76,7,7,'#82b043',0,'#4b8033',1.6)
      if(fixed||heat>.4)scallion(0,0,21,130,88)
    }
    function dish(){
      c.save();c.scale(.86,.86)
      oval(0,0,171,131,stock(true),0,'#a66b35',3)
      ingredients(true)
      for(let j=0;j<46;j++)oval(145*Math.cos(j*3.82),108*Math.sin(j*3.82),2+j%4,1+j%3,'#fff3ad86')
      c.restore()
    }
    function stock(fixed){
      if(tomato)return grad(0,-122,45,119,'#cb3c19','#ff9050','#ee5622')
      if(chicken)return grad(0,-115,37,123,'#9b4c19','#f6b64d','#b05822')
      return fixed?grad(0,-135,0,133,'#c87c31','#f7c36a','#b86a26'):grad(0,-116,47,107,'#b77332','#fbd079','#ce8538')
    }
    function eggBowl(){
      const p=petals[petals.length-1], pouring=p&&eggDrip>0
      const x=pouring?295+p.x+75:584,y=pouring?221+p.y-59:209
      if(pouring){
        shape('M'+(x-48)+' '+(y+6)+'q-31 9 -27 53',null,'#fff5a5',10)
        shape('M'+(x-48)+' '+(y+6)+'q-31 9 -27 53',null,'#ffc028',6)
      }
      at(x,y,pouring?-.51:0,()=>{
        oval(0,11,70,57,'#60311361')
        oval(0,5,69,57,'#989f8f',0,'#414b48',2)
        oval(0,0,69,56,'#fff7dd',0,'#334d4c',2)
        oval(0,0,60,47,'#e2d7b7',0,'#368881',3)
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
        shape('M49 -45C147 -78 135 80 54 47',null,'#344d53',17)
        shape('M-60 -29Q-93 -28 -119 -77L-146 -68Q-126 13 -56 14Z',grad(-132,-75,-80,0,'#f2e9c4','#86aeae','#45676b'),'#354f50',4)
        oval(0,8,74,80,grad(-59,-52,45,80,'#fdf5dc','#a6c3b9','#598486','#365555'),0,'#314848',4)
        c.shadowColor='transparent'
        oval(-7,-11,60,63,'#779e99',0,'#dce5cc',5)
        oval(-7,-11,49,52,grad(-45,-56,22,54,'#f0f1d2','#79a4a5','#508081'),0,'#4b7071',2)
        oval(-8,-15,17,17,'#385250',0,'#ead9ab',3)
        oval(-14,-22,6,5,'#b3c3a8')
      })
      if(stream>0)shape('M432 203Q389 183 339 255',null,'#b3eefbce',12)
    }
    function draw(){
      const fire=phase==='boil'||phase==='simmer'
      at(295,221,0,()=>{
        c.shadowColor='#281b13ac';c.shadowOffsetY=16;c.shadowBlur=22
        oval(0,8,222,169,'#422c24',0,'#3a281a',7);c.shadowColor='transparent'
        if(fire)for(let i=0;i<20;i++)at(209*Math.cos(i*.157),157*Math.sin(i*.157)+5,i*.157,()=>{
          oval(0,0,high?28:17,11+Math.cos(scene.time*12+i)*4,high?'#fa7629':'#4bb4cb')
        })
        for(const s of [-1,1]){oval(216*s,0,52,38,'#672c19',0,'#f0ad52',5);oval(219*s,0,33,21,'#43291d')}
        oval(0,0,219,166,grad(-215,-156,195,142,'#ffe6a6','#c36c37','#884028','#e8a958'),0,'#61321d',5)
        oval(0,-3,198,147,grad(0,-133,0,140,'#644737','#e5bb8f','#fff7d7'),0,'#ffda93',6)
        oval(0,6,172,119,'#d9b890',0,'#855435',3)
        if(water>0){
          const w=Math.min(1,water/.78)
          oval(0,5,151+38*w,102+36*w,stock(false),0,'#ffdc97',3)
        }
        ingredients(false)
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
          shape('M30 0H175',null,'#5e341f',19);shape('M32 -3H172',null,'#db9955',11)
          oval(0,0,53,48,'#cee4dc8f',0,'#65594a',6)
          for(let j=-4;j<=4;j++){
            const r=Math.sqrt(46*46-j*j*100)
            shape('M'+(-r)+' '+j*10+'h'+(r*2),null,'#978461',2)
            shape('M'+j*10+' '+(-r)+'v'+(2*r),null,'#ffefc2',2)
          }
          oval(0,0,49,45,'transparent',0,'#f9edce',3)
        })
      }
    }
    return {draw,dish,status,tick,press,down,move,cancel,up:cancel}
  }
  return {soupGame,prawnArt,scallion,vapor,chickenPieces}
}
