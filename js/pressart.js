// ===== 홍보 보조 › 사유원 기사 (pressart.html · 2026-12-07) — 사유원에 대해 쓴 기사를 한 표에 모아 보고 · 줄을 누르면 옆 보기(대관 규정 화면과 같은 모양) =====
// 따로 저장하는 것이 없다 — 이미 있는 두 곳을 읽어 한 표로 모음:
//  ① 기자에게 달린 기사 = 기자 리스트(press 표)의 arts (서버 pressList · js/press.js 의 수정 창 · 「새 사유원 기사」 창의 「추가」로 들어감) → 상태 「기자에게 달림」
//  ② 서버가 하루 한 번 찾아 둔 기사 = kv pressnews (서버 pressNews {all:1}) → 아직 정하지 않은 것 「정하기 전」 · 「아님」으로 정한 것 「아님」(상태에서 골라야 보임) · 「추가」한 것은 ①에 있으므로 겹치지 않게 뺌
//  같은 주소는 한 줄(기자가 여럿이면 기자 칸에 모두) · 새 기사가 위 · 찾기 = 제목 · 매체 · 기자(SY.fuzzy) · 엑셀로 내려받기 = 지금 보이는 줄
//  옆 보기(오른쪽 · rent.html 과 같은 .peek): 제목 · 매체 · 날짜 · 기자(↗ = 기자 리스트의 그 기자 수정 창 press.html?open=) · 상태 · 요약(네이버 검색이 준 짧은 글 · 있을 때만) · 「기사 열기」(새 창) · 정하기 전이면 「추가 · 아님 정하기」(press.html?news=1)
//  기사 본문은 가져와 저장하지 않는다(저작권 · 원문은 새 창으로) — 고치기(더하기 · 빼기 · 추가 · 아님)는 기자 리스트에서
(function(){
  const $ = s => document.querySelector(s), esc = SY.esc;
  const user = SY.user() || {}; $('#me').innerHTML = user.name ? `👤 <b>${esc(user.name)}</b>` : '';
  const st = SY.saveSt, toast = (m, ms=2600) => SY.toast(m, ms);
  const ST = {on:['기자에게 달림','new'], new:['정하기 전','dup'], no:['아님','']};   // 이름표 모양은 기자 리스트와 같은 것(css/press.css .pr-tag)
  let arts=[], loaded=false, limit=400, sel='';
  const host = u => { try{ return new URL(u).hostname.replace(/^(www|m|news)\./,''); }catch(_){ return ''; } };

  async function load(quiet){ if(!quiet) st('불러오는 중…','wait');
    if(!loaded) $('#body').innerHTML=SY.skel('table', 8, {cols:5, label:'기사를 불러오는 중'});
    try{ const [p, n] = await Promise.all([SY.call({action:'pressList'}), SY.call({action:'pressNews', all:1}).catch(()=>null)]);   // 예전 서버면 찾아 둔 기사 없이 기자에게 달린 것만
      const by=new Map();
      (p.items||[]).forEach(r=>{ let a=[]; try{ a=JSON.parse(r.arts||'[]'); }catch(_){ a=[]; }
        (Array.isArray(a)?a:[]).forEach(x=>{ const u=String((x && x.u)||''); if(!/^https?:\/\//.test(u)) return;
          let o=by.get(u); if(!o){ o={u, t:String(x.t||''), m:String(x.m||r.media||''), d:String(x.d||''), s:'', st:'on', who:[]}; by.set(u, o); }
          if(!o.t && x.t) o.t=String(x.t); if(!o.d && x.d) o.d=String(x.d);
          o.who.push({id:r.id, name:String(r.name||''), media:String(r.media||'')}); }); });
      const tk=t=>SY.key(t||''), titles=new Map([...by.values()].filter(o=>o.t).map(o=>[tk(o.t), o]));
      ((n && n.items)||[]).forEach(c=>{ const u=String(c.u||''); if(!/^https?:\/\//.test(u)) return; const had=by.get(u)||titles.get(tk(c.t));
        if(had){ if(!had.s && c.s) had.s=String(c.s); if(!had.d && c.d) had.d=String(c.d); return; }   // 기자에게 달린 것과 같은 기사 → 요약 · 날짜만 보탬
        if(c.st==='add') return;   // 추가했다가 기자에게서 뺀 기사
        by.set(u, {u, t:String(c.t||''), m:String(c.m||''), d:String(c.d||''), s:String(c.s||''), st:c.st==='no'?'no':'new', who:[], by:String(c.by||'')}); });
      arts=[...by.values()].map(o=>({...o, m:o.m||host(o.u), whoT:o.who.length ? o.who.map(w=>w.name||w.media).join(', ') : (o.by||'')}))
        .sort((a,b)=>String(b.d).localeCompare(String(a.d)) || a.t.localeCompare(b.t));
      const pend=arts.filter(a=>a.st==='new').length, g=$('#newsGo'); g.hidden=!pend; g.textContent=`새 기사 ${pend}`;
      const ms=[...new Set(arts.map(a=>a.m).filter(Boolean))].sort((a,b)=>a.localeCompare(b)), mv=$('#mSel').value;
      $('#mSel').innerHTML='<option value="">매체 전체</option>'+ms.map(m=>`<option${m===mv?' selected':''}>${esc(m)}</option>`).join('');
      loaded=true; st('',''); render(); }
    catch(e){ st(e.code==='bad_key' ? SY.authFail() : e.code==='bad_action' ? '서버(Cloudflare)를 새 코드로 올려야 쓸 수 있습니다' : '불러오지 못함 — 잠시 뒤 다시', 'bad'); if(!loaded) $('#body').innerHTML='<tr><td class="empty" colspan="5">불러오지 못했습니다.</td></tr>'; } }

  function filtered(){ const q=$('#q').value.trim(), s=$('#stSel').value, m=$('#mSel').value;
    let L=arts.filter(a=>(s ? a.st===s : a.st!=='no') && (!m || a.m===m));   // 「아님」은 상태에서 골랐을 때만
    if(q) L=L.map(a=>[SY.fuzzy([a.t, a.m, a.whoT].join(' '), q), a]).filter(x=>x[0]).sort((x,y)=>y[0]-x[0]).map(x=>x[1]);
    return L; }
  const tag = a => `<span class="pr-tag ${ST[a.st][1]}">${ST[a.st][0]}</span>`;
  function render(){ const L=filtered();
    $('#sum').textContent = loaded ? `${L.length}건` : '';
    $('#body').innerHTML = L.length ? L.slice(0, limit).map(a=>`<tr class="pr-r${a.u===sel?' sel':''}" data-u="${esc(a.u)}" tabindex="0"><td class="pa-d">${esc(a.d ? SY.dateDisp(a.d) : '')}</td><td class="pa-tt">${esc(a.t||'(제목 없음)')}</td><td class="c-media">${esc(a.m)}</td><td class="c-name">${esc(a.whoT)}</td><td class="pa-s">${tag(a)}</td></tr>`).join('')
      : `<tr><td class="empty" colspan="5">${loaded && !arts.length ? '모아 둔 사유원 기사가 없습니다.' : '찾는 기사가 없습니다.'}</td></tr>`;
    $('#more').innerHTML = L.length>limit ? `<button type="button" class="btn sm" id="moreBtn">더 보기 (${L.length-limit}건 남음)</button>` : '';
    if(sel && !L.some(a=>a.u===sel)) closeSide(); else if(sel) paintSide(); }

  // ---------- 옆 보기 (오른쪽 · 대관 규정 화면 rent.html 과 같은 모양 — css/rent.css 의 .peek · .pk-*) ----------
  const S=$('#peek'), SB=$('#peekBody');
  function paintSide(){ const a=arts.find(x=>x.u===sel); if(!a){ closeSide(); return; }
    SB.innerHTML=`<div class="pk-top">${tag(a)}<span class="sp"></span>${a.st==='new' ? `<a class="btn" href="press.html?news=1">추가 · 아님 정하기</a>` : ''}<a class="btn primary" href="${esc(a.u)}" target="_blank" rel="noopener noreferrer">기사 열기</a><button type="button" class="win-x in-row" title="닫기 (Esc)" aria-label="닫기">×</button></div>`
      + `<h2 class="pk-title">${esc(a.t||'(제목 없음)')}</h2>`
      + `<dl class="pk-props"><dt>매체</dt><dd>${esc(a.m)||'<span class="hint">—</span>'}</dd><dt>날짜</dt><dd>${a.d ? esc(SY.dateDisp(a.d)) : '<span class="hint">—</span>'}</dd><dt>기자</dt><dd>`
      + (a.who.length ? a.who.map(w=>`<span class="pa-who"><span>${esc(w.name||'(이름 없음)')} <small>${esc(w.media)}</small></span>${SY.openIcon('', {href:'press.html?open='+encodeURIComponent(w.id), label:'기자 리스트에서 보기', sm:1})}</span>`).join('') : (a.by ? esc(a.by)+' <small>(리스트에 없음)</small>' : '<span class="hint">—</span>')) + `</dd></dl>`
      + (a.s ? `<section class="pk-sec"><h3>요약</h3><div class="pk-txt"><p>${esc(a.s)}</p></div></section>` : ''); }
  function openSide(u){ sel=u; paintSide(); S.hidden=false; document.body.classList.add('peek-open'); document.querySelectorAll('#body tr.sel').forEach(t=>t.classList.remove('sel'));
    const tr=[...document.querySelectorAll('#body tr[data-u]')].find(t=>t.dataset.u===u); if(tr) tr.classList.add('sel'); }
  function closeSide(){ sel=''; S.hidden=true; SB.innerHTML=''; document.body.classList.remove('peek-open'); document.querySelectorAll('#body tr.sel').forEach(t=>t.classList.remove('sel')); }
  S.addEventListener('click', e=>{ if(e.target.closest('.win-x')) closeSide(); });
  document.addEventListener('keydown', e=>{ if(e.key==='Escape' && sel) closeSide(); });
  $('#body').addEventListener('click', e=>{ const tr=e.target.closest('tr[data-u]'); if(!tr) return; if(tr.dataset.u===sel) closeSide(); else openSide(tr.dataset.u); });
  $('#body').addEventListener('keydown', e=>{ const tr=e.target.closest('tr[data-u]'); if(!tr) return;
    if(e.key==='Enter'){ openSide(tr.dataset.u); } else if(e.key==='ArrowDown' || e.key==='ArrowUp'){ const n=e.key==='ArrowDown' ? tr.nextElementSibling : tr.previousElementSibling; if(n && n.dataset.u){ e.preventDefault(); n.focus(); if(sel) openSide(n.dataset.u); } } });

  ['q','stSel','mSel'].forEach(id=>$('#'+id).addEventListener(id==='q'?'input':'change', ()=>{ limit=400; render(); }));
  $('#more').addEventListener('click', e=>{ if(e.target.id==='moreBtn'){ limit+=400; render(); } });
  $('#xlOut').onclick=()=>{ const L=filtered(); if(!L.length){ toast('내려받을 기사가 없습니다.'); return; }
    if(typeof XLSX==='undefined'){ toast('엑셀 도구를 불러오지 못했습니다 — 새로 고친 뒤 다시'); return; }
    const ws=XLSX.utils.aoa_to_sheet([['날짜','제목','매체','기자','상태','주소']].concat(L.map(a=>[a.d, a.t, a.m, a.whoT, ST[a.st][0], a.u]))); ws['!cols']=[{wch:11},{wch:60},{wch:16},{wch:16},{wch:12},{wch:60}];
    const wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, '사유원 기사'); XLSX.writeFile(wb, `사유원-기사-${SY.ymd(new Date())}.xlsx`); };

  load();
  SY.live.onRev(()=>load(true));
})();
