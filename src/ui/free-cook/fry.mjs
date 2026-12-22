import {paint} from './paint.mjs'

export function fry(scene){
  const {c,at,shape,oval,grad,beep,toast}=scene
  function fryGame(recipeId='fry'){
    const fries=recipeId==='fries',chicken=recipeId==='nuggets'
    const [name,food,unit,dropLabel,rate]=fries?['香酥薯条','薯条','份','下一份薯条',1.12]:
      chicken?['炸鸡块','鸡块','块','再下鸡块',.91]:['酥炸虾仁','虾仁','只','下一只虾',1]
    // 待炸和沥油共用同一格，回锅保留已经炸过的火候。
    const gold=.6, danger=.86, drip=1.35, flight=.32
    const rackX=595, cx=258, cy=204, tau=2*Math.PI
    const batch=[[163,190,-.35],[298,145,.21],[262,262,-.15]].map(([x,y,a],i)=>({
      x,y,a,i,rackY:108+i*108,h:0,inOil:false,dry:0,motion:0
    }))
    const rest={x:386,y:252}
    let oil=.8, clock=0, burnt=false, hand=null, bell=-1
    const limit=(n,lo=0,hi=1)=>Math.max(lo,Math.min(n,hi))
    const done=p=>!p.inOil&&p.h>=gold&&!p.dry&&!p.motion
    const canDrop=p=>!p.inOil&&p.h<gold&&!p.motion
    const next=()=>batch.find(p=>canDrop(p)&&p.h===0)||batch.find(canDrop)
    const hot=()=>batch.filter(p=>p.inOil).sort((a,b)=>b.h-a.h)[0]
    const oilHit=p=>Math.hypot((p.x-cx)/176,(p.y-cy)/133)<1.03
    function drop(p){
      if(!p||!canDrop(p)||burnt)return
      p.dry=0;p.inOil=true;p.motion=flight
      oil=Math.max(.18,oil-.2+.1*p.h)
      beep('swish')
    }
    function scoop(p){
      if(!p||!p.inOil||burnt)return
      p.inOil=false;p.motion=flight;p.dry=p.h>=gold?drip:0
      beep('add')
      if(p.h<gold)toast(food+'还没炸透，点它回锅再炸一会儿')
    }
    function press(key){
      hand=null
      if(key==='drop')drop(next())
      if(key==='scoop')scoop(hot())
    }
    function tick(dt){
      if(burnt)return
      clock+=dt
      const oldOil=oil, warming=Math.min(dt,(.8-oil)/.055)
      oil=Math.min(.8,oil+dt*.055)
      const dose=rate*(.044*dt+.052*(warming*(oldOil+oil)/2+(dt-warming)*oil))
      for(const p of batch){
        p.motion=Math.max(0,p.motion-dt)
        if(!p.inOil){
          p.dry=Math.max(0,p.dry-dt)
          continue
        }
        const old=p.h
        p.h=Math.min(1,p.h+dose)
        if(p.h>=1){burnt=true;hand=null}
        if(old<gold&&p.h>=gold&&clock-bell>.48){bell=clock;beep('add')}
      }
    }
    function spot(p){
      const a=clock*2.3+p.i*4
      return {x:p.x+Math.sin(a*.7)*5,y:p.y+Math.cos(a)*3}
    }
    function findPrawn(pt){
      return batch.find(p=>{
        if(!p.inOil)return false
        const {x,y}=spot(p)
        return Math.hypot((pt.x-x)/68,(pt.y-y)/53)<1
      })
    }
    function down(pt){
      if(burnt)return
      const fromTray=batch.find(p=>!p.inOil&&!p.motion&&Math.abs(pt.x-rackX)<=80&&Math.abs(pt.y-p.rackY)<=53)
      if(fromTray&&!canDrop(fromTray))return
      hand={fromTray,start:pt,pick:findPrawn(pt),moved:false,pt}
    }
    function move(pt){
      if(!hand)return
      hand.pt=pt
      if(Math.hypot(pt.x-hand.start.x,pt.y-hand.start.y)>16)hand.moved=true
      if(!hand.fromTray&&hand.moved)hand.pick=findPrawn(pt)||hand.pick
    }
    function up(pt){
      if(!hand)return
      move(pt)
      const {fromTray,pick,moved}=hand
      hand=null
      if(fromTray){if(!moved||oilHit(pt))drop(fromTray)}
      else if(pick)scoop(findPrawn(pt)||pick)
    }
    function cancel(){hand=null}
    function status(){
      const lead=hot(), waiting=next(), count=batch.filter(done).length
      const ready=!burnt&&count===3, warn=!!lead&&lead.h>=danger
      const canLift=lead&&lead.h>=gold, early=batch.some(p=>p.h>0&&!p.inOil&&p.h<gold)
      const label=burnt?'炸糊了':ready?name:lead?(canLift?'捞出':'油炸'):early?'补炸':waiting?'下锅':'沥油'
      const hint=burnt?food+'炸糊了':ready?'都沥好油了，可以装盘了':
        warn?'要焦了！赶紧捞出红标的'+food:
        canLift?'金黄了！点'+food+'或拖漏勺捞出绿标'+food:
        early?'右侧有'+food+'没炸透，点它回锅补炸':
        !lead&&waiting?'点右边的'+food+'，逐'+unit+'下油锅':
        !lead?'等'+food+'沥干油，打勾就好了':
        waiting?'再放一'+unit+'，或等锅里的'+food+'变金黄':
        oil<.6?'油温在回升，等'+food+'的火候条变绿':'等火候条变绿，点'+food+'或拖漏勺捞出'
      const intro=fries?'薯条细，炸得快。分三份入锅，留意先下锅的那份。':
        chicken?'鸡块厚实，下锅后会慢慢鼓起。':'每放一只虾仁油温都会下降。'
      return {label,hint,ready,burnt,warn,reason:food+'炸糊了。每'+unit+'的下锅时间不同，哪'+unit+'先变金黄就先捞哪'+unit+'。',
        tips:intro+'火候条变绿就捞出沥油。捞早了可以回锅补炸。',
        meters:[['油温',oil],['最熟一'+unit,lead?lead.h:Math.max(...batch.map(p=>p.h))]],
        buttons:[['drop',waiting&&waiting.h?'回锅补炸':dropLabel,!waiting||burnt],['scoop','捞一'+unit,!lead||burnt]]}
    }

    function box(x,y,w,h,r,fill,stroke,l=1){
      c.beginPath();c.roundRect(x,y,w,h,r)
      if(fill){c.fillStyle=fill;c.fill()}
      if(stroke){c.lineWidth=l;c.strokeStyle=stroke;c.stroke()}
    }
    function arc(x,y,w,h,a,b,color,width){
      c.beginPath();c.ellipse(x,y,w,h,0,a,b)
      c.strokeStyle=color;c.lineWidth=width;c.stroke()
    }
    function blend(a,b,u){
      return 'rgb('+[16,8,0].map(n=>Math.round(((a>>n)&255)*(1-u)+((b>>n)&255)*u)).join(',')+')'
    }
    function crisp(heat,index){
      const shades=[
        [0x904526,0xe8ab65,0xffe5ad,0xfff8dc],
        [0x993c0c,0xe78219,0xffc13b,0xffed9a],
        [0x7b280b,0xd4600e,0xf79c1a,0xffdc6a],
        [0x441a0c,0x8e360d,0xbe5710,0xef9940],
        [0x291716,0x35170e,0x572410,0x8e4724]
      ]
      const z=heat<gold?heat/gold:heat<.8?1+(heat-gold)/.2:heat<.93?2+(heat-.8)/.13:3+limit((heat-.93)/.07)
      const i=Math.min(3,Math.floor(z)), [edge,low,mid,hi]=shades[i].map((n,k)=>blend(n,shades[i+1][k],z-i))
      // 色阶保留生熟、焦糊提示，酥皮和薯条使用原画纹理。
      const detail=1-limit((heat-.78)/.22),cooking=limit(heat/gold)
      if(fries){
        for(let j=0;j<6;j++){
          const a=j*11+index*5
          at(7*Math.cos(a),j*10-26,Math.sin(a)*.22,()=>{
            const w=40+9*Math.sin(a*1.9)
            const crust='M-'+w+' -8h'+2*w+'l4 4v9l-6 3h-'+(2*w-2)+'l-3 -4v-8Z'
            shape(crust,grad(0,-7,0,8,hi,mid,mid,low,edge),edge,1.3)
            c.clip(new Path2D(crust))
            c.globalAlpha=.8*(1-cooking)
            paint(c,'cut-potato',0,0,128,61)
            c.rotate(.38)
            c.globalAlpha=.89*cooking*detail
            paint(c,'fries',1,45,240,246)
          })
        }
        return
      }
      if(chicken){
        const crust=new Path2D(),bulge=1+.13*limit(heat/gold)
        c.save();c.scale(bulge,bulge)
        for(let j=0;j<66;j++){
          const a=j*tau/66, r=1+.1*Math.cos(a*3+index)+.05*Math.sin(j*5)+.055*Math.cos(j*7+index)
          const x=Math.cos(a)*r*42,y=Math.sin(a)*r*30
          if(!j)crust.moveTo(x,y);else crust.lineTo(x,y)
        }
        crust.closePath()
        c.save();c.translate(0,4);c.fillStyle=edge;c.fill(crust);c.restore()
        c.fillStyle=grad(-24,-28,7,32,hi,mid,mid,low,edge)
        c.fill(crust);c.strokeStyle=edge;c.lineWidth=1.7;c.stroke(crust);c.clip(crust)
        c.globalAlpha=1-cooking
        paint(c,'cut-chicken',17,0,177,173)
        c.globalAlpha=cooking*detail
        paint(c,'nuggets',-3,63,292,284)
        c.restore()
        return
      }
      shape('M22 -7 Q34 -9 44 8 Q58 8 64 21 Q51 26 42 21 Q46 30 41 36 Q25 31 27 14Z',
        grad(29,-6,44,33,'#ffb071','#ff7443','#d33718','#90351a'),'#9e3816',2)
      shape('M33 8Q46 18 58 19M32 11Q34 22 40 29M39 11L53 14',null,'#ffb16c',2.1)
      const crust='M-13 4C-7 17 -21 32 -35 27 Q-47 28 -50 17 Q-60 7 -52 -6 Q-53 -19 -44 -23 Q-40 -36 -23 -34 Q-12 -41 -2 -35 Q12 -38 18 -30 Q31 -29 32 -19 Q44 -16 41 -4 Q39 9 28 10 Q16 12 12 0 Q3 -12 -7 -9 Q-17 -7 -13 4Z'
      at(0,4,0,()=>shape(crust,edge,edge,2))
      shape(crust,grad(-14,-39,0,30,hi,mid,mid,low),edge,1.8)
      shape('M-46 -10Q-39 -31 -15 -31M-8 -31Q11 -32 18 -22M26 -18L32 -10',null,hi,4)
      c.save();c.clip(new Path2D(crust))
      c.globalAlpha*=detail*(.35+.6*cooking)
      paint(c,'nuggets',0,82,365,365)
      c.restore()
    }
    function tray(){
      for(const p of batch)paint(c,'bowl',rackX,p.rackY,145,118)
    }
    function vessel(){
      at(cx,cy,0,()=>{
        paint(c,'fryer',10,16,556,505)
        for(let j=0;j<14;j++){
          const a=j*1.8+clock*.09,r=48+j*8
          arc(0,9,r,r*.75,a,a+.24+.16*Math.sin(j*4+clock*1.4),j%2?'#fff0ab51':'#ac561533',1.6+j%3)
        }
        for(let j=0;j<98;j++){
          const r=Math.sqrt((j+.4)/98)*160, a=j*2.4+.035*Math.sin(clock+j)
          bubble(r*Math.cos(a),9+r*.75*Math.sin(a),j,oil*3.8)
        }
      })
    }
    function bubble(x,y,j,size){
      const f=(clock*(1.22+.7*Math.cos(j*3.9))+j*.4863)%1, r=.55+size*Math.sin(Math.PI*f)
      oval(x,y,r,r*.87,'#ffe59367',0,'#ffffba92',.8)
      oval(x-r*.25,y-r*.44,r*.44,r*.26,'#ffffe5',-.25)
    }
    function skimmer(x,y,angle){
      at(x,y,angle,()=>{
        c.scale(1,.86)
        shape('M47 -6L167 -9L167 8L47 6Z',grad(0,-6,0,7,'#51483a','#fff6d9','#af9d80','#584a42'),'#69553e',1.8)
        box(98,-13,91,26,10,grad(0,-12,0,14,'#8b421e','#e49c53','#b25c31','#72331e'),'#552816',2)
        box(97,-13,13,26,3,grad(0,-12,0,12,'#998056','#fff1bb','#ab7845'),'#654932',1)
        shape('M116 -6Q148 -9 170 -6M123 7Q152 8 162 5',null,'#ffce8c77',2)
        oval(176,0,4,4,'#5a3324',0,'#f7c285',1.4)
        oval(0,4,56,54,'#391e1538',0,'#524836',5)
        for(let r=8;r<56;r+=7){
          oval(0,1,r,r,'#0000',0,'#584332',2.4)
          oval(0,0,r,r,'#0000',0,'#fff4bb',1.35)
        }
        for(let j=0;j<8;j++){
          at(0,0,j*tau/8,()=>shape('M0 0L54 0',null,'#fff2c9',1.8))
        }
        oval(0,0,56,56,'#fff0aa17',0,grad(-28,-44,24,56,'#fffbea','#8a7662','#f9e7b6','#8a765b'),6)
        arc(0,0,54,54,3.42,4.83,'#fffbea',2.2)
      })
    }
    function marker(p,x,y){
      at(x,y,0,()=>{
        if(done(p)){
          oval(0,0,14,14,'#287352',0,'#fff7d8',2.5)
          shape('M-6 0L-1 5L7 -5',null,'#fffce4',3.5)
        }else if(p.dry){
          for(let j=-1;j<=1;j++){
            const z=(clock*1.6+.7*j+1)%1
            at(j*22,z*14-7,0,()=>shape('M0 -8Q-10 5 0 6Q10 5 0 -8','#ffce51','#aa5d14',1.2))
          }
        }else if(p.h>0||p.inOil){
          const color=p.h>=danger?'#ec5531':p.h>=gold?'#50cc83':'#f4bf53'
          box(-38,-6,76,12,6,'#512b19','#fff8d1',1.4)
          box(-35,-3.5,Math.max(3,70*p.h),7,3.5,color)
          shape('M7 -6V6',null,'#fff7cd',2)
          if(p.h>=gold)oval(46,0,6,6,color,0,'#fff7d3',1.8)
        }
      })
    }
    function draw(){
      c.save();c.lineCap='round';c.lineJoin='round'
      tray()
      vessel()
      const dragging=hand&&hand.moved&&!hand.fromTray
      const lifting=batch.find(p=>!p.inOil&&p.motion)
      let head=rest
      if(dragging)head={x:limit(hand.pt.x,87,427),y:limit(hand.pt.y,95,310)}
      else if(lifting){
        const {x,y}=spot(lifting), q=lifting.motion/flight
        head={x:x*q+rest.x*(1-q)+66*Math.sin(q*Math.PI),y:y*q+rest.y*(1-q)-32*Math.sin(q*Math.PI)}
      }
      skimmer(head.x,head.y,Math.min(.86,Math.asin(limit((377-head.y)/176))))
      const queue=batch.slice().sort((a,b)=>Number(!!a.motion)-Number(!!b.motion))
      for(const p of queue){
        const aim=spot(p)
        const held=hand&&hand.moved&&(hand.fromTray===p||hand.pick===p)
        const q=p.motion/flight, f=p.inOil?1-q:q
        const x=held?(p.inOil?head.x:limit(hand.pt.x,75,635)):rackX+(aim.x-rackX)*f
        const y=held?(p.inOil?head.y:limit(hand.pt.y,88,340)):p.rackY+(aim.y-p.rackY)*f-(p.i?55:28)*Math.sin(Math.PI*q)
        const frying=p.inOil&&!p.motion&&!held
        oval(x+1,y+9,54,31,frying?'#8c3a128c':'#612f195c',p.a)
        if(frying){
          for(let k=0;k<44;k++){
            const a=k*2.4,r=.78+.24*Math.cos(k*4+clock*1.6)
            bubble(x+56*r*Math.cos(a),y-5+46*r*Math.sin(a),k,4+oil*3)
          }
        }
        at(x,y,p.a+(frying?.08*Math.cos(clock*1.8+p.i*7):0),()=>crisp(p.h,p.i))
        if(!p.motion&&!held)marker(p,x,y+38)
        if(frying&&p.h>=danger){
          for(let j=0;j<3;j++){
            const z=(clock*.82+j*.386)%1
            c.globalAlpha=1-z
            at(x-24+24*j,y-11-z*56,0,()=>shape('M0 0C-26 -19 14 -30 1 -46',null,'#51433dcc',6))
          }
          c.globalAlpha=1
        }
      }
      c.restore()
    }
    return {draw,tick,down,move,up,cancel,press,status}
  }
  return fryGame
}
