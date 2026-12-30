// ===== 운영보조 공통 (기타 개인 업무 · 분실물 · 사고현황 · 재고 · 대시보드) =====
// 공유 기록(서버 DB 의 calls 표 · 단체 화면과 같은 서버)에 한 줄 = 한 건으로 저장. 통화 구분(callType)으로 나눔:
//   개인업무 · 분실물 · 사고 · 재고. 내용은 '수정 기록' 칸(history)에 JSON {kind, d:{…}, log:[…]}
//   (방문일 · 업체 칸은 비워 둠 → 단체 화면의 '그날 예약 현황' 등에 섞이지 않게)
const OPS_TYPES = { task:'개인업무', lost:'분실물', accident:'사고', stock:'재고', ship:'스마트스토어' };
const opsKey = SY.getKey;   // 팀 비밀번호 대신 로그인 (2026-11-21, js/common.js)
// 서버 요청은 SY.call (js/common.js)
const opsUser = () => SY.user() || SY.readJSON(SY.USER_LS, {}) || {};   // 관리자 계정으로 들어와 본인을 확인한 사람 = 그 사람 (2026-12-15)
const opsYmd = d => { const x=new Date(d); return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`; };
const opsToday = () => opsYmd(new Date());
const OPS_DOW = SY.DOW;   // 요일 글자 = 공통 (js/common.js · 일월화수목금토)
const opsDateLabel = v => { if(!v) return ''; const t=new Date(v+'T00:00'); return isNaN(t) ? v : `${t.getMonth()+1}/${t.getDate()}(${OPS_DOW[t.getDay()]})`; };
// 반복 업무를 안 하고 지나간 날 글자 (2026-12-26 운영팀 「『안 한 지난 날 1일 더』가 무슨 말인지 모르겠다」): 오늘보다 앞의 안 한 날만 셈 — 어제 하루뿐이면 「어제 안 함」 · 아니면 「밀린 날 n일」 · 말풍선 = 그 날짜들
//  첫 화면 「오늘까지」 · 과업 알림 창 · 공통 업무 줄이 같이 씀 → {txt, tip} · 지난 날이 없으면 txt ''
const opsMiss = (days, today) => { today=today||opsToday(); const p=[...new Set((days||[]).filter(d=>d && d<today))].sort(); if(!p.length) return {txt:'', tip:''};
  const y=new Date(today+'T00:00'); y.setDate(y.getDate()-1);
  return {txt: p.length===1 && p[0]===opsYmd(y) ? '어제 안 함' : `밀린 날 ${p.length}일`, tip:'안 한 날: '+p.map(opsDateLabel).join(', ')}; };
const opsId = () => Date.now().toString(36) + Math.random().toString(36).slice(2,7);
// 분실물 신고 1주일 (2026-12-22 운영팀): 접수일 + 기한(기본 7일 · 그날까지 「찾는 중」) 이 지나도록 「찾는 중」이면 「미반환 종료」로 봄.
//   기한 · 자동 종료 켜고 끄기는 첫 화면 「고객 요청 사안 › 관리」(js/commonmgr.js · commondb rules 의 lost — days · close)에서 (같은 날 운영팀)
//   읽는 곳: 첫 화면 = cmRule('lost') · 분실물 찾기 = 받은 줄 가운데 commondb(로그인) 또는 서버 lostList 의 cfg(로그인 없이) → opsLostSet · 받기 전엔 이 브라우저에 둔 마지막 값
//   저장된 값을 한꺼번에 바꾸지 않고 읽을 때 날짜로 판단 — 분실물 찾기(js/lost.js lostStatus) · 첫 화면 고객 요청 사안(js/portal/02-dash-tasks.js) · 배정된 개인 업무(opsCmEnded)가 이 한 곳을 씀
//   끝난 상태 = 반환 완료 · 미반환 종료 (예전 처리완료 · 반환 · 폐기도) — /반환|폐기|완료|종료/ (「미반환」도 반환이 들어 있어 끝난 것)
const OPS_LOST_DAYS = 7, OPS_LOST_LS = 'sy_lost_cfg';
const opsLostNorm = r => ({auto: !(r && r.close===false), days: Math.min(365, Math.max(1, parseInt(r && r.days, 10) || OPS_LOST_DAYS))});   // 규칙 → {auto 자동 종료, days 기한 일수}
let opsLostSaved = (()=>{ try{ return opsLostNorm(JSON.parse(localStorage.getItem(OPS_LOST_LS)||'null')||{}); }catch(_){ return opsLostNorm({}); } })();
function opsLostSet(r){ const n=opsLostNorm(r||{}); if(n.auto===opsLostSaved.auto && n.days===opsLostSaved.days) return opsLostSaved; opsLostSaved=n; try{ localStorage.setItem(OPS_LOST_LS, JSON.stringify({close:opsLostSaved.auto, days:opsLostSaved.days})); }catch(_){} return opsLostSaved; }
// 받은 줄(calls)에서 commondb 의 lost 규칙을 찾아 설정 (분실물 찾기 · 로그인)
function opsLostFromItems(items){ const it=(items||[]).find(x=>x && x.id==='commondb' && !x.deleted); if(!it) return opsLostSet({}); let h={}; try{ h=JSON.parse(it.history||'{}')||{}; }catch(_){}
  return opsLostSet((Array.isArray(h.rules) ? h.rules : []).find(x=>x && x.id==='lost') || {}); }
const opsLostCfg = () => typeof cmRule==='function' && typeof cmHist==='function' && cmHist().rules ? opsLostSet(cmRule('lost')) : opsLostSaved;   // 첫 화면은 관리 설정을 바로 읽음
function opsLostDue(d){ const m=String((d && d.date)||'').match(/(\d{4})\D?(\d{1,2})\D?(\d{1,2})/); if(!m) return ''; return opsYmd(new Date(+m[1], +m[2]-1, +m[3]+opsLostCfg().days)); }   // 찾는 기한 (이 날까지 찾는 중)
const opsLostOver = (d, today=opsToday()) => { if(!opsLostCfg().auto) return false; const due=opsLostDue(d); return !!due && today>due; };   // 기한이 지났나 (자동 종료를 끄면 늘 아님)
const opsLostDone = d => /반환|폐기|완료|종료/.test(String((d && d.status)||''));   // 직원이 끝낸 신고 (반환 완료 · 미반환 종료 · 예전 처리완료)
const opsLostSearching = (d, today=opsToday()) => !!d && d.kind==='분실 신고' && !opsLostDone(d) && !opsLostOver(d, today);   // 지금 「찾는 중」인 신고
function opsParse(r){ try{ const j=JSON.parse(r.history||'{}'); return j && j.kind ? j : null; }catch(_){ return null; } }

// ---- 기타 개인 업무: 반복 (없음 · 매일 · 매주(요일) · 매달(일자)) ----
// d = {title, repeat:'none'|'daily'|'weekly'|'monthly', dows:[0..6], dom:1..31 (31 = 말일까지), start, due, memo, owner, done:{날짜:{at,by}}}
// 날짜 규칙 자체는 js/common.js 의 SY_TASK 에 있다 (2026-11-26 · 개인고객 화면의 과업 알림도 같은 규칙을 쓰게 옮김)
function opsOccurs(d, day){ return SY_TASK.occurs(d, day); }   // 이 업무가 그 날짜(YYYY-MM-DD)에 해야 하는 날인지
// 아직 안 한 날짜들: 오늘 할 것 + 지난 것 (반복 업무는 최근 7일까지만, 한 번 하는 업무는 마감이 지났으면 계속)
function opsPending(d, today=opsToday()){ return SY_TASK.pending(d, today); }
const opsRepeatLabel = d => d.repeat==='daily' ? '매일' : d.repeat==='weekly' ? `매주 ${(d.dows||[]).slice().sort((a,b)=>((a+6)%7)-((b+6)%7)).map(i=>OPS_DOW[i]).join('·')||'(요일 없음)'}` : d.repeat==='monthly' ? `매달 ${+d.dom>=31?'말일':(d.dom||1)+'일'}` : d.repeat==='later' ? '마감 없음' : '반복 없음';

// ---- 굿즈 품목 (품목관리 · 견적서 품목 목록 중 굿즈): 스마트스토어 발송 보고의 상품명 ----
// 단체 화면과 같은 자료: 기본 품목(DB 품목 자료의 base · 2026-12-15 부터 DB 에만) + 품목관리에서 고친 것(공유 · edits · added)
// 단체 화면이 받아 둔 것(sayuwon_quote_cat)을 바로 쓰고, 새로 받아서 바꿈
function opsGoodsFrom(qc){
  if(!qc || !qc.raw) return [];
  const ns=s=>String(s||'').replace(/\s/g,''), isG=src=>(qc.goods||[]).some(x=>ns(x)===ns(src)), out=[], seen={};
  qc.raw.forEach(line=>{ const [src, price]=line.split('|'); if(seen[ns(src)]) return; seen[ns(src)]=1; const e=(qc.edits||{})[src]||{}; if(e.hidden) return;
    if(!['goods','coupon'].includes(e.kind || (isG(src)?'goods':''))) return;   /* 구분 「음료쿠폰」(2026-12-04)도 예전처럼 굿즈 목록에 */ out.push({src:String(e.src||'').trim()||src, name:String(e.name||src).trim(), price: e.price!=null ? Number(e.price) : (price ? Number(price) : null)}); });
  (qc.added||[]).forEach(a=>{ if(a.hidden || !['goods','coupon'].includes(a.kind)) return; out.push({src:a.src||a.name, name:String(a.name||a.src).trim(), price: a.price!=null ? Number(a.price) : null}); });
  return out.sort((a,b)=>a.name.localeCompare(b.name,'ko'));
}
let opsGoodsCache = opsGoodsFrom(SY.readJSON('sayuwon_quote_cat', null));
async function opsLoadGoods(){
  try{
    const shared = await SY.quote.get().catch(()=>null);
    const B=shared && shared.data && shared.data.base; if(!B || !Array.isArray(B.raw) || !B.raw.length) return opsGoodsCache;   // 기본 품목은 DB(품목 자료의 base)에만 (2026-12-15) · 못 받으면 마지막으로 받은 것
    const raw=B.raw, goods=B.goods||[];
    const old=SY.readJSON('sayuwon_quote_cat', null)||{}, d=(shared && shared.data) || {edits:old.edits, added:old.added};
    opsGoodsCache = opsGoodsFrom({raw, goods, edits:d.edits||{}, added:d.added||[]});
  }catch(_){}
  return opsGoodsCache;
}

// ---- 기업 프로모션 할인 기간 · 만료 알림 (2026-11-24 · promo.html · 첫 화면 공통 업무 · 캘린더) ----
// 기간 글자에서 날짜를 읽음: 「26.09.01(화)~26.12.31(목)」 · 「2026.09.15(화)~12.27(일)」(끝에 해가 없으면 앞 날짜의 해) · 「26.05.11(월)」(시작만) → {from, to}
function opsPeriod(text){
  const out=[]; let y=null;
  String(text||'').replace(/(?:(\d{2,4})\s*[.\-\/년]\s*)?(\d{1,2})\s*[.\-\/월]\s*(\d{1,2})/g, (m, yy, mm, dd)=>{ if(yy) y = yy.length===2 ? 2000+(+yy) : +yy; if(!y) return m;
    const d=`${y}-${String(mm).padStart(2,'0')}-${String(dd).padStart(2,'0')}`; if(!isNaN(new Date(d+'T00:00'))) out.push(d); return m; });
  return { from: out[0]||'', to: out.length>1 ? out[out.length-1] : '' };
}
const opsAddMonths = (ymd, n) => { const d=new Date(ymd+'T00:00'), day=d.getDate(); d.setDate(1); d.setMonth(d.getMonth()+n); const last=new Date(d.getFullYear(), d.getMonth()+1, 0).getDate(); d.setDate(Math.min(day, last)); return opsYmd(d); };
// 만료 2달 전 · 1달 전 알림: [{id, name, kind:'m2'|'m1', label, due, end}] — 「확인」한 것(acks[id][kind]) · 만료 7일이 지난 것은 뺌
function opsPromoAlerts(data, today, months){   // months: 몇 달 전에 알릴지 (기본 [2, 1] · 첫 화면 공통 업무 관리에서 바꿈 2026-11-24)
  const out=[], acks=(data && data.acks)||{}, M=(months && months.length ? months : [2,1]);
  const rows=(data && data.rows)||[], ids=new Set(rows.map(r=>r.id));
  rows.forEach(r=>{ const p=opsPeriod(r.period); if(r.ended || (r.renewed && ids.has(r.renewed.to)) || !p.to || opsYmd(new Date(new Date(p.to+'T00:00').getTime()+7*864e5)) < today) return;   // 폐지한 것(r.ended · 2026-11-30) · 다음 해로 연장한 것(r.renewed · 새 줄이 있을 때 · 2026-12-01 promo.js) · 기간 끝이 없거나 만료 7일이 지났으면 알림 없음
    M.map(n=>['m'+n, n, `만료 ${n}달 전`]).forEach(([k,n,l])=>{ if((acks[r.id]||{})[k]) return; out.push({id:r.id, name:String(r.name||'').split('\n')[0], kind:k, label:l, due:opsAddMonths(p.to, -n), end:p.to, owner:String(r.owner||'').trim()}); }); });   // owner = 그 프로모션의 담당자 (2026-11-30 · 있으면 첫 화면이 그 사람의 개인 업무로)
  return out;
}

// ---- 협업 여행사 집계기록 주기 (2026-11-24 · agency.html · 첫 화면 공통 업무) ----
// cycle = 3(분기) · 6(반기 · 기본) 개월. 달력 기준으로 나눔 (반기 = 1~6월 · 7~12월, 분기 = 1~3 · 4~6 · 7~9 · 10~12월)
function opsAggPeriod(ymd, cycle){ const c=+cycle===3?3:6, d=new Date(ymd+'T00:00'), y=d.getFullYear(), s=Math.floor(d.getMonth()/c)*c;
  const from=opsYmd(new Date(y, s, 1)), to=opsYmd(new Date(y, s+c, 0)), n=s/c+1;
  return {from, to, label: c===6 ? `${y} ${n===1?'상반기':'하반기'}` : `${y} ${n}분기`}; }
// 집계를 넣어야 할 때: 바로 앞 기간(끝난 기간)의 기록이 아직 없으면 {label, from, to, due(다음 기간 첫날)}
function opsAggDue(data, today){ const c=(data && data.cycle)||6, cur=opsAggPeriod(today, c), prevDay=opsYmd(new Date(new Date(cur.from+'T00:00').getTime()-864e5)), p=opsAggPeriod(prevDay, c);
  return opsAggHas(data, p) ? null : {...p, due:cur.from}; }
// 그 기간의 집계 기록이 있나 (2026-11-30): 이름이 같은 기록 · 또는 그 기간의 달이 모두 어떤 기록의 기간 안 (반기 기록이 그 안의 분기를 · 분기 기록 둘이 그 반기를 채움 — 주기를 바꿔도 다시 넣으라고 하지 않게)
function opsAggHas(data, p){ const R=((data && data.records)||[]); if(R.some(r=>r.label===p.label)) return true; const yms=[];
  for(let d=new Date(p.from+'T00:00'); opsYmd(d)<=p.to; d.setMonth(d.getMonth()+1)) yms.push(opsYmd(d).slice(0,7));
  return !!yms.length && yms.every(ym=>R.some(r=>String(r.from||'').slice(0,7)<=ym && String(r.to||'').slice(0,7)>=ym)); }
// 기간 이름(「2026 3분기」 · 「2026 하반기」) → {label, from, to} (못 읽으면 null)
// 협업 여행사 만료 알림 몇 달 전 (2026-12-01 · 공통 업무 설정 rules 의 agyear.months · 「2, 1」 → [2, 1] · 협업은 그 해 12월 31일까지라 1~11달)
function opsAgMonths(v){ const L=[...new Set(String(v==null || String(v).trim()==="" ? "2, 1" : v).split(/[^\d]+/).map(Number).filter(n=>n>0 && n<=11))].sort((a,b)=>b-a); return L.length ? L : [2, 1]; }
function opsAggOfLabel(label){ const m=String(label||'').match(/^(\d{4}) (?:([1-4])분기|(상|하)반기)$/); if(!m) return null;
  return m[2] ? opsAggPeriod(`${m[1]}-${String((+m[2]-1)*3+1).padStart(2,'0')}-01`, 3) : opsAggPeriod(`${m[1]}-${m[3]==='상'?'01':'07'}-01`, 6); }

// ---- 공통 업무에서 배정해 만든 개인 업무 (2026-11-30 · 첫 화면 공통 업무 줄의 담당자 고르기 · js/commonmgr.js cmwAsk) ----
// 그 개인 업무 줄의 d.cm = {id(알림 종류), keys, made, href, by, at}. 원래 일이 끝났으면(분실물 신고가 처리완료 · 직접 추가한 예약을 목록에서 뺌 · 프로모션 알림이 없어짐 · 여행사 집계 기록을 넣음 · 재고조사를 마침) true →
//  나의 할일(js/group/16-etc-tasks.js etcRows) · 첫 화면(js/portal.js dashRecs)이 그 업무를 보이지 않음 (줄은 그대로 남음 · 따로 저장하지 않고 읽을 때 가림). items = 받은 공유 기록 전체
// 예약 취소 요청 목록 (2026-11-30 · cancel.html 과 같은 읽기 — js/cancel.js fromItems): 통화 구분 「취소요청」 · id cxreq0 · cxreq1 … 의 가장 최근 저장분을 이어 붙임
function opsCxRows(items){ const ps=(items||[]).filter(x=>!x.deleted && x.callType==='취소요청' && /^cxreq\d+$/.test(x.id||'')).map(x=>{ let j=null; try{ j=JSON.parse(x.history||'null'); }catch(_){} return j && Array.isArray(j.rows) ? j : null; }).filter(Boolean);
  if(!ps.length) return []; const at=ps.map(p=>String(p.at||'')).sort().pop();
  return ps.filter(p=>String(p.at||'')===at).sort((a,b)=>a.part-b.part).flatMap(p=>p.rows); }
// ---- 과업이 등록된 곳 (2026-11-30 · 운영팀 「과업을 누르면 그 과업이 등록된 곳으로 · 나의 할일에도 바로 연결되는 버튼 · 사고현황 접수처럼」 · CLAUDE.md 0절 헌법 여덟) ----
// 「개인업무」 줄(d)이 어느 화면에서 생겼는지 → {href, src} 또는 null. 첫 화면(js/portal.js)은 줄을 누르면 href 로, 나의 할일(js/mytask.js)은 src 글자 단추를 둠
//  ① d.link = {href, src} — 새로 만드는 자동 과업은 이것을 넣는다 ② d.acc = 사고 id(사고현황 접수) ③ d.cm = 공통 업무에서 배정 · 담당 자동 배정 · 예약 취소 요청(d.cm.href)
//  href 는 저장소 맨 위 화면 이름으로 시작하는 상대 주소만 (js/menu.js 의 나의 할일 팝업이 같은 모양만 받아 옮겨 감)
const OPS_LINK_OK = /^(?:[a-z][a-z0-9-]*\.html|document\/)(?:[?#].*)?$/;
const OPS_CM_SRC = {quote:'고객 견적 요청', acc:'사고현황 접수', stock:'재고관리', promo:'기업 프로모션', agency:'협업 여행사', agyear:'협업 여행사', lost:'분실물', cancel:'예약 취소 요청', bookadd:'예약 현황', work:'근무일정표', newmem:'멤버관리', ment:'전화 멘트', pressnew:'홍보 기자 리스트', pressrev:'홍보 기자 리스트', cafe:'식음업장 메뉴', mailfwd:'메일 포워딩'};
function opsTaskLink(d){ if(!d) return null;
  const ok = h => OPS_LINK_OK.test(String(h||''));
  //  없앤 화면(유류비 지불증 fuel.html · 2026-12-05)으로 가던 예전 과업 → 그 출장(근무일정표)으로 · 출장을 모르면 이어진 곳 없음 (저장된 과업은 고치지 않음)
  if(d.link && /^fuel\.html(?:[?#]|$)/.test(String(d.link.href||''))) return d.lv ? {href:'work.html?open='+encodeURIComponent(d.lv), src:'근무일정표'} : null;
  if(d.link && ok(d.link.href)) return {href:d.link.href, src:String(d.link.src||'바로가기')};
  if(d.acc) return {href:'accident.html?open='+encodeURIComponent(d.acc), src:'사고'};
  if(d.cm && ok(d.cm.href)) return {href:d.cm.href, src:OPS_CM_SRC[d.cm.id] || '공통 업무'};
  return null; }
function opsCmEnded(d, items, today=opsToday()){ const c=d && d.cm; if(!c || !c.id || !items || !items.length) return false;
  const keys=Array.isArray(c.keys) ? c.keys : []; if(!keys.length) return false;
  const H = id => { const it=items.find(x=>x.id===id && !x.deleted); try{ return JSON.parse((it && it.history)||'null'); }catch(_){ return null; } };
  try{
    if(c.id==='lost') return keys.every(k=>{ const r=items.find(x=>x.id===k); if(!r || r.deleted) return true; const j=opsParse(r), s=j && j.d; return !s || opsLostDone(s) || (s.kind==='분실 신고' && opsLostOver(s, today)); });   // 1주일이 지난 신고(미반환 종료)도 끝 (2026-12-22)
    if(c.id==='bookadd'){ const rows=[...(((H('mabangdb')||{}).rows)||[]), ...(((H('bookdb')||{}).rows)||[])]; return keys.every(k=>!rows.some(x=>x.at===k)); }
    if(c.id==='promo'){ const P=H('promodb'); return keys.every(k=>{ const kind=String(k).split('|').pop(), n=+kind.slice(1)||0; return !opsPromoAlerts(P, today, n ? [n] : null).some(a=>a.id+'|'+a.kind===k); }); }
    if(c.id==='agency'){ const A=H('agencydb'); return !!A && keys.every(k=>{ const p=opsAggOfLabel(k); return p ? opsAggHas(A, p) : (A.records||[]).some(r=>r.label===k); }); }
    if(c.id==='cancel'){ const R=opsCxRows(items); return keys.every(k=>{ const r=R.find(x=>x.id===k); return !r || !!r.done; }); }   // 예약 취소 요청이 처리 완료(또는 없어짐) — 2026-11-30
    if(c.id==='mailfwd') return keys.every(k=>{ const r=items.find(x=>x.id===k); if(!r || r.deleted) return true; let j=null; try{ j=JSON.parse(r.history||'null'); }catch(_){} const dn=j && j.d && j.d.done; return !j || !j.d || Object.values(dn||{}).some(Boolean); });   // 메일 포워딩이 처리 완료(누구든 · d.done)되었거나 삭제됨 (2026-12-23 · js/mailfwdlib.js)
    if(c.id==='cafe') return true;   // 2026-12-12 식음 메뉴 점검 알림을 없앰 — 배정됐던 과업은 끝난 것으로 봄
    if(c.id==='work') return true;   // 2026-12-11 다음 달 근무표 만들기 알림을 없앰 — 배정됐던 과업은 끝난 것으로 봄
    if(c.id==='ment'){ const L=((H('mentdb')||{}).items)||[]; return keys.every(k=>{ const i=String(k).lastIndexOf('|'), m=L.find(x=>x.id===String(k).slice(0,i)); return !m || String(m.until||'')!==String(k).slice(i+1); }); }   // 통화멘트 점검: 그 멘트가 없어졌거나 유효기간을 고침 (2026-12-03 · js/ment.js)
    if(c.id==='stock'){ const S=H('stockcfg'); return !!(S && S.d && S.d.next) && keys.every(k=>S.d.next!==k); }
  }catch(_){}
  return false; }
// ===== 근무일정표 (2026-12-01 · work.html · js/work.js · 첫 화면 오늘 · 내일 근무자 js/portal.js workHTML) =====
//  설정 줄 workcfg (통화 구분 「근무일정설정」) {staff:[{name, show, pos, t}], pos:[{id, name}], reasons:[…], log}
//  달마다 한 줄 workYYYYMM (id 는 영문 소문자 · 숫자만 · 통화 구분 「근무일정」) {ym, staff:[이름], rules:{이름:{pos, t, off:[요일 0=일 … 6=토]}}, cells:{날짜:{자리 id:[{s:이름, t:출근 시각, m:짧은 표시}]}}, days:{날짜:{label, hol}}, fixed:{at, by}, made:{at, by}, log:[{at, by, what, reason}]}
const OPS_WORK_POS = [{id:'walk', name:'일출 산책'}, {id:'bj1', name:'봉정'}, {id:'short', name:'단기'}, {id:'guide', name:'해설/원내'}, {id:'gok', name:'곡신문'}, {id:'chi', name:'치허문'}];
const OPS_WORK_REASONS = ['개인 사정', '병가', '연차 · 휴가', '근무 교대', '행사 · 단체 응대', '인원 부족 · 충원', '단기인력 출근 조정', '일정 착오 정정', '기타 (직접 입력)'];   // 「단기인력 출근 조정」 2026-12-05 운영팀 — 설정에 저장한 목록에도 한 번 더함(js/work.js reasons · why5)
const opsYmAdd = (ym, n) => { const [y,m]=String(ym).split('-').map(Number), d=new Date(y, m-1+n, 1); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`; };
//  그 달의 마지막 월요일 (다음 달 근무표 만들기 알림 날)
const opsWorkLastMon = ym => { const [y,m]=String(ym).split('-').map(Number), d=new Date(y, m, 0); while(d.getDay()!==1) d.setDate(d.getDate()-1); return opsYmd(d); };
//  구분은 이름마다 하나 (2026-12-01 운영팀 「봉정 1과 2는 나누어지지 않아」 — 예전의 봉정 두 줄(bj1 · bj2)처럼 같은 이름이 둘이면 첫 것으로 합침)
const opsWorkUniq = P => { const seen=new Set(); return (P||[]).filter(p=>{ const k=String(p && p.name||'').trim(); if(!k || seen.has(k)) return false; seen.add(k); return true; }); };
//  2026-12-09 운영팀 「전체 팀에서 다 공유 · 구분은 이렇게」: 설정의 구분 목록을 새 목록으로 — 설정 줄 workcfg 의 posv 가 2 가 아니면(새 목록으로 한 번도 저장하지 않았으면) 예전 목록(cfg.pos)을 읽지 않고 아래 새 기본을 씀
//   이미 만든 달의 구분은 그 달 줄(W.pos)에 있어 그대로 · 설정을 저장하면 posv 2 와 함께 그 목록이 남음(예전 목록은 pos0 에)
const OPS_WORK_POS2 = [{id:'office', name:'사무실'}, {id:'chi', name:'치허문'}, {id:'gok', name:'곡신문'}, {id:'guide', name:'해설사'}, {id:'mabang', name:'몽몽마방'}, {id:'chabang', name:'몽몽차방'}, {id:'gagabb', name:'가가빈빈'}, {id:'hyunam', name:'현암'}, {id:'sadam', name:'사담'}, {id:'sumok', name:'수목'}, {id:'mihwa', name:'미화'}];
const opsWorkPos = cfg => (cfg && cfg.posv===2 && Array.isArray(cfg.pos) && cfg.pos.length) ? opsWorkUniq(cfg.pos) : OPS_WORK_POS2;
// ===== 근무 기본 (2026-12-09 운영팀 「팀별 기본 구분 · 같은 팀 안에서도 사람마다 · 사람 근무유형」 · 넣는 창 js/workmem.js SY_WM — 멤버관리 · 근무일정표가 같이 씀) =====
//  설정 줄 workmem (통화 구분 「근무일정설정」 · 서버 코드 그대로) {types:[{id, name, in, out}], teamPos:{팀 id:구분 id}, teamType:{팀 id:근무유형 id}, teamDays:{팀 id:[요일]}, by:{이름:{pos:구분 id, type:근무유형 id, days:[요일 0=일 … 6=토]}}, log}
//   근무유형 = 출근 · 퇴근 시각 한 쌍(이름은 선택) · 처음 넷은 예전 「팀 근태 보드」의 시간대 · 사람의 기본 구분 = 그 사람 것(by.pos) → 없으면 그 사람 팀의 기본(teamPos)
//   근무 요일(days)을 정하지 않은 사람은 모든 요일 — 근무 규칙 창의 처음 값(js/work.js ruleOpen)과 그 사람의 출퇴근 시각(opsAttDef · js/att.js DEF · js/work.js effOf)이 읽음
const OPS_WM_ID = 'workmem', OPS_WM_CT = '근무일정설정';
const OPS_WM_TYPES = [{id:'A', name:'', in:'08:00', out:'18:00'}, {id:'B', name:'', in:'08:30', out:'18:30'}, {id:'C', name:'', in:'09:00', out:'18:00'}, {id:'D', name:'', in:'08:00', out:'17:00'}];
const opsWmOkT = t => /^\d{2}:\d{2}$/.test(String(t||'')) ? String(t) : '';
//  근무유형 순서 = 출근 시각 오름차순 · 같으면 퇴근 시각 오름차순 (2026-12-17 운영팀 「시작 시간부터 오름차순 · 동일한 시작 시간이면 끝나는 시간 기준」) — 목록 · 고르기 칸 모두 이 순서
const opsWmTSort = L => L.slice().sort((a,b)=>String(a.in||'').localeCompare(String(b.in||'')) || String(a.out||'').localeCompare(String(b.out||'')));
const opsWmTypes = h => { const L=(h && Array.isArray(h.types) ? h.types : []).filter(t=>t && t.id && opsWmOkT(t.in) && opsWmOkT(t.out)); return opsWmTSort(L.length ? L : OPS_WM_TYPES); };
const opsWmTypeLab = t => `${t.in}–${t.out}`;   // 2026-12-12 운영팀 「근무유형은 이름 넣는 것을 없애줘 · 그냥 시간으로」: 고르는 곳 · 보이는 곳 모두 시간만 — 저장된 이름(types[].name)은 지우지 않고 쓰지 않음
const opsWmOf = (h, name) => { const o=(h && h.by && h.by[name])||{}; return {pos:String(o.pos||''), type:String(o.type||''), days:Array.isArray(o.days) ? o.days.filter(w=>w>=0 && w<=6) : null}; };
//  여러 팀에 든 사람 (2026-12-10 운영팀 「직접 고르게」): 그 사람 팀들의 기본 구분이 서로 다르면 한 팀 것을 조용히 고르지 않음 — opsWmTeamPos 는 '' (정해지지 않음) · 후보는 opsWmTeamPosAll · 멤버 근무유형에서 그 사람의 기본 구분을 직접 고름
//   팀들의 기본 구분이 같거나 한 팀만 있으면 지금처럼 그 구분 · 「근무표에 넣지 않음」 팀은 이 비교에서 뺌
const opsWmTeamPosAll = (h, teamH, name) => { const T=(h && h.teamPos)||{}, O=(h && h.teamOff)||{}; return [...new Set(SY_TEAM.of(teamH, name).filter(id=>T[id] && !O[id]).map(id=>String(T[id])))]; };
const opsWmTeamPos = (h, teamH, name) => { const L=opsWmTeamPosAll(h, teamH, name); return L.length===1 ? L[0] : ''; };
//  근무표에 넣지 않는 팀 (2026-12-10 운영팀 「경영진은 근무일정표에 안 들어가도 돼」): workmem 의 teamOff {팀 id:1} — 설정 「구분 · 팀 기본 구분」에서 그 팀을 「근무표에 넣지 않음」으로 고름
//   그런 팀에만 든 사람 = 근무표 만들기 · 다시 채우기의 근무자에서 빠짐(자기 기본 구분이 있어도) · 넣는 팀에도 함께 든 사람은 넣는 팀 기준으로 들어감 · 팀이 없는 사람은 해당 없음
//   사람마다도 (2026-12-12 운영팀 「멤버 근무유형에서 근무표에 넣지 않음도 추가」): by[이름].off = 1 이면 팀과 상관없이 넣지 않음
//   팀의 것은 기본값일 뿐 (2026-12-12 운영팀 「팀 기본 구분은 그 팀 사람들이 디폴트로 가질 것 · 멤버에서 넣지 않음인 사람만 빠지게 · 다시 구분을 지정받으면 다시 나오게」): 멤버가 자기 기본 구분을 정했으면 팀이 「넣지 않음」이어도 들어감 · 자기 구분이 없을 때만 팀의 것을 따름
const opsWmOff = (h, teamH, name) => { const b=h && h.by && h.by[name]; if(b && b.off) return true; if(b && b.pos) return false; const O=(h && h.teamOff)||{}, L=SY_TEAM.of(teamH, name); return !!L.length && L.every(id=>!!O[id]); };
const opsWmPos = (h, teamH, name) => opsWmOf(h, name).pos || opsWmTeamPos(h, teamH, name);
//  팀 기본 근무유형 · 근무 요일 (2026-12-12 운영팀 「팀 기본 구분에 근무유형이랑 근무요일도 · 다르면 개인이 바꿀 거니까」): workmem 의 teamType {팀 id:근무유형 id} · teamDays {팀 id:[요일]} (모든 요일이면 없음)
//   읽는 순서 = 그 사람 것(by.type · by.days) → 그 사람 팀의 기본 → 지금의 기본(근무유형 없음 · 모든 요일) · 여러 팀에 든 사람은 기본 구분과 같게: 팀들의 값이 하나로 모이면 그것 · 서로 다르면 정해지지 않음 · 「근무표에 넣지 않음」 팀은 뺌
//   팀 기본을 고르지 않은 팀의 사람은 예전과 똑같음 · teamH 를 주지 않으면 예전처럼 그 사람 것만
const opsWmTeamTypeAll = (h, teamH, name) => { if(!teamH) return []; const T=(h && h.teamType)||{}, O=(h && h.teamOff)||{}, ok=new Set(opsWmTypes(h).map(t=>t.id)); return [...new Set(SY_TEAM.of(teamH, name).filter(id=>T[id] && !O[id] && ok.has(String(T[id]))).map(id=>String(T[id])))]; };
const opsWmTeamType = (h, teamH, name) => { const L=opsWmTeamTypeAll(h, teamH, name); return L.length===1 ? L[0] : ''; };
const opsWmTeamDays = (h, teamH, name) => { if(!teamH) return null; const T=(h && h.teamDays)||{}, O=(h && h.teamOff)||{}, L=[...new Set(SY_TEAM.of(teamH, name).filter(id=>Array.isArray(T[id]) && !O[id]).map(id=>JSON.stringify([...new Set(T[id].filter(w=>w>=0 && w<=6))].sort())))]; return L.length===1 ? JSON.parse(L[0]) : null; };
const opsWmType = (h, teamH, name) => opsWmOf(h, name).type || opsWmTeamType(h, teamH, name);
//  공휴일 근무 (2026-12-17 운영팀 「공휴일에 휴무를 하는 계약이 있고 근무를 하는 계약이 있어」): by[이름].hol=1 = 공휴일에도 근무 · 없으면 휴무(처음 값) — 근무표를 만들거나 다시 채울 때 휴무인 사람은 공휴일 칸에 넣지 않음
const opsWmHolWork = (h, name) => !!(h && h.by && h.by[name] && h.by[name].hol);
const opsWmDays = (h, teamH, name) => opsWmOf(h, name).days || opsWmTeamDays(h, teamH, name);   // null = 모든 요일
const opsWmTime = (h, name, teamH) => { const k=opsWmType(h, teamH, name), t=k && opsWmTypes(h).find(x=>x.id===k); return t ? {in:t.in, out:t.out} : {in:'', out:''}; };
//  달 줄을 읽을 때 같은 이름의 구분을 하나로 (2026-12-01 · 봉정 두 줄 → 한 줄): 둘째 것(예전 기본 bj2 포함)의 이름들을 첫 것으로 옮기고 휴무 규칙의 기본 자리도 · 다음에 저장할 때 합친 모양으로 남음 (이름은 하나도 버리지 않음)
function opsWorkNorm(W, cfg){ if(!W) return W;
  const P0=(Array.isArray(W.pos) && W.pos.length) ? W.pos : (cfg && Array.isArray(cfg.pos) && cfg.pos.length) ? cfg.pos : OPS_WORK_POS, first={}, map={}, P=[];
  P0.forEach(p=>{ const k=String(p && p.name||'').trim(); if(!k) return; if(first[k]) map[p.id]=first[k]; else { first[k]=p.id; P.push({...p}); } });
  if(P.some(p=>p.id==='bj1') && !P.some(p=>p.id==='bj2')) map.bj2='bj1';
  const has=Object.values(W.cells||{}).some(o=>Object.keys(o||{}).some(id=>map[id])) || Object.values(W.rules||{}).some(r=>r && (map[r.pos] || Object.values(r.by||{}).some(v=>map[v]))) || P.length!==P0.length;
  if(!has) return W;
  const C={}; Object.entries(W.cells||{}).forEach(([d, o])=>{ const n={}; Object.entries(o||{}).forEach(([id, L])=>{ const T=n[map[id]||id]=n[map[id]||id]||[]; (L||[]).forEach(x=>{ if(x && x.s && !T.some(z=>z.s===x.s)) T.push(x); }); }); C[d]=n; });
  const R={}; Object.entries(W.rules||{}).forEach(([k, r])=>{ R[k]={...r, pos:map[r && r.pos]||(r && r.pos)||'', ...(r && r.by ? {by:Object.fromEntries(Object.entries(r.by).map(([w, v])=>[w, map[v]||v]))} : {})}; });   // 요일별 구분(by)도
  return {...W, pos:P, cells:C, rules:R}; }
