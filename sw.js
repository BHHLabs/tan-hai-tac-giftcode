"use strict";
const ROOT=new URL("./",self.location.href);
self.addEventListener("install",e=>e.waitUntil(self.skipWaiting()));
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
// No cached giftcodes: expired codes must never be served from an offline cache.
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);if(e.request.method!=="GET"||u.origin!==ROOT.origin||!u.pathname.startsWith(ROOT.pathname)||e.request.mode!=="navigate")return;
  e.respondWith(fetch(e.request).catch(()=>new Response('<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Ngoại tuyến</title><body style="font:16px system-ui;padding:30px"><h1>Chưa có kết nối mạng</h1><p>Kho giftcode cần mạng để kiểm tra thời hạn và mã mới.</p><button onclick="location.reload()">Thử lại</button></body></html>',{headers:{"Content-Type":"text/html;charset=UTF-8"}})));
});
self.addEventListener("notificationclick",e=>{e.notification.close();e.waitUntil((async()=>{const list=await self.clients.matchAll({type:"window",includeUncontrolled:true});const existing=list.find(c=>c.url===ROOT.href);if(existing){await existing.focus();return}await self.clients.openWindow(ROOT.href)})())});
