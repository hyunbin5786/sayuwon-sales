// !! 자동으로 합친 파일 — 직접 고치지 마세요. 소스는 js/agency/*.js, 고친 뒤 tools/build.ps1 실행 (어느 조각에 무엇이 있는지: docs/코드-지도.md 3절) !!
// ▣ js/agency/01-base.js — 협업 여행사 할인 현황(agency.html)의 바탕: 맨 위 설명(저장 모양) · 구분 · 표 칸(COLS) · 연도 · 주소로 열기
// ===== 예약보조 › 고객 응대 보조 › 협업 여행사 할인 현황 (agency.html · 2026-11-24) =====
// ① 표 = 구분 · 여행사 · 소재지 · 할인율 · 비고 · 찾는 이름(다른 이름 · 쉼표) — 칸을 눌러 바로 고치기 · ＋ 추가 · × 삭제 (js/stable.js)
// ② 집계기록 = 기간(분기 · 반기)마다 방문기록 엑셀을 넣으면 줄마다 여행사 이름을 찾아 여행사별 예약 건수 · 방문 명수 · 인원 비중 · 매출액 · 매출 비중
//    비중 = 여행사끼리 나눈 몫 (합계가 꼭 100.0% · 남는 자리는 큰 나머지부터) — 어느 여행사가 모객을 더 잘하는지 비교
//    엑셀 칸은 자동으로 고르고(여행사를 찾을 칸: 성명 · 예약자 · 단체 · 업체 · 비고 등 / 인원: 어른 + 학생 또는 인원 / 매출: 결제금액 · 금액 등) 미리 보기에서 바꿀 수 있음
//    한 칸에 여러 줄(상품마다)이 있으면: 인원은 가장 큰 줄(같은 사람이 여러 상품) · 금액은 모두 더함
//    끝난 기간의 기록이 없으면 첫 화면 공통 업무에 「협업 여행사 집계기록 넣기」 (opslib.js opsAggDue)
// 저장: 공유 기록 한 줄 id agencydb · 통화 구분 「협업여행사」 {rows, cycle, ppl, records:[{id, label, from, to, file, at, by, tot:{rows, n, amt}, items:[{name, cat, rows, n, amt, pn, pa}], miss, all:{rows, n, amt}, months:[{ym, rows, n, amt}], ppl}], log}
// 2026-11-30: 구분 = 「신규선정」 · 「선정유지」 고르기(예전 글자는 catOf 로 읽음 · 구분별 묶음) · 두 열(왼쪽 표 · 오른쪽 집계 기록 · css/stable.css .ag-main) ·
//    통계 더함 — 건당 인원 · 1인당 매출 · 실적 없는 여행사(items 에 0 인 줄) · 구분별 · 엑셀 전체 가운데 비중(all) · 달별(months · 방문일 칸) · 기간별(기록이 둘부터) · 못 찾은 줄 목록(미리 보기에서만 · 저장 안 함)
//    2026-11-30 저녁: 기간 단위(분기 · 반기)는 보이는 방식일 뿐 — 기록에 items[].m[달].rows 와 달별 전체 방문 allm 을 더 저장해 달로 풀고 지금 주기로 다시 묶음 (poolOf)
//    엑셀 파일과 고객별 줄은 저장하지 않는다 — 여행사별로 합친 숫자만. 여러 줄인 인원을 세는 법(가장 큰 줄만 / 모두 더함)은 ppl 에 기억
(function(){
  const $ = s => document.querySelector(s), esc = SY.esc;
  const GUEST = !SY.user();   // 로그인 없이 = 보기만 (2026-12-01 · 명단은 js/stable.js 가 서버 shareGet 으로 받음 — 집계(인원 · 매출) · 담당자 · 수정 창 · 명단 만들기 · 만료 알림 · ＋ 추가 없음 · 숨김은 css/stable.css html.guest)
  const user = SY.user() || {}; $('#me').innerHTML = user.name ? `👤 <b>${esc(user.name)}</b>` : '';
  const toast = (m, ms=2800) => SY.toast(m, ms), ask = SY.ask, won = SY.won;   // 알림 · 확인 창 #askModal · 금액 글자 = 공통 (js/common.js)
  const {CATS, SEED, catOf, ns, line1, shares, sum3} = AG;   // 처음 내용 · 구분 읽기 · 여행사 찾기 · 비중은 js/agencyagg.js (예약 현황 공유의 당일 누적과 같이 씀)
  const catRank = r => { const i=CATS.indexOf(catOf(r.cat)); return i<0 ? CATS.length : i; };
  const catTag = c => c ? `<span class="tag ag-c${CATS.indexOf(c)}">${esc(c)}</span>` : '';
  const COLS = [{k:'cat',l:'구분',cls:'nw',pick:CATS,norm:catOf},{k:'name',l:'여행사',cls:'nm'},{k:'area',l:'소재지',cls:'nw'},{k:'rate',l:'할인율',cls:'wide'},{k:'note',l:'비고'}];   // 찾는 이름은 표에서 뺌 (2026-12-01 운영팀 · 수정 창에는 그대로) · 그 자리에 담당자 (extraCell)
  // 고른 해 (2026-12-01 운영팀 「협업 여행사는 매년 리스트가 변경 · 선정 유지 · 신규 선정」): 화면 위 연도 하나로 왼쪽 명단 · 오른쪽 집계가 모두 그 해 것
  //  명단 = js/agencyagg.js 의 yrs (AG.listOf) · EY = 고치는 명단의 해 (그 해 명단이 아직 없으면 그 앞의 가장 늦은 해)
  let Y=+opsToday().slice(0,4);
  const EY = () => String(AG.yearFor(T.data(), Y)), lastYear = () => { const L=AG.listYears(T.data()); return L.length ? L[L.length-1] : AG.BASE_YEAR; };
  const T = syTable({ id:AG.ID, type:AG.TYPE, cols:COLS, seed:SEED, nameKey:'name', toast, ask, readonly:true, view:rows=>AG.listOf({rows}, Y),
    sort:(a,b)=>catRank(a)-catRank(b), group:r=>catOf(r.cat) || String(r.cat||'').trim().replace(/\s+/g,' ') || '구분 없음',
    ...(GUEST ? {} : {extraHead:'<th class="c-owner">담당자</th>', extraCell:r=>`<td class="c-owner">${SY.whoBtn({sel:SY.names(r.owner), names:members, def:'없음', team:1, attrs:`data-agown="${esc(r.id)}"`})}</td>`}),
    el:{table:'#tbl', q:'#q', st:'#st', sum:'#sum', log:'#log'}, onData:d=>{ paintRecords(d); if(!GUEST) openFromUrl(); } });
  // 담당자 (2026-12-01 운영팀 「찾는 이름 열 대신 담당자 드롭다운 · 담당자가 없으면 공통과업 · 공통과업에서 담당자가 지정되면 이 사이트에도 반영」):
  //  줄의 owner = 멤버 이름(여러 명이면 「A, B」 · 해마다 같이 씀) — 표에서 바로 고름 · 매년 12/1 「협업 여행사 점검」이 여행사마다 생겨 담당자가 있으면 그 사람의 개인 업무,
  //  없으면 공통 업무 → 공통 업무에서 배정하면 그 사람이 여기 담당자로 적힘 (js/portal.js commonExtra · js/commonmgr.js cmAgOwner)
  let members=[]; if(!GUEST) SY.call({action:'members'}).then(j=>{ members=(j.members||[]).filter(x=>!x.deleted).map(x=>String(x.name||'').trim()).filter(Boolean).sort((a,b)=>a.localeCompare(b,'ko')); T.render(); }).catch(()=>{});
  document.addEventListener('sy-who', e=>{ const id=e.detail.ds.agown; if(id==null) return; const to=SY.names(e.detail.list).join(', '), r=T.data().rows.find(x=>x.id===id); if(!r || String(r.owner||'').trim()===to) return;
    T.change(d=>{ const x=d.rows.find(y=>y.id===id); if(!x){ toast('그사이 다른 분이 이 줄을 지웠습니다.'); return null; } x.owner=to; return d; }, `담당자: ${line1(r.name)} → ${to||'없음'}`); });
  // 첫 화면 과업에서 오면(agency.html?open=여행사 id) 그 여행사를 연다 — 처음 한 번만
  let opened=false; function openFromUrl(){ if(opened) return; opened=true; const id=new URLSearchParams(location.search).get('open'); if(!id) return;
    const r=AG.listOf(T.data(), Y).find(x=>x.id===id) || (()=>{ const x=T.data().rows.find(y=>y.id===id); if(!x) return null; const ys=Object.keys(AG.yearsOf(x)).map(Number).sort((a,b)=>b-a); if(ys.length){ Y=ys[0]; T.render(); paintRecords(T.data()); } return AG.listOf(T.data(), Y).find(y=>y.id===id); })();
    if(r){ openWin(r); const tr=document.querySelector(`#tbl tr[data-sid="${CSS.escape(id)}"]`); if(tr) tr.scrollIntoView({block:'center'}); } }

// ▣ js/agency/02-agwin.js — 여행사 추가 · 수정 창(줄을 누르면 열림 · 저장 · 삭제) · 다음 해 명단 만들기
  // ---------- 여행사 추가 · 수정 창 (2026-11-30): 표에서 바로 고치지 않고 줄을 누르면 이 창 · 삭제도 여기서 (줄 끝 × 없음) ----------
  const WM=$('#agWin'), WF=$('#agForm'), WS=$('#agSave'); let editId='', base='', rawCat='';   // editId 가 비면 추가 · base = 열었을 때의 값 · rawCat = 저장돼 있던 구분 글자
  const wVals = () => { const o={}; WF.querySelectorAll('[data-f]').forEach(el=>{ o[el.dataset.f]=el.value.trim(); }); return o; };
  const wErr = m => { const p=$('#agWinErr'); p.textContent=m||''; p.hidden=!m; };
  const wDirty = () => WS.classList.toggle('dirty', JSON.stringify(wVals())!==base);
  const grow = el => { if(el.tagName==='TEXTAREA'){ el.style.height=''; if(el.value.includes('\n') || el.scrollHeight>el.offsetHeight+2) el.style.height=(el.scrollHeight+2)+'px'; } };
  // 고친 채 닫으면 묻는다 (2026-12-27 QA · 「저장」 노란 점이 있을 때만 · 저장 · 빼기 뒤에는 묻지 않음 force)
  const closeWin = async force => { if(!force && !WM.hidden && WS.classList.contains('dirty') && !(await SY.yes('저장하지 않은 수정이 있습니다. 닫을까요?', '닫기'))) return; WM.hidden=true; editId=''; };
  function openWin(r){ editId = r ? r.id : ''; rawCat = r ? String(r.cat||'') : '';
    $('#agWinTitle').textContent = r ? '여행사 수정' : '여행사 추가';
    const cur = r ? catOf(r.cat) : CATS[0], old = !cur && rawCat.trim().replace(/\s+/g,' ');   // 예전에 다른 글로 적힌 구분은 그 글 그대로 한 줄 더
    WF.querySelector('[data-f="cat"]').innerHTML = (cur ? '' : `<option value="">${esc(old||'')}</option>`) + CATS.map(c=>`<option>${c}</option>`).join('');
    WF.querySelectorAll('[data-f]').forEach(el=>{ el.value = el.dataset.f==='cat' ? cur : r ? (r[el.dataset.f]||'') : ''; el.style.height=''; });
    $('#agEditBtns').hidden=!r; wErr(''); WS.disabled=false; WM.hidden=false; WF.querySelectorAll('textarea').forEach(grow); base=JSON.stringify(wVals()); wDirty();
    if(!r) WF.querySelector('[data-f="name"]').focus(); else WM.querySelector('.pm-win').focus(); }
  $('#addBtn').onclick = () => openWin(null);
  $('#tbl').addEventListener('click', e=>{ if(GUEST) return; const tr=e.target.closest('tr[data-sid]'); if(!tr || selIn(tr) || e.target.closest('.c-owner')) return;   // 담당자 칸은 고르기만   // 글자를 긁는 중이면 열지 않음
    const r=AG.listOf(T.data(), Y).find(x=>x.id===tr.dataset.sid); if(r) openWin(r); });   // 그 해의 구분으로
  WF.addEventListener('input', e=>{ grow(e.target); wDirty(); wErr(''); }); WF.addEventListener('change', wDirty);
  WM.querySelector('.win-x').onclick = () => closeWin();
  async function winSave(){ const v=wVals(), id=editId; if(!v.name){ wErr('여행사 이름을 적어 주세요.'); WF.querySelector('[data-f="name"]').focus(); return; }
    if(id && JSON.stringify(v)===base){ closeWin(true); return; }
    if(id && (v.cat===catOf(rawCat) || !v.cat)) v.cat=rawCat;   // 구분을 바꾸지 않았으면 저장돼 있던 글자 그대로 (예전 「2026 신규 선정」을 말없이 바꾸지 않음)
    let nid='s'+Date.now().toString(36); WS.disabled=true; const ey=EY();
    // 구분은 그 해 명단에만 (yrs[해]) · cat 은 가장 늦은 해의 구분(예전 화면이 읽음) · 추가할 때 다른 해 명단에 같은 이름이 있으면 그 줄을 이 해 명단에 넣음(찾는 이름 · 할인율 등을 이어 씀)
    const setYr = (x, c) => { x.yrs={...AG.yearsOf(x), [ey]:c}; const ks=Object.keys(x.yrs).sort(); x.cat=x.yrs[ks[ks.length-1]]; };
    const ok=await T.change(d=>{ const {cat, ...rest}=v;
      if(!id){ const same=d.rows.find(x=>String(x.name||'').trim() && ns(line1(x.name))===ns(line1(v.name)) && AG.yearsOf(x)[ey]==null);
        if(same){ nid=same.id; Object.assign(same, rest); setYr(same, cat); } else { const x={id:nid, ...rest, yrs:{}}; setYr(x, cat); d.rows.push(x); } return d; }
      const x=d.rows.find(y=>y.id===id); if(!x){ toast('그사이 다른 분이 이 줄을 지웠습니다.'); return null; } Object.assign(x, rest); setYr(x, cat); return d; }, `${id?'고침':'추가'}: ${v.name} (${ey})`);
    WS.disabled=false; if(!ok) return;
    closeWin(true); if(!id){ $('#q').value=''; T.render(); const tr=document.querySelector(`#tbl tr[data-sid="${nid}"]`); if(tr) tr.scrollIntoView({block:'center'}); }
    toast(id ? '저장했습니다.' : '추가했습니다.'); }
  WS.onclick = winSave;
  WM.addEventListener('keydown', e=>{ if(e.key==='Enter' && !e.isComposing && e.target.matches('input[type=text]')){ e.preventDefault(); winSave(); } });
  $('#agDel').onclick = () => { const id=editId, r=T.data().rows.find(x=>x.id===id); if(!r) return; const name=line1(r.name)||'이 줄';
    const ey=EY();   // 그 해 명단에서만 뺌 · 다른 해 명단 · 집계는 그대로 · 어느 해 명단에도 없게 되면 줄을 없애지 않고 「삭제된 여행사 · 집계」(d.trash)로 옮김 (2026-12-27 QA · 철칙 2)
    ask(`「<b>${esc(name)}</b>」을(를) ${ey}년 명단에서 뺄까요?`, async()=>{ if(await T.change(d=>{ const x=d.rows.find(y=>y.id===id); if(!x) return d; const ys={...AG.yearsOf(x)}; delete ys[ey];
      if(!Object.keys(ys).length){ d.trash=[{t:'row', x:JSON.parse(JSON.stringify(x)), deleted:new Date().toISOString(), deletedBy:user.name||''}, ...(d.trash||[])]; d.rows=d.rows.filter(y=>y.id!==id); }
      else { x.yrs=ys; const ks=Object.keys(ys).sort(); x.cat=ys[ks[ks.length-1]]; } return d; }, `${ey} 명단에서 뺌: ${name}`)) closeWin(true); }, '빼기'); };
  // 다음 해 명단 만들기: 가장 늦은 해 명단을 그대로 다음 해로 (모두 「선정유지」) → 빠지는 곳은 「명단에서 빼기」 · 새 곳은 「＋ 추가」(신규선정)
  $('#nextYear').onclick = () => { const ly=lastYear(), ny=ly+1, n=AG.listOf(T.data(), ly).length;
    ask(`${ly}년 명단 ${n}곳을 <b>${ny}년 명단</b>으로 옮길까요? 모두 「${CATS[1]}」로 들어갑니다.`, async()=>{
      if(await T.change(d=>{ d.rows.forEach(x=>{ const ys=AG.yearsOf(x); if(String(x.name||'').trim() && ys[ly]!=null && ys[ny]==null) x.yrs={...ys, [ny]:CATS[1]}; }); return d; }, `${ny} 명단 만들기`)){ Y=ny; T.render(); paintRecords(T.data(), true); toast(`${ny}년 명단을 만들었습니다.`); } }, '만들기'); };
  $('#year').addEventListener('change', e=>{ Y=+e.target.value; view='all'; T.render(); paintRecords(T.data(), true); });
  function paintYear(data){ const L=AG.listYears(data), ly=L.length ? L[L.length-1] : AG.BASE_YEAR, ys=new Set([...L, +opsToday().slice(0,4), Y]);
    (data.records||[]).forEach(r=>{ if(r.from) ys.add(+String(r.from).slice(0,4)); }); Object.keys(data.daily||{}).forEach(d=>ys.add(+d.slice(0,4)));
    $('#year').innerHTML=[...ys].filter(Boolean).sort((a,b)=>b-a).map(y=>`<option value="${y}"${y===Y?' selected':''}>${y}년</option>`).join('');
    const nb=$('#nextYear'); nb.hidden=GUEST || Y<ly || ly>+opsToday().slice(0,4); nb.textContent=`${ly+1}년 명단 만들기`; }   // 가장 늦은 해를 볼 때 · 올해 다음 해까지만 미리 만들 수 있음

// ▣ js/agency/03-records.js — 집계 기록 · 그림(기간별 기둥 · 구분 비중 · 여행사 비중 · 달별) · 기간 단위(분기 · 반기)
  // ---------- 집계 기록 ----------
  const pct = (a, b) => b ? (a/b*100).toFixed(1)+'%' : '-';
  const per = (a, b, unit) => b ? (unit==='원' ? won(a/b) : (a/b).toFixed(1))+unit : '-';
  const man = v => v>=1e8 ? (v/1e8).toFixed(1)+'억' : v>=1e4 ? won(v/1e4)+'만' : won(v);   // 그림의 금액 글자 (135만)
  const md = d => opsDateLabel(d);
  const ymLb = ym => `${String(ym).slice(0,4)}.${String(ym).slice(5,7)}.`;   // 달 이름 'YYYY-MM' → 2026.01. (2026-12-01 운영팀 · 보이는 글자만)
  const selIn = el => { const s=getSelection(); return !!(s && !s.isCollapsed && String(s).trim() && el.contains(s.anchorNode)); };   // 그 줄의 글자를 긁는 중일 때만 누르기를 막음 (다른 곳에 긁어 둔 글자가 있어도 눌러지게)
  // 예전 기록(2026-11-30 앞)에는 여행사의 구분이 없다 → 지금 표에서 같은 이름을 찾아 읽음
  const catFor = x => x.cat || catOf((AG.listOf(T.data(), Y).find(r=>line1(r.name)===x.name)||{}).cat);

  // ----- 그림 (2026-11-30): 기간별 기둥만 (구분 비중 띠 · 여행사 비중 막대 · 달별 기둥은 운영팀 요청으로 뺌). 색 = 재는 값(인원 파랑 · 매출 주황) — css/stable.css .ag-m* · .ag-k*
  const LG_CAT = `<p class="ag-lg">${CATS.map((c,i)=>`<span><i class="ag-k${i}"></i>${c}</span>`).join('')}</p>`;
  // 기둥: L = [{lb, v, c:[구분마다 값]|없음, dim}] · k = 0 인원 / 1 매출
  function colsHtml(title, L, k, fmt){ const mx=Math.max(...L.map(x=>x.v), 1), unit=k?'원':'명', txt=v=>fmt ? fmt(v) : k ? man(v) : won(v);   // fmt = 기둥 위 글자를 따로 (비중 %) · x.tip = 올렸을 때 글
    const MO=/^(\d{4}\.)(\d{2}\.)$/, two=L.some(x=>MO.test(x.lb) || x.sub), lbH=(l,i)=>{ if(L[i].sub) return `${esc(l)}<br><i class="y first">${esc(L[i].sub)}</i>`; const m=String(l).match(MO); if(!m) return esc(l); const p=i ? String(L[i-1].lb).slice(0,5) : ''; return `<i class="y${p===m[1]?'':' first'}">${m[1]}</i><br>${m[2]}`; };   // 달 이름(2026.01.)은 기둥 아래에 두 줄로 (열한 달이 한 줄에 안 들어감 · 휴대폰은 해가 바뀌는 곳에만 해 — css/stable.css .ag-cols.two)
    return `<div class="ag-ch"><h4>${title}</h4><div class="ag-cols${two?' two':''}">${L.map((x,xi)=>{ const h=x.v ? Math.max(3, Math.round(x.v/mx*92)) : 0, rest=x.c ? Math.max(0, x.v-x.c.reduce((a,b)=>a+b,0)) : 0;
      const segs = x.c ? x.c.map((v,i)=>v>0 ? `<i class="ag-k${i}" style="flex:${v}"></i>` : '').join('') + (rest>0 ? `<i class="ag-kx" style="flex:${rest}"></i>` : '') : `<i class="ag-m${k}" style="flex:1"></i>`;
      return `<div class="ag-colw${x.dim?' dim':''}" title="${x.tip ? esc(x.tip) : ''}${x.tip ? '' : esc(x.lb)+' · '+won(x.v)+unit}${x.c && !x.tip ? ' ('+x.c.map((v,i)=>`${CATS[i]} ${won(v)}${unit}`).join(' · ')+')' : ''}"><em>${txt(x.v)}</em><div class="ag-stack" style="height:${h}px">${segs}</div><span>${lbH(x.lb, xi)}</span></div>`; }).join('')}</div>${L.some(x=>x.c) ? LG_CAT : ''}</div>`; }

  // 집계 한 번 (엑셀 기록 · 당일 누적 · 미리 보기가 같이 씀): 가장 자세한 표(여행사별) + 전체 방문 가운데 · 달별 표 (구분별 표 · 카드 안의 그림은 2026-11-30 운영팀 요청으로 뺌)
  // 여행사별 달별 비중 (2026-11-30): 자세한 표의 여행사 줄을 누르면 그 줄 아래에 기둥 그림 둘 — 그 달 협업 여행사 합 가운데 이 여행사의 인원 비중 · 매출 비중
  //  자료 = items[].m {달:{n, amt}} ÷ months[] (달별 합). 예전 기록(m 없음)의 줄은 눌러지지 않는다. 그림은 누를 때 끼워 넣음 (MCH 에 미리 만들어 둠)
  const MCH=new Map(); let mSeq=0;
  function mchAttr(x, r){ const M=r.months||[]; if(MCH.size>3000) MCH.clear();
    if(!x.m || !M.length){ const id=String(++mSeq); MCH.set(id, '<p class="ag-none">이 집계에는 달별 값이 없습니다.</p>'); return ` class="ag-go" data-mch="${id}"`; }   // 예전 기록 · 방문일을 못 읽은 엑셀 — 눌러도 반응이 없지 않게
    // 기둥 아래 달 글자는 「2월」 (2026-12-10 운영팀 「어차피 2026년인지 아니까」) · 두 해에 걸치면 첫 달과 해가 바뀌는 달 아래에만 「25년」 · 말풍선은 2026.02. 그대로
    const yrs=new Set(M.map(m=>String(m.ym).slice(0,4))).size>1;
    const L=k=>M.map((m,i)=>{ const e=x.m[m.ym]||{n:0, amt:0}, a=k?e.amt:e.n, b=k?m.amt:m.n, lb=ymLb(m.ym), y=String(m.ym).slice(0,4); return {lb:`${+String(m.ym).slice(5,7)}월`, sub:yrs && (!i || String(M[i-1].ym).slice(0,4)!==y) ? `${y.slice(2)}년` : '', v:b ? a/b*100 : 0, tip:`${lb} · ${won(a)}${k?'원':'명'} / 협업 여행사 ${won(b)}${k?'원':'명'}`}; }), f=v=>v.toFixed(1)+'%';
    if(MCH.size>3000) MCH.clear(); const id=String(++mSeq);
    MCH.set(id, `<div class="ag-viz">${colsHtml(`${esc(x.name)} · 달별 인원 비중`, L(0), 0, f)}${colsHtml(`${esc(x.name)} · 달별 매출 비중`, L(1), 1, f)}</div>`);
    return ` class="ag-go" data-mch="${id}"`; }
  document.addEventListener('click', e=>{ const tr=e.target.closest('tr[data-mch]'); if(!tr || selIn(tr)) return;
    const nx=tr.nextElementSibling; if(nx && nx.classList.contains('ag-mrow')){ nx.remove(); tr.classList.remove('open'); return; }
    const h=MCH.get(tr.dataset.mch); if(!h) return; tr.insertAdjacentHTML('afterend', `<tr class="ag-mrow"><td colspan="8">${h}</td></tr>`); tr.classList.add('open'); });
  // 정렬 (2026-12-01 운영팀 「전체의 경우 순위를 매기지 말고 각 구분별로 정렬이 될 수 있도록 이름 옆에 화살표 버튼 · 기본은 인원비중 · 전체 행 우측에 정렬기준」):
  //  srt = 1 이면(「전체」 카드) 순위 열을 빼고 열 제목을 누르면 그 열로 — 공통 열 제목 정렬 SY_SORT (2026-12-27 QA · 예전 화면 전용 ↕ 단추 ag-sort 를 바꿈)
  //  SORT = null(기본 = 인원 많은 순) 또는 {k, d:1 오름 / -1 내림} · 한 번 = 오름 · 또 = 내림 · 또 = 기본 · 실적 없는 여행사는 늘 아래
  const SCOLS = [['cat','구분'],['name','여행사'],['rows','건수'],['n','인원 (비중)'],['amt','매출 (비중)'],['pn1','건당 인원'],['pa1','1인당 매출']];
  const SVAL = {cat:x=>CATS.indexOf(x.cat)<0 ? 9 : CATS.indexOf(x.cat), name:x=>x.name, rows:x=>x.rows, n:x=>x.n, amt:x=>x.amt, pn1:x=>x.rows ? x.n/x.rows : 0, pa1:x=>x.n ? x.amt/x.n : 0};
  const STYPE = {cat:'num', rows:'num', n:'num', amt:'num', pn1:'num', pa1:'num'};
  let SORT=null;
  const sortLabel = () => { if(!SORT) return '인원 (비중) 높은 순'; const c=SCOLS.find(c=>c[0]===SORT.k); return `${c[1]} ${SORT.k==='cat' || SORT.k==='name' ? (SORT.d<0 ? '역순' : '순') : (SORT.d<0 ? '높은 순' : '낮은 순')}`; };
  // 월별 보기에서는 「전체 방문 가운데」 · 「달별」 표를 그리지 않음 (2026-12-01 운영팀 「월별 구분을 선택한 경우 전체 방문 가운데랑 달별 표를 삭제 · 다른 구분들에서는 표시」) — paintRecords 가 그리는 동안만 켬 (엑셀 미리 보기는 늘 보임)
  let HIDE_SUBS=false;
  function statHtml(r, extra, srt){
    let items=r.items.map(x=>({...x, cat:catFor(x)})); const act=items.filter(x=>x.rows), t=r.tot;
    if(srt){ const c=SORT ? SY_SORT.cmp(SORT, (x,k)=>SVAL[k](x), STYPE) : null; items=items.slice().sort((a,b)=>(b.rows>0)-(a.rows>0) || (c ? c(a,b) : 0) || b.n-a.n || b.amt-a.amt); }
    const th = ([k,l], cls) => srt ? `<th${cls?` class="${cls}"`:''}><button type="button" class="sy-sortbtn" data-sy-sort="${k}">${l}</button></th>` : `<th${cls?` class="${cls}"`:''}>${l}</th>`;
    const h=`<div class="tw"><table class="ag-st"><thead><tr>${srt ? '' : '<th>순위</th>'}${SCOLS.map((c,i)=>th(c, i>1 ? 'num' : '')).join('')}</tr></thead><tbody>`
      + (act.length ? '' : '<tr><td colspan="8" class="ag-none">찾은 여행사가 없습니다.</td></tr>')
      + items.map((x,i)=>`<tr${x.rows ? mchAttr(x, r) : ' class="dim"'}>${srt ? '' : `<td>${x.rows?i+1:''}</td>`}<td>${catTag(x.cat)}</td><td><b>${esc(x.name)}</b></td><td class="num">${won(x.rows)}</td><td class="num">${won(x.n)}명 (${x.pn.toFixed(1)}%)</td><td class="num">${won(x.amt)}원 (${x.pa.toFixed(1)}%)</td><td class="num">${per(x.n, x.rows, '명')}</td><td class="num">${per(x.amt, x.n, '원')}</td></tr>`).join('')
      + `</tbody>${act.length?`<tfoot><tr>${srt ? '' : '<td></td>'}<td></td><td>합계</td><td class="num">${won(t.rows)}</td><td class="num">${won(t.n)}명${t.n?' (100.0%)':''}</td><td class="num">${won(t.amt)}원${t.amt?' (100.0%)':''}</td><td class="num">${per(t.n, t.rows, '명')}</td><td class="num">${per(t.amt, t.n, '원')}</td></tr></tfoot>`:''}</table></div>`;
    const subs=[];
    if(!HIDE_SUBS && r.all && r.all.rows) subs.push(`<div class="ag-sub"><h4>전체 방문 가운데</h4><table class="ag-st"><thead><tr><th></th><th class="num">건수</th><th class="num">인원</th><th class="num">매출</th></tr></thead><tbody>`
      + `<tr><td>전체</td><td class="num">${won(r.all.rows)}</td><td class="num">${won(r.all.n)}명</td><td class="num">${won(r.all.amt)}원</td></tr><tr><td>협업 여행사</td><td class="num">${won(t.rows)}</td><td class="num">${won(t.n)}명</td><td class="num">${won(t.amt)}원</td></tr>`
      + `</tbody><tfoot><tr><td>비중</td><td class="num">${pct(t.rows, r.all.rows)}</td><td class="num">${pct(t.n, r.all.n)}</td><td class="num">${pct(t.amt, r.all.amt)}</td></tr></tfoot></table></div>`);
    if(!HIDE_SUBS && r.months && r.months.length) subs.push(`<div class="ag-sub"><h4>달별</h4><table class="ag-st"><thead><tr><th>달</th><th class="num">건수</th><th class="num">인원</th><th class="num">매출</th></tr></thead><tbody>`
      + r.months.map(m=>`<tr><td>${esc(ymLb(m.ym))}</td><td class="num">${won(m.rows)}</td><td class="num">${won(m.n)}명</td><td class="num">${won(m.amt)}원</td></tr>`).join('') + `</tbody></table></div>`);
    return h + (extra||'') + (subs.length ? `<div class="ag-subs">${subs.join('')}</div>` : '');
  }
  // 엑셀 집계 ↔ 그 기간의 당일 누적 (빠진 것이 없는지)
  const dif = (a, b, unit) => a===b ? '같음' : `${a>b?'+':'−'}${won(Math.abs(a-b))}${unit}`;
  function cmpHtml(r, S){ const names=[...new Set([...r.items.filter(x=>x.rows).map(x=>x.name), ...S.items.filter(x=>x.rows).map(x=>x.name)])], Z={n:0, amt:0};
    const row=(nm, a, b, cls)=>`<tr${cls||''}><td>${nm}</td><td class="num">${won(a.n)}명</td><td class="num">${won(b.n)}명</td><td class="num${a.n!==b.n?' ag-diff':''}">${dif(b.n, a.n, '명')}</td><td class="num">${won(a.amt)}원</td><td class="num">${won(b.amt)}원</td><td class="num${a.amt!==b.amt?' ag-diff':''}">${dif(b.amt, a.amt, '원')}</td></tr>`;
    return `<div class="ag-cmp"><h4>당일 누적과 견줌 <small>쌓인 날 ${S.dates.length}일</small></h4><div class="tw"><table class="ag-st"><thead><tr><th>여행사</th><th class="num">누적 인원</th><th class="num">엑셀 인원</th><th class="num">차이</th><th class="num">누적 매출</th><th class="num">엑셀 매출</th><th class="num">차이</th></tr></thead><tbody>`
      + names.map(nm=>row(`<b>${esc(nm)}</b>`, S.items.find(x=>x.name===nm)||Z, r.items.find(x=>x.name===nm)||Z)).join('') + `</tbody><tfoot>${row('합계', S.tot, r.tot)}</tfoot></table></div></div>`; }
  // ----- 기간 단위는 보이는 방식일 뿐 (2026-11-30): 엑셀 기록을 달마다 풀어 지금 집계 주기(분기 · 반기)로 다시 묶는다 -----
  //  달로 풀 수 있는 기록 = 여행사마다 달별 {rows, n, amt} 의 합이 그 여행사 합과 같고 달별 전체 방문(allm)이 있는 것 (2026-11-30 이 고침 뒤에 넣은 엑셀)
  //  같은 달이 여러 기록에 있으면 나중에 넣은 기록(at)의 그 달만 씀 · 그 앞의 기록(달로 못 풂)은 그 기록의 달이 모두 지금 주기의 한 기간 안에 들면 그 기간에 통째로,
  //  아니면(반기 기록을 분기로 볼 때 · 방문일이 기간 밖) 저장된 이름 그대로 따로 단추 — 전체 · 기간별 합에는 넣지 않음 · 나중 기록이 그 달을 모두 덮으면 보이지 않음 (지우지는 않음)
  const ymsOf = (from, to) => { const out=[], e=String(to).slice(0,7); let [y,m]=String(from).slice(0,7).split('-').map(Number); for(let k=0;k<240;k++){ const s=`${y}-${String(m).padStart(2,'0')}`; if(s>e) break; out.push(s); if(++m>12){ m=1; y++; } } return out; };
  const splitOK = r => Array.isArray(r.allm) && (r.items||[]).every(x=>{ const M=Object.values(x.m||{}), s=k=>M.reduce((a,e)=>a+(+e[k]||0),0); return M.every(e=>e && e.rows!=null) && s('rows')===(x.rows||0) && s('n')===(x.n||0) && s('amt')===(x.amt||0); });
  const recYms = r => r.months && r.months.length ? r.months.map(m=>m.ym) : ymsOf(r.from, r.to);
  const recBad = r => { const a=r.from.slice(0,7), b=r.to.slice(0,7); return (r.months||[]).some(m=>m.ym<a || m.ym>b) || !!(r.d0 && (r.d0<r.from || r.d1>r.to)); };   // 기간 하나에 다른 기간의 줄까지 들어간 예전 기록
  function sliceOf(r, ym){ const a=(r.allm||[]).find(m=>m.ym===ym);
    return {items:(r.items||[]).map(x=>{ const e=(x.m||{})[ym]; return {name:x.name, cat:x.cat, rows:e?e.rows:0, n:e?e.n:0, amt:e?e.amt:0, ...(e ? {m:{[ym]:{n:e.n, amt:e.amt}}} : {})}; }),
      all:a ? {rows:a.rows, n:a.n, amt:a.amt} : {rows:0, n:0, amt:0}, months:(r.months||[]).filter(m=>m.ym===ym)}; }
  // 보기 단위 (2026-12-01 운영팀 「월별이라는 구분도 추가 · 기본 보기는 월별 — 자료가 가장 자세하니까」): 1 월별 · 3 분기 · 6 반기 — 보는 사람마다 이 브라우저에 기억
  //  저장된 집계 주기(data.cycle · 공통 업무 「집계기록 넣기」 와 엑셀을 넣을 때의 기간)와는 따로 — 그것은 공통 업무 관리에서 정함
  const UK='sy_agency_unit'; let unit=1; try{ const v=+localStorage.getItem(UK); if([1,3,6].includes(v)) unit=v; }catch(_){}
  const perOf = (ymd, c) => { if(+c!==1) return opsAggPeriod(ymd, c); const y=+ymd.slice(0,4), m=+ymd.slice(5,7); return {label:ymLb(ymd), from:`${ymd.slice(0,7)}-01`, to:opsYmd(new Date(y, m, 0))}; };
  function poolOf(data, cyc){ const recs=(data.records||[]).slice().sort((a,b)=>String(b.at).localeCompare(String(a.at))), claim=new Set(), VP=new Map(), own=[];
    const vp = ym => { const p=perOf(ym+'-01', cyc); if(!VP.has(p.label)) VP.set(p.label, {p, srcs:[], recs:new Map(), yms:[]}); return VP.get(p.label); };
    recs.forEach(r=>{
      if(splitOK(r)){ [...new Set([...(r.allm||[]).map(m=>m.ym), ...(r.items||[]).flatMap(x=>Object.keys(x.m||{}))])].sort().forEach(ym=>{ if(claim.has(ym)) return; claim.add(ym); const g=vp(ym); g.srcs.push({...sliceOf(r, ym), ym, d0:r.d0, d1:r.d1}); g.recs.set(r.id, r); g.yms.push(ym); }); return; }
      if(recBad(r)){ own.push(r); return; }   // 방문일이 기간 밖인 예전 기록은 늘 따로 (⚠ · 그 카드에서 지울 수 있게)
      const yms=recYms(r), free=yms.filter(y=>!claim.has(y)); if(!free.length) return;
      const lb=new Set([...yms, ...(r.d0 ? [r.d0.slice(0,7), r.d1.slice(0,7)] : [])].map(y=>perOf(y+'-01', cyc).label));
      if(free.length===yms.length && lb.size===1){ yms.forEach(y=>claim.add(y)); const g=vp(yms[0]); g.srcs.push(r); g.recs.set(r.id, r); g.yms.push(...yms); }
      else own.push(r); });
    return {VP, own}; }

  function paintRecords(data, top){   // top = 보기(해 · 단위 · 기간)를 바꿔 맨 위로 — 그 밖(저장 · 다른 분의 저장 · 정렬)은 스크롤 자리 그대로 (헌법 서른하나)
    paintYear(data); if(!TW.hidden) trashPaint();   // 삭제된 목록 창이 열려 있으면 그것도 새로
    const cyc=unit, today=opsToday(); $('#unit').value=String(cyc); HIDE_SUBS = cyc===1;
    const due=opsAggDue(data, today), RG=[];   // RG = 보이는 집계에 든 방문일 [처음, 끝] (2026-12-01 · 제목 옆 「방문일 … ~ …」)
    const rg = (a, b, from, to) => { a=a && a>from ? a : from; b=b && b<to ? b : to; if(a && b && a<=b) RG.push([a, b]); };
    const {VP, own}=poolOf(data, cyc);
    // 다 끝난 기간만 집계에 보임 (2026-12-01 · 운영팀 「완료가 되면 집계」): 기간의 끝날이 오늘보다 앞 · 진행 중인 기간(그 달 · 오늘 포함)은 자료는 그대로 두고 화면에만 안 보임
    const done = to => String(to||'') < today;
    //  월별은 지난달까지 · 분기 · 반기는 끝난 분기 · 반기까지 (2026-12-01 · 「전체」의 표도 그래프와 같은 기간만 — 같은 날 넣었던 「분기여도 달별 표는 지난달까지」는 월별 보기가 생겨 뺌)
    const inY = from => String(from||'').slice(0,4)===String(Y);   // 고른 해의 기간만 (2026-12-01)
    [...VP.keys()].forEach(k=>{ const p=VP.get(k).p; if(!done(p.to) || !inY(p.from)) VP.delete(k); });
    for(let i=own.length-1;i>=0;i--) if(!done(own[i].to) || !inY(own[i].from)) own.splice(i, 1);
    // 당일 누적이 있는 기간 가운데 아직 엑셀 집계가 없는 기간 = 「당일 누적」 카드
    const PM=new Map(); Object.keys(data.daily||{}).forEach(d=>{ const p=perOf(d, cyc); if(done(p.to) && inY(p.from)) PM.set(p.label, p); });
    const lives=[...PM.values()].filter(p=>!VP.has(p.label)).map(p=>({...p, S:AG.sumDaily(data, p.from, p.to)}));
    const liveCard=p=>{ const S=p.S, ds=S.dates, gap=[]; for(let d=new Date(ds[0]+'T00:00'), end=today<p.to?today:p.to; opsYmd(d)<=end; d.setDate(d.getDate()+1)){ const y=opsYmd(d); if(!ds.includes(y)) gap.push(y); }
      return `<div class="ag-rec"><h3>${esc(p.label)} <span class="tag ag-live">당일 누적</span><small>쌓인 날 ${ds.length}일 · ${esc(md(ds[0]))} ~ ${esc(md(ds[ds.length-1]))}${S.pre?` · 전날 받은 날 ${S.pre}일`:''}</small></h3>`
        + (gap.length ? `<details class="ag-miss"><summary>기록 없는 날 ${gap.length}일</summary><p>${gap.map(d=>esc(md(d))).join(' · ')}</p></details>` : '') + statHtml(S) + `</div>`; };
    // 엑셀 기록을 지금 주기로 묶은 것 (기간마다 하나)
    const views=[...VP.values()].map(g=>{ const R=mergeAll(g.srcs), ys=g.yms.slice().sort(), rs=[...g.recs.values()], whole=rs.every(r=>recYms(r).every(y=>ys.includes(y)));
      const from=ys[0]+'-01', to=opsYmd(new Date(+ys[ys.length-1].slice(0,4), +ys[ys.length-1].slice(5), 0)), S=AG.sumDaily(data, from, to);
      const r0=rs.map(r=>r.d0).filter(Boolean).sort(), r1=rs.map(r=>r.d1).filter(Boolean).sort(); rg(r0[0], r1[r1.length-1], from, to);
      const d0s=whole ? rs.filter(r=>r.d0).map(r=>r.d0).sort() : [], d1s=whole ? rs.filter(r=>r.d1).map(r=>r.d1).sort() : [], miss=whole ? rs.reduce((a,r)=>a+(r.miss||0),0) : 0;
      const srcTxt=rs.map(r=>`${esc(r.file||'')} · ${esc(r.by||'')} ${esc(new Date(r.at).toLocaleDateString('ko-KR'))}`).join(' / ');
      const dels=rs.map(r=>`<button type="button" class="btn sm" data-recdel="${esc(r.id)}">${rs.length===1 && r.label===g.p.label ? '이 집계 삭제' : `「${esc(r.label)}」 삭제`}</button>`).join('');
      const html=`<div class="ag-rec"><h3>${esc(g.p.label)} <small>${d0s.length ? `방문일 ${esc(d0s[0])} ~ ${esc(d1s[d1s.length-1])}` : `${esc(md(g.p.from))} ~ ${esc(md(g.p.to))}`} · ${srcTxt}${miss?` · 여행사를 못 찾은 줄 ${won(miss)}`:''}</small><span class="sp"></span>${dels}</h3>${statHtml(R, S.dates.length ? cmpHtml(R, S) : '')}</div>`;
      return {label:g.p.label, to:g.p.to, R, html}; });
    // 기간별 · 전체 = 지금 주기의 기간들 (엑셀 + 쌓는 중인 기간) · 따로 단추인 예전 기록은 넣지 않음
    lives.forEach(p=>rg(p.S.dates[0], p.S.dates[p.S.dates.length-1], p.from, p.to)); own.forEach(r=>rg(r.d0, r.d1, r.from, r.to));
    const rA=RG.map(x=>x[0]).sort()[0], rB=RG.map(x=>x[1]).sort().pop();
    $('#aggDue').innerHTML = (rA ? `방문일 ${esc(rA)} ~ ${esc(rB)}` : '') + (rA && due ? ' · ' : '') + (due ? `<b class="ag-due">「${esc(due.label)}」 넣을 때</b>` : '');
    const PC=[...views.map(v=>({label:v.label, to:v.to, tot:v.R.tot, live:false, src:v.R, html:v.html})), ...lives.map(p=>({label:p.label, to:p.to, tot:p.S.tot, live:true, src:p.S, html:liveCard(p)}))].sort((a,b)=>b.to.localeCompare(a.to));
    const diff = (a, b) => b ? `${a>=b?'+':'−'}${Math.abs((a-b)/b*100).toFixed(1)}%` : '-', asc=PC.slice().reverse();
    // 그림 아래 글자: 달(2026.01.)은 「1월」 (2026-12-27 QA · 달별 비중 그림과 같게 — 2026-12-10 운영팀 「어차피 2026년인지 아니까」 · 고른 해의 기간만 보이므로 해는 적지 않음) · 분기 · 반기는 이름 그대로 · 말풍선은 이름 그대로
    const shortLb = l => { const m=String(l).match(/^\d{4}\.(\d{2})\.$/); return m ? `${+m[1]}월` : l; };
    const trend = PC.length ?`<div class="ag-rec"><h3>기간별</h3><div class="ag-viz${asc.length>6 ? ' one' : ''}">${colsHtml('기간별 인원', asc.map(p=>({lb:shortLb(p.label), v:p.tot.n, dim:p.live, tip:`${p.label} · ${won(p.tot.n)}명`})), 0)}${colsHtml('기간별 매출', asc.map(p=>({lb:shortLb(p.label), v:p.tot.amt, dim:p.live, tip:`${p.label} · ${won(p.tot.amt)}원`})), 1)}</div>`
      + `<div class="tw"><table class="ag-st"><thead><tr><th>기간</th><th class="num">건수</th><th class="num">인원 (앞 기간보다)</th><th class="num">매출 (앞 기간보다)</th></tr></thead><tbody>`
      + PC.map((r,i)=>{ const p=PC[i+1]; return `<tr><td><b>${esc(r.label)}</b></td><td class="num">${won(r.tot.rows)}</td><td class="num">${won(r.tot.n)}명${p?` (${diff(r.tot.n, p.tot.n)})`:''}</td><td class="num">${won(r.tot.amt)}원${p?` (${diff(r.tot.amt, p.tot.amt)})`:''}</td></tr>`; }).join('') + `</tbody></table></div></div>` : '';
    // 따로 단추인 예전 기록: 저장된 그대로
    own.sort((a,b)=>String(b.to).localeCompare(String(a.to)) || String(b.at).localeCompare(String(a.at)));
    const ownCard=r=>{ const S=AG.sumDaily(data, r.from, r.to);
      return `<div class="ag-rec"><h3>${esc(r.label)} ${recBad(r) ? '<span class="tag warn">방문일이 이 기간 밖</span>' : ''}<small>${r.d0 ? `방문일 ${esc(r.d0)} ~ ${esc(r.d1)}` : `${esc(md(r.from))} ~ ${esc(md(r.to))}`} · ${esc(r.file||'')} · ${esc(r.by||'')} ${esc(new Date(r.at).toLocaleDateString('ko-KR'))}${r.miss?` · 여행사를 못 찾은 줄 ${won(r.miss)}`:''}</small><span class="sp"></span><button type="button" class="btn sm" data-recdel="${esc(r.id)}">이 집계 삭제</button></h3>${statHtml(r, S.dates.length ? cmpHtml(r, S) : '')}</div>`; };
    // 위의 단추 줄: 「전체」 = 기간별 + 모든 기간을 더한 표 / 기간 하나 = 그 기간의 카드만
    const card=new Map(), tabsL=[['all','전체']];
    PC.forEach(p=>{ card.set(p.label, p.html); tabsL.push([p.label, p.label]); });
    own.forEach(r=>{ const k='r:'+r.id, l=card.has(r.label) || own.filter(x=>x.label===r.label).length>1 ? `${r.label} (${new Date(r.at).toLocaleDateString('ko-KR')})` : r.label; card.set(k, ownCard(r)); tabsL.push([k, l+(recBad(r)?' ⚠':'')]); });
    if(view!=='all' && !card.has(view)) view='all';
    const ps=$('#aggPer'); ps.disabled=card.size===0; ps.innerHTML=tabsL.map(([v,l])=>`<option value="${esc(v)}"${v===view?' selected':''}>${esc(l)}</option>`).join('');   // 기간 고르기 칸 (2026-12-01 · 단추 줄 대신)
    // 「전체」 = 위 그래프의 기간들을 더한 표 (기간이 하나여도 그래프 + 표 · 2026-12-01)
    const total = PC.length ? `<div class="ag-rec"><h3>전체 <small>${PC.length>1 ? `${esc(asc[0].label)} ~ ${esc(asc[asc.length-1].label)} · 기간 ${PC.length}개` : esc(PC[0].label)}</small><span class="sp"></span><small class="ag-sortlb">정렬: ${esc(sortLabel())}</small></h3>${statHtml(mergeAll(PC.map(p=>p.src)), '', 1)}</div>` : '';
    if(top) $('#records').scrollTop=0;
    $('#records').innerHTML = !card.size ? '<p class="ag-none">아직 집계 기록이 없습니다.</p>' : view==='all' ? (PC.length ? trend + total : card.get(tabsL[1][0])) : card.get(view);
    SY_SORT.paint($('#records'), SORT); HIDE_SUBS=false;
  }
  let view='all';   // 집계 기록에서 보고 있는 것: 'all' 또는 기간 이름
  $('#aggPer').addEventListener('change', e=>{ view=e.target.value; paintRecords(T.data(), true); });
  SY_SORT.bind($('#records'), ()=>SORT, s=>{ SORT=s; paintRecords(T.data()); }, STYPE);   // 「전체」 표의 열 제목 (화살표 그림 · aria-sort 는 공통 모듈 · 스크롤 자리는 그대로)
  // 여러 기간(엑셀 기록 · 당일 누적 합)을 하나로 더함 — 여행사는 이름으로 맞춤 · 비중은 다시 계산
  function mergeAll(srcs){ const by=new Map(), all={rows:0, n:0, amt:0}, mon=new Map(), hasAll=srcs.length>0 && srcs.every(s=>s.all);   // 전체 방문이 없는 예전 기록이 하나라도 섞이면 「전체 방문 가운데」는 안 보임 (모자란 합으로 비중을 내지 않게)
    srcs.forEach(s=>{ if(s.all){ all.rows+=s.all.rows||0; all.n+=s.all.n||0; all.amt+=s.all.amt||0; }
      (s.months||[]).forEach(m=>{ const o=mon.get(m.ym) || {ym:m.ym, rows:0, n:0, amt:0}; o.rows+=m.rows; o.n+=m.n; o.amt+=m.amt; mon.set(m.ym, o); });
      s.items.forEach(x=>{ let g=by.get(x.name); if(!g){ g={name:x.name, cat:catFor(x), rows:0, n:0, amt:0}; by.set(x.name, g); } g.rows+=x.rows; g.n+=x.n; g.amt+=x.amt;
        Object.entries(x.m||{}).forEach(([ym,e])=>{ const ge=((g.m ||= {})[ym] ||= {n:0, amt:0}); ge.n+=e.n; ge.amt+=e.amt; }); }); });
    const items=[...by.values()], pn=shares(items.map(g=>g.n)), pa=shares(items.map(g=>g.amt));
    items.forEach((g,i)=>{ g.pn=pn[i]; g.pa=pa[i]; }); items.sort((a,b)=>(b.rows>0)-(a.rows>0) || b.n-a.n || b.amt-a.amt);
    return {items, tot:sum3(items), all:hasAll ? all : null, months:[...mon.values()].sort((a,b)=>a.ym.localeCompare(b.ym))}; }
  $('#unit').addEventListener('change', e=>{ unit=+e.target.value; try{ localStorage.setItem(UK, String(unit)); }catch(_){} view='all'; paintRecords(T.data(), true); });
  document.addEventListener('click', e=>{ const b=e.target.closest('[data-recdel]'); if(!b) return; const r=(T.data().records||[]).find(x=>x.id===b.dataset.recdel); if(!r) return;
    ask(`「<b>${esc(r.label)}</b>」 집계 기록을 삭제할까요?`, ()=>T.change(d=>{ const x=(d.records||[]).find(y=>y.id===r.id); if(!x) return d; d.trash=[trashOf('rec', x), ...(d.trash||[])]; d.records=d.records.filter(y=>y.id!==r.id); return d; }, `집계 삭제: ${r.label}`)); });
  // ---------- 삭제된 여행사 · 집계 (2026-12-27 QA · 철칙 2 지우지 않는다 · 멘트 · 대관 규정과 같은 방식): 같은 기록 줄(agencydb)의 trash:[{t:'row'|'rec', x:{…}, deleted, deletedBy}] ----------
  //  여행사 = 어느 해 명단에도 없게 된 줄(「명단에서 빼기」) · 집계 = 「이 집계 삭제」 · 같은 기간을 새 엑셀로 바꿀 때의 예전 집계 → 창에서 되살리기
  const trashOf = (t, x) => ({t, x:JSON.parse(JSON.stringify(x)), deleted:new Date().toISOString(), deletedBy:user.name||''});
  const TW=$('#trashWin');
  function trashPaint(){ const L=(T.data().trash||[]).filter(e=>e && e.x).slice().sort((a,b)=>String(b.deleted||'').localeCompare(String(a.deleted||'')));
    const nm = e => e.t==='rec' ? `${esc(e.x.label||'')}<small>${esc(e.x.file||'')}</small>` : `<b>${esc(line1(e.x.name)||'')}</b><small>${esc(Object.keys(AG.yearsOf(e.x)).sort().map(y=>y+'년').join(' · '))}</small>`;
    $('#trashTbl').innerHTML = `<thead><tr><th>구분</th><th>이름</th><th>삭제한 때</th><th>삭제한 사람</th><th></th></tr></thead><tbody>`
      + (L.length ? L.map(e=>`<tr><td>${e.t==='rec' ? '집계' : '여행사'}</td><td class="ag-trnm">${nm(e)}</td><td>${esc(SY.atStamp(e.deleted))}</td><td>${esc(e.deletedBy||'')}</td><td><button type="button" class="btn sm" data-trback="${esc(e.deleted)}|${esc(e.x.id)}">되살리기</button></td></tr>`).join('')
        : '<tr><td colspan="5" class="ag-none">삭제된 것이 없습니다.</td></tr>') + `</tbody>`; }
  $('#trashBtn').hidden=GUEST;
  $('#trashBtn').onclick = () => { trashPaint(); TW.hidden=false; TW.querySelector('.panel').focus(); };
  TW.querySelector('.win-x').onclick = () => { TW.hidden=true; };
  $('#trashTbl').addEventListener('click', async e=>{ const b=e.target.closest('[data-trback]'); if(!b) return; const k=b.dataset.trback, at=k.slice(0, k.indexOf('|')), id=k.slice(k.indexOf('|')+1);
    const m=(T.data().trash||[]).find(x=>x.deleted===at && x.x && x.x.id===id); if(!m) return;
    if(m.t==='rec' && (T.data().records||[]).some(r=>r.label===m.x.label) && !(await SY.yes(`「${m.x.label}」 집계가 이미 있습니다. 되살린 것으로 바꿀까요? 지금 집계는 삭제된 목록으로 갑니다.`, '바꾸기'))) return;
    b.disabled=true;
    const ok=await T.change(d=>{ const i=(d.trash||[]).findIndex(x=>x.deleted===at && x.x && x.x.id===id); if(i<0){ toast('그사이 다른 분이 이미 되살렸습니다.'); return null; } const e=d.trash[i]; d.trash=d.trash.filter((_,j)=>j!==i);
      if(e.t==='rec'){ const old=(d.records||[]).filter(r=>r.label===e.x.label); d.trash=[...old.map(r=>trashOf('rec', r)), ...d.trash]; d.records=[...(d.records||[]).filter(r=>r.label!==e.x.label), e.x]; }
      else { if(d.rows.some(r=>r.id===e.x.id)){ toast('이미 명단에 있습니다.'); return null; } d.rows.push(e.x); }
      return d; }, `되살림: ${m.t==='rec' ? '집계 '+m.x.label : line1(m.x.name)}`);
    b.disabled=false; if(ok){ trashPaint(); toast('되살렸습니다.'); } });

// ▣ js/agency/04-excel.js — 방문 엑셀 → 집계(readSheet · 칸 고르기 · 이름 찾기) · 여행사로 보이는 줄 확인 창
  // ---------- 방문 엑셀 → 집계 ----------
  let X=null;   // {file, head:[칸 이름], rows:[[…]], textCols:Set, pplCols:Set, amtCols:Set, dateCol, label}
  const NUMS = v => (String(v??'').match(/-?\d[\d,]*(\.\d+)?/g)||[]).map(s=>+s.replace(/,/g,''));
  const cellLines = v => String(v??'').split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
  const DATE_RE = /(20\d{2})[.\-\/년]\s*(\d{1,2})[.\-\/월]\s*(\d{1,2})/;
  // 칸의 글자 → 'YYYY-MM-DD' (못 읽으면 ''). 2026-03-05 · 2026.3.5(목) · 2026년 3월 5일 · 20260305 · 26.03.05 · 엑셀 날짜 번호 · 연도 없는 3/5 · 3월 5일(p = 고른 기간으로 연도를 정함)
  function ymdOf(v, p){ const s=String(v??'').trim(); if(!s) return ''; const P=(y,m,d)=>(m>=1 && m<=12 && d>=1 && d<=31) ? `${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}` : '';
    let m=s.match(DATE_RE); if(m) return P(+m[1], +m[2], +m[3]);
    m=s.match(/(?:^|\D)(20\d{2})(\d{2})(\d{2})(?!\d)/); if(m) return P(+m[1], +m[2], +m[3]);
    m=s.match(/(?:^|\D)(\d{2})\s*[.\-\/]\s*(\d{1,2})\s*[.\-\/]\s*(\d{1,2})(?!\d)/); if(m) return P(2000+ +m[1], +m[2], +m[3]);
    if(/^\d{5}(\.\d+)?$/.test(s) && +s>40000 && +s<60000){ const d=new Date(Date.UTC(1899,11,30)+Math.floor(+s)*864e5); return P(d.getUTCFullYear(), d.getUTCMonth()+1, d.getUTCDate()); }
    m=s.match(/(?:^|\D)(\d{1,2})\s*(?:[.\-\/]|월)\s*(\d{1,2})\s*일?(?!\d)/); if(m && p){ const a=P(+p.from.slice(0,4), +m[1], +m[2]), b=P(+p.to.slice(0,4), +m[1], +m[2]); return a>=p.from && a<=p.to ? a : b>=p.from && b<=p.to ? b : a; }
    return ''; }
  function readSheet(wb){
    const ws=wb.Sheets[wb.SheetNames[0]];
    Object.keys(ws).forEach(k=>{ const c=ws[k]; if(c && c.t==='d' && c.v instanceof Date && !isNaN(c.v)){ const d=new Date(c.v.getTime()+36e5); c.w=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; } });   // 날짜 칸은 2026-03-05 모양으로 (엑셀이 보여 주는 모양 3/5/26 은 못 읽음)
    const A=XLSX.utils.sheet_to_json(ws, {header:1, defval:'', raw:false, dateNF:'yyyy-mm-dd'});
    const KW=/(성명|이름|예약자|단체|업체|여행사|고객|인원|어른|학생|금액|결제|매출|비고|메모|할인|상품|프로그램|연락처)/;
    let hi=-1, best=0; A.slice(0, 20).forEach((r,i)=>{ const n=r.filter(c=>KW.test(String(c))).length; if(n>best){ best=n; hi=i; } });
    if(hi<0 || best<2) throw new Error('머리줄(성명 · 인원 · 금액 등)을 찾지 못했습니다.');
    // 합친 칸(어른 · 학생처럼 두 줄 머리) — 아랫줄이 글자뿐이면 「윗칸·아랫칸」 이름
    let top=A[hi].map(c=>String(c).replace(/\s+/g,'')), sub=A[hi+1]||[], subHead=sub.filter(c=>String(c).trim() && !/^\d/.test(String(c).trim())).length>=2 && sub.filter(c=>/^\d/.test(String(c).trim())).length===0;
    for(let i=1;i<top.length;i++) if(!top[i] && subHead && String(sub[i]||'').trim()) top[i]=top[i-1];
    const head=top.map((h,i)=>subHead && String(sub[i]||'').trim() && String(sub[i]).trim()!==h ? `${h}·${String(sub[i]).replace(/\s+/g,'')}` : h);
    const rows=A.slice(hi+(subHead?2:1)).filter(r=>r.some(c=>String(c).trim()));
    // 날짜 (기간 고르기 도움): 칸 중 날짜 모양
    const dates=[]; rows.forEach(r=>r.forEach(c=>{ const m=String(c).match(DATE_RE); if(m) dates.push(`${m[1]}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')}`); }));
    return {head, rows, dates:dates.sort()};
  }
  function autoCols(head){ const t=new Set(), p=new Set(), a=new Set();
    head.forEach((h,i)=>{ if(/(성명|이름|예약자|단체|업체|여행사|고객명|비고|메모|할인)/.test(h) && !/(금액|인원|액$|율$)/.test(h)) t.add(i); });   // 「할인액」 · 「할인율」 같은 숫자 칸은 빼고
    const ad=head.findIndex(h=>/어른/.test(h)), st=head.findIndex(h=>/학생/.test(h));
    if(ad>=0){ p.add(ad); if(st>=0) p.add(st); } else { const n=head.findIndex(h=>/(인원|명수|수량)/.test(h)); if(n>=0) p.add(n); }
    const am=[/실결제/, /결제금액/, /결제(?!수단|방법)/, /매출/, /총액|합계금액/, /금액/].map(re=>head.findIndex(h=>re.test(h))).find(i=>i>=0); if(am!=null && am>=0) a.add(am);
    const d=[/^방문일/, /방문/, /이용일|입장일/, /일자|날짜/].map(re=>head.findIndex(h=>re.test(h) && !/예약일/.test(h))).find(i=>i>=0);
    return {t, p, a, d: d==null ? -1 : d}; }
  // 한 줄의 인원 · 매출. 한 칸에 여러 줄(상품마다)이면 인원도 금액도 모두 더함 (2026-11-30 운영팀이 정함 — 다음날 준비 화면과 같은 셈법 · 전에는 「가장 큰 줄만」을 고를 수 있었음)
  function rowNums(row){ const P=[...X.pplCols].map(i=>cellLines(row[i]).map(s=>NUMS(s)[0]||0)), L=Math.max(0, ...P.map(a=>a.length)); let n=0;
    n=P.reduce((s,a)=>s+a.reduce((x,y)=>x+y,0),0);
    return {n, amt:[...X.amtCols].reduce((s,i)=>s+NUMS(row[i]).reduce((a,b)=>a+b,0),0)}; }
  function compute(rows, PD){ if(!rows){ PD=X.label==='*' ? null : periodFor(X.label); rows=X.rows; if(PD && X.dateCol>=0) rows=rows.filter(row=>{ const d=ymdOf(row[X.dateCol], PD); return !d || (d>=PD.from && d<=PD.to); }); }   // 기간 하나를 고르면 그 기간의 줄만 (날짜를 못 읽은 줄은 넣음) · 「방문일로 나눠」면 모두
    const out0=X.rows.length-rows.length, by=new Map(), all={rows:0, n:0, amt:0}, mon=new Map(), missList=[], likeList=[];
    // 줄마다 방문일의 해 명단으로 찾음 (2026-12-01 · 해마다 명단) — 해마다 명단 · 찾기를 한 번만 만듦 · 그 명단의 여행사는 실적이 없어도 0 으로 표에
    const FY=new Map(), fy=y=>{ if(!FY.has(y)){ const L=AG.listOf(T.data(), y); FY.set(y, {L, find:AG.matcher(L), near:AG.near(L)}); L.forEach(r=>{ if(!by.has(r.id)) by.set(r.id, {name:line1(r.name), cat:catOf(r.cat), rows:0, n:0, amt:0}); }); } return FY.get(y); };
    const y0 = PD ? +PD.from.slice(0,4) : Y;
    const CK=new Map();   // 여행사 · 방문일마다 {k: 줄 수, big: 큰 줄 수}
    const allMon=new Map();   // 달별 전체 방문 (2026-11-30 · 기간 단위를 바꿔도 「전체 방문 가운데」를 다시 나누려고)
    rows.forEach(row=>{ const raw=[...X.textCols].map(i=>String(row[i]??'').trim()).filter(Boolean).join(' · '); if(!ns(raw)) return;
      const v=rowNums(row); all.rows++; all.n+=v.n; all.amt+=v.amt;
      const dd=X.dateCol>=0 ? ymdOf(row[X.dateCol], PD) : ''; if(dd){ const ym=dd.slice(0,7), a=allMon.get(ym) || {ym, rows:0, n:0, amt:0}; a.rows++; a.n+=v.n; a.amt+=v.amt; allMon.set(ym, a); }
      const F=fy(dd ? +dd.slice(0,4) : y0), rowsT=F.L;
      let hit=F.find(raw); const sg=!hit ? F.near(raw) : null, like=!hit && (!!sg || AG.agencyLike(raw)), pk=like ? X.pick.get(row) : undefined;   // 여행사로 보이는 줄 · 이름이 절반만 맞는 줄(sg)은 확인 창에서 사람이 고른 대로 (pick: 여행사 id · '' = 여행사 아님)
      if(like){ likeList.push({row, d:dd, t:raw.replace(/\s+/g,' '), sg:sg ? sg.id : '', ...v}); if(pk!==undefined) hit = pk ? rowsT.find(r=>r.id===pk) || [...FY.values()].flatMap(f=>f.L).find(r=>r.id===pk) || null : null; }
      if(!hit){ missList.push({t:raw.replace(/\s+/g,' '), ag:like && pk===undefined, ...v}); return; }
      // 건수: 같은 여행사 · 같은 방문일의 작은 줄(AG.ADDON_MAX 명 이하)은 큰 줄에 붙여 한 건 · 큰 줄은 저마다 한 건 (2026-12-01 · 방문일을 못 읽은 줄은 줄마다 한 건)
      const g=by.get(hit.id), kk=dd ? hit.id+'|'+dd : '', inc=kk ? AG.caseAdd(CK.get(kk) || CK.set(kk, {k:0, big:0}).get(kk), v.n) : 1; g.rows+=inc; g.n+=v.n; g.amt+=v.amt;
      if(dd){ const ym=dd.slice(0,7), o=mon.get(ym) || {ym, rows:0, n:0, amt:0, c:CATS.map(()=>({n:0, amt:0}))}; o.rows+=inc; o.n+=v.n; o.amt+=v.amt; const ci=CATS.indexOf(g.cat); if(ci>=0){ o.c[ci].n+=v.n; o.c[ci].amt+=v.amt; } const ge=((g.m ||= {})[ym] ||= {rows:0, n:0, amt:0}); ge.rows+=inc; ge.n+=v.n; ge.amt+=v.amt; mon.set(ym, o); } });
    if(!FY.size) fy(y0);
    const items=[...by.values()], pn=shares(items.map(g=>g.n)), pa=shares(items.map(g=>g.amt));
    items.forEach((g,i)=>{ g.pn=pn[i]; g.pa=pa[i]; }); items.sort((a,b)=>(b.rows>0)-(a.rows>0) || b.n-a.n || b.amt-a.amt);
    X.years=[...FY.keys()];
    const ds=X.dateCol>=0 ? rows.map(r=>ymdOf(r[X.dateCol], PD)).filter(Boolean).sort() : X.dates;
    return {items, out:out0, miss:missList.length, missList, like:likeList, tot:sum3(items), all, d0:ds[0], d1:ds[ds.length-1], months:[...mon.values()].sort((a,b)=>a.ym.localeCompare(b.ym)), allm:[...allMon.values()].sort((a,b)=>a.ym.localeCompare(b.ym))}; }
  // 엑셀의 줄을 방문일로 집계 기간(반기 · 분기)마다 나눔 → [{p:{label, from, to}, rows}] (날짜를 못 읽은 줄은 어디에도 안 들어감)
  function partsOf(){ if(X.dateCol<0) return []; const c=T.data().cycle||6, M=new Map();
    X.rows.forEach(row=>{ const d=ymdOf(row[X.dateCol], null); if(!d) return; const p=opsAggPeriod(d, c); let g=M.get(p.label); if(!g){ g={p, rows:[]}; M.set(p.label, g); } g.rows.push(row); });
    return [...M.values()].sort((a,b)=>a.p.from.localeCompare(b.p.from)); }
  const periodFor = label => [...periodOpts(), ...((X && X.parts)||[]).map(g=>g.p)].find(x=>x.label===label);
  function periodOpts(){ const c=T.data().cycle||6, out=[]; let d=opsToday(); for(let i=0;i<8;i++){ const p=opsAggPeriod(d, c); out.push(p); d=opsYmd(new Date(new Date(p.from+'T00:00').getTime()-864e5)); } return out; }
  function paintAgg(){ const parts=X.parts=partsOf();
    if(X.label==='*' && parts.length<2) X.label = parts.length ? parts[0].p.label : X.fallback;   // 한 기간뿐이면 그 기간 · 날짜를 못 읽으면 넣을 때가 된 기간
    const res=compute(), P=periodOpts(); parts.forEach(g=>{ if(!P.some(p=>p.label===g.p.label)) P.push(g.p); });
    const chips=(set, key)=>`<div class="chips">${X.head.map((h,i)=>h?`<label><input type="checkbox" data-col="${key}|${i}"${set.has(i)?' checked':''}>${esc(h)}</label>`:'').join('')}</div>`;
    const ml=res.missList.slice().sort((a,b)=>b.ag-a.ag || b.n-a.n || b.amt-a.amt).slice(0, 60), mag=res.missList.filter(x=>x.ag).length;   // 여행사로 보이는 줄(AG.agencyLike)을 먼저
    $('#aggBody').innerHTML = `<p class="hint">${esc(X.file)} · ${won(X.rows.length)}줄${res.d0?` · 날짜 ${esc(res.d0)} ~ ${esc(res.d1)}`:''}${res.out?` · 기간 밖 ${won(res.out)}줄 뺌`:''}</p>`
      + `<div class="ag-map"><b>기간</b><select class="sy-sel" id="aggPeriod">${parts.length>1 ? `<option value="*"${X.label==='*'?' selected':''}>방문일로 나눠 넣기 (${parts.map(g=>esc(g.p.label)).join(' · ')})</option>` : ''}${P.map(p=>`<option value="${esc(p.label)}"${p.label===X.label?' selected':''}>${esc(p.label)} (${p.from} ~ ${p.to})</option>`).join('')}</select>`
      + `<b>여행사를 찾을 칸</b>${chips(X.textCols,'t')}<b>인원 칸</b>${chips(X.pplCols,'p')}`
      + `<b>매출 칸</b>${chips(X.amtCols,'a')}<b>방문일 칸</b><select class="sy-sel" id="aggDate"><option value="-1">없음</option>${X.head.map((h,i)=>h?`<option value="${i}"${i===X.dateCol?' selected':''}>${esc(h)}</option>`:'').join('')}</select></div>`
      + (res.like.length ? `<p class="ag-likebar"><button type="button" class="btn sm" id="likeOpen">여행사 확인 ${won(res.like.filter(x=>!X.pick.has(x.row)).length)} / ${won(res.like.length)}</button></p>` : '')
      + statHtml(res)
      + (res.miss ? `<details class="ag-miss"><summary>여행사를 못 찾은 줄 ${won(res.miss)}개${mag?` · 여행사로 보이는 줄 ${won(mag)}개`:''}</summary><div class="tw"><table class="ag-st"><thead><tr><th>엑셀에 적힌 이름</th><th class="num">인원</th><th class="num">매출</th></tr></thead><tbody>${ml.map(x=>`<tr><td>${x.ag?'<span class="tag ag-like">여행사?</span> ':''}${esc(x.t.slice(0,70))}</td><td class="num">${won(x.n)}명</td><td class="num">${won(x.amt)}원</td></tr>`).join('')}</tbody></table></div></details>` : '');
    X.res=res; }
  async function readFile(f){ if(!f) return;
    try{ let wb; if(/\.(html?|xls)$/i.test(f.name)){ const txt=await f.text(); wb = /<table/i.test(txt) ? XLSX.read(txt, {type:'string', raw:true}) : XLSX.read(await f.arrayBuffer(), {type:'array', cellDates:true}); } else wb=XLSX.read(await f.arrayBuffer(), {type:'array', cellDates:true});   // 전산의 HTML 표는 글자 그대로(날짜 · 금액을 바꿔 읽지 않게)
      const s=readSheet(wb), c=autoCols(s.head), due=opsAggDue(T.data(), opsToday());
      X={pick:new Map(), file:f.name, head:s.head, rows:s.rows, dates:s.dates, textCols:c.t, pplCols:c.p, amtCols:c.a, dateCol:c.d, label:'*', fallback: due ? due.label : opsAggPeriod(s.dates[0]||opsToday(), T.data().cycle||6).label};   // 처음에는 방문일로 나눠 넣기 (paintAgg 가 한 기간뿐이면 그 기간으로)
      paintAgg(); { let k=0; X.res.like.forEach(x=>{ if(x.sg && !X.pick.has(x.row)){ X.pick.set(x.row, x.sg); k++; } }); if(k) paintAgg(); }   // 이름이 절반만 맞는 줄은 그 여행사를 미리 골라 둠 (확인 창에서 바꿀 수 있음)
      $('#aggErr').textContent=''; $('#aggModal').hidden=false; if(X.res.like.length) openLike(); }
    catch(err){ toast('엑셀을 읽지 못했습니다: '+(err.message||err), 4500); } }
  $('#aggFile').addEventListener('change', e=>{ const f=e.target.files[0]; e.target.value=''; readFile(f); });
  { const drop=$('.ag-sec');   // 집계 기록 열 어디에나 끌어다 놓기
    ['dragenter','dragover'].forEach(ev=>drop.addEventListener(ev, e=>{ e.preventDefault(); drop.classList.add('over'); }));
    ['dragleave','drop'].forEach(ev=>drop.addEventListener(ev, e=>{ e.preventDefault(); drop.classList.remove('over'); }));
    drop.addEventListener('drop', e=>{ readFile(e.dataTransfer.files[0]); }); }
  $('#aggBody').addEventListener('change', e=>{ const c=e.target.closest('[data-col]'); if(c){ const [k,i]=c.dataset.col.split('|'), set=k==='t'?X.textCols:k==='p'?X.pplCols:X.amtCols; c.checked ? set.add(+i) : set.delete(+i); paintAgg(); return; }
    if(e.target.id==='aggPeriod'){ X.label=e.target.value; paintAgg(); return; }   // 연도 없는 날짜는 고른 기간으로 연도를 정하므로 다시 셈
    if(e.target.id==='aggDate'){ X.dateCol=+e.target.value; paintAgg(); } });
  // ---------- 여행사로 보이는 줄 확인 창 (2026-11-30): 이름으로 못 찾았지만 여행사 예약으로 보이는 줄(AG.agencyLike)을 엑셀을 넣을 때 띄움 — 줄마다 여행사를 고르거나 「여행사 아님」 ----------
  //  고른 것은 이 엑셀의 집계에만 쓰임 (X.pick · 저장하는 것은 여행사별로 합친 숫자뿐 · 표의 「찾는 이름」은 바꾸지 않음)
  const LW=$('#likeWin');
  //  같은 이름끼리 한 묶음 (2026-11-30 운영팀 요청 — 줄마다 따로면 목록이 너무 길어서): 이름 칸(성명 · 예약자 등)의 글자 — 「사람(기관)」이면 괄호 안 — 이 같으면 한 묶음.
  //  묶음 줄 = 이름 · 건수 · 인원 합 · 매출 합 · 여행사 고르기(묶음 전체에) / 누르면 그 아래에 줄마다 방문일 · 적힌 글 · 인원 · 매출 (전산에서 찾아 확인하려고)
  let LG=[];   // [{name, rows:[likeList 항목]}] — 창을 열 때 만듦
  const dl = d => d ? `${d} (${SY.DOW[new Date(d+'T00:00').getDay()]})` : '-';
  function likeGroups(L){ const nc=[...X.textCols].find(i=>/(성명|이름|예약자|단체|업체|여행사|고객)/.test(X.head[i] || '')) ?? [...X.textCols][0], M=new Map();
    L.forEach(x=>{ const s=String(nc!=null ? x.row[nc] ?? '' : '').trim(), m=s.match(/[(（]([^)）]+)[)）]/), out=m ? s.replace(m[0], ' ').replace(/\s+/g, ' ').trim() : '', base=(m ? (out && (x.sg || AG.agencyLike(out)) ? out : m[1]) : s).trim() || x.t, k=ns(base) || ns(x.t);   // 「여행사(사람)」이면 괄호 밖 (2026-12-01 · 전에는 늘 괄호 안이라 「낯선트레킹(사람)」이 사람 이름으로 묶임)
      let g=M.get(k); if(!g){ g={name:base, rows:[]}; M.set(k, g); } g.rows.push(x); });
    return [...M.values()].map(g=>({...g, rows:g.rows.slice().sort((a,b)=>String(a.d).localeCompare(String(b.d)))})).sort((a,b)=>(!!b.rows[0].sg)-(!!a.rows[0].sg) || b.rows.length-a.rows.length || a.name.localeCompare(b.name)); }   // 이름이 절반만 맞는 묶음을 위로
  function openLike(){ if(!X || !X.res) return; const seen=new Set(), ag=(X.years && X.years.length ? X.years : [Y]).flatMap(y=>AG.listOf(T.data(), y)).filter(r=>!seen.has(r.id) && seen.add(r.id)).sort((a,b)=>catRank(a)-catRank(b));   // 엑셀의 방문일 해 명단의 여행사
    const opts=v=>`<option value=""${v===undefined?' selected':''}>고르기</option><option value="-"${v===''?' selected':''}>여행사 아님</option>` + ag.map(r=>`<option value="${esc(r.id)}"${v===r.id?' selected':''}>${esc(line1(r.name))}</option>`).join('');
    LG=likeGroups(X.res.like);
    $('#likeTbl').innerHTML = `<thead><tr><th>엑셀에 적힌 이름</th><th class="num">인원</th><th class="num">매출</th><th>여행사</th></tr></thead><tbody>`
      + LG.map((g,gi)=>{ const s=sum3(g.rows), v=X.pick.get(g.rows[0].row);
        return `<tr class="ag-lkg" data-g="${gi}"><td><span class="ag-tw">▸</span> <b>${esc(g.name.slice(0,60))}</b> <span class="ag-lkn">${won(g.rows.length)}건</span></td><td class="num">${won(s.n)}명</td><td class="num">${won(s.amt)}원</td><td><select class="sy-sel" data-lg="${gi}">${opts(v)}</select></td></tr>`
          + g.rows.map(x=>`<tr class="ag-lkd" data-gd="${gi}" hidden><td>${esc(dl(x.d))}<span class="ag-lkt">${esc(x.t.slice(0,80))}</span></td><td class="num">${won(x.n)}명</td><td class="num">${won(x.amt)}원</td><td></td></tr>`).join(''); }).join('') + `</tbody>`;
    LW.hidden=false; LW.querySelector('.panel').focus(); }
  $('#aggBody').addEventListener('click', e=>{ if(e.target.closest('#likeOpen')) openLike(); });
  $('#likeTbl').addEventListener('click', e=>{ const tr=e.target.closest('tr.ag-lkg'); if(!tr || e.target.closest('select')) return;   // 묶음 줄을 누르면 펼침 · 접음
    const open=!tr.classList.contains('open'); tr.classList.toggle('open', open); $('#likeTbl').querySelectorAll(`tr[data-gd="${tr.dataset.g}"]`).forEach(r=>{ r.hidden=!open; }); });
  LW.querySelector('.win-x').onclick=()=>{ LW.hidden=true; };
  LW.addEventListener('keydown', e=>{ if(e.key==='Escape'){ e.stopPropagation(); LW.hidden=true; } });
  $('#likeOk').onclick=()=>{ if(!X || !X.res) return;
    LW.querySelectorAll('select[data-lg]').forEach(s=>{ const g=LG[+s.dataset.lg]; if(!g) return; g.rows.forEach(x=>{ if(!s.value) X.pick.delete(x.row); else X.pick.set(x.row, s.value==='-' ? '' : s.value); }); });
    LW.hidden=true; paintAgg(); };
  $('#aggNo').onclick=()=>{ $('#aggModal').hidden=true; LW.hidden=true; X=null; };
  $('#aggOk').onclick=async()=>{ if(!X || !X.res) return; if(!X.res.tot.rows){ $('#aggErr').textContent='찾은 여행사가 없어 저장할 것이 없습니다.'; return; }
    // 저장할 것: 「방문일로 나눠 넣기」면 기간마다 하나씩(여행사 실적이 있는 기간만) · 아니면 고른 기간 하나
    const jobs = X.label==='*' ? X.parts.map(g=>({p:g.p, R:compute(g.rows, g.p)})).filter(j=>j.R.tot.rows) : [{p:periodFor(X.label) || opsAggPeriod(opsToday(), T.data().cycle||6), R:X.res}];
    const labels=jobs.map(j=>j.p.label), have=labels.filter(l=>(T.data().records||[]).some(r=>r.label===l)), ppl='sum', file=X.file;
    const go=async()=>{ const at=new Date().toISOString(), recs=jobs.map((j,i)=>({id:'g'+Date.now().toString(36)+i, label:j.p.label, from:j.p.from, to:j.p.to, file, at, by:user.name||'', tot:j.R.tot, items:j.R.items, miss:j.R.miss, all:j.R.all, months:j.R.months, allm:j.R.allm, d0:j.R.d0||'', d1:j.R.d1||'', ppl}));   // d0 ~ d1 = 그 기록에 들어간 줄의 방문일 범위
      if(await T.change(d=>{ const old=(d.records||[]).filter(r=>labels.includes(r.label)); if(old.length) d.trash=[...old.map(r=>trashOf('rec', r)), ...(d.trash||[])];   // 바뀌는 예전 집계는 「삭제된 여행사 · 집계」로 (2026-12-27 QA)
        d.records=[...(d.records||[]).filter(r=>!labels.includes(r.label)), ...recs]; d.ppl=ppl; return d; }, `집계 ${labels.join(' · ')}`.slice(0,80))){ $('#aggModal').hidden=true; X=null; view = labels.length>1 ? 'all' : labels[0]; paintRecords(T.data(), true); toast(`「${labels.join(' · ')}」 집계를 저장했습니다.`, 3600); } };
    if(have.length) ask(`「<b>${esc(have.join(' · '))}</b>」 집계 기록이 이미 있습니다. 이 엑셀 집계로 바꿀까요?`, go, '바꾸기'); else go(); };

// ▣ js/agency/05-alerts.js — 만료 알림(2달 · 1달 전) · 알림 관리 · 처음 불러오기
  // ---------- 만료 알림 (2026-12-01 운영팀 「기업 프로모션 할인처럼 2달이랑 1달 전 알림」 → 「만료 알림이라고 이름을 바꾸고 promo.html 과 같은 형태로」) ----------
  //  머리줄 「알림 관리」(꺼져 있으면 「알림 관리 · 꺼짐」 · 2026-12-03 이름 · 창 모양을 모든 알림과 같게 css/menu.css .sy-al*) → 창: 알림 켜기 · 횟수(1 ~ 4번) · 횟수만큼 「만료 n달 전」 고르기 · 기본 담당 · 아래에 나갈 알림 목록 — 기업 프로모션 화면의 창과 같은 모양(css/promo.css .pm-al*)
  //  설정 = 공통 업무 설정 줄(commondb · 통화 구분 「공통업무설정」) rules 의 agyear {on, months:'2, 1', owner} — 첫 화면 공통 업무 「관리」의 「협업 여행사 점검」과 같은 값 (js/commonmgr.js · 이름 등 다른 칸은 그대로)
  //  알림 = 고른 해 명단의 여행사마다 협업 끝(그 해 12월 31일)의 n 달 전 · 받는 곳 = 여행사 담당자 → 기본 담당 → 공통 업무 (js/portal.js commonExtra · js/commonmgr.js cmAuto)
  //  목록의 상태: 예정(날이 안 됨) · 나감(날이 된 것 가운데 가장 늦은 것 — 첫 화면에 나오는 것) · 지남(뒤 알림이 나와 안 보임) · 배정 / 끝냄(commondb done.agyear[연도|여행사 id|m달])
  const AW=$('#alWin'), ASv=$('#alSave'), CMID='commondb', CMTYPE='공통업무설정', AL_MAX=11;
  let alItems=[], alOwn='', alBase='';
  const alHist = () => { const it=alItems.find(x=>x.id===CMID && !x.deleted); try{ return JSON.parse((it && it.history)||'{}')||{}; }catch(_){ return {}; } };
  const alRule = h => ((h.rules||[]).find(r=>r.id==='agyear')) || {};
  const alParse = s => [...new Set(String(s||'').split(/[^\d]+/).map(Number).filter(n=>n>0 && n<=AL_MAX))].sort((a,b)=>b-a);
  const alGetM = () => [...document.querySelectorAll('#alMos select')].map(s=>+s.value);
  function alPaintMos(M){ $('#alMos').innerHTML = M.map((n,i)=>`<label><span>${i+1}번째</span><select class="sy-sel" data-mo="${i}">${Array.from({length:AL_MAX},(_,k)=>AL_MAX-k).map(v=>`<option value="${v}"${v===n?' selected':''}>만료 ${v}달 전</option>`).join('')}</select></label>`).join(''); }
  $('#alCnt').addEventListener('change', ()=>{ const c=+$('#alCnt').value, M=alGetM().slice(0,c);
    while(M.length<c){ const lo=Math.min(...M, AL_MAX+1)-1, v=lo>=1 ? lo : [...Array(AL_MAX)].map((_,k)=>k+1).find(x=>!M.includes(x)); M.push(v||1); }   // 더한 칸 = 가장 가까운 것보다 한 달 가까이 · 없으면 비어 있는 가장 가까운 달
    alPaintMos(M); alErr(''); alDirty(); alList(); });
  $('#alMos').addEventListener('change', ()=>{ alErr(''); alDirty(); alList(); });
  const alSnap = () => JSON.stringify([$('#alOn').checked, alParse(alGetM().join(',')).join(','), SY.names(alOwn).join(',')]);
  const alDirty = () => ASv.classList.toggle('dirty', alSnap()!==alBase);
  const alErr = m => { const p=$('#alErr'); p.textContent=m||''; p.hidden=!m; };
  const alPaintOwn = () => { $('#alOwnBox').innerHTML=SY.whoBtn({sel:SY.names(alOwn), names:members, def:'없음', team:1, attrs:'data-alown="1"', cls:'sy-sel'}); };
  function alBtnText(){ const R=alRule(alHist()), b=$('#alertBtn'); SY.bell(b, {off:R.on===false, title:R.on===false ? '만료 알림 (꺼짐)' : `만료 알림 · ${opsAgMonths(R.months).join(' · ')}달 전`}); }   // 종 아이콘 「알림」 · 꺼지면 「알림 · 꺼짐」 (공통 단추 · 헌법 스물둘)
  function alList(){ const h=alHist(), M=alParse(alGetM().join(',')), done=(h.done||{}).agyear||{}, td=opsToday(), on=$('#alOn').checked, end=`${Y}-12-31`;
    const due=M.map(n=>({n, due:opsAddMonths(end, -n)})), live=due.filter(a=>a.due<=td).sort((a,b)=>b.due.localeCompare(a.due))[0];   // live = 첫 화면에 나오는 것 (날이 된 것 가운데 가장 늦은 것)
    const L=on ? AG.listOf(T.data(), Y).filter(r=>String(r.name||'').trim()).flatMap(r=>due.map(a=>({r, ...a}))).sort((a,b)=>a.due.localeCompare(b.due) || line1(a.r.name).localeCompare(line1(b.r.name),'ko')) : [];
    $('#alList').innerHTML = `<thead><tr><th>알림 날짜</th><th>여행사</th><th>알림</th><th>받는 곳</th></tr></thead><tbody>`
      + (L.length ? L.map(a=>{ const d=done[`${Y}|${a.r.id}|m${a.n}`], to=SY.names(a.r.owner).length ? SY.names(a.r.owner) : SY.names(alOwn);
          const who = d ? esc(d.to||'') : (to.length ? esc(to.join(', ')) : '공통 업무'), st = d ? (d.to ? '배정' : '끝냄') : a.due>td ? '예정' : live && live.n===a.n ? '나감' : '지남';
          return `<tr class="${d||st==='지남'?'done':st==='나감'?'now':''}"><td>${esc(SY.dateDisp(a.due))}</td><td>${esc(line1(a.r.name))}</td><td>만료 ${a.n}달 전</td><td>${who}<small>${st}</small></td></tr>`; }).join('')
        : `<tr><td colspan="4" class="empty">${on?'나갈 알림이 없습니다.':'알림이 꺼져 있습니다.'}</td></tr>`) + `</tbody>`; }
  const alClose = async force => { if(!force && !AW.hidden && ASv.classList.contains('dirty') && !(await SY.yes('저장하지 않은 수정이 있습니다. 닫을까요?', '닫기'))) return; AW.hidden=true; };   // 고친 채 닫으면 묻는다 (2026-12-27 QA)
  $('#alertBtn').onclick = async () => { const b=$('#alertBtn'); b.disabled=true; try{ alItems=(await SY.list()).items||[]; }catch(_){} b.disabled=false;
    const R=alRule(alHist()); $('#alOn').checked=R.on!==false; const M0=opsAgMonths(R.months).slice(0,4); $('#alCnt').value=String(M0.length||1); alPaintMos(M0.length ? M0 : [1]); alOwn=String(R.owner||'');
    $('#alTitle').textContent=`알림 관리 · 협업 여행사 만료 · ${Y}년`; alPaintOwn(); alErr(''); alBase=alSnap(); alDirty(); alList(); alBtnText(); SY.setWin(AW, {alerts:'agyear'}); SY.setShow(AW, 'set'); AW.hidden=false; AW.querySelector('.sy-alwin').focus(); };   // 사이드바 설정 창 (헌법 열둘)
  AW.querySelector('.win-x').onclick = () => alClose();   // Esc 는 공통(js/common/24-esc-top.js)이 × 를 누름
  $('#alOn').addEventListener('change', ()=>{ alDirty(); alList(); });
  document.addEventListener('sy-who', e=>{ if(e.detail.ds.alown==null || AW.hidden) return; alOwn=e.detail.list.join(', '); alPaintOwn(); alDirty(); alList(); });
  ASv.onclick = async () => { const on=$('#alOn').checked, raw=alGetM(), M=alParse(raw.join(','));
    if(M.length!==raw.length){ alErr('같은 달을 두 번 골랐습니다.'); return; }
    if(alSnap()===alBase){ alClose(true); return; }
    ASv.disabled=true;
    try{ alItems=(await SY.list()).items||[]; const it=alItems.find(x=>x.id===CMID && !x.deleted), h=alHist(), now=new Date().toISOString(), me=user.name||'';
      const months=M.join(', '), owner=SY.names(alOwn).join(', '), rules=(Array.isArray(h.rules)?h.rules:[]).map(r=>({...r})), i=rules.findIndex(r=>r.id==='agyear');
      const nr={...(i>=0 ? rules[i] : {id:'agyear', sys:1}), on, months, owner}; if(i>=0) rules[i]=nr; else rules.push(nr);
      const what=`협업 여행사 알림 ${on?'켜짐':'꺼짐'} · ${months}달 전 · 기본 담당 ${owner||'없음'} (협업 여행사 화면)`;
      const item={...(it||{}), id:CMID, callType:(it && it.callType)||CMTYPE, saved:(it && it.saved)||now, takenBy:(it && it.takenBy)||me, owner:'', summary:`공통 업무 알림 · ${what}`.slice(0,120),
        history:JSON.stringify({...h, rules, log:[...(h.log||[]), {at:now, by:me, what}].slice(-200)})};
      delete item.date; delete item.org;
      await SY.call({action:'put', item}); try{ SY.live.post({t:'put', item}); }catch(_){}
      const k=alItems.findIndex(x=>x.id===CMID); if(k>=0) alItems[k]=item; else alItems.push(item);
      alClose(true); alBtnText(); toast('저장했습니다.'); }
    catch(e){ alErr(e.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다: '+(e.code||e.message)); }
    finally{ ASv.disabled=false; } };
  if(!GUEST) SY.list().then(j=>{ alItems=j.items||[]; alBtnText(); }).catch(()=>{});   // 머리줄 단추 글자 (꺼져 있으면 「알림 관리 · 꺼짐」)
})();