//  그날 자리별 근무자 [{pos, list}] (이름이 하나도 없는 자리는 뺌)
function opsWorkDay(W, cfg, day){ W=opsWorkNorm(W, cfg); const C=(W && W.cells && W.cells[day]) || {}, P=(W && Array.isArray(W.pos) && W.pos.length) ? W.pos : opsWorkPos(cfg);   // 구분은 달마다 (W.pos · 2026-12-01) · 없으면 설정
  return P.map(p=>({pos:p, list:(C[p.id]||[]).filter(x=>x && x.s)})).filter(x=>x.list.length); }
const opsWorkShow = (cfg, name) => { const s=((cfg && cfg.staff)||[]).find(x=>x.name===name); return (s && String(s.show||'').trim()) || name; };
const opsWorkId = (ym, team) => 'work'+String(ym).replace('-','')+(team||'');   // 달 줄 id (서버는 id 에 영문 소문자 · 숫자만 받음) · 팀 근무표면 뒤에 팀 id (2026-12-03 · work202612tab12cd) · 팀 없음(예전 줄) = 뒤에 없음
// ===== 팀 (2026-12-03 운영팀 「멤버관리에서 팀을 추가 · 팀별로 근무 일정표 · 팀은 바뀔 수 있어 설정 버튼」) =====
//  설정 줄 teamdb (통화 구분 「팀설정」 · 서버 코드는 그대로) {teams:[{id:'t'+영문 소문자 · 숫자, name}], of:{멤버 이름:팀 id}, log}
//  멤버관리(index.html#members · js/portal.js)에서 멤버마다 팀을 고르고 「설정」 창에서 팀 목록을 고침 · 팀을 빼면 그 팀이던 멤버는 「팀 없음」(of 는 남지만 읽지 않음)
//  근무일정표(js/work.js)는 팀마다 달 줄 opsWorkId(ym, 팀 id) · 첫 화면 캘린더 「근무」 · 자동 출근 · 다음 달 근무표 알림은 그 달의 줄을 모두 읽음(opsWorkRows)
const OPS_TEAM_ID = 'teamdb';
const opsTeams = h => (h && Array.isArray(h.teams)) ? h.teams.filter(t=>t && /^t[a-z0-9]{2,12}$/.test(String(t.id||'')) && String(t.name||'').trim()) : [];
//  한 사람이 팀 여럿 (2026-12-04 운영팀 「한 사람이 2개의 팀에 소속」): 읽기 · 쓰기는 js/common.js SY_TEAM (of = 첫 팀 · ofs = 모두) — opsTeamsOf = 그 사람의 팀 모두 · opsTeamOf = 첫 팀
const opsTeamsOf = (h, name) => SY_TEAM.of(h, name);
const opsTeamOf = (h, name) => opsTeamsOf(h, name)[0] || '';
const opsTeamName = (h, id) => (opsTeams(h).find(t=>t.id===id)||{}).name || '';
//  그 달의 근무표 줄 모두 [{team, W}] (team '' = 팀 없음 · 예전 줄) — items = calls 목록
function opsWorkRows(items, ym){ const pre='work'+String(ym).replace('-',''), out=[];
  (items||[]).forEach(it=>{ if(!it || it.deleted) return; const id=String(it.id||''); if(!id.startsWith(pre)) return; const team=id.slice(pre.length); if(team && !/^t[a-z0-9]+$/.test(team)) return;
    let W=null; try{ W=JSON.parse(it.history||'null'); }catch(_){} if(W) out.push({team, W}); });
  return out; }
