"use strict";
const CACHE_NAME="playgta6-assets-20261206-v5";
const ASSET_ROOT="/assets/";
const ROOT_ASSETS=new Set(["/favicon.ico","/manifest.webmanifest"]);
const KNOWN_SIZES={
 "/assets/video/loader-bg.mp4":5983941,
 "/assets/video/intro.mp4":2559959,
 "/assets/video/opening-part-1-1.mp4":19332895,
 "/assets/video/opening-part-2.mp4":23630541,
 "/assets/video/opening-part-3.mp4":22275610
};
self.addEventListener("install",event=>{
 event.waitUntil(self.skipWaiting());
});
self.addEventListener("activate",event=>{
 event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(key=>key.startsWith("playgta6-assets-")&&key!==CACHE_NAME).map(key=>caches.delete(key)));
  await self.clients.claim();
 })());
});
function rangeResponse(full,rangeHeader,size){
 const match=/^bytes=(\d*)-(\d*)$/i.exec(rangeHeader||"");
 if(!match||(!match[1]&&!match[2]))return new Response(null,{status:416,headers:{"Content-Range":"bytes */"+size}});
 let start=match[1]?Number(match[1]):Math.max(0,size-Number(match[2]));
 let end=match[2]&&match[1]?Math.min(Number(match[2]),size-1):(match[1]?size-1:size-1);
 if(!match[1])end=size-1;
 if(start<0||start>=size||end<start)return new Response(null,{status:416,headers:{"Content-Range":"bytes */"+size}});
 const headers=new Headers(full.headers);
 headers.set("Accept-Ranges","bytes");
 headers.set("Content-Range","bytes "+start+"-"+end+"/"+size);
 headers.set("Content-Length",String(end-start+1));
 headers.delete("Content-Encoding");
 headers.delete("Content-Length-Original");
 const reader=full.body.getReader();
 let position=0;
 const body=new ReadableStream({
  async pull(controller){
   try{
    while(position<=end){
     const part=await reader.read();
     if(part.done){controller.close();return}
     const chunk=part.value;
     const chunkStart=position;
     const chunkEnd=position+chunk.byteLength-1;
     position+=chunk.byteLength;
     if(chunkEnd<start)continue;
     const from=Math.max(0,start-chunkStart);
     const to=Math.min(chunk.byteLength,end-chunkStart+1);
     if(to>from)controller.enqueue(chunk.slice(from,to));
     if(position>end){try{await reader.cancel()}catch(e){}controller.close();return}
    }
    controller.close();
   }catch(error){controller.error(error)}
  },
  cancel(){return reader.cancel()}
 });
 return new Response(body,{status:206,statusText:"Partial Content",headers});
}
self.addEventListener("fetch",event=>{
 const request=event.request;
 if(request.method!=="GET")return;
 const url=new URL(request.url);
 if(url.origin!==self.location.origin||(!url.pathname.startsWith(ASSET_ROOT)&&!ROOT_ASSETS.has(url.pathname)))return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE_NAME);
  const key=new Request(url.origin+url.pathname,{method:"GET"});
  const cached=await cache.match(key);
  if(!cached)return fetch(request);
  const range=request.headers.get("Range");
  if(range&&url.pathname.startsWith("/assets/video/")){
   const size=Number(cached.headers.get("Content-Length"))||KNOWN_SIZES[url.pathname];
   if(!size)return fetch(request);
   return rangeResponse(cached,range,size);
  }
  return cached;
 })());
});