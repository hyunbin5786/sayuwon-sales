// ▣ js/common/28-memo-log.js — 쌓이는 메모 기록 (SY_MEMO · 단체 「예약 메모」 와 같은 모양 · 줄마다 적은 시각 · 적은 사람 · 고치기 · 지우기 · 2026-12-31 홍보 기자 리스트부터)
//  저장 모양 = 글 한 칸 그대로: 기록마다 「[2026-12-31 14:20 이름] 내용」 줄로 시작 (고친 기록은 「[… 이름 · 고침]」) · 머리표 앞의 글 = 예전 메모(적은 사람 · 시각 모름)
//   → 예전 화면 · 엑셀 내보내기 · 검색 · 기자 구분 검토가 글 칸을 그대로 읽음 (단체 화면 note 글과 같은 머리표 · js/group/08-history-save.js noteJoin)
//  만드는 법: const M = SY_MEMO.mount(상자, {value:글, me:이름, input:숨은 칸, save: async 새 글 => {…}})
//   - save 가 있으면 「저장」 · Enter · 고치기 · 지우기 때 바로 그 함수로 저장(실패하면 throw → 화면은 그대로) · 없으면 화면 안에서만 쌓음(새로 만드는 창 — 바깥 「추가」 때 M.value(true))
//   - input(숨은 칸)을 주면 늘 지금 글을 넣고 input 이벤트를 냄 → 그 창의 저장 · 노란 점 · 견주기가 그대로 돎
//   - 고치기 · 지우기 = 내가 적은 기록 · 예전 메모만
//  모양 = css/menu.css 「메모 기록」 .sy-memo
window.SY_MEMO = (function(){
  const HDR = /^\[(\d{4}-\d\d-\d\d) (\d\d:\d\d)(?: ([^\]]*?))?\] ?/;
  const ED = ' · 고침';
  const p2 = n => String(n).padStart(2, '0');
  const stamp = d => `${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())} ${p2(d.getHours())}:${p2(d.getMinutes())}`;
  const WD = '일월화수목금토';
  const label = t => { const m=String(t||'').match(/^(\d{4})-(\d\d)-(\d\d) (\d\d:\d\d)$/); if(!m) return t||''; const d=new Date(+m[1], m[2]-1, +m[3]); return `${+m[2]}/${+m[3]}(${WD[d.getDay()]}) ${m[4]}`; };
  function parse(text){ const out=[]; let cur=null;
    String(text||'').replace(/\r\n?/g, '\n').split('\n').forEach(line=>{ const m=line.match(HDR);
      if(m){ let by=(m[3]||'').trim(), ed=false; if(by.endsWith(ED.trim()) ){ by=by.slice(0, -ED.trim().length).replace(/\s*·\s*$/, '').trim(); ed=true; } else if(by==='고침'){ by=''; ed=true; }
        cur={t:m[1]+' '+m[2], by, ed, text:line.slice(m[0].length)}; out.push(cur); }
      else if(cur) cur.text+='\n'+line; else { cur={t:'', by:'', ed:false, text:line}; out.push(cur); } });
    out.forEach(n=>{ n.text=n.text.replace(/\s+$/, '').replace(/^\s+/, ''); });
    // 예전 메모(머리표 앞 글)는 「 / 」 · 줄바꿈마다 따로 된 기록으로 (2026-12-31 운영팀 「/ 가 입력되면 다른 메모로」 · 「1/5」 처럼 붙여 쓴 빗금은 그대로)
    return out.flatMap(n=>n.t ? [n] : n.text.split(/\n|[ \t\u00a0]+\/[ \t\u00a0]+/).map(x=>x.trim()).filter(Boolean).map(x=>({t:'', by:'', ed:false, text:x}))).filter(n=>n.text); }
  const join = L => (L||[]).filter(n=>n && String(n.text||'').trim()).map(n=>n.t ? `[${n.t}${n.by?' '+n.by:''}${n.ed?ED:''}] ${String(n.text).trim()}` : String(n.text).trim()).join('\n');
  const last = text => { const L=parse(text); return L.length ? L[L.length-1] : null; };   // 목록 표에 보일 최근 기록

  function mount(box, o){ o=o||{}; const esc=SY.esc; let L=parse(o.value), edit=-1, busy=false;
    box.classList.add('sy-memo');
    box.innerHTML=`<ul class="sy-memo-list" data-noscrollkeep></ul><div class="sy-memo-in"><textarea rows="1" data-ime="ko" lang="ko" spellcheck="false" autocomplete="off" aria-label="새 메모" placeholder="${esc(o.ph||'메모 입력 (Enter 저장 · Shift+Enter 줄바꿈)')}"></textarea><button type="button" class="btn primary">저장</button></div>`;
    const ul=box.querySelector('.sy-memo-list'), ta=box.querySelector('.sy-memo-in textarea'), ok=box.querySelector('.sy-memo-in .btn');
    const can = n => !n.t || (!!o.me && n.by===o.me);
    const sync = () => { if(o.input){ o.input.value=join(L); o.input.dispatchEvent(new Event('input', {bubbles:true})); } };
    function paint(){ const y=ul.scrollTop; ul.hidden=!L.length;
      ul.innerHTML=L.map((n,i)=>({n,i})).reverse().map(({n,i})=>{ const when = n.t ? `<b class="sy-memo-when">${esc(label(n.t))}</b>${n.by?`<span class="sy-memo-by">${esc(n.by)}</span>`:''}` : '<b class="sy-memo-when">예전 메모</b>';
        if(edit===i) return `<li class="sy-memo-it editing" data-i="${i}"><div class="sy-memo-h">${when}</div><textarea class="sy-memo-edit" data-ime="ko" lang="ko" spellcheck="false" aria-label="메모 고치기">${esc(n.text)}</textarea><div class="sy-memo-ebtns"><button type="button" class="btn primary" data-mok>고친 내용 넣기</button><button type="button" class="btn" data-mcancel>취소</button></div></li>`;
        return `<li class="sy-memo-it" data-i="${i}"><div class="sy-memo-h">${when}${n.ed?'<span class="sy-memo-ed">고침</span>':''}${can(n)?'<span class="sy-memo-acts"><button type="button" class="sy-memo-btn" data-medit>고치기</button><button type="button" class="sy-memo-btn" data-mdel>지우기</button></span>':''}</div><div class="sy-memo-tx">${esc(n.text)}</div></li>`; }).join('');
      ul.scrollTop=y; }
    async function put(next, then){ if(busy) return false; busy=true; box.classList.add('busy');
      try{ if(o.save) await o.save(join(next)); L=next; if(then) then(); paint(); sync(); return true; }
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
        const next=L.slice(); next[i]={...n, text:v, ed:!!n.t}; await put(next, ()=>{ edit=-1; }); return; }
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
