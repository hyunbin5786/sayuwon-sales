// !! 자동으로 합친 파일 — 직접 고치지 마세요. 소스는 js/att/*.js, 고친 뒤 tools/build.ps1 실행 (어느 조각에 무엇이 있는지: docs/코드-지도.md 3절) !!
// ▣ js/att/01-base-style.js — 근태(출근 · 퇴근 찍기 · 모든 화면 머리줄)의 바탕: 사유 목록 · 기본 · 사람별 · 그날 시각 · 근무유형 · 반차 · 모양(CSS) · 알림 칸
// 근태 — 출근 · 퇴근 찍기 (2026-12-01 운영팀 요청: 구글 「팀 근태 보드」에서 출근 찍기 · 퇴근 찍기만 옮김 · 다른 기능은 나중에) — js/menu.js 가 로그인한 모든 화면에서 불러옴
//  저장: 공유 기록(calls) 사람마다 · 달마다 한 줄 id att{YYYYMM}{이름 해시} (통화 구분 「근태」) {name, ym, days:{날짜:{in, out, auto}}, log:[{at, by, what}]}
//   한 사람의 줄은 주로 그 사람만 고치므로 아침에 여럿이 같이 들어와도 서로의 기록을 덮지 않음 · 저장 직전 최신을 받아 그 위에
//  자동 출근 (운영팀 「처음 접속하면 출근」 · 「그날 처음 로그인했을 때 출근」): 그날 처음 운영 시스템을 열면(어느 화면이든 · 로그인해 둔 채 들어와도 · 새벽 4시부터 · 2026-12-01 밤 낮 12시 제한 없앰) 그 시각으로 출근 · 첫 화면 로그인 단추로 들어오면 js/portal.js 가 그 시각으로
//   · 근무일정표에 그 달 근무표가 있고 내가 근무자이면, 그날 근무인 날만 (쉬는 날 휴대폰으로 근무표를 봐도 찍히지 않게) · 이미 출근이나 퇴근이 있으면 안 찍음 · 한 브라우저에서 하루 한 번만 살핌
//  퇴근 (운영팀 「중요한 것은 퇴근시간 · 출근찍기를 안 해도 퇴근찍기」): 머리줄 「퇴근 찍기」 → 창의 「퇴근 찍기」 = 지금 시각 · 출근 기록이 없어도 됨
//  고치기: 창에서 날짜를 옮겨 출근 · 퇴근 시각을 고쳐 저장 — 누구의 것이든 (운영팀 「다 수정할 수 있도록 · 금지 권한은 나중에」) · 모두 log 에 남음
//  2026-12-02 운영팀: 자동 출근은 실제 시각이 아니라 08:00(ATT_IN)으로 적고 실제 들어온 시각은 login 에 · 고치기(출근 · 퇴근)와 퇴근 「초기화」는 사유를 꼭 적음(fix.why · log) · 이미 찍은 퇴근은 「퇴근 찍기」로 다시 찍지 않음
//  2026-12-09 운영팀 「퇴근찍기 없애기 · 알림과 관련된 것은 모두 삭제」: 머리줄 · 휴대폰 줄 · 창의 퇴근 찍기와 퇴근 칸을 없앰(이미 찍힌 퇴근 기록은 줄에 그대로 · 고칠 때도 지키기만) · 늦은 출근 묻기 · 쉬는 날 출근 확인 · 퇴근을 찍지 않은 날 창과 「근무표 변경」 과업을 없앰 · 자동 출근은 묻지 않고 조용히
//  2026-12-17 운영팀 「근무집계 · 출근시간 +2시간 이후 접속하면 팝업 · 휴무일 접속 팝업 다시 · 추가 근무은 팀장에게 신청」: 늦은 접속 출근 확인(askIn · + 2시간) · 쉬는 날 출근 확인(offAsk · offCheck · 과업 없이 휴일 근무 hw) 을 되살리고 · 근태 창에 「추가 근무 신청」(days[날짜].ot) — 자동 알림 attlate · attoff 로 켜고 끔
//  window.syAtt = {open(이름, 날짜), rec(이름, 날짜), idOf} — 첫 화면 「오늘 근태」(js/portal.js workHTML)가 씀 · 저장하면 document 에 'sy-att'
(function(){
  if(window.parent!==window || typeof SY==='undefined' || window.syAtt) return;
  const U=SY.user(); if(!U) return; const ME=String(U.name||'').trim(); if(!ME) return;
  const TYPE='근태', esc=SY.esc, DN=SY.DOW;
  //  고친 사유 고르기 (2026-12-02 · Claude 가 정한 첫 목록 — 운영팀이 바꾸라고 하면 여기를 고침) · window.syAtt.WHY 로 근무일정표도 씀
  const ATT_WHY={in:['실제 출근 시각으로 맞춤', '일찍 출근', '늦게 출근', '외근 · 출장 뒤 출근', '오전 반차'],
    out:['퇴근 찍기를 잊음', '퇴근을 일찍 잘못 누름', '연장 근무', '일찍 퇴근', '오후 반차', '외근 · 출장으로 바로 퇴근'],
    clr:['퇴근을 잘못 누름', '다른 사람 것을 잘못 찍음'],
    //  「퇴근 찍기」가 기본 퇴근 시각 ±1시간 밖이면(기본 18:00 → 17시 전 · 19시 뒤) 사유를 고름 (2026-12-03 운영팀 · 목록은 운영팀이 「이대로」 한 것)
    early:['일찍 퇴근(개인 사정)', '오후 반차', '외근 · 출장으로 바로 퇴근', '몸이 안 좋음'],
    late:['연장 근무', '행사 · 단체 응대', '퇴근 찍기를 늦게 누름']}, ATT_ETC='기타 (직접 입력)';
  //  기본 출근 · 퇴근 시각 = 근무일정표 「기본 설정」(calls 줄 workcfg 의 attIn · attOut · 2026-12-03 운영팀 「기본을 8시 출근 6시 퇴근으로」) — 자동 출근 · 퇴근만 넣을 때의 출근 · 퇴근 사유 판단
  const tm=t=>+String(t).slice(0,2)*60 + +String(t).slice(3,5);
  const BASE=()=>{ const c=hist('workcfg')||{}; return {in:normT(c.attIn)||'08:00', out:normT(c.attOut)||'18:00'}; };
  //  사람마다 · 날마다 정한 출근 · 퇴근 시각 (2026-12-04 운영팀 「출근시간이 매일 달라지는 사람 · 개인이 설정에서 · 근무일정표에서 그날 시각을 따로」):
  //   그날 근무표 이름표에 넣은 시각(cells 의 in · out — 예전 표시 숫자 (9) 는 출근 9:00) → 내 근태 설정(줄 attp{이름 해시} {name, in, out}) → 기본(위 BASE) 순으로 · js/opslib.js opsAttDef · js/work.js effOf 와 같은 셈
  const prefId=name=>'attp'+hash(name);
  const prefOf=name=>{ const h=hist(prefId(name))||{}; return {in:normT(h.in)||'', out:normT(h.out)||''}; };
  const dayOv=(name, d)=>{ const pre='work'+String(d).slice(0,7).replace('-',''), o={in:'', out:''};
    items.forEach(it=>{ const id=String((it && it.id)||''); if(!it || it.deleted || !id.startsWith(pre) || (id.length>pre.length && !/^t[a-z0-9]+$/.test(id.slice(pre.length)))) return;
      let W=null; try{ W=JSON.parse(it.history||'null'); }catch(_){} Object.values(((W && W.cells)||{})[d]||{}).forEach(L=>(L||[]).forEach(x=>{ if(!x || x.s!==name) return;
        const mk=String(x.m||'').trim().match(/^(\d{1,2})(?:\s*[:시]\s*(\d{2}))?/);
        o.in = o.in || normT(x.in) || (mk && +mk[1]<24 ? `${String(+mk[1]).padStart(2,'0')}:${mk[2]||'00'}` : ''); o.out = o.out || normT(x.out) || ''; })); });
    return o; };
  //  근무유형 (2026-12-09 · 설정 줄 workmem {types:[{id, in, out}], by:{이름:{type}}} · js/opslib.js opsWmTime 과 같은 셈 — opslib 을 읽지 않는 화면에서도 되게 여기서 직접): 그날 이름표 → 근무유형 → 예전 근태 설정 → 기본
  const typeOf=name=>{ const h=hist('workmem')||{}, tH=hist(SY_TEAM.ID), TT=h.teamType||{}, TO=h.teamOff||{}, tk=tH ? [...new Set(SY_TEAM.of(tH, name).filter(id=>TT[id] && !TO[id]).map(id=>String(TT[id])))] : [], k=((h.by||{})[name]||{}).type || (tk.length===1 ? tk[0] : ''), L=   /* 자기 근무유형 → 팀 기본 근무유형 (2026-12-12 · js/opslib.js opsWmType 과 같은 셈) */ (Array.isArray(h.types) ? h.types : []).filter(t=>t && t.id && normT(t.in) && normT(t.out));
    const t=k && (L.length ? L : [{id:'A', in:'08:00', out:'18:00'}, {id:'B', in:'08:30', out:'18:30'}, {id:'C', in:'09:00', out:'18:00'}, {id:'D', in:'08:00', out:'17:00'}]).find(x=>x.id===k); return t ? {in:normT(t.in), out:normT(t.out)} : {in:'', out:''}; };
  const DEF=(name, d)=>{ name=name||ME; d=d||seoul().d; const B=BASE(), P=prefOf(name), O=dayOv(name, d), T=typeOf(name), H=halfT(name, d); return {in:O.in||H.in||T.in||P.in||B.in, out:O.out||H.out||T.out||P.out||B.out}; };
  //  반차 날의 기본 시각 (2026-12-17 운영팀 · js/opslib.js OPS_HALF_T 와 같게 — opslib 을 읽지 않는 화면에서도 되게 여기서 직접)
  const HALF_T={'오전 반차':{in:'13:00'}, '오후 반차':{in:'08:00', out:'12:00'}};
  function halfT(name, d){ for(const it of items){ if(!it || it.deleted || it.callType!=='휴가') continue; let h=null; try{ h=JSON.parse(it.history||'null'); }catch(_){}
      if(!h || h.cancel || h.name!==name || !h.d1) continue; const d2=h.d2 && h.d2>=h.d1 ? h.d2 : h.d1; if(h.d1<=d && d<=d2 && HALF_T[h.kind]) return HALF_T[h.kind]; } return {}; }
  //  출근으로 적을 시각 (2026-12-04 운영팀 「7시반~8시반 사이에 접속하면 그냥 8시 · 그 이후면 8시인지 그 이후인지 묻는 팝업 · 8시 이후면 사유를 꼭」 · 예전 2026-12-03 「9시 넘으면 지금 시각」을 바꿈):
  //   내 출근 + 30분(처음 08:30)까지는 내 출근 시각(그 전도 지금처럼) · 그 뒤면 null → 묻는 창(askIn) — 출근 찍기 · 자동 출근 · js/opslib.js opsAttInAt 과 같은 셈 (오늘 · 나)
  //  2026-12-17 운영팀 「멤버관리에서 입력한 출근시간이 찍히게 · 출근시간 +2시간 이후에 접속하면 팝업으로 계약서대로 출근한게 맞는지 아니면 어떠한 사유로 늦게 온건지」:
  //   내 출근(근무유형 = 멤버관리 「근무 기본」) + 2시간까지는 내 출근 시각 · 그 뒤면 null → 묻는 창(askIn) — js/opslib.js opsAttInAt 과 같은 셈 (예전 + 30분 · 2026-12-09 묻는 창을 없앴던 것을 되살림)
  const LATE_MIN=120;
  const inLate=t=>tm(t) > tm(DEF().in)+LATE_MIN;
  const inAt=t=>inLate(t) ? null : DEF().in;
  const autoOn=id=>typeof SY_AUTO==='undefined' || SY_AUTO.isOn(id, items);   // 자동 알림 켜기 · 끄기 (js/common.js SY_AUTO · 근무일정표 머리줄 「알림」)
  const band=t=>{ const o=tm(DEF().out), m=tm(t); return m<o-60 ? 'early' : m>o+60 ? 'late' : ''; };
  const seoul=()=>{ const o={}; new Intl.DateTimeFormat('en-CA', {timeZone:'Asia/Seoul', year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', hour12:false}).formatToParts(new Date()).forEach(p=>{ o[p.type]=p.value; });
    const h=+o.hour%24; return {d:`${o.year}-${o.month}-${o.day}`, t:`${String(h).padStart(2,'0')}:${o.minute}`, h}; };
  const hash=s=>{ let h=5381; for(const c of String(s)) h=((h*33)^c.codePointAt(0))>>>0; return h.toString(36); };
  const idOf=(name, d)=>'att'+String(d).slice(0,7).replace('-','')+hash(name);
  const dlab=d=>`${+d.slice(5,7)}/${+d.slice(8)}(${DN[new Date(d+'T00:00').getDay()]})`;
  const addDay=(d, n)=>{ const x=new Date(d+'T00:00'); x.setDate(x.getDate()+n); return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`; };
  const normT=v=>{ const m=String(v||'').trim().match(/^(\d{1,2})\s*[:시.]?\s*(\d{2})?\s*분?$/); if(!m) return null; const h=+m[1], mi=+(m[2]||0); return h<24 && mi<60 ? `${String(h).padStart(2,'0')}:${String(mi).padStart(2,'0')}` : null; };
  let items=[];
  const pull=async()=>{ const j=await SY.list(); items=SY.live && SY.live.apply ? SY.live.apply(j.items||[]) : (j.items||[]); return items; };
  const hist=id=>{ const it=items.find(x=>x.id===id && !x.deleted); try{ return JSON.parse((it && it.history)||'null'); }catch(_){ return null; } };
  const isAdm=()=>{ const h=hist(SY_TEAM.ID); return h ? SY_TEAM.isAcct(h, SY.acct()||ME) : SY_TEAM.noMy(); };   // 공용 관리자 계정(admin)만 — 개인 관리자는 개인처럼 출근 · 퇴근 (2026-12-22)   // 관리자 계정으로 들어와 본인을 확인한 사람도 관리자 (2026-12-15 · ME 는 그 사람)   // 관리자 계정인가 — 방금 받은 팀 자료(teamdb)로 · 아직 못 받았으면 이 브라우저가 기억한 것
  const recOf=(name, d)=>{ const h=hist(idOf(name, d)); return (h && h.days && h.days[d]) || {}; };
  //  최신을 받아 그 사람 · 그날 기록을 fn 으로 바꿔 저장 (fn 이 false 면 저장 안 함)
  async function save(name, d, fn, what, extra){ await pull(); const id=idOf(name, d), it=items.find(x=>x.id===id && !x.deleted), h=hist(id)||{name, ym:d.slice(0,7), days:{}, log:[]};
    h.days=h.days||{}; const r={...(h.days[d]||{})}; if(fn(r)===false) return null;
    if(!r.in && !r.out && !r.none && !r.ot && !r.adm) delete h.days[d]; else h.days[d]=r;   // none = 「출근 안 함」 (2026-12-04) — 그날 다시 자동 출근하지 않게 남김 · ot = 추가 근무 신청 · adm = 근태 관리자가 정한 상태 (2026-12-17)
    const at=new Date().toISOString(); h.log=[...(h.log||[]), {at, by:ME, what:`${dlab(d)} ${what}`, ...(extra && typeof extra==='function' ? extra(r) : (extra||{}))}].slice(-300);
    const item={...(it||{}), id, callType:TYPE, saved:(it && it.saved)||at, takenBy:(it && it.takenBy)||ME, owner:'', summary:`근태 ${name} ${d.slice(0,7)}`, history:JSON.stringify(h)};
    delete item.date; delete item.org;
    await SY.call({action:'put', item}); if(SY.live && SY.live.post) SY.live.post({t:'put', item});
    const i=items.findIndex(x=>x.id===id); if(i>=0) items[i]=item; else items.push(item);
    paint(); document.dispatchEvent(new CustomEvent('sy-att', {detail:{name, d}})); return r; }
  //  그날 내가 하루 휴가(연차 등 · 반차 빼고)인지 — 휴가 줄(통화 구분 「휴가」 · js/work.js · js/opslib.js opsLeaves 와 같은 셈 · opslib 을 읽지 않는 화면에서도 되게 여기서 직접 · 2026-12-04)
  const LV_HALF=['오전 반차', '오후 반차', '반반차'];
  const leaveOn=d=>{ for(const it of items){ if(!it || it.deleted || it.callType!=='휴가') continue; let h=null; try{ h=JSON.parse(it.history||'null'); }catch(_){}
      if(!h || h.cancel || h.name!==ME || !h.d1) continue; const d2=h.d2 && h.d2>=h.d1 ? h.d2 : h.d1; if(h.d1<=d && d<=d2 && !LV_HALF.includes(h.kind)) return String(h.kind||'휴가'); } return ''; };
  //  그날 내가 근무인지 — 그 달 근무표(팀마다 줄 work{YYYYMM}{팀 id} · 팀 없는 예전 줄 work{YYYYMM} · js/opslib.js opsWorkRows · opsAttWork 와 같은 셈) 가운데 내가 근무자로 든 것이 있을 때만 따짐 (없으면 근무로 봄)
  //   2026-12-04: 예전에는 팀 없는 줄만 읽어 팀별 근무표(2026-12-03~)에서는 늘 「근무」로 보였던 것을 고침
  const workToday=d=>{ if(leaveOn(d)) return false;   // 하루 휴가(연차 등)인 날은 자동 출근 없음 (2026-12-02)
    const pre='work'+d.slice(0,7).replace('-',''), R=[];
    items.forEach(it=>{ const id=String((it && it.id)||''); if(it.deleted || !id.startsWith(pre)) return; const t=id.slice(pre.length); if(t && !/^t[a-z0-9]+$/.test(t)) return;
      let W=null; try{ W=JSON.parse(it.history||'null'); }catch(_){} if(W && (W.staff||[]).includes(ME)) R.push(W); });
    if(!R.length) return true;
    return R.some(W=>Object.values((W.cells||{})[d]||{}).some(L=>(L||[]).some(x=>x && x.s===ME))); };
  //  근무표로 그날 쉬는 까닭 (휴가 이름 · 「쉬는 날」) — 근무면 '' · 쉬는 날 출근 확인 창(offCheck · offAsk)이 씀
  const offWhy=d=>leaveOn(d) || (workToday(d) ? '' : '쉬는 날');

  // ---------- 모양 (공통 값 이름만 · 버튼은 css/menu.css 의 .btn) ----------
  const st=document.createElement('style');
  //  PC 머리줄 (2026-12-03 운영팀 「출근 퇴근 찍기는 분류가 되어야 하니 분리되게 · 둥근 흰 상자 같은」): 출근 · 퇴근을 흰 상자 하나로 묶음(다른 머리줄 단추는 반투명 선 단추라 한눈에 갈림) — 상자 높이 = 머리줄 단추(30) · 안의 「퇴근 찍기」는 초록 · 찍었으면 옅은 초록 「퇴근 18:02」
  st.textContent=`header .att-hd{flex:none;display:inline-flex;align-items:center;gap:8px;height:30px;box-sizing:border-box;margin-left:6px;padding:0 10px;background:var(--card);border-radius:var(--r-8);box-shadow:var(--shadow-1)}
header .att-hd[hidden]{display:none}
header .att-hin{flex:none;background:none;border:0;padding:0;color:var(--muted);font:500 var(--fs-13) var(--sans);cursor:pointer;white-space:nowrap;font-variant-numeric:tabular-nums}
header .att-hin b{font-weight:700;margin-left:4px;color:var(--pine)}
header .att-hin:hover b{text-decoration:underline}
header .att-hin.off b{color:var(--muted)}
header .att-hin[hidden]{display:none}
header .att-hbtn{flex:none;height:24px;display:inline-flex;align-items:center;padding:0 10px;border:0;background:var(--pine);color:var(--white);border-radius:var(--r-6);font:700 var(--fs-13) var(--sans);cursor:pointer;white-space:nowrap;font-variant-numeric:tabular-nums}
header .att-hbtn:hover{background:var(--green-27)}
header .att-hbtn.done{background:var(--pine-soft);color:var(--pine);font-weight:600}
header .att-hbtn.done:hover{background:var(--green-86)}
.att-modal{position:fixed;inset:0;z-index:1600;background:var(--overlay);display:flex;justify-content:center;padding:0 16px}
.att-modal[hidden]{display:none}
.att-win{position:relative;width:100%;max-width:380px;background:var(--card);border:1px solid var(--line);border-radius:var(--r-10);padding:16px;box-shadow:var(--shadow-4);outline:none;font:var(--fs-14) var(--sans);color:var(--ink)}
.att-win h2{margin:0 0 12px;padding-right:36px;font:600 var(--fs-16) var(--serif)}
.sy-set#attSetWin{z-index:1700}
#attSetWin .sy-setwin{--set-w:560px;--set-h:auto}
.att-srow{display:flex;align-items:center;gap:10px;margin:0 0 10px}
.att-srow > span{flex:none;width:40px;color:var(--muted);font-size:var(--fs-13)}
.att-srow .sy-timesel{flex:1;max-width:280px}
@media (max-width:700px){ .att-srow .sy-timesel{max-width:none} }
.att-nav{display:flex;align-items:center;gap:6px;margin-bottom:12px}
.att-nav b{flex:1;text-align:center;font-size:var(--fs-15)}
.att-nav button{width:34px;height:34px;border:1px solid var(--line);border-radius:var(--r-7);background:var(--white);color:var(--ink);font:var(--fs-16) var(--sans);cursor:pointer}
.att-now{text-align:center;font:700 var(--fs-34) var(--sans);color:var(--pine);font-variant-numeric:tabular-nums;letter-spacing:1px;line-height:1.1;margin:0 0 10px}
.att-now small{font-size:var(--fs-18);font-weight:600;color:var(--muted);margin-left:2px}
.att-now[hidden]{display:none}
.att-ios{display:grid;grid-template-columns:1fr;gap:8px}
.att-io{display:flex;flex-direction:column;align-items:center;gap:2px;min-width:0;padding:8px 6px;background:var(--card-2);border:1px solid var(--line);border-radius:var(--r-8)}
.att-io > span{font-size:var(--fs-12);color:var(--muted)}
.att-io input{width:100%;max-width:120px;box-sizing:border-box;height:var(--field-h);border:1px solid transparent;border-radius:var(--r-7);background:none;padding:0 4px;text-align:center;font:700 var(--fs-20) var(--sans);color:var(--muted);font-variant-numeric:tabular-nums}
.att-io input:hover{border-color:var(--line);background:var(--white)}
.att-io input:focus{outline:none;border-color:var(--pine);background:var(--white)}
.att-io.done{background:var(--pine-soft);border-color:var(--pine-soft)}
.att-io.done > span,.att-io.done input{color:var(--pine)}
.att-io .btn[hidden],.att-io[hidden]{display:none}
.att-ios:has(#attOutRo:not([hidden])){grid-template-columns:1fr 1fr}
.att-oro b{display:flex;align-items:center;height:var(--field-h);font:700 var(--fs-20) var(--sans);color:var(--muted);font-variant-numeric:tabular-nums}
.att-io.done.att-oro b{color:var(--pine)}
.att-go{display:flex;gap:8px;margin-top:10px}
.att-go .btn{flex:1}
.att-go .btn[hidden],.att-go[hidden]{display:none}
.att-row{display:flex;align-items:center;gap:8px;margin-top:8px}
.att-row span{flex:none;width:40px;color:var(--muted);font-size:var(--fs-13)}
.att-row input{flex:1;min-width:0;box-sizing:border-box;height:var(--field-h);border:1px solid var(--line);border-radius:var(--r-7);background:var(--white);padding:0 10px;font:var(--fs-14) var(--sans);color:var(--ink)}
.att-row select{flex:1;min-width:0;box-sizing:border-box;height:var(--field-h);border:1px solid var(--line);border-radius:var(--r-7);background:var(--white);padding:0 8px;font:var(--fs-14) var(--sans);color:var(--ink)}
.att-row :is(input,select):focus{outline:none;border-color:var(--pine)}
.att-row .btn{flex:none}
.att-row[hidden]{display:none}
.att-err{color:var(--alert);font-size:var(--fs-13);margin:8px 0 0}
.att-err:empty{display:none}
.att-btns{display:flex;justify-content:flex-end;margin-top:14px}
.att-btns[hidden]{display:none}
.att-go.col{flex-direction:column}
.att-go .btn.off{background:var(--white);color:var(--ink);border-color:var(--line);font-weight:500}
.att-toast{position:fixed;left:50%;bottom:28px;transform:translateX(-50%);z-index:1700;background:var(--gray-25);color:var(--white);border-radius:var(--r-9);padding:9px 16px;font:var(--fs-13-5) var(--sans);box-shadow:var(--shadow-3)}
.att-toast[hidden]{display:none}
.att-mbar{display:none}
.att-msq{margin:0 0 12px;font-size:var(--fs-14);line-height:1.6}
.att-ot{margin-top:12px;padding-top:12px;border-top:1px solid var(--line)}
.att-ot[hidden],.att-otf[hidden],.att-ot .btn[hidden]{display:none}
.att-ot > .btn{width:100%}
.att-lvrng{margin:4px 0 0 66px;font-size:var(--fs-12);color:var(--muted)}
.att-lvrng[hidden]{display:none}
.att-lv .att-row > span:first-child{width:58px}
.att-ibs{flex:none;display:inline-flex;gap:2px;margin-left:auto}
.att-ib.sure{color:var(--red)}
.att-lvst > div{display:flex;align-items:center;gap:8px;margin:0 0 8px;font-size:var(--fs-13)}
.att-lvst > div > span{flex:1;min-width:0}
.att-lvds .dbox{flex:1;width:auto;min-width:0;display:flex;position:relative}
.att-lvds .dbox .dtxt{width:100%;cursor:pointer;font-variant-numeric:tabular-nums}
.att-lvds input.dpick{position:absolute;left:0;bottom:0;width:1px;height:1px;min-height:0;flex:none;opacity:0;pointer-events:none;border:0;padding:0}
.att-lvds.one #attLvTil,.att-lvds.one .dbox:has(#attLvD2){display:none}
.att-row > i{flex:none;font-style:normal;color:var(--muted)}
.att-otst{display:flex;align-items:center;gap:8px;margin:0 0 8px;font-size:var(--fs-13);color:var(--ink)}
.att-otst:empty{display:none}
.att-otst b{font-variant-numeric:tabular-nums}
.att-otst .st{padding:1px 8px;border-radius:var(--r-pill);font-size:var(--fs-12);background:var(--amber-soft);color:var(--amber)}
.att-otst .st.ok{background:var(--pine-soft);color:var(--pine)}
.att-otst .st.no{background:var(--card-2);color:var(--muted)}
.att-otst .btn{margin-left:auto}
.att-ott{flex:1;min-width:0}
.att-row .sy-timesel{width:auto;flex:1;color:inherit;font-size:inherit}
.att-otf .att-go{margin-top:8px}
@media (max-width:700px){ .att-modal{padding-left:8px;padding-right:8px} .att-win{max-width:none} .att-btns .btn{flex:1}
  header .att-hd{display:none}
  .att-mbar{display:flex;align-items:center;gap:8px;margin:0 0 12px;padding:8px 8px 8px 12px;background:var(--card);border:1px solid var(--line);border-radius:var(--r-10);box-sizing:border-box;width:100%}
  .att-mt{flex:1;min-width:0;display:flex;align-items:baseline;gap:6px;background:none;border:0;padding:0;text-align:left;color:var(--ink);font:var(--fs-14) var(--sans);cursor:pointer;white-space:nowrap;overflow:hidden;font-variant-numeric:tabular-nums}
  .att-mt span{color:var(--muted);font-size:var(--fs-13)}
  .att-mt b{font-weight:700;color:var(--pine)}
  .att-mbar .btn{flex:none}
  .att-mbar .btn[hidden]{display:none}
  .att-nav button{width:var(--btn-h);height:var(--btn-h)}
  .att-io input{height:var(--btn-h)} }`;
  document.head.appendChild(st);
  const toastEl=document.createElement('div'); toastEl.className='att-toast'; toastEl.hidden=true; toastEl.setAttribute('role', 'status'); document.body.appendChild(toastEl);
  const toast=m=>SY.toast(m, 2600, toastEl);   // 공통 알림 (js/common.js) — 이 창 전용 칸

// ▣ js/att/02-head-win-extra.js — 머리줄 출근 단추 · 창(그날 출근 · 퇴근 · 고치기) · 추가 근무 신청
  // ---------- 머리줄 단추 ----------
  //  2026-12-03 운영팀 「헤더에 출근 시간을 적어주고 그 옆에 퇴근찍기 버튼 · 근태의 내용도 헤더에」: 「출근 08:00」(출근이 있을 때 · 누르면 근태 창) + 「퇴근 찍기」(찍었으면 「퇴근 18:02」 · 누르면 근태 창)
  const hd=document.querySelector('header'), hw=document.createElement('span'); hw.className='att-hd';
  hw.innerHTML='<button type="button" class="att-hin"></button>';
  const hin=hw.querySelector('.att-hin');
  if(hd){ const after=['.smenu-my', '[data-mypop]', '#myOpenBtn', '.me', '.sys-me'].map(s=>hd.querySelector(s)).find(Boolean); if(after) after.after(hw); else hd.appendChild(hw); }   // 「나의 할일」 바로 뒤 (휴대폰 머리줄에서는 숨김 — 아래 첫 화면 캘린더 위 줄)
  //  휴대폰(폭 700 아래 · 2026-12-03 운영팀 「출근찍기랑 퇴근찍기는 모바일에서도 · 퇴근찍기는 캘린더 위에 배치 · 헤더에 넣지 말고」): 첫 화면 캘린더 위에 한 줄 — 「출근 08:00」(누르면 근태 창) + 출근 찍기(출근 · 퇴근이 없을 때) + 퇴근 찍기(찍었으면 「퇴근 18:02」 · 누르면 근태 창)
  const dash=document.getElementById('dash'), mb=document.createElement('div'); mb.className='att-mbar';
  mb.innerHTML='<button type="button" class="att-mt" data-attm="open"></button><button type="button" class="btn primary" data-attm="in">출근 찍기</button>';
  if(dash && !document.documentElement.classList.contains('cal-only')) dash.prepend(mb);
  mb.addEventListener('click', async e=>{ const b=e.target.closest('[data-attm]'); if(!b) return; const k=b.dataset.attm, r=recOf(ME, seoul().d);
    if(k==='open' || r.in){ open(ME, seoul().d); return; }
    b.disabled=true; try{ await punchIn(); } catch(e2){ toast(e2 && e2.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다'); } finally{ b.disabled=false; } });
  function paint(){ const n=seoul(), r=recOf(ME, n.d), tip=`오늘 출근 ${r.in||'-'}`;
    //  머리줄 「출근」 = 늘 「나의 할일」 바로 뒤에 고정 (2026-12-17 운영팀 「출근 버튼은 거기 고정」) — 아직 안 찍었으면 「출근 -」 · 출근 안 한 날 「출근 안 함」 · 누르면 근태 창
    hin.title=tip; hin.hidden=false; hw.hidden=false; hin.classList.toggle('off', !r.in); hin.innerHTML = `출근<b>${esc(r.in || (r.none ? '안 함' : '-'))}</b>`;
    mb.querySelector('.att-mt').innerHTML=`<span>오늘 근태</span>출근 <b>${esc(r.in||(r.none ? '안 함' : '-'))}</b>`; mb.querySelector('.att-mt').title=tip;
    mb.querySelector('[data-attm="in"]').hidden = !!(r.in || r.out || r.none); }
  hw.addEventListener('click', e=>{ if(e.target.closest('button')) open(ME, seoul().d); });

  // ---------- 창 (그날 출근 · 퇴근 · 고치기) ----------
  const M=document.createElement('div'); M.className='att-modal'; M.hidden=true;
  //  2026-12-03 운영팀 「근무일정표 2열의 출근 퇴근 ui 가 마음에 들어 · 헤더의 퇴근찍기 ui 도 그렇게」: 날짜 / 지금 시각(크게 · 오늘 · 내 것일 때) / 출근 · 퇴근 두 칸(누르면 시각 고르기) / 찍기 단추(가로로 꽉)
  //  제목 옆 「?」 = 출근 · 퇴근이 찍히는 과정 (헌법 열하나 · 설정의 기본 출근 · 퇴근 시각을 읽어 씀 · helpText)
  M.innerHTML=`<section class="att-win" style="--win-top-w:70px" role="dialog" aria-modal="true" aria-labelledby="attT" tabindex="-1"><h2 class="sy-ttl"><span id="attT">근태</span><button type="button" class="sy-help" id="attHelpBtn" aria-label="출근 · 퇴근이 찍히는 과정">?</button></h2><button type="button" class="win-x" title="닫기" aria-label="닫기">×</button>
    <div class="att-nav"><button type="button" data-attmv="-1" aria-label="전날">‹</button><b id="attD"></b><button type="button" data-attmv="1" aria-label="다음날">›</button></div>
    <div class="att-now" id="attNow" hidden></div>
    <div class="att-ios"><label class="att-io" id="attInBox"><span>출근</span><input id="attIn" data-tp="1" inputmode="numeric" placeholder="--:--" autocomplete="off"></label>
      <div class="att-io" id="attOutBox" hidden><span>퇴근</span><input id="attOut" data-tp="1" inputmode="numeric" placeholder="--:--" autocomplete="off" aria-label="퇴근"><button type="button" class="btn sm" id="attOutClr">초기화</button></div>
      <div class="att-io att-oro" id="attOutRo" hidden><span>퇴근</span><b id="attOutV"></b></div></div>
    <div class="att-go" id="attGo"><button type="button" class="btn primary" id="attInNow">출근 찍기</button><button type="button" class="btn" id="attNone">출근 안 함</button><button type="button" class="btn" id="attOtBtn">추가 근무 신청</button><button type="button" class="btn primary" id="attOutNow" hidden>퇴근 찍기</button></div>
    <div class="att-ot" id="attOt" hidden><div class="att-otst" id="attOtSt"></div>
      <div class="att-otf" id="attOtForm" hidden><div class="att-row"><span>퇴근 *</span><div class="att-ott" id="attOtT"></div></div>
        <div class="att-row"><span>사유 *</span><input id="attOtWhy" maxlength="60" data-ime="ko" autocomplete="off" aria-label="추가 근무 사유"></div>
        <p class="att-err" id="attOtErr"></p><div class="att-go"><button type="button" class="btn primary" id="attOtGo">신청</button></div></div></div>
    <div class="att-ot att-lv" id="attLv" hidden><div class="att-row"><span>근무 상태</span><select class="sy-sel" id="attLvK" aria-label="근무 상태"></select></div>
      <div class="att-lvrng" id="attLvRng" hidden></div>
      <div class="att-row" id="attLvTR" hidden><span>시간</span><div class="att-ott" id="attLvT1"></div><i>~</i><div class="att-ott" id="attLvT2"></div></div>
      <div class="att-row" id="attLvMR" hidden><span>메모</span><input id="attLvMemo" maxlength="60" data-ime="ko" autocomplete="off" aria-label="메모"></div>
      <p class="att-err" id="attLvErr"></p><div class="att-go" id="attLvGoR" hidden><button type="button" class="btn primary" id="attLvGo">바꾸기</button></div></div>
    <div class="att-row" id="attWhyRow" hidden><span>사유 *</span><select class="sy-sel" id="attWhy"></select></div>
    <div class="att-row" id="attEtcRow" hidden><span></span><input id="attEtc" maxlength="60" placeholder="사유를 적어 주세요" data-ime="ko" autocomplete="off"></div>
    <p class="att-err" id="attErr"></p>
    <div class="att-btns win-top"><button type="button" class="btn primary" id="attSave">저장</button></div></section>`;
  document.body.appendChild(M);
  const q=s=>M.querySelector(s); let cur={name:ME, d:''}, base='', punchT='';
  const snap=()=>JSON.stringify([q('#attIn').value.trim(), q('#attOut').value.trim()]);
  //  출근 · 퇴근을 고치거나 퇴근을 초기화하면 사유를 꼭 적음 (2026-12-02 운영팀 「퇴근찍기를 다르게 한 사람 · 수정 및 초기화 · 사유를 무조건」 · 「출근을 사용자가 변경할 때에는 사유」)
  //  사유는 고르기 (2026-12-02 운영팀 「퇴근 시간 변경, 출근 시간 변경 사유도 우선 드롭다운으로」) — 무엇을 고쳤는지(출근 · 퇴근 · 퇴근 초기화)에 맞는 것만 · 「기타」는 직접 적기
  const whyOpts=()=>{ const [i0, o0]=JSON.parse(base||'["",""]'), [i1, o1]=JSON.parse(snap()), L=[];
    if(i1!==i0 && !(!i0 && i1===DEF(cur.name, cur.d).in && o1)) L.push(...ATT_WHY.in);   // 퇴근만 넣어 출근이 08:00 으로 저절로 들어간 것은 출근 고침으로 치지 않음
    if(o1!==o0) L.push(...(o0 && !o1 ? ATT_WHY.clr : !o0 && o1===punchT && band(o1) ? ATT_WHY[band(o1)] : ATT_WHY.out));   // 「퇴근 찍기」가 17시 전 · 19시 뒤 → 이른 · 늦은 퇴근 사유
    return [...new Set(L), ATT_ETC]; };
  const dirty=()=>{ const ch=snap()!==base; q('#attSave').classList.toggle('dirty', ch); q('#attWhyRow').hidden=!ch; q('#attOutClr').hidden=true;
    const s=q('#attWhy'), L=ch ? whyOpts() : [], v=s.value;
    if(s.dataset.k!==L.join('|')){ s.dataset.k=L.join('|'); s.innerHTML=`<option value="">고르세요</option>${L.map(x=>`<option${x===v ? ' selected' : ''}>${esc(x)}</option>`).join('')}`; }
    q('#attEtcRow').hidden = !ch || s.value!==ATT_ETC;
    q('#attInBox').classList.toggle('done', !!q('#attIn').value.trim()); q('#attOutBox').classList.toggle('done', !!q('#attOut').value.trim()); };
  const clk=()=>{ const t=new Date(), p=n=>String(n).padStart(2,'0'); return `${p(t.getHours())}:${p(t.getMinutes())}<small>:${p(t.getSeconds())}</small>`; };
  setInterval(()=>{ const c=q('#attNow'); if(!M.hidden && !c.hidden) c.innerHTML=clk(); }, 1000);
  //  「?」 설명 — 지금 설정 값(근무일정표 설정의 기본 출근 · 퇴근)으로 씀
  const hm=m=>`${String(Math.floor(((m%1440)+1440)%1440/60)).padStart(2,'0')}:${String(((m%60)+60)%60).padStart(2,'0')}`;
  const helpText=()=>{ const D=DEF(), i=tm(D.in);
    return `<p><b>출근</b></p><ul><li>그날 처음 운영 시스템을 열면 저절로 적힙니다 (근무표에 근무인 날 · 새벽 4시부터).</li><li>${hm(i+LATE_MIN)}까지 들어오면 ${D.in}(내 근무유형의 출근 시각)으로 적힙니다.</li><li>그 뒤에 처음 들어오면 「계약대로 출근」 인지 「늦게 출근」(시각 · 사유) 인지 묻습니다.</li><li>근무표에 쉬는 날인데 들어오면 출근했는지(휴일 근무) 묻습니다.</li><li>「출근 찍기」 단추도 같습니다.</li><li>출근하지 않았는데 적혔으면 「출근 안 함」을 누릅니다.</li></ul>`
      + `<p><b>추가 근무</b></p><ul><li>퇴근은 계약 시각으로 봅니다. 늦게 퇴근했으면 「추가 근무 신청」 을 남기면, 팀장 · 근태 관리자가 월말에 근무일정표 「월별 근태 관리」 에서 모아 승인합니다.</li></ul>`
      + `<p><b>고치기</b></p><ul><li>출근 칸을 누르면 시각을 고를 수 있고, 고치면 사유를 골라 저장합니다. 수정 기록에 남습니다.</li></ul>`
      + `<p><b>내 출근 시각</b> — 오늘 ${D.in}</p><ul><li>근무일정표에서 그날 이름표에 넣은 시각 → 내 근무유형 → 기본 ${BASE().in} 순서입니다.</li></ul>`; };
  SY.help(q('#attHelpBtn'), helpText);   // ? 에 올리면 · 누르면 공통 말풍선 (헌법 열하나)
  //  근태 설정 (2026-12-04 운영팀 「출근찍기 시간을 개인이 자신에 맞게 · 기본은 8시 출근 6시 퇴근 · 설정에서 수정」): 근태 창의 톱니 · 주소 #att-set → 공통 설정 창(SY.settings · 헌법 열둘) 「출퇴근 시각」
  //   저장 = 사람마다 줄 attp{이름 해시} (통화 구분 「근태」) {name, in, out, log} · 「기본」(비움) = 근무일정표 설정의 기본(처음 08:00 · 18:00) · 근무표에서 그날 이름표에 넣은 시각이 이것보다 먼저 (DEF)
  //   근태 창이 다른 사람의 것을 보이는 중이면 그 사람의 설정 (근무일정표 2열에서 연 창)
  let setApi=null, setWho=ME, setBase='';
  const setSel=k=>setApi && setApi.body.querySelector(`[data-attset="${k}"]`);
  let setDef={in:'', out:''};   // 기본(근무일정표 설정) — 드롭다운에 처음부터 골라져 있고, 그대로면 「기본」(비움)으로 봄 (2026-12-05)
  const setRd=k=>{ const v=SY.timeRead(setSel(k)); return v===setDef[k] ? '' : v; };
  const setSnap=()=>JSON.stringify([setRd('in'), setRd('out')]);
  const setDirty=()=>{ if(setApi) setApi.win.querySelector('[data-attsetsave]').classList.toggle('dirty', setSnap()!==setBase); };
  async function setOpen(name){ setWho=String(name||ME); try{ await pull(); }catch(_){}
    const B=BASE(), P=prefOf(setWho); setDef={in:B.in, out:B.out};
    setApi=SY.settings({id:'attSetWin', title: setWho===ME ? '근태 설정' : `근태 설정 · ${setWho}`, top:'<button type="button" class="btn primary" data-attsetsave>저장</button>',
      sections:[{key:'time', label:'출퇴근 시각', html:`<div class="att-srow"><span>출근</span>${SY.timeSel(P.in, {attrs:'data-attset="in"', def:B.in, label:'출근'})}</div>`
        + `<div class="att-srow"><span>퇴근</span>${SY.timeSel(P.out, {attrs:'data-attset="out"', def:B.out, label:'퇴근'})}</div><p class="att-err" data-attseterr></p>`}]});
    setBase=setSnap(); setDirty(); setApi.open('time'); }
  document.addEventListener('change', e=>{ if(e.target.closest && e.target.closest('#attSetWin')) setDirty(); });
  document.addEventListener('click', async e=>{ const b=e.target.closest && e.target.closest('#attSetWin [data-attsetsave]'); if(!b || !setApi) return;
    const er=m=>{ setApi.body.querySelector('[data-attseterr]').textContent=m||''; }, [i, o]=JSON.parse(setSnap()); er('');
    if(setSnap()===setBase){ setApi.close(); return; }
    { const B=BASE(), I=i||B.in, O=o||B.out; if(tm(O)<=tm(I)){ er('퇴근은 출근보다 늦어야 합니다.'); return; } }
    b.disabled=true;
    try{ await pull(); const id=prefId(setWho), it=items.find(x=>x.id===id && !x.deleted), h=hist(id)||{log:[]}, was=`${h.in||'기본'} ~ ${h.out||'기본'}`, at=new Date().toISOString();
      h.name=setWho; if(i) h.in=i; else delete h.in; if(o) h.out=o; else delete h.out;
      h.log=[...(h.log||[]), {at, by:ME, what:`출퇴근 시각 ${i||'기본'} ~ ${o||'기본'} (전 ${was})`}].slice(-100);
      const item={...(it||{}), id, callType:TYPE, saved:(it && it.saved)||at, takenBy:(it && it.takenBy)||ME, owner:'', summary:`근태 설정 ${setWho}`, history:JSON.stringify(h)};
      delete item.date; delete item.org;
      await SY.call({action:'put', item}); if(SY.live && SY.live.post) SY.live.post({t:'put', item});
      const k=items.findIndex(x=>x.id===id); if(k>=0) items[k]=item; else items.push(item);
      setBase=setSnap(); setDirty(); setApi.close(); paint(); if(!M.hidden) fill(); document.dispatchEvent(new CustomEvent('sy-att', {detail:{name:setWho}})); toast('출퇴근 시각을 저장했습니다'); }
    catch(x){ er(x && x.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다: '+((x && (x.code||x.message))||'')); }
    finally{ b.disabled=false; } });
  //  근태 창 제목 옆 설정(톱니) 단추는 없앰 (2026-12-17 운영팀) — 근태 설정은 주소 index.html#att-set · syAtt.setOpen 으로만
  function fill(){ const r=recOf(cur.name, cur.d), n=seoul(), mine=cur.name===ME, td=cur.d===n.d;
    q('#attT').textContent = mine ? '근태' : `근태 · ${cur.name}`; q('#attD').textContent=dlab(cur.d)+(td ? ' 오늘' : '');
    q('#attIn').value=r.in||''; q('#attOut').value=r.out||''; q('#attIn').placeholder = r.none ? '안 함' : '--:--'; q('#attWhy').value=''; q('#attEtc').value=''; q('#attErr').textContent=''; punchT='';
    const now=td && mine; q('#attNow').hidden=!now; if(now) q('#attNow').innerHTML=clk();
    q('#attInNow').hidden = !now || !!r.in || !!r.out; q('#attOutNow').hidden = true;   // 이미 찍은 퇴근은 다시 찍지 않고 퇴근 칸에서 사유와 함께 고침 (2026-12-02)
    q('#attNone').hidden = !r.in || !!r.out;   // 출근이 찍혔는데 실제로는 출근하지 않은 날 (2026-12-04 운영팀 「출근 안함 버튼」) — 퇴근까지 찍은 날은 고치기로
    //  퇴근 = 보기만 (2026-12-17 운영팀 「캘린더를 누르면 이날 몇 시 출근 · 몇 시 퇴근인지」): 승인된 추가 근무 시각 → 적힌 퇴근 → 계약 퇴근(근무유형) · 늦게 퇴근했으면 아래 「추가 근무 신청」(팀장 승인) · 출근한 날만
    { const o=(r.ot && r.ot.st==='승인' && r.ot.out) || r.out || DEF(cur.name, cur.d).out, show=!!r.in && !r.none && (!td || seoul().t>=o); q('#attOutRo').hidden=!show;
      if(show){ q('#attOutV').textContent=o; q('#attOutRo').title = r.ot && r.ot.st==='승인' ? '추가 근무 승인' : r.out ? '적힌 퇴근' : '계약 퇴근 시각'; q('#attOutRo').classList.add('done'); } }
    otPaint(r, mine); lvPaint(mine);
    q('#attGo').hidden = q('#attInNow').hidden && q('#attOutNow').hidden && q('#attNone').hidden && q('#attOtBtn').hidden;   // 「출근 안 함」 · 「추가 근무 신청」 = 한 줄 (2026-12-17 운영팀)
    base=snap(); dirty(); }
  // ---------- 추가 근무 신청 (2026-12-17 운영팀 「퇴근은 기본적으로 계약서상 시간 · 그렇지 않으면 팀장에게 늦게 퇴근했음을 남기고 · 팀장이 그 신청이력을 보고 승인 · 머리줄 출근 단추에서 신청 · 나의 할일로 추가하지 마 · 근무집계에 쌓이고 월말에 팀장이 한번에」) ----------
  //  저장 = 그날 근태 기록 days[날짜].ot {out(신청한 퇴근), why, at, by, st:'신청'|'승인'|'반려', ok:{by, at}} — 과업 · 알림은 만들지 않음 · 승인 · 반려는 근무일정표 「근무 집계」 › 「추가 근무 신청」(js/work/02-summary.js)
  //  내 근태 창에서만 · 관리자 계정은 없음 · 신청 중이면 「신청 취소」 · 반려되면 「다시 신청」
  const OT_ST={'신청':'신청 중', '승인':'승인', '반려':'반려'};
  //  신청 줄의 「수정」 · 「취소」 = 선 그림 아이콘 단추 둘 (2026-12-17 운영팀 「신청 수정과 취소 버튼을 2개 · 글씨가 아니라 아이콘」 · ic-btn · 헌법 열) — 취소는 한 번 더 눌러 확인(빨갛게 바뀜)
  const SVG=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const IC_ED=SVG('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>'), IC_DEL=SVG('<circle cx="12" cy="12" r="9"/><path d="m15 9-6 6M9 9l6 6"/>');
  const ibs=(ed, del)=>`<span class="att-ibs"><button type="button" class="ic-btn att-ib" ${ed} title="신청 수정" aria-label="신청 수정">${IC_ED}</button><button type="button" class="ic-btn att-ib" ${del} title="신청 취소" aria-label="신청 취소">${IC_DEL}</button></span>`;
  const sureOk=b=>{ if(b.classList.contains('sure')) return true; b.classList.add('sure'); b.title='한 번 더 누르면 취소됩니다'; toast('한 번 더 누르면 신청이 취소됩니다'); return false; };
  function otPaint(r, mine){ const box=q('#attOt'), ot=r.ot, no=!mine || isAdm(); box.hidden = no || !ot; q('#attOtBtn').hidden=true; if(no) return;   // 신청 줄이 없으면 상자를 숨김 · 「추가 근무 신청」 단추는 위 「출근 안 함」 줄에 (2026-12-17)
    q('#attOtForm').hidden=true; q('#attOtErr').textContent=''; q('#attOtGo').textContent='신청';
    q('#attOtSt').innerHTML = ot ? `<span>추가 근무 <b>~ ${esc(ot.out)}</b></span><span class="st${ot.st==='승인' ? ' ok' : ot.st==='반려' ? ' no' : ''}" title="${esc(ot.ok ? `${ot.ok.by} · ${SY.atYmd(ot.ok.at)}` : `사유 ${ot.why||''}`)}">${esc(OT_ST[ot.st]||ot.st)}</span>${ot.st==='신청' ? ibs('data-attoted="1"', 'id="attOtDel"') : ''}` : '';
    q('#attOtBtn').hidden = !!ot && ot.st!=='반려'; q('#attOtBtn').textContent = ot ? '다시 신청' : '추가 근무 신청'; }
  q('#attOtBtn').onclick=()=>{ const D=DEF(cur.name, cur.d), r=recOf(cur.name, cur.d);
    q('#attOtT').innerHTML=SY.timeSel(r.ot ? r.ot.out : hm(tm(D.out)+60), {attrs:'data-attot="1"', label:'추가 근무 끝 시각', def:hm(tm(D.out)+60)});
    q('#attOtWhy').value=(r.ot && r.ot.st==='신청' && r.ot.why)||''; q('#attOtErr').textContent=''; q('#attOtForm').hidden=false; q('#attOt').hidden=false; q('#attOtBtn').hidden=true; q('#attGo').hidden = q('#attInNow').hidden && q('#attOutNow').hidden && q('#attNone').hidden; q('#attOtWhy').focus(); };
  q('#attOtGo').onclick=async()=>{ const b=q('#attOtGo'), C={...cur}, D=DEF(C.name, C.d), t=SY.timeRead(q('[data-attot]')), why=q('#attOtWhy').value.trim(), e=m=>{ q('#attOtErr').textContent=m||''; };
    if(!t){ e('퇴근 시각을 골라 주세요.'); return; }
    if(tm(t)<=tm(D.out)){ e(`계약 퇴근 ${D.out} 보다 늦은 시각을 골라 주세요.`); return; }
    if(!why){ e('사유를 적어 주세요.'); q('#attOtWhy').focus(); return; }
    b.disabled=true; e('');
    try{ await save(C.name, C.d, y=>{ y.ot={out:t, why, at:new Date().toISOString(), by:ME, st:'신청'}; }, `추가 근무 신청 ${t} (계약 ${D.out}) · 사유 ${why}`); fill(); toast('추가 근무를 신청했습니다'); }
    catch(x){ e(x && x.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다: '+((x && (x.code||x.message))||'')); }
    finally{ b.disabled=false; } };
  q('#attOtWhy').addEventListener('keydown', e=>{ if(e.key==='Enter' && !e.isComposing){ e.preventDefault(); q('#attOtGo').click(); } });
  M.addEventListener('click', e=>{ if(e.target.closest('[data-attoted]')){ q('#attOtBtn').click(); q('#attOtGo').textContent='수정'; } });   // 신청 중인 추가 근무 고치기 = 같은 칸에 지금 값 · 저장하면 다시 「신청」 상태
  M.addEventListener('click', async e=>{ const b=e.target.closest('#attOtDel'); if(!b || !sureOk(b)) return; const C={...cur}; b.disabled=true;
    try{ await save(C.name, C.d, y=>{ if(!y.ot || y.ot.st!=='신청') return false; delete y.ot; }, '추가 근무 신청 취소'); fill(); toast('신청을 취소했습니다'); }
    catch(x){ err(x && x.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다'); b.disabled=false; } });
// ▣ js/att/03-state-late.js — 근무 상태(출장 · 외근 · 반차 · 휴가) · 늦은 접속 출근 확인
  // ---------- 근무 상태 (2026-12-17 운영팀 「헤더의 출근 버튼을 눌러서 출장이랑 오전반차 이런 거 다 신청」 → 같은 날 「당일 것만 · 휴무 변경할 수 있는 것 · 근무표 이름 누르면 뜨는 창처럼」) ----------
  //  내 근태 창 · 고른 날 하루만 · 근무표 이름표 창(js/work/04 chipOpen)과 같은 「근무 상태」: 근무 · 출장 · 휴무 · 연차 · 반차 …
  //   저장 = 휴가 줄 lv{…}(통화 구분 「휴가」 · 그날 걸친 휴가가 있으면 그 줄을 고침 · 여러 날이면 그 휴가 전체) / 휴무 ↔ 근무 = 그 달 근무표 줄(work{YYYYMM}{팀})의 그날 칸에서 나를 빼거나 내 기본 구분으로 넣음 + 수정 기록
  //   (기본 구분 = 근무표 규칙의 그 요일 → 규칙의 기본 구분 → 근무 기본 · 근무일정표 chipHome 과 같은 순서) · 확정된 근무표면 사유 「근태 창에서 본인이 바꿈」
  //   근무 시각(출근 · 퇴근)을 그날만 바꾸는 것은 근무일정표에서 · 관리자 계정은 없음
  const OFFK='휴무', LV_KINDS=['출장', ...((typeof OPS_LV_KINDS!=='undefined' ? OPS_LV_KINDS : ['연차', '오전 반차', '오후 반차', '반반차', '대체 휴무', '병가', '경조 휴가', '기타']).filter(k=>k!=='출장'))];
  const lvRange=x=>x.d2 && x.d2!==x.d1 ? `${dlab(x.d1)} ~ ${dlab(x.d2)}` : dlab(x.d1);
  const myLv=d=>{ for(const it of items){ if(!it || it.deleted || it.callType!=='휴가') continue; let h=null; try{ h=JSON.parse(it.history||'null'); }catch(_){}
      if(!h || h.cancel || h.name!==ME || !h.d1) continue; const d2=h.d2 && h.d2>=h.d1 ? h.d2 : h.d1; if(h.d1<=d && d<=d2) return {...h, id:it.id, d2}; } return null; };
  const wRows=d=>{ const pre='work'+d.slice(0,7).replace('-',''), R=[];
    items.forEach(it=>{ const id=String((it && it.id)||''); if(!it || it.deleted || !id.startsWith(pre)) return; const t=id.slice(pre.length); if(t && !/^t[a-z0-9]+$/.test(t)) return; let W=null; try{ W=JSON.parse(it.history||'null'); }catch(_){} if(W) R.push({it, W}); }); return R; };
  const posIn=(W, d)=>Object.entries(((W.cells||{})[d])||{}).filter(([, L])=>(L||[]).some(x=>x && x.s===ME)).map(([p])=>p);
  const schedOf=d=>wRows(d).filter(r=>posIn(r.W, d).length);
  const posNm=id=>{ const h=hist('workcfg'), P=typeof opsWorkPos==='function' ? opsWorkPos(h||{}) : []; return ((P||[]).find(p=>p.id===id)||{}).name||'근무'; };
  let st0='', lvCur=null;
  function lvPaint(mine){ const box=q('#attLv'); box.hidden = !mine || isAdm(); if(box.hidden) return; const d=cur.d, D=DEF(cur.name, d);
    lvCur=myLv(d); st0 = lvCur ? lvCur.kind : schedOf(d).length ? '' : OFFK;
    q('#attLvK').innerHTML=`<option value="">근무</option>${[...new Set(['출장', OFFK, ...LV_KINDS, ...(lvCur ? [lvCur.kind] : [])])].map(k=>`<option${k===st0 ? ' selected' : ''}>${esc(k)}</option>`).join('')}`;
    q('#attLvT1').innerHTML=SY.timeSel((lvCur && lvCur.t1)||'', {attrs:'data-attlvt="a"', label:'출장 시작 시각', def:D.in}); q('#attLvT2').innerHTML=SY.timeSel((lvCur && lvCur.t2)||'', {attrs:'data-attlvt="b"', label:'출장 끝 시각', def:D.out});
    q('#attLvMemo').value=(lvCur && lvCur.memo)||''; q('#attLvErr').textContent=''; lvSyncF(); }
  const lvSnap=()=>{ const k=q('#attLvK').value, lv=k && k!==OFFK; return JSON.stringify([k, lv ? q('#attLvMemo').value.trim() : '', k==='출장' ? SY.timeRead(q('[data-attlvt="a"]')) : '', k==='출장' ? SY.timeRead(q('[data-attlvt="b"]')) : '']); };
  let lvBase='';
  const lvSyncF=()=>{ const k=q('#attLvK').value, lv=!!k && k!==OFFK; q('#attLvTR').hidden = k!=='출장'; q('#attLvMR').hidden=!lv;
    const rng=lvCur && lvCur.d1!==lvCur.d2 && k===lvCur.kind; q('#attLvRng').hidden=!rng; q('#attLvRng').textContent = rng ? `${lvRange(lvCur)} 전체` : '';
    if(!lvBase || q('#attLvK').dataset.d!==cur.d){ q('#attLvK').dataset.d=cur.d; lvBase=lvSnap(); } q('#attLvGoR').hidden = lvSnap()===lvBase; };
  q('#attLv').addEventListener('change', lvSyncF); q('#attLvMemo').addEventListener('input', lvSyncF);
  const putItem=async item=>{ await SY.call({action:'put', item}); if(SY.live && SY.live.post) SY.live.post({t:'put', item}); const i=items.findIndex(x=>x.id===item.id); if(i>=0) items[i]=item; else items.push(item); };
  //  근무표 그날 칸에서 나를 빼기(off) · 넣기(on) — 줄마다 수정 기록 · 확정 뒤면 사유
  async function schedSet(d, on){ const at=new Date().toISOString(), dow=new Date(d+'T00:00').getDay();
    if(!on){ for(const {it, W} of schedOf(d)){ const P=posIn(W, d); P.forEach(p=>{ W.cells[d][p]=(W.cells[d][p]||[]).filter(x=>!(x && x.s===ME)); });
        W.log=[...(W.log||[]), {at, by:ME, what:`${ME} · ${dlab(d)} ${posNm(P[0])} → 휴무 (근태 창에서)`, ...((W.fixed || Object.keys(W.fixedT||{}).length) ? {reason:'근태 창에서 본인이 바꿈'} : {}), mv:{s:ME, fd:d, fp:P[0], td:d, tp:''}}].slice(-300);
        await putItem({...it, history:JSON.stringify(W)}); } return ''; }
    const R=wRows(d).filter(r=>(r.W.staff||[]).includes(ME)); if(!R.length) return '이달 근무표에 들어 있지 않아 근무로 넣을 수 없습니다. 근무일정표에서 넣어 주세요.';
    const {it, W}=R[0], r=(W.rules||{})[ME]||{}, wm=hist('workmem'), home=(r.by && r.by[dow]) || r.pos || (wm && wm.by && wm.by[ME] && wm.by[ME].pos) || '';
    if(!home) return '기본 구분이 없어 근무로 넣을 수 없습니다. 멤버관리에서 기본 구분을 정해 주세요.';
    W.cells=W.cells||{}; W.cells[d]=W.cells[d]||{}; const L=W.cells[d][home]=W.cells[d][home]||[]; if(!L.some(x=>x && x.s===ME)) L.push({s:ME});
    W.log=[...(W.log||[]), {at, by:ME, what:`${ME} · ${dlab(d)} 휴무 → ${posNm(home)} (근태 창에서)`, ...((W.fixed || Object.keys(W.fixedT||{}).length) ? {reason:'근태 창에서 본인이 바꿈'} : {}), mv:{s:ME, fd:d, fp:'', td:d, tp:home}}].slice(-300);
    await putItem({...it, history:JSON.stringify(W)}); return ''; }
  q('#attLvGo').onclick=async()=>{ const b=q('#attLvGo'), d=cur.d, [k, memo, t1, t2]=JSON.parse(lvSnap()), e=m=>{ q('#attLvErr').textContent=m||''; };
    if(k==='출장' && t1 && t2 && (!lvCur || lvCur.d1===lvCur.d2) && tm(t2)<=tm(t1)){ e('출장 끝 시각은 시작 시각보다 늦어야 합니다.'); return; }
    b.disabled=true; e('');
    try{ await pull(); const E=myLv(d), at=new Date().toISOString(), TT=k==='출장' && t1 && t2 ? {t1, t2} : {}, lv=!!k && k!==OFFK;
      if(E){ const it=items.find(x=>x.id===E.id && !x.deleted); let h0=null; try{ h0=JSON.parse((it && it.history)||'null'); }catch(_){}
        if(h0 && !h0.cancel){ if(lv){ const g={...h0, kind:k, memo}; delete g.t1; delete g.t2;
            await putItem({...it, summary:`휴가 ${ME} ${k} ${h0.d1}`.slice(0,120), history:JSON.stringify({...g, ...TT, log:[...(h0.log||[]), {at, by:ME, what:`수정 ${h0.kind} → ${k}${TT.t1 ? ` ${t1} ~ ${t2}` : ''}${memo ? ` · ${memo}` : ''} (근태 창에서)`}]})}); }
          else await putItem({...it, history:JSON.stringify({...h0, cancel:{at, by:ME}, log:[...(h0.log||[]), {at, by:ME, what:'취소 (근태 창에서)'}]})}); } }
      else if(lv){ const id='lv'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
        await putItem({id, callType:'휴가', saved:at, takenBy:ME, owner:'', summary:`휴가 ${ME} ${k} ${d}`.slice(0,120), history:JSON.stringify({name:ME, kind:k, d1:d, d2:d, ...TT, memo, at, by:ME, cancel:null, task:'', tasks:[], log:[{at, by:ME, what:`신청 ${k} ${dlab(d)}${TT.t1 ? ` ${t1} ~ ${t2}` : ''}${memo ? ` · ${memo}` : ''} (근태 창에서)`}]})}); }
      const sch=schedOf(d).length; let m='';
      if(k===OFFK && sch) m=await schedSet(d, false); else if(k==='' && !sch) m=await schedSet(d, true);
      lvBase=''; paint(); fill(); document.dispatchEvent(new CustomEvent('sy-att', {detail:{name:ME, d}}));
      if(m) q('#attLvErr').textContent=m; else { toast(`${dlab(d)} ${k||'근무'}(으)로 바꿨습니다`); if(lv && (!E || E.kind!==k)) lvNotice(k, E && E.kind===k ? E.d1 : (E ? E.d1 : d), E ? E.d2 : d); } }
    catch(x){ e(x && x.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다: '+((x && (x.code||x.message))||'')); }
    finally{ b.disabled=false; } };
  const tpLoad=()=>{ if(!window.syTimePick && !document.querySelector('script[src*="js/timepick.js"]')){ const s=document.createElement('script'); s.src=((/\/document\//.test(location.pathname)) ? '../' : '')+'js/timepick.js?v='+(((document.querySelector('script[src*="js/menu.js"]')||{}).src||'').match(/[?&]v=([\w-]+)/)||[])[1]; document.body.appendChild(s); } };
  async function open(name, d){ cur={name:String(name||ME), d:d||seoul().d}; M.hidden=false; fill(); q('.att-win').focus(); tpLoad();
    try{ await pull(); if(!M.hidden){ const keep=snap()!==base || !q('#attOtForm').hidden || !q('#attLvGoR').hidden; if(!keep) fill(); } }catch(_){} }
  const close=()=>{ M.hidden=true; };
  q('.win-x').onclick=close;
  M.addEventListener('mousedown', e=>{ if(e.target===M) close(); });
  document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !M.hidden && !document.querySelector('.tp-pop:not([hidden])')){ e.preventDefault(); close(); } });
  //  퇴근만 넣어도 출근은 08:00 (2026-12-02 운영팀 「퇴근 시간만 입력해도 우선 출근 시간은 자동을 8시로」)
  const autoIn=()=>{ const i=q('#attIn'); if(q('#attOut').value.trim() && !i.value.trim()) i.value=DEF(cur.name, cur.d).in; };
  q('#attOut').addEventListener('change', autoIn); q('#attOut').addEventListener('blur', ()=>{ autoIn(); dirty(); });
  M.addEventListener('input', dirty); M.addEventListener('change', dirty);
  M.addEventListener('click', e=>{ const mv=e.target.closest('[data-attmv]'); if(!mv) return; cur.d=addDay(cur.d, +mv.dataset.attmv); fill(); });
  const err=m=>{ q('#attErr').textContent=m||''; };
  const fail=e=>err(e && e.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다: '+((e && (e.code||e.message))||''));
  //  출근 찍기 = 기본 출근 시각(실제 시각은 login) · 이미 있으면 창 · 기본 출근 + 30분 뒤면 묻는 창(askIn)
  async function punchIn(){ const n=seoul(); try{ await pull(); }catch(_){}
    const r=recOf(ME, n.d); if(r.in || r.out){ open(ME, n.d); return null; }
    const IN=inAt(n.t); if(!IN){ askIn(n); return null; }
    const x=await save(ME, n.d, y=>{ if(y.in || y.out) return false; y.in=IN; y.login=n.t; delete y.none; }, `출근 ${IN} (찍은 때 ${n.t})`);
    if(x){ toast(`출근 ${IN} 으로 찍었습니다`); offCheck(); } return x; }

  // ---------- 늦은 접속 출근 확인 (2026-12-04 만들고 2026-12-09 없앴던 「늦은 출근 묻기」를 2026-12-17 되살림 · 운영팀 「출근시간 +2시간 이후에 접속하면 팝업으로 계약서대로 출근한게 맞는지 아니면 어떠한 사유로 늦게 온건지 남기게」) ----------
  //  「08:00 계약대로 출근」 = 내 출근 시각으로 저장(conf — 물어서 답한 것) / 「늦게 출근」 = 시각(처음은 지금) + 사유(꼭) → 「저장」 — 사유는 그날 기록 late{why, at} · 수정 기록 log 의 fix(kind 「늦은 출근」)
  //  × 로 닫으면 그날은 다시 안 물음(출근이 안 찍힌 채 · 근무 집계에 「기록 없음」 · 「출근 찍기」 로 다시) · hw = 쉬는 날 「출근함」 에서 이어진 것(휴일 근무)
  const MI=document.createElement('div'); MI.className='att-modal'; MI.hidden=true;
  MI.innerHTML=`<section class="att-win" style="--win-top-w:70px" role="dialog" aria-modal="true" aria-labelledby="attInT" tabindex="-1"><h2 id="attInT">출근 확인</h2><button type="button" class="win-x" title="닫기" aria-label="닫기">×</button>
    <p class="att-msq" id="attInQ"></p>
    <div class="att-go col"><button type="button" class="btn primary" id="attInDef"></button><button type="button" class="btn" id="attInLate">늦게 출근</button></div>
    <div class="att-row" id="attLtRow" hidden><span>출근</span><input id="attLt" data-tp="1" inputmode="numeric" placeholder="--:--" autocomplete="off" aria-label="출근 시각"></div>
    <div class="att-row" id="attLwRow" hidden><span>사유 *</span><input id="attLw" maxlength="60" data-ime="ko" autocomplete="off" aria-label="늦은 출근 사유"></div>
    <p class="att-err" id="attInErr"></p>
    <div class="att-btns win-top" id="attLsBox" hidden><button type="button" class="btn primary" id="attLs">저장</button></div></section>`;
  document.body.appendChild(MI);
  const qi=s=>MI.querySelector(s); let ask={d:'', login:'', auto:false, t0:'', hw:false};
  const inErr=m=>{ qi('#attInErr').textContent=m||''; };
  const inDirty=()=>{ qi('#attLs').classList.toggle('dirty', !qi('#attLsBox').hidden && (!!qi('#attLw').value.trim() || qi('#attLt').value.trim()!==ask.t0)); };
  function askIn(n, auto, hw){ const D=DEF(ME, n.d).in; ask={d:n.d, login:n.t, auto:!!auto, t0:n.t, hw:!!hw};
    qi('#attInQ').textContent=`지금 ${n.t} 입니다. 오늘 출근 시각을 알려 주세요.`;
    qi('#attInDef').textContent=`${D} 계약대로 출근`;
    qi('#attLt').value=n.t; qi('#attLw').value=''; ['#attLtRow', '#attLwRow', '#attLsBox'].forEach(s=>{ qi(s).hidden=true; }); qi('#attInLate').hidden=false; inErr(''); inDirty();
    MI.hidden=false; qi('.att-win').focus(); tpLoad(); }
  const inClose=()=>{ MI.hidden=true; };
  qi('.win-x').onclick=inClose;
  MI.addEventListener('mousedown', e=>{ if(e.target===MI) inClose(); });
  document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !MI.hidden && !document.querySelector('.tp-pop:not([hidden])')){ e.preventDefault(); inClose(); } });
  MI.addEventListener('input', inDirty); MI.addEventListener('change', inDirty);
  async function inSave(t, why, b){ b.disabled=true; inErr(''); const A={...ask};
    try{ const x=await save(ME, A.d, y=>{ if(y.in || y.out) return false; y.in=t; y.login=A.login; delete y.none; if(A.auto) y.auto=1; if(A.hw){ y.hw=1; y.offOk=1; }
          if(why) y.late={why, at:new Date().toISOString()}; else y.conf=1; },
        `${why ? `출근 ${t} · 늦은 출근 · 사유 ${why}` : `출근 ${t} · 계약대로 출근이라고 답함`} (${A.auto ? '처음 접속' : '찍은 때'} ${A.login})${A.hw ? ' · 휴일 근무' : ''}`,
        why ? {fix:{d:A.d, name:ME, was:{in:'', out:''}, now:{in:t, out:''}, why, kind:'늦은 출근'}} : null);
      inClose(); if(x){ toast(`출근 ${t} 으로 적었습니다`); if(!M.hidden) fill(); } else open(ME, A.d); }
    catch(e){ inErr(e && e.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다: '+((e && (e.code||e.message))||'')); }
    finally{ b.disabled=false; } }
  qi('#attInDef').onclick=()=>inSave(DEF(ME, ask.d).in, '', qi('#attInDef'));
  qi('#attInLate').onclick=()=>{ qi('#attInLate').hidden=true; ['#attLtRow', '#attLwRow', '#attLsBox'].forEach(s=>{ qi(s).hidden=false; }); inErr(''); inDirty(); qi('#attLw').focus(); };
  qi('#attLs').onclick=()=>{ const D=DEF(ME, ask.d).in, t=normT(qi('#attLt').value), why=qi('#attLw').value.trim();
    if(!t){ inErr('시각은 10:10 처럼 적어 주세요.'); qi('#attLt').focus(); return; }
    if(tm(t)<=tm(D)){ inErr(`${D} 보다 늦은 시각을 적어 주세요.`); qi('#attLt').focus(); return; }
    if(!why){ inErr('늦은 출근은 사유를 꼭 적어 주세요.'); qi('#attLw').focus(); return; }
    inSave(t, why, qi('#attLs')); };
  qi('#attLw').addEventListener('keydown', e=>{ if(e.key==='Enter' && !e.isComposing){ e.preventDefault(); qi('#attLs').click(); } });

// ▣ js/att/04-off-auto-leave.js — 출근 안 함 · 쉬는 날 출근 확인 · 자동 출근 · 휴가를 넣으면 근태 관리자에게 보고 창 · 끝
  // ---------- 출근 안 함 · 쉬는 날 출근 확인 (2026-12-04 운영팀 「출근을 안 한건데 찍혔을 수도 · 출근 안함 버튼」 · 「근태 스케줄에는 휴무인데 출근찍기가 된 사람에게 출근한게 맞는지 확인하는 팝업 · 출근 안함인데 사이트를 확인한건지 아니면 출근을 했는데 아직 근태스케줄을 못 바꾼건지」) ----------
  //  출근 안 함 = 그날 출근(in · login · auto)을 지우고 none{by, at, was} 를 남김 → 그날 자동 출근 · 로그인 출근 · 퇴근 찍기 과업이 다시 생기지 않음 · 나중에 출근 · 퇴근을 찍으면 none 은 빠짐
  //  쉬는 날 출근 확인 = 근무표에 그날 근무가 없거나 하루 휴가인데 내 출근이 찍혀 있으면(퇴근 전 · 아직 답하지 않음) 묻는 창 — 「출근함」 = 나의 할일 「근무표 변경」 과업(아래 · 다시 안 물음) / 「출근 안 함」 = 위와 같음 · × = 이 브라우저에서 그날 다시 안 물음
  const MN=document.createElement('div'); MN.className='att-modal'; MN.hidden=true;
  MN.innerHTML=`<section class="att-win" style="--win-top-w:110px" role="dialog" aria-modal="true" aria-labelledby="attNT" tabindex="-1"><h2 id="attNT"></h2><button type="button" class="win-x" title="닫기" aria-label="닫기">×</button>
    <p class="att-msq" id="attNQ"></p>
    <div class="att-go col" id="attNOff"><button type="button" class="btn primary" id="attNNo">출근 안 함 · 사이트만 봄</button><button type="button" class="btn primary" id="attNYes">출근함 · 근무표를 아직 못 바꿈</button></div>
    <p class="att-err" id="attNErr"></p>
    <div class="att-btns win-top" id="attNOne"><button type="button" class="btn primary" id="attNGo">출근 안 함</button></div></section>`;
  document.body.appendChild(MN);
  const qn=s=>MN.querySelector(s); let nCur={name:ME, d:'', off:''};
  const nClose=()=>{ if(!MN.hidden && nCur.off){ try{ localStorage.setItem('sy_att_off', nCur.d+'|'+ME); }catch(_){} } MN.hidden=true; };
  qn('.win-x').onclick=nClose;
  MN.addEventListener('mousedown', e=>{ if(e.target===MN) nClose(); });
  document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !MN.hidden){ e.preventDefault(); e.stopImmediatePropagation(); nClose(); } }, true);
  //  pre = 아직 출근이 안 찍힌 채로 묻기 (쉬는 날 그날 처음 사이트를 열 때 · offAsk · 2026-12-04 운영팀 「쉬는 날에도 저절로 물어 줘」)
  function nShow(name, d, off, pre){ const r=recOf(name, d); nCur={name, d, off:off||'', pre:!!pre}; qn('#attNErr').textContent='';
    qn('#attNT').textContent = off ? '출근 확인' : '출근 안 함';
    qn('#attNQ').textContent = pre ? `근무표에는 ${dlab(d)}이 ${off}로 되어 있습니다. 오늘 출근했나요?`
      : off ? `근무표에는 ${dlab(d)}이 ${off}로 되어 있는데 출근 ${r.in||''}이 찍혔습니다. 출근한 게 맞나요?`
      : `${name!==ME ? `${name}의 ` : ''}${dlab(d)} 출근 ${r.in||''}을 지우고 출근 안 함으로 둘까요?`;
    qn('#attNOff').hidden=!off; qn('#attNOne').hidden=!!off; MN.hidden=false; qn('.att-win').focus(); }
  async function nRun(fn, what, msg, b){ b.disabled=true; qn('#attNErr').textContent=''; const C={...nCur};
    try{ const x=await save(C.name, C.d, fn, what); MN.hidden=true; if(x){ toast(msg); if(!M.hidden) fill(); } else open(C.name, C.d); }
    catch(e){ qn('#attNErr').textContent = e && e.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다: '+((e && (e.code||e.message))||''); }
    finally{ b.disabled=false; } }
  const noneFn=y=>{ if(!y.in || y.out) return false; y.none={by:ME, at:new Date().toISOString(), was:y.in}; ['in', 'login', 'auto', 'offOk', 'fix', 'hw', 'late', 'conf'].forEach(k=>{ delete y[k]; }); };
  const noneGo=b=>{ const r=recOf(nCur.name, nCur.d);
    if(nCur.pre){ nRun(y=>{ if(y.in || y.out) return false; y.none={by:ME, at:new Date().toISOString(), was:''}; }, `출근 안 함 (근무표 ${nCur.off} · 처음 접속 ${seoul().t} · 사이트만 봄)`, '출근 안 함으로 두었습니다', b); return; }   // 아직 안 찍힌 날 = 「출근 안 함」만 남김
    nRun(noneFn,`출근 안 함 (찍혔던 출근 ${r.in||'-'}${nCur.off ? ` · 근무표 ${nCur.off} · 사이트만 봄` : ''})${nCur.name!==ME ? ` (${nCur.name})` : ''}`, '출근 안 함으로 두었습니다', b); };
  qn('#attNGo').onclick=()=>noneGo(qn('#attNGo'));
  qn('#attNNo').onclick=()=>noneGo(qn('#attNNo'));
  //  「출근함 · 휴일 근무」 (2026-12-17 되살림 · 예전 「출근함 · 근무표를 아직 못 바꿈」 + 나의 할일 「근무표 변경」 과업은 만들지 않음 — 운영팀 「나의 할일로 추가하지 마」 · 근무 집계에 「휴일근무」 로 보임)
  //   아직 출근이 안 찍힌 채로 물은 것(pre)이면 이어서 출근을 적음 — 근무일과 같은 셈: 내 출근 + 2시간까지 = 내 출근 시각 · 그 뒤 = 출근 시각을 묻는 창(askIn) / 이미 찍힌 것이면 hw · offOk 만 남김
  qn('#attNYes').textContent='출근함 · 휴일 근무';
  qn('#attNYes').onclick=async()=>{ const b=qn('#attNYes'), C={...nCur}; b.disabled=true; qn('#attNErr').textContent='';
    try{ try{ localStorage.setItem('sy_att_off', C.d+'|'+ME); }catch(_){}
      if(C.pre){ const n=seoul(), IN=inAt(n.t); if(!IN){ MN.hidden=true; askIn(n, true, true); return; }
        const x=await save(ME, C.d, y=>{ if(y.in || y.out) return false; y.in=IN; y.login=n.t; y.auto=1; y.hw=1; y.offOk=1; delete y.none; }, `출근 ${IN} (처음 접속 ${n.t} · 근무표 ${C.off} · 휴일 근무)`);
        MN.hidden=true; toast(x ? `출근 ${IN} 으로 적었습니다 · 휴일 근무` : '이미 출근이 있습니다'); return; }
      await save(C.name, C.d, y=>{ if(!y.in) return false; y.hw=1; y.offOk=1; }, `휴일 근무 (근무표 ${C.off} · 출근 ${recOf(C.name, C.d).in||'-'})`);
      MN.hidden=true; toast('휴일 근무로 두었습니다'); }
    catch(e){ qn('#attNErr').textContent = e && e.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다: '+((e && (e.code||e.message))||''); }
    finally{ b.disabled=false; } };
  //  쉬는 날인데 출근이 찍혀 있으면(첫 화면 로그인 · 출근 찍기) 출근했는지 묻기 / 쉬는 날 그날 처음 사이트를 열면(출근 · 출근 안 함이 없을 때) 묻기 — × = 이 브라우저에서 그날 다시 안 물음(sy_att_off)
  //   켜기 · 끄기 = 자동 알림 attoff (근무일정표 머리줄 「알림」) · 과업 알림 작은 창(?alert=1)에서는 안 물음 · 관리자 계정은 안 물음
  const offSeen=d=>{ let v=''; try{ v=localStorage.getItem('sy_att_off')||''; }catch(_){} return v===d+'|'+ME; };
  function offCheck(){ if(isAdm() || !autoOn('attoff')) return; const n=seoul(), r=recOf(ME, n.d);
    if(!r.in || r.out || r.none || r.hw || r.offOk || !MN.hidden || !MI.hidden || offSeen(n.d) || /[?&]alert=1/.test(location.search)) return;
    const why=offWhy(n.d); if(why) nShow(ME, n.d, why); }
  function offAsk(n){ if(isAdm() || !autoOn('attoff') || !MN.hidden || !MI.hidden || offSeen(n.d) || /[?&]alert=1/.test(location.search)) return false;
    const why=offWhy(n.d); if(!why) return false; nShow(ME, n.d, why, true); return true; }
  q('#attNone').onclick=()=>nShow(cur.name, cur.d, '');
  q('#attInNow').onclick=async()=>{ const b=q('#attInNow'); b.disabled=true; err('');
    try{ const x=await punchIn(); if(x && !M.hidden) fill(); } catch(e){ fail(e); } finally{ b.disabled=false; } };
  q('#attOutClr').onclick=()=>{ q('#attOut').value=''; dirty(); q('#attWhy').focus(); };
  q('#attEtc').addEventListener('keydown', e=>{ if(e.key==='Enter' && !e.isComposing){ e.preventDefault(); q('#attSave').click(); } });   // 퇴근 초기화 = 퇴근 칸을 비움 → 사유 적고 저장 (그러면 나의 할일 「퇴근 찍기」가 다시 생김)
  q('#attSave').onclick=async()=>{ if(snap()===base){ close(); return; } const vo=q('#attOut').value.trim(), vi=q('#attIn').value.trim() || (vo ? DEF(cur.name, cur.d).in : ''), ti=vi ? normT(vi) : '', to=vo ? normT(vo) : '';
    if(ti===null || to===null){ err('시각은 18:30 처럼 적어 주세요.'); return; }
    const sel=q('#attWhy').value, etc=q('#attEtc').value.trim(), why = sel===ATT_ETC ? etc : sel;
    if(!sel){ err('사유를 골라 주세요.'); q('#attWhy').focus(); return; }
    if(!why){ err('사유를 적어 주세요.'); q('#attEtc').focus(); return; }
    const b=q('#attSave'), C={...cur}; b.disabled=true; err(''); let w0={};
    //  수정 기록(log)에 고친 것을 따로 남김 — 근무일정표 「고침 사유」(관리자가 모아 봄 · js/work.js fixOpen)가 읽음
    try{ await save(C.name, C.d, x=>{ w0={in:x.in||'', out:x.out||''}; const was=`${x.in||'-'} → ${x.out||'-'}`; if(ti) x.in=ti; else delete x.in; if(to) x.out=to; else delete x.out; delete x.auto; if(ti || to) delete x.none; x.fix={by:ME, at:new Date().toISOString(), was, why}; }, `고침 출근 ${ti||'-'} · 퇴근 ${to||'-'}${C.name!==ME ? ` (${C.name})` : ''} · 사유 ${why}`,
        ()=>({fix:{d:C.d, name:C.name, was:w0, now:{in:ti||'', out:to||''}, why, kind: sel===ATT_ETC ? '기타' : sel}}));
      close(); toast('저장했습니다'); }
    catch(e){ fail(e); } finally{ b.disabled=false; } };

  // ---------- 자동 출근 ----------
  //  2026-12-09 운영팀 「퇴근찍기 없애기 · 알림과 관련된 것은 모두 삭제」: 「퇴근을 찍지 않은 날」 · 늦은 출근 묻기 · 쉬는 날 출근 확인 창과 「근무표 변경」 과업을 없앰 — 자동 출근은 묻지 않고 조용히 적기만 (쉬는 날 · 하루 휴가 · 관리자 계정은 적지 않음)
  async function auto(){ const n=seoul(), K='sy_att_auto', tag=n.d+'|'+ME; let v=''; try{ v=localStorage.getItem(K)||''; }catch(_){}
    await pull(); paint(); if(isAdm()) return;
    offCheck();   // 쉬는 날인데 이미 출근이 찍힌 경우 (첫 화면 로그인 출근 등)
    if(v===tag || n.h<4) return;
    const mark=()=>{ try{ localStorage.setItem(K, tag); }catch(_){} }, r=recOf(ME, n.d);
    if(r.in || r.out || r.none){ mark(); return; }
    //  쉬는 날 · 하루 휴가: 적지 않고 출근했는지 묻기(offAsk · 2026-12-17 되살림) · 묻지 않았으면 「오늘은 끝」으로 기억하지 않음 — 그날 근무표가 뒤에 채워지거나 바뀌면 다음에 열 때 적히게 (2026-12-10)
    if(!workToday(n.d)){ if(offAsk(n)) mark(); return; }
    //  내 출근 + 2시간 뒤 첫 접속 = 묻는 창 (2026-12-17 되살림 · × 로 닫으면 그날은 다시 안 물음 · 「출근 찍기」로 다시) — 묻는 창을 꺼 두면(자동 알림 attlate) 예전처럼 들어온 시각으로 적음
    let IN=inAt(n.t); if(!IN){ if(autoOn('attlate') && !/[?&]alert=1/.test(location.search)){ mark(); if(MI.hidden && MN.hidden) askIn(n, true); return; } IN=n.t; }
    await save(ME, n.d, x=>{ if(x.in || x.out) return false; x.in=IN; x.login=n.t; x.auto=1; }, `출근 ${IN} (처음 접속 ${n.t} · 자동)`); mark(); }
  // ---------- 휴가를 넣으면 「근태 관리자에게 보고」 창 (2026-12-17 운영팀 「개인이 연차나 휴가를 등록하는 경우 근태 관리자에게 해당 사안을 꼭 보고하라는 팝업」) ----------
  //  본인이 자기 휴가(출장 · 근무 · 휴무 말고 · 연차 · 반차 · 병가 …)를 새로 넣거나 종류 · 날짜를 바꿨을 때 — 근태 창 「근무 상태」 · 근무일정표 이름표 창(js/work/03-leave.js lvPut) · 근태 관리자 = 내 팀들의 근태 관리자(근무일정표 설정 attAdminsBy · 없으면 attAdmins)
  const MR=document.createElement('div'); MR.className='att-modal'; MR.hidden=true;
  MR.innerHTML=`<section class="att-win att-rpt" role="dialog" aria-modal="true" aria-labelledby="attRT" tabindex="-1"><h2 id="attRT">근태 관리자에게 보고</h2>
    <p class="att-msq" id="attRQ"></p><div class="att-go"><button type="button" class="btn primary" id="attRGo">확인</button></div></section>`;
  document.body.appendChild(MR);
  const admOf=()=>{ const c=hist('workcfg')||{}, tH=hist(SY_TEAM.ID), T=tH ? SY_TEAM.of(tH, ME) : [], L=[]; T.forEach(t=>L.push(...SY.names((c.attAdminsBy||{})[t]||''))); if(!L.length) L.push(...SY.names(c.attAdmins||'')); return [...new Set(L)].filter(n=>n!==ME); };
  function lvNotice(kind, d1, d2){ if(!kind || kind==='출장' || kind===OFFK || isAdm()) return; const rng=d2 && d2!==d1 ? `${dlab(d1)} ~ ${dlab(d2)}` : dlab(d1);
    rShow(`<b>${esc(kind)}</b> · ${esc(rng)} 을(를) 등록했습니다.`); }
  //  근무표를 바꾼 것(근무일정표 1열 끌어 옮기기 등 · 근태 관리자가 아닌 사람이 했을 때)도 같은 창 — what = 수정 기록의 글 (2026-12-17)
  function report(what){ if(isAdm()) return; rShow(`근무표를 바꿨습니다 — <b>${esc(what)}</b>`); }
  function rShow(head){ const A=admOf(); MR.querySelector('#attRQ').innerHTML=`${head}<br>근태 관리자${A.length ? `(<b>${esc(A.join(', '))}</b>)` : ''}에게 꼭 보고해 주세요.`;
    MR.hidden=false; MR.querySelector('#attRGo').focus(); }
  const rClose=()=>{ MR.hidden=true; };
  MR.querySelector('#attRGo').onclick=rClose;   // 「확인」 하나만 (2026-12-17 운영팀 · × 없음 · Esc 도 확인과 같음)
  document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !MR.hidden){ e.preventDefault(); e.stopImmediatePropagation(); rClose(); } }, true);
  window.syAtt={open, lvNotice, report, rec:recOf, idOf, pull, def:DEF, base:BASE, pref:prefOf, setOpen, band, WHY:ATT_WHY, ETC:ATT_ETC, punch:k=>k==='in' ? punchIn() : Promise.resolve(null), get IN(){ return DEF().in; }};
  //  나의 할일 · 첫 화면 오늘까지 · 과업 알림의 「출근 찍기」 · 「퇴근 찍기」 (js/opslib.js opsAttTasks · 2026-12-01): 이름 · 「열기」 = 이 창 / 거기서 찍으면 머리줄도 바로
  document.addEventListener('click', e=>{ if(e.target.closest && e.target.closest('[data-attgo]')){ e.preventDefault(); open(ME, seoul().d); } });
  document.addEventListener('sy-att', ()=>{ pull().then(paint).catch(()=>{}); });
  //  주소 index.html#att (어느 화면이든 #att) = 근태 창 — 나의 할일 · 과업 알림의 「근태」 단추가 그 화면 밖에서 여는 길 (2026-12-01 · 헌법 여덟)
  //  #att-set = 근태 설정 (내 출퇴근 시각 · 2026-12-04 · 자동 알림 모아보기의 「설정 열기」)
  const hashAtt = () => { const h=location.hash; if(h!=="#att" && h!=="#att-set") return; history.replaceState(null, "", location.pathname+location.search); if(h==="#att-set") setOpen(ME); else open(ME, seoul().d); };
  window.addEventListener('hashchange', hashAtt); setTimeout(hashAtt, 0);
  if(SY.live && SY.live.on) SY.live.on(m=>{ if(m && m.item && /^att/.test(m.item.id)){ const i=items.findIndex(x=>x.id===m.item.id); if(i>=0) items[i]=m.item; else items.push(m.item); paint(); } });
  auto().catch(()=>{});
  document.addEventListener('visibilitychange', ()=>{ if(document.visibilityState==='visible') auto().catch(()=>{}); });   // 밤새 열어 둔 화면도 다음 날 아침에
})();
