# RecoverLab 빌드
#  src/의 앱 소스(app.js · app.css)를 실험실 화면(lab_V1.7.html)에 넣어 한 파일로 만들고,
#  GitHub Pages용 설치형 웹앱 파일을 저장소 맨 위에 씁니다.
#
#  사용: python tools/build.py          (Python 3 + Pillow: pip install pillow)
#   · 저장소 맨 위: index.html · sw.js · manifest.webmanifest · icon-*.png → 커밋 · 푸시하면 GitHub Pages로 배포
#   · dist/RecoverLab_<버전>.html: 파일로 바로 여는 단일 파일(설치 · 오프라인 · 업데이트 알림 없음, 백업용)
#
#  버전은 src/app.js의 APP_VER, 업데이트 알림의 '바뀐 점'은 src/update_note.txt에서 읽습니다.
#  아이콘은 없을 때만 그립니다(글꼴이 다른 컴퓨터에서 빌드해도 아이콘과 빌드 번호가 바뀌지 않도록).
import os,re,json,hashlib

ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC=os.path.join(ROOT,'src');DIST=os.path.join(ROOT,'dist');OUT=ROOT
def rd(n):return open(os.path.join(SRC,n),encoding='utf-8').read()
def wr(path,text):open(path,'w',encoding='utf-8',newline='\n').write(text)

js=rd('app.js');css=rd('app.css');t=rd('lab_V1.7.html');NOTES=rd('update_note.txt').strip()
VER=re.search(r"const APP_VER='([^']+)'",js).group(1)
assert '</script' not in js.lower() and '<!--' not in js and '</style' not in css.lower()
assert NOTES and len(NOTES)<=120,'src/update_note.txt: 한 줄, 120자 이하'

# ---------- 1. 단일 파일: V1.7 실험실 화면을 그대로 두고 운동 기록 앱 화면을 얹습니다 ----------
def R(old,new,count=1):
    global t
    n=t.count(old)
    assert n==count,(n,old[:90])
    t=t.replace(old,new)

# 제목 · 배지 · 바닥글 · 코드 주석
R('<title>RecoverLab | 운동 회복 코치 V1.7</title>',f'<title>RecoverLab | 운동 기록 · 회복 코치 {VER}</title>')
R("$('engineBadge').textContent='● 로컬 브라우저 엔진 · V1.7'",f"$('engineBadge').textContent='● 로컬 브라우저 엔진 · {VER}'")
R('<div class="footer">RecoverLab V1.7 · 사람의',f'<div class="footer">RecoverLab {VER} · 사람의')
R('and in V1.7 for performance-test calibration.','and in V1.7 for performance-test calibration. V1.8 adds a workout-logging app shell (routines, per-set RIR, multi-exercise muscle accumulation, food log, reports) on top of this lab UI; V1.9 makes it an installable Android web app and lets every recovery check-in carry a food log.')

# 내보내기: 운동 기록 · 루틴 · 내 음식 · 앱 설정(API 인증키 제외)을 같은 파일에 담습니다.
R("app:'RecoverLab V1.7'",f"app:'RecoverLab {VER}'")
R("sessions:sessions.map(compactSession)}","sessions:sessions.map(compactSession),...(window.appExportData?appExportData():{})}")
R("$('userMsg').textContent=`세션 ${sessions.length}개와 프로필·설정·임시 기록을 내보냈습니다.`;",
  "$('userMsg').textContent=`세션 ${sessions.length}개${data.workouts?` · 운동 기록 ${data.workouts.length}개 · 루틴 ${data.routines.length}개`:''}와 프로필·설정·임시 기록을 내보냈습니다.${data.workouts?' (영양 API 인증키는 제외)':''}`;")
# 가져오기: 검사·정리한 앱 데이터를 새 사용자 키에 함께 씁니다.
R("name=String(d.user?.name||'가져온 사용자').slice(0,24)+' (가져옴)',id=newUserId(),written=[];",
  "name=String(d.user?.name||'가져온 사용자').slice(0,24)+' (가져옴)',id=newUserId(),written=[],appE=window.appImportEntries?appImportEntries(d):[],nW=(appE.find(e=>e[0]==='workouts')?.[1]||[]).length;")
R("try{for(const [k,v] of [['sessions',ss],['profile',prof],['advanced',adv],['draft',dr]]){",
  "try{for(const [k,v] of [['sessions',ss],['profile',prof],['advanced',adv],['draft',dr],...appE]){")
R("세션 ${ss.length}개${skipped?` (형식 오류 ${skipped}개 제외)`:''}를","세션 ${ss.length}개${skipped?` (형식 오류 ${skipped}개 제외)`:''}${nW?` · 운동 기록 ${nW}개`:''}를")

# 앱 화면 삽입
R('</head>','<style id="appStyle">\n'+css+'\n</style>\n</head>')
R('<body>','''<body class="app-mode">
<div id="labBar"><button id="labBack" type="button">← 앱으로</button><span>실험실 · 단일 운동 상세 계산과 수행 테스트 보정</span></div>
<div id="app" class="a-app"><header id="appTop" class="a-top"></header><main id="appMain" class="a-main"></main><div id="restBar" class="a-restbar" hidden></div><div id="liveBar" class="a-livebar" hidden></div><nav id="appNav" class="a-nav" aria-label="앱 메뉴"></nav><div id="sheet" class="a-sheet" hidden><div class="a-sheet-back"></div><div id="sheetCard" class="a-sheet-card" role="dialog" aria-modal="true" aria-label="메뉴"></div></div><div id="appToast" class="a-toast" role="status" aria-live="polite"></div></div>''')
R('</body></html>','<script id="appScript">\n'+js+'\n</script>\n</body></html>')
html=t
os.makedirs(DIST,exist_ok=True)
single=os.path.join(DIST,f'RecoverLab_{VER}.html')
wr(single,html)

