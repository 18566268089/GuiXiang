export function steam(scene){
  const {c,at,shape,oval,grad,sprite,beep,prawnArt,scallion,find,chickenPieces,vapor}=scene
  function steamGame(recipeId='steam'){
    const chicken=recipeId==='steamedChicken',cake=recipeId==='pumpkinCake'
    const words=chicken?{
      start:'腌鸡肉',mix:'在碗里画圈，把鸡肉和香菇拌匀',tips:'先把腌料拌匀，再把鸡肉和香菇一同送进蒸笼。',action:'拌匀',
      lid:'鸡肉拌好了，向下拉笼盖',meter:'熟度',finish:'鸡肉蒸熟',wait:'等鸡肉慢慢蒸熟',ready:'鸡肉鲜嫩，趁热上桌',risk:'鸡肉会变柴'
    }:cake?{
      start:'拌面糊',mix:'在碗里搅动，把南瓜泥和面粉拌匀',tips:'把面粉拌进南瓜泥里，面糊拌好后会分装到三个小模具里。',action:'拌面糊',
      lid:'面糊装好模了，向下拉笼盖',meter:'膨发',finish:'蒸糕开花',wait:'等蒸糕慢慢蓬起',ready:'南瓜蒸糕开花了，可以上桌',risk:'蒸糕容易回缩'
    }:{
      start:'打蛋',mix:'按住在碗中搅动，打散蛋黄',tips:'打匀后放上虾仁。笼盖可以上下拖动，留一条缝就能放出多余蒸汽。',action:'搅拌',
      lid:'虾仁铺好了，向下拉笼盖',meter:'凝固',finish:'蛋羹凝固',wait:'等蛋液慢慢凝固',ready:'蛋羹嫩滑，可以上桌',risk:'蛋羹会起蜂窝'
    }
    let phase='mix',wet=0,cloud=0,firm=0,open=1,hand=null,grab=null,slip=0,scald=0,swishAt=-1
    function mix(n){
      if(phase!=='mix')return
      wet=Math.min(1,wet+n)
      if(scene.time-swishAt>.26){beep('swish');swishAt=scene.time}
      if(wet===1){phase='lid';hand=null;beep('add')}
    }
    function cover(gap){
      if(phase==='lid'||phase==='steam'){
        if(phase==='lid'){phase='steam';beep('cut')}
        open=gap
      }
    }
    function press(k){
      if(k==='whisk')mix(.27)
      if(k==='shut')cover(0)
      if(k==='air')cover(.32)
      if(k==='lift')cover(1)
    }
    function down(pt){
      if(phase==='mix'){hand=pt;mix(.042)}
      else if(phase==='lid'||phase==='steam'){grab={start:pt,original:open};slip=0}
    }
    function move(pt,prev){
      if(phase==='mix'&&hand){
        hand=pt
        if(Math.hypot((pt.x-360)/183,(pt.y-216)/143)<1.16)mix(Math.min(100,Math.hypot(pt.x-prev.x,pt.y-prev.y))/714)
      }else if(grab){
        const diff=grab.start.y-pt.y
        slip=Math.max(slip,Math.abs(diff))
        if(slip>8)cover(Math.max(0,Math.min(1,grab.original+diff/219)))
      }
    }
    function up(){
      if(grab&&slip<=8)cover(open>.72?0:firm>=1?1:open<.18?.32:0)
      cancel()
    }
    function cancel(){hand=null;grab=null}
    function tick(dt){
      if(phase!=='steam')return
      const target=Math.max(0,1.36-open*2.02)
      cloud+=Math.max(-dt*.38,Math.min(dt*.146,(target-cloud)*dt*1.6))
      if(cloud>.4)firm=Math.min(1,firm+dt*(cloud>.59?.155:.078))
      if(cloud>=.96)scald+=dt
      else scald=Math.max(0,scald-dt*2)
      if(scald>3.9)phase='spoiled'
      else if(firm>=1&&open>.73){phase='done';beep('add');cancel()}
    }
    function status(){
      let label=words.start,hint=words.mix,tips=words.tips,warn=false
      let meters=[[chicken||cake?'拌匀':'打匀',wet,'progress']],buttons=[['whisk',words.action]]
      if(phase==='lid'){
        label='放进蒸笼';hint=words.lid;tips='向下拖动盖子盖严上汽。蒸汽进入绿色区后，向上推开一点，留缝慢蒸。'
        buttons=[['shut','盖严上汽']];meters=[]
      }else if(phase!=='mix'){
        const done=phase==='done'
        label=done?'蒸好了':firm>=1?words.finish:open<.18?'合盖上汽':'调节蒸汽'
        warn=cloud>=.86&&!done
        tips=done?'已经揭盖，趁热上菜。':'上推笼盖放汽，下拉聚汽。保持蒸汽在绿色区，'+words.wait+'。蒸汽太猛，'+words.risk+'。'
        hint=done?words.ready:firm>=1?words.finish+'了，向上推开笼盖':warn?'蒸汽太猛，快留条缝！':open>.48?'开口太大了，向下拉盖聚汽':cloud<.6?'正在上汽，留意蒸汽变化':open<.26?'上汽了，向上推一点笼盖':'保持这条缝，'+words.wait
        meters=[['蒸汽',Math.min(1,cloud)],[words.meter,firm,'progress']]
        buttons=done?[]:firm>=1?[['lift','揭盖']]:[['shut','盖严',open<.02],['air','留条缝',Math.abs(open-.32)<.01]]
      }
      return {label,hint,tips,buttons,meters,warn,ready:phase==='done',burnt:phase==='spoiled',reason:'蒸汽过猛，'+words.risk+'。上汽后把笼盖推开一条缝。'}
    }
    function egg(fixed){
      const value=fixed?1:firm
      oval(0,2,151,111,grad(-66,-95,51,129,'#ffeaae','#ffce55','#dc8526'),0,'#b56421',3)
      oval(0,-3,147,108,grad(-80,-81,20,114,'#ffeb94','#ffdc68',value>.75?'#fbc247':'#f2a429'),0,'#fff0b2',2)
      if(!fixed&&phase==='mix'){
        for(let i=0;i<12;i++)at(0,0,wet*12+i*.523,()=>{
          c.globalAlpha=.6-wet*.5
          shape('M0 0Q-15 -58 88 -62',null,i%2?'#fff6d8':'#ef992f',8)
        })
        const size=1-wet
        for(let i=0;i<2;i++){
          const a=i*Math.PI+wet*7
          at(Math.cos(a)*56,Math.sin(a)*36,a,()=>{
            oval(0,0,47*size,41*size,grad(-15,-32,0,38,'#ffdc4b','#f69c19','#e67506'),0,'#d57916',2)
            oval(-8,-16,16*size,5*size,'#fff9d696',-.26)
          })
        }
      }else{
        for(const a of [.35,2.55,4.6])prawnArt(72*Math.cos(a),53*Math.sin(a),1.11,a-.5,value)
        if(value>.5)scallion(0,0,16,123,76)
        if(!fixed&&find('soy'))for(let i=0;i<9;i++)oval(Math.sin(i*2.4)*109,Math.cos(i*2.4)*84,5+i%3,4,'#a35a1c9a')
      }
      for(let i=0;i<36;i++){
        const a=i*12.8
        oval(Math.cos(a)*137,Math.sin(a)*98,1.6+(i%4)*1.5,1.4+i%3,'#fff2b98c')
      }
      shape('M-125 -36Q-111 -72 -46 -87',null,'#fff9d6bd',6)
    }
    function basket(){
      c.save();c.shadowColor='#291408bf';c.shadowBlur=28;c.shadowOffsetY=14
      oval(0,15,250,166,'#562b10');c.restore()
      for(let j=0;j<4;j++){
        oval(0,20-j*11,254,155,grad(-251,10,255,10,'#633518','#d68a39','#f1bb64','#99531e','#743514'),0,'#663811',2)
      }
      oval(0,-9,253,162,'#e6b66f',0,'#795027',4)
      oval(0,-9,237,147,'#9e5921',0,'#f7d892',5)
      c.save();c.beginPath();c.ellipse(0,-6,225,136,0,0,Math.PI*2);c.clip()
      for(let i=-9;i<=9;i++)shape('M-249 '+i*17+'h520',null,'#d19146',11)
      c.restore()
    }
    function lid(){
      c.save();c.shadowColor='#4922079c';c.shadowOffsetY=12;c.shadowBlur=13
      oval(0,4,253,165,'#9f5623');c.restore()
      oval(0,-7,253,165,grad(-208,-164,209,162,'#965323','#edbf6a','#ce8135','#8e4519'),0,'#663319',4)
      c.save();c.scale(1,.638);c.beginPath();c.arc(0,-13,224,0,Math.PI*2);c.clip()
      c.rotate(Math.PI*.235)
      for(let j=-12;j<13;j++)for(let i=-12;i<13;i++){
        const xx=20*i,yy=20*j,vert=(i+j)%2
        c.fillStyle=vert?'#e7aa51':'#f2c776';c.fillRect(xx,yy,19.9,19.9)
        c.fillStyle=vert?'#bb713467':'#fff4b578'
        c.fillRect(xx+2,yy+2,vert?2:19,vert?19:2)
      }
      c.restore()
      for(let i=0;i<3;i++)oval(0,-7,225+8*i,144+5*i,'transparent',0,i===1?'#ffdc8b':'#aa5f26',4)
      shape('M-65 -5Q-67 -75 -2 -68Q62 -75 67 -5L45 4Q42 -49 -2 -48Q-47 -51 -42 4Z',grad(-66,-66,59,4,'#b36a2f','#ffda85','#a65915'),'#7e431a',4)
      oval(0,7,77,19,'#78421632')
      for(const x of [-63,63])oval(x,-2,16,9,'#84411a',0,'#e8ac56',3)
    }
    function marinate(fixed){
      const soy=!fixed&&find('soy')
      oval(0,7,129,93,grad(0,-77,4,108,soy?'#79331b':'#bd641c',soy?'#cc7227':'#e89936','#91401a'),0,'#9f5829',3)
      for(let j=0;j<29;j++){
        const a=j*2.4,r=Math.sqrt((j+.5)/29)
        oval(123*r*Math.cos(a),90*r*Math.sin(a),3+j%5,2+j%4,'#ffdc8887',a)
      }
      chickenPieces(fixed,fixed?1:firm,fixed?1:wet)
      if(fixed||firm>.5){
        for(let j=0;j<9;j++)at((j-4)*7,Math.cos(j*6.8)*12,-.52+j*.17,()=>{
          shape('M-32 2Q-8 -11 33 -3',null,'#86541d88',5)
          shape('M-32 0Q-8 -13 33 -5',null,j%2?'#52902d':'#a1cc47',4)
          shape('M-29 -1Q-12 -9 12 -7',null,'#e9faaa',1.3)
        })
      }
      if(!fixed&&phase==='mix'){
        for(let j=0;j<8;j++)at(0,0,wet*9+j*.785,()=>{
          shape('M68 -4Q93 23 127 20',null,soy?'#934823bb':'#fac45bba',3.5)
        })
      }
    }
    function applePiece(x,y,a){
      at(x,y,a,()=>{
        shape('M-10 -8L10 -7L11 9L-8 10Z','#fbeda6','#ac5829',1.5)
        shape('M-10 -8L10 -7L9 -2L-9 -3Z','#db4430')
      })
    }
    function batter(){
      oval(0,2,151,111,grad(-66,-95,51,120,'#ffcb57','#f9a726','#da6420'),0,'#ab571f',3)
      for(let j=0;j<12;j++){
        at(0,0,j*.524+wet*9,()=>{
          c.globalAlpha=1-.83*wet
          shape('M0 -6Q-1 -76 92 -44Q47 -57 26 -8Z',j%2?'#fff5ce':'#f28b12')
          if(j%3===0)oval(64,-31,34-25*wet,21-17*wet,'#fff6dc',.45)
        })
      }
      for(let j=0;j<50;j++){
        const a=j*2.4+wet*8,r=Math.sqrt((j+.5)/50)
        oval(137*r*Math.cos(a),92*r*Math.sin(a),1+j%4,1+j%3,'#fff5be9e',a)
        if(j%5===1&&find('apple'))applePiece(129*r*Math.cos(a),86*r*Math.sin(a),a)
      }
    }
    function pumpkin(fixed){
      if(!fixed&&phase==='mix'){batter();return}
      const rise=fixed?1:firm, apple=!fixed&&find('apple')
      for(const [x,y,rot] of [[-60,-35,-.15],[60,-34,.17],[0,53,.02]])at(x,y,rot,()=>{
        oval(0,30,56,25,'#692a1d5e')
        shape('M-59 -1Q-53 17 -49 33Q0 66 49 33L59 -1Z',grad(-49,12,49,12,'#ba6012','#ffba39','#ffd363','#f6a120','#b75116'),'#b96918',2.5)
        for(let j=-5;j<=5;j++){
          const h=48-16*(j*j/25)
          shape('M'+(j*10.6)+' 3L'+j*8.8+' '+(h-2),null,'#bb591443',3.8)
          shape('M'+(j*10.6+2)+' 3L'+(j*8.8+2)+' '+(h-3),null,'#fff0a059',1.25)
        }
        if(!fixed)oval(0,0,60,37,'#c67a38',0,'#ffeabd',4)
        at(0,-rise*19,0,()=>{
          c.scale(.95+rise*.13,.87+rise*.24)
          oval(0,5,56,36,'#bf5d1d')
          oval(0,0,56,37,grad(-10,-34,0,37,'#ffec94','#ffc239','#f69d14'),0,'#d77421',1.8)
          if(rise>.15){
            for(let j=0;j<3;j++)at(0,0,j*Math.PI*2/3-.2,()=>{
              const f=(rise-.15)/.85
              c.scale(f,f)
              shape('M-3 6L-12 -8L-7 -11L-10 -18L-3 -23L0 -35L8 -20L5 -14L12 -8L6 5Z','#d67b15')
              shape('M-2 5L-7 -7L-2 -12L-5 -19L-2 -25L4 -16L1 -12L8 -6L4 5Z','#fff2ae')
            })
          }
          for(let j=0;j<45;j++){
            const a=j*2.4,r=Math.sqrt((j+.5)/45)
            oval(49*r*Math.cos(a),31*r*Math.sin(a),.9+j%3,.7+j%2,j%3===0?'#ae5d227d':'#fff9b483',a)
          }
          shape('M-44 -13Q-39 -22 -26 -24',null,'#fff6b5',3)
          if(apple){applePiece(-25,4,.35);applePiece(10,-16,-.35);applePiece(20,11,.18)}
          else for(let j=0;j<2;j++){
            at(7+j*7,-2+j*4,-.7+j*1.44,()=>{
              shape('M-12 0Q0 -8 11 0Q1 8 -12 0Z','#73933d','#4a7128',1)
              shape('M-8 0H6',null,'#c0d361',1.2)
            })
          }
        })
      })
    }
    const food=chicken?marinate:cake?pumpkin:egg
    function dish(){food(true)}
    function preview(){at(360,227,0,()=>{basket();lid()})}
    function draw(){
      const mixing=phase==='mix',done=phase==='done'
      at(360,222,0,()=>{
        if(!mixing)basket()
        if(mixing||!cake){
          c.save();c.shadowColor='#341c0d88';c.shadowBlur=14;c.shadowOffsetY=12
          sprite('bowl',0,-4,414,344);c.restore()
        }
        food(false)
      })
      if(mixing){
        const end=hand||{x:410,y:256}
        at(end.x,end.y,-.83,()=>{
          if(cake){
            shape('M4 -9L194 -11Q212 1 193 11L4 10Z',grad(0,-10,0,12,'#f8c676','#c87531','#995222'),'#803c1e',2.5)
            oval(0,0,40,25,'#b9622c',0,'#803b1d',3)
            oval(-2,-2,36,22,grad(3,-20,1,22,'#96511e','#e9ac54','#ffdb8c'),0,'#efbe6d',3)
            oval(-5,5,28,13,'#ffa819',0,'#e5851e',1.8)
            return
          }
          for(let i=0;i<2;i++){
            const y=i*18
            shape('M-18 '+y+'h247',null,'#563317',10)
            shape('M-16 '+(y-1.5)+'h244',null,'#dd954a',5)
            shape('M171 '+y+'h36',null,'#903820',8)
          }
        })
      }else{
        if(!done)at(360,223-246*open,0,()=>{c.scale(.99,.94);lid()})
        if(cloud>.15)vapor(367,133+60*open,Math.min(1,cloud))
      }
    }
    return {draw,dish,preview,tick,status,press,down,move,up,cancel}
  }
  return steamGame
}
