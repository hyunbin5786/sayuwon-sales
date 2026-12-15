// 홍보 기자 리스트 › 수정일 채우기 — 한 번 쓰고 지울 관리 기능 (2026-12-15 · 관리자만 · press.html 머리 「수정일 채우기」)
//  지울 때: 이 파일 · press.html 의 #updBtn 단추와 이 파일을 읽는 줄 · js/press.js 의 window.SY_PRESS_PAGE 줄 · css/press.css 「수정일 채우기」 묶음 · tools/smoke-list.json 의 「수정일 채우기」 줄
//  줄마다 수정일(upd)을 정하는 규칙 (이미 수정일이 있는 줄은 건드리지 않음 — 두 번 적용해도 같은 결과):
//   ① 메모에 updated(대소문자 · 「Updated: 2024.09」 · 「updated 2608」 · 「(updated 2024.3.5)」 …)와 날짜가 있으면 그 날짜 → 메모에서 그 부분만 지움(나머지 글 · 구분 「 · 」는 그대로)
//   ② 아니면 맞추기 자료(Claude 가 받은 파일에서 뽑은 JSON · 저장소 밖)에서 그 기자를 찾아 그 날짜 — 파일마다 이메일 → 휴대폰 → 매체+이름 순으로 맞추고 · 여러 파일이면 더 늦은 날짜
//   ③ 그래도 모르면 비워 둠(미정)
//  날짜 모양: 2024.09 · 2024.9.30 · 2024-03-05 · 24.3.5 · 250206(YYMMDD) · 2608(YYMM) · 20240305 — 달만 있으면 그 달 1일 · 오늘보다 뒤 · 2010년 앞은 읽지 않음
//  맞추기 자료 JSON = {v:1, files:[{name, date}], rows:[{e:[이메일], t:'휴대폰 숫자', m:'매체', n:'이름', d:'YYYY-MM-DD', f:파일 번호}]}
//  적용 = 화면의 저장(pressSave)으로 수정일 · 메모만 보냄(기사 구분 · 사유원 기사는 보내지 않아 그대로) · 500줄씩
(function(){
  const P = window.SY_PRESS_PAGE, btn = document.getElementById('updBtn'); if(!P || !btn) return;
  const $ = s => document.querySelector(s), esc = SY.esc;
  const show = () => { btn.hidden = !SY_TEAM.admin(); };
  show(); document.addEventListener('sy-teams', show);

  // ---------- 날짜 읽기 ----------
  const today = () => SY.ymd(new Date());
  function pdate(v){ const s=String(v==null?'':v).trim().replace(/\.$/,'').trim(); let y, mo, d=1, m;
    if((m=s.match(/^(\d{4}|\d{2})\s*[.\-/]\s*(\d{1,2})(?:\s*[.\-/]\s*(\d{1,2}))?$/))){ y=+m[1]; mo=+m[2]; d=m[3] ? +m[3] : 1; }
    else if(/^\d{8}$/.test(s)){ y=+s.slice(0,4); mo=+s.slice(4,6); d=+s.slice(6); }
    else if(/^\d{6}$/.test(s)){ y=+s.slice(0,2); mo=+s.slice(2,4); d=+s.slice(4); }
    else if(/^\d{4}$/.test(s) && !/^(19|20)\d\d$/.test(s)){ y=+s.slice(0,2); mo=+s.slice(2); }
    else return '';
    if(y<100) y+=2000; if(y<2010 || y>2030 || mo<1 || mo>12 || d<1 || d>31) return '';
    const r=`${y}-${String(mo).padStart(2,'0')}-${String(d).padStart(2,'0')}`, t=new Date(r+'T00:00');
    return !isNaN(t) && t.getDate()===d && r<=today() ? r : ''; }
  const D = '(\\d{4}\\s*[.\\-/]\\s*\\d{1,2}(?:\\s*[.\\-/]\\s*\\d{1,2})?\\.?|\\d{2}\\s*[.\\-/]\\s*\\d{1,2}(?:\\s*[.\\-/]\\s*\\d{1,2})?\\.?|\\d{8}|\\d{6}|\\d{4})(?!\\d)';
  const RES = [new RegExp('[(\\[]?\\s*updated?\\s*[:：=\\-]?\\s*'+D+'\\s*[)\\]]?', 'i'), new RegExp('[(\\[]?\\s*'+D+'\\s*updated?\\s*[)\\]]?', 'i')];
  // 메모의 updated → {d 날짜, memo 지운 뒤} · 날짜를 못 읽으면 {bad:1}
  function fromMemo(memo){ const s=String(memo||''); if(!/updated?/i.test(s)) return null;
    for(const re of RES){ const m=s.match(re); if(!m) continue; const d=pdate(m[1]); if(!d) continue;
      const rest=s.replace(m[0], ' ').split(/\s*·\s*/).map(x=>x.replace(/\(\s*\)|\[\s*\]/g,'').replace(/^[\s,;/|\-:]+|[\s,;/|\-]+$/g,'').trim()).filter(x=>x && !/^[^:]{1,20}:$/.test(x)).join(' · ');
      return {d, memo:rest}; }
    return {bad:1}; }

  // ---------- 맞추기 자료 ----------
  let ref=null;   // {name, files, byE, byT, byN}
  const nmK = (m, n) => SY.key(m) && SY.key(n) ? SY.key(m)+'/'+SY.key(n) : '';
  function loadRef(j, name){ if(!j || !Array.isArray(j.rows)) throw new Error('맞추기 자료가 아닙니다');
    const byE=new Map(), byT=new Map(), byN=new Map(), put=(M, k, x)=>{ if(!k) return; let a=M.get(k); if(!a){ a=[]; M.set(k, a); } a.push(x); };
    let n=0; j.rows.forEach(r=>{ const d=pdate(r && r.d); if(!d) return; n++; const x={d, f:+r.f||0};
      (Array.isArray(r.e)?r.e:[]).forEach(e=>put(byE, String(e).trim().toLowerCase(), x)); const t=SY.digits(r.t); if(t.length>=9) put(byT, t, x); put(byN, nmK(r.m, r.n), x); });
    return {name, files:Array.isArray(j.files)?j.files:[], n, byE, byT, byN}; }
  const EM=/[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}/g;
  function fromRef(r){ if(!ref) return ''; const hits=[[], [], []];
    (String(r.email||'').match(EM)||[]).forEach(e=>hits[0].push(...(ref.byE.get(e.toLowerCase())||[])));
    const t=SY.digits(r.phone); if(t.length>=9) hits[1].push(...(ref.byT.get(t)||[]));
    hits[2].push(...(ref.byN.get(nmK(r.media, r.name))||[]));
    const fs=new Set(hits.flat().map(x=>x.f)); let best='';
    fs.forEach(f=>{ const h=hits.find(L=>L.some(x=>x.f===f)).filter(x=>x.f===f); h.forEach(x=>{ if(x.d>best) best=x.d; }); });   // 파일마다 이메일 → 휴대폰 → 매체+이름 중 처음 맞는 것 · 파일끼리는 더 늦은 날짜
    return best; }

  // ---------- 미리 보기 ----------
  function plan(){ const out=[], c={all:0, have:0, memo:0, file:0, none:0, bad:0};
    P.rows().forEach(r=>{ c.all++; if(r.upd){ c.have++; return; }
      const m=fromMemo(r.memo); if(m && m.d){ c.memo++; out.push({r, upd:m.d, memo:m.memo, how:'memo'}); return; } if(m && m.bad) c.bad++;
      const d=fromRef(r); if(d){ c.file++; out.push({r, upd:d, how:'file'}); return; } c.none++; });
    return {out, c}; }
  let W=null, cur=null, busy=false;
  function paint(){ cur=plan(); const {out, c}=cur, by=new Map(); out.forEach(x=>{ const k=x.upd.slice(0,7); by.set(k, (by.get(k)||0)+1); });
    const ex=out.filter(x=>x.how==='memo').slice(0, 5);
    W.querySelector('.pu-ref').textContent = ref ? `${ref.name} · ${ref.n}줄` : '';
    W.querySelector('.pu-sum').innerHTML = [['전체', c.all], ['이미 수정일 있음', c.have], ['수정일 넣을 줄', out.length], ['· 메모의 updated', c.memo], ['· 맞추기 자료', c.file], ['메모가 바뀔 줄', c.memo], ['미정', c.none], ['메모에 updated 가 있지만 날짜를 못 읽음', c.bad]]
      .map(([k,v])=>`<div><span>${k}</span><b>${v}</b></div>`).join('');
    W.querySelector('.pu-days').innerHTML = by.size ? [...by.entries()].sort((a,b)=>b[0].localeCompare(a[0])).map(([k,v])=>`<span class="pr-bt">${esc(k)} · ${v}</span>`).join('') : '';
    W.querySelector('.pu-ex').innerHTML = ex.map(x=>`<tr><td>${esc(x.r.memo||'')}</td><td>${esc(x.memo)||'<span class="pu-empty">(빈 메모)</span>'}</td></tr>`).join('');
    W.querySelector('.pu-ext').hidden = !ex.length;
    const go=W.querySelector('#puGo'); go.disabled = busy || !out.length; go.textContent = out.length ? `적용 (${out.length}줄)` : '적용'; go.classList.toggle('dirty', !!out.length && !busy); }
  async function apply(){ const L=cur ? cur.out : []; if(!L.length || busy) return; busy=true; paint(); const st=W.querySelector('.pu-st'); let n=0;
    try{ const rows=L.map(x=>{ const o={}; ['id','list','cat','media','name','pos','phone','email','memo','ord'].forEach(k=>{ o[k]=x.r[k]==null?'':x.r[k]; }); o.upd=x.upd; if(x.how==='memo') o.memo=x.memo; return o; });   // 기사 구분 · 사유원 기사는 보내지 않음(서버가 그대로 둠)
      for(let i=0;i<rows.length;i+=500){ st.textContent=`적용하는 중… ${i}/${rows.length}`; await P.save(rows.slice(i, i+500), '수정일 채우기'); n+=Math.min(500, rows.length-i); }
      await P.reload(); st.textContent=`${n}줄에 수정일을 넣었습니다.`; }
    catch(e){ st.textContent=`멈췄습니다 (${n}줄 넣음): ${e.code||e.message}`; await P.reload(); }
    finally{ busy=false; paint(); } }
  function open(){ if(!W){ W=document.createElement('div'); W.className='pmodal pr-modal'; W.id='updModal';
      W.innerHTML=`<section class="panel pr-win pu-win" role="dialog" aria-modal="true" aria-labelledby="puTitle" tabindex="-1"><h2 id="puTitle">수정일 채우기</h2><button type="button" class="win-x" title="닫기" aria-label="닫기">×</button>`
        + `<div class="pu-bar"><label class="btn">맞추기 자료 고르기<input type="file" id="puFile" accept=".json,application/json" hidden></label><span class="pu-ref"></span></div><p class="err pu-err"></p>`
        + `<div class="pu-sum"></div><div class="pu-days"></div><div class="tw pu-ext" hidden><table class="pr-it pu-ex-t"><thead><tr><th>메모 (지금)</th><th>메모 (바뀐 뒤)</th></tr></thead><tbody class="pu-ex"></tbody></table></div>`
        + `<p class="pu-st"></p><div class="dm-btns win-top"><button type="button" class="btn primary" id="puGo">적용</button></div></section>`;
      const ask=$('#askModal'); document.body.insertBefore(W, ask || null);   // 확인 창이 이 창 위에 뜨게
      W.querySelector('.win-x').onclick=()=>{ if(!busy) W.hidden=true; };
      W.addEventListener('keydown', e=>{ if(e.key==='Escape' && $('#askModal').hidden && !busy) W.hidden=true; });
      W.querySelector('#puGo').onclick=()=>{ const n=cur ? cur.out.length : 0; if(n) SY.ask(`기자 <b>${n}명</b>의 수정일을 넣고, 그중 메모의 updated 부분을 지웁니다. 적용할까요?`, apply, '적용'); };
      W.querySelector('#puFile').onchange=async e=>{ const f=e.target.files[0]; e.target.value=''; if(!f) return; const er=W.querySelector('.pu-err'); er.textContent='';
        try{ ref=loadRef(JSON.parse(await f.text()), f.name); }catch(x){ ref=null; er.textContent='읽지 못했습니다: '+(x.message||x); } paint(); }; }
    W.querySelector('.pu-st').textContent=''; paint(); W.hidden=false; setTimeout(()=>W.querySelector('section').focus(), 0); }
  btn.onclick=open;
})();
