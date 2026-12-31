// ===== 홍보 보조 › 홍보 기자 리스트 (press.html · 2026-11-24 · 2026-12-05 추가 · 수정 창 · 기사 구분) =====
// 기자 한 명 = 한 줄: 기사 구분 · 매체 구분 · 매체 · 이름 · 직위/소속 · 휴대폰 · 이메일 · 메모 (+ 화면에 보이지 않는 list = 어느 파일에서 왔는지 · 저장은 그대로)
// 저장: 서버 DB 의 press 표 (cloudflare/worker.js pressList · pressSave · pressDel) — 개인 연락처이므로 GitHub 에는 넣지 않음 · 로그인한 사람만
//  - 줄을 누르면 「기자 수정」 입력 창(보통 창 .pmodal · × · 「저장」 노란 점 · 「삭제」 = 지운 표시) (2026-12-05)
//  - ＋ 기자 추가 = 창 하나에 「직접 추가」 · 「엑셀로 추가」(파일 → 열 맞추기 · 줄마다 이미 있는 사람과 겹치는지 · 겹치지 않는 줄만 체크된 채 → 넣기)
//    겹침 = 이메일이 같음 · 휴대폰 숫자가 같음 · 매체 + 이름이 같음
//  - 기사 구분(beat · 「A, B」) = 그 기자가 쓴 기사의 분야 · 근거 기사 주소(beatsrc · 줄마다 하나) — 2026-12-05 기사를 찾아 읽고 정함 · 수정 창에서 고칠 수 있음
//  - 사유원 기사(arts) = 그 기자가 사유원에 대해 쓴 기사 목록 — 표에 「기사 n」(누르면 목록 창 · 새 창으로 열기) · 수정 · 추가 창에서 더하고 뺌 · 「사유원 기사 있는 기자만」(많은 기자부터) (2026-12-07 · 근거 기사 beatsrc 와는 다른 것)
//  - 리스트(어느 명단) 구분은 화면에서 없앰 (2026-12-05 운영팀) · 「독스 모양으로 복사」 · 「엑셀 · 독스 불러오기」도 없앰
//  - 메일 주소 복사: 창에서 기자 구분을 골라(여럿 = 합침 · 별표 기자만) 그 기자들의 이메일을 (2026-12-30) 「a@b.com, c@d.com, …」(겹치는 주소는 한 번)
//  - 2026-12-15: 「이메일 겹침만」 체크 칸 없앰 · 열 제목을 누르면 정렬(SY_SORT · 오름 → 내림 → 기본) · 수정일(upd) 열 · 기사 구분 「자동」 짐작은 js/presslib.js 한 곳(SY_PRESS)
//    「AI 대기」 줄(새 기사 · 직접 추가 · 기사 구분 빈 것)은 짐작이 되면 표에 그 구분 + 「자동」(저장하지 않음 · 거르기 · 내려받기는 짐작 그대로) · 수정 창을 열면 짐작이 체크된 채 → 저장하면 그때 저장
//    수정일 = 그 기자 정보를 마지막으로 고친 날(빈 값 = 미정) · 수정 창에서 고칠 수 있음 · 매체 · 이름 · 연락처 같은 칸을 고쳐 저장하면 오늘로 · 직접 추가 · 새 기자도 오늘 · 엑셀로 추가는 비워 둠
(function(){
  const $ = s => document.querySelector(s), esc = SY.esc;
  const user = SY.user() || {}; $('#me').innerHTML = user.name ? `<b>${esc(user.name)}</b>` : '';
  const toast = (m, ms=2600) => SY.toast(m, ms), st = SY.saveSt;   // 알림 · 저장 상태 = 공통 (js/common.js)
  const COLS = [['kind','구분'],['beat','기자 구분'],['name','이름 직위'],['phone','휴대폰'],['email','이메일'],['media','매체'],['cat','매체 구분'],['arts','사유원 기사'],['upd','수정일'],['memo','메모']];   // 수정일 열 다시 (2026-12-30 운영팀 「마지막 수정일자가 보이는 열 · 중요할 듯」 · 사유원 기사 → 수정일 → 메모)   // 2026-12-29 운영팀: 기자 구분 → 이름 → 직위 · 소속 → 휴대폰 → 이메일 → 매체 → 매체 구분 → 사유원 기사 → 메모 · 수정일 열 없앰(값은 그대로 저장)   // 수정일 → 메모 순서 (2026-12-15 운영팀)
  const FIELDS = COLS.filter(([k])=>k!=='beat' && k!=='arts' && k!=='upd');   // 칸에 적는 것 · 엑셀 열이 들어갈 수 있는 칸
  const INFO = ['cat','media','name','pos','phone','email'];   // 고쳐 저장하면 수정일이 오늘이 되는 칸 (2026-12-15)
  const BEATS = SY_PRESS.BEATS, beatsOf = SY_PRESS.beatsOf, catOf = media => SY_PRESS.catOf(rows, media);   // 기사 구분 목록 · 읽기 · 매체 구분 짐작 = js/presslib.js 한 곳 (2026-12-15 · catOf 는 2026-12-28 QA — 빠져 있어 기자 추가 창에서 매체를 적으면 오류가 나던 것)
  const today = () => SY.ymd(new Date());
  // 사유원 기사 목록(arts) = JSON 글자 [{u 주소, t 제목, m 매체, d 날짜, src 어떻게 들어왔는지}] — 예전 줄 · 예전 서버는 빈 값 · 새 기사가 위 (2026-12-07)
  const artsOf = r => { if(r._arts && r._artsRaw===r.arts) return r._arts; let a=[]; try{ a=JSON.parse(r.arts||'[]'); }catch(_){ a=[]; }
    a=(Array.isArray(a)?a:[]).filter(x=>x && /^https?:\/\//.test(String(x.u||''))).sort((x,y)=>String(y.d||'').localeCompare(String(x.d||''))); r._arts=a; r._artsRaw=r.arts; return a; };
  const cellText = (r, k) => k==='kind' ? SY_PRESS.kindOf(r) : k==='arts' ? artsOf(r).map(a=>a.t||'').join(' ') : k==='cat' ? effCat(r) : (r[k]||'');
  const EMAIL_RE = /[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}/g;
  const nsK = SY.key;
  const emailOf = r => (String(r.email||'').match(EMAIL_RE)||[]).map(e=>e.toLowerCase());
  //  이메일 칸 (2026-12-30 운영팀 「이메일 2개인 사람」): 주소가 여럿이면 늘 「주소, 주소」 로 보이고 저장 — 줄바꿈으로 나뉜 주소가 수정 창에서 붙어 버리던 것 · 붙여 쓴 주소(a@x.comb@y.com)는 저장 전에 막음 (엑셀 등록과 같은 검사)
  const emFix = s => { const E=String(s||'').split(/[\s,;\/]+/).filter(Boolean); return !E.length ? {v:'', bad:false} : E.every(e=>/^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(e)) ? {v:E.join(', '), bad:false} : {v:String(s).replace(/\s*[\r\n]+\s*/g, ', ').trim(), bad:true}; };
  let rows=[], loaded=false, limit=Infinity, sortS=null, G=new Map();   // sortS = 열 제목 정렬(SY_SORT) · G = AI 대기 줄의 기사 구분 짐작 {b, why} (그릴 때마다 다시)
  const isStar = r => String(r.star||'')==='1';   // 별표 = 자주 소통하는 기자 (2026-12-29 · 서버 pressStar · 칸 star)
  const STAR_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/></svg>';
  const starBtn = r => `<button type="button" class="ic-btn pr-star${isStar(r)?' on':''}" data-star="${esc(r.id)}" aria-pressed="${isStar(r)}" title="${isStar(r)?'별표 빼기':'별표 — 자주 소통하는 기자'}" aria-label="별표">${STAR_SVG}</button>`;
  const effBeats = r => { const b=beatsOf(r); if(b.length) return b; const g=G.get(r.id); return g ? (g.bs||[g.b]) : []; };   // 표 · 거르기 · 내려받기에 쓰는 기사 구분 (짐작 포함)
  function guessAll(){ G=new Map(); const I=SY_PRESS.index(rows); rows.forEach(r=>{ if(SY_PRESS.waiting(r)){ const g=SY_PRESS.guess(rows, r, I); if(g) G.set(r.id, g); } }); catIndex(); }
  // 매체 구분 「AI 대기」 (2026-12-31 · js/presslib.js catWait): 새 기자인데 매체 구분이 비면 — 같은 매체 기자가 있으면 그 매체 구분(가장 많은 것) + 「자동」(저장하지 않음 · 거르기 · 내려받기는 짐작 그대로) · 없으면 「AI 대기」
  let CG=new Map();   // 매체 열쇠(SY.key — 빈칸 · 대소문자 무시) → 가장 많은 매체 구분 (그릴 때마다 다시)
  function catIndex(){ const n=new Map(); rows.forEach(r=>{ const c=String(r.cat||'').trim(), k=SY.key(r.media); if(!c || !k) return; let m=n.get(k); if(!m){ m=new Map(); n.set(k, m); } m.set(c, (m.get(c)||0)+1); });
    CG=new Map([...n].map(([k, m])=>[k, [...m].sort((a,b)=>b[1]-a[1])[0][0]])); }
  const catGuess = r => SY_PRESS.catWait(r) ? (CG.get(SY.key(r.media))||'') : '';
  const effCat = r => String(r.cat||'').trim() || catGuess(r);   // 표 · 거르기 · 찾기 · 내려받기에 쓰는 매체 구분 (짐작 포함)
  const catAi = r => SY_PRESS.catWait(r) && !catGuess(r);   // 매체 구분 「AI 대기」 (짐작도 없음)
  const catTag = r => { const c=String(r.cat||'').trim(); if(c) return esc(c); const g=catGuess(r);
    return g ? `${esc(g)}<span class="pr-bt auto" title="자동 · 같은 매체 기자">자동</span>` : catAi(r) ? '<span class="pr-bt chk">AI 대기</span>' : ''; };

  // ---------- 받기 · 저장 ----------
  async function load(quiet){ if(!quiet) st('불러오는 중…','wait');
    if(!loaded) $('#body').innerHTML=SY.skel('table', 8, {cols:9, label:'명단을 불러오는 중'});   // 받는 동안 표 자리에 스켈레톤 (2026-11-27)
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
  function filtered(){ const q=nsK($('#q').value), kind=$('#kind').value, cat=$('#cat').value, beat=$('#beat').value, artOnly=$('#artOnly').checked, starOnly=$('#starOnly').checked;
    const F=rows.filter(r=>(!kind || SY_PRESS.kindOf(r)===kind) && (!cat || (cat==='-ai' ? catAi(r) : effCat(r)===cat)) && (!beat || (beat==='-' ? !effBeats(r).length : effBeats(r).includes(beat)))
      && (!q || nsK(COLS.map(([k])=>cellText(r, k)).join(' ')).includes(q)) && (!artOnly || artsOf(r).length) && (!starOnly || isStar(r)));
    const nm = (a,b)=>{ const x=String(a.name||'').trim(), y=String(b.name||'').trim(); return (!x)-(!y) || x.localeCompare(y, 'ko'); };   // 기본 순서 = 기자 이름 가나다 (이름 없는 줄은 맨 아래 · 2026-12-17 운영팀)
    const def = artOnly ? (a,b)=>artsOf(b).length-artsOf(a).length || nm(a,b) : nm;   // 「사유원 기사 있는 기자만」이면 기사가 많은 기자부터 · 같으면 이름순
    return F.slice().sort((a,b)=>(sortS ? SY_SORT.cmp(sortS, sortVal, {arts:'num', upd:'date', star:'num'})(a,b) : 0) || def(a,b)); }
  const sortVal = (r, k) => k==='star' ? (isStar(r) ? 1 : '') : k==='kind' ? SY_PRESS.kindOf(r) : k==='cat' ? effCat(r) : k==='beat' ? effBeats(r).join(', ') : k==='arts' ? (artsOf(r).length || '') : (r[k]||'');   // 열 제목 정렬 값 (2026-12-15)
  // 겹침 = 같은 이메일이 두 줄 넘게 (메일 주소 복사는 어차피 한 번만) · 표의 이메일 칸을 노랗게
  function dupCount(){ const m=new Map(); rows.forEach(r=>emailOf(r).forEach(e=>m.set(e,(m.get(e)||0)+1))); return m; }
  const isDup = (r, cnt) => emailOf(r).some(e=>cnt.get(e)>1);
  // 새 기자인데 기사 구분이 비었으면 「AI 대기」 (2026-12-10) — Claude Code 에 「새 기자 정보 채워 줘」라고 하면 검색해서 채우는 대상
  //  2026-12-15: 짐작이 되면(js/presslib.js) 그 구분 + 「자동」 (말풍선 = 근거) · 짐작이 안 되면 그대로 「AI 대기」
  const kindTag = r => { const k=SY_PRESS.kindOf(r); return `<span class="pr-kd${k==='팀메일'?' team':''}">${esc(k)}</span>`; };   // 구분 열 (2026-12-31)
  const beatTags = r => { const g=!beatsOf(r).length && G.get(r.id); if(g) return `<span class="pr-bt" title="자동 · ${esc(g.why)}">${esc(g.b)}</span><span class="pr-bt auto">자동</span>`;
    return beatsOf(r).map(b=>`<span class="pr-bt${b==='확인 필요'?' chk':''}">${esc(b)}</span>`).join('') || (SY_PRESS.waiting(r) ? '<span class="pr-bt chk">AI 대기</span>' : ''); };
  // 「사유원 기사」 열 = 숫자 단추 (2026-12-17 운영팀 「갯수가 뜨게 · 사유원 기사 화면으로 넘어가지 말고 팝업으로」) — 수는 사유원 기사 화면과 같은 셈(삭제한 기사는 빼고 · js/presslib.js merge)
  const artBtn = r => { const n=artN(r); return n ? `<button type="button" class="btn sm pr-acnt" data-arts="${esc(r.id)}" title="사유원 기사 ${n}건 보기">${n}</button>` : ''; };
  let news=null, AL=null;   // news = 찾아 둔 기사 · 판단(pressNews all) · AL = 기자 id → 그 기자의 사유원 기사(merge) — 그릴 때마다 다시
  const artMap = () => { const m=new Map(); SY_PRESS.merge(rows, news && news.items, news && news.imps).forEach(a=>a.who.forEach(w=>{ if(!m.has(w.id)) m.set(w.id, []); m.get(w.id).push(a); })); return m; };
  const artN = r => { if(!AL) AL=artMap(); return (AL.get(r.id)||[]).length; };   // 2026-12-15 창 대신 사유원 기사 화면(그 기자만)
  function render(){ AL=null;
    if(!loaded) return;
    guessAll(); const cats=[...new Set(rows.map(effCat).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ko')), cs=$('#cat'), cv=cs.value, cai=rows.filter(catAi).length;
    cs.innerHTML = `<option value="">매체 구분 전체</option>` + cats.map(c=>`<option value="${esc(c)}"${c===cv?' selected':''}>${esc(c)}</option>`).join('') + (cai ? `<option value="-ai"${cv==='-ai'?' selected':''}>AI 대기 (${cai})</option>` : ''); const bc=new Map(); let none=0; rows.forEach(r=>{ const b=effBeats(r); if(!b.length) none++; b.forEach(x=>bc.set(x,(bc.get(x)||0)+1)); });
    { const ks=$('#kind'), kv=ks.value, kn=k=>rows.filter(r=>SY_PRESS.kindOf(r)===k).length;   // 구분 거르기 (2026-12-31 · 기자 구분 앞)
      ks.innerHTML = `<option value="">구분 전체</option>` + ['기자','팀메일'].map(k=>`<option value="${k}"${k===kv?' selected':''}>${k} (${kn(k)})</option>`).join(''); }
    const bs=$('#beat'), bv=bs.value, bl=[...BEATS, ...[...bc.keys()].filter(b=>!BEATS.includes(b))].filter(b=>bc.get(b));
    bs.innerHTML = `<option value="">기자 구분 전체</option>` + bl.map(b=>`<option value="${esc(b)}"${b===bv?' selected':''}>${esc(b)} (${bc.get(b)})</option>`).join('') + (none?`<option value="-"${bv==='-'?' selected':''}>구분 없음 (${none})</option>`:'');
    const F=filtered(), cnt=dupCount(), show=F.slice(0, limit);
    $('#sum').textContent = `${rows.length}명${F.length!==rows.length?` · 보이는 ${F.length}명`:''}`;
    const hd=$('#head'); if(!hd.firstChild){ hd.innerHTML = `<tr><th class="c-star"><button type="button" class="sy-sortbtn" data-sy-sort="star" aria-label="별표" title="별표 기자 먼저">${STAR_SVG}</button></th>${COLS.map(([k,l])=>`<th class="c-${k}"><button type="button" class="sy-sortbtn" data-sy-sort="${k}">${l}</button></th>`).join('')}</tr>`;
      SY_SORT.bind(hd, ()=>sortS, s=>{ sortS=s; render(); }, {arts:'num', upd:'date', star:'num'}); }   // 열 제목 = 한 번만 그림 · 누르면 그 열로 정렬 (2026-12-15)
    $('#body').innerHTML = show.length ? show.map(r=>{ const dup=isDup(r, cnt);
      return `<tr class="pr-r" data-id="${esc(r.id)}"><td class="c-star">${starBtn(r)}</td>`
        + COLS.map(([k])=>`<td class="c-${k}${k==='email'&&dup?' dup':''}"${k==='memo'&&r.memo ? ` title="${esc(r.memo)}"` : ''}>${k==='kind' ? kindTag(r) : k==='beat' ? beatTags(r) : k==='cat' ? catTag(r) : k==='arts' ? artBtn(r) : k==='upd' ? esc(/^\d{4}-\d{2}-\d{2}$/.test(String(r.upd||'')) ? r.upd : '') : k==='memo' ? esc(memoCell(r.memo)) : esc(r[k]||'')}</td>`).join('') + `</tr>`; }).join('')
      : `<tr><td colspan="${COLS.length+1}" class="empty">${rows.length ? '찾은 기자가 없습니다.' : '아직 명단이 없습니다.'}</td></tr>`;
    $('#more').innerHTML = '';   // 「모두 보기」 없앰 — 늘 모두 (2026-12-15)
  }
  // 체크 · 거르기 · 찾기
  document.addEventListener('change', e=>{
    if(e.target.id==='kind' || e.target.id==='cat' || e.target.id==='beat' || e.target.id==='artOnly' || e.target.id==='starOnly'){ render(); } });
  // 별표 켜기 · 끄기 — 누르면 바로 저장(pressStar) · 못 하면 되돌림 (2026-12-29)
  document.addEventListener('click', async e=>{ const b=e.target.closest && e.target.closest('[data-star]'); if(!b) return; e.stopPropagation();
    const r=rows.find(x=>x.id===b.dataset.star); if(!r || b.disabled) return; const was=r.star||'', on=!isStar(r); r.star=on?'1':''; b.disabled=true; render(); st('저장 중…','wait');
    try{ await SY.call({action:'pressStar', id:r.id, on}); st(`저장됨 ${new Date().toTimeString().slice(0,5)} · 별표${on?'':' 뺌'}`,'ok'); }
    catch(e2){ r.star=was; render(); st('저장 못 함','bad'); toast(e2.code==='bad_key' ? SY.authFail() : e2.code==='bad_action' ? '서버(Cloudflare)를 새 코드로 올려야 별표가 저장됩니다.' : '별표를 저장하지 못했습니다: '+(e2.code||e2.message), 4000); } }, true);
  $('#q').addEventListener('input', ()=>{ render(); });
  document.addEventListener('click', e=>{
    const tr=e.target.closest('#body tr.pr-r'); if(tr && !e.target.closest('input,button,a,label')) openEdit(tr.dataset.id); });   // 줄을 누르면 수정 창 (2026-12-05)

  // ---------- 칸 (직접 추가 · 수정 창이 같이 씀) ----------
  // 메모 기록 (2026-12-31 · SY_MEMO · js/common/28-memo-log.js): 수정 창은 「저장」 · Enter · 고치기 · 지우기 때 그 기자의 메모만 바로 저장 · 기자 추가 창은 「추가」 때 함께
  const MEMO = {};
  async function memoSave(text){ const r=eRow; if(!r) throw new Error('no_row');
    await save([{...r, memo:text, _arts:undefined, _artsRaw:undefined}], '메모'); r.memo=text; r.upd=today(); r.by=user.name||'';
    try{ const o=JSON.parse(eOrig); o.memo=text; eOrig=JSON.stringify(o); }catch(_){} render(); }
  const memoMount = box => box.querySelectorAll('[data-memo]').forEach(el=>{ const p=el.dataset.memo, inp=document.getElementById(p+'_memo'); if(!inp) return;
    MEMO[p]=SY_MEMO.mount(el, {value:inp.value, me:user.name||'', asc:true, input:inp, save: p==='pe' ? memoSave : null}); });
  const memoCell = v => { const L=SY_MEMO.parse(v); return [...L.filter(n=>n.t).reverse(), ...L.filter(n=>!n.t)].map(n=>n.text.replace(/\s*\n+\s*/g, ' / ')).join(' / '); };   // 목록 표 = 모든 메모를 「 / 」 로 이어 한 줄 (기록은 최근 것부터 · 예전 메모는 적힌 순서로 끝에 · 2026-12-31)
  const MAIL_HELP = () => '<p>주소가 2개 이상이면 쉼표와 띄어쓰기로 나눠 적습니다.</p><p>예) abc@naver.com, abc@gmail.com</p><p>붙여 쓰면 「메일 주소 복사」 때 주소가 깨집니다.</p>';
  const mailHelp = box => { if(box){ box.querySelectorAll('[data-mailhelp]').forEach(b=>SY.help(b, MAIL_HELP)); memoMount(box); } };   // 메모 기록도 여기서 (formHTML 을 넣은 뒤 늘 부름)   // formHTML 을 넣은 뒤 이메일 칸 「?」 에 설명을 검 (SY.help)
  function formHTML(p, r){ r=r||{}; const g=p==='pe' && SY_PRESS.waiting(r) ? G.get(r.id) : null, mine=g ? (g.bs||[g.b]) : beatsOf(r), extra=mine.filter(b=>!BEATS.includes(b));
    const isNew = p==='pa', tagOn = isNew || (p==='pe' && SY_PRESS.waiting(r));
    const cw = isNew || (p==='pe' && SY_PRESS.catWait(r)), cg = p==='pe' && cw ? catGuess(r) : '';   // 매체 구분 「자동」 · 「AI 대기」 (기자 추가 창 · 매체 구분 AI 대기 줄의 수정 창 · 2026-12-31)   // 기자 추가 창 · AI 대기 줄의 수정 창에 「자동」 · 「AI 대기」 (2026-12-10 · 2026-12-15 수정 창도)
    const f=(k, lab, attrs)=>`<label class="pr-f pr-f-${k}"><span>${lab}</span><input id="${p}_${k}" value="${esc(k==='email' ? emFix(r.email).v : (r[k]||''))}" ${attrs||'data-ime="ko" autocomplete="off"'}></label>`;
    const src=String(r.beatsrc||'').split('\n').map(s=>s.trim()).filter(s=>/^https?:\/\//.test(s)), arts=artsOf(r);
    const kd = p==='pa' ? '기자' : SY_PRESS.kindOf(r);   // 구분 (2026-12-31 · 기자 추가 = 기자부터)
    return `<div class="pr-form2"><div class="pr-form">`
      + `<div class="pr-f pr-f-kind"><span>구분</span><input type="hidden" id="${p}_kind" value="${kd}"><div class="sy-seg" role="group" aria-label="구분">${['기자','팀메일'].map(k=>`<button type="button" data-kind="${p}" value="${k}" aria-pressed="${k===kd}">${k}</button>`).join('')}</div></div>`
      + f('name', '이름 / 직위')
      + `<div class="pr-f pr-f-beat"><span>기자 구분${tagOn ? `<span class="pr-bt${g?'':' chk'}" id="${p}_btg"${g?` data-auto="1" title="자동 · ${esc(g.why)}"`:''}>${g?'자동':'AI 대기'}</span>` : ''}</span>`
      + `<div class="pr-bdd"><button type="button" class="sy-sel pr-bbtn" data-bdd="${p}" aria-haspopup="true" aria-expanded="false">${bddLabel(mine)}</button>`
      + `<div class="pr-bpop" data-bpop="${p}" hidden><div class="pr-beats">${[...BEATS, ...extra].map(b=>`<label class="pr-bk"><input type="checkbox" data-beat="${p}" value="${esc(b)}"${mine.includes(b)?' checked':''}><span>${esc(b)}</span></label>`).join('')}</div></div></div></div>`
      + f('phone', '휴대폰', `type="tel" data-tel inputmode="tel" autocomplete="off" placeholder="010-0000-0000"`) + `<div class="pr-f pr-f-email"><span class="sy-ttl">이메일<button type="button" class="sy-help" data-mailhelp aria-label="이메일 적는 법">?</button></span><input id="${p}_email" value="${esc(emFix(r.email).v)}" type="email" autocomplete="off" spellcheck="false" aria-label="이메일"></div>`   // 여러 주소는 「주소, 주소」 — 칸 이름 옆 「?」 말풍선 (2026-12-30 운영팀 · 메일 주소 복사가 붙여 쓴 주소를 못 나눔 · 헌법 열하나)
      + `<label class="pr-f pr-f-cat"><span>매체 구분${cw ? `<span class="pr-bt${cg?'':' chk'}" id="${p}_ctg">${cg?'자동':'AI 대기'}</span>` : ''}</span>${catSel(p, r.cat || cg, !!cg)}</label>`
      + `<div class="pr-f pr-f-media"><span>매체</span><div class="pr-mwrap"><input id="${p}_media" value="${esc(r.media||'')}" data-ime="ko" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-label="매체"><div class="pr-msug" data-msug="${p}" role="listbox" hidden></div></div></div>`   // 비슷한 매체 이름 고르기 (2026-12-31)
      + `<div class="pr-f pr-f-memo"><span>메모</span><input type="hidden" id="${p}_memo" value="${esc(r.memo||'')}"><div class="pr-memo" data-memo="${p}"></div></div>`   // 쌓이는 메모 기록 (2026-12-31 운영팀 「단체예약처럼 · 누가 · 언제」 · SY_MEMO — 저장 모양은 글 한 칸 그대로 「[날짜 시각 이름] 내용」 줄 · 예전 메모는 첫 기록 · 예전 「 / 」 는 줄바꿈으로)
      + `</div><div class="pr-side"><div class="pr-side-h"><b>사유원 기사 <span class="pr-acn" data-acn="${p}">${arts.length}</span>건</b><button type="button" class="btn sm" data-artadd="${p}">＋ 기사 추가</button></div>`
      + `<div class="pr-arts" data-artbox="${p}">${arts.map(artRow).join('')}</div>`
      + (src.length ? `<div class="pr-src-links"><span>근거 기사</span>${src.map((u,i)=>`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer" title="${esc(u)}">기사 ${i+1}</a>`).join('')}</div>` : '')
      + `</div></div><div class="pr-dup"><p class="err" id="${p}_err"></p><button type="button" class="btn sm" data-dupgo="${p}" hidden>이 기자의 기사로 넣기</button></div>`; }
  // 기자 구분 드롭다운(여럿 고르기 · 2026-12-29 운영팀) — 체크 칸은 그대로(data-beat) · 단추에 고른 것을 이름표로
  const bddLabel = L => L.length ? L.map(b=>`<span class="pr-bchip${b==='확인 필요'?' chk':''}">${esc(b)}</span>`).join('') : '<span class="pr-bnone">고르기</span>';
  function bddPaint(p){ const b=document.querySelector(`[data-bdd="${p}"]`); if(b) b.innerHTML=bddLabel([...document.querySelectorAll(`[data-beat="${p}"]:checked`)].map(x=>x.value)); }
  const bddClose = () => document.querySelectorAll('.pr-bpop:not([hidden])').forEach(pp=>{ pp.hidden=true; const b=document.querySelector(`[data-bdd="${pp.dataset.bpop}"]`); if(b) b.setAttribute('aria-expanded','false'); });
  document.addEventListener('click', e=>{ const b=e.target.closest && e.target.closest('[data-bdd]');
    if(b){ const pp=document.querySelector(`[data-bpop="${b.dataset.bdd}"]`), open=pp.hidden; bddClose(); if(open){ pp.hidden=false; b.setAttribute('aria-expanded','true'); } return; }
    if(!(e.target.closest && e.target.closest('.pr-bpop'))) bddClose(); });
  document.addEventListener('change', e=>{ const p=e.target.dataset && e.target.dataset.beat; if(!p) return;
    if(e.target.checked){ const chk=e.target.value==='확인 필요'; document.querySelectorAll(`[data-beat="${p}"]`).forEach(x=>{ if(x!==e.target && (chk || x.value==='확인 필요')) x.checked=false; }); }   // 「확인 필요」 는 늘 혼자 — 다른 구분을 고르면 빠지고 · 「확인 필요」 를 고르면 다른 구분이 빠짐 (2026-12-29 운영팀)
    bddPaint(p); });
  // 매체 구분 드롭다운 (2026-12-29) — 지금 쓰는 구분 · 맨 끝 「새 구분 직접 입력」 을 고르면 글 칸으로
  function catSel(p, v, auto){ v=String(v||''); const n=new Map(); rows.forEach(r=>{ const c=String(r.cat||'').trim(); if(c) n.set(c, (n.get(c)||0)+1); }); if(v && !n.has(v)) n.set(v, 0);
    const L=[...n.keys()].sort((a,b)=>n.get(b)-n.get(a) || a.localeCompare(b, 'ko'));
    return `<select class="sy-sel" id="${p}_cat"${auto?' data-auto="1"':''}><option value="">고르기</option>${L.map(c=>`<option value="${esc(c)}"${c===v?' selected':''}>${esc(c)}</option>`).join('')}<option value="__new">＋ 새 구분 직접 입력</option></select>`; }
  document.addEventListener('change', e=>{ const t=e.target; if(t.tagName==='SELECT' && /^p[ae]_cat$/.test(t.id) && t.value==='__new'){ const i=document.createElement('input'); i.id=t.id; i.setAttribute('data-ime','ko'); i.autocomplete='off'; i.placeholder='새 매체 구분'; t.replaceWith(i); i.focus(); i.dispatchEvent(new Event('input', {bubbles:true})); } });
  // 매체 칸 아래 「비슷한 매체 이름」 목록 (2026-12-31 운영팀 「다르게 입력하려고 하면 통일된 거로 할 수 있도록 · 밑에 비슷한 이름을 콤보박스로」)
  //  지금 리스트에 쓰인 매체 이름 가운데 — 표기만 다른 것(js/presslib.js mNorm · 괄호 · ㈜ · 「온라인」 꼬리 · 띄어쓰기) 먼저 · 적은 글이 들어 있거나 비슷한 것(SY.fuzzy) · 기자 많은 것부터 8개
  //  적은 이름이 리스트에 그대로 있으면 표기만 다른 것만 · 고르면 칸에 그 이름(같은 매체 기자의 매체 구분 「자동」 도 따라옴) · 고르지 않고 그대로 적어도 됨
  function mediaSug(v){ const q=String(v||'').trim(); if(!q) return []; const n=new Map(); rows.forEach(r=>{ const m=String(r.media||'').trim(); if(m) n.set(m, (n.get(m)||0)+1); });
    const qn=SY_PRESS.mNorm(q), qk=SY.key(q), same=m=>!!qn && SY_PRESS.mNorm(m)===qn, had=n.has(q);
    return [...n.keys()].filter(m=>m!==q && (same(m) || (!had && (SY.key(m).includes(qk) || SY.fuzzy(m, q)>0))))
      .sort((a,b)=>same(b)-same(a) || n.get(b)-n.get(a) || a.localeCompare(b, 'ko')).slice(0, 8).map(m=>({m, n:n.get(m)})); }
  const msugClose = p => { const b=document.querySelector(`[data-msug="${p}"]`), i=document.getElementById(p+'_media'); if(b){ b.hidden=true; b.innerHTML=''; } if(i){ i.setAttribute('aria-expanded','false'); delete i.dataset.editing; } };
  function msugPaint(p){ const b=document.querySelector(`[data-msug="${p}"]`), i=document.getElementById(p+'_media'); if(!b || !i) return; const L=mediaSug(i.value);
    if(!L.length || document.activeElement!==i){ msugClose(p); return; }
    b.innerHTML=L.map(x=>`<button type="button" class="pr-mopt" role="option" tabindex="-1" data-mopt="${esc(x.m)}"><span>${esc(x.m)}</span><small>${x.n}명</small></button>`).join('');
    b.hidden=false; i.setAttribute('aria-expanded','true'); i.dataset.editing='1'; }   // data-editing = 목록이 열린 동안 Esc 는 목록만 닫음(공통 Esc 가 창을 닫지 않게)
  function msugPick(p, m){ const i=document.getElementById(p+'_media'); if(!i) return; i.value=m; msugClose(p); i.dispatchEvent(new Event('input', {bubbles:true})); msugClose(p); i.focus(); }
  document.addEventListener('input', e=>{ const m=/^(p[ae])_media$/.exec(e.target.id||''); if(m) msugPaint(m[1]); });
  document.addEventListener('focusin', e=>{ const m=/^(p[ae])_media$/.exec(e.target.id||''); if(m) msugPaint(m[1]); });
  document.addEventListener('focusout', e=>{ const m=/^(p[ae])_media$/.exec(e.target.id||''); if(m) setTimeout(()=>{ if(document.activeElement!==e.target) msugClose(m[1]); }, 150); });
  document.addEventListener('mousedown', e=>{ const o=e.target.closest && e.target.closest('[data-mopt]'); if(!o) return; e.preventDefault(); msugPick(o.parentNode.dataset.msug, o.dataset.mopt); });
  document.addEventListener('keydown', e=>{ const m=/^(p[ae])_media$/.exec(e.target.id||''); if(!m) return; const b=document.querySelector(`[data-msug="${m[1]}"]`); if(!b || b.hidden || e.isComposing) return;
    const O=[...b.querySelectorAll('[data-mopt]')], k=O.findIndex(x=>x.classList.contains('on'));
    if(e.key==='ArrowDown' || e.key==='ArrowUp'){ e.preventDefault(); const j=e.key==='ArrowDown' ? (k+1)%O.length : (k<=0 ? O.length-1 : k-1); O.forEach((x,i)=>x.classList.toggle('on', i===j)); O[j].scrollIntoView({block:'nearest'}); }
    else if(e.key==='Enter' && k>=0){ e.preventDefault(); msugPick(m[1], O[k].dataset.mopt); }
    else if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); msugClose(m[1]); } });
  const ctgPaint = p => { const c=$('#'+p+'_cat'), t=$('#'+p+'_ctg'); if(!c || !t) return; const au=!!c.dataset.auto; t.hidden=!au && !!c.value; t.textContent=au?'자동':'AI 대기'; t.classList.toggle('chk', !au); };   // 자동 = 같은 매체 기자에게서 · 비면 「AI 대기」 · 사람이 고르면 숨김
  const setCat = (el, v) => { if(el.tagName==='SELECT' && v && ![...el.options].some(o=>o.value===v)) el.add(new Option(v, v), el.options.length-1); el.value=v; };
  // 기사 한 줄 (제목 · 주소 · 날짜 · 열기 · 빼기) — 매체 · 어떻게 들어왔는지는 줄에 실어 둠 (2026-12-07)
  const artRow = a => { a=a||{}; return `<div class="pr-art" data-m="${esc(a.m||'')}" data-src="${esc(a.src||'직접')}"><input class="pr-a-t" value="${esc(a.t||'')}" placeholder="기사 제목" aria-label="기사 제목" data-ime="ko" autocomplete="off"><input class="pr-a-u" type="url" value="${esc(a.u||'')}" placeholder="https://" aria-label="기사 주소" autocomplete="off" spellcheck="false"><input type="date" class="pr-a-d" value="${esc(a.d||'')}" data-ph="날짜" aria-label="기사 날짜">${a.u ? SY.openIcon('target="_blank" rel="noopener noreferrer"', {href:a.u, label:'기사 열기', sm:1}) : '<span></span>'}<button type="button" class="btn sm" data-artdel>빼기</button></div>`; };
  const acnPaint = p => { const c=document.querySelector(`[data-acn="${p}"]`), box=document.querySelector(`[data-artbox="${p}"]`); if(c && box) c.textContent=box.querySelectorAll('.pr-art').length; };
  const artsVal = p => { const box=document.querySelector(`[data-artbox="${p}"]`), out=[], seen=new Set(); if(!box) return '';
    box.querySelectorAll('.pr-art').forEach(el=>{ const u=el.querySelector('.pr-a-u').value.trim(); if(!/^https?:\/\/\S+$/.test(u) || seen.has(u)) return; seen.add(u);
      out.push({u, t:el.querySelector('.pr-a-t').value.trim(), m:el.dataset.m||'', d:el.querySelector('.pr-a-d').value||'', src:el.dataset.src||'직접'}); });
    return out.length ? JSON.stringify(out) : ''; };
  const artsBad = p => [...document.querySelectorAll(`[data-artbox="${p}"] .pr-art`)].some(el=>{ const u=el.querySelector('.pr-a-u').value.trim(), t=el.querySelector('.pr-a-t').value.trim(); return (u || t) && !/^https?:\/\/\S+$/.test(u); });
  document.addEventListener('click', e=>{ const add=e.target.closest && e.target.closest('[data-artadd]');
    if(add){ const box=document.querySelector(`[data-artbox="${add.dataset.artadd}"]`); box.insertAdjacentHTML('beforeend', artRow()); SY.enhanceDates(box, {bad:toast}); acnPaint(add.dataset.artadd); box.lastElementChild.querySelector('.pr-a-t').focus(); return; }
    const del=e.target.closest && e.target.closest('[data-artdel]'); if(del){ const box=del.closest('.pr-arts'); del.closest('.pr-art').remove(); acnPaint(box.dataset.artbox); box.dispatchEvent(new Event('input', {bubbles:true})); } });
  const formVal = p => { const o={}; FIELDS.forEach(([k])=>{ const el=document.getElementById(p+'_'+k); o[k]=el ? el.value.trim() : ''; }); if(MEMO[p] && document.getElementById(p+'_memo')) o.memo=MEMO[p].value(true);   // 적어 두고 「저장」 안 누른 메모도 기록 하나로 if(SY.telBlank(o.phone)) o.phone=''; if(!emFix(o.email).bad) o.email=emFix(o.email).v;
    o.beat=[...document.querySelectorAll(`[data-beat="${p}"]:checked`)].map(x=>x.value).join(', '); o.arts=artsVal(p); const kd=document.getElementById(p+'_kind'); if(kd) o.kind=kd.value; return o; };
  // 구분 고르기 (기자 · 팀메일 · 2026-12-31) — 숨은 칸에 넣고 input 을 내서 노란 점이 그대로 돎
  document.addEventListener('click', e=>{ const b=e.target.closest && e.target.closest('[data-kind]'); if(!b) return; const p=b.dataset.kind, h=document.getElementById(p+'_kind'); if(!h) return;
    h.value=b.value; document.querySelectorAll(`[data-kind="${p}"]`).forEach(x=>x.setAttribute('aria-pressed', String(x===b))); h.dispatchEvent(new Event('input', {bubbles:true})); });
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
    try{ await artsInto(d.o, list); render(); toast(`「${who(d.o)}」의 사유원 기사로 넣었습니다.`); $('#addOneBox').innerHTML=formHTML('pa', {}); mailHelp($('#addOneBox')); aDirty(); $('#pa_media').focus(); }catch(_){} }

  // ---------- 입력 창 열고 닫기 (보통 창 .pmodal · × · Esc) ----------
  const EM=$('#editModal'), AM=$('#addModal');
  const openM = m => { m.hidden=false; setTimeout(()=>{ const s=m.querySelector('section'); if(s) s.scrollTop=0; }, 0); };
  //  고친 채 닫으면 묻기 (2026-12-28 QA · × · Esc 공통 · 저장 · 추가 뒤 닫을 때는 sure=true)
  const mDirty = m => m===EM ? !!eRow && eKey()!==eOrig : m===AM ? (mode==='one' ? Object.values(formVal('pa')).some(Boolean) : impPick().length>0) : false;
  const closeM = async (m, sure) => { if(m.hidden) return; if(sure!==true && mDirty(m) && !(await SY.yes('저장하지 않은 수정이 있습니다. 닫을까요?', '닫기'))) return;
    m.hidden=true; if(m===EM) eRow=null; if(m===AM) imp=[]; };
  [EM, AM].forEach(m=>{ m.querySelector('.win-x').onclick=()=>closeM(m);
    m.addEventListener('keydown', e=>{ if(e.key==='Escape' && $('#askModal').hidden) closeM(m); }); });

  // ---------- 수정 창 (줄을 누르면 · 2026-12-05) ----------
  let eRow=null, eOrig='';
  const eKey = () => JSON.stringify(formVal('pe'));
  const eDirty = () => $('#eSave').classList.toggle('dirty', !!eRow && eKey()!==eOrig);
  function openEdit(id){ const r=rows.find(x=>x.id===id); if(!r) return; eRow=r;
    $('#editForm').innerHTML=formHTML('pe', r); mailHelp($('#editForm')); SY.enhanceDates($('#editForm'), {bad:toast}); eOrig=eKey(); eDirty(); dupMsg('pe', r.id); openM(EM);
    setTimeout(()=>{ const m=$('#pe_media'); if(m) m.focus(); }, 0); }
  EM.addEventListener('input', e=>{ if(e.target.id==='pe_cat'){ delete e.target.dataset.auto; ctgPaint('pe'); } eDirty(); if(eRow) dupMsg('pe', eRow.id); });
  EM.addEventListener('change', e=>{ if(e.target.dataset.beat==='pe'){ const tg=$('#pe_btg'); if(tg){ delete tg.dataset.auto; tg.removeAttribute('title'); const any=!!document.querySelector('[data-beat="pe"]:checked'); tg.hidden=any; tg.textContent='AI 대기'; tg.classList.add('chk'); } } eDirty(); });   // 사람이 고르면 「자동」 표시 없음
  $('#eSave').onclick=eSave; $('#eDel').onclick=eDel;
  async function eSave(){ if(!eRow) return; const r=eRow, v=formVal('pe');
    if(emFix(v.email).bad && v.email!==emFix(r.email).v){   // 고친 이메일만 막음 (예전부터 모양이 이상한 주소는 다른 칸을 고쳐 저장할 수 있게)
      toast('이메일 모양이 이상합니다. 주소가 여럿이면 쉼표로 나눠 주세요.', 3500); $('#pe_email').focus(); return; }
    if(artsBad('pe')){ toast('기사 주소는 http:// 또는 https:// 로 시작해야 합니다.'); return; }
    if(eKey()===eOrig){ closeM(EM, true); return; }
    if(!v.name && !v.email && !v.media){ toast('매체 · 이름 · 이메일 중 하나는 적어 주세요.'); return; }
    v.upd=today();   // 화면에 바로 보이게만 — 수정일은 서버가 바뀐 줄에 오늘로 적음(api 43 · 고친 것이 없으면 위에서 닫힘)
    const go = async () => { const nr={...r, ...v, beatsrc:r.beatsrc||''}; try{ await save([nr], `${v.name||v.media||''} 수정`); Object.assign(r, v); r.by=user.name||''; closeM(EM, true); render(); toast('고쳤습니다.'); }catch(_){} };
    const d=dupOf(v, dupIndex(rows), r.id);
    if(d) SY_ask(`이미 있는 기자 <b>${esc(who(d.o))}</b>와 ${d.why}이(가) 같습니다. 그래도 저장할까요?`, '그래도 저장', go); else go(); }
  function eDel(){ if(!eRow) return; const r=eRow;
    askDel([r.id], `「${esc(who(r))}」`, ()=>closeM(EM, true)); }

  // ---------- 삭제 (지운 표시 · 지워진 기록에 남음) ----------
  let askFn=null;
  function SY_ask(html, yes, fn){ $('#askMsg').innerHTML=html; $('#askYes').textContent=yes; askFn=fn; $('#askModal').hidden=false; setTimeout(()=>$('#askNo').focus(), 0); }
  $('#askNo').addEventListener('click', ()=>{ $('#askModal').hidden=true; askFn=null; });
  $('#askYes').addEventListener('click', ()=>{ $('#askModal').hidden=true; const f=askFn; askFn=null; if(f) f(); });
  document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !$('#askModal').hidden){ e.stopPropagation(); $('#askModal').hidden=true; askFn=null; } }, true);
  function askDel(ids, what, after){ SY_ask(`${what}을(를) 기자 리스트에서 삭제할까요? (팀이 함께 보는 명단에서 빠집니다)`, '삭제', async()=>{
    st('삭제 중…','wait'); try{ await SY.call({action:'pressDel', ids}); rows=rows.filter(r=>!ids.includes(r.id)); if(after) after(); render(); st('삭제됨','ok'); toast(`${ids.length}명을 삭제했습니다.`); }
    catch(e){ st('삭제 못 함','bad'); toast('삭제하지 못했습니다: '+(e.code||e.message)); } }); }

  // ---------- 삭제된 기자 · 되살리기 (2026-12-28 · 운영팀 「삭제해도 되살릴 수 없는 곳은 삭제된 ○○ 목록 + 되살리기」 · 서버 pressDeleted · pressRestore · 줄은 그대로 · 지운 표시만 걷음) ----------
  const TM=$('#trashModal'); let trash=null, trashErr='', trashBusy=false;
  function trashPaint(){ const B=$('#trashBody');
    if(trash==null){ $('#trashSum').textContent=''; B.innerHTML = trashErr ? `<tr><td class="empty" colspan="5">${esc(trashErr)}</td></tr>` : SY.skel('table', 5, {cols:5, label:'삭제된 기자를 불러오는 중'}); return; }
    $('#trashSum').textContent=`${trash.length}명`;
    B.innerHTML = trash.length ? trash.map(r=>`<tr><td class="c-del">${esc(r.deleted)}</td><td class="c-media">${esc(r.media)}</td><td class="c-name">${esc(r.name)}</td><td class="c-thide">${esc(r.pos)}</td><td class="c-btn"><button type="button" class="btn sm" data-back="${esc(r.id)}">되살리기</button></td></tr>`).join('')
      : '<tr><td class="empty" colspan="5">삭제된 기자가 없습니다.</td></tr>'; }
  async function trashOpen(){ TM.hidden=false; trash=null; trashErr=''; trashPaint();
    try{ const j=await SY.call({action:'pressDeleted'}); trash=j.items||[]; }
    catch(e){ trashErr = e.code==='bad_action' ? '서버(Cloudflare)를 새 코드로 올려야 쓸 수 있습니다.' : '불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.'; }
    trashPaint(); }
  $('#trashBtn').onclick=trashOpen;
  TM.querySelector('.win-x').onclick=()=>{ TM.hidden=true; };
  $('#trashBody').addEventListener('click', async e=>{ const b=e.target.closest('[data-back]'); if(!b || trashBusy) return; const r=(trash||[]).find(x=>x.id===b.dataset.back); if(!r) return;
    if(!(await SY.yes(`${[r.media, r.name].filter(Boolean).join(' ') || '(이름 없음)'} 기자를 되살릴까요?`, '되살리기'))) return;
    trashBusy=true; try{ await SY.call({action:'pressRestore', ids:[r.id]}); trash=trash.filter(x=>x.id!==r.id); trashPaint(); toast('되살렸습니다.'); await load(true); }
    catch(e){ toast('되살리지 못했습니다. 잠시 뒤 다시 눌러 주세요.'); } trashBusy=false; });

  // ---------- 메일 주소 복사 (「주소, 주소, …」) ----------
  //  2026-12-30 운영팀 「기자 구분을 선택해서 그 구분에 해당하는 기자에게」: 누르면 창 — 기자 구분마다 체크(옆 숫자 = 그 구분의 이메일 있는 기자 수) · 「전체」 · 「별표 기자만」
  //  여럿 고르면 그중 하나라도 해당하는 기자(합침 · 한 사람은 한 번) · 대상은 명단 전체(찾기 · 매체 구분 거르기와 상관없음) · 기자 구분은 표와 같음(자동 짐작 포함)
  //  처음 열 때: 목록의 기자 구분 거르기 · 「별표 기자만」 을 그대로 고른 채 · 거르기가 없으면 아무것도 안 고름(복사 단추 꺼짐)
  //  복사 = 주소 골라내기 · 겹친 주소 한 번(대소문자 무시) · 「주소, 주소」 그대로
  const MM=$('#mailModal'), NOBEAT='-';
  const mBeatOf = r => { const b=effBeats(r); return b.length ? b : [NOBEAT]; };
  const mPool = () => rows.filter(r=>emailOf(r).length && (!$('#mStar').checked || isStar(r)));
  const mPicked = () => [...MM.querySelectorAll('[data-mbeat]:checked')].map(x=>x.value);
  function mailList(){ const pick=new Set(mPicked()), src=mPool().filter(r=>mBeatOf(r).some(b=>pick.has(b))), seen=new Set(), out=[];
    src.forEach(r=>emailOf(r).forEach(e=>{ if(!seen.has(e)){ seen.add(e); out.push(e); } })); return {out, n:src.length}; }
  function mPaint(keep){ const P=mPool(), bc=new Map(); P.forEach(r=>mBeatOf(r).forEach(b=>bc.set(b,(bc.get(b)||0)+1)));
    const on=new Set(keep || mPicked()), bl=[...BEATS, ...[...bc.keys()].filter(b=>b!==NOBEAT && !BEATS.includes(b))].filter(b=>bc.get(b) || on.has(b));
    if(bc.get(NOBEAT) || on.has(NOBEAT)) bl.push(NOBEAT);
    $('#mBeats').innerHTML = bl.length ? bl.map(b=>`<label class="pr-bk"><input type="checkbox" data-mbeat value="${esc(b)}"${on.has(b)?' checked':''}><span>${esc(b===NOBEAT?'구분 없음':b)}</span><small>${bc.get(b)||0}</small></label>`).join('')
      : '<p class="empty">이메일이 있는 기자가 없습니다.</p>';
    mSum(); }
  function mSum(){ const C=[...MM.querySelectorAll('[data-mbeat]')], {out, n}=mailList(), g=$('#mGo');
    $('#mAll').checked = C.length>0 && C.every(x=>x.checked); $('#mAll').indeterminate = C.some(x=>x.checked) && !$('#mAll').checked;
    g.disabled = !out.length; g.textContent = out.length ? `${n}명 · 주소 ${out.length}개 복사` : '복사'; }
  $('#copyMail').onclick=()=>{ if(!loaded) return; const b=$('#beat').value; $('#mStar').checked=$('#starOnly').checked; mPaint(b ? [b] : []); MM.hidden=false; setTimeout(()=>MM.querySelector('section').focus(), 0); };
  MM.addEventListener('change', e=>{ const t=e.target;
    if(t.id==='mAll'){ MM.querySelectorAll('[data-mbeat]').forEach(x=>{ x.checked=t.checked; }); mSum(); }
    else if(t.id==='mStar') mPaint(); else if(t.hasAttribute('data-mbeat')) mSum(); });
  MM.querySelector('.win-x').onclick=()=>{ MM.hidden=true; };
  $('#mGo').onclick=async()=>{ const {out, n}=mailList(); if(!out.length) return;
    if(await SY.copy(out.join(', '))){ toast(`${n}명 · 주소 ${out.length}개 복사했습니다.`, 4000); MM.hidden=true; } };
  // 엑셀로 내려받기 (지금 보이는 기자)
  $('#xlOut').onclick=()=>{ const F=filtered(); if(!F.length){ toast('내려받을 기자가 없습니다.'); return; }
    const aoa=[['별표', ...COLS.map(c=>c[1])], ...F.map(r=>[isStar(r)?'★':'', ...COLS.map(([k])=>k==='kind' ? SY_PRESS.kindOf(r) : k==='arts' ? artsOf(r).map(a=>a.u).join('\n') : k==='beat' ? effBeats(r).join(', ') : k==='cat' ? effCat(r) : r[k]||'')])], wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(aoa), '기자 리스트');
    const b=$('#beat').value; XLSX.writeFile(wb, `홍보 기자 리스트${b && b!=='-'?'_'+b.replace(/[\\/:*?"<>|·\s]+/g,''):''}_${SY.atYmd(Date.now())}.xlsx`); };

  // ---------- ＋ 기자 추가 창 (직접 추가 · 엑셀로 추가 · 2026-12-05) ----------
  let imp=[], mode='one';
  function setMode(k){ mode=k; AM.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('on', b.dataset.mode===k));
    $('#addOneBox').hidden = k!=='one'; $('#addXlBox').hidden = k!=='xl'; AM.querySelector('section').classList.toggle('wide', k==='xl'); topLabel(); }
  function openAdd(){ $('#addOneBox').innerHTML=formHTML('pa', {}); mailHelp($('#addOneBox')); imp=[]; paintImp(); setMode('one'); openM(AM); setTimeout(()=>{ const m=$('#pa_media'); if(m) m.focus(); }, 0); }
  $('#addBtn').onclick=openAdd;
  AM.addEventListener('click', e=>{ const m=e.target.closest('[data-mode]'); if(m){ setMode(m.dataset.mode); return; }
    if(e.target.closest('[data-dupgo]')){ dupGo(); return; }
    if(e.target.id==='addGo'){ mode==='xl' ? impGo() : addOne(); return; }
    const a=e.target.closest('[data-iall]'); if(a){ const s=imp[+a.dataset.iall], on=a.dataset.on==='1'; s.rows.forEach(r=>{ if(!r.bad) r.on = on ? !r.dup && !r.twin : false; }); paintImp(); } });
  // 기자 추가 창: 매체를 적으면 매체 구분 · 기사 구분을 같은 매체 기자들에게서 채움 (2026-12-10 · 새 사유원 기사 창의 새 기자 칸과 같은 규칙)
  const paBeats = () => [...document.querySelectorAll('[data-beat="pa"]')];
  function paTags(){ const c=$('#pa_cat'), tg=$('#pa_btg'); if(!c || !tg) return; ctgPaint('pa');
    const any=paBeats().some(x=>x.checked), au=any && !!tg.dataset.auto; tg.hidden=any && !au; tg.textContent=au?'자동':'AI 대기'; tg.classList.toggle('chk', !au); }
  function paAuto(){ const c=$('#pa_cat'), tg=$('#pa_btg'), md=$('#pa_media').value;
    if(!c.value || c.dataset.auto){ const v=catOf(md); setCat(c, v); if(v) c.dataset.auto='1'; else delete c.dataset.auto; }
    if(!paBeats().some(x=>x.checked) || tg.dataset.auto){ const g=SY_PRESS.guess(rows, {media:md, memo:$('#pa_memo').value, email:$('#pa_email').value, phone:$('#pa_phone').value}), v=g ? g.b : '', vs=g ? (g.bs||[g.b]) : []; paBeats().forEach(x=>{ x.checked = vs.includes(x.value); }); bddPaint('pa'); if(v){ tg.dataset.auto='1'; tg.title='자동 · '+g.why; } else { delete tg.dataset.auto; tg.removeAttribute('title'); } } }
  AM.addEventListener('input', e=>{ const t=e.target; if(t.closest('#addOneBox')){ if(t.id==='pa_cat') delete t.dataset.auto; if(['pa_media','pa_memo','pa_email','pa_phone'].includes(t.id)) paAuto(); paTags(); aDirty(); dupMsg('pa'); } });   // 직위 · 이메일 · 휴대폰도 근거 (2026-12-15)
  AM.addEventListener('change', e=>{ const t=e.target; if(t.closest('#addOneBox')){ if(t.dataset.beat==='pa'){ delete $('#pa_btg').dataset.auto; $('#pa_btg').removeAttribute('title'); paTags(); } aDirty(); } else onImpChange(e); });
  const aDirty = () => { const v=formVal('pa'); $('#addGo').classList.toggle('dirty', mode==='one' ? Object.values(v).some(Boolean) : impPick().length>0); };
  function topLabel(){ const b=$('#addGo'), n=impPick().length; b.textContent = mode==='xl' ? (n ? `넣기 (${n}명)` : '넣기') : '추가'; aDirty(); }
  async function addOne(){ const v=formVal('pa');
    if(emFix(v.email).bad){ toast('이메일 모양이 이상합니다. 주소가 여럿이면 쉼표로 나눠 주세요.', 3500); $('#pa_email').focus(); return; }
    if(artsBad('pa')){ toast('기사 주소는 http:// 또는 https:// 로 시작해야 합니다.'); return; }
    if(!v.name && !v.email && !v.media){ toast('매체 · 이름 · 이메일 중 하나는 적어 주세요.'); $('#pa_media').focus(); return; }
    const go = async () => { const minOrd=rows.reduce((m,r)=>Math.min(m, +r.ord||0), 0), r={...v, list:'직접 추가', ord:minOrd-1, upd:today()};
      try{ const ids=await save([r], '기자 추가'); r.id=ids[0]; r.by=user.name||''; rows.unshift(r); render(); toast(`「${who(r)}」을(를) 추가했습니다.`);
        $('#addOneBox').innerHTML=formHTML('pa', {}); mailHelp($('#addOneBox')); aDirty(); $('#pa_media').focus(); }catch(_){} };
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
      const L=P.map(({r, s})=>({list:s.name, cat:r.cat, media:r.media, name:r.name, pos:'', phone:r.phone, email:r.email, memo:SY_PRESS.posMemo(r.pos, r.memo), ord:ord++}));   // 엑셀의 소속 칸은 메모 앞에 「소속: …」 (2026-12-29 소속 열 없앰)   // list = 어느 파일 · 시트에서 왔는지 (화면에는 안 보임)
      for(let i=0;i<L.length;i+=500){ const part=L.slice(i, i+500); b.textContent=`넣는 중… ${i}/${L.length}`; await save(part, '엑셀로 추가'); n+=part.length; }
      closeM(AM, true); await load(true); toast(`${n}명을 넣었습니다.`, 3500); }
    catch(e){ $('#xlErr').textContent=`넣다가 멈췄습니다 (${n}명 넣음): `+(e.code||e.message); await load(true); reJudge(); }
    finally{ b.disabled=false; topLabel(); } }

  // ---------- 엑셀로 한꺼번에 등록 (양식 · 2026-12-30 운영팀 「엑셀 양식을 다운받아서 채워서 한꺼번에 기자가 등록」) ----------
  //  양식 = 시트 「기자 등록」(1줄 열 제목 · 2줄 예시 — 올릴 때 예시 그대로면 빼고 읽음) + 시트 「목록」(매체 구분 · 기자 구분에 쓸 수 있는 값)
  //    매체 구분 · 기자 구분 열은 엑셀 고르기 목록(데이터 유효성 · 「목록」 시트를 가리킴) — 기자 구분은 「A, B」 여럿도 적을 수 있게 고르기 목록만 띄우고 막지는 않음(올릴 때 확인)
  //  올리면 바로 저장하지 않고 미리 보기: 줄마다 새로 등록 / 이미 있음(이메일 · 매체 + 이름 · 휴대폰이 같음 — 지금 겹침 규칙 dupOf 그대로 · 파일 안에서 겹친 줄도) / 오류
  //    이미 있음 · 오류는 처음에 빠져 있음 · 이미 있는 기자는 절대 고치지 않음(체크하면 따로 된 새 줄로 더함) · 오류 줄은 고를 수 없음
  //  저장 = pressSave 한 번에 500명씩(새 줄만 · list '직접 추가' — 기자 구분이 비면 직접 추가처럼 「AI 대기 · 자동」) · 수정일은 서버가 오늘로
  const BK_COLS = [['name','이름',1],['pos','직위'],['media','매체',1],['cat','매체 구분'],['beat','기자 구분'],['phone','휴대폰'],['email','이메일'],['memo','메모']];
  const BK_CATS = ['온라인','경제지','종합지','잡지','멤버십지','통신사','방송사','지역지','스포츠지','푸드지'];
  const BK_EX = {name:'홍길동', pos:'기자', media:'사유원일보', beat:'여행 · 레저', phone:'010-0000-0000', email:'example@example.com', memo:'예시 줄은 등록되지 않습니다'};
  const BM=$('#bulkModal'); let bk=null;   // bk = {file, rows:[{n 엑셀 줄, v 값, st new|dup|twin|bad, why, on}]}
  const bkCats = () => { const n=new Map(); BK_CATS.forEach(c=>n.set(c, 0)); rows.forEach(r=>{ const c=String(r.cat||'').trim(); if(c) n.set(c, (n.get(c)||0)+1); });
    return [...n.keys()].sort((a,b)=>n.get(b)-n.get(a) || a.localeCompare(b, 'ko')); };   // 지금 쓰는 매체 구분(많은 것부터) + 기본 목록
  const bkHead = h => nsK(String(h||'').replace(/\(필수\)|\*/g,''));
  // 양식 내려받기 — 고르기 목록(데이터 유효성)은 SheetJS 가 못 쓰므로 만든 파일의 시트 글을 고쳐 넣음 · 안 되면 목록 없이 그대로
  function bkTemplate(){ const cats=bkCats(), ex={...BK_EX, cat:cats.includes('온라인') ? '온라인' : cats[0]};
    const ws=XLSX.utils.aoa_to_sheet([BK_COLS.map(([,l,req])=>req ? l+' (필수)' : l), BK_COLS.map(([k])=>ex[k]||'')]);
    ws['!cols']=[14,10,18,12,20,16,26,30].map(w=>({wch:w}));
    const n=Math.max(cats.length, BEATS.length), ls=XLSX.utils.aoa_to_sheet([['매체 구분','기자 구분'], ...Array.from({length:n}, (_,i)=>[cats[i]||'', BEATS[i]||''])]); ls['!cols']=[{wch:14},{wch:22}];
    const wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, '기자 등록'); XLSX.utils.book_append_sheet(wb, ls, '목록');
    const name=`기자 등록 양식_${SY.atYmd(Date.now())}.xlsx`;
    try{ const z=XLSX.CFB.read(new Uint8Array(XLSX.write(wb, {bookType:'xlsx', type:'array'})), {type:'array'}), f=XLSX.CFB.find(z, '/xl/worksheets/sheet1.xml');
      const dv=`<dataValidations count="2"><dataValidation type="list" allowBlank="1" showErrorMessage="1" errorTitle="매체 구분" error="목록에 있는 값을 골라 주세요." sqref="D2:D2000"><formula1>'목록'!$A$2:$A$${cats.length+1}</formula1></dataValidation>`
        + `<dataValidation type="list" allowBlank="1" showErrorMessage="0" sqref="E2:E2000"><formula1>'목록'!$B$2:$B$${BEATS.length+1}</formula1></dataValidation></dataValidations>`;
      let x=new TextDecoder().decode(new Uint8Array(f.content)); const at=x.search(/<(hyperlinks|printOptions|pageMargins|pageSetup|headerFooter|rowBreaks|colBreaks|customProperties|cellWatches|ignoredErrors|smartTags|drawing|legacyDrawing|tableParts|extLst)[\s>\/]|<\/worksheet>/);
      if(at<0) throw new Error('no place'); x=x.slice(0, at)+dv+x.slice(at); f.content=new TextEncoder().encode(x); f.size=f.content.length;
      const out=XLSX.CFB.write(z, {fileType:'zip', type:'array'}), a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([out], {type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})); a.download=name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href), 4000); }
    catch(e){ XLSX.writeFile(wb, name); } }
  // 올린 파일 읽기 → 미리 보기 줄
  const bkFail = msg => { bk=null; $('#bkErr').textContent=msg; bkPaint(); };
  async function bkRead(file){ $('#bkErr').textContent='';
    if(!file) return; if(!/\.(xlsx|xls)$/i.test(file.name)) return bkFail('엑셀 파일(.xlsx)만 올릴 수 있습니다.');
    let wb; try{ const u=new Uint8Array(await file.arrayBuffer()); if(!((u[0]===0x50 && u[1]===0x4b) || (u[0]===0xd0 && u[1]===0xcf))) throw new Error('not excel'); wb=XLSX.read(u, {type:'array'}); }catch(e){ return bkFail('엑셀 파일을 읽지 못했습니다.'); }   // xlsx = zip(PK) · xls = D0 CF
    const sn=wb.SheetNames.includes('기자 등록') ? '기자 등록' : wb.SheetNames[0], ws=sn && wb.Sheets[sn];
    const A=ws ? XLSX.utils.sheet_to_json(ws, {header:1, defval:'', raw:false}).map((r,i)=>({r, n:i+1})).filter(x=>x.r.some(c=>SY.trimEdge(c))) : [];
    if(!A.length) return bkFail('빈 파일입니다.');
    const head=A[0].r.map(bkHead), col={}; BK_COLS.forEach(([k,l])=>{ const j=head.indexOf(nsK(l)); if(j>=0) col[k]=j; });
    const odd=A[0].r.map(SY.trimEdge).filter((h,j)=>h && !BK_COLS.some(([,l])=>nsK(l)===head[j]));
    if(col.name==null || col.media==null || odd.length || A[0].n!==1) return bkFail('양식의 열 제목과 다릅니다. 「양식 내려받기」로 받은 파일에 채워 올려 주세요.');
    const cats=new Map(bkCats().map(c=>[nsK(c), c])), beats=new Map(BEATS.map(b=>[nsK(b), b])), out=[];
    // 겹침 정리 (2026-12-30 운영팀 「이 양식으로 넣으면 중복이 되는 게 있을 것 같은데 · 어떻게 처리할지 코드 정비」):
    //  ① 이미 있는 기자 한 명과 겹침 → 바뀐 것이 없으면 「같음」(할 일 없음) · 있으면 「고칠 것 있음」 — 사유별 묶음(BK_RS · bkDiff) · 처음 체크는 묶음마다 정함(2026-12-30 운영팀: 기자 구분 · 휴대폰 · 이메일 · 이적은 반드시 업데이트)
    //  ② 이미 있는 다른 기자 둘 넘게와 겹침 → 「여러 명과 겹침」(고를 수 없음 · 기자 리스트에서 직접)
    //  ③ 파일 안에서 같은 기자가 또 나옴 → 앞 줄에 합침(빈 칸 채움 · 이메일 · 메모 더함 · 다른 값은 앞 줄 것) · 뒤 줄은 「앞 줄에 합침」
    const all=new Map(), addK=(k, r)=>{ if(k.length<3) return; let s=all.get(k); if(!s){ s=new Set(); all.set(k, s); } s.add(r); };
    rows.forEach(r=>{ emailOf(r).forEach(e=>addK('e:'+e, r)); addK('t:'+telK(r.phone), r); addK('n:'+nmK(r), r);
      const f=String(r.name||'').trim().split(/\s+/)[0]; if(f && nsK(r.media)) addK('n:'+nsK(r.media)+'/'+nsK(f), r); });   // 이름 칸에 직위까지 적힌 기자(「홍길동 기자」)도 이름만으로 견줌
    const keysOf = v => [...emailOf(v).map(e=>['e:'+e,'이메일']), ['t:'+telK(v.phone),'휴대폰'], ['n:'+nmK(v),'매체 · 이름']].filter(([k])=>k.length>=3);
    const mine=new Map(), exFirst=new Map();   // 파일 안 열쇠 → 먼저 나온 새 기자 줄 · 이미 있는 기자 → 그 기자를 처음 가리킨 줄
    for(const {r, n} of A.slice(1)){ const g=k=>col[k]==null ? '' : SY.trimEdge(String(r[col[k]]??'')).replace(k==='memo' ? /\r\n?/g : /\s*[\r\n]+\s*/g, k==='memo' ? '\n' : ' '), v={}, bad=[];
      BK_COLS.forEach(([k])=>v[k]=g(k));
      if(v.name===BK_EX.name && v.media===BK_EX.media) continue;   // 예시 줄 (이름 · 매체가 예시 그대로)
      if(nsK(v.pos)==='기자') v.pos='';   // 직위 「기자」 는 넣지 않음 — 다 기자 (2026-12-30 운영팀) · 견줄 때도 없는 칸
      if(!v.name) bad.push('이름 없음'); if(!v.media) bad.push('매체 없음');
      if(v.cat){ const c=cats.get(nsK(v.cat)); if(c) v.cat=c; else bad.push(`매체 구분 「${v.cat}」 목록에 없음`); }
      if(v.beat){ const L=v.beat.split(/\s*[,，]\s*/).filter(Boolean), M=L.map(b=>beats.get(nsK(b))), miss=L.filter((b,i)=>!M[i]);
        if(miss.length) bad.push(`기자 구분 「${miss.join(', ')}」 목록에 없음`); else if(M.includes('확인 필요') && M.length>1) bad.push('「확인 필요」는 다른 기자 구분과 함께 못 씀'); else v.beat=[...new Set(M)].join(', '); }
      if(v.phone){ let d=SY.digits(v.phone); if(/^1\d{8,9}$/.test(d)) d='0'+d;   // 엑셀이 숫자로 바꿔 맨 앞 0 이 빠진 것(1012345678)
        if(/^0\d{8,10}$/.test(d) || /^1[5-9]\d{6}$/.test(d)) v.phone=SY.fmtPhone(d); else bad.push('휴대폰 모양이 이상함'); }
      if(v.email){ const E=v.email.split(/[\s,;\/]+/).filter(Boolean); if(E.every(e=>/^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(e))) v.email=E.join(', '); else bad.push('이메일 모양이 이상함'); }
      const o={n, v, st:'new', why:'', on:false};
      if(bad.length){ o.st='bad'; o.why=bad.join(' · '); out.push(o); continue; }
      const K=keysOf(v), hit=new Map(); K.forEach(([k, why])=>{ (all.get(k)||[]).forEach(x=>{ if(!hit.has(x)) hit.set(x, why); }); });
      if(hit.size>1){ o.st='multi'; o.why=`이미 있는 기자 ${hit.size}명과 겹침 · ${[...hit.keys()].slice(0,3).map(who).join(' / ')}`; out.push(o); continue; }   // ②
      // ③ 같은 기자가 파일 안에 또 나옴(이미 있는 같은 기자 · 또는 새 기자끼리) → 앞 줄에 합침
      const tw = hit.size ? exFirst.get([...hit.keys()][0]) : K.map(([k])=>mine.get(k)).find(Boolean);
      if(tw){ o.st='twin'; o.why=`${tw.n}째 줄에 합침`; bkMergeFile(tw, v, n); out.push(o); continue; }
      if(hit.size){ const [[x, why]]=[...hit]; o.ex=x; o.exWhy=why; exFirst.set(x, o); }   // ① 아래에서 견줌
      else { o.on=true; K.forEach(([k])=>{ if(!mine.has(k)) mine.set(k, o); }); }
      out.push(o); }
    // ① 이미 있는 기자와 견줌 (파일 안 합치기가 끝난 뒤에)
    out.forEach(o=>{ if(!o.ex) return; const d=bkDiff(o.ex, o.v); o.ch=d.ch; o.D=d.D;
      if(!d.D.length){ o.st='same'; o.why=`${o.exWhy} 같음 · ${who(o.ex)}`; } else { const g=BK_RS.find(r=>d.rs.has(r.k)); o.st='upd'; o.g=g.k; o.on=g.on; o.rs=BK_RS.filter(r=>d.rs.has(r.k)).map(r=>r.k); } });
    out.forEach(o=>{ if(o.st==='new' && o.merged) o.why=`${o.merged.join(' · ')}째 줄과 합침`; });
    if(!out.length) return bkFail('채운 기자가 없습니다. 2째 줄(예시) 아래에 기자를 적어 주세요.');
    bk={file:file.name, rows:out, open:new Set()}; bkPaint(); }
  // 파일 안에서 또 나온 줄(v)을 앞 줄(o)에 합침: 빈 칸 채움 · 이메일 · 메모 더함 · 다른 값은 앞 줄 그대로
  function bkMergeFile(o, v, n){ ['pos','cat','beat','phone'].forEach(k=>{ if(!o.v[k] && v[k]) o.v[k]=v[k]; });
    o.v.email=bkEm(o.v.email, v.email); o.v.memo=bkMemo(o.v.memo, v.memo); (o.merged=o.merged||[]).push(n); }
  const bkEm = (a, b) => [...new Set([...String(a||'').split(/\s*,\s*/), ...String(b||'').split(/\s*,\s*/)].map(s=>s.trim()).filter(Boolean).map(s=>s.toLowerCase()))].join(', ');
  const bkMemo = (a, b) => { a=String(a||'').trim(); b=String(b||'').trim(); return !b || nsK(a).includes(nsK(b)) ? a : !a || nsK(b).includes(nsK(a)) ? b : a+'\n'+b; };
  // 이미 있는 기자(x)와 파일 값(v) 견주기 (2026-12-30 운영팀 「동일 사유끼리 묶어서 컨펌 · 체크된 기준 설명 · 직위가 기자이면 추가 안 함 · 기자구분 · 휴대폰 · 이메일이 다르면 반드시 업데이트 · 이적하면 메모에」)
  //  → ch = 바꿀 값 · rs = 사유(BK_RS 열쇠) · D = 바뀌는 칸 [{k 사유, f 칸 이름, o 지금, n 새 값}] — 엑셀 칸이 비면 그 칸은 견주지 않음(지우지 않음)
  //  이적 = 매체가 다름(같은 기자 = 이메일 · 휴대폰이 같음 — 매체가 다르면 「매체 + 이름」 으로는 이어지지 않으므로 이름만 같은 다른 매체 기자는 새로 등록)
  //    → 매체 · 매체 구분을 엑셀 값으로 · 메모 끝에 「이전: 옛 매체 · 바뀌는 옛 휴대폰 · 옛 이메일 (오늘)」 · 이메일은 엑셀 주소로 바꿈
  //  이메일(이적 아님) = 엑셀에 지금 없는 주소가 있으면 그 주소를 앞에 더함(지금 주소는 남김) · 휴대폰 · 기자 구분 = 엑셀 값으로 바꿈(엑셀 「확인 필요」 는 견주지 않음)
  function bkDiff(x, v){ const ch={}, rs=new Set(), D=[], add=(k, f, o, n)=>{ rs.add(k); D.push({k, f, o:String(o||''), n:String(n||'')}); };
    const nm=[v.name, v.pos].filter(Boolean).join(' '), xn=String(x.name||'').trim();
    if(nm && nsK(nm)!==nsK(xn)){ if(nsK(v.name)===nsK(xn)){ ch.name=nm; add('fill', '이름 직위', xn, nm); } else if(!nsK(xn).startsWith(nsK(v.name))){ ch.name=nm; add('name', '이름 직위', xn, nm); } }
    const move = !!v.media && nsK(v.media)!==nsK(x.media);
    if(move){ ch.media=v.media; add('move', '매체', x.media, v.media); }
    if(v.cat && v.cat!==String(x.cat||'')){ ch.cat=v.cat; add(move ? 'move' : x.cat ? 'cat' : 'fill', '매체 구분', x.cat, v.cat); }
    if(v.phone && telK(v.phone)!==telK(x.phone)){ ch.phone=v.phone; add('phone', '휴대폰', x.phone, v.phone); }
    const xe=emailOf(x), ve=emailOf(v);
    if(ve.some(e=>!xe.includes(e))){ ch.email = move ? ve.join(', ') : [...new Set([...ve, ...xe])].join(', '); add('email', '이메일', xe.join(', '), ch.email); }
    if(v.beat && v.beat!=='확인 필요'){ const xb=beatsOf(x).join(', '); if(nsK(v.beat)!==nsK(xb)){ ch.beat=v.beat; add('beat', '기자 구분', xb, v.beat); } }
    const xm=String(x.memo||'').trim(); let memo=v.memo ? bkMemo(xm, v.memo) : xm;
    if(memo!==xm) add('fill', '메모', xm, memo);
    if(move){ const old=[x.media, ch.phone && x.phone, ch.email && xe.filter(e=>!ve.includes(e)).join(', ')].filter(Boolean).join(' · '), line=`이전: ${old} (${today()})`;
      if(!nsK(memo).includes(nsK(line))){ memo = memo ? memo+'\n'+line : line; D.push({k:'move', f:'메모 끝에', o:'', n:line}); } }
    if(memo!==xm) ch.memo=memo;
    return {ch, rs, D}; }
  // 「고칠 것 있음」 사유 묶음 — 이 순서로 대표 묶음 하나에만 들어감(한 기자가 두 번 저장되지 않게) · 그 줄의 다른 사유도 줄에 보임 · on = 처음부터 체크
  const BK_RS = [
    {k:'name', lab:'이름 다름', on:false, q:'<p>이메일이나 휴대폰은 같은데 이름이 다릅니다 — 다른 사람일 수 있어 <b>처음엔 체크하지 않습니다.</b></p><p>체크하면 이름과 함께 이 줄의 다른 칸도 엑셀 값으로 바뀝니다.</p>'},
    {k:'move', lab:'매체 다름 (이적)', on:true, q:'<p>같은 기자(이메일 · 휴대폰이 같음)가 다른 매체로 나왔습니다 — <b>처음부터 체크.</b></p><p>매체 · 매체 구분 · 이메일을 엑셀 값으로 바꾸고, 메모 끝에 「이전: 옛 매체 (오늘 날짜)」 를 남깁니다. 바뀌는 옛 휴대폰 · 옛 이메일도 그 줄에 적습니다.</p>'},
    {k:'beat', lab:'기자 구분 다름', on:true, q:'<p>기자 구분이 엑셀과 다르거나 비어 있습니다(「확인 필요」 포함) — <b>처음부터 체크.</b> 엑셀 값으로 바꿉니다.</p><p>엑셀 칸이 비었거나 「확인 필요」 면 지금 값 그대로입니다.</p>'},
    {k:'phone', lab:'휴대폰 다름', on:true, q:'<p>휴대폰 번호가 다르거나 비어 있습니다 — <b>처음부터 체크.</b> 엑셀 번호로 바꿉니다.</p><p>숫자만 견줍니다(「-」 · 띄어쓰기 무시).</p>'},
    {k:'email', lab:'이메일 다름', on:true, q:'<p>엑셀에 지금 없는 주소가 있습니다 — <b>처음부터 체크.</b> 새 주소를 앞에 더하고 지금 주소는 남깁니다.</p><p>대소문자 · 「주소, 주소」 나눔은 무시하고 견줍니다.</p>'},
    {k:'cat', lab:'매체 구분 다름', on:false, q:'<p>매체는 같은데 매체 구분이 다릅니다 — <b>처음엔 체크하지 않습니다.</b> 체크하면 엑셀 값으로 바꿉니다.</p>'},
    {k:'fill', lab:'빈 칸 채움 · 메모', on:true, q:'<p>지금 비어 있는 칸(직위 · 매체 구분)을 채우거나 메모를 덧붙이기만 합니다 — <b>처음부터 체크.</b></p><p>직위 「기자」 는 넣지 않습니다.</p>'}];
  const BK_RSK = Object.fromEntries(BK_RS.map(r=>[r.k, r]));
  // 묶음 (위에서부터 보이는 순서) — upd 사유 묶음은 BK_RS
  const BK_G = [{k:'new', lab:'새로 등록', cls:'new', can:1, q:'<p>이미 있는 기자와 이메일 · 휴대폰 · 매체 + 이름이 하나도 겹치지 않습니다 — <b>처음부터 체크.</b></p><p>직위 「기자」 는 넣지 않습니다.</p>'}]
    .concat(BK_RS.map(r=>({...r, cls:'dup', can:1, upd:1})))
    .concat([{k:'same', lab:'이미 있음 · 같음', cls:'mute', q:'<p>엑셀 값이 지금과 모두 같습니다 — 할 일 없음.</p><p>엑셀의 빈 칸 · 직위 「기자」 는 다름으로 치지 않습니다.</p>'},
      {k:'twin', lab:'앞 줄에 합침', cls:'mute', q:'<p>파일 안에 같은 기자가 또 나왔습니다 — 앞 줄에 빈 칸 · 이메일 · 메모를 더했습니다(다른 값은 앞 줄 것).</p>'},
      {k:'multi', lab:'여러 명과 겹침', cls:'bad', q:'<p>이미 있는 기자 둘 넘게와 겹칩니다 — 고를 수 없습니다. 기자 리스트에서 직접 정리해 주세요.</p>'},
      {k:'bad', lab:'오류', cls:'bad', q:'<p>이름 · 매체가 없거나 칸 모양이 이상합니다 — 고를 수 없습니다. 엑셀을 고쳐 다시 올려 주세요.</p>'}]);
  const BK_HELP = () => '<p><b>같은 기자로 보는 기준</b> — 이메일 주소 하나라도 같음 · 휴대폰 번호가 같음 · 매체와 이름이 같음.</p><ul>'
    + '<li><b>새로 등록</b>: 겹치는 기자가 없음.</li><li><b>고칠 것 있음</b>: 이미 있는 기자와 다른 칸이 있음 — 사유별로 묶어 보입니다. 사유가 여럿이면 위 묶음 하나에만 들고 나머지 사유도 그 줄에 보입니다.</li>'
    + '<li><b>같음</b>: 바뀌는 것이 없음.</li><li><b>앞 줄에 합침</b>: 파일 안에서 같은 기자가 또 나옴.</li><li><b>여러 명과 겹침 · 오류</b>: 고를 수 없음.</li></ul>'
    + '<p>엑셀 칸이 비어 있으면 지금 값을 지우지 않습니다. 직위 「기자」 는 넣지 않습니다. 묶음마다 「?」 에 처음 체크 기준이 있습니다.</p>';
  const bkCan = o => o.st==='new' || o.st==='upd';
  const bkGk = o => o.st==='upd' ? o.g : o.st;
  const bkPick = () => bk ? bk.rows.filter(o=>o.on && bkCan(o)) : [];
  const bkDf = (d, main) => `<div class="pr-df${main?' on':''}"><span class="pr-dff">${esc(d.f)}</span>${d.o ? `<span class="pr-dfo">${esc(d.o)}</span><span class="pr-dfa" aria-label="에서">→</span>` : ''}<span class="pr-dfn">${esc(d.n)}</span></div>`;
  function bkPaint(){ const B=$('#bkBody'), go=$('#bkGo'), P=bkPick(), nNew=P.filter(o=>o.st==='new').length, nUpd=P.length-nNew;
    $('#bkDrop').hidden=!!bk;
    if(!bk){ B.innerHTML=''; $('#bkSum').textContent=''; go.textContent='등록'; go.disabled=true; go.classList.remove('dirty'); return; }
    const c=(...s)=>bk.rows.filter(o=>s.includes(o.st)).length;
    $('#bkSum').textContent=`${bk.file} · 새로 ${c('new')} · 고칠 것 있음 ${c('upd')} · 같음 ${c('same')} · 합침 ${c('twin')} · 여러 명과 겹침 ${c('multi')} · 오류 ${c('bad')}`;
    const ck = (o, i) => `<td class="ck"><input type="checkbox" data-bk="${i}"${o.on && bkCan(o)?' checked':''}${bkCan(o)?'':' disabled'} aria-label="${o.n}째 줄 ${o.st==='upd'?'고치기':'등록'}"></td>`;
    B.innerHTML = BK_G.map(g=>{ const L=bk.rows.map((o,i)=>[o,i]).filter(([o])=>bkGk(o)===g.k); if(!L.length) return '';
      const on=L.filter(([o])=>o.on && bkCan(o)).length, open=bk.open.has(g.k);
      const head=`<div class="pr-bgh">${g.can ? `<input type="checkbox" data-bkg="${g.k}"${on && on===L.length?' checked':''} aria-label="${g.lab} 모두 고르기">` : ''}`
        + `<button type="button" class="pr-bgt" data-bkfold="${g.k}" aria-expanded="${open}"><span class="pr-tag ${g.cls}">${g.upd ? '고칠 것 있음 · ' : ''}${g.lab}</span><b>${L.length}명</b>${g.can ? `<span class="pr-bgn">체크 ${on}명</span>` : ''}</button>`
        + `<button type="button" class="sy-help" data-bkhelp="${g.k}" aria-label="${g.lab} 기준">?</button>`
        + `<button type="button" class="ic-btn pr-bgf${open?' open':''}" data-bkfold="${g.k}" title="${open?'접기':'펼치기'}" aria-label="${open?'접기':'펼치기'}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button></div>`;
      if(!open) return `<div class="pr-bg">${head}</div>`;
      const body = g.upd
        ? `<table class="pr-it pr-bkt pr-bku"><thead><tr><th class="ck"></th><th>줄</th><th>엑셀 이름 직위</th><th>엑셀 매체</th><th>이미 있는 기자 · 겹친 칸</th><th>바뀌는 칸 (지금 → 새 값)</th><th>다른 사유</th></tr></thead><tbody>`
          + L.map(([o,i])=>`<tr class="${o.on?'':'skip'}">${ck(o,i)}<td>${o.n}</td><td>${esc([o.v.name, o.v.pos].filter(Boolean).join(' '))}</td><td>${esc(o.v.media)}</td><td>${esc(who(o.ex))}<div class="pr-bkwhy">${esc(o.exWhy)} 같음</div></td>`
            + `<td class="pr-dfs">${o.D.map(d=>bkDf(d, d.k===g.k)).join('')}</td><td class="pr-st">${o.rs.filter(k=>k!==g.k).map(k=>`<span class="pr-tag dup">${BK_RSK[k].lab}</span>`).join(' ')}</td></tr>`).join('') + `</tbody></table>`
        : `<table class="pr-it pr-bkt"><thead><tr>${g.can ? '<th class="ck"></th>' : ''}<th>줄</th>${g.k==='new' ? '' : '<th>사유</th>'}${BK_COLS.map(([,l])=>`<th>${l}</th>`).join('')}</tr></thead><tbody>`
          + L.map(([o,i])=>`<tr class="${o.on || !g.can ?'':'skip'}">${g.can ? ck(o,i) : ''}<td>${o.n}</td>${g.k==='new' ? '' : `<td class="pr-st">${esc(o.why)}</td>`}${BK_COLS.map(([k])=>`<td>${esc(o.v[k])}</td>`).join('')}</tr>`).join('') + `</tbody></table>`;
      return `<div class="pr-bg open">${head}<div class="pr-bgb">${body}</div></div>`; }).join('');
    B.querySelectorAll('[data-bkg]').forEach(x=>{ const L=bk.rows.filter(o=>bkGk(o)===x.dataset.bkg), n=L.filter(o=>o.on).length; x.indeterminate = n>0 && n<L.length; });
    B.querySelectorAll('[data-bkhelp]').forEach(x=>{ const g=BK_G.find(y=>y.k===x.dataset.bkhelp); SY.help(x, ()=>g.q); });
    go.textContent = !P.length ? '등록' : [nNew ? `새로 ${nNew}명` : '', nUpd ? `고침 ${nUpd}명` : ''].filter(Boolean).join(' · ') + ' 저장'; go.disabled=!P.length; go.classList.toggle('dirty', P.length>0); }
  async function bkGo(){ const P=bkPick(); if(!P.length) return; const go=$('#bkGo'); go.disabled=true; let n=0;
    try{ let ord=rows.reduce((m,r)=>Math.max(m, +r.ord||0), 0)+1;
      const L=P.filter(o=>o.st==='new').map(({v})=>({list:'직접 추가', cat:v.cat || catOf(v.media), media:v.media, name:[v.name, v.pos].filter(Boolean).join(' '), pos:'', phone:v.phone, email:v.email, memo:v.memo, beat:v.beat, ord:ord++}))   // 직위는 「이름 / 직위」 칸에 이름 뒤로 (수정 창과 같은 칸)
        .concat(P.filter(o=>o.st==='upd').map(o=>({...o.ex, ...o.ch, _arts:undefined, _artsRaw:undefined})));   // 고칠 것 = 이미 있는 줄에 바꿀 칸만 덮음 (사유원 기사 · 근거 기사 · 별표는 그대로)
      for(let i=0;i<L.length;i+=500){ const part=L.slice(i, i+500); go.textContent=`저장 중… ${i}/${L.length}`; await save(part, '엑셀로 한꺼번에 등록'); n+=part.length; }
      bk=null; BM.hidden=true; await load(true); const a=P.filter(o=>o.st==='new').length; toast([a ? `새로 ${a}명` : '', P.length-a ? `고침 ${P.length-a}명` : ''].filter(Boolean).join(' · ')+' 저장했습니다.', 3500); }
    catch(e){ $('#bkErr').textContent=`저장하다 멈췄습니다 (${n}명 저장함) — 다시 올려 확인해 주세요.`; await load(true); bk=null; bkPaint(); } }
  async function bkClose(){ if(BM.hidden) return; if(bkPick().length && !(await SY.yes('등록하지 않은 기자가 있습니다. 닫을까요?', '닫기'))) return; BM.hidden=true; bk=null; }
  $('#bulkBtn').onclick=()=>{ bk=null; $('#bkErr').textContent=''; bkPaint(); BM.hidden=false; setTimeout(()=>BM.querySelector('section').focus(), 0); };
  BM.querySelector('.win-x').onclick=bkClose;
  BM.addEventListener('keydown', e=>{ if(e.key==='Escape' && $('#askModal').hidden){ e.stopPropagation(); bkClose(); } });
  $('#bkTpl').onclick=bkTemplate; $('#bkGo').onclick=bkGo;
  $('#bkFile').addEventListener('change', e=>{ const f=e.target.files[0]; e.target.value=''; bkRead(f); });
  BM.addEventListener('change', e=>{ const t=e.target;
    if(t.dataset.bkg){ bk.rows.forEach(o=>{ if(bkCan(o) && bkGk(o)===t.dataset.bkg) o.on=t.checked; }); bkPaint(); return; }   // 묶음 전체 켜기 · 끄기
    if(t.dataset.bk!=null){ bk.rows[+t.dataset.bk].on=t.checked; bkPaint(); } });
  BM.addEventListener('click', e=>{ const f=e.target.closest('[data-bkfold]'); if(!f || !bk) return; const k=f.dataset.bkfold; bk.open.has(k) ? bk.open.delete(k) : bk.open.add(k); bkPaint(); });   // 묶음 접고 펴기
  SY.help($('#bkHelp'), BK_HELP);
  SY_TABWIN.bind(BM.querySelector('section'), {full:true});   // 묶음을 접고 펴도 창 윗변 그대로 (헌법 스물여덟 6 · 단체예약 목록과 같음)
  const bkSec=BM.querySelector('section');
  ['dragenter','dragover'].forEach(ev=>bkSec.addEventListener(ev, e=>{ if(![...(e.dataTransfer?.types||[])].includes('Files')) return; e.preventDefault(); bkSec.classList.add('pr-bkon'); }));
  ['dragleave','drop'].forEach(ev=>bkSec.addEventListener(ev, e=>{ if(ev==='dragleave' && bkSec.contains(e.relatedTarget)) return; bkSec.classList.remove('pr-bkon'); }));
  bkSec.addEventListener('drop', e=>{ const f=e.dataTransfer?.files?.[0]; if(!f) return; e.preventDefault(); bkRead(f); });

  // ---------- 「사유원 기사」 창 (표의 숫자를 누르면 · 2026-12-17 운영팀 「팝업으로 · 여러 개를 동시에 · 양방향」) ----------
  //  왼쪽 = 고른 기사(js/presslib.js 기사 보기 칸 · 원본 기본) · 오른쪽 = 그 기자의 기사 카드 모두(날짜 · 매체 · 제목 칸 · 상 · 중 · 하 · 삭제) — 카드를 누르면 왼쪽이 그 기사
  //  「저장」 = 고친 카드만: 제목 → 그 기사가 달린 기자들의 arts(pressSave) · 판단 → 기사 판단 imps(pressNewsSet · 사유원 기사 판단 창과 같은 값) · 삭제 → 판단 del(사유원 기사 화면의 삭제와 같음 · 확인 창)
  //  두 화면이 같은 자료(press 표 arts · kv pressnews)를 쓰고 바뀜 알림(SY.live)으로 서로 다시 받음 → 한쪽에서 고치면 다른 쪽에도
  const AR=$('#artModal'), AV=SY_PRESS.viewer({frame:$('#aFrame'), msg:$('#aMsg'), open:$('#aOpen'), host:$('#aHost')});
  let aRow=null, aSel='', aEd=new Map();   // aEd = 기사 주소 → {t, imp} 고친 값 (저장 전)
  const aList = () => (artMap().get(aRow && aRow.id)||[]);
  const aCur = a => ({t:(aEd.get(a.u)||{}).t ?? a.t, imp:(aEd.get(a.u)||{}).imp ?? (a.st==='on' ? a.imp : (a.imp||''))});
  const aDirtyNow = () => !AR.hidden && [...aEd.entries()].some(([u, e])=>{ const a=aList().find(x=>x.u===u); return a && ((e.t!=null && e.t.trim()!==a.t) || (e.imp!=null && e.imp!==(a.imp||''))); });
  const arDirty = () => $('#aSave').classList.toggle('dirty', aDirtyNow());
  function artPaint(){ if(!aRow) return; const L=aList();
    $('#artTitle').textContent=`${aRow.name||''}${aRow.name && aRow.media ? ' · ' : ''}${aRow.media||''} — 사유원 기사 ${L.length}건`;
    if(!L.length){ $('#aList').innerHTML='<p class="empty">사유원 기사가 없습니다.</p>'; AV.stop(); return; }
    if(!L.some(a=>a.u===aSel)){ aSel=L[0].u; AV.read(L[0]); }
    $('#aList').innerHTML=L.map(a=>{ const c=aCur(a);
      return `<div class="pr-acard${a.u===aSel?' sel':''}" data-au="${esc(a.u)}"><div class="pr-ac-top"><span>${esc(a.d ? SY.dateDisp(a.d) : '')}</span><span>${esc(a.m||'')}</span><span class="sp"></span><a class="btn sm" href="pressart.html?who=${encodeURIComponent(aRow.id)}&open=${encodeURIComponent(a.u)}">수정하기</a></div>`
        + `<input class="pr-ac-t" value="${esc(c.t)}" aria-label="제목" data-ime="ko" autocomplete="off">`
        + `<div class="pr-ac-j" role="group" aria-label="판단">${SY_PRESS.IMPS.concat(['del']).map(v=>`<button type="button" class="btn sm${c.imp===v?' primary':''}" data-imp="${v}" aria-pressed="${c.imp===v}">${v==='del'?'삭제':v}</button>`).join('')}</div></div>`; }).join('');
    arDirty(); }
  function artOpen(id){ const r=rows.find(x=>x.id===id); if(!r) return; aRow=r; aSel=''; aEd=new Map(); openM(AR); artPaint(); AR.querySelector('section').focus(); }
  async function artClose(sure){ if(AR.hidden) return; if(sure!==true && aDirtyNow() && !(await SY.yes('저장하지 않은 수정이 있습니다. 닫을까요?', '닫기'))) return;   // 고친 채 닫으면 묻기 (2026-12-28 QA)
    AR.hidden=true; AV.stop(); aRow=null; aEd=new Map(); $('#aSave').classList.remove('dirty'); }
  document.addEventListener('click', e=>{ const b=e.target.closest && e.target.closest('[data-arts]'); if(b) artOpen(b.dataset.arts); });
  AR.addEventListener('input', e=>{ const c=e.target.closest('.pr-acard'); if(c && e.target.classList.contains('pr-ac-t')){ const o=aEd.get(c.dataset.au)||{}; o.t=e.target.value; aEd.set(c.dataset.au, o); arDirty(); } });
  AR.addEventListener('click', e=>{ const c=e.target.closest('.pr-acard'); if(!c) return; const u=c.dataset.au, a=aList().find(x=>x.u===u); if(!a) return;
    const j=e.target.closest('[data-imp]');
    if(j){ const o=aEd.get(u)||{}, now=aCur(a).imp; o.imp = now===j.dataset.imp ? '' : j.dataset.imp; aEd.set(u, o); }   // 누르면 고름(초록) · 다시 누르면 풂 — 「저장」 때 저장 (사유원 기사 판단 창과 같음)
    if(u!==aSel && !e.target.closest('input,a')){ aSel=u; AV.read(a); }
    if(j || u===aSel){ const y=$('#aList').scrollTop; artPaint(); $('#aList').scrollTop=y; } });
  let aDown=false; AR.addEventListener('mousedown', e=>{ aDown = e.target===AR; });
  AR.addEventListener('click', e=>{ if(e.target.closest('.win-x') || (e.target===AR && aDown)) artClose(); });   // 바깥을 눌러도 닫힘 (사유원 기사 판단 창과 같음)
  AR.addEventListener('keydown', e=>{ if(e.key==='Escape' && $('#askModal').hidden) artClose(); });
  $('#aSave').onclick=()=>{ if(!aRow) return; const L=aList(), T=[], J=[], D=[];
    aEd.forEach((e, u)=>{ const a=L.find(x=>x.u===u); if(!a) return; if(e.t!=null && e.t.trim() && e.t.trim()!==a.t) T.push([a, e.t.trim()]); if(e.imp!=null && e.imp!==(a.imp||'')) (e.imp==='del' ? D : J).push([a, e.imp]); });
    if(!T.length && !J.length && !D.length){ artClose(true); return; }
    const go = async () => { const B=$('#aSave'); B.disabled=true; st('저장 중…','wait');
      try{ const by=new Map();   // 제목 = 그 기사가 달린 기자들의 arts 안 제목
        T.forEach(([a, t])=>a.who.forEach(w=>{ const r=rows.find(x=>x.id===w.id); if(!r) return; const A=by.get(r.id) || artsOf(r).map(x=>({...x})); A.forEach(x=>{ if(x.u===a.u) x.t=t; }); by.set(r.id, A); }));
        const out=[...by.entries()].map(([id, A])=>{ const r=rows.find(x=>x.id===id); return {...r, beat:undefined, beatsrc:undefined, _arts:undefined, _artsRaw:undefined, arts:JSON.stringify(A)}; });
        if(out.length){ await SY.call({action:'pressSave', rows:out}); out.forEach(o=>{ const r=rows.find(x=>x.id===o.id); if(r){ r.arts=o.arts; delete r._arts; } }); }
        for(const [a, v] of J) await SY.call({action:'pressNewsSet', imp:{u:a.u, v}});
        for(const [a] of D) await SY.call({action:'pressNewsSet', ...((a.id||a.cid) ? {id:a.id||a.cid, st:'del'} : {}), imp:{u:a.u, v:'del'}});
        st(`저장됨 ${new Date().toTimeString().slice(0,5)}`,'ok'); aEd=new Map(); await loadNews(); render(); artPaint(); toast('저장했습니다.'); }
      catch(e){ st('저장 못 함','bad'); toast(e.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다: '+(e.code||e.message), 4000); }
      finally{ B.disabled=false; } };
    D.length ? SY_ask(`${D.length}건을 삭제할까요? (사유원 기사 목록에서 빠집니다)`, '삭제', go) : go(); };

  // ---------- 「기사 구분 채우기」 (2026-12-17 운영팀 「AI 대기를 한꺼번에 시키는 버튼」) ----------
  //  「AI 대기」 기자 가운데 자동 짐작(js/presslib.js guess — 직위 · 같은 기자 · 같은 매체 · 매체 이름 · 같은 회사 메일)이 되는 기자의 기사 구분을 그 값으로 저장 · 근거가 없는 기자는 그대로 AI 대기
  //  2026-12-17 운영팀 「AI 대기를 모두 확인하고 모르겠으면 확인 필요로」 → 근거가 없는 기자는 「확인 필요」로 저장(사람이 직접 확인) · 그래서 누르고 나면 AI 대기가 남지 않음
  //  2026-12-30 운영팀 「기자 구분 검토」: 단추 이름 「기자 구분 검토」 · 누르면 「AI 대기만」(위 규칙으로 바로 채움 · 예전 「기자 구분 채우기」 그대로) / 「전체 검토」(아래 검토 창) 를 고름
  //  2026-12-31 매체 구분 AI 대기: 같은 매체 기자가 있어 「자동」 인 기자는 그 매체 구분도 함께 저장 · 짐작이 없는 기자는 그대로 AI 대기(예약 작업이 판단 · 「확인 필요」 로 바꾸지 않음)
  const aiTargets = () => { guessAll(); return rows.filter(r=>SY_PRESS.waiting(r) || catGuess(r)); };
  function aiFill(){ const T=aiTargets(), W=T.filter(r=>SY_PRESS.waiting(r)), P=W.filter(r=>G.get(r.id)), N=W.length-P.length, C=T.filter(r=>catGuess(r));
    if(!T.length){ toast('AI 대기 기자가 없습니다.'); return; }
    const parts=[P.length ? `<b>${P.length}명</b>은 기자 구분을 채우고` : '', N ? `<b>${N}명</b>은 「확인 필요」로` : '', C.length ? `<b>${C.length}명</b>은 매체 구분을 채워` : ''].filter(Boolean);
    SY_ask(`AI 대기 <b>${T.length}명</b>을 확인합니다 — ${parts.join(' · ')} 저장할까요?`, '채우기', async()=>{
      const B=$('#beatFill'); B.disabled=true;
      try{ const L=T.map(r=>{ const g=G.get(r.id), w=SY_PRESS.waiting(r); return {...r, beat:w ? (g ? g.b : '확인 필요') : r.beat, cat:effCat(r), beatsrc:r.beatsrc||'', _arts:undefined, _artsRaw:undefined}; });
        for(let i=0;i<L.length;i+=200) await save(L.slice(i, i+200), '기자 구분 채우기');
        L.forEach(o=>{ const r=rows.find(x=>x.id===o.id); if(r){ r.beat=o.beat; r.cat=o.cat; } }); render(); toast([P.length ? `${P.length}명 채움` : '', N ? `${N}명 확인 필요` : '', C.length ? `매체 구분 ${C.length}명 채움` : ''].filter(Boolean).join(' · '), 3500); }
      catch(_){} finally{ B.disabled=false; } }); }

  // ---------- 기자 구분 검토 (2026-12-30 · 운영팀 「근거기사 업데이트로 기자 구분이 바뀌는 사람을 검토 · 검토 결과를 보여줘서 결정 · 6개월에 한 번 · 공통 업무에」) ----------
  //  전체 검토 = 이 PC 의 Claude 가 기자마다 최근 기사를 찾아 읽고 구분을 제안(tools/press-review.ps1 → 서버 pressReviewPut · kv pressreview) — 6개월마다 저절로 · 이 창의 「전체 검토」 요청으로도
  //  창: 고르기(AI 대기만 · 전체 검토 · 근거 기사 없는 기자만) → 결과가 있으면 바뀌는 기자만 줄마다 「바꾸기 · 그대로」 → 저장(pressReviewSet · 바꾸기는 기자 구분 · 근거 기사만 · 수정일 그대로)
  //  결과가 남아 있는 동안 첫 화면 공통 업무 「기자 구분 검토 n명」(SY_AUTO pressrev · 누르면 press.html?review=1)
  const RM=$('#revModal'); let rv=null, rvPick=new Map();   // rv = 서버 pressReview 결과 · rvPick = 기자 id → 'ok' | 'no'
  const rvLeft = () => rv ? rv.items.filter(x=>!x.st && rows.some(r=>r.id===x.id)) : [];
  const rvDay = s => SY.atYmd(s||'');
  const noSrc = () => rows.filter(r=>!String(r.beatsrc||'').split('\n').some(u=>/^https?:\/\//.test(u.trim())));   // 근거 기사가 하나도 없는 기자 (2026-12-30)
  const rvTags = s => String(s||'').split(',').map(b=>b.trim()).filter(Boolean).map(b=>`<span class="pr-bt${b==='확인 필요'?' chk':''}">${esc(b)}</span>`).join('');
  function rvPaint(view){ const L=rvLeft(), W=aiTargets().length, res = view==='res' && L.length>0;
    $('#revPick').hidden=res; $('#revRes').hidden=!res; RM.querySelector('.pr-revwin').classList.toggle('res', res);
    if(!res){ const rq=rv && rv.req, rqS=rq && rq.mode==='nosrc';
      $('#revAiN').textContent=`${W}명`; $('#revAllN').textContent = L.length ? `결과 ${L.length}명` : rq && !rqS ? `요청함 · ${rvDay(rq.at)}` : `${rows.length}명`;
      $('#revSrcN').textContent = rqS ? `요청함 · ${rvDay(rq.at)}` : `${noSrc().length}명`;
      $('#revSum').textContent = [rv && rv.run ? `마지막 전체 검토 ${rvDay(rv.run.at)}` : '', rv && rv.srun ? `근거 기사 찾기 ${rvDay(rv.srun.at)}` : '', rv && rv.crun ? `매체 구분 판단 ${rvDay(rv.crun.at)}` : ''].filter(Boolean).join(' · '); $('#revGo').hidden=true; return; }
    const B=new Map(rows.map(r=>[r.id, r])), n=rvPick.size;
    const lastAt=[rv.run, rv.srun, rv.crun].map(o=>(o && o.at)||'').sort().pop(); $('#revSum').textContent=`${rvDay(lastAt)} 검토 · 바뀔 기자 ${L.length}명`;
    $('#revBody').innerHTML = `<table class="pr-t pr-rvt"><thead><tr><th>이름 직위</th><th>매체</th><th>지금 구분</th><th>제안</th><th>매체 구분</th><th>근거</th><th class="c-rvact"><div class="sy-seg" role="group" aria-label="모두"><button type="button" data-rvall="ok" aria-pressed="false">모두 바꾸기</button><button type="button" data-rvall="no" aria-pressed="false">모두 그대로</button></div></th></tr></thead><tbody>`
      + L.map(x=>{ const r=B.get(x.id), p=rvPick.get(x.id)||'', src=String(x.src||'').split('\n').filter(Boolean);
        return `<tr data-rv="${esc(x.id)}"><td>${esc(r.name||'')}</td><td>${esc(r.media||'')}</td><td>${beatTags(r)}</td><td>${x.to ? rvTags(x.to) : '<span class="pr-rvsame">그대로</span>'}</td><td>${x.cto ? `<span class="pr-bt" title="매체 구분 제안">${esc(x.cto)}</span>` : catTag(r)}</td>`
          + `<td class="pr-rvwhy"><span>${esc(x.why||'')}</span>${src.map((u,i)=>`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer" title="${esc(u)}">기사 ${i+1}</a>`).join('')}</td>`
          + `<td class="c-rvact"><div class="sy-seg" role="group" aria-label="이 기자"><button type="button" data-rvp="ok" aria-pressed="${p==='ok'}">바꾸기</button><button type="button" data-rvp="no" aria-pressed="${p==='no'}">그대로</button></div></td></tr>`; }).join('') + `</tbody></table>`;
    const go=$('#revGo'); go.hidden=false; go.disabled=!n; go.textContent = n ? `${n}명 저장` : '저장'; go.classList.toggle('dirty', n>0); }
  async function rvLoad(){ const j=await SY.callRaw({action:'pressReview'}); if(!j || !j.ok) throw Object.assign(new Error((j && j.error) || 'fail'), {code:j && j.error}); rv={...j, items:j.items||[]}; return rv; }
  async function revOpen(view){ rvPick=new Map(); $('#revErr').textContent=''; rvPaint(view); RM.hidden=false;
    try{ await rvLoad(); rvPaint(view); }catch(e){ $('#revErr').textContent = e.code==='bad_action' ? '서버(Cloudflare)를 새 코드로 올려야 전체 검토를 쓸 수 있습니다.' : '검토 결과를 불러오지 못했습니다.'; }
    setTimeout(()=>RM.querySelector('section').focus(), 0); }
  async function revClose(){ if(RM.hidden) return; if(rvPick.size && !(await SY.yes('저장하지 않은 수정이 있습니다. 닫을까요?', '닫기'))) return; RM.hidden=true; rvPick=new Map(); }
  RM.querySelector('.win-x').onclick=revClose;
  RM.addEventListener('keydown', e=>{ if(e.key==='Escape' && $('#askModal').hidden){ e.stopPropagation(); revClose(); } });
  $('#beatFill').onclick=()=>revOpen('pick');
  $('#revAi').onclick=()=>{ RM.hidden=true; aiFill(); };
  $('#revAll').onclick=async()=>{ if(rvLeft().length){ rvPaint('res'); return; }
    if(rv && rv.req && rv.req.mode!=='nosrc'){ if(!(await SY.yes(`${rvDay(rv.req.at)} ${rv.req.by||''} 님이 요청한 전체 검토가 아직 끝나지 않았습니다. 요청을 거둘까요?`, '요청 거두기'))) return;
      try{ const j=await SY.call({action:'pressReviewReq', off:1}); rv={...rv, ...j}; rvPaint('pick'); toast('요청을 거뒀습니다.'); }catch(e){ toast('요청을 거두지 못했습니다.'); } return; }
    if(!(await SY.yes(`기자 ${rows.length}명 모두의 기자 구분 검토를 요청할까요?`, '전체 검토 요청'))) return;
    try{ const j=await SY.call({action:'pressReviewReq'}); rv={...(rv||{items:[]}), ...j}; rvPaint('pick'); toast('전체 검토를 요청했습니다.', 3500); }
    catch(e){ toast(e.code==='bad_action' ? '서버(Cloudflare)를 새 코드로 올려야 요청할 수 있습니다.' : '요청하지 못했습니다.'); } };
  //  근거 기사 없는 기자만 (2026-12-30 운영팀 「근거기사 없는 사람은 근거기사 찾기」): 요청(mode nosrc) → 이 PC 의 Claude 가 그 기자들만 기사를 찾아 근거 기사를 채움(구분이 달라 보이면 결과 표에) · 전체 검토는 모두의 근거 기사를 다시 찾음
  $('#revSrc').onclick=async()=>{ const rq=rv && rv.req;
    if(rq && rq.mode!=='nosrc'){ toast('전체 검토 요청에 함께 들어 있습니다.'); return; }
    if(rq){ if(!(await SY.yes(`${rvDay(rq.at)} ${rq.by||''} 님이 요청한 근거 기사 찾기가 아직 끝나지 않았습니다. 요청을 거둘까요?`, '요청 거두기'))) return;
      try{ const j=await SY.call({action:'pressReviewReq', off:1}); rv={...rv, ...j}; rvPaint('pick'); toast('요청을 거뒀습니다.'); }catch(e){ toast('요청을 거두지 못했습니다.'); } return; }
    const n=noSrc().length; if(!n){ toast('근거 기사가 없는 기자가 없습니다.'); return; }
    if(!(await SY.yes(`근거 기사가 없는 기자 ${n}명의 근거 기사 찾기를 요청할까요?`, '근거 기사 찾기 요청'))) return;
    try{ const j=await SY.call({action:'pressReviewReq', mode:'nosrc'}); rv={...(rv||{items:[]}), ...j}; rvPaint('pick'); toast('근거 기사 찾기를 요청했습니다.', 3500); }
    catch(e){ toast(e.code==='bad_action' ? '서버(Cloudflare)를 새 코드로 올려야 요청할 수 있습니다.' : '요청하지 못했습니다.'); } };
  RM.addEventListener('click', e=>{ const b=e.target.closest('[data-rvp],[data-rvall]'); if(!b) return;
    if(b.dataset.rvall){ rvLeft().forEach(x=>rvPick.set(x.id, b.dataset.rvall)); }
    else { const id=b.closest('[data-rv]').dataset.rv, v=b.dataset.rvp; if(rvPick.get(id)===v) rvPick.delete(id); else rvPick.set(id, v); }
    rvPaint('res'); });
  $('#revGo').onclick=async()=>{ if(!rvPick.size) return; const ok=[], no=[]; rvPick.forEach((v, id)=>(v==='ok' ? ok : no).push(id)); const B=$('#revGo'); B.disabled=true;
    try{ const j=await SY.call({action:'pressReviewSet', ok, no}); rv={...j, items:j.items||[]}; rvPick=new Map();
      rv.items.filter(x=>x.st==='ok' && ok.includes(x.id)).forEach(x=>{ const r=rows.find(o=>o.id===x.id); if(r){ if(x.to) r.beat=x.to; if(x.cto && !String(r.cat||'').trim()) r.cat=x.cto; if(x.src) r.beatsrc=x.src; } }); render();
      toast(`${ok.length}명 바꿈 · ${no.length}명 그대로`, 3500); if(rvLeft().length) rvPaint('res'); else RM.hidden=true; }
    catch(e){ toast(e.code==='bad_action' ? '서버(Cloudflare)를 새 코드로 올려야 저장할 수 있습니다.' : '저장하지 못했습니다.'); B.disabled=false; } };

  // ---------- 「새 기사」 창은 없앰 (2026-12-15 · 판단전 기사는 사유원 기사 화면 맨 위에) ----------
  //  오늘 아직 뉴스를 안 찾았으면(stale) 이 화면을 열 때도 서버가 찾게 함 (예전 창이 하던 것) · 예전 주소 press.html?news=1 → pressart.html?st=new (press.html 머리)
  const loadNews = async () => { const j=await SY_PRESS.news(); if(j){ news=j; render(); if(!AR.hidden) artPaint(); } SY_PRESS.scan(j, ()=>loadNews()); };

  load().then(async()=>{ const op=new URLSearchParams(location.search).get('open'); if(op) openEdit(op); if(new URLSearchParams(location.search).has('review')) revOpen('res');   // 공통 업무 「기자 구분 검토」 → press.html?review=1 (2026-12-30)   // 「사유원 기사」 화면의 기자 이름(press.html?open=id) → 그 기자의 수정 창
    await loadNews(); });
  SY.live.onRev(()=>{ if(EM.hidden && AM.hidden && !aDirtyNow()){ load(true).then(()=>{ if(!AR.hidden) artPaint(); }); loadNews(); } });   // 사유원 기사 화면에서 판단 · 제목을 바꾸면 여기도 (2026-12-17 · 「사유원 기사」 창은 저장 안 한 수정이 없을 때만 다시 그림)   // 다른 컴퓨터에서 바뀌면 바로 (창이 열려 있으면 다음에)
})();
