// ===== 홍보 보조 › 사유원 기사 (pressart.html · 2026-12-07) — 사유원에 대해 쓴 기사를 한 표에 모아 보고 · 줄을 누르면 기사 열기 + 그 줄에 「등록 · 삭제」 · 상태 = 판단전 · 등록 · 삭제(안 보임) =====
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
  const user = SY.user() || {}; $('#me').innerHTML = user.name ? `<b>${esc(user.name)}</b>` : '';
  const st = SY.saveSt, toast = (m, ms=2600) => SY.toast(m, ms);
  const ST = {on:['등록','new'], new:['판단전','dup']}, IMPC = {상:'i1', 중:'i2', 하:'i3'};   // 2026-12-16 판단 = 상 · 중 · 하(등록 + 중요도) · 삭제 — 줄의 상태는 판단전 또는 상 · 중 · 하   // 상태는 셋 — 판단전 · 등록 · 삭제(서버 del · 예전 「아님」 no 도 삭제로 봄 · 이 화면에 안 나옴) (2026-12-15 운영팀)   // 이름표 모양은 기자 리스트와 같은 것(css/press.css .pr-tag)
  let news=null, whoF=new URLSearchParams(location.search).get('who')||'';   // whoF = 기자 리스트의 「기사 n」 에서 온 기자 하나만 (2026-12-15)
  let arts=[], rows=[], loaded=false, limit=400, sortS=null, sel=sessionStorage.getItem('sy_pa_sel')||'';   // sel = 지금 연 기사 주소 (2026-12-15)   // sortS = 열 제목 정렬 (2026-12-15)

  // 다시 받기가 겹치면 하나로 (2026-12-16): 받는 중에 또 부르면(바뀜 알림 · 저장 뒤) 끝난 뒤 한 번만 더 — 예전에는 저장 한 번에 전체를 두세 번 받았음
  let loading=null, again=false;
  async function load(quiet){ if(loading){ again=true; return loading; } loading=load0(quiet); try{ await loading; } finally{ loading=null; if(again){ again=false; load(true); } } }
  async function load0(quiet){ if(!quiet) st('불러오는 중…','wait');
    if(!loaded) $('#body').innerHTML=SY.skel('table', 8, {cols:5, label:'기사를 불러오는 중', cls:['pa-d','pa-tt','c-media','c-name','pa-s']})   // 칸 class = 받은 뒤 줄과 같은 칸 모양 · 열 폭은 표가 고정(css/press.css pa-w-*);
    try{ const [p, n] = await Promise.all([SY.call({action:'pressList'}), SY_PRESS.news()]);   // 예전 서버면 찾아 둔 기사 없이 기자에게 달린 것만
      rows=p.items||[]; news=n; arts=SY_PRESS.merge(rows, n && n.items, n && n.imps);   // 모으는 셈은 js/presslib.js 한 곳 — 기자 리스트 탭의 숫자와 같게 (2026-12-15)
      const scan=SY_PRESS.scan(n, ()=>load(true)); if(scan) st('새 기사 찾는 중…','wait');   // 오늘 아직 안 찾았으면 서버가 찾게 함 (예전 기자 리스트 「새 기사」 창이 하던 것)
      const ms=[...new Set(arts.map(a=>a.m).filter(Boolean))].sort((a,b)=>a.localeCompare(b)), mv=$('#mSel').value;
      $('#mSel').innerHTML='<option value="">매체 전체</option>'+ms.map(m=>`<option${m===mv?' selected':''}>${esc(m)}</option>`).join('');
      const at=n && n.at ? new Date(n.at) : null; $('#lastScan').textContent = at && !isNaN(at) ? '마지막 검색 '+at.toLocaleString('ko-KR', {month:'numeric', day:'numeric', hour:'2-digit', minute:'2-digit', hour12:false}) : '';   // 단추 옆에 늘 보임 (2026-12-15 운영팀 「누를지 말지 판단하게」)
      loaded=true; if(!scan) st(n && n.err ? '찾지 못한 곳이 있음 — 잠시 뒤 「기사 검색하기」' : '', n && n.err ? 'bad' : ''); render(); }
    catch(e){ st(e.code==='bad_key' ? SY.authFail() : e.code==='bad_action' ? '서버(Cloudflare)를 새 코드로 올려야 쓸 수 있습니다' : '불러오지 못함 — 잠시 뒤 다시', 'bad'); if(!loaded) $('#body').innerHTML='<tr><td class="empty" colspan="5">불러오지 못했습니다.</td></tr>'; } }

  function filtered(){ const q=$('#q').value.trim(), s=$('#stSel').value, m=$('#mSel').value;
    let L=arts.filter(a=>(!s || (s==='new' ? a.st==='new' : a.st==='on' && a.imp===s)) && (!m || a.m===m) && (!whoF || a.who.some(w=>w.id===whoF)));
    if(q) L=L.map(a=>[SY.fuzzy([a.t, a.m, a.whoT].join(' '), q), a]).filter(x=>x[0]).sort((x,y)=>y[0]-x[0]).map(x=>x[1]);
    if(sortS) L=L.slice().sort(SY_SORT.cmp(sortS, (a,k)=>k==='st' ? stRank(a) : a[k], {d:'date'}));   // 열 제목 정렬 · 같은 값은 지금 순서 그대로 (2026-12-15)
    return sortS && sortS.k==='st' ? L : L.slice().sort((a,b)=>(b.st==='new')-(a.st==='new')); }   // 판단전은 늘 맨 위 (2026-12-15 운영팀) — 상태 열 제목으로 정렬할 때만 그 순서대로
  SY_SORT.bind($('#head'), ()=>sortS, s=>{ sortS=s; limit=400; render(); });
  const stLab = a => a.st==='on' && a.imp ? a.imp : ST[a.st][0], stRank = a => a.st==='on' && a.imp ? 1+SY_PRESS.IMPS.indexOf(a.imp) : a.st==='on' ? 4 : 0;   // 정렬 = 판단전 → 상 → 중 → 하
  const tag = a => `<span class="pr-tag ${a.st==='on' && a.imp ? 'pa-imp '+IMPC[a.imp] : ST[a.st][1]}">${esc(stLab(a))}</span>`;   // 줄의 단추(등록 · 삭제 · 바로가기)는 없앰 — 줄을 누르면 판단 창 (2026-12-16 운영팀)
  // 기자 하나만 보기 칩 (기자 리스트의 「기사 n」 → pressart.html?who=id · 2026-12-15)
  function head(){ const r=whoF && rows.find(x=>x.id===whoF); $('#whoChip').hidden=!whoF; if(whoF) $('#whoChip').innerHTML=`<span>기자 <b>${esc(r ? r.name||r.media||'' : '')}</b>${r && r.name && r.media ? ' '+esc(r.media) : ''}</span><button type="button" class="pa-chipx" data-whox title="모든 기자" aria-label="기자 거르기 풀기">×</button>`; }
  function render(){ const L=filtered(); head();
    $('#sum').textContent = loaded ? `${L.length}건` : '';
    $('#body').innerHTML = L.length ? L.slice(0, limit).map(a=>`<tr class="pr-r${a.u===sel?' sel':''}" data-u="${esc(a.u)}" tabindex="0"><td class="pa-d">${esc(a.d ? SY.dateDisp(a.d) : '')}</td><td class="pa-tt">${esc(a.t||'(제목 없음)')}</td><td class="c-media">${esc(a.m)}</td><td class="c-name">${a.who.length ? a.who.map(w=>`<a class="pa-wl" href="press.html?open=${encodeURIComponent(w.id)}" title="기자 리스트에서 보기">${esc(w.name||w.media||'(이름 없음)')}</a>`).join(', ') : esc(a.whoT)}</td><td class="pa-s">${tag(a)}</td></tr>`).join('')
      : `<tr><td class="empty" colspan="5">${loaded && !arts.length ? '모아 둔 사유원 기사가 없습니다.' : '찾는 기사가 없습니다.'}</td></tr>`;
    $('#more').innerHTML = L.length>limit ? `<button type="button" class="btn sm" id="moreBtn">더 보기 (${L.length-limit}건 남음)</button>` : ''; }

  // ---------- 기사 고치기 창 (줄을 누르면 · 2026-12-08 · 2026-12-09 기자 칸) ----------
  //  기자 칸 = 기자 리스트(press.html)와 이어짐: 기자를 찾아 고르면(또는 새 기자로) 저장할 때 그 기자의 사유원 기사 목록(arts)에 이 기사가 들어가고 · 「빼기」 하면 그 기자의 목록에서 빠짐
  //  eWho = 저장하면 이 기사가 달려 있을 기자들 [{id, name, media}] (새 기자는 id 없이 · 저장할 때 리스트에 만들어짐)
  const M=$('#editModal'), F=$('#eForm'); let cur=null, orig='', eWho=[], eReg=false, jPick='', jPick0='';   // jPick = 판단 창에서 고른 판단(상 · 중 · 하 · del) — 「저장」을 눌러야 저장 (2026-12-17 운영팀)   // eReg = 「등록하기」로 연 창 (2026-12-15)
  const artsOf = r => { let a=[]; try{ a=JSON.parse(r.arts||'[]'); }catch(_){ a=[]; } return (Array.isArray(a)?a:[]).filter(x=>x && /^https?:\/\//.test(String(x.u||''))); };
  // 새 기자 칸 (2026-12-09): 이름 · 매체 · 휴대폰 · 이메일 + 매체 구분 · 직위 · 기사 구분 · 메모 — 매체 구분은 리스트에서 같은 매체의 기자가 가진 값(가장 많은 것)으로 저절로 채움(손으로 고치면 그대로 둠)
  const BEATS = SY_PRESS.BEATS, catOf = media => SY_PRESS.catOf(rows, media);   // 기사 구분 목록 · 매체 구분 짐작 = js/presslib.js 한 곳 (2026-12-15)
  // 기사 구분 자동 (2026-12-10 · 2026-12-15 근거를 늘려 js/presslib.js 한 곳으로): 짐작되면 「자동」 · 못 채우면 「AI 대기」 · 사람이 고르면 표시 없음
  const beatGuess = () => { const q=c=>(F.querySelector(c)||{}).value||''; return SY_PRESS.guess(rows, {media:q('.pn-nm'), pos:q('.pn-ns'), email:q('.pn-ne'), phone:q('.pn-np')}); };
  function tagPaint(){ const c=F.querySelector('.pn-nc'); if(!c) return; F.querySelector('.pn-ct').hidden=!c.dataset.auto; const any=!!F.querySelector('.pn-nb:checked'), au=any && !!F.querySelector('.pr-beats').dataset.auto, tg=F.querySelector('.pn-btg'); tg.hidden=any && !au; tg.textContent=au?'자동':'AI 대기'; tg.classList.toggle('chk', !au); }
  function catAuto(){ const c=F.querySelector('.pn-nc'), m=F.querySelector('.pn-nm'); if(!c || !m) return;
    if(!c.value || c.dataset.auto){ const v=catOf(m.value); c.value=v; if(v) c.dataset.auto='1'; else delete c.dataset.auto; }
    const bb=F.querySelector('.pr-beats'); if(!F.querySelector('.pn-nb:checked') || bb.dataset.auto){ const g=beatGuess(), v=g ? g.b : '', vs=g ? (g.bs||[g.b]) : []; F.querySelectorAll('.pn-nb').forEach(x=>{ x.checked = vs.includes(x.value); }); if(v) bb.dataset.auto='1'; else delete bb.dataset.auto; }
    tagPaint(); }
  function reps(q){ q=String(q||'').trim(); const a=cur, mk=r=>SY.fuzzy(r.media||'', a.m||''), has=new Set(eWho.map(w=>w.id)); const L=rows.filter(r=>!has.has(r.id));
    if(q) return L.map(r=>[SY.fuzzy([r.name, r.media].join(' '), q), r]).filter(x=>x[0]).sort((x,y)=>y[0]-x[0]).slice(0, 50).map(x=>x[1]);
    if(a.by){ const same=L.filter(r=>SY.key(r.name)===SY.key(a.by)).sort((x,y)=>mk(y)-mk(x)); if(same.length) return same.slice(0, 50); }
    return a.m ? L.map(r=>[mk(r), r]).filter(x=>x[0]===2).slice(0, 50).map(x=>x[1]) : []; }
  // 찾은 기자 = 표 (2026-12-16 운영팀 「이메일 · 전화번호도 · 단추가 아니라 표처럼」): 이름 · 매체 · 직위 · 이메일 · 전화번호 · 줄을 누르면(Enter) 그 기자를 닮 · 빈 값은 흐린 「-」 · 휴대폰은 이름 · 매체 두 열(이메일 · 전화는 이름 아래 작게)
  const cell = v => { v=String(v||'').trim(); return v ? esc(v) : '<span class="pn-nil">-</span>'; };
  const optsHTML = (R, q) => (R.length || q ? `<div class="pn-tw"><table class="pn-tbl"><thead><tr><th class="pn-c-n">이름</th><th class="pn-c-m">매체</th><th class="pn-c-p pn-c-x">직위</th><th class="pn-c-e pn-c-x">이메일</th><th class="pn-c-t pn-c-x">전화번호</th></tr></thead><tbody>`
      + (R.length ? R.map(r=>{ const sub=[r.email, r.phone].map(x=>String(x||'').trim()).filter(Boolean).join(' · ');
          return `<tr class="pn-o" data-pid="${esc(r.id)}" tabindex="0"><td><b>${esc(r.name||'(이름 없음)')}</b>${sub ? `<span class="pn-sub">${esc(sub)}</span>` : ''}</td><td>${cell(r.media)}</td><td class="pn-c-x">${cell(r.pos)}</td><td class="pn-c-x">${cell(r.email)}</td><td class="pn-c-x">${cell(r.phone)}</td></tr>`; }).join('')
        : `<tr><td class="empty" colspan="5">찾는 기자가 없습니다.</td></tr>`) + `</tbody></table></div>` : '')
    + `<div class="pn-add"><button type="button" class="btn sm" data-pnew>＋ 새 기자로 추가</button></div>`;
  const whoHTML = () => eWho.map((w,i)=>`<span class="pa-who"><span>${esc(w.name||'(이름 없음)')} <small>${esc(w.media||'')}${w.id?'':' · 새 기자'}</small></span><span class="pa-whob">${w.id ? SY.openIcon('target="_blank" rel="noopener noreferrer"', {href:'press.html?open='+encodeURIComponent(w.id), label:'기자 리스트에서 보기', sm:1}) : ''}<button type="button" class="btn sm" data-rm="${i}">빼기</button></span></span>`).join('');
  function whoPaint(q){ $('#eWho').innerHTML=whoHTML(); { const qq=q==null ? F.querySelector('.pn-q').value : q; F.querySelector('.pn-opts').innerHTML=optsHTML(reps(qq), String(qq||'').trim()); } F.querySelector('.pn-new').hidden=true; const s=$('#e_st'); if(s) s.closest('.pr-f').hidden=eWho.length>0; }
  const eVal = () => ({u:$('#e_u').value.trim(), t:$('#e_t').value.trim(), m:$('#e_m').value.trim(), d:$('#e_d').value||'', st:$('#e_st') ? $('#e_st').value : 'new'});
  const eKey = () => { const v=eVal(); return JSON.stringify([v.u, v.t, v.m, v.d, v.st, eWho.map(w=>w.id||JSON.stringify(w))]); };
  const eDirty = () => $('#eSave').classList.toggle('dirty', !!cur && (eKey()!==orig || jPick!==jPick0));
  // 판단 추천 (2026-12-17 운영팀 「사람들이 입력한 상중하를 보고 상 · 중 · 하 · 삭제 중 하나를 추천 · 단추에 윤곽선」)
  //   이미 판단한 기사(상 · 중 · 하 = 판단한 기사 · 삭제 = 지운 기사) 가운데 이 기사와 닮은 것을 찾아 그 판단으로 표를 모음
  //   닮음 = 제목 글자 두 개씩 묶음이 겹치는 정도(0~1) × 0.6 + 같은 매체 0.3 + 같은 기자 0.1 · 0.15 넘는 것 중 닮은 순 7개 · 닮음만큼 표 · 가장 많은 판단(표 합이 0.4 넘을 때만 · 판단한 기사가 5개 넘을 때만)
  const bg = t => { const x=String(t||'').toLowerCase().replace(/[^0-9a-z가-힣]/g,''), S=new Set(); for(let i=0;i<x.length-1;i++) S.add(x.slice(i,i+2)); return S; };
  let rcNow=null;
  const IMPL = v => v==='del' ? '삭제' : v;
  function judgePaint(){ const rc=rcNow && rcNow.v;
    $('#eJudge').innerHTML=SY_PRESS.IMPS.concat(['del']).map(v=>{ const on=jPick===v, r=rc===v;
      return `<button type="button" class="btn${on ? ' primary' : ''}${r ? ' pa-rec' : ''}" data-imp="${v}" aria-pressed="${on}"${r ? ` title="추천 · 비슷한 기사 ${rcNow.n}건 가운데 ${rcNow.k}건이 「${IMPL(v)}」"` : ''}>${IMPL(v)}</button>`; }).join(''); }
  function recOf(a){
    const L=arts.filter(x=>x.st==='on' && x.imp && x.u!==a.u).map(x=>({t:x.t, m:x.m, by:x.by, v:x.imp}));
    const I=news && news.imps || {}; (news && Array.isArray(news.items) ? news.items : []).forEach(x=>{ if(x.u!==a.u && (x.st==='del' || I[x.u]==='del')) L.push({t:x.t, m:x.m, by:x.by, v:'del'}); });
    if(L.length<5) return null;
    const A=bg(a.t), mm=SY_PRESS.mNorm ? SY_PRESS.mNorm(a.m) : a.m;
    const sc=L.map(x=>{ const B=bg(x.t); let n=0; A.forEach(k=>{ if(B.has(k)) n++; }); const j=A.size && B.size ? n/(A.size+B.size-n) : 0;
      return {v:x.v, s:j*0.6 + (a.m && (SY_PRESS.mNorm ? SY_PRESS.mNorm(x.m) : x.m)===mm ? 0.3 : 0) + (a.by && x.by===a.by ? 0.1 : 0)}; }).filter(x=>x.s>0.15).sort((p,q)=>q.s-p.s).slice(0,7);
    const V={}; sc.forEach(x=>{ V[x.v]=(V[x.v]||0)+x.s; }); const best=Object.keys(V).sort((p,q)=>V[q]-V[p])[0];
    return best && V[best]>0.4 ? {v:best, n:sc.length, k:sc.filter(x=>x.v===best).length} : null;
  }
  function openEdit(u, reg){ const a=u==null ? {u:'', t:'', m:'', d:SY.ymd(new Date()), s:'', st:'new', who:[], by:'', add:1} : arts.find(x=>x.u===u); if(!a) return; cur=a; eWho=a.who.map(w=>({...w})); eReg=!a.add;   // u 없이 = 「＋ 기사 추가」 (2026-12-15) · 그 밖은 늘 판단 창 (2026-12-16)
    $('#eTitle').textContent=a.add ? '기사 추가' : '기사 판단'; $('#eSave').textContent=a.add ? '추가' : '저장';
    M.querySelector('.pr-win').classList.toggle('pa-jwin', !a.add); $('#eJudge').hidden=!!a.add; $('#eAddBtns').hidden=false; $('#eView').hidden=!!a.add;
    jPick=jPick0=a.add ? '' : (a.imp||''); rcNow = a.add || a.st==='on' ? null : recOf(a);   // 판단전 기사에만 추천 윤곽선 (2026-12-17 운영팀)
    judgePaint();
    if(!a.add) VW.read(a);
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
          + `<div class="pr-f pr-f-beat"><span>기자 구분<span class="pr-bt pn-btg chk">AI 대기</span></span><div class="pr-beats">${BEATS.map(b=>`<label class="pr-bk"><input type="checkbox" class="pn-nb" value="${esc(b)}"><span>${esc(b)}</span></label>`).join('')}</div></div>`
          + `<label class="pr-f pr-f-memo"><span>메모</span><textarea class="pn-nt" rows="2" data-ime="ko"></textarea></label>`
          + `<div class="dm-btns"><button type="button" class="btn sm" data-newgo>더하기</button></div></div></div></div>`
      // 상태 고르기 칸은 없앰 — 판단전 → 등록 · 삭제는 줄의 단추로 (2026-12-15)
      + `</div>`;
    SY.enhanceDates(F); whoPaint(''); F.dataset.m=String(a.m||''); orig=eKey(); eDirty(); $('#eSave').disabled=false; M.hidden=false; M.querySelector('.pr-win').focus();
    if(autoWho(a)) return;   // 기사에 적힌 이름이 있으면 그것대로 (아래)
    if(eReg && !F.querySelector('.pn-o[data-pid]')){ F.querySelector('.pn-new').hidden=false; catAuto(); }   // 등록: 리스트에 맞는 기자가 안 보이면 새 기자 칸을 바로 펼침
  }
  // 기사에 적힌 기자 (2026-12-29 운영팀 「판단전이면 이름만 · 사람이 눈으로 확인하면 들어가게 · 기자 이름이랑 매체가 같으면 넣어 주고 이름만 같으면 안 넣기」):
  //   판단전 · 아직 기자가 없는 기사에서 — 기자 리스트에 이름 · 매체가 모두 같은 기자가 한 명 있으면 그 기자를 닮(저장은 상 · 중 · 하 고르고 「저장」 때)
  //   아니면(이름만 같은 다른 매체 기자 · 처음 보는 기자) 새 기자 칸을 펼쳐 이름 · 매체 · 메일을 채워 둠 → 사람이 보고 「더하기」 · 「저장」
  //   저절로 채운 것은 「저장하지 않은 수정」(노란 점 · 닫을 때 묻기)으로 치지 않음
  const mSame = (x, y) => { const f=SY_PRESS.mNorm || SY.key; return !!f(x) && f(x)===f(y); };
  const quiet = fn => { const was=eKey()===orig; fn(); if(was) orig=eKey(); eDirty(); };
  function autoWho(a){ if(!eReg || a.who.length || eWho.length || !a.by) return false;
    const L=rows.filter(r=>SY.key(r.name)===SY.key(a.by) && mSame(r.media, a.m));
    if(L.length===1){ const r=L[0]; quiet(()=>{ eWho.push({id:r.id, name:String(r.name||''), media:String(r.media||'')}); whoPaint(''); }); return true; }
    const nw=F.querySelector('.pn-new'); nw.hidden=false; const nn=F.querySelector('.pn-nn'), ne=F.querySelector('.pn-ne'); if(!nn.value.trim()) nn.value=a.by; if(ne && !ne.value.trim() && a.em) ne.value=a.em; catAuto(); return true; }
  // 기사를 띄우며 서버가 읽은 기자 이름(pressRead 의 by · api 116) — 찾아 둔 기사에 이름이 없을 때만: 「기사에 적힌 이름」 · 새 기자 이름 칸 · 기자 찾기 목록(같은 이름 먼저)을 채움 (2026-12-29 운영팀 「기자 이름을 자동으로 못 불러온다」)
  //   x = {em 기자 메일, dt 기사 날짜} (api 119) — 날짜 칸이 비었으면 그 날짜 · 메일은 새 기자 칸의 이메일이 비었을 때
  function onBy(a, n, x){ if(cur!==a || M.hidden) return; x=x||{};
    const d=$('#e_d'); if(x.dt && d && x.dt!==d.value && (!d.value || (a.st==='new' && d.value===String(a.d||'')))) quiet(()=>{   // 판단전 기사는 기사에 적힌 날짜가 먼저(구글 뉴스 날짜는 구글이 다시 모은 날일 때가 있음 · 2026-12-29) · 사람이 고친 날짜는 그대로
      d.value=x.dt; d.dispatchEvent(new Event('input',{bubbles:true})); });
    const me=$('#e_m'); if(x.mn && me && /^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(me.value.trim()) && me.value===String(a.m||'')) quiet(()=>{ const was=me.value; me.value=x.mn; const nm=F.querySelector('.pn-nm'); if(nm && nm.value===was) nm.value=x.mn; me.dispatchEvent(new Event('input',{bubbles:true})); });   // 매체 이름이 주소(kyongbuk.co.kr)면 기사 쪽이 밝힌 이름 (2026-12-29 · api 122)
    if(x.em && !a.em) a.em=x.em;
    if(n && !a.by){ a.by=n;
      const hd=$('#eWho') && $('#eWho').previousElementSibling; if(hd && !eWho.length && !hd.querySelector('.pa-by')) hd.insertAdjacentHTML('beforeend', ` <small class="pa-by">기사에 적힌 이름: ${esc(n)}</small>`);
      const q=F.querySelector('.pn-q'), op=F.querySelector('.pn-opts'); if(q && op && !q.value.trim()) op.innerHTML=optsHTML(reps(''), ''); }
    autoWho(a);
    const ne=F.querySelector('.pn-ne'); if(ne && a.em && !ne.value.trim() && !F.querySelector('.pn-new').hidden) ne.value=a.em; }
  async function closeEdit(sure){ if(M.hidden) return; if(sure!==true && cur && (eKey()!==orig || jPick!==jPick0) && !(await SY.yes('저장하지 않은 수정이 있습니다. 닫을까요?', '닫기'))) return;   // 고친 채 닫으면 묻기 (2026-12-28 QA · × · 바깥 · Esc 공통 · 저장 · 삭제 뒤는 sure=true)
    M.hidden=true; VW.stop(); cur=null; eWho=[]; eReg=false; F.innerHTML=''; $('#eSave').classList.remove('dirty'); }
  F.addEventListener('input', e=>{ if(e.target.id==='e_m'){ const nm=F.querySelector('.pn-nm'), pv=F.dataset.m||''; if(nm && nm.value===pv){ nm.value=e.target.value; catAuto(); } F.dataset.m=e.target.value; }   // 새 기자 매체 칸은 기사 매체를 따라감(사람이 따로 고치기 전까지 · 2026-12-29)
    if(e.target.matches('.pn-nm,.pn-ns,.pn-ne,.pn-np')) catAuto(); if(e.target.classList.contains('pn-nc')){ delete e.target.dataset.auto; tagPaint(); } if(e.target.classList.contains('pn-q')) F.querySelector('.pn-opts').innerHTML=optsHTML(reps(e.target.value), e.target.value.trim()); eDirty(); });
  function pickNew(){ F.querySelector('.pn-new').hidden=false; const qv=F.querySelector('.pn-q').value.trim(); if(qv) F.querySelector('.pn-nn').value=qv;   // 찾던 말을 이름 칸에 (2026-12-10)
    catAuto(); F.querySelector('.pn-nn').focus(); }
  function pick(id){ const r=rows.find(x=>x.id===id); if(!r) return; eWho.push({id:r.id, name:String(r.name||''), media:String(r.media||'')}); F.querySelector('.pn-q').value=''; whoPaint(''); eDirty(); }
  F.addEventListener('keydown', e=>{ const tr=e.target.closest && e.target.closest('tr.pn-o[data-pid]'); if(tr && e.target===tr && (e.key==='Enter' || e.key===' ')){ e.preventDefault(); pick(tr.dataset.pid); } });
  F.addEventListener('change', e=>{ if(e.target.classList.contains('pn-nb')){ if(e.target.checked){ const chk=e.target.value==='확인 필요'; F.querySelectorAll('.pn-nb').forEach(x=>{ if(x!==e.target && (chk || x.value==='확인 필요')) x.checked=false; }); } delete e.target.closest('.pr-beats').dataset.auto; tagPaint(); } });
  F.addEventListener('click', e=>{ const rm=e.target.closest('[data-rm]');
    if(rm){ eWho.splice(+rm.dataset.rm, 1); whoPaint(); eDirty(); return; }
    if(e.target.closest('[data-pnew]')){ pickNew(); return; }
    const tr=e.target.closest('tr.pn-o[data-pid]'); if(tr){ pick(tr.dataset.pid); return; }
    if(e.target.closest('[data-newgo]')) addNew(); });
  function addNew(){ { const g=c=>F.querySelector(c).value.trim(), name=g('.pn-nn'), media=g('.pn-nm'); if(!name && !media){ toast('이름이나 매체를 적어 주세요.'); return; }
      const em=g('.pn-ne').toLowerCase(), ph=SY.digits(g('.pn-np')), nk=name && media ? SY.key(media)+'/'+SY.key(name) : '';   // 이미 있는 기자와 이메일 · 휴대폰 · 매체+이름이 같으면 새로 만들지 않고 그 기자로 (2026-12-10)
      const same=rows.find(r=>(em && String(r.email||'').toLowerCase().split(/[\s,;]+/).includes(em)) || (ph.length>=9 && SY.digits(r.phone)===ph) || (nk && r.name && r.media && SY.key(r.media)+'/'+SY.key(r.name)===nk));
      if(same){ if(!eWho.some(w=>w.id===same.id)) eWho.push({id:same.id, name:String(same.name||''), media:String(same.media||'')}); toast('이미 있는 기자라 그 기자로 달았습니다.'); }
      else eWho.push({id:'', name, media, phone:g('.pn-np'), email:g('.pn-ne'), cat:g('.pn-nc'), pos:g('.pn-ns'), memo:g('.pn-nt'), beat:[...F.querySelectorAll('.pn-nb:checked')].map(x=>x.value).join(', ')});
      F.querySelectorAll('.pn-new input:not([type=checkbox]), .pn-new textarea').forEach(x=>{ x.value=''; }); F.querySelectorAll('.pn-nb').forEach(x=>{ x.checked=false; }); delete F.querySelector('.pn-nc').dataset.auto; delete F.querySelector('.pr-beats').dataset.auto; tagPaint();
      F.querySelector('.pn-q').value=''; whoPaint(''); eDirty(); } }
  let mDownOut=false; M.addEventListener('mousedown', e=>{ mDownOut = e.target===M; });   // 창 안에서 누르고 밖에서 뗀 것(글 고르기)은 닫지 않음
  M.addEventListener('click', e=>{ if(e.target.closest('.win-x') || (e.target===M && mDownOut)) closeEdit(); });   // 창 바깥(어두운 곳)을 눌러도 닫힘 (2026-12-17 운영팀)
  document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !M.hidden && $('#askModal').hidden) closeEdit(); });
  const fail = e => { st('저장 못 함','bad'); toast(e.code==='bad_key' ? SY.authFail() : e.code==='bad_action' ? '서버(Cloudflare)를 새 코드로 올려야 저장됩니다.' : '저장하지 못했습니다: '+(e.code||e.message), 4000); };
  const rowOut = (r, A) => ({...r, beat:undefined, beatsrc:undefined, arts:JSON.stringify(A)});   // 기사 구분은 보내지 않음(서버가 그대로 둠) · arts 만 바꿈
  // 저장 · 등록 (2026-12-16 운영팀 「등록이 오래 걸린다」 · 빠르게): 예전 = 새 기자 만들기 → 기자들 arts 저장 → 찾아 둔 기사 표시 → 기자 · 기사 전체 다시 받기(차례로 4번 + 바뀜 알림으로 전체를 두세 번 더)
  //  지금 = 새 기자 · 고칠 기자를 pressSave 한 번에 + 찾아 둔 기사 표시도 그 안에(news · api 49) → 창을 닫고 받은 것으로 바로 다시 그림 · 전체 다시 받기는 바뀜 알림으로 뒤에서 한 번
  //  예전 서버(news 를 모름 · 답에 news 가 없음)면 pressNewsSet 을 따로 한 번 · 저장되는 자료는 예전과 같음(새 기자 list 「새 기사」 · 수정일 upd = 서버가 오늘 · 기사 상태 등록)
  $('#eSave').onclick=()=>{ if(cur && !cur.add){   // 판단 창: 상 · 중 · 하 · 삭제를 골라야 저장 · 상 · 중 · 하는 기자가 있어야 저장 (2026-12-17 운영팀)
      if(!jPick){ toast('상 · 중 · 하 · 삭제 가운데 하나를 골라 주세요.'); return; }
      const nw=F.querySelector('.pn-new'), pend=nw && !nw.hidden && !!(F.querySelector('.pn-nn').value.trim() || F.querySelector('.pn-nm').value.trim());
      if(jPick!=='del' && !eWho.length && !pend){ toast('기자를 골라 주세요.'); return; } }
    if(cur && jPick==='del' && jPick0!=='del') discard(cur); else judge(cur && !cur.add && SY_PRESS.IMPS.includes(jPick) ? jPick : '', $('#eSave')); };   // 판단 창 · 「＋ 기사 추가」 창 모두 (2026-12-17 판단 창에도)
  $('#eJudge').addEventListener('click', e=>{ const b=e.target.closest('[data-imp]'); if(!b || !cur) return; jPick = jPick===b.dataset.imp ? '' : b.dataset.imp; judgePaint(); eDirty(); });   // 누르면 고름(초록) · 다시 누르면 풂 — 「저장」 때 저장 (2026-12-17 운영팀)
  async function judge(imp, B){ const a=cur; if(!a || B.disabled) return;
    if(eReg || a.add){ const nw=F.querySelector('.pn-new'); if(!eWho.length && nw && !nw.hidden && (F.querySelector('.pn-nn').value.trim() || F.querySelector('.pn-nm').value.trim())) addNew();   // 새 기자 칸을 채우고 「더하기」 없이 「등록」 · 「추가」 → 그대로 더함
      if(eReg && !eWho.length){ toast('기자를 골라 주세요 — 상 · 중 · 하로 정하면 그 기자가 기자 리스트에 들어갑니다.'); return; } }
    const v=eVal(); if(!v.t){ toast('제목을 적어 주세요.'); return; }
    if(!/^https?:\/\/\S+$/.test(v.u)){ toast('주소는 http:// 나 https:// 로 시작해야 합니다.'); return; }
    if(v.u!==a.u && arts.some(x=>x!==a && x.u===v.u)){ toast('같은 주소의 기사가 이미 있습니다.'); return; }
    const cid=a.id||a.cid||'';   // 찾아 둔 기사(kv pressnews)의 id — 기자에게 달린 기사도 거기서 온 것이면 있음
    if(!a.add && a.st==='on' && !eWho.length && !cid){ toast('기자가 한 명은 있어야 합니다 — 기사를 없애려면 기자 리스트에서'); return; }
    const lab=B.textContent; B.disabled=true; B.textContent=a.add ? '추가 중…' : '저장 중…'; st('저장 중…','wait');   // 누르는 즉시 (두 번 눌리지 않게)
    const undo = e => { fail(e); B.disabled=false; B.textContent=lab; };
    const done = msg => { st(`저장됨 ${new Date().toTimeString().slice(0,5)}`,'ok'); B.textContent=lab; closeEdit(true); if(msg) toast(msg); };
    if(a.add && !eWho.length){   // 기자 없이 추가 = 판단전 후보로 (서버 pressNewsPut · 같은 기사가 있으면 넣지 않음)
      try{ const j=await SY.call({action:'pressNewsPut', items:[{u:v.u, t:v.t, m:v.m, d:v.d, src:'web'}]}); done(j.added ? '판단전으로 추가했습니다.' : '이미 있는 기사입니다.'); await load(true); }
      catch(e){ undo(e); } return; }
    try{
      const today=SY.ymd(new Date()), newW=eWho.filter(w=>!w.id), T=new Set(eWho.map(w=>w.id).filter(Boolean)), out=[];
      const mOld=String(a.m||''), mNew=v.m && SY.key(v.m)!==SY.key(mOld) ? v.m : '';   // 매체 이름을 바꾸면 이 기사로 자동 등록된 기자의 매체도 (2026-12-29 운영팀 「그 아래에 자동으로 등록된 기자의 매체명도 그에 맞게」) — 기자 매체가 예전 기사 매체와 같을 때만
      if(mNew) newW.forEach(w=>{ if(!w.media || mSame(w.media, mOld)) w.media=mNew; });
      let ord=rows.reduce((m,x)=>Math.min(m, +x.ord||0), 0);
      const add=newW.map(w=>({list:'새 기사', upd:today, cat:w.cat||'', media:w.media, name:w.name, pos:'', phone:w.phone||'', email:w.email||'', memo:SY_PRESS.posMemo(w.pos, w.memo), beat:w.beat||'', arts:JSON.stringify([{u:v.u, t:v.t, m:v.m, d:v.d, src:'자동'}]), ord:--ord}));   // 새 기자 = 이 기사를 단 채로 바로 만듦
      new Set([...a.who.map(w=>w.id), ...T]).forEach(id=>{ const r=rows.find(x=>x.id===id); if(!r) return; const A=artsOf(r), old=A.find(x=>x.u===a.u), rest=A.filter(x=>x.u!==a.u && x.u!==v.u);
        const o2=rowOut(r, T.has(id) ? rest.concat([{u:v.u, t:v.t, m:v.m, d:v.d, src:(old && old.src)||'자동'}]) : rest);
        if(mNew && T.has(id) && old && old.src==='자동' && (!r.media || mSame(r.media, mOld))) o2.media=mNew;   // 자동 등록된 기자(이 기사가 「자동」) · 사람이 손으로 단 기사는 그대로
        out.push(o2); });
      const w0=eWho[0], nst=eWho.length ? 'add' : a.st==='on' ? '' : v.st==='no' ? 'no' : '', edit={t:v.t, m:v.m, d:v.d, u:v.u};
      const im=imp ? {u:v.u, v:imp, from:a.u} : null;   // 판단(중요도)은 기사 주소마다 서버 kv pressnews 의 imps 에 (api 50)
      const news1=cid ? {id:cid, st:nst, edit, ...(im ? {imp:im} : {}), ...(w0 ? (w0.id ? {pid:w0.id} : {pidAt:newW.indexOf(w0)}) : {pid:''})} : im ? {imp:im} : null;   // pid = 맨 앞 기자 (예전과 같음 · 새 기자면 서버가 만든 id)
      const sent=add.concat(out); let j=null;
      if(sent.length) j=await SY.call({action:'pressSave', rows:sent, ...(news1 ? {news:news1} : {})});
      const ids=(j && j.ids)||[]; add.forEach((r,i)=>{ r.id=ids[i]||''; }); newW.forEach((w,i)=>{ w.id=add[i].id; });
      if(news1 && !(j && j.news)){ const pid=news1.pid!=null ? news1.pid : (add[news1.pidAt]||{}).id||'';   // 예전 서버 · 기자 줄이 없을 때 = 따로 한 번
        await SY.call(cid ? {action:'pressNewsSet', id:cid, st:nst, pid, edit, ...(im ? {imp:im} : {})} : {action:'pressNewsSet', imp:im}); }
      // 받은 것으로 바로 고침 (전체를 다시 받지 않음) — 자료는 바뀜 알림(SY.live)이 뒤에서 한 번 다시 받아 맞춤
      out.forEach(o=>{ const r=rows.find(x=>x.id===o.id); if(!r) return; const na=pressArtsKey(o.arts); if(pressArtsKey(r.arts)!==na || r.media!==o.media) r.upd=today; r.arts=o.arts; r.media=o.media; r.updated=new Date().toISOString(); });
      add.forEach(r=>{ if(r.id) rows.push({...r}); });
      if(j && j.news && Array.isArray(j.news.items)) news=j.news;
      else if(cid && news && Array.isArray(news.items)){ const x=news.items.find(y=>String(y.id)===cid); if(x){ x.t=v.t||x.t; x.m=v.m; x.d=v.d; x.u=v.u; if(x.st!=='del'){ x.st=nst; x.pid=nst==='add' ? (w0 && w0.id)||'' : ''; } } }
      if(im && !(j && j.news) && news){ const I=news.imps||(news.imps={}); if(im.from!==im.u) delete I[im.from]; I[im.u]=im.v; }
      arts=SY_PRESS.merge(rows, news && news.items, news && news.imps); done(imp ? `「${imp}」 으로 정했습니다.` : ''); render(); }
    catch(e){ undo(e); } }
  const pressArtsKey = A => { let x=A; try{ x=typeof A==='string' ? JSON.parse(A||'[]') : A; }catch(_){ x=[]; } return JSON.stringify((Array.isArray(x)?x:[]).filter(y=>y && y.u).map(y=>[y.u, y.t||'', y.m||'', y.d||'', y.src||''])); };   // 기사 목록이 바뀌었나(수정일을 화면에서도 오늘로 · 서버와 같은 셈)
  // 왼쪽 기사 (2026-12-16 운영팀 「한 번에 보는 게 가장 좋다」): 기사 사이트들이 남의 화면 안에 띄우기(iframe 주소)를 거부해서(「연결을 거부했습니다」) 서버가 기사 쪽을 받아 와(pressRead · api 51 · 저장 안 함) 이 안에(srcdoc) 보임
  //  스크립트는 돌지 않음(sandbox) · 기사 안 링크는 새 창 · 못 받으면(구글 뉴스 주소인데 원문을 못 찾음 · 사이트가 막음 · 예전 서버) 그 자리에 ↗ 단추 · 받은 것은 이 탭에서만 잠깐 기억(같은 기사를 다시 열 때 바로)
  const VW=SY_PRESS.viewer({frame:$('#eFrame'), msg:$('#eMsg'), open:$('#eOpen'), host:$('#eHost'), onBy});   // 왼쪽 기사 = js/presslib.js 「기사 보기 칸」 (기자 리스트 「기사 n」 창과 같이 씀 · 2026-12-17)
  function pick0(u){ sel=u; try{ sessionStorage.setItem('sy_pa_sel', u); }catch(_){} render(); openEdit(u); }   // 줄을 누르면 판단 창 (2026-12-16 · 예전 오른쪽 창 sy_art · 줄의 ↗ 는 없앰)
  // 삭제 = 예전 폐기 · 기자가 달린 기사는 기자 줄의 기사 목록은 그대로 두고 판단만 del(목록에서 빠짐 · api 50)
  function discard(a){ if(!a || a.add) return; const cid=a.id||a.cid||'';
    SY.ask(`<b>${esc(a.t||'(제목 없음)')}</b> 기사를 삭제할까요?`, async()=>{ st('삭제 중…','wait');
      try{ await SY.call({action:'pressNewsSet', ...(cid ? {id:cid, st:'del'} : {}), imp:{u:a.u, v:'del'}}); closeEdit(true); sel=''; try{ sessionStorage.removeItem('sy_pa_sel'); }catch(_){} st('',''); toast('삭제했습니다.'); await load(true); }
      catch(e){ st('삭제 못 함','bad'); toast(e.code==='bad_key' ? SY.authFail() : e.code==='bad_st' || e.code==='bad_action' ? '서버(Cloudflare)를 새 코드로 올려야 삭제됩니다.' : '삭제하지 못했습니다: '+(e.code||e.message), 4000); } }, '삭제'); }
  document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !$('#askModal').hidden){ e.stopPropagation(); $('#askModal').hidden=true; } }, true);
  const mark=u=>{ sel=u; try{ sessionStorage.setItem('sy_pa_sel', u); }catch(_){} $('#body').querySelectorAll('tr.sel').forEach(r=>r.classList.remove('sel')); const tr=[...$('#body').querySelectorAll('tr[data-u]')].find(r=>r.dataset.u===u); if(tr) tr.classList.add('sel'); };   // 다시 그리지 않고 고른 줄 표시만 (두 번 누르기가 끊기지 않게)
  $('#body').addEventListener('click', e=>{ const tr=e.target.closest('tr[data-u]'); if(!tr || e.target.closest('a')) return; mark(tr.dataset.u); });   // 한 번 누르면 그 줄만 고름
  $('#body').addEventListener('dblclick', e=>{ const tr=e.target.closest('tr[data-u]'); if(!tr || e.target.closest('a')) return; try{ getSelection().removeAllRanges(); }catch(_){} pick0(tr.dataset.u); });   // 두 번 누르면 판단 창 (2026-12-17 운영팀 「더블클릭을 해야 열리게」 · 기자 이름 글자만 빼고 줄 어디든 · Enter 도 그대로)
  $('#body').addEventListener('keydown', e=>{ const tr=e.target.closest('tr[data-u]'); if(!tr || e.target!==tr) return;
    if(e.key==='Enter'){ pick0(tr.dataset.u); } else if(e.key==='ArrowDown' || e.key==='ArrowUp'){ const n=e.key==='ArrowDown' ? tr.nextElementSibling : tr.previousElementSibling; if(n && n.dataset.u){ e.preventDefault(); n.focus(); } } });

  document.addEventListener('click', e=>{
    if(e.target.closest('[data-whox]')){ whoF=''; history.replaceState(null, '', location.pathname); limit=400; render(); } });
  // 「기사 검색하기」 = 지금 다시 찾기 (서버 pressNewsScan force · 네이버 검색 열쇠가 서버에 있어야 함 · 5분에 한 번) (2026-12-15)
  $('#scanBtn').onclick=()=>{ const B=$('#scanBtn');
    if(news && !news.scan && !news.naver){ toast('서버가 아직 예전 코드라 지금 바로 찾을 수 없습니다 — 매일 오전 8시 30분에 담당 PC 가 찾습니다.', 5000); return; }   // scan = 서버가 빙 뉴스로 찾을 수 있음(api 44)
    if(SY_PRESS.scan(news, r=>{ B.disabled=false; st('',''); toast(!r || (r.scanned && r.err && !r.added) ? '기사를 찾지 못했습니다 — 잠시 뒤 다시 눌러 주세요.' : r.scanned ? (r.added ? `새 기사 ${r.added}건을 찾았습니다.` : '새로 찾은 기사가 없습니다.') : '방금 찾았습니다 — 5분 뒤 다시'); load(true); }, 1)){ B.disabled=true; st('기사 찾는 중…','wait'); } };
  // ---------- 삭제된 기사 · 되살리기 (2026-12-28 · 운영팀 「삭제해도 되살릴 수 없는 곳은 삭제된 ○○ 목록 + 되살리기」) ----------
  //  삭제된 것 = 찾아 둔 기사의 폐기(서버 pressNews all 의 dels · st del) + 판단 「삭제」(imps 의 del · 기자에게 달린 기사도) — 같은 주소는 한 줄
  //  되살리기 = 판단전으로 (pressNewsSet undel · 판단 del 을 걷음 · api 111) · 기자 줄의 기사 목록은 삭제 때도 그대로였으므로 기자가 달린 기사는 다시 그 기자와 함께 보임
  const TM=$('#trashModal'); let trashBusy=false;
  function trashList(){ if(!news) return []; const I=news.imps||{}, D=news.idel||{}, by=new Map();
    const add=(u, o)=>{ if(!u) return; const p=by.get(u)||{u, t:'', m:'', d:'', cid:'', when:'', who:''}; for(const k in o) if(o[k] && !p[k]) p[k]=o[k]; by.set(u, p); };
    (news.dels||[]).forEach(x=>add(x.u, {t:x.t, m:x.m, d:x.d, cid:String(x.id||''), when:x.sat ? SY.atStamp(x.sat) : '', who:x.sby||''}));
    Object.keys(I).filter(u=>I[u]==='del').forEach(u=>{ const x=(news.items||[]).find(y=>y.u===u), w=D[u]||{}; let ar=null; for(const r of rows){ ar=artsOf(r).find(y=>y.u===u); if(ar) break; }
      add(u, {when:w.at ? SY.atStamp(w.at) : '', who:w.by||'', t:(x && x.t)||(ar && ar.t)||'', m:(x && x.m)||(ar && ar.m)||'', d:(x && x.d)||(ar && ar.d)||''}); });
    return [...by.values()].sort((a,b)=>String(b.when).localeCompare(String(a.when)) || String(b.d).localeCompare(String(a.d))); }
  function trashPaint(){ const L=trashList(); $('#trashSum').textContent = loaded ? `${L.length}건` : '';
    $('#trashBody').innerHTML = !loaded ? SY.skel('table', 5, {cols:5, label:'삭제된 기사를 불러오는 중', cls:['c-del','pa-d c-thide','pa-tt','c-media','c-btn']}) : L.length ? L.map(a=>`<tr><td class="c-del">${esc([a.when, a.who].filter(Boolean).join(' '))}</td><td class="pa-d c-thide">${esc(a.d ? SY.dateDisp(a.d) : '')}</td><td class="pa-tt">${esc(a.t||'(제목 없음)')}</td><td class="c-media">${esc(a.m)}</td><td class="c-btn"><button type="button" class="btn sm" data-back="${esc(a.u)}">되살리기</button></td></tr>`).join('')
      : '<tr><td class="empty" colspan="5">삭제된 기사가 없습니다.</td></tr>'; }
  $('#trashBtn').onclick=async()=>{ TM.hidden=false; trashPaint(); await load(true); trashPaint(); };   // 열 때 새로 받음
  TM.querySelector('.win-x').onclick=()=>{ TM.hidden=true; };
  $('#trashBody').addEventListener('click', async e=>{ const b=e.target.closest('[data-back]'); if(!b || trashBusy) return; const a=trashList().find(x=>x.u===b.dataset.back); if(!a) return;
    if(!(await SY.yes(`「${a.t||'(제목 없음)'}」 기사를 되살릴까요?`, '되살리기'))) return;
    trashBusy=true; try{ const I=news.imps||{}; await SY.call({action:'pressNewsSet', ids:a.cid ? [a.cid] : [], undel:1, ...(I[a.u]==='del' ? {imp:{u:a.u, v:''}} : {})}); toast('되살렸습니다 — 판단전으로 돌아갔습니다.'); await load(true); trashPaint(); }
    catch(e){ toast(e.code==='bad_st' || e.code==='bad_action' ? '서버(Cloudflare)를 새 코드로 올려야 되살릴 수 있습니다.' : '되살리지 못했습니다. 잠시 뒤 다시 눌러 주세요.', 4000); } trashBusy=false; });
  $('#addArt').onclick=()=>openEdit(null);   // 「＋ 기사 추가」 = 직접 넣기 (기자를 달면 등록 · 안 달면 판단전)
  // 제목 옆 「?」: 자동으로 찾는 때 (헌법 열하나 · 지금 서버 값을 읽어 씀)
  SY.help($('#findHelp'), () => `<p><b>자동으로 찾는 때</b></p><ul><li>매일 오전 8시 30분 — 담당 PC 가 구글 뉴스에서 「사유원」을 찾아 넣음 (그 PC 가 꺼져 있었으면 켠 뒤에)</li>${news && (news.scan || news.naver) ? `<li>매일 오전 7시 뒤 처음 한 번 — 서버가 ${news.naver ? '네이버 · 빙' : '빙'} 뉴스에서 찾음 · 이 화면을 열었을 때 오늘 아직이면 그때</li>` : ''}</ul><p>마지막으로 찾은 때: ${news && news.at ? esc(new Date(news.at).toLocaleString('ko-KR', {month:'numeric', day:'numeric', hour:'2-digit', minute:'2-digit'})) : '—'}</p><p>찾은 기사는 「판단전」으로 맨 위에 — 줄을 눌러 상 · 중 · 하(기자를 달아 기자 리스트에 등록) · 삭제를 정합니다. 「기사 검색하기」 = 지금 다시 찾기${news && (news.scan || news.naver) ? ' (5분에 한 번)' : ''}.</p>`);
  ['q','stSel','mSel'].forEach(id=>$('#'+id).addEventListener(id==='q'?'input':'change', ()=>{ limit=400; render(); }));
  $('#more').addEventListener('click', e=>{ if(e.target.id==='moreBtn'){ limit+=400; render(); } });
  $('#xlOut').onclick=()=>{ const L=filtered(); if(!L.length){ toast('내려받을 기사가 없습니다.'); return; }
    if(typeof XLSX==='undefined'){ toast('엑셀 도구를 불러오지 못했습니다 — 새로 고친 뒤 다시'); return; }
    const ws=XLSX.utils.aoa_to_sheet([['날짜','제목','매체','기자','상태','주소']].concat(L.map(a=>[a.d, a.t, a.m, a.whoT, stLab(a), a.u]))); ws['!cols']=[{wch:11},{wch:60},{wch:16},{wch:16},{wch:12},{wch:60}];
    const wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, '사유원 기사'); XLSX.writeFile(wb, `사유원-기사-${SY.ymd(new Date())}.xlsx`); };

  { const q0=new URLSearchParams(location.search).get('st'); if(q0==='new') $('#stSel').value=q0; }   // 기자 리스트 · 첫 화면 「새 사유원 기사」 → 판단전만
  if(user.name) SY_AUTO.headBtn(['pressnew'], '사유원 기사');   // 머리줄 종 「알림」 — 공통 업무 「새 사유원 기사」 켜기 · 끄기 (2026-12-15)
  head(); load().then(()=>{ const o=new URLSearchParams(location.search).get('open'); if(o && arts.some(x=>x.u===o)) pick0(o); });   // ?open=기사 주소 → 그 기사의 판단 창 (기자 리스트 「사유원 기사」 창의 「수정하기」 · 2026-12-17)
  SY.live.onRev(()=>load(true));
})();
