// ▣ js/group/19-apply-view.js — 고객 신청서 보기: 고객이 apply.html 로 보낸 단체예약 신청서를 그 예약에서 그대로 (2026-12-18 · 2026-12-19 부터 문서 허브 ① 창 안에 · 21-doc-hub.js)
// ===== 고객 신청서 (2026-12-18 운영팀 「단체예약에는 처음 고객님이 입력한 단체예약 신청서도 볼 수 있게 · 텍스트 복사 버튼 옆에」) =====
//  고객이 신청하면 서버(grpApplyAdd)가 두 줄을 만듦: 신청서(callType 「단체신청」 · history {kind:'groupApply', d, items, gid}) + 단체 예약(예약상담 · id = gid)
//  → 지금 연 예약의 id 가 어느 신청서의 gid 이면 그 신청서를 보기만 (예전 「텍스트 복사」 옆 「고객 신청서」 단추는 2026-12-19 문서 허브 「단체예약 신청서」로 옮김 · 여러 번 내면 마지막 것)
//  renderHist(08-history-save.js) 가 예약을 열 때 · 새 통화 때마다 gaPaint 를 부름 — 이 파일보다 먼저 불릴 수 있어 함수 안에서만 이름을 찾음
function gaFind(id){
  if(!id || typeof cache==='undefined') return null;
  let out=null;
  for(const r of (cache||[])){
    if(!r || r.deleted || r.callType!=='단체신청') continue;
    let h=null; try{ h=JSON.parse(r.history||'{}'); }catch(_){}
    if(h && h.kind==='groupApply' && h.gid===id && (!out || String(r.saved||'')>String(out.r.saved||''))) out={r, h};
  }
  return out;
}
function gaPaint(){ if(typeof gdPaint==='function') gdPaint(); }   // 문서 허브 상태 (21-doc-hub.js)
//  신청서 보기 HTML (문서 허브 「단체예약 신청서」 창 · 21-doc-hub.js gdOpen)
function gaHTML(f){
  const {r, h}=f, d=h.d||{}, items=h.items||[], e=SY.esc;
  const won = n => +n ? Number(n).toLocaleString('ko-KR')+'원' : '';
  const when = s => { const x=new Date(s); return isNaN(x) ? '' : `${SY.dateDisp(SY.ymd(x))} ${String(x.getHours()).padStart(2,'0')}:${String(x.getMinutes()).padStart(2,'0')}`; };
  //  미정 + 고객이 먼저 적은 값 = 「14:00 · 미정」 (2026-12-19 · 서버 api 77 부터 값도 함께 옴 · 예전 신청서는 「미정」 만)
  const tb = (on, v) => on ? (v ? `${v} · 미정` : '미정') : v;
  const ppl0 = +r.people ? `${r.people}명${+d.stu ? ` (성인 ${(+r.people||0)-(+d.stu||0)} · 학생 ${d.stu})` : ''}` : '';
  const ppl = tb(d.peopleTbd, ppl0);
  const kv = (k, v) => v ? `<dt>${k}</dt><dd>${e(v)}</dd>` : '';
  const tot = items.reduce((s,it)=>s+(+it.amt||0), 0);
  //  묶음마다 작은 제목 + 두 열(이름 흐리게 · 값 진하게) · 넓은 화면은 묶음 둘씩 나란히 (2026-12-21 운영팀 「가독성이 떨어지니 더 잘 볼 수 있도록」)
  const sec = (t, body, cls) => body ? `<section class="ga-sec${cls ? ' '+cls : ''}"><h3 class="ga-h3">${t}</h3><dl class="ga-dl">${body}</dl></section>` : '';
  const sp = Object.entries(d.sp||{}).map(([k,n])=>`${(typeof SPECIAL!=='undefined' && (SPECIAL.find(s=>s.k===k)||{}).short)||k} ${n}명${(d.spStu||{})[k] ? ` (성인 ${n-d.spStu[k]} · 학생 ${d.spStu[k]})` : ''}`).join(' · ');
  const amt = it => `${e(won(it.amt))}${it.dc ? `<small class="ga-dc">${e(it.dc)}</small>` : ''}`;
  return `<div class="ga-grid">`
    + sec('신청 정보', `${kv('신청 일시', when(r.saved))}${kv('단체명', r.org)}${kv('담당자', r.contact)}${kv('연락처', r.phone)}${kv('이메일', r.email)}`)
    + sec('방문', `${kv('방문일', tb(d.dateTbd, r.date ? SY.dateDisp(r.date) : ''))}${kv('입장 시각', tb(d.tinTbd, r.tin))}${kv('차량', (d.vtype==='혼합' && d.vn && !/\(/.test(r.vehicle||'') ? `혼합 ${d.vn}대` : d.vGuess ? `${d.vGuess} · 미정` : r.vehicle) + (d.vOpt ? ` · 고객이 고른 것: ${d.vOpt}` : ''))}`)
    + sec('인원 · 할인', `${kv('관람 인원', ppl+(d.pchg ? ' · 인원이 바뀔 수 있음' : ''))}${kv('할인 대상', sp)}${kv('제휴 기업', d.promo ? `${d.promo.name}${d.promo.unchk ? ' · 코드 미확인' : d.promo.nocode || !d.promo.code ? '' : ' · 코드 '+d.promo.code+' (확인됨)'} · ${d.promo.n}명${d.promo.s ? ` (성인 ${d.promo.n-d.promo.s} · 학생 ${d.promo.s})` : ''}` : '')}`)
    + sec('결제', `${kv('결제 방법', (d.pGuess ? `${d.pGuess} · 미정` : r.pay) + (d.pOpt ? ` · 고객이 고른 것: ${d.pOpt}` : ''))}${kv('현장 재결제', d.onsite ? '있음' : '')}${kv('세금계산서 발행일', d.taxDate ? SY.dateDisp(d.taxDate) : '')}${kv('답변일', d.tbdDate ? SY.dateDisp(d.tbdDate) : '')}`)
    + `</div><section class="ga-sec ga-wide"><h3 class="ga-h3">원하는 품목</h3>`
    + (items.length ? `<div class="ga-tw"><table class="ga-items"><thead><tr><th>품목</th><th class="num">인원 · 수량</th><th class="num">학생</th><th class="num">가격</th><th>희망 시각</th><th class="num">예상 금액</th></tr></thead><tbody>`
      + items.map(it=>`<tr><td class="ga-nm">${e((it.name||it.src)+(it.menu ? ' · '+it.menu : ''))}${it.src && it.src!==(it.name||it.src) ? `<small class="ga-src">${e(it.src)}</small>` : ''}</td><td class="num">${e(it.qty||'')}</td><td class="num">${e(it.stu||'')}</td>`
        + `<td class="num">${e(won(it.price))}${+it.sprice ? `<small class="ga-dc">학생 ${e(won(it.sprice))}</small>` : ''}</td><td>${e(it.time || (it.ttbd ? '미정' : ''))}</td><td class="num">${amt(it)}</td></tr>`).join('')
      + `</tbody>${tot ? `<tfoot><tr><th colspan="5">${items.some(it=>it.dc) ? '예상 금액 (할인 포함)' : '예상 금액 (품목 관리 가격)'}</th><td class="num"><b>${e(won(tot))}</b></td></tr></tfoot>` : ''}</table></div>`
      : '<p class="ga-none">고른 품목이 없습니다</p>')
    + `</section><section class="ga-sec ga-wide"><h3 class="ga-h3">기타 문의</h3>` + (r.memo ? `<p class="ga-memo">${e(r.memo)}</p>` : '<p class="ga-none">없음</p>') + `</section>`;
}
// ===== 고객이 고쳐 낸 신청서가 예약 내역에 들어갔는가 (2026-12-21 운영팀 「예약 신청서 변경 내용 검토하기 과업은 예약내용대로 수정을 했으면 자동으로 과업이 체크」) =====
//  since 이후 고쳐 낸 신청서들의 바뀐 줄(서버 gdApplyEdit 이 신청서 줄 history.edit 에 남긴 것 「방문일: 앞 → 뒤」 · 「품목 더함: 이름 (…)」) 하나하나를 마지막 신청서 값과 지금 예약(rec)으로 견줌
//  모두 같으면 true → 09-tasks.js 가 과업 gedit 을 저절로 끝냄 · 견줄 수 없는 줄(장소 대관 · 모르는 칸)이 있으면 false (직원이 직접 체크) · 기타 문의는 예약 칸이 아니라 견주지 않음
function gaEditDone(r, id, since){
  if(!r || !id || typeof cache==='undefined') return false;
  const rows=[]; for(const x of (cache||[])){ if(!x || x.deleted || x.callType!=='단체신청') continue; let h=null; try{ h=JSON.parse(x.history||'{}'); }catch(_){} if(h && h.kind==='groupApply' && h.gid===id) rows.push({r:x, h}); }
  if(!rows.length) return false;
  rows.sort((a,b)=>String(a.r.saved||'').localeCompare(String(b.r.saved||'')));
  const last=rows[rows.length-1], lines=[...new Set(rows.filter(x=>Array.isArray(x.h.edit) && String(x.r.saved||'')>=String(since||'')).flatMap(x=>x.h.edit))];
  if(!lines.length) return false;
  const d=last.h.d||{}, items=last.h.items||[], ns=v=>String(v||'').replace(/\s/g,''), dg=v=>String(v||'').replace(/\D/g,''), one=v=>String(v||'').replace(/\s*\n\s*/g,' ').trim();
  const tb=tbdSet(r), cs=contactsOf(r), sp3=v=>String(v||'').split(/\s*\/\s*/).map(s=>s.trim()).filter(Boolean);
  const cl = k => cs.length ? cs.map(c=>c[k]) : sp3(r[k==='name' ? 'contact' : k]);
  const sMax = k => Math.max(0, ...Object.values(ispMap(r)).map(v=>v.sp[k]||0));
  const F = {   // 칸마다 「예약이 마지막 신청서와 같은가」
    '단체명': () => ns(r.org)===ns(d.org), '담당자': () => cl('name').some(v=>ns(v)===ns(d.name)), '연락처': () => cl('phone').some(v=>dg(v)===dg(d.phone)), '이메일': () => cl('email').some(v=>ns(v).toLowerCase()===ns(d.email).toLowerCase()),
    '방문일': () => d.dateTbd ? tb.has('date') && (!d.date || r.date===d.date) : r.date===d.date && !tb.has('date'),
    '입장 시각': () => d.tinTbd ? tb.has('tin') && (!d.tin || fmtTime(r.tin)===d.tin) : fmtTime(r.tin)===d.tin && !tb.has('tin'),
    '관람 인원': () => (d.peopleTbd ? tb.has('people') && (!+d.people || numOf(r.people)===+d.people) : numOf(r.people)===+d.people && !tb.has('people')) && (!+d.people || pplStu(r)===(+d.stu||0)),   // 학생 수도 (2026-12-23 · 관람 인원 학생 pstu)
    '차량': () => d.vtype==='미정' ? (r.vehicle==='미정' || tb.has('vehicle')) : ns(r.vehicle)===ns(last.r.vehicle) || (d.vtype==='혼합' && /^혼합/.test(r.vehicle||'') && (numOf(String(r.vehicle).replace(/[^\d+]/g,' ').split('+').reduce((s,v)=>s+(+v||0),0))||0)===(+d.vn||0)),
    '결제': () => d.pay==='미정' ? (r.pay==='미정' || tb.has('pay')) : d.pay==='기타' ? /^기타/.test(r.pay||'') : r.pay===d.pay,
    '현장 재결제': () => !!r.onsite===!!d.onsite, '세금계산서 발행일': () => String(r.taxDate||'')===String(d.taxDate||''), '미정 항목 답변일': () => String(r.tbdDate||'')===String(d.tbdDate||''),
    '특별 할인': () => [...new Set([...Object.keys(d.sp||{}), ...SP_KEYS.filter(k=>sMax(k))])].every(k=>sMax(k)===(+(d.sp||{})[k]||0)) && Object.keys(d.spStu||{}).every(k=>Math.max(0, ...Object.values(ispMap(r)).map(v=>(v.ss||{})[k]||0))===+d.spStu[k]),
    '제휴 기업 할인': () => { const pm=Object.values(ispMap(r)).flatMap(v=>Object.entries(v.sp)).filter(([a])=>PM_RE.test(a)); return d.promo ? Math.max(0, ...pm.filter(([a])=>a.split('.')[1]===String(d.promo.id)).map(([,n])=>n))===+d.promo.n : !pm.length; },
    '기타 문의': () => true };
  //  품목: 마지막 신청서의 그 품목 수량 · 학생 · 시작 시각이 예약의 그 줄과 같은가 (없어진 품목은 예약에서도 0)
  const ikey = x => one(x.name || x.src) + (x.menu ? ' · ' + one(x.menu) : '');
  const SDK = {'런치1부':'sadam1','런치2부':'sadam2','디너':'sadamD'}, noDay = s => normSrc(String(s||'').replace(/^(평일|주말\/공휴일)/,''));
  const got = x => {   // 예약에 든 {q, s, t} · 견줄 수 없으면 null
    if(x.kind==='mb') return (x.menu && ns(r.mabangMenu)!==ns(x.menu)) ? {q:-1} : {q:numOf(r.mabangL), s:0, t:String(r.mabangTime||'').split('~')[0]};
    if(x.kind==='pt' && x.pk==='rent') return null;
    if(x.kind==='pe' || x.kind==='pt'){ if(!x.pk) return null; return {q:numOf(r[x.pk]), s:0, t:String(r['tm_'+x.pk]||'').split('~')[0]}; }
    if(x.kind==='gd'){ if(/^음료쿠폰\(가가빈빈\)$/.test(x.src)) return {q:numOf(r.gaga), s:0}; const g=goodsParse(r.goods).find(y=>normSrc(y.src)===normSrc(x.src)); return {q:g ? +g.qty||0 : 0, s:0}; }
    const sd=(String(x.src).match(/\(관람, 사담 (런치1부|런치2부|디너)\)$/)||[])[1]; if(sd){ const k=SDK[sd]; return {q:numOf(r[k]), s:istuMap(r)[k]||0}; }
    const v=viewsParse(r.views).filter(y=>noDay(y.src)===noDay(x.src)); return {q:v.reduce((s,y)=>s+(+y.qty||0),0), s:v.reduce((s,y)=>s+(istuMap(r)[dkey('v:'+y.src)]||0),0)}; };
  const itemOk = K => { const L=items.filter(x=>ikey(x)===K);
    if(!L.length){ const old=rows.flatMap(x=>x.h.items||[]).find(x=>ikey(x)===K); if(!old) return false; const g=got(old); return !!g && g.q===0; }   // 빠진 품목
    const g=got(L[0]); if(!g || g.q<0) return false;
    const q=L.reduce((s,x)=>s+(+x.qty||0),0), st=L.reduce((s,x)=>s+(+x.stu||0),0), t=L[0].time;
    return (q ? g.q===q : true) && g.s===st && (!t || g.t==null || fmtTime(g.t)===t); };
  return lines.every(l=>{
    const m=String(l).match(/^품목 (?:빠짐|더함): (.+)$/);
    if(m){ const K=[...new Set(rows.flatMap(x=>(x.h.items||[]).map(ikey)))].filter(k=>m[1].startsWith(k+' (')).sort((a,b)=>b.length-a.length)[0]; return !!K && itemOk(K); }   // 「이름 (수량 (학생 …))」 — 이름은 신청서 품목 이름에서 찾음
    const i=String(l).indexOf(': '); if(i<0) return false; const lab=String(l).slice(0,i);
    if(F[lab]) return F[lab]();
    return items.some(x=>ikey(x)===lab) || rows.some(x=>(x.h.items||[]).some(y=>ikey(y)===lab)) ? itemOk(lab) : false; });
}
