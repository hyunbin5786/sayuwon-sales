// ▣ js/mailfwdlib.js — 메일 포워딩 자료 읽기 · 쓰기 (메일 포워딩 화면 mailfwd.html · 첫 화면 「고객 요청 사안」이 같이 씀 · 2026-12-23)
//  저장: 공유 기록(calls) 한 줄 = 메일 하나 · 통화 구분 「메일포워딩」 · id mf… (서버는 그대로 — 기록 한 줄 저장 put)
//   history = {kind:'mailfwd', d:{title, body, to:[대상 이름], by(보낸 사람), at(보낸 시각), done:{이름:{at}}}, log:[{at, by, what}]}
//  처리 완료는 대상자 가운데 한 사람만 하면 메일 전체가 끝남(2026-12-23 운영팀 「처리는 둘 중 하나만 하면 돼」) — 누가 했는지는 d.done[이름] · 모든 대상자의 고객 요청 사안에서 빠짐
//  여러 사람이 같은 때 체크해도 사라지지 않게: 저장할 때 읽어 온 줄의 수정 일시(base)를 붙이고, 그사이 바뀌었으면 서버가 준 최신 줄 위에 다시 (세 번까지)
//  개인고객 화면의 「메일 포워딩」 단추(통화 기록 · 채널 메일)는 따로 그대로 (js/personal/05-due-start.js)
const SY_MF = (function(){
  const TYPE = '메일포워딩', MAX_BODY = 200000, MAX_BYTES = 1800000;   // 본문 20만 자 · 한 줄 1.8MB (DB 값 하나 2MB 한도 안)
  const of = r => { if(!r || r.callType!==TYPE) return null; let j=null; try{ j=JSON.parse(r.history||'null'); }catch(_){} return j && j.kind==='mailfwd' && j.d ? j : null; };
  const rows = items => (items||[]).filter(r=>r && !r.deleted && r.callType===TYPE).map(r=>{ const j=of(r); return j ? {r, j, d:j.d} : null; }).filter(Boolean)
    .sort((a, b)=>String(b.d.at||b.r.saved||'').localeCompare(String(a.d.at||a.r.saved||'')));
  const to = d => SY.names((d && d.to) || []);
  //  예전 것 (2026-12-23 운영팀 「개인 고객 응대 > 메일 포워딩에 있는 내용은 모두 여기로」 · 같은 날 「개인 고객 응대에 메일 포워딩은 삭제 · 다 메일 포워딩에서만 진행」):
  //   개인고객 통화 가운데 구분 「메일포워딩」 — 줄을 옮기지 않고 그 자리에서 읽고 씀 (처리 완료 = 그 통화의 추후 과업을 끝냄 · 개인고객 화면과 같은 칸 done · doneAt · doneBy · manualDone)
  //   제목 = 메일 제목(note 첫 줄) · 본문 = 메일 전문(history.mail) · 보낸 사람 = 받은 사람(takenBy) · 대상 = 추후 과업 담당 · 과업이 모두 끝났으면 처리 완료(끝낸 사람 = doneBy)
  const OLD_TYPE = '개인고객';
  function old(r, withDel){ if(!r || (r.deleted && !withDel) || r.callType!==OLD_TYPE) return null; let h={}; try{ h=JSON.parse(r.history||'{}')||{}; }catch(_){ return null; }
    if(String(h.cat||'').replace(/\s/g,'')!=='메일포워딩') return null;
    const T=Array.isArray(h.tasks) ? h.tasks.filter(t=>t && !t.deleted) : [], names=[], done={};
    T.forEach(t=>{ const L=SY.whoList(t); L.forEach(n=>{ if(!names.includes(n)) names.push(n); }); if(t.done){ const by=String(t.doneBy||'').trim(); (by && L.includes(by) ? [by] : L).forEach(n=>{ done[n]={at:String(t.doneAt||'')}; }); } });
    const open=T.some(t=>!t.done), note=String(r.note||'').trim();
    return {kind:'old', d:{title:note.split(/\n/)[0] || '(제목 없음)', body:String(h.mail||'') || note, to:names, by:r.takenBy||'', at:r.callStart||r.saved||'', done: T.length && !open ? done : {}}}; }
  const oldRows = items => (items||[]).map(r=>{ const j=old(r); return j ? {r, j, d:j.d, old:1} : null; }).filter(Boolean);
  const isDone = (d, n) => !!((d && d.done) || {})[n];
  const doneBy = d => to(d).filter(n=>isDone(d, n));   // 처리 완료한 사람 (보통 한 명)
  const done = d => doneBy(d).length > 0;               // 한 사람만 처리하면 메일 전체가 처리 완료
  const pending = (items, me) => !me ? [] : [...rows(items), ...oldRows(items)].filter(x=>to(x.d).includes(me) && !done(x.d));   // 나에게 온 것 가운데 아직 아무도 처리하지 않은 것
  const item = (id, j) => ({id, callType:TYPE, saved:j.d.at||new Date().toISOString(), takenBy:j.d.by||'', summary:String(j.d.title||'').slice(0, 200), history:JSON.stringify(j)});
  const tooBig = it => { try{ return new TextEncoder().encode(JSON.stringify(it)).length > MAX_BYTES; }catch(_){ return false; } };
  const check = d => { const t=String(d.title||'').trim(), b=String(d.body||'');
    if(!t) return '메일 제목을 넣어 주세요.';
    if(!b.trim()) return '메일 본문을 넣어 주세요.';
    if(b.length > MAX_BODY) return `메일 본문이 너무 깁니다 (${b.length.toLocaleString()}자). ${MAX_BODY.toLocaleString()}자 아래로 줄여 주세요.`;
    if(!to(d).length) return '포워딩 대상을 한 명 이상 골라 주세요.';
    return ''; };
  // 고쳐 저장: cur = 지금 가진 줄 · fn(j) → 고친 j (null 이면 저장하지 않음) · 그사이 바뀌었으면 최신 줄 위에 다시
  async function change(cur, fn){
    let base=cur, n=0;
    for(;;){ const j0=of(base); if(!j0) throw new Error('메일을 찾지 못했습니다');
      const j=fn(JSON.parse(JSON.stringify(j0))); if(!j) return base;
      const it=item(base.id, j); if(tooBig(it)) throw new Error('메일 본문이 너무 길어 저장할 수 없습니다');
      const res=await SY.call({action:'put', item:it, base:String(base.updated||'')});
      if(res && res.conflict==='changed' && res.item && ++n<3){ base=res.item; continue; }
      if(res && res.conflict) throw new Error(res.conflict==='deleted' ? '그사이 이 메일이 삭제되었습니다' : '그사이 이 메일이 고쳐졌습니다. 다시 해 주세요');
      const saved={...it, updated:(res && res.updated)||it.saved}; if(SY.live) SY.live.post({t:'put', item:saved}); return saved; } }
  // 새 메일 포워딩
  async function add(d, by){ const e=check(d); if(e) throw new Error(e);
    const at=new Date().toISOString(), j={kind:'mailfwd', d:{title:String(d.title).trim(), body:String(d.body), to:to(d), by, at, done:{}}, log:[{at, by, what:'보냄 · '+to(d).join(', ')}]};
    const it=item(SY.newId('mf'), j); if(tooBig(it)) throw new Error('메일 본문이 너무 길어 저장할 수 없습니다');
    const res=await SY.call({action:'put', item:it}); const saved={...it, updated:(res && res.updated)||at}; if(SY.live) SY.live.post({t:'put', item:saved}); return saved; }
  // 대상자의 처리 완료 · 되돌림
  //  처리 완료: 이미 다른 대상자가 처리했으면 그대로(저장 안 함) · 되돌림: 처리한 표시를 모두 지움(다시 모든 대상자에게 보임)
  //  예전 것: 안 끝난 과업을 모두 끝냄 · 되돌리면 끝낸 과업을 모두 다시 엶 (그사이 바뀌었으면 최신 줄 위에 다시)
  async function setOldDone(cur, name, on){
    let base=cur, n=0;
    for(;;){ let h={}; try{ h=JSON.parse(base.history||'{}')||{}; }catch(_){}
      const T=(Array.isArray(h.tasks) ? h.tasks : []).map(t=>({...t})), at=new Date().toISOString();
      T.forEach(t=>{ if(t.deleted) return; if(on && !t.done){ t.done=true; t.doneAt=at; t.doneBy=name; t.manualDone=1; } else if(!on && t.done){ t.done=false; t.doneAt=''; t.doneBy=''; delete t.manualDone; } });
      const open=T.filter(t=>!t.done && !t.deleted).length, first=String(base.note||'').split(/\n/)[0].slice(0,60);
      const it={...base, summary:[first, open ? `추후 과업 ${open}건` : ''].filter(Boolean).join(' · '), history:JSON.stringify({...h, tasks:T})}; delete it.updated;
      const res=await SY.call({action:'put', item:it, base:String(base.updated||'')});
      if(res && res.conflict==='changed' && res.item && ++n<3){ base=res.item; continue; }
      if(res && res.conflict) throw new Error(res.conflict==='deleted' ? '그사이 이 메일이 삭제되었습니다' : '그사이 이 메일이 고쳐졌습니다. 다시 해 주세요');
      const saved={...it, updated:(res && res.updated)||at}; if(SY.live) SY.live.post({t:'put', item:saved}); return saved; } }
  const setDone = (cur, name, on) => old(cur) ? setOldDone(cur, name, on) : change(cur, j=>{ if(!!on===done(j.d)) return null; const at=new Date().toISOString();
    j.d.done = on ? {...(j.d.done||{}), [name]:{at}} : {};
    j.log=[...(j.log||[]), {at, by:name, what:on ? '처리 완료' : '처리 완료 되돌림'}].slice(-60); return j; });
  return Object.freeze({TYPE, MAX_BODY, of, rows, to, old, oldRows, isDone, doneBy, done, pending, check, change, add, setDone, item, tooBig});
})();
