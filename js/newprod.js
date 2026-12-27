// ===== 운영보조 › 운영 참고 자료 · 신규상품 등록 양식 (newprod.html · 2026-12-24) — 화면: 상품 목록 · 다섯 단계 그리기 · 저장 · 영문 번역 · 포스터 올리기 (계산은 js/newprodlib.js NP) =====
//  저장: 공유 기록(calls) 상품마다 한 줄 — id 'npr…' · 통화 구분 「신규상품」 · history {v:1, p:{양식 값 · poster · chk · ov}, log:[{at, by, what}], at, by} · 로그인한 사람 누구나
//   겹침 확인 put + base(바탕으로 삼은 updated): 그사이 다른 사람이 저장했으면 칸마다 합쳐(NP.merge) 다시 보내고, 같은 칸을 둘이 고쳤을 때만 물음
//   삭제 = 서버 del(지운 표시) · 「삭제된 상품」에서 되살리기(put — 지운 표시가 없어짐)
//  영문 상품명 · 영문 공지사항: 브라우저 안 번역(Translator · 한→영 · 무료)이 되는 PC 에서만 저절로 · 안 되면 파파고를 새 창으로
(function(){
  const TYPE='신규상품', $=s=>document.querySelector(s), esc=SY.esc, toast=SY.toast, me=(SY.user()||{}).name||'';
  $('#me').textContent = me ? '👤 '+me : '';
  const st = (t, c) => SY.saveSt(t, c), hm = d => `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
  const errOf = e => e && e.code==='bad_key' ? SY.authFail() : String((e && (e.code||e.message))||e);
  const copy = x => JSON.parse(JSON.stringify(x));
  const SHORT = {wd:'평일', we:'주말', off:'미운영', closed:'휴관'};
  const STEPS = [['입력 양식','양식'],['변환 미리보기','미리보기'],['포스터 검수','포스터'],['캘린더 등록일','캘린더'],['최종 교차검증','검증']];

  // ---------- 상태 ----------
  let rows=[], loaded=false, closed=new Set(), delMode=false, delRows=[];   // rows: [{it, h, p}]
  let cur=null;   // 고치는 상품 {id, row(DB 의 줄 · 새 상품은 null), h, base(저장된 값), p(지금 값), step, we, si, ym, vText, vRes}
  let saving=false;
  const parse = it => { let h=null; try{ h=JSON.parse(it.history||'null'); }catch(_){} return h && h.p ? {it, h, p:NP.fill(h.p)} : null; };
  const dirty = () => !!cur && !NP.eq(cur.p, cur.base);
  const mark = () => { const d=dirty(); $('#saveBtn').classList.toggle('dirty', d); if(cur) $('#edTitle').textContent=cur.p.full.trim() || '새 상품'; };

  // 공통 apply 는 내가 저장한 줄을 잠시 서버 줄 위에 덮는데, 서버 줄이 이미 그 저장보다 새것(다른 사람이 이어 저장)이면 서버 것을 씀 — 안 그러면 남의 수정을 모르고 덮어씀
  const sent=new Map(), note = it => { if(it && it.callType===TYPE && String(it.updated||'')>(sent.get(it.id)||'')) sent.set(it.id, String(it.updated)); };
  const fresher = (items, raw) => { if(!sent.size) return items; const R=new Map(raw.filter(x=>x && sent.has(x.id)).map(x=>[x.id, x])); return items.map(x=>{ const s=R.get(x.id), at=sent.get(x.id); return !s ? x : String(s.updated||'')>=at ? s : {...x, updated:at}; }); };
  async function load(fresh){ if(!loaded) $('#listBody').innerHTML=`<tr><td colspan="7">${SY.skel('list', 5)}</td></tr>`;
    try{ const j=await SY.list(fresh ? {fresh:1} : {}), items=fresher(SY.live.apply(j.items||[]), j.items||[]); take(items); loaded=true; SY.saveSt('', '', $('#listSt')); }
    catch(e){ SY.saveSt(errOf(e)==='bad_key' ? SY.authFail() : '불러오지 못했습니다 — 잠시 뒤 다시 열어 주세요', 'bad', $('#listSt')); if(!loaded){ $('#listBody').innerHTML=''; } return false; }
    return true; }
  function take(items){ rows=items.filter(x=>x && !x.deleted && x.callType===TYPE).map(parse).filter(Boolean).sort((a,b)=>String(b.h.at||'').localeCompare(String(a.h.at||'')));
    const c=SY_CLOSED.daysOf(items), moved=[...c].sort().join()!==[...closed].sort().join(); closed=c;
    if(!cur){ if(!delMode) paintList(); return; }
    const r=rows.find(x=>x.it.id===cur.id);
    if(r && !saving && !dirty() && String(r.it.updated||'')!==String((cur.row||{}).updated||'')){ cur.row=r.it; cur.h=r.h; cur.base=copy(r.p); cur.p=copy(r.p); render(); }   // 내가 고치는 중이 아니면 다른 사람이 저장한 것을 바로
    else if(moved && cur.step>1) render(); }

  // ---------- 목록 ----------
  function paintList(){ $('#listTitle').textContent = delMode ? '삭제된 상품' : '신규상품 등록 양식'; $('#delListBtn').textContent = delMode ? '← 상품 목록' : '삭제된 상품'; $('#newBtn').hidden=delMode;
    const sb = (k, l) => `<button type="button" class="sy-sortbtn" data-sy-sort="${k}">${l}</button>`;
    $('#listHead').innerHTML = `<tr><th>${sb('nm','상품명')}</th><th>${sb('op','운영 기간')}</th><th>운영 요일</th><th>화면 표시 가격</th><th>${sb('ck','포스터 검수')}</th><th>${sb('at', delMode ? '삭제' : '마지막 수정')}</th><th></th></tr>`;
    SY_SORT.paint($('#listHead'), sortS);
    const q=$('#q').value.trim(), L=(delMode ? delRows : rows).filter(r=>SY.fuzzy(`${r.p.full} ${r.p.en}`, q));
    if(sortS){ const by=SY_SORT.cmp(sortS, sortVal, {op:'date', ck:'num', at:'date'}); L.sort(by); }   // 보기만 바꿈 · 같은 값은 기본 순서(최근 수정 먼저) 그대로
    $('#listBody').innerHTML = L.length ? L.map(r=>{ const p=r.p, I=NP.posterItems(p, closed), n=I.filter(x=>x.on).length, id=esc(r.it.id);
      return `<tr data-id="${id}"><td class="nm">${delMode ? esc(p.full) : `<button type="button" class="np-open" data-open="${id}">${esc(p.full)}</button>`}</td><td data-l="운영 기간">${p.opFrom||p.opTo ? esc(`${NP.dispD(p.opFrom)} ~ ${NP.dispD(p.opTo)}`) : ''}</td><td data-l="운영 요일">${esc(NP.wdText(p))}</td><td data-l="가격">${esc(NP.price(p))}</td>`
        + `<td data-l="포스터 검수"><span class="tag${n===I.length ? ' grp' : ''}">${n} / ${I.length}</span></td><td data-l="${delMode ? '삭제' : '수정'}">${esc(SY.atStamp(delMode ? r.it.deleted : r.h.at))}${delMode ? '' : ' · '+esc(r.h.by||'')}</td>`
        + `<td class="np-act">${delMode ? `<button type="button" class="btn sm" data-revive="${id}">되살리기</button>` : `<button type="button" class="btn sm" data-copy="${id}">복사</button><button type="button" class="btn sm" data-del="${id}">삭제</button>`}</td></tr>`; }).join('')
      : `<tr><td colspan="7" class="np-none">${q ? '찾는 상품이 없습니다.' : delMode ? '삭제된 상품이 없습니다.' : '등록한 상품이 없습니다.'}</td></tr>`; }
  // 열 제목 정렬 (2026-12-27 QA · 공통 SY_SORT): 상품명 · 운영 기간(시작일) · 포스터 검수(확인한 수) · 마지막 수정(삭제된 상품은 삭제 시각)
  let sortS=null;
  const sortVal = (r, k) => k==='nm' ? r.p.full : k==='op' ? (r.p.opFrom||'') : k==='ck' ? NP.posterItems(r.p, closed).filter(x=>x.on).length : String((delMode ? r.it.deleted : r.h.at)||'');
  SY_SORT.bind($('#listHead'), ()=>sortS, s=>{ sortS=s; paintList(); });
  $('#q').addEventListener('input', paintList);
  $('#newBtn').onclick = () => open(null, NP.blank());
  $('#delListBtn').onclick = async () => { if(delMode){ delMode=false; paintList(); return; }
    try{ SY.saveSt('불러오는 중…', 'wait', $('#listSt')); const j=await SY.call({action:'deleted'}); delRows=(j.items||[]).filter(x=>x.callType===TYPE).map(parse).filter(Boolean).reverse(); delMode=true; paintList(); SY.saveSt('', '', $('#listSt')); }
    catch(e){ SY.saveSt('불러오지 못했습니다: '+errOf(e), 'bad', $('#listSt')); } };
  $('#listBody').addEventListener('click', async e=>{ const b=e.target.closest('button'), tr=e.target.closest('tr[data-id]'); if(!tr) return; const id=tr.dataset.id, r=(delMode ? delRows : rows).find(x=>x.it.id===id); if(!r) return;
    if(!b || b.dataset.open){ if(!delMode) open(r.it, r.p, r.h); return; }
    if(b.dataset.copy){ open(null, NP.clone(r.p)); return; }
    if(b.dataset.del){ SY.ask(`「${esc(r.p.full)}」을(를) 삭제할까요?`, async()=>{ try{ const j=await SY.call({action:'del', id, base:r.it.updated||''});
        if(j.conflict){ toast('그사이 다른 사람이 고쳤습니다. 최신 내용을 확인해 주세요.', 4000); await load(true); return; }
        SY.live.post({t:'del', id}); rows=rows.filter(x=>x.it.id!==id); paintList(); toast('삭제했습니다.'); }catch(er){ toast('삭제하지 못했습니다: '+errOf(er), 4000); } }, '삭제'); return; }
    if(b.dataset.revive){ b.disabled=true; try{ const now=new Date().toISOString(), h={...r.h, at:now, by:me, log:[...(r.h.log||[]), {at:now, by:me, what:'되살림'}].slice(-200)}; let item={...r.it, deleted:'', takenBy:me, history:JSON.stringify(h)};
        let j=await SY.call({action:'put', item, base:r.it.updated||''});
        if(j.conflict==='deleted'){ const z=parse(j.item); if(z){ item={...z.it, deleted:'', takenBy:me, history:JSON.stringify({...z.h, at:now, by:me, log:[...(z.h.log||[]), {at:now, by:me, what:'되살림'}].slice(-200)})}; } j=await SY.call({action:'put', item}); }   // 지운 뒤의 것으로 되살림
        if(j.conflict){ delRows=delRows.filter(x=>x.it.id!==id); paintList(); toast('이미 다른 사람이 되살렸습니다.', 4000); load(true); return; }
        item.updated=j.updated||now; note(item); SY.live.post({t:'put', item}); delRows=delRows.filter(x=>x.it.id!==id); paintList(); toast('되살렸습니다.'); load(true).then(()=>{ if(delMode) paintList(); }); }catch(er){ b.disabled=false; toast('되살리지 못했습니다: '+errOf(er), 4000); } } });

  // ---------- 열기 · 닫기 ----------
  const urlId = id => { const q=new URLSearchParams(location.search); if(id) q.set('id', id); else q.delete('id'); const s=q.toString(); history.replaceState(null, '', location.pathname+(s ? '?'+s : '')); };
  function open(it, p, h){ cur={id:it ? it.id : SY.newId('npr'), row:it||null, h:h||{log:[]}, base:it ? copy(p) : NP.blank(), p:copy(p), step:1, we:false, si:0, ym:'', vText:'', vRes:null}; TR.reset();
    $('#listView').hidden=true; $('#editView').hidden=false; urlId(it ? it.id : ''); st('', ''); render(true); SY.fit(); if(!it) $('#f-full').focus({preventScroll:true}); }
  function close(){ cur=null; TR.reset(); $('#editView').hidden=true; $('#listView').hidden=false; urlId(''); paintList(); SY.fit(); }
  const busy = () => { if(saving) toast('저장하는 중입니다.'); else if(upBusy) toast('포스터를 올리는 중입니다.'); return saving || upBusy; };
  $('#backBtn').onclick = () => { if(busy()) return; if(dirty()) SY.ask('저장하지 않은 내용이 있습니다.<br>저장하지 않고 목록으로 갈까요?', close, '저장하지 않고 나가기'); else close(); };
  window.addEventListener('beforeunload', e=>{ if(navigator.userActivation && !navigator.userActivation.hasBeenActive) return;   // 사람이 한 번도 누르거나 치지 않은 화면(자동 점검 등)은 브라우저가 어차피 막고 오류만 남기므로 걸지 않음
    if(dirty() || saving || upBusy){ e.preventDefault(); e.returnValue=''; } });

  // ---------- 저장 ----------
  async function save(force, okd=[]){ if(!cur || busy()) return; const c=cur;   // okd: 「내 값으로 저장」을 허락받은 칸
    if(!c.p.full.trim()){ go(1); toast('상품명(국문)을 넣어 주세요.'); $('#f-full').focus(); return; }
    if(c.row && !dirty() && !force){ toast('바뀐 내용이 없습니다.'); return; }
    saving=true; $('#saveBtn').disabled=true; st('저장 중…', 'wait'); await TR.wait(); let snap=copy(c.p), out=snap, revive=force==='revive', ok=false, joined=false;
    try{ for(let n=0; n<4; n++){ const now=new Date().toISOString(), ch=NP.changed(c.base, out), h={...c.h, v:1, p:out, at:now, by:me, log:[...(c.h.log||[]), {at:now, by:me, what:!c.row ? '새 상품' : ch.join(' · ')||'저장'}].slice(-200)};
        const item={...(c.row||{}), id:c.id, callType:TYPE, saved:(c.row && c.row.saved)||now, takenBy:me, owner:'', summary:`신규상품 ${out.full.trim()}`.slice(0,120), history:JSON.stringify(h)}; delete item.deleted; delete item._pending;
        let j=await SY.call({action:'put', item, base:(c.row && c.row.updated)||''});
        if(revive && j.conflict==='deleted' && String(j.item.updated||'')===String((c.row||{}).updated||'')) j=await SY.call({action:'put', item});
        if(!j.conflict){ item.updated=j.updated||now; note(item); SY.live.post({t:'put', item}); const later=NP.merge(snap, c.p, out).p, again=!NP.eq(later, c.p); c.row=item; c.h=h; c.base=copy(out); c.p=later;   // 저장하는 사이에 더 적은 것은 그대로 남김
          rows=[parse(item), ...rows.filter(x=>x.it.id!==c.id)]; ok=true; if(cur===c){ urlId(c.id); st(`저장됨 ${hm(new Date())}`, 'ok'); if(again || joined){ joined=false; render(); } } break; }
        const their=parse(j.item); if(!their) throw new Error('conflict'); const m=NP.merge(c.base, out, their.p), who=esc(their.h.by||'다른 사람');
        const adopt = () => { c.row=their.it; c.h=their.h; c.base=copy(their.p); out=m.p; c.p=NP.merge(snap, c.p, out).p; snap=copy(out); joined=true; };   // 저장이 뒤에 실패해도 다른 사람 것이 되돌아가지 않게 화면 값도 함께 합침
        if(j.conflict==='deleted'){ st('저장 못 함', 'bad'); SY.ask(`이 상품은 그사이 삭제되었습니다.${m.clash.length ? `<br>${who}님이 같은 칸을 고쳤습니다: ${m.clash.map(esc).join(' · ')}` : ''}<br>되살려서 ${m.clash.length ? '내 값으로 ' : ''}저장할까요?`, ()=>{ if(cur===c){ adopt(); render(); save('revive', m.clash); } }, '되살려 저장'); break; }
        const no=m.clash.filter(x=>!okd.includes(x));
        if(no.length){ st('저장 못 함', 'bad'); SY.ask(`그사이 <b>${who}</b>님이 같은 칸을 고쳐 저장했습니다.<br>${no.map(esc).join(' · ')}<br>내가 적은 값으로 저장할까요?`, ()=>{ if(cur===c) save('mine', [...okd, ...no]); }, '내 값으로 저장'); break; }
        adopt(); toast(`${their.h.by||'다른 사람'}님이 고친 내용과 합쳐 저장합니다.`); }
    }catch(e){ st('저장하지 못했습니다', 'bad'); toast('저장하지 못했습니다: '+errOf(e), 4000); }
    finally{ saving=false; $('#saveBtn').disabled=false; if(joined && cur===c) render(); mark(); }
    return ok; }
  $('#saveBtn').onclick = () => save();

  // ---------- 그리기 공통 ----------
  const HELP = {
    price: () => '<ul><li>관람료는 면세, 나머지 구성요소는 과세입니다.</li><li>구성요소별 할인을 먼저 빼고, 일괄 할인을 총액에 한 번 더 뺍니다.</li><li>일괄 할인은 면세 · 과세 비율대로 나누고 1원 단위로 반올림합니다.</li></ul>',
    poster: () => '<ul><li>체크한 뒤 양식의 값이 바뀌면 그 항목의 체크가 풀립니다.</li><li>포스터를 바꾸면 체크가 모두 풀립니다.</li></ul>',
    cal: () => '<p>위에서부터 먼저 맞는 것으로 정해집니다.</p><ul><li>설날 · 추석 당일, 첫 화면 캘린더에 「휴관」으로 등록된 날 → 휴관</li><li>체크하지 않은 운영 요일 → 운영일 아님</li><li>토 · 일 · 공휴일 → 주말/공휴일 상품</li><li>그 밖 → 평일 상품</li></ul><p>날짜를 누르면 평일 → 주말/공휴일 → 운영일 아님 → 휴관 순으로 바뀝니다.</p>'};
  const helpBtn = k => `<button type="button" class="sy-help" data-help="${k}" aria-label="설명">?</button>`;
  function go(n){ cur.step=n; render(true); }
  function render(top){ const B=$('#body'); if(top) B.scrollTop=0;
    const foc=document.activeElement && B.contains(document.activeElement) ? document.activeElement.id : '';
    $('#steps').innerHTML = STEPS.map(([l,s],i)=>`<button type="button" data-step="${i+1}" aria-pressed="${cur.step===i+1}"><span class="np-l">${i+1}. ${l}</span><span class="np-s">${s}</span></button>`).join('');
    B.innerHTML = [formHTML, previewHTML, posterHTML, calHTML, verifyHTML][cur.step-1]() + navHTML();
    B.querySelectorAll('[data-help]').forEach(b=>SY.help(b, HELP[b.dataset.help]));
    if(cur.step===1){ B.querySelectorAll('input[type=date]').forEach(d=>SY.dateBox(d, {bad:m=>toast(m)})); derive(); TR.paint(); }
    if(cur.step===3) posterLoad();
    if(top){ B.scrollTop=0; if(matchMedia('(max-width:760px)').matches) window.scrollTo(0,0); }
    else if(foc && document.getElementById(foc)) document.getElementById(foc).focus({preventScroll:true});
    mark(); }
  const navHTML = () => { const n=cur.step, B=[]; if(n>2) B.push(`<button type="button" class="btn" data-step="${n-1}">← ${STEPS[n-2][0]}</button>`); if(n>1) B.push('<button type="button" class="btn" data-step="1">양식으로 돌아가기</button>');
    if(n<5) B.push(`<button type="button" class="btn primary" data-step="${n+1}">다음 단계: ${STEPS[n][0]}</button>`); return `<div class="np-nav">${B.join('')}</div>`; };
  $('#editView').addEventListener('click', e=>{ const b=e.target.closest('[data-step]'); if(b) go(+b.dataset.step); });

  // ---------- 1. 입력 양식 ----------
  const get = path => path.split('.').reduce((o,k)=>o==null ? o : o[k], cur.p);
  const put = (path, v) => { const K=path.split('.'), l=K.pop(); K.reduce((o,k)=>o[k], cur.p)[l]=v; };
  const fid = path => 'f-'+path.replace(/\./g,'-');
  const REQ=' <span class="np-req" title="필수">*</span>';
  const inp = (path, o={}) => { const v=get(path), k=o.k||'text', show=k==='won' ? (v===''||v==null ? '' : NP.com(NP.num(v))) : v;
    const A=`id="${fid(path)}" data-f="${path}" data-k="${k}"${o.lab ? ` aria-label="${esc(o.lab)}"` : ''}${o.ph ? ` placeholder="${esc(o.ph)}"` : ''}${o.off ? ' disabled' : ''}`;
    if(k==='area') return `<textarea class="np-in" ${A} rows="${o.rows||3}"${o.en ? '' : ' data-ime="ko"'}>${esc(show)}</textarea>`;
    if(k==='date') return `<input class="np-in" type="date" ${A} value="${esc(show)}">`;
    return `<input class="np-in${k==='time' ? ' np-time' : ''}" type="text" ${A} value="${esc(show)}" autocomplete="off"${k==='text' ? (o.en ? '' : ' data-ime="ko"') : ` inputmode="${k==='pct' ? 'decimal' : 'numeric'}"`}${k==='time' ? ' maxlength="5"' : ''}>`; };
  const fld = (label, body, o={}) => { const l=o.path ? `<label for="${fid(o.path)}">${label}${o.req ? REQ : ''}</label>` : `<span class="np-lb">${label}${o.req ? REQ : ''}</span>`;   // o.head: 제목 옆에 놓는 것 (빈 글이면 옆 칸과 높이만 맞춤)
    return `<div class="np-f${o.s ? ' s'+o.s : ''}">${o.head===undefined ? l : `<div class="np-lbrow">${l}${o.head}</div>`}${body}</div>`; };
  const F = (label, path, o={}) => fld(label, inp(path, o), {...o, path});
  const pick = (path, L, o={}) => `<select class="sy-sel" id="${fid(path)}" data-f="${path}" data-k="sel"${o.lab ? ` aria-label="${esc(o.lab)}"` : ''}>${L.map(x=>{ const [v,t]=Array.isArray(x) ? x : [x,x]; return `<option value="${esc(v)}"${String(get(path))===String(v) ? ' selected' : ''}>${esc(t)}</option>`; }).join('')}</select>`;
  const times = (a, b, la, lb) => `<span class="np-span">${inp(a, {k:'time', ph:'09:00', lab:la})}<span>~</span>${inp(b, {k:'time', ph:'18:00', lab:lb})}</span>`;
  const autoLine = (k, btn) => `<div class="np-auto"><span class="np-edited" id="ed-${k}" hidden>직접수정함</span><button type="button" class="btn sm" data-refill="${k}">${btn}</button></div>`;
  const rmBtn = (attr, lab) => `<button type="button" class="ic-btn" ${attr} title="${esc(lab)}" aria-label="${esc(lab)}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`;
  const DT = [['','없음'],['%','%'],['원','원']];
  const discCell = (tp, vp, lab) => `<span class="np-disc">${pick(tp, DT, {lab:lab+' 할인 방식'})}${inp(vp, {k:get(tp)==='%' ? 'pct' : 'won', lab:lab+' 할인 값', off:!get(tp)})}</span>`;
  function priceTable(){ const p=cur.p, G=NP.groups(p), sumRow=(k, t, cls)=>`<tr class="np-sum ${cls||''}"><th colspan="2" scope="row">${t}</th>${G.map(([g,l])=>`<td data-sum="${k}.${g}" data-l="${l}"></td>`).join('')}<td class="np-pad" colspan="2"></td></tr>`;
    const row=(name, tag, cells, disc, rm)=>`<tr><td class="np-cn">${name}</td><td class="np-ct">${tag}</td>${cells}<td data-l="할인">${disc}</td><td class="np-rm">${rm}</td></tr>`;
    return `<div class="tw"><table class="np-price${p.noSplit ? ' two' : ''}"><thead><tr><th>구성요소</th><th>구분</th>${G.map(([,l])=>`<th>${l}</th>`).join('')}<th>할인</th><th></th></tr></thead><tbody>`
      + (p.feeOff ? '' : row(`<b>관람료</b>${REQ}`, '<span class="tag grp">면세</span>', G.map(([k,l])=>`<td data-l="${l}">${inp('fee.'+k, {k:'won', lab:'관람료 '+l})}<span class="np-edited" data-feeed="${k}" hidden>직접수정함</span></td>`).join(''), discCell('feeD.t','feeD.v','관람료'), rmBtn('data-feeoff','관람료 삭제')))
      + p.comps.map((c,i)=>row(inp(`comps.${i}.name`, {lab:`${i+1}번째 과세 구성요소 이름`, ph:'구성요소 이름'}), '<span class="tag ind">과세</span>', G.map(([k,l])=>`<td data-l="${l}">${inp(`comps.${i}.amt.${k}`, {k:'won', lab:`${c.name||(i+1)+'번째 구성요소'} ${l}`})}</td>`).join(''), discCell(`comps.${i}.t`, `comps.${i}.v`, c.name||`${i+1}번째 구성요소`), rmBtn(`data-rmcomp="${i}"`, '구성요소 삭제'))).join('')
      + `</tbody><tfoot>${sumRow('list','정가 합계')}${sumRow('disc','할인 합계','minus')}${sumRow('fee','면세 합계')}${sumRow('tax','과세 합계')}${sumRow('tot','총 합계(할인 후)','tot')}</tfoot></table></div>`; }
  function formHTML(){ const p=cur.p, sec=(t, body, extra)=>`<section class="np-sec"><h3 class="sy-ttl"><span>${t}</span>${extra||''}</h3><div class="np-g">${body}</div></section>`;
    return sec('1. 기본 정보', F('상품명(국문)','full',{s:2, req:1}) + fld('상품명(영문)', inp('en',{en:1})+trBox('en'), {s:2, req:1, path:'en'}) + F('상품구성','comp',{s:4}) + F('상품 설명','desc',{s:4, k:'area'}))
      + sec('2. 판매·예약 설정', fld('예약기능 사용 여부', `<span class="sy-seg np-seg" role="group" aria-label="예약기능 사용 여부"><button type="button" id="f-res1" data-res="1" aria-pressed="${p.reserve}">사용</button><button type="button" id="f-res0" data-res="0" aria-pressed="${!p.reserve}">미사용</button></span>`, {req:1})
        + F('예약가능기간(며칠 전까지)','days',{k:'int'}) + F('최소 예약인원','min',{k:'int'}) + F('1회 구매 최대인원','max',{k:'int', req:1}) + fld('관람/식사 인원편성', pick('team',['Y','N']), {path:'team'}) + fld('홈페이지 예약할인', pick('disc', NP.DISC), {path:'disc', s:2}))
      + sec('3. 금액', `<div class="np-f s4">${priceTable()}<div class="np-row"><button type="button" class="btn sm" id="addComp">+ 과세 구성요소 추가</button>${p.feeOff ? '<button type="button" class="btn sm" id="feeBack">+ 관람료(면세) 다시 추가</button>' : ''}<span class="np-bulk"><span class="np-lb">일괄 할인</span>${discCell('bulk.t','bulk.v','일괄')}</span></div></div>`
        + fld('화면 표시 가격', `<input class="np-in" type="text" id="f-price" data-auto="price" data-ime="ko" autocomplete="off">${autoLine('price','금액으로 다시 채우기')}`, {s:4, req:1, path:'price'}), `${helpBtn('price')}<label class="np-ck"><input type="checkbox" id="f-noSplit"${p.noSplit ? ' checked' : ''}> 성인/학생 구분 없음</label>`)
      + sec('4. 이용·식사', fld('운영 기간', `<span class="np-span">${inp('opFrom',{k:'date', lab:'운영 시작일'})}<span>~</span>${inp('opTo',{k:'date', lab:'운영 종료일'})}</span><span class="np-err" id="opErr" hidden>종료일이 시작일보다 앞입니다.</span>`, {s:2})
        + fld('운영 요일', `<span class="np-days">${NP.DAYS.map((d,i)=>`<label class="np-ck"><input type="checkbox" id="f-wd${i}" data-wd="${i}"${p.wd[i] ? ' checked' : ''}> ${d}</label>`).join('')}</span>`, {s:2})
        + fld('입/퇴장 시간 <small>입/퇴장 시간 수정이 필요할 경우 변경해 주세요</small>', times('useFrom','useTo','입장 시간','퇴장 시간'), {s:2}) + F('마지막 입장시간','last',{k:'time', ph:'17:00'}) + '<div class="np-f np-gap"></div>'
        + fld(`식사여부${REQ} <small class="np-warn">팀제한 필요 시 꼭 적용시켜 주세요</small>`, `<span class="np-days">${[[1,'적용'],[0,'미적용']].map(([v,t])=>`<label class="np-ck"><input type="radio" name="meal" id="f-meal${v}" data-meal="${v}"${!!v===p.meal ? ' checked' : ''}> ${t}</label>`).join('')}</span>`, {s:2})
        + fld('식사(프로그램) 시간', `${p.sess.map((x,i)=>`<div class="np-line"><b data-un="${i+1}">${i+1}${esc(NP.unit(p))}</b>${times(`sess.${i}.from`,`sess.${i}.to`,`${i+1}번째 회차 시작 시간`,`${i+1}번째 회차 종료 시간`)}${i ? rmBtn(`data-rmsess="${i}"`, `${i+1}번째 회차 삭제`) : '<i class="np-rmgap"></i>'}</div>`).join('')}<div class="np-row"><button type="button" class="btn sm" id="addSess">+ 회차 추가</button><label class="np-unit"><span class="np-lb">단위</span>${inp('unit',{ph:'부'})}</label></div>`, {s:2})
        + fld('운영일', `<textarea class="np-in" id="f-opDay" data-auto="opDay" rows="2" data-ime="ko"></textarea>${autoLine('opDay','운영 요일로 다시 채우기')}`, {s:4, path:'opDay'})
        + F('식사장소','place',{s:4, off:!p.meal}) + F('식사/프로그램 시간 및 장소 타이틀','mtitle',{s:2, req:1, head:`<span class="sy-seg np-seg" role="group" aria-label="타이틀 구분">${NP.MKIND.map((k,i)=>`<button type="button" id="f-mk${i}" data-mk="${k}" aria-pressed="${p.mtitle.trim()===NP.mtitleOf(k)}">${k}</button>`).join('')}</span>`})
        + fld('식사/프로그램 시간 및 장소 내용', `<textarea class="np-in" id="f-mbody" data-auto="mbody" rows="3" data-ime="ko"></textarea>${autoLine('mbody','회차 시간으로 다시 채우기')}`, {s:2, req:1, path:'mbody', head:''})
        + fld('전체 일정표', `${p.sched.map((x,i)=>`<div class="np-line np-sch">${times(`sched.${i}.from`,`sched.${i}.to`,`${i+1}번째 일정 시작`,`${i+1}번째 일정 종료`)}${inp(`sched.${i}.text`,{lab:`${i+1}번째 일정 내용`, ph:'내용'})}${rmBtn(`data-rmsched="${i}"`, '일정 삭제')}</div>`).join('')}<div class="np-row"><button type="button" class="btn sm" id="addSched">+ 일정 추가</button></div>`, {s:4}))
      + sec('5. 전시(노출) 설정', fld('게시일시(From ~ To)', `<span class="np-post"><span class="np-span">${inp('postFromD',{k:'date', lab:'게시 시작일'})}${inp('postFromT',{k:'time', ph:'00:00', lab:'게시 시작 시각'})}</span><span>~</span><span class="np-span">${inp('postToD',{k:'date', lab:'게시 종료일'})}${inp('postToT',{k:'time', ph:'00:00', lab:'게시 종료 시각'})}</span></span>`, {s:4}))
      + sec('6. 메시지 설정', fld('1일전 쉐프에게 메시지 발송', pick('chef',['N','Y']), {path:'chef'}) + F('공지사항 (예약 완료 메세지 추가 안내 내용)','notice',{s:4, k:'area', rows:4}) + fld('공지사항(영문)', inp('noticeEn',{k:'area', rows:4, en:1})+trBox('noticeEn'), {s:4, path:'noticeEn'})); }
  // 입력할 때마다 저절로 채워지는 곳만 바꿈 (칸을 다시 그리지 않음 — 커서가 튀지 않게)
  function derive(){ const p=cur.p, B=$('#body'), G=NP.calc(p);
    B.querySelectorAll('[data-sum]').forEach(t=>{ const [k,g]=t.dataset.sum.split('.'), v=G[g][k]; t.textContent = k==='disc' ? (v ? '−'+NP.com(v) : '0') : NP.com(v)+(k==='tot' ? '원' : ''); });
    B.querySelectorAll('[data-mk]').forEach(t=>t.setAttribute('aria-pressed', p.mtitle.trim()===NP.mtitleOf(t.dataset.mk)));
    B.querySelectorAll('[data-un]').forEach(t=>{ t.textContent=t.dataset.un+NP.unit(p); });
    B.querySelectorAll('[data-feeed]').forEach(t=>{ t.hidden = NP.num(p.fee[t.dataset.feeed])===NP.FEE[t.dataset.feeed]; });
    [['price',NP.price],['opDay',NP.opDay],['mbody',NP.mbody]].forEach(([k,fn])=>{ const el=$('#f-'+k); if(!el) return; const v=fn(p); if(el.value!==v) el.value=v; $('#ed-'+k).hidden=!p[k+'T']; });
    B.querySelectorAll('[data-k=time]').forEach(t=>{ if(t!==document.activeElement) t.classList.toggle('bad', !NP.okT(t.value)); });
    $('#opErr').hidden = !(p.opFrom && p.opTo && p.opFrom>p.opTo); }
  const B0=$('#body');
  B0.addEventListener('input', e=>{ if(!cur || cur.step===5 && e.target.id==='vText'){ if(cur) cur.vText=e.target.value; return; } const t=e.target, p=cur.p;
    if(t.dataset.auto){ p[t.dataset.auto]=t.value; p[t.dataset.auto+'T']=true; }
    else if(t.dataset.f){ const k=t.dataset.k, f=t.dataset.f; let v=t.value;
      if(k==='time'){ v=NP.fmtT(v); if(v!==t.value) t.value=v; t.classList.toggle('bad', v.length===5 && !NP.okT(v)); }
      else if(k==='int'){ v=v.replace(/\D/g,''); if(v!==t.value) t.value=v; }
      else if(k==='won'){ v=v.replace(/\D/g,''); if(v!=='') v=Number(v); }
      else if(k==='pct') v=v.replace(/[^0-9.]/g,'');
      put(f, v); if(TRF[f]){ p[f+'T']=true; TR.touch(f); } }
    else return;
    derive(); mark(); });
  B0.addEventListener('focusout', e=>{ if(!cur || cur.step!==1) return; const t=e.target; if(!t.dataset) return;
    if(t.dataset.k==='won' && t.value) t.value=NP.com(NP.num(t.value));
    if(t.dataset.k==='time') t.classList.toggle('bad', !NP.okT(t.value));
    Object.keys(TRF).forEach(k=>{ if(t.dataset.f===TRF[k].ko) TR.run(k, false); }); });
  B0.addEventListener('change', e=>{ if(!cur) return; const t=e.target, p=cur.p;
    if(t.dataset.k==='sel'){ put(t.dataset.f, t.value); if(/(^|\.)t$/.test(t.dataset.f)){ put(t.dataset.f.replace(/t$/, 'v'), ''); render(); } else mark(); return; }   // 할인 방식을 바꾸면 값은 비움 (10% 가 10원이 되지 않게)
    if(t.dataset.wd){ p.wd[+t.dataset.wd]=t.checked; derive(); mark(); return; }
    if(t.id==='f-noSplit'){ p.noSplit=t.checked; render(); return; }
    if(t.dataset.meal){ p.meal=t.dataset.meal==='1'; render(); return; }
    if(t.dataset.chk){ const x=NP.posterItems(p, closed).find(y=>y.k===t.dataset.chk); if(t.checked) p.chk[x.k]=x.sig; else delete p.chk[x.k]; render(); return; }
    if(t.id==='posterFile'){ const f=t.files && t.files[0]; t.value=''; if(f) posterPut(f); } });
  B0.addEventListener('click', e=>{ if(!cur) return; const b=e.target.closest('button, img[data-zoom]'); if(!b) return; const p=cur.p, d=b.dataset, foc=id=>{ const x=document.getElementById(id); if(x) x.focus(); };
    if(d.refill){ p[d.refill+'T']=false; p[d.refill]=''; derive(); mark(); return; }
    if(d.mk){ p.mtitle=NP.mtitleOf(d.mk); $('#f-mtitle').value=p.mtitle; derive(); mark(); return; }
    if(d.res){ p.reserve=d.res==='1'; render(); return; }
    if(b.id==='addComp'){ p.comps.push({name:'', amt:{a:'',s:'',wa:'',ws:''}, t:'', v:''}); render(); foc(fid(`comps.${p.comps.length-1}.name`)); return; }
    if(d.rmcomp){ p.comps.splice(+d.rmcomp,1); render(); return; }
    if('feeoff' in d){ p.feeOff=true; render(); return; }
    if(b.id==='feeBack'){ p.feeOff=false; render(); return; }
    if(b.id==='addSess'){ p.sess.push({from:'', to:''}); render(); foc(fid(`sess.${p.sess.length-1}.from`)); return; }
    if(d.rmsess){ p.sess.splice(+d.rmsess,1); render(); return; }
    if(b.id==='addSched'){ p.sched.push({from:'', to:'', text:''}); render(); foc(fid(`sched.${p.sched.length-1}.from`)); return; }
    if(d.rmsched){ p.sched.splice(+d.rmsched,1); render(); return; }
    if(d.tr){ TR.run(d.tr, true); return; }
    if(d.papago){ TR.papago(d.papago); return; }
    if(d.we){ cur.we=d.we==='1'; render(); return; }
    if(d.si){ cur.si=+d.si; render(); return; }
    if(d.ym){ cur.ym=d.ym; render(); return; }
    if(d.day){ p.ov=NP.cycle(p, d.day, closed); render(); return; }
    if(d.zoom){ $('#zoomImg').src=b.src; openWin('#zoomWin'); return; }
    if(b.id==='vRun'){ cur.vText=$('#vText').value; cur.vRes=cur.vText.trim() ? 1 : null; if(!cur.vRes) toast('등록한 화면의 텍스트를 붙여 넣어 주세요.'); render(); return; }
    if(b.id==='vClear'){ cur.vText=''; cur.vRes=null; render(); } });

  // ---------- 영문 번역 (브라우저 안 · 서버로 보내지 않음) — 상품명(영문) · 공지사항(영문) 이 같이 씀 ----------
  //  영문 칸 k 마다 {ko:국문 칸, opt:필수 아님} · 저장은 p[k] 글 · p[k+'T'] 직접수정함 · p[k+'For'] 그 번역의 바탕이 된 국문
  const TRF = {en:{ko:'full'}, noticeEn:{ko:'notice', opt:1}};
  const trBox = k => `<div class="np-auto" id="tr-${k}"></div>`;
  const TR = (()=>{ const PAIR={sourceLanguage:'ko', targetLanguage:'en'}, KS=Object.keys(TRF), S={}; let can=null, eng=null; KS.forEach(k=>{ S[k]={state:'', seq:0, job:null}; });   // 칸마다 따로 — 잇달아 번역해도 서로 섞이지 않음
    const has = () => typeof self.Translator!=='undefined' && typeof self.Translator.create==='function';
    (async()=>{ try{ can = has() && !['unavailable', ''].includes(await Promise.race([self.Translator.availability(PAIR), new Promise(r=>setTimeout(()=>r(''), 5000))])); }catch(_){ can=false; } paint(); })();
    const koOf = (c, k) => String(c.p[TRF[k].ko]||'').trim();
    function paint1(k){ const L=$('#tr-'+k); if(!L || !cur) return; const hand=cur.p[k+'T'], state=S[k].state;
      L.innerHTML = `<span class="${hand && !state ? 'np-edited' : 'np-state'}" role="status">${esc(state || (hand ? '직접수정함' : ''))}</span>`
        + (can ? `<button type="button" class="btn sm" data-tr="${k}">국문으로 다시 번역</button>` : '') + (can===false || state ? `<button type="button" class="btn sm" data-papago="${k}">파파고 열기</button>` : ''); }
    const paint = () => KS.forEach(paint1);
    // 번역기는 하나를 같이 씀 (모델 내려받기도 한 번) · 실패하면 다음에 새로 만듦
    const engine = () => eng || (eng = self.Translator.create({...PAIR, monitor(m){ m.addEventListener('downloadprogress', e=>KS.forEach(k=>{ if(S[k].job && S[k].state){ S[k].state=`번역 준비 중… ${Math.round((e.loaded||0)*100)}%`; paint1(k); } })); }}));
    async function lines(ko){ const E=await engine(), out=[]; for(const s of ko.split('\n')){ if(!s.trim()){ out.push(''); continue; } const t=String(await E.translate(s.trim())||'').trim(); if(!t) throw new Error('empty'); out.push(s.match(/^\s*/)[0]+t); } return out.join('\n'); }   // 줄마다 따로 번역해 줄바꿈을 그대로 둠
    async function go1(k, force){ const c=cur, s=S[k]; if(!c) return; const ko=koOf(c, k), set=(v, by)=>{ c.p[k]=v; c.p[k+'T']=false; c.p[k+'For']=by; s.state=''; const el=$('#f-'+k); if(el) el.value=v; paint1(k); mark(); if(!saving) st('', ''); };
      if(!ko){ if(TRF[k].opt && !c.p[k+'T'] && (c.p[k] || s.state)){ s.seq++; set('', ''); } return; }   // 국문을 지우면 저절로 채웠던 영문도 비움
      if(!can || (!force && (c.p[k+'T'] || c.p[k+'For']===ko))) return; const my=++s.seq, live=()=>my===s.seq && cur===c;
      s.state='번역 중…'; paint1(k);
      try{ const out=await lines(ko); if(live()) set(out, ko); }
      catch(_){ eng=null; if(live()){ s.state='번역하지 못했습니다'; paint1(k); } } }
    const run = (k, force) => { const s=S[k], j=go1(k, force).finally(()=>{ if(s.job===j) s.job=null; }); s.job=j; };
    const wait = () => { const J=KS.map(k=>S[k].job).filter(Boolean); return J.length ? Promise.race([Promise.all(J), new Promise(r=>setTimeout(r, 6000))]) : null; };   // 저장은 하고 있던 번역을 잠깐 기다림
    const drop = k => { S[k].seq++; S[k].state=''; };
    // 파파고 주소에 다 못 싣는 긴 글은 복사해 두고 빈 파파고를 엶
    const papago = k => { const ko=koOf(cur, k), u='https://papago.naver.com/?sk=ko&tk=en', q=encodeURIComponent(ko), long=q.length>4000; if(long){ SY.copy(ko); toast('국문을 복사했습니다. 파파고에 붙여 넣어 주세요.', 4000); } window.open(long ? u : u+'&st='+q, '_blank', 'noopener'); };
    return {run, wait, paint, papago, reset:()=>KS.forEach(drop), touch:k=>{ drop(k); paint1(k); }}; })();   // 사람이 영문 칸을 고치면 하고 있던 번역은 버림

  // ---------- 2. 변환 미리보기 (칸 자리 · 줄 바꿈은 관리자 화면 그대로) ----------
  const V = v => `<div class="np-pv">${esc(v)}</div>`, VT = v => `<div class="np-pv ta">${esc(v)}</div>`, VS = v => `<div class="np-pv sel"><span>${esc(v||'')}</span><svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M2 4l4 4 4-4"/></svg></div>`;
  const V2 = (a, b) => `<div class="np-pv2">${V(a)}${V(b)}</div>`, radio = L => `<div class="np-rd">${L.map(([t,on])=>`<span class="${on ? 'on' : ''}"><i></i>${t}</span>`).join('')}</div>`;
  const C = (r, c, w, label, body) => `<div class="np-f" style="grid-row:${r};grid-column:${c} / span ${w}"><span class="np-lb">${label}</span>${body}</div>`;
  const sumBox = L => `<section class="np-sec np-top">${L.map(([t,v])=>`<div class="np-f"><span class="np-lb">${t}</span>${V(v)}</div>`).join('')}</section>`;
  const seg = (lab, L) => `<span class="sy-seg np-seg" role="group" aria-label="${lab}">${L.map(([at,t,on])=>`<button type="button" ${at} aria-pressed="${on}">${t}</button>`).join('')}</span>`;
  function previewHTML(){ const p=cur.p; cur.si=Math.min(cur.si, p.sess.length-1); const v=NP.prodVals(p, cur.we, cur.si), s=NP.showVals(p), M=NP.missing(p);
    return (M.length ? `<p class="np-note">비어 있는 필수 항목: ${M.map(esc).join(' · ')}</p>` : '')
      + sumBox([['운영 기간', p.opFrom||p.opTo ? `${p.opFrom} ~ ${p.opTo}` : ''], ['운영 요일', NP.wdText(p)], ['식사(프로그램) 시간', NP.sessText(p)]])
      + `<section class="np-sec"><div class="np-phead"><h3>① 상품 정보 화면</h3>${seg('금액', [['id="t-wd" data-we="0"','평일 금액으로 보기',!cur.we],['id="t-we" data-we="1"','주말·공휴일 금액으로 보기',cur.we]])}${p.sess.length>1 ? seg('회차', p.sess.map((_,i)=>[`id="t-s${i}" data-si="${i}"`, esc(`${i+1}${NP.unit(p)}`), i===cur.si])) : ''}</div>
        <p class="np-now">지금 보는 상품: <b>${esc(NP.prodName(p, cur.we, cur.si))}</b></p>
        <div class="np-x">${[C(1,1,3,'상품구분 *',VS('')), C(1,4,3,'1회 구매 최대인원 *',V(v.max)), C(1,7,3,'예약가능기간(몇일전까지)',V(v.days)), C(1,10,3,'부가세(복합과세임) *',radio([['과세'],['면세']])),
          C(2,1,3,'상품코드 *',V('')), C(2,4,3,'상품명(Full) *',V(v.full)), C(2,7,2,'상품명(Short) *',V(v.short)), C(2,9,2,'우선순위 *',V('')), C(2,11,2,'관람/식사 인원편성',VS(v.team)),
          C(3,4,3,'상품명(Full) - 영문',V(v.fullEn)), C(3,7,2,'상품명(Short) - 영문',V(v.shortEn)), C(3,11,2,'홈페이지예약할인',VS(v.disc)),
          C(4,1,2,'성인 금액(면세+과세) *',V(v.aTot)), C(4,3,2,'성인(면세금액)',V(v.aFee)), C(4,5,2,'성인(과세금액) 자동계산',V(v.aTax)), C(4,7,2,'학생 금액(면세+과세) *',V(v.sTot)), C(4,9,2,'학생(면세금액)',V(v.sFee)), C(4,11,2,'학생(과세금액) 자동계산',V(v.sTax)),
          C(5,1,3,'이용 시간',V2(v.useFrom, v.useTo)), C(5,4,2,'마지막입장시간',V(v.last)), C(5,6,4,'식사여부<em>(팀제한 필요시 꼭 적용시켜주세요)</em> *',radio([['적용',p.meal],['미적용',!p.meal]])), C(5,10,3,'식사/이벤트 시간',V2(v.sessFrom, v.sessTo)),
          C(6,1,6,'비고',V('')), C(6,7,3,'표시색상',V('')), C(6,10,3,'방문자정보 필수 수집',VS('')),
          C(7,1,6,'메시지 - 발송 시 카테고리 *',`<div class="np-pv2">${VS('')}${V('')}<span class="np-send">테스트발송</span></div>`), C(7,7,3,'1일전 쉐프에게 메시지 발송여부',VS(v.chef)),
          C(8,1,3,'메시지(식사)-식사장소',VT(v.place)), C(8,4,3,'메시지(식사)-식사장소(영문)',VT('')), C(8,7,6,'메시지(식사)-식사장소에 따른 이용 안내',VT('')), C(9,1,12,'메시지-공지사항',VT(v.notice)), C(10,1,12,'메시지-공지사항(영문)',VT(v.noticeEn))].join('')}</div></section>
      <section class="np-sec"><h3>② 전시 기본 사항 화면</h3>
        <div class="np-x np-show">${[C(1,1,4,'진열타입',VS('')), C(2,1,8,'게시일시(From~To)',V2(s.postFrom, s.postTo)), C(2,9,2,'사용여부',VS('')), C(2,11,2,'표시순서',V('')),
          C(3,1,4,'전시분류',VS('')), C(3,5,4,'전시목록-이름',V(s.name)), C(3,9,4,'전시목록-금액',VT(s.price)), C(4,1,4,'전시목록-전시일정',V('')), C(4,5,8,'전시목록-간략내용',V(s.desc)), C(5,1,12,'운영일',VT(s.opDay)),
          C(6,1,4,'전시내용-가격(관람,식사) *',VS('')), C(6,5,8,'전시내용-가격(단일가격-직접입력) *',V(s.price2)), C(7,1,4,'전시내용-식사시간/장소 타이틀 *',V(s.mtitle)+'<span class="np-tg"><i></i>식사메뉴버튼표시</span>'), C(7,5,4,'전시내용-식사시간/장소 내용 *',VT(s.mbody)+'<em>※ 입력시 그 뒤 문단은 연하게 표시됨</em>'), C(7,9,4,'전시내용-식사이미지',VS('')),
          C(8,1,4,'최소예약인원',V(s.min)), C(8,5,8,'상품구성',V(s.comp)), C(9,1,3,'예약기능 사용 여부 *',`<span class="np-tg val${p.reserve ? ' on' : ''}"><i></i>${s.reserve}</span>`), C(9,4,6,'예약기능 사용 대체 멘트',V('')), C(10,1,3,'판매경로 *',radio([['자사'],['외부']])), C(10,4,6,'판매(외부)URL',V(''))].join('')}</div></section>`; }

  // ---------- 3. 포스터 검수 ----------
  const phCache={}, phLoad = id => phCache[id] ? Promise.resolve(phCache[id]) : SY.call({action:'mentImgGet', id}).then(j=>(phCache[id]=`data:${j.file.mime};base64,${j.file.data}`));
  let upBusy=false;
  function posterHTML(){ const p=cur.p, I=NP.posterItems(p, closed), n=I.filter(x=>x.on).length;
    return `<section class="np-sec"><div class="np-phead"><h3 class="sy-ttl"><span>③ 포스터 검수</span>${helpBtn('poster')}</h3><span class="np-badge${n===I.length ? ' ok' : ''}" id="pBadge">확인 ${n} / ${I.length}</span></div>
      <div class="np-poster"><div class="np-pimg"><label class="btn${upBusy ? ' busy' : ''}">${upBusy ? '올리는 중…' : p.poster ? '다른 포스터 올리기' : '포스터 이미지 올리기'}<input type="file" id="posterFile" accept="image/*" hidden${upBusy ? ' disabled' : ''}></label>
        ${p.poster ? `<img id="posterImg" data-zoom="1" alt="포스터">` : '<label class="np-drop" for="posterFile" id="posterDrop">포스터 이미지(PNG·JPG)</label>'}</div>
      <div class="np-chks">${I.map(x=>`<label class="np-chk${x.on ? ' on' : ''}"><input type="checkbox" id="c-${x.k}" data-chk="${x.k}"${x.on ? ' checked' : ''}><span><small>${x.t}</small><b>${esc(x.v||'(양식에 입력 없음)')}</b>${x.n ? `<em>${esc(x.n)}</em>` : ''}</span></label>`).join('')}</div></div></section>`; }
  function posterLoad(){ const im=$('#posterImg'), po=cur.p.poster; if(!im || !po) return; if(phCache[po.id]) im.src=phCache[po.id]; else phLoad(po.id).then(u=>{ if(im.isConnected) im.src=u; }).catch(()=>{ im.alt='포스터를 불러오지 못했습니다'; }); }
  // 올릴 때 줄임: 글자가 읽히게 긴 변 2400 부터 · 저장 값이 1.9MB 안에 들 때까지 (DB 값 하나 2MB)
  const shrink = file => new Promise((ok, no)=>{ const url=URL.createObjectURL(file), im=new Image(); im.onerror=()=>{ URL.revokeObjectURL(url); no(new Error('이 파일은 이미지로 열 수 없습니다')); };
    im.onload=()=>{ try{ let u=''; for(const [max,q] of [[2400,.88],[2400,.78],[2000,.78],[1600,.76],[1200,.72]]){ const k=Math.min(1, max/Math.max(im.naturalWidth, im.naturalHeight)), c=document.createElement('canvas'); c.width=Math.max(1, Math.round(im.naturalWidth*k)); c.height=Math.max(1, Math.round(im.naturalHeight*k));
        const g=c.getContext('2d'); g.fillStyle='#fff'; g.fillRect(0,0,c.width,c.height); g.drawImage(im,0,0,c.width,c.height); u=c.toDataURL('image/jpeg', q); if(u.length<1.9e6) break; } URL.revokeObjectURL(url); ok(u); }catch(e){ URL.revokeObjectURL(url); no(e); } }; im.src=url; });
  async function posterPut(file){ if(upBusy) return; const c=cur; upBusy=true; render();
    try{ const u=await shrink(file), j=await SY.call({action:'mentImgPut', name:'신규상품 포스터.jpg', mime:'image/jpeg', data:u.split(',')[1]}); phCache[j.file.id]=u; c.p.poster={id:j.file.id, name:String(file.name||'').slice(0,80), at:new Date().toISOString(), by:me}; c.p.chk={}; }
    catch(e){ toast('포스터를 올리지 못했습니다: '+errOf(e), 4000); }
    finally{ upBusy=false; if(cur && cur.step===3) render(); else mark(); } }
  const filesOf = e => e.dataTransfer && [...(e.dataTransfer.types||[])].includes('Files');
  B0.addEventListener('dragover', e=>{ if(cur && cur.step===3 && filesOf(e)) e.preventDefault(); });
  B0.addEventListener('drop', e=>{ if(!cur || cur.step!==3 || !filesOf(e)) return; e.preventDefault(); const f=[...e.dataTransfer.files].find(x=>/^image\//.test(x.type)); if(f) posterPut(f); });

  // ---------- 4. 캘린더 등록일 ----------
  const T2 = t => `<span class="np-l">${NP.TYPE[t]}</span><span class="np-s">${SHORT[t]}</span>`;
  function calHTML(){ const p=cur.p, Ms=NP.months(p), head='<h3 class="sy-ttl"><span>④ 캘린더 등록일</span>'+helpBtn('cal')+'</h3>';
    if(!Ms.length) return `<section class="np-sec">${head}<p class="np-none">운영 기간을 입력하면 월별 등록일이 표시됩니다</p></section>`;
    if(!Ms.includes(cur.ym)) cur.ym=Ms[0]; const ym=cur.ym, D=NP.monthDays(ym), S=NP.monthSum(p, ym, closed), G=NP.calc(p), L=NP.sessList(p), miss=NP.holMissing(p);
    const cells=Array(NP.dow(D[0])).fill('<div class="np-day blank"></div>').concat(D.map(d=>{ const t=NP.typeOf(p, d, closed), w=NP.dow(d), h=NP.holName(d), n=+d.slice(8); if(!t) return `<div class="np-day out"><b>${n}</b></div>`;
      return `<button type="button" class="np-day" id="d-${d}" data-day="${d}" aria-label="${esc(`${NP.dispD(d)}${h ? ' '+h : ''} ${NP.TYPE[t]}`)}"><span class="np-dn${w===0||h ? ' sun' : w===6 ? ' sat' : ''}"><b>${n}</b>${NP.edited(p, d, closed) ? '<i>수정</i>' : ''}</span>${h ? `<small class="np-hol">${esc(h)}</small>` : ''}<span class="np-ty ${t}">${T2(t)}</span>${t==='wd'||t==='we' ? L.map(x=>`<small>${esc(p.sess.length>1 ? x.tag+x.from : NP.span(x))}</small>`).join('') : ''}</button>`; }));
    while(cells.length%7) cells.push('<div class="np-day blank"></div>');
    const pr=(a,s)=>p.noSplit ? NP.com(a.tot)+'원' : `성인 ${NP.com(a.tot)}원 / 학생 ${NP.com(s.tot)}원`, box=(t, name, sub)=>`<div class="np-f"><span class="np-lb"><span class="np-ty ${t}">${name}</span> ${S[t].length}일</span><div class="np-pv plain">${S[t].join(', ')}</div>${sub ? `<span class="np-state">${sub}</span>` : ''}</div>`;
    return `<section class="np-sec">${head}<div class="sy-seg np-seg np-months" role="group" aria-label="월">${Ms.map(m=>`<button type="button" id="m-${m}" data-ym="${m}" aria-pressed="${m===ym}">${NP.monthLab(m)}</button>`).join('')}</div>
      ${miss.length ? `<p class="np-note" id="holWarn">${miss.join(' · ')}년 공휴일이 반영되지 않았습니다. 해당 날짜를 눌러 직접 바꿔 주세요.</p>` : ''}${NP.monthCut(p) ? '<p class="np-note">운영 기간이 길어 앞의 36개월만 보입니다.</p>' : ''}
      <h4 class="np-ym">${NP.monthLab(ym)}</h4><div class="np-cal">${['일','월','화','수','목','금','토'].map((d,i)=>`<div class="np-dow${i===0 ? ' sun' : i===6 ? ' sat' : ''}">${d}</div>`).join('')}${cells.join('')}</div></section>
      <section class="np-sec"><h3>${NP.monthLab(ym)} 등록 요약</h3><div class="np-sumg">${box('wd','평일 상품 등록일','평일 금액: '+pr(G.a,G.s))}${box('we','주말/공휴일 상품 등록일','주말/공휴일 금액: '+pr(G.wa,G.ws))}${box('off','운영일 아닌 날')}${box('closed','휴관일')}</div>
      ${L.length ? `<div class="np-f"><span class="np-lb">날짜마다 등록할 회차</span><div class="np-pv plain">${esc(NP.sessText(p))}</div></div>` : ''}</section>`; }

  // ---------- 5. 최종 교차검증 ----------
  const STN = {ok:'일치', bad:'불일치', miss:'누락', none:'항목 없음'};
  function verifyHTML(){ const R=cur.vRes ? NP.verify(cur.p, cur.vText) : null;
    return `<section class="np-sec"><h3>⑤ 최종 교차검증</h3><textarea class="np-in np-vt" id="vText" aria-label="등록한 화면의 텍스트 붙여 넣기" placeholder="등록을 마친 화면의 텍스트를 붙여 넣어 주세요">${esc(cur.vText)}</textarea>
      <div class="np-row"><button type="button" class="btn primary" id="vRun">검증하기</button><button type="button" class="btn" id="vClear">지우기</button></div></section>`
      + (R ? `<section class="np-sec" id="vOut"><div class="np-phead"><h3>검증 결과</h3>${Object.keys(STN).map(k=>`<span class="np-badge ${k}">${STN[k]} ${R.sum[k]}</span>`).join('')}</div>${R.warn.map(w=>`<p class="np-note">${esc(w)}</p>`).join('')}
        <p class="np-state">부가세 · 식사여부 · 예약기능 · 판매경로와 양식에 없는 항목은 비교하지 않습니다. 등록 화면에서 직접 확인해 주세요.</p></section>`
        + R.blocks.map(b=>`<section class="np-sec np-vb"><div class="np-phead"><h3>${esc(b.title)}</h3><span class="np-badge ${b.bad ? 'bad' : 'ok'}">${b.bad ? `확인 필요 ${b.bad}건` : '모두 일치'}</span></div><table class="np-vtab"><thead><tr><th>항목</th><th>양식 값</th><th>붙여 넣은 값</th><th>결과</th></tr></thead><tbody>${b.rows.map(r=>`<tr class="${r.st}"><th scope="row">${esc(r.name)}</th><td data-l="양식">${esc(r.exp||'(빈칸)')}</td><td data-l="등록">${esc(r.st==='none' ? '' : r.act||'(빈칸)')}</td><td class="st">${STN[r.st]}</td></tr>`).join('')}</tbody></table></section>`).join('') : ''); }

  // ---------- 창 ----------
  const openWin = id => { $(id).hidden=false; $(id+' .panel').focus({preventScroll:true}); };
  document.addEventListener('click', e=>{ const x=e.target.closest('.pmodal [data-x]'); if(x) x.closest('.pmodal').hidden=true; else if(e.target.id==='logWin' || e.target.id==='zoomWin') e.target.hidden=true; });
  document.addEventListener('keydown', e=>{ if(e.key!=='Escape') return; const w=['#askModal','#zoomWin','#logWin'].find(id=>!$(id).hidden); if(w==='#askModal') $('#askNo').click(); else if(w) $(w).hidden=true; });
  $('#logBtn').onclick = () => { const L=[...(cur.h.log||[])].reverse(); $('#logList').innerHTML = L.length ? L.map(x=>`<li><small>${esc(SY.atStamp(x.at))} · ${esc(x.by||'')}</small><span>${esc(x.what||'')}</span></li>`).join('') : '<li>수정 기록이 없습니다.</li>'; openWin('#logWin'); };

  // ---------- 시작 ----------
  const want=new URLSearchParams(location.search).get('id');
  load().then(ok=>{ if(!ok || !want || cur) return; const r=rows.find(x=>x.it.id===want); if(r) open(r.it, r.p, r.h); else { urlId(''); toast('찾는 상품이 없습니다. 삭제되었을 수 있습니다.', 4000); } });
  SY.live.on(m=>{ note(m.item); if(m.t==='del' || (m.item && (m.item.callType===TYPE || m.item.id==='calendardb'))) load(); });
  SY.live.onRev(()=>load(true));
})();
