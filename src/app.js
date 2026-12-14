// ===== RecoverLab V1.9.5 · 운동 기록 앱 화면 (안드로이드 설치형 웹앱) =====
// 루틴 · 실시간 운동 기록(세트별 kg · 회 · RIR, 휴식 타이머) · 근육별 손상·회복(여러 운동 누적 + 이전 운동 잔여) · 운동 직후 기록과 음식 · 주/월/연 리포트.
// 계산 엔진(기계적 일 · 손상 변환 · 회복 곡선 · 개인 보정)은 V1.7 그대로 쓰고, 기존 화면은 "실험실"로 남깁니다.
(()=>{'use strict';
const APP_VER='V1.9.5';
for(const k of ['workouts','routines','active','foods','app'])if(!USER_KINDS.includes(k))USER_KINDS.push(k);
const K={workouts:userKey('workouts'),routines:userKey('routines'),active:userKey('active'),foods:userKey('foods'),app:userKey('app')};
const MUS=Object.keys(SUSCEPT);
const MG=[['chest','가슴',['pectoralis_major']],['back','등',['latissimus_dorsi','erector_spinae']],['shoulder','어깨',['anterior_deltoid','lateral_deltoid']],['arm','팔',['elbow_flexors','triceps_brachii']],['leg','하체',['quadriceps','hamstrings','gluteals']]];
const NOV=[[1,'처음 해봄'],[.67,'초보'],[.33,'중급'],[0,'숙련']];
const REST_OPTS=[0,30,45,60,90,120,150,180,240,300];
const SET_TYPES={N:'일반',W:'웜업',D:'드롭',F:'실패'};
const ST={good:{i:'✓',t:'준비',cls:'good'},warn:{i:'◐',t:'회복 중',cls:'warn'},crit:{i:'▲',t:'회복 필요',cls:'crit'},fresh:{i:'✓',t:'최근 부하 없음',cls:'good'}};
// 회복 체크 알림 시점 · 밤 미루기 선택지 (설정을 읽을 때 쓰므로 앞에 둡니다)
const REMIND_MARKS=[12,24,36,48,72],QUIET_OPTS=[['off','끔'],['23-7','23시 – 7시'],['22-8','22시 – 8시'],['0-9','0시 – 9시']];
const APPDEF={rest:90,level:.33,customs:[],keepAwake:1,installHide:0,remind:{r2:1,marks:[24,48],quiet:'23-7'},remindSkip:[],api:{preset:'mfds',endpoint:'',key:'',keyParam:'serviceKey',queryParam:'',extra:'type=json&pageNo=1&numOfRows=10',fields:{name:'',base:'',kcal:'',carb:'',protein:'',fat:''}}};
// 정밀 모델(V1.5–V1.7) 운동의 장비 표시
const EQUIP={biceps_curl:'덤벨',leg_curl:'머신',squat:'바벨',bench_press:'바벨',lat_pulldown:'케이블',deadlift:'바벨',lateral_raise:'덤벨',overhead_press:'바벨'};
const LOAD_NOTE={biceps_curl:'kg/손',lateral_raise:'kg/손',leg_curl:'기구 표시 kg',lat_pulldown:'기구 표시 kg'};
// 일반 근사 운동: 근육 부하배분 L은 앱 가정(근거 문헌 없음). 기계적 일 = (중량 + 체중 비율 × 체중) × g × d × 반복.
// 손상 자극은 같은 운동의 기준 운동량 대비 비율이라 d(이동 거리 가정)는 비율에서 상쇄됩니다.
const GEN=[
 {id:'g_db_bench',name:'덤벨 벤치프레스',equip:'덤벨',load:'external',d:.45,muscles:[['pectoralis_major',1],['triceps_brachii',.7],['anterior_deltoid',.7]],loadNote:'kg/손'},
 {id:'g_incline_db_press',name:'인클라인 덤벨 프레스',equip:'덤벨',load:'external',d:.45,muscles:[['pectoralis_major',1],['anterior_deltoid',.8],['triceps_brachii',.6]],loadNote:'kg/손'},
 {id:'g_pushup',name:'푸시업',equip:'맨몸',load:'bodyweight',bw:.64,d:.3,muscles:[['pectoralis_major',1],['triceps_brachii',.7],['anterior_deltoid',.6]],loadNote:'추가 kg'},
 {id:'g_dips',name:'딥스',equip:'맨몸',load:'bodyweight',bw:.9,d:.4,muscles:[['triceps_brachii',1],['pectoralis_major',.8],['anterior_deltoid',.6]],loadNote:'추가 kg'},
 {id:'g_db_shoulder_press',name:'덤벨 숄더 프레스',equip:'덤벨',load:'external',d:.45,muscles:[['anterior_deltoid',1],['lateral_deltoid',.7],['triceps_brachii',.7]],loadNote:'kg/손'},
 {id:'g_pushdown',name:'케이블 푸시다운',equip:'케이블',load:'external',d:.35,muscles:[['triceps_brachii',1]],loadNote:'기구 표시 kg'},
 {id:'g_skullcrusher',name:'라잉 트라이셉스 익스텐션',equip:'바벨',load:'external',d:.3,muscles:[['triceps_brachii',1]]},
 {id:'g_pullup',name:'풀업',equip:'맨몸',load:'bodyweight',bw:.95,d:.5,muscles:[['latissimus_dorsi',1],['elbow_flexors',.8]],loadNote:'추가 kg'},
 {id:'g_barbell_row',name:'바벨 로우',equip:'바벨',load:'external',d:.45,muscles:[['latissimus_dorsi',1],['elbow_flexors',.6],['erector_spinae',.5]]},
 {id:'g_cable_row',name:'시티드 케이블 로우',equip:'케이블',load:'external',d:.45,muscles:[['latissimus_dorsi',1],['elbow_flexors',.6]],loadNote:'기구 표시 kg'},
 {id:'g_hammer_curl',name:'해머 컬',equip:'덤벨',load:'external',d:.3,muscles:[['elbow_flexors',1]],loadNote:'kg/손'},
 {id:'g_leg_press',name:'레그 프레스',equip:'머신',load:'external',d:.4,muscles:[['quadriceps',1],['gluteals',.6]],loadNote:'기구 표시 kg'},
 {id:'g_lunge',name:'덤벨 런지',equip:'덤벨',load:'bodyweight',bw:.8,d:.35,muscles:[['quadriceps',1],['gluteals',.8],['hamstrings',.3]],loadNote:'덤벨 합계 kg'},
 {id:'g_leg_ext',name:'레그 익스텐션',equip:'머신',load:'external',d:.35,muscles:[['quadriceps',1]],loadNote:'기구 표시 kg'},
 {id:'g_rdl',name:'루마니안 데드리프트',equip:'바벨',load:'external',d:.45,muscles:[['hamstrings',1],['gluteals',.8],['erector_spinae',.6]]},
 {id:'g_hip_thrust',name:'힙 쓰러스트',equip:'바벨',load:'external',d:.25,muscles:[['gluteals',1],['hamstrings',.4]]}];

// ---------- 공통 도우미 ----------
const esc=s=>escapeHTML(String(s??''));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const sum=a=>a.reduce((x,y)=>x+y,0);
const arr=a=>Array.isArray(a)?a:[];
const obj=o=>o&&typeof o==='object'&&!Array.isArray(o)?o:{};
const str=(s,n=80)=>typeof s==='string'?s.slice(0,n):'';
const numIn=(v,lo,hi,d)=>{const x=Number(v);return v!==null&&v!==''&&Number.isFinite(x)&&x>=lo&&x<=hi?x:d;};
const isoOr=v=>typeof v==='string'&&Number.isFinite(Date.parse(v))?new Date(v).toISOString():null;
const nowISO=()=>new Date().toISOString();
const mName=m=>names[m]||m;
const DOW='일월화수목금토';
function clock(s){s=Math.max(0,Math.floor(s));const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return h?`${h}:${String(m).padStart(2,'0')}:${String(x).padStart(2,'0')}`:`${m}:${String(x).padStart(2,'0')}`;}
function durText(s){const m=Math.round((s||0)/60);return m>=60?`${Math.floor(m/60)}시간 ${m%60}분`:`${m}분`;}
function dayText(iso,withTime=false){const d=new Date(iso);return `${d.getMonth()+1}월 ${d.getDate()}일 (${DOW[d.getDay()]})`+(withTime?` ${d.getHours()<12?'오전':'오후'} ${(d.getHours()%12)||12}:${String(d.getMinutes()).padStart(2,'0')}`:'');}
function relDay(iso){const d=new Date(iso),t=new Date();const a=new Date(d.getFullYear(),d.getMonth(),d.getDate()),b=new Date(t.getFullYear(),t.getMonth(),t.getDate()),n=Math.round((b-a)/864e5);return n===0?'오늘':n===1?'어제':n<7?`${n}일 전`:dayText(iso);}
function kg(v){return `${fmt(v,1)} kg`;}
function volText(v){return v>=10000?`${fmt(v/1000,1)}t`:`${fmt(v,0)} kg`;}
function etaText(h){if(h==null)return '30일 이후';if(h<=0)return '지금';const t=new Date(Date.now()+h*36e5);return `${h<24?`약 ${Math.round(h)}시간 후`:`약 ${fmt(h/24,1)}일 후`} · ${t.getMonth()+1}/${t.getDate()} ${t.getHours()}시`;}

// ---------- 저장 ----------
function loadKey(k,f){const v=readStore(K[k],null);return v??f;}
const DB={workouts:arr(loadKey('workouts',[])).filter(w=>w&&w.id&&w.started_at),routines:arr(loadKey('routines',[])).filter(r=>r&&r.id),foods:obj(loadKey('foods',{})),app:{...APPDEF,...obj(loadKey('app',{}))},active:loadKey('active',null)};
{const st=obj(DB.app.api);DB.app.api={...APPDEF.api,...st,fields:{...APPDEF.api.fields,...obj(st.fields)}};if(!st.preset&&st.endpoint)DB.app.api.preset='custom';if(!['mfds','custom'].includes(DB.app.api.preset))DB.app.api.preset='mfds';}DB.app.customs=arr(DB.app.customs);DB.app.remind=cleanRemind(DB.app.remind);DB.app.remindSkip=arr(DB.app.remindSkip).filter(k=>typeof k==='string').slice(-200);
// 이 페이지를 연 방식에서 브라우저 저장소(localStorage)를 쓸 수 있는지 확인합니다.
const STORAGE_OK=(()=>{try{const k='recoverlab.__probe';localStorage.setItem(k,'1');const ok=localStorage.getItem(k)==='1';localStorage.removeItem(k);return ok;}catch(e){return false;}})();
let dataVer=0;
function save(k){dataVer++;const ok=putStore(K[k],DB[k]);if(!ok)toast('브라우저 저장 공간이 부족합니다. 나 → 데이터 내보내기로 백업하세요.');return ok;}

// ---------- 운동 목록 ----------
function xlib(){const lib={};for(const [id,e] of Object.entries(EX))lib[id]={id,name:e.name,equip:EQUIP[id]||'',kind:'model',muscles:e.muscles.map(m=>[m.id,m.L]),loadNote:LOAD_NOTE[id]||''};for(const g of GEN)lib[g.id]={...g,kind:'generic'};for(const c of DB.app.customs)lib[c.id]={...c,kind:'custom'};return lib;}
function xdef(id){return xlib()[id]||{id,name:id,equip:'',kind:'unknown',muscles:[]};}
function primaryMuscle(X){return X.muscles?.slice().sort((a,b)=>b[1]-a[1])[0]?.[0]||null;}
function defaultNov(xid){return EX[xid]?(numIn(profile[xid],0,1,DB.app.level)):DB.app.level;}

// ---------- 계산: 세트별 기계적 일 ----------
// 정밀 모델 운동은 실험실 입력 양식(신체 프로필·각도·ROM 등)을 그대로 읽어 V1.7과 같은 입력을 만듭니다. 실험실 양식 값은 계산 뒤 되돌립니다.
const tplCache=new Map();
const LAB_IDS=['exercise','weight','reps','sets','rir','novelty','length','upperArm','bodyMass','leanMass','rom'],LAB_TXT=['workMeta','romHint','rirValue','noveltyValue','baselineHint'];
function profileVer(){return JSON.stringify(profile)+'|'+advancedIds.map(id=>$(id)?.value).join('|')+'|'+JSON.stringify({...$('rom')?.dataset})+'|'+$('rom')?.value+'|'+$('exercise')?.value;}
function labSnapshot(){return{mode,vals:LAB_IDS.map(id=>$(id)).filter(Boolean).map(e=>[e,e.value,{...e.dataset}]),txt:LAB_TXT.map(id=>$(id)).filter(Boolean).map(e=>[e,e.innerHTML])};}
function labRestore(sn){mode=sn.mode;for(const [e,v,ds] of sn.vals){e.value=v;for(const k of Object.keys(e.dataset))if(!(k in ds))delete e.dataset[k];Object.assign(e.dataset,ds);}for(const [e,h] of sn.txt)e.innerHTML=h;}
// 실험실 양식에 이 운동을 잠시 넣고(신체 프로필 반영) readPayload로 입력을 만든 뒤 양식을 그대로 되돌립니다. 화면 전환 함수(exerciseChanged)는 부르지 않습니다.
function modelTemplate(xid){const key=xid+'|'+profileVer();if(tplCache.has(key))return tplCache.get(key);const sn=labSnapshot();let p=null,err=null;try{mode='auto';if($('exercise').value!==xid)$('rom').value=$('rom').dataset[xid]??'';$('exercise').value=xid;syncProfile();$('weight').value=EX[xid].defaultWeight;$('reps').value=8;$('sets').value=1;$('rir').value=2;p=readPayload({refTime:Date.now(),excludeId:null,demo:false});}catch(e){err=e.message;}finally{labRestore(sn);}const v={p,err};if(tplCache.size>60)tplCache.clear();tplCache.set(key,v);return v;}
function effLoad(X,kgv){return kgv+(X.load==='bodyweight'?(X.bw??.65)*profile.mass:0);}
function setWork(X,kgv,reps){if(!(reps>0)||!Number.isFinite(kgv))return null;if(X.kind==='model'){const t=modelTemplate(X.id);if(!t.p)return null;const q=JSON.parse(JSON.stringify(t.p)),lk=LOAD_KEYS.find(k=>k in q.inputs);q.inputs[lk]=kgv;q.inputs.reps=reps;q.inputs.sets=1;try{const w=mechanics(q).work;return Number.isFinite(w)?Math.max(0,w):null;}catch(e){return null;}}if(X.kind==='unknown')return null;return Math.max(0,effLoad(X,kgv))*G*(X.d??.45)*reps;}
const workingSets=e=>arr(e.sets).filter(s=>s.done&&s.type!=='W'&&s.reps>0&&Number.isFinite(s.kg));
const rirOf=s=>s.rir==null?2:s.rir;
function e1(X,s){return epley1RM(X.kind!=='model'?effLoad(X,s.kg):s.kg,s.reps,rirOf(s));}
// 같은 운동의 운동량(세트별 일의 합)을 운동 기록마다 한 번만 계산해 둡니다.
const workMemo=new Map();
function workoutWork(w){const key=w.id+'|'+(w.updated||w.ended_at)+'|'+profileVer();if(workMemo.has(key))return workMemo.get(key);const lib=xlib(),m={};for(const e of arr(w.exercises)){const X=lib[e.xid];if(!X)continue;let t=0;for(const s of workingSets(e)){const v=setWork(X,s.kg,s.reps);if(v)t+=v;}if(t>0)m[e.xid]=(m[e.xid]||0)+t;}if(workMemo.size>500)workMemo.clear();workMemo.set(key,m);return m;}
// 기준 운동량 W기준 (V1.6 규칙): 같은 운동의 최근 12주 · 최근 6회 운동량 중앙값(V1.8 운동 기록 + V1.7 실험실 세션) ↔ 첫 사용 표준 세션을 기록 수에 따라 섞습니다.
function coldRef(X,best,nov){if(!best)return null;const lv=refLevel(nov);if(X.kind==='model'){const one=epley1RM(best.kg,best.reps,rirOf(best)),ref=one/(1+(lv.reps+lv.rir)/30);if(!(ref>0))return null;const w=setWork(X,ref,lv.reps);return w>0?{w:w*lv.sets,lv,load:ref}:null;}const one=epley1RM(effLoad(X,best.kg),best.reps,rirOf(best)),refEff=one/(1+(lv.reps+lv.rir)/30);if(!(refEff>0))return null;return{w:refEff*G*(X.d??.45)*lv.reps*lv.sets,lv,load:refEff-effLoad(X,0)};}
function baselineFor(xid,X,best,nov,ctx){const hist=[];for(const w of DB.workouts){if(w.id===ctx.excludeId||Boolean(w.demo)!==Boolean(ctx.demo))continue;const t=Date.parse(w.started_at);if(!(t<ctx.refTime)||ctx.refTime-t>HIST.window_days*864e5)continue;const v=workoutWork(w)[xid];if(v>0)hist.push({t,w:v});}
 for(const s of sessions){if(Boolean(s.demo)!==Boolean(ctx.demo)||s.payload?.exercise!==xid)continue;const t=Date.parse(s.created),v=s.result?.work_j_for_comparison;if(!(v>0)||!(t<ctx.refTime)||ctx.refTime-t>HIST.window_days*864e5)continue;hist.push({t,w:v,lab:true});}
 hist.sort((a,b)=>b.t-a.t);const h=hist.slice(0,HIST.max_sessions),cold=coldRef(X,best,nov);
 if(!h.length)return cold?{w_ref:cold.w,mode:'cold_start',n:0,level:cold.lv.label}:{w_ref:null,mode:'none',n:0};
 const med=median(h.map(x=>x.w)),wt=cold?Math.min(1,(h.length+1)/(HIST.full_after+1)):1;return{w_ref:Math.exp(wt*Math.log(med)+(1-wt)*Math.log(cold?cold.w:med)),mode:'history',n:h.length,weight:wt,median:med,level:cold?.lv.label??null,lab_sessions:h.filter(x=>x.lab).length};}
function labSettings(){const o={},map={pcr_tau_seconds:'pcrTau',mild_t95_hours:'mildT95',moderate_t95_hours:'moderateT95',severe_t95_hours:'severeT95',calcium_peak_hours:'calciumPeak',signal_body_percent:'signalBody',signal_subjective_percent:'signalSubjective'};for(const [k,id] of Object.entries(map)){const v=Number($(id)?.value);if(Number.isFinite(v)&&v>0)o[k]=v;}const th=Number($('threshold')?.value);if(Number.isFinite(th)&&th>0)o.retrain_threshold=th/100;return{...defaults,...o};}
// 운동 후 4시간 이내 탄수화물: 합계가 1.0 g/kg 이상이면 글리코겐 회복을 '빠름'(T95 18h)으로 계산합니다.
//  Burke 2011 권고(운동 후 첫 4시간 동안 시간당 1.0–1.2 g/kg)를 '4시간 합계 1.0 g/kg'로 느슨하게 단순화한 앱 가정입니다.
//  4시간 이내 음식 기록이 있으나 그보다 적으면 '보통', 4시간 이내 기록이 없으면 실험실 설정값. 4시간이 지난 음식은 영양 기록으로만 씁니다.
const CARB_WIN_H=4;
function carbItems(list){return arr(list).filter(f=>(Number(f.h)||0)<=CARB_WIN_H);}
function carbClass(w){const items=carbItems(w.food);if(!items.length)return{cls:$('carbs')?.value||'normal',src:'setting',gkg:null};const g=sum(items.map(f=>Number(f.carb)||0)),gkg=g/(profile.mass||70);return{cls:gkg>=1?'high':'normal',src:'food',gkg};}
function calOn(){return $('calApply')?.value!=='off';}

// 운동 한 번의 근육별 손상·회복:
//   운동 e의 자극 Sₑ = Σ세트 (Wᵢ ÷ W기준) × (0.9 + 0.3·익숙하지 않음) × (1 + 0.1·(3 − min(RIRᵢ, 6)))   ← V1.6 relStim을 세트 단위로 나눈 것(세트가 같으면 V1.7과 동일)
//   근육 m의 누적 자극 Dₘ = Σₑ Sₑ × kₑ,ₘ × aₑ   (k = 민감도 S × 부하배분 L, a = 개인 손상 배율)
//   손상 = 변환(Dₘ) — 여러 운동의 자극을 먼저 더한 뒤 변환(0.06·D^1.35)하므로 같은 근육을 여러 운동으로 쓰면 손상이 더 커집니다.
function analyzeWorkout(w,opt={}){const t0=Date.parse(w.started_at),ctx={refTime:t0,excludeId:w.id,demo:Boolean(w.demo)},lab=labSettings(),cc=carbClass(w),lib=xlib(),acc={},exOut=[];
 for(const e of arr(w.exercises)){const X=lib[e.xid]||xdef(e.xid),sets=workingSets(e);if(!sets.length||!X.muscles.length){exOut.push({uid:e.uid,xid:e.xid,sets:sets.length,work_j:0,skipped:!X.muscles.length?'unknown_exercise':'no_sets'});continue;}
  const works=sets.map(s=>setWork(X,s.kg,s.reps));if(works.some(v=>v==null)){exOut.push({uid:e.uid,xid:e.xid,sets:sets.length,work_j:0,skipped:'work_error',error:X.kind==='model'?modelTemplate(X.id).err:null});continue;}
  const W=sum(works),nov=e.nov??defaultNov(e.xid),best=sets.reduce((a,s)=>e1(X,s)>e1(X,a)?s:a,sets[0]),base=baselineFor(e.xid,X,best,nov,ctx),wref=base.w_ref>0?base.w_ref:W,novF=.9+.3*nov;
  const per=sets.map((s,i)=>works[i]/wref*novF*(1+.1*(3-Math.min(rirOf(s),6)))),S=sum(per);
  const cal=resolveCalibration(e.xid,{refTime:t0,excludeId:null,demo:Boolean(w.demo)},calOn(),false),on=Boolean(cal?.applied),a=on?cal.damage_multiplier:1,r=on?cal.recovery_rate_multiplier:1;
  const en=energyEstimate({inputs:{reps:sum(sets.map(s=>s.reps))/sets.length,sets:sets.length},rir:sum(sets.map(rirOf))/sets.length,rest_seconds:e.rest_s||120,carbs:cc.cls,pcr_depletion_fraction:null,glycogen_depletion_fraction:null},lab);
  for(const [m,L] of X.muscles){const k=(SUSCEPT[m]?.s??1)*L,d=S*k*a,o=acc[m]||(acc[m]={dose:0,rdose:0,gly:0,pcr:0,parts:[]});o.dose+=d;o.rdose+=d*r;o.gly+=L*en.glycogen_uncapped_depletion_mmol_kg;o.pcr=Math.max(o.pcr,en.pcr_fraction);o.parts.push({uid:e.uid,xid:e.xid,dose:round(d,4),L});}
  exOut.push({uid:e.uid,xid:e.xid,name:X.name,kind:X.kind,sets:sets.length,work_j:round(W,2),w_ref:round(wref,2),base_mode:base.w_ref>0?base.mode:'self',base_n:base.n,level:base.level??null,nov,stim:round(S,4),a:round(a,4),r:round(r,4),cal_applied:on,rir_missing:sets.filter(s=>s.rir==null).length,best_e1rm:round(e1(X,best),1)});}
 const settings={...lab,glycogen_t95_hours:{high:18,normal:36,low:48}[cc.cls]},muscles={};
 for(const [m,o] of Object.entries(acc)){if(!(o.dose>0))continue;const r=o.rdose/o.dose,s=scaledSettings(settings,r),sc=damageFromDose(o.dose),gly=clamp(o.gly/120,0,.85),strip=d=>({damaged_area_fraction:d.damaged_area_fraction,mild_share:d.mild_share,moderate_share:d.moderate_share,severe_share:d.severe_share}),sep=sum(o.parts.map(p=>damageFromDose(p.dose).base.damaged_area_fraction));
  muscles[m]={dose:round(o.dose,4),r:round(r,4),damage:strip(sc.base),low_area:round(sc.low.damaged_area_fraction,4),high_area:round(sc.high.damaged_area_fraction,4),separate_area:round(sep,4),pcr:round(o.pcr,4),gly:round(gly,4),recheck_hours:recheck(sc.base,s,o.pcr,gly),q24:round(100*qFast(sc.base,24,s,o.pcr,gly),2),q48:round(100*qFast(sc.base,48,s,o.pcr,gly),2),parts:o.parts};}
 return{model:'workout_v18',computed_at:nowISO(),carbs:cc,settings,exercises:exOut,muscles};}
function analyze(w){w.analysis=analyzeWorkout(w);return w.analysis;}
function ensureAnalyses(force=false){const list=DB.workouts.slice().sort((a,b)=>Date.parse(a.started_at)-Date.parse(b.started_at));let n=0;for(const w of list)if(force||!w.analysis){analyze(w);n++;}if(n)save('workouts');return n;}

// ---------- 근육별 현재 상태 (최근 30일 운동을 곱으로 겹침) ----------
function pool(){const real=DB.workouts.filter(w=>!w.demo);return real.length?real:DB.workouts.filter(w=>w.demo);}
function usingDemo(){return!DB.workouts.some(w=>!w.demo)&&DB.workouts.some(w=>w.demo);}
const stateMemo={key:null,val:null};
function muscleState(T=Date.now(),extra=null){const key=`${dataVer}|${typeof dataVersion==='undefined'?0:dataVersion}|${sessions.length}|${Math.floor(T/6e4)}`;if(!extra&&stateMemo.key===key)return stateMemo.val;const bt=labSettings().signal_body_percent??95,demo=usingDemo(),src=pool().filter(w=>w.analysis&&w.id!==extra?.id),labS=sessions.filter(s=>Boolean(s.demo)===demo&&s.result?.muscles),out={};
 for(const m of MUS){const comps=[];for(const w of src){const a=w.analysis,mu=a.muscles?.[m];if(!mu)continue;const t0=Date.parse(w.ended_at||w.started_at);if(t0>T||T-t0>30*864e5)continue;comps.push({w,t0,mu,s:scaledSettings(a.settings,mu.r)});}
  // 실험실(V1.7)에 저장한 단일 운동 세션도 같은 근육 상태에 겹칩니다(저장된 손상 시나리오 · 에너지 고갈 · 보정된 회복 설정 그대로).
  for(const s of labS){const r=s.result,mu=r.muscles[m];if(!mu?.scenarios?.base||!r.recovery_settings)continue;const t0=Date.parse(s.created);if(!(t0<=T)||T-t0>30*864e5)continue;const en=r.energy_depletion_assumptions||{};comps.push({w:{title:'실험실 · '+(EX[r.exercise]?.name||r.exercise),started_at:s.created,lab:true},t0,mu:{damage:mu.scenarios.base,pcr:en.pcr_fraction??0,gly:en.glycogen_fraction??0,recheck_hours:mu.forecasts?.base?.recheck_not_clearance_hours??null,dose:null},s:r.recovery_settings});}
  if(extra?.muscles?.[m]){const mu=extra.muscles[m];comps.push({w:null,t0:T,mu,s:scaledSettings(extra.settings,mu.r),live:true});}
  const H=720,q=new Float64Array(H+25);for(let h=0;h<=H+24;h++){const t=T+h*36e5;let v=1;for(const c of comps){const x=(t-c.t0)/36e5;if(x<0)continue;v*=qFast(c.mu.damage,x,c.s,c.mu.pcr,c.mu.gly);}q[h]=100*v;}
  let recheckAt=-Infinity;for(const c of comps)recheckAt=Math.max(recheckAt,c.t0+(c.mu.recheck_hours??720)*36e5);
  let ready=null;for(let h=0;h<=H;h++){if(T+h*36e5<recheckAt-1)continue;let ok=true;for(let j=0;j<=24;j+=3)if(q[h+j]<bt){ok=false;break;}if(ok){ready=h;break;}}
  const status=!comps.length?'fresh':ready===0?'good':q[0]>=90?'warn':'crit';
  out[m]={q:q[0],q24:q[24],ready,status,comps,last:comps.length?Math.max(...comps.map(c=>c.t0)):null,curve:Array.from(q.slice(0,169))};}
 if(!extra){stateMemo.key=key;stateMemo.val=out;}return out;}

// ---------- 화면 상태 ----------
const S={tab:sessionStorage.getItem('recoverlab.app.tab')||'home',stack:[],edit:null,picker:null,report:{kind:'week',off:0,metric:'volume'},recMuscle:null,food:{name:'',g:'',kcal:'',carb:'',protein:'',fat:'',base:null,saveMine:true,api:null},post:null};
const root=$('app');
function cur(){return S.stack.some(s=>s.edit)?S.edit:DB.active;}
function persistActive(){if(cur()===DB.active){DB.active&&(DB.active.updated=nowISO());putStore(K.active,DB.active);}}
let saveTimer=null;function persistSoon(){clearTimeout(saveTimer);saveTimer=setTimeout(persistActive,250);}
function toast(msg){const t=$('appToast');t.textContent=msg;t.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('show'),2600);}
function push(name,p={}){S.stack.push({name,...p});render();window.scrollTo(0,0);}
function pop(){S.stack.pop();render();}
function goTab(t){S.tab=t;S.stack=[];sessionStorage.setItem('recoverlab.app.tab',t);render();window.scrollTo(0,0);}
function setMode(lab){document.body.classList.toggle('lab-mode',lab);document.body.classList.toggle('app-mode',!lab);sessionStorage.setItem('recoverlab.mode',lab?'lab':'app');if(!lab){tplCache.clear();render();}else syncNav();window.scrollTo(0,0);}
function openLab(tab){setMode(true);try{switchTab(tab);}catch(e){}}
const ICON={home:'<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',train:'<path d="M3 10h2V7h2v10H5v-3H3zM19 10h2v4h-2v3h-2V7h2zM8 11h8v2H8z"/>',recovery:'<path d="M3 12h4l2-5 4 10 2-5h6"/>',report:'<path d="M5 20V11M12 20V5M19 20v-7"/>',me:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>'};
function icon(n){return `<svg viewBox="0 0 24 24" aria-hidden="true" class="a-ico">${ICON[n]}</svg>`;}

// ---------- 렌더링 ----------
function render(){hideTip();const scr=S.stack.at(-1),v=scr?SCREENS[scr.name](scr):TABS[S.tab]();$('appTop').innerHTML=v.top;$('appMain').innerHTML=v.body;
 $('appNav').hidden=Boolean(scr&&scr.name!=='history');for(const b of $('appNav').querySelectorAll('button'))b.classList.toggle('on',!scr&&b.dataset.tab===S.tab);
 const lb=$('liveBar');lb.hidden=!(DB.active&&!S.stack.some(s=>(s.name==='live'||s.name==='finish')&&!s.edit));if(!lb.hidden)lb.innerHTML=`<button data-a="openLive"><span class="a-dot"></span><b>운동 진행 중</b> · <span data-clock="live">${clock((Date.now()-Date.parse(DB.active.started_at))/1000)}</span><span class="a-grow"></span>계속하기 →</button>`;
 renderRest();v.after&&v.after();syncNav();syncWake();remindSoon();}
// ===== 안드로이드 · 설치형 웹앱 =====
// 뒤로 가기(제스처·버튼): 하위 화면 · 하단 메뉴 · 홈 이외 탭 · 실험실이 열려 있으면 브라우저 기록 한 칸을 걸어 두고, 뒤로 가기를 앱 안의 '뒤로'로 바꿉니다.
let navGuard=false,navSkip=false;
function navDeep(){return document.body.classList.contains('lab-mode')||S.stack.length>0||S.tab!=='home'||!$('sheet').hidden;}
function syncNav(){if(!window.history?.pushState)return;const want=navDeep();if(want&&!navGuard){history.pushState({rlGuard:1},'');navGuard=true;}else if(!want&&navGuard){navGuard=false;navSkip=true;history.back();}}
function appBack(){const dlg=document.querySelector('dialog[open]');if(dlg){dlg.close();return;}if(!$('sheet').hidden){closeSheet();return;}if(document.body.classList.contains('lab-mode')){setMode(false);return;}if(S.stack.length){ACT.back();return;}if(S.tab!=='home')goTab('home');}
window.addEventListener('popstate',()=>{if(navSkip){navSkip=false;return;}navGuard=false;appBack();syncNav();});
// 운동 중 화면 켜두기(Screen Wake Lock): 진행 중인 운동이 있고 화면이 보일 때만.
let wakeLock=null,wakeBusy=false;
async function syncWake(){if(!('wakeLock' in navigator)||wakeBusy)return;const want=Boolean(DB.active)&&DB.app.keepAwake!==0&&document.visibilityState==='visible';wakeBusy=true;try{if(want&&!wakeLock){wakeLock=await navigator.wakeLock.request('screen');wakeLock.addEventListener('release',()=>{wakeLock=null;});}else if(!want&&wakeLock){const l=wakeLock;wakeLock=null;await l.release();}}catch(e){wakeLock=null;}finally{wakeBusy=false;}}
document.addEventListener('visibilitychange',syncWake);
// 설치 · 저장소 보호
const STANDALONE=matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches;
let installEvt=null,persisted=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e;if(!S.stack.length&&['home','me'].includes(S.tab))render();});
window.addEventListener('appinstalled',()=>{installEvt=null;toast('설치했습니다. 홈 화면의 RecoverLab 아이콘으로 여세요.');render();});
if(navigator.storage?.persisted)navigator.storage.persisted().then(p=>p||navigator.storage.persist()).then(p=>{persisted=Boolean(p);const el=$('persistState');if(el)el.innerHTML=persistText();}).catch(()=>{});
function persistText(){return persisted==null?'확인 중':persisted?'켜짐 · 브라우저가 공간이 부족해도 지우지 않음':'꺼짐 · 앱으로 설치하면 보통 켜집니다';}
// ----- 앱 업데이트 -----
// 서비스 워커(sw.js)가 새 버전을 통째로 받아 기다리게 하면 홈과 나 탭에 '새 버전이 있습니다 · 업데이트'를 띄웁니다.
// 누르면 기다리던 새 버전을 켜고(SKIP_WAITING) 다시 엽니다. 기록은 브라우저 저장소에 있어 그대로입니다.
const PAGE_BUILD=document.querySelector('meta[name="rl-build"]')?.content||'';
let swReg=null,upd=null,updReload=false,updChecked=0,updBusy=null;
function softRender(){if(document.body.classList.contains('app-mode')&&!S.stack.length&&(S.tab==='home'||S.tab==='me'))render();}
function swInfo(w){return new Promise(res=>{const ch=new MessageChannel(),tm=setTimeout(()=>res(null),2500);ch.port1.onmessage=e=>{clearTimeout(tm);res(e.data||null);};try{w.postMessage({type:'INFO'},[ch.port2]);}catch(e){clearTimeout(tm);res(null);}});}
async function onWaiting(w){if(!w||!navigator.serviceWorker.controller)return;const info=await swInfo(w);
 // 예전 서비스 워커가 네트워크에서 새 화면을 받아 와 이미 같은 버전을 보고 있으면 묻지 않고 바로 바꿉니다.
 if(info&&PAGE_BUILD&&info.build===PAGE_BUILD){w.postMessage({type:'SKIP_WAITING'});return;}
 upd={ver:String(info?.ver||'').slice(0,20),notes:String(info?.notes||'').slice(0,120),w,later:Boolean(upd&&upd.w===w&&upd.later)};softRender();}
