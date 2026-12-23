import {paint} from './paint.mjs'

export function grill(scene){
  const {c,at,shape,oval,grad,beep,toast,prawnArt}=scene
  function grillGame(recipeId='grill'){
    const bird=recipeId==='chickenSkewer',sea=recipeId==='shrimpSkewer'
    const title=bird?'香菇鸡肉串':sea?'番茄鲜虾串':'火腿串'
    const pair=bird?['chicken','mushroom']:sea?['shrimp','tomato']:['ham','carrot']
    const cfg={rows:[145,278],first:151,spacing:61,count:7,gold:.60,danger:.86,seconds:bird?11.4:sea?9.5:10.3,turnTime:.4}
    const {rows,first,spacing,count,gold,danger,seconds,turnTime}=cfg
    const stock=scene.items
    const fixed=Array.from({length:count},(_,i)=>({id:pair[i%2],cut:'chunk'}))
    const extras=stock.filter(it=>!pair.includes(it.id)&&['pea','shrimp','apple','radish','mushroom','carrot','ham','tomato','chicken','greens'].includes(it.id))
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

    // 底图含炭火，未点火时压暗炉膛。
    const {PI,sin,cos}=Math
    function box(x,y,w,h,r,color,edge,l=1){
      c.beginPath();c.roundRect(x,y,w,h,r)
      c.fillStyle=color;c.fill()
      if(edge){c.strokeStyle=edge;c.lineWidth=l;c.stroke()}
    }
    function grill(active){
      paint(c,'barbecue',356,227,660,624)
      box(104,88,457,238,19,active?'rgba(254,113,44,'+(.055+.045*sin(time*6))+')':'#271d1ac2')
    }
    function pieceArt(it,heat,glaze,seed){
      const {id,cut}=it
      const skin=new Path2D()
      if(id==='mushroom'||id==='tomato'||cut==='slice')skin.ellipse(0,0,29,31,0,0,2*PI)
      else if(id==='shrimp'){
        skin.moveTo(-26,-8)
        skin.bezierCurveTo(-6,-46,32,-29,29,5)
        skin.bezierCurveTo(24,39,-16,31,-5,7)
        skin.quadraticCurveTo(-2,-3,-15,9)
        skin.closePath()
      }else skin.roundRect(-27,-32,54,64,id==='chicken'?16:9)
      c.save()
      c.clip(skin)
      if(id==='shrimp')prawnArt(0,0,1.17,0,heat)
      else if(id==='tomato')paint(c,cut==='slice'?'half':'tomato',0,0,78,82)
      else if(id==='mushroom')paint(c,'cut-mushroom',0,0,74,100)
      else if(id==='pea'){
        for(let i=0;i<6;i++)at(-12+i%2*24,-20+Math.floor(i/2)*20,0,()=>{
          oval(0,0,13,13,grad(-5,-10,5,12,'#d1da81','#86a33e','#466727'))
        })
      }else{
        const root=id==='carrot'||id==='radish'
        if(id==='greens')paint(c,'greens',0,0,110,110)
        else paint(c,'cut-'+id,root?12:0,root?-4:0,110,root?219:163)
        if(cut==='strip'||cut==='dice'){
          for(const n of [-15,0,15]){
            box(-29,n,58,2,1,'#79412275')
            if(cut==='dice')box(n,-34,2,68,1,'#79412275')
          }
        }
      }
      if(glaze){
        box(-31,-38,62,76,5,grad(-15,-32,13,30,'#fbaa363e','#b64b1263','#8e210d68'))
        for(let i=0;i<5;i++)oval(-3,-19+9*i,23,2,'#ffb12238',-.16)
      }
      const roast=clamp(heat*1.26)
      if(roast){
        c.save();c.globalAlpha=roast*.37
        box(-31,-38,62,76,4,grad(-6,-34,6,34,'#843306','#f6750c73','#b33a0e','#5c1e07'))
        c.globalAlpha=clamp((heat-.22)*1.7)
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
          if(hasChili)oval(y,x,2,2.7,'#e62213')
        }
        shape('M-19 -13Q-19 -26 -7 -25L7 -25',null,'#ffedb6cf',2.5)
        oval(15,-23,3,2,'#ffe499b7')
        oval(14,7,6,2,'#ffc953a3',-.4)
      }else shape('M-17 -19Q-12 -24 7 -22',null,'#fff4c88c',3)
      c.restore()
    }
    function skewer(r,index,showControls){
      const s=r.turn,hop=sin(s*PI),side=s>.5?1-r.face:r.face
      const heat=r.heat[side]
      const y=r.y-hop*14-r.lift*8
      at(332,y,0,()=>{
        c.scale(1,1-hop*.36)
        oval(-2,11+hop*22,236,35,'#130a0691')
        shape('M-279 0L-242 -6H291V6H-242Z',grad(0,-6,0,6,'#ffe8a0','#de994a','#914c1b'),'#673015',1.7)
        for(let i=0;i<count;i++){
          const it=food[i],seed=i+index*6+1
          const a=sin(seed*15)*.09
          at(first+i*spacing-332,cos(seed*4)*3,a,()=>{
            oval(2,8,29,34,'#29150655')
            pieceArt(it,heat,r.paint[side].has(i),seed)
          })
        }
      })
      const goldNow=hot(r)>=gold
      const canTurn=goldNow&&coated(r)&&!r.off&&r.heat[1-r.face]<gold
      at(608,y,0,()=>{
        const col=canTurn||r.off
        if(canTurn){
          c.shadowColor='#ffde6d';c.shadowBlur=15+6*sin(time*5)
        }
        box(-56,-25,115,51,17,grad(0,-25,0,28,'#edc791','#c58b54','#86502c'),'#683d25',1.7)
        c.shadowColor='transparent'
        box(-52,-20,107,40,14,col?'#45674c':'#865234',col?'#ffdf98':'#deb06e',1.5)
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
      racks.forEach((r,i)=>skewer(r,i,!preview))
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
    return {draw:()=>drawRack(false),preview:()=>drawRack(true),tick,down,move,up,cancel,press,status}
  }
  return grillGame
}
