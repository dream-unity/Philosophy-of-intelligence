'use strict';
const endpoint='https://poi-alevels-access.vercel.app/api/content';
const prefix='/a-levels/play/';
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
const pending=new Map();
async function ask(id){
  const pages=(await self.clients.matchAll({type:'window',includeUncontrolled:true})).filter(page=>{
    const url=new URL(page.url);
    return page.frameType==='top-level'&&url.origin===location.origin&&/^\/a-levels\/(index\.html)?$/.test(url.pathname);
  });
  if(!pages.length)return null;
  return new Promise(resolve=>{
    const ports=[];
    function finish(info){clearTimeout(timer);for(const port of ports)port.close();resolve(info)}
    const timer=setTimeout(()=>finish(null),3500);
    for(const page of pages){
      const channel=new MessageChannel();
      ports.push(channel.port1);
      channel.port1.onmessage=e=>finish({page,token:e.data});
      page.postMessage({type:'credentials',id},[channel.port2]);
    }
  });
}
function credentials(id){
  if(!pending.has(id))pending.set(id,ask(id).finally(()=>pending.delete(id)));
  return pending.get(id);
}
const denied=()=>new Response('Sign in at /a-levels to continue.',{status:401,headers:{'Cache-Control':'no-store'}});
async function handle(request,url){
  const key=url.pathname.slice(prefix.length);
  const id=key.split('/')[0];
  if(!/^[a-f0-9-]{36}$/.test(id)||request.method!=='GET')return denied();
  let path=key.slice(id.length+1);
  if(path.endsWith('/'))path+='index.html';
  const client=await credentials(id);
  if(!client?.token)return denied();
  try{
    const response=await fetch(endpoint+'?path='+encodeURIComponent(path),{
      credentials:'omit',cache:'no-store',mode:'cors',redirect:'error',referrerPolicy:'no-referrer',
      headers:{Authorization:'Bearer '+client.token}
    });
    if(response.status===401){client.page.postMessage({type:'expired',id});return denied()}
    if(!response.ok)return new Response('This file is unavailable.',{status:response.status,headers:{'Cache-Control':'no-store'}});
    const headers=new Headers({'Content-Type':response.headers.get('Content-Type')||'application/octet-stream',
      'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff',
      'Content-Security-Policy':"frame-ancestors 'self'; base-uri 'none'; object-src 'none'"});
    if(/^game\/A-Levels-Relational\.(html|zip|apk)$/.test(path))headers.set('Content-Disposition','attachment; filename="'+path.slice(5)+'"');
    return new Response(response.body,{status:200,headers});
  }catch{return new Response('Connection unavailable.',{status:503})}
}
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  if(url.origin===location.origin&&url.pathname.startsWith(prefix))event.respondWith(handle(event.request,url));
});