function watchReg(reg){swReg=reg;if(reg.waiting)onWaiting(reg.waiting);reg.addEventListener('updatefound',()=>{const w=reg.installing;if(!w)return;w.addEventListener('statechange',()=>{if(w.state==='installed')onWaiting(w);});});}
// 결과: found(새 버전 받음) · latest · offline · failed · unsupported
async function checkUpdate(){if(!swReg)return'unsupported';if(updBusy)return updBusy;updBusy=(async()=>{updChecked=Date.now();try{await swReg.update();}catch(e){return navigator.onLine===false?'offline':'failed';}
 const w=swReg.installing;if(w)await new Promise(r=>{const f=()=>{if(w.state!=='installing'){w.removeEventListener('statechange',f);r();}};w.addEventListener('statechange',f);setTimeout(r,20000);});
 if(w&&w.state==='redundant')return'failed';if(swReg.waiting)await onWaiting(swReg.waiting);return upd?'found':'latest';})();try{return await updBusy;}finally{updBusy=null;}}
function applyUpdate(){const w=upd?.w||swReg?.waiting;if(!w||w.state==='redundant'||w.state==='activated'){location.reload();return;}updReload=true;toast('새 버전으로 바꾸는 중…');w.postMessage({type:'SKIP_WAITING'});setTimeout(()=>{if(updReload)location.reload();},5000);}
function updateBanner(){return upd&&!upd.later?`<div class="a-banner a-install" role="status"><div class="a-grow"><b>새 버전${upd.ver?' '+esc(upd.ver):''}이 있습니다</b><br>${upd.notes?esc(upd.notes)+' ':''}기록은 그대로 두고 앱만 바꿉니다.</div><button class="a-btn a-btn-small a-btn-teal" data-a="appUpdate">업데이트</button><button class="a-icon-btn" data-a="updLater" aria-label="업데이트 나중에">✕</button></div>`:'';}
function installBanner(){return installEvt&&!STANDALONE&&!DB.app.installHide?`<div class="a-banner a-install"><div class="a-grow"><b>휴대폰 앱으로 설치</b><br>홈 화면 아이콘으로 바로 열리고, 인터넷이 없어도 실행됩니다.</div><button class="a-btn a-btn-small a-btn-teal" data-a="install">설치</button><button class="a-icon-btn" data-a="installHide" aria-label="설치 안내 닫기">✕</button></div>`:'';}
function topBar(title,{back=false,right=''}={}){return `${back?'<button class="a-icon-btn" data-a="back" aria-label="뒤로">←</button>':''}<h1>${title}</h1>${right}`;}

// ===== 홈 =====
const TABS={},SCREENS={};
// ===== 주관적 피로 기록 · 회복 체크 알림 =====
// 피로 기록은 진행 중인 운동과 별개로, 가장 최근에 끝난 운동(또는 고른 운동) 기준 경과 시간과 함께 저장합니다.
// 알림: 운동이 끝나고 2시간(피로 · 식사)과 사용자가 고른 시점(12 · 24 · 36 · 48 · 72시간). 밤 시간대는 아침으로 미룹니다.
// 안드로이드 크롬의 웹앱은 닫혀 있을 때 정해진 시각에 스스로 깨어날 수 없습니다. 그래서
//  ① 앱이 켜져 있으면 그 시각에 알리고, ② 앱을 열면 '지금 기록할 때'로 보여 주고,
//  ③ 설치된 앱이면 브라우저가 주기적 백그라운드 동기화를 허락할 때(보통 하루 한두 번) 서비스 워커가 놓친 알림을 보냅니다.
const RCACHE='rl-reminders',RFILE='./__rl_reminders.json';
function cleanRemind(r){r=obj(r);const marks=[...new Set(arr(r.marks).map(Number).filter(v=>REMIND_MARKS.includes(v)))].sort((a,b)=>a-b);return{r2:r.r2===0?0:1,marks:Array.isArray(r.marks)?marks:[24,48],quiet:QUIET_OPTS.some(([k])=>k===r.quiet)?r.quiet:'23-7'};}
function quietShift(t){const q=DB.app.remind.quiet;if(q==='off')return t;const [a,b]=q.split('-').map(Number),d=new Date(t),h=d.getHours()+d.getMinutes()/60;if(!(a>b?(h>=a||h<b):(h>=a&&h<b)))return t;const e=new Date(t);e.setHours(b,0,0,0);if(e.getTime()<=t)e.setDate(e.getDate()+1);return e.getTime();}
function remindMarks(){const R=DB.app.remind;return[...(R.r2?[2]:[]),...R.marks];}
// 운동 하나의 알림들: 알릴 시각(at), 유효 기간(until: 다음 시점까지, 마지막은 +24시간), 그 구간에 기록했거나 넘겼는지(done)
function remindsOf(w){const end=Date.parse(w.ended_at);if(!(end>0)||w.demo)return[];const ms=remindMarks(),cks=arr(w.checkins),skip=arr(DB.app.remindSkip);
 return ms.map((h,i)=>{const nh=ms[i+1]??h+24,at=quietShift(end+h*36e5),until=Math.max(at+2*36e5,end+nh*36e5),key=w.id+'@'+h;return{key,wid:w.id,h,at,until,title:w.title,done:skip.includes(key)||cks.some(c=>c.hours>=h-.5&&c.hours<nh-.5)};});}
function allReminds(){const lim=Date.now()-8*864e5;return DB.workouts.filter(w=>!w.demo&&Date.parse(w.ended_at)>lim).flatMap(remindsOf);}
function dueReminds(){const now=Date.now();return allReminds().filter(r=>!r.done&&r.at<=now&&now<r.until).sort((a,b)=>b.at-a.at);}
function nextRemind(){const now=Date.now();return allReminds().filter(r=>!r.done&&r.at>now).sort((a,b)=>a.at-b.at)[0]||null;}
function elapsedH(w){const h=Math.max(0,(Date.now()-Date.parse(w.ended_at))/36e5);return h<12?Math.round(h*10)/10:Math.round(h);}
function agoText(iso){const m=Math.max(0,Math.round((Date.now()-Date.parse(iso))/6e4));return m<60?`${m}분`:m<48*60?`${fmt(m/60,m<600?1:0)}시간`:`${Math.floor(m/1440)}일 ${Math.round(m%1440/60)}시간`;}
function hm(t){const d=new Date(t);return `${d.getHours()<12?'오전':'오후'} ${(d.getHours()+11)%12+1}:${String(d.getMinutes()).padStart(2,'0')}`;}
function whenText(t){const d=new Date(t),a=new Date(),n=Math.round((new Date(d.getFullYear(),d.getMonth(),d.getDate())-new Date(a.getFullYear(),a.getMonth(),a.getDate()))/864e5);return `${n===0?'오늘':n===1?'내일':n===2?'모레':`${d.getMonth()+1}/${d.getDate()}`} ${hm(t)}`;}
function remindBody(x){return `운동 후 ${x.h}시간 · 지금 피로${x.h<=4?'와 먹은 음식을':'를'} 기록하세요.`;}
// 피로 기록 대상: 고른 운동, 없으면 가장 최근에 끝난 운동(진행 중인 운동은 제외)
function recordTarget(id){const ws=pool().filter(w=>w.ended_at).sort((a,b)=>Date.parse(b.ended_at)-Date.parse(a.ended_at));return(id&&DB.workouts.find(w=>w.id===id&&w.ended_at))||ws[0]||null;}
function openCheckFor(id){const w=recordTarget(id);if(!w){toast('먼저 운동을 기록하세요. 피로는 운동 후 경과 시간과 함께 저장됩니다.');return;}if(document.body.classList.contains('lab-mode'))setMode(false);if(!$('sheet').hidden)closeSheet();S.check=null;resetFoodForm();S.stack=S.stack.filter(x=>x.name!=='check');push('check',{id:w.id});}
function recordCard(){const w=recordTarget();if(!w)return'';const d=dueReminds()[0],nx=d?null:nextRemind();
 const sub=d?`<b>${esc(d.title)} 후 ${d.h}시간</b> · 지금 기록할 때입니다${d.h<=4?' (식사 포함)':''}`:`최근 운동 ${esc(w.title)} · 끝난 지 ${agoText(w.ended_at)}${nx?` · 다음 알림 ${whenText(nx.at)}`:''}`;
 return `<section class="a-card a-record${d?' a-record-due':''}"><div class="a-grow"><h2>주관적 피로 기록</h2><p class="a-small${d?'':' a-muted'}">${sub}</p></div><div class="a-record-btns"><button class="a-btn a-btn-teal a-btn-small" data-a="fatigueRec" data-id="${esc(d?d.wid:w.id)}">기록하기</button>${d?`<button class="a-icon-btn" data-a="remindSkip" data-k="${esc(d.key)}" aria-label="이번 알림 넘기기">✕</button>`:''}</div></section>`;}
// 홈 오른쪽 위: 가장 최근 운동의 지금 시점(운동 후 2 · 24 · 48시간 …)과 피로 기록 버튼. 시간이 지나면 다음 시점으로 저절로 바뀝니다.
// 시점 구간은 회복 체크 알림과 같습니다(그 시점 30분 전부터 다음 시점 30분 전까지, 마지막 시점은 24시간). 밤 미루기는 알림에만 씁니다.
// 알림 시점을 모두 끈 경우에도 2 · 24 · 48시간으로 보여 줍니다.
function checkPhase(w){const end=Date.parse(w.ended_at),eh=(Date.now()-end)/36e5,rm=remindMarks(),ms=rm.length?rm:[2,24,48],cks=arr(w.checkins);
 const ph=ms.map((h,i)=>{const nh=ms[i+1]??h+24;return{h,from:h-.5,to:nh-.5,done:cks.some(c=>c.hours>=h-.5&&c.hours<nh-.5)};});
 return{end,eh,cur:ph.find(p=>eh>=p.from&&eh<p.to)||null,next:ph.find(p=>eh<p.from)||null};}
function checkWidget(){const w=recordTarget();if(!w)return'';const p=checkPhase(w),c=p.cur,due=Boolean(c&&!c.done),at=h=>whenText(p.end+h*36e5);let t,sub;
 if(c){t=`운동 후 ${c.h}시간`;sub=!c.done?`지금 기록할 때${c.h<=4?' · 식사 포함':''}`:p.next?`기록함 · 다음 ${p.next.h}시간 ${at(p.next.h)}`:'기록함';}
 else if(p.next){t=`운동 후 ${p.next.h}시간`;sub=`${at(p.next.h)}부터`;}
 else{t=`운동 후 ${agoText(w.ended_at)}`;sub=esc(w.title);}
 return `<div class="a-ck${due?' a-ck-due':''}" id="ckWidget"><span class="a-ck-t">${due?'<i class="a-ck-dot" aria-hidden="true"></i>':c?.done?'<b aria-hidden="true">✓</b>':''}${t}</span><span class="a-ck-s">${sub}</span><button class="a-ck-btn" data-a="fatigueRec" data-id="${esc(w.id)}">주관적 피로 기록</button></div>`;}
// 홈이 열려 있는 동안 20초마다 시점을 다시 계산해 바뀐 경우에만 바꿉니다.
setInterval(()=>{const el=$('ckWidget');if(!el||document.hidden)return;const t=document.createElement('div');t.innerHTML=checkWidget();const n=t.firstElementChild;if(n&&(n.textContent!==el.textContent||n.className!==el.className))el.replaceWith(n);},20000);
function notiPerm(){return 'Notification' in window?Notification.permission:'unsupported';}
function remindCard(){const R=DB.app.remind,perm=notiPerm(),nx=nextRemind();
 return `<section class="a-card"><h2>회복 체크 알림</h2><p class="a-small a-muted">운동이 끝난 뒤 정한 시점에 주관적 피로 기록을 알려 줍니다. 2시간 뒤에는 식사도 함께 기록합니다.</p>
 <label class="a-check-line"><input type="checkbox" data-rm="r2" ${R.r2?'checked':''}> 운동 2시간 뒤 (피로 · 식사)</label>
 <p class="a-small a-gap">추가 알림 (운동 후)</p><div class="a-chips" role="group" aria-label="추가 알림 시점">${REMIND_MARKS.map(h=>`<button class="a-chip-btn ${R.marks.includes(h)?'on':''}" data-a="remindMark" data-h="${h}" aria-pressed="${R.marks.includes(h)}">${h}시간</button>`).join('')}</div>
 <div class="a-verline"><label class="a-small" for="rmQuiet">밤에는 아침으로 미루기</label><select id="rmQuiet" data-rm="quiet">${QUIET_OPTS.map(([k,t])=>`<option value="${k}" ${R.quiet===k?'selected':''}>${t}</option>`).join('')}</select></div>
 <div class="a-verline"><span class="a-small">알림 권한: <b>${perm==='granted'?'허용됨':perm==='denied'?'차단됨':perm==='unsupported'?'지원 안 됨':'아직 허용 전'}</b></span>${perm==='granted'?'<button class="a-btn a-btn-small a-btn-soft" data-a="notiTest">시험 알림</button>':perm==='default'?'<button class="a-btn a-btn-small a-btn-teal" data-a="notiOn">알림 허용</button>':''}</div>
 ${perm==='denied'?'<p class="a-small a-warn-text">크롬 → 설정 → 사이트 설정 → 알림에서 이 사이트를 허용하세요.</p>':''}<p class="a-small a-muted">${nx?`다음 알림: ${esc(nx.title)} 후 ${nx.h}시간 · ${whenText(nx.at)}. `:''}앱이 닫혀 있으면 그 시각에 바로 울리지 않을 수 있습니다. 안드로이드 크롬은 웹앱이 정해진 시각에 스스로 깨어나지 못하게 해서, 앱을 열면 '지금 기록할 때'로 보여 주고, 설치된 앱이면 브라우저가 허락할 때(보통 하루 한두 번) 놓친 알림을 보냅니다.</p></section>`;}
// 알림 일정을 서비스 워커와 같은 캐시에 두고(보낸 것 표시 포함), 앱이 켜져 있는 동안 다음 알림을 예약합니다.
let remindTimer=null,remindDeb=null,remindQ=Promise.resolve();
// 일정 파일 읽기·쓰기는 한 번에 하나씩(보낸 표시가 덮여 두 번 알리지 않도록)
function remindLock(f){return remindQ=remindQ.then(f,f).catch(()=>{});}
function remindSoon(){clearTimeout(remindDeb);remindDeb=setTimeout(syncReminds,800);}
async function readRemindFile(){try{const r=await(await caches.open(RCACHE)).match(RFILE);return r?await r.json():{items:[]};}catch(e){return{items:[]};}}
async function writeRemindFile(f){try{await(await caches.open(RCACHE)).put(RFILE,new Response(JSON.stringify(f),{headers:{'content-type':'application/json'}}));}catch(e){}}
function syncReminds(){return remindLock(syncRemindsNow);}
async function syncRemindsNow(){if(!('caches' in window))return;const old=await readRemindFile(),sent=new Set(arr(old.items).filter(x=>x.sent).map(x=>x.key)),now=Date.now();
 const items=allReminds().filter(r=>!r.done&&r.until>now).map(r=>({key:r.key,wid:r.wid,h:r.h,at:r.at,until:r.until,title:r.title,sent:sent.has(r.key)}));await writeRemindFile({items,updated:now});
 clearTimeout(remindTimer);const nx=items.filter(x=>!x.sent&&x.at>now).sort((a,b)=>a.at-b.at)[0];if(nx)remindTimer=setTimeout(fireRemind,Math.min(nx.at-now+500,2**31-1));}
async function showRemind(x){try{const reg=swReg||await navigator.serviceWorker?.getRegistration();const opt={body:remindBody(x),tag:x.key,icon:'icon-192.png',data:{wid:x.wid}};if(reg)await reg.showNotification(`${x.title} · 회복 체크`,opt);else new Notification(`${x.title} · 회복 체크`,opt);return true;}catch(e){return false;}}
// 지금 알릴 것: 화면을 보고 있으면 앱 안에서(홈 카드 · 안내), 아니면 시스템 알림. 보낸 것은 표시해 두 번 알리지 않습니다.
function fireRemind(){return remindLock(fireRemindNow).then(syncReminds);}
async function fireRemindNow(){if(!('caches' in window))return;const f=await readRemindFile(),now=Date.now(),due=arr(f.items).filter(x=>!x.sent&&x.at<=now&&now<x.until);
 if(due.length){if(document.visibilityState==='visible'){if(S.stack.length||S.tab!=='home'||document.body.classList.contains('lab-mode'))toast(`${due[0].title} 후 ${due[0].h}시간 · 피로 기록할 때입니다.`);softRender();}else if(notiPerm()==='granted')for(const x of due)await showRemind(x);for(const x of due)x.sent=true;await writeRemindFile(f);}}
async function regPeriodic(){try{const reg=swReg;if(!reg||!('periodicSync' in reg)||notiPerm()!=='granted')return;const st=await navigator.permissions?.query({name:'periodic-background-sync'}).catch(()=>null);if(st&&st.state!=='granted')return;await reg.periodicSync.register('rl-remind',{minInterval:60*60e3});}catch(e){}}
TABS.home=()=>{const wk=pool().slice().sort((a,b)=>Date.parse(b.started_at)-Date.parse(a.started_at)),u=activeUser();
  return{top:topBar(`<span class="a-brand">RecoverLab</span>`,{right:`<button class="a-pill-btn" data-a="tab" data-t="me">${esc(u.name)}</button>`}),
  body:`${updateBanner()}${installBanner()}${STORAGE_OK?'':'<div class="a-banner">▲ 이 방식으로 연 페이지에서는 브라우저 저장소를 쓸 수 없어 <b>기록이 저장되지 않습니다</b>. 웹 주소(https)로 열거나 다른 브라우저로 여세요.</div>'}${usingDemo()?'<div class="a-banner">예시 운동 기록을 보고 있습니다. 실제 운동을 기록하면 예시는 계산에서 빠집니다. <button class="a-link" data-a="clearDemo">예시 지우기</button></div>':''}${avatarCard()}${startCard()}
  <section class="a-card"><div class="a-card-head"><h2>최근 운동</h2>${wk.length?'<button class="a-link" data-a="push" data-s="history">전체 기록 →</button>':''}</div>${wk.length?wk.slice(0,5).map(feedCard).join(''):'<p class="a-muted">아직 운동 기록이 없습니다. 운동을 시작하면 시간이 측정되고, 세트마다 kg · 횟수 · RIR을 기록합니다.</p><button class="a-link" data-a="makeDemo">예시 운동 기록 만들기</button>'}</section>`,after:avStart};}
