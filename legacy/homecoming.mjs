// 只有从车站下车的新人生创建这个记录。空串表示本人尚未作答。
export const firstSupper=()=>({meal:'waiting',seat:'',walk:'',walkDay:-1,source:'',alone:false,confided:false})
export function validSupper(s){
 const a=s.supper
 if(a===undefined)return true
 return !!a&&!!s.dialogue&&typeof a==='object'&&!Array.isArray(a)&&
  ['waiting','carry','wash','shared','alone','kept','returned','missed'].includes(a.meal)&&
  ['','keep','release','later'].includes(a.seat)&&['','bag','carry','station','private'].includes(a.walk)&&
  Number.isInteger(a.walkDay)&&a.walkDay>=-1&&a.walkDay<=s.days&&
  (['','carry'].includes(a.walk)===(a.walkDay===-1))&&
  [a.bowlLaterDay,a.walkLaterDay].every(d=>d===undefined||Number.isSafeInteger(d)&&d>=0&&d<=s.days)&&
  ['','garden','bag','li'].includes(a.source)&&typeof a.alone==='boolean'&&typeof a.confided==='boolean'
}
export function supperMorning(s){
 const a=s.supper,out=[]
 if(!a||s.mode!=='life'||s.stageIndex)return out
 if(s.days===1){
  if(['waiting','carry'].includes(a.meal))a.meal='alone'
  if(a.meal==='wash'){a.meal='shared';out.push('白梨临走把碗洗了，留言说下次得洗两回。')}
  out.push(({shared:'白梨把靠窗的椅子擦干了。',kept:'窗台上那只空碗被取走了。',returned:'门口的空篮子里留了一双新筷子。'})[a.meal]||
   '门响了两声。白梨说，桌上那碗饭给你留着。')
  out.push('司机捎来一张空白票根，压在书桌的旧手机下。')
 }
 if(a.walk==='bag'&&a.walkDay===s.days-1)out.push('小桥从门缝里塞了一张河埠照，背面有两个人的名字。')
 if(s.days===12){
  if(a.meal==='alone')a.meal='missed'
  if(a.walk==='carry')a.walk=''
 }
 return out
}
export const inOpening=s=>!!s.supper&&s.stageIndex===0&&s.mode==='life'&&s.generation===1&&!!s.dialogue?.photo
export function byTheRiver(s){
 if(!inOpening(s))return ''
 const a=s.supper
 if(a.walk==='bag'&&a.walkDay===s.days)return 'bank'
 if(a.walk==='carry')return 'together'
 if(!a.walk&&(s.journey?.goal?.id==='supper:walk'||s.walk?.area==='river'&&s.days===1&&a.walkLaterDay!==s.days&&a.seat&&(s.dialogue.photo==='skip'||s.dialogue.seen.dry)))return 'bench'
 return ''
}
export const firstPhone=s=>inOpening(s)&&s.days===0&&s.town.chapters[0]===undefined
export const dining=s=>inOpening(s)&&['waiting','carry','wash'].includes(s.supper.meal)
const places={
 cook:['home','home',631,198,'把菜放到案板上','灶台','白梨在家等我吃饭','去老宅右边的灶台。带一把时蔬，空手也有白梨备的菜。'],
 table:['home','home',310,327,'把菜端上桌','靠窗的椅子','白梨在等我坐下','端到左边的桌子，坐在靠窗的位置。'],
 talk:['home','home',310,327,'和白梨说说话','饭桌','白梨在等我吃饭','想一个人待会儿，可以当面跟她说。'],
 wash:['home','home',282,202,'收碗去水池洗','水池','说好了，今天我洗碗','白梨擦桌子，去床边的水池把两副碗洗干净。'],
 bowl:['home','home',310,327,'看看扣着的碗','一张纸条','白梨给我留了饭','饭桌上留着纸条。可以揭开碗，也可以原样还回去。'],
 ticket:['home','home',396,193,'读书桌上的票根','空白票根','司机还在给我留座','车已经开走了，什么时候回信都行。'],
 walk:['river','',447,556,'帮小桥拎一段','相机包','陪小桥走一段河堤','河埠长椅边，放着个旧相机包。她说今天不拍人。'],
 bank:['river','',316,606,'在回水湾放下包','回水湾','小桥腾出了两只手','往左下走到回水湾，看看她想拍什么。'],
 print:['home','',659,862,'拆开小桥的信封','河埠照片','小桥寄来了那天的照片','在老宅院外的菜畦旁。选一张给候车室，或自己收着。'],
}
export function supperKeys(s){
 if(!inOpening(s))return []
 const {meal,walk,seat,walkDay}=s.supper,keys=[]
 if(meal==='waiting')keys.push('cook','talk')
 if(meal==='carry')keys.push('table')
 if(meal==='wash')keys.push('wash')
 if(meal==='alone')keys.push('bowl')
 if(s.days>=1&&!seat&&!s.dialogue.seen.chapter2)keys.push('ticket')
 if(walk==='carry')keys.unshift('bank')
 else if(!walk)keys.push('walk')
 else if(walk==='bag'&&walkDay<s.days)keys.push('print')
 return keys
}
export function supperLeads(s){
 return supperKeys(s).map(k=>{
  const [area,room,,,label,,why,desc]=places[k]
  return {kind:'story',id:'supper:'+k,area,room,label,why,desc}
 })
}
export function supperMarkers(s,area,room){
 const markers=[]
 for(const k of supperKeys(s)){
  const [a,r,x,y,label,caption]=places[k]
  if(area===a&&room===r)markers.push({type:'story',id:'supper:'+k,x,y,label,caption})
 }
 if(area==='home'&&room==='home'&&firstPhone(s))
  markers.push({type:'story',id:'chron:0',x:396,y:193,label:'读未投递的信',caption:'旧手机'})
 return markers
}
