import { sprite, drawCrop } from '../shared/artwork.mjs'

export const W = 760, H = 440
const { sin, PI } = Math
const clamp = x => Math.min(1, Math.max(0, x))
const drop = (c,x,y,rx,ry,color,angle=0) => {
  c.fillStyle = color
  c.beginPath()
  c.ellipse(x,y,rx,ry,angle,0,PI*2)
  c.fill()
}
function local(c,x,y,angle,fn) {
  c.save()
  c.translate(x,y)
  c.rotate(angle)
  fn()
  c.restore()
}
function path(c,points,color,width,dash=[]) {
  c.beginPath()
  points.forEach(([x,y],i)=>i ? c.lineTo(x,y) : c.moveTo(x,y))
  c.lineWidth=width
  c.strokeStyle=color
  c.setLineDash(dash)
  c.stroke()
}
function hint(c,x,y,dy,t) {
  c.save()
  const dir=Math.sign(dy)
  for(const [color,w] of [['#533b26c9',11],['#fffada',6]]) {
    path(c,[[x,y],[x,y+dy]],color,w,[4,14])
    const end=y+dy+sin(t*5)*4
    path(c,[[x-17,end-dir*15],[x,end],[x+17,end-dir*15]],color,w)
  }
  c.restore()
}
function start(c,x,y,t) {
  drop(c,x,y,21+2*sin(t*4),21+2*sin(t*4),'#fff8cada')
  drop(c,x,y,13,13,'#357159')
  drop(c,x,y,6,6,'#fffbe5')
}
function plank(c,x,y,i,angle=0) {
  local(c,x,y,angle,()=>{
    const w=442, h=64
    c.fillStyle='#532f1eb0'
    c.fillRect(-w/2+3,-h/2+8,w,h)
    c.fillStyle='#895537'
    c.fillRect(-w/2,-h/2,w,h+4)
    drawCrop(c,'materials',644+32*i,682+53*i,497,43,-w/2,-h/2,w,h)
    path(c,[[-218,-30],[213,-30]],'#ffe4a29a',3)
    path(c,[[-214,-25],[-214,26]],'#613f3170',3)
    path(c,[[213,-25],[213,26]],'#613f3170',3)
  })
}
function tie(c,f,done) {
  // 藤条从两端绕过窗框，结随下拉的距离收紧。
  const y=112+133*f
  for(const dir of [-1,1]) {
    const x=380+dir*188
    const ends=[[x,296],[x-3*dir,249],[x+dir*2,198],[x,94],[380+dir*96,y-17],[380,y]]
    for(const [color,w,dash] of [['#4b3527',14],['#a18a43',9],['#ffe59899',6,[4,11]]]) {
      path(c,ends,color,w,dash)
    }
    for(const yy of [111,274]) {
      path(c,[[x-dir*3,yy],[x+dir*49,yy-7]],'#674428',14)
      path(c,[[x-dir*3,yy-1],[x+dir*49,yy-8]],'#c7aa59',8)
    }
    drop(c,380+13*dir,y,21,10,'#70532c',dir*.7)
    drop(c,380+13*dir,y-3,18,7,'#ddba61',dir*.7)
    path(c,[[380,y+3],[380+dir*23,y+(done?25:52)]],'#987533',9)
    drop(c,380+dir*39,y+13,17,7,'#758035',dir*-.35)
  }
}
function shutter(c,s,t) {
  // 旧版的院外水景、灰泥墙、木地板分别充当窗外、墙体、木窗与案台。
  drawCrop(c,'materials',635,24,586,538,0,0,W,H)
  drawCrop(c,'activities',185,0,882,451,157,0,446,302)
  for(const x of [230,309,390,468,541]) {
    c.fillStyle='#795134'
    c.fillRect(x,0,11,87)
    c.fillStyle='#d5995a'
    c.fillRect(x,0,3,87)
  }
  for(const x of [117,601]) {
    local(c,x,301,-PI/2,()=>drawCrop(c,'materials',696,734,382,44,0,0,301,42))
    c.fillStyle='#774b2b70'
    c.fillRect(x,0,43,301)
    c.fillStyle='#5a372996'
    c.fillRect(x+37,0,6,301)
  }
  drawCrop(c,'materials',645,840,509,42,116,54,528,32)
  path(c,[[119,86],[640,86]],'#764428b0',5)
  drawCrop(c,'materials',642,869,599,130,0,296,W,144)
  path(c,[[0,295],[W,295]],'#5d3e28ce',7)
  sprite(c,'furniture',7,27,332,188,219)
  sprite(c,'furniture',11,731,357,189,157)
  const slots=[121,190,259]
  for(let i=0;i<slots.length;i++) {
    if(s.index>i) plank(c,380,slots[i],i)
    else if(s.index===i) {
      c.save()
      c.fillStyle='#fff2ae57'
      c.fillRect(160,slots[i]-31,440,62)
      c.lineWidth=5
      c.setLineDash([12,10])
      c.strokeStyle='#fff5ce'
      c.strokeRect(164,slots[i]-28,432,56)
      c.restore()
    }
  }
  if(s.step==='board') {
    const held = s.touch
    for(let i=2;i>=s.index;i--) {
      if(i!==s.index||!held) plank(c,380,353+(i-s.index)*18,i,.03*(i-s.index-1))
    }
    if(held) plank(c,380+Math.max(-140,Math.min(140,held.x-held.startX)),Math.max(35,held.y-20),s.index)
    else {
      hint(c,380,325,slots[s.index]-324,t)
      start(c,380,355,t)
    }
  } else {
    const f=s.step==='done'?1:s.touch?clamp((s.touch.y-s.touch.startY)/146):0
    tie(c,f,s.step==='done')
    if(s.step!=='done'&&!s.touch) {
      hint(c,380,142,119,t)
      start(c,380,112,t)
    }
  }
}
export function paintAction(c,s,t) {
  c.save()
  c.lineJoin='round'
  c.lineCap='round'
  c.setLineDash([])
  shutter(c,s,t)
  c.restore()
}
