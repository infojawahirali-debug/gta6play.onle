"use strict";
self.addEventListener("install",e=>e.waitUntil(self.skipWaiting()));
self.addEventListener("activate",e=>e.waitUntil((async()=>{try{const keys=await caches.keys();await Promise.all(keys.filter(k=>k.startsWith("playgta6-assets-")).map(k=>caches.delete(k)));}finally{await self.registration.unregister();}})()));