//  그 달 근무표가 모두 확정됐나 (하나라도 있고 · 있는 것이 모두 확정) — 다음 달 근무표 만들기 알림이 빠지는 때
const opsWorkAllFixed = (items, ym) => { const R=opsWorkRows(items, ym); return !!R.length && R.every(r=>!!(r.W && r.W.fixed)); };
// ===== 근태 공통 (2026-12-01 · js/att.js 와 같은 줄 att{YYYYMM}{이름 해시} — 해시는 js/att.js 의 hash 와 같아야 함) =====
//  나의 할일 「출근 찍기」 · 「퇴근 찍기」 (운영팀 「출근찍기랑 퇴근 찍기에 대한 나의 할일을 모두에게 오늘 마감 할일로 · 다들 까먹지 않게」):
//   그날 근무인 사람(근무일정표 · 자동 출근과 같은 기준)에게 오늘 마감 과업 「퇴근 찍기」(퇴근이 없으면) · 찍으면 저절로 빠짐 · 체크 = 지금 시각으로 찍기 — 「출근 찍기」는 같은 날 저녁에 뺌(출근은 로그인할 때 · 그날 첫 접속 때 저절로)
//   따로 저장하는 과업 줄은 없음 (근태 기록을 읽어 그때그때 만듦) · js/group/14-task-sim.js myDueList · js/mytask.js tkHTML · js/group/15-lock-popups.js 알림 · js/portal.js 오늘까지
//   배포 사이트에서는 근무일정표(DEV_PAGES)가 가려진 동안 안 나옴
// ===== 휴가 신청 (2026-12-02 운영팀 「개인이 미리 연차나 반차 신청한 게 뜨게 · 모두에게 공유 · 캘린더에도」) =====
//  공유 기록(calls) 신청 하나 = 한 줄 id lv{…} (통화 구분 「휴가」) {name, kind, d1, d2, memo, at, by, cancel:{at, by}|null, log:[]} — 취소는 지우지 않고 cancel 에 적음
//  신청 · 목록 · 취소 = 근무일정표 (js/work.js lv…) · 근무일정표 캘린더 이름표 · 첫 화면 캘린더 「근무」 줄(js/portal.js calWorkHTML)이 읽음
const OPS_LV_KINDS = ['연차', '오전 반차', '오후 반차', '반반차', '대체 휴무', '병가', '경조 휴가', '출장', '기타'];   // 출장 = 2026-12-03 운영팀 보고 양식에 있음 · 하루 휴가처럼 휴무 줄로 · 출근으로 셈
const OPS_LV_HALF = ['오전 반차', '오후 반차', '반반차'];   // 하루 안 (끝 날짜 없음)
const OPS_HALF_T = {'오전 반차':{in:'13:00'}, '오후 반차':{in:'08:00', out:'12:00'}};   // 반차 날의 기본 출근 · 퇴근 (2026-12-17 운영팀 「오전 반차 출근 13시 퇴근 예정대로 · 오후 반차 출근 8시 퇴근 12시 · 수정은 할 수 있게」) — 그날 이름표에 넣은 시각이 있으면 그것 · js/att.js HALF_T 와 같게
function opsLeaves(items){ return (items||[]).filter(it=>!it.deleted && it.callType==='휴가').map(it=>{ let h=null; try{ h=JSON.parse(it.history||'null'); }catch(_){}
  return h && !h.cancel && h.name && h.d1 ? {...h, id:it.id, d2:(h.d2 && h.d2>=h.d1) ? h.d2 : h.d1} : null; }).filter(Boolean).sort((a,b)=>a.d1.localeCompare(b.d1) || String(a.name).localeCompare(String(b.name), 'ko')); }
