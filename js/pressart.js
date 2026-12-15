// ===== 홍보 보조 › 사유원 기사 (pressart.html · 2026-12-07) — 사유원에 대해 쓴 기사를 한 표에 모아 보고 · 줄을 누르면 기사 열기 + 그 줄에 「등록하기 · 폐기하기」 =====
//  2026-12-15 등록 순서 바꿈: 줄을 누르면 예전 ↗ 처럼 기사가 열리고(PC = 오른쪽 창 sy_art · 휴대폰 = 새 탭) 그 줄이 골라짐(sel · 이 탭에 기억 → 돌아와도 그대로)
//   골라진 줄: 아직 안 정한 기사(정하기 전 · 아님) = 「등록하기」(기자 등록 창 = 고치기 창의 등록 모드 · 기자를 달아 저장하면 기자 리스트에 들어감 = 정식 편입 · 새 기자는 list 「새 기사」) · 「폐기하기」(서버 pressNewsSet st 'del' · 줄은 지우지 않고 표시만 · 어느 목록에도 안 보이고 다시 찾아도 안 올라옴 · api 42)
//   기자에게 달린 기사 = 「고치기」(예전 고치기 창) · 줄 끝 ↗ 칸은 없앰
// 따로 저장하는 것이 없다 — 이미 있는 두 곳을 읽어 한 표로 모음:
//  ① 기자에게 달린 기사 = 기자 리스트(press 표)의 arts (서버 pressList · js/press.js 의 수정 창 · 「새 사유원 기사」 창의 「추가」로 들어감) → 상태 「기자에게 달림」
//  ② 서버가 하루 한 번 찾아 둔 기사 = kv pressnews (서버 pressNews {all:1}) → 아직 정하지 않은 것 「정하기 전」 · 「아님」으로 정한 것 「아님」(상태에서 골라야 보임) · 「추가」한 것은 ①에 있으므로 겹치지 않게 뺌
//  같은 주소는 한 줄(기자가 여럿이면 기자 칸에 모두) · 새 기사가 위 · 찾기 = 제목 · 매체 · 기자(SY.fuzzy) · 엑셀로 내려받기 = 지금 보이는 줄
//  줄 끝 ↗(SY.openIcon) = 기사를 새 창으로 · 줄을 누르면 「기사 고치기」 창(2026-12-08): 제목 · 주소 · 매체 · 날짜 고치기(주소 = 잘못 들어간 링크를 바로잡음) — 기자에게 달린 기사는 그 기자들의 arts 를 pressSave 로 · 찾아 둔 기사는 서버 pressNewsSet 의 edit 로(api 30)
//   기자 칸(2026-12-09): 기자 리스트의 기자를 찾아 달거나(없으면 새 기자로 — 리스트에 만들어짐) 빼기 → 저장하면 그 기자들의 arts 가 바뀜 = 기자 리스트와 이어짐 · 찾아 둔 기사는 기자를 달면 「기자에게 달림」, 안 달았으면 상태(정하기 전 · 아님)
//  기사 본문은 가져와 저장하지 않는다(저작권 · 원문은 새 창으로)
//  2026-12-15: 열 제목을 누르면 정렬(SY_SORT · 오름 → 내림 → 기본 = 새 기사가 위) · 기사 구분 목록 · 「자동」 짐작은 js/presslib.js(SY_PRESS) 한 곳 · 새 기자의 수정일 = 오늘
(function(){
  const $ = s => document.querySelector(s), esc = SY.esc;
  const user = SY.user() || {}; $('#me').innerHTML = user.name ? `👤 <b>${esc(user.name)}</b>` : '';
  const st = SY.saveSt, toast = (m, ms=2600) => SY.toast(m, ms);
  const ST = {on:['기자에게 달림','new'], new:['정하기 전','dup'], no:['아님','']};   // 이름표 모양은 기자 리스트와 같은 것(css/press.css .pr-tag)
  let arts=[], rows=[], loaded=false, limit=400, sortS=null, sel=sessionStorage.getItem('sy_pa_sel')||'';   // sel = 지금 연 기사 주소 (2026-12-15)   // sortS = 열 제목 정렬 (2026-12-15)
  const host = u => { try{ return new URL(u).hostname.replace(/^(www|m|news)\./,''); }catch(_){ return ''; } };

  async function load(quiet){ if(!quiet) st('불러오는 중…','wait');
    if(!loaded) $('#body').innerHTML=SY.skel('table', 8, {cols:5, label:'기사를 불러오는 중'});
    try{ const [p, n] = await Promise.all([SY.call({action:'pressList'}), SY.call({action:'pressNews', all:1}).catch(()=>null)]);   // 예전 서버면 찾아 둔 기사 없이 기자에게 달린 것만
      const by=new Map(); rows=p.items||[];
      rows.forEach(r=>{ let a=[]; try{ a=JSON.parse(r.arts||'[]'); }catch(_){ a=[]; }
        (Array.isArray(a)?a:[]).forEach(x=>{ const u=String((x && x.u)||''); if(!/^https?:\/\//.test(u)) return;
          let o=by.get(u); if(!o){ o={u, t:String(x.t||''), m:String(x.m||r.media||''), d:String(x.d||''), s:'', st:'on', who:[]}; by.set(u, o); }
          if(!o.t && x.t) o.t=String(x.t); if(!o.d && x.d) o.d=String(x.d);
          o.who.push({id:r.id, name:String(r.name||''), media:String(r.media||'')}); }); });
      const tk=t=>SY.key(t||''), titles=new Map([...by.values()].filter(o=>o.t).map(o=>[tk(o.t), o]));
      ((n && n.items)||[]).forEach(c=>{ const u=String(c.u||''); if(!/^https?:\/\//.test(u)) return; const had=by.get(u)||titles.get(tk(c.t));
        if(had){ if(!had.s && c.s) had.s=String(c.s); if(!had.d && c.d) had.d=String(c.d); if(!had.cid) had.cid=String(c.id||''); return; }   // 기자에게 달린 것과 같은 기사 → 요약 · 날짜만 보탬
        if(c.st==='add') return;   // 추가했다가 기자에게서 뺀 기사
        by.set(u, {id:String(c.id||''), u, t:String(c.t||''), m:String(c.m||''), d:String(c.d||''), s:String(c.s||''), st:c.st==='no'?'no':'new', who:[], by:String(c.by||'')}); });   // st add 인데 어느 기자에게도 없는 것(기자에게서 뺀 기사)은 위에서 빠짐 — 고치기 창에서 모두 빼면 정하기 전으로 되돌림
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
    if(sortS) L=L.slice().sort(SY_SORT.cmp(sortS, (a,k)=>k==='st' ? ST[a.st][0] : a[k], {d:'date'}));   // 열 제목 정렬 · 같은 값은 지금 순서 그대로 (2026-12-15)
    return L; }
  SY_SORT.bind($('#head'), ()=>sortS, s=>{ sortS=s; limit=400; render(); });
  const tag = a => `<span class="pr-tag ${ST[a.st][1]}">${ST[a.st][0]}</span>`;
  const act = a => a.u!==sel ? '' : `<span class="pa-act">${a.st==='on' ? '<button type="button" class="btn sm" data-edit>고치기</button>' : '<button type="button" class="btn sm primary" data-reg>등록하기</button><button type="button" class="btn sm" data-del>폐기하기</button>'}</span>`;
  function render(){ const L=filtered();
    $('#sum').textContent = loaded ? `${L.length}건` : '';
    $('#body').innerHTML = L.length ? L.slice(0, limit).map(a=>`<tr class="pr-r${a.u===sel?' sel':''}" data-u="${esc(a.u)}" tabindex="0"><td class="pa-d">${esc(a.d ? SY.dateDisp(a.d) : '')}</td><td class="pa-tt">${esc(a.t||'(제목 없음)')}</td><td class="c-media">${esc(a.m)}</td><td class="c-name">${esc(a.whoT)}</td><td class="pa-s">${tag(a)}${act(a)}</td></tr>${a.u===sel ? `<tr class="pa-actrow" data-au="${esc(a.u)}"><td colspan="5">${act(a)}</td></tr>` : ''}`).join('')   // pa-actrow = 휴대폰에서만 보이는 단추 줄(표가 옆으로 길어 상태 칸이 화면 밖이라)
      : `<tr><td class="empty" colspan="5">${loaded && !arts.length ? '모아 둔 사유원 기사가 없습니다.' : '찾는 기사가 없습니다.'}</td></tr>`;
    $('#more').innerHTML = L.length>limit ? `<button type="button" class="btn sm" id="moreBtn">더 보기 (${L.length-limit}건 남음)</button>` : ''; }

  // ---------- 기사 고치기 창 (줄을 누르면 · 2026-12-08 · 2026-12-09 기자 칸) ----------
  //  기자 칸 = 기자 리스트(press.html)와 이어짐: 기자를 찾아 고르면(또는 새 기자로) 저장할 때 그 기자의 사유원 기사 목록(arts)에 이 기사가 들어가고 · 「빼기」 하면 그 기자의 목록에서 빠짐
  //  eWho = 저장하면 이 기사가 달려 있을 기자들 [{id, name, media}] (새 기자는 id 없이 · 저장할 때 리스트에 만들어짐)
  const M=$('#editModal'), F=$('#eForm'); let cur=null, orig='', eWho=[], eReg=false;   // eReg = 「등록하기」로 연 창 (2026-12-15)
  const artsOf = r => { let a=[]; try{ a=JSON.parse(r.arts||'[]'); }catch(_){ a=[]; } return (Array.isArray(a)?a:[]).filter(x=>x && /^https?:\/\//.test(String(x.u||''))); };
  // 새 기자 칸 (2026-12-09): 이름 · 매체 · 휴대폰 · 이메일 + 매체 구분 · 직위 · 기사 구분 · 메모 — 매체 구분은 리스트에서 같은 매체의 기자가 가진 값(가장 많은 것)으로 저절로 채움(손으로 고치면 그대로 둠)
  const BEATS = SY_PRESS.BEATS, catOf = media => SY_PRESS.catOf(rows, media);   // 기사 구분 목록 · 매체 구분 짐작 = js/presslib.js 한 곳 (2026-12-15)
  // 기사 구분 자동 (2026-12-10 · 2026-12-15 근거를 늘려 js/presslib.js 한 곳으로): 짐작되면 「자동」 · 못 채우면 「AI 대기」 · 사람이 고르면 표시 없음
  const beatGuess = () => { const q=c=>(F.querySelector(c)||{}).value||''; return SY_PRESS.guess(rows, {media:q('.pn-nm'), pos:q('.pn-ns'), email:q('.pn-ne'), phone:q('.pn-np')}); };
  function tagPaint(){ const c=F.querySelector('.pn-nc'); if(!c) return; F.querySelector('.pn-ct').hidden=!c.dataset.auto; const any=!!F.querySelector('.pn-nb:checked'), au=any && !!F.querySelector('.pr-beats').dataset.auto, tg=F.querySelector('.pn-btg'); tg.hidden=any && !au; tg.textContent=au?'자동':'AI 대기'; tg.classList.toggle('chk', !au); }
  function catAuto(){ const c=F.querySelector('.pn-nc'), m=F.querySelector('.pn-nm'); if(!c || !m) return;
    if(!c.value || c.dataset.auto){ const v=catOf(m.value); c.value=v; if(v) c.dataset.auto='1'; else delete c.dataset.auto; }
    const bb=F.querySelector('.pr-beats'); if(!F.querySelector('.pn-nb:checked') || bb.dataset.auto){ const g=beatGuess(), v=g ? g.b : ''; F.querySelectorAll('.pn-nb').forEach(x=>{ x.checked = !!v && x.value===v; }); if(v) bb.dataset.auto='1'; else delete bb.dataset.auto; }
    tagPaint(); }
  function reps(q){ q=String(q||'').trim(); const a=cur, mk=r=>SY.fuzzy(r.media||'', a.m||''), has=new Set(eWho.map(w=>w.id)); const L=rows.filter(r=>!has.has(r.id));
    if(q) return L.map(r=>[SY.fuzzy([r.name, r.media].join(' '), q), r]).filter(x=>x[0]).sort((x,y)=>y[0]-x[0]).slice(0, 8).map(x=>x[1]);
    if(a.by){ const same=L.filter(r=>SY.key(r.name)===SY.key(a.by)).sort((x,y)=>mk(y)-mk(x)); if(same.length) return same.slice(0, 8); }
    return a.m ? L.map(r=>[mk(r), r]).filter(x=>x[0]===2).slice(0, 8).map(x=>x[1]) : []; }
  const optsHTML = R => R.map(r=>`<label class="pn-o"><input type="radio" name="ePid" value="${esc(r.id)}"><span><b>${esc(r.name||'(이름 없음)')}</b> ${esc(r.media||'')}</span></label>`).join('')
    + `<label class="pn-o"><input type="radio" name="ePid" value="+"><span>새 기자로 추가</span></label>`;
  const whoHTML = () => eWho.map((w,i)=>`<span class="pa-who"><span>${esc(w.name||'(이름 없음)')} <small>${esc(w.media||'')}${w.id?'':' · 새 기자'}</small></span><span class="pa-whob">${w.id ? SY.openIcon('', {href:'press.html?open='+encodeURIComponent(w.id), label:'기자 리스트에서 보기', sm:1}) : ''}<button type="button" class="btn sm" data-rm="${i}">빼기</button></span></span>`).join('');
  function whoPaint(q){ $('#eWho').innerHTML=whoHTML(); F.querySelector('.pn-opts').innerHTML=optsHTML(reps(q==null ? F.querySelector('.pn-q').value : q)); F.querySelector('.pn-new').hidden=true; const s=$('#e_st'); if(s) s.closest('.pr-f').hidden=eWho.length>0; }
  const eVal = () => ({u:$('#e_u').value.trim(), t:$('#e_t').value.trim(), m:$('#e_m').value.trim(), d:$('#e_d').value||'', st:$('#e_st') ? $('#e_st').value : 'new'});
  const eKey = () => { const v=eVal(); return JSON.stringify([v.u, v.t, v.m, v.d, v.st, eWho.map(w=>w.id||JSON.stringify(w))]); };
  const eDirty = () => $('#eSave').classList.toggle('dirty', !!cur && eKey()!==orig);
  function openEdit(u, reg){ const a=arts.find(x=>x.u===u); if(!a) return; cur=a; eWho=a.who.map(w=>({...w})); eReg=!!reg && a.st!=='on';
    $('#eTitle').textContent=eReg ? '기자 등록' : '기사 고치기'; $('#eSave').textContent=eReg ? '등록' : '저장';
    F.innerHTML=`<div class="pr-form">`
      + `<label class="pr-f pr-f-memo"><span>제목</span><input id="e_t" value="${esc(a.t)}" data-ime="ko" autocomplete="off"></label>`
      + `<label class="pr-f pr-f-memo"><span>주소</span><input id="e_u" type="url" value="${esc(a.u)}" inputmode="url" autocomplete="off" spellcheck="false"></label>`
      + `<label class="pr-f"><span>매체</span><input id="e_m" value="${esc(a.m)}" data-ime="ko" autocomplete="off"></label>`
      + `<label class="pr-f"><span>날짜</span><input id="e_d" type="date" value="${esc(a.d)}"></label>`
      + `<div class="pr-f pr-f-memo"><span>기자${a.by && !a.who.length ? ` <small class="pa-by">기사에 적힌 이름: ${esc(a.by)}</small>` : ''}</span><div class="pa-whos" id="eWho"></div>`
        + `<div class="pn-pick"><input type="search" class="pn-q" placeholder="기자 이름 · 매체로 찾아 달기" aria-label="기자 찾기" data-ime="ko" autocomplete="off"><div class="pn-opts"></div>`
        + `<div class="pn-new" hidden><label class="pr-f"><span>이름</span><input class="pn-nn" value="${esc(a.by||'')}" data-ime="ko" autocomplete="off"></label><label class="pr-f"><span>매체</span><input class="pn-nm" value="${esc(a.m||'')}" data-ime="ko" autocomplete="off"></label>`
          + `<label class="pr-f"><span>휴대폰</span><input class="pn-np" type="tel" data-tel inputmode="tel" autocomplete="off" placeholder="010-0000-0000"></label><label class="pr-f"><span>이메일</span><input class="pn-ne" type="email" autocomplete="off" spellcheck="false"></label>`
          + `<label class="pr-f"><span>매체 구분<span class="pr-bt pn-ct" hidden>자동</span></span><input class="pn-nc" data-ime="ko" autocomplete="off"></label><label class="pr-f"><span>직위 · 소속</span><input class="pn-ns" data-ime="ko" autocomplete="off"></label>`
          + `<div class="pr-f pr-f-beat"><span>기사 구분<span class="pr-bt pn-btg chk">AI 대기</span></span><div class="pr-beats">${BEATS.map(b=>`<label class="pr-bk"><input type="checkbox" class="pn-nb" value="${esc(b)}"><span>${esc(b)}</span></label>`).join('')}</div></div>`
          + `<label class="pr-f pr-f-memo"><span>메모</span><textarea class="pn-nt" rows="2" data-ime="ko"></textarea></label>`
          + `<div class="dm-btns"><button type="button" class="btn sm" data-newgo>더하기</button></div></div></div></div>`
      + (a.st==='on' || eReg ? '' : `<label class="pr-f"><span>상태</span><select class="sy-sel" id="e_st"><option value="new"${a.st==='new'?' selected':''}>정하기 전</option><option value="no"${a.st==='no'?' selected':''}>아님</option></select></label>`)
      + `</div>`;
    SY.enhanceDates(F); whoPaint(''); orig=eKey(); eDirty(); $('#eSave').disabled=false; M.hidden=false; M.querySelector('.pr-win').focus();
    if(eReg && !F.querySelector('input[name=ePid]:not([value="+"])')){ F.querySelector('.pn-new').hidden=false; F.querySelector('input[name=ePid][value="+"]').checked=true; catAuto(); }   // 등록: 리스트에 맞는 기자가 안 보이면 새 기자 칸을 바로 펼침
  }
  function closeEdit(){ M.hidden=true; cur=null; eWho=[]; eReg=false; F.innerHTML=''; $('#eSave').classList.remove('dirty'); }
  F.addEventListener('input', e=>{ if(e.target.matches('.pn-nm,.pn-ns,.pn-ne,.pn-np')) catAuto(); if(e.target.classList.contains('pn-nc')){ delete e.target.dataset.auto; tagPaint(); } if(e.target.classList.contains('pn-q')) F.querySelector('.pn-opts').innerHTML=optsHTML(reps(e.target.value)); eDirty(); });
  F.addEventListener('change', e=>{ const t=e.target;
    if(t.name==='ePid'){ if(t.value==='+'){ F.querySelector('.pn-new').hidden=false; const qv=F.querySelector('.pn-q').value.trim(); if(qv) F.querySelector('.pn-nn').value=qv;   // 찾던 말을 이름 칸에 (2026-12-10)
        catAuto(); F.querySelector('.pn-nn').focus(); return; }
      const r=rows.find(x=>x.id===t.value); if(r){ eWho.push({id:r.id, name:String(r.name||''), media:String(r.media||'')}); F.querySelector('.pn-q').value=''; whoPaint(''); } }
    eDirty(); });
  F.addEventListener('change', e=>{ if(e.target.classList.contains('pn-nb')){ delete e.target.closest('.pr-beats').dataset.auto; tagPaint(); } });
  F.addEventListener('click', e=>{ const rm=e.target.closest('[data-rm]');
    if(rm){ eWho.splice(+rm.dataset.rm, 1); whoPaint(); eDirty(); return; }
    if(e.target.closest('[data-newgo]')) addNew(); });
  function addNew(){ { const g=c=>F.querySelector(c).value.trim(), name=g('.pn-nn'), media=g('.pn-nm'); if(!name && !media){ toast('이름이나 매체를 적어 주세요.'); return; }
      const em=g('.pn-ne').toLowerCase(), ph=SY.digits(g('.pn-np')), nk=name && media ? SY.key(media)+'/'+SY.key(name) : '';   // 이미 있는 기자와 이메일 · 휴대폰 · 매체+이름이 같으면 새로 만들지 않고 그 기자로 (2026-12-10)
      const same=rows.find(r=>(em && String(r.email||'').toLowerCase().split(/[\s,;]+/).includes(em)) || (ph.length>=9 && SY.digits(r.phone)===ph) || (nk && r.name && r.media && SY.key(r.media)+'/'+SY.key(r.name)===nk));
      if(same){ if(!eWho.some(w=>w.id===same.id)) eWho.push({id:same.id, name:String(same.name||''), media:String(same.media||'')}); toast('이미 있는 기자라 그 기자로 달았습니다.'); }
      else eWho.push({id:'', name, media, phone:g('.pn-np'), email:g('.pn-ne'), cat:g('.pn-nc'), pos:g('.pn-ns'), memo:g('.pn-nt'), beat:[...F.querySelectorAll('.pn-nb:checked')].map(x=>x.value).join(', ')});
      F.querySelectorAll('.pn-new input:not([type=checkbox]), .pn-new textarea').forEach(x=>{ x.value=''; }); F.querySelectorAll('.pn-nb').forEach(x=>{ x.checked=false; }); delete F.querySelector('.pn-nc').dataset.auto; delete F.querySelector('.pr-beats').dataset.auto; tagPaint();
      F.querySelector('.pn-q').value=''; whoPaint(''); eDirty(); } }
  M.addEventListener('click', e=>{ if(e.target.closest('.win-x')) closeEdit(); });
  document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !M.hidden) closeEdit(); });
  const fail = e => { st('저장 못 함','bad'); toast(e.code==='bad_key' ? SY.authFail() : e.code==='bad_action' ? '서버(Cloudflare)를 새 코드로 올려야 저장됩니다.' : '저장하지 못했습니다: '+(e.code||e.message), 4000); };
  const rowOut = (r, A) => ({...r, beat:undefined, beatsrc:undefined, arts:JSON.stringify(A)});   // 기사 구분은 보내지 않음(서버가 그대로 둠) · arts 만 바꿈
  $('#eSave').onclick=async()=>{ const a=cur; if(!a) return;
    if(eReg){ const nw=F.querySelector('.pn-new'); if(!eWho.length && nw && !nw.hidden && (F.querySelector('.pn-nn').value.trim() || F.querySelector('.pn-nm').value.trim())) addNew();   // 새 기자 칸을 채우고 「더하기」 없이 「등록」 → 그대로 더함
      if(!eWho.length){ toast('등록할 기자를 골라 주세요.'); return; } }
    const v=eVal(), B=$('#eSave'); if(!v.t){ toast('제목을 적어 주세요.'); return; }
    if(!/^https?:\/\/\S+$/.test(v.u)){ toast('주소는 http:// 나 https:// 로 시작해야 합니다.'); return; }
    if(v.u!==a.u && arts.some(x=>x!==a && x.u===v.u)){ toast('같은 주소의 기사가 이미 있습니다.'); return; }
    const cid=a.id||a.cid||'';   // 찾아 둔 기사(kv pressnews)의 id — 기자에게 달린 기사도 거기서 온 것이면 있음
    if(a.st==='on' && !eWho.length && !cid){ toast('기자가 한 명은 있어야 합니다 — 기사를 없애려면 기자 리스트에서'); return; }
    B.disabled=true; st('저장 중…','wait');
    try{
      const newW=eWho.filter(w=>!w.id);   // 새 기자 → 리스트에 먼저 만듦 (기사는 아래에서 함께 넣음)
      if(newW.length){ let ord=rows.reduce((m,x)=>Math.min(m, +x.ord||0), 0);
        const list=newW.map(w=>({list:'새 기사', upd:SY.ymd(new Date()), cat:w.cat||'', media:w.media, name:w.name, pos:w.pos||'', phone:w.phone||'', email:w.email||'', memo:w.memo||'', beat:w.beat||'', arts:'', ord:--ord})), j=await SY.call({action:'pressSave', rows:list});
        newW.forEach((w,i)=>{ w.id=(j.ids||[])[i]||''; if(w.id) rows.push({...list[i], id:w.id}); }); }
      const T=new Set(eWho.map(w=>w.id).filter(Boolean)), ids=new Set([...a.who.map(w=>w.id), ...T]), out=[];
      ids.forEach(id=>{ const r=rows.find(x=>x.id===id); if(!r) return; const A=artsOf(r), old=A.find(x=>x.u===a.u), rest=A.filter(x=>x.u!==a.u && x.u!==v.u);
        out.push(rowOut(r, T.has(id) ? rest.concat([{u:v.u, t:v.t, m:v.m, d:v.d, src:(old && old.src)||'자동'}]) : rest)); });
      if(out.length) await SY.call({action:'pressSave', rows:out});
      if(cid) await SY.call({action:'pressNewsSet', id:cid, st:T.size ? 'add' : a.st==='on' ? '' : v.st==='no' ? 'no' : '', pid:T.size ? [...T][0] : '', edit:{t:v.t, m:v.m, d:v.d, u:v.u}});
      const wasReg=eReg; st(`저장됨 ${new Date().toTimeString().slice(0,5)}`,'ok'); closeEdit(); if(wasReg) toast('기자 리스트에 등록했습니다.'); await load(true); }
    catch(e){ fail(e); B.disabled=false; } };
  // 옆에 붙는 미리보기 창 (2026-12-10 · 2026-12-15 부터 줄을 누르면): PC 에서 화면 오른쪽에 창 하나(이름 sy_art)를 띄워 그 안에 기사를 엶 — 다른 기사를 누르면 같은 창의 내용만 바뀜 · 팝업이 막혔거나 휴대폰이면 예전처럼 새 탭
  const artWin = href => { if(innerWidth<=900) return false; let w=null;
    try{ const s=screen, W=Math.max(480, Math.round(s.availWidth*0.45)), X=(s.availLeft||0)+s.availWidth-W;
      w=window.open(href, 'sy_art', `width=${W},height=${s.availHeight},left=${X},top=${s.availTop||0},resizable=yes,scrollbars=yes`); }catch(_){}
    if(w){ try{ w.opener=null; }catch(_){} try{ w.focus(); }catch(_){} } return !!w; };
  // 줄을 누르면 기사 열기 + 그 줄을 고름 (2026-12-15 · 예전 ↗ 와 같게 — PC 오른쪽 창 · 휴대폰 · 막히면 새 탭)
  function openArt(u){ sel=u; try{ sessionStorage.setItem('sy_pa_sel', u); }catch(_){} render();
    const tr=[...$('#body').querySelectorAll('tr[data-u]')].find(x=>x.dataset.u===u); if(tr) tr.focus({preventScroll:true});
    if(!artWin(u)) window.open(u, '_blank', 'noopener'); }
  function discard(a){ if(!a || !a.id) return;
    SY.ask(`<b>${esc(a.t||'(제목 없음)')}</b> 기사를 폐기할까요?`, async()=>{ st('폐기 중…','wait');
      try{ await SY.call({action:'pressNewsSet', id:a.id, st:'del'}); sel=''; try{ sessionStorage.removeItem('sy_pa_sel'); }catch(_){} st('',''); toast('폐기했습니다.'); await load(true); }
      catch(e){ st('폐기 못 함','bad'); toast(e.code==='bad_key' ? SY.authFail() : e.code==='bad_st' || e.code==='bad_action' ? '서버(Cloudflare)를 새 코드로 올려야 폐기됩니다.' : '폐기하지 못했습니다: '+(e.code||e.message), 4000); } }, '폐기'); }
  document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !$('#askModal').hidden){ e.stopPropagation(); $('#askModal').hidden=true; } }, true);
  $('#body').addEventListener('click', e=>{ const tr=e.target.closest('tr[data-u],tr[data-au]'); if(!tr) return; const u=tr.dataset.u||tr.dataset.au, a=arts.find(x=>x.u===u);
    if(e.target.closest('[data-reg]')){ openEdit(u, true); return; }
    if(e.target.closest('[data-del]')){ discard(a); return; }
    if(e.target.closest('[data-edit]')){ openEdit(u); return; }
    if(e.target.closest('button, a, input, select, label') || !tr.dataset.u) return;
    openArt(u); });
  $('#body').addEventListener('keydown', e=>{ const tr=e.target.closest('tr[data-u]'); if(!tr || e.target!==tr) return;
    if(e.key==='Enter'){ openArt(tr.dataset.u); } else if(e.key==='ArrowDown' || e.key==='ArrowUp'){ let n=tr; do{ n=e.key==='ArrowDown' ? n.nextElementSibling : n.previousElementSibling; }while(n && n.dataset.au); if(n && n.dataset.u){ e.preventDefault(); n.focus(); } } });

  ['q','stSel','mSel'].forEach(id=>$('#'+id).addEventListener(id==='q'?'input':'change', ()=>{ limit=400; render(); }));
  $('#more').addEventListener('click', e=>{ if(e.target.id==='moreBtn'){ limit+=400; render(); } });
  $('#xlOut').onclick=()=>{ const L=filtered(); if(!L.length){ toast('내려받을 기사가 없습니다.'); return; }
    if(typeof XLSX==='undefined'){ toast('엑셀 도구를 불러오지 못했습니다 — 새로 고친 뒤 다시'); return; }
    const ws=XLSX.utils.aoa_to_sheet([['날짜','제목','매체','기자','상태','주소']].concat(L.map(a=>[a.d, a.t, a.m, a.whoT, ST[a.st][0], a.u]))); ws['!cols']=[{wch:11},{wch:60},{wch:16},{wch:16},{wch:12},{wch:60}];
    const wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, '사유원 기사'); XLSX.writeFile(wb, `사유원-기사-${SY.ymd(new Date())}.xlsx`); };

  load();
  SY.live.onRev(()=>load(true));
})();
