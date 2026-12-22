import {paint} from './paint.mjs'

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
      return {label,hint,tips,buttons,meters,warn,preparing:phase==='mix',ready:phase==='done',
        burnt:phase==='spoiled',reason:'蒸汽过猛，'+words.risk+'。上汽后把笼盖推开一条缝。'}
    }
    function egg(){
      const value=firm
      oval(0,2,151,111,grad(-66,-95,51,129,'#ffeaae','#ffce55','#dc8526'),0,'#b56421',3)
      oval(0,-3,147,108,grad(-80,-81,20,114,'#ffeb94','#ffdc68',value>.75?'#fbc247':'#f2a429'),0,'#fff0b2',2)
      if(phase==='mix'){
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
        if(find('soy'))for(let i=0;i<9;i++)oval(Math.sin(i*2.4)*109,Math.cos(i*2.4)*84,5+i%3,4,'#a35a1c9a')
      }
      for(let i=0;i<36;i++){
        const a=i*12.8
        oval(Math.cos(a)*137,Math.sin(a)*98,1.6+(i%4)*1.5,1.4+i%3,'#fff2b98c')
      }
      shape('M-125 -36Q-111 -72 -46 -87',null,'#fff9d6bd',6)
    }
    function basket(){
      paint(c,'bamboo',4,-2,672,470)
    }
    function lid(){
      c.save();c.shadowColor='#49220785';c.shadowOffsetY=12;c.shadowBlur=13
      paint(c,'bamboo',4,4,694,463)
      c.restore()
      // 用同一片竹篾交叠出笼盖，提手随盖一起移动。
      c.save();c.scale(1,.65);c.beginPath();c.arc(0,-13,217,0,Math.PI*2);c.clip()
      c.rotate(Math.PI*.5);c.globalAlpha=.55
      paint(c,'bamboo',-8,18,718,735)
      c.restore()
      shape('M-65 -5Q-67 -75 -2 -68Q62 -75 67 -5L45 4Q42 -49 -2 -48Q-47 -51 -42 4Z',grad(-66,-66,59,4,'#b36a2f','#ffda85','#a65915'),'#7e431a92',2)
      oval(0,7,77,19,'#78421632')
      for(const x of [-63,63])oval(x,-2,16,9,'#84411a',0,'#e8ac56',3)
    }
    function marinate(){
      const soy=find('soy')
      oval(0,7,129,93,grad(0,-77,4,108,soy?'#79331b':'#bd641c',soy?'#cc7227':'#e89936','#91401a'),0,'#9f5829',3)
      for(let j=0;j<29;j++){
        const a=j*2.4,r=Math.sqrt((j+.5)/29)
        oval(123*r*Math.cos(a),90*r*Math.sin(a),3+j%5,2+j%4,'#ffdc8887',a)
      }
      chickenPieces(firm,wet)
      if(firm>.5){
        for(let j=0;j<9;j++)at((j-4)*7,Math.cos(j*6.8)*12,-.52+j*.17,()=>{
          shape('M-32 2Q-8 -11 33 -3',null,'#86541d88',5)
          shape('M-32 0Q-8 -13 33 -5',null,j%2?'#52902d':'#a1cc47',4)
          shape('M-29 -1Q-12 -9 12 -7',null,'#e9faaa',1.3)
        })
      }
      if(phase==='mix'){
        for(let j=0;j<8;j++)at(0,0,wet*9+j*.785,()=>{
          shape('M68 -4Q93 23 127 20',null,soy?'#934823bb':'#fac45bba',3.5)
        })
      }
    }
    function applePiece(x,y,a){
      at(x,y,a,()=>{
        c.clip(new Path2D('M-10 -8L10 -7L11 9L-8 10Z'))
        paint(c,'cut-apple',0,11,44,50)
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
    function pumpkin(){
      if(phase==='mix')return batter()
      const apple=find('apple')
      for(const [x,y,rot] of [[-60,-35,-.15],[60,-34,.17],[0,53,.02]])at(x,y,rot,()=>{
        oval(0,30,56,25,'#692a1d5e')
        c.translate(0,15-firm*12)
        c.scale(.93+firm*.14,.78+firm*.22)
        // 从发糕原画中裁出独立的一块，蒸熟时饱满开花。
        c.clip(new Path2D('M-58 -11Q-44 -60 10 -51Q55 -49 60 -4Q64 52 11 56Q-59 65 -58 -11Z'))
        paint(c,'pumpkinCake',60,-28,325,298)
        c.fillStyle='rgba(255,210,99,'+(.68*(1-firm))+')'
        c.fillRect(-64,-60,128,122)
        if(apple){applePiece(-25,4,.35);applePiece(10,-16,-.35);applePiece(20,11,.18)}
      })
    }
    const food=chicken?marinate:cake?pumpkin:egg
    function preview(){at(360,227,0,basket)}
    function draw(){
      const mixing=phase==='mix',done=phase==='done'
      at(360,222,0,()=>{
        if(!mixing)basket()
        if(mixing||!cake){
          c.save();c.shadowColor='#341c0d88';c.shadowBlur=14;c.shadowOffsetY=12
          paint(c,'bowl',0,-4,414,344);c.restore()
        }
        food()
      })
      if(mixing){
        const end=hand||{x:410,y:256}
        at(end.x,end.y,-.83,()=>{
          if(cake){
            sprite('spoon',88,0,259,76)
            oval(0,3,27,15,'#ef9e32b0')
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
    return {draw,preview,tick,status,press,down,move,up,cancel}
  }
  return steamGame
}