function muscleRow(x,click=true){const s=ST[x.status];return `<button class="a-mrow" ${click?`data-a="muscle" data-m="${x.m}"`:'disabled'}><span class="a-status ${s.cls}"><i>${s.i}</i>${s.t}</span><span class="a-mname">${esc(mName(x.m))}</span><span class="a-mval">${x.status==='fresh'?'—':pct(x.q,0)}</span><span class="a-meta">${x.status==='fresh'?'최근 30일 부하 없음':x.status==='good'?'운동 가능 범위':etaText(x.ready)}</span></button>`;}
function wStats(w){let vol=0,sets=0;for(const e of arr(w.exercises))for(const s of workingSets(e)){vol+=s.kg*s.reps;sets++;}return{vol,sets,dur:w.duration_s||0};}
function feedCard(w){const st=wStats(w),lib=xlib(),ex=arr(w.exercises).filter(e=>workingSets(e).length).map(e=>`${esc(lib[e.xid]?.name||e.xid)} ${workingSets(e).length}세트`),needPost=!w.post,hs=(Date.now()-Date.parse(w.ended_at))/36e5,needCheck=hs>=20&&hs<=80&&!arr(w.checkins).some(c=>c.hours>=20);
 return `<button class="a-feed" data-a="detail" data-id="${esc(w.id)}"><div class="a-feed-top"><b>${esc(w.title)}</b>${w.demo?'<span class="a-tag">예시</span>':''}<span class="a-muted a-small">${relDay(w.started_at)}</span></div><div class="a-feed-stats"><span>⏱ ${durText(st.dur)}</span><span>볼륨 ${volText(st.vol)}</span><span>${st.sets}세트</span></div><div class="a-small a-muted">${ex.slice(0,3).join(' · ')}${ex.length>3?` 외 ${ex.length-3}개`:''}</div>${needPost?'<span class="a-flag">운동 직후 기록 필요</span>':''}${needCheck?'<span class="a-flag a-flag-soft">회복 체크 가능</span>':''}</button>`;}

// ===== 홈: 제자리에서 도는 근육 모형 =====
// 타원체(머리 · 몸통 · 팔다리)와 근육 덩어리로 만든 마네킹을 정사영으로 그리고, 가까운 것을 나중에 그립니다(화가 알고리즘).
// 근육 색: 초록 = 기능 ≥ 기준(기본 95%), 노랑 = 80% 이상, 빨강 = 80% 미만이거나 최근 72시간 근육통 기록 ≥ 5(0–10).
// 좌우로 끌면 돌리고, 근육이나 이름표를 누르면 회복 탭에서 그 근육을 엽니다. 움직임 줄이기 설정이면 자동으로 돌지 않습니다.
const AV_SHORT={pectoralis_major:'대흉근',anterior_deltoid:'전면 삼각근',lateral_deltoid:'측면 삼각근',elbow_flexors:'이두근',triceps_brachii:'삼두근',latissimus_dorsi:'광배근',erector_spinae:'척추기립근',gluteals:'둔근',quadriceps:'대퇴사두근',hamstrings:'햄스트링'};
const PAIN_MIN=5,AV_RED=80;
// [x, y, z, 반지름 x, y, z, 정면 기울기(도)] · 단위는 대략 cm, y = 바닥에서 높이, z = 앞쪽
const AV_BODY=[[0,163,0,9.5,11.5,10.5,0],[0,149.5,-.5,5,6,5,0],[0,126,0,17,16.5,10,0],[0,104,0,13.5,12,8.8,0],[0,88,0,15.5,10,10,0]];
const AV_SIDE=[[9.6,162,0,1.6,3,2.4,0],[18.2,136.5,0,6,5.5,5.5,0],[20.8,122,0,5,14,4.8,10],[24.6,96,1.2,4.2,13,4.3,6],[26.4,78.5,2,3.4,6,2.4,6],[8.4,66,0,8,20,8.4,3],[10,28,-.5,5.4,18,5.6,2],[10,33,-2.6,4.6,10,4,2],[11,4,3.6,4,3,8.6,0]];
// [근육, x, y, z, 반지름 x, y, z, 기울기, 바깥 방향 x, z] · 오른쪽(x > 0)만 적고 왼쪽은 거울로 만듭니다. 마지막 값은 이름표를 붙일 쪽.
const AV_MUS=[['pectoralis_major',8,128.5,7.4,7.8,6.4,3.4,-12,.35,1,1],['anterior_deltoid',18.6,134.5,3.4,4.4,6,3.2,8,.3,1,-1],['lateral_deltoid',22,136,-.3,4.2,6.6,4.6,10,1,0,-1],['elbow_flexors',21.6,120.5,3,3.5,9.5,2.8,10,0,1,1],['triceps_brachii',21.4,122,-3,3.6,10,2.8,10,0,-1,1],['latissimus_dorsi',10.5,117,-5.4,6.4,12,3.4,-14,.5,-1,-1],['erector_spinae',3.1,103,-7.6,2.6,15,2.4,0,0,-1,1],['gluteals',7.6,86,-7.4,7.6,8.2,4.4,0,.15,-1,-1],['quadriceps',8.8,67,4.6,6.4,15.5,4.4,3,.1,1,-1],['hamstrings',8.6,65,-4.4,6,15,4.4,3,0,-1,1]];
const AV_PARTS=(()=>{const out=[],mir=p=>[-p[0],p[1],p[2],p[3],p[4],p[5],-p[6]];for(const p of AV_BODY)out.push({p,m:null});for(const p of AV_SIDE){out.push({p,m:null});out.push({p:mir(p),m:null});}
 for(const q of AV_MUS){const p=q.slice(1,8),n=Math.hypot(q[8],q[9]);out.push({p,m:q[0],side:1,nx:q[8]/n,nz:q[9]/n,pref:q[10]===1});out.push({p:mir(p),m:q[0],side:-1,nx:-q[8]/n,nz:q[9]/n,pref:q[10]===-1});}return out;})();
const AV_COL={body:[214,222,233],good:[10,172,35],warn:[251,179,21],crit:[220,60,61]};
const av={ang:-.5,cv:null,raf:0,last:0,drag:null,resumeAt:0,data:{},dataAt:0,items:[],boxes:[],lab:{},font:'sans-serif',ink:'#15253d',muted:'#5f6f86',line:'#dbe2ec'};
const avReduce=matchMedia('(prefers-reduced-motion: reduce)');
// 근육통: 운동마다 가장 최근 기록(운동 직후 · 회복 체크)의 근육통을 그 운동에서 많이 쓴 근육(최대 자극의 35% 이상)에 붙입니다.
// 실험실 기록은 근육이 정해져 있으니 그대로 씁니다. 72시간이 지난 기록은 보지 않습니다.
function painMap(T=Date.now()){const out={},fresh=t=>t<=T&&T-t<=72*36e5,put=(m,t,v)=>{if(v>=PAIN_MIN&&(!out[m]||v>out[m].v))out[m]={v,t};};
 for(const w of pool()){const mus=obj(w.analysis?.muscles),mx=Math.max(0,...Object.values(mus).map(x=>x.dose||0));if(!(mx>0))continue;
  const recs=[];if(w.post&&w.post.soreness!=null)recs.push({t:Date.parse(w.post.recorded_at||w.ended_at),v:w.post.soreness});for(const ck of arr(w.checkins))if(ck.soreness!=null)recs.push({t:Date.parse(ck.recorded_at),v:ck.soreness});
  const last=recs.filter(r=>fresh(r.t)).sort((a,b)=>b.t-a.t)[0];if(!last)continue;for(const m of Object.keys(mus))if(mus[m].dose>=.35*mx)put(m,last.t,last.v);}
 const demo=usingDemo(),byM={};for(const ss of sessions)if(Boolean(ss.demo)===demo)for(const r of arr(ss.records)){const t=Date.parse(r.recorded_at);if(r.muscle&&r.soreness!=null&&fresh(t)&&(!byM[ss.id+r.muscle]||t>byM[ss.id+r.muscle].t))byM[ss.id+r.muscle]={m:r.muscle,t,v:r.soreness};}
 for(const r of Object.values(byM))put(r.m,r.t,r.v);return out;}
function avData(){const st=muscleState(),pain=painMap(),bt=labSettings().signal_body_percent??95,out={};
 for(const m of MUS){const x=st[m];if(!x)continue;const q=x.status==='fresh'?100:x.q,p=pain[m]||null,cls=p||q<AV_RED?'crit':q>=bt?'good':'warn';out[m]={q,v:q>=99.95?100:Math.floor(q),cls,pain:p,fresh:x.status==='fresh'};}
 av.data=out;av.dataAt=Date.now();return out;}
function avAria(d){return '근육 회복 모형. '+MUS.filter(m=>d[m]).map(m=>`${AV_SHORT[m]||mName(m)} ${d[m].v}%${d[m].pain?` 근육통 ${d[m].pain.v}`:''}`).join(', ');}
function avProj(p,th){const C=Math.cos(th),Sn=Math.sin(th),ro=p[6]*Math.PI/180,c=Math.cos(ro),s=Math.sin(ro),R=[[C*c,-C*s,Sn],[s,c,0],[-Sn*c,Sn*s,C]],iv=[1/(p[3]*p[3]),1/(p[4]*p[4]),1/(p[5]*p[5])],A=(i,j)=>R[i][0]*R[j][0]*iv[0]+R[i][1]*R[j][1]*iv[1]+R[i][2]*R[j][2]*iv[2];
 const a02=A(0,2),a12=A(1,2),a22=A(2,2),m11=A(0,0)-a02*a02/a22,m12=A(0,1)-a02*a12/a22,m22=A(1,1)-a12*a12/a22,tr=(m11+m22)/2,dd=Math.sqrt(((m11-m22)/2)**2+m12*m12),l1=tr-dd,l2=tr+dd;
 return{x:C*p[0]+Sn*p[2],y:p[1],z:-Sn*p[0]+C*p[2],r1:1/Math.sqrt(l1),r2:1/Math.sqrt(l2),ang:Math.abs(m12)<1e-12?(m11<=m22?0:Math.PI/2):Math.atan2(l1-m11,m12)};}
const mixC=(a,b,t)=>`rgb(${a.map((v,i)=>Math.round(v+(b[i]-v)*t)).join(',')})`;
function avBlob(g,X,Y,r1,r2,rot,col,dpr){g.save();g.translate(X,Y);g.rotate(rot);g.scale(r1,r2);const ca=Math.cos(-rot),sa=Math.sin(-rot);let hx=(-.5*ca+.62*sa)/r1,hy=(-.5*sa-.62*ca)/r2;const hl=Math.hypot(hx,hy)||1;hx=hx/hl*.45;hy=hy/hl*.45;
 const gr=g.createRadialGradient(hx,hy,0,0,0,1);gr.addColorStop(0,mixC(col,[255,255,255],.5));gr.addColorStop(.6,mixC(col,col,0));gr.addColorStop(1,mixC(col,[20,32,52],.28));g.fillStyle=gr;g.beginPath();g.arc(0,0,1,0,Math.PI*2);g.fill();g.restore();g.lineWidth=.8*dpr;g.strokeStyle=`rgba(21,37,61,${col===AV_COL.body?.10:.28})`;g.stroke();}
function avShape(g,cls,x,y,r){g.beginPath();if(cls==='good')g.arc(x,y,r,0,Math.PI*2);else if(cls==='warn'){g.moveTo(x,y-r*1.15);g.lineTo(x+r*1.15,y);g.lineTo(x,y+r*1.15);g.lineTo(x-r*1.15,y);g.closePath();}else{g.moveTo(x,y-r*1.2);g.lineTo(x+r*1.15,y+r*.85);g.lineTo(x-r*1.15,y+r*.85);g.closePath();}g.fill();}
function avRound(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}
function avDraw(){const cv=av.cv,dpr=Math.min(2,window.devicePixelRatio||1),W=cv.clientWidth,H=cv.clientHeight;if(!W||!H)return;if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(H*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);}
 const g=cv.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,cv.width,cv.height);const s=(H-34)/178*dpr,cx=W/2*dpr,base=(H-16)*dpr,th=av.ang,C=Math.cos(th),Sn=Math.sin(th);
 // 바닥: 그림자와 회전판
 g.save();g.translate(cx,base);g.scale(1,.2);let gr=g.createRadialGradient(0,0,0,0,0,30*s);gr.addColorStop(0,'rgba(21,37,61,.22)');gr.addColorStop(1,'rgba(21,37,61,0)');g.fillStyle=gr;g.beginPath();g.arc(0,0,30*s,0,Math.PI*2);g.fill();g.restore();
 g.save();g.translate(cx,base);g.scale(1,.2);g.beginPath();g.arc(0,0,38*s,0,Math.PI*2);g.restore();g.lineWidth=1*dpr;g.strokeStyle='rgba(21,37,61,.12)';g.stroke();
 const mk=(Math.PI/2-th);g.fillStyle='rgba(21,37,61,.28)';g.beginPath();g.arc(cx+38*s*Math.cos(mk),base+7.6*s*Math.sin(mk),2*dpr,0,Math.PI*2);g.fill();
 const items=AV_PARTS.map(it=>{const pr=avProj(it.p,th);return{...pr,it,depth:pr.z+(it.m?.3:0),face:it.m?-Sn*it.nx+C*it.nz:0};}).sort((a,b)=>a.depth-b.depth);
 av.items=[];for(const q of items){const X=cx+q.x*s,Y=base-q.y*s,d=q.it.m&&av.data[q.it.m],col=q.it.m?AV_COL[d?d.cls:'good']:AV_COL.body;avBlob(g,X,Y,q.r1*s,q.r2*s,-q.ang,col,dpr);av.items.push({X,Y,r1:q.r1*s,r2:q.r2*s,rot:-q.ang,m:q.it.m});q.X=X;q.Y=Y;}
 // 이름표: 근육마다 더 정면을 보는 쪽 하나(바뀔 때는 여유를 둠), 화면 왼쪽 · 오른쪽 기둥에 겹치지 않게 쌓습니다.
 const fs=11*dpr,fb=13*dpr,lh=32*dpr,top=6*dpr,bot=base-4*dpr,want=[];
 for(const m of MUS){const d=av.data[m];if(!d)continue;const ins=items.filter(q=>q.it.m===m),L=av.lab[m]||(av.lab[m]={pick:(ins.find(q=>q.it.pref)||ins[0]).it.side,a:0,y:null,ax:null,ay:null,col:0});
  let cur=ins.find(q=>q.it.side===L.pick),oth=ins.find(q=>q.it.side!==L.pick);if(oth&&oth.face>cur.face+.25&&cur.face<.55){L.pick=oth.it.side;[cur,oth]=[oth,cur];}
  const dx=cur.X-cx,colNow=L.col||(dx<0?-1:1);if(dx*colNow<-12*dpr)L.col=-colNow;else L.col=colNow;
  const target=clamp((cur.face-.12)/.25,0,1);want.push({m,d,L,ax:cur.X,ay:cur.Y,target});}
  av.boxes=[];for(const side of [-1,1]){const col=want.filter(w=>w.L.col===side&&w.target>0.02).sort((a,b)=>a.ay-b.ay);let prev=-Infinity;
  for(const w of col){w.ty=clamp(w.ay-lh/2,top,bot-lh);if(w.ty<prev+lh+4*dpr)w.ty=prev+lh+4*dpr;prev=w.ty;}
  let over=col.length?col[col.length-1].ty+lh-bot:0;for(let i=col.length-1;i>=0&&over>0;i--){col[i].ty-=over;over=i>0?Math.max(0,col[i-1].ty+lh+4*dpr-col[i].ty):0;}}
 for(const w of want){const L=w.L,tgt=w.target>0.02&&w.ty!=null?w.target:0;if(L.colDrawn!==L.col){L.a=0;L.colDrawn=L.col;L.y=null;}L.a+=(tgt-L.a)*.25;if(L.a<.02)continue;
  L.y=L.y==null?w.ty:L.y+((w.ty??L.y)-L.y)*.3;L.ax=L.ax==null?w.ax:L.ax+(w.ax-L.ax)*.45;L.ay=L.ay==null?w.ay:L.ay+(w.ay-L.ay)*.45;
  const name=AV_SHORT[w.m]||mName(w.m),tail=w.d.pain?` 통증 ${w.d.pain.v}`:'';g.font=`600 ${fs}px ${av.font}`;const nW=g.measureText(name).width;g.font=`${fs}px ${av.font}`;const tW=g.measureText(tail).width;
  g.font=`700 ${fb}px ${av.font}`;const pt=`${w.d.v}%`,ptW=g.measureText(pt).width,bw=Math.max(nW+14*dpr,18*dpr+ptW+(tail?tW+2*dpr:0)+8*dpr),figR=36*s,bx=L.col<0?Math.max(2*dpr,cx-figR-bw):Math.min(cv.width-2*dpr-bw,cx+figR),by=L.y,ex=L.col<0?bx+bw:bx;
  g.globalAlpha=L.a;g.strokeStyle='rgba(61,75,99,.55)';g.lineWidth=1*dpr;g.beginPath();g.moveTo(ex,by+lh/2);g.lineTo(L.ax,L.ay);g.stroke();g.fillStyle='#fff';g.beginPath();g.arc(L.ax,L.ay,2.6*dpr,0,Math.PI*2);g.fill();g.stroke();
  avRound(g,bx,by,bw,lh,8*dpr);g.fillStyle='rgba(255,255,255,.94)';g.fill();g.strokeStyle=av.line;g.stroke();
  g.fillStyle=av.muted;g.font=`600 ${fs}px ${av.font}`;g.textBaseline='alphabetic';g.fillText(name,bx+7*dpr,by+13*dpr);
  g.fillStyle=`rgb(${AV_COL[w.d.cls].join(',')})`;avShape(g,w.d.cls,bx+11*dpr,by+23.5*dpr,3.6*dpr);
  g.fillStyle=av.ink;g.font=`700 ${fb}px ${av.font}`;g.fillText(pt,bx+18*dpr,by+28*dpr);if(tail){g.font=`${fs}px ${av.font}`;g.fillText(tail,bx+18*dpr+ptW+2*dpr,by+28*dpr);}
  g.globalAlpha=1;av.boxes.push({x:bx,y:by,w:bw,h:lh,m:w.m,a:L.a});}}
function avHit(clientX,clientY){const cv=av.cv,r=cv.getBoundingClientRect(),dpr=cv.width/Math.max(1,r.width),x=(clientX-r.left)*dpr,y=(clientY-r.top)*dpr;
 for(const b of av.boxes)if(b.a>.5&&x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h)return b.m;
 for(let i=av.items.length-1;i>=0;i--){const q=av.items[i],dx=x-q.X,dy=y-q.Y,c=Math.cos(-q.rot),sn=Math.sin(-q.rot),u=dx*c-dy*sn,v=dx*sn+dy*c;if((u/q.r1)**2+(v/q.r2)**2<=1)return q.m;}return null;}
function avFrame(t){av.raf=0;const cv=av.cv;if(!cv||!cv.isConnected||document.hidden||!document.body.classList.contains('app-mode'))return;
 const dt=av.last?Math.min(100,t-av.last):16;if(dt<30&&av.last){av.raf=requestAnimationFrame(avFrame);return;}av.last=t;
 if(!av.drag&&!avReduce.matches&&t>av.resumeAt)av.ang+=dt/1000*Math.PI*2/18;if(Date.now()-av.dataAt>6e4){avData();cv.setAttribute('aria-label',avAria(av.data));}
 const r=cv.getBoundingClientRect();if(r.bottom>0&&r.top<window.innerHeight)avDraw();av.raf=requestAnimationFrame(avFrame);}
function avStart(){const cv=$('avatarCv');if(!cv)return;av.cv=cv;const cs=getComputedStyle(cv),root=getComputedStyle(document.documentElement);av.font=cs.fontFamily||'sans-serif';av.ink=root.getPropertyValue('--text').trim()||av.ink;av.muted=root.getPropertyValue('--muted').trim()||av.muted;av.line=root.getPropertyValue('--line').trim()||av.line;
 if(!cv._av){cv._av=1;cv.addEventListener('pointerdown',e=>{av.drag={id:e.pointerId,x:e.clientX,y:e.clientY,a:av.ang,t:performance.now(),moved:false};});
  cv.addEventListener('pointermove',e=>{const d=av.drag;if(!d||d.id!==e.pointerId)return;const dx=e.clientX-d.x;if(Math.abs(dx)>6||Math.abs(e.clientY-d.y)>6)d.moved=true;if(d.moved){av.ang=d.a+dx*.014;if(avReduce.matches||document.hidden)avDraw();}});
  cv.addEventListener('pointerup',e=>{const d=av.drag;av.drag=null;av.resumeAt=performance.now()+2500;if(!d||d.moved||performance.now()-d.t>700)return;const m=avHit(e.clientX,e.clientY);if(m)ACT.muscle({m});});
  cv.addEventListener('pointercancel',()=>{av.drag=null;av.resumeAt=performance.now()+2500;});
  cv.addEventListener('contextmenu',e=>e.preventDefault());}
 cv.setAttribute('aria-label',avAria(av.data));avDraw();if(!av.raf){av.last=0;av.raf=requestAnimationFrame(avFrame);}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&av.cv&&av.cv.isConnected)avStart();});
avReduce.addEventListener?.('change',()=>{if(av.cv&&av.cv.isConnected)avDraw();});
// 자주 쓴 루틴: 최근 90일 그 루틴으로 시작한 운동 수 → 마지막 사용 → 목록 순서
function topRoutines(n=3){const since=Date.now()-90*864e5,cnt={};for(const w of DB.workouts)if(w.routine_id&&Date.parse(w.started_at)>=since)cnt[w.routine_id]=(cnt[w.routine_id]||0)+1;
 return DB.routines.map((r,i)=>({r,i,n:cnt[r.id]||0,t:Date.parse(r.last_used||'')||0})).sort((a,b)=>b.n-a.n||b.t-a.t||a.i-b.i).slice(0,n);}
function avatarCard(){const d=avData(),bt=labSettings().signal_body_percent??95,loaded=MUS.filter(m=>d[m]&&!d[m].fresh).length,st=muscleState(),list=MUS.map(m=>({m,...st[m]})).sort((a,b)=>(a.status==='fresh')-(b.status==='fresh')||a.q-b.q);
 const n=k=>MUS.filter(m=>d[m]?.cls===k).length;
 return `<section class="a-card a-av-card"><div class="a-av-head"><div><h2>근육 회복 상태</h2><p class="a-av-sum" aria-label="초록 ${n('good')}개, 노랑 ${n('warn')}개, 빨강 ${n('crit')}개"><span><i class="a-lg good"></i>${n('good')}</span><span><i class="a-lg warn"></i>${n('warn')}</span><span><i class="a-lg crit"></i>${n('crit')}</span></p></div>${checkWidget()}</div>
 <div class="a-av"><canvas id="avatarCv" role="img" aria-label="${esc(avAria(d))}"></canvas></div>
 <div class="a-av-legend" aria-hidden="true"><span><i class="a-lg good"></i>≥ ${bt}%</span><span><i class="a-lg warn"></i>80–${bt}%</span><span><i class="a-lg crit"></i>&lt; 80% · 통증</span></div>
 <p class="a-small a-muted a-av-hint">${loaded?'':'최근 30일 운동 기록이 없어 모든 근육이 회복된 상태입니다. '}끌어서 돌리고, 근육을 누르면 회복 곡선을 엽니다.</p>
 <details class="a-details"><summary>근육별 목록</summary>${list.map(x=>muscleRow(x)).join('')}</details></section>`;}
function startCard(){const tops=topRoutines(3);
 const btn=({r,n})=>`<button class="a-start-btn" data-a="startRoutine" data-id="${esc(r.id)}"><b>${esc(r.name)}</b><small>운동 ${arr(r.exercises).length}개${n?` · 최근 ${n}회`:''}</small></button>`;
 return `<section class="a-card"><h2>운동 시작</h2><div class="a-start-grid">${tops.map(btn).join('')}<button class="a-start-btn a-start-empty${tops.length%2===0?' a-wide':''}" data-a="startEmpty"><b>빈 운동</b><span aria-hidden="true">＋</span></button></div>${tops.length?'':'<p class="a-small a-muted a-gap">자주 하는 운동을 루틴으로 만들어 두면 여기서 한 번에 시작합니다. <button class="a-link" data-a="newRoutine">새 루틴 만들기</button></p>'}</section>`;}

// ===== 운동 탭: 루틴 =====
TABS.train=()=>{const lib=xlib();return{top:topBar('운동'),body:`<section class="a-card"><h2>빠른 시작</h2><button class="a-btn a-btn-teal a-block" data-a="startEmpty">＋ 빈 운동 시작</button></section>
 <section class="a-card"><div class="a-card-head"><h2>루틴</h2><button class="a-btn a-btn-small" data-a="newRoutine">＋ 새 루틴</button></div>${DB.routines.length?DB.routines.map(r=>`<div class="a-routine"><div class="a-routine-head"><b>${esc(r.name)}</b>${r.demo?'<span class="a-tag">예시</span>':''}<button class="a-icon-btn" data-a="routineMenu" data-id="${esc(r.id)}" aria-label="루틴 메뉴">⋯</button></div><p class="a-small a-muted">${arr(r.exercises).map(e=>`${esc(lib[e.xid]?.name||e.xid)} ${arr(e.sets).length}세트`).join(' · ')||'운동 없음'}</p><button class="a-btn a-btn-teal a-block" data-a="startRoutine" data-id="${esc(r.id)}">루틴 시작</button></div>`).join(''):'<p class="a-muted">루틴이 없습니다. 운동과 세트 계획(kg · 회 · 목표 RIR)을 저장해 두면 그대로 시작할 수 있습니다.</p>'}</section>
 <section class="a-card a-list"><button class="a-row-btn" data-a="push" data-s="library">운동 목록 · 사용자 운동 만들기<span>→</span></button><button class="a-row-btn" data-a="push" data-s="history">운동 기록 전체<span>→</span></button></section>`};};

