import http from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {mkdirSync,readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {handle,tick} from './core.mjs';

export function localDatabase(path=':memory:'){
 const db=new DatabaseSync(path);
 db.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;');
 db.exec(readFileSync(new URL('./drizzle/0000_studio.sql',import.meta.url),'utf8'));
 function statement(query,values=[]){
  const s=db.prepare(query);
  return {bind:(...args)=>statement(query,args),all:()=>({results:s.all(...values)}),first:()=>s.get(...values),run:()=>({meta:{changes:Number(s.run(...values).changes)}})};
 }
 return {prepare:statement,batch(list){db.exec('BEGIN IMMEDIATE');try{const r=list.map(s=>s.run());db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}},close:()=>db.close()};
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1]){
 mkdirSync(new URL('./.data/',import.meta.url),{recursive:true});
 const env={...process.env,DB:localDatabase(fileURLToPath(new URL('./.data/studio.sqlite',import.meta.url)))};
 const port=Number(env.PORT)||4174;
 const server=http.createServer(async(req,res)=>{
  try{
   if(!['127.0.0.1:'+port,'localhost:'+port].includes(req.headers.host)){res.writeHead(403).end();return}
   const address=new URL(req.url,'http://'+req.headers.host),path=address.pathname;
   if(path.startsWith('/api/')||path.startsWith('/webhook/')){
    const parts=[];let size=0;for await(const part of req){size+=part.length;if(size>35000){res.writeHead(413).end();return}parts.push(part)}
    const request=new Request(address,{method:req.method,headers:req.headers,...(req.method==='POST'?{body:Buffer.concat(parts)}:{})});
    const response=await handle(request,env);res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));return;
   }
   const files={'/':['index.html','text/html'],'/app.js':['app.js','text/javascript'],'/style.css':['style.css','text/css'],'/art.webp':['art.webp','image/webp']};
   if(!Object.hasOwn(files,path)){res.writeHead(404).end();return}
   const [file,type]=files[path];res.writeHead(200,{'content-type':type,'x-content-type-options':'nosniff'});res.end(readFileSync(new URL('./public/'+file,import.meta.url)));
  }catch{if(!res.headersSent)res.writeHead(500);res.end()}
 });
 let busy=false;
 setInterval(async()=>{if(busy)return;busy=true;try{await tick(env)}catch(e){console.error('Worker:',e.message)}finally{busy=false}},3000).unref();
 server.on('error',e=>{console.error(e.code==='EADDRINUSE'?'Port '+port+' is in use. Set PORT in .env to another port.':e.message);process.exit(1)});
 server.listen(port,'127.0.0.1',()=>console.log('Postcraft Studio  http://127.0.0.1:'+port));
}
