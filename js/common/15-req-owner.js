// ▣ js/common/15-req-owner.js — 고객 요청 사안(견적 요청 · 분실물 신고 · 예약 취소 요청)의 담당은 한 곳에서 읽음 (SY_REQ · 2026-12-18)
// 2026-12-18 운영팀 「다른 곳에서 담당을 바꾸면 여기서도 바뀌어 보이고 · 여기서 바꾸면 다른 곳에서도 바뀌는 · 상호적으로 다 바뀌는 구성」:
//  담당의 진짜 자리 = 그 요청을 가리키는 개인 업무 줄 하나(통화 구분 「개인업무」 · d.cm = {id:'quote'|'lost'|'cancel', keys:[요청 열쇠]}) — 담당 = 그 줄의 d.owners
//  쓰는 곳: 첫 화면 「고객 요청 사안」 · 「개인업무」 창 · 공통 업무 배정(js/commonmgr.js) · 예약 취소 요청 화면 담당 열(js/cancel.js syncTask 가 같은 줄을 만듦 · ownerOf 가 이 줄을 먼저 읽음)
//   · 나의 할일 「고객 견적 요청」 · 과업 알림(요청마다 담당을 따로 정한 견적 요청은 견적서 담당에게서 빠지고 그 담당의 개인 업무로만)
//  그 줄이 없으면 그 요청 쪽 값(취소 요청 줄의 owner · 견적서 담당)을 담당으로 봄 — fallback
//  task(items, 알림 id, 열쇠들) → {it, d} 또는 null · owners(items, 알림 id, 열쇠들, fallback) → ['이름', …]
var SY_REQ = (() => {
  const parse = x => { try{ return JSON.parse(x.history||'null'); }catch(_){ return null; } };
  const task = (items, cm, keys) => { const K=[].concat(keys||[]).map(String); if(!K.length) return null;
    for(const x of (items||[])){ if(!x || x.deleted || x.callType!=='개인업무') continue; const j=parse(x), d=j && j.d; if(d && d.cm && d.cm.id===cm && (d.cm.keys||[]).some(k=>K.includes(String(k)))) return {it:x, j, d}; }
    return null; };
  const owners = (items, cm, keys, fallback) => { const t=task(items, cm, keys); return t ? SY.ownersOf(t.d, t.it) : SY.names(fallback||''); };
  return Object.freeze({task, owners});
})();