// ===== 실시간 운동 기록 =====
function newWorkout(title,routine){return{id:'w'+uid(),title,routine_id:routine?.id||null,started_at:nowISO(),ended_at:null,duration_s:0,demo:false,exercises:routine?arr(routine.exercises).map(e=>({uid:uid(),xid:e.xid,note:'',rest_s:e.rest_s??DB.app.rest,nov:null,sets:arr(e.sets).map(s=>({id:uid(),type:s.type||'N',kg:s.kg??null,reps:s.reps??null,rir:s.rir??null,done:false,t:null}))})):[],post:null,food:[],checkins:[],note:'',rest:null};}
function defaultTitle(){const h=new Date().getHours();return h<11?'아침 운동':h<17?'오후 운동':'저녁 운동';}
function startWorkout(routine){if(DB.active){toast('진행 중인 운동이 있습니다. 먼저 완료하거나 취소하세요.');push('live');return;}DB.active=newWorkout(routine?routine.name:defaultTitle(),routine);if(routine){routine.last_used=nowISO();save('routines');}persistActive();push('live');}
function prevSets(xid,excludeId){const w=DB.workouts.filter(x=>x.id!==excludeId&&arr(x.exercises).some(e=>e.xid===xid&&workingSets(e).length)).sort((a,b)=>Date.parse(b.started_at)-Date.parse(a.started_at))[0];if(!w)return[];return arr(w.exercises).find(e=>e.xid===xid&&workingSets(e).length).sets.filter(s=>s.done);}
function setLabel(s,i,sets){if(s.type!=='N')return s.type;let n=0;for(let j=0;j<=i;j++)if(sets[j].type==='N')n++;return String(n);}
SCREENS.live=scr=>{const w=cur();if(!w){S.stack.pop();return TABS[S.tab]();}const edit=Boolean(scr.edit),lib=xlib(),st=wStats(w),an=analyzeWorkout({...w,ended_at:nowISO()});
 const ex=arr(w.exercises).map((e,ei)=>{const X=lib[e.xid]||xdef(e.xid),prev=prevSets(e.xid,w.id),a=an.exercises.find(x=>x.uid===e.uid);return `<section class="a-ex" data-uid="${esc(e.uid)}"><div class="a-ex-head"><button class="a-ex-name" data-a="exMenu" data-uid="${esc(e.uid)}">${esc(X.name)}</button><span class="a-tag ${X.kind==='model'?'a-tag-teal':''}">${X.kind==='model'?'정밀 모델':X.kind==='unknown'?'알 수 없음':'일반 근사'}</span><button class="a-icon-btn" data-a="exMenu" data-uid="${esc(e.uid)}" aria-label="운동 메뉴">⋯</button></div>
  <input class="a-note" data-f="note" data-uid="${esc(e.uid)}" value="${esc(e.note)}" placeholder="메모 추가" maxlength="300">
  <div class="a-ex-tools"><button class="a-chip-btn" data-a="restMenu" data-uid="${esc(e.uid)}">⏱ 휴식 ${e.rest_s?durRest(e.rest_s):'끔'}</button><button class="a-chip-btn" data-a="novMenu" data-uid="${esc(e.uid)}">익숙함 ${NOV.find(n=>n[0]===(e.nov??defaultNov(e.xid)))?.[1]||'중급'}</button>${X.loadNote?`<span class="a-small a-muted">${esc(X.loadNote)}</span>`:''}</div>
  <div class="a-sets"><div class="a-set a-set-h"><span>세트</span><span>이전</span><span>kg</span><span>회</span><span>RIR</span><span>✓</span></div>${arr(e.sets).map((s,i)=>{const p=prev[i];return `<div class="a-set ${s.done?'done':''} t-${s.type}"><button class="a-setno" data-a="setMenu" data-uid="${esc(e.uid)}" data-sid="${esc(s.id)}">${setLabel(s,i,e.sets)}</button><button class="a-prev" data-a="usePrev" data-uid="${esc(e.uid)}" data-sid="${esc(s.id)}" ${p?'':'disabled'}>${p?`${fmt(p.kg,1)}×${p.reps}${p.rir!=null?` @${p.rir}`:''}`:'—'}</button><input inputmode="decimal" data-f="kg" data-uid="${esc(e.uid)}" data-sid="${esc(s.id)}" value="${s.kg??''}" placeholder="${p?fmt(p.kg,1):''}" aria-label="무게 kg"><input inputmode="numeric" data-f="reps" data-uid="${esc(e.uid)}" data-sid="${esc(s.id)}" value="${s.reps??''}" placeholder="${p?p.reps:''}" aria-label="반복 횟수"><select data-f="rir" data-uid="${esc(e.uid)}" data-sid="${esc(s.id)}" aria-label="남은 반복 RIR"><option value="">${p?.rir!=null?'('+p.rir+')':'–'}</option>${[0,1,2,3,4,5,6].map(v=>`<option value="${v}" ${s.rir===v?'selected':''}>${v===6?'6+':v}</option>`).join('')}</select><button class="a-check" data-a="check" data-uid="${esc(e.uid)}" data-sid="${esc(s.id)}" aria-label="세트 완료" aria-pressed="${s.done}">✓</button></div>`;}).join('')}</div>
  <button class="a-btn a-btn-soft a-block" data-a="addSet" data-uid="${esc(e.uid)}">＋ 세트 추가</button>
  ${a&&a.stim?`<p class="a-small a-muted a-exload">자극 ${fmt(a.stim,2)} (평소 세션 대비) → ${X.muscles.map(([m,L])=>`${esc(mName(m))} ${fmt(a.stim*(SUSCEPT[m]?.s??1)*L*a.a,2)}`).join(' · ')}${a.rir_missing?` · RIR 미입력 ${a.rir_missing}세트는 2로 계산`:''}</p>`:''}</section>`;}).join('');
 const loadPanel=liveLoadPanel(w,an,edit);
 return{top:edit?topBar('기록 수정',{back:true,right:'<button class="a-btn a-btn-teal a-btn-small" data-a="finish">저장</button>'}):`<button class="a-icon-btn" data-a="minimize" aria-label="최소화">⌄</button><h1>운동 기록</h1><button class="a-btn a-btn-teal a-btn-small" data-a="finish">완료</button>`,
 body:`<div class="a-live-stats"><div><span>시간</span><b ${edit?'':'data-clock="live"'}>${edit?durText(w.duration_s):clock((Date.now()-Date.parse(w.started_at))/1000)}</b></div><div><span>볼륨</span><b data-live="vol">${volText(st.vol)}</b></div><div><span>세트</span><b data-live="sets">${st.sets}</b></div></div>
 ${ex||'<div class="a-empty"><b>운동을 추가하세요</b><p class="a-muted a-small">세트마다 kg · 횟수 · RIR(더 할 수 있었던 반복)을 기록하면 근육별 손상과 회복을 계산합니다.</p></div>'}
 <button class="a-btn a-btn-teal a-block a-gap" data-a="pick" data-mode="live">＋ 운동 추가</button>${loadPanel}
 ${edit?'<button class="a-btn a-btn-ghost a-block" data-a="back">수정 취소</button>':'<button class="a-btn a-btn-danger-ghost a-block" data-a="discard">운동 취소</button>'}`};};
function durRest(s){return s>=60?`${Math.floor(s/60)}분${s%60?` ${s%60}초`:''}`:`${s}초`;}
// 운동 중 근육 부하: 오늘 완료한 세트의 누적 자극 + 이전 운동에서 남은 회복 상태
function liveLoadPanel(w,an,edit){const ms=Object.entries(an.muscles).sort((a,b)=>b[1].dose-a[1].dose);if(!ms.length)return'';const T=Date.now(),before=edit?{}:muscleState(T),after=edit?{}:muscleState(T,{id:w.id,muscles:an.muscles,settings:an.settings}),lib=xlib();
 const rows=ms.map(([m,mu])=>{const b=before[m],a=after[m],multi=mu.parts.length>1,warn=b&&b.status!=='fresh'&&b.status!=='good',heavy=mu.dose>=2;return `<div class="a-load"><div class="a-load-top"><b>${esc(mName(m))}</b><span class="a-small">자극 ${fmt(mu.dose,2)}</span></div><div class="a-meter"><i style="width:${Math.min(100,mu.dose/3*100)}%"></i></div><p class="a-small a-muted">${multi?`<b class="a-ink">여러 운동 누적</b> ${mu.parts.map(p=>`${esc(lib[p.xid]?.name||p.xid)} ${fmt(p.dose,2)}`).join(' + ')} · 따로 계산할 때보다 손상 면적 +${fmt(100*(mu.damage.damaged_area_fraction-mu.separate_area),1)}%p · `:''}24시간 뒤 예상 기능 ${pct(a?a.q24:mu.q24,0)}${b&&b.status!=='fresh'?` (운동 전 ${pct(b.q,0)})`:''}</p>${warn?`<p class="a-warn-text">▲ 이전 운동에서 아직 회복 중이던 근육입니다(시작 시 ${pct(b.q,0)}).</p>`:''}${heavy?'<p class="a-warn-text">▲ 평소 세션의 2배 이상 자극입니다. 회복이 길어질 수 있습니다.</p>':''}</div>`;}).join('');
 return `<section class="a-card a-flat"><div class="a-card-head"><h2>근육 부하 (${edit?'이 운동':'오늘 누적'})</h2><button class="a-link" data-a="explainLoad">계산 방법</button></div>${rows}</section>`;}

// ----- 휴식 타이머 -----
function renderRest(){const w=DB.active,bar=$('restBar');const r=w?.rest;if(!r||Date.now()>r.until){bar.hidden=true;return;}bar.hidden=false;const left=(r.until-Date.now())/1000;bar.innerHTML=`<div class="a-rest-fill" style="width:${100*left/r.total}%"></div><span>휴식</span><b>${clock(left)}</b><button data-a="rest" data-d="-15">−15</button><button data-a="rest" data-d="15">＋15</button><button data-a="rest" data-d="skip">건너뛰기</button>`;}
setInterval(()=>{if(document.hidden)return;for(const el of document.querySelectorAll('[data-clock="live"]'))if(DB.active)el.textContent=clock((Date.now()-Date.parse(DB.active.started_at))/1000);const r=DB.active?.rest;if(r){if(Date.now()>=r.until){DB.active.rest=null;persistActive();try{navigator.vibrate?.(300);}catch(e){}toast('휴식 끝 · 다음 세트');}renderRest();}},1000);

// ----- 운동 추가 / 교체 화면 -----
function pickList(){const P=S.picker,lib=xlib(),q=normName(P.q),list=Object.values(lib).filter(X=>!X.archived&&X.kind!=='unknown'&&(!q||normName(X.name).includes(q))&&(!P.group||X.muscles.some(([m])=>MG.find(g=>g[0]===P.group)[2].includes(m))));list.sort((a,b)=>(a.kind!=='model')-(b.kind!=='model')||a.name.localeCompare(b.name,'ko'));
 return list.map(X=>{const i=P.sel.indexOf(X.id);return `<button class="a-pick ${i>=0?'on':''}" data-a="pickToggle" data-x="${esc(X.id)}"><span class="a-pick-mark">${i>=0?i+1:''}</span><span class="a-grow"><b>${esc(X.name)}</b><span class="a-small a-muted">${esc(X.equip||'')} · ${esc(mName(primaryMuscle(X)))}${X.muscles.length>1?` 외 ${X.muscles.length-1}`:''}</span></span><span class="a-tag ${X.kind==='model'?'a-tag-teal':''}">${X.kind==='model'?'정밀':X.kind==='custom'?'내 운동':'근사'}</span></button>`;}).join('')||'<p class="a-muted a-pad">검색 결과가 없습니다.</p>';}
SCREENS.picker=scr=>{const P=S.picker;
 return{top:topBar(P.mode==='replace'?'운동 교체':'운동 추가',{back:true,right:P.mode==='replace'?'':`<button class="a-btn a-btn-teal a-btn-small" data-a="pickDone" ${P.sel.length?'':'disabled'}>추가${P.sel.length?` (${P.sel.length})`:''}</button>`}),
 body:`<div class="a-search"><input id="pickQ" type="search" value="${esc(P.q)}" placeholder="운동 이름 검색" autocomplete="off" aria-label="운동 이름 검색"></div><div class="a-chips a-pad">${[['','전체'],...MG.map(g=>[g[0],g[1]])].map(([k,t])=>`<button class="a-chip-btn ${P.group===k?'on':''}" data-a="pickGroup" data-g="${k}">${t}</button>`).join('')}</div>
 <div class="a-card a-list" id="pickList">${pickList()}</div>
 <p class="a-small a-muted a-pad"><b>정밀</b>: 관절 각도·체절 질량으로 기계적 일을 계산하고 근육별 계수를 문헌에서 정한 운동. <b>근사</b>: (중량 + 체중 비율) × 이동 거리로 일을 근사하고 근육 배분은 앱 가정. <button class="a-link" data-a="push" data-s="customEx">＋ 사용자 운동 만들기</button></p>`,
 after:()=>{const i=$('pickQ');i.addEventListener('input',()=>{S.picker.q=i.value;$('pickList').innerHTML=pickList();});}};};
function openPicker(mode,target){S.picker={mode,target,sel:[],q:'',group:''};push('picker');}
function pickerApply(ids){const P=S.picker;if(P.mode==='routine'){const r=S.routine;for(const id of ids)r.exercises.push({xid:id,rest_s:DB.app.rest,sets:[{type:'N',kg:null,reps:null,rir:null},{type:'N',kg:null,reps:null,rir:null},{type:'N',kg:null,reps:null,rir:null}]});}
 else{const w=cur();if(P.mode==='replace'){const e=w.exercises.find(x=>x.uid===P.target);if(e){e.xid=ids[0];e.nov=null;}}else for(const id of ids){const prev=prevSets(id,w.id),n=Math.max(prev.length,3);w.exercises.push({uid:uid(),xid:id,note:'',rest_s:DB.app.rest,nov:null,sets:Array.from({length:n},()=>({id:uid(),type:'N',kg:null,reps:null,rir:null,done:false,t:null}))});}persistSoon();}
 S.stack.pop();render();}

// ----- 완료 → 저장 -----
SCREENS.finish=scr=>{const w=cur(),edit=Boolean(scr.edit),st=wStats(w),undone=sum(arr(w.exercises).map(e=>arr(e.sets).filter(s=>!s.done).length)),mins=edit?Math.round(w.duration_s/60):Math.max(1,Math.round((Date.now()-Date.parse(w.started_at))/6e4)),d=new Date(w.started_at),loc=new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString().slice(0,16);
 return{top:topBar(edit?'변경 저장':'운동 저장',{back:true}),body:`<section class="a-card"><div class="a-field"><label for="fTitle">제목</label><input id="fTitle" value="${esc(w.title)}" maxlength="60"></div><div class="a-two"><div class="a-field"><label for="fStart">시작</label><input id="fStart" type="datetime-local" value="${loc}"></div><div class="a-field"><label for="fMin">운동 시간 (분)</label><input id="fMin" type="number" min="1" max="600" value="${mins}"></div></div><div class="a-field"><label for="fNote">메모</label><textarea id="fNote" rows="2" maxlength="500">${esc(w.note||'')}</textarea></div></section>
 <section class="a-card"><div class="a-live-stats a-flat"><div><span>볼륨</span><b>${volText(st.vol)}</b></div><div><span>세트</span><b>${st.sets}</b></div><div><span>운동</span><b>${arr(w.exercises).filter(e=>workingSets(e).length).length}</b></div></div>${undone?`<p class="a-small a-muted">완료 표시(✓)하지 않은 세트 ${undone}개는 저장하지 않습니다.</p>`:''}${!st.sets?'<p class="a-warn-text">▲ 완료(✓)한 세트가 없어 저장할 수 없습니다.</p>':''}</section>
 <button class="a-btn a-btn-teal a-block a-gap" data-a="saveWorkout">${edit?'변경 저장':'저장하고 운동 직후 기록하기'}</button>`};};
function saveWorkout(){const edit=Boolean(S.stack.at(-1)?.edit),w=cur();if(!wStats(w).sets){toast('완료(✓)한 세트가 없습니다. 세트를 완료하거나 운동을 취소하세요.');return;}const title=$('fTitle').value.trim()||defaultTitle(),mins=Number($('fMin').value);let start=Date.parse($('fStart').value);if(!Number.isFinite(start)){toast('시작 시각을 확인하세요.');return;}if(!(mins>=1&&mins<=600)){toast('운동 시간은 1–600분입니다.');return;}
 // 끝난 시각이 지금보다 늦으면(운동 시간을 경과보다 길게 고친 경우) 지금 끝난 것으로 보고 시작 시각을 앞당깁니다.
 if(start+mins*6e4>Date.now()+6e4)start=Date.now()-Math.round(mins*60)*1000;
 const out={...w,title,note:$('fNote').value.trim().slice(0,500),started_at:new Date(start).toISOString(),duration_s:Math.round(mins*60),exercises:arr(w.exercises).map(e=>({...e,sets:arr(e.sets).filter(s=>s.done)})).filter(e=>e.sets.length),rest:null,updated:nowISO()};out.ended_at=new Date(start+out.duration_s*1000).toISOString();delete out.rest;
 if(edit){const i=DB.workouts.findIndex(x=>x.id===out.id);if(i>=0)DB.workouts[i]=out;}else{DB.workouts.push(out);DB.active=null;localStorage.removeItem(K.active);}
 analyze(out);reanalyzeAfter(out);save('workouts');S.edit=null;S.stack=[];S.tab='home';if(edit){push('detail',{id:out.id});toast('변경을 저장했습니다.');}else{openPost(out.id);toast(`저장했습니다 · ${durText(out.duration_s)}`);}}
// 이후 운동의 기준 운동량이 이 기록에 의존하므로 다시 계산합니다.
function reanalyzeAfter(w){const t=Date.parse(w.started_at);for(const x of DB.workouts)if(x!==w&&Date.parse(x.started_at)>t&&Date.parse(x.started_at)-t<=HIST.window_days*864e5)analyze(x);}

// ----- 운동 직후 기록 + 음식 -----
function openPost(id){const w=DB.workouts.find(x=>x.id===id);if(!w)return;const p=w.post||{};S.post={id,rpe:p.rpe??null,fatigue:p.fatigue??null,condition:p.condition??null,soreness:p.soreness??null,note:p.note||'',food:arr(w.food).filter(f=>!f.ck).map(f=>({...f})),foodOpen:null};resetFoodForm();push('post');}
function resetFoodForm(){S.food={name:'',g:'',kcal:'',carb:'',protein:'',fat:'',base:null,saveMine:true,api:null};}
function rating(key,label,help,val,min=0,max=10){return `<div class="a-rate"><div class="a-rate-head"><label>${label}</label><b>${val==null?'—':val}</b></div><div class="a-rate-btns" role="radiogroup" aria-label="${esc(label)}">${Array.from({length:max-min+1},(_,i)=>i+min).map(v=>`<button role="radio" aria-checked="${val===v}" class="${val===v?'on':''}" data-a="rate" data-k="${key}" data-v="${v}">${v}</button>`).join('')}</div><p class="a-small a-muted">${help}</p></div>`;}
function suggestHTML(q){const mine=foodMatches(q);return q&&mine.length&&!(S.food.base&&normName(S.food.base.name)===normName(q))?`<div class="a-suggest">${mine.slice(0,6).map(m=>`<button data-a="foodPick" data-k="${esc(m.key)}"><b>${esc(m.name)}</b><span class="a-small a-muted">${fmt(m.base_g,0)} g당 ${fmt(m.kcal,0)} kcal · 탄 ${fmt(m.carb,1)} · 단 ${fmt(m.protein,1)} · 지 ${fmt(m.fat,1)}</span></button>`).join('')}</div>`:'';}
function baseNote(){const b=S.food.base;return b?`<p class="a-small a-muted">${esc(b.name)} ${fmt(b.base_g,0)} ${b.unit||'g'} 기준 영양소를 양에 맞춰 자동 계산합니다.${b.serve_g>0?` 양은 1회 섭취참고량 ${fmt(b.serve_g,0)} ${b.unit||'g'}으로 넣었습니다.`:''}${b.unit==='mL'?' 음료는 mL를 g으로 보고 계산합니다.':''}${b.base_assumed?' <b>기준량을 확인하세요</b>(응답에 없어 100 g으로 가정).':''}</p>`:'';}
// ----- 음식 기록: 운동 직후 기록과 모든 회복 체크에서 씁니다. 2시간 미만 기록에서는 접어 두고, 2시간 이후 기록에서는 펼쳐 둡니다 -----
function rec(){const n=S.stack.at(-1)?.name;return n==='check'?S.check:n==='post'?S.post:null;}
function recHours(R){return R===S.post?0:(Number(R?.hours)||0);}
function foodOpenDefault(R){return recHours(R)>=2||R.food.length>0;}
function pendingFood(){if(S.food.name.trim()){toast('입력 중인 음식이 있습니다. ＋ 음식 추가를 누르거나 이름을 지우세요.');const d=$('foodFold');if(d)d.open=true;$('fdName')?.focus();return true;}return false;}
function foodRow(f,i,del){return `<div class="a-food"><div class="a-grow"><b>${esc(f.name)}</b> <span class="a-small a-muted">${f.g?fmt(f.g,0)+' g · ':''}${fmt(f.kcal,0)} kcal · 탄 ${fmt(f.carb,1)} · 단 ${fmt(f.protein,1)} · 지 ${fmt(f.fat,1)} g${f.src==='api'?' · API':f.src==='mine'?' · 내 음식':''}</span></div>${del?`<button class="a-icon-btn" data-a="foodDel" data-i="${i}" aria-label="${esc(f.name)} 삭제">✕</button>`:''}</div>`;}
function foodSection(R,w){const F=S.food,list=R.food,h=recHours(R),tot=foodTotals(list),mass=profile.mass||70,open=R.foodOpen??foodOpenDefault(R),
 others=arr(w.food).filter(f=>R===S.post?Boolean(f.ck):f.ck!==R.id),win=[...carbItems(others),...(h<=CARB_WIN_H?list:[])],g4=sum(win.map(f=>Number(f.carb)||0)),gkg4=g4/mass;
 const sumText=list.length?`${list.length}개 · ${fmt(tot.kcal,0)} kcal · 탄수 ${fmt(tot.carb,0)} g`:(h<2?'운동 직후엔 보통 생략 · 눌러서 열기':'먹은 음식이 있으면 추가');
 const carbNote=win.length?`운동 후 ${CARB_WIN_H}시간 이내 탄수화물 ${fmt(g4,0)} g (${fmt(gkg4,2)} g/kg) → 글리코겐 회복 <b>${gkg4>=1?'빠름':'보통'}</b>(T95 ${gkg4>=1?18:36}시간)`:`운동 후 ${CARB_WIN_H}시간 이내 탄수화물이 체중 1 kg당 1.0 g 이상이면 글리코겐 회복을 빠르게 계산합니다.`;
 return `<details class="a-card a-fold" id="foodFold" ${open?'open':''}><summary><h2>음식 기록</h2><span class="a-small a-muted">${sumText}</span></summary>
 ${list.length?`<div class="a-foods">${list.map((f,i)=>foodRow(f,i,true)).join('')}<div class="a-food-total">이번 기록 합계 ${fmt(tot.kcal,0)} kcal · 탄수 ${fmt(tot.carb,1)} g (${fmt(tot.carb/mass,2)} g/kg) · 단백질 ${fmt(tot.protein,1)} g (${fmt(tot.protein/mass,2)} g/kg) · 지방 ${fmt(tot.fat,1)} g</div></div>`:''}
 <p class="a-small a-muted">${carbNote}${h>CARB_WIN_H&&list.length?` 이 기록(${fmt(h,0)}시간)의 음식은 ${CARB_WIN_H}시간이 지나 영양 기록으로만 남습니다.`:''}</p>
 <div class="a-foodform"><div class="a-field a-rel"><label for="fdName">음식 이름</label><input id="fdName" data-ff="name" value="${esc(F.name)}" placeholder="예: 현미밥, 닭가슴살" autocomplete="off" maxlength="60" enterkeyhint="search"><div id="fdSuggest">${suggestHTML(F.name)}</div></div>
 <div class="a-five"><div class="a-field"><label for="fdG">양 (g)</label><input id="fdG" data-ff="g" inputmode="decimal" value="${esc(F.g)}"></div><div class="a-field"><label for="fdK">kcal</label><input id="fdK" data-ff="kcal" inputmode="decimal" value="${esc(F.kcal)}"></div><div class="a-field"><label for="fdC">탄수 g</label><input id="fdC" data-ff="carb" inputmode="decimal" value="${esc(F.carb)}"></div><div class="a-field"><label for="fdP">단백질 g</label><input id="fdP" data-ff="protein" inputmode="decimal" value="${esc(F.protein)}"></div><div class="a-field"><label for="fdF">지방 g</label><input id="fdF" data-ff="fat" inputmode="decimal" value="${esc(F.fat)}"></div></div>
 <div id="fdBase">${baseNote()}</div>
 <label class="a-check-line"><input type="checkbox" data-ff="saveMine" ${F.saveMine?'checked':''}> 내 음식에 저장 (다음부터 이름만 입력하면 자동 입력)</label>
 <div class="a-two"><button class="a-btn a-btn-soft" data-a="foodApi">${apiReady()?(DB.app.api.preset==='mfds'?'식약처 DB 검색':'API에서 찾기'):'영양 API 연결'}</button><button class="a-btn a-btn-teal" data-a="foodAdd">＋ 음식 추가</button></div>${F.api?apiResultsHTML(F.api):''}</div></details>`;}
SCREENS.post=()=>{const P=S.post,w=DB.workouts.find(x=>x.id===P.id);if(!w){S.stack.pop();return TABS[S.tab]();}
 return{top:topBar('운동 직후 기록',{back:true}),body:`<p class="a-pad a-small a-muted">${esc(w.title)} · ${dayText(w.started_at,true)} · ${durText(w.duration_s)}</p>
 <section class="a-card">${rating('rpe','세션 RPE (운동 전체 힘든 정도)','0 휴식 · 3 보통 · 5 힘듦 · 7 매우 힘듦 · 10 최대 (CR10)',P.rpe)}${rating('fatigue','국소 피로 · 뻐근함','운동한 근육 기준. 0 없음 · 10 최대',P.fatigue)}${rating('condition','전신 컨디션','0 매우 나쁨 · 10 매우 좋음',P.condition)}${rating('soreness','근육통 (선택)','지금 느끼는 통증. 운동 직후엔 보통 낮습니다',P.soreness)}</section>
 ${foodSection(P,w)}
 <section class="a-card"><div class="a-field"><label for="postNote">메모</label><textarea id="postNote" rows="2" maxlength="300" data-pf="note">${esc(P.note)}</textarea></div></section>
 <button class="a-btn a-btn-teal a-block a-gap" data-a="postSave">저장</button><button class="a-btn a-btn-ghost a-block" data-a="postSkip">나중에 기록</button><p class="a-small a-muted a-pad">식사는 보통 운동 2시간 뒤쯤이라, 그때 운동 기록 → 회복 체크에서 음식과 함께 기록하면 편합니다.</p>`};};
