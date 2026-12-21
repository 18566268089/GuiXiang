import {get,rows} from '../data/tables.mjs'
import {icon} from '../shared/icons.mjs'
import {sound} from '../audio/sound.mjs'
import {locations} from '../data/data.mjs'
import {clock} from '../core/state.mjs'

// 每台设备上的照片单独收纳。主存档只记录拍照这件事，不复制图像。
const albumKey='guixiang.village.album.1'
const {capacity,startZoom,maxZoom,zoomStep,quality,penSize,pressure}=get('photoRule',1)
const inks=rows('ink').map(row=>[row.name,row.color])
let unsaved=[]
function loadAlbum(){
  try{
    const records=JSON.parse(localStorage.getItem(albumKey)||'[]')
    if(!Array.isArray(records))return []
    // 降低容量后仍能查看、导出旧照片，仅限制新拍摄。
    return records.filter(r=>r&&Number.isSafeInteger(r.day)&&r.day>0&&Object.hasOwn(locations,r.zone)
      &&typeof r.time==='string'&&/^(白天|夜晚|清晨|\d\d∶\d\d)$/.test(r.time)
      &&typeof r.image==='string'&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(r.image))
  }catch{return []}
}
function storeAlbum(records){
  try{
    localStorage.setItem(albumKey,JSON.stringify(records))
    unsaved=[]
    return true
  }catch{return false}
}
const dateText=r=>locations[r.zone]+' · 第 '+r.day+' 天 · '+r.time
function button(action,text,glyph,title=text){
  return '<button type="button" data-photo="'+action+'" aria-label="'+title+'">'+(glyph?icon(glyph):'')+text+'</button>'
}
const clamp=(v,low,high)=>Math.min(high,Math.max(low,v))

