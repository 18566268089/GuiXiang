// 在项目根目录执行 node tools/pack-cook-atlas.mjs。保留审稿原画的尺寸、分格和透明通道。
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import sharp from 'sharp'

for(const name of ['tomato','pantry','plates1','plates2','tools','vertical','cuts']){
  const key='cook'+name[0].toUpperCase()+name.slice(1)
  const image=sharp('art-source/kitchen-study/'+name+'.png')
  const {width,height,hasAlpha}=await image.metadata()
  assert.equal(hasAlpha,name!=='vertical',key+' 原画须保持透明图层，竖屏桌面除外')
  const bytes=await image.webp({quality:90,alphaQuality:100}).toBuffer()
  const out=await sharp(bytes).metadata()
  assert.deepEqual([out.width,out.height,out.hasAlpha],[width,height,hasAlpha],key)
  await writeFile('assets/atlas/'+key+'.webp',bytes)
  console.log(key,width+' × '+height,bytes.length,'bytes')
}
