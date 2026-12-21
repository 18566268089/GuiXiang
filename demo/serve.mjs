import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
const port=Number(process.argv[2]||4175)
const file=new URL('../dist/归乡·七幅小镇.html',import.meta.url)
createServer(async(req,res)=>{
 if(req.url.split('?')[0]!=='/'){res.writeHead(404);res.end();return}
 try{
  const html=await readFile(file)
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'})
  res.end(html)
 }catch{res.writeHead(503);res.end('Run node demo/build.mjs first.')}
}).listen(port,'127.0.0.1',()=>console.log('归乡 · 七幅小镇 http://127.0.0.1:'+port+'/'))
