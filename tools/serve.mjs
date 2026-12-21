import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
const mime={html:'text/html; charset=utf-8',css:'text/css',mjs:'text/javascript',webp:'image/webp',js:'text/javascript'}
const port=Number(process.argv[2]||4173)
createServer(async(req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname
 if(pathname==='/'&&process.argv.includes('--village')){
  res.writeHead(302,{Location:'/village/'});res.end();return
 }
 const file=pathname==='/'?'index.html':pathname==='/village/'?'village/index.html':pathname.slice(1)
 if(!/^(?:(?:village\/)?[\w-]+\.(?:mjs|html|css|js)|art\/[\w-]+\.webp)$/.test(file)){res.writeHead(404);return res.end()}
 try{
 const buf=await readFile(file)
 res.writeHead(200,{'Content-Type':mime[file.split('.').pop()],'Cache-Control':'no-cache'})
 res.end(buf)
 }catch{res.writeHead(404);res.end()}
}).listen(port,'127.0.0.1',()=>console.log('归乡已启动 http://127.0.0.1:'+port))
