import {propCaptions as labels} from '../data/trip-objects.mjs'
import {drawCrop,sprite} from '../shared/artwork.mjs'

// 与修窗、灶台同一套水粉图集。热区和插画共用 800 × 480 逻辑坐标。
const ink='#513c2a', umber='#8a5939', red='#a0472e', pine='#39574a'
function local(c,x,y,rotation,fn){
  c.save();c.translate(x,y);c.rotate(rotation);fn();c.restore()
}
function shade(c,fn,r=12){
  c.save();c.shadowColor='#36241885';c.shadowBlur=r;c.shadowOffsetY=r*.6;fn();c.restore()
}
function wash(c,x,y,w,h,light,dark){
  const tone=c.createLinearGradient(x,y,x+w,y+h)
  tone.addColorStop(0,light);tone.addColorStop(1,dark)
  return tone
}
function box(c,x,y,w,h,color,r=4,edge){
  c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill()
  if(edge){c.strokeStyle=edge;c.lineWidth=2;c.stroke()}
}
function oval(c,x,y,w,h,col){
  c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fillStyle=col;c.fill()
}
function path(c,d,fill,line,w=3){
  const p=new Path2D(d)
  if(fill){c.fillStyle=fill;c.fill(p)}
  if(line){c.strokeStyle=line;c.lineWidth=w;c.stroke(p)}
}
function text(c,s,x,y,size,tone=ink,face='"KaiTi","STKaiti",serif'){
  c.fillStyle=tone;c.font='bold '+size+'px '+face;c.textAlign='center';c.textBaseline='middle';c.fillText(s,x,y)
}
function cue(c,x,y,angle=0){
  local(c,x,y,angle,()=>{
    for(const [tone,w] of [['#6841259d',14],['#fffce3',7]])path(c,'M-19 -10L0 6L19 -10',null,tone,w)
  })
}
function grain(c){
  c.save();c.globalCompositeOperation='multiply';c.globalAlpha=.24
  drawCrop(c,'materials',632,2,616,620,0,0,800,480);c.restore()
}
function wood(c){
  drawCrop(c,'materials',635,635,608,460,0,0,800,480)
  c.fillStyle=wash(c,0,0,800,480,'#fff3bb41','#5935234a');c.fillRect(0,0,800,480)
}
function desk(c){
  drawCrop(c,'rooms',5,0,750,216,0,0,800,194)
  drawCrop(c,'materials',634,635,607,357,0,190,800,290)
  c.fillStyle=wash(c,0,0,800,480,'#3b293a70','#49241995');c.fillRect(0,0,800,480)
}
function pond(c,v){
  drawCrop(c,'activities',2,2,1248,621,0,0,800,480)
  const p=v.step===0?v.progress:1,q=v.step===1?v.progress:0
  const x=407+198*p-344*q,y=335-74*p+92*q
  const boatX=605-344*q,boatY=261+92*q-10*p
  for(let i=0;i<3;i++){
    c.beginPath();c.ellipse(boatX,boatY+17,68+19*i,10+i*7,-.03,0,Math.PI*2)
    c.lineWidth=3;c.strokeStyle='#fff2bcb3';c.stroke()
  }
  local(c,x,y,Math.atan2(y-490,x-61),()=>{
    const length=Math.hypot(y-490,x-61)+40
    box(c,-length,8,length,15,'#3a342e45',8)
    box(c,-length,-8,length,15,wash(c,0,-8,0,14,'#e1ce73','#75572d'),8,'#5d492e')
    for(let i=48;i<length;i+=115){
      box(c,-i,-9,9,18,'#68522b',4);box(c,3-i,-8,4,15,'#baaf5a',4)
    }
    path(c,'M-6 -1Q32 -2 21 -19',null,'#483825',7)
  })
  local(c,boatX,boatY,-.07,()=>{
    shade(c,()=>path(c,'M-87 -19L81 -19L47 22L-47 22Z','#e9d7ad','#9b835f'))
    path(c,'M-50 -17L0 -69L42 -17Z','#fff9dc',umber)
    path(c,'M0 -69L42 -17L6 -11Z','#e1c699')
    path(c,'M-87 -19L50 22H-47Z','#fff7db','#bc9e74')
    path(c,'M81 -19L-44 22H47Z','#f7e6c6','#ba986b')
  })
  local(c,664,253,-.2,()=>{
    path(c,'M1 9L-50 -30C-6 -67 104 -39 101 6C97 52 -31 62 -83 8Q-85 -10 -75 -12Z',wash(c,-30,-39,26,80,'#b4bc76','#5f773d'),'#586e38')
    for(let j=-1;j<5;j++)local(c,1,5,j*.72,()=>path(c,'M0 0L49 5',null,'#dfde926e',2))
  })
  const pos=v.step===0?(1-p):q
  if(pos<.96||!v.step)cue(c,v.step===0?489:426,v.step===0?236:339,v.step===0?-1.96:1.36)
}
function stamp(c,kind){
  if(kind==='cargo')path(c,'M-22 6C-24 -4 -39 -7 -38 -30C-37 -70 24 -66 30 -34C35 -9 14 -5 10 12L-22 9M-19 17L6 19M-16 26L4 27M-12 33L-5 34M-6 2L-15 -20L4 -17L1 2M-57 -35L-69 -35M-37 -68L-43 -77M3 -75L7 -87M36 -58L47 -68M48 -17L60 -15',null,ink,6)
  else if(kind==='leaf')path(c,'M-26 27Q-12 -15 33 -40M-19 10Q-52 -37 43 -55Q40 30 -19 10',null,ink,7)
  else path(c,'M-55 -13Q-7 -82 53 -13Q28 -21 19 -8Q0 -21 -18 -9Q-37 -20 -55 -13ZM-3 -49V20Q-4 50 -26 31',null,ink,6)
}
function parcel(c,x,y,id,dy){
  local(c,x,y+dy,id==='leaf'?-.036:id==='cargo'?.022:-.02,()=>{
    shade(c,()=>box(c,-105,-49,210,154,wash(c,-100,-54,210,154,'#dcb374','#ad7043'),4,'#755438'),16)
    path(c,'M-105 -49L-84 -103L85 -103L105 -49Z','#edc891','#795538')
    path(c,'M-12 -103L-17 -49V103H23V-49L17 -103Z','#b57e3d97','#ac6f3766')
    path(c,'M2 -103L1 -53V-35M-98 -45H99',null,'#60361483')
    for(let i=0;i<8;i++)box(c,-93+4*i,84,i%2?2:3,11,'#644727',0)
    local(c,34,33,id==='cargo'?.24:-.08,()=>stamp(c,id))
    path(c,'M-106 -3H104M-106 0H104',null,'#f5e4bf',3)
    path(c,'M-30 -103L-44 -49V106',null,'#fae6be',5)
    box(c,-90,25,57,29,'#fff1d8',2);text(c,labels[id+'Number'],-62,41,22)
  })
}
function cargo(c,v){
  drawCrop(c,'rooms',10,510,735,277,0,0,800,278)
  drawCrop(c,'materials',638,640,602,343,0,250,800,230)
  sprite(c,'furniture',3,615,243,189,228)
  sprite(c,'furniture',7,110,183,130,142)
  c.fillStyle='#61423056';c.fillRect(0,0,800,480)
  for(const [i,id] of ['umbrella','leaf','cargo'].entries())parcel(c,146+254*i,193,id,id===v.active?-63*v.progress:0)
  local(c,385,388,-.036,()=>{
    shade(c,()=>box(c,-244,-62,488,124,'#f7eac5',5))
    box(c,-236,-53,472,106,'#fff4dc',1,'#c09d6a')
    text(c,labels.waybill,-60,-20,34,pine)
    text(c,labels.destination,-60,22,29)
    path(c,'M104 -51V51',null,'#c89e71')
    local(c,169,8,.22,()=>{c.scale(.76,.76);stamp(c,'cargo')})
  })
}
function slips(c,v){
  drawCrop(c,'activities',0,628,1254,622,0,0,800,480)
  const p=v.step?1:v.progress
  // 餐桌上两张截屏向中间靠齐，原先挡住的字在第二张图移开后露出。
  for(const side of [-1,1]){
    const left=side<0,color=left?'#437b78':'#ae6947'
    const x=400+side*(111+80*p),y=243+side*54*(1-p)
    local(c,x,y,side*.09*(1-p),()=>{
      shade(c,()=>box(c,-182,-132,364,264,'#fff8e9',20))
      box(c,-182,-132,364,68,color,[20,20,0,0])
      text(c,left?labels.arrival:labels.hotel,0,-97,32,'#fff8e9')
      if(p>.97)box(c,left?-1:-21,-30,left?46:43,51,'#ffdb96')
      text(c,left?labels.station:labels.branch,0,-4,left?44:40)
      c.setLineDash([9,5]);path(c,'M-167 42H166',null,'#ab875a80',2);c.setLineDash([])
      text(c,left?labels.arrivalTime:labels.walk,0,88,34,umber)
    })
  }
  if(!v.step&&p<.18){
    cue(c,640,433,Math.PI)
    box(c,71,373,219,62,'#402719b5',28)
    text(c,labels.return,181,405,34,'#fff9e9')
  }
}
function phone(c,contacts){
  wood(c)
  local(c,35,319,-.27,()=>{box(c,-80,-157,160,345,'#dcb280');path(c,'M-10 -157V176',null,'#a9714199',25)})
  shade(c,()=>box(c,67,18,666,444,'#483834',57,'#ebc898'),22)
  box(c,72,21,656,436,'#2f302b',52)
  c.save()
  c.beginPath();c.roundRect(88,37,624,403,38);c.clip()
  drawCrop(c,'activities',10,0,1210,612,88,37,624,403)
  c.fillStyle=wash(c,0,0,0,440,'#fff7dd67','#18383050');c.fillRect(88,37,624,403)
  box(c,336,48,128,13,'#292d25',9)
  for(let i=0;i<4;i++)box(c,614+i*10,71-i*4,7,6+i*4,pine,1)
  box(c,662,57,26,19,'#fff5d9',3,pine);box(c,665,60,17,13,pine,2)
  c.restore()
  if(contacts.length){
    for(const item of contacts){
      box(c,item.x-82,268,164,48,'#24372de6',25)
      text(c,item.label,item.x,293,34,'#fffaeb')
    }
  }else{
    box(c,181,154,438,95,'#24372dd9',17);text(c,labels.empty,400,203,37,'#fff8d9')
  }
  box(c,248,346,304,69,'#fff4d5',35);text(c,labels.pocket,400,382,36,pine)
}
export function lamp(c,x,y,k,lit,tilt=0){
  local(c,x,y,tilt,()=>{
    c.scale(k,k)
    if(lit){
      const halo=c.createRadialGradient(0,-176,0,0,-181,303)
      halo.addColorStop(0,'#fff7af');halo.addColorStop(.4,'#ffda77a6');halo.addColorStop(1,'#f4a23900')
      oval(c,0,-174,312,320,halo)
      path(c,'M-117 -169L-200 13Q0 46 206 12L117 -169Z','#fff6be47')
    }
    oval(c,9,12,120,25,'#482d2271')
    oval(c,0,-4,95,23,'#633c23')
    oval(c,0,-12,94,21,wash(c,0,-32,4,64,'#e9be74','#ad764e'))
    oval(c,0,-17,78,15,'#f1cf85')
    oval(c,0,-23,35,10,'#765439')
    box(c,-14,-205,28,183,wash(c,-14,0,24,0,'#825233','#ffc37b'),5,'#744623')
    for(let i=0;i<3;i++)box(c,-20,-54+i*9,40,8,'#a26b37',4,'#6d4326')
    box(c,47,-33,21,19,lit?'#bc6742':'#39554a',6,'#694232')
    oval(c,58,-31,10,3,lit?'#f9dc9c':'#83a078')
    oval(c,0,-287,9,13,'#884b25')
    const shade='M-72 -278Q0 -299 72 -278L127 -170Q0 -138 -127 -170Z'
    path(c,shade,wash(c,0,-288,0,143,lit?'#f5b958':'#cca06c',lit?'#fff9c9':'#f4daa4'),'#694328')
    for(let i=-4;i<=4;i++)local(c,i*15,-271,0,()=>{
      c.rotate(-i*.09);box(c,0,1,3,96,'#b17b3a55')
    })
    path(c,'M-72 -278Q0 -299 72 -278M-121 -178Q0 -148 121 -178',null,'#8c5336',6)
    oval(c,0,-169,125,14,lit?'#fff8cd':'#c9975e')
    oval(c,0,-161,27,14,lit?'#fffdea':'#dbc59a')
    box(c,62,-172,34,8,'#faedd088',1)
    path(c,'M-6 -13Q-49 -67 -103 -24T-237 -10',null,'#543624',5)
  })
}
function books(c,x,y,rot){
  local(c,x,y,rot,()=>{
    const colors=['#485d54','#c6ab71','#aa5c43','#5f8385']
    colors.forEach((color,i)=>local(c,(i%2)*7,54-i*32,(i%3-1)*.05,()=>{
      shade(c,()=>box(c,-79,-53,158,96,color,6),6)
      box(c,-73,18,152,20,'#f6dfb2',3)
      path(c,'M-64 23H67M-61 30H74',null,'#a4855066',1)
      box(c,-78,-66,157,82,color,4,'#663b29')
      path(c,'M-63 -61V9',null,'#41342667',3)
      if(i===3){box(c,-41,-44,106,39,'#f4e7bd',2);text(c,labels.book,10,-24,26,pine)}
    }))
  })
}
function sweater(c,x,y,rotation){
  local(c,x,y,rotation,()=>{
    const outline='M-97 -61Q-116 -109 -81 -125L-36 -137Q0 -101 36 -137L81 -125Q117 -107 97 -61L92 86Q95 110 71 115L-77 115Q-98 110 -95 81Z'
    path(c,outline,wash(c,-67,-98,128,262,'#ded8bc','#847c6e'),'#66564b',4)
    c.save();c.clip(new Path2D(outline))
    for(let i=-10;i<=10;i++){
      for(let j=-8;j<=7;j++){
        local(c,i*13,j*19,0,()=>path(c,'M-4 -9L0 1L5 -9',null,'#65635451',4))
      }
    }
    c.restore()
    for(const d of [-1,1])local(c,d*53,-5,d*.69,()=>{
      shade(c,()=>box(c,-32,-122,64,207,'#bcb8a6',29,'#726959'),5)
      box(c,-32,46,64,44,'#a59f8f',7,'#777064')
      for(let i=-3;i<=3;i++)path(c,'M'+(i*8)+' 49l0 38',null,'#7269597a')
    })
    path(c,'M-39 -133Q0 -94 39 -133',null,'#837769',13)
  })
}
function unbox(c,v){
  desk(c)
  if(v.step<4){
    const leaving=v.step===3?v.progress:0
    local(c,-390*leaving,0,0,()=>{
      path(c,'M122 144L62 32H729L672 144Z','#d3a064','#76472d',5)
      box(c,103,138,594,267,'#755036',3,'#cc9858')
      path(c,'M103 138L-86 252L-33 446L103 400ZM697 138L878 235L834 428L697 400Z','#d1a467','#684024')
      if(v.step===3){box(c,343,167,68,184,'#563a2b');oval(c,377,344,108,33,'#563a2b')}
      if(v.step<3)sweater(c,398+125*(v.step===2?v.progress:0),253-320*(v.step===2?v.progress:0),.05)
      if(!v.removed.has('left'))books(c,201,252-324*(v.active==='left'?v.progress:0),-.064)
      if(!v.removed.has('right'))books(c,593,251-312*(v.active==='right'?v.progress:0),.08)
      path(c,'M104 391H696L793 501H18Z','#e1af79','#795234',4)
      if(v.step===3){
        box(c,549,332,195,37,'#fff1bf72',24)
        cue(c,637,286)
      }
    })
    if(v.step===3)lamp(c,388+171*leaving,364,.68+.4*leaving,false,-.07+.1*leaving)
    else if(v.step===2)cue(c,398,71,Math.PI)
    else for(const [id,x] of [['left',193],['right',597]])if(!v.removed.has(id))cue(c,x,86,Math.PI)
  }else{
    books(c,166,296,-.043)
    lamp(c,514,385,1.15,!!v.finished,.048)
    cue(c,586,298)
  }
}
function ticket(c,w,h,paper){
  const x=-w/2,y=-h/2
  shade(c,()=>box(c,x,y,w,h,paper?'#dcb580':'#f8e8cb',6))
  if(paper){
    for(let i=0;i<w;i+=13)box(c,x+i,y,2,h,'#775a2f2b',0)
    path(c,'M'+x+' '+y+'l'+w+' '+h,null,'#8766404b',2)
  }else{
    box(c,x,y,w,h*.23,'#a65c43',[6,6,0,0])
    text(c,labels.ticketTitle,0,y+h*.12,Math.min(32,h*.16),'#fff6da')
    text(c,labels.route,0,y+h*.47,Math.min(42,w/8))
    c.setLineDash([10,5]);path(c,'M'+x+' '+h*.18+'h'+w,null,umber,2);c.setLineDash([])
    for(let i=0;i<24;i++)box(c,x+w*.23+w*.023*i,y+h*.76,w*.009*(1+i%2),h*.14,umber,0)
  }
}
function fold(c,v){
  desk(c)
  if(v.step===0){
    lamp(c,391,205,.59,true,.05)
    local(c,217,311,-.09,()=>ticket(c,342,175,false))
    local(c,590,300,.102,()=>ticket(c,235,143,true))
    for(const [x,s] of [[210,labels.ticket],[589,labels.paper]]){
      box(c,x-89,403,178,53,'#fff8db',10);text(c,s,x,431,34,pine)
    }
  }else if(v.step<=3){
    const [w,h,vertical]=[[555,260,false],[277,260,true],[277,130,false]][v.step-1]
    wood(c)
    local(c,400,232,0,()=>{
      if(v.step===1)ticket(c,w,h,false)
      else {shade(c,()=>box(c,-w/2,-h/2,w,h,'#efdfbb',3));box(c,-w/2,-h/2,w,19,'#b67657')}
      local(c,0,0,vertical?Math.PI/2:0,()=>{
        const a=(vertical?h:w)/2,b=(vertical?w:h)/2
        c.setLineDash([12,8])
        path(c,'M0 '+(-b-12)+'V'+(b+12),null,'#67482f',4);c.setLineDash([])
        if(v.progress>0){
          // 左侧纸瓣依着折痕翻过中心，投影随折角收窄。
          const px=-a*Math.cos(v.progress*Math.PI)
          c.save();c.beginPath();c.rect(-a-1,-b-2,a,2*b+4);c.clip()
          c.rotate(vertical?-Math.PI/2:0);c.translate(-400,-232);wood(c);c.restore()
          shade(c,()=>box(c,Math.min(0,px),-b,Math.abs(px),2*b,'#ead7ad',2),14)
        }
        if(v.progress<.25)local(c,0,v.step===1?b+37:0,0,()=>{
          path(c,'M'+(-a*.69)+' 0l'+a*1.25+' 0',null,pine,8)
          local(c,a*.6,0,0,()=>path(c,'M-27 -19L0 0L-27 19',null,pine,8))
          oval(c,-a*.7,0,17,17,'#fdf6c8');oval(c,-a*.7,0,10,10,pine)
        })
      })
    })
  }else{
    const d=v.step===4?v.progress:1
    const p=v.choice==='paper'
    lamp(c,550,361,1.08,!v.switching,.06*(1-d))
    local(c,189+432*d,368+6*d,-.1*(1-d),()=>{
      shade(c,()=>box(c,-81,-38+33*d,162-39*d,76-63*d,p?'#e4b87c':'#f6e6b7',4))
      if(!p)box(c,-81,-38+33*d,156-39*d,12-8*d,'#b47250')
    })
    if(v.step===4)cue(c,330,354,-Math.PI/2)
    else cue(c,612,285)
  }
}
const scenes={pole:pond,slips,cargo,unbox,fold,phone:(c,v)=>phone(c,v.contacts)}
export function drawDesk(c,trip){
  c.save()
  c.scale(c.canvas.width/800,c.canvas.height/480)
  wood(c)
  if(!trip.light)box(c,0,0,800,480,'#20162262')
  lamp(c,400,399,1.16,trip.light,trip.foot?0:.062)
  if(trip.foot){
    if(trip.foot==='rubber')box(c,431,410,73,13,'#514740',5)
    else box(c,438,410,108,13,trip.foot==='paper'?'#deb178':'#ffe7b7',4)
    if(trip.foot==='ticket')box(c,438,410,108,5,'#ba6944')
  }
  grain(c)
  c.restore()
}
export function drawJourney(c,v){
  c.save();c.scale(c.canvas.width/800,c.canvas.height/480)
  c.lineCap=c.lineJoin='round';scenes[v.kind](c,v);grain(c)
  c.restore()
}
