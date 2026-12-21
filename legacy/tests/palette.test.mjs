import test from 'node:test'
import assert from 'node:assert/strict'
import {shadeAtlas} from '../palette.mjs'

test('相同明度的草、路、水和地板分别使用四套配色，保留透明度',()=>{
 const pixels=new Uint8ClampedArray([180,180,180,230,180,180,180,127,180,180,180,96,180,180,180,255])
 shadeAtlas('materials',pixels,2,2)
 const [grass,path,river,wood]=[0,4,8,12].map(i=>pixels.slice(i,i+4))
 assert.ok(grass[1]>grass[0]&&grass[0]>grass[2])
 assert.ok(path[0]>path[1]&&path[1]>path[2])
 assert.ok(river[0]<river[1]&&river[0]<river[2])
 assert.ok(wood[1]<path[1]&&wood[0]>wood[1])
 assert.deepEqual([grass[3],path[3],river[3],wood[3]],[230,127,96,255])
})

test('花瓣变浅、叶色收敛，图集的空白区域保持透明',()=>{
 // 3 × 2 图集。用每格中心取样，避开相邻图块间的透明留白。
 const pixels=new Uint8ClampedArray(9*6*4)
 const sample=(tile,rgb,alpha=255)=>{
  const i=(9+tile*3+1)*4
  pixels.set([...rgb,alpha],i)
  return pixels.subarray(i,i+4)
 }
 const leaf=sample(0,[125,196,26])
 const pink=sample(1,[243,82,98])
 const blank=sample(2,[13,49,18],0)
 shadeAtlas('trees',pixels,9,6)
 assert.ok(leaf[1]>leaf[0]&&leaf[1]-leaf[2]<196-26)
 assert.ok(pink[0]>pink[1]&&pink[1]>82&&pink[2]>98)
 assert.ok(pink[0]-Math.min(pink[1],pink[2])<243-82)
 assert.deepEqual(Array.from(blank),[13,49,18,0])
})