function foodTotals(list){const t={kcal:0,carb:0,protein:0,fat:0};for(const f of list)for(const k in t)t[k]+=Number(f[k])||0;return t;}
function normName(s){return String(s||'').replace(/\s+/g,'').toLowerCase();}
function foodMatches(q){const n=normName(q);if(!n)return[];return Object.entries(DB.foods).map(([key,f])=>({key,...f})).filter(f=>normName(f.name).includes(n)).sort((a,b)=>(normName(a.name)===n?-1:0)-(normName(b.name)===n?-1:0)||String(b.used||'').localeCompare(String(a.used||'')));}
function applyBase(){const F=S.food,b=F.base;if(!b)return;const g=Number(F.g)||b.base_g,f=g/b.base_g;F.g=String(round(g,1));for(const k of ['kcal','carb','protein','fat'])F[k]=b[k]==null?'':String(round(b[k]*f,1));}
function readFoodForm(){const F=S.food,name=F.name.trim(),vals={};for(const k of ['g','kcal','carb','protein','fat']){const v=F[k]===''?null:Number(F[k]);if(v!=null&&!(Number.isFinite(v)&&v>=0&&v<=(k==='g'?5000:k==='kcal'?10000:1000)))return{error:'영양소 값은 0 이상의 숫자로 입력하세요.'};vals[k]=v;}if(!name)return{error:'음식 이름을 입력하세요.'};if(vals.kcal==null&&vals.carb==null&&vals.protein==null)return{error:'kcal 또는 탄수화물·단백질 중 하나는 입력하세요.'};return{item:{id:uid(),name:name.slice(0,60),g:vals.g,kcal:vals.kcal??0,carb:vals.carb??0,protein:vals.protein??0,fat:vals.fat??0,src:F.base?.src||'manual'}};}

// ----- 영양 API (공공데이터포털 형식, 사용자가 주소·인증키·검색 파라미터를 입력) -----
// 식품의약품안전처 식품영양성분DB정보 (공공데이터포털 15127578 · 이용허락범위 제한 없음 · JSON/XML)
//  GET …/FoodNtrCpntDbInfo03/getFoodNtrCpntDbInq03 ? serviceKey · pageNo · numOfRows · type=json · FOOD_NM_KR(식품명)
//  → body.items: FOOD_NM_KR 식품명 · DB_GRP_NM 데이터구분명 · MAKER_NM 업체명 · FOOD_CAT1_NM 식품대분류명
//    · SERVING_SIZE 영양성분함량기준량(예: 100g) · NUTRI_AMOUNT_SERVING 1회 섭취참고량
//    · AMT_NUM1 에너지(kcal) · AMT_NUM3 단백질(g) · AMT_NUM4 지방(g) · AMT_NUM6 탄수화물(g)  (공공데이터포털 명세의 응답 모델 기준)
const MFDS={url:'https://apis.data.go.kr/1471000/FoodNtrCpntDbInfo03/getFoodNtrCpntDbInq03',page:'https://www.data.go.kr/data/15127578/openapi.do'};
function apiReady(){const a=DB.app.api;return a.preset==='mfds'?Boolean(String(a.key||'').trim()):Boolean(a.endpoint&&a.key&&a.queryParam);}
// Encoding 키(%2B 등)를 넣어도 한 번 풀어서 씁니다. URLSearchParams가 다시 인코딩합니다.
function apiKeyValue(){let k=String(DB.app.api.key||'').trim();if(/%[0-9A-Fa-f]{2}/.test(k)){try{k=decodeURIComponent(k);}catch(e){}}return k;}
const xt=(el,tag)=>{const n=el.getElementsByTagName(tag)[0];return n?n.textContent.trim():'';};
function parseXML(txt){try{const d=new DOMParser().parseFromString(txt,'application/xml');return d.getElementsByTagName('parsererror').length?null:d;}catch(e){return null;}}
function apiErrText(m,c){return /NOT_REGISTERED/.test(m)?'등록되지 않은 인증키입니다. 공공데이터포털 마이페이지의 일반 인증키(Decoding)를 넣었는지 확인하세요. 발급·신청 직후라면 잠시 뒤 다시 시도하세요.':/KEY_IS_NULL/.test(m)?'인증키가 비어 있습니다.':/LIMITED|EXCEEDS/.test(m)?'하루 호출 한도를 넘었습니다(개발계정 10,000회).':/EXPIRED/.test(m)?'활용 기간이 끝났습니다. 공공데이터포털에서 연장하세요.':/ACCESS_DENIED|접근거부/.test(m)?'이 인증키로 이 API를 쓸 권한이 없습니다. 공공데이터포털에서 이 API를 활용신청했는지 확인하세요. 신청 직후라면 잠시 뒤 다시 해 보세요.':`API 오류: ${m}${c?` (${c})`:''}`;}
// resultCode 00 = 정상, 03 = 데이터 없음(오류 아님)
const okCode=rc=>!rc||/^0+$/.test(rc)||rc==='200'||rc==='301'||rc==='03';
function xmlError(doc){const h=doc.getElementsByTagName('cmmMsgHeader')[0];if(h)return apiErrText((xt(h,'errMsg')+' '+xt(h,'returnAuthMsg')).trim(),xt(h,'returnReasonCode'));
 const rc=xt(doc,'result_Code')||xt(doc,'resultCode'),rm=xt(doc,'result_Msg')||xt(doc,'resultMsg');return okCode(rc)?null:`${rm||'API 오류'} (코드 ${rc})`;}
function jsonError(d){const h=d?.OpenAPI_ServiceResponse?.cmmMsgHeader||d?.cmmMsgHeader;if(h)return apiErrText(String((h.errMsg||'')+' '+(h.returnAuthMsg||'')).trim(),String(h.returnReasonCode||''));const hd=d?.header||d?.response?.header,rc=String(hd?.resultCode??'');return okCode(rc)?null:`${hd.resultMsg||'API 오류'} (코드 ${rc})`;}
// JSON이든 XML이든 item 목록과 오류 메시지로 바꿉니다.
function parseRows(txt){let d=null;try{d=JSON.parse(txt);}catch(e){}
 if(d&&typeof d==='object'){const b=d.body||d.response?.body;let items=b?.items;if(items&&!Array.isArray(items))items=items.item??items;if(items&&!Array.isArray(items)&&typeof items==='object')items=[items];if(!Array.isArray(items))items=b?[]:(findItems(d)||[]);return{rows:items.filter(x=>x&&typeof x==='object'&&!Array.isArray(x)),err:jsonError(d)};}
 const doc=parseXML(txt);if(!doc)return{error:'JSON·XML 응답이 아닙니다.'};return{rows:[...doc.getElementsByTagName('item')].map(el=>Object.fromEntries([...el.children].map(c=>[c.tagName,c.textContent.trim()]))),err:xmlError(doc)};}
async function getText(url){const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),9000);try{const res=await fetch(url,{signal:ac.signal});return{status:res.status,ok:res.ok,txt:await res.text()};}catch(e){return{error:e.name==='AbortError'?'응답이 9초 안에 오지 않았습니다.':'응답을 받지 못했습니다. 인터넷 연결을 확인하세요(또는 API 서버가 브라우저 호출을 막음).'};}finally{clearTimeout(tm);}}
// '100g' · '200 mL' · '1회 30g' → 숫자. 단위 없는 숫자만 있는 값도 받습니다. 'kg' 등은 버립니다.
function amtOf(v){const t=String(v??'').replace(/,/g,'').trim();if(!t)return null;const m=t.match(/(\d+(?:\.\d+)?)\s*(?:g|ml|㎖)(?![a-z])/i)||(/^\d+(\.\d+)?$/.test(t)?[t,t]:null);const n=m?Number(m[1]):null;return n>0&&n<=5000?n:null;}
function mfdsItem(it){const v=k=>{const x=it[k];return x==null||String(x).trim()===''?null:numOf(x);},base=amtOf(it.SERVING_SIZE),txt=k=>String(it[k]??'').trim();
 return{name:txt('FOOD_NM_KR').slice(0,60),base_g:base||100,base_assumed:!base,unit:/ml|㎖/i.test(txt('SERVING_SIZE'))?'mL':'g',serve_g:amtOf(it.NUTRI_AMOUNT_SERVING),kcal:v('AMT_NUM1'),carb:v('AMT_NUM6'),protein:v('AMT_NUM3'),fat:v('AMT_NUM4'),src:'api',mfds:true,grp:txt('DB_GRP_NM').slice(0,20),maker:txt('MAKER_NM').slice(0,30),cat:txt('FOOD_CAT1_NM').slice(0,30)};}
async function mfdsSearch(q){const u=new URL(MFDS.url);u.searchParams.set('serviceKey',apiKeyValue());u.searchParams.set('pageNo','1');u.searchParams.set('numOfRows','30');u.searchParams.set('type','json');u.searchParams.set('FOOD_NM_KR',q);const r=await getText(u);if(r.error)return r;const p=parseRows(r.txt);if(p.error)return{error:`${p.error} (HTTP ${r.status})`};
 const items=p.rows.map(mfdsItem).filter(x=>x.name&&[x.kcal,x.carb,x.protein,x.fat].some(n=>n!=null));
 if(!items.length)return{error:p.err||`'${q}' 검색 결과가 없습니다. 더 짧게 또는 다른 이름으로 검색해 보세요(예: 현미밥 → 밥).`};
 // 이름이 같은 것 → 검색어로 시작하는 것 → 포함하는 것 순, 같은 순위면 짧은 이름 먼저(정렬은 안정적이라 나머지는 응답 순서)
 const rank=x=>x.name===q?0:x.name.startsWith(q)?1:x.name.includes(q)?2:3;items.sort((a,b)=>rank(a)-rank(b)||a.name.length-b.name.length);return{items:items.slice(0,20)};}
const FIELD_GUESS={name:/^(FOOD_NM_KR|FOOD_NM|FOOD_NAME|foodNm|food_name|DESC_KOR|식품명|음식명)$/i,base:/^(SERVING_SIZE|SERVING_WT|NUTR_CONT_STD|foodSize|기준량|영양성분함량기준량)$/i,kcal:/^(ENERC|ENERC_KCAL|AMT_NUM1|에너지\(kcal\)|에너지|energy|ENERGY_KCAL)$/i,carb:/^(CHOCDF|CHOCDF_G|AMT_NUM6|탄수화물\(g\)|탄수화물|carbohydrate)$/i,protein:/^(PROCNT|PROT|PROCNT_G|AMT_NUM3|단백질\(g\)|단백질|protein)$/i,fat:/^(FATCE|FAT|FAT_G|AMT_NUM4|지방\(g\)|지방|fat)$/i};
function findItems(o,depth=0){if(depth>6||!o||typeof o!=='object')return null;if(Array.isArray(o)){if(o.length&&o.every(x=>x&&typeof x==='object'&&!Array.isArray(x)))return o;for(const x of o){const r=findItems(x,depth+1);if(r)return r;}return null;}for(const k of ['items','item','row','data','list','body','response']){if(k in o){const v=o[k];if(v&&typeof v==='object'&&!Array.isArray(v)&&Object.values(v).every(x=>typeof x!=='object'||x===null)&&Object.keys(v).length>2)return[v];const r=findItems(v,depth+1);if(r)return r;}}for(const v of Object.values(o)){const r=findItems(v,depth+1);if(r)return r;}return null;}
function pickField(item,key){const want=DB.app.api.fields[key];if(want)return item[want];const k=Object.keys(item).find(x=>FIELD_GUESS[key].test(x));return k==null?undefined:item[k];}
function numOf(v){if(v==null)return null;const m=String(v).replace(/,/g,'').match(/-?\d+(\.\d+)?/);return m?Number(m[0]):null;}
function mapItem(it){const name=pickField(it,'name'),base=numOf(pickField(it,'base'));return{name:String(name??'').slice(0,60),base_g:base>0?base:100,base_assumed:!(base>0),kcal:numOf(pickField(it,'kcal')),carb:numOf(pickField(it,'carb')),protein:numOf(pickField(it,'protein')),fat:numOf(pickField(it,'fat')),src:'api'};}
async function apiSearch(q){const a=DB.app.api;if(a.preset==='mfds')return mfdsSearch(q);let url;try{url=new URL(a.endpoint);}catch(e){return{error:'API 주소가 올바르지 않습니다.'};}if(!/^https?:$/.test(url.protocol))return{error:'http(s) 주소만 쓸 수 있습니다.'};for(const [k,v] of new URLSearchParams(a.extra||''))url.searchParams.set(k,v);url.searchParams.set(a.keyParam||'serviceKey',a.key);url.searchParams.set(a.queryParam,q);
 const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),9000);try{const res=await fetch(url,{signal:ac.signal});const txt=await res.text();let d;try{d=JSON.parse(txt);}catch(e){const doc=parseXML(txt);if(!doc)return{error:res.ok?'JSON·XML 응답이 아닙니다.':`API 응답 오류 (HTTP ${res.status})`};const er=xmlError(doc);const rows=[...doc.getElementsByTagName('item'),...doc.getElementsByTagName('row')].map(el=>Object.fromEntries([...el.children].map(c=>[c.tagName,c.textContent.trim()])));if(!rows.length)return{error:er||`응답에서 식품 목록을 찾지 못했습니다 (HTTP ${res.status}).`};d={items:rows};}if(!res.ok&&!findItems(d))return{error:`API 응답 오류 (HTTP ${res.status})`};const items=findItems(d);if(!items)return{error:'응답에서 식품 목록을 찾지 못했습니다. 필드 이름을 직접 지정하세요.',raw:Object.keys(d)};const out=items.slice(0,10).map(mapItem).filter(x=>x.name);return out.length?{items:out}:{error:'식품명 필드를 찾지 못했습니다. 필드 이름을 직접 지정하세요.',raw:Object.keys(items[0]||{})};}
 catch(e){return{error:e.name==='AbortError'?'응답이 9초 안에 오지 않았습니다.':'브라우저가 응답을 받지 못했습니다(네트워크 또는 CORS 차단). 이 API는 서버(프록시)를 거쳐 호출해야 할 수 있습니다.'};}finally{clearTimeout(tm);}}
function apiResultsHTML(r){if(r.loading)return'<p class="a-small a-muted">검색 중…</p>';if(r.error)return `<p class="a-warn-text">${esc(r.error)}${r.raw?` <span class="a-small">(받은 키: ${esc(r.raw.slice(0,12).join(', '))})</span>`:''}</p>`;const n=(v,d)=>v==null?'—':fmt(v,d);
 return `<div class="a-suggest a-static">${r.items.map((m,i)=>`<button data-a="apiPick" data-i="${i}"><b>${esc(m.name)}</b>${m.mfds&&(m.grp||m.maker||m.cat)?`<span class="a-small a-muted">${esc([m.grp,m.maker,m.cat].filter(Boolean).join(' · '))}</span>`:''}<span class="a-small a-muted">${m.base_assumed?'기준량 미확인(100 g 가정)':fmt(m.base_g,0)+' '+(m.unit||'g')+'당'} ${n(m.kcal,0)} kcal · 탄 ${n(m.carb,1)} · 단 ${n(m.protein,1)} · 지 ${n(m.fat,1)}${m.serve_g?` · 1회 ${fmt(m.serve_g,0)} ${m.unit||'g'}`:''}</span></button>`).join('')}</div><p class="a-small a-muted">${r.items.some(m=>m.mfds)?'고르면 아래 칸에 채워집니다. 양은 1회 섭취참고량(없으면 기준량)으로 넣으니 먹은 양으로 고치세요. 자료: 식품의약품안전처 식품영양성분DB(공공데이터포털).':'값을 확인한 뒤 고르세요. 고르면 아래 칸에 채워지고 직접 고칠 수 있습니다.'}</p>`;}
SCREENS.api=()=>{const a=DB.app.api,mf=a.preset==='mfds',key=`<div class="a-field"><label for="apiKey">인증키 (이 브라우저에만 저장 · 내보내기에서 제외)</label><input id="apiKey" data-api="key" type="password" value="${esc(a.key)}" autocomplete="off" spellcheck="false" placeholder="일반 인증키 (Decoding)"></div>`;return{top:topBar('영양 API 연결',{back:true}),body:`<div class="a-seg" role="tablist"><button role="tab" aria-selected="${mf}" class="${mf?'on':''}" data-a="apiPreset" data-p="mfds">식약처 식품영양성분DB</button><button role="tab" aria-selected="${!mf}" class="${mf?'':'on'}" data-a="apiPreset" data-p="custom">직접 설정</button></div>
 <section class="a-card">${mf?`<p class="a-small">식품의약품안전처 <b>식품영양성분 데이터베이스</b>를 씁니다. 음식 · 가공식품 · 원재료 이름으로 검색하면(예: 김치찌개, 현미밥, 닭가슴살) 기준량(보통 100 g)당 에너지 · 탄수화물 · 단백질 · 지방을 받아옵니다.</p>
 <ol class="a-steps a-small"><li>공공데이터포털(data.go.kr)에 로그인합니다.</li><li><a href="${MFDS.page}" target="_blank" rel="noopener noreferrer">식품의약품안전처_식품영양성분DB정보</a>에서 <b>활용신청</b>을 누릅니다(개발계정 자동승인, 하루 10,000회).</li><li>마이페이지 → 데이터활용 → 인증키에서 <b>일반 인증키(Decoding)</b>를 복사해 아래에 붙여 넣습니다. Encoding 키를 넣어도 자동으로 풀어 씁니다. 공공데이터포털 인증키는 보통 계정에 하나라, 이미 받은 키가 있으면 이 API 활용신청만 추가하면 됩니다.</li></ol>${key}
 <p class="a-small a-muted">출처: 식품의약품안전처 「식품영양성분DB정보」, 공공데이터포털(data.go.kr) · 이용허락범위 제한 없음.</p><details class="a-details"><summary>요청 주소와 파라미터</summary><p class="a-small a-code">GET ${MFDS.url}<br>serviceKey · pageNo=1 · numOfRows=30 · type=json · FOOD_NM_KR=검색어<br>→ JSON: FOOD_NM_KR(식품명) · DB_GRP_NM · MAKER_NM · SERVING_SIZE(영양성분함량기준량) · NUTRI_AMOUNT_SERVING(1회 섭취참고량) · AMT_NUM1 에너지(kcal) · AMT_NUM3 단백질 · AMT_NUM4 지방 · AMT_NUM6 탄수화물(g)</p><p class="a-small a-muted">개발계정은 자동승인, 운영계정(트래픽 증가)은 공공데이터포털 심의승인입니다. 실제 키로 처음 몇 번은 값이 식품 포장이나 식품안전나라 검색 결과와 같은지 확인하세요.</p></details>`:`<p class="a-small">다른 식품 영양 API(JSON 또는 XML)를 쓰려면 요청 주소 · 인증키 · 식품명 검색 파라미터를 넣으세요.</p>
 <div class="a-field"><label for="apiEp">요청 주소 (End Point + 오퍼레이션)</label><input id="apiEp" data-api="endpoint" value="${esc(a.endpoint)}" placeholder="https://apis.data.go.kr/…/…" spellcheck="false"></div>
 <div class="a-field"><label for="apiKey">인증키 (이 브라우저에만 저장 · 내보내기에서 제외)</label><input id="apiKey" data-api="key" type="password" value="${esc(a.key)}" autocomplete="off" spellcheck="false"></div>
 <div class="a-two"><div class="a-field"><label for="apiKp">인증키 파라미터</label><input id="apiKp" data-api="keyParam" value="${esc(a.keyParam)}"></div><div class="a-field"><label for="apiQp">식품명 검색 파라미터</label><input id="apiQp" data-api="queryParam" value="${esc(a.queryParam)}" placeholder="명세의 식품명 파라미터"></div></div>
 <div class="a-field"><label for="apiEx">추가 파라미터</label><input id="apiEx" data-api="extra" value="${esc(a.extra)}" spellcheck="false"></div>
 <details class="a-details"><summary>응답 필드 이름 (비우면 자동 감지)</summary><p class="a-small a-muted">자동 감지는 식품명·에너지·탄수화물·단백질·지방의 한글 이름과 INFOODS 표준 태그(ENERC · CHOCDF · PROCNT · FATCE)만 찾습니다. 다르면 명세의 출력 필드 이름을 적으세요.</p><div class="a-two">${[['name','식품명'],['base','기준량'],['kcal','에너지 kcal'],['carb','탄수화물 g'],['protein','단백질 g'],['fat','지방 g']].map(([k,t])=>`<div class="a-field"><label>${t}</label><input data-apif="${k}" value="${esc(a.fields[k])}" spellcheck="false"></div>`).join('')}</div></details>
 `}
 <div class="a-two a-gap"><input id="apiTestQ" placeholder="테스트 검색어 (예: 김치찌개)"><button class="a-btn a-btn-teal" data-a="apiTest">테스트 검색</button></div><div id="apiTestOut"></div></section>
 <p class="a-small a-muted a-pad">브라우저에서 바로 호출합니다(공공데이터포털은 브라우저 호출을 허용). 인증키는 이 브라우저에만 저장되고 내보내기 파일에 들어가지 않습니다.</p>`};};
SCREENS.foods=()=>{const list=Object.entries(DB.foods).sort((a,b)=>a[1].name.localeCompare(b[1].name,'ko'));return{top:topBar('내 음식',{back:true}),body:`<section class="a-card a-list">${list.length?list.map(([k,f])=>`<div class="a-food"><div class="a-grow"><b>${esc(f.name)}</b> <span class="a-small a-muted">${fmt(f.base_g,0)} g당 ${fmt(f.kcal,0)} kcal · 탄 ${fmt(f.carb,1)} · 단 ${fmt(f.protein,1)} · 지 ${fmt(f.fat,1)} g${f.src==='api'?' · API':''}</span></div><button class="a-icon-btn" data-a="myFoodDel" data-k="${esc(k)}" aria-label="삭제">✕</button></div>`).join(''):'<p class="a-muted">운동 직후 기록에서 음식을 추가하면 여기에 저장되고, 다음부터 이름만 입력하면 영양소가 자동으로 채워집니다.</p>'}</section>`};};

// ----- 운동 상세 -----
SCREENS.detail=scr=>{const w=DB.workouts.find(x=>x.id===scr.id);if(!w){S.stack.pop();return TABS[S.tab]();}const an=w.analysis||analyze(w),lib=xlib(),st=wStats(w),now=muscleState(),ms=Object.entries(an.muscles).sort((a,b)=>b[1].dose-a[1].dose),T0=Date.parse(w.ended_at);
 const mus=ms.map(([m,mu])=>{const s=now[m],multi=mu.parts.length>1,ready=mu.recheck_hours,rel=T0+((ready??720)*36e5);return `<div class="a-load"><div class="a-load-top"><b>${esc(mName(m))}</b><span class="a-small">자극 ${fmt(mu.dose,2)}${multi?' · 여러 운동 누적':''}</span></div><p class="a-small">손상 등가면적 <b>${pct(100*mu.damage.damaged_area_fraction,1)}</b> <span class="a-muted">(범위 ${pct(100*mu.low_area,1)}–${pct(100*mu.high_area,1)})</span> · 24시간 기능 <b>${pct(mu.q24,0)}</b> · 48시간 ${pct(mu.q48,0)} · 재점검 ${ready==null?'30일 이후':ntime(ready)} (${new Date(rel).getMonth()+1}/${new Date(rel).getDate()})</p>${multi?`<p class="a-small a-muted">${mu.parts.map(p=>`${esc(lib[p.xid]?.name||p.xid)} ${pct(100*p.dose/mu.dose,0)}`).join(' · ')} — 자극을 더한 뒤 변환해 따로 계산할 때보다 손상 면적 +${fmt(100*(mu.damage.damaged_area_fraction-mu.separate_area),1)}%p</p>`:''}${s&&s.status!=='fresh'&&Date.now()-T0<30*864e5?`<p class="a-small"><span class="a-status ${ST[s.status].cls}"><i>${ST[s.status].i}</i>${ST[s.status].t}</span> 지금 ${pct(s.q,0)}${s.status==='good'?'':` · ${etaText(s.ready)}`}</p>`:''}</div>`;}).join('');
 const exs=arr(w.exercises).map(e=>{const X=lib[e.xid]||xdef(e.xid),a=an.exercises.find(x=>x.uid===e.uid);return `<div class="a-exsum"><b>${esc(X.name)}</b>${a?.base_mode?`<span class="a-small a-muted"> · 기준 운동량 ${a.base_mode==='history'?`기록 ${a.base_n}회`:a.base_mode==='cold_start'?`첫 사용 표준(${esc(a.level||'')})`:'없음'} · 자극 ${fmt(a.stim,2)}${a.cal_applied?` · 개인 a ${fmt(a.a,2)}`:''}</span>`:''}${a?.skipped==='work_error'?`<p class="a-warn-text">기계적 일을 계산하지 못했습니다${a.error?`: ${esc(a.error)}`:''}</p>`:''}<div class="a-small">${arr(e.sets).map((s,i)=>`<span class="a-setpill t-${s.type}">${setLabel(s,i,e.sets)} · ${fmt(s.kg,1)}×${s.reps}${s.rir!=null?` @${s.rir}`:''}</span>`).join('')}</div>${e.note?`<p class="a-small a-muted">${esc(e.note)}</p>`:''}</div>`;}).join('');
 const p=w.post,pf=arr(w.food).filter(f=>!f.ck),tot=foodTotals(pf);
 return{top:topBar(esc(w.title),{back:true,right:`<button class="a-icon-btn" data-a="detailMenu" data-id="${esc(w.id)}" aria-label="기록 메뉴">⋯</button>`}),body:`<p class="a-pad a-small a-muted">${dayText(w.started_at,true)}${w.demo?' · 예시':''}</p><div class="a-live-stats"><div><span>시간</span><b>${durText(st.dur)}</b></div><div><span>볼륨</span><b>${volText(st.vol)}</b></div><div><span>세트</span><b>${st.sets}</b></div></div>
 <section class="a-card"><div class="a-card-head"><h2>근육 손상 · 회복</h2><button class="a-link" data-a="explainLoad">계산 방법</button></div>${mus||'<p class="a-muted">계산할 세트가 없습니다.</p>'}<p class="a-small a-muted">글리코겐 회복: ${an.carbs.src==='food'?`운동 후 ${CARB_WIN_H}시간 이내 탄수화물 ${fmt(an.carbs.gkg,2)} g/kg → ${an.carbs.cls==='high'?'빠름':'보통'}`:`${CARB_WIN_H}시간 이내 음식 기록 없음 → 설정값`} · 운동 허가가 아닙니다.</p></section>
 <section class="a-card"><h2>운동</h2>${exs}</section>
 <section class="a-card"><div class="a-card-head"><h2>운동 직후 기록</h2><button class="a-btn a-btn-small" data-a="post" data-id="${esc(w.id)}">${p?'수정':'기록하기'}</button></div>${p?`<p class="a-small">RPE ${p.rpe??'—'} · 피로 ${p.fatigue??'—'}/10 · 컨디션 ${p.condition??'—'}/10 · 근육통 ${p.soreness??'—'}/10${p.note?` · ${esc(p.note)}`:''}</p>`:'<p class="a-small a-muted">아직 기록하지 않았습니다.</p>'}${pf.length?`<p class="a-small">음식 ${pf.map(f=>esc(f.name)).join(', ')} · ${fmt(tot.kcal,0)} kcal · 탄수 ${fmt(tot.carb,1)} g · 단백질 ${fmt(tot.protein,1)} g</p>`:''}</section>
 <section class="a-card"><div class="a-card-head"><h2>회복 체크</h2><button class="a-btn a-btn-small" data-a="check2" data-id="${esc(w.id)}">＋ 체크</button></div>${arr(w.checkins).length?arr(w.checkins).map(c=>{const cf=arr(w.food).filter(f=>f.ck===c.id),ct=foodTotals(cf);return `<p class="a-small">${fmt(c.hours,0)}시간 · 피로 ${c.fatigue}/10 · 근육통 ${c.soreness??'—'}/10 · 컨디션 ${c.condition??'—'}/10${cf.length?`<br><span class="a-muted">음식 ${cf.map(f=>esc(f.name)).join(', ')} · ${fmt(ct.kcal,0)} kcal · 탄수 ${fmt(ct.carb,1)} g · 단백질 ${fmt(ct.protein,1)} g</span>`:''}</p>`;}).join(''):'<p class="a-small a-muted">2 · 12 · 24 · 48 · 72시간에 느낌과 먹은 음식을 기록하면 리포트에서 체감 회복 흐름과 영양을 볼 수 있습니다.</p>'}</section>`};};