//  출장 시간 (2026-12-12 운영팀 「시작하는 날 옆에 시간 · 끝나는 날 옆에 시간 · 출장이 끝나면 바로 구분대로 복귀」): 출장 휴가에 t1(시작 날의 시작 시각) · t2(끝 날의 끝 시각) — 없으면(예전 것) 하루 종일
//   opsTripSpan = 그날의 출장 구간 {a, b} · 가운데 날은 하루 종일 · 그날 근무 시간을 다 덮지 않으면 근무 칸에 그대로 남음(근무일정표)
const opsTripSpan = (x, d) => { const ok=t=>/^\d{2}:\d{2}$/.test(String(t||'')); return {a:x.d1===d && ok(x.t1) ? x.t1 : '00:00', b:x.d2===d && ok(x.t2) ? x.t2 : '24:00'}; };
const opsLeaveOn = (L, name, d) => (L||[]).find(x=>x.name===name && x.d1<=d && d<=x.d2) || null;
const OPS_ATT_CAT = '근태';   // 2026-12-11 「근태」 구분을 없앰 — 예전에 저절로 생긴 근태 과업을 가려내는 데만 씀 (아래 opsTaskOff)
// 없앤 자동 과업 가리기 (2026-12-11 운영팀 「근태 구분이 필요 없어졌어 · 해당 내용 삭제」): 구분이 「근태」이고 저절로 생긴 것(다른 곳과 이어진 것 — 휴가 · 출장 신청서 d.lv · 공통 업무 배정 d.cm)과 다음 달 근무표 만들기 배정(d.cm.id work)은 나의 할일 · 첫 화면 · 과업 알림에 보이지 않음
//  줄은 지우지 않음(철칙 2) · 사람이 직접 적어 「근태」에 넣어 둔 업무는 그대로 그 사람의 구분으로 남음
function opsTaskOff(d){ return !!d && ((d.cm && d.cm.id==='work') || (d.list===OPS_ATT_CAT && !!(d.cm || d.lv || d.link || d.acc))); }   //   // 나의 할일 구분 — 퇴근 찍기 · 휴가 과업(승인신청서 · 출장 신청서 …) (2026-12-03 운영팀 「구분은 근태로」 · js/work.js ATT_CAT 과 같게)
const OPS_ATT_IN = '08:00';   // 출근 = 그날 처음 접속(로그인) 때 이 시각으로 · 실제 시각은 login (2026-12-02 운영팀 「8시 출근이어서 8시로 우선은」 · js/att.js ATT_IN 과 같게)
//  기본 출근 · 퇴근 시각 = 근무일정표 「기본 설정」(workcfg 의 attIn · attOut · 2026-12-03) — 없으면 08:00 · 18:00
//  name · d 를 주면 그 사람 그날의 시각 (2026-12-04 운영팀 「출근시간이 매일 달라지는 사람 · 개인 설정 · 근무일정표에서 그날 시각」):
//   그날 근무표 이름표의 in · out(예전 표시 숫자 (9) = 출근 9:00) → 근태 설정 줄 attp{이름 해시} {in, out} → 기본 — js/att.js DEF · js/work.js effOf 와 같은 셈
const opsAttDef = (items, name, d) => { const h=opsAttHist(items, 'workcfg')||{}, ok=t=>/^\d{2}:\d{2}$/.test(String(t||'')) ? t : '', B={in:ok(h.attIn)||OPS_ATT_IN, out:ok(h.attOut)||'18:00'};
  if(!name) return B; const P=opsAttHist(items, 'attp'+opsAttHash(name))||{}, O={in:'', out:''}, T=opsWmTime(opsAttHist(items, OPS_WM_ID), name, opsAttHist(items, OPS_TEAM_ID));   // T = 그 사람 근무유형의 시각 (2026-12-09 · 그날 이름표 → 근무유형(자기 것 → 팀 기본 · 2026-12-12) → 예전 근태 설정 → 기본)
  if(d) opsWorkRows(items, String(d).slice(0,7)).forEach(r=>Object.values((r.W.cells||{})[d]||{}).forEach(L=>(L||[]).forEach(x=>{ if(!x || x.s!==name) return;
    const mk=String(x.m||'').trim().match(/^(\d{1,2})(?:\s*[:시]\s*(\d{2}))?/); O.in = O.in || ok(x.in) || (mk && +mk[1]<24 ? `${String(+mk[1]).padStart(2,'0')}:${mk[2]||'00'}` : ''); O.out = O.out || ok(x.out); })));
  const lv=d ? opsLeaveOn(opsLeaves(items), name, d) : null, H=(lv && OPS_HALF_T[lv.kind])||{};   // 반차 날 = 반차 기본 시각
  return {in:O.in||H.in||T.in||ok(P.in)||B.in, out:O.out||H.out||T.out||ok(P.out)||B.out}; };
