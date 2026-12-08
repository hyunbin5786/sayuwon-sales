// 근태 — 출근 · 퇴근 찍기 (2026-12-01 운영팀 요청: 구글 「팀 근태 보드」에서 출근 찍기 · 퇴근 찍기만 옮김 · 다른 기능은 나중에) — js/menu.js 가 로그인한 모든 화면에서 불러옴
//  저장: 공유 기록(calls) 사람마다 · 달마다 한 줄 id att{YYYYMM}{이름 해시} (통화 구분 「근태」) {name, ym, days:{날짜:{in, out, auto}}, log:[{at, by, what}]}
//   한 사람의 줄은 주로 그 사람만 고치므로 아침에 여럿이 같이 들어와도 서로의 기록을 덮지 않음 · 저장 직전 최신을 받아 그 위에
//  자동 출근 (운영팀 「처음 접속하면 출근」 · 「그날 처음 로그인했을 때 출근」): 그날 처음 운영 시스템을 열면(어느 화면이든 · 로그인해 둔 채 들어와도 · 새벽 4시부터 · 2026-12-01 밤 낮 12시 제한 없앰) 그 시각으로 출근 · 첫 화면 로그인 단추로 들어오면 js/portal.js 가 그 시각으로
//   · 근무일정표에 그 달 근무표가 있고 내가 근무자이면, 그날 근무인 날만 (쉬는 날 휴대폰으로 근무표를 봐도 찍히지 않게) · 이미 출근이나 퇴근이 있으면 안 찍음 · 한 브라우저에서 하루 한 번만 살핌
//  퇴근 (운영팀 「중요한 것은 퇴근시간 · 출근찍기를 안 해도 퇴근찍기」): 머리줄 「퇴근 찍기」 → 창의 「퇴근 찍기」 = 지금 시각 · 출근 기록이 없어도 됨
//  고치기: 창에서 날짜를 옮겨 출근 · 퇴근 시각을 고쳐 저장 — 누구의 것이든 (운영팀 「다 수정할 수 있도록 · 금지 권한은 나중에」) · 모두 log 에 남음
//  2026-12-02 운영팀: 자동 출근은 실제 시각이 아니라 08:00(ATT_IN)으로 적고 실제 들어온 시각은 login 에 · 고치기(출근 · 퇴근)와 퇴근 「초기화」는 사유를 꼭 적음(fix.why · log) · 이미 찍은 퇴근은 「퇴근 찍기」로 다시 찍지 않음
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
  const DEF=(name, d)=>{ name=name||ME; d=d||seoul().d; const B=BASE(), P=prefOf(name), O=dayOv(name, d); return {in:O.in||P.in||B.in, out:O.out||P.out||B.out}; };
  //  출근으로 적을 시각 (2026-12-04 운영팀 「7시반~8시반 사이에 접속하면 그냥 8시 · 그 이후면 8시인지 그 이후인지 묻는 팝업 · 8시 이후면 사유를 꼭」 · 예전 2026-12-03 「9시 넘으면 지금 시각」을 바꿈):
  //   내 출근 + 30분(처음 08:30)까지는 내 출근 시각(그 전도 지금처럼) · 그 뒤면 null → 묻는 창(askIn) — 출근 찍기 · 자동 출근 · js/opslib.js opsAttInAt 과 같은 셈 (오늘 · 나)
  const inLate=t=>tm(t) > tm(DEF().in)+30;
  const inAt=t=>inLate(t) ? null : DEF().in;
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
  const isAdm=()=>{ const h=hist(SY_TEAM.ID); return h ? SY_TEAM.isAdmin(h, ME) : SY_TEAM.admin(); };   // 관리자 계정인가 — 방금 받은 팀 자료(teamdb)로 · 아직 못 받았으면 이 브라우저가 기억한 것
  const recOf=(name, d)=>{ const h=hist(idOf(name, d)); return (h && h.days && h.days[d]) || {}; };
  //  최신을 받아 그 사람 · 그날 기록을 fn 으로 바꿔 저장 (fn 이 false 면 저장 안 함)
  async function save(name, d, fn, what, extra){ await pull(); const id=idOf(name, d), it=items.find(x=>x.id===id && !x.deleted), h=hist(id)||{name, ym:d.slice(0,7), days:{}, log:[]};
    h.days=h.days||{}; const r={...(h.days[d]||{})}; if(fn(r)===false) return null;
    if(!r.in && !r.out && !r.none) delete h.days[d]; else h.days[d]=r;   // none = 「출근 안 함」 (2026-12-04) — 그날 다시 자동 출근하지 않게 남김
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
  st.textContent=`header .att-hd{flex:none;display:inline-flex;align-items:center;gap:8px;height:30px;box-sizing:border-box;margin-left:6px;padding:0 3px 0 10px;background:var(--card);border-radius:var(--r-8);box-shadow:var(--shadow-1)}
header .att-hd:has(> .att-hin[hidden]){padding-left:3px}
header .att-hin{flex:none;background:none;border:0;padding:0;color:var(--muted);font:500 var(--fs-13) var(--sans);cursor:pointer;white-space:nowrap;font-variant-numeric:tabular-nums}
header .att-hin b{font-weight:700;margin-left:4px;color:var(--pine)}
header .att-hin:hover b{text-decoration:underline}
header .att-hin[hidden]{display:none}
header .att-hbtn{flex:none;height:24px;display:inline-flex;align-items:center;padding:0 10px;border:0;background:var(--pine);color:var(--white);border-radius:var(--r-6);font:700 var(--fs-13) var(--sans);cursor:pointer;white-space:nowrap;font-variant-numeric:tabular-nums}
header .att-hbtn:hover{background:var(--green-27)}
header .att-hbtn.done{background:var(--pine-soft);color:var(--pine);font-weight:600}
header .att-hbtn.done:hover{background:var(--green-86)}
.att-modal{position:fixed;inset:0;z-index:1600;background:var(--overlay);display:flex;align-items:flex-start;justify-content:center;padding:80px 16px;overflow:auto}
.att-modal[hidden]{display:none}
.att-win{position:relative;width:100%;max-width:380px;background:var(--card);border:1px solid var(--line);border-radius:var(--r-10);padding:16px;box-shadow:var(--shadow-4);outline:none;font:var(--fs-14) var(--sans);color:var(--ink)}
.att-win h2{margin:0 0 12px;padding-right:36px;font:600 var(--fs-16) var(--serif)}
.att-win h2.sy-ttl .att-setbtn{margin:-6px 0 -6px 2px}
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
.att-ios{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.att-io{display:flex;flex-direction:column;align-items:center;gap:2px;min-width:0;padding:8px 6px;background:var(--card-2);border:1px solid var(--line);border-radius:var(--r-8)}
.att-io > span{font-size:var(--fs-12);color:var(--muted)}
.att-io input{width:100%;max-width:120px;box-sizing:border-box;height:var(--field-h);border:1px solid transparent;border-radius:var(--r-7);background:none;padding:0 4px;text-align:center;font:700 var(--fs-20) var(--sans);color:var(--muted);font-variant-numeric:tabular-nums}
.att-io input:hover{border-color:var(--line);background:var(--white)}
.att-io input:focus{outline:none;border-color:var(--pine);background:var(--white)}
.att-io.done{background:var(--pine-soft);border-color:var(--pine-soft)}
.att-io.done > span,.att-io.done input{color:var(--pine)}
.att-io .btn[hidden]{display:none}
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
@media (max-width:700px){ .att-modal{padding:12px 8px;align-items:center;align-items:safe center} .att-win{max-width:none} .att-btns .btn{flex:1}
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

  // ---------- 머리줄 단추 ----------
  //  2026-12-03 운영팀 「헤더에 출근 시간을 적어주고 그 옆에 퇴근찍기 버튼 · 근태의 내용도 헤더에」: 「출근 08:00」(출근이 있을 때 · 누르면 근태 창) + 「퇴근 찍기」(찍었으면 「퇴근 18:02」 · 누르면 근태 창)
  const hd=document.querySelector('header'), hw=document.createElement('span'); hw.className='att-hd';
  hw.innerHTML='<button type="button" class="att-hin" hidden></button><button type="button" class="att-hbtn">퇴근 찍기</button>';
  const hin=hw.querySelector('.att-hin'), hb=hw.querySelector('.att-hbtn');
  if(hd){ const after=['.smenu-my', '[data-mypop]', '#myOpenBtn', '.me', '.sys-me'].map(s=>hd.querySelector(s)).find(Boolean); if(after) after.after(hw); else hd.appendChild(hw); }   // 「나의 할일」 바로 뒤 (휴대폰 머리줄에서는 숨김 — 아래 첫 화면 캘린더 위 줄)
  //  휴대폰(폭 700 아래 · 2026-12-03 운영팀 「출근찍기랑 퇴근찍기는 모바일에서도 · 퇴근찍기는 캘린더 위에 배치 · 헤더에 넣지 말고」): 첫 화면 캘린더 위에 한 줄 — 「출근 08:00」(누르면 근태 창) + 출근 찍기(출근 · 퇴근이 없을 때) + 퇴근 찍기(찍었으면 「퇴근 18:02」 · 누르면 근태 창)
  const dash=document.getElementById('dash'), mb=document.createElement('div'); mb.className='att-mbar';
  mb.innerHTML='<button type="button" class="att-mt" data-attm="open"></button><button type="button" class="btn primary" data-attm="in">출근 찍기</button><button type="button" class="btn primary" data-attm="out">퇴근 찍기</button>';
  if(dash && !document.documentElement.classList.contains('cal-only')) dash.prepend(mb);
  mb.addEventListener('click', async e=>{ const b=e.target.closest('[data-attm]'); if(!b) return; const k=b.dataset.attm, r=recOf(ME, seoul().d);
    if(k==='open' || (k==='out' && r.out)){ open(ME, seoul().d); return; }
    b.disabled=true; try{ await (k==='in' ? punchIn() : punchOut()); } catch(e2){ toast(e2 && e2.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다'); } finally{ b.disabled=false; } });
  function paint(){ const n=seoul(), r=recOf(ME, n.d); hb.textContent = r.out ? `퇴근 ${r.out}` : '퇴근 찍기'; hb.classList.toggle('done', !!r.out);
    hb.title = `오늘 근태 · 출근 ${r.in||'-'} · 퇴근 ${r.out||'-'}`; hin.title=hb.title;
    hin.hidden=!r.in; hin.innerHTML = r.in ? `출근<b>${esc(r.in)}</b>` : '';
    const mo=mb.querySelector('[data-attm="out"]'); mb.querySelector('.att-mt').innerHTML=`<span>오늘 근태</span>출근 <b>${esc(r.in||(r.none ? '안 함' : '-'))}</b>`; mb.querySelector('.att-mt').title=hb.title;
    mb.querySelector('[data-attm="in"]').hidden = !!(r.in || r.out); mo.textContent = r.out ? `퇴근 ${r.out}` : '퇴근 찍기'; mo.classList.toggle('primary', !r.out); }
  hw.addEventListener('click', e=>{ if(e.target.closest('button')) open(ME, seoul().d); });

  // ---------- 창 (그날 출근 · 퇴근 · 고치기) ----------
  const M=document.createElement('div'); M.className='att-modal'; M.hidden=true;
  //  2026-12-03 운영팀 「근무일정표 2열의 출근 퇴근 ui 가 마음에 들어 · 헤더의 퇴근찍기 ui 도 그렇게」: 날짜 / 지금 시각(크게 · 오늘 · 내 것일 때) / 출근 · 퇴근 두 칸(누르면 시각 고르기) / 찍기 단추(가로로 꽉)
  //  제목 옆 「?」 = 출근 · 퇴근이 찍히는 과정 (헌법 열하나 · 설정의 기본 출근 · 퇴근 시각을 읽어 씀 · helpText)
  M.innerHTML=`<section class="att-win" style="--win-top-w:70px" role="dialog" aria-modal="true" aria-labelledby="attT" tabindex="-1"><h2 class="sy-ttl"><span id="attT">근태</span><button type="button" class="sy-help" id="attHelpBtn" aria-label="출근 · 퇴근이 찍히는 과정">?</button><button type="button" class="ic-btn att-setbtn" id="attSetBtn" title="근태 설정 (출퇴근 시각)" aria-label="근태 설정 (출퇴근 시각)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg></button></h2><button type="button" class="win-x" title="닫기" aria-label="닫기">×</button>
    <div class="att-nav"><button type="button" data-attmv="-1" aria-label="전날">‹</button><b id="attD"></b><button type="button" data-attmv="1" aria-label="다음날">›</button></div>
    <div class="att-now" id="attNow" hidden></div>
    <div class="att-ios"><label class="att-io" id="attInBox"><span>출근</span><input id="attIn" data-tp="1" inputmode="numeric" placeholder="--:--" autocomplete="off"></label>
      <div class="att-io" id="attOutBox"><span>퇴근</span><input id="attOut" data-tp="1" inputmode="numeric" placeholder="--:--" autocomplete="off" aria-label="퇴근"><button type="button" class="btn sm" id="attOutClr">초기화</button></div></div>
    <div class="att-go" id="attGo"><button type="button" class="btn primary" id="attInNow">출근 찍기</button><button type="button" class="btn" id="attNone">출근 안 함</button><button type="button" class="btn primary" id="attOutNow">퇴근 찍기</button></div>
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
  const dirty=()=>{ const ch=snap()!==base; q('#attSave').classList.toggle('dirty', ch); q('#attWhyRow').hidden=!ch; q('#attOutClr').hidden=!q('#attOut').value.trim();
    const s=q('#attWhy'), L=ch ? whyOpts() : [], v=s.value;
    if(s.dataset.k!==L.join('|')){ s.dataset.k=L.join('|'); s.innerHTML=`<option value="">고르세요</option>${L.map(x=>`<option${x===v ? ' selected' : ''}>${esc(x)}</option>`).join('')}`; }
    q('#attEtcRow').hidden = !ch || s.value!==ATT_ETC;
    q('#attInBox').classList.toggle('done', !!q('#attIn').value.trim()); q('#attOutBox').classList.toggle('done', !!q('#attOut').value.trim()); };
  const clk=()=>{ const t=new Date(), p=n=>String(n).padStart(2,'0'); return `${p(t.getHours())}:${p(t.getMinutes())}<small>:${p(t.getSeconds())}</small>`; };
  setInterval(()=>{ const c=q('#attNow'); if(!M.hidden && !c.hidden) c.innerHTML=clk(); }, 1000);
  //  「?」 설명 — 지금 설정 값(근무일정표 설정의 기본 출근 · 퇴근)으로 씀
  const hm=m=>`${String(Math.floor(((m%1440)+1440)%1440/60)).padStart(2,'0')}:${String(((m%60)+60)%60).padStart(2,'0')}`;
  const helpText=()=>{ const D=DEF(), i=tm(D.in), o=tm(D.out);
    return `<p><b>출근</b></p><ul><li>그날 처음 운영 시스템을 열면 저절로 찍힙니다 (어느 화면이든 · 새벽 4시부터).</li><li>${hm(i+30)}까지 들어오면 기본 출근 ${D.in}으로 찍힙니다.</li><li>그 뒤면 ${D.in} 출근인지 묻습니다. 「${D.in} 이후 출근」을 고르면 출근 시각과 사유를 꼭 적어야 저장됩니다.</li><li>「출근 찍기」 단추도 같습니다.</li><li>근무표에서 쉬는 날 · 하루 휴가인 날은 저절로 찍지 않고, 처음 열 때 출근했는지 묻습니다. 「출근함」이면 위처럼 찍히고 나의 할일에 「근무표 변경」이 생깁니다. 그런 날 출근이 찍혀 있어도 같이 묻습니다.</li><li>출근하지 않았는데 찍혔으면 이 창의 「출근 안 함」을 누릅니다. 그날은 다시 저절로 찍히지 않습니다.</li></ul>`
      + `<p><b>퇴근</b></p><ul><li>「퇴근 찍기」를 누른 시각으로 찍힙니다.</li><li>${hm(o-60)} 전 · ${hm(o+60)} 뒤에 누르면 사유를 고릅니다.</li><li>출근 없이 퇴근을 찍으면 출근은 ${D.in}으로 들어갑니다.</li><li>퇴근을 찍지 않은 날은 다음에 처음 들어올 때 모아서 ${D.out} 퇴근으로 처리할지 묻습니다.</li></ul>`
      + `<p><b>고치기</b></p><ul><li>출근 · 퇴근 칸을 누르면 시각을 고를 수 있고, 고치거나 퇴근을 초기화하면 사유를 골라 저장합니다. 모두 수정 기록에 남습니다.</li></ul>`
      + `<p><b>내 출퇴근 시각</b> — 오늘 ${D.in} ~ ${D.out}</p><ul><li>근무일정표에서 그날 이름표를 눌러 넣은 시각이 먼저입니다.</li><li>없으면 톱니(근태 설정)에서 정한 내 시각, 그것도 없으면 기본 ${BASE().in} ~ ${BASE().out}입니다.</li><li>위의 출근 · 퇴근 시각은 모두 이 시각을 따릅니다.</li></ul>`; };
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
  q('#attSetBtn').onclick=()=>setOpen(cur.name);
  function fill(){ const r=recOf(cur.name, cur.d), n=seoul(), mine=cur.name===ME, td=cur.d===n.d;
    q('#attT').textContent = mine ? '근태' : `근태 · ${cur.name}`; q('#attD').textContent=dlab(cur.d)+(td ? ' 오늘' : '');
    q('#attIn').value=r.in||''; q('#attOut').value=r.out||''; q('#attIn').placeholder = r.none ? '안 함' : '--:--'; q('#attWhy').value=''; q('#attEtc').value=''; q('#attErr').textContent=''; punchT='';
    const now=td && mine; q('#attNow').hidden=!now; if(now) q('#attNow').innerHTML=clk();
    q('#attInNow').hidden = !now || !!r.in || !!r.out; q('#attOutNow').hidden = !now || !!r.out;   // 이미 찍은 퇴근은 다시 찍지 않고 퇴근 칸에서 사유와 함께 고침 (2026-12-02)
    q('#attNone').hidden = !r.in || !!r.out;   // 출근이 찍혔는데 실제로는 출근하지 않은 날 (2026-12-04 운영팀 「출근 안함 버튼」) — 퇴근까지 찍은 날은 고치기로
    q('#attOutNow').classList.toggle('primary', !!r.in); q('#attGo').hidden = q('#attInNow').hidden && q('#attOutNow').hidden && q('#attNone').hidden;
    base=snap(); dirty(); }
  const tpLoad=()=>{ if(!window.syTimePick && !document.querySelector('script[src*="js/timepick.js"]')){ const s=document.createElement('script'); s.src=((/\/document\//.test(location.pathname)) ? '../' : '')+'js/timepick.js?v='+(((document.querySelector('script[src*="js/menu.js"]')||{}).src||'').match(/[?&]v=([\w-]+)/)||[])[1]; document.body.appendChild(s); } };
  async function open(name, d){ cur={name:String(name||ME), d:d||seoul().d}; M.hidden=false; fill(); q('.att-win').focus(); tpLoad();
    try{ await pull(); if(!M.hidden){ const keep=snap()!==base; if(!keep) fill(); } }catch(_){} }
  const close=()=>{ M.hidden=true; };
  q('.win-x').onclick=close;
  M.addEventListener('mousedown', e=>{ if(e.target===M) close(); });
  document.addEventListener('keydown', e=>{ if(e.key==='Escape' && MI.hidden && !M.hidden && !document.querySelector('.tp-pop:not([hidden])')){ e.preventDefault(); close(); } });
  //  퇴근만 넣어도 출근은 08:00 (2026-12-02 운영팀 「퇴근 시간만 입력해도 우선 출근 시간은 자동을 8시로」)
  const autoIn=()=>{ const i=q('#attIn'); if(q('#attOut').value.trim() && !i.value.trim()) i.value=DEF(cur.name, cur.d).in; };
  q('#attOut').addEventListener('change', autoIn); q('#attOut').addEventListener('blur', ()=>{ autoIn(); dirty(); });
  M.addEventListener('input', dirty); M.addEventListener('change', dirty);
  M.addEventListener('click', e=>{ const mv=e.target.closest('[data-attmv]'); if(!mv) return; cur.d=addDay(cur.d, +mv.dataset.attmv); fill(); });
  const err=m=>{ q('#attErr').textContent=m||''; };
  const fail=e=>err(e && e.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다: '+((e && (e.code||e.message))||''));
  //  퇴근 찍기 = 지금 시각 · 기본 퇴근 ±1시간 안이면 바로 저장 / 밖이면(17시 전 · 19시 뒤) 창의 퇴근 칸에 지금 시각을 넣고 사유를 고르게 (2026-12-03 운영팀)
  //  window.syAtt.punch('out') — 근무일정표 2열 · 나의 할일 체크(js/opslib.js opsAttPunch)도 이 길
  async function punchOut(){ const n=seoul(); try{ await pull(); }catch(_){}
    const r=recOf(ME, n.d); if(r.out){ open(ME, n.d); return null; }
    if(band(n.t)){ if(M.hidden || cur.name!==ME || cur.d!==n.d) await open(ME, n.d);
      punchT=n.t; q('#attOut').value=n.t; autoIn(); q('#attGo').hidden=true; dirty(); err(band(n.t)==='early' ? '기본 퇴근 시각보다 이른 퇴근입니다. 사유를 골라 주세요.' : '기본 퇴근 시각보다 늦은 퇴근입니다. 사유를 골라 주세요.'); q('#attWhy').focus(); return null; }
    const IN=DEF().in, x=await save(ME, n.d, y=>{ if(y.out) return false; y.out=n.t; delete y.none; if(!y.in){ y.in=IN; y.auto=1; } }, `퇴근 ${n.t}`);
    if(x){ close(); toast(`퇴근 ${n.t} 찍었습니다`); } else { open(ME, n.d); }
    return x; }
  //  출근 찍기 = 기본 출근 시각(실제 시각은 login) · 이미 있으면 창 · 기본 출근 + 30분 뒤면 묻는 창(askIn)
  async function punchIn(){ const n=seoul(); try{ await pull(); }catch(_){}
    const r=recOf(ME, n.d); if(r.in || r.out){ open(ME, n.d); return null; }
    const IN=inAt(n.t); if(!IN){ askIn(n); return null; }
    const x=await save(ME, n.d, y=>{ if(y.in || y.out) return false; y.in=IN; y.login=n.t; delete y.none; }, `출근 ${IN} (찍은 때 ${n.t})`);
    if(x){ toast(`출근 ${IN} 으로 찍었습니다`); offCheck(); } return x; }

  // ---------- 늦은 출근 묻기 (2026-12-04 운영팀 「그 이후의 경우 출근시간이 8시인지 아니면 그 이후인지 물어보는 팝업 · 8시 이후를 선택하면 사유를 꼭」) ----------
  //  「08:00 출근」 = 기본 출근 시각으로 바로 저장 / 「08:00 이후 출근」 = 시각(처음은 지금) + 사유(꼭) → 「저장」
  //  사유는 그날 기록 fix · 수정 기록 log 의 fix(kind 「늦은 출근」)에 남김 → 근무일정표 「고침 사유」 · 근무 집계에서 보임
  const MI=document.createElement('div'); MI.className='att-modal'; MI.hidden=true;
  MI.innerHTML=`<section class="att-win" style="--win-top-w:70px" role="dialog" aria-modal="true" aria-labelledby="attInT" tabindex="-1"><h2 id="attInT">출근</h2><button type="button" class="win-x" title="닫기" aria-label="닫기">×</button>
    <p class="att-msq" id="attInQ"></p>
    <div class="att-go"><button type="button" class="btn primary" id="attInDef"></button><button type="button" class="btn primary" id="attInLate"></button></div>
    <div class="att-row" id="attLtRow" hidden><span>출근</span><input id="attLt" data-tp="1" inputmode="numeric" placeholder="--:--" autocomplete="off" aria-label="출근 시각"></div>
    <div class="att-row" id="attLwRow" hidden><span>사유 *</span><input id="attLw" maxlength="60" placeholder="사유를 적어 주세요" data-ime="ko" autocomplete="off" aria-label="늦은 출근 사유"></div>
    <p class="att-err" id="attInErr"></p>
    <div class="att-btns win-top" id="attLsBox" hidden><button type="button" class="btn primary" id="attLs">저장</button></div></section>`;
  document.body.appendChild(MI);
  const qi=s=>MI.querySelector(s); let ask={d:'', login:'', auto:false, t0:''};
  const inErr=m=>{ qi('#attInErr').textContent=m||''; };
  const inDirty=()=>{ qi('#attLs').classList.toggle('dirty', !qi('#attLsBox').hidden && (!!qi('#attLw').value.trim() || qi('#attLt').value.trim()!==ask.t0)); };
  function askIn(n, auto){ const D=DEF(ME, n.d).in; ask={d:n.d, login:n.t, auto:!!auto, t0:n.t};
    qi('#attInQ').textContent=`지금 ${n.t} 입니다. 출근이 ${D} 인가요?`;
    qi('#attInDef').textContent=`${D} 출근`; qi('#attInLate').textContent=`${D} 이후 출근`;
    qi('#attInDef').classList.remove('off'); qi('#attInLate').classList.remove('off');
    qi('#attLt').value=n.t; qi('#attLw').value=''; ['#attLtRow', '#attLwRow', '#attLsBox'].forEach(s=>{ qi(s).hidden=true; }); inErr(''); inDirty();
    MI.hidden=false; qi('.att-win').focus(); tpLoad(); }
  const inClose=()=>{ MI.hidden=true; };
  qi('.win-x').onclick=inClose;
  MI.addEventListener('mousedown', e=>{ if(e.target===MI) inClose(); });
  document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !MI.hidden && !document.querySelector('.tp-pop:not([hidden])')){ e.preventDefault(); inClose(); } });
  MI.addEventListener('input', inDirty); MI.addEventListener('change', inDirty);
  async function inSave(t, why, b){ b.disabled=true; inErr(''); const A={...ask};
    try{ const x=await save(ME, A.d, y=>{ if(y.in || y.out) return false; y.in=t; y.login=A.login; delete y.none; if(A.auto) y.auto=1;
          if(why) y.fix={by:ME, at:new Date().toISOString(), was:'- → -', why}; },
        why ? `출근 ${t} (${A.auto ? '처음 접속' : '찍은 때'} ${A.login}) · 늦은 출근 · 사유 ${why}` : `출근 ${t} (${A.auto ? '처음 접속' : '찍은 때'} ${A.login})`,
        why ? {fix:{d:A.d, name:ME, was:{in:'', out:''}, now:{in:t, out:''}, why, kind:'늦은 출근'}} : null);
      inClose(); if(x){ toast(`출근 ${t} 으로 찍었습니다`); if(!M.hidden) fill(); offCheck(); } else open(ME, A.d); }
    catch(e){ inErr(e && e.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다: '+((e && (e.code||e.message))||'')); }
    finally{ b.disabled=false; } }
  qi('#attInDef').onclick=()=>inSave(DEF(ME, ask.d).in, '', qi('#attInDef'));
  qi('#attInLate').onclick=()=>{ qi('#attInDef').classList.add('off'); ['#attLtRow', '#attLwRow', '#attLsBox'].forEach(s=>{ qi(s).hidden=false; }); inErr(''); inDirty(); qi('#attLw').focus(); };
  qi('#attLs').onclick=()=>{ const D=DEF(ME, ask.d).in, t=normT(qi('#attLt').value), why=qi('#attLw').value.trim();
    if(!t){ inErr('시각은 09:10 처럼 적어 주세요.'); qi('#attLt').focus(); return; }
    if(tm(t)<=tm(D)){ inErr(`${D} 보다 늦은 시각을 적어 주세요.`); qi('#attLt').focus(); return; }
    if(!why){ inErr('늦은 출근은 사유를 꼭 적어 주세요.'); qi('#attLw').focus(); return; }
    inSave(t, why, qi('#attLs')); };
  qi('#attLw').addEventListener('keydown', e=>{ if(e.key==='Enter' && !e.isComposing){ e.preventDefault(); qi('#attLs').click(); } });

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
  const noneFn=y=>{ if(!y.in || y.out) return false; y.none={by:ME, at:new Date().toISOString(), was:y.in}; ['in', 'login', 'auto', 'offOk', 'fix'].forEach(k=>{ delete y[k]; }); };
  const noneGo=b=>{ const r=recOf(nCur.name, nCur.d);
    if(nCur.pre){ nRun(y=>{ if(y.in || y.out) return false; y.none={by:ME, at:new Date().toISOString(), was:''}; }, `출근 안 함 (근무표 ${nCur.off} · 처음 접속 ${seoul().t} · 사이트만 봄)`, '출근 안 함으로 두었습니다', b); return; }   // 아직 안 찍힌 날 = 「출근 안 함」만 남김
    nRun(noneFn,`출근 안 함 (찍혔던 출근 ${r.in||'-'}${nCur.off ? ` · 근무표 ${nCur.off} · 사이트만 봄` : ''})${nCur.name!==ME ? ` (${nCur.name})` : ''}`, '출근 안 함으로 두었습니다', b); };
  qn('#attNGo').onclick=()=>noneGo(qn('#attNGo'));
  qn('#attNNo').onclick=()=>noneGo(qn('#attNNo'));
  //  「출근함 · 근무표를 아직 못 바꿈」 = 근태 기록은 그대로 · 그 사람 나의 할일에 「근무표 변경」 과업(구분 근태 · 오늘 마감 · 단추 「근무일정표」 = 그날을 고른 근무일정표 work.html?open=날짜 · 헌법 여덟) — 자기 구분(자리)에 맞게 근무표를 고치고 체크 (2026-12-04 운영팀 「표시를 붙이지 말고 할일에 근무표 변경을 넣어 · 그 사람이 자신의 구분에 맞게 수정」)
  //   과업 id = attsch + 날짜 + 이름 해시 (하루 하나 · 이 과업이 있으면 그날 다시 묻지 않음 — offCheck)
  const schId=(name, d)=>'attsch'+String(d).replace(/-/g, '')+hash(name);
  qn('#attNYes').onclick=async()=>{ const b=qn('#attNYes'), C={...nCur}, id=schId(C.name, C.d); b.disabled=true; qn('#attNErr').textContent='';
    try{ await pull(); const sch=SY_AUTO.isOn('attsch', items);   // 근무표 변경 과업을 꺼 두면(근무일정표 「알림 관리」 · SY_AUTO) 과업 없이 · 그날 다시 묻지 않게 (2026-12-04)
      if(!sch){ try{ localStorage.setItem('sy_att_off', seoul().d+'|'+ME); }catch(_){} }
      if(sch && !items.some(x=>x.id===id && !x.deleted)){ const at=new Date().toISOString();
        const d=SY.setOwners({title:`근무표 변경 · ${dlab(C.d)} 출근`, repeat:'none', due:C.d, memo:'', subs:[], list:SY_AUTO.listOf('attsch'), link:{href:`work.html?open=${C.d}`, src:'근무일정표'}, attSched:C.d}, [C.name]);
        const item={id, callType:typeof OPS_TYPES!=='undefined' ? OPS_TYPES.task : '개인업무', saved:at, takenBy:ME, owner:C.name, summary:d.title.slice(0,120), history:JSON.stringify({kind:'task', d, log:[{at, by:ME, what:`근태 「출근 확인」에서 만듦 (근무표 ${C.off} · 출근함)`}]})};
        await SY.call({action:'put', item}); if(SY.live && SY.live.post) SY.live.post({t:'put', item}); items.push(item); }
      MN.hidden=true; document.dispatchEvent(new CustomEvent('sy-att', {detail:{name:C.name, d:C.d}}));
      //  아직 출근이 안 찍힌 채로 물은 것(pre)이면 이어서 출근 찍기 — 근무일과 같은 셈: 기본 출근 + 30분까지 = 기본 출근 · 그 뒤 = 출근 시각을 묻는 창(askIn)
      if(C.pre){ const n=seoul(), IN=inAt(n.t); if(!IN){ askIn(n, true); return; }
        const x=await save(ME, C.d, y=>{ if(y.in || y.out) return false; y.in=IN; y.login=n.t; y.auto=1; delete y.none; }, `출근 ${IN} (처음 접속 ${n.t} · 근무표 ${C.off} · 출근함)`);
        const tl = sch ? '나의 할일에 「근무표 변경」을 넣었습니다' : '';
        toast(x ? `출근 ${IN} 으로 찍었습니다${tl ? ' · '+tl : ''}` : (tl || '출근함으로 두었습니다')); return; }
      toast(sch ? '나의 할일에 「근무표 변경」을 넣었습니다' : '출근함으로 두었습니다'); }
    catch(e){ qn('#attNErr').textContent = e && e.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다: '+((e && (e.code||e.message))||''); }
    finally{ b.disabled=false; } };
  q('#attNone').onclick=()=>nShow(cur.name, cur.d, '');
  function offCheck(){ if(isAdm()) return; const n=seoul(), r=recOf(ME, n.d); if(!SY_AUTO.isOn('attoff', items) || !r.in || r.out || r.none || !MN.hidden || !MI.hidden || items.some(x=>x.id===schId(ME, n.d) && !x.deleted)) return;
    let v=''; try{ v=localStorage.getItem('sy_att_off')||''; }catch(_){} if(v===n.d+'|'+ME || /[?&]alert=1/.test(location.search)) return;
    const why=offWhy(n.d); if(why) nShow(ME, n.d, why); }
  //  쉬는 날 · 하루 휴가인 날 그날 처음 사이트를 열면(출근 · 퇴근 · 출근 안 함이 없을 때) 출근했는지 묻기 — 「출근 안 함 · 사이트만 봄」 / 「출근함 · 근무표를 아직 못 바꿈」(근무표 변경 과업 + 출근 찍기)
  //   × 로 닫으면 이 브라우저에서 그날 다시 안 물음(sy_att_off) · 출근 찍기 단추는 그대로 (2026-12-04 운영팀 「저절로 물어 줘」 · 예전 「쉬는 날은 찍지도 묻지도 않음」을 바꿈)
  function offAsk(n){ if(isAdm()) return; if(!SY_AUTO.isOn('attoff', items) || !MN.hidden || !MI.hidden || /[?&]alert=1/.test(location.search) || items.some(x=>x.id===schId(ME, n.d) && !x.deleted)) return;
    let v=''; try{ v=localStorage.getItem('sy_att_off')||''; }catch(_){} if(v===n.d+'|'+ME) return;
    const why=offWhy(n.d); if(why) nShow(ME, n.d, why, true); }
  q('#attOutNow').onclick=async()=>{ const b=q('#attOutNow'); b.disabled=true; err('');
    try{ await punchOut(); } catch(e){ fail(e); } finally{ b.disabled=false; } };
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
  // ---------- 퇴근을 안 찍은 날 한꺼번에 (2026-12-03 운영팀 「퇴근찍기를 안 하고 퇴근한 경우 첫 로그인을 했을 때 그동안 퇴근 찍기를 안 한 경우들을 일괄적으로 18시 퇴근으로 처리 · 괜찮은지 모달을 로그인했을 때 바로」) ----------
  //  그날 처음 들어왔을 때(어느 화면이든 · 한 브라우저에서 하루 한 번 · × 로 닫아도 그날은 다시 안 물음) 이번 달 · 지난달의 내 기록에서 오늘 전인데 출근만 있고 퇴근이 없는 날을 모아 창으로 물음
  //  「모두 18:00 퇴근」 = 기본 퇴근 시각(근무일정표 설정 · 처음 18:00)으로 퇴근을 채움(outAuto 표시 · 수정 기록에 「퇴근 … 안 찍은 날 한꺼번에」) · 하나씩 고치려면 × 로 닫고 근태 창에서
  const MS=document.createElement('div'); MS.className='att-modal'; MS.hidden=true;
  MS.innerHTML=`<section class="att-win" style="--win-top-w:150px" role="dialog" aria-modal="true" aria-labelledby="attMsT" tabindex="-1"><h2 id="attMsT">퇴근을 찍지 않은 날</h2><button type="button" class="win-x" title="닫기" aria-label="닫기">×</button>
    <p class="att-msq" id="attMsQ"></p><ul class="att-msl" id="attMsL"></ul><p class="att-err" id="attMsErr"></p>
    <div class="att-btns win-top"><button type="button" class="btn primary" id="attMsOk">처리</button></div></section>`;
  document.body.appendChild(MS);
  const st2=document.createElement('style'); st2.textContent=`.att-msq{margin:0 0 8px;font-size:var(--fs-14);line-height:1.6}.att-msl{list-style:none;margin:0;padding:0;max-height:40vh;overflow:auto;border:1px solid var(--line);border-radius:var(--r-8)}.att-msl li{display:flex;justify-content:space-between;gap:8px;padding:7px 10px;font-size:var(--fs-13);border-top:1px solid var(--gray-92)}.att-msl li:first-child{border-top:0}.att-msl li span{color:var(--muted)}`; document.head.appendChild(st2);
  let msList=[];
  const missDays=today=>{ const ym=today.slice(0,7), [y,m]=ym.split('-').map(Number), pv=m===1 ? `${y-1}-12` : `${y}-${String(m-1).padStart(2,'0')}`, L=[];
    [pv, ym].forEach(v=>{ const h=hist(idOf(ME, v+'-01')); Object.entries((h && h.days)||{}).forEach(([d, r])=>{ if(d<today && r && r.in && !r.out) L.push({d, in:r.in}); }); });
    return L.sort((a,b)=>a.d.localeCompare(b.d)); };
  const msTag=()=>{ const n=seoul(); return n.d+'|'+ME; }, msMark=()=>{ try{ localStorage.setItem('sy_att_miss', msTag()); }catch(_){} };   // 답했을 때(× · 처리)만 그날 다시 안 물음 — 답하기 전에 다른 화면으로 가면 거기서 다시
  //  이 창이 떠 있는 동안 생긴 출근 질문(늦은 출근 · 쉬는 날)은 이 창을 닫은 뒤에 띄움 — 겹쳐서 가려지지 않게 (2026-12-04 · afterMs)
  let afterMs=null; const msThen=f=>{ if(!MS.hidden) afterMs=f; else f(); };
  const msClose=()=>{ if(!MS.hidden) msMark(); MS.hidden=true; const f=afterMs; afterMs=null; if(f) setTimeout(f, 0); };
  MS.querySelector('.win-x').onclick=msClose;
  MS.addEventListener('mousedown', e=>{ if(e.target===MS) msClose(); });
  document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !MS.hidden){ e.preventDefault(); msClose(); } });
  function missAsk(){ if(isAdm()) return; const n=seoul(); let v=''; try{ v=localStorage.getItem('sy_att_miss')||''; }catch(_){}
    if(!SY_AUTO.isOn('attmiss', items) || v===msTag() || n.h<4 || /[?&]alert=1/.test(location.search) || !MS.hidden) return;   // 과업 알림 작은 창(group.html?alert=1)에서는 안 물음
    msList=missDays(n.d); if(!msList.length){ msMark(); return; }
    //  날마다 그날의 내 퇴근 시각(근무표에 그날 넣은 시각 → 근태 설정 → 기본 · 2026-12-04) — 모두 같으면 「모두 18:00 퇴근」 · 다르면 「모두 정해진 시각 퇴근」
    msList.forEach(x=>{ x.out=DEF(ME, x.d).out; }); const OS=[...new Set(msList.map(x=>x.out))], OUT=OS.length===1 ? OS[0] : '정해진 시각';
    MS.querySelector('#attMsQ').textContent=`퇴근을 찍지 않은 날이 ${msList.length}일 있습니다. 모두 ${OUT} 퇴근으로 처리할까요?`;
    MS.querySelector('#attMsL').innerHTML=msList.map(x=>`<li><b>${esc(dlab(x.d))}</b><span>출근 ${esc(x.in)} → 퇴근 ${esc(x.out)}</span></li>`).join('');
    MS.querySelector('#attMsOk').textContent=`모두 ${OUT} 퇴근`; MS.querySelector('#attMsErr').textContent=''; MS.hidden=false; MS.querySelector('.att-win').focus(); }
  MS.querySelector('#attMsOk').onclick=async()=>{ const b=MS.querySelector('#attMsOk'), outOf=d=>(msList.find(x=>x.d===d)||{}).out||DEF(ME, d).out, OS=[...new Set(msList.map(x=>x.out))], OUT=OS.length===1 ? OS[0] : '정해진 시각', by={}; b.disabled=true; MS.querySelector('#attMsErr').textContent='';
    msList.forEach(x=>{ (by[x.d.slice(0,7)]=by[x.d.slice(0,7)]||[]).push(x.d); });
    try{ let n=0; for(const ym of Object.keys(by)){ await pull(); const id=idOf(ME, ym+'-01'), it=items.find(x=>x.id===id && !x.deleted), h=hist(id); if(!h || !h.days) continue;
        const done=by[ym].filter(d=>{ const r=h.days[d]; if(!r || !r.in || r.out) return false; r.out=outOf(d); r.outAuto=1; return true; }); if(!done.length) continue; n+=done.length;
        h.log=[...(h.log||[]), {at:new Date().toISOString(), by:ME, what:`퇴근 ${OUT} · 안 찍은 날 한꺼번에 (${done.map(d=>OS.length===1 ? dlab(d) : `${dlab(d)} ${outOf(d)}`).join(' · ')})`}].slice(-300);
        const item={...it, history:JSON.stringify(h)}; delete item.date; delete item.org;
        await SY.call({action:'put', item}); if(SY.live && SY.live.post) SY.live.post({t:'put', item});
        const i=items.findIndex(x=>x.id===id); if(i>=0) items[i]=item; }
      msClose(); paint(); document.dispatchEvent(new CustomEvent('sy-att', {detail:{name:ME}})); toast(`${n}일을 퇴근 ${OUT} 으로 처리했습니다`); }
    catch(e){ MS.querySelector('#attMsErr').textContent = e && e.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다: '+((e && (e.code||e.message))||''); }
    finally{ b.disabled=false; } };

  async function auto(){ const n=seoul(), K='sy_att_auto', tag=n.d+'|'+ME; let v=''; try{ v=localStorage.getItem(K)||''; }catch(_){}
    await pull(); paint(); if(isAdm()) return;   // 관리자 계정(멤버관리 「직책」 · SY_TEAM)은 여럿이 같이 쓰는 계정이라 자동 출근 · 출근 · 퇴근을 묻는 창이 없음 (2026-12-08 운영팀 「관리자 계정은 출근 묻는 창이 안 뜨게」 · 근태 창에서 직접 찍는 것은 그대로)
    missAsk(); msThen(offCheck);
    if(v===tag || n.h<4) return;   // 2026-12-01 밤: 낮 12시 제한 없앰 (운영팀 「그날 처음 로그인했을 때 출근 · 이미 찍혀 있으면 그대로」 — 로그인해 둔 채 들어와도 그날 첫 접속이면)
    const mark=()=>{ try{ localStorage.setItem(K, tag); }catch(_){} }, r=recOf(ME, n.d);
    if(r.in || r.out || r.none){ mark(); return; }
    if(!workToday(n.d)){ mark(); msThen(()=>offAsk(n)); return; }   // 쉬는 날 · 하루 휴가 = 찍지 않고 출근했는지 묻기 (2026-12-04)
    //  2026-12-02 운영팀 「출근찍기는 로그인한 것을 기준으로 하되 8시 출근이어서 8시로 우선 설정 · 바꿀 때에는 사유」: 출근 = 정해진 시각(ATT_IN) · 실제로 들어온 시각은 login 에
    const IN=inAt(n.t); if(!IN){ mark(); msThen(()=>{ if(MI.hidden) askIn(n, true); }); return; }   // 기본 출근 + 30분 뒤 첫 접속 = 묻는 창 (× 로 닫으면 그날은 다시 안 물음 · 「출근 찍기」로 다시)
    const done=await save(ME, n.d, x=>{ if(x.in || x.out) return false; x.in=IN; x.login=n.t; x.auto=1; }, `출근 ${IN} (처음 접속 ${n.t} · 자동)`); mark();
    if(done) toast(`출근 ${IN} 으로 찍었습니다`); }
  window.syAtt={open, rec:recOf, idOf, pull, def:DEF, base:BASE, pref:prefOf, setOpen, band, WHY:ATT_WHY, ETC:ATT_ETC, punch:k=>k==='in' ? punchIn() : punchOut(), get IN(){ return DEF().in; }};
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
