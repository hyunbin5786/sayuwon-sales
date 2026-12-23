// ▣ js/mailfwdlib.js — 메일 포워딩 자료 읽기 · 쓰기 (메일 포워딩 화면 mailfwd.html · 첫 화면 「고객 요청 사안」이 같이 씀 · 2026-12-23)
//  저장: 공유 기록(calls) 한 줄 = 메일 하나 · 통화 구분 「메일포워딩」 · id mf… (서버는 그대로 — 기록 한 줄 저장 put)
//   history = {kind:'mailfwd', d:{title, body, to:[대상 이름], by(보낸 사람), at(보낸 시각), done:{이름:{at}}}, log:[{at, by, what}]}
//  처리 완료는 대상자 가운데 한 사람만 하면 메일 전체가 끝남(2026-12-23 운영팀 「처리는 둘 중 하나만 하면 돼」) — 누가 했는지는 d.done[이름] · 모든 대상자의 고객 요청 사안에서 빠짐
//  여러 사람이 같은 때 체크해도 사라지지 않게: 저장할 때 읽어 온 줄의 수정 일시(base)를 붙이고, 그사이 바뀌었으면 서버가 준 최신 줄 위에 다시 (세 번까지)
//  개인고객 화면의 「메일 포워딩」 단추는 2026-12-23 없앰 · 그 단추로 적은 예전 기록은 메일 포워딩 기록으로 옮김(아래 migrate)
const SY_MF = (function(){
  const TYPE = '메일포워딩', MAX_BODY = 200000, MAX_BYTES = 1800000;   // 본문 20만 자 · 한 줄 1.8MB (DB 값 하나 2MB 한도 안)
  const of = r => { if(!r || r.callType!==TYPE) return null; let j=null; try{ j=JSON.parse(r.history||'null'); }catch(_){} return j && j.kind==='mailfwd' && j.d ? j : null; };
  const rows = items => (items||[]).filter(r=>r && !r.deleted && r.callType===TYPE).map(r=>{ const j=of(r); return j ? {r, j, d:j.d} : null; }).filter(Boolean)
    .sort((a, b)=>String(b.d.at||b.r.saved||'').localeCompare(String(a.d.at||a.r.saved||'')));
  const to = d => SY.names((d && d.to) || []);
  //  예전 개인고객 응대의 메일 포워딩 기록 → 메일 포워딩 기록으로 옮김 (2026-12-23 운영팀 「개인 고객 응대에 있는 메일 포워딩 기록은 메일 포워딩 기록으로 옮겨」)
  //   개인고객 통화 가운데 구분 「메일포워딩」 한 줄 = 메일 포워딩 한 줄(id mfp+원래 id · d.from = 원래 id): 제목 = note 첫 줄 · 본문 = history.mail(없으면 note) · 보낸 사람 = 받은 사람(takenBy · 관리자 계정 이름이면 그때 그 계정을 쓴 사람 SY.realName — 가릴 수 없으면 그대로)
  //   · 보낸 시각 = 통화 시작(없으면 저장 시각) · 대상 = 추후 과업 담당 · 과업이 모두 끝났으면 처리 완료(끝낸 사람 doneBy · 없으면 대상 첫 사람)
  //   새 줄을 넣은 뒤 원래 줄은 지운 표시(del · 개인고객 「삭제된 통화」에서 볼 수 있음) — 새 줄은 base '' 로 넣어 이미 있으면 덮지 않음(두 사람이 같이 열어도 한 번만)
  //   메일 포워딩 화면을 연 사람의 브라우저가 한 번에 옮김 (migrate) · 옮길 것이 없으면 아무것도 안 함
  const OLD_TYPE = '개인고객';
  function old(r){ if(!r || r.deleted || r.callType!==OLD_TYPE) return null; let h={}; try{ h=JSON.parse(r.history||'{}')||{}; }catch(_){ return null; }
    if(String(h.cat||'').replace(/\s/g,'')!=='메일포워딩') return null;
    const T=Array.isArray(h.tasks) ? h.tasks.filter(t=>t && !t.deleted) : [], names=[];
    T.forEach(t=>SY.whoList(t).forEach(n=>{ if(!names.includes(n)) names.push(n); }));
    const fin=T.length>0 && T.every(t=>t.done), last=T.filter(t=>t.done).sort((a,b)=>String(b.doneAt||'').localeCompare(String(a.doneAt||'')))[0]||{};
    const by=SY.realName(String(last.doneBy||'').trim(), String(last.doneAt||'')), who=names.includes(by) ? by : names[0], note=String(r.note||'').trim();
    return {title:note.split(/\n/)[0].slice(0, 200) || '(제목 없음)', body:String(h.mail||'') || note, to:names, by:SY.realName(String(r.takenBy||'').trim(), r), at:r.callStart||r.saved||'', done: fin && who ? {[who]:{at:String(last.doneAt||'')}} : {}, from:r.id}; }
  async function migrate(items, me){ const L=(items||[]).filter(r=>old(r)), made=[], gone=[];
    for(const r of L){ const d=old(r), id=('mfp'+String(r.id).toLowerCase().replace(/[^a-z0-9]/g,'')).slice(0, 40), at=new Date().toISOString();
      const it=item(id, {kind:'mailfwd', d, log:[{at, by:me||'', what:'개인고객 응대에서 옮김'}]});
      try{ const res=await SY.call({action:'put', item:it, base:''});   // 이미 옮긴 줄이면 conflict — 덮지 않음
        if(res && !res.conflict){ const s={...it, updated:(res && res.updated)||at}; made.push(s); if(SY.live) SY.live.post({t:'put', item:s}); }
        const dr=await SY.call({action:'del', id:r.id, base:String(r.updated||'')}); if(dr && dr.conflict) continue;
        gone.push(r.id); if(SY.live) SY.live.post({t:'del', id:r.id}); }
      catch(_){ break; } }
    return {made, gone}; }
  //  보낸 사람으로 보일 이름 (2026-12-23 운영팀 「보낸 사람에 admin 이 아니라 admin 으로 로그인한 사람 · 다른 곳에서 처리하는 것처럼」)
  //   새로 보내는 것은 처음부터 그 사람(SY.user — 관리자 접속 확인으로 확인한 본인) · 예전에 관리자 계정 이름으로 저장된 것은 저장된 자료는 그대로 두고 보일 때만
  //   그때 그 계정을 쓴 사람(SY.realName — 보낸 날 0시 ~ 보낸 시각 사이에 확인한 사람이 한 명일 때만 · 아니면 관리자 계정 이름 그대로)
  const byName = (d, r) => SY.realName(String((d && d.by)||'').trim(), String((d && d.at) || (r && r.saved) || ''));
  const isMine = (d, r, me) => !!me && (String((d && d.by)||'').trim()===me || byName(d, r)===me);   // 고치기 · 삭제 · 되살리기 = 보낸 사람(보일 이름 기준)
  const isDone = (d, n) => !!((d && d.done) || {})[n];
  const doneBy = d => to(d).filter(n=>isDone(d, n));   // 처리 완료한 사람 (보통 한 명)
  const done = d => doneBy(d).length > 0;               // 한 사람만 처리하면 메일 전체가 처리 완료
  const pending = items => rows(items).filter(x=>!done(x.d));   // 처리 전인 것 모두 — 첫 화면 고객 요청 사안은 모두에게 보이는 대시보드(2026-12-23 운영팀 「보이는 사람의 제한이 없는 대시보드」) · 처리는 포워딩 대상 가운데 한 사람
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
  const setDone = (cur, name, on) => change(cur, j=>{ if(!!on===done(j.d)) return null; const at=new Date().toISOString();
    j.d.done = on ? {...(j.d.done||{}), [name]:{at}} : {};
    j.log=[...(j.log||[]), {at, by:name, what:on ? '처리 완료' : '처리 완료 되돌림'}].slice(-60); return j; });
  return Object.freeze({TYPE, MAX_BODY, of, rows, to, byName, isMine, isDone, doneBy, done, pending, migrate, check, change, add, setDone, item, tooBig});
})();