//  출근으로 적을 시각 (2026-12-04 운영팀 「7시반~8시반 사이면 그냥 8시 · 그 이후면 8시인지 그 이후인지 묻기」): 기본 출근 + 30분(처음 08:00 → 08:30)까지는 기본 출근 시각 · 그 뒤면 null(= 근태의 묻는 창 · js/att.js askIn) — js/att.js inAt 과 같은 셈
const opsAttInAt = (def, t) => { const m=s=>+String(s).slice(0,2)*60 + +String(s).slice(3,5); return m(t) > m(def)+120 ? null : def; };   // 2026-12-17 운영팀 「출근시간 +2시간 이후 접속하면 팝업」 — + 2시간까지는 내 출근 시각(근무유형) · 그 뒤면 null (js/att.js inAt 과 같은 셈 · 예전 + 30분)
const opsAttHash = s => { let h=5381; for(const c of String(s)) h=((h*33)^c.codePointAt(0))>>>0; return h.toString(36); };
const opsAttId = (name, d) => 'att'+String(d).slice(0,7).replace('-','')+opsAttHash(name);
const opsAttHist = (items, id) => { const it=(items||[]).find(x=>x.id===id && !x.deleted); try{ return JSON.parse((it && it.history)||'null'); }catch(_){ return null; } };
const opsAttRec = (items, name, d) => { const h=opsAttHist(items, opsAttId(name, d)); return (h && h.days && h.days[d]) || {}; };
function opsAttWork(items, name, d){ const R=opsWorkRows(items, String(d).slice(0,7)).filter(r=>(r.W.staff||[]).includes(name)); if(!R.length) return true;   // 그 사람이 든 근무표(팀마다 · 2026-12-03)
  return R.some(r=>Object.values((r.W.cells||{})[d]||{}).some(L=>(L||[]).some(x=>x && x.s===name))); }