function ckChoices(w){const now=Date.now(),ws=pool().filter(x=>x.ended_at&&now-Date.parse(x.ended_at)<14*864e5).sort((a,b)=>Date.parse(b.ended_at)-Date.parse(a.ended_at)).slice(0,10);if(!ws.includes(w))ws.unshift(w);return ws;}
SCREENS.check=scr=>{const w=DB.workouts.find(x=>x.id===scr.id);if(!w){S.stack.pop();return TABS[S.tab]();}const c=S.check||(S.check={id:uid(),hours:elapsedH(w),fatigue:null,soreness:null,condition:null,food:[],foodOpen:null}),h=Number(c.hours);
 return{top:topBar('회복 체크',{back:true}),body:`<section class="a-card"><div class="a-field"><label for="ckW">기준 운동 · 운동 후 경과 시간을 이 운동이 끝난 때부터 셉니다</label><select id="ckW" data-ckw="1">${ckChoices(w).map(x=>`<option value="${esc(x.id)}" ${x.id===w.id?'selected':''}>${esc(x.title)} · ${relDay(x.ended_at)} ${hm(Date.parse(x.ended_at))} 끝 (${agoText(x.ended_at)} 전)</option>`).join('')}</select></div><div class="a-field"><label for="ckH">운동 후 경과 (시간) · 지금 기록이면 그대로 두세요</label><input id="ckH" data-ck="hours" type="number" inputmode="decimal" min="0" max="720" value="${esc(String(c.hours))}"></div><div class="a-chips" role="group" aria-label="경과 시간 빠른 선택">${[2,12,24,48,72].map(v=>`<button class="a-chip-btn ${h===v?'on':''}" data-a="ckHours" data-v="${v}">${v}시간</button>`).join('')}</div>${rating('fatigue','국소 피로 · 뻐근함','0 없음 · 10 최대',c.fatigue)}${rating('soreness','근육통','0 없음 · 10 최대',c.soreness)}${rating('condition','전신 컨디션','0 매우 나쁨 · 10 매우 좋음',c.condition)}</section>
 ${foodSection(c,w)}
 <button class="a-btn a-btn-teal a-block a-gap" data-a="checkSave" data-id="${esc(w.id)}">저장</button><p class="a-small a-muted a-pad">체감 기록은 손상·회복 계수를 바꾸지 않습니다(계수 보정은 실험실의 수행 테스트로만). 운동 후 ${CARB_WIN_H}시간 이내에 먹은 음식만 글리코겐 회복 계산에 들어갑니다.</p>`};};
SCREENS.history=()=>{const list=pool().slice().sort((a,b)=>Date.parse(b.started_at)-Date.parse(a.started_at)),groups={};for(const w of list){const d=new Date(w.started_at),k=`${d.getFullYear()}년 ${d.getMonth()+1}월`;(groups[k]=groups[k]||[]).push(w);}return{top:topBar('운동 기록',{back:true}),body:Object.entries(groups).map(([k,ws])=>`<h3 class="a-h3">${k} · ${ws.length}회</h3>${ws.map(feedCard).join('')}`).join('')||'<p class="a-pad a-muted">기록이 없습니다.</p>'};};

// ----- 루틴 편집 -----
SCREENS.routine=()=>{const r=S.routine,lib=xlib();return{top:topBar(r.isNew?'새 루틴':'루틴 수정',{back:true,right:'<button class="a-btn a-btn-teal a-btn-small" data-a="routineSave">저장</button>'}),body:`<section class="a-card"><div class="a-field"><label for="rtName">루틴 이름</label><input id="rtName" data-rf="name" value="${esc(r.name)}" maxlength="40" placeholder="예: 가슴·삼두 A"></div></section>
 ${r.exercises.map((e,ei)=>{const X=lib[e.xid]||xdef(e.xid);return `<section class="a-ex"><div class="a-ex-head"><b class="a-ex-name">${esc(X.name)}</b><button class="a-icon-btn" data-a="rtMove" data-i="${ei}" data-d="-1" aria-label="위로">↑</button><button class="a-icon-btn" data-a="rtMove" data-i="${ei}" data-d="1" aria-label="아래로">↓</button><button class="a-icon-btn" data-a="rtDel" data-i="${ei}" aria-label="운동 삭제">✕</button></div><div class="a-ex-tools"><label class="a-small">휴식 <select data-rf="rest" data-i="${ei}">${REST_OPTS.map(v=>`<option value="${v}" ${e.rest_s===v?'selected':''}>${v?durRest(v):'끔'}</option>`).join('')}</select></label>${X.loadNote?`<span class="a-small a-muted">${esc(X.loadNote)}</span>`:''}</div>
 <div class="a-sets"><div class="a-set a-set-r a-set-h"><span>세트</span><span>kg</span><span>회</span><span>목표 RIR</span><span></span></div>${e.sets.map((s,si)=>`<div class="a-set a-set-r"><span class="a-setno">${si+1}</span><input inputmode="decimal" data-rf="kg" data-i="${ei}" data-j="${si}" value="${s.kg??''}" aria-label="무게 kg"><input inputmode="numeric" data-rf="reps" data-i="${ei}" data-j="${si}" value="${s.reps??''}" aria-label="반복"><select data-rf="rir" data-i="${ei}" data-j="${si}" aria-label="목표 RIR"><option value="">–</option>${[0,1,2,3,4,5].map(v=>`<option value="${v}" ${s.rir===v?'selected':''}>${v}</option>`).join('')}</select><button class="a-icon-btn" data-a="rtSetDel" data-i="${ei}" data-j="${si}" aria-label="세트 삭제">−</button></div>`).join('')}</div><button class="a-btn a-btn-soft a-block" data-a="rtSetAdd" data-i="${ei}">＋ 세트 추가</button></section>`;}).join('')}
 <button class="a-btn a-btn-teal a-block a-gap" data-a="pick" data-mode="routine">＋ 운동 추가</button>${r.isNew?'':'<button class="a-btn a-btn-danger-ghost a-block" data-a="routineDelete">루틴 삭제</button>'}`};};
function editRoutine(r){S.routine=r?JSON.parse(JSON.stringify({...r,isNew:false})):{id:'r'+uid(),name:'',exercises:[],isNew:true};push('routine');}

// ----- 운동 목록 / 사용자 운동 -----
SCREENS.library=()=>{const lib=Object.values(xlib()).filter(X=>!X.archived);lib.sort((a,b)=>['model','generic','custom'].indexOf(a.kind)-['model','generic','custom'].indexOf(b.kind)||a.name.localeCompare(b.name,'ko'));return{top:topBar('운동 목록',{back:true,right:'<button class="a-btn a-btn-small" data-a="push" data-s="customEx">＋ 만들기</button>'}),body:`<section class="a-card a-list">${lib.map(X=>`<div class="a-pick"><span class="a-grow"><b>${esc(X.name)}</b><span class="a-small a-muted">${esc(X.equip)} · ${X.muscles.map(([m,L])=>`${esc(mName(m))} ${fmt(L,2)}`).join(' · ')}</span></span><span class="a-tag ${X.kind==='model'?'a-tag-teal':''}">${X.kind==='model'?'정밀':X.kind==='custom'?'내 운동':'근사'}</span>${X.kind==='custom'?`<button class="a-icon-btn" data-a="customDel" data-x="${esc(X.id)}" aria-label="삭제">✕</button>`:''}</div>`).join('')}</section><p class="a-small a-muted a-pad">숫자는 근육별 부하배분 L(주동근 1). 정밀 운동의 L은 V1.5 문헌 근거, 근사·내 운동의 L은 앱 가정입니다.</p>`};};
SCREENS.customEx=()=>{const c=S.custom||(S.custom={name:'',equip:'바벨',load:'external',bw:.65,primary:'pectoralis_major',secondary:[]});return{top:topBar('사용자 운동 만들기',{back:true}),body:`<section class="a-card"><div class="a-field"><label for="cxName">운동 이름</label><input id="cxName" data-cf="name" value="${esc(c.name)}" maxlength="40"></div><div class="a-two"><div class="a-field"><label for="cxEq">장비</label><select id="cxEq" data-cf="equip">${['바벨','덤벨','머신','케이블','맨몸','기타'].map(v=>`<option ${c.equip===v?'selected':''}>${v}</option>`).join('')}</select></div><div class="a-field"><label for="cxLoad">부하</label><select id="cxLoad" data-cf="load"><option value="external" ${c.load==='external'?'selected':''}>외부 중량</option><option value="bodyweight" ${c.load==='bodyweight'?'selected':''}>맨몸 + 추가 중량</option></select></div></div>${c.load==='bodyweight'?`<div class="a-field"><label for="cxBw">체중 중 움직이는 비율</label><input id="cxBw" data-cf="bw" type="number" min="0.1" max="1" step="0.05" value="${c.bw}"></div>`:''}
 <div class="a-field"><label for="cxP">주동근 (L = 1)</label><select id="cxP" data-cf="primary">${MUS.map(m=>`<option value="${m}" ${c.primary===m?'selected':''}>${esc(mName(m))}</option>`).join('')}</select></div><fieldset class="a-fieldset"><legend>협응근 (L = 0.5, 앱 가정)</legend>${MUS.filter(m=>m!==c.primary).map(m=>`<label class="a-check-line"><input type="checkbox" data-cf="sec" value="${m}" ${c.secondary.includes(m)?'checked':''}> ${esc(mName(m))}</label>`).join('')}</fieldset></section><button class="a-btn a-btn-teal a-block a-gap" data-a="customSave">저장</button><p class="a-small a-muted a-pad">사용자 운동은 (중량 + 체중 비율 × 체중) × 이동 거리로 일을 근사합니다. 손상 자극은 같은 운동의 평소 운동량 대비 비율이므로 이동 거리 가정은 상쇄되지만, 근육 배분과 민감도는 정밀 모델보다 불확실합니다.</p>`};};

// ===== 회복 탭 =====
TABS.recovery=()=>{const st=muscleState(),list=MUS.map(m=>({m,...st[m]})).sort((a,b)=>(a.status==='fresh')-(b.status==='fresh')||a.q-b.q),sel=S.recMuscle&&st[S.recMuscle]?S.recMuscle:list[0].m,x=st[sel],cnt=k=>list.filter(v=>v.status===k).length;
 return{top:topBar('회복'),body:`<div class="a-tiles"><div class="a-tile"><span>준비</span><b>${cnt('good')+cnt('fresh')}</b><small>/ ${MUS.length} 근육</small></div><div class="a-tile"><span>회복 중</span><b>${cnt('warn')}</b><small>기능 ≥ 90%</small></div><div class="a-tile"><span>회복 필요</span><b>${cnt('crit')}</b><small>기능 &lt; 90%</small></div></div>${recordCard()}
 <section class="a-card"><div class="a-card-head"><h2>${esc(mName(sel))} · 앞으로 7일</h2><span class="a-status ${ST[x.status].cls}"><i>${ST[x.status].i}</i>${ST[x.status].t}</span></div>${x.comps.length?lineChart(x.curve,labSettings().signal_body_percent??95,sel):'<p class="a-muted a-small">최근 30일 동안 이 근육에 부하가 없습니다.</p>'}${x.comps.length?`<p class="a-small">지금 기능 <b>${pct(x.q,1)}</b> · 24시간 뒤 ${pct(x.q24,1)} · ${x.status==='good'?'운동 가능 범위':`준비 예상 ${etaText(x.ready)}`}</p><p class="a-small a-muted">반영한 운동: ${x.comps.map(c=>`${esc(c.w.title)} (${relDay(c.w.started_at)}${c.mu.dose!=null?`, 자극 ${fmt(c.mu.dose,2)}`:''})`).join(' · ')}</p>`:''}</section>
 <section class="a-card"><h2>근육별 상태</h2>${list.map(v=>muscleRow(v)).join('')}</section>
 <section class="a-card a-flat"><p class="a-small a-muted">근육마다 최근 30일 운동의 기능 곡선을 곱해 겹칩니다(이전 운동에서 덜 회복된 상태 위에 새 손상이 더해짐). 준비 = 기능 ≥ ${labSettings().signal_body_percent}%가 24시간 유지 + 각 운동의 재점검 조건 통과. 체감 기록과 수행 테스트 판정은 <button class="a-link" data-a="lab" data-t="overview">실험실</button>에서 볼 수 있습니다. 운동 허가가 아닙니다.</p></section>`};};

// ===== 리포트 탭 =====
function periodOf(kind,off){const t=new Date();let a,b;if(kind==='week'){const d=new Date(t.getFullYear(),t.getMonth(),t.getDate()),dow=(d.getDay()+6)%7;a=new Date(d.getFullYear(),d.getMonth(),d.getDate()-dow+7*off);b=new Date(a.getFullYear(),a.getMonth(),a.getDate()+7);}else if(kind==='month'){a=new Date(t.getFullYear(),t.getMonth()+off,1);b=new Date(a.getFullYear(),a.getMonth()+1,1);}else{a=new Date(t.getFullYear()+off,0,1);b=new Date(a.getFullYear()+1,0,1);}return{a,b};}
function periodLabel(kind,{a,b}){const e=new Date(b-864e5);return kind==='week'?`${a.getMonth()+1}/${a.getDate()}(월) – ${e.getMonth()+1}/${e.getDate()}(일)`:kind==='month'?`${a.getFullYear()}년 ${a.getMonth()+1}월`:`${a.getFullYear()}년`;}
function buckets(kind,{a,b}){const out=[];if(kind==='year'){for(let m=0;m<12;m++){const s=new Date(a.getFullYear(),m,1),e=new Date(a.getFullYear(),m+1,1);out.push({s,e,label:`${m+1}월`,full:`${a.getFullYear()}년 ${m+1}월`});}}else{for(let d=new Date(a);d<b;d=new Date(d.getFullYear(),d.getMonth(),d.getDate()+1)){const e=new Date(d.getFullYear(),d.getMonth(),d.getDate()+1);out.push({s:d,e,label:kind==='week'?DOW[d.getDay()]:String(d.getDate()),full:`${d.getMonth()+1}/${d.getDate()} (${DOW[d.getDay()]})`});}}return out;}
function inRange(w,{a,b}){const t=Date.parse(w.started_at);return t>=a.getTime()&&t<b.getTime();}
function aggregate(ws){const lib=xlib(),o={n:ws.length,dur:0,vol:0,sets:0,rpe:[],fat:[],mus:{},ex:{},food:{n:0,kcal:0,carb:0,protein:0},checks:0,recheck:{}};for(const w of ws){const st=wStats(w);o.dur+=st.dur;o.vol+=st.vol;o.sets+=st.sets;if(w.post?.rpe!=null)o.rpe.push(w.post.rpe);if(w.post?.fatigue!=null)o.fat.push(w.post.fatigue);o.checks+=arr(w.checkins).length;if(arr(w.food).length){const t=foodTotals(w.food);o.food.n++;o.food.kcal+=t.kcal;o.food.carb+=t.carb;o.food.protein+=t.protein;}
 for(const e of arr(w.exercises)){const X=lib[e.xid]||xdef(e.xid),ss=workingSets(e);if(!ss.length)continue;const r=o.ex[e.xid]||(o.ex[e.xid]={xid:e.xid,name:X.name,sets:0,vol:0,best:null});r.sets+=ss.length;for(const s of ss){r.vol+=s.kg*s.reps;const v=e1(X,s);if(!r.best||v>r.best.e1)r.best={e1:v,s,date:w.started_at};}for(const [m,L] of X.muscles)o.mus[m]=(o.mus[m]||0)+L*ss.length;}
 for(const [m,mu] of Object.entries(w.analysis?.muscles||{}))if(mu.recheck_hours!=null)(o.recheck[m]=o.recheck[m]||[]).push(mu.recheck_hours);}return o;}
function bestBefore(xid,t,src){const lib=xlib(),X=lib[xid]||xdef(xid);let best=null;for(const w of src){if(Date.parse(w.started_at)>=t)continue;for(const e of arr(w.exercises))if(e.xid===xid)for(const s of workingSets(e)){const v=e1(X,s);if(best==null||v>best)best=v;}}return best;}
const avg=a=>a.length?sum(a)/a.length:null;
let deltaLabel='이전 대비';
function delta(cur,prev,unit=''){if(prev==null||cur==null)return'';if(prev===0)return cur>0?'<span class="a-delta">이전 기간 0</span>':'';const p=100*(cur-prev)/prev;return Math.abs(p)<.5?`<span class="a-delta">= 변화 없음 <small>${deltaLabel}</small></span>`:`<span class="a-delta">${p>0?'▲':'▼'} ${fmt(Math.abs(p),0)}% <small>${deltaLabel}</small></span>`;}
TABS.report=()=>{const R=S.report,src=pool(),P=periodOf(R.kind,R.off),PP=periodOf(R.kind,R.off-1),ws=src.filter(w=>inRange(w,P)),cut=R.off===0?Math.min(PP.b.getTime(),PP.a.getTime()+(Date.now()-P.a.getTime())):PP.b.getTime(),wp=src.filter(w=>inRange(w,PP)&&Date.parse(w.started_at)<cut),A=aggregate(ws),B=aggregate(wp),bk=buckets(R.kind,P);
 const metric={volume:['볼륨',w=>wStats(w).vol,v=>volText(v)],duration:['시간',w=>wStats(w).dur/60,v=>`${fmt(v,0)}분`],sets:['세트',w=>wStats(w).sets,v=>`${fmt(v,0)}세트`]}[R.metric];
 const vals=bk.map(x=>({label:x.label,full:x.full,v:sum(ws.filter(w=>{const t=Date.parse(w.started_at);return t>=x.s.getTime()&&t<x.e.getTime();}).map(metric[1]))}));
 const musL=Object.entries(A.mus).sort((a,b)=>b[1]-a[1]),exL=Object.values(A.ex).sort((a,b)=>b.sets-a.sets),prs=Object.values(A.ex).map(r=>({...r,prev:bestBefore(r.xid,P.a.getTime(),src)})).filter(r=>r.prev!=null&&r.best.e1>r.prev+.05).sort((a,b)=>(b.best.e1/b.prev)-(a.best.e1/a.prev));
 deltaLabel=`지난${R.kind==='week'?'주':R.kind==='month'?'달':'해'}${R.off===0?' 같은 시점':''}`;const days=new Set(ws.map(w=>new Date(w.started_at).toDateString())).size,recM=Object.entries(A.recheck).map(([m,a])=>[m,avg(a)]).sort((a,b)=>b[1]-a[1]);
 return{top:topBar('리포트'),body:`${usingDemo()?'<div class="a-banner">예시 운동 기록으로 만든 리포트입니다.</div>':''}<div class="a-seg" role="tablist">${[['week','주'],['month','월'],['year','연']].map(([k,t])=>`<button role="tab" aria-selected="${R.kind===k}" class="${R.kind===k?'on':''}" data-a="repKind" data-k="${k}">${t}</button>`).join('')}</div>
 <div class="a-period"><button class="a-icon-btn" data-a="repOff" data-d="-1" aria-label="이전 기간">‹</button><b>${periodLabel(R.kind,P)}</b><button class="a-icon-btn" data-a="repOff" data-d="1" aria-label="다음 기간" ${R.off>=0?'disabled':''}>›</button></div>
 <div class="a-tiles a-tiles-4"><div class="a-tile"><span>운동</span><b>${A.n}회</b>${delta(A.n,B.n)}<small>${days}일</small></div><div class="a-tile"><span>운동 시간</span><b>${durText(A.dur)}</b>${delta(A.dur,B.dur)}</div><div class="a-tile"><span>볼륨</span><b>${volText(A.vol)}</b>${delta(A.vol,B.vol)}</div><div class="a-tile"><span>세트</span><b>${A.sets}</b>${delta(A.sets,B.sets)}</div></div>
 <section class="a-card"><div class="a-card-head"><h2>${R.kind==='year'?'월별':'일별'} ${metric[0]}</h2><div class="a-seg a-seg-small">${[['volume','볼륨'],['duration','시간'],['sets','세트']].map(([k,t])=>`<button class="${R.metric===k?'on':''}" data-a="repMetric" data-k="${k}">${t}</button>`).join('')}</div></div>${A.n?colChart(vals,metric[2],`${periodLabel(R.kind,P)} ${metric[0]}`):'<p class="a-muted a-small">이 기간에 운동 기록이 없습니다.</p>'}${A.n?tableView(['기간',metric[0]],vals.map(v=>[v.full,metric[2](v.v)])):''}</section>
 ${R.kind==='month'?calendar(P,ws):''}
 <section class="a-card"><h2>근육별 부하 가중 세트</h2>${musL.length?hbars(musL.map(([m,v])=>({label:mName(m),v,tip:`${fmt(v,1)}세트`})),v=>fmt(v,1)):'<p class="a-muted a-small">기록 없음</p>'}<p class="a-small a-muted">세트 수 × 부하배분 L(주동근 1, 협응근 0.5–0.9). 여러 운동이 같은 근육을 쓰면 더해집니다.</p></section>
 <section class="a-card"><h2>회복 · 컨디션</h2><div class="a-kv"><span>평균 세션 RPE</span><b>${avg(A.rpe)==null?'—':fmt(avg(A.rpe),1)}</b><span>운동 직후 평균 피로</span><b>${avg(A.fat)==null?'—':fmt(avg(A.fat),1)+' / 10'}</b><span>운동 직후 기록률</span><b>${A.n?pct(100*ws.filter(w=>w.post).length/A.n,0):'—'}</b><span>회복 체크</span><b>${A.checks}회</b></div>${recM.length?`<p class="a-small">모델 재점검 시간이 길었던 근육: ${recM.slice(0,3).map(([m,h])=>`${esc(mName(m))} 평균 ${ntime(h)}`).join(' · ')}</p>`:''}</section>
 <section class="a-card"><h2>개인 기록</h2>${prs.length?prs.slice(0,6).map(r=>`<div class="a-pr"><b>${esc(r.name)}</b><span class="a-small">${fmt(r.best.s.kg,1)} kg × ${r.best.s.reps}${r.best.s.rir!=null?` @${r.best.s.rir}`:''} · 추정 1RM ${fmt(r.best.e1,1)} kg <span class="a-delta">▲ ${fmt(r.best.e1-r.prev,1)} kg</span></span></div>`).join(''):'<p class="a-muted a-small">이 기간에 이전 최고 추정 1RM을 넘은 운동이 없습니다.</p>'}</section>
 <section class="a-card"><h2>많이 한 운동</h2>${exL.length?exL.slice(0,6).map(r=>`<div class="a-pr"><b>${esc(r.name)}</b><span class="a-small">${r.sets}세트 · ${volText(r.vol)} · 최고 추정 1RM ${fmt(r.best.e1,1)} kg</span></div>`).join(''):'<p class="a-muted a-small">기록 없음</p>'}</section>
 <section class="a-card"><h2>영양 (운동 직후 기록)</h2>${A.food.n?`<div class="a-kv"><span>기록한 운동</span><b>${A.food.n} / ${A.n}회</b><span>평균 열량</span><b>${fmt(A.food.kcal/A.food.n,0)} kcal</b><span>평균 탄수화물</span><b>${fmt(A.food.carb/A.food.n,0)} g (${fmt(A.food.carb/A.food.n/(profile.mass||70),2)} g/kg)</b><span>평균 단백질</span><b>${fmt(A.food.protein/A.food.n,0)} g (${fmt(A.food.protein/A.food.n/(profile.mass||70),2)} g/kg)</b></div>`:'<p class="a-muted a-small">이 기간에 음식 기록이 없습니다.</p>'}</section>`};};
