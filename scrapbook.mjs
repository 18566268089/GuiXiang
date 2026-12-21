import {frameStyle,url} from './artwork.mjs'
import {drawing,bindGoodsArt} from './satchel.mjs'

// 报栏、手记和相簿只负责呈现。原始行动的顺序、条件与执行仍交给现场共用流程。
const keepsakes={food:'提梁食盒',craft:'竹篮',garden:'时蔬',inn:'竹笼灯',flower:'花束'}
const subjects={person:'明信片',work:'木料',heart:'相框',flower:'野花',leaf:'干花书签',star:'花灯',map:'花窗书签',bag:'竹篮',pin:'明信片',back:'箬叶扇'}
function illustration(o,prop,paintFace){
 if(o.person)return paintFace(o.person)
 if(o.portrait!==undefined)return '<i class="memoryArt" style="'+frameStyle('hobbies',o.portrait)+'"></i>'
 if(o.trade)return drawing(keepsakes[o.trade])
 if(o.object)return drawing(o.object)
 if(o.icon==='home')return prop(4)
 if(o.icon==='book')return prop(3)
 if(o.icon==='moon')return prop(5)
 return drawing(subjects[o.icon]||'竹纸')
}
export function paperActions(items,{esc,paintFace,prop,costNote,unavailable}){
 return items.map((o,i)=>{
  const no=unavailable(o)
  const desc=[o.desc,costNote(o)].filter(Boolean).join('　')
  const title=esc(o.label)
  const name=o.person?title.replace(/ · /,'<span class="residentRole"> · </span>'):title
  return '<button class="option'+(o.primary?' primary':'')+'" type="button" data-option="'+i+'"'+(no?' disabled':'')+'>'+
   '<span class="memoryPic">'+illustration(o,prop,paintFace)+'</span>'+
   '<span><b>'+name+'</b>'+(desc?'<small>'+esc(desc)+'</small>':'')+(no?'<small class="reason">'+esc(no)+'</small>':'')+'</span></button>'
 }).join('')
}
export function bindPaperArt(host){
 if(host.querySelector('.memoryPic .bagDrawing'))bindGoodsArt(host)
 if(host.querySelector('.memoryArt'))host.style.setProperty('--memo','url("'+url('hobbies')+'")')
}