function opsAttTasks(items, name, d){ return [];   // 2026-12-09 운영팀 「퇴근찍기 없애기」: 나의 할일 「퇴근 찍기」 과업을 없앰 — 부르는 곳(나의 할일 · 첫 화면 · 과업 알림)은 그대로 두고 여기서 빈 목록
  if(!name || (typeof SY_DEV!=='undefined' && SY_DEV.off('work.html'))) return [];
  if((opsAttHist(items, 'workcfg')||{}).attOutTask===false) return [];   // 근무일정표 「알림」 의 퇴근 찍기 켜기 (2026-12-03)
  if(SY_TEAM.isAcct(opsAttHist(items, SY_TEAM.ID)||{}, name) && !opsAttRec(items, name, d).in) return [];   // 관리자 계정은 출근 · 퇴근 찍기 과업 없음 — 직접 출근을 찍은 날만 (2026-12-08)
  if(!opsAttWork(items, name, d) && !opsAttRec(items, name, d).in) return [];
  { const lv=opsLeaveOn(opsLeaves(items), name, d); if(lv && !OPS_LV_HALF.includes(lv.kind) && !opsAttRec(items, name, d).in) return []; }   // 하루 휴가(연차 등)인 날은 퇴근 찍기 없음 (2026-12-02)   // 2026-12-02 운영팀 「퇴근찍기는 왜 나의 할일에 안 떠」: 근무표에 그날 근무가 아니어도 출근이 찍혀 있으면 퇴근 찍기를 냄
  if(opsAttRec(items, name, d).none) return [];   // 「출근 안 함」 한 날 (2026-12-04 · js/att.js) = 퇴근 찍기 없음
  const r=opsAttRec(items, name, d), T=(tid, title)=>({kind:'a', rid:'att', tid, day:d, title, due:d, time:opsAttDef(items, name, d).out, list:OPS_ATT_CAT, done:false, memo:'', subs:[], src:'근태', srcAttr:'data-goopen="index.html#att"', link:1, canDel:false, _r:{}, _t:{}});   // 「근태」 단추 = 근태 창 (index.html#att · js/att.js)
  return !r.out ? [T('out', '퇴근 찍기')] : []; }   // 퇴근 찍기 = 알림 시각 기본 퇴근 시각(근무일정표 「기본 설정」 · 처음 18:00) — 나의 할일에 「18:00」 · 그 시각에 과업 알림(시각 알림 · js/group/15-lock-popups.js checkTimed) (2026-12-03 운영팀)   // 「출근 찍기」 과업은 뺌 (2026-12-01 저녁 — 출근은 로그인 · 그날 첫 접속 때 저절로)