# ---------- 2. GitHub Pages(https) 설치형 웹앱: 매니페스트 · 서비스 워커 · 아이콘 ----------
TEAL=(8,127,114,255);WHITE=(255,255,255,255)
def icon(size,maskable):
    from PIL import Image,ImageDraw,ImageFont
    def font(px):
        for f in [r'C:/Windows/Fonts/segoeuib.ttf',r'C:/Windows/Fonts/arialbd.ttf']:
            if os.path.exists(f):return ImageFont.truetype(f,px)
        return ImageFont.load_default()
    S=size*4;im=Image.new('RGBA',(S,S),(0,0,0,0));d=ImageDraw.Draw(im)
    if maskable:d.rectangle([0,0,S,S],fill=TEAL)
    else:d.rounded_rectangle([0,0,S-1,S-1],radius=int(S*.22),fill=TEAL)
    scale=.56 if maskable else .70   # maskable: 가운데 80% 안전 영역 안에 그림
    # 'R' + 회복 곡선(아래쪽 상승 곡선)
    f=font(int(S*scale*.78));bb=d.textbbox((0,0),'R',font=f);w,h=bb[2]-bb[0],bb[3]-bb[1]
    cx,cy=S/2,S/2-S*scale*.13
    d.text((cx-w/2-bb[0],cy-h/2-bb[1]),'R',font=f,fill=WHITE)
    lw=max(2,int(S*.035));y0=cy+h/2+S*scale*.20;x0=S/2-S*scale*.42;x1=S/2+S*scale*.42
    pts=[(x0,y0),(x0+(x1-x0)*.25,y0),(x0+(x1-x0)*.38,y0-S*scale*.10),(x0+(x1-x0)*.52,y0+S*scale*.06),(x0+(x1-x0)*.66,y0-S*scale*.02),(x1,y0-S*scale*.02)]
    d.line(pts,fill=WHITE,width=lw,joint='curve')
    return im.resize((size,size),Image.LANCZOS)
for name,size,mask in [('icon-192.png',192,False),('icon-512.png',512,False),('icon-maskable-512.png',512,True)]:
    p=os.path.join(OUT,name)
    if not os.path.exists(p):icon(size,mask).save(p)

assert html.count('<meta content="light" name="color-scheme"/>')==1
man={"id":"./","name":"RecoverLab 운동 기록 · 회복 코치","short_name":"RecoverLab","description":"세트별 운동 기록, 근육별 손상·회복 예측, 음식 기록, 주·월·연 리포트","lang":"ko","dir":"ltr",
 "start_url":"./","scope":"./","display":"standalone","orientation":"portrait","background_color":"#e9edf3","theme_color":"#ffffff","categories":["health","fitness","sports"],
 "icons":[{"src":"icon-192.png","sizes":"192x192","type":"image/png","purpose":"any"},{"src":"icon-512.png","sizes":"512x512","type":"image/png","purpose":"any"},{"src":"icon-maskable-512.png","sizes":"512x512","type":"image/png","purpose":"maskable"}]}
sw='''// RecoverLab 서비스 워커: 인터넷이 없어도 앱이 열리도록 앱 파일을 보관하고, 새 버전은 받아 두었다가 앱에서 '업데이트'를 누르면 바꿉니다.
// 화면(HTML) · 아이콘 · 매니페스트는 이 버전의 보관본으로 바로 엽니다. 브라우저가 바뀐 sw.js를 찾으면 새 버전을 통째로 받아 기다리게 하고,
// 앱이 SKIP_WAITING을 보내면 바꿉니다(앱을 모두 닫으면 브라우저가 알아서 바꾸기도 합니다).
// 다른 사이트(영양 API 등) 요청과 사용자 데이터(localStorage)는 건드리지 않습니다.
const BUILD=__BUILD__,VER=__VER__,NOTES=__NOTES__;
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
'''
icons=b''.join(open(os.path.join(OUT,n),'rb').read() for n in ['icon-192.png','icon-512.png','icon-maskable-512.png'])
# 빌드 번호: 화면 · 서비스 워커 · 매니페스트 · 아이콘 · 안내문이 하나라도 바뀌면 달라집니다.
# 화면에도 넣어, 서비스 워커가 맞는 화면을 받았는지 확인합니다. 빌드 번호가 바뀌어야 설치된 앱에 업데이트 알림이 뜹니다.
build=hashlib.sha256(html.encode('utf-8')+sw.encode('utf-8')+json.dumps(man,ensure_ascii=False).encode('utf-8')+icons+NOTES.encode('utf-8')).hexdigest()[:10]
head=f'''<meta content="light" name="color-scheme"/>
<meta name="rl-build" content="{build}">
<link rel="manifest" href="manifest.webmanifest">
<meta name="theme-color" content="#ffffff">
<meta name="mobile-web-app-capable" content="yes">
<link rel="icon" type="image/png" sizes="192x192" href="icon-192.png">
<link rel="apple-touch-icon" href="icon-192.png">'''
wr(os.path.join(OUT,'index.html'),html.replace('<meta content="light" name="color-scheme"/>',head))
wr(os.path.join(OUT,'manifest.webmanifest'),json.dumps(man,ensure_ascii=False,indent=2)+'\n')
wr(os.path.join(OUT,'sw.js'),sw.replace('__BUILD__',json.dumps(build)).replace('__VER__',json.dumps(VER,ensure_ascii=False)).replace('__NOTES__',json.dumps(NOTES,ensure_ascii=False)))
print(f'{VER} · 빌드 {build}\n  사이트: index.html · sw.js · manifest.webmanifest (저장소 맨 위)\n  단일 파일: {os.path.relpath(single,ROOT)}')
