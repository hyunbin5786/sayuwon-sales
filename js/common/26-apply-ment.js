// ▣ js/common/26-apply-ment.js — 단체예약 · 대관예약 「신청서 링크」 복사 멘트 한 곳 (SY_APPLYMENT · 2026-12-31 운영팀 「고객 응대멘트에도 들어가고 · 수정 불가 · 복사 방식은 기존 멘트와 같게」)
//  처음 멘트(DEF) = 단체 「추후과업 메시지 관리」 › 단체예약 신청서 보내기(gasend) · 대관 「추후과업 관리」 › 대관 신청서 보내기(rasend) 의 복사 멘트 처음 값
//   단체 화면(js/group/21-doc-hub.js GASEND_MSG) · 대관 화면(js/rentcs.js TC_MEMO.rasend)이 이것을 처음 값으로 씀 — 문구를 바꾸려면 여기 한 곳
//  직원이 고친 멘트 = 공유 기록 줄 taskcfg 의 b.gasend.note · renttaskcfg 의 b.rasend.memo (비었으면 처음 멘트)
//  고객 응대 멘트 화면(js/ment.js)은 이 둘을 잠긴 멘트로 맨 위에 보임(멘트 기록 mentdb 에는 넣지 않음 — 고치기 · 지우기 · 순서 바꾸기 없음) · 복사하면 그때 새 링크를 만들어 {신청서링크} 자리에
var SY_APPLYMENT = (function(){
  const DEF = {
    group:`[사유원] 단체예약 신청서 송부
안녕하세요, 사유원입니다.

사유원 단체 방문을 계획해 주셔서 진심으로 감사드립니다.
아래 링크에서 단체예약 신청서를 작성해 주시면, 예약 담당자가 내용을 꼼꼼히 확인한 뒤 전화로 연락드리겠습니다.
(링크 : {신청서링크})

작성하시다가 궁금하신 점이 생기시면 언제든지 편하게 연락 주세요.
감사합니다.`,
    rent:`[사유원] 대관 신청서 송부
안녕하세요, 사유원입니다.

사유원 대관을 문의해 주셔서 진심으로 감사드립니다.
아래 링크에서 대관 신청서를 작성해 주시면, 담당자가 내용을 확인한 뒤 연락드리겠습니다.
(링크 : {신청서링크})

작성하시다가 궁금하신 점이 생기시면 언제든지 편하게 연락 주세요.
감사합니다.` };
  const SRC = { group:['taskcfg', 'gasend', 'note', '단체예약 신청서'], rent:['renttaskcfg', 'rasend', 'memo', '대관 신청서'] };
  const histOf = r => { try{ const h=JSON.parse((r && r.history) || '{}'); return h && typeof h==='object' ? h : {}; }catch(_){ return {}; } };
  //  지금 멘트 틀 (공유 기록 목록 items 에서 · 없거나 비었으면 처음 멘트)
  const tpl = (kind, items) => { const s=SRC[kind]; if(!s) return '';
    const r=(items||[]).find(x=>x && x.id===s[0] && !x.deleted), b=histOf(r).b, c=b && b[s[1]], v=c && c[s[2]];
    return typeof v==='string' && v.trim() ? v : DEF[kind]; };
  //  {신청서링크} 자리에 링크 (자리가 없으면 끝에 링크)
  const fill = (t, link) => /\{신청서링크\}/.test(t) ? String(t).split('{신청서링크}').join(link) : `${String(t).trimEnd()}\n${link}`;
  //  새 링크 — 단체 · 대관 첫 화면 「신청서 링크」 와 같음(서버 gdocBlank · 예약에 묶이지 않은 새 열쇠 · 고객이 처음 내면 새 예약) · 짧은 링크 서버(go)가 있으면 그 주소
  let goP=null;
  const goBase = () => goP || (goP = SY_MOCK_ON ? Promise.resolve({o:'', v:0}) : fetch(`https://${SY_HOST.name==='sayuwon-api-test' ? 'go-test' : 'go'}.${SY_HOST.sub}.workers.dev/`).then(r=>r.json()).then(j=>j && j.ok && j.app==='sayuwon-go' ? {o:`https://${SY_HOST.name==='sayuwon-api-test' ? 'go-test' : 'go'}.${SY_HOST.sub}.workers.dev`, v:+j.v||1} : {o:'', v:0}).catch(()=>({o:'', v:0})));
  async function link(kind){ const r=await SY.call(kind==='rent' ? {action:'gdocBlank', rent:1} : {action:'gdocBlank'});
    const t=String((r && r.t) || ''); if(!(r && r.ok && /^[a-z0-9]{8}$/.test(t)) || (kind==='rent' && !r.rent)) throw new Error('nolink');
    if(SY_MOCK_ON) return new URL(`${kind==='rent' ? 'rapply' : 'apply'}.html?t=${t}`, location.href).href;
    const g=await goBase(), base=(kind==='rent' ? (g.o && g.v>=6) : g.o) ? g.o : new URL(SY.API_URL).origin;
    return `${base}/${kind==='rent' ? 'r' : 'a'}/${t}`; }
  //  잠긴 멘트 두 개 (고객 응대 멘트 화면 · 매뉴얼 3열이 같이 씀 · 2026-12-31) — rows = 공유 기록 목록(taskcfg · renttaskcfg 줄이 들어 있으면 그 글)
  const items = rows => ['group', 'rent'].map(k=>{ const L=tpl(k, rows).split('\n'); return {id:'lock-'+k, lock:k, title:L[0], body:L.slice(1).join('\n')}; });
  const isRow = x => !!x && (x.id===SRC.group[0] || x.id===SRC.rent[0]);
  //  복사할 링크 — 새 링크 · 단체는 못 만들면(로그인 안 함 등) 열쇠 없는 신청서 링크(단체 첫 화면과 같음) · 대관은 못 만들면 ''
  async function copyLink(kind){ try{ return await link(kind); }catch(_){}
    if(kind!=='group') return '';
    try{ if(SY_MOCK_ON) return new URL('apply.html', location.href).href; const g=await goBase(); return (g.o || new URL(SY.API_URL).origin)+'/a'; }catch(_){ return ''; } }
  return Object.freeze({ DEF, SRC, tpl, fill, link, copyLink, items, isRow, kinds:['group', 'rent'] });
})();
