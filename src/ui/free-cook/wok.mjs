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
      roundFood(0,5,81,56,8,temp>.81?'#81371f':'#b8762e','#92461d',2.6)
      roundFood(0,-3,81,53,7,grad(-25,-29,14,22,'#fff7c7',dipped?'#ffc944':'#fff2c7',temp>.47?'#d37a1e':'#f5be55'),temp>.5?'#ac5a1e':'#e1a145',3)
      roundFood(0,-4,71,45,7,'#fff4bf75','#fff1b0',2.6)
      for(let j=0;j<31;j++){
        const dx=Math.sin(j*4.8)*29,dy=Math.cos(j*5.4)*17-3
        oval(dx,dy,1.7+j%5,1+j%3,j%3===1?'#fff8c090':temp>.38?'#d88b2888':'#cc921641',j)
      }
      if(temp>.28){
        c.globalAlpha=Math.min(1,(temp-.28)*2)
        for(let i=0;i<6;i++)shape('M-29 '+(i*7-23)+'q12 -3 20 0t23 1l10 -1',null,'#ac57155c',1+i%3)
      }
      if(temp>.85)roundFood(0,-3,81,53,7,'#56250c77')
    })
  }
  function pumpkinRound(x,y,s,temp){
    at(x,y,0,()=>{
      c.scale(s,s)
      oval(0,7,66,51,'#aa5514',0,'#8b3d0b',3)
      oval(0,-2,66,51,grad(-25,-57,9,49,'#fff291','#ffc027','#de7315'),0,temp>.43?'#bc5c0f':'#f4ad1f',4)
      oval(-1,-4,58,44,'#ffaf24',0,'#ffe778',2.5)
      for(let i=0;i<88;i++){
        const a=i*2.4,r=Math.sqrt(i/89)
        const x=r*53*Math.cos(a),y=r*39*Math.sin(a)-4
        oval(x,y,3+i%6,2+i%3,i%3?'#ffe08566':temp>.48?'#c55d1173':'#ffcf486a',a)
        if(i%5===2)oval(x-1,y-1,5,2,'#fff0ad',a,'#c57224',.8)
      }
      if(temp>.85)oval(0,0,63,50,'#7b280679')
    })
  }
  function wokMorsel(id,h,n){
    if(id==='tomato'){
      shape('M-35 -8Q-4 29 31 -12Q27 31 -2 31Q-28 30 -35 -8Z','#c43416','#97301a',2)
      shape('M-35 -10Q-6 -28 30 -16Q29 23 -1 23Q-28 22 -35 -10Z',grad(-18,-14,17,24,'#ffab49','#f74a23','#e52e0c'),'#bc401c',2)
      shape('M-28 -7Q-8 25 19 -6M-8 -12Q-1 8 14 7',null,'#ffbd6c',3.3)
      for(let i=0;i<5;i++)oval(-18+i*8,Math.sin(i*1.9)*6-3,3.2,1.8,'#ffe097',i)
    }else if(id==='egg'){
      shape('M-31 7Q-40 -5 -23 -13Q-17 -31 5 -21Q27 -30 30 -8Q41 9 22 13Q19 26 4 20Q-14 34 -31 7Z',grad(-5,-22,15,16,'#fffbd2','#ffd54b','#f6a529'),'#c87717',2)
      shape('M-27 -3Q-12 -17 0 -10T21 -14M-5 8Q12 -1 19 4',null,'#fff6b5',6)
    }else if(id==='chicken'){
      shape('M-17 -10L5 -16 19 -6 16 13 -3 18 -17 9Z',h>.38?'#c4752e':'#e5977d','#844627',2)
      shape('M-17 -10L4 -17Q26 -12 16 1L-2 8Q-15 5 -17 -10Z',grad(-12,-12,12,2,'#fff2b6',h>.4?'#ecaa58':'#ffc2a3'))
      shape('M-10 -8L3 -12M-7 -3L4 -6',null,'#fff2bd',2.1)
      if(n%2===0)oval(11,0,4,2,'#b66827',.34)
    }else if(id==='pea'){
      oval(0,0,12,11,grad(-5,-10,5,9,'#d7ed72','#8aca44','#3e801c'),0,'#44701f',1.6)
      oval(-2,-5,5.1,2.9,'#edf5a1',-.28)
    }
  }
  function stirPlate(key,hot,stir=0,angle=0,fixed=false){
    const tomato=key==='tomatoEgg',xRadius=tomato?109:122,yRadius=tomato?78:94
    oval(0,6,135,96,tomato?'#e75320b5':'#6b350d66')
    const count=tomato?31:75
    for(let n=0;n<count;n++){
      const a=n*2.4,r=Math.sqrt(1-(n+.5)/count),dx=r*xRadius*Math.cos(a),dy=r*yRadius*Math.sin(a)
      const v=stir*(18+12*Math.sin(n*4.3)),id=tomato?(n%2?'egg':'tomato'):(n%3?'pea':'chicken')
      at(dx+Math.cos(angle)*v,dy+Math.sin(angle)*v-12*stir,n*2.73+stir*.92,()=>{
        const scale=.85+.21*Math.cos(7*n)
        c.scale(scale,scale)
        oval(0,4,tomato?25:17,tomato?21:14,'#72371470')
        wokMorsel(id,hot,n)
      })
    }
    if(fixed||hot>.4)scallion(0,0,16,112,79)
  }
  function stoveSides(){
    const extra=scene.items.filter(it=>!recipes[activeMeal()].key.includes(it.id)&&category(it.id)===1)
    extra.forEach((it,k)=>{
      for(let i=0;i<8;i++){
        const a=(i+k/2)*Math.PI/4,r=75+i*7
        at(Math.cos(a)*r,Math.sin(a)*r*.79,a,()=>{
          if(newPalette[it.id])smallGarnish(it.id,it.cut)
          else if(it.id==='pea'||it.id==='egg')wokMorsel(it.id,.62,i)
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
  function panArrangement(key,h,fixed){
    if(key==='eggTofu'){
      const points=[[-76,-65,-.31],[5,-69,.1],[84,-47,.22],[-88,4,.17],[-6,-5,-.24],[81,21,-.1],[-48,65,-.3],[38,75,.19]]
      for(const [x,y,a]of points)tofuPiece(x,y,a,h)
      if(fixed||h>.48)scallion(2,2,26,99,71)
    }else{
      pumpkinRound(-67,-36,1,h);pumpkinRound(64,-35,1,h);pumpkinRound(1,49,1.12,h)
    }
  }
  function drawWokDish(key){
    if(recipes[key].method==='rice')stirPlate(key,.69,0,0,true)
    else panArrangement(key,.71,true)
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
      panArrangement(key,p.flip>.5?p.heat[1-p.side]:h,false)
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
      const base = tint(rich ? 0xcaa07a : 0xf3d4a0, rich ? 0xbe6a28 : 0xedb94a, color)
      const top = [tint(0xfffcde,rich ? 0xffcf8c : 0xffec95,color),
        tint(0xf6e8c7,rich ? 0xf4a759 : 0xffcc51,color),
        tint(0xfff8d3,rich ? 0xe29041 : 0xf0a52d,color),base]
      seed = 1807
      for(let i=0;i<5;i++) {
        const x=40+i*80, y=40, r=30+rand()*3
        oval(x,y+4,r+2,r,'#441d1670',0,layer)
        oval(x,y,r,r,base,0,layer)
        for(let j=0;j<40;j++){
          const a = j*turn, l = r*sqrt(j/40), theta = rand()*PI
          const xx=x+cos(a)*l, yy=y+sin(a)*l, size=4.7+rand()*2.8
          oval(xx,yy+1.4,size+.4,3.6,'#792e0c75',theta,layer)
          oval(xx,yy,size,3.3,top[Math.floor(rand()*4)],theta,layer)
          if(j%2===0) oval(xx-1,yy-1,size*.63,1.4,'#ffffe782',theta,layer)
        }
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
      if(id==='egg') {
        blob(0,2,13,11,.62,'#b4671d')
        blob(0,0,12,11,.56,'#fff1b0')
        blob(-1,-1,10,11,.55,tint(0xffb61d,0xf39a0c,raw))
        oval(-3,-4,5,2,'#ffea64',-.45)
        oval(5,2,3,3,'#ffd840')
        return
      }
      if(id==='pea'){
        oval(0,1,9,9,'#534b18')
        oval(0,0,8.5,8.5,glaze(-3,-4,13,['#ddf584','#7bb831','#3f741c']))
        oval(-3,-4,3,1.8,'#f6ffbd',-.5)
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
        const amount = item.id==='shrimp' ? 6 : item.id==='chili' ? 9 : item.id==='egg' ? 17 : 14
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
      blob(0,0,127,88,.04,glaze(-22,-27,149,[
        tint(0xfff6d9,0xffdf80,raw),tint(0xfbeab9,0xffb640,raw),tint(0xe8cc89,0xc1671c,raw)]))
      for(let i=0;i<98;i++){
        const a = i*turn, r=115*sqrt(rand()), s=rand()
        const x = r*cos(a), y=r*sin(a)
        blob(x,y,2+s*10,9,.93,tint(0xf2d9a1, s>.6 ? 0xc76a1a : 0xe88c23,raw))
        oval(x-2,y-2,1+s*4,1+s*1.5,'#fff0a991',a)
      }
      const radish = items.find(item=>item.id==='radish')
      c.lineCap = 'round'
      for(let i=0;i<56;i++){
        const a = i*turn, r = 107*sqrt((i+.4)/56)
        c.save()
        c.translate(r*cos(a),r*sin(a))
        c.rotate(a+1.3+rand()*.8)
        const bit=samplePiece(radish,(i*17)%56,56)
        if(bit?.cut==='strip'){
          c.beginPath()
          c.moveTo(-18,1)
          c.quadraticCurveTo(1,-6,20,2)
          c.lineWidth=6
          c.strokeStyle='#ad571839'
          c.stroke()
          c.lineWidth=4
          c.strokeStyle=i%3===0?'#fff8cdad':'#ffffdc72'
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
  return {drawWokDish,drawPanFood,extrasWok,newPanFood,mixNewFood}
}
