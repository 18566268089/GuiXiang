import sharp from 'sharp'
import {readdir,mkdir} from 'node:fs/promises'

await mkdir('assets/atlas',{recursive:true})
// 旧图保留作版本对照。正式包只使用绘本源图和沿用的书法题字。
async function encode(name,image){
  const out=await image.webp({quality:90,alphaQuality:100}).toFile('assets/atlas/'+name+'.webp')
  console.log(name,out.width,out.height,out.size)
}
const only=process.argv.slice(2)
if(!only.length||only.includes('logo'))await encode('logo',sharp('art-source/logo.png'))
for(const file of await readdir('art-source/book')){
  if(!file.endsWith('.png'))continue
  if(only.length&&!only.includes(file.slice(0,-4)))continue
  const image=sharp('art-source/book/'+file)
  if(/^goods[1-4]\.png$/.test(file))image.resize(900,720,{fit:'fill'})
  if(file==='satchel.png')image.resize(1024,1024)
  if(file==='encounters.png')image.resize(960,720)
  if(file==='benchTop.png')image.resize(960,480)
  if(file==='chapters.png'){
    // 画面间有细白边，排除分隔线，四个横幅各自独立加载。
    const {width,height}=await image.metadata()
    for(const [i,id] of ['spring','summer','autumn','winter'].entries()){
      const top=Math.round(height*i/4)+4
      await encode(id,image.clone().extract({left:0,top,width,height:Math.round(height/4)-8}))
    }
  }else await encode(file.slice(0,-4),image)
}
