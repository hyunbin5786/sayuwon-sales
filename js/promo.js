// ===== 운영보조 › 기업 프로모션 할인 (promo.html · 2026-11-24) =====
// 표 = 구분(신규 · 연장 · 유지) · 업체명(오름차순) · 대상 인원 · 할인 코드 · 증빙 확인 · 허용 인원 · 기간 · 사유원 할인(관람 · 식사 등) · 몽몽차방 · 몽몽마방 · 가가빈빈 · 업체 할인 · 기타 · [만료]
//  화면의 표는 다섯 열로 묶어 보임 (2026-11-30 · 아래 「표 그리기」 · css/promo.css) — 줄을 누르면 펼쳐서 칸을 눌러 바로 고치기 · ＋ 추가 · 삭제 (js/stable.js) — 공유 기록 한 줄 id promodb · 통화 구분 「기업프로모션」 {rows, acks:{줄id:{m2, m1}}, log}
//  만료: 기간 글자에서 끝나는 날을 읽어(opslib.js opsPeriod) 남은 날 · 만료 2달 전 · 1달 전이 되면 첫 화면 공통 업무에 알림(「확인」을 누르면 그 알림은 끝) · 캘린더에 시작 · 만료 표시
(function(){
  const $ = s => document.querySelector(s), esc = SY.esc;
  const user = SY.user() || {}; $('#me').innerHTML = user.name ? `👤 <b>${esc(user.name)}</b>` : '';
  let toastT; const toast = (m, ms=2800) => { const t=$('#toast'); t.textContent=m; t.classList.add('on'); clearTimeout(toastT); toastT=setTimeout(()=>t.classList.remove('on'), ms); };
  let askFn=null; const ask=(html, fn, yes='삭제')=>{ $('#askMsg').innerHTML=html; $('#askYes').textContent=yes; askFn=fn; $('#askModal').hidden=false; };
  $('#askNo').onclick=()=>{ $('#askModal').hidden=true; askFn=null; }; $('#askYes').onclick=()=>{ $('#askModal').hidden=true; const f=askFn; askFn=null; if(f) f(); };
  const R = (id, tag, name, target, code, proof, ppl, period, view, food, cha, ma, gaga, corp, etc) => ({id, tag, name, target, code, proof, ppl, period, view, food, cha, ma, gaga, corp, etc});
  // 처음 내용 (2026-11-24 받은 표)
  const SEED = [
    R('p01','신규','아트앤힐링스테이','예약고객','','','','2026.09.15(화)~12.27(일)','','','','','','',''),
    R('p02','신규','롯데백화점 대구점, 상인점 VIP 고객','2,200명','LOTTEDEPARTD26-대구점\nLOTTEDEPARTS26-상인점','롯데백화점 APP 내 VIP 회원 또는\n라운지 이용 대상 화면 확인','동반 1인 포함 4명까지','26.09.01(화)~26.12.31(목)','10%','10%','','','','',''),
    R('p03','신규','한국지능정보사회진흥원','700명','NIASAYU26','*현장 할인 적용 시\n현장에서 사원증, 명함을 통해 신분 확인 진행\n*온라인 예약 시\n사전 발급된 할인 코드로 예약 후,\n현장에서 사원증, 명함을 통해 신분 확인 진행','동반 1인 포함 4명까지','26.09.01(화)~27.09.30(목)','10%','10%','','','','',''),
    R('p04','신규','현대백화점 VIP 고객 전 지점','','thehyundai2026','현대백화점 APP 내 등급 인증\n(더현대 대구 쟈스민 회원)','동반 1인 포함 총 2명까지','26.05.18(월)~26.12.31(목)','10%','','모과차 1잔','','','',''),
    R('p05','신규','현대백화점 전 지점 직원 및 협력사','','thehyundai2026','1. 현대백화점 통합인사 시스템(현대백화점 전 지점 임직원)\n2. H.Partners 앱 화면 인증(현대백화점 전 지점 협력사)','동반 1인 포함 총 2명까지','26.05.18(월)~26.12.31(목)','10%','','모과차 1잔','','','',''),
    R('p06','신규','천주교 대구대교구 성직자·수도자·신학생 관람료 면제','','','신분 확인 후','본인만 허용','26.05.11(월)','무료 입장','','','','','',''),
    R('p07','신규','국립백두대간수목원','','','할인 티켓','티켓 소지 전원','26.03.28(토)~27.12.31(금)','10%','','','','','','국립세종수목원(세종), 한국자생식물원(평창), 국립정원문화원(담양) 포함'),
    R('p08','신규','대구소방안전본부','3,000명','FAS2026SS','공무원증','동반 3인 포함 총 4명까지','26.03.16(월)~28.03.15(수)','20%','-','-','-','','-','인허가'),
    R('p09','신규','간송미술관','','kansong26ss','할인 티켓','사유원->간송 고객 기획전 관람료 30% 할인\n간송->사유원 관람료 15% 할인','26.09.23(화)~26.12.31(목)','15%','','','','','',''),
    R('p10','신규','대구시청공무원노동조합','3,000명','DAEGUGE2026','사원증, 재직증명서','동반 1인 포함 총 2명까지','26.01.20(화)~26.12.31(목)','10%','-','-','-','','-','-'),
    R('p11','신규','대구교통공사','3,300명','dtro26ssfw','사원증, 명함 등','동반 1인 포함 총 2명까지','26.01.01(목)~26.12.31(목)','20%','-','-','-','vip: 모과차 바우처','-','12개월 광고'),
    R('p12','신규','프린트베이커리','2,000명','pb26ssfw','모바일 멤버십','동반 1인 포함 총 2명까지','26.01.01(목)~26.12.31(목)','10%','-','아메 1잔','-','','-','-'),
    R('p13','연장','경주엑스포대공원','450,000명','GYEONGJUEXPO25S','경주엑스포 티켓','동반 1인 포함 총 2명까지','26.03.01(월)~26.12.31(목)','10%','-','-','-','','-','-'),
    R('p14','유지','메르세데스 벤츠','180,000명','MERCEDESBENZ25F','메르세데스 벤츠-미 케어\n어플리케이션 화면 제시','동반 1인 포함 총 2명까지','25.09.01(월)~27.08.31(화)','10%','-','아메 1잔','-','','-','-'),
    R('p15','유지','오레브리조트(제주)','150명','oreve2526','실물 회원 카드','동반 1인 포함 총 2명까지','25.03.01(토)~26.12.31(목)','10%','10%','-','-','','-','-'),
    R('p16','유지','무브먼트랩(가구편집숍)','6,800명','CLUBML25A','어플 회원 확인\n(클럽무브먼트, 유료)','동반 1인 포함 총 2명까지','26.01.01(수)~26.12.31(수)','10%','10%','-','-','','-',''),
  ];
  const COLS = [{k:'tag',l:'구분',cls:'nw'},{k:'name',l:'업체명',cls:'nm'},{k:'target',l:'대상 인원',cls:'nw'},{k:'code',l:'할인 코드',cls:'code'},{k:'proof',l:'증빙 확인',cls:'wide'},{k:'ppl',l:'허용 인원'},{k:'period',l:'기간',cls:'nw'},
    {k:'view',l:'관람',cls:'pct'},{k:'food',l:'식사 등',cls:'pct'},{k:'cha',l:'몽몽차방',cls:'pct'},{k:'ma',l:'몽몽마방',cls:'pct'},{k:'gaga',l:'가가빈빈',cls:'pct'},{k:'corp',l:'업체 할인'},{k:'etc',l:'기타',cls:'wide'}];
  const today = () => opsToday();
  const dday = to => Math.round((new Date(to+'T00:00') - new Date(today()+'T00:00'))/864e5);
  let T=null, MONTHS=null;   // 만료 몇 달 전에 알릴지 = 첫 화면 「공통 업무」 관리(commondb)의 값 (2026-11-24 · 없으면 2, 1)
  SY.list().then(j=>{ const it=(j.items||[]).find(x=>x.id==='commondb' && !x.deleted); let h={}; try{ h=JSON.parse((it&&it.history)||'{}')||{}; }catch(_){}
    const pr=(h.rules||[]).find(x=>x.id==='promo'); if(pr && pr.months) MONTHS=String(pr.months).split(/[^\d]+/).map(Number).filter(n=>n>0&&n<=24).sort((a,b)=>b-a); if(T) T.render(); }).catch(()=>{});
  // 「기간」 열: 남은 날(굵게) + 적어 둔 기간 + 알림 확인 버튼 — {cls, html}
  function expOf(r){ const p=opsPeriod(r.period), per=String(r.period||'').trim() ? `<small>${esc(r.period)}</small>` : ''; if(!p.to) return {cls:'', html:(p.from?'<b>끝 없음</b>':'')+per};
    const d=dday(p.to), acks=(T && T.data().acks||{})[r.id]||{}, al=opsPromoAlerts({rows:[r], acks:(T && T.data().acks)||{}}, today(), MONTHS).filter(a=>a.due<=today())
      .sort((a,b)=>+a.kind.slice(1) - +b.kind.slice(1)).slice(0,1);   // 알림이 둘(2달 전 · 1달 전) 다 떠 있으면 가까운 것 하나만 — 그것을 확인하면 앞의 것도 같이 끝난다 (아래 data-ack)
    return {cls: d<0 ? 'over' : d<=31 ? 'red' : d<=62 ? 'warn' : '', html:`<b>${d<0?`만료 ${-d}일 지남`:d===0?'오늘 만료':`D-${d}`}</b>${per}`
      + ackHtml(r.id, al[0], Object.keys(acks).map(k=>+k.slice(1)).sort((a,b)=>a-b)[0])}; }
  // 만료 알림 확인 = 체크 칸 (2026-11-30 · 전에는 버튼): 떠 있는 알림이 있으면 빈 체크 칸, 없고 확인한 것이 있으면 체크된 칸 — 체크하면 공통 업무에서 빠지고, 풀면 다시 보인다
  const ackHtml = (id, a, done) => a ? `<label class="pm-ack"><input type="checkbox" data-ack="${esc(id)}|${a.kind}">${a.label} 확인</label>`
    : done ? `<label class="pm-ack"><input type="checkbox" data-ack="${esc(id)}|m${done}" checked>만료 ${done}달 전 확인</label>` : '';
  // ---- 표 그리기 (2026-11-30 · 16열 → 6열): 자료의 칸은 그대로 두고 보이는 것만 묶는다 — 업체(업체명 · 구분 · 대상 인원) · 할인 내용(관람 ~ 업체 할인 · 기타) · 증빙 확인 · 허용 인원 · 할인 코드 · 기간(남은 날) · 「수정」
  //  줄(또는 「수정」)을 누르면 그 아래에 칸 14개가 펼쳐지고, 거기서 칸을 눌러 바로 고친다 (저장 · 추가 · 삭제 · 받기는 js/stable.js 그대로 — stable 이 그린 표를 afterRender 에서 이 모양으로 바꿔 그림 · 고치는 칸은 td[data-k], 그 줄은 tr[data-sid])
  const DISC = ['view','food','cha','ma','gaga','corp'], LBL = Object.fromEntries(COLS.map(c=>[c.k, c.l]));
  const FORM = [['tag'],['name',2],['target'],['code','m'],['period','m'],['ppl',2],['proof',2],['etc',2],['view'],['food'],['cha'],['ma'],['gaga'],['corp']];   // 펼친 줄의 칸 순서 · [칸, 2 = 두 칸 너비 · 'm' = 휴대폰에서만 두 칸 너비]
  const TAGC = {'신규':'grp', '연장':'ind'};
  const has = v => { const s=String(v||'').trim(); return !!s && s!=='-'; };   // 「-」 만 적은 칸은 없는 것으로 보임 (자료는 그대로)
  let open='';
  function rowHtml(r){ const e=expOf(r), isOpen=open===r.id, nm=String(r.name||'').trim();
    const chips=DISC.filter(k=>has(r[k])).map(k=>`<span class="pm-chip"><i>${LBL[k]}</i>${esc(r[k])}</span>`).join('');
    return `<tr class="pm-r${isOpen?' open':''}${e.cls==='over'?' over':''}" data-row="${esc(r.id)}">`
      + `<td class="pm-co"><span class="pm-nm${nm?'':' none'}">${nm?esc(r.name):'업체명 없음'}</span>${has(r.tag)?`<span class="tag ${TAGC[r.tag]||''}">${esc(r.tag)}</span>`:''}${has(r.target)?`<small><i>대상</i>${esc(r.target)}</small>`:''}</td>`
      + `<td class="pm-dc">${chips?`<div class="pm-chips">${chips}</div>`:''}${has(r.etc)?`<small>${esc(r.etc)}</small>`:''}</td>`
      + `<td class="pm-pf" data-l="증빙 확인">${has(r.proof)?esc(r.proof):''}${has(r.ppl)?`<small><i>허용</i>${esc(r.ppl)}</small>`:''}</td>`
      + `<td class="pm-cd" data-l="할인 코드">${has(r.code)?esc(r.code):''}</td>`
      + `<td class="pm-pd ${e.cls}">${e.html}</td>`
      + `<td class="pm-ed"><button type="button" class="btn sm" data-edit aria-expanded="${isOpen}">${isOpen?'접기':'수정'}</button></td></tr>`
      + (isOpen ? `<tr class="pm-d"><td colspan="6"><table class="pm-f"><tbody>`
        + FORM.map(([k,w])=>`<tr data-sid="${esc(r.id)}"${w?` class="${w===2?'w2':'m2'}"`:''}><th>${LBL[k]}</th><td data-k="${k}" data-l="${esc(LBL[k])}" contenteditable="plaintext-only" spellcheck="false">${esc(r[k]||'')}</td></tr>`).join('')
        + `</tbody></table><div class="pm-db"><button type="button" class="btn sm" data-sdel="${esc(r.id)}">삭제</button></div></td></tr>` : ''); }
  function draw(data){ const tb=$('#tbl'); if(!tb) return;
    const q=String($('#q').value||'').replace(/\s/g,'').toLowerCase();
    let L=data.rows.slice().sort((a,b)=>String(a.name||'').localeCompare(String(b.name||''),'ko'));   // 업체명 오름차순
    if(q) L=L.filter(r=>COLS.map(c=>r[c.k]||'').join(' ').replace(/\s/g,'').toLowerCase().includes(q));
    tb.innerHTML = `<thead><tr><th class="h-co">업체</th><th class="h-dc">할인 내용</th><th class="h-pf">증빙 확인 · 허용 인원</th><th class="h-cd">할인 코드</th><th class="h-pd">기간</th><th class="h-ed"></th></tr></thead><tbody>`
      + (L.length ? L.map(rowHtml).join('') : `<tr><td colspan="6" class="empty">${q?'찾은 것이 없습니다.':'아직 없습니다. 「＋ 추가」를 눌러 주세요.'}</td></tr>`) + `</tbody>`; }
  // ---- 「＋ 추가」 = 창 (2026-11-30 · 전에는 빈 줄이 바로 생김): 칸을 적고 「저장」을 눌러야 줄이 생긴다 · × · Esc 로 닫으면 버림
  const AM=$('#addModal'), AF=$('#addForm'), AS=$('#addSave'), MULTI={code:1, proof:1, ppl:1, etc:1}, TAGS=['신규','연장','유지'];
  const EX = {period:'26.01.01~26.12.31', view:'예: 10%', food:'예: 10%', cha:'예: 아메리카노 1잔', ma:'예: 10%', gaga:'예: 10%', corp:'예: 입장료 15%'};   // 칸 안의 짧은 입력 예시
  // 칸은 모두 같은 크기(두 열 · 높이 34) — 여러 줄 칸(MULTI)도 한 줄 높이로 시작해 적는 만큼 늘어난다 (2026-11-30 운영팀 「각 칸이 크기를 다 동일하게」)
  AF.innerHTML = FORM.map(([k])=>`<label><span>${LBL[k]}${k==='name'?' *':''}</span>`
    + (k==='tag' ? `<select data-f="tag">${TAGS.map(t=>`<option>${t}</option>`).join('')}</select>` : MULTI[k] ? `<textarea data-f="${k}" rows="1"></textarea>`
      : `<input data-f="${k}" type="text" autocomplete="off"${k==='name'?' data-ime="ko"':''}${EX[k]?` placeholder="${EX[k]}"`:''}>`) + `</label>`).join('');
  const grow = el => { if(el.tagName==='TEXTAREA'){ el.style.height=''; if(el.value.includes('\n') || el.scrollHeight>el.offsetHeight+2) el.style.height=(el.scrollHeight+2)+'px'; } };
  const addVals = () => { const o={}; AF.querySelectorAll('[data-f]').forEach(el=>{ o[el.dataset.f]=el.value.trim(); }); return o; };
  const addErr = m => { const p=$('#addErr'); p.textContent=m||''; p.hidden=!m; };
  const addDirty = () => { const v=addVals(); AS.classList.toggle('dirty', Object.keys(v).some(k=>k==='tag' ? v[k]!=='신규' : !!v[k])); };   // 적은 것이 있으면 「저장」에 노란 점 (헌법 여섯)
  const closeAdd = () => { AM.hidden=true; };
  $('#addBtn').onclick = () => { AF.querySelectorAll('[data-f]').forEach(el=>{ el.value = el.dataset.f==='tag' ? '신규' : ''; el.style.height=''; }); addErr(''); addDirty(); AS.disabled=false; AM.hidden=false; AF.querySelector('[data-f="name"]').focus(); };
  AF.addEventListener('input', e=>{ grow(e.target); addDirty(); addErr(''); }); AF.addEventListener('change', addDirty);
  AM.querySelector('.win-x').onclick = closeAdd;
  async function addSave(){ const v=addVals(); if(!v.name){ addErr('업체명을 적어 주세요.'); AF.querySelector('[data-f="name"]').focus(); return; }
    const id='s'+Date.now().toString(36); AS.disabled=true;
    const ok=await T.change(d=>{ d.rows.push({...v, id}); return d; }, `추가: ${v.name}`); AS.disabled=false; if(!ok) return;
    closeAdd(); $('#q').value=''; T.render(); toast('추가했습니다.'); const tr=document.querySelector(`#tbl tr[data-row="${id}"]`); if(tr) tr.scrollIntoView({block:'center'}); }
  AS.onclick = addSave;
  AM.addEventListener('keydown', e=>{ if(e.key==='Escape') closeAdd(); else if(e.key==='Enter' && !e.isComposing && e.target.matches('input')){ e.preventDefault(); addSave(); } });
  document.addEventListener('click', e=>{ const tr=e.target.closest && e.target.closest('#tbl tr.pm-r'); if(!tr) return;
    if(e.target.closest('label,input')) return;   // 알림 확인 체크 칸
    if(e.target.closest('button') ? !e.target.closest('[data-edit]') : String(getSelection()).trim()) return;   // 글자를 긁는 중이면 펼치지 않음
    open = open===tr.dataset.row ? '' : tr.dataset.row; draw(T.data()); });
  T = syTable({ id:'promodb', type:'기업프로모션', cols:COLS, seed:SEED, nameKey:'name', focusKey:'name', blank:{tag:'신규'},
    afterRender:draw, toast, ask,
    el:{table:'#tbl', q:'#q', st:'#st', sum:'#sum', log:'#log'} });
  document.addEventListener('change', e=>{ const b=e.target.closest && e.target.closest('#tbl input[data-ack]'); if(!b) return; const [id,k]=b.dataset.ack.split('|'), r=T.data().rows.find(x=>x.id===id); if(!r) return;
    if(!b.checked){   // 체크를 풀면 그 확인만 지움 → 알림 때가 지났으면 공통 업무에 다시 보임
      T.change(d=>{ if(d.acks && d.acks[id]){ delete d.acks[id][k]; if(!Object.keys(d.acks[id]).length) delete d.acks[id]; } return d; }, `알림 확인 풀기: ${String(r.name).split('\n')[0]} ${+k.slice(1)}달 전`)
        .then(ok=>{ if(ok) toast('확인을 풀었습니다.'); else T.render(); }); return; }
    T.change(d=>{ d.acks=d.acks||{}; d.acks[id]={...(d.acks[id]||{}), [k]:{at:new Date().toISOString(), by:user.name||''}}; const n=+k.slice(1), at=d.acks[id][k]; (MONTHS||[2,1]).filter(x=>x>n).forEach(x=>{ d.acks[id]['m'+x]=d.acks[id]['m'+x]||at; }); return d; }, `알림 확인: ${String(r.name).split('\n')[0]} ${+k.slice(1)}달 전`)   // 더 가까운 알림을 확인하면 그 앞(더 먼) 알림도 끝남
      .then(ok=>{ if(ok) toast('알림을 확인했습니다 · 공통 업무에서 빠집니다.'); else T.render(); }); });
})();
