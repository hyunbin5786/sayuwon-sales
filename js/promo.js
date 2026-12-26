// ===== 예약보조 › 고객 응대 보조 › 기업 프로모션 할인 (promo.html · 2026-11-24) =====
// 표 = 구분(신규 · 연장 · 유지) · 업체명(오름차순) · 대상 인원 · 할인 코드 · 증빙 확인 · 허용 인원 · 기간 · 사유원 할인(관람 · 식사 등) · 몽몽차방 · 몽몽마방 · 가가빈빈 · 업체 할인 · 기타 · [만료]
//  화면의 표는 일곱 열로 묶어 보임 (2026-11-30 · 아래 「표 그리기」 · css/promo.css) — 추가 · 수정은 창에서 「저장」 · 진행 중 / 과거 목록(폐지 ended · 기간 끝남) · 관련 문서 docs · 정렬 · 받기와 저장은 js/stable.js — 공유 기록 한 줄 id promodb · 통화 구분 「기업프로모션」 {rows, acks:{줄id:{m2, m1}}, log}
//  만료: 기간 글자에서 끝나는 날을 읽어(opslib.js opsPeriod) 남은 날 · 만료 2달 전 · 1달 전이 되면 첫 화면 공통 업무에 알림(「확인」을 누르면 그 알림은 끝) · 캘린더에 시작 · 만료 표시
(function(){
  const $ = s => document.querySelector(s), esc = SY.esc;
  const GUEST = !SY.user();   // 로그인 없이 = 보기만 (2026-12-01 · 표는 js/stable.js 가 서버 shareGet 으로 받음 · 담당자 · 관련 문서 · 수정 창 · 만료 알림 · ＋ 추가 없음 — 단추는 css/promo.css html.guest)
  const user = SY.user() || {}; $('#me').innerHTML = user.name ? `👤 <b>${esc(user.name)}</b>` : '';
  const toast = (m, ms=2800) => SY.toast(m, ms), ask = SY.ask;   // 알림 · 확인 창 #askModal = 공통 (js/common.js)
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
  let T=null;
  // 「기간」 열: 남은 날(굵게) + 적어 둔 기간 — {cls, html}. 폐지한 줄은 「폐지」 + 폐지일 + 사유. 만료 알림을 끝내는 것은 첫 화면 「공통 업무」의 체크 칸에서 한다 (2026-11-30 운영팀 — 이 표의 「확인」 버튼 · 체크 칸은 없앰 · 예전에 여기서 확인해 둔 것(acks)은 자료에 그대로 남아 알림에서 계속 빠진다 · opslib.js opsPromoAlerts)
  function expOf(r){ const p=opsPeriod(r.period), per=String(r.period||'').trim() ? `<small>${esc(r.period)}</small>` : '';
    if(r.ended) return {cls:'over', html:`<b>폐지</b><small>${esc(SY.atYmd(r.ended.at))}</small><small><i>사유</i>${esc(r.ended.reason||'')}</small>`};
    if(!p.to) return {cls:'', html:(p.from?'<b>끝 없음</b>':'')+per};
    const d=dday(p.to), s=p.from ? dday(p.from) : 0, nx=renewedTo(r);
    if(s>0) return {cls:'', html:`<b>시작 D-${s}</b>${per}`};   // 다음 해로 연장해 아직 시작 전인 줄 (2026-12-01)
    return {cls: nx ? '' : d<0 ? 'over' : d<=31 ? 'red' : d<=62 ? 'warn' : '', html:`<b>${d<0?`만료 ${-d}일 지남`:d===0?'오늘 만료':`D-${d}`}</b>${per}${nx?`<small><i>연장</i>${esc(nx.period||'')}</small>`:''}`}; }
  // ---- 다음 해로 연장 (2026-12-01 · 운영팀 「이 페이지도 매년 갱신」): 수정 창의 「다음 해로 연장」 → 이 줄을 베낀 새 줄(새 id · 구분 「연장」 · 기간 = 이 줄의 끝 다음 날 ~ 1년 뒤 · 담당자 그대로 · 관련 문서 · 폐지는 안 베낌 · from = 이 줄 id)
  //  이 줄에는 renewed = {at, by, to:새 줄 id} → 이 줄은 기간이 끝날 때까지 진행 중에 남고(지금 할인), 만료 알림은 더 나오지 않음(js/opslib.js opsPromoAlerts) · 새 줄은 새 id 라 내년 만료 알림이 처음부터 다시 나옴
  //  새 줄을 지우면 연장 전으로 돌아감(renewed 의 새 줄이 없으면 없는 것으로 봄). 만든 뒤 새 줄의 수정 창이 열려 할인 조건을 고침
  const renewedTo = r => r && r.renewed && T ? T.data().rows.find(x=>x.id===r.renewed.to) || null : null;
  const canRenew = r => !!r && !r.ended && !!opsPeriod(r.period).to && !renewedTo(r);
  const yy = ymd => { const t=new Date(ymd+'T00:00'); return `${String(t.getFullYear()).slice(2)}.${String(t.getMonth()+1).padStart(2,'0')}.${String(t.getDate()).padStart(2,'0')}(${OPS_DOW[t.getDay()]})`; };
  const nextPeriod = r => { const to=opsPeriod(r.period).to, from=opsYmd(new Date(new Date(to+'T00:00').getTime()+864e5)); return `${yy(from)}~${yy(opsAddMonths(to, 12))}`; };
  // ---- 진행 중 / 과거 목록 · 폐지 · 정렬 (2026-11-30 운영팀): 과거 목록 = 폐지한 것(r.ended = {at, by, reason} — 줄에 더한 새 값 · 없으면 진행 중) + 기간이 끝난 것. 폐지는 사유를 꼭 적는다 · 「되살리기」로 되돌림 · 과거 목록에서도 고치기 · 삭제는 그대로
  //  정렬 = ㄱㄴㄷ순(업체명) · 만료순(진행 중: 곧 끝나는 것부터 · 과거 목록: 최근에 끝난 것부터 · 끝이 없는 것은 맨 뒤) — 고른 것은 이 브라우저가 기억
  const endOf = r => r.ended ? SY.atYmd(r.ended.at) : opsPeriod(r.period).to;
  const isPast = r => !!r.ended || (t=>!!t && dday(t)<0)(opsPeriod(r.period).to);
  //  2026-12-27 QA: PC 는 열 제목을 눌러 정렬(공통 SY_SORT · 구분 · 업체 · 기간 · 오름 → 내림 → 기본 ㄱㄴㄷ순) · 휴대폰(열 제목 없음 · 카드)은 그대로 「ㄱㄴㄷ순 · 만료순」 단추(같은 정렬 값 S 를 바꿈)
  let view='now', S=null; try{ const v=localStorage.getItem('sy_promo_sort'); S = v==='end' ? {k:'end', d:1} : v && v[0]==='{' ? JSON.parse(v) : null; }catch(_){}
  const byName = (a,b)=>String(a.name||'').localeCompare(String(b.name||''),'ko');
  const sorter = () => (a,b)=> (S ? SY_SORT.cmp(S, (r,k)=>k==='end' ? endOf(r) : r[k], {end:'date'})(a,b) : 0) || byName(a,b);
  const sortSave = () => { try{ localStorage.setItem('sy_promo_sort', S ? JSON.stringify(S) : ''); }catch(_){} };
  // ---- 표 그리기 (2026-11-30 · 16열 → 7열): 자료의 칸은 그대로 두고 보이는 것만 묶는다 — 구분 · 업체(업체명 · 대상 인원 · 관련 문서) · 할인 내용(관람 ~ 업체 할인 · 기타) · 증빙 확인 · 허용 인원 · 할인 코드 · 기간(남은 날) · 「수정」
  //  줄(또는 「수정」)을 누르면 창이 떠서 거기서 고치고 「저장」 (같은 날 운영팀 — 그 전에는 줄 아래에 펼쳐 칸마다 바로 고침). 받기 · 저장(T.change) · 여러 명이 같이 고칠 때 최신 위에 얹기는 js/stable.js 그대로 — stable 이 그린 표를 afterRender 에서 이 모양으로 바꿔 그림
  const DISC = ['view','food','cha','ma','gaga','corp'], LBL = {...Object.fromEntries(COLS.map(c=>[c.k, c.l])), owner:'담당자'};
  const FORM = ['tag','name','target','code','period','ppl','proof','etc','view','food','cha','ma','gaga','corp','owner'];   // 창의 칸 순서 (두 열)
  // 담당자 (2026-11-30 · 운영팀 요청): 줄의 owner = 멤버 이름 — 있으면 만료 알림이 그 사람의 개인 업무로, 없으면 공통 업무(「관리」에서 정한 담당이 있으면 그 사람) · js/portal.js commonExtra · js/commonmgr.js cmAuto
  let members=[];
  const paintOwn = () => { const v=AF.querySelector('[data-f="owner"]').value; AF.querySelector('.pm-ownbox').innerHTML=SY.whoBtn({sel:SY.names(v), names:[...members].sort((a,b)=>a.localeCompare(b,'ko')), def:'없음', team:1, attrs:'data-pmown="1"', cls:'sy-sel'}); };   // 담당자 여러 명 (2026-11-30 · 「A, B」 쉼표 글로 저장 · js/common.js SY.whoBtn)
  document.addEventListener('sy-who', e=>{ if(e.detail.ds.pmown==null || AM.hidden) return; AF.querySelector('[data-f="owner"]').value=e.detail.list.join(', '); paintOwn(); addDirty(); });
  const TAGC = {'신규':'grp', '연장':'ind'};
  const has = v => { const s=String(v||'').trim(); return !!s && s!=='-'; };   // 「-」 만 적은 칸은 없는 것으로 보임 (자료는 그대로)
  const docLinks = L => (L||[]).map(f=>`<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.name)}</a>`).join('');
  function rowHtml(r){ const e=expOf(r), nm=String(r.name||'').trim();
    const chips=DISC.filter(k=>has(r[k])).map(k=>`<span class="pm-chip"><i>${LBL[k]}</i>${esc(r[k])}</span>`).join('');
    return `<tr class="pm-r" data-row="${esc(r.id)}">`   // 줄을 누르면 수정 창 (2026-12-01 · 「수정」 열 없앰)
      + `<td class="pm-tg">${has(r.tag)?`<span class="tag ${TAGC[r.tag]||''}">${esc(r.tag)}</span>`:''}</td>`   // 구분은 맨 앞 열로 따로 (2026-11-30 운영팀)
      + `<td class="pm-co"><span class="pm-nm${nm?'':' none'}">${nm?esc(r.name):'업체명 없음'}</span>${has(r.target)?`<small><i>대상</i>${esc(r.target)}</small>`:''}${(r.docs||[]).length?`<small class="pm-docs">${docLinks(r.docs)}</small>`:''}</td>`
      + `<td class="pm-dc">${chips?`<div class="pm-chips">${chips}</div>`:''}${has(r.etc)?`<small>${esc(r.etc)}</small>`:''}</td>`
      + `<td class="pm-pf" data-l="증빙 확인">${has(r.proof)?esc(r.proof):''}${has(r.ppl)?`<small><i>허용</i>${esc(r.ppl)}</small>`:''}</td>`
      + `<td class="pm-cd" data-l="할인 코드">${has(r.code)?esc(r.code):''}</td>`
      + `<td class="pm-pd ${e.cls}">${e.html}</td>`
      + (GUEST ? '' : `<td class="pm-ow" data-l="담당자">${SY.whoBtn({sel:SY.names(r.owner), names:[...members].sort((a,b)=>a.localeCompare(b,'ko')), def:'없음', team:1, attrs:`data-pmrow="${esc(r.id)}"`})}</td>`)   // 표에서 바로 고름 (2026-12-01 · 협업 여행사와 같은 모양 · 여러 명이면 「첫 사람 외 n」)
      + `</tr>`; }
  function draw(data){ const tb=$('#tbl'); if(!tb) return; if(!TM.hidden) trashPaint();
    const q=String($('#q').value||'').replace(/\s/g,'').toLowerCase(), nPast=data.rows.filter(isPast).length;
    document.querySelectorAll('#viewSeg button').forEach(b=>{ b.classList.toggle('on', b.dataset.view===view); b.querySelector('b').textContent = b.dataset.view==='past' ? nPast : data.rows.length-nPast; });
    document.querySelectorAll('#sortSeg button').forEach(b=>b.classList.toggle('on', (b.dataset.sort==='end')===!!(S && S.k==='end')));
    let L=data.rows.filter(r=>isPast(r)===(view==='past')).sort(sorter());
    if(q) L=L.filter(r=>(COLS.map(c=>r[c.k]||'').join(' ')+' '+((r.ended||{}).reason||'')+' '+(r.owner||'')).replace(/\s/g,'').toLowerCase().includes(q));
    $('#sum').textContent = q ? `찾은 ${L.length}개` : '';
    const lg=(data.log||[]).slice(-1)[0]; $('#last').textContent = lg && lg.at ? `마지막 수정 ${new Date(lg.at).toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})}` : '';   // 마지막 수정 일자만 「＋ 추가」 왼쪽에 (2026-12-01 운영팀 · 아래에 있던 「마지막 수정: … · 사람 · 무엇」 줄은 없앰)
    const sb = (k, l) => `<button type="button" class="sy-sortbtn" data-sy-sort="${k}">${l}</button>`;
    tb.innerHTML = `<thead><tr><th class="h-tg">${sb('tag','구분')}</th><th class="h-co">${sb('name','업체')}</th><th class="h-dc">할인 내용</th><th class="h-pf">증빙 확인 · 허용 인원</th><th class="h-cd">할인 코드</th><th class="h-pd">${sb('end','기간')}</th>${GUEST ? '' : '<th class="h-ow">담당자</th>'}</tr></thead><tbody>`
      + (L.length ? L.map(rowHtml).join('') : `<tr><td colspan="${GUEST ? 6 : 7}" class="empty">${q?'찾은 것이 없습니다.':view==='past'?'과거 목록이 없습니다.':GUEST?'없습니다.':'아직 없습니다. 「＋ 추가」를 눌러 주세요.'}</td></tr>`) + `</tbody>`;
    SY_SORT.bind(tb, ()=>S, s=>{ S=s; sortSave(); draw(T.data()); }); SY_SORT.paint(tb, S); }
  $('#viewSeg').onclick = e=>{ const b=e.target.closest('button'); if(!b) return; view=b.dataset.view; draw(T.data()); };
  $('#sortSeg').onclick = e=>{ const b=e.target.closest('button'); if(!b) return; S = b.dataset.sort==='end' ? {k:'end', d:view==='past' ? -1 : 1} : null; sortSave(); draw(T.data()); };
  // ---- 추가 · 수정 창 (2026-11-30): 「＋ 추가」 = 빈 창 · 줄이나 「수정」 = 그 줄이 채워진 창. 「저장」을 눌러야 바뀐다 · × · Esc 로 닫으면 버림 · 고친 것이 있으면 「저장」에 노란 점 (헌법 여섯)
  //  칸은 모두 같은 크기(두 열 · 높이 34) — 여러 줄 칸(MULTI)도 한 줄 높이로 시작해 적는 만큼 늘어난다. 수정 창에는 아래에 「폐지」(폐지한 줄은 「되살리기」) · 「삭제」
  //  관련 문서 (MOU · 품의서 · 공문 등): 파일을 고르면 바로 서버에 올라가고(서버 동작 upload — PDF · 이미지 · 엑셀 · 10MB 까지) 「저장」을 눌러야 그 줄에 붙는다 — 줄의 docs:[{name, url, at, by}] (줄에 더한 새 값). 빼도 올라간 파일은 서버에 남는다
  const AM=$('#addModal'), AF=$('#addForm'), AS=$('#addSave'), MULTI={code:1, proof:1, ppl:1, etc:1}, TAGS=['신규','연장','유지'];
  const EX = {view:'예: 10%', food:'예: 10%', cha:'예: 아메리카노 1잔', ma:'예: 10%', gaga:'예: 10%', corp:'예: 입장료 15%'};   // 칸 안의 짧은 입력 예시
  // 기간 = 시작 · 끝 날짜 칸 두 개 (2026-12-01 운영팀 「기간 지정은 캘린더에서」 · 방문일 방식 — document/js/datebox.js 가 칸으로 바꿈)
  //  저장되는 값은 예전처럼 기간 글자 하나(period · 「26.09.23(화)~26.12.31(목)」) — 날짜를 고치지 않으면 적혀 있던 글자 그대로 (예전에 덧붙인 말도 그대로)
  AF.innerHTML = FORM.map(k=>k==='period' ? `<div class="pm-perf"><span>${LBL[k]}</span><input type="hidden" data-f="period"><span class="pm-per"><input type="date" id="pmFrom" data-ph="시작"><i>~</i><input type="date" id="pmTo" data-ph="끝"></span></div>` : `<label><span>${LBL[k]}${k==='name'?' *':''}</span>`
    + (k==='tag' ? `<select class="sy-sel" data-f="tag"></select>` : k==='owner' ? `<input type="hidden" data-f="owner"><span class="pm-ownbox"></span>` : MULTI[k] ? `<textarea data-f="${k}" rows="1"></textarea>`
      : `<input data-f="${k}" type="text" autocomplete="off"${k==='name'?' data-ime="ko"':''}${EX[k]?` placeholder="${EX[k]}"`:''}>`) + `</label>`).join('');
  const PF=$('#pmFrom'), PT=$('#pmTo'), PH=AF.querySelector('[data-f="period"]');
  const perPaint = () => [PF, PT].forEach(p=>p.__paintBox && p.__paintBox());
  const perSet = text => { const p=opsPeriod(text); PF.value=p.from; PT.value=p.to; perPaint(); };
  [PF, PT].forEach(p=>p.addEventListener('change', ()=>{ PH.value = PF.value ? yy(PF.value)+(PT.value ? '~'+yy(PT.value) : '') : (PT.value ? '~'+yy(PT.value) : ''); }));
  const grow = el => { if(el.tagName==='TEXTAREA'){ el.style.height=''; if(el.value.includes('\n') || el.scrollHeight>el.offsetHeight+2) el.style.height=(el.scrollHeight+2)+'px'; } };
  let editId='', docs=[], base='';   // editId 가 비면 추가 · base = 열었을 때의 값(고친 것이 있는지 견줌)
  const addVals = () => { const o={}; AF.querySelectorAll('[data-f]').forEach(el=>{ o[el.dataset.f]=el.value.trim(); }); return o; };
  const snap = () => JSON.stringify([addVals(), docs.map(f=>f.url)]);
  const addErr = m => { const p=$('#addErr'); p.textContent=m||''; p.hidden=!m; };
  const addDirty = () => AS.classList.toggle('dirty', snap()!==base);
  const drawDocs = () => { $('#docList').innerHTML = docs.map((f,i)=>`<li><a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.name)}</a><button type="button" class="pm-dx" data-dx="${i}" title="이 문서 빼기" aria-label="이 문서 빼기">×</button></li>`).join(''); };
  const closeAdd = async sure => { if(sure!==true && !AM.hidden && snap()!==base && !(await SY.yes('저장하지 않은 수정이 있습니다. 닫을까요?', '닫기'))) return; AM.hidden=true; editId=''; };   // 고친 채 닫으면 묻기 (2026-12-27 QA · × · Esc 공통)
  function openWin(r){ editId = r ? r.id : ''; docs = r ? (r.docs||[]).map(f=>({...f})) : [];
    $('#addTitle').textContent = r ? '기업 프로모션 수정' : '기업 프로모션 추가';
    const tags = r && r.tag && !TAGS.includes(r.tag) ? [r.tag, ...TAGS] : TAGS;   // 예전에 다른 글로 적힌 구분은 그 글 그대로 한 줄 더
    AF.querySelector('[data-f="tag"]').innerHTML = (r && !r.tag ? '<option value=""></option>' : '') + tags.map(t=>`<option>${esc(t)}</option>`).join('');
    AF.querySelectorAll('[data-f]').forEach(el=>{ el.value = r ? (r[el.dataset.f]||'') : (el.dataset.f==='tag' ? '신규' : ''); el.style.height=''; }); paintOwn(); perSet(PH.value);
    $('#editBtns').hidden = !r; if(r){ $('#endBtn').hidden=!!r.ended; $('#reviveBtn').hidden=!r.ended; $('#renewBtn').hidden=!canRenew(r); }
    drawDocs(); addErr(''); AS.disabled=false; AM.hidden=false; AF.querySelectorAll('textarea').forEach(grow); base=snap(); addDirty();
    if(!r) AF.querySelector('[data-f="name"]').focus(); else AM.querySelector('.pm-win').focus(); }
  $('#addBtn').onclick = () => openWin(null);
  AF.addEventListener('input', e=>{ grow(e.target); addDirty(); addErr(''); }); AF.addEventListener('change', addDirty);
  AM.querySelector('.win-x').onclick = closeAdd;
  async function addSave(){ const v=addVals(), id=editId; if(!v.name){ addErr('업체명을 적어 주세요.'); AF.querySelector('[data-f="name"]').focus(); return; }
    if(PT.value && !PF.value){ addErr('기간의 시작 날짜를 넣어 주세요.'); return; }
    if(PF.value && PT.value && PT.value<PF.value){ addErr('기간의 끝이 시작보다 앞입니다.'); return; }
    if(id && snap()===base){ closeAdd(true); return; }
    const nid='s'+Date.now().toString(36), keep=docs.map(f=>({...f})); AS.disabled=true;
    const ownAt=new Date().toISOString();   // 표에서 담당자를 정한 때 (ownerAt · 아래 「과업 담당 → 담당자」가 이보다 앞서 정한 과업 담당으로 덮지 않음)
    const ok=await T.change(d=>{ if(!id){ d.rows.push({...v, id:nid, ...(keep.length?{docs:keep}:{}), ...(v.owner?{ownerAt:ownAt}:{})}); return d; }
      const x=d.rows.find(y=>y.id===id); if(!x){ toast('그사이 다른 분이 이 줄을 지웠습니다.'); return null; }
      if(SY.names(x.owner).join(',')!==SY.names(v.owner).join(',')){ x.ownerAt=ownAt; delete x.ownerTask; }
      Object.assign(x, v); if(keep.length || x.docs) x.docs=keep; return d; }, `${id?'고침':'추가'}: ${v.name.split('\n')[0]}`);
    AS.disabled=false; if(!ok) return;
    closeAdd(true); if(!id){ $('#q').value=''; view = isPast({period:v.period}) ? 'past' : 'now'; } T.render(); toast(id?'저장했습니다.':'추가했습니다.');
    const tr=document.querySelector(`#tbl tr[data-row="${id||nid}"]`); if(tr && !id) tr.scrollIntoView({block:'center'}); }
  AS.onclick = addSave;
  AM.addEventListener('keydown', e=>{ if(e.key==='Enter' && !e.isComposing && e.target.matches('input[type=text]')){ e.preventDefault(); addSave(); } });
  // 관련 문서 올리기 · 빼기
  $('#docBtn').onclick = () => $('#docFile').click();
  $('#docFile').onchange = async e=>{ const files=[...e.target.files]; e.target.value=''; const org=(addVals().name||'기업 프로모션').split('\n')[0], b=$('#docBtn'); b.disabled=true;
    for(const file of files){ const mime=file.type||'';
      if(!/^(application\/pdf|image\/(jpeg|png|gif|webp)|application\/vnd\.openxmlformats-officedocument\.spreadsheetml\.sheet)$/.test(mime)){ toast(`「${file.name}」 — PDF · 이미지 · 엑셀(xlsx) 파일만 올릴 수 있습니다.`, 3600); continue; }
      if(file.size > 10*1024*1024){ toast(`「${file.name}」 — 10MB 이하 파일만 올릴 수 있습니다.`); continue; }
      try{ $('#docSt').textContent=`올리는 중… ${file.name}`;
        const data=await new Promise((ok,no)=>{ const fr=new FileReader(); fr.onload=()=>ok(String(fr.result).split(',')[1]); fr.onerror=()=>no(fr.error); fr.readAsDataURL(file); });
        const j=await SY.call({action:'upload', name:file.name, mime, data, org, date:'', kind:file.name.replace(/\.[A-Za-z0-9]{1,5}$/,'')});
        docs.push({name:j.file.name, url:j.file.url, at:j.file.at, by:user.name||''}); drawDocs(); addDirty(); }
      catch(err){ toast(`「${file.name}」을(를) 올리지 못했습니다: ${err.message||err.code}`, 4000); } }
    $('#docSt').textContent=''; b.disabled=false; };
  $('#docList').onclick = e=>{ const x=e.target.closest('[data-dx]'); if(!x) return; docs.splice(+x.dataset.dx, 1); drawDocs(); addDirty(); };
  // 수정 창 아래의 「폐지」 · 「되살리기」 · 「삭제」
  const EM=$('#endModal'), ER=$('#endReason'), ES=$('#endSave'); let endId='';
  const endErr = m => { const p=$('#endErr'); p.textContent=m||''; p.hidden=!m; };
  const closeEnd = async sure => { if(sure!==true && !EM.hidden && ER.value.trim() && !(await SY.yes('저장하지 않은 수정이 있습니다. 닫을까요?', '닫기'))) return; EM.hidden=true; endId=''; };
  const rowOf = id => T.data().rows.find(x=>x.id===id), nameOf = r => String((r&&r.name)||'이 줄').split('\n')[0];
  EM.querySelector('.win-x').onclick = closeEnd;
    ER.addEventListener('input', ()=>{ ES.classList.toggle('dirty', !!ER.value.trim()); endErr(''); });
  $('#renewBtn').onclick = async () => { const r=rowOf(editId); if(!canRenew(r)) return; if(snap()!==base){ addErr('고친 것을 먼저 저장해 주세요.'); return; }
    const id=r.id, nid='s'+Date.now().toString(36), per=nextPeriod(r), at=new Date().toISOString(), b=$('#renewBtn'); b.disabled=true;
    const ok=await T.change(d=>{ const x=d.rows.find(y=>y.id===id); if(!x){ toast('그사이 다른 분이 이 줄을 지웠습니다.'); return null; }
      if(x.renewed && d.rows.some(y=>y.id===x.renewed.to)){ toast('그사이 다른 분이 이미 연장했습니다.'); return null; }
      const n={...x, id:nid, tag:'연장', period:per, from:id, ...(String(x.owner||'').trim()?{ownerAt:at}:{})}; ['docs','ended','renewed','ownerTask'].forEach(k=>delete n[k]);
      x.renewed={at, by:user.name||'', to:nid}; d.rows.push(n); return d; }, `다음 해로 연장: ${nameOf(r)} → ${per}`.slice(0,90));
    b.disabled=false; if(!ok) return; closeAdd(true); const n=rowOf(nid); if(n){ openWin(n); toast('다음 해 줄을 만들었습니다.'); } };
  const unsaved = () => { if(snap()===base) return false; addErr('고친 것을 먼저 저장해 주세요.'); return true; };   // 고친 채 폐지 · 되살리기 · 삭제를 누르면 고친 것이 말없이 버려지던 것 (2026-12-27 QA · 「다음 해로 연장」과 같게)
  $('#endBtn').onclick = () => { const r=rowOf(editId); if(!r || unsaved()) return; endId=r.id; closeAdd(true); $('#endName').textContent=nameOf(r); ER.value=''; ES.classList.remove('dirty'); ES.disabled=false; endErr(''); EM.hidden=false; ER.focus(); };
  ES.onclick = async()=>{ const reason=ER.value.trim(), id=endId; if(!reason){ endErr('폐지 사유를 적어 주세요.'); ER.focus(); return; }   // 사유 없이는 폐지되지 않는다
    const r=rowOf(id); if(!r) return closeEnd(true); ES.disabled=true;
    const ok=await T.change(d=>{ const x=d.rows.find(y=>y.id===id); if(!x){ toast('그사이 다른 분이 이 줄을 지웠습니다.'); return null; } x.ended={at:new Date().toISOString(), by:user.name||'', reason}; return d; }, `폐지: ${nameOf(r)} · ${reason}`.slice(0,90));
    ES.disabled=false; if(!ok) return; closeEnd(true); toast('폐지했습니다 · 과거 목록으로 옮겼습니다.'); };
  $('#reviveBtn').onclick = () => { const r=rowOf(editId); if(!r || unsaved()) return; const id=r.id, nm=nameOf(r); closeAdd(true);
    ask(`「<b>${esc(nm)}</b>」의 폐지를 되돌릴까요?`, ()=>T.change(d=>{ const x=d.rows.find(y=>y.id===id); if(!x) return null; delete x.ended; return d; }, `되살림: ${nm}`).then(ok=>{ if(ok) toast('되살렸습니다.'); }), '되살리기'); };
  //  삭제 = 줄을 없애지 않고 같은 기록 줄의 trash:[{…줄, deleted:일시, deletedBy:사람}] 로 옮김 (2026-12-27 QA · 철칙 2 · 대관 규정 · 멘트와 같게) → 「삭제된 프로모션」 창에서 되살리기
  $('#delBtn').onclick = () => { const r=rowOf(editId); if(!r || unsaved()) return; const id=r.id, nm=nameOf(r); closeAdd(true);
    ask(`「<b>${esc(nm)}</b>」을(를) 삭제할까요? (팀이 함께 보는 표에서 빠지고 「삭제된 프로모션」에 남습니다)`, ()=>T.change(d=>{ const x=d.rows.find(y=>y.id===id); if(!x){ toast('그사이 다른 분이 이 줄을 지웠습니다.'); return null; }
      d.rows=d.rows.filter(y=>y.id!==id); d.trash=[{...x, deleted:new Date().toISOString(), deletedBy:user.name||''}, ...(Array.isArray(d.trash)?d.trash:[]).filter(y=>y.id!==id)]; return d; }, `삭제: ${nm}`).then(ok=>{ if(ok) toast('삭제했습니다.'); }), '삭제'); };
  const TM=$('#trashModal');
  function trashPaint(){ const L=((T && T.data().trash)||[]).slice().sort((a,b)=>String(b.deleted||'').localeCompare(String(a.deleted||'')));
    $('#tBody').innerHTML = L.map(m=>`<tr><td class="tt-at">${esc(SY.atStamp(m.deleted))}</td><td class="tt-nm"><b>${esc(nameOf(m))}</b><span>${esc(String(m.period||'').trim())}</span></td><td class="tt-by">${esc(m.deletedBy||'')}</td><td class="tt-btn"><button type="button" class="btn sm" data-restore="${esc(m.id)}">되살리기</button></td></tr>`).join('')
      || '<tr><td colspan="4" class="empty">삭제된 프로모션이 없습니다.</td></tr>'; }
  $('#trashBtn').onclick = () => { trashPaint(); TM.hidden=false; TM.querySelector('.panel').focus(); };
  $('#trashX').onclick = () => { TM.hidden=true; };
  $('#tBody').addEventListener('click', async e=>{ const b=e.target.closest('[data-restore]'); if(!b) return; const id=b.dataset.restore, m=((T.data().trash)||[]).find(x=>x.id===id), nm=nameOf(m); b.disabled=true;
    const ok=await T.change(d=>{ const t=(Array.isArray(d.trash)?d.trash:[]), x=t.find(y=>y.id===id); if(!x){ toast('그사이 다른 분이 이미 되살렸습니다.'); return null; }
      const back={...x}; delete back.deleted; delete back.deletedBy; d.rows=[...d.rows.filter(y=>y.id!==id), back]; d.trash=t.filter(y=>y.id!==id); return d; }, `되살림: ${nm}`);
    if(ok){ view = isPast(rowOf(id)||{}) ? 'past' : 'now'; T.render(); toast(`「${nm}」을(를) 되살렸습니다.`); } else trashPaint(); });
  // 표의 담당자 칸에서 바로 고름 (2026-12-01 · 운영팀 「수정 버튼을 눌러야 선택이 되는데 드롭다운으로」) — 고르면 바로 저장 · 수정 기록에 한 줄 · ownerAt = 그때 (과업 담당보다 나중에 정한 것)
  document.addEventListener('sy-who', e=>{ const id=e.detail.ds.pmrow; if(id==null || !T) return; const to=SY.names(e.detail.list).join(', '), r=rowOf(id); if(!r || SY.names(r.owner).join(', ')===to) return;
    T.change(d=>{ const x=d.rows.find(y=>y.id===id); if(!x){ toast('그사이 다른 분이 이 줄을 지웠습니다.'); return null; } x.owner=to; x.ownerAt=new Date().toISOString(); delete x.ownerTask; return d; }, `담당자: ${nameOf(r)} → ${to||'없음'}`.slice(0,90)); });
  document.addEventListener('click', e=>{ if(GUEST) return; const tr=e.target.closest && e.target.closest('#tbl tr.pm-r'); if(!tr || e.target.closest('.pm-ow')) return;   // 담당자 칸은 고르기만 · 로그인 없이는 창을 열지 않음
    if(e.target.closest('a') || String(getSelection()).trim()) return;   // 문서 링크 · 글자를 긁는 중이면 열지 않음
    const r=rowOf(tr.dataset.row); if(r) openWin(r); });
  if(!GUEST) SY.call({action:'members'}).then(j=>{ members=(j.members||[]).filter(x=>!x.deleted).map(x=>String(x.name||'').trim()).filter(Boolean); if(T) draw(T.data()); }).catch(()=>{});
  // ---- 만료 알림 설정 · 알림이 가는 것 (2026-12-01 · 운영팀 「알림이 가는 것을 헤더 좌측에 알림과 관리할 수 있도록 · 수정해서 알림 주기도 바뀌고」) ----
  //  머리줄 「알림 관리」 단추 (2026-12-03 「만료 알림」에서 이름 · 창 모양을 모든 알림과 같게 · css/menu.css .sy-al*) → 창. 설정은 첫 화면 공통 업무 「관리」와 같은 자리: 공유 기록 commondb(통화 구분 「공통업무설정」) rules[] 의 id 'promo' 줄 {on, months:'2, 1', owner}
  //   → 여기서 고치면 「관리」 창 · 첫 화면 알림에 그대로 (js/commonmgr.js cmRule · cmMonths · cmAuto 가 읽음 · 다른 칸(이름 등)은 그대로 둠 · 수정 기록 log 에 한 줄)
  //  아래 목록 = 창의 설정으로 나갈 알림 모두(opsPromoAlerts · 고치는 대로 다시 그림): 알림 날짜 · 업체 · 만료 몇 달 전 · 받는 곳(줄 담당자 → 기본 담당 → 공통 업무) · 상태(예정 · 나감 · 배정 · 끝냄 — commondb done.promo[줄 id|m2])
  const CMID='commondb', CMTYPE='공통업무설정', AL=$('#alModal'), ALS=$('#alSave');
  let alItems=[], alOwn='', alBase='';
  const alHist = () => { const it=alItems.find(x=>x.id===CMID && !x.deleted); try{ return JSON.parse((it&&it.history)||'{}')||{}; }catch(_){ return {}; } };
  const alRule = h => ((h.rules||[]).find(r=>r.id==='promo')) || {};
  const alParse = s => [...new Set(String(s||'').split(/[^\d]+/).map(Number).filter(n=>n>0 && n<=24))].sort((a,b)=>b-a);
  //  몇 달 전 = 횟수(1 ~ 4번) 고르기 + 횟수만큼 「n달 전」 고르기 칸 (2026-12-01 운영팀 「2, 1 이렇게 입력하는 거는 별로 — 횟수랑 몇 달 전을 각각 선택」 · 저장 값은 예전처럼 months 글자 「2, 1」)
  const alGetM = () => [...document.querySelectorAll('#alMos select')].map(s=>+s.value);
  function alPaintMos(M){ const top=Math.max(12, ...M);
    $('#alMos').innerHTML = M.map((n,i)=>`<label><span>${i+1}번째</span><select class="sy-sel" data-mo="${i}">${Array.from({length:top},(_,k)=>top-k).map(v=>`<option value="${v}"${v===n?' selected':''}>만료 ${v}달 전</option>`).join('')}</select></label>`).join(''); }
  $('#alCnt').addEventListener('change', ()=>{ const c=+$('#alCnt').value, M=alGetM().slice(0,c);
    while(M.length<c){ const lo=Math.min(...M, 13)-1, v=lo>=1 ? lo : [...Array(12)].map((_,k)=>k+1).find(x=>!M.includes(x)); M.push(v||1); }   // 더한 칸 = 가장 가까운 것보다 한 달 가까이 · 없으면 비어 있는 가장 가까운 달
    alPaintMos(M.sort((a,b)=>b-a)); alErr(''); alDirty(); alList(); });   // 먼 달부터 (2026-12-27 QA · 3번으로 늘리면 「2 · 1 · 3달 전」 순서로 보이던 것)
  $('#alMos').addEventListener('change', ()=>{ alErr(''); alDirty(); alList(); });
  const alSnap = () => JSON.stringify([$('#alOn').checked, alParse(alGetM().join(',')).join(','), SY.names(alOwn).join(',')]);
  const alDirty = () => ALS.classList.toggle('dirty', alSnap()!==alBase);
  const alErr = m => { const p=$('#alErr'); p.textContent=m||''; p.hidden=!m; };
  const alPaintOwn = () => { $('#alOwnBox').innerHTML=SY.whoBtn({sel:SY.names(alOwn), names:[...members].sort((a,b)=>a.localeCompare(b,'ko')), def:'없음', team:1, attrs:'data-alown="1"', cls:'sy-sel'}); };
  function alBtnText(){ const R=alRule(alHist()); SY.bell($('#alBtn'), {off:R.on===false, title:R.on===false ? '만료 알림 (꺼짐)' : `만료 알림 · ${alParse(R.months||'2, 1').join(' · ')}달 전`}); }   // 머리줄 종 아이콘 「알림」 (2026-12-04 공통 단추 SY.bell · 헌법 스물둘)
  function alList(){ const h=alHist(), M=alParse(alGetM().join(',')), done=(h.done||{}).promo||{}, td=today(), on=$('#alOn').checked;
    const L=on && M.length && T ? opsPromoAlerts(T.data(), td, M).sort((a,b)=>a.due.localeCompare(b.due)||a.name.localeCompare(b.name,'ko')) : [];
    $('#alList').innerHTML = `<thead><tr><th>알림 날짜</th><th>업체</th><th>알림</th><th>받는 곳</th></tr></thead><tbody>`
      + (L.length ? L.map(a=>{ const d=done[a.id+'|'+a.kind], to=SY.names(a.owner).length ? SY.names(a.owner) : SY.names(alOwn);
          const who = d ? esc(d.to||'') : (to.length ? esc(to.join(', ')) : '공통 업무'), st = d ? (d.to ? '배정' : '끝냄') : a.due<=td ? '나감' : '예정';
          return `<tr class="${d?'done':a.due<=td?'now':''}"><td>${esc(SY.dateDisp(a.due))}</td><td>${esc(a.name)}</td><td>${esc(a.label)}</td><td>${who}<small>${st}</small></td></tr>`; }).join('')
        : `<tr><td colspan="4" class="empty">${on?'나갈 알림이 없습니다.':'알림이 꺼져 있습니다.'}</td></tr>`) + `</tbody>`; }
  const alClose = async sure => { if(sure!==true && !AL.hidden && alSnap()!==alBase && !(await SY.yes('저장하지 않은 수정이 있습니다. 닫을까요?', '닫기'))) return; AL.hidden=true; };
  $('#alBtn').onclick = async () => { const b=$('#alBtn'); b.disabled=true; try{ alItems=(await SY.list()).items||[]; }catch(_){} b.disabled=false;
    const R=alRule(alHist()); $('#alOn').checked=R.on!==false; const M0=alParse(R.months||'2, 1').slice(0,4); $('#alCnt').value=String(M0.length||1); alPaintMos(M0.length ? M0 : [1]); alOwn=String(R.owner||'');
    alPaintOwn(); alErr(''); alBase=alSnap(); alDirty(); alList(); alBtnText(); SY.setWin(AL, {alerts:'promo'}); SY.setShow(AL, 'set'); AL.hidden=false; AL.querySelector('.sy-alwin').focus(); };   // 사이드바 설정 창 (헌법 열둘)
  AL.querySelector('.win-x').onclick = alClose;
    $('#alOn').addEventListener('change', ()=>{ alDirty(); alList(); });
  document.addEventListener('sy-who', e=>{ if(e.detail.ds.alown==null || AL.hidden) return; alOwn=e.detail.list.join(', '); alPaintOwn(); alDirty(); alList(); });
  ALS.onclick = async () => { const on=$('#alOn').checked, raw=alGetM(), M=alParse(raw.join(','));
    if(M.length!==raw.length){ alErr('같은 달을 두 번 골랐습니다.'); return; }
    if(alSnap()===alBase){ alClose(true); return; }
    ALS.disabled=true;
    try{ alItems=(await SY.list()).items||[]; const it=alItems.find(x=>x.id===CMID && !x.deleted), h=alHist(), now=new Date().toISOString(), me=user.name||'';
      const months=M.join(', '), owner=SY.names(alOwn).join(', '), rules=(Array.isArray(h.rules)?h.rules:[]).map(r=>({...r})), i=rules.findIndex(r=>r.id==='promo');
      const nr={...(i>=0 ? rules[i] : {id:'promo', sys:1}), on, months, owner}; if(i>=0) rules[i]=nr; else rules.push(nr);
      const what=`기업 프로모션 알림 ${on?'켜짐':'꺼짐'} · ${months}달 전 · 기본 담당 ${owner||'없음'} (기업 프로모션 화면)`;
      const item={...(it||{}), id:CMID, callType:(it&&it.callType)||CMTYPE, saved:(it&&it.saved)||now, takenBy:(it&&it.takenBy)||me, owner:'', summary:`공통 업무 알림 · ${what}`.slice(0,120),
        history:JSON.stringify({...h, rules, log:[...(h.log||[]), {at:now, by:me, what}].slice(-200)})};
      delete item.date; delete item.org;
      await SY.call({action:'put', item}); SY.live.post({t:'put', item});
      const k=alItems.findIndex(x=>x.id===CMID); if(k>=0) alItems[k]=item; else alItems.push(item);
      alClose(true); alBtnText(); toast('저장했습니다.'); }
    catch(e){ alErr(e.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다: '+(e.code||e.message)); }
    finally{ ALS.disabled=false; } };
  // ---- 과업 담당 → 이 줄의 담당자 (2026-12-01 · 운영팀 요청 「나의 할일에서 담당자가 지정되면 그걸 받아서 담당자로 기록」) ----
  //  만료 알림(공통 업무 promo · 열쇠 「줄 id|m2」)을 첫 화면에서 배정하거나(js/commonmgr.js cmwOk) 담당을 바꾸면(dwSave) 그 개인 업무(d.cm.id = 'promo')의 담당(SY.ownersOf)이 정해짐
  //  → 이 화면을 열 때(· 다른 창에서 돌아올 때) 그 담당을 줄의 owner 에 적고 수정 기록에 남김 (ownerAt = 과업에서 담당을 정한 때 · ownerTask = 그 과업 id). 이미 배정해 둔 예전 과업도 같은 길로 들어옴
  //  부딪히면 나중에 정한 쪽: 표에서 담당자를 고치면 ownerAt = 그때 → 그보다 앞서 정한 과업 담당으로 덮지 않음 · 과업 담당을 그 뒤에 또 바꾸면 그것이 들어옴
  //  과업 담당을 정한 때 = 배정한 때(d.cm.at) · 과업 기록의 「담당 변경 …」 가운데 늦은 것. 한 줄에 과업이 둘(2달 전 · 1달 전)이면 늦게 정한 쪽. 배정을 되돌려도 적어 둔 담당자는 그대로(표에서 고침)
  const taskOwners = items => { const m={};
    (items||[]).forEach(it=>{ if(it.deleted || it.callType!==OPS_TYPES.task) return; const o=opsParse(it), d=o && o.d, c=d && d.cm; if(!c || c.id!=='promo') return;
      const L=SY.ownersOf(d, it); if(!L.length) return; let at=String(c.at||it.saved||'');
      (o.log||[]).forEach(g=>{ if(/^담당 변경/.test(String(g.what||'')) && String(g.at||'')>at) at=String(g.at); });
      (c.keys||[]).forEach(k=>{ const rid=String(k).split('|')[0]; if(rid && (!m[rid] || at>m[rid].at)) m[rid]={L, at, task:it.id}; }); });
    return m; };
  const ownNeed = (r, t) => !!t && t.at>String(r.ownerAt||'') && SY.names(r.owner).join(',')!==t.L.join(',');
  let ownBusy=false, ownFirst=true;
  async function ownSync(){ if(ownBusy || !T || !user.name) return; ownBusy=true;
    try{ const TO=taskOwners((await SY.list()).items), need=T.data().rows.filter(r=>ownNeed(r, TO[r.id])); if(!need.length) return;
      const what=`담당자 (나의 할일 과업): ${need.map(r=>`${nameOf(r)} ${SY.names(r.owner).join(', ')||'없음'} → ${TO[r.id].L.join(', ')}`).join(' · ')}`.slice(0,120);
      await T.change(d=>{ let n=0; d.rows.forEach(x=>{ const t=TO[x.id]; if(!ownNeed(x, t)) return; x.owner=t.L.join(', '); x.ownerAt=t.at; x.ownerTask=t.task; n++; }); return n ? d : null; }, what); }
    catch(_){}   // 못 받았으면 다음에 열 때 다시
    finally{ ownBusy=false; } }
  document.addEventListener('visibilitychange', ()=>{ if(document.visibilityState==='visible') ownSync(); });   // 첫 화면 · 나의 할일에서 담당을 바꾸고 돌아오면
  T = syTable({ id:'promodb', type:'기업프로모션', cols:COLS, seed:SEED, nameKey:'name',
    afterRender:draw, toast, ask, onData:()=>{ if(ownFirst && !GUEST){ ownFirst=false; setTimeout(ownSync, 0); SY.list().then(j=>{ alItems=j.items||[]; alBtnText(); }).catch(()=>{}); } },
    el:{table:'#tbl', q:'#q', st:'#st', sum:'#sum'} });
})();
