// ▣ js/common/15-req-owner.js — 고객 요청 사안(견적 요청 · 분실물 신고 · 예약 취소 요청 · 단체예약 신청 …)의 담당은 한 곳에서 읽음 (SY_REQ · 2026-12-18)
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
  // 담당이 다른 기록에 있는 종류 (2026-12-18 운영팀 「고객 요청 사안에 입력되는 모든 거는 다 담당자를 거기에서 지정」): 알림 id → {opts(담당 고르기 단추에 더할 것), owners(items, keys), set(items, keys, 고른 이름들) → Promise}
  //  여기 없는 종류는 모두 위 개인 업무 줄이 담당(첫 화면 reqWho · 고르면 공통 업무 배정 창 → 개인 업무) — 새 종류가 보드에 더해져도 담당 고르기가 저절로 붙음
  //  gapply 고객 단체예약 신청 = 신청서가 가리키는 단체 예약(history.gid)의 영업 담당(한 명 · group.html 목록 상태 수정 · 담당 없는 예약 창과 같은 칸 owner) — 고르면 그 예약의 영업 담당이 바뀌어 단체 추후 과업이 그 사람의 나의 할일로
  const grpOf = (items, keys) => { const K=[].concat(keys||[]).map(String), a=(items||[]).find(x=>x && !x.deleted && K.includes(String(x.id))), j=a && parse(a), gid=j && j.gid;
    return gid ? (items||[]).find(x=>x && x.id===gid && !x.deleted) || null : null; };
  const grpPut = async (g, to) => { const me=(SY.user()||{}).name||'', at=new Date().toISOString(), was=SY.taskOwn(g)||'';
    const build = r => { let j; try{ j=JSON.parse(r.history||'null'); }catch(_){ j=null; } const line={t:at, by:me, what:`[담당 지정] 영업 담당 ${was||'없음'} → ${to} (고객 요청 사안)`};
      const hist = Array.isArray(j) ? [...j, line] : {...(j||{}), h:[...((j && j.h)||[]), line]};
      return {...r, owner:to, history:JSON.stringify(hist), saved:at}; };
    let item=build(g), res=await SY.call({action:'put', item, base:String(g.updated||'')});
    if(res && res.conflict==='changed' && res.item){ item=build(res.item); res=await SY.call({action:'put', item, base:String(res.item.updated||'')}); }   // 그사이 단체 화면에서 고친 것이 있으면 그 최신 기록 위에 한 번 더
    if(res && res.conflict) throw new Error('그사이 이 예약이 고쳐졌습니다. 다시 골라 주세요');
    item={...item, updated:(res && res.updated)||item.updated}; if(SY.live && SY.live.post) SY.live.post({t:'put', item}); return item; };
  const VIA = {
    gapply: { opts:{one:1, need:1, team:'group.html', def:'담당 없음'}, what:'영업 담당',
      owners: (items, keys) => { const g=grpOf(items, keys), o=g && SY.taskOwn(g); return o ? [o] : []; },
      set: async (items, keys, to) => { const g=grpOf(items, keys); if(!g) throw new Error('신청으로 만든 단체 예약을 찾지 못했습니다'); if(!to[0]) throw new Error('영업 담당은 비울 수 없습니다'); return grpPut(g, to[0]); } } };
  const via = cm => VIA[cm] || null;
  const owners = (items, cm, keys, fallback) => { const v=via(cm); if(v) return v.owners(items, keys); const t=task(items, cm, keys); return t ? SY.ownersOf(t.d, t.it) : SY.names(fallback||''); };
  return Object.freeze({task, owners, via});
})();