//  지금 시각으로 찍기 (tid 'in' = 출근 · 이미 있으면 그대로 / 'out' = 퇴근) → 저장한 줄(item)
async function opsAttPunch(name, tid, from){ const o={}; new Intl.DateTimeFormat('en-CA', {timeZone:'Asia/Seoul', year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', hour12:false}).formatToParts(new Date()).forEach(p=>{ o[p.type]=p.value; });
  const d=`${o.year}-${o.month}-${o.day}`, t=`${String(+o.hour%24).padStart(2,'0')}:${o.minute}`, me=((SY.user && SY.user())||{}).name||name;
  const j=await SY.list(), items=SY.live && SY.live.apply ? SY.live.apply(j.items||[]) : (j.items||[]), id=opsAttId(name, d), it=items.find(x=>x.id===id && !x.deleted);
  const h=opsAttHist(items, id)||{name, ym:d.slice(0,7), days:{}, log:[]}; h.days=h.days||{}; const r={...(h.days[d]||{})}, DF=opsAttDef(items, name, d);
  if(tid==="in" && from==="로그인" && SY_TEAM.isAcct(opsAttHist(items, SY_TEAM.ID)||{}, name)) return it;   // 공용 관리자 계정만 (개인 관리자는 개인처럼 · 2026-12-22)   // 관리자 계정은 로그인해도 출근을 찍지 않음 (2026-12-08 · 여럿이 같이 쓰는 계정)
  if(tid==="out" && !r.out && name===me && window.syAtt && window.syAtt.band && window.syAtt.band(t)) return window.syAtt.punch("out");   // 기본 퇴근 ±1시간 밖이면 근태 창에서 사유를 고르게 (2026-12-03 · 저장은 그 창에서)
  if(tid==='in'){ if(r.in || r.none) return it;   // 「출근 안 함」 한 날은 로그인해도 출근을 찍지 않음 (2026-12-04)
    let v=opsAttInAt(DF.in, t);
    //  2026-12-17: 내 출근 + 2시간 뒤 · 근무표에 쉬는 날 · 하루 휴가인 날은 여기서 적지 않음 → 화면을 다시 연 뒤 js/att.js 자동 출근이 묻는 창(늦은 접속 출근 확인 · 쉬는 날 출근 확인)을 띄움
    if(from==='로그인' && (!v || !opsAttWork(items, name, d) || (()=>{ const lv=opsLeaveOn(opsLeaves(items), name, d); return !!lv && !OPS_LV_HALF.includes(lv.kind); })())) return it;
    if(!v) v=t;   // 기본 출근 + 30분 뒤 = 저장하지 않고 근태의 묻는 창 (로그인 때는 화면을 다시 연 뒤 js/att.js 자동 출근이 물음)
    r.in=v; r.login=t; } else { if(r.out) return it; r.out=t; delete r.none; if(!r.in){ r.in=DF.in; r.auto=1; } } h.days[d]=r;   // 이미 찍은 퇴근은 덮지 않음 — 고치기는 근태 창에서 사유와 함께 (2026-12-02)
  const at=new Date().toISOString(); h.log=[...(h.log||[]), {at, by:me, what:`${+d.slice(5,7)}/${+d.slice(8)} ${tid==='in' ? `출근 ${r.in} (접속 ${t})` : `퇴근 ${t}`} (${from||'나의 할일'})`}].slice(-300);
  const item={...(it||{}), id, callType:'근태', saved:(it && it.saved)||at, takenBy:(it && it.takenBy)||me, owner:'', summary:`근태 ${name} ${d.slice(0,7)}`, history:JSON.stringify(h)}; delete item.date; delete item.org;
  await SY.call({action:'put', item}); if(SY.live && SY.live.post) SY.live.post({t:'put', item}); try{ document.dispatchEvent(new CustomEvent('sy-att', {detail:{name, d}})); }catch(_){}
  return item; }
