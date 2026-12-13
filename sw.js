// RecoverLab 서비스 워커: 인터넷이 없어도 앱이 열리도록 앱 파일만 보관합니다.
// 화면(HTML)은 네트워크 우선(브라우저 캐시를 거치지 않고 서버에 확인 · 3초 안에 오지 않거나 실패하면 보관본), 아이콘·매니페스트는 보관본 우선.
// 다른 사이트(영양 API 등) 요청과 사용자 데이터는 건드리지 않습니다. 기록은 브라우저 저장소(localStorage)에 있습니다.
const CACHE='recoverlab-a959af1961';
const ASSETS=['./','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-maskable-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('recoverlab-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);if(u.origin!==self.location.origin)return;
 if(r.mode==='navigate'){const net=fetch(new Request(r.url,{cache:'no-cache',credentials:'same-origin'})).then(res=>{if(res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put('./',copy));}return res;});e.waitUntil(net.then(()=>{},()=>{}));
  e.respondWith((async()=>{const cached=await caches.match('./');if(!cached)return net;return Promise.race([net.then(res=>res.ok?res:cached,()=>cached),new Promise(ok=>setTimeout(()=>ok(cached),3000))]);})());return;}
 e.respondWith(caches.match(r,{ignoreSearch:true}).then(hit=>hit||fetch(r)));});
