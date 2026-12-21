import {build} from 'esbuild'
import sharp from 'sharp'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {art} from '../village/assets.mjs'
const {outputFiles}=await build({entryPoints:['village/main.mjs'],bundle:true,write:false,format:'iife',target:'es2021',minify:true})
const script=outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
let html=await readFile('village/index.html','utf8')
for(const [link,file] of html.matchAll(/<link rel="stylesheet" href="((?:\.\.\/)?[\w-]+\.css)">/g)){
  const css=await readFile('village/'+file,'utf8')
  html=html.replace(link,()=>'<style>'+css+'</style>')
}
await mkdir('dist',{recursive:true})
for(const mobile of [false,true]){
  const assets={}
  for(const name of art){
    let bytes=await readFile('art/'+name+'.webp'),format='webp'
    if(mobile){
      const image=sharp(bytes)
      const {width,height,hasAlpha}=await image.metadata()
      image.resize(Math.round(width/2),Math.round(height/2),{fit:'fill'})
      format=hasAlpha?'png':'jpeg'
      bytes=await (hasAlpha?image.png({palette:true,effort:3,dither:.45}):image.jpeg({quality:86})).toBuffer()
    }
    assets[name]='data:image/'+format+';base64,'+bytes.toString('base64')
  }
  const file='dist/归乡·新版'+(mobile?'手机':'')+'.html'
  const code='window.ART_SCALE='+(mobile?.5:1)+';window.ART='+JSON.stringify(assets)+';'+script
  const page=html.replace('<script type="module" src="main.mjs"></script>',()=>'<script>'+code+'</script>')
  await writeFile(file,page)
  console.log(file,Buffer.byteLength(page),'bytes')
}
