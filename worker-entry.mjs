export default {
 async fetch(request,env,ctx){
  const path=new URL(request.url).pathname;
  if(path.startsWith('/api/')||path.startsWith('/webhook/')){
   const external=path.startsWith('/webhook/');
   if(!external&&!request.headers.get('oai-authenticated-user-id')) return json({error:'Sign in to your private workspace.'},401);
   const response=await handle(request,env);
   if(request.method==='POST' && response.ok && (path==='/api/briefs'||path==='/webhook/wf04-social-content'))ctx.waitUntil(tick(env));
   return response;
  }
  if(!Object.hasOwn(assets,path))return new Response('Page not found',{status:404});
  const type=path.endsWith('.js')?'text/javascript':path.endsWith('.css')?'text/css':path.endsWith('.webp')?'image/webp':'text/html';
  return new Response(path.endsWith('.webp')?Uint8Array.from(atob(assets[path]),x=>x.charCodeAt(0)):assets[path],{headers:{'content-type':type,'x-content-type-options':'nosniff'}});
 },
 async scheduled(event,env,ctx){ctx.waitUntil(tick(env))}
};
