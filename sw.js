// RecoverLab 서비스 워커: 인터넷이 없어도 앱이 열리도록 앱 파일을 보관하고, 새 버전은 받아 두었다가 앱에서 '업데이트'를 누르면 바꿉니다.
// 화면(HTML) · 아이콘 · 매니페스트는 이 버전의 보관본으로 바로 엽니다. 브라우저가 바뀐 sw.js를 찾으면 새 버전을 통째로 받아 기다리게 하고,
// 앱이 SKIP_WAITING을 보내면 바꿉니다(앱을 모두 닫으면 브라우저가 알아서 바꾸기도 합니다).
// 다른 사이트(영양 API 등) 요청과 사용자 데이터(localStorage)는 건드리지 않습니다.
const BUILD="88f64ed7e7",VER="V1.9.2",NOTES="새 버전이 나오면 앱에서 업데이트를 알려 줍니다.";
const CACHE='recoverlab-'+BUILD,ROOT=new URL('./',self.location).pathname;
const ASSETS=['./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-maskable-512.png'];
self.addEventListener('install',e=>{e.waitUntil((async()=>{
 // 배포 직후 서버가 아직 예전 화면을 주면 설치를 실패시켜, 다음 확인 때 다시 받습니다.
 const res=await fetch(new Request('./',{cache:'reload'}));if(!res.ok)throw new Error('index '+res.status);
 if(!(await res.clone().text()).includes('content="'+BUILD+'"'))throw new Error('index is not build '+BUILD);
 const c=await caches.open(CACHE);await c.put('./',res);await c.addAll(ASSETS.map(u=>new Request(u,{cache:'reload'})));})());});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('recoverlab-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('message',e=>{const d=e.data||{};if(d.type==='SKIP_WAITING')self.skipWaiting();else if(d.type==='INFO'&&e.ports[0])e.ports[0].postMessage({build:BUILD,ver:VER,notes:NOTES});});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);if(u.origin!==self.location.origin)return;
 if(r.mode==='navigate'){if(u.pathname!==ROOT&&u.pathname!==ROOT+'index.html')return;e.respondWith(caches.open(CACHE).then(c=>c.match('./')).then(hit=>hit||fetch(r)));return;}
 e.respondWith(caches.open(CACHE).then(c=>c.match(r,{ignoreSearch:true})).then(hit=>hit||fetch(r)));});
