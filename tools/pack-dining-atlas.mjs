// 从项目根目录运行 node tools/pack-dining-atlas.mjs，原画按原尺寸编码，手机包由 build.mjs 统一缩放。
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import sharp from 'sharp'

for(const key of ['hallDining','hallKitchen','hallExtra','hallGuests','hallViews','orderPantry','orderBoard','orderStove']){
  const image=sharp('art-source/dining/'+key+'.png')
  const {width,height,hasAlpha}=await image.metadata()
  assert.equal(hasAlpha,key.startsWith('hall'),key+' 的透明通道与用途不符')
  const bytes=await image.webp({quality:86,alphaQuality:98,effort:5}).toBuffer()
  const out=await sharp(bytes).metadata()
  assert.deepEqual([out.width,out.height,out.hasAlpha],[width,height,hasAlpha],key)
  await writeFile('assets/atlas/'+key+'.webp',bytes)
  console.log(key,width+' × '+height,bytes.length,'bytes')
}
