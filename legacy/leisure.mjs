import {entries,look,recordFind,trail,tunes,replyMove,runLength} from './fieldbook.mjs'
import {img,sprite} from './artwork.mjs'
import {sound} from './sound.mjs'
import {districtNames,roomNames,roomDistrict,openRoad} from './lanes.mjs'
import {additions} from './town.mjs'
import {advance,log,date} from './engine.mjs'
const node=id=>document.getElementById(id)
const option=(label,icon,run,desc='')=>({label,icon,run,desc})
const gifts=['野花','竹材','明信片','茶叶','糯米糕','山果']
const roomGoal=id=>({kind:'story',area:roomDistrict[id],id:'room:'+id,label:roomNames[id]})
const button=(id,text)=>'<button data-pastime="'+id+'">'+text+'</button>'
const paintIcons=()=>document.querySelectorAll('.leaves canvas').forEach((e,i)=>{
 const c=e.getContext('2d')
 if(img.hobbies)sprite(c,'hobbies',[0,1,2,3,4,6,5,7][i],58,98,104,94)
})
function gallery(s){
 const views=s.town.album.map(({area,day,image,sketch})=>'<figure><img src="'+image+'" alt="柳溪留影"><figcaption>'+districtNames[area]+' · '+(sketch?'写生':'留影')+' · 第 '+(day+1)+' 天</figcaption></figure>')
 return {title:'窗边相册',body:'<div class="film">'+views.join('')+'</div>',sub:views.length?'相册留存最近八幅。选中图片可用浏览器另存。':'相册还空着，先去喜欢的地方拍一张。'}
}
function animal(s,ctx){
 const t=s.town,p=t.pets
 if(!p){
  const away=s.walk.area!=='home'
  const take=(type,name)=>()=>{
   if(t.pets)return
   t.pets={type,name,bond:10,follow:true,fed:-1,visited:[]}
   sound.fx('heart');log(s,name+'跟着我进了院子。')
   ctx.close();ctx.tip(name+'跟上来了。一起去三个不同的地方走走吧。')
  }
  return {title:'院门口的小伙伴',paper:'animals',text:'花卷在老宅打盹，黄豆喜欢跟着邮车跑。老宅有一张空窝，可以带一只回家。',items:away?[option('先回老宅巷','home',()=>ctx.go('home'))]:[
   {...option('领养花卷','heart',take('cat','花卷'),'三花猫 · 散步时会发现野花'),portrait:5},{...option('领养黄豆','heart',take('dog','黄豆'),'小黄狗 · 散步时会叼来竹材'),portrait:4}]}
 }
 const items=[option(p.follow?'让它在家等你':'叫它一起散步','leaf',()=>{p.follow=!p.follow;return p.follow?p.name+'跟上了你的脚步。':p.name+'跑回老宅休息了。'}),
  {label:'添一碗饭',icon:'food',cost:4,time:5,disabled:p.fed===s.days?'今天吃过啦':'',run(){p.fed=s.days;p.bond=Math.min(100,p.bond+7);return p.name+'舔干净了碗底，凑过来蹭了蹭你。'}},
  option('换个小名','book',()=>({title:'小名',body:'<input aria-label="小名" id="petName" maxlength="8" placeholder="给它取个名字">',items:[option('叫它一声','heart',()=>{const name=node('petName').value.trim();if(!name){ctx.tip('写一个名字吧');return}p.name=name;ctx.close();ctx.tip(name+'听见了。')})]}))]
 items[0].portrait=p.type==='cat'?5:4
 items[1].object='糯米糕'
 return {title:p.name,paper:'animals',sub:(p.type==='cat'?'三花猫':'小黄狗')+' · 亲近 '+p.bond+' / 100',text:'今天散步去了 '+p.visited.length+' 处。每到三个不同地方，它会带一份礼物回来。\n'+(p.bond>=65?'一听到你的脚步，它就跑到了门口。':'叫它的名字时，它转过头来看了你一眼。'),items,refresh:()=>animal(s,ctx)}
}
function music(s,ctx,n=0){
 const [name,song]=tunes[n]
 const degrees='宫商角徵羽'
 const mount=()=>{
  const root=node('tuning'),score=node('score'),result=node('melody')
  let notes='',done=false
  function hear(i){sound.fx('string'+i)}
  function draw(){score.innerHTML=[...song].map((v,i)=>'<i class="'+(i<notes.length?'hit':i===notes.length?'now':'')+'">'+degrees[v-1]+'</i>').join('')}
  function press(k){
   if(k==='demo'){[...song].forEach((d,i)=>setTimeout(()=>{if(root.isConnected)hear(d)},i*350));return}
   hear(k);if(done)return
   notes=song.startsWith(notes+k)?notes+k:k===song[0]?k:''
   draw()
   result.textContent=notes?'已接上 '+notes.length+' / '+song.length:'音跑远了，再从头试试。'
   if(notes===song){
    done=true;advance(s,20)
    const learned=s.town.music
    if(!learned.includes(n)){
     learned.push(n);s.bag[gifts[n]]=(s.bag[gifts[n]]||0)+1
     result.textContent='学会了《'+name+'》。听众留下'+gifts[n]+'。'
     log(s,result.textContent)
    }else result.textContent='一曲弹完，心慢慢静了下来。'
    s.mood=Math.min(100,s.mood+7);ctx.save()
   }
  }
  root.onclick=e=>{const k=e.target.closest('button')?.dataset.key;if(k)press(k)}
  root.onkeydown=e=>{if(!e.repeat&&/^[1-5]$/.test(e.key))press(e.key)}
  root.focus({preventScroll:true});draw()
 }
 return {title:name,sub:'循着谱子拨弦，也可以按数字 1 到 5。',mount,body:'<div id="tuning" tabindex="-1"><div id="score"></div><div class="strings">'+[...degrees].map((d,i)=>'<button data-key="'+(i+1)+'">'+d+'<small>'+(i+1)+'</small></button>').join('')+'</div><button data-key="demo">听一遍</button><p id="melody" aria-live="polite">试着接完这一小段。</p></div>'}
}
function boardGame(s,ctx){
 return {title:'茶桌上的五子棋',sub:'你执黑先行。横竖斜向连成五子即胜。',body:'<div id="board">'+Array.from({length:81},(_,i)=>'<button data-cell="'+i+'" aria-label="第'+(Math.floor(i/9)+1)+'行第'+(i%9+1)+'列"></button>').join('')+'</div><p class="sub" id="boardNote">轮到你落子</p>',mount(){
  const board=Array(81).fill(0),grid=node('board'),note=node('boardNote')
  let over=false
  function move(i,side){
   board[i]=side;sound.fx('wood')
   grid.children[i].className=side===1?'black':'white'
   if(runLength(board,i,side)<5&&board.includes(0))return
   over=true
   const line=runLength(board,i,side)>=5?(side===1?'你赢了，茶客送来一包茶叶。':'对方先连上五子。下局记得防斜线。'):'和局，天色刚好。'
   if(side===1&&runLength(board,i,side)>=5)s.bag.茶叶=(s.bag.茶叶||0)+1
   s.town.matches++;advance(s,30);s.mood=Math.min(100,s.mood+5);log(s,line);note.textContent=line;ctx.save()
  }
  grid.onclick=e=>{
   const i=Number(e.target.dataset.cell)
   if(over||!Number.isInteger(i)||board[i])return
   move(i,1)
   if(!over)move(replyMove(board),2)
  }
 }}
}
const readings=[
 ['理发铺的转灯','许多年以前，巷口还没有路灯。理发师换过三次门面，没换过那只旋转的玻璃灯。\n\n晚自习散场，远远地认出一抹红一抹蓝，就知道再走二百步能到家。\n\n退休时他说，那只灯其实早就坏了。晚饭过后，他坐门口看书，翻一页，就伸手把它拨半圈。'],
 ['写在袋子上','小时候去打酱油，带一只玻璃瓶和一张小纸条。奶奶总写“照旧”。\n\n后来那家店的柜台拆了，纸条还夹在秤底。一把捋出来，有好几家都写着“照旧”。\n\n卖酱油的婶子看一眼笔迹，把甜的、咸的、颜色浅的，一家一家分了出来。'],
 ['山上的演出','下乡的戏班在山路上坏了车。等来修车师傅，已经赶不上那天晚上的戏。\n\n于是他们把大灯打开，在山坡上唱了一折。师傅躺在车底听完，满手油，不好拍掌。\n\n车灯一明一灭。那天的谢幕，足足亮了十几回。'],
 ['有空再见','几年前我告别一个朋友，说有空再见。那段时间我把日历排得密不透风，误以为忙完就会有空。\n\n后来有一天收到一封邀请，时间是下周三半天，地点和事情都没填。\n\n我打电话问。他说，先把有空这件事定下来。']
]
export function leisure(s,ctx){
 const t=s.town,subject=look(s),pet=t.pets
 const cards=[['取景',subject&&!t.finds.includes(subject)?'有新发现':'拍眼前的景',()=>ctx.frame(false)],['写生','在风景上落笔',()=>ctx.frame(true)],
  ['琴谱',t.music.length+' / '+tunes.length+' 首',()=>({title:'柳溪小调',paper:'handnotes',items:tunes.map(([name,song],i)=>({...option(name,'music',()=>music(s,ctx,i),t.music.includes(i)?'已学会':song.length+' 个音'),portrait:2}))})],
  ['对弈',t.matches+' 局',()=>boardGame(s,ctx)],['相伴',pet?'亲近 '+pet.bond:'领养猫或狗',()=>animal(s,ctx)],
  ['相册',t.album.length+' 幅',()=>gallery(s)],['读书','四篇乡间短笺',()=>({title:'窗下读本',paper:'handnotes',items:readings.map(([title,text])=>option(title,'book',()=>({title,text})))})],
  ['图鉴',t.finds.length+' / '+entries.length,()=>({title:'柳溪图鉴',sub:'同一地点，白天和傍晚六点以后各有一件观察物。每季下午三点前后，都能在河埠钓到不同的鱼。',text:trail(s)})]]
 const body='<div class="leaves">'+cards.map(([label,desc],i)=>button(i,'<canvas width="116" height="100"></canvas><b>'+label+'</b><small>'+desc+'</small>')).join('')+'</div>'
 const rooms=['attic','studio','greenhouse','reading','observatory','cinema','theatre'].filter(id=>openRoad(s,roomDistrict[id]))
 return {title:'闲来小住',paper:'pastimes',eyebrow:districtNames[s.walk.area]+' · '+date(s).season+'日',sub:subject?'眼前可记录「'+subject+'」。用相机留下这趟路。':'在屋里也能拍下今天。到屋外寻找新的图鉴。',body,refresh:()=>leisure(s,ctx),mount(){
  paintIcons()
  document.querySelector('.leaves').onclick=e=>{
   const b=e.target.closest('button');if(!b)return
   const spec=cards[+b.dataset.pastime][2]()
   if(spec)ctx.show(spec)
  }
 },items:[option('老宅与镇上去处','home',()=>({title:'推门走走',paper:'destinations',items:rooms.map(id=>{
  const locked=additions[id]&&!t.works[id]
  return option((locked?'修缮':'去')+roomNames[id],'pin',()=>ctx.go(roomGoal(locked?'home':id)),locked?'到老宅室内找对应的门，备好材料再开工。':additions[id]?.[1]||districtNames[roomDistrict[id]])
 })})),option('一起修镇子','work',ctx.projects,'到本地木料堆出工，桥、廊和水渠都会影响今后的生活')]}
}
// 以实际游戏画面为底稿。保存时仅保留小图，不把整张画布写进每个存档。
export function frameScene(s,source,layer,sketch,done){
 const paper=document.createElement('canvas'),w=paper.width=800,h=paper.height=550
 const c=paper.getContext('2d'),scale=Math.max(w/source.width,h/source.height)*1.06
 let x=(w-source.width*scale)/2,y=(h-source.height*scale)*(source.height>source.width?.56:.43),ink='#594433',pen=null,strokes=0
 const heading=sketch?'沿着眼前的景物画几笔':'拖动画面取景，定格此刻'
 layer.innerHTML='<div role="dialog" class="easel"><p>'+heading+'</p><div id="mount"></div><div class="brushTools">'+(sketch?['#594433','#b15236','#4c7664','#c59946'].map(color=>'<button data-color="'+color+'" style="background:'+color+'" aria-label="换颜色"></button>').join('')+button('reset','重画'):'')+button('quit','收起')+button('save',sketch?'落款':'拍下')+'</div></div>'
 node('mount').append(paper)
 function draw(){
  c.drawImage(source,x,y,source.width*scale,source.height*scale)
  if(sketch){c.fillStyle='#ffefd1cf';c.fillRect(0,0,w,h)}
 }
 draw()
 const point=e=>{const box=paper.getBoundingClientRect();return [(e.clientX-box.left)*w/box.width,(e.clientY-box.top)*h/box.height]}
 paper.onpointerdown=e=>{pen=point(e);paper.setPointerCapture(e.pointerId)}
 paper.onlostpointercapture=()=>pen=null
 paper.onpointermove=e=>{
  if(!pen)return
  const [a,b]=point(e)
  if(sketch){
   c.lineCap='round';c.lineWidth=2.6+5*e.pressure;c.strokeStyle=ink
   c.beginPath();c.moveTo(...pen);c.lineTo(a,b);c.stroke();strokes++
  }else{
   x=Math.max(w-source.width*scale,Math.min(0,x+a-pen[0]));y=Math.max(h-source.height*scale,Math.min(0,y+b-pen[1]));draw()
  }
  pen=[a,b]
 }
 layer.querySelector('.brushTools').onclick=e=>{
  if(e.target.dataset.color)ink=e.target.dataset.color
  const act=e.target.dataset.pastime
  if(act==='quit')done('')
  if(act==='reset'){draw();strokes=0}
  if(act!=='save')return
  if(sketch&&!strokes){layer.querySelector('p').textContent='请先在纸上画上几笔。';return}
  const thumb=document.createElement('canvas')
  thumb.width=248;thumb.height=170
  thumb.getContext('2d').drawImage(paper,0,0,248,170)
  let image=thumb.toDataURL('image/jpeg',.72)
  if(image.length>23500)image=thumb.toDataURL('image/jpeg',.38)
  if(image.length>23500){layer.querySelector('p').textContent='画面太大，换个角度试试。';return}
  sound.fx(sketch?'letter':'shutter')
  s.town.album.unshift({area:s.walk.area,day:s.days,image,sketch})
  s.town.album.length=Math.min(8,s.town.album.length)
  const note=recordFind(s,look(s))
  const text=(sketch?'写生':'留影')+'收入相册。'+note
  log(s,text);advance(s,sketch?20:5);s.mood=Math.min(100,s.mood+3)
  done(text)
 }
}
