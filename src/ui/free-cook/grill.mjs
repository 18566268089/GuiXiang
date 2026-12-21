export function grill(scene){
  const {c,at,shape,oval,grad,beep,toast}=scene
  function grillGame(recipeId='grill'){
    const bird=recipeId==='chickenSkewer',sea=recipeId==='shrimpSkewer'
    const title=bird?'香菇鸡肉串':sea?'番茄鲜虾串':'火腿串'
    const pair=bird?['chicken','mushroom']:sea?['shrimp','tomato']:['ham','carrot']
    const cfg={rows:[145,278],first:151,spacing:61,count:7,gold:.60,danger:.86,seconds:bird?11.4:sea?9.5:10.3,turnTime:.4}
    const {rows,first,spacing,count,gold,danger,seconds,turnTime}=cfg
    const stock=scene.items
    const fixed=Array.from({length:count},(_,i)=>({id:pair[i%2],cut:'chunk'}))
    const extras=stock.filter(it=>!pair.includes(it.id)&&['pea','shrimp','apple','radish','mushroom','carrot','ham','tomato','chicken'].includes(it.id))
    const food=fixed.map((it,i)=>{
      if(i===1&&extras[0])return extras[0]
      if(i===5&&extras[1])return extras[1]
      return stock.find(a=>a.id===it.id)||it
    })
    const hasChili=stock.some(it=>it.id==='chili')
    const racks=rows.map(y=>({y,face:0,heat:[0,0],paint:[new Set(),new Set()],turn:0,off:false,lift:0}))
    const clamp=v=>Math.min(1,Math.max(0,v))
    const coated=r=>r.paint[r.face].size===count
    const hot=r=>r.heat[r.face]
    const done=()=>racks.every(r=>r.off)
    let time=0,lit=false,fire=false,burnt=false,dragging=null,brush=null,lastSizzle=-1
    function check(){
      if(!lit&&racks.every(coated)){
        lit=true;fire=true;beep('add')
      }
      for(const r of racks){
        if(!r.off&&!r.turn&&r.heat.every(x=>x>=gold)&&r.paint.every(side=>side.size===count)){
          r.off=true;beep('add')
        }
      }
      if(done())fire=false
    }
    function tick(dt){
      time+=dt
      if(burnt)return
      for(const r of racks){
        if(r.off){r.lift=clamp(r.lift+dt*3);continue}
        if(r.turn){
          r.turn+=dt/turnTime
          if(r.turn>=1){r.face=1-r.face;r.turn=0}
        }else if(fire){
          const old=hot(r)
          r.heat[r.face]=clamp(old+dt/seconds)
          if(old<gold&&hot(r)>=gold)beep('add')
          if(hot(r)>=1){fire=false;burnt=true;break}
        }
      }
      check()
    }
    function turn(r){
      if(!r||r.off||r.turn||burnt)return
      if(!coated(r)){toast('把这一面刷匀，再翻串');return}
      if(!lit){toast('先给另一串也刷上酱');return}
      r.turn=.001;beep('swish')
    }
    function stroke(a,b){
      const dx=b.x-a.x,dy=b.y-a.y
      let changed=false
      for(const r of racks){
        if(r.off||r.turn)continue
        const side=r.paint[r.face]
        for(let i=0;i<count;i++){
          if(side.has(i))continue
          const x=first+i*spacing,y=r.y
          const at=clamp(((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1))
          const dist=Math.hypot((a.x+at*dx-x)/49,(a.y+at*dy-y)/57)
          if(dist<=1){side.add(i);changed=true}
        }
      }
      if(changed&&time-lastSizzle>.17){beep('swish');lastSizzle=time}
      check()
    }
    function down(pt){
      if(done()||burnt)return
      const row=racks.find(r=>Math.abs(r.y-pt.y)<62)
      const handle=pt.x>=550&&pt.x<=695&&!!row
      dragging={start:pt,row,handle,canTurn:row&&coated(row),moved:false}
      if(!handle){brush=pt;stroke(pt,pt)}
    }
    function move(pt,prev){
      if(!dragging)return
      const start=dragging.start
      if(Math.hypot(pt.x-start.x,pt.y-start.y)>12)dragging.moved=true
      if(dragging.handle&&pt.x<532&&dragging.moved)dragging.handle=false
      if(!dragging.handle){brush=pt;stroke(prev||start,pt)}
    }
    function cancel(){dragging=null;brush=null}
    function up(pt){
      if(!dragging)return
      const {row,handle,start,canTurn}=dragging
      if(pt&&!handle)move(pt,brush)
      if(handle||canTurn&&!dragging.moved&&start.x>100&&start.x<542)turn(row)
      cancel()
    }
    function press(key){
      if(key==='power'&&lit&&!done()&&!burnt){
        fire=!fire
        if(fire)beep('swish')
      }
    }
    function status(){
      const ready=done(),waiting=racks.find(r=>!coated(r)&&!r.off&&!r.turn)
      const needsTurn=racks.find(r=>!r.turn&&!r.off&&hot(r)>=gold&&r.heat[1-r.face]<gold)
      const warn=fire&&racks.some(r=>!r.turn&&!r.off&&hot(r)>=danger)
      const which=r=>r===racks[0]?'上串':'下串'
      let hint
      if(burnt)hint='炭火烤焦了'+title
      else if(ready)hint='两串烤好了，趁热上菜'
      else if(!lit)hint=coated(racks[0])||coated(racks[1])?'把另一串也刷匀，就能起火':'沿着两串'+(bird?'鸡肉':sea?'鲜虾':'火腿')+'拖动刷酱'
      else if(needsTurn)hint=which(needsTurn)+'烤香了，点右边木柄翻面'
      else if(waiting)hint='沿'+which(waiting)+'拖动，给新的一面刷酱'
      else if(!fire)hint='已收火，点添炭继续烤'
      else if(racks.some(r=>r.turn))hint='正在翻串'
      else if(racks.every(r=>r.face===1||r.off))hint='等背面也烤熟，烤好的串会离火'
      else hint='等烤出焦纹，火候到绿色就翻面'
      if(warn)hint='快糊了！'+(needsTurn?'点'+which(needsTurn)+'木柄翻面':'先收火，再刷匀酱汁')
      return {
        label:ready?'烤好了':!lit?'刷酱':'炭烤',hint,
        tips:!lit?'在'+title+'上来回拖动，刷上亮亮的酱汁。两串刷匀后，炭火自动燃起。':
          (sea?'虾仁很快就熟。':bird?'鸡肉厚，烤得慢些。':'')+'火候到绿色时，点每串右端的木柄翻面，再刷一遍酱。忙不过来可先收火。',
        meters:racks.map((r,i)=>[(i?'下串':'上串')+'·'+(!lit?'酱':r.off?'熟':r.face?'反':'正'),!lit?r.paint[0].size/count:hot(r),lit?'heat':'progress']),
        buttons:[['power',fire?'收火':'添炭',!lit||ready||burnt]],warn,ready,burnt,
        reason:burnt?title+'烤焦了。木柄变绿就能翻面，刷酱时可以先收火。':''
      }
    }

    // 上釉的陶炉、炭床和铁箅。
    const {PI,sin,cos}=Math
    function box(x,y,w,h,r,color,edge,l=1){
      c.beginPath();c.roundRect(x,y,w,h,r)
      c.fillStyle=color;c.fill()
      if(edge){c.strokeStyle=edge;c.lineWidth=l;c.stroke()}
    }
    function grill(active){
      c.save();c.shadowColor='#37190492';c.shadowBlur=18;c.shadowOffsetY=15
      box(64,72,535,301,44,'#4a251b','#371e15',5);c.restore()
      box(67,71,529,301,40,grad(68,350,598,350,'#69361e','#c78348','#af6435','#7e4329','#4c271e'),'#371d13',3)
      box(71,56,523,298,38,grad(78,64,485,355,'#ffcd81','#bd7040','#d69054','#83462e'),'#774129',4)
      box(81,65,503,278,32,grad(86,68,118,357,'#595553','#312925','#52443b'),'#fac180',2)
      box(96,82,474,245,21,grad(95,70,138,320,'#251a1a','#4f271a','#271a16'),'#251815',4)
      for(const x of [93,572])for(const y of [85,327]){
        oval(x,y,7,6,'#23201a')
        oval(x,y-1,5,5,grad(x,y-5,x,y+4,'#e8be8b','#764427'))
      }
      const flare=.5+.5*sin(time*5)
      const coalLight=active?1:lit?.14:.42
      c.save()
      c.beginPath();c.roundRect(100,86,467,237,20);c.clip()
      c.globalAlpha=coalLight
      box(101,90,464,231,20,grad(125,90,126,324,'#902719','#fb6121','#ad301c'))
      c.globalAlpha=1
      for(let i=0;i<56;i++){
        const x=116+i%11*44+sin(i*23)*10,y=103+Math.floor(i/11)*49+cos(i*17)*12
        at(x,y,sin(i*13)*.76,()=>{
          const hotEdge=i%3?'#ed581f':'#ff9c39'
          const coal='M-27 -8L-13 -22 12 -23 25 -8 22 12 9 22 -17 18 -27 5Z'
          shape(coal,i%3?'#382827':'#292528','#231614',3)
          shape('M-25 -8L-12 -19 10 -20 22 -8 13 -12 -13 -11Z','#766462')
          c.globalAlpha=coalLight*(.7+.3*sin(time*4+i))
          shape('M-25 6L-17 17 7 20 20 10',null,hotEdge,5.6)
          shape('M-7 18L-5 10 3 7 1 -5',null,hotEdge,2)
          if(i%4===1)shape('M16 12L4 19 -12 16',null,'#ffcb53',3)
        })
      }
      for(let i=0;i<10;i++){
        const x=126+i*46
        box(x-6,80,12,251,6,'#16110fd9')
        box(x-4,80,8,251,4,grad(x-4,90,x+4,90,'#706153','#9b8172','#41352e','#291d19'))
      }
      if(active){
        for(let n=0;n<15;n++){
          const x=115+440*(n*17%23)/22,y=175+126*(n%2)
          const h=10+18*(1+sin(time*10+n*3))
          at(x,y,0,()=>{
            c.globalAlpha=.35+.2*flare
            shape('M-15 6Q-3 -9 -2 -'+h+'Q17 -7 15 4Z','#f5721c')
            oval(0,1,7,12,'#ffc752')
          })
        }
      }
      c.restore()
      for(let i=0;i<10;i++)oval(171+36*i,359,11,4.5,active?'#ef8136':'#442317',0,'#512819',2)
    }
    function themedBite(it,heat,glaze,seed,finished){
      const roast=clamp(heat*1.6)
      const top=it.id==='mushroom'?'M-29 1C-34 -44 34 -43 29 1Q26 15 0 16Q-28 15 -29 1Z':
        it.id==='chicken'?'M-26 -13Q-29 -26 -13 -29Q-2 -36 12 -29Q28 -28 25 -12Q33 2 25 15Q24 30 5 28Q-10 34 -24 21Q-30 8 -26 -13Z':
        it.id==='tomato'?'M-26 -6C-27 -30 27 -34 26 -4C30 11 18 27 1 27Q-29 27 -26 -6Z':
        'M15 23C-20 47 -39 10 -26 -14Q-14 -38 12 -29Q32 -20 27 -5Q24 4 13 -1Q1 -11 -4 -1Q-12 9 10 9Z'
      const [edge,hi,mid,dark]=it.id==='mushroom'?['#4d2419','#e8a16d','#9e5633','#5b2d1d']:
        it.id==='chicken'?['#913d1d','#ffe1b4','#f6b086','#c85b35']:
        it.id==='tomato'?['#8f2016','#ff9249','#f13820','#a3180c']:
        ['#a93519','#fff4dc','#ff9761','#db5022']
      if(it.id==='mushroom'){
        box(-10,0,20,31,6,grad(-10,0,10,0,'#c17c4a','#ffe9b8','#d09967'),'#69381e',2)
        oval(0,10,26,10,'#efc691',0,'#67331c',1.5)
        for(let j=-3;j<=3;j++)shape('M'+j*7+' 9L'+j*4+' 16',null,'#8c572fc7',1.6)
      }
      if(it.id==='shrimp'){
        shape('M4 12L22 4Q34 7 27 16L19 18Q29 29 22 34L5 24Z',grad(8,10,23,27,'#ffbc7a','#e94d1d','#b52b12'),edge,1.6)
        shape('M10 17L24 10M12 20L21 28',null,'#ffbf7b',1.8)
      }
      at(0,4,0,()=>shape(top,dark,edge,2))
      shape(top,grad(-9,-28,13,29,hi,mid,mid,dark),edge,2)
      c.save();c.clip(new Path2D(top))
      if(it.id==='shrimp'){
        for(let i=0;i<6;i++){
          at(0,0,-1.32+i*.54,()=>{
            shape('M-24 -16Q-17 -6 -9 -5L-7 3Q-21 2 -32 -5Z','#fff0ccbf')
            shape('M-31 -5Q-17 2 -10 1',null,'#ce481d',1.4)
          })
        }
      }else if(it.id==='mushroom'){
        shape('M-17 -20L-1 -11 16 -22 5 -7 18 5 0 -2 -17 8 -5 -6Z','#ffe0ad','#733c22',1.4)
        shape('M-11 -15L-1 -6 12 -14M-12 3L0 -6 12 1',null,'#fff6c9',1.8)
      }else if(it.id==='chicken'){
        for(let j=0;j<5;j++){
          at(0,j*11-21,-.18,()=>shape('M-24 -1Q-8 3 6 1T24 -1',null,j%2?'#cb652b96':'#fff2c989',3))
        }
        if(it.cut==='slice'||it.cut==='strip'||it.cut==='dice'){
          shape('M0 -34V34M-34 0H34',null,'#ad4b28',3)
        }
      }
      if(glaze){
        const sheen=it.id==='mushroom'?'#973a0d58':it.id==='shrimp'?'#ff63294f':'#de5b1869'
        box(-32,-35,65,70,3,sheen)
        shape('M-25 -21L25 -14M-25 -11L25 -4M-25 -1L25 6M-25 9L25 16',null,'#ffcf574d',3)
      }
      if(roast>0){
        c.save()
        c.globalAlpha=roast
        box(-33,-35,66,70,3,grad(0,-32,0,30,'#a8341f73','#d2640847','#7f240786'))
        for(let j=-1;j<=1;j++)at(j*16,3+cos(seed+j)*4,.28,()=>{
          box(-2,-23,4.5,47,2,'#58160398')
          box(-1,-16,2,32,1,'#491403a9')
        })
        c.restore()
      }
      if(glaze)for(let i=0;i<5;i++){
        const x=19*cos(i*23+seed),y=18*sin(i*5+seed)
        oval(x,y,1.5,3,i%3?'#ffe4a1':'#72903d',seed+.71*i)
        if(!finished&&hasChili)oval(y,x,2,2.4,'#dd2816')
      }
      if(heat>.74){
        c.save();c.globalAlpha=clamp((heat-.74)*3);box(-32,-35,66,70,3,'#47140b');c.restore()
      }
      shape('M-21 -6Q-18 -19 -9 -22',null,glaze?'#ffefc4':'#fff3cebd',3.6)
      oval(-8,-17,2.6,1.7,'#fff1bf',-.48)
      c.restore()
      if(it.id==='tomato')shape('M0 -24L-9 -34 -6 -24 -18 -19 -6 -19 -9 -11 1 -17 11 -10 8 -20 18 -20 6 -24 8 -31Z','#79a13b','#425821',1.4)
    }
    function pieceArt(it,heat,glaze,seed,finished){
      if(['mushroom','chicken','tomato','shrimp'].includes(it.id))return themedBite(it,heat,glaze,seed,finished)
      const orange=it.id==='carrot',ham=it.id==='ham',pea=it.id==='pea'
      const slice=it.cut==='slice',diced=it.cut==='dice',thin=it.cut==='strip'
      const colors=ham?['#b43b32','#ffb08d','#f57a68','#af3526']:
        orange?['#a3430e','#ffce58','#fb8c14','#d3480b']:
        pea?['#396229','#c0e363','#82ad32','#437326']:
        it.id==='radish'?['#bf9354','#fffbd5','#f6ddb1','#d6ab6d']:
        ['#b84126','#ffe2b4','#ff8554','#bd3b28']
      const h=ham?68:58,w=ham?54:48
      const [edge,hi,mid,dark]=colors
      const skin=grad(-2,-h/2,2,h/2,hi,mid,mid,dark)
      const corner=slice?18:ham?13:10
      box(-w/2-1,-h/2+6,w+2,h,corner,dark,'#572015',2.5)
      box(-w/2,-h/2,w,h,corner,skin,edge,2)
      c.save()
      c.beginPath();c.roundRect(-w/2,-h/2,w,h,corner);c.clip()
      if(slice||thin||diced){
        const lines=slice?2:1
        for(let n=1;n<=lines;n++){
          const x=w*(n/(lines+1)-.5)
          if(!thin){
            box(x-2,-36,3,76,1,edge)
            box(x+1,-35,2,63,1,hi)
          }
        }
        if(!slice)for(let i=0;i<(thin?4:1);i++){
          const y=thin?-18+i*12:0
          box(-28,y,58,3,1,edge)
          box(-28,y+3,58,1.7,1,hi)
        }
      }
      if(ham){
        for(let n=0;n<12;n++){
          const phase=seed*27+n*39
          oval(sin(phase)*19,cos(phase*3)*29,1+n%3,1.5+n%2,'#fff4cd8f',n)
        }
      }else if(orange){
        for(let i=0;i<6;i++)oval(-17+i*7,15+sin(i*7)*4,1.7,7,'#f7d47d85',i*.18)
      }else if(pea){
        for(let i=0;i<6;i++)oval(-11+i%2*21,-19+Math.floor(i/2)*19,10,10,hi,0,edge,1.2)
      }
      if(glaze){
        box(-31,-38,62,76,5,grad(-15,-32,13,30,'#ffa22b8c','#be491ba3','#8e210d85'))
        for(let i=0;i<5;i++)oval(-3,-19+9*i,23,2,'#ffb12266',-.16)
      }
      const roast=clamp(heat*1.26)
      if(roast){
        c.save();c.globalAlpha=roast*.66
        box(-31,-38,62,76,4,grad(-6,-34,6,34,'#843306','#f6750c73','#b33a0e','#5c1e07'))
        c.globalAlpha=clamp((heat-.22)*2.1)
        for(let n=0;n<3;n++){
          const x=-19+n*20
          at(x,sin(n+seed)*4,-.18,()=>{
            box(-3,-26,6,50,3,'#57170863')
            box(-1.9,-20,3.8,32+n*3,2,'#48100ea6')
          })
        }
        c.globalAlpha=clamp((heat-.74)*3)
        box(-30,-38,62,76,4,'#361910c9')
        c.restore()
      }
      if(glaze){
        for(let n=0;n<6;n++){
          const x=sin(seed*19+n*21)*19,y=cos(seed*12+n*22)*20
          oval(x,y,1.8,3.4,'#ffe39b',n+seed,'#95421980',.7)
          if(!finished&&hasChili)oval(y,x,2,2.7,'#e62213')
        }
        shape('M-19 -13Q-19 -26 -7 -25L7 -25',null,'#ffedb6',4)
        oval(15,-23,3,2,'#ffe499')
        oval(14,7,6,2,'#ffc953a3',-.4)
      }else shape('M-17 -19Q-12 -24 7 -22',null,'#fff4c88c',3)
      c.restore()
    }
    function skewer(r,index,finished,showControls){
      const s=r.turn,hop=sin(s*PI),side=s>.5?1-r.face:r.face
      const heat=r.heat[side]
      const y=r.y-hop*14-r.lift*8
      at(332,y,0,()=>{
        c.scale(1,1-hop*.36)
        if(!finished)oval(-2,11+hop*22,236,35,'#130a0691')
        const end=finished?251:291
        shape('M-279 0L-242 -6H'+end+'V6H-242Z',grad(0,-6,0,6,'#ffe8a0','#de994a','#914c1b'),'#673015',1.7)
        for(let i=0;i<count;i++){
          const it=finished?fixed[i]:food[i],seed=i+index*6+1
          const a=sin(seed*15)*.09
          at(first+i*spacing-332,cos(seed*4)*3,a,()=>{
            if(!finished)oval(2,8,29,34,'#29150655')
            pieceArt(it,heat,r.paint[side].has(i),seed,finished)
          })
        }
      })
      if(finished)return
      const goldNow=hot(r)>=gold
      const canTurn=goldNow&&coated(r)&&!r.off&&r.heat[1-r.face]<gold
      at(608,y,0,()=>{
        const col=canTurn||r.off
        if(canTurn){
          c.shadowColor='#ffde6d';c.shadowBlur=15+6*sin(time*5)
        }
        box(-56,-25,115,51,17,grad(0,-25,0,28,'#efb775','#b16b32','#713915'),'#52291a',3)
        c.shadowColor='transparent'
        box(-52,-20,107,40,14,col?'#235c46':'#7a3e21',col?'#ffd77b':'#d48248',1.7)
        if(showControls){
          c.fillStyle=col?'#ffe09a':'#ffefc2';c.font='bold 21px "Microsoft YaHei",sans-serif'
          c.textBaseline='middle';c.textAlign='center'
          c.fillText(r.off?'烤好':r.turn?'翻动中':'翻面',r.off||r.turn?1:13,1)
          if(!r.off&&!r.turn)shape('M-20 4A10 10 0 1 1-22 -7M-22 -15V-6H-31',null,c.fillStyle,3)
        }
      })
      if(showControls){
        const val=lit?hot(r):r.paint[r.face].size/count
        const color=r.off?'#aee893':lit&&val>=danger?'#ff6b42':lit&&goldNow?'#8ee492':'#ffca6d'
        box(152,r.y+43,356,12,6,'#37261dee','#ad7c4f',1)
        if(val>0)box(154,r.y+45,352*val,8,4,color)
        if(lit)for(const n of [gold,danger])box(153+352*n,r.y+42,2.5,14,1.2,'#fff5d6')
      }
    }
    function drawRack(preview){
      c.save()
      c.lineJoin='round';c.lineCap='round'
      grill(fire||preview)
      racks.forEach((r,i)=>skewer(r,i,false,!preview))
      if(fire){
        for(let i=0;i<17;i++){
          const ratio=(time*.85+i*.127)%1
          const x=113+(i*103%443)+sin(i*7+time*4)*6
          const y=rows[i%2]+32-78*ratio
          at(x,y,.15,()=>{
            c.globalAlpha=1-ratio
            oval(0,0,1.6,3.5,'#ffec9a')
            if(i%5===0){
              c.globalAlpha=.27*(1-ratio)
              shape('M0 -23Q15 -30 3 -50T3 -87',null,'#fff2dd',4+ratio*10)
            }
          })
        }
      }
      if(brush&&!preview){
        const x=Math.max(55,Math.min(642,brush.x)),y=Math.max(82,Math.min(360,brush.y))
        at(x,y,Math.PI*.25,()=>{
          box(-10,-103,20,81,10,grad(-10,0,10,0,'#995328','#f2cb7d','#9e5925'),'#64331a',2)
          box(-23,-38,46,57,7,grad(0,-29,0,20,'#f2ce85','#bc5022','#8e2f13'),'#55260f',2)
          for(let i=-19;i<22;i+=6)shape('M'+i+' -21V16',null,'#fcbb6169',3)
          box(-24,-39,48,19,5,grad(0,-39,0,-20,'#5c5145','#f8e2b3','#56473b'),'#4e3420',2)
          oval(9,18,6,4,'#de651c')
        })
      }
      c.restore()
    }
    function dish(){
      c.save()
      for(let i=0;i<8;i++){
        at(-74+6*i,-26+i*7,.7*i,()=>{
          shape('M-38 2Q-31 -40 23 -2Q-24 21 -38 2Z',grad(-28,-10,18,5,'#5f8c29','#a1c550','#46752d'),'#496322',1.2)
          shape('M-32 -3L8 -2',null,'#d4d967',1)
        })
      }
      for(let i=0;i<2;i++){
        at(0,-24+i*54,-.28+i*.065,()=>{
          c.scale(.49,.55)
          c.translate(-321,0)
          skewer({face:0,turn:0,lift:0,heat:[.67,.67],paint:[new Set([0,1,2,3,4,5,6])],y:0},i,true,false)
        })
      }
      c.restore()
    }
    return {draw:()=>drawRack(false),preview:()=>drawRack(true),dish,tick,down,move,up,cancel,press,status}
  }
  return grillGame
}
