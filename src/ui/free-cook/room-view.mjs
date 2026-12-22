import {COLS,ROWS,CW,CH,X,Y,door,catalog,support,removed,turns,inspect} from '../../systems/career/fitout.mjs'
import {bitmap,cover,rect,oval,owner,customer,guestPoint,backdrop,garden,roomBox,threshold} from './room-paint.mjs'
export {cover,rect,guestPoint,icon,mat} from './room-paint.mjs'

const clamp=(v,min,max)=>Math.min(max,Math.max(min,v))
export const cell=({x,y})=>({x:Math.floor((x-X)/CW),y:Math.floor((y-Y)/CH)})
export const point=(x,y)=>({x:X+(x+.5)*CW,y:Y+(y+.5)*CH})
const centerX=roomBox.left+roomBox.w/2,centerY=roomBox.top+roomBox.h/2
const viewWidth=roomBox.w+120,viewHeight=roomBox.h+88

// 层级同时用于绘制和拾取，桌饰跟随桌子，坐着的人跟随座椅。
function layers(items,guests=[]){
  const order=[]
  for(const o of items){
    const {layer}=catalog[o.type]
    const host=layer==='top'?support(items,o):o
    const b=rect(host)
    const depth=layer==='rug'?0:b.y+b.h+(layer==='top'?.5:0)
    const guest=o.type==='chair'&&guests.find(g=>g.seat.chair.id===o.id)
    order.push({o,depth,guest})
  }
  return order.sort((a,b)=>a.depth-b.depth)
}

function grid(c,z){
  c.fillStyle='#ffe8b954'
  c.fillRect(X+door.x*CW,Y+door.y*CH,2*CW,CH)
  c.beginPath()
  for(let x=0;x<=COLS;x++){
    c.moveTo(X+x*CW,Y);c.lineTo(X+x*CW,Y+ROWS*CH)
  }
  for(let y=0;y<=ROWS;y++){
    c.moveTo(X,Y+y*CH);c.lineTo(X+COLS*CW,Y+y*CH)
  }
  c.lineWidth=1/z;c.strokeStyle='#fff9dca1';c.stroke()
  c.strokeStyle='#fff2bbd6';c.lineWidth=2/z;c.strokeRect(X,Y,COLS*CW,ROWS*CH)
}
function shade(c,box,z,bad,hover=false){
  const {x,y,w,h}=box
  c.save();c.lineJoin='round'
  c.fillStyle=hover?'#fff3be33':bad?'#be4d3e97':'#81b45e94'
  c.strokeStyle=hover?'#fff7d9cc':bad?'#ffc2a9':'#ddffae'
  c.lineWidth=(hover?1:2)/z;c.fillRect(x,y,w,h);c.strokeRect(x,y,w,h)
  if(!hover){
    c.strokeStyle='#fffadf';c.lineWidth=3/z
    c.beginPath()
    for(const u of [0,1])for(const v of [0,1]){
      const a=x+u*w,b=y+v*h,len=Math.min(13/z,h*.4)
      c.moveTo(a+(1-u*2)*len,b);c.lineTo(a,b);c.lineTo(a,b+(1-2*v)*len)
    }
    c.stroke()
  }
  c.restore()
}
function facing(c,item,box,z,bad){
  const rot=item.rot??0
  c.save();c.translate(box.x+box.w/2,box.y+box.h/2)
  c.rotate(rot*Math.PI/2);c.translate(0,(rot%2?box.w:box.h)/2)
  c.scale(1/z,1/z)
  c.beginPath();c.moveTo(-8,-3);c.lineTo(0,6);c.lineTo(8,-3);c.closePath()
  c.fillStyle=bad?'#b65139':'#345c43';c.strokeStyle='#fff9dd';c.lineWidth=2;c.fill();c.stroke()
  c.restore()
}
function indicators(c,z,items,plan){
  for(const o of items){
    if(o.type!=='chair'&&!catalog[o.type].work)continue
    const usable=o.type==='chair'?plan.seats.some(s=>s.chair.id===o.id):plan.stations[o.id]
    if(usable&&o.type!=='chair')continue
    const b=rect(o),x=b.x+b.w/2,y=b.y+b.h-4
    oval(c,x,y,5.5/z,5.5/z,'#fff5d8')
    oval(c,x,y,4/z,4/z,usable?'#42684c':'#ba4726')
  }
}

