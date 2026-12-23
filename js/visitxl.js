// ===== 전산 방문자내역 엑셀(HTML 표 모양의 .xls) 읽기 — 다음날 준비(prep.html · js/prep.js) · 예약 현황 공유(status.html · js/status.js) 공통 (2026-12-17 리팩토링으로 두 벌을 하나로) =====
// 표를 찾고 · 두 줄 머리(어른 · 학생처럼 합친 칸 → 「윗칸·아랫칸」)로 열 이름을 만들고 · 예약 줄을 고르고 · 제목의 날짜를 읽는 것까지만 이 파일에 둔다
//  화면마다 찾는 열 · 줄에서 꺼내는 것(인원 · 금액 · 비고 …) · 결과를 쓰는 법은 그 화면에 그대로 (VisitXL.read 의 ix · each 로 꺼냄)
//  - VisitXL.lines(td) — 한 칸에 <br> 로 나뉜 여러 줄(상품마다) → 글자 배열
//  - VisitXL.read(text) → {doc, cols, ix(정규식) → 열 번호, date: 제목 · 표 위 글의 「2026년 3월 5일」 → 'YYYY-MM-DD' (없으면 ''), each(이름 열, (tds, 성명, 줄 번호) => …)}
//    each 는 칸 수가 모자란 줄 · 성명도 연락처도 빈 줄을 건너뜀(성명만 비면 「(성명 없음) 연락처 뒤 네 자리」 · 2026-12-24) · 줄 번호는 머리줄 다음부터 센 것(건너뛴 줄도 셈 — 다음날 준비의 줄 id 'x'+번호)
//  협업 여행사 집계(js/agency.js 의 readSheet)는 엑셀 읽기 도구(XLSX)로 어떤 표든 읽고 칸을 사람이 고르는 방식이라 따로 둔다
window.VisitXL = (function(){
  const lines = td => td ? td.innerHTML.split(/<br\s*\/?>/i).map(h=>{ const d=document.createElement('div'); d.innerHTML=h; return d.textContent.replace(/\s+/g,' ').trim(); }).filter((s,i,a)=>s!=='' || i<a.length-1) : [];
  function read(text){
    const doc=new DOMParser().parseFromString(text, 'text/html'), trs=[...doc.querySelectorAll('tr')];
    const hi=trs.findIndex(tr=>/성명/.test(tr.textContent) && /연락처/.test(tr.textContent)); if(hi<0) throw new Error('방문자내역 표(성명 · 연락처 열)를 찾지 못했습니다.');
    const cols=[], sub=[...(trs[hi+1]||{children:[]}).children].map(td=>td.textContent.trim()); let si=0;
    [...trs[hi].children].forEach(td=>{ const n=+td.getAttribute('colspan')||1, h=td.textContent.replace(/\s/g,''); if(n>1) for(let i=0;i<n;i++) cols.push(h+'·'+(sub[si++]||i)); else cols.push(h); });
    const ix = re => cols.findIndex(c=>re.test(c));
    const title=(doc.querySelector('title')||{}).textContent||'', head=trs.slice(0,hi).map(t=>t.textContent).join(' ');
    const dm=(title+' '+head).match(/(\d{4})년\s*(\d{1,2})월\s*(\d{1,2})일/);
    const date = dm ? `${dm[1]}-${dm[2].padStart(2,'0')}-${dm[3].padStart(2,'0')}` : '';
    //  성명이 빈 예약 (2026-12-24 · 전산에 성명 없이 연락처만 있는 예약이 줄째 빠져 오전입장이 2명 모자랐음): 연락처가 있으면 「(성명 없음) 뒤 네 자리」 로 셈 · 성명도 연락처도 없는 줄만 건너뜀
    const pc=ix(/^연락처/), noName = tds => { const d=String(pc>=0 && tds[pc] ? tds[pc].textContent : '').replace(/\D/g,''); return d.length>=4 ? `(성명 없음) ${d.slice(-4)}` : ''; };
    const each = (nameCol, fn) => trs.slice(hi+1).forEach((tr,i)=>{ const tds=[...tr.children]; if(tds.length<cols.length-2 || !tds[nameCol]) return; const name=tds[nameCol].textContent.trim() || noName(tds); if(!name) return; fn(tds, name, i); });
    return {doc, cols, ix, date, each};
  }
  // ---------- 올데이 패키지 묻기 (2026-12-19 운영팀 「윈터 올데이 패키지 고객은 특이사항에 적혀 있음 · 늘 인식하지 말고 넣을지 팝업으로 물어보는 형태」) ----------
  //  엑셀 비고(특이사항) 칸에 「올데이」 가 적힌 예약 = 묻는 줄 · 「넣기」 = 이 엑셀에서만 그 예약을 올데이 패키지 고객으로 셈 (세던 상품 줄에서는 빠지고 올데이 패키지 줄로 · 인원은 세던 인원 그대로)
  //  잡을 낱말은 여기 한 곳(AD_RE) — 「올데이」 만(띄어쓰기 · 「올데이PKG」 포함). 영어 all day 는 다른 안내 글에 섞여 잘못 잡기 쉬워 뺌
  //  묻지 않는 줄: 품목 목록을 못 읽음 · 세는 상품(관람 · 관람+식사 …)이 없음(0명 · 취소 · 중복 — 0명 묻기 규칙 그대로) · 세는 상품이 이미 올데이 패키지
  //  올데이 패키지 상품 = 품목관리에서 이름에 「올데이」 가 든 세는 품목(평일 · 주말/공휴일이 같은 것 먼저) · 없으면 「(관람, 올데이 패키지)」(관람+식사처럼 셈 · AD_NAME)
  //  화면마다 답을 두는 곳: 다음날 준비 = state.ask[줄 id+'ad'] · 예약 현황 공유 = day.ask[열쇠] (0명 묻기와 같은 곳 · 같은 창 VisitXL.ask)
  const AD_RE=/올\s*데이/, AD_NAME='올데이 패키지', nsp=s=>String(s||'').replace(/\s/g,'');
  const preOf = p => (String(p||'').trim().match(/^(평일|주말\/공휴일|주말|공휴일)/)||[])[1]||'';
  const adVirtual = p => new RegExp('^(평일|주말/공휴일|주말|공휴일)?\\(관람,'+nsp(AD_NAME)+'\\)$').test(nsp(p));   // 품목관리에 올데이 패키지가 없을 때 쓰는 이름
  const adCounted = p => AD_RE.test(p) && (adVirtual(p) || SY_KIND.counts(p));
  const adNote = note => { const s=String(note||''); if(!AD_RE.test(s)) return ''; const seg=(s.split(/\*+|\s\/\s|\n/).map(t=>t.trim()).find(t=>AD_RE.test(t))||'').replace(/\s+/g,' ');
    return seg.length>32 ? seg.slice(0,31)+'…' : seg; };   // 묻는 창에 보일 특이사항 조각
  function adTarget(items){
    const pre=(items||[]).map(i=>preOf(i.p)).find(Boolean)||'', L=SY_KIND.list().filter(x=>AD_RE.test(x.n) && SY_KIND.counts(x.n));
    const hit=L.find(x=>preOf(x.n)===pre) || L.find(x=>!preOf(x.n)) || L[0];
    return hit ? hit.n : `${pre}(관람, ${AD_NAME})`; }
  //  allday(줄) → 묻는 줄이면 {snip, from, to, items, n} · 아니면 null
  //   from = 빠질 상품(세던 것) · to = 올데이 패키지 한 줄 · items = 「넣기」 뒤 그 예약의 상품(세지 않던 상품은 그대로) · n = 인원
  function allday(x){
    if(!x || !SY_KIND.ready()) return null; const snip=adNote(x.note); if(!snip) return null;
    const I=(x.items||[]).filter(i=>i && i.p), from=I.filter(i=>+i.n>0 && SY_KIND.counts(i.p)); if(!from.length || I.some(i=>+i.n>0 && adCounted(i.p))) return null;
    const n=from.reduce((a,i)=>a+(+i.n||0),0), to=[{p:adTarget(I), n}];
    return {snip, from:from.map(i=>({p:i.p, n:+i.n||0})), to, items:[...I.filter(i=>!from.includes(i)).map(i=>({p:i.p, n:+i.n||0})), ...to], n}; }
  const adLine = a => `특이사항: ${a.snip} → ${AD_NAME}로`;   // 묻는 창의 작은 글
  // ---------- 0명이 될 예약 묻기 (2026-12-17 운영팀 「고치지 말고 물어보는 걸로 · 사용자가 판단」) ----------
  //  인원이 있는데 품목관리 구분이 관람 · 관람+식사 · 관람+프로그램 · 프로그램(입장 포함)인 상품이 없어 0명으로 셀 예약(예: 법진스님 스페셜 차회)을 줄마다 묻는 창
  //  ask(list) · list = [{name, prod, n, on, ad}] (on = 지난 답 true · false · 없으면 아직 · ad = 올데이 패키지 묻는 줄 — 줄이 모두 ad 면 창 제목이 「올데이 패키지로 넣을까요?」) → Promise: 줄마다 true · false · null(안 고름) 배열 · × · Esc 면 null
  //  답을 어디에 두는지는 화면이 정함(다음날 준비 = 그날 state.ask · 예약 현황 공유 = 그 날짜 day.ask) · 모양 = 창 .pmodal .panel(css/prep.css) + 세그먼트 .sy-seg(css/menu.css)
  function ask(list){
    return new Promise(done=>{
      const esc=SY.esc, ans=list.map(x=>x.on===true ? true : x.on===false ? false : null);
      const w=document.createElement('div'); w.className='pmodal vx-ask vx-many';   // 「확인」 왼쪽에 늘 「모두 넣기 · 모두 빼기」 (2026-12-19 운영팀 · 같은 날 「묻는 줄이 하나여도」)
      w.innerHTML=`<section class="panel" role="dialog" aria-modal="true" aria-labelledby="vxAskT" tabindex="-1"><h2 class="sy-ttl" id="vxAskT"><span>${list.every(x=>x.ad) ? '올데이 패키지로 넣을까요?' : '이 예약, 인원에 넣을까요?'}</span><button type="button" class="sy-help" aria-label="인원에 넣기 설명">?</button></h2><button type="button" class="win-x" title="닫기" aria-label="닫기">×</button>`
        + `<ul class="vx-list">${list.map((x,i)=>`<li><div class="vx-who"><b>${esc(x.name)}</b><em>${+x.n||0}명</em><small>${esc(x.prod)}</small></div><div class="sy-seg" role="group" aria-label="${esc(x.name)} 인원에 넣기"><button type="button" data-i="${i}" data-v="1" aria-pressed="${ans[i]===true}">넣기</button><button type="button" data-i="${i}" data-v="0" aria-pressed="${ans[i]===false}">빼기</button></div></li>`).join('')}</ul>`
        + `<div class="dm-btns win-top"><button type="button" class="btn" data-all="1">모두 넣기</button><button type="button" class="btn" data-all="0">모두 빼기</button><button type="button" class="btn primary vx-ok">확인</button></div></section>`;
      document.body.appendChild(w);
      const box=w.querySelector('.panel');
      SY.help(w.querySelector('.sy-help'), ()=>(list.some(x=>!x.ad) ? '<p>품목관리에서 구분이 관람 · 관람+식사 · 관람+프로그램 · 프로그램(입장 포함)인 상품이 없어 <b>0명</b>으로 셀 예약입니다.</p><ul><li>넣기 = 예약 인원을 그대로 셈</li><li>늘 세려면 품목관리에서 그 상품의 구분을 「프로그램(입장 포함)」으로</li></ul>' : '')
        + (list.some(x=>x.ad) ? `<p>특이사항에 「올데이」 가 적힌 예약입니다.</p><ul><li>넣기 = ${AD_NAME} 고객으로 셈 (원래 상품 줄에서는 빠짐)</li><li>빼기 = 상품 그대로 셈</li></ul>` : '')
        + '<p>고른 것은 이 날짜의 이 엑셀에만 (품목관리는 그대로)</p>');
      const end = v => { document.removeEventListener('keydown', key, true); w.remove(); done(v); };
      const key = e => { if(e.key==='Escape'){ e.stopPropagation(); end(null); } };
      document.addEventListener('keydown', key, true);
      w.addEventListener('click', e=>{ const all=e.target.closest('[data-all]');
        if(all){ const v=all.dataset.all; w.querySelectorAll(`.vx-list [data-v]`).forEach(x=>{ x.setAttribute('aria-pressed', String(x.dataset.v===v)); ans[+x.dataset.i]=v==='1'; }); return; }
        const b=e.target.closest('[data-v]');
        if(b){ const i=+b.dataset.i; ans[i]=b.dataset.v==='1'; b.parentNode.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed', String(x===b))); return; }
        if(e.target.closest('.win-x')) end(null);
        else if(e.target.closest('.vx-ok')) end(ans); });
      setTimeout(()=>box.focus(), 0);
    });
  }
  return {lines, read, ask, allday, adLine, adVirtual, AD_NAME};
})();
