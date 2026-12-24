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