export function createView(canvas){
  const c=canvas.getContext('2d',{alpha:false}),sprites=new Map()
  const camera={x:centerX,y:centerY,z:1}
  let ratio=1,width=1,height=1,midX=0,midY=0,minScale=1,gardenScale=1
  let woods,room,key
  function screen(x,y){
    return {x:midX+(x-camera.x)*camera.z,y:midY+(y-camera.y)*camera.z}
  }
  function world(x,y){
    return {x:(x-midX)/camera.z+camera.x,y:(y-midY)/camera.z+camera.y}
  }
  function centerOn(x,y){
    const dx=Math.max(0,(viewWidth-width/camera.z)/2),dy=Math.max(0,(viewHeight-height/camera.z)/2)
    camera.x=clamp(x,centerX-dx,centerX+dx)
    camera.y=clamp(y,centerY-dy,centerY+dy)
  }
  function fit(full=false,{top=0,bottom=0,left=0,right=0,editing=false}={}){
    const box=canvas.getBoundingClientRect()
    width=Math.max(1,box.width-left-right);height=Math.max(1,box.height-top-bottom)
    midX=left+width/2;midY=top+height/2
    ratio=Math.min(2,window.devicePixelRatio||1,Math.sqrt(5600000/Math.max(1,box.width*box.height)))
    canvas.width=Math.max(1,Math.round(box.width*ratio));canvas.height=Math.max(1,Math.round(box.height*ratio))
    c.imageSmoothingQuality='medium'
    minScale=Math.min(width/(viewWidth+180),height/(viewHeight+120))
    // 按最远取景时的画布边界铺满庭院，避免宽屏缩小时两侧露底。
    gardenScale=Math.max(roomBox.w/1260,(Math.max(midX,box.width-midX)+1)/(1800*minScale),
      (Math.max(midY,box.height-midY)+1)/(2400*minScale))
    const portrait=width/height<.93
    // 编辑器的工具栏可以盖住屋檐。始终让整块地面和最靠墙的物件留在两栏之间。
    camera.z=Math.min(width/(portrait&&!full?viewWidth*.74:viewWidth),height/(editing?ROWS*CH+166:viewHeight))
    centerOn(centerX,editing?Y+ROWS*CH/2-55:centerY)
  }
  function pan(dx,dy){
    centerOn(camera.x-dx/camera.z,camera.y-dy/camera.z)
  }
  function zoom(scale,x=midX,y=midY){
    const before=world(x,y)
    camera.z=clamp(scale,minScale,Math.max(minScale*3,1.85))
    const after=world(x,y)
    centerOn(camera.x+before.x-after.x,camera.y+before.y-after.y)
  }

  function image(o){
    const id=[o.type,o.v??0,o.rot??0].join('.')
    if(!sprites.has(id))sprites.set(id,bitmap(o))
    return sprites.get(id)
  }
  function hit({items,guests,building},{x,y}){
    const order=layers(items,building?[]:guests).reverse()
    for(const {o,guest} of order){
      if(guest){
        const p=guestPoint(guest.seat)
        if(Math.abs(p.x-x)<36&&y>=p.y&&y<=p.y+125)return o
      }
      const {left,top,w,h}=cover(o,items)
      if(x<left||y<top||x>=left+w||y>=top+h)continue
      const ctx=image(o).getContext('2d')
      if(ctx.getImageData(Math.floor((x-left)*2),Math.floor((y-top)*2),1,1).data[3]>70)return o
    }
    // 也能点到椅脚之间等没有着色的占地格。
    const p=cell({x,y})
    return order.find(({o})=>{
      if(catalog[o.type].layer)return false
      const r=rect(o)
      return p.x>=o.x&&p.y>=o.y&&p.x<o.x+r.w/CW&&p.y<o.y+r.h/CH
    })?.o
  }

  function piece(o,list,active=false,bad=false,hero=null){
    const {left,top,w,h}=cover(o,list),rug=o.type==='rug'
    c.save()
    if(active){
      c.shadowBlur=14;c.shadowColor=bad?'#ffb49a':'#ffefad'
      c.globalAlpha=bad?.64:.98
      if(!rug)c.translate(0,-5)
    }else if(hero&&hero.x>left-15&&hero.x<left+w+15&&hero.y>top&&hero.y-36<top+h){
      c.globalAlpha=.43
    }
    if(!rug)oval(c,left+w/2,top+h-4,w*.49,o.type==='decor'?5:Math.min(rect(o).h*.2,13),'#472d222d')
    c.drawImage(image(o),left,top,w,h)
    c.restore()
  }
  function preview({items,selected,bad},list){
    const z=camera.z
    const host=selected.type==='decor'&&support(list,selected)
    const b=rect(host||selected)
    if(host)oval(c,b.x+b.w/2,b.y+b.h-110,91,39,bad?'#c4413c8f':'#baec778c')
    else shade(c,b,z,bad)
    piece(selected,list,true,bad)
    if(selected.type==='table'){
      const top=items.find(o=>o.type==='decor'&&support(items,o)?.id===selected.id)
      if(top)piece({...top,x:selected.x,y:selected.y},[selected],true,bad)
    }
    if(turns(selected)===4)facing(c,selected,b,z,bad)
  }
  function draw(state){
    const {items,building,selected,hover,bad,hero,guests,wall,floor,night}=state
    const zoom=camera.z,z=zoom*ratio
    c.setTransform(z,0,0,z,ratio*midX-camera.x*z,ratio*midY-camera.y*z)
    const style=[wall,floor,night].join('/')
    if(style!==key){room=backdrop(wall,floor,night);key=style}
    woods??=garden()
    c.fillStyle='#394a38'
    const origin=world(0,0)
    c.fillRect(origin.x-1,origin.y-1,canvas.width/z+2,canvas.height/z+2)
    c.drawImage(woods,centerX-1800*gardenScale,centerY-2400*gardenScale,3600*gardenScale,4800*gardenScale)
    c.drawImage(room,roomBox.left-290,roomBox.top)

    const list=selected?removed(items,selected):items
    const order=layers(list,building?[]:guests)
    for(const {o} of order)if(o.type==='rug')piece(o,list)
    if(selected?.type==='rug')piece(selected,list,true,bad)
    threshold(c)
    if(building)grid(c,zoom)
    if(selected?.type==='rug')shade(c,rect(selected),zoom,bad)
    if(hover?.type==='rug'&&!selected)shade(c,rect(hover),zoom,false,true)
    let shown=false
    for(const {o,depth,guest} of order){
      if(o.type==='rug')continue
      if(!building&&!shown&&hero&&hero.y<depth){
        owner(c,hero,state.readyKey);shown=true
      }
      if(o===hover&&!selected)shade(c,rect(o.type==='decor'?support(list,o):o),zoom,false,true)
      piece(o,list,false,false,shown?hero:null)
      if(guest)customer(c,guest)
    }
    if(!building&&!shown&&hero)owner(c,hero,state.readyKey)
    if(building){
      indicators(c,zoom,list,state.plan??inspect(items))
      if(selected&&selected.type!=='rug')preview(state,list)
    }
  }
  function destroy(){
    sprites.clear()
    room=woods=key=null
  }
  return {draw,fit,pan,zoom,camera,screen,world,hit,centerOn,destroy}
}
