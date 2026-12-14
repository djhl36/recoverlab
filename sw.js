// RecoverLab 서비스 워커: 인터넷이 없어도 앱이 열리도록 앱 파일을 보관하고, 새 버전은 받아 두었다가 앱에서 '업데이트'를 누르면 바꿉니다.
// 화면(HTML) · 아이콘 · 매니페스트는 이 버전의 보관본으로 바로 엽니다. 브라우저가 바뀐 sw.js를 찾으면 새 버전을 통째로 받아 기다리게 하고,
// 앱이 SKIP_WAITING을 보내면 바꿉니다(앱을 모두 닫으면 브라우저가 알아서 바꾸기도 합니다).
// 다른 사이트(영양 API 등) 요청과 사용자 데이터(localStorage)는 건드리지 않습니다.
const BUILD="7fd4867a95",VER="V1.9.4",NOTES="홈: 도는 근육 모형(근육별 회복 %·색), 자주 쓴 루틴으로 바로 운동 시작 · 회복 그래프를 길게 눌러도 정보가 보이게 고침";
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
// 회복 체크 알림: 앱이 적어 둔 일정(rl-reminders 캐시)을 보고, 브라우저가 주기적 동기화로 깨워 줄 때 놓친 알림을 보냅니다.
// 앱 화면을 보고 있으면 앱이 직접 알리므로 여기서는 보내지 않습니다. 알림을 누르면 그 운동의 피로 기록을 엽니다.
const RCACHE='rl-reminders',RFILE='./__rl_reminders.json';
async function remindNow(){const c=await caches.open(RCACHE),hit=await c.match(RFILE);if(!hit)return;const f=await hit.json(),now=Date.now();
 const due=(f.items||[]).filter(x=>!x.sent&&x.at<=now&&now<x.until);if(!due.length)return;
 const ws=await self.clients.matchAll({type:'window'});if(ws.some(w=>w.visibilityState==='visible'))return;
 for(const x of due){await self.registration.showNotification(x.title+' · 회복 체크',{body:'운동 후 '+x.h+'시간 · 지금 피로'+(x.h<=4?'와 먹은 음식을':'를')+' 기록하세요.',tag:x.key,icon:'icon-192.png',data:{wid:x.wid}});x.sent=true;}
 await c.put(RFILE,new Response(JSON.stringify(f),{headers:{'content-type':'application/json'}}));}
self.addEventListener('periodicsync',e=>{if(e.tag==='rl-remind')e.waitUntil(remindNow().catch(()=>{}));});
self.addEventListener('notificationclick',e=>{e.notification.close();const wid=(e.notification.data||{}).wid||'';e.waitUntil((async()=>{
 const ws=await self.clients.matchAll({type:'window',includeUncontrolled:true}),w=ws.find(c=>new URL(c.url).pathname.startsWith(ROOT));
 if(w){await w.focus();w.postMessage({type:'OPEN_CHECK',wid});return;}
 await self.clients.openWindow(ROOT+'?check='+encodeURIComponent(wid));})());});
