import test from 'node:test'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {bookFrames,seasonTrees,seasonHouses} from '../artwork.mjs'
import {buildings,furnitureSize,treeList} from '../terrain.mjs'

test('四季树木、屋顶与原来的建筑和家具索引对应',()=>{
 const seasons=[...'春夏秋冬']
 assert.equal(new Set(seasons.map(seasonTrees)).size,4)
 assert.equal(new Set(seasons.map(seasonHouses)).size,2)
 for(const season of seasons){
   for(const {tile} of buildings)assert.ok(bookFrames[seasonHouses(season)][tile])
   for(const {tile} of treeList)assert.ok(bookFrames[seasonTrees(season)][tile])
 }
 assert.equal(bookFrames.furniture.length,furnitureSize.length)
 assert.equal(bookFrames.crops.length,9)
})

for(const [name,frames] of Object.entries(bookFrames)){
 test(name+' 每幅素材独立、留有透明边距，发布图与原画透明通道一致',async()=>{
   async function alpha(src){
     const im=sharp(src)
     assert.ok((await im.metadata()).hasAlpha)
     return im.extractChannel(3).raw().toBuffer({resolveWithObject:true})
   }
   const {data,info:{width,height}}=await alpha('art-source/book/'+name+'.png')
   const web=await alpha('assets/atlas/'+name+'.webp')
   assert.equal(width,web.info.width)
   assert.equal(height,web.info.height)
   assert.ok(data.equals(web.data),'透明度有损失')
   const used=new Uint8Array(width*height)
   for(const [x,y,w,h] of frames){
     assert.ok(x>=0&&y>=0&&x+w<=width&&y+h<=height)
     let solid=0,edge=0
     for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++){
       const p=j*width+i
       if(used[p]++)assert.fail('裁框重叠')
       if(data[p]>127)solid++
       if(i===x||j===y||i===x+w-1||j===y+h-1)edge=Math.max(edge,data[p])
     }
     assert.ok(solid>w*h*.02,'空裁框')
     assert.ok(edge<16,'裁框切入非透明区域')
   }
   for(let p=0;p<data.length;p++)if(!used[p]&&data[p]>=16)assert.fail('画面超出全部裁框')
 })
}
