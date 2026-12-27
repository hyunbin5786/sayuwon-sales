// ===== 관리자 접속 기록 (adminlog.html · 2026-12-08 운영팀 「관리자로 로그인한 이유를 적게 · 이것을 볼 수 있는 메뉴도」) =====
// 보기만: 관리자 계정으로 로그인한 사람이 접속 확인 창(js/common.js SY_ADMLOG)에 적은 것 — 접속 일시 · 관리자 계정 · 실제 이름 · 연락처 · 이유 · 최근 것부터 · 찾기
// 자료 = calls 설정 줄 admlogYYYYMM 들(SY_ADMLOG.rows) · 고치거나 지우는 곳은 없음
// 행을 누르면 그 접속에서 고친 것이 아래로 펼쳐짐 (2026-12-08 운영팀 「행을 누르면 이 계정으로 로그인해서 무엇을 수정했는지 자세하게」)
//  한 일 하나 = 표의 한 줄 (2026-12-11 · 적는 쪽 SY_ADMLOG 가 그 저장에서 새로 한 일만 줄마다 나눠 적음 · 아래 detail)
//  = 같은 계정 · 그 접속 시각부터 그 계정의 다음 접속 전까지 — ① 저장할 때마다 쌓인 줄(admeditYYYYMM · SY_ADMLOG.edits)
//    ② 그런 줄이 없는 접속(이 기능 전의 것)은 모든 기록의 수정 기록에서 그 계정 이름 · 그 시각대의 줄을 찾아 보임(scan)
(function(){
  const $ = s => document.querySelector(s), esc = SY.esc, P = n => String(n).padStart(2, '0');
  const user = SY.user() || {}; $('#me').innerHTML = user.name ? `👤 <b>${esc(user.name)}</b>` : '';
  let L = null, E = [], ITEMS = [], SCAN = null;   // L [{at, acct, name, phone, why}] 최근 것부터 · null = 아직 못 받음 · E 고친 것(오래된 것부터) · SCAN 수정 기록에서 찾은 것(처음 펼칠 때 한 번)
  const open = new Set();   // 펼친 행 (접속 시각|계정)
  let SORT = null;   // 열 제목 정렬 (공통 SY_SORT · 2026-12-28 QA) — null = 기본(최근 것부터) · {k:'at'|'acct'|'name', d:1|-1}
  const SORT_T = {at:'date'};
  const key = e => e.at+'|'+(e.acct||'');
  const when = iso => { const d=new Date(iso); return isNaN(d) ? '' : `${d.getFullYear()}-${P(d.getMonth()+1)}-${P(d.getDate())} (${'일월화수목금토'[d.getDay()]}) ${P(d.getHours())}:${P(d.getMinutes())}`; };
  const hm = iso => { const d=new Date(iso); return isNaN(d) ? '' : `${d.getMonth()+1}/${d.getDate()} ${P(d.getHours())}:${P(d.getMinutes())}`; };
  //  서버 동작 → 운영팀이 읽는 말
  const ACT = {put:'저장', del:'삭제', memberAdd:'멤버 추가', memberDel:'멤버 뺌', memberHand:'담당 넘김 (멤버 정리)',memberPhone:'멤버 연락처 고침', memberRole:'담당 지정', quotePost:'품목 · 견적 저장', pressSave:'기자 리스트 저장', pressDel:'기자 리스트 삭제',
    pressNewsPut:'사유원 기사 저장', pressNewsSet:'사유원 기사 설정', manualSave:'매뉴얼 저장', manualDel:'매뉴얼 삭제', manualFilePut:'매뉴얼 파일 올림', clergyAdd:'무료입장 명부 추가', clergyDel:'무료입장 명부 삭제', clergyImport:'무료입장 명부 불러오기',
    lostAdd:'분실물 접수', accAdd:'사고 접수', bookAdd:'예약 현황 추가', quoteReqMark:'견적 요청 처리', upload:'파일 올림', mentImgPut:'멘트 사진 올림', accImgPut:'사고 사진 올림', lostImgPut:'분실물 사진 올림'};
  //  그 접속의 끝 = 같은 계정의 바로 다음 접속 시각 (없으면 지금까지)
  const endOf = e => { let n=''; L.forEach(x=>{ if((x.acct||'')===(e.acct||'') && x.at>e.at && (!n || x.at<n)) n=x.at; }); return n; };
  const scan = () => { if(SCAN) return SCAN; const A=new Set(L.map(x=>x.acct||'')); SCAN=[];
    ITEMS.forEach(it=>{ if(!it || !it.history || SY_ADMLOG.isRow(it) || SY_ADMLOG.isEdit(it)) return; let h=null; try{ h=JSON.parse(it.history); }catch(_){ return; } if(!h || typeof h!=='object') return;
      [...(Array.isArray(h.h) ? h.h : []), ...(Array.isArray(h.log) ? h.log : [])].forEach(x=>{ const at=x && (x.t||x.at); if(at && x.by && A.has(x.by) && x.what) SCAN.push({at:String(at), acct:x.by, act:'put', id:it.id, type:it.callType||'', sum:String(it.summary||'').slice(0,120), what:String(x.what), page:''}); }); });
    SCAN.sort((a,b)=>a.at.localeCompare(b.at)); return SCAN; };
  const inOf = (list, e, end) => list.filter(x=>(x.acct||'')===(e.acct||'') && x.at>=e.at && (!end || x.at<end));
  const editsOf = e => { const end=endOf(e), R=inOf(E, e, end); return R.length ? R : inOf(scan(), e, end); };
  const detail = e => { const R=editsOf(e);
    if(!R.length) return '<p class="al-none">이 접속에서 고친 것이 없습니다.</p>';
    //  한 일 하나 = 표의 한 줄 (2026-12-11 운영팀 「무엇을 했는지 한 행씩 · 행이 길어도 다 작성」): 새 줄(v 2)은 적을 때 나눠 둔 대로(SEP)
    //   예전 줄(v 없음 · 저장할 때마다 앞의 것까지 다시 적혔던 것)은 저장된 글은 그대로 두고 보일 때만 — 같은 기록의 바로 앞 줄 글로 시작하면 그 뒤에 덧붙은 것만 · 「, [과업] 」 앞에서만 줄을 나눔(다른 쉼표는 내용 속 쉼표일 수 있어 그대로)
    const prev={}, rows=[];
    R.forEach(x=>{ const w=String(x.what||''); let L;
      if(x.v===2) L=w.split(/\n?\u001e/);
      else { const p=x.id && x.act==='put' ? prev[x.id] : ''; L=(p && w.startsWith(p+', ') ? w.slice(p.length+2) : w).split(/, (?=\[과업\] )/); if(x.id && x.act==='put' && w) prev[x.id]=w; }
      L.forEach(t=>rows.push([x, t])); });
    return `<table class="al-e"><thead><tr><th>시각</th><th>화면</th><th>한 일</th><th>대상</th><th>내용</th></tr></thead><tbody>${rows.map(([x,t])=>`<tr><td class="c-at" data-l="시각">${esc(hm(x.at))}</td><td data-l="화면">${esc(x.page||'')}</td><td data-l="한 일">${esc(ACT[x.act]||x.act||'')}</td><td data-l="대상">${esc([x.type, x.sum].filter(Boolean).join(' · '))}</td><td class="c-why" data-l="내용">${esc(t)}</td></tr>`).join('')}</tbody></table>`; };
  function paint(){ const b=$('#alBody');
    if(!L){ b.innerHTML = SY.skel('table', 5, {cols:5, label:'관리자 접속 기록을 불러오는 중'}); return; }
    const q=$('#alQ').value.trim().toLowerCase().replace(/\s/g,''), qd=q.replace(/\D/g,'');
    const R=L.filter(e=>!q || [e.name, e.acct, e.why, when(e.at)].some(v=>String(v||'').toLowerCase().replace(/\s/g,'').includes(q)) || (qd.length>=3 && String(e.phone||'').replace(/\D/g,'').includes(qd)));
    if(SORT) R.sort((a,b)=>SY_SORT.cmp(SORT, (x,k)=>x[k]||'', SORT_T)(a,b) || String(b.at).localeCompare(String(a.at)));
    $('#alSum').textContent = L.length ? (R.length===L.length ? `${L.length}건` : `${R.length} / ${L.length}건`) : '';
    b.innerHTML = R.map(e=>{ const k=key(e), on=open.has(k);
      return `<tr class="al-r${on ? ' on' : ''}" data-k="${esc(k)}" tabindex="0" role="button" aria-expanded="${on}"><td class="c-at" data-l="접속 일시"><span class="al-tw" aria-hidden="true">${on ? '▾' : '▸'}</span>${esc(when(e.at))}</td><td data-l="관리자 계정">${esc(e.acct||'')}</td><td data-l="이름"><b>${esc(e.name||'')}</b></td><td class="c-ph" data-l="연락처">${esc(e.phone||'')}</td><td class="c-why" data-l="이유">${esc(e.why||'')}</td></tr>`
        + (on ? `<tr class="al-d"><td colspan="5">${detail(e)}</td></tr>` : ''); }).join('')
      || `<tr><td colspan="5" class="empty">${L.length ? '맞는 기록이 없습니다.' : '관리자 접속 기록이 없습니다.'}</td></tr>`; }
  const toggle = tr => { const k=tr.dataset.k; if(!k) return; if(open.has(k)) open.delete(k); else open.add(k); paint(); const n=[...document.querySelectorAll('#alBody tr.al-r')].find(x=>x.dataset.k===k); if(n) n.focus({preventScroll:true}); };
  $('#alBody').addEventListener('click', e=>{ const tr=e.target.closest('tr.al-r'); if(tr && !String(getSelection()||'')) toggle(tr); });
  $('#alBody').addEventListener('keydown', e=>{ if((e.key==='Enter' || e.key===' ') && e.target.matches && e.target.matches('tr.al-r')){ e.preventDefault(); toggle(e.target); } });
  const take = items => { if(!Array.isArray(items)) return; ITEMS=items; SCAN=null; L=SY_ADMLOG.rows(items); E=SY_ADMLOG.edits(items); paint(); };
  async function load(){ const e=$('#alErr');
    try{ const j=await SY.list(); take((SY.live && SY.live.apply) ? SY.live.apply(j.items||[]) : (j.items||[])); e.hidden=true; }
    catch(ex){ e.textContent = ex && ex.code==='bad_key' ? SY.authFail() : '기록을 받지 못했습니다. 인터넷 연결을 확인하고 다시 열어 주세요.'; e.hidden=false; if(!L){ L=[]; paint(); $('#alSum').textContent=''; } } }
  $('#alQ').addEventListener('input', paint);
  SY_SORT.bind(document.querySelector('.al-t thead'), ()=>SORT, st=>{ SORT=st; paint(); }, SORT_T);
  try{ SY.live.on(m=>{ if(m && m.t==='put' && (SY_ADMLOG.isRow(m.item) || SY_ADMLOG.isEdit(m.item))) load(); }); }catch(_){}
  paint(); SY.listCached().then(items=>{ if(!L) take(items); }).catch(()=>{}); load();
})();
