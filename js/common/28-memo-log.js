// ▣ js/common/28-memo-log.js — 쌓이는 메모 기록 (SY_MEMO · 단체 「예약 메모」 와 같은 모양 · 줄마다 적은 시각 · 적은 사람 · 고치기 · 지우기 · 2026-12-31 홍보 기자 리스트부터)
//  저장 모양 = 글 한 칸 그대로: 기록마다 「[2026-12-31 14:20 이름] 내용」 줄로 시작 · 머리표 앞의 글 = 예전 메모(적은 사람 · 시각 모름)
//   고친 기록 = 고친 시각 · 고친 사람 + 처음 것: 「[2026-12-31 15:00 고친이 · 처음 2026-12-30 10:00 적은이 · 고침]」 · 예전 메모를 고치면 「… · 처음 예전 메모 · 고침]」
//   (2026-12-31 운영팀 「수정하면 수정한 날짜로」 · 보이는 날짜 = 고친 때 · 처음 적은 때는 「고침」 말풍선 · 줄 자리는 그대로 — 단체 예약 메모처럼)
//   → 예전 화면 · 엑셀 내보내기 · 검색 · 기자 구분 검토가 글 칸을 그대로 읽음 (단체 화면 note 글과 같은 머리표 · js/group/08-history-save.js noteJoin)
//  만드는 법: const M = SY_MEMO.mount(상자, {value:글, me:이름, input:숨은 칸, save: async 새 글 => {…}})
//   - save 가 있으면 「저장」 · Enter · 고치기 · 지우기 때 바로 그 함수로 저장(실패하면 throw → 화면은 그대로) · 없으면 화면 안에서만 쌓음(새로 만드는 창 — 바깥 「추가」 때 M.value(true))
//   - input(숨은 칸)을 주면 늘 지금 글을 넣고 input 이벤트를 냄 → 그 창의 저장 · 노란 점 · 견주기가 그대로 돎
//   - 고치기 · 지우기 = 내가 적은 기록 · 예전 메모만
//   - asc:true = 오래된 것이 위 · 최근 것이 아래(입력 칸 바로 위) — 홍보 기자 리스트 (2026-12-31 운영팀 「단체예약이랑 반대로」) · 없으면 최근 것이 위(단체 예약 메모와 같게)
//  모양 = css/menu.css 「메모 기록」 .sy-memo
window.SY_MEMO = (function(){
  const HDR = /^\[(\d{4}-\d\d-\d\d) (\d\d:\d\d)(?: ([^\]]*?))?\] ?/;
  const ED = ' · 고침';
  const ORG = /^(.*?)\s*·\s*처음 (?:(\d{4}-\d\d-\d\d \d\d:\d\d)(?: (.*))?|(예전 메모))$/;   // 고친 기록의 「처음 …」 (적은 때 · 적은 사람)
  const orgTxt = o => !o ? '' : o.old ? ' · 처음 예전 메모' : ` · 처음 ${o.t}${o.by?' '+o.by:''}`;
  const p2 = n => String(n).padStart(2, '0');
  const stamp = d => `${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())} ${p2(d.getHours())}:${p2(d.getMinutes())}`;
  const WD = '일월화수목금토';
  const label = t => { const m=String(t||'').match(/^(\d{4})-(\d\d)-(\d\d) (\d\d:\d\d)$/); if(!m) return t||''; const d=new Date(+m[1], m[2]-1, +m[3]); return `${+m[2]}/${+m[3]}(${WD[d.getDay()]}) ${m[4]}`; };
  function parse(text){ const out=[]; let cur=null;
    String(text||'').replace(/\r\n?/g, '\n').split('\n').forEach(line=>{ const m=line.match(HDR);
      if(m){ let by=(m[3]||'').trim(), ed=false; if(by.endsWith(ED.trim()) ){ by=by.slice(0, -ED.trim().length).replace(/\s*·\s*$/, '').trim(); ed=true; } else if(by==='고침'){ by=''; ed=true; }
        let o=null; const om=ed && by.match(ORG); if(om){ by=om[1].trim(); o = om[4] ? {old:true} : {t:om[2], by:(om[3]||'').trim()}; }
        cur={t:m[1]+' '+m[2], by, ed, o, text:line.slice(m[0].length)}; out.push(cur); }
      else if(cur) cur.text+='\n'+line; else { cur={t:'', by:'', ed:false, text:line}; out.push(cur); } });
    out.forEach(n=>{ n.text=n.text.replace(/\s+$/, '').replace(/^\s+/, ''); });
    // 예전 메모(머리표 앞 글)는 「 / 」 · 줄바꿈마다 따로 된 기록으로 (2026-12-31 운영팀 「/ 가 입력되면 다른 메모로」 · 「1/5」 처럼 붙여 쓴 빗금은 그대로)
    return out.flatMap(n=>n.t ? [n] : n.text.split(/\n|[ \t\u00a0]+\/[ \t\u00a0]+/).map(x=>x.trim()).filter(Boolean).map(x=>({t:'', by:'', ed:false, text:x}))).filter(n=>n.text); }
  const join = L => { const A=(L||[]).filter(n=>n && String(n.text||'').trim());   // 머리표 없는 예전 메모는 늘 맨 앞 (머리표 뒤에 오면 앞 기록의 이어진 줄로 읽힘)
    return [...A.filter(n=>!n.t), ...A.filter(n=>n.t)].map(n=>n.t ? `[${n.t}${n.by?' '+n.by:''}${n.ed?orgTxt(n.o)+ED:''}] ${String(n.text).trim()}` : String(n.text).trim()).join('\n'); };
  const last = text => { const L=parse(text); return L.length ? L[L.length-1] : null; };   // 목록 표에 보일 최근 기록

  function mount(box, o){ o=o||{}; const esc=SY.esc; let L=parse(o.value), edit=-1, busy=false;
    box.classList.add('sy-memo');
    box.innerHTML=`<ul class="sy-memo-list" data-noscrollkeep></ul><div class="sy-memo-in"><textarea rows="1" data-ime="ko" lang="ko" spellcheck="false" autocomplete="off" aria-label="새 메모" placeholder="${esc(o.ph||'메모 입력 (Enter 저장 · Shift+Enter 줄바꿈)')}"></textarea><button type="button" class="btn primary">저장</button></div>`;
    const ul=box.querySelector('.sy-memo-list'), ta=box.querySelector('.sy-memo-in textarea'), ok=box.querySelector('.sy-memo-in .btn');
    const can = n => !n.t || (!!o.me && (n.by===o.me || (!!n.o && n.o.by===o.me)));   // 예전 메모 · 내가 적었거나 고친 기록
    const sync = () => { if(o.input){ o.input.value=join(L); o.input.dispatchEvent(new Event('input', {bubbles:true})); } };
    let seen=-1;   // asc: 처음 그릴 때 · 기록이 늘면 맨 아래(최근)로
    function paint(){ const y=ul.scrollTop, grew=L.length>seen; seen=L.length; ul.hidden=!L.length; const R=L.map((n,i)=>({n,i}));
      ul.innerHTML=(o.asc ? R : R.reverse()).map(({n,i})=>{ const when = n.t ? `<b class="sy-memo-when">${esc(label(n.t))}</b>${n.by?`<span class="sy-memo-by">${esc(n.by)}</span>`:''}` : '<b class="sy-memo-when">예전 메모</b>';
        if(edit===i) return `<li class="sy-memo-it editing" data-i="${i}"><div class="sy-memo-h">${when}</div><textarea class="sy-memo-edit" data-ime="ko" lang="ko" spellcheck="false" aria-label="메모 고치기">${esc(n.text)}</textarea><div class="sy-memo-ebtns"><button type="button" class="btn" data-mcancel>취소</button><button type="button" class="btn primary" data-mok>고친 내용 넣기</button></div></li>`;
        return `<li class="sy-memo-it" data-i="${i}"><div class="sy-memo-h">${when}${n.ed?`<span class="sy-memo-ed"${n.o?` title="${esc(n.o.old ? '처음: 예전 메모' : '처음 적음 '+label(n.o.t)+(n.o.by?' '+n.o.by:''))}"`:''}>고침</span>`:''}${can(n)?'<span class="sy-memo-acts"><button type="button" class="sy-memo-btn" data-medit>고치기</button><button type="button" class="sy-memo-btn" data-mdel>지우기</button></span>':''}</div><div class="sy-memo-tx">${esc(n.text)}</div></li>`; }).join('');
      ul.scrollTop=y; if(o.asc && grew){ const end=()=>{ ul.scrollTop=ul.scrollHeight; }; end(); requestAnimationFrame(end); setTimeout(end, 60); } }   // 창이 막 열리는 중이면 높이가 늦게 잡혀 한 번 더
    async function put(next, then){ if(busy) return false; busy=true; box.classList.add('busy');
      try{ const v=join(next); if(o.save) await o.save(v); L=parse(v); if(then) then(); paint(); sync(); return true; }
      catch(_){ return false; } finally{ busy=false; box.classList.remove('busy'); } }
    const grow = () => { ta.style.height=''; if(ta.value && ta.scrollHeight>ta.clientHeight+2) ta.style.height=Math.min(ta.scrollHeight+2, 120)+'px'; };
    async function add(){ const v=SY.trimEdge(ta.value); if(!v) return; const n={t:stamp(new Date()), by:o.me||'', ed:false, text:v};
      if(await put([...L, n], ()=>{ ta.value=''; grow(); edit=-1; })) ul.scrollTop=0; }
    ok.onclick=add;
    ta.addEventListener('input', ()=>{ grow(); if(o.onDraft) o.onDraft(); });
    ta.addEventListener('keydown', e=>{ if(e.key!=='Enter' || e.shiftKey || e.altKey || e.isComposing || e.keyCode===229) return; e.preventDefault(); e.stopPropagation(); add(); });
    ul.addEventListener('click', async e=>{ const b=e.target.closest('button'); if(!b) return; const li=b.closest('li'), i=+li.dataset.i, n=L[i]; if(!n) return;
      if(b.hasAttribute('data-medit')){ edit=i; paint(); const t=ul.querySelector('.sy-memo-edit'); if(t){ t.style.height=Math.min(200, t.scrollHeight+4)+'px'; t.focus(); t.setSelectionRange(t.value.length, t.value.length); } return; }
      if(b.hasAttribute('data-mcancel')){ edit=-1; paint(); return; }
      if(b.hasAttribute('data-mok')){ const v=SY.trimEdge(li.querySelector('.sy-memo-edit').value);
        if(!v){ b.parentNode.querySelector('[data-mcancel]').click(); return; }
        if(v===n.text){ edit=-1; paint(); return; }
        const org = n.ed && n.o ? n.o : n.t ? (n.ed ? null : {t:n.t, by:n.by}) : {old:true};   // 처음 적은 것은 첫 고침 때 한 번만 남김
        const next=L.slice(); next[i]={...n, t:stamp(new Date()), by:o.me||'', ed:true, o:org, text:v}; await put(next, ()=>{ edit=-1; }); return; }
      if(b.hasAttribute('data-mdel')){ if(!(await SY.yes('이 메모를 지울까요?', '지우기'))) return; await put(L.filter((_,j)=>j!==i)); } });
    ul.addEventListener('keydown', e=>{ if(!e.target.closest('.sy-memo-edit')) return;
      if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); edit=-1; paint(); }
      else if(e.key==='Enter' && !e.shiftKey && !e.isComposing && e.keyCode!==229){ e.preventDefault(); e.stopPropagation(); const b=e.target.closest('li').querySelector('[data-mok]'); if(b) b.click(); } });
    paint(); if(o.input) o.input.value=join(L);
    return {
      value: withDraft => { const v=SY.trimEdge(ta.value); return join(withDraft && v ? [...L, {t:stamp(new Date()), by:o.me||'', ed:false, text:v}] : L); },
      draft: () => SY.trimEdge(ta.value),
      set: text => { L=parse(text); edit=-1; paint(); if(o.input) o.input.value=join(L); },
      focus: () => ta.focus() };
  }
  return Object.freeze({parse, join, last, label, mount});
})();
