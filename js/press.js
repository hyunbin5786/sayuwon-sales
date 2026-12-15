// ===== 홍보 보조 › 홍보 기자 리스트 (press.html · 2026-11-24 · 2026-12-05 추가 · 수정 창 · 기사 구분) =====
// 기자 한 명 = 한 줄: 기사 구분 · 매체 구분 · 매체 · 이름 · 직위/소속 · 휴대폰 · 이메일 · 메모 (+ 화면에 보이지 않는 list = 어느 파일에서 왔는지 · 저장은 그대로)
// 저장: 서버 DB 의 press 표 (cloudflare/worker.js pressList · pressSave · pressDel) — 개인 연락처이므로 GitHub 에는 넣지 않음 · 로그인한 사람만
//  - 줄을 누르면 「기자 수정」 입력 창(보통 창 .pmodal · × · 「저장」 노란 점 · 「삭제」 = 지운 표시) (2026-12-05)
//  - ＋ 기자 추가 = 창 하나에 「직접 추가」 · 「엑셀로 추가」(파일 → 열 맞추기 · 줄마다 이미 있는 사람과 겹치는지 · 겹치지 않는 줄만 체크된 채 → 넣기)
//    겹침 = 이메일이 같음 · 휴대폰 숫자가 같음 · 매체 + 이름이 같음
//  - 기사 구분(beat · 「A, B」) = 그 기자가 쓴 기사의 분야 · 근거 기사 주소(beatsrc · 줄마다 하나) — 2026-12-05 기사를 찾아 읽고 정함 · 수정 창에서 고칠 수 있음
//  - 사유원 기사(arts) = 그 기자가 사유원에 대해 쓴 기사 목록 — 표에 「기사 n」(누르면 목록 창 · 새 창으로 열기) · 수정 · 추가 창에서 더하고 뺌 · 「사유원 기사 있는 기자만」(많은 기자부터) (2026-12-07 · 근거 기사 beatsrc 와는 다른 것)
//  - 리스트(어느 명단) 구분은 화면에서 없앰 (2026-12-05 운영팀) · 「독스 모양으로 복사」 · 「엑셀 · 독스 불러오기」도 없앰
//  - 메일 주소 복사: 체크한 기자(없으면 지금 보이는 기자) 이메일을 「a@b.com, c@d.com, …」(겹치는 주소는 한 번)
//  - 2026-12-15: 「이메일 겹침만」 체크 칸 없앰 · 열 제목을 누르면 정렬(SY_SORT · 오름 → 내림 → 기본) · 수정일(upd) 열 · 기사 구분 「자동」 짐작은 js/presslib.js 한 곳(SY_PRESS)
//    「AI 대기」 줄(새 기사 · 직접 추가 · 기사 구분 빈 것)은 짐작이 되면 표에 그 구분 + 「자동」(저장하지 않음 · 거르기 · 내려받기는 짐작 그대로) · 수정 창을 열면 짐작이 체크된 채 → 저장하면 그때 저장
//    수정일 = 그 기자 정보를 마지막으로 고친 날(빈 값 = 미정) · 수정 창에서 고칠 수 있음 · 매체 · 이름 · 연락처 같은 칸을 고쳐 저장하면 오늘로 · 직접 추가 · 새 기자도 오늘 · 엑셀로 추가는 비워 둠
(function(){
  const $ = s => document.querySelector(s), esc = SY.esc;
  const user = SY.user() || {}; $('#me').innerHTML = user.name ? `👤 <b>${esc(user.name)}</b>` : '';
  const toast = (m, ms=2600) => SY.toast(m, ms), st = SY.saveSt;   // 알림 · 저장 상태 = 공통 (js/common.js)
  const COLS = [['beat','기사 구분'],['cat','매체 구분'],['media','매체'],['name','이름'],['arts','사유원 기사'],['pos','직위 · 소속'],['phone','휴대폰'],['email','이메일'],['memo','메모'],['upd','수정일']];
  const FIELDS = COLS.filter(([k])=>k!=='beat' && k!=='arts' && k!=='upd');   // 칸에 적는 것 · 엑셀 열이 들어갈 수 있는 칸
  const INFO = ['cat','media','name','pos','phone','email'];   // 고쳐 저장하면 수정일이 오늘이 되는 칸 (2026-12-15)
  const BEATS = SY_PRESS.BEATS, beatsOf = SY_PRESS.beatsOf;   // 기사 구분 목록 · 읽기 = js/presslib.js 한 곳 (2026-12-15)
  const today = () => SY.ymd(new Date());
  // 사유원 기사 목록(arts) = JSON 글자 [{u 주소, t 제목, m 매체, d 날짜, src 어떻게 들어왔는지}] — 예전 줄 · 예전 서버는 빈 값 · 새 기사가 위 (2026-12-07)
  const artsOf = r => { if(r._arts && r._artsRaw===r.arts) return r._arts; let a=[]; try{ a=JSON.parse(r.arts||'[]'); }catch(_){ a=[]; }
    a=(Array.isArray(a)?a:[]).filter(x=>x && /^https?:\/\//.test(String(x.u||''))).sort((x,y)=>String(y.d||'').localeCompare(String(x.d||''))); r._arts=a; r._artsRaw=r.arts; return a; };
  const cellText = (r, k) => k==='arts' ? artsOf(r).map(a=>a.t||'').join(' ') : (r[k]||'');
  const EMAIL_RE = /[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}/g;
  const nsK = SY.key;
  const emailOf = r => (String(r.email||'').match(EMAIL_RE)||[]).map(e=>e.toLowerCase());
  let rows=[], loaded=false, limit=400, sortS=null, G=new Map();   // sortS = 열 제목 정렬(SY_SORT) · G = AI 대기 줄의 기사 구분 짐작 {b, why} (그릴 때마다 다시)
  const checked=new Set();
  const effBeats = r => { const b=beatsOf(r); if(b.length) return b; const g=G.get(r.id); return g ? [g.b] : []; };   // 표 · 거르기 · 내려받기에 쓰는 기사 구분 (짐작 포함)
  function guessAll(){ G=new Map(); const I=SY_PRESS.index(rows); rows.forEach(r=>{ if(SY_PRESS.waiting(r)){ const g=SY_PRESS.guess(rows, r, I); if(g) G.set(r.id, g); } }); }

  // ---------- 받기 · 저장 ----------
  async function load(quiet){ if(!quiet) st('불러오는 중…','wait');
    if(!loaded) $('#body').innerHTML=SY.skel('table', 8, {cols:10, label:'명단을 불러오는 중'});   // 받는 동안 표 자리에 스켈레톤 (2026-11-27)
    try{ const j=await SY.call({action:'pressList'}); rows=j.items||[]; loaded=true; st('',''); render(); }
    catch(e){ st(e.code==='bad_key' ? SY.authFail() : e.code==='bad_action' ? '서버(Cloudflare)를 새 코드로 올려야 쓸 수 있습니다' : '불러오지 못함 — 잠시 뒤 다시', 'bad'); loaded=true; render(); } }
  async function save(list, what){ st('저장 중…','wait');
    try{ const j=await SY.call({action:'pressSave', rows:list}); st(`저장됨 ${new Date().toTimeString().slice(0,5)}${what?' · '+what:''}`,'ok'); return j.ids||[]; }
    catch(e){ st('저장 못 함','bad'); toast(e.code==='bad_key' ? SY.authFail() : e.code==='bad_action' ? '서버(Cloudflare)를 새 코드로 올려야 저장됩니다.' : '저장하지 못했습니다: '+(e.code||e.message), 4000); throw e; } }

  // ---------- 겹침 (이미 있는 사람) ----------
  //  같은 사람 = 이메일 하나라도 같음 · 휴대폰 숫자(9자리 넘게) 같음 · 매체 + 이름이 같음
  const telK = v => { const d=SY.digits(v); return d.length>=9 ? d : ''; };
  const nmK = r => nsK(r.name) && nsK(r.media) ? nsK(r.media)+'/'+nsK(r.name) : '';
  function dupIndex(list){ const m=new Map(), put=(k,r)=>{ if(k && !m.has(k)) m.set(k, r); };
    list.forEach(r=>{ emailOf(r).forEach(e=>put('e:'+e, r)); put('t:'+telK(r.phone), r); put('n:'+nmK(r), r); }); return m; }
  function dupOf(r, idx, skipId){ const ks=[...emailOf(r).map(e=>['e:'+e,'이메일']), ['t:'+telK(r.phone),'휴대폰'], ['n:'+nmK(r),'매체 · 이름']];
    for(const [k, why] of ks){ if(k.length<3) continue; const o=idx.get(k); if(o && (skipId==null || o.id!==skipId)) return {o, why}; } return null; }
  const who = o => [o.media, o.name].filter(Boolean).join(' ') || (emailOf(o)[0]||'이름 없음');

  // ---------- 표 ----------
  function filtered(){ const q=nsK($('#q').value), cat=$('#cat').value, beat=$('#beat').value, artOnly=$('#artOnly').checked;
    const F=rows.filter(r=>(!cat || r.cat===cat) && (!beat || (beat==='-' ? !effBeats(r).length : effBeats(r).includes(beat)))
      && (!q || nsK(COLS.map(([k])=>cellText(r, k)).join(' ')).includes(q)) && (!artOnly || artsOf(r).length));
    const def = artOnly ? (a,b)=>artsOf(b).length-artsOf(a).length : ()=>0;   // 기본 순서 = 명단 순서 · 「사유원 기사 있는 기자만」이면 기사가 많은 기자부터
    return (sortS || artOnly) ? F.slice().sort((a,b)=>(sortS ? SY_SORT.cmp(sortS, sortVal, {arts:'num', upd:'date'})(a,b) : 0) || def(a,b)) : F; }
  const sortVal = (r, k) => k==='beat' ? effBeats(r).join(', ') : k==='arts' ? (artsOf(r).length || '') : (r[k]||'');   // 열 제목 정렬 값 (2026-12-15)
  // 겹침 = 같은 이메일이 두 줄 넘게 (메일 주소 복사는 어차피 한 번만) · 표의 이메일 칸을 노랗게
  function dupCount(){ const m=new Map(); rows.forEach(r=>emailOf(r).forEach(e=>m.set(e,(m.get(e)||0)+1))); return m; }
  const isDup = (r, cnt) => emailOf(r).some(e=>cnt.get(e)>1);
  // 새 기자인데 기사 구분이 비었으면 「AI 대기」 (2026-12-10) — Claude Code 에 「새 기자 정보 채워 줘」라고 하면 검색해서 채우는 대상
  //  2026-12-15: 짐작이 되면(js/presslib.js) 그 구분 + 「자동」 (말풍선 = 근거) · 짐작이 안 되면 그대로 「AI 대기」
  const beatTags = r => { const g=!beatsOf(r).length && G.get(r.id); if(g) return `<span class="pr-bt" title="자동 · ${esc(g.why)}">${esc(g.b)}</span><span class="pr-bt auto">자동</span>`;
    return beatsOf(r).map(b=>`<span class="pr-bt${b==='확인 필요'?' chk':''}">${esc(b)}</span>`).join('') || (SY_PRESS.waiting(r) ? '<span class="pr-bt chk">AI 대기</span>' : ''); };
  const artBtn = r => { const n=artsOf(r).length; return n ? `<button type="button" class="btn sm" data-arts="${esc(r.id)}">기사 ${n}</button>` : ''; };
  function render(){
    if(!loaded) return;
    const cats=[...new Set(rows.map(r=>r.cat).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ko')), cs=$('#cat'), cv=cs.value;
    cs.innerHTML = `<option value="">매체 구분 전체</option>` + cats.map(c=>`<option${c===cv?' selected':''}>${esc(c)}</option>`).join('');
    guessAll(); const bc=new Map(); let none=0; rows.forEach(r=>{ const b=effBeats(r); if(!b.length) none++; b.forEach(x=>bc.set(x,(bc.get(x)||0)+1)); });
    const bs=$('#beat'), bv=bs.value, bl=[...BEATS, ...[...bc.keys()].filter(b=>!BEATS.includes(b))].filter(b=>bc.get(b));
    bs.innerHTML = `<option value="">기사 구분 전체</option>` + bl.map(b=>`<option value="${esc(b)}"${b===bv?' selected':''}>${esc(b)} (${bc.get(b)})</option>`).join('') + (none?`<option value="-"${bv==='-'?' selected':''}>구분 없음 (${none})</option>`:'');
    const F=filtered(), cnt=dupCount(), show=F.slice(0, limit);
    $('#sum').textContent = `${rows.length}명${F.length!==rows.length?` · 보이는 ${F.length}명`:''}${checked.size?` · 체크 ${checked.size}명`:''}`;
    const hd=$('#head'); if(!hd.firstChild){ hd.innerHTML = `<tr><th class="ck"><input type="checkbox" id="ckAll" title="보이는 줄 모두"></th>${COLS.map(([k,l])=>`<th class="c-${k}"><button type="button" class="sy-sortbtn" data-sy-sort="${k}">${l}</button></th>`).join('')}</tr>`;
      SY_SORT.bind(hd, ()=>sortS, s=>{ sortS=s; render(); }); }   // 열 제목 = 한 번만 그림 · 누르면 그 열로 정렬 (2026-12-15)
    $('#body').innerHTML = show.length ? show.map(r=>{ const dup=isDup(r, cnt);
      return `<tr class="pr-r${checked.has(r.id)?' sel':''}" data-id="${esc(r.id)}"><td class="ck"><input type="checkbox" data-ck="${esc(r.id)}"${checked.has(r.id)?' checked':''}></td>`
        + COLS.map(([k])=>`<td class="c-${k}${k==='email'&&dup?' dup':''}">${k==='beat' ? beatTags(r) : k==='arts' ? artBtn(r) : esc(r[k]||'')}</td>`).join('') + `</tr>`; }).join('')
      : `<tr><td colspan="${COLS.length+1}" class="empty">${rows.length ? '찾은 기자가 없습니다.' : '아직 명단이 없습니다.'}</td></tr>`;
    $('#more').innerHTML = F.length>limit ? `${limit}명까지 보이는 중 · <button type="button" class="btn sm" id="moreBtn">모두 보기 (${F.length}명)</button>` : '';
    $('#delSel').disabled=!checked.size; $('#delSel').textContent = checked.size ? `선택 삭제 (${checked.size})` : '선택 삭제';
    const ck=$('#ckAll'); if(ck){ const ids=show.map(r=>r.id); ck.checked = ids.length>0 && ids.every(id=>checked.has(id)); }
  }
  // 체크 · 거르기 · 찾기
  document.addEventListener('change', e=>{
    const c=e.target.closest && e.target.closest('[data-ck]'); if(c){ c.checked ? checked.add(c.dataset.ck) : checked.delete(c.dataset.ck); c.closest('tr').classList.toggle('sel', c.checked); render(); return; }
    if(e.target.id==='ckAll'){ const ids=filtered().slice(0, limit).map(r=>r.id); ids.forEach(id=>e.target.checked ? checked.add(id) : checked.delete(id)); render(); return; }
    if(e.target.id==='cat' || e.target.id==='beat' || e.target.id==='artOnly'){ limit=400; render(); } });
  $('#q').addEventListener('input', ()=>{ limit=400; render(); });
  document.addEventListener('click', e=>{
    if(e.target.id==='moreBtn'){ limit=1e9; render(); return; }
    const ab=e.target.closest('[data-arts]'); if(ab){ openArts(ab.dataset.arts); return; }
    const tr=e.target.closest('#body tr.pr-r'); if(tr && !e.target.closest('input,button,a,label')) openEdit(tr.dataset.id); });   // 줄을 누르면 수정 창 (2026-12-05)

  // ---------- 칸 (직접 추가 · 수정 창이 같이 씀) ----------
  function formHTML(p, r){ r=r||{}; const g=p==='pe' && SY_PRESS.waiting(r) ? G.get(r.id) : null, mine=g ? [g.b] : beatsOf(r), extra=mine.filter(b=>!BEATS.includes(b));
    const isNew = p==='pa', tagOn = isNew || (p==='pe' && SY_PRESS.waiting(r));   // 기자 추가 창 · AI 대기 줄의 수정 창에 「자동」 · 「AI 대기」 (2026-12-10 · 2026-12-15 수정 창도)
    const f=(k, lab, attrs)=>`<label class="pr-f pr-f-${k}"><span>${lab}${isNew && k==='cat' ? '<span class="pr-bt" id="pa_ctg" hidden>자동</span>' : ''}</span><input id="${p}_${k}" value="${esc(r[k]||'')}" ${attrs||'data-ime="ko" autocomplete="off"'}></label>`;
    const src=String(r.beatsrc||'').split('\n').map(s=>s.trim()).filter(s=>/^https?:\/\//.test(s));
    return `<div class="pr-form">`
      + `<div class="pr-f pr-f-beat"><span>기사 구분${tagOn ? `<span class="pr-bt${g?'':' chk'}" id="${p}_btg"${g?` data-auto="1" title="자동 · ${esc(g.why)}"`:''}>${g?'자동':'AI 대기'}</span>` : ''}</span><div class="pr-beats">${[...BEATS, ...extra].map(b=>`<label class="pr-bk"><input type="checkbox" data-beat="${p}" value="${esc(b)}"${mine.includes(b)?' checked':''}><span>${esc(b)}</span></label>`).join('')}</div>`
      + (src.length ? `<div class="pr-src-links"><span>근거 기사</span>${src.map((u,i)=>`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer" title="${esc(u)}">기사 ${i+1}</a>`).join('')}</div>` : '') + `</div>`
      + f('cat', '매체 구분') + f('media', '매체') + f('name', '이름') + f('pos', '직위 · 소속')
      + f('phone', '휴대폰', `type="tel" data-tel inputmode="tel" autocomplete="off" placeholder="010-0000-0000"`) + f('email', '이메일', `type="email" autocomplete="off" spellcheck="false"`)
      + `<label class="pr-f pr-f-memo"><span>메모</span><textarea id="${p}_memo" rows="3" data-ime="ko">${esc(r.memo||'')}</textarea></label>`
      + (p==='pe' ? `<label class="pr-f pr-f-upd"><span>수정일</span><input id="pe_upd" type="date" value="${esc(r.upd||'')}" data-ph="미정"></label>` : '')   // 수정일 (2026-12-15 · 수정 창만 · 추가는 오늘)
      + `<div class="pr-f pr-f-arts"><span>사유원 기사</span><div class="pr-arts" data-artbox="${p}">${artsOf(r).map(artRow).join('')}</div><div><button type="button" class="btn sm" data-artadd="${p}">＋ 기사 추가</button></div></div>`
      + `</div><div class="pr-dup"><p class="err" id="${p}_err"></p><button type="button" class="btn sm" data-dupgo="${p}" hidden>이 기자의 기사로 넣기</button></div>`; }
  // 기사 한 줄 (제목 · 주소 · 날짜 · 열기 · 빼기) — 매체 · 어떻게 들어왔는지는 줄에 실어 둠 (2026-12-07)
  const artRow = a => { a=a||{}; return `<div class="pr-art" data-m="${esc(a.m||'')}" data-src="${esc(a.src||'직접')}"><input class="pr-a-t" value="${esc(a.t||'')}" placeholder="기사 제목" aria-label="기사 제목" data-ime="ko" autocomplete="off"><input class="pr-a-u" type="url" value="${esc(a.u||'')}" placeholder="https://" aria-label="기사 주소" autocomplete="off" spellcheck="false"><input type="date" class="pr-a-d" value="${esc(a.d||'')}" data-ph="날짜" aria-label="기사 날짜">${a.u ? SY.openIcon('target="_blank" rel="noopener noreferrer"', {href:a.u, label:'기사 열기', sm:1}) : '<span></span>'}<button type="button" class="btn sm" data-artdel>빼기</button></div>`; };
  const artsVal = p => { const box=document.querySelector(`[data-artbox="${p}"]`), out=[], seen=new Set(); if(!box) return '';
    box.querySelectorAll('.pr-art').forEach(el=>{ const u=el.querySelector('.pr-a-u').value.trim(); if(!/^https?:\/\/\S+$/.test(u) || seen.has(u)) return; seen.add(u);
      out.push({u, t:el.querySelector('.pr-a-t').value.trim(), m:el.dataset.m||'', d:el.querySelector('.pr-a-d').value||'', src:el.dataset.src||'직접'}); });
    return out.length ? JSON.stringify(out) : ''; };
  const artsBad = p => [...document.querySelectorAll(`[data-artbox="${p}"] .pr-art`)].some(el=>{ const u=el.querySelector('.pr-a-u').value.trim(), t=el.querySelector('.pr-a-t').value.trim(); return (u || t) && !/^https?:\/\/\S+$/.test(u); });
  document.addEventListener('click', e=>{ const add=e.target.closest && e.target.closest('[data-artadd]');
    if(add){ const box=document.querySelector(`[data-artbox="${add.dataset.artadd}"]`); box.insertAdjacentHTML('beforeend', artRow()); SY.enhanceDates(box, {bad:toast}); box.lastElementChild.querySelector('.pr-a-t').focus(); return; }
    const del=e.target.closest && e.target.closest('[data-artdel]'); if(del){ const box=del.closest('.pr-arts'); del.closest('.pr-art').remove(); box.dispatchEvent(new Event('input', {bubbles:true})); } });
  const formVal = p => { const o={}; FIELDS.forEach(([k])=>{ const el=document.getElementById(p+'_'+k); o[k]=el ? el.value.trim() : ''; }); if(SY.telBlank(o.phone)) o.phone='';
    o.beat=[...document.querySelectorAll(`[data-beat="${p}"]:checked`)].map(x=>x.value).join(', '); o.arts=artsVal(p); const u=document.getElementById(p+'_upd'); if(u) o.upd=u.value||''; return o; };
  // 적는 동안 이미 있는 사람인지 알림 (막지는 않음 — 「추가」 · 「저장」 때 한 번 더 물음)
  function dupMsg(p, skipId){ const r=formVal(p), d=dupOf(r, dupIndex(rows), skipId), el=document.getElementById(p+'_err');
    if(el) el.textContent = d ? `이미 있는 기자와 ${d.why}이(가) 같습니다: ${who(d.o)}` : '';
    const b=document.querySelector(`[data-dupgo="${p}"]`); if(b) b.hidden = !(d && skipId==null && r.arts);   // 새로 추가하는 창에서 기사를 적었을 때만 — 그 기자의 사유원 기사로 넣기 (2026-12-10)
    return d; }
  // 이미 있는 기자에게 기사들을 보탬 (같은 주소는 한 번만) → 저장
  async function artsInto(o, list){ const A=artsOf(o); list.forEach(a=>{ if(!A.some(x=>x.u===a.u)) A.push(a); }); const arts=JSON.stringify(A);
    await save([{...o, arts, _arts:undefined, _artsRaw:undefined}], '기사 추가'); o.arts=arts; delete o._arts; delete o._artsRaw; }
  async function dupGo(){ const d=dupMsg('pa'); if(!d) return; if(artsBad('pa')){ toast('기사 주소는 http:// 또는 https:// 로 시작해야 합니다.'); return; }
    let list=[]; try{ list=JSON.parse(artsVal('pa')||'[]'); }catch(_){ list=[]; } if(!list.length) return;
    try{ await artsInto(d.o, list); render(); toast(`「${who(d.o)}」의 사유원 기사로 넣었습니다.`); $('#addOneBox').innerHTML=formHTML('pa', {}); aDirty(); $('#pa_media').focus(); }catch(_){} }

  // ---------- 입력 창 열고 닫기 (보통 창 .pmodal · × · Esc) ----------
  const EM=$('#editModal'), AM=$('#addModal');
  const openM = m => { m.hidden=false; setTimeout(()=>{ const s=m.querySelector('section'); if(s) s.scrollTop=0; }, 0); };
  const closeM = m => { m.hidden=true; if(m===EM) eRow=null; if(m===AM) imp=[]; };
  [EM, AM].forEach(m=>{ m.querySelector('.win-x').onclick=()=>closeM(m);
    m.addEventListener('keydown', e=>{ if(e.key==='Escape' && $('#askModal').hidden) closeM(m); }); });

  // ---------- 사유원 기사 목록 창 (표의 「기사 n」을 누르면 · 2026-12-07) ----------
  const RM=$('#artModal');
  function openArts(id){ const r=rows.find(x=>x.id===id); if(!r) return; const A=artsOf(r);
    $('#artTitle').textContent=`사유원 기사 ${A.length}건`; $('#artWho').textContent=who(r);
    $('#artList').innerHTML=A.map(a=>`<li><span class="pr-al-t"><b>${esc(a.t||a.u)}</b><small>${esc([a.m, a.d ? SY.dateDisp(a.d) : ''].filter(Boolean).join(' · '))}</small></span>${SY.openIcon('target="_blank" rel="noopener noreferrer"', {href:a.u, label:'기사 열기'})}</li>`).join('');
    $('#artEdit').onclick=()=>{ RM.hidden=true; openEdit(id); }; RM.hidden=false; setTimeout(()=>RM.querySelector('section').focus(), 0); }
  RM.querySelector('.win-x').onclick=()=>{ RM.hidden=true; };
  RM.addEventListener('keydown', e=>{ if(e.key==='Escape') RM.hidden=true; });

  // ---------- 수정 창 (줄을 누르면 · 2026-12-05) ----------
  let eRow=null, eOrig='';
  const eKey = () => JSON.stringify(formVal('pe'));
  const eDirty = () => $('#eSave').classList.toggle('dirty', !!eRow && eKey()!==eOrig);
  function openEdit(id){ const r=rows.find(x=>x.id===id); if(!r) return; eRow=r;
    $('#editForm').innerHTML=formHTML('pe', r); SY.enhanceDates($('#editForm'), {bad:toast}); eOrig=eKey(); eDirty(); dupMsg('pe', r.id); openM(EM);
    setTimeout(()=>{ const m=$('#pe_media'); if(m) m.focus(); }, 0); }
  EM.addEventListener('input', ()=>{ eDirty(); if(eRow) dupMsg('pe', eRow.id); });
  EM.addEventListener('change', e=>{ if(e.target.dataset.beat==='pe'){ const tg=$('#pe_btg'); if(tg){ delete tg.dataset.auto; tg.removeAttribute('title'); const any=!!document.querySelector('[data-beat="pe"]:checked'); tg.hidden=any; tg.textContent='AI 대기'; tg.classList.add('chk'); } } eDirty(); });   // 사람이 고르면 「자동」 표시 없음
  $('#eSave').onclick=eSave; $('#eDel').onclick=eDel;
  async function eSave(){ if(!eRow) return; const r=eRow, v=formVal('pe');
    if(artsBad('pe')){ toast('기사 주소는 http:// 또는 https:// 로 시작해야 합니다.'); return; }
    if(eKey()===eOrig){ closeM(EM); return; }
    if(!v.name && !v.email && !v.media){ toast('매체 · 이름 · 이메일 중 하나는 적어 주세요.'); return; }
    if(INFO.some(k=>(v[k]||'')!==(r[k]||'')) && (v.upd||'')===(r.upd||'')) v.upd=today();   // 기자 정보를 고쳤고 수정일은 손대지 않았으면 오늘로 (2026-12-15)
    const go = async () => { const nr={...r, ...v, beatsrc:r.beatsrc||''}; try{ await save([nr], `${v.name||v.media||''} 수정`); Object.assign(r, v); r.by=user.name||''; closeM(EM); render(); toast('고쳤습니다.'); }catch(_){} };
    const d=dupOf(v, dupIndex(rows), r.id);
    if(d) SY_ask(`이미 있는 기자 <b>${esc(who(d.o))}</b>와 ${d.why}이(가) 같습니다. 그래도 저장할까요?`, '그래도 저장', go); else go(); }
  function eDel(){ if(!eRow) return; const r=eRow;
    askDel([r.id], `「${esc(who(r))}」`, ()=>closeM(EM)); }

  // ---------- 삭제 (지운 표시 · 지워진 기록에 남음) ----------
  let askFn=null;
  function SY_ask(html, yes, fn){ $('#askMsg').innerHTML=html; $('#askYes').textContent=yes; askFn=fn; $('#askModal').hidden=false; setTimeout(()=>$('#askNo').focus(), 0); }
  $('#askNo').addEventListener('click', ()=>{ $('#askModal').hidden=true; askFn=null; });
  $('#askYes').addEventListener('click', ()=>{ $('#askModal').hidden=true; const f=askFn; askFn=null; if(f) f(); });
  document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !$('#askModal').hidden){ e.stopPropagation(); $('#askModal').hidden=true; askFn=null; } }, true);
  function askDel(ids, what, after){ SY_ask(`${what}을(를) 기자 리스트에서 삭제할까요? (팀이 함께 보는 명단에서 빠집니다)`, '삭제', async()=>{
    st('삭제 중…','wait'); try{ await SY.call({action:'pressDel', ids}); rows=rows.filter(r=>!ids.includes(r.id)); ids.forEach(id=>checked.delete(id)); if(after) after(); render(); st('삭제됨','ok'); toast(`${ids.length}명을 삭제했습니다.`); }
    catch(e){ st('삭제 못 함','bad'); toast('삭제하지 못했습니다: '+(e.code||e.message)); } }); }
  $('#delSel').onclick=()=>{ if(checked.size) askDel([...checked], `체크한 <b>${checked.size}명</b>`); };

  // ---------- 메일 주소 복사 (「주소, 주소, …」) ----------
  function mailList(){ const src=checked.size ? rows.filter(r=>checked.has(r.id)) : filtered(), seen=new Set(), out=[];
    src.forEach(r=>emailOf(r).forEach(e=>{ if(!seen.has(e)){ seen.add(e); out.push(e); } })); return {out, from:checked.size?'체크한':'보이는', n:src.length}; }
  $('#copyMail').onclick=async()=>{ const {out, from, n}=mailList(); if(!out.length){ toast('복사할 이메일이 없습니다.'); return; }
    if(await SY.copy(out.join(', '))) toast(`${from} ${n}명 중 이메일 ${out.length}개를 복사했습니다.`, 4000); };
  // 엑셀로 내려받기 (지금 보이는 기자)
  $('#xlOut').onclick=()=>{ const F=filtered(); if(!F.length){ toast('내려받을 기자가 없습니다.'); return; }
    const aoa=[COLS.map(c=>c[1]), ...F.map(r=>COLS.map(([k])=>k==='arts' ? artsOf(r).map(a=>a.u).join('\n') : k==='beat' ? effBeats(r).join(', ') : r[k]||''))], wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(aoa), '기자 리스트');
    const b=$('#beat').value; XLSX.writeFile(wb, `홍보 기자 리스트${b && b!=='-'?'_'+b.replace(/[\\/:*?"<>|·\s]+/g,''):''}_${new Date().toISOString().slice(0,10)}.xlsx`); };

  // ---------- ＋ 기자 추가 창 (직접 추가 · 엑셀로 추가 · 2026-12-05) ----------
  let imp=[], mode='one';
  function setMode(k){ mode=k; AM.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('on', b.dataset.mode===k));
    $('#addOneBox').hidden = k!=='one'; $('#addXlBox').hidden = k!=='xl'; AM.querySelector('section').classList.toggle('wide', k==='xl'); topLabel(); }
  function openAdd(){ $('#addOneBox').innerHTML=formHTML('pa', {}); imp=[]; paintImp(); setMode('one'); openM(AM); setTimeout(()=>{ const m=$('#pa_media'); if(m) m.focus(); }, 0); }
  $('#addBtn').onclick=openAdd;
  AM.addEventListener('click', e=>{ const m=e.target.closest('[data-mode]'); if(m){ setMode(m.dataset.mode); return; }
    if(e.target.closest('[data-dupgo]')){ dupGo(); return; }
    if(e.target.id==='addGo'){ mode==='xl' ? impGo() : addOne(); return; }
    const a=e.target.closest('[data-iall]'); if(a){ const s=imp[+a.dataset.iall], on=a.dataset.on==='1'; s.rows.forEach(r=>{ if(!r.bad) r.on = on ? !r.dup && !r.twin : false; }); paintImp(); } });
  // 기자 추가 창: 매체를 적으면 매체 구분 · 기사 구분을 같은 매체 기자들에게서 채움 (2026-12-10 · 새 사유원 기사 창의 새 기자 칸과 같은 규칙)
  const paBeats = () => [...document.querySelectorAll('[data-beat="pa"]')];
  function paTags(){ const c=$('#pa_cat'), tg=$('#pa_btg'); if(!c || !tg) return; $('#pa_ctg').hidden=!c.dataset.auto;
    const any=paBeats().some(x=>x.checked), au=any && !!tg.dataset.auto; tg.hidden=any && !au; tg.textContent=au?'자동':'AI 대기'; tg.classList.toggle('chk', !au); }
  function paAuto(){ const c=$('#pa_cat'), tg=$('#pa_btg'), md=$('#pa_media').value;
    if(!c.value || c.dataset.auto){ const v=catOf(md); c.value=v; if(v) c.dataset.auto='1'; else delete c.dataset.auto; }
    if(!paBeats().some(x=>x.checked) || tg.dataset.auto){ const g=SY_PRESS.guess(rows, {media:md, pos:$('#pa_pos').value, email:$('#pa_email').value, phone:$('#pa_phone').value}), v=g ? g.b : ''; paBeats().forEach(x=>{ x.checked = !!v && x.value===v; }); if(v){ tg.dataset.auto='1'; tg.title='자동 · '+g.why; } else { delete tg.dataset.auto; tg.removeAttribute('title'); } } }
  AM.addEventListener('input', e=>{ const t=e.target; if(t.closest('#addOneBox')){ if(t.id==='pa_cat') delete t.dataset.auto; if(['pa_media','pa_pos','pa_email','pa_phone'].includes(t.id)) paAuto(); paTags(); aDirty(); dupMsg('pa'); } });   // 직위 · 이메일 · 휴대폰도 근거 (2026-12-15)
  AM.addEventListener('change', e=>{ const t=e.target; if(t.closest('#addOneBox')){ if(t.dataset.beat==='pa'){ delete $('#pa_btg').dataset.auto; $('#pa_btg').removeAttribute('title'); paTags(); } aDirty(); } else onImpChange(e); });
  const aDirty = () => { const v=formVal('pa'); $('#addGo').classList.toggle('dirty', mode==='one' ? Object.values(v).some(Boolean) : impPick().length>0); };
  function topLabel(){ const b=$('#addGo'), n=impPick().length; b.textContent = mode==='xl' ? (n ? `넣기 (${n}명)` : '넣기') : '추가'; aDirty(); }
  async function addOne(){ const v=formVal('pa');
    if(artsBad('pa')){ toast('기사 주소는 http:// 또는 https:// 로 시작해야 합니다.'); return; }
    if(!v.name && !v.email && !v.media){ toast('매체 · 이름 · 이메일 중 하나는 적어 주세요.'); $('#pa_media').focus(); return; }
    const go = async () => { const minOrd=rows.reduce((m,r)=>Math.min(m, +r.ord||0), 0), r={...v, list:'직접 추가', ord:minOrd-1, upd:today()};
      try{ const ids=await save([r], '기자 추가'); r.id=ids[0]; r.by=user.name||''; rows.unshift(r); render(); toast(`「${who(r)}」을(를) 추가했습니다.`);
        $('#addOneBox').innerHTML=formHTML('pa', {}); aDirty(); $('#pa_media').focus(); }catch(_){} };
    const d=dupOf(v, dupIndex(rows));
    if(d) SY_ask(`이미 있는 기자 <b>${esc(who(d.o))}</b>와 ${d.why}이(가) 같습니다. 그래도 추가할까요?`, '그래도 추가', go); else go(); }

  // ---------- 엑셀 읽기: 시트마다 머리줄을 찾아 열을 맞춤 (사람이 열마다 고칠 수 있음) ----------
  const S = v => String(v??'').replace(/\s/g,'');
  const GUESS = [['email', /^(이메일|e-?mail|메일|email주소|메일주소)/i], ['name', /^(이름|기자명|성명|기자|담당자?명?)$/], ['media', /^(매체|언론사|매체명|언론사명|회사|회사명)/], ['cat', /^(구분|분류|분야|매체구분|종류)/],
    ['phone', /(휴대|핸드폰|폰|전화|연락처|mobile|hp)/i], ['pos', /(직위|직책|직급|소속|팀|부서|출입처|담당)/], ['memo', /(비고|메모|참고|특이)/]];
  const guessField = h => { const x=S(h); if(!x) return ''; const g=GUESS.find(([,re])=>re.test(x)); return g ? g[0] : 'memo'; };
  // 머리줄 = 앞 15줄 안에서 알려진 열 이름이 둘 넘게 있는 줄 (이메일 또는 이름 포함)
  const headIdx = A => A.slice(0, 15).findIndex(r=>{ const f=r.map(c=>S(c)).filter(Boolean).map(guessField).filter(k=>k && k!=='memo'); return f.length>=2 && (f.includes('email') || f.includes('name')); });
  // 머리줄이 없으면 내용으로 짐작: 이메일이 든 열 = 이메일 · 전화 모양 = 휴대폰 · 나머지는 넣지 않음(사람이 고름)
  function guessByBody(A){ const n=Math.max(0, ...A.map(r=>r.length)); return Array.from({length:n}, (_,j)=>{ const vs=A.map(r=>String(r[j]??'').trim()).filter(Boolean); if(!vs.length) return '';
    if(vs.filter(v=>/@/.test(v)).length>=vs.length/2) return 'email'; if(vs.filter(v=>/^[\d\s\-+().]{9,}$/.test(v)).length>=vs.length/2) return 'phone'; return ''; }); }
  function readSheet(A, map, H){ const out=[]; let cat='', media='';   // H = 열 이름 (메모에 「열 이름: 값」으로)
    A.forEach((r,i)=>{ const o={cat:'', media:'', name:'', pos:'', phone:'', email:'', memo:'', _i:i}, memo=[];   // _i = 시트의 몇째 줄 (미리 보기에 엑셀 원래 칸을 그대로 보이려고)
      map.forEach((k, j)=>{ if(!k) return; const v=String(r[j]??'').replace(/\r?\n/g,' ').replace(/\s+/g,' ').trim(); if(!v) return;
        if(k==='memo'){ const h=H && String(H[j]||'').trim(); memo.push(h && !/^\d+열?$/.test(h) ? `${h}: ${v}` : v); return; } if(k==='email'){ const em=(v.match(EMAIL_RE)||[]); o.email=[o.email, ...em].filter(Boolean).join(', '); if(!em.length) memo.push(v); return; }
        o[k] = o[k] ? o[k]+' '+v : v; });
      if(o.cat) cat=o.cat; else o.cat=cat;          // 칸 합치기(병합)로 비어 있는 구분 · 매체는 윗줄 것
      if(o.media) media=o.media; else if(o.name || o.email) o.media=media;
      o.memo=memo.join(' · ');
      if(!o.name && !o.email) return;
      if(/^(이름|기자명|성명)$/.test(S(o.name))) return;   // 머리줄이 또 나오면 건너뜀
      out.push(o); });
    return out; }
  async function readFile(file){ const wb=XLSX.read(await file.arrayBuffer(), {type:'array'}), base=file.name.replace(/\.[^.]+$/,''), srcs=[];
    wb.SheetNames.forEach(n=>{ const A=XLSX.utils.sheet_to_json(wb.Sheets[n], {header:1, defval:'', raw:false}).filter(r=>r.some(c=>String(c).trim()));
      const name=wb.SheetNames.length>1 ? `${base} · ${n}` : base;
      if(!A.length) return;
      if(A.slice(0, 8).some(r=>r.some(c=>/^(ID|PW|비밀번호|패스워드)$/i.test(S(c))))){ srcs.push({name, skip:'아이디 · 비밀번호가 있는 시트라 넣지 않음'}); return; }   // 웹하드 등
      const hi=headIdx(A), head=hi>=0 ? A[hi].map(c=>String(c).replace(/\s+/g,' ').trim()) : null, body=hi>=0 ? A.slice(hi+1) : A;
      const width=Math.max(head?head.length:0, ...body.map(r=>r.length));
      const keep=Array.from({length:width}, (_,j)=>j).filter(j=>(head && String(head[j]||'').trim()) || body.some(r=>String(r[j]??'').trim()));   // 머리 · 내용이 모두 빈 열은 뺌
      const B=body.map(r=>keep.map(j=>r[j]??'')), H=head ? keep.map(j=>head[j]||'') : keep.map(j=>`${j+1}열`);
      const map = head ? H.map(guessField) : guessByBody(B);
      const seen=new Set(); map.forEach((k,j)=>{ if(k && k!=='memo'){ if(seen.has(k)) map[j]='memo'; seen.add(k); } });   // 같은 칸이 두 열에 붙으면 앞 열만 (뒤는 메모로)
      const mi=map.indexOf('media'); if(head && mi>=0 && !map.includes('pos') && !H[mi+1] && map[mi+1]==='') map[mi+1]='pos';   // 매체 바로 뒤 이름 없는 열 = 직위 (월간지 명단 모양)
      const ref=/참고|과거|history/i.test(n);   // 참고용 · 지난 기록 시트는 처음에 빼 둠
      srcs.push({name, head:H, body:B, map, on:!ref, note:ref?'참고용 시트라 처음에는 빼 둠':''}); });
    return srcs; }
  const impPick = () => imp.filter(s=>!s.skip && s.on).flatMap(s=>(s.rows||[]).filter(r=>r.on).map(r=>({r, s})));
  function paintImp(){ const B=$('#xlBody'); if(!B) return;
    if(!imp.length){ B.innerHTML=''; $('#xlSum').textContent=''; topLabel(); return; }
    const opts = k => `<option value="">넣지 않음</option>` + FIELDS.map(([f,l])=>`<option value="${f}"${f===k?' selected':''}>${l}</option>`).join('');
    B.innerHTML = imp.map((s,i)=>{ if(s.skip) return `<div class="pr-src off"><div class="pr-srch"><b>${esc(s.name)}</b><span class="pr-why">${esc(s.skip)}</span></div></div>`;
      const R=s.rows||[], nNew=R.filter(r=>!r.dup && !r.twin).length, nDup=R.length-nNew, nOn=s.on ? R.filter(r=>r.on).length : 0, used=s.map.map((k,j)=>[k,j]).filter(([k])=>k);
      return `<div class="pr-src${s.on?'':' off'}">`
        + `<div class="pr-srch"><label class="pr-srcon"><input type="checkbox" data-ion="${i}"${s.on?' checked':''}> <b>${esc(s.name)}</b></label>`
        + `${s.note?`<span class="pr-why">${esc(s.note)}</span>`:''}<span class="pr-cnt">${R.length}명 · 새로 <b>${nNew}</b> · 겹침 <b>${nDup}</b> · 넣을 것 <b>${nOn}</b></span>`
        + `<button type="button" class="btn sm" data-iall="${i}" data-on="1">겹치지 않는 것만</button><button type="button" class="btn sm" data-iall="${i}" data-on="0">모두 빼기</button></div>`
        + `<div class="tw pr-itw"><table class="pr-it"><thead><tr><th class="ck"></th><th>확인</th>${s.head.map((h,j)=>`<th><select class="sy-sel" data-imap="${i}:${j}" title="${esc(h)}">${opts(s.map[j])}</select><div class="pr-hname">${esc(h)}</div></th>`).join('')}</tr></thead><tbody>`
        + R.map((r,k)=>`<tr class="${r.on?'':'skip'}"><td class="ck"><input type="checkbox" data-irow="${i}:${k}"${r.on?' checked':''}></td><td class="pr-st">${r.dup ? `<span class="pr-tag dup">겹침 · ${esc(r.dup.why)} · ${esc(who(r.dup.o))}</span>` : r.twin ? `<span class="pr-tag dup">파일 안에서 겹침</span>` : `<span class="pr-tag new">새로</span>`}</td>`
            + s.head.map((_,j)=>`<td>${esc(String(s.body[r._i]?.[j]??''))}</td>`).join('') + `</tr>`).join('')
        + `</tbody></table></div>${used.length ? '' : `<p class="err">들어갈 칸을 열마다 골라 주세요.</p>`}</div>`; }).join('');
    const P=impPick(); $('#xlSum').textContent = `넣을 기자 ${P.length}명`; topLabel(); }
  function onImpChange(e){ const t=e.target;
    if(t.id==='xlFile'){ const fs=[...t.files]; t.value=''; if(!fs.length) return; $('#xlErr').textContent='';
      (async()=>{ for(const f of fs){ try{ imp.push(...await readFile(f)); }catch(err){ imp.push({name:f.name, skip:'읽지 못함: '+(err.message||err)}); } } reJudge(); })(); return; }
    if(t.matches('[data-ion]')){ imp[+t.dataset.ion].on=t.checked; reJudge(); return; }
    if(t.matches('[data-imap]')){ const [i,j]=t.dataset.imap.split(':').map(Number); imp[i].map[j]=t.value; reJudge(); return; }
    if(t.matches('[data-irow]')){ const [i,k]=t.dataset.irow.split(':').map(Number), r=imp[i].rows[k]; r.on=t.checked; r.touched=true; t.closest('tr').classList.toggle('skip', !t.checked); const P=impPick(); $('#xlSum').textContent=`넣을 기자 ${P.length}명`; topLabel(); return; } }
  function reJudge(){ imp.forEach(s=>{ if(!s.skip) s.rowsRaw=readSheet(s.body, s.map, s.head); });
    const idx=dupIndex(rows), mine=new Map();
    imp.forEach(s=>{ if(s.skip) return; const old=s.rows||[];
      s.rows=s.rowsRaw.map(r=>{ const d=dupOf(r, idx), t=d ? null : dupOf(r, mine), p=old.find(x=>x._i===r._i);
        const o={...r, dup:d, twin:t ? t.o : null}; if(!d && !t && s.on) dupIndex([o]).forEach((v,k)=>{ if(!mine.has(k)) mine.set(k, o); });
        o.touched=!!(p && p.touched); o.on = o.touched ? p.on : !d && !t; return o; }); });
    paintImp(); }
  async function impGo(){ const P=impPick(); if(!P.length){ toast('넣을 기자를 체크해 주세요.'); return; }
    const b=$('#addGo'); b.disabled=true; let n=0;
    try{ let ord=rows.reduce((m,r)=>Math.max(m, +r.ord||0), 0)+1;
      const L=P.map(({r, s})=>({list:s.name, cat:r.cat, media:r.media, name:r.name, pos:r.pos, phone:r.phone, email:r.email, memo:r.memo, ord:ord++}));   // list = 어느 파일 · 시트에서 왔는지 (화면에는 안 보임)
      for(let i=0;i<L.length;i+=500){ const part=L.slice(i, i+500); b.textContent=`넣는 중… ${i}/${L.length}`; await save(part, '엑셀로 추가'); n+=part.length; }
      closeM(AM); await load(true); toast(`${n}명을 넣었습니다.`, 3500); }
    catch(e){ $('#xlErr').textContent=`넣다가 멈췄습니다 (${n}명 넣음): `+(e.code||e.message); await load(true); reJudge(); }
    finally{ b.disabled=false; topLabel(); } }

  // ---------- 새 사유원 기사 (2026-12-07 · 서버가 하루 한 번 인터넷에서 찾아 둔 후보 → 사람이 기사를 보고 「추가」 · 「아님」) ----------
  //  서버 pressNews(후보) · pressNewsScan(오늘 아직 안 찾았으면 지금 찾기) · pressNewsSet(추가함 · 아님 · 되돌림) — 기자에게 붙이는 저장은 수정 창과 같은 pressSave
  //  추가 = 그 기사를 기자의 사유원 기사 목록(arts)에: 리스트에 있는 기자면 그 기자를 추천(읽어 낸 이름이 같은 기자 · 매체가 비슷한 쪽이 위) · 없으면 「새 기자로 추가」(이름 · 매체를 사람이 확인)
  //  첫 화면 공통 업무 「새 사유원 기사 n건」이 이 창(press.html?news=1)으로 옴 (자동 알림 pressnew · js/portal.js commonExtra)
  const NM=$('#newsModal'); let news=null, newsBusy=false;
  const pend = () => ((news && news.items)||[]).filter(x=>!x.st);
  function newsBtn(){ const b=$('#newsBtn'), n=news ? pend().length : 0; b.hidden=!news; b.textContent = n ? `새 기사 ${n}` : '새 기사'; }
  async function loadNews(){ try{ let j=await SY.call({action:'pressNews'}); news=j; newsBtn(); if(!NM.hidden) paintNews();
      if(j.stale && !newsBusy){ newsBusy=true; if(!NM.hidden) paintNews(); try{ news=await SY.call({action:'pressNewsScan'}); }catch(_){ } newsBusy=false; newsBtn(); if(!NM.hidden) paintNews(); } }
    catch(e){ news=null; newsBtn(); } }   // 예전 서버(bad_action)면 단추를 보이지 않음
  // 그 후보에 맞는 기자: 찾는 말이 있으면 그것으로 · 없으면 읽어 낸 기자 이름(같은 이름 · 매체가 비슷한 쪽 먼저) · 이름을 못 읽었으면 매체가 비슷한 기자
  function repsFor(c, qv){ const q=String(qv||'').trim(), mk=r=>SY.fuzzy(r.media||'', c.m||'');
    if(q) return rows.map(r=>[SY.fuzzy([r.name, r.media].join(' '), q), r]).filter(x=>x[0]).sort((a,b)=>b[0]-a[0]).slice(0, 8).map(x=>x[1]);
    if(c.by){ const same=rows.filter(r=>nsK(r.name)===nsK(c.by)).sort((a,b)=>mk(b)-mk(a)); if(same.length) return same.slice(0, 8);
      return rows.map(r=>[SY.fuzzy(r.name||'', c.by), r]).filter(x=>x[0]).sort((a,b)=>b[0]-a[0] || mk(b[1])-mk(a[1])).slice(0, 6).map(x=>x[1]); }
    return c.m ? rows.map(r=>[mk(r), r]).filter(x=>x[0]===2).slice(0, 8).map(x=>x[1]) : []; }
  const hasRep = c => !!c.by && rows.some(r=>nsK(r.name)===nsK(c.by));
  const stWho = c => { const r=c.pid && rows.find(x=>x.id===c.pid); return c.st==='add' ? `추가함${r?' · '+who(r):''}` : '아님'; };
  function newsRow(c){ const meta=[c.m, c.d ? SY.dateDisp(c.d) : '', c.by ? c.by+' 기자' : ''].filter(Boolean).join(' · ');
    return `<li class="pn-i${c.st?' done':''}" data-nid="${esc(c.id)}"><div class="pn-h"><span class="pn-t"><b>${esc(c.t)}</b><small>${esc(meta)}${c.st ? ` <span class="pr-tag ${c.st==='add'?'new':'dup'}">${esc(stWho(c))}</span>` : c.by ? ` <span class="pr-tag ${hasRep(c)?'new':'dup'}">${hasRep(c)?'리스트에 있는 기자':'새 기자'}</span>` : ''}</small></span>`
      + SY.openIcon('target="_blank" rel="noopener noreferrer"', {href:c.u, label:'기사 열기', sm:1})
      + (c.st ? (c.st==='no' ? `<button type="button" class="btn sm" data-nundo>되돌리기</button>` : '') : `<button type="button" class="btn sm" data-nadd>추가</button><button type="button" class="btn sm" data-nno>아님</button>`) + `</div><div class="pn-pick" hidden></div></li>`; }
  function paintNews(){ if(!news) return; const P=pend(), D=(news.items||[]).filter(x=>x.st), all=$('#newsAll').checked;
    $('#newsSum').textContent = newsBusy ? '찾는 중…' : `${P.length}건${news.at ? ' · '+new Date(news.at).toLocaleString('ko-KR', {month:'numeric', day:'numeric', hour:'2-digit', minute:'2-digit'})+' 찾음' : ''}`;
    $('#newsErr').textContent = news.err && !newsBusy ? '기사를 찾지 못한 곳이 있습니다 — 잠시 뒤 「지금 찾기」' : '';
    $('#newsList').innerHTML = (P.length || (all && D.length)) ? P.map(newsRow).join('') + (all ? D.map(newsRow).join('') : '') : `<li class="empty">${newsBusy ? '기사를 찾는 중입니다.' : '새로 찾은 사유원 기사가 없습니다.'}</li>`;
    $('#newsScan').disabled=newsBusy; $('#newsScan').parentElement.style.display = news.naver ? '' : 'none'; }   // 「지금 찾기」 = 서버가 직접 찾을 수 있을 때만(네이버 열쇠) · 없으면 PC 가 하루 한 번 넘김(tools/news.ps1)
  function pickHTML(c, qv){ const R=repsFor(c, qv), pre = !qv && c.by ? (hasRep(c) ? R[0].id : '+') : '';
    return `<input type="search" class="pn-q" value="${esc(qv||'')}" placeholder="기자 이름 · 매체로 찾기" aria-label="기자 찾기" data-ime="ko" autocomplete="off">`
      + `<div class="pn-opts">${pickOpts(c, R, pre)}</div>`
      + `<div class="pn-new" ${pre==='+'?'':'hidden'}><label class="pr-f"><span>이름</span><input class="pn-nn" value="${esc(c.by||'')}" data-ime="ko" autocomplete="off"></label><label class="pr-f"><span>매체</span><input class="pn-nm" value="${esc(c.m||'')}" data-ime="ko" autocomplete="off"></label>`
        + `<label class="pr-f"><span>휴대폰</span><input class="pn-np" type="tel" data-tel inputmode="tel" autocomplete="off" placeholder="010-0000-0000"></label><label class="pr-f"><span>이메일</span><input class="pn-ne" type="email" autocomplete="off" spellcheck="false"></label>`
        + `<label class="pr-f"><span>매체 구분<span class="pr-bt pn-ct"${catOf(c.m)?'':' hidden'}>자동</span></span><input class="pn-nc" value="${esc(catOf(c.m))}" ${catOf(c.m)?'data-auto="1" ':''}data-ime="ko" autocomplete="off"></label><label class="pr-f"><span>직위 · 소속</span><input class="pn-ns" data-ime="ko" autocomplete="off"></label>`
        + (bo => `<div class="pr-f pr-f-beat"><span>기사 구분<span class="pr-bt pn-btg${bo?'':' chk'}">${bo?'자동':'AI 대기'}</span></span><div class="pr-beats"${bo?' data-auto="1"':''}>${BEATS.map(b=>`<label class="pr-bk"><input type="checkbox" class="pn-nb" value="${esc(b)}"${b===bo?' checked':''}><span>${esc(b)}</span></label>`).join('')}</div></div>`)(beatOf(c.m))
        + `<label class="pr-f pr-f-memo"><span>메모</span><textarea class="pn-nt" rows="2" data-ime="ko"></textarea></label></div>`
      + `<div class="dm-btns"><button type="button" class="btn sm" data-ncancel>취소</button><button type="button" class="btn sm primary" data-ngo>추가</button></div>`; }
  // 새 기자 칸의 매체 구분 = 리스트에서 같은 매체의 기자가 가진 값(가장 많은 것)으로 저절로 · 손으로 고치면 그대로 둠 (2026-12-10 · 사유원 기사 화면 js/pressart.js 와 같은 방식)
  // 기사 구분 자동 (2026-12-10 · 2026-12-15 근거를 늘려 js/presslib.js 한 곳으로): 짐작되면 「자동」 · 못 채우면 「AI 대기」 · 사람이 고르면 표시 없음
  const beatOf = media => SY_PRESS.beatOf(rows, media), catOf = media => SY_PRESS.catOf(rows, media);
  function beatAuto(box){ const bb=box.querySelector('.pr-beats'); if(box.querySelector('.pn-nb:checked') && !bb.dataset.auto) return; const q=c=>box.querySelector(c).value, g=SY_PRESS.guess(rows, {media:q('.pn-nm'), pos:q('.pn-ns'), email:q('.pn-ne'), phone:q('.pn-np')}), v=g ? g.b : ''; box.querySelectorAll('.pn-nb').forEach(x=>{ x.checked = !!v && x.value===v; }); if(v) bb.dataset.auto='1'; else delete bb.dataset.auto; }
  function tagPaint(box){ box.querySelector('.pn-ct').hidden=!box.querySelector('.pn-nc').dataset.auto; const any=!!box.querySelector('.pn-nb:checked'), au=any && !!box.querySelector('.pr-beats').dataset.auto, tg=box.querySelector('.pn-btg'); tg.hidden=any && !au; tg.textContent=au?'자동':'AI 대기'; tg.classList.toggle('chk', !au); }
  const pickOpts = (c, R, pre) => R.map(r=>`<label class="pn-o"><input type="radio" name="pn_${esc(c.id)}" value="${esc(r.id)}"${pre===r.id?' checked':''}><span><b>${esc(r.name||'(이름 없음)')}</b> ${esc(r.media||'')}${artsOf(r).length?` <small>기사 ${artsOf(r).length}</small>`:''}</span></label>`).join('')
    + `<label class="pn-o"><input type="radio" name="pn_${esc(c.id)}" value="+"${pre==='+'?' checked':''}><span>새 기자로 추가</span></label>`;
  const candOf = el => { const li=el.closest('.pn-i'); return li && (news.items||[]).find(x=>x.id===li.dataset.nid); };
  async function newsSet(c, st, pid){ try{ news=await SY.call({action:'pressNewsSet', id:c.id, st, pid:pid||''}); }catch(e){ toast('저장하지 못했습니다: '+(e.code||e.message)); } newsBtn(); paintNews(); }
  async function newsAdd(c, li, fid){ const pick=li.querySelector('.pn-pick'), v=fid || (pick.querySelector('input[type=radio]:checked')||{}).value; if(!v){ toast('기자를 골라 주세요.'); return; }
    const art={u:c.u, t:c.t, m:c.m, d:c.d||'', src:'자동'}, go=pick.querySelector('[data-ngo]'); go.disabled=true;
    try{ let r;
      if(v==='+'){ const name=pick.querySelector('.pn-nn').value.trim(), media=pick.querySelector('.pn-nm').value.trim(); if(!name && !media){ toast('이름이나 매체를 적어 주세요.'); go.disabled=false; return; }
        const minOrd=rows.reduce((m,x)=>Math.min(m, +x.ord||0), 0); const g=k=>pick.querySelector(k).value.trim(); r={list:'새 기사', upd:today(), cat:g('.pn-nc'), media, name, pos:g('.pn-ns'), phone:g('.pn-np'), email:g('.pn-ne'), memo:g('.pn-nt'), beat:[...pick.querySelectorAll('.pn-nb:checked')].map(x=>x.value).join(', '), arts:JSON.stringify([art]), ord:minOrd-1};
        const dd=dupOf(r, dupIndex(rows));   // 이미 있는 기자와 같으면 새로 만들지 않고 그 기자의 기사로 넣을지 물음 (2026-12-10)
        if(dd){ go.disabled=false; SY_ask(`이미 있는 기자 <b>${esc(who(dd.o))}</b>와 ${dd.why}이(가) 같습니다.`, '이 기자의 기사로 넣기', ()=>newsAdd(c, li, dd.o.id)); return; }
        const ids=await save([r], '기자 추가'); r.id=ids[0]; r.by=user.name||''; rows.unshift(r); }
      else { r=rows.find(x=>x.id===v); if(!r){ go.disabled=false; return; } const A=artsOf(r).filter(a=>a.u!==c.u).concat([art]), arts=JSON.stringify(A);
        await save([{...r, arts, _arts:undefined, _artsRaw:undefined}], '기사 추가'); r.arts=arts; }
      await newsSet(c, 'add', r.id); render(); }
    catch(_){ go.disabled=false; } }
  NM.addEventListener('click', e=>{ const t=e.target;
    if(t.id==='newsScan'){ (async()=>{ newsBusy=true; paintNews(); try{ const j=await SY.call({action:'pressNewsScan', force:1}); news=j; if(!j.scanned) toast('방금 찾았습니다 — 5분 뒤에 다시 찾을 수 있습니다.'); else toast(j.added ? `새 기사 ${j.added}건을 찾았습니다.` : '새로 찾은 기사가 없습니다.'); }catch(er){ toast('찾지 못했습니다: '+(er.code||er.message)); } newsBusy=false; newsBtn(); paintNews(); })(); return; }
    const c=candOf(t); if(!c) return; const li=t.closest('.pn-i'), pick=li.querySelector('.pn-pick');
    if(t.closest('[data-nadd]')){ NM.querySelectorAll('.pn-pick').forEach(p=>{ p.hidden=true; p.innerHTML=''; }); pick.innerHTML=pickHTML(c, ''); pick.hidden=false; return; }
    if(t.closest('[data-ncancel]')){ pick.hidden=true; pick.innerHTML=''; return; }
    if(t.closest('[data-nno]')){ newsSet(c, 'no'); return; }
    if(t.closest('[data-nundo]')){ newsSet(c, ''); return; }
    if(t.closest('[data-ngo]')){ newsAdd(c, li); } });
  NM.addEventListener('input', e=>{ const t=e.target;
    if(t.classList.contains('pn-nc')){ delete t.dataset.auto; tagPaint(t.closest('.pn-new')); return; }
    if(t.classList.contains('pn-nm')){ const cc=t.closest('.pn-new').querySelector('.pn-nc'); if(!cc.value || cc.dataset.auto){ const v=catOf(t.value); cc.value=v; if(v) cc.dataset.auto='1'; else delete cc.dataset.auto; } beatAuto(t.closest('.pn-new')); tagPaint(t.closest('.pn-new')); return; }
    if(t.matches('.pn-ns,.pn-ne,.pn-np')){ beatAuto(t.closest('.pn-new')); tagPaint(t.closest('.pn-new')); }   // 직위 · 이메일 · 휴대폰도 근거 (2026-12-15)
    if(!t.classList.contains('pn-q')) return; const c=candOf(t); if(!c) return; const pick=t.closest('.pn-pick');
    pick.querySelector('.pn-opts').innerHTML=pickOpts(c, repsFor(c, t.value), ''); pick.querySelector('.pn-new').hidden=true; });
  NM.addEventListener('change', e=>{ const t=e.target; if(t.id==='newsAll'){ paintNews(); return; }
    if(t.classList.contains('pn-nb')){ delete t.closest('.pr-beats').dataset.auto; tagPaint(t.closest('.pn-new')); return; }
    if(t.type==='radio'){ const pick=t.closest('.pn-pick'); if(pick){ pick.querySelector('.pn-new').hidden = t.value!=='+';
      const qv=pick.querySelector('.pn-q').value.trim(); if(t.value==='+' && qv) pick.querySelector('.pn-nn').value=qv; } } });   // 찾던 말을 이름 칸에 (2026-12-10)
  function openNews(){ paintNews(); NM.hidden=false; setTimeout(()=>NM.querySelector('section').focus(), 0); }
  $('#newsBtn').onclick=openNews;
  NM.querySelector('.win-x').onclick=()=>{ NM.hidden=true; };
  NM.addEventListener('keydown', e=>{ if(e.key==='Escape' && $('#askModal').hidden) NM.hidden=true; });

  // 수정일 채우기(한 번 쓰는 관리 기능 · js/pressupd.js)가 쓰는 길 (2026-12-15) — 그 파일을 지우면 이 줄도 지움
  window.SY_PRESS_PAGE = {rows:()=>rows, save:(list, what)=>save(list, what), reload:()=>load(true)};
  load().then(async()=>{ const op=new URLSearchParams(location.search).get('open'); if(op) openEdit(op);   // 「사유원 기사」 화면의 「기자 보기」(press.html?open=id) → 그 기자의 수정 창
    await loadNews(); if(news && /[?&]news=1/.test(location.search)) openNews(); });
  SY.live.onRev(()=>{ if(EM.hidden && AM.hidden && RM.hidden) load(true); if(NM.hidden) loadNews(); });   // 다른 컴퓨터에서 바뀌면 바로 (창이 열려 있으면 다음에)
})();
