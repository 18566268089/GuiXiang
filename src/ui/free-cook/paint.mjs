import {img,url,drawCrop,sprite} from '../../shared/artwork.mjs'
import {careerDishes} from '../../data/career.mjs'

// 坐标使用原稿尺寸，手机包由 drawCrop 统一换算。
const frames=new Map(),sizes=new Map()
function grid(key,w,h,cols,rows,tags){
  sizes.set(key,[w,h])
  tags.forEach((tag,i)=>frames.set(tag,[key,i%cols*w/cols,Math.floor(i/cols)*h/rows,w/cols,h/rows]))
}
grid('cookTomato',1536,1024,3,2,['tomato','half','wedges','egg','folds','finished'])
grid('cookPantry',1536,1024,4,3,['rice','carrot','ham','pea','apple','chicken','tofu','potato','salt','soy','chili','sugar'])
grid('cookTools',1536,1024,3,2,['pan','pot','fryer','bamboo','barbecue','oven'])
grid('cookPlates1',1254,1254,3,3,['peaChicken','eggTofu','pumpkinPan','tomatoSoup','chickenSoup','soup','fries','nuggets','fry'])
grid('cookPlates2',1254,1254,3,3,['steamedChicken','pumpkinCake','steam','chickenSkewer','shrimpSkewer','grill','pumpkinCookie','hamPastry','bake'])
grid('cookCuts',1254,1254,3,3,['radish','carrot','ham','apple','chicken','tofu','pumpkin','potato','mushroom'].map(k=>'cut-'+k))
sizes.set('kitchen',[1536,1024])
frames.set('wok',['kitchen',863,19,557,368])
frames.set('bowl',['kitchen',201,393,374,340])
for(const [id,key,n] of [['greens','goods1',0],['mushroom','goods1',3],['flour','goods1',9],['radish','goods2',9],['pumpkin','goods2',7],['shrimp','goods2',19]]){
  sizes.set(key,[900,720])
  frames.set(id,[key,n%5*180,Math.floor(n/5)*180,180,180])
}
// 在成品原画内取没有盘沿的局部笔触，给翻炒和翻面的独立小块使用。
for(const [name,x,y,w,h] of [
  ['friedPea',191,259,33,33],['searedChicken',246,120,48,38],
  ['pumpkinCrust',925,191,168,160],['tofuCrust',565,104,121,69]
])frames.set(name,['cookPlates1',x,y,w,h])
frames.set('grain',['cookPantry',153,75,121,106])
frames.set('curd',['meals',218,275,63,61])
frames.set('noodleFold',['meals',64,513,153,208])
frames.set('choy',['meals',210,480,207,285])
frames.set('pumpkinFlesh',['cookCuts',108,983,191,107])

// 食材架上的生面单独捆扎，锅里的熟面和菜心从葱油面原画取材。
let noodles,noodleUrl
function noodleBundle(){
  if(noodles)return noodles
  noodles=document.createElement('canvas')
  noodles.width=noodles.height=180
  const c=noodles.getContext('2d')
  c.translate(90,90);c.rotate(.7);c.lineCap='round'
  for(let i=0;i<28;i++){
    const x=(i%14-6.5)*4.3,wave=Math.sin(i*2.4)*6
    c.beginPath()
    c.moveTo(x*1.28,-75+wave)
    c.bezierCurveTo(x*.9+wave,-19,x*.68-wave,13,x*1.34+wave,74+wave)
    c.lineWidth=6;c.strokeStyle='#ac773e';c.stroke()
    c.lineWidth=4.6;c.strokeStyle=i<14?'#e3b66e':i%3?'#ffebbd':'#f3d8a0';c.stroke()
    c.lineWidth=1.6;c.strokeStyle='#fffbe7a8';c.stroke()
  }
  for(const [y,h,color] of [[2,25,'#8b4129'],[-1,23,'#b54f2f'],[-8,2,'#ffc97b'],[6,2,'#ffc97b']]){
    c.fillStyle=color;c.beginPath();c.roundRect(-33,y-h/2,66,h,3);c.fill()
  }
  return noodles
}
export function usePaint(host){
  for(const key of [...sizes.keys(),'faces','activities','cookVertical']){
    host.style.setProperty('--'+(key==='cookVertical'?'vertical':key),'url("'+url(key)+'")')
  }
}
export function paint(ctx,tag,x,y,w,h){
  if(tag==='noodles')return ctx.drawImage(noodleBundle(),x-w/2,y-h/2,w,h)
  const frame=frames.get(tag)
  drawCrop(ctx,...frame,x-w/2,y-h/2,w,h)
}
export function art(tag,cls=''){
  if(tag==='noodles'){
    noodleUrl??=noodleBundle().toDataURL()
    return `<i aria-hidden="true" class="art ${cls}" style="--im:url(${noodleUrl});--sz:100%;--at:center;--ar:1"></i>`
  }
  const [key,x,y,w,h]=frames.get(tag)
  const [width,height]=sizes.get(key)
  return `<i aria-hidden="true" class="art ${cls}" style="--im:var(--${key});--sz:${width/w*100}% ${height/h*100}%;--at:${x/(width-w)*100}% ${y/(height-h)*100}%;--ar:${w}/${h}"></i>`
}
const tools={rice:'wok',cake:'pan',soup:'pot',fry:'fryer',steam:'bamboo',grill:'barbecue',bake:'oven'}
export function toolArt(method){return art(tools[method],'utensilArt')}

// 原画没有盘沿的成品沿用家里的青花碗。常客菜按菜谱表里指定的成品图装盘。
const dishes=new Map()
const meals=new Map([['rice',0],['cake',4],...careerDishes.map(d=>[d.key,d.tile])])
export function plate(key){
  const loose=meals.has(key)||key==='tomatoEgg'
  if(!dishes.has(key)){
    const tile=document.createElement('canvas')
    const side=tile.width=tile.height=Math.min(img.cookPlates1.naturalWidth/3,418)
    const ctx=tile.getContext('2d')
    if(meals.has(key))sprite(ctx,'meals',meals.get(key),side/2,side,side,side)
    else paint(ctx,loose?'finished':key,side/2,side/2,side,side)
    dishes.set(key,tile.toDataURL('image/webp',.94))
  }
  return `<span class="plate">${loose?art('bowl'):''}<img alt="" class="portion ${loose?'food':'china'}" src="${dishes.get(key)}"></span>`
}
