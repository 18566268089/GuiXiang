// Run with node demo/build.mjs from the repository root. No change to the main game bundle.
import {build} from 'esbuild'
import sharp from 'sharp'
import {mkdir,writeFile,readFile} from 'node:fs/promises'
import {ids} from './stories.mjs'
import {existsSync} from 'node:fs'
const {outputFiles}=await build({entryPoints:['demo/app.mjs'],bundle:true,write:false,format:'iife',target:'es2021',minify:true})
const pictures={}
await Promise.all(ids.map(async id=>{
 const src='demo/art/'+id+'.png'
 const dest='qa/cached-'+id+'.webp'
 let bytes
 if(process.argv.includes('--fast')&&existsSync(dest))bytes=await readFile(dest)
 else{
  bytes=await sharp(src).webp({quality:id==='B'||id==='F'?97:92,effort:4}).toBuffer()
  if(existsSync('qa'))await writeFile(dest,bytes)
 }
 pictures[id]='data:image/webp;base64,'+bytes.toString('base64')
}))
const code='window.PAINTS='+JSON.stringify(pictures)+';'+outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
const html=await readFile('demo/index.html','utf8')
const css=await readFile('demo/demo.css','utf8')
const output=html.replace('<link rel="stylesheet" href="demo.css">',()=>'<style>'+css+'</style>').replace('<script type="module" src="app.mjs"></script>',()=>'<script>'+code+'</script>')
await mkdir('dist',{recursive:true})
await writeFile('dist/归乡·七幅小镇.html',output)
console.log('dist/归乡·七幅小镇.html',Buffer.byteLength(output),'bytes')
