// ▣ js/common/20-form-fields.js — 고객 신청서의 받을 항목 (단체예약 신청서 apply · 사전답사 신청서 visit) — 칸마다 보이기 · 필수 · 미정 버튼 · 칸 이름 · 안내 글 「?」 (2026-12-23)
// ===== 받을 항목 (2026-12-23 운영팀 「고객으로부터 받을 항목이랑 미정버튼을 만들지, 필수로 할지 등의 여부도 다 결정이 될 수 있도록」 · docs/화면/문서-설정.md) =====
//  설정 = {열쇠:{h:1 숨김 · r:1|0 필수 · t:1|0 미정 버튼 · l:'칸 이름' · q:'안내 글'(빈 글 = 「?」 없음)}} — 처음 값(아래 DEF)과 다를 때만 적음 · 하나도 없으면 지금 화면 그대로
//   단체예약 신청서 = 품목 자료(kv catalog)의 apply.fld (단체 「예약 신청서 관리」 › 받을 항목 · 서버 gaApplyCfg) · 사전답사 = kv gdoccfg 의 visit.fld (「사전답사 신청서 관리」 · 서버 gdocCfgSet)
//  잠금(lock) = 꼭 받아야 하는 칸 — s 보이기를 끌 수 없음 · r 필수를 끌 수 없음 (예약을 만들고 연락하는 데 필요하거나 휴관일 · 지난 날짜 · 인원 대조 같은 규칙이 기대는 칸 · why = 말풍선)
//  서버(cloudflare/worker.js FLD_DEF)에 같은 처음 값 · 잠금이 한 벌 더 있음 — 바꾸면 둘 다
var SY_FORMF = (()=>{
  const W_CONTACT = '예약을 만들고 고객께 연락하는 데 꼭 필요한 칸이라 끄거나 필수를 풀 수 없습니다.';
  const W_RULE = '휴관일 · 지난 날짜 · 인원 대조 같은 규칙이 이 칸을 보고 막기 때문에 숨길 수 없습니다. 필수 · 미정 버튼 · 이름은 바꿀 수 있습니다.';
  const W_ITEMS = '신청서의 중심이라 숨길 수 없습니다. 필수 · 이름은 바꿀 수 있습니다.';
  const DEF = {
    apply: [
      {k:'org', l:'단체명', r:1, lock:'sr', why:W_CONTACT},
      {k:'name', l:'담당자 성함', r:1, lock:'sr', why:W_CONTACT},
      {k:'phone', l:'연락처', r:1, lock:'sr', why:W_CONTACT},
      {k:'email', l:'이메일', r:1, q:'사유원 안내서와 견적서 등 방문에 필요한 서류를 보내 드리기 위해 미리 여쭙습니다.'},
      {k:'date', l:'방문일', r:1, t:1, tbd:1, lock:'s', why:W_RULE, q:'여러 날짜 중에서 정하고 싶으시면, 가장 원하시는 날을 방문일로 고르시고 다른 희망일은 아래 「기타 문의」 칸에 적어 주세요.'},
      {k:'tin', l:'입장 시각', r:1, t:1, tbd:1, q:'입장 마감은 오후 3시입니다. 오후 3시 전까지 입장해 주세요.'},
      {k:'people', l:'관람 인원', r:1, t:1, tbd:1, lock:'s', why:W_RULE},
      {k:'veh', l:'차량', r:1, t:1, tbd:1},
      {k:'pay', l:'결제 방법', r:1, t:1, tbd:1},
      {k:'items', l:'원하는 품목', r:1, lock:'s', why:W_ITEMS},
      {k:'memo', l:'기타 문의', r:0},
    ],
    visit: [
      {k:'date', l:'답사 희망일', r:1, tbd:1, lock:'s', why:W_RULE},
      {k:'tin', l:'입장 시각', r:0, tbd:1},
      {k:'people', l:'답사 인원', r:1, tbd:1, lock:'s', why:W_RULE},
      {k:'name', l:'신청자 성함', r:1, lock:'sr', why:W_CONTACT},
      {k:'phone', l:'연락처', r:1, lock:'sr', why:W_CONTACT},
      {k:'memo', l:'요청 사항', r:0},
    ] };
  //  한 칸의 실제 값 {k, show, req, tbd, label, help, d(처음 값)} — 잠긴 것은 설정과 상관없이 처음 값
  const one = (d, c) => { c = c && typeof c==='object' ? c : {}; const L=d.lock||'';
    const show = L.includes('s') ? true : !c.h;
    const req = L.includes('r') ? !!d.r : ('r' in c ? !!c.r : !!d.r);
    const tbd = d.tbd ? ('t' in c ? !!c.t : !!d.t) : false;
    const label = String(c.l||'').trim() || d.l, help = 'q' in c ? String(c.q||'').trim() : (d.q||'');
    return {k:d.k, show, req, tbd, label, help, d}; };
  const eff = (form, fld) => { const F=fld && typeof fld==='object' ? fld : {}, out={}; (DEF[form]||[]).forEach(d=>{ out[d.k]=one(d, F[d.k]); }); return out; };
  //  설정 다듬기 (창에서 고친 것 → 처음 값과 다른 것만)
  const pack = (form, cur) => { const out={}; (DEF[form]||[]).forEach(d=>{ const c=(cur||{})[d.k]; if(!c) return; const L=d.lock||'', o={};
      if(!L.includes('s') && c.show===false) o.h=1;
      if(!L.includes('r') && !!c.req!==!!d.r) o.r=c.req ? 1 : 0;
      if(d.tbd && !!c.tbd!==!!d.t) o.t=c.tbd ? 1 : 0;
      const l=String(c.label||'').trim(); if(l && l!==d.l) o.l=l.slice(0, 40);
      const q=String(c.help==null ? (d.q||'') : c.help).trim(); if(q!==(d.q||'')) o.q=q.slice(0, 400);
      if(Object.keys(o).length) out[d.k]=o; }); return out; };
  //  사전답사 신청서의 글 (2026-12-24 운영팀 「사전 답사 신청서 설정에서 위에 노란색 글씨도 수정」) — notice = 위 노란 안내 · pop = 답사 인원을 2명 이상으로 바꾸면 뜨는 창
  //   저장 = kv gdoccfg 의 visit.txt (처음 값과 다른 것만 · 빈 글도 그대로 = 노란 상자 · 창을 안 보임) · 서버 gdocCfgSet · gdocGet 의 vtxt
  const VTXT = {
    notice:'단체 방문 전에 사유원을 미리 둘러보실 수 있습니다. 사유원 직원의 안내 · 해설 없이 자유롭게 둘러보는 방식이며, 답사는 방문일 이전에만 가능합니다.',
    pop:'사전 답사는 단체예약을 하시는 분들이 방문을 더 원활히 준비하실 수 있도록 1명에 한해 무료로 제공됩니다.\n답사 인원이 2명 이상이면 무료 1명을 뺀 인원의 관람료를 매표소에서 결제해 주세요.\n관람료: 평일 50,000원 · 주말 69,000원' };
  const vtxt = t => { const o={}; Object.keys(VTXT).forEach(k=>{ o[k] = t && typeof t==='object' && typeof t[k]==='string' ? t[k] : VTXT[k]; }); return o; };
  const vtxtPack = cur => { const o={}; Object.keys(VTXT).forEach(k=>{ const v=String((cur||{})[k]==null ? VTXT[k] : cur[k]).replace(/\r\n?/g,'\n').trim().slice(0, 1500); if(v!==VTXT[k]) o[k]=v; }); return o; };
  return { DEF, eff, pack, list:form=>DEF[form]||[], VTXT, vtxt, vtxtPack };
})();