function calendar({a,b},ws){const first=(a.getDay()+6)%7,n=Math.round((b-a)/864e5),cnt={};for(const w of ws){const d=new Date(w.started_at).getDate();cnt[d]=(cnt[d]||0)+1;}let cells='';for(let i=0;i<first;i++)cells+='<span></span>';for(let d=1;d<=n;d++)cells+=`<span class="${cnt[d]?'on':''}" ${cnt[d]?`title="${d}일 운동 ${cnt[d]}회"`:''}>${d}</span>`;return `<section class="a-card"><h2>운동한 날</h2><div class="a-cal">${'월화수목금토일'.split('').map(x=>`<b>${x}</b>`).join('')}${cells}</div></section>`;}
// ---- 차트 (단일 계열: 막대 ≤ 24px, 끝 4px 둥글게, 가는 격자, 최댓값만 라벨, 마우스·키보드 툴팁, 표 보기) ----
function niceMax(v){if(!(v>0))return 1;const p=Math.pow(10,Math.floor(Math.log10(v))),n=v/p;return(n<=1?1:n<=2?2:n<=2.5?2.5:n<=5?5:10)*p;}
function tick(v){return v>=10000?`${fmt(v/1000,0)}K`:fmt(v,v<10?1:0);}
function colChart(vals,fv,aria){const Wd=340,H=176,pl=38,pr=8,pt=18,pb=22,pw=Wd-pl-pr,ph=H-pt-pb,top=niceMax(Math.max(...vals.map(v=>v.v))),slot=pw/vals.length,bw=Math.min(24,Math.max(3,slot*.62)),y=v=>pt+ph-(v/top)*ph;let g='';
 for(const t of [0,top/2,top])g+=`<line class="viz-grid" x1="${pl}" x2="${Wd-pr}" y1="${y(t)}" y2="${y(t)}"/><text class="viz-tick" x="${pl-6}" y="${y(t)+3}" text-anchor="end">${tick(t)}</text>`;
 const step=Math.ceil(vals.length/8),mi=vals.reduce((m,v,i)=>v.v>vals[m].v?i:m,0);
 vals.forEach((v,i)=>{const cx=pl+slot*i+slot/2,x=cx-bw/2,h=Math.max(0,(v.v/top)*ph),r=Math.min(4,h,bw/2),yt=pt+ph-h;const path=h>0?`M${x},${pt+ph}V${yt+r}Q${x},${yt} ${x+r},${yt}H${x+bw-r}Q${x+bw},${yt} ${x+bw},${yt+r}V${pt+ph}Z`:'';g+=`<g class="viz-bar" tabindex="0" data-tip="${esc(fv(v.v))}" data-tip2="${esc(v.full)}" aria-label="${esc(v.full)} ${esc(fv(v.v))}"><rect class="viz-hit" x="${pl+slot*i}" y="${pt}" width="${slot}" height="${ph}"/>${path?`<path d="${path}"/>`:''}</g>`;if(i%step===0||vals.length<=12)g+=`<text class="viz-tick" x="${cx}" y="${H-6}" text-anchor="middle">${esc(v.label)}</text>`;if(i===mi&&v.v>0)g+=`<text class="viz-val" x="${cx}" y="${yt-5}" text-anchor="middle">${esc(fv(v.v))}</text>`;});
 g+=`<line class="viz-base" x1="${pl}" x2="${Wd-pr}" y1="${pt+ph}" y2="${pt+ph}"/>`;return `<svg class="viz" viewBox="0 0 ${Wd} ${H}" role="img" aria-label="${esc(aria)}">${g}</svg>`;}
function hbars(rows,fv){const max=Math.max(...rows.map(r=>r.v),0)||1;return `<div class="a-hbars">${rows.map(r=>`<div class="a-hbar" tabindex="0" data-tip="${esc(r.tip||fv(r.v))}" data-tip2="${esc(r.label)}"><span class="a-hbar-l">${esc(r.label)}</span><span class="a-hbar-t"><i style="width:${Math.max(1.5,100*r.v/max)}%"></i></span><span class="a-hbar-v">${esc(fv(r.v))}</span></div>`).join('')}</div>`;}
function tableView(head,rows){return `<details class="a-details"><summary>표로 보기</summary><table class="a-table"><thead><tr>${head.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></details>`;}
const lineData={};
function lineChart(curve,bt,id){const Wd=340,H=170,pl=34,pr=50,pt=12,pb=22,pw=Wd-pl-pr,ph=H-pt-pb,mn=Math.min(bt-3,Math.floor(Math.min(...curve))-1),lo=Math.max(0,mn),x=h=>pl+h/168*pw,y=v=>pt+ph-(v-lo)/(100-lo)*ph;lineData[id]={curve,bt,lo};
 let g='';for(const t of [lo,Math.round((lo+100)/2),100])g+=`<line class="viz-grid" x1="${pl}" x2="${pl+pw}" y1="${y(t)}" y2="${y(t)}"/><text class="viz-tick" x="${pl-6}" y="${y(t)+3}" text-anchor="end">${t}%</text>`;
 for(let d=0;d<=7;d++)g+=`<text class="viz-tick" x="${x(d*24)}" y="${H-6}" text-anchor="middle">${d===0?'지금':`+${d}일`}</text>`;
 const pts=curve.map((v,h)=>`${x(h).toFixed(1)},${y(v).toFixed(1)}`).join(' ');g+=`<polygon class="viz-area" points="${x(0)},${y(lo)} ${pts} ${x(168)},${y(lo)}"/><line class="viz-ref" x1="${pl}" x2="${pl+pw}" y1="${y(bt)}" y2="${y(bt)}"/><text class="viz-ref-t" x="${pl+pw+4}" y="${y(bt)+3}">기준 ${bt}%</text><polyline class="viz-line" points="${pts}"/><circle class="viz-dot" cx="${x(0)}" cy="${y(curve[0])}" r="4"/>`;
 g+=`<g class="viz-cross" hidden><line class="viz-cross-l" y1="${pt}" y2="${pt+ph}"/><circle class="viz-dot" r="4"/></g><rect class="viz-hit" data-line="${esc(id)}" x="${pl}" y="${pt}" width="${pw}" height="${ph}" tabindex="0" aria-label="회복 곡선: 지금 ${pct(curve[0],1)}, 7일 뒤 ${pct(curve[168],1)}"/>`;
 return `<svg class="viz viz-scrub" viewBox="0 0 ${Wd} ${H}" role="img" aria-label="앞으로 7일 기능 지수">${g}</svg>${tableView(['시점','기능 지수'],[0,6,12,24,36,48,72,96,120,144,168].map(h=>[h?`+${h}시간`:'지금',pct(curve[h],1)]))}`;}
// 툴팁: 값이 먼저, 라벨이 뒤. 텍스트는 textContent로만 넣습니다.
const tip=document.createElement('div');tip.className='viz-tip';tip.hidden=true;tip.innerHTML='<b></b><span></span>';document.body.appendChild(tip);
function showTip(v,l,cx,cy){tip.firstChild.textContent=v;tip.lastChild.textContent=l;tip.hidden=false;const r=tip.getBoundingClientRect();tip.style.left=Math.min(window.innerWidth-r.width-8,Math.max(8,cx-r.width/2))+'px';tip.style.top=Math.max(8,cy-r.height-12)+'px';}
function hideTip(){tip.hidden=true;for(const c of document.querySelectorAll('.viz-cross'))c.setAttribute('hidden','');}
root.addEventListener('pointerover',e=>{const t=e.target.closest('[data-tip]');if(t){const r=t.getBoundingClientRect();showTip(t.dataset.tip,t.dataset.tip2||'',r.left+r.width/2,r.top);}});
root.addEventListener('pointerout',e=>{if(e.pointerType==='touch')return;const t=e.target.closest('[data-tip],[data-line]');if(t&&!t.contains(e.relatedTarget))hideTip();});
// 터치: 누르는 순간 보조선을 보이고, 손을 떼도 다른 곳을 누르거나 화면을 움직일 때까지 둡니다.
root.addEventListener('pointerdown',e=>{const el=e.target.closest('[data-line]');if(el){lineHover(el,e.clientX);return;}if(!e.target.closest('[data-tip]')&&!tip.hidden)hideTip();});
root.addEventListener('contextmenu',e=>{if(e.target.closest('.viz,.a-hbars'))e.preventDefault();});
window.addEventListener('scroll',()=>{if(!tip.hidden)hideTip();},{passive:true});
root.addEventListener('focusin',e=>{const t=e.target.closest('[data-tip]');if(t){const r=t.getBoundingClientRect();showTip(t.dataset.tip,t.dataset.tip2||'',r.left+r.width/2,r.top);}});
root.addEventListener('focusout',e=>{if(e.target.closest('[data-tip],[data-line]'))hideTip();});
function lineHover(el,clientX){const d=lineData[el.dataset.line];if(!d)return;const svg=el.ownerSVGElement,pt=svg.createSVGPoint();pt.x=clientX;pt.y=0;const p=pt.matrixTransform(svg.getScreenCTM().inverse()),x0=Number(el.getAttribute('x')),w=Number(el.getAttribute('width')),h=Math.round(clamp((p.x-x0)/w,0,1)*168),v=d.curve[h],H=Number(el.getAttribute('height')),y0=Number(el.getAttribute('y')),yy=y0+H-(v-d.lo)/(100-d.lo)*H,xx=x0+h/168*w,g=svg.querySelector('.viz-cross');g.removeAttribute('hidden');g.querySelector('line').setAttribute('x1',xx);g.querySelector('line').setAttribute('x2',xx);g.querySelector('circle').setAttribute('cx',xx);g.querySelector('circle').setAttribute('cy',yy);const r=svg.getBoundingClientRect(),sc=r.width/svg.viewBox.baseVal.width,t=new Date(Date.now()+h*36e5);showTip(pct(v,1),`${h?`+${h}시간 · `:'지금 · '}${t.getMonth()+1}/${t.getDate()} ${t.getHours()}시`,r.left+xx*sc,r.top+yy*sc);}
root.addEventListener('pointermove',e=>{const el=e.target.closest('[data-line]');if(el)lineHover(el,e.clientX);});
root.addEventListener('keydown',e=>{const el=e.target.closest('[data-line]');if(!el||!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();el._h=clamp((el._h??0)+(e.key==='ArrowRight'?6:-6),0,168);const svg=el.ownerSVGElement,r=svg.getBoundingClientRect(),sc=r.width/svg.viewBox.baseVal.width,x0=Number(el.getAttribute('x')),w=Number(el.getAttribute('width'));lineHover(el,r.left+(x0+el._h/168*w)*sc);});

// ===== 나 =====
TABS.me=()=>{const u=activeUser(),nW=DB.workouts.filter(w=>!w.demo).length,nD=DB.workouts.filter(w=>w.demo).length;return{top:topBar('나'),body:`<h3 class="a-h3">개인 프로필</h3><section class="a-card a-list"><button class="a-row-btn" data-a="lab" data-t="profile">신체 프로필 (팔·다리 길이, 체중, 제지방량)<span>→</span></button><div class="a-row-btn"><label for="meLevel">기본 익숙함 (근사·사용자 운동)</label><select id="meLevel" data-me="level">${NOV.map(([v,t])=>`<option value="${v}" ${DB.app.level===v?'selected':''}>${t}</option>`).join('')}</select></div><div class="a-row-btn"><label for="meRest">기본 휴식 시간</label><select id="meRest" data-me="rest">${REST_OPTS.map(v=>`<option value="${v}" ${DB.app.rest===v?'selected':''}>${v?durRest(v):'끔'}</option>`).join('')}</select></div><div class="a-row-btn"><label for="meAwake">운동 중 화면 켜두기</label><select id="meAwake" data-me="keepAwake"><option value="1" ${DB.app.keepAwake!==0?'selected':''}>켬</option><option value="0" ${DB.app.keepAwake===0?'selected':''}>끔</option></select></div></section>
 ${remindCard()}
 <h3 class="a-h3">영양 · 운동</h3><section class="a-card a-list"><button class="a-row-btn" data-a="push" data-s="foods">내 음식<span>${Object.keys(DB.foods).length}개 →</span></button><button class="a-row-btn" data-a="push" data-s="api">영양 API 연결<span>${apiReady()?'연결됨':'설정 전'} →</span></button><button class="a-row-btn" data-a="push" data-s="library">운동 목록 · 사용자 운동<span>→</span></button></section>
 <h3 class="a-h3">실험실 · 계산</h3><section class="a-card a-list"><button class="a-row-btn" data-a="lab" data-t="overview">실험실 (단일 운동 상세 계산 · 수행 테스트 보정)<span>→</span></button><button class="a-row-btn" data-a="lab" data-t="logic">계산 플로우<span>→</span></button><button class="a-row-btn" data-a="lab" data-t="research">연구 근거<span>→</span></button><button class="a-row-btn" data-a="settings">계산 설정 (회복 계수 · 신호 기준 · 개인 보정)<span>→</span></button></section>
 <section class="a-card a-list"><button class="a-row-btn" data-a="recalcAll">모든 운동 다시 계산<span>프로필·설정 변경 후</span></button>${nD?'<button class="a-row-btn" data-a="clearDemo">예시 기록 지우기<span>→</span></button>':'<button class="a-row-btn" data-a="makeDemo">예시 운동 기록 만들기 (8주)<span>→</span></button>'}</section>
 <h3 class="a-h3">앱 · 업데이트</h3><section class="a-card"><h2>앱 설치 · 이 기기</h2><p class="a-small">${STANDALONE?'✓ 설치된 앱으로 실행 중입니다.':installEvt?'이 휴대폰에 앱으로 설치할 수 있습니다.':'크롬 오른쪽 위 ⋮ 메뉴 → <b>앱 설치</b>(또는 홈 화면에 추가)로 설치할 수 있습니다.'}</p>${!STANDALONE&&installEvt?'<button class="a-btn a-btn-teal a-block" data-a="install">앱 설치</button>':''}<div class="a-verline"><span class="a-small">현재 버전 <b>${APP_VER}</b>${upd?` · 새 버전${upd.ver?' '+esc(upd.ver):''} 받음`:''}</span><button class="a-btn a-btn-small ${upd?'a-btn-teal':'a-btn-soft'}" data-a="${upd?'appUpdate':'updCheck'}">${upd?'업데이트':'업데이트 확인'}</button></div><p class="a-small a-muted">저장소 보호: <span id="persistState">${persistText()}</span></p><p class="a-small a-muted">설치해도 데이터는 같은 브라우저 저장소를 씁니다. 크롬의 사이트 데이터를 지우거나 앱을 지우면 기록도 지워지니 내보내기로 백업하세요.</p></section>
 <h3 class="a-h3">사용자 · 데이터</h3><section class="a-card"><div class="a-card-head"><h2>${esc(u.name)}</h2><button class="a-btn a-btn-small" data-a="lab" data-t="mydata">사용자 · 데이터</button></div><p class="a-small a-muted">운동 기록 ${nW}개${nD?` · 예시 ${nD}개`:''} · 루틴 ${DB.routines.length}개 · 내 음식 ${Object.keys(DB.foods).length}개 · 체중 ${fmt(profile.mass,1)} kg</p><p class="a-small a-muted">저장 위치: ${STORAGE_OK?`이 기기의 이 브라우저 (${/^(file|content):$/.test(location.protocol)?'파일로 연 페이지':esc(location.host)})`:'<b>저장 불가</b>'} · 서버로 보내지 않습니다. 브라우저 데이터를 지우면 함께 지워지니 가끔 내보내기로 백업하세요.</p></section>
 <p class="a-small a-muted a-pad">RecoverLab ${APP_VER} · 사람의 운동 생리학을 단순화한 검증 전 프로토타입입니다. 손상·회복 수치는 추정치이며 의학적 판단이나 운동 허가가 아닙니다.</p>`};};

// ===== 예시 데이터 =====
function makeDemo(){let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646;};const plans=[{name:'밀기 A (예시)',ex:[['bench_press',60,8,4],['g_incline_db_press',20,10,3],['overhead_press',35,8,3],['g_pushdown',25,12,3]]},{name:'당기기 A (예시)',ex:[['lat_pulldown',50,10,4],['g_barbell_row',50,8,3],['biceps_curl',12,10,3]]},{name:'하체 A (예시)',ex:[['squat',70,8,4],['g_rdl',60,8,3],['leg_curl',35,12,3],['g_leg_press',120,10,3]]}];
 for(const p of plans)DB.routines.push({id:'r'+uid(),name:p.name,demo:true,exercises:p.ex.map(([x,k,r,n])=>({xid:x,rest_s:x.startsWith('g_')?90:150,sets:Array.from({length:n},()=>({type:'N',kg:k,reps:r,rir:2}))}))});
 const today=new Date();today.setHours(0,0,0,0);let i=0;for(let day=56;day>=1;day--){const d=new Date(today.getTime()-day*864e5),dow=d.getDay();if(![1,3,5].includes(dow))continue;const plan=plans[i%3],wk=Math.floor((56-day)/7),start=new Date(d.getTime()+(18+rnd())*36e5);i++;
  const w={id:'w'+uid(),title:plan.name,routine_id:null,started_at:start.toISOString(),ended_at:null,duration_s:0,demo:true,note:'',post:null,food:[],checkins:[],exercises:plan.ex.map(([x,k,r,n])=>({uid:uid(),xid:x,note:'',rest_s:x.startsWith('g_')?90:150,nov:null,sets:[...(x.startsWith('g_')?[]:[{id:uid(),type:'W',kg:Math.round(k*.5),reps:10,rir:6,done:true,t:null}]),...Array.from({length:n},(_,j)=>({id:uid(),type:'N',kg:Math.round((k*(1+.025*wk))*2)/2,reps:Math.max(5,r-(j>=2?1:0)-(rnd()<.2?1:0)),rir:Math.max(0,Math.min(4,Math.round(2-j*.4+rnd()*1.2-.4))),done:true,t:null}))]}))};
  const nSets=sum(w.exercises.map(e=>e.sets.length));w.duration_s=Math.round((nSets*2.6+6+rnd()*8)*60);w.ended_at=new Date(start.getTime()+w.duration_s*1000).toISOString();
  if(rnd()<.85)w.post={rpe:Math.round(5+rnd()*3),fatigue:Math.round(3+rnd()*4),condition:Math.round(6+rnd()*3),soreness:Math.round(rnd()*2),note:'',recorded_at:w.ended_at};
  if(rnd()<.6)w.food=[{id:uid(),name:'예시 식사 A',g:350,kcal:Math.round(520+rnd()*200),carb:Math.round(55+rnd()*45),protein:Math.round(30+rnd()*15),fat:Math.round(12+rnd()*8),src:'manual'}];
  if(rnd()<.5)w.checkins=[{id:uid(),hours:24,fatigue:Math.round(2+rnd()*3),soreness:Math.round(2+rnd()*3),condition:Math.round(6+rnd()*3),recorded_at:new Date(start.getTime()+24*36e5).toISOString()}];
  DB.workouts.push(w);}
 save('routines');ensureAnalyses();save('workouts');toast('예시 운동 기록을 만들었습니다(8주 · 주 3회).');render();}
function clearDemo(){if(!confirm('예시 운동 기록과 예시 루틴을 모두 지울까요?'))return;DB.workouts=DB.workouts.filter(w=>!w.demo);DB.routines=DB.routines.filter(r=>!r.demo);save('workouts');save('routines');toast('예시 기록을 지웠습니다.');render();}

// ===== 시트(하단 메뉴) =====
function sheet(title,items){$('sheetCard').innerHTML=`<h3>${title}</h3>${items.map(([label,act,attrs='',cls=''])=>`<button class="a-sheet-item ${cls}" data-a="${act}" ${attrs}>${label}</button>`).join('')}<button class="a-sheet-item a-muted" data-a="sheetClose">닫기</button>`;$('sheet').hidden=false;syncNav();}
function closeSheet(){$('sheet').hidden=true;syncNav();}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#resultRecord,#openCheck');if(!b||!document.body.classList.contains('lab-mode'))return;let has=false;try{has=typeof activeSession==='function'&&Boolean(activeSession());}catch(err){}if(has)return;e.preventDefault();e.stopImmediatePropagation();openCheckFor();},true);
function findEx(uidv){return cur()?.exercises.find(e=>e.uid===uidv);}
function findSet(u,sid){return findEx(u)?.sets.find(s=>s.id===sid);}

