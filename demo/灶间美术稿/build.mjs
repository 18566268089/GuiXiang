// 从项目根目录执行 node demo/灶间美术稿/build.mjs。仅生成独立审稿页。
import {readFile,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'
import sharp from 'sharp'
import {ingredients,dishes,orders,methods} from '../../src/data/free-cook.mjs'
import {allMeals} from '../../src/ui/free-cook/menu.mjs'
import {shopRule} from '../../src/systems/career/shop.mjs'
import {rows,get} from '../../src/data/tables.mjs'

const read=src=>readFile(new URL(src,import.meta.url),'utf8')
const sheets={},rects={}
const sources=['vertical','tools','plates1','plates2','tomato','pantry']
for(const key of ['kitchen','activities','goods1','goods2','meals','faces',...sources]){
  const study=sources.includes(key)
  const src=study?'art-source/kitchen-study/'+key+'.png':'assets/atlas/'+key+'.webp'
  const bytes=study?await sharp(src).webp({quality:91}).toBuffer():await readFile(src)
  const {width,height}=await sharp(bytes).metadata()
  sheets[key]={width,height,url:'data:image/webp;base64,'+bytes.toString('base64')}
}
function frame(tag,key,i){
  const s=rows('sprite').find(v=>get('atlas',v.atlasId).key===key&&v.frame===i)
  rects[tag]=[key,s.x,s.y,s.width,s.height]
}
for(const [i,tag] of ['board','wok','bowl',null,'knife','spoon'].entries())if(tag)frame(tag,'kitchen',i)
frame('riceMeal','meals',0)
frame('radishCake','meals',4)
function grid(key,cols,names){
  const w=sheets[key].width/cols,h=sheets[key].height/Math.ceil(names.length/cols)
  for(const [i,n] of names.entries())if(n)rects[n]=[key,i%cols*w,Math.floor(i/cols)*h,w,h]
}
grid('tomato',3,['tomato','half','wedges','egg','folds','finished'])
grid('pantry',4,['rice','carrot','ham','pea','apple','chicken','tofu','potato','salt','soy','chili','sugar'])
grid('tools',3,['pan','pot','fryer','bamboo','barbecue','oven'])
grid('plates1',3,['peaChicken','eggTofu','pumpkinPan','tomatoSoup','chickenSoup','soup','fries','nuggets','fry'])
grid('plates2',3,['steamedChicken','pumpkinCake','steam','chickenSkewer','shrimpSkewer','grill','pumpkinCookie','hamPastry','bake'])
for(const [tag,sheet,index] of [['mushroom','goods1',3],['flour','goods1',9],['radish','goods2',9],['pumpkin','goods2',7],['shrimp','goods2',19]]){
  rects[tag]=[sheet,index%5*180,Math.floor(index/5)*180,180,180]
}
const list=allMeals.map(key=>dishes.find(d=>d.key===key))
const ticket=orders.find(o=>o.dish==='tomatoEgg')
const data={rects,sheets,list,ticket,ingredients,methods,fee:shopRule.serviceFee,extra:shopRule.favoriteBonus}
if(![...list.map(d=>({rice:'riceMeal',cake:'radishCake',tomatoEgg:'finished'})[d.key]||d.key),...ingredients.map(i=>i.key)].every(k=>rects[k]))throw Error('有图片未登记')
const js=(await build({entryPoints:[fileURLToPath(new URL('./study.mjs',import.meta.url))],bundle:true,format:'iife',write:false,charset:'utf8'})).outputFiles[0].text
const html=`<!doctype html>
<html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>归乡 · 东门小馆 | 灶间美术审稿</title>
<style>${await read('./study.css')}${await read('./paper.css')}${await read('./layout.css')}</style>
<body><div id="view"></div><dialog id="slip"></dialog><div role="status" id="toast"></div>
<script>const ART=${JSON.stringify(data)};${js.replaceAll('</script','<\\/script')}</script>
</body></html>`
await writeFile(new URL('../归乡·灶间美术稿.html',import.meta.url),html)
console.log('灶间美术稿',list.length,'道菜',ingredients.length,'种食材',methods.length,'套厨具',Buffer.byteLength(html),'bytes')
