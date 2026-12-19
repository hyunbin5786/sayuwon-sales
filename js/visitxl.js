// ===== 전산 방문자내역 엑셀(HTML 표 모양의 .xls) 읽기 — 다음날 준비(prep.html · js/prep.js) · 예약 현황 공유(status.html · js/status.js) 공통 (2026-12-17 리팩토링으로 두 벌을 하나로) =====
// 표를 찾고 · 두 줄 머리(어른 · 학생처럼 합친 칸 → 「윗칸·아랫칸」)로 열 이름을 만들고 · 예약 줄을 고르고 · 제목의 날짜를 읽는 것까지만 이 파일에 둔다
//  화면마다 찾는 열 · 줄에서 꺼내는 것(인원 · 금액 · 비고 …) · 결과를 쓰는 법은 그 화면에 그대로 (VisitXL.read 의 ix · each 로 꺼냄)
//  - VisitXL.lines(td) — 한 칸에 <br> 로 나뉜 여러 줄(상품마다) → 글자 배열
//  - VisitXL.read(text) → {doc, cols, ix(정규식) → 열 번호, date: 제목 · 표 위 글의 「2026년 3월 5일」 → 'YYYY-MM-DD' (없으면 ''), each(이름 열, (tds, 성명, 줄 번호) => …)}
//    each 는 칸 수가 모자란 줄 · 성명이 빈 줄을 건너뜀 · 줄 번호는 머리줄 다음부터 센 것(건너뛴 줄도 셈 — 다음날 준비의 줄 id 'x'+번호)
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
    const each = (nameCol, fn) => trs.slice(hi+1).forEach((tr,i)=>{ const tds=[...tr.children]; if(tds.length<cols.length-2 || !tds[nameCol]) return; const name=tds[nameCol].textContent.trim(); if(!name) return; fn(tds, name, i); });
    return {doc, cols, ix, date, each};
  }
  // ---------- 0명이 될 예약 묻기 (2026-12-17 운영팀 「고치지 말고 물어보는 걸로 · 사용자가 판단」) ----------
  //  인원이 있는데 품목관리 구분이 관람 · 관람+식사 · 관람+프로그램 · 프로그램(입장 포함)인 상품이 없어 0명으로 셀 예약(예: 법진스님 스페셜 차회)을 줄마다 묻는 창
  //  ask(list) · list = [{name, prod, n, on}] (on = 지난 답 true · false · 없으면 아직) → Promise: 줄마다 true · false · null(안 고름) 배열 · × · Esc 면 null
  //  답을 어디에 두는지는 화면이 정함(다음날 준비 = 그날 state.ask · 예약 현황 공유 = 그 날짜 day.ask) · 모양 = 창 .pmodal .panel(css/prep.css) + 세그먼트 .sy-seg(css/menu.css)
  function ask(list){
    return new Promise(done=>{
      const esc=SY.esc, ans=list.map(x=>x.on===true ? true : x.on===false ? false : null);
      const w=document.createElement('div'); w.className='pmodal vx-ask'+(list.length>1?' vx-many':'');   // 줄이 둘 이상 = 「확인」 왼쪽에 「모두 넣기 · 모두 빼기」 (2026-12-19 운영팀)
      w.innerHTML=`<section class="panel" role="dialog" aria-modal="true" aria-labelledby="vxAskT" tabindex="-1"><h2 class="sy-ttl" id="vxAskT"><span>이 예약, 인원에 넣을까요?</span><button type="button" class="sy-help" aria-label="인원에 넣기 설명">?</button></h2><button type="button" class="win-x" title="닫기" aria-label="닫기">×</button>`
        + `<ul class="vx-list">${list.map((x,i)=>`<li><div class="vx-who"><b>${esc(x.name)}</b><em>${+x.n||0}명</em><small>${esc(x.prod)}</small></div><div class="sy-seg" role="group" aria-label="${esc(x.name)} 인원에 넣기"><button type="button" data-i="${i}" data-v="1" aria-pressed="${ans[i]===true}">넣기</button><button type="button" data-i="${i}" data-v="0" aria-pressed="${ans[i]===false}">빼기</button></div></li>`).join('')}</ul>`
        + `<div class="dm-btns win-top">${list.length>1 ? '<button type="button" class="btn" data-all="1">모두 넣기</button><button type="button" class="btn" data-all="0">모두 빼기</button>' : ''}<button type="button" class="btn primary vx-ok">확인</button></div></section>`;
      document.body.appendChild(w);
      const box=w.querySelector('.panel');
      SY.help(w.querySelector('.sy-help'), ()=>'<p>품목관리에서 구분이 관람 · 관람+식사 · 관람+프로그램 · 프로그램(입장 포함)인 상품이 없어 <b>0명</b>으로 셀 예약입니다.</p><ul><li>넣기 = 예약 인원을 그대로 셈</li><li>고른 것은 이 날짜의 이 엑셀에만 (품목관리는 그대로)</li><li>늘 세려면 품목관리에서 그 상품의 구분을 「프로그램(입장 포함)」으로</li></ul>');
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
  return {lines, read, ask};
})();
