import {build} from 'esbuild'
import sharp from 'sharp'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {art} from '../src/render/assets.mjs'
const {outputFiles,metafile}=await build({entryPoints:['src/main.mjs'],bundle:true,metafile:true,write:false,format:'iife',target:'es2021',minify:true})
for(const file of Object.keys(metafile.inputs)){
  if(!file.startsWith('src/')&&!file.startsWith('config/generated/'))throw new Error('新版引用了工程外部模块 '+file)
}
const script=outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
let html=await readFile('src/index.html','utf8')
for(const [link,file] of html.matchAll(/<link rel="stylesheet" href="((?:[\w-]+\/)*[\w-]+\.css)">/g)){
  const css=await readFile('src/'+file,'utf8')
  html=html.replace(link,()=>'<style>'+css+'</style>')
}
const entry='<script type="module" src="main.mjs"></script>'
if(/<link\b[^>]*stylesheet/i.test(html)||!html.includes(entry))throw new Error('入口或外部样式未正确内嵌')
console.log('新版脚本',outputFiles[0].contents.length,'bytes')
await mkdir('dist',{recursive:true})
for(const mobile of [false,true]){
  const assets={}
  for(const name of art){
    let bytes=await readFile('assets/atlas/'+name+'.webp'),format='webp'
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
  const page=html.replace(entry,()=>'<script>'+code+'</script>')
  await writeFile(file,page)
  console.log(file,Buffer.byteLength(page),'bytes')
}