// ===== 이벤트 =====
const ACT={
 tab:d=>goTab(d.t),back:()=>{if(S.stack.at(-1)?.name==='live'&&S.stack.at(-1).edit)S.edit=null;pop();},push:d=>{if(d.s==='customEx')S.custom=null;push(d.s);},
 lab:d=>openLab(d.t),settings:()=>$('settingsOpen').click(),
 startEmpty:()=>startWorkout(null),startRoutine:d=>startWorkout(DB.routines.find(r=>r.id===d.id)),openLive:()=>push('live'),minimize:()=>{S.stack=S.stack.filter(s=>s.name!=='live');render();},
 discard:()=>{if(!confirm('이 운동 기록을 취소할까요? 입력한 세트가 모두 지워집니다.'))return;DB.active=null;localStorage.removeItem(K.active);S.stack=[];render();toast('운동을 취소했습니다.');},
 addSet:d=>{const e=findEx(d.uid),last=e.sets.filter(s=>s.type!=='W').at(-1)||e.sets.at(-1);e.sets.push({id:uid(),type:'N',kg:last?.kg??null,reps:last?.reps??null,rir:last?.rir??null,done:false,t:null});persistSoon();render();},
 check:d=>{const e=findEx(d.uid),s=findSet(d.uid,d.sid);if(!s)return;if(s.done){s.done=false;s.t=null;}else{const prev=prevSets(e.xid,cur().id)[e.sets.indexOf(s)];if(s.kg==null&&prev)s.kg=prev.kg;if(s.reps==null&&prev)s.reps=prev.reps;if(s.rir==null&&prev?.rir!=null)s.rir=prev.rir;if(!(s.reps>0)){toast('반복 횟수를 입력하세요.');return;}if(s.kg==null){if(xdef(e.xid).load==='bodyweight')s.kg=0;else{toast('무게(kg)를 입력하세요.');return;}}s.done=true;s.t=nowISO();if(e.rest_s&&cur()===DB.active)DB.active.rest={until:Date.now()+e.rest_s*1000,total:e.rest_s};}persistSoon();render();},
 usePrev:d=>{const e=findEx(d.uid),s=findSet(d.uid,d.sid),p=prevSets(e.xid,cur().id)[e.sets.indexOf(s)];if(p){s.kg=p.kg;s.reps=p.reps;s.rir=p.rir;persistSoon();render();}},
 setMenu:d=>sheet('세트',[...Object.entries(SET_TYPES).map(([k,t])=>[`${k==='N'?'1':k} · ${t} 세트`,'setType',`data-uid="${esc(d.uid)}" data-sid="${esc(d.sid)}" data-k="${k}"`]),['세트 삭제','setDel',`data-uid="${esc(d.uid)}" data-sid="${esc(d.sid)}"`,'a-danger']]),
 setType:d=>{const s=findSet(d.uid,d.sid);if(s)s.type=d.k;closeSheet();persistSoon();render();},
 setDel:d=>{const e=findEx(d.uid);e.sets=e.sets.filter(s=>s.id!==d.sid);closeSheet();persistSoon();render();},
 exMenu:d=>{const w=cur(),i=w.exercises.findIndex(e=>e.uid===d.uid);sheet(esc(xdef(w.exercises[i].xid).name),[['↑ 위로 이동','exMove',`data-uid="${esc(d.uid)}" data-d="-1"`],['↓ 아래로 이동','exMove',`data-uid="${esc(d.uid)}" data-d="1"`],['운동 교체','exReplace',`data-uid="${esc(d.uid)}"`],['운동 삭제','exDel',`data-uid="${esc(d.uid)}"`,'a-danger']]);},
 exMove:d=>{const w=cur(),i=w.exercises.findIndex(e=>e.uid===d.uid),j=i+Number(d.d);if(j>=0&&j<w.exercises.length){[w.exercises[i],w.exercises[j]]=[w.exercises[j],w.exercises[i]];persistSoon();}closeSheet();render();},
 exReplace:d=>{closeSheet();openPicker('replace',d.uid);},
 exDel:d=>{const w=cur();w.exercises=w.exercises.filter(e=>e.uid!==d.uid);closeSheet();persistSoon();render();},
 restMenu:d=>sheet('휴식 타이머',REST_OPTS.map(v=>[v?durRest(v):'끔','restSet',`data-uid="${esc(d.uid)}" data-v="${v}"`])),
 restSet:d=>{findEx(d.uid).rest_s=Number(d.v);closeSheet();persistSoon();render();},
 novMenu:d=>sheet('이 운동의 익숙함',NOV.map(([v,t])=>[t,'novSet',`data-uid="${esc(d.uid)}" data-v="${v}"`])),
 novSet:d=>{findEx(d.uid).nov=Number(d.v);closeSheet();persistSoon();render();},
 rest:d=>{const r=DB.active?.rest;if(!r)return;if(d.d==='skip')DB.active.rest=null;else{r.until+=Number(d.d)*1000;r.total=Math.max(r.total,(r.until-Date.now())/1000);}persistActive();renderRest();},
 pick:d=>openPicker(d.mode),pickGroup:d=>{S.picker.group=d.g;render();},
 pickToggle:d=>{const P=S.picker;if(P.mode==='replace'){pickerApply([d.x]);return;}const i=P.sel.indexOf(d.x);if(i>=0)P.sel.splice(i,1);else P.sel.push(d.x);$('pickList').innerHTML=pickList();const b=root.querySelector('[data-a="pickDone"]');if(b){b.disabled=!P.sel.length;b.textContent=`추가${P.sel.length?` (${P.sel.length})`:''}`;}},
 pickDone:()=>pickerApply(S.picker.sel),
 finish:()=>{const scr=S.stack.at(-1);push('finish',{edit:scr?.edit});},saveWorkout:()=>saveWorkout(),
 explainLoad:()=>sheet('근육 손상 계산 방법',[[`<span class="a-small a-left">① 세트마다 기계적 일 Wᵢ를 계산합니다(정밀 운동: 관절 각도·체절 질량, 근사 운동: (중량 + 체중 비율) × 이동 거리).<br>② 운동 자극 S = Σ (Wᵢ ÷ 평소 운동량) × 익숙함 × (1 + 0.1·(3 − RIRᵢ)). RIR이 낮은(실패에 가까운) 세트일수록 자극이 큽니다. 웜업 세트는 제외합니다.<br>③ 근육 자극 = Σ 운동별 S × 근육 민감도 × 부하배분 L × 개인 손상 배율 a. 같은 근육을 쓰는 운동은 여기서 더해집니다.<br>④ 손상 = 0.06 × 자극^1.35 이므로, 자극을 더한 뒤 변환하면 따로 계산할 때보다 손상이 커집니다(누적 부하).<br>⑤ 회복은 V1.7 모델(경·중·중증 손상 T95, 칼슘, PCr, 글리코겐)을 그대로 쓰고, 최근 30일 운동의 곡선을 곱해 겹칩니다.</span>`,'sheetClose']]),
 // 운동 직후
 post:d=>openPost(d.id),rate:d=>{const tgt=S.stack.at(-1).name==='check'?S.check:S.post;tgt[d.k]=tgt[d.k]===Number(d.v)?null:Number(d.v);render();},
 foodPick:d=>{const f=DB.foods[d.k];if(!f)return;S.food.base={...f,key:d.k,src:'mine'};S.food.name=f.name;S.food.g=S.food.g||String(f.base_g);applyBase();render();},
 foodAdd:()=>{const R=rec();if(!R)return;const r=readFoodForm();if(r.error){toast(r.error);return;}const it=r.item;if(S.food.saveMine){const key=normName(it.name),g=it.g||100,f=g/100;if(it.g){DB.foods[key]={name:it.name,base_g:100,kcal:round(it.kcal/f,2),carb:round(it.carb/f,2),protein:round(it.protein/f,2),fat:round(it.fat/f,2),src:it.src==='api'?'api':'manual',used:nowISO()};}else{DB.foods[key]={name:it.name,base_g:g,kcal:it.kcal,carb:it.carb,protein:it.protein,fat:it.fat,src:it.src,used:nowISO()};}save('foods');}if(S.food.base&&!S.food.saveMine&&DB.foods[S.food.base.key]){DB.foods[S.food.base.key].used=nowISO();save('foods');}R.food.push(it);R.foodOpen=true;resetFoodForm();render();},
 foodDel:d=>{const R=rec();if(!R)return;R.food.splice(Number(d.i),1);render();},
 foodApi:async()=>{if(!apiReady()){push('api');return;}const q=S.food.name.trim();if(!q){toast('음식 이름을 입력하세요.');return;}S.food.api={loading:true};render();const r=await apiSearch(q);S.food.api=r;render();},
 apiPick:d=>{const m=S.food.api?.items?.[Number(d.i)];if(!m)return;S.food.base={...m,key:normName(m.name)};S.food.name=m.name;S.food.g=String(m.serve_g||m.base_g);applyBase();S.food.api=null;render();},
 apiPreset:d=>{DB.app.api.preset=d.p==='custom'?'custom':'mfds';save('app');render();},
 postSave:()=>{const P=S.post,w=DB.workouts.find(x=>x.id===P.id);if(!w)return;if(pendingFood())return;w.post={rpe:P.rpe,fatigue:P.fatigue,condition:P.condition,soreness:P.soreness,note:P.note.trim().slice(0,300),recorded_at:w.post?.recorded_at||nowISO()};w.food=[...P.food.map(f=>({...f,h:0,ck:undefined})),...arr(w.food).filter(f=>f.ck)];w.updated=nowISO();analyze(w);save('workouts');S.post=null;resetFoodForm();S.stack=[];push('detail',{id:w.id});toast('운동 직후 기록을 저장했습니다.');},
 postSkip:()=>{const id=S.post.id;S.post=null;S.stack=[];push('detail',{id});},
 check2:d=>{S.check=null;resetFoodForm();push('check',{id:d.id});},
 ckHours:d=>{S.check.hours=Number(d.v);render();},
 fatigueRec:d=>openCheckFor(d.id),
 remindSkip:d=>{DB.app.remindSkip=[...arr(DB.app.remindSkip),d.k].slice(-200);save('app');render();},
 remindMark:d=>{const R=DB.app.remind,h=Number(d.h);R.marks=R.marks.includes(h)?R.marks.filter(v=>v!==h):[...R.marks,h].sort((a,b)=>a-b);save('app');render();},
 notiOn:async()=>{if(notiPerm()==='unsupported'){toast('이 브라우저는 알림을 지원하지 않습니다.');return;}const p=await Notification.requestPermission();toast(p==='granted'?'알림을 허용했습니다.':'알림이 허용되지 않았습니다. 크롬 설정 → 사이트 설정 → 알림에서 바꿀 수 있습니다.');regPeriodic();render();},
 notiTest:async()=>{const ok=await showRemind({key:'rl-test',wid:'',h:2,title:'시험 알림'});toast(ok?'시험 알림을 보냈습니다. 알림을 누르면 피로 기록이 열립니다.':'알림을 보내지 못했습니다.');},
 checkSave:d=>{const w=DB.workouts.find(x=>x.id===d.id),c=S.check;if(!w||!c)return;const h=Number(c.hours);if(String(c.hours).trim()===''||!(h>=0&&h<=720)){toast('경과 시간은 0–720시간입니다.');return;}if(c.fatigue==null){toast('국소 피로를 선택하세요.');return;}if(pendingFood())return;w.checkins=arr(w.checkins);w.checkins.push({id:c.id,hours:h,fatigue:c.fatigue,soreness:c.soreness,condition:c.condition,recorded_at:nowISO()});w.checkins.sort((a,b)=>a.hours-b.hours);const nf=c.food.length;if(nf)w.food=[...arr(w.food),...c.food.map(f=>({...f,h,ck:c.id}))];w.updated=nowISO();if(nf)analyze(w);save('workouts');S.check=null;resetFoodForm();pop();toast(nf?`회복 체크와 음식 ${nf}개를 저장했습니다.`:'회복 체크를 저장했습니다.');},
 detail:d=>push('detail',{id:d.id}),
 detailMenu:d=>sheet('운동 기록',[['기록 수정 (세트 · 운동)','wEdit',`data-id="${esc(d.id)}"`],['운동 직후 기록 · 음식','post',`data-id="${esc(d.id)}"`],['루틴으로 저장','wToRoutine',`data-id="${esc(d.id)}"`],['기록 삭제','wDel',`data-id="${esc(d.id)}"`,'a-danger']]),
 wEdit:d=>{closeSheet();const w=DB.workouts.find(x=>x.id===d.id);S.edit=JSON.parse(JSON.stringify(w));push('live',{edit:true});},
 wToRoutine:d=>{closeSheet();const w=DB.workouts.find(x=>x.id===d.id);editRoutine(null);S.routine.name=w.title;S.routine.exercises=w.exercises.map(e=>({xid:e.xid,rest_s:e.rest_s??DB.app.rest,sets:workingSets(e).map(s=>({type:s.type,kg:s.kg,reps:s.reps,rir:s.rir}))}));render();},
 wDel:d=>{closeSheet();if(!confirm('이 운동 기록을 삭제할까요? 되돌릴 수 없습니다.'))return;const w=DB.workouts.find(x=>x.id===d.id);DB.workouts=DB.workouts.filter(x=>x.id!==d.id);if(w)reanalyzeAfter({...w,started_at:w.started_at});save('workouts');S.stack=[];render();toast('삭제했습니다.');},
 // 루틴
 newRoutine:()=>editRoutine(null),routineMenu:d=>sheet('루틴',[['수정','routineEdit',`data-id="${esc(d.id)}"`],['복제','routineCopy',`data-id="${esc(d.id)}"`],['삭제','routineDel',`data-id="${esc(d.id)}"`,'a-danger']]),
 routineEdit:d=>{closeSheet();editRoutine(DB.routines.find(r=>r.id===d.id));},
 routineCopy:d=>{closeSheet();const r=DB.routines.find(x=>x.id===d.id);DB.routines.push({...JSON.parse(JSON.stringify(r)),id:'r'+uid(),name:r.name+' 복사',demo:false});save('routines');render();},
 routineDel:d=>{closeSheet();if(!confirm('루틴을 삭제할까요?'))return;DB.routines=DB.routines.filter(r=>r.id!==d.id);save('routines');render();},
 routineDelete:()=>{if(!confirm('루틴을 삭제할까요?'))return;DB.routines=DB.routines.filter(r=>r.id!==S.routine.id);save('routines');pop();},
 routineSave:()=>{const r=S.routine;r.name=r.name.trim();if(!r.name){toast('루틴 이름을 입력하세요.');return;}if(!r.exercises.length){toast('운동을 하나 이상 추가하세요.');return;}const out={id:r.id,name:r.name.slice(0,40),demo:false,exercises:r.exercises.map(e=>({xid:e.xid,rest_s:e.rest_s,sets:e.sets.map(s=>({type:'N',kg:s.kg,reps:s.reps,rir:s.rir}))})),updated:nowISO()};const i=DB.routines.findIndex(x=>x.id===r.id);if(i>=0)DB.routines[i]={...DB.routines[i],...out};else DB.routines.push({...out,created:nowISO()});save('routines');pop();toast('루틴을 저장했습니다.');},
 rtMove:d=>{const a=S.routine.exercises,i=Number(d.i),j=i+Number(d.d);if(j>=0&&j<a.length)[a[i],a[j]]=[a[j],a[i]];render();},
 rtDel:d=>{S.routine.exercises.splice(Number(d.i),1);render();},
 rtSetAdd:d=>{const e=S.routine.exercises[Number(d.i)],l=e.sets.at(-1);e.sets.push({type:'N',kg:l?.kg??null,reps:l?.reps??null,rir:l?.rir??null});render();},
 rtSetDel:d=>{const e=S.routine.exercises[Number(d.i)];e.sets.splice(Number(d.j),1);render();},
 // 사용자 운동
 customSave:()=>{const c=S.custom;c.name=c.name.trim();if(!c.name){toast('운동 이름을 입력하세요.');return;}DB.app.customs.push({id:'c_'+uid(),name:c.name.slice(0,40),equip:c.equip,load:c.load,bw:c.load==='bodyweight'?clamp(Number(c.bw)||.65,.1,1):undefined,d:.45,muscles:[[c.primary,1],...c.secondary.filter(m=>m!==c.primary).map(m=>[m,.5])],loadNote:c.load==='bodyweight'?'추가 kg':''});save('app');S.custom=null;pop();toast('사용자 운동을 만들었습니다.');},
 customDel:d=>{const c=DB.app.customs.find(x=>x.id===d.x);if(!c||!confirm(`'${c.name}'을(를) 목록에서 숨길까요? 이미 기록한 운동은 남습니다.`))return;c.archived=true;save('app');render();},
 myFoodDel:d=>{if(!confirm('이 음식을 내 음식에서 지울까요?'))return;delete DB.foods[d.k];save('foods');render();},
 apiTest:async()=>{const q=$('apiTestQ').value.trim(),out=$('apiTestOut');if(!apiReady()){out.innerHTML=`<p class="a-warn-text">${DB.app.api.preset==='mfds'?'인증키를 넣으세요.':'요청 주소 · 인증키 · 식품명 검색 파라미터를 모두 입력하세요.'}</p>`;return;}if(!q){out.innerHTML='<p class="a-warn-text">테스트 검색어를 입력하세요.</p>';return;}out.innerHTML='<p class="a-small a-muted">검색 중…</p>';const r=await apiSearch(q);if(r.error){out.innerHTML=apiResultsHTML(r);return;}const f=r.items[0],n=(v,d)=>v==null?'—':fmt(v,d);out.innerHTML=`<p class="a-small">${r.items.length}건 받음. 첫 결과: <b>${esc(f.name)}</b> · ${f.base_assumed?'기준량 미확인':fmt(f.base_g,0)+' '+(f.unit||'g')+'당'} ${n(f.kcal,0)} kcal · 탄 ${n(f.carb,1)} · 단 ${n(f.protein,1)} · 지 ${n(f.fat,1)} g</p><p class="a-small">✓ 연결되었습니다.</p>`;},
 // 리포트
 repKind:d=>{S.report.kind=d.k;S.report.off=0;render();},repOff:d=>{S.report.off=Math.min(0,S.report.off+Number(d.d));render();},repMetric:d=>{S.report.metric=d.k;render();},
 muscle:d=>{S.recMuscle=d.m;if(S.tab!=='recovery'||S.stack.length)goTab('recovery');else render();},
 makeDemo:()=>makeDemo(),clearDemo:()=>clearDemo(),
 recalcAll:()=>{tplCache.clear();workMemo.clear();const n=ensureAnalyses(true);dataVer++;toast(`${n}개 운동을 다시 계산했습니다.`);render();},
 sheetClose:()=>closeSheet(),
 install:async()=>{const e=installEvt;if(!e){toast('크롬 ⋮ 메뉴 → 앱 설치를 누르세요.');return;}installEvt=null;try{await e.prompt();await e.userChoice;}catch(err){}render();},
 installHide:()=>{DB.app.installHide=1;save('app');render();},
 appUpdate:()=>applyUpdate(),
 updLater:()=>{if(upd)upd.later=true;toast('앱을 다시 열 때 다시 확인합니다.');render();},
 updCheck:async()=>{toast('업데이트 확인 중…');const r=await checkUpdate();toast(r==='found'?'새 버전을 받았습니다. 업데이트를 누르세요.':r==='latest'?`최신 버전입니다 (${APP_VER}).`:r==='offline'?'인터넷에 연결되지 않아 확인하지 못했습니다.':r==='failed'?'새 버전을 받지 못했습니다. 잠시 뒤 다시 확인하세요.':'여기서는 업데이트를 확인할 수 없습니다. 설치된 앱이나 https 주소에서 여세요.');render();}};
root.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;const f=ACT[b.dataset.a];if(f){e.preventDefault();f(b.dataset);}});
$('sheet').addEventListener('click',e=>{if(e.target.classList.contains('a-sheet-back'))closeSheet();});
root.addEventListener('input',e=>{const t=e.target;if(t.dataset.f){const w=cur(),ex=w.exercises.find(x=>x.uid===t.dataset.uid);if(!ex)return;if(t.dataset.f==='note'){ex.note=t.value.slice(0,300);persistSoon();return;}const s=ex.sets.find(x=>x.id===t.dataset.sid);if(!s)return;if(t.dataset.f==='kg'){const v=t.value.trim()===''?null:Number(t.value.replace(',','.'));s.kg=v!=null&&Number.isFinite(v)&&v>=0&&v<=1000?v:null;}else if(t.dataset.f==='reps'){const v=t.value.trim()===''?null:Number(t.value);s.reps=Number.isInteger(v)&&v>=0&&v<=200?v:null;}persistSoon();const st=wStats(w),a=root.querySelector('[data-live="vol"]'),b=root.querySelector('[data-live="sets"]');if(a)a.textContent=volText(st.vol);if(b)b.textContent=st.sets;return;}
 if(t.dataset.ff){if(t.dataset.ff==='saveMine'){S.food.saveMine=t.checked;return;}S.food[t.dataset.ff]=t.value;if(t.dataset.ff==='name'){if(S.food.base&&normName(S.food.base.name)!==normName(t.value))S.food.base=null;$('fdSuggest').innerHTML=suggestHTML(t.value);$('fdBase').innerHTML=baseNote();}else if(t.dataset.ff==='g'&&S.food.base){const b=S.food.base,g=Number(t.value);if(g>0){const f=g/b.base_g;for(const k of ['kcal','carb','protein','fat']){S.food[k]=b[k]==null?'':String(round(b[k]*f,1));const el=root.querySelector(`[data-ff="${k}"]`);if(el)el.value=S.food[k];}}}return;}
 if(t.dataset.pf){S.post[t.dataset.pf]=t.value;return;}
 if(t.dataset.ck&&S.check){S.check.hours=t.value;for(const b of root.querySelectorAll('[data-a="ckHours"]'))b.classList.toggle('on',Number(b.dataset.v)===Number(t.value));const fd=$('foodFold');if(fd&&S.check.foodOpen==null)fd.open=foodOpenDefault(S.check);return;}
 if(t.dataset.rf){const r=S.routine;if(t.dataset.rf==='name'){r.name=t.value;return;}const e=r.exercises[Number(t.dataset.i)],s=e?.sets[Number(t.dataset.j)];if(t.dataset.rf==='kg'&&s){const v=t.value.trim()===''?null:Number(t.value);s.kg=Number.isFinite(v)&&v>=0?v:null;}if(t.dataset.rf==='reps'&&s){const v=t.value.trim()===''?null:Number(t.value);s.reps=Number.isInteger(v)&&v>0?v:null;}return;}
 if(t.dataset.api){DB.app.api[t.dataset.api]=t.value.trim();save('app');return;}
 if(t.dataset.apif){DB.app.api.fields[t.dataset.apif]=t.value.trim();save('app');return;}
 if(t.dataset.cf&&t.dataset.cf!=='sec'&&t.tagName==='INPUT'){S.custom[t.dataset.cf]=t.value;}});
root.addEventListener('change',e=>{const t=e.target;if(t.dataset.rm){const R=DB.app.remind;if(t.dataset.rm==='r2')R.r2=t.checked?1:0;else R.quiet=QUIET_OPTS.some(([k])=>k===t.value)?t.value:'23-7';save('app');toast('저장했습니다.');render();return;}if(t.dataset.ckw&&S.check){const top=S.stack.at(-1),w=DB.workouts.find(x=>x.id===t.value);if(top&&top.name==='check'&&w){top.id=w.id;S.check.hours=elapsedH(w);render();}return;}if(t.dataset.f==='rir'){const s=findSet(t.dataset.uid,t.dataset.sid);if(s){s.rir=t.value===''?null:Number(t.value);persistSoon();if(s.done)render();}return;}
 if(t.dataset.rf==='rir'){const s=S.routine.exercises[Number(t.dataset.i)]?.sets[Number(t.dataset.j)];if(s)s.rir=t.value===''?null:Number(t.value);return;}
 if(t.dataset.rf==='rest'){S.routine.exercises[Number(t.dataset.i)].rest_s=Number(t.value);return;}
 if(t.dataset.me){DB.app[t.dataset.me]=Number(t.value);save('app');toast('저장했습니다.');if(t.dataset.me==='keepAwake')syncWake();return;}
 if(t.dataset.cf){const c=S.custom;if(t.dataset.cf==='sec'){c.secondary=t.checked?[...new Set([...c.secondary,t.value])]:c.secondary.filter(m=>m!==t.value);return;}c[t.dataset.cf]=t.value;if(['load','primary'].includes(t.dataset.cf)){if(t.dataset.cf==='primary')c.secondary=c.secondary.filter(m=>m!==t.value);render();}}});
$('appNav').addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(b)goTab(b.dataset.tab);});
root.addEventListener('toggle',e=>{const d=e.target;if(d.id!=='foodFold')return;const R=rec();if(!R)return;if(R.foodOpen==null&&d.open===foodOpenDefault(R))return;R.foodOpen=d.open;},true);
$('labBack').addEventListener('click',()=>setMode(false));
// 실험실에서 설정을 저장하면 앱 계산에 쓰는 입력이 바뀌므로 다음 화면에서 다시 읽습니다.
$('settingsDialog').addEventListener('close',()=>{tplCache.clear();workMemo.clear();dataVer++;if(!document.body.classList.contains('lab-mode'))render();});

// ===== 내보내기 · 가져오기 (실험실의 사용자 데이터 파일에 함께 담김) =====
function cleanSet(s){const t=['N','W','D','F'].includes(s?.type)?s.type:'N',kg=numIn(s?.kg,0,1000,null),reps=Number.isInteger(s?.reps)&&s.reps>=0&&s.reps<=200?s.reps:null;return{id:str(s?.id,40)||uid(),type:t,kg,reps,rir:numIn(s?.rir,0,10,null),done:Boolean(s?.done)&&kg!=null&&reps>0,t:isoOr(s?.t)};}
function cleanWorkout(w){if(!w||typeof w!=='object')return null;const st=isoOr(w.started_at);if(!st)return null;const p=w.post&&typeof w.post==='object'?{rpe:numIn(w.post.rpe,0,10,null),fatigue:numIn(w.post.fatigue,0,10,null),condition:numIn(w.post.condition,0,10,null),soreness:numIn(w.post.soreness,0,10,null),note:str(w.post.note,300),recorded_at:isoOr(w.post.recorded_at)}:null;
 return{id:str(w.id,40)||'w'+uid(),title:str(w.title,60)||'운동',routine_id:str(w.routine_id,40)||null,started_at:st,ended_at:isoOr(w.ended_at)||st,duration_s:numIn(w.duration_s,0,86400,0),demo:Boolean(w.demo),note:str(w.note,500),exercises:arr(w.exercises).slice(0,40).map(e=>({uid:str(e?.uid,40)||uid(),xid:str(e?.xid,40),note:str(e?.note,300),rest_s:numIn(e?.rest_s,0,600,90),nov:numIn(e?.nov,0,1,null),sets:arr(e?.sets).slice(0,60).map(cleanSet).filter(s=>s.done)})).filter(e=>e.xid&&e.sets.length),post:p,food:arr(w.food).slice(0,50).map(f=>f&&typeof f==='object'&&str(f.name,60)?{id:str(f.id,40)||uid(),name:str(f.name,60),g:numIn(f.g,0,5000,null),kcal:numIn(f.kcal,0,10000,0),carb:numIn(f.carb,0,1000,0),protein:numIn(f.protein,0,1000,0),fat:numIn(f.fat,0,1000,0),src:['manual','mine','api'].includes(f.src)?f.src:'manual',h:numIn(f.h,0,720,0),ck:str(f.ck,40)||undefined}:null).filter(Boolean),checkins:arr(w.checkins).slice(0,20).map(c=>c&&Number.isFinite(c.hours)?{id:str(c.id,40)||uid(),hours:numIn(c.hours,0,720,0),fatigue:numIn(c.fatigue,0,10,null),soreness:numIn(c.soreness,0,10,null),condition:numIn(c.condition,0,10,null),recorded_at:isoOr(c.recorded_at)}:null).filter(Boolean)};}
function cleanRoutine(r){if(!r||typeof r!=='object'||!str(r.name,40))return null;return{id:str(r.id,40)||'r'+uid(),name:str(r.name,40),demo:Boolean(r.demo),exercises:arr(r.exercises).slice(0,30).map(e=>({xid:str(e?.xid,40),rest_s:numIn(e?.rest_s,0,600,90),sets:arr(e?.sets).slice(0,30).map(s=>({type:'N',kg:numIn(s?.kg,0,1000,null),reps:Number.isInteger(s?.reps)&&s.reps>0&&s.reps<=200?s.reps:null,rir:numIn(s?.rir,0,10,null)}))})).filter(e=>e.xid)};}
function cleanFoods(f){const o={};for(const [k,v] of Object.entries(obj(f)).slice(0,2000)){if(!v||!str(v.name,60))continue;o[normName(v.name)]={name:str(v.name,60),base_g:numIn(v.base_g,1,5000,100),kcal:numIn(v.kcal,0,10000,0),carb:numIn(v.carb,0,1000,0),protein:numIn(v.protein,0,1000,0),fat:numIn(v.fat,0,1000,0),src:v.src==='api'?'api':'manual',used:isoOr(v.used)};}return o;}
function cleanCustoms(a){return arr(a).slice(0,200).map(c=>c&&str(c.name,40)&&/^c_[a-z0-9]+$/i.test(c.id||'')?{id:c.id,name:str(c.name,40),equip:str(c.equip,10),load:c.load==='bodyweight'?'bodyweight':'external',bw:c.load==='bodyweight'?numIn(c.bw,.1,1,.65):undefined,d:.45,muscles:arr(c.muscles).filter(m=>Array.isArray(m)&&MUS.includes(m[0])).map(([m,L])=>[m,numIn(L,.1,1,.5)]).slice(0,6),loadNote:str(c.loadNote,20),archived:Boolean(c.archived)}:null).filter(c=>c&&c.muscles.length);}
window.appExportData=()=>({workouts:DB.workouts.map(({analysis,...w})=>w),routines:DB.routines,foods:DB.foods,app_settings:{rest:DB.app.rest,level:DB.app.level,customs:DB.app.customs,remind:DB.app.remind,api:{...DB.app.api,key:''}}});
window.appImportEntries=d=>{const out=[];const ws=arr(d?.workouts).map(cleanWorkout).filter(Boolean);if(ws.length)out.push(['workouts',ws]);const rs=arr(d?.routines).map(cleanRoutine).filter(Boolean);if(rs.length)out.push(['routines',rs]);const fs=cleanFoods(d?.foods);if(Object.keys(fs).length)out.push(['foods',fs]);const a=obj(d?.app_settings);if(Object.keys(a).length){const api=obj(a.api);out.push(['app',{rest:numIn(a.rest,0,600,90),level:[0,.33,.67,1].includes(a.level)?a.level:.33,customs:cleanCustoms(a.customs),...(a.remind?{remind:cleanRemind(a.remind)}:{}),api:{preset:api.preset==='custom'?'custom':'mfds',endpoint:/^https?:\/\//.test(str(api.endpoint,300))?str(api.endpoint,300):'',key:'',keyParam:str(api.keyParam,40)||'serviceKey',queryParam:str(api.queryParam,40),extra:str(api.extra,200),fields:Object.fromEntries(Object.keys(APPDEF.api.fields).map(k=>[k,str(obj(api.fields)[k],40)]))}}]);}return out;};

// ===== 시작 =====
$('appNav').innerHTML=[['home','홈'],['train','운동'],['recovery','회복'],['report','리포트'],['me','나']].map(([k,l])=>`<button data-tab="${k}">${icon(k)}<span>${l}</span></button>`).join('');
if(DB.active&&!DB.active.started_at)DB.active=null;
ensureAnalyses();
setMode(sessionStorage.getItem('recoverlab.mode')==='lab');
{const q=new URLSearchParams(location.search);if(q.has('check')){history.replaceState(history.state,'',location.pathname);openCheckFor(q.get('check'));}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')fireRemind();});
syncReminds().then(fireRemind);
if('serviceWorker' in navigator&&document.querySelector('link[rel="manifest"]')&&(location.protocol==='https:'||location.hostname==='localhost')){
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(updReload){updReload=false;location.reload();}});
 navigator.serviceWorker.register('sw.js').then(reg=>{watchReg(reg);if(navigator.serviceWorker.controller)checkUpdate();regPeriodic();}).catch(()=>{});
 navigator.serviceWorker.addEventListener('message',e=>{if(e.data&&e.data.type==='OPEN_CHECK')openCheckFor(e.data.wid);});
 // 앱을 다시 앞으로 가져오면(30분 이상 지났을 때), 켜 둔 동안에는 1시간마다 새 버전을 확인합니다.
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&Date.now()-updChecked>30*60e3)checkUpdate();});
 setInterval(()=>{if(document.visibilityState==='visible')checkUpdate();},60*60e3);}
window.RL8={appBack,syncNav,carbClass,allReminds,dueReminds,nextRemind,recordTarget,openCheckFor,quietShift,syncReminds,fireRemind,readRemindFile,elapsedH,checkUpdate,applyUpdate,PAGE_BUILD,updState:()=>({upd:upd&&{ver:upd.ver,notes:upd.notes,later:upd.later},sw:Boolean(swReg)}),MFDS,mfdsSearch,mfdsItem,amtOf,parseRows,apiSearch,STORAGE_OK,DB,S,analyzeWorkout,muscleState,setWork,modelTemplate,baselineFor,xlib,render,ACT,apiSearch,findItems,mapItem,makeDemo,cleanWorkout,periodOf,aggregate,ensureAnalyses,startWorkout,save};
})();
