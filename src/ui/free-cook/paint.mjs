import {img,url,drawCrop,sprite} from '../../shared/artwork.mjs'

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
for(const [id,key,n] of [['mushroom','goods1',3],['flour','goods1',9],['radish','goods2',9],['pumpkin','goods2',7],['shrimp','goods2',19]]){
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
export function usePaint(host){
  for(const key of [...sizes.keys(),'faces','activities','cookVertical']){
    host.style.setProperty('--'+(key==='cookVertical'?'vertical':key),'url("'+url(key)+'")')
  }
}
export function paint(ctx,tag,x,y,w,h){
  const frame=frames.get(tag)
  drawCrop(ctx,...frame,x-w/2,y-h/2,w,h)
}
export function art(tag,cls=''){
  const [key,x,y,w,h]=frames.get(tag)
  const [width,height]=sizes.get(key)
  return `<i aria-hidden="true" class="art ${cls}" style="--im:var(--${key});--sz:${width/w*100}% ${height/h*100}%;--at:${x/(width-w)*100}% ${y/(height-h)*100}%;--ar:${w}/${h}"></i>`
}
const tools={rice:'wok',cake:'pan',soup:'pot',fry:'fryer',steam:'bamboo',grill:'barbecue',bake:'oven'}
export function toolArt(method){return art(tools[method],'utensilArt')}

// 单独保留蛋炒饭、萝卜丝饼和番茄炒蛋的食物层，装盘时沿用家里的青花碗。
const dishes=new Map()
export function plate(key){
  const loose=['rice','cake','tomatoEgg'].includes(key)
  if(!dishes.has(key)){
    const tile=document.createElement('canvas')
    const side=tile.width=tile.height=Math.min(img.cookPlates1.naturalWidth/3,418)
    const ctx=tile.getContext('2d')
    if(key==='rice'||key==='cake')sprite(ctx,'meals',key==='rice'?0:4,side/2,side,side,side)
    else paint(ctx,loose?'finished':key,side/2,side/2,side,side)
    dishes.set(key,tile.toDataURL('image/webp',.94))
  }
  return `<span class="plate">${loose?art('bowl'):''}<img alt="" class="portion ${loose?'food':'china'}" src="${dishes.get(key)}"></span>`
}
