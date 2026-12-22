import {sprite as mealSprite} from '../../shared/artwork.mjs'
import {paint} from './paint.mjs'

export function wok(scene){
  const {c,at,shape,oval,grad,newPalette,palette,sprite,find,recipes,activeMeal,category,prawnArt,scallion,riceMode,woodSpoon}=scene
  const extrasWok=new Set(['tomatoEgg','peaChicken','pumpkinPan','eggTofu'])
  function smallGarnish(id,cut){
    const [edge,mid,hi,core]=newPalette[id]
    const w=cut==='strip'?18:cut==='dice'?7:12,h=cut==='strip'?3:cut==='dice'?7:9
    if(cut==='slice'){
      oval(0,2,16,12,mid,0,edge,1.5);oval(0,0,16,11,core,0,hi,1.6)
    }else{
      c.fillStyle=mid;c.strokeStyle=edge;c.lineWidth=1.5;c.beginPath()
      c.roundRect(-w,-h,w*2,h*2,Math.min(w,h)*.32);c.fill();c.stroke()
      shape('M'+(2-w)+' '+(2-h)+'h'+(w*1.44),null,hi,1.8)
    }
  }
  function roundFood(x,y,w,h,rad,fill,edge,line=2){
    c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,rad);c.fillStyle=fill;c.fill()
    if(edge){c.strokeStyle=edge;c.lineWidth=line;c.stroke()}
  }
  function tofuPiece(x,y,angle,temp,dipped=true){
    at(x,y,angle,()=>{
      roundFood(0,5,81,56,8,temp>.81?'#81371f':'#ba7c3f','#854e2c',1.6)
      roundFood(0,-3,81,53,7,dipped?'#ffe292':'#fff3cb','#c8995f',1.7)
      c.clip()
      if(dipped){
        c.globalAlpha=Math.min(1,.12+temp*1.45)
        paint(c,'tofuCrust',0,-3,82,55)
        if(temp>.73){
          c.globalAlpha=(temp-.73)*3
          roundFood(0,-3,81,53,7,'#71320dce')
        }
      }
    })
  }
  function pumpkinRound(x,y,s,temp){
    at(x,y,0,()=>{
      c.scale(s,s)
      oval(0,6,66,51,'#a75a2b',0,'#884628',2)
      oval(0,-2,66,51,'#ffc964',0,'#dd9a50',2)
      c.clip()
      c.globalAlpha=Math.min(1,.25+temp*1.2)
      paint(c,'pumpkinCrust',0,-2,134,105)
      if(temp>.77)oval(0,0,65,51,'#73281179')
    })
  }
  function wokMorsel(id,h){
    if(id==='chicken'){
      c.beginPath();c.roundRect(-20,-14,40,30,8);c.clip()
      paint(c,'cut-chicken',0,0,84,107)
      c.globalAlpha=Math.min(1,h*2.2)
      paint(c,'searedChicken',0,1,41,32)
    }else{
      oval(0,0,12,12,'#59351c75')
      c.clip()
      paint(c,id==='pea'?'friedPea':'curd',0,0,25,25)
    }
  }
  function stirPlate(key,hot,stir,angle){
    const dx=Math.cos(angle)*stir,dy=Math.sin(angle)*stir
    if(key==='tomatoEgg'){
      const cooked=Math.max(0,Math.min(1,(hot-.31)/.28))
      at(21*dx,17*dy-16*stir,.12*stir,()=>{
        if(cooked<1){
          c.globalAlpha=1-cooked
          paint(c,'folds',-31+16*dx,-23+20*dy,280,253)
          paint(c,'wedges',22-16*dx,9-12*dy,301,264)
        }
        if(cooked>0){
          c.globalAlpha=cooked
          paint(c,'finished',0,0,351,304)
        }
      })
      return
    }
    oval(0,6,135,96,'#6b350d66')
    for(let n=0;n<75;n++){
      const a=n*2.4,r=Math.sqrt(1-(n+.5)/75),v=18+12*Math.sin(n*4.3)
      at(122*r*Math.cos(a)+dx*v,94*r*Math.sin(a)+dy*v-12*stir,n*2.73+stir*.92,()=>{
        const scale=.85+.21*Math.cos(7*n)
        c.scale(scale,scale)
        oval(0,4,17,14,'#72371470')
        wokMorsel(n%3?'pea':'chicken',hot)
      })
    }
    if(hot>.4)scallion(0,0,16,112,79)
  }
  function stoveSides(){
    const extra=scene.items.filter(it=>!recipes[activeMeal()].key.includes(it.id)&&category(it.id)===1)
    extra.forEach((it,k)=>{
      for(let i=0;i<8;i++){
        const a=(i+k/2)*Math.PI/4,r=75+i*7
        at(Math.cos(a)*r,Math.sin(a)*r*.79,a,()=>{
          if(newPalette[it.id])smallGarnish(it.id,it.cut)
          else if(it.id==='pea'||it.id==='egg')wokMorsel(it.id,.62)
          else if(it.id==='shrimp')prawnArt(0,0,.4,a)
          else{
            const [edge,mid]=palette[it.id]||['#b54819','#d34f20']
            roundFood(0,0,it.cut==='strip'?30:16,it.cut==='strip'?6:14,3,mid,edge)
          }
        })
      }
    })
    if(find('chili'))for(let i=0;i<9;i++)oval(106*Math.sin(i*7),72*Math.cos(i*7),9,4,'#f63c19',i*1.3,'#a62215',1.5)
  }
  function panArrangement(key,h){
    if(key==='eggTofu'){
      const points=[[-76,-65,-.31],[5,-69,.1],[84,-47,.22],[-88,4,.17],[-6,-5,-.24],[81,21,-.1],[-48,65,-.3],[38,75,.19]]
      for(const [x,y,a]of points)tofuPiece(x,y,a,h)
      if(h>.48)scallion(2,2,26,99,71)
    }else{
      pumpkinRound(-67,-36,1,h);pumpkinRound(64,-35,1,h);pumpkinRound(1,49,1.12,h)
    }
  }
  function newPanFood(){
    const key=activeMeal(),p=scene.pan,h=p.heat[p.side]
    const toss=Math.sin(p.stir*Math.PI)
    c.save()
    c.beginPath();c.ellipse(0,0,187,149,0,0,Math.PI*2);c.clip()
    oval(0,4,161,124,'#deb64f30')
    if(p.fire)for(let j=0;j<33;j++){
      const a=j*2.4,r=142+Math.cos(scene.time*7+j*1.17)*16
      oval(r*Math.cos(a),r*.76*Math.sin(a),4,2.6,'#ffd9646b',a,'#ffe7a198',1)
    }
    if(riceMode())stirPlate(key,h,toss,p.angle)
    else{
      const f=Math.sin(p.flip*Math.PI)
      c.translate(0,-34*f);c.scale(1+f*.03,Math.max(.08,Math.abs(Math.cos(p.flip*Math.PI))))
      panArrangement(key,p.flip>.5?p.heat[1-p.side]:h)
    }
    stoveSides()
    if(h>.83)oval(0,0,137,98,'#4b1a0855')
    c.restore()
  }
  function mixNewFood(){
    const p=scene.pan,tofu=activeMeal()==='eggTofu',mix=scene.stage==='mix'
    c.save();c.shadowColor='#2b120791';c.shadowOffsetY=13;c.shadowBlur=18
    sprite('bowl',360,212,455,413);c.restore()
    at(360,211,0,()=>{
      if(tofu){
        oval(0,0,153,125,grad(-108,-86,60,114,'#ffed99','#ffc733','#d78a1d'))
        for(let i=0;i<5;i++){
          const a=i*Math.PI*.4+p.mix*2.3
          tofuPiece(Math.sin(a)*85,Math.cos(a)*72,a+.2,0,p.mix>i*.18)
        }
        tofuPiece(0,0,p.mix*6,.1,p.mix>.5)
      }else if(!mix)pumpkinRound(0,0,1.22+p.pressed*.84,0)
      else{
        oval(0,0,158,115,grad(-99,-76,131,82,'#ffdb75','#ef9833','#c7611a'))
        for(let i=0;i<90;i++){
          const a=i*2.4+p.mix*(4+Math.sin(i)),r=Math.sqrt((i+.4)/90)
          at(Math.sin(a)*134*r,Math.cos(a)*88*r,a,()=>{
            c.scale(1+(1-p.mix)*.45,1+(1-p.mix)*.45)
            smallGarnish('pumpkin',find('pumpkin')?.cut||'chunk')
            if(i%2)oval(1,1,29*(1-p.mix)+1,26*(1-p.mix)+1,'#ffefd9cf')
          })
        }
      }
    })
    if(mix)woodSpoon()
  }

  // 锅心为原点。每一份食材都有固定的落点，翻炒时整簇抬起再落下。
  function drawPanFood(c, state) {
    const { kind, items = [], stir = 0, angle = 0, flip = 0, side = 0, t = 0, fire } = state
    const { sin, cos, PI, sqrt } = Math
    const tau = PI * 2, turn = 2.399963
    const has = id => items.some(item => item.id === id)
    const dish = activeMeal()
    const unit = n => Math.max(0, Math.min(1, n))
    const heat = unit(state.heat || 0)
    const raw = unit(heat / .74), char = unit((heat - .81) / .19)
    let seed = 3123
    function rand() {
      seed = (seed * 1664525 + 1013904223) >>> 0
      return seed / 4294967296
    }
    function tint(a, b, f) {
      const rgb = [16, 8, 0].map(shift => {
        const start = a >> shift & 255
        return Math.round(start + ((b >> shift & 255) - start) * f)
      })
      return 'rgb(' + rgb.join(',') + ')'
    }
    function oval(x,y,rx,ry,color,a=0,ctx=c) {
      ctx.beginPath()
      ctx.ellipse(x,y,rx,ry,a,0,tau)
      ctx.fillStyle = color
      ctx.fill()
    }
    function glaze(x,y,r,colors) {
      const g = c.createRadialGradient(x,y,0,x,y,r)
      colors.forEach((color,i) => g.addColorStop(i/(colors.length-1), color))
      return g
    }
    function blob(x,y,r,n,rough,color) {
      c.beginPath()
      for(let i=0;i<n;i++){
        const a = i*tau/n, l = r*(1 + rough*(rand()-.5))
        c.lineTo(x+cos(a)*l,y+sin(a)*l)
      }
      c.closePath()
      c.fillStyle = color
      c.fill()
    }
    function oil() {
      oval(0,4,165,161,glaze(0,4,167,['#f3a8254a','#d8922757','#ffdc7c00']))
      for(let i=0;i<52;i++){
        const a = i*turn, r = 115 + 53*rand(), x = r*cos(a), y = r*sin(a)
        const v = rand(), phase = (t*(.8 + v) + rand()) % 1
        const s = fire ? (.8+v*3.5)*sin(PI*phase) : .8+v
        oval(x,y,s,s,'#efb14055')
        oval(x-s*.23,y-s*.38,s*.52,s*.24,'#fff4bcab',-.5)
      }
    }
    // 翻炒每帧只移动饭团。熟度或酱油改变了颜色时，才重绘米粒纹理。
    function riceTexture() {
      const rich = has('soy'), step = Math.round(raw*16), color = step/16
      const key = (rich ? 'soy' : 'plain') + step
      let texture = drawPanFood.riceTexture
      if(texture && texture.key === key) return texture.sheet
      const sheet = texture ? texture.sheet : document.createElement('canvas')
      if(!texture) {
        sheet.width = 800
        sheet.height = 160
      }
      const layer = sheet.getContext('2d')
      layer.setTransform(2,0,0,2,0,0)
      layer.clearRect(0,0,400,80)
      for(let i=0;i<5;i++){
        const x=40+i*80,r=30+rand()*3
        layer.save()
        layer.translate(x,40)
        layer.rotate(i*2.4)
        // 饭团的边缘由散落的米粒组成，随木铲分开时仍能看见米粒。
        layer.beginPath()
        layer.arc(0,0,r-4,0,tau)
        for(let j=0;j<24;j++){
          const a=j*turn,rr=r-5+rand()*6
          const gx=cos(a)*rr,gy=sin(a)*rr
          layer.moveTo(gx,gy)
          layer.ellipse(gx,gy,4+rand()*2,3+rand()*2,a+rand()*PI,0,tau)
        }
        layer.clip()
        paint(layer,'grain',0,0,78,78)
        layer.fillStyle=rich?'#75380d':'#eb9a28'
        layer.globalAlpha=(rich ? .49 : .32)*color
        layer.fillRect(-39,-39,78,78)
        layer.restore()
      }
      drawPanFood.riceTexture = {key,sheet}
      return sheet
    }
    function shrimp() {
      c.lineCap='round'
      c.fillStyle='#db6037'
      c.beginPath()
      c.moveTo(-11,1)
      c.quadraticCurveTo(-26,2,-23,14)
      c.lineTo(-14,10)
      c.lineTo(-7,19)
      c.quadraticCurveTo(-3,11,-11,1)
      c.fill()
      for(let i=0;i<7;i++){
        const a = 3 + i*.66, x=cos(a)*11, y=sin(a)*11, r=4+i*.75
        oval(x,y+2,5.9,r+1,'#9f4529',a+PI/2)
        oval(x,y,5.4,r+1,tint(0xcf9691,0xef6835,raw),a+PI/2)
        oval(x+cos(a)*2,y+sin(a)*2,3.9,r*.72,tint(0xfee1d2,0xffbe83,raw),a+PI/2)
        oval(x-1,y-2,1.5,r*.52,'#fff4e4bf',a+PI/2)
      }
    }
    // 按各形状的面积占比，在锅里抽取有代表性的几块。
    function samplePiece(item,index,count){
      if(!item?.portions?.length)return item
      let q=(index+.5)/count
      for(const part of item.portions){
        q-=part.share
        if(q<=0)return {id:item.id,cut:part.key}
      }
      return item
    }
    function garnish({id,cut}) {
      if(id==='shrimp') return shrimp()
      if(id==='egg'||id==='pea'){
        c.save()
        if(id==='pea')c.scale(.77,.77)
        wokMorsel(id,heat)
        c.restore()
        return
      }
      if(id==='chili'){
        oval(0,0,9,5.5,'#9b2020')
        oval(0,-1.4,8.5,5,'#fb3924')
        oval(0,-2,5,2.7,'#8e201d')
        oval(-2,-2,2,1,'#fff9be')
        return
      }
      if(newPalette[id]){smallGarnish(id,cut);return}
      const [edge,face,shine] = ({
        radish:['#bda470','#ffefc6','#fffef1'], ham:['#953427','#f47562','#ffc2ac'],
        carrot:['#ab4615','#fc781d','#ffd66a'], apple:['#c72821','#ffcc83','#fff6c9']
      })[id]
      if(cut==='slice') {
        oval(0,2,16,13,edge)
        oval(0,0,16,13,face)
        oval(-2,-2,11,8,shine+'88')
        oval(-3,-7,7,1.7,shine,-.3)
        return
      }
      const [w,h] = cut==='strip' ? [32,6] : cut==='dice' ? [14,13] : [20,16]
      c.fillStyle=edge
      c.fillRect(-w/2,-h/2,w,h+3)
      c.fillStyle=face
      c.fillRect(-w/2,-h/2,w,h)
      c.fillStyle=shine
      c.fillRect(-w/2+1,-h/2+1,w-3,2)
      if(id==='ham')oval(-w*.2,h*.14,2,1.5,shine)
      c.beginPath()
      c.roundRect(-w/2,-h/2,w,h,1.6)
      c.clip()
      paint(c,'cut-'+id,0,0,w*2.5,h*3.5)
      if(dish==='homeDish'&&id==='radish'){
        c.fillStyle=tint(0xdfad52,0xa95316,raw)
        c.globalAlpha=.52+.18*raw;c.fillRect(-w/2,-h/2,w,h)
      }
    }
    function stirNoodles(toss){
      if(has('noodles')){
        // 各簇面条分开随铲抬起，面上的葱油逐渐上色。
        for(let i=0;i<8;i++){
          const a=i*turn,r=74*sqrt(1-i/8)
          toss(cos(a)*r,sin(a)*r,i,()=>{
            c.rotate(a*.84)
            blob(0,0,68,60,.16,'#edbb72');c.clip()
            paint(c,'noodleFold',0,0,150,150)
            c.fillStyle='#fff3cc';c.globalAlpha=.59*(1-raw);c.fillRect(-75,-75,150,150)
          })
        }
        const sheen=grad(0,-40,0,48,'#ffeab5',tint(0xf5dda4,0xdd903b,raw),'#ffdb95')
        for(let i=0;i<19;i++){
          const a=i*turn,r=86*sqrt(1-i/19)
          toss(cos(a)*r,sin(a)*r,i,()=>{
            c.rotate(a+1.7)
            c.lineCap='round'
            c.beginPath()
            c.moveTo(-81,18)
            c.bezierCurveTo(-50,-28,-23,45*sin(a),5,8)
            c.bezierCurveTo(70,-59,104,1,68,31*cos(a))
            c.lineWidth=13;c.strokeStyle='#8e4b1c68';c.stroke()
            c.lineWidth=10;c.strokeStyle=sheen;c.stroke()
            c.lineWidth=2;c.strokeStyle='#fffcd485';c.stroke()
          })
        }
        if(heat>.38)scallion(-14,2,12,97,110)
      }
      if(has('greens')){
        for(const side of [-1,1])toss(84*side,side*26,14+side,()=>{
          c.rotate(side===1 ? .26 : -1.15)
          c.scale(.57,.61)
          c.translate(-103,-142)
          c.clip(new Path2D('M9 238Q5 222 47 179Q92 141 78 92Q66 40 120 12Q163 26 172 100Q216 113 186 176Q160 200 135 243Q113 302 63 270Q5 295 9 238'))
          paint(c,'choy',103,142,207,285)
          c.fillStyle='#637620';c.globalAlpha=.28*raw;c.fillRect(0,0,207,285)
        })
      }
    }
    function stirPumpkin(toss){
      const soft=unit((heat-.06)/.53)
      const sheen=grad(-25,-18,18,26,'#ffc55380','#d5750f40','#b75e2080')
      const flour=soft<1&&has('flour')&&glaze(0,0,24,['#fff8e8','#fff7dad9','#ffffef00'])
      for(let i=0;i<44;i++){
        const a=i*turn,r=116*sqrt(1-i/44)
        toss(cos(a)*r,sin(a)*r,i,()=>{
          c.rotate(a+soft*.7)
          const w=39+soft*37,h=35+soft*14
          c.globalAlpha=1-soft;roundFood(0,4,w,h,h*.48,'#88381275')
          c.globalAlpha=1
          roundFood(0,0,w,h,5+soft*19,'#db8125')
          c.clip()
          paint(c,'pumpkinFlesh',0,0,w,h)
          c.globalAlpha=soft;oval(0,0,w,h,sheen)
          if(flour&&i%3===0){
            c.globalAlpha=1-soft;oval(0,0,24,21,flour)
          }
        })
      }
      if(soft>0)for(let i=0;i<16;i++){
        const a=i*turn,r=88*sqrt(1-i/16)
        toss(cos(a)*r,sin(a)*r,i,()=>{
          c.rotate(a+1.72);c.globalAlpha=soft
          c.lineCap='round'
          shape('M-39 9Q-7 -14 41 6',null,'#f7a32b9a',22)
          shape('M-31 3Q2 -12 33 0',null,'#ae551f63',6)
          shape('M-24 8Q-3 -2 23 2',null,'#ffdd8085',4)
        })
      }
    }
    function stirFry() {
      const lift = sin(PI*unit(stir)), dx = cos(angle), dy = sin(angle)
      const ingredients = items.filter(({id})=>['egg','shrimp','pea','radish','ham','carrot','chili','apple'].includes(id)||newPalette[id])
      const pile = has('rice')
      const reach = pile ? 122 : 100
      function toss(x,y,i,draw) {
        const depth = (x*dx+y*dy)/150
        const n = lift*(.69+.28*sin(i*1.42)-depth*.28)
        c.save()
        c.translate(x+n*dx*32,y+n*(dy*29-13))
        c.rotate(n*cos(i)*1.7)
        c.scale(1+n*.1,1+n*.1)
        draw()
        c.restore()
      }
      if(dish==='chenDish')stirNoodles(toss)
      if(dish==='bookDish'&&has('pumpkin'))stirPumpkin(toss)
      if(pile){
        const sheet = riceTexture()
        for(let i=0;i<29;i++){
          const r = 111*sqrt(1-i/29), a=i*turn
          toss(cos(a)*r,sin(a)*r,i,()=>{
            c.rotate(a)
            c.drawImage(sheet,(i%5)*160,0,160,160,-40,-40,80,80)
          })
        }
      }
      seed = 4160
      ingredients.forEach((item,k)=>{
        if(dish==='bookDish'&&item.id==='pumpkin')return
        const amount = dish==='homeDish'&&item.id==='radish' ? 28 : item.id==='shrimp' ? 6 : item.id==='chili' ? 9 : item.id==='egg' ? 17 : 14
        for(let i=0;i<amount;i++){
          const a = i*turn+k*1.5, r = reach*sqrt((i+.5)/amount)
          toss(cos(a)*r,sin(a)*r,i+k*12,()=>{
            c.rotate(a*.75)
            const size = .82+.36*rand()
            c.scale(size,size)
            oval(1,3,11,9,'#561f173b')
            garnish(samplePiece(item,i,amount))
          })
        }
      })
      if(char>0){
        c.globalAlpha *= char
        for(let i=0;i<145;i++) {
          const a=i*turn, r=reach*sqrt(rand()), size=3+12*rand()
          oval(cos(a)*r,sin(a)*r,size,size*.68,'#3a140cbb',a)
        }
      }
    }
    function pancake() {
      const phase = unit(flip)*PI, up = sin(phase)
      const shrink = Math.max(.05,Math.abs(cos(phase)))
      const rim = tint(0xd4aa76,0xaa4b14,raw)
      oval(0,9,130-14*up,125*shrink+10,'#3116098c')
      c.save()
      c.translate(0,-38*up)
      c.rotate(.12*up)
      oval(0,7,130,126*shrink+9,rim)
      c.scale(1,shrink)
      seed = (flip>.5 ? !side : side) ? 4411 : 3311
      blob(0,2,130,88,.044,rim)
      c.save()
      c.rotate(seed===4411?Math.PI:0)
      c.globalAlpha=.28+.72*raw
      mealSprite(c,'meals',4,0,144,288,288)
      c.restore()
      const radish = items.find(item=>item.id==='radish')
      c.lineCap = 'round'
      for(let i=0;i<30;i++){
        const a = i*turn, r = 107*sqrt((i+.4)/56)
        c.save()
        c.translate(r*cos(a),r*sin(a))
        c.rotate(a+1.3+rand()*.8)
        const bit=samplePiece(radish,(i*17)%30,30)
        if(bit?.cut==='strip'){
          c.beginPath()
          c.moveTo(-18,1)
          c.quadraticCurveTo(1,-6,20,2)
          c.lineWidth=6
          c.strokeStyle='#ad571839'
          c.stroke()
          c.lineWidth=4
          c.strokeStyle=i%3===0?'#fff8cd92':'#ffffdc54'
          c.stroke()
        }else if(bit && i%2===0)garnish(bit)
        if(radish && i%3===0){
          oval(2,-2,5,3,'#72862b',.52)
          oval(1,-3,3,1,'#c1cc47',.52)
        }
        c.restore()
      }
      items.filter(({id})=>['egg','shrimp','pea','ham','carrot','chili','apple'].includes(id)||newPalette[id])
        .forEach((item,k)=>{
          for(let i=0;i<8;i++){
            const a = i*turn+k*1.8, r = 108*sqrt((i+.5)/8)
            c.save()
            c.translate(r*cos(a),r*sin(a))
            c.rotate(a)
            c.scale(.75,.75)
            garnish(samplePiece(item,i,8))
            c.restore()
          }
        })
      if(char>0) {
        c.globalAlpha *= char
        blob(0,0,127,80,.035,'#39150991')
        for(let i=0;i<45;i++){
          const a=i*turn, r=103*sqrt(rand())
          blob(cos(a)*r,sin(a)*r,5+16*rand(),12,.66,'#2a110ab5')
        }
      }
      c.restore()
    }
    c.save()
    c.scale(1,.8)
    c.beginPath()
    c.arc(0,0,183,0,tau)
    c.clip()
    oil()
    if(kind==='cake') pancake()
    else stirFry()
    c.restore()
  }
  return {drawPanFood,extrasWok,newPanFood,mixNewFood}
}