export function openCamera(source,s,{close,onPhoto}){
  const dialog=document.createElement('dialog')
  dialog.id='v-camera'
  dialog.setAttribute('aria-label','闲趣 · 柳溪留影')
  document.body.append(dialog)
  const find=css=>dialog.querySelector(css)
  const caption={zone:s.zone,day:s.day,time:clock(s)}
  let records=[...unsaved,...loadAlbum()],index=0,confirming=false
  const portrait=source.width<source.height
  const sheet=document.createElement('canvas')
  sheet.width=portrait?720:1056
  sheet.height=portrait?864:704
  sheet.setAttribute('aria-label','取景画面')
  const ctx=sheet.getContext('2d')
  const w=sheet.width,h=sheet.height,ratio=Math.max(w/source.width,h/source.height)
  let zoom=startZoom/100,dx=0,dy=0,pen=null,sketch=false,ink=0,drawn=false
  function paint(){
    const a=source.width*ratio*zoom,b=source.height*ratio*zoom
    dx=clamp(dx,(w-a)/2,(a-w)/2)
    dy=clamp(dy,(h-b)/2,(b-h)/2)
    ctx.drawImage(source,(w-a)/2+dx,(h-b)/2+dy,a,b)
    if(sketch){ctx.fillStyle='#fff3d7be';ctx.fillRect(0,0,w,h)}
    drawn=false
  }
  function coords(e){
    const r=sheet.getBoundingClientRect()
    return {x:(e.clientX-r.left)*w/r.width,y:(e.clientY-r.top)*h/r.height,id:e.pointerId}
  }
  sheet.onpointerdown=e=>{
    if(pen||e.button!==0)return
    sheet.setPointerCapture(e.pointerId)
    pen=coords(e)
  }
  sheet.onpointermove=e=>{
    if(!pen||pen.id!==e.pointerId)return
    const q=coords(e)
    if(sketch){
      ctx.lineCap='round';ctx.strokeStyle=inks[ink][1];ctx.lineWidth=penSize+pressure*e.pressure
      ctx.beginPath();ctx.moveTo(pen.x,pen.y);ctx.lineTo(q.x,q.y);ctx.stroke()
      drawn=true
    }else{
      dx+=q.x-pen.x;dy+=q.y-pen.y;paint()
    }
    pen=q
  }
  sheet.onpointerup=sheet.onpointercancel=sheet.onlostpointercapture=e=>{if(e.pointerId===pen?.id)pen=null}
  function header(title,sub){
    return '<header><b>'+icon('camera')+'</b><div><h2>'+title+'</h2><small>'+sub+'</small></div>'+
      button('close','','close','收起闲趣')+'</header>'
  }
  function message(text){find('.cam-note').textContent=text}
  function aim(){
    const palette=inks.map(([name,tone],i)=>'<button type="button" style="--tone:'+tone+'" aria-label="'+name+'" data-ink="'+i+'" aria-pressed="'+(ink===i)+'"></button>').join('')
    dialog.dataset.view=sketch?'sketch':'lens'
    dialog.innerHTML=header(sketch?'沿景写生':'随手留影',dateText(caption))+
      '<div class="cam-stage"><div class="cam-lens"></div></div>'+
      '<div class="cam-tools">'+(sketch?palette+button('clear','重画'):
        '<label>远近<input type="range" aria-label="取景倍率" min="100" max="'+maxZoom+'" step="'+zoomStep+'" value="'+Math.round(zoom*100)+'"><output>'+zoom.toFixed(2)+'×</output></label>')+'</div>'+
      '<p class="cam-note" role="status">'+(sketch?'挑一种颜色，在画面上勾几笔。':'拖动取景，拍下的画面会收入本机相册。')+'</p>'+
      '<div class="cam-buttons">'+button('sketch',sketch?'取景':'写生',sketch?'camera':'leaf')+
      button('snap',sketch?'落款':'拍下',sketch?'check':'camera')+button('album','相册 '+records.length,'book')+'</div>'
    find('.cam-lens').append(sheet)
    pen=null
    if(!sketch)find('input').oninput=e=>{
      const next=Number(e.target.value)/100
      dx*=next/zoom;dy*=next/zoom;zoom=next
      find('output').textContent=next.toFixed(2)+'×'
      paint()
    }
    if(!drawn)paint()
    find('[data-photo=snap]').focus({preventScroll:true})
  }
  function browse(note=''){
    dialog.dataset.view='album'
    const r=records[index]
    const main=r?
      '<div class="cam-stage">'+button('prev','','back','上一张')+
      '<figure><img alt="柳溪留影"><figcaption></figcaption></figure>'+button('next','','arrow','下一张')+'</div>':
      '<div class="cam-empty">'+icon('camera')+'第一张留给哪处风景？</div>'
    dialog.innerHTML=header('窗边相册','本机留存 · '+records.length+' / '+capacity)+main+
      '<p class="cam-note" role="status"></p><div class="cam-buttons">'+
      (confirming?button('cancel','留下来')+button('remove','确认删除'):
        button('back','取景','camera')+(r?button('save','保存图片','down')+button('delete','删除'):''))+'</div>'
    if(r){
      find('img').src=r.image
      find('figcaption').textContent=dateText(r)+(r.sketch?' · 写生':'')
      for(const b of dialog.querySelectorAll('.cam-stage button'))b.disabled=confirming||records.length<2
    }
    message(confirming?'要删除这一张吗？删除后无法找回。':
      note||(unsaved.includes(r)?'本机空间不足或禁止保存，这张仅临时保留，请先保存图片。':r?'第 '+(index+1)+' 张，共 '+records.length+' 张':'回到取景，拍照或写生。'))
    find(confirming?'[data-photo=cancel]':'[data-photo=back]').focus({preventScroll:true})
  }
  function capture(){
    if(sketch&&!drawn)return message('在画面上画几笔，再落款吧。')
    if(records.length>=capacity)return message('相册满了，请先到相册腾一个位置。')
    let image
    try{image=sheet.toDataURL('image/jpeg',quality)}catch{return message('这次没能拍下，请重新打开游戏后再试。')}
    const record={...caption,sketch,image}
    records.unshift(record)
    const stored=storeAlbum(records)
    if(!stored)unsaved.unshift(record)
    index=0
    sound.fx('tap');sound.fx('letter')
    onPhoto?.({...caption,sketch})
    browse(stored?(sketch?'画已收好。':'照片已收入相册。'):'')
  }
  function remove(){
    const keep=records.filter((_,i)=>i!==index)
    if(unsaved.includes(records[index]))unsaved=unsaved.filter(r=>r!==records[index])
    else if(!storeAlbum(keep)){
      confirming=false
      return browse('本机相册未能写入，原图仍保留。')
    }
    records=keep
    index=Math.max(0,Math.min(index,records.length-1))
    confirming=false
    browse('已删除这一张。')
  }
  function save(){
    const r=records[index],a=document.createElement('a')
    a.download='归乡-'+locations[r.zone]+'-第'+r.day+'天-'+(r.sketch?'写生':'留影')+'-'+(index+1)+'.jpg'
    a.href=r.image;dialog.append(a);a.click();a.remove()
    message('如果没有开始下载，可长按图片或右键另存。')
  }
  function quit(){
    if(!dialog.isConnected)return
    if(dialog.close)dialog.close()
    dialog.remove();close()
  }
  function back(){
    if(confirming){confirming=false;browse()}
    else if(dialog.dataset.view==='album')aim()
    else quit()
  }
  function flip(n){
    if(confirming||records.length<2)return
    index=(index+n+records.length)%records.length
    sound.fx('letter');browse()
  }
  dialog.onclick=e=>{
    const b=e.target.closest('button')
    if(!b)return
    if(b.dataset.ink!==undefined){
      ink=Number(b.dataset.ink)
      for(const el of dialog.querySelectorAll('[data-ink]'))el.setAttribute('aria-pressed',String(el===b))
      return
    }
    switch(b.dataset.photo){
      case 'close':return quit()
      case 'snap':return capture()
      case 'album':index=0;return browse()
      case 'sketch':sketch=!sketch;drawn=false;return aim()
      case 'clear':return paint()
      case 'prev':return flip(-1)
      case 'next':return flip(1)
      case 'delete':confirming=true;return browse()
      case 'remove':return remove()
      case 'cancel':case 'back':return back()
      case 'save':return save()
    }
  }
  dialog.oncancel=e=>{e.preventDefault();back()}
  dialog.onkeydown=e=>{
    e.stopPropagation()
    if(e.ctrlKey||e.altKey||e.metaKey)return
    if(e.key==='Escape'){e.preventDefault();back();return}
    if(e.repeat&&['enter',' ','e','l'].includes(e.key.toLowerCase()))return e.preventDefault()
    if(e.key.toLowerCase()==='l')return quit()
    if(dialog.dataset.view==='album'){
      if(e.key==='ArrowLeft')flip(-1)
      if(e.key==='ArrowRight')flip(1)
    }else if(e.key.toLowerCase()==='e')capture()
    else if(!sketch&&e.target.tagName!=='INPUT'&&/^Arrow/.test(e.key)){
      dx+=({ArrowLeft:20,ArrowRight:-20}[e.key]||0)
      dy+=({ArrowUp:20,ArrowDown:-20}[e.key]||0)
      e.preventDefault();paint()
    }
  }
  if(dialog.showModal)dialog.showModal()
  else dialog.setAttribute('open','')
  aim()
  return quit
}
