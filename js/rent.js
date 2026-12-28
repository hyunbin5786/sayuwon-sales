// ===== 대관 규정 및 상품 (rent.html · 2026-11-24) =====
// 대관 상품 한 줄 = 항목 · 산출 기준 · 기준 금액 · 추가 대관 · 추가 항목 · 장소 · 기타 조건. 칸 안은 여러 줄 그대로 (줄바꿈)
// 저장: 공유 기록(calls) 한 줄 id rentdb · 통화 구분 「대관규정」 · 수정 기록 칸 {rows:[{id, item, basis, price, extra, place, note}], log:[{at, by, what}]}
//   아직 아무도 고치지 않았으면 아래 DEFAULT(2026-11-24 노션 표 + 웨딩 · 돌잔치 · 룩북 · CF 금액 안내)를 보여 주고, 처음 고칠 때 함께 저장
//   고치기 · 더하기 · 빼기 · 순서는 늘 최신을 받아 그 위에 (여러 명이 같이 고쳐도 덮어쓰지 않게) · 다른 컴퓨터에서 바뀌면 바로 다시 받음 (SY.live.onRev)
//   칸을 더 늘리려면 COLS 에 한 줄 더하면 됨 (예전 줄은 빈 칸으로 보임)
//   빼기 = 줄을 없애지 않고 같은 기록 줄의 trash:[{…항목, deleted:일시, deletedBy:사람}] 로 옮김 (2026-12-27 QA · 철칙 2 지우지 않는다) → 「삭제된 항목」 창에서 되살리기 · 모르는 칸(rest)은 저장할 때 그대로 둠
//   고치기 창: 고친 것이 있으면 「저장」 에 노란 점(헌법 여섯) · 고친 채 닫으면 닫을지 물음
(function(){
  const $ = s => document.querySelector(s), esc = SY.esc;
  const user = SY.user() || {}; $('#me').innerHTML = user.name ? `👤 <b>${esc(user.name)}</b>` : '';
  const toast = (m, ms=2600) => SY.toast(m, ms), st = SY.saveSt;   // 알림 · 저장 상태 = 공통 (js/common.js)
  const R=SY_RENT, {ID, TYPE, COLS, DEFAULT, first, places, placeShort} = R;   // 칸 · 처음 내용 · 읽기 · 자세히 보기 = js/rentrule.js (대관고객 응대의 보기 창과 같이 씀 · 2026-12-28)
  let rows=DEFAULT.map(r=>({...r})), log=[], trash=[], saved=false, loaded=false, busy=false, editId=null;

  // ---------- 받기 · 저장 ----------
  const fromItems = R.fromItems;
  const take = r => { rows=r.rows; log=r.log; trash=r.trash; saved=!!r.item; if(!$('#trashModal').hidden) trashPaint(); };
  async function fetchNow(){ const j=await SY.list(); return fromItems(j.items); }
  async function load(){ st('불러오는 중…','wait');
    if(!loaded) $('#body').innerHTML=SY.skel('table', 7, {cols:5, label:'대관 규정을 불러오는 중'});   // 받는 동안 표 자리에 스켈레톤 (2026-11-27)
    try{ take(await fetchNow()); loaded=true; st('',''); render(); }
    catch(e){ st(e.code==='bad_key' ? SY.authFail() : '불러오지 못함 — 잠시 뒤 다시 열어 주세요', 'bad'); loaded=true; render(); } }
  // 최신을 받아 fn(rows, 받은 것) 로 바꾼 뒤 저장 — fn 은 새 줄들(배열)이나 {rows, trash} 를 돌려줌 · 그만두려면 null
  async function change(fn, what){
    if(busy) return false; busy=true; st('저장 중…','wait');
    try{ const cur=await fetchNow(), res=fn(cur.rows.map(r=>({...r})), cur); if(!res){ st('',''); return false; }
      const next=Array.isArray(res) ? res : res.rows, tr=Array.isArray(res) ? cur.trash : res.trash;
      const now=new Date().toISOString(), lg=[...cur.log, {at:now, by:user.name||'', what}].slice(-100);
      const item={...(cur.item||{}), id:ID, callType:TYPE, saved:(cur.item && cur.item.saved)||now, takenBy:user.name||'', owner:'', summary:`대관 규정 및 상품 ${next.length}개 · ${what}`.slice(0,120), history:JSON.stringify({...cur.rest, rows:next, trash:tr, log:lg, at:now, by:user.name||''})};
      delete item.date; delete item.org;
      await SY.call({action:'put', item}); SY.live.post({t:'put', item});
      rows=next; log=lg; trash=tr; saved=true; if(!$('#trashModal').hidden) trashPaint(); render(); st(`저장됨 ${new Date().toTimeString().slice(0,5)}`, 'ok'); return true; }
    catch(e){ st('저장 못 함 — 다시 해 주세요','bad'); toast(e.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다: '+(e.code||e.message)); return false; }
    finally{ busy=false; } }

  // ---------- 표 ----------
  const cell = v => esc(v||'').replace(/\n/g,'<br>');
  // 표 = 핵심만 (2026-11-24): 항목 · 산출 기준 · 기준 금액(첫 줄) · 장소(앞 2곳 + 외 n곳) · 줄을 누르면 오른쪽 옆 보기 (2026-11-30 「자세히 보기」 단추 없앰 · 줄 전체 말풍선은 2026-12-27 뺌 — 헌법 열다섯 4)(노션 사이드 보기처럼)에 모든 칸
  const CORE = [['item','항목'],['basis','산출 기준'],['price','기준 금액'],['place','장소']];
  function render(){
    const q=$('#q').value.trim().toLowerCase().replace(/\s/g,'');
    const list=rows.filter(r=>R.hit(r, q));
    if(!rows.some(x=>x.id===selId)) selId=(rows[0]||{}).id||null;   // 처음 · 고른 항목이 빠지면 = 첫 항목
    $('#sum').textContent = `${rows.length}개${q?` · 찾은 ${list.length}개`:''}`;
    $('#head').innerHTML = `<tr><th class="c-grip"></th>${CORE.map(([,l])=>`<th>${l}</th>`).join('')}</tr>`;
    $('#body').innerHTML = list.length ? list.map(r=>{ const more=String(r.price||'').split('\n').filter(s=>s.trim()).length>1;
      return `<tr data-rid="${esc(r.id)}"${selId===r.id?' class="on" aria-selected="true"':''}><td class="c-grip">${q?'':SY.dragHandle().replace('class="sy-drag"', 'class="sy-drag rdrag"')}</td><td data-l="항목" class="c-item"><b>${esc(first(r.item))}</b></td><td data-l="산출 기준" class="c-basis">${esc(first(r.basis))}${String(r.basis||'').includes('\n')?' <small class="more">…</small>':''}</td>`
        + `<td data-l="기준 금액" class="c-price">${esc(first(r.price))}${more?' <small class="more">외 내역</small>':''}</td><td data-l="장소" class="c-place">${esc(placeShort(r.place))}</td></tr>`; }).join('')
      : `<tr><td colspan="${CORE.length+1}" class="empty">${q?'찾은 항목이 없습니다.':'항목이 없습니다. 「＋ 항목 추가」를 눌러 주세요.'}</td></tr>`;
    paintPeek();
    const last=log[log.length-1]; $('#log').textContent = last ? `마지막 수정: ${new Date(last.at).toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})} · ${last.by||''} · ${last.what||''}` : (saved ? '' : '처음 내용 (2026-11-24 대관 안내 자료) · 아직 고친 사람 없음');
  }
  $('#q').addEventListener('input', render);
  // 끌어서 순서 바꾸기 (2026-11-30 · 손잡이를 잡고): 찾는 중에는 손잡이가 없음(일부만 보이는 목록) · 놓으면 최신을 받아 그 위에서 옮겨 저장 · 2026-12-05 공통 모듈 SY.sortable 로(헌법 스물셋)
  SY.sortable($('#body'), {item:'tr[data-rid]', onEnd:(trs, tr)=>{ const ids=trs.map(x=>x.dataset.rid), id=tr.dataset.rid, name=first((rows.find(x=>x.id===id)||{}).item);
    change(list=>{ const from=list.findIndex(x=>x.id===id); if(from<0) return null; const [moved]=list.splice(from,1), i=ids.indexOf(id), nx=ids.slice(i+1).find(k=>list.some(x=>x.id===k));   // 내 뒤에 온 줄 앞으로 (없으면 맨 끝)
      const k = nx ? list.findIndex(x=>x.id===nx) : list.length; list.splice(k,0,moved); return list; }, `순서 바꿈: ${name}`); }});

  // ---------- 고치기 · 더하기 ----------
  function openEdit(id){ editId=id; const r=id ? rows.find(x=>x.id===id) : {};
    if(id && !r) return;
    $('#eTitle').textContent = id ? `「${(r.item||'').split('\n')[0]}」 고치기` : '대관 항목 추가';
    $('#eFields').innerHTML = COLS.map(([k,l,req])=>`<label class="ef"><span>${l}${req?' <i>*</i>':''}</span><textarea id="f_${k}" data-ime="ko" rows="${k==='item'?1:k==='price'||k==='note'||k==='place'?4:2}">${esc(r[k]||'')}</textarea></label>`).join('');
    $('#eDel').hidden=!id; $('#eErr').textContent=''; eOrig=eVals(); eMark(); $('#editModal').hidden=false; setTimeout(()=>$('#f_item').focus(), 0); }
  // 저장하지 않은 수정 = 「저장」 에 노란 점 (헌법 여섯 · css/menu.css .btn.dirty) · 고친 채 닫으면(× · Esc · 바깥) 닫을지 물음
  let eOrig='';
  const eVals = () => COLS.map(([k])=>($('#f_'+k)||{}).value||'').join('\u0001');
  const eDirty = () => !$('#editModal').hidden && eVals()!==eOrig;
  const eMark = () => $('#eOk').classList.toggle('dirty', eVals()!==eOrig);
  $('#eFields').addEventListener('input', eMark);
  function closeEdit(sure){ if(sure!==true && eDirty()){ ask('고친 내용을 저장하지 않았습니다.<br>저장하지 않고 닫을까요?', '닫기', ()=>closeEdit(true)); return; }
    $('#editModal').hidden=true; $('#eOk').classList.remove('dirty'); editId=null; }
  $('#addBtn').onclick=()=>openEdit(null);
  $('#eNo').onclick=()=>closeEdit();
  $('#editModal').addEventListener('mousedown', e=>{ if(e.target.id==='editModal') closeEdit(); });
  $('#eOk').onclick=async()=>{
    const v={}; COLS.forEach(([k])=>{ v[k]=$('#f_'+k).value.replace(/\r\n?/g,'\n').replace(/\s+$/,'').replace(/^\s*\n/,''); });
    if(!v.item.trim()){ $('#eErr').textContent='항목 이름을 넣어 주세요.'; $('#f_item').focus(); return; }
    const id=editId, name=v.item.split('\n')[0];
    const ok=await change(list=>{ if(id){ const i=list.findIndex(x=>x.id===id); if(i<0){ toast('그사이 다른 분이 이 항목을 뺐습니다.'); return null; } list[i]={...list[i], ...v}; return list; }
      return [...list, {id:'r'+Date.now().toString(36), ...v}]; }, id ? `고침: ${name}` : `추가: ${name}`);
    if(ok){ closeEdit(true); toast(id ? `「${name}」을 고쳤습니다.` : `「${name}」을 추가했습니다.`); } };
  $('#eDel').onclick=()=>{ const r=rows.find(x=>x.id===editId); if(r) askDel(r); };
  // ---------- 빼기 (고치기 창의 「이 항목 빼기」) ----------
  let askFn=null;
  function ask(html, yes, fn){ $('#askMsg').innerHTML=html; $('#askYes').textContent=yes; askFn=fn; $('#askModal').hidden=false; }
  $('#askNo').onclick=()=>{ $('#askModal').hidden=true; askFn=null; };
  $('#askYes').onclick=()=>{ $('#askModal').hidden=true; const f=askFn; askFn=null; if(f) f(); };
  function askDel(r){ const name=(r.item||'').split('\n')[0];
    ask(`「<b>${esc(name)}</b>」 항목을 표에서 뺄까요? (팀이 함께 보는 표에서 빠집니다)`, '빼기', async()=>{
      if(await change((list, cur)=>{ const m=list.find(x=>x.id===r.id); if(!m){ toast('그사이 다른 분이 이 항목을 뺐습니다.'); return null; }
        return {rows:list.filter(x=>x.id!==r.id), trash:[{...m, deleted:new Date().toISOString(), deletedBy:user.name||''}, ...cur.trash.filter(x=>x.id!==r.id)]}; }, `빼기: ${name}`)){ closeEdit(true); toast(`「${name}」을 뺐습니다.`); } else fetchNow().then(x=>{ take(x); render(); }).catch(()=>{}); }); }
  // ---------- 삭제된 항목 (2026-12-27 QA): 뺀 항목 목록 · 줄마다 「되살리기」 (표 맨 아래로 돌아옴) ----------
  function trashPaint(){ const L=trash.slice().sort((a,b)=>String(b.deleted||'').localeCompare(String(a.deleted||'')));
    $('#tBody').innerHTML = L.map(m=>`<tr><td class="rt-at">${esc(SY.atStamp(m.deleted))}</td><td class="rt-ttl"><b>${esc(first(m.item)||'항목')}</b><span>${esc(first(m.price))}</span></td><td class="rt-by">${esc(m.deletedBy||'')}</td><td class="rt-btn"><button type="button" class="btn sm" data-restore="${esc(m.id)}">되살리기</button></td></tr>`).join('')
      || '<tr><td colspan="4" class="empty">삭제된 항목이 없습니다.</td></tr>'; }
  $('#trashBtn').onclick=()=>{ trashPaint(); $('#trashModal').hidden=false; $('#trashModal .panel').focus(); };
  $('#trashX').onclick=()=>{ $('#trashModal').hidden=true; };
  $('#tBody').addEventListener('click', async e=>{ const b=e.target.closest('[data-restore]'); if(!b) return; const id=b.dataset.restore, name=first((trash.find(x=>x.id===id)||{}).item);
    b.disabled=true;
    const ok=await change((list, cur)=>{ const m=cur.trash.find(x=>x.id===id); if(!m){ toast('그사이 다른 분이 이미 되살렸습니다.'); return null; }
      const back={...m}; delete back.deleted; delete back.deletedBy; return {rows:[...list.filter(x=>x.id!==id), back], trash:cur.trash.filter(x=>x.id!==id)}; }, `되살림: ${name}`);
    if(ok) toast(`「${name}」을 되살렸습니다.`); else fetchNow().then(r=>{ take(r); render(); }).catch(()=>{ if(b.isConnected) b.disabled=false; }); });

  document.addEventListener('click', e=>{
    const tr=e.target.closest('tr[data-rid]'); if(tr && !e.target.closest('a,button,.rdrag')) openPeek(tr.dataset.rid);   // 줄을 누르면 오른쪽 열이 그 항목으로 (휴대폰은 자세히 창)
  });
  document.addEventListener('keydown', e=>{
    if(e.key==='Escape'){ if(!$('#askModal').hidden){ $('#askModal').hidden=true; return; } if(!$('#editModal').hidden){ closeEdit(); return; } if(!$('#trashModal').hidden){ $('#trashModal').hidden=true; return; } if(document.body.classList.contains('peek-open')) closePeek(); } });

  // ---------- 오른쪽 열 = 고른 항목의 모든 칸 (2026-12-28 운영팀 「옆 보기 말고 한 화면에서 보게 · 2열」 — 예전 오른쪽에서 밀려 나오던 옆 보기를 바꿈)
  //  PC = 늘 보임 · 처음엔 첫 항목 · 줄을 누르면 그 항목 / 휴대폰(폭 760 아래) = 줄을 누르면 화면 가득 자세히(× · Esc 로 닫음 — 예전 휴대폰 옆 보기와 같게)
  let selId=null;
  function openPeek(id){ if(id!==selId) $('#peekBody').scrollTop=0; selId=id; document.body.classList.add('peek-open'); render(); }
  function closePeek(){ document.body.classList.remove('peek-open'); render(); }
  function paintPeek(){ const r=rows.find(x=>x.id===selId);
    $('#peekBody').innerHTML = r ? R.detailHTML(r, `<span class="sp"></span><button type="button" class="btn primary" data-pkedit="${esc(r.id)}">수정</button><button type="button" class="win-x in-row pk-x" data-pkclose title="닫기 (Esc)" aria-label="닫기">×</button>`)
      : `<p class="empty">항목이 없습니다.</p>`; }
  $('#peek').addEventListener('click', e=>{
    if(e.target.closest('[data-pkclose]')){ closePeek(); return; }
    const ed=e.target.closest('[data-pkedit]'); if(ed) openEdit(ed.dataset.pkedit); });

  load();
  SY.live.onRev(()=>{ if($('#editModal').hidden && !busy) fetchNow().then(r=>{ take(r); render(); }).catch(()=>{}); });   // 다른 컴퓨터에서 바뀌면 바로
})();
