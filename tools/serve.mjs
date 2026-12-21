import {createServer} from 'node:http'
import {webFile} from './web-files.mjs'
const legacy=process.argv.includes('--legacy')
const port=Number(process.argv.slice(2).find(s=>/^\d+$/.test(s))||(legacy?4173:4186))
createServer(async(req,res)=>{
 try{
    const path=new URL(req.url,'http://localhost').pathname
    if(!legacy&&['/','/index.html','/village/','/village/index.html'].includes(path)){
      res.writeHead(302,{Location:'/src/'});return res.end()
    }
    const file=await webFile(path,legacy)
    if(!file){res.writeHead(404);return res.end()}
    res.writeHead(200,{'Content-Type':file.contentType,'Cache-Control':'no-cache'})
    res.end(file.body)
 }catch{res.writeHead(500);res.end()}
}).listen(port,'127.0.0.1',()=>console.log('归乡已启动 http://127.0.0.1:'+port))
