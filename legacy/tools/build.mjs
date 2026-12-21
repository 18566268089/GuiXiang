import {build} from 'esbuild'
import sharp from 'sharp'
import {readFile,writeFile,readdir,mkdir} from 'node:fs/promises'
const {outputFiles}=await build({entryPoints:['legacy/main.mjs'],bundle:true,write:false,format:'iife',target:'es2021',minify:true})
const index=await readFile('legacy/index.html','utf8')
const links=/<link rel="stylesheet" href="([\w-]+\.css)">/g
const styles=Object.fromEntries(await Promise.all([...index.matchAll(links)].map(async ([,name])=>[name,await readFile('legacy/'+name,'utf8')])))
const template=index.replace(links,(_,name)=>'<style>'+styles[name]+'</style>')
const script=outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
const files=(await readdir('assets/atlas')).filter(n=>n.endsWith('.webp'))
async function bundle(file,scale){
 const assets={}
 for(const name of files){
  let bytes=await readFile('assets/atlas/'+name),format='webp'
  if(scale!==1){
   const image=sharp(bytes)
   const {width,height,hasAlpha}=await image.metadata()
   // 单独产出小体积离线包。透明图用调色板 PNG 保留透明通道，底图用 JPEG。
   image.resize(Math.round(width*scale),Math.round(height*scale),{fit:'fill'})
   format=hasAlpha?'png':'jpeg'
   bytes=await (hasAlpha?image.png({palette:true,effort:4,dither:.45}):image.jpeg({quality:85})).toBuffer()
  }
  assets[name.slice(0,-5)]='data:image/'+format+';base64,'+bytes.toString('base64')
 }
 const code='window.ART_SCALE='+scale+';window.ART='+JSON.stringify(assets)+';'+script
 const html=template.replace('<script type="module" src="main.mjs"></script>',()=>'<script>'+code+'</script>')
 await writeFile(file,html)
 console.log(file,Buffer.byteLength(html),'bytes')
}
await mkdir('dist',{recursive:true})
await bundle('dist/归乡.html',1)
await bundle('dist/归乡·手机.html',.5)
