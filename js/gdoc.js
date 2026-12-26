// 단체관람 안내서 · 서약서 화면 (gdoc.html · 2026-12-19 · 문서 허브 · 로그인 없이 예약 전용 링크): 글(js/gdoc-text.js) + 그 예약의 방문 정보 → 안내서 「다 읽었습니다」 · 서약서 서명 · PDF 저장(인쇄)
// ===== 단체관람 문서 =====
//  주소 gdoc.html?d=guide|pledge&t=열쇠(24자) · &v=1 = 직원 보기(문서 허브의 ↗ · 체크 · 서명 칸 없이 상태만)
//  서버: gdocGet(방문 정보 · 상태 · 서명 그림) · gdocRead(안내서 열람 완료 · 처음 한 번) · gdocSign(서약서 서명 · 한 번) — 열쇠가 틀리면 bad_link 만 옴
//  안내서를 「다 읽었습니다」 체크 없이 나가려 하면: 뒤로 가기 = 이 화면의 창 · 탭 닫기 · 새로 고침 = 브라우저의 「나가시겠습니까」 창
//  서명: 칸에 마우스 · 손가락으로 쓰기(쓰는 동안 화면이 움직이지 않음) 또는 서명 이미지 첨부(png · jpg · 800px 로 줄여 보냄)
//  올린 그림 주소 → 화면에 넣을 주소 (진짜 서버 = 그대로) · 가짜 DB(localhost ?mock)에서 올린 파일(…/cf/file/<id>)은 브라우저 안 서버라 열리지 않음 → 브라우저 안 DB 의 내용으로 (시험할 때만 · 2026-12-24)
window.GD_SRC = u => { const m = typeof u==='string' && /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && window.SY_CF && SY_CF.sql && u.match(/\/cf\/file\/(f[A-Za-z0-9]+)$/); if(!m) return u;
  try{ const f=SY_CF.sql('SELECT mime FROM files WHERE id=?', [m[1]])[0], d=SY_CF.sql('SELECT data FROM file_chunks WHERE id=? ORDER BY n', [m[1]]).map(r=>r.data).join(''); return f && d ? `data:${f.mime};base64,${d}` : u; }catch(_){ return u; } };
(function(){
  const $ = id => document.getElementById(id), esc = SY.esc, Q = new URLSearchParams(location.search);
  const G0 = window.SY_GD || {}, D = ({guide:'guide', pledge:'pledge'})[G0.d || Q.get('d')] || '', T = String(G0.t || Q.get('t')||'').toLowerCase(), PV = !G0.t && Q.get('pv')==='1', EDIT = !G0.t && Q.get('edit')==='1', STAFF = !G0.t && (Q.get('v')==='1' || PV || EDIT);
  let RENT = Q.get('r')==='1';   // 대관 예약의 문서 (대관고객 응대 · 2026-12-26 · 편집기 · 미리 보기는 &r=1 · 고객 링크는 서버 gdocGet 의 rent) — 처음 글 = js/gdoc-text.js 의 rguide · rpledge
  const TK = () => (RENT && GDOC_TEXT['r'+D]) ? 'r'+D : D;   // 짧은 링크(서버 /g · /p)는 서버가 SY_GD 로 넣어 줌
  //  PV = 미리 보기(gdoc.html?d=…&pv=1 · 단체 화면 「안내서 관리」 · 「서약서 관리」 의 「PDF 미리보기」 · 저장 전 글 + 보기 예약) · EDIT = 그 창 안 편집기(js/gdocedit.js 가 그림 · 2026-12-23) — 둘 다 서버를 부르지 않음
  let TX = D ? GDOC_TEXT[TK()] : null; const main = $('gdMain');   // 글 = 단체 화면 「안내서 관리」 · 「서약서 관리」 에서 고친 것(서버 gdocGet 의 doc) · 없으면 js/gdoc-text.js 그대로 · 서명한 서약서는 서명할 때의 글 (2026-12-23)
  let INFO = {}, ST = {}, SIG = '', OWN = null, read = false, left = false, CAT = null, NAMES = null;   // CAT = 품목 자료(예약 신청서 관리 이름) · NAMES = 방문 정보 표 이름 설정 (서버 gdocGet names)
  const catGet = () => SY.quote.get().then(j=>(j && j.data)||null).catch(()=>null);   // OWN = 영업 담당자 {name, phone 「A, B」} (서버 gdocGet own · 멤버관리 연락처 · 2026-12-19)
  const MSG = { bad_link:`링크가 올바르지 않습니다. 받으신 링크를 다시 열거나 사유원 대표전화(${GDOC_ORG.tel})로 연락해 주세요.`, busy:'요청이 많아 잠시 받을 수 없습니다. 잠시 후 다시 눌러 주세요.',
    need_name:'인솔 책임자 성함을 넣어 주세요.', need_sign:'서명을 해 주세요.', bad_sign:'서명 그림을 읽지 못했습니다. 다시 써 주시거나 다른 이미지를 골라 주세요.',
    too_big:'서명 이미지가 너무 큽니다. 더 작은 이미지를 골라 주세요.', already:'이미 서명하신 서약서입니다.', net:'보내지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요.' };
  const pad2 = n => String(n).padStart(2,'0');
  const dayK = ymd => { const x=new Date(ymd+'T00:00:00'); return isNaN(x) ? '' : `${x.getFullYear()}년 ${x.getMonth()+1}월 ${x.getDate()}일 (${'일월화수목금토'[x.getDay()]})`; };
  const atK = s => { const x=new Date(s); return isNaN(x) ? '' : `${dayK(SY.ymd(x))} ${pad2(x.getHours())}:${pad2(x.getMinutes())}`; };
  const fill = s => String(s||'').replace(/\{(결제기한|답사기한|대표번호|전화시간|단체명)\}/g, (_, k) =>
    k==='결제기한' ? (+GDOC_DUE.pay>0 ? `방문일 ${+GDOC_DUE.pay}일 전까지` : '사유원 담당자가 안내한 날까지')
    : k==='답사기한' ? (+GDOC_DUE.tour>0 ? `답사 예정일 ${+GDOC_DUE.tour}일 전까지` : '사유원 담당자가 안내한 날까지')
    : k==='대표번호' ? GDOC_ORG.tel : k==='전화시간' ? GDOC_ORG.telHours : (INFO.org || '____________'));
  const txt = s => esc(fill(s)).replace(/\n/g, '<br>');
  //  대관 안내서의 「대관 목적 · 대관 일시 · 집결 장소 · 사용 장소 · 대기실 · 예정 인원 · 차량」 줄 = 대관고객 응대 예약 내용의 같은 이름 칸(서버 info.rg · 비면 이 글 그대로 · 2026-12-26)
  const RG_K = {'대관 목적':'purpose', '대관 일시':'time', '집결 장소':'meet', '사용 장소':'place', '대기실':'wait', '예정 인원 · 차량':'pv'};
  const li = s => { const t=fill(s), m=t.match(/^([^:：]{1,24})[:：]\s+([\s\S]+)$/); if(!m) return esc(t);
    const k = RENT && INFO && INFO.rg ? RG_K[m[1].trim()] : ''; if(k && !INFO.rg[k]) return null;   // 예약 내용의 그 칸이 비어 있으면 그 줄은 안내서에 적지 않음 (2026-12-27 운영팀 「비어있으면 안내서에 안 적히는 걸로」 · 예약 없이 보는 편집 · 미리 보기는 처음 글 그대로)
    const v = k ? INFO.rg[k] : m[2]; return `<b>${esc(m[1])}</b>: ${esc(v)}`; };
  const list = (arr, tag) => { const h = arr.map((x, i) => { if(Array.isArray(x)) return ''; const h=li(x); return h===null ? '' : `<li>${h}${Array.isArray(arr[i+1]) ? list(arr[i+1], 'ul') : ''}</li>`; }).join(''); return h ? `<${tag}>${h}</${tag}>` : ''; };

  // ---------- 방문 정보 표 (안내서 01 · 예약에서 채움) ----------
  //  이름은 SY_GINFO (안내서 관리 › 방문 정보 표 · 예약 신청서 관리 이름 · 2026-12-24) — 「이름: 수 (더 알릴 것)」
  //  대관 예약 (2026-12-26): 업체명 · 대관 일시(입장 ~ 퇴장) · 예정 인원 · 대관 프로그램 · 사유원 담당자
  function rentInfo(){ const I=INFO, row = (k, v) => `<tr><th scope="row">${esc(k)}</th><td>${v}</td></tr>`, P=[...(I.rprogs||[]).filter(p=>p!=='기타'), ...((I.rprogs||[]).includes('기타') ? [I.rpetc ? '기타('+I.rpetc+')' : '기타'] : [])];
    return `<table class="gd-info"><tbody>${row('업체명', esc(I.org||'-'))}${row('대관 일시', I.date ? esc(dayK(I.date) + (I.tin ? `  ${I.tin}${I.tout ? ' ~ '+I.tout : ''}` : '')) : '미정')}${row('예정 인원', I.people ? `${esc(I.people)}명` : '미정')}${row('대관 프로그램', P.length ? P.map(esc).join(', ') : '-')}
      ${row('사유원 담당자', OWN ? `${esc(OWN.name)}(${ownTels()})<br>대표전화 ${telA(GDOC_ORG.tel)}` : `${I.owner ? `${esc(I.owner)}(${telA(GDOC_ORG.tel)})` : `대표전화 ${telA(GDOC_ORG.tel)}`}`)}</tbody></table>`; }
  function infoTable(){ if(RENT) return rentInfo();
    const I=INFO, N=SY_GINFO.namer(CAT, NAMES), par = a => { a=a.filter(Boolean); return a.length ? ` (${a.join(', ')})` : ''; };
    const meals=(I.meals||[]).map(m=>`${N.item(m.k, m.name)}: ${m.n}명`);
    if(I.mabang) meals.push(`${N.item('mabang', '몽몽마방')}: ${I.mabang.n ? I.mabang.n+'명' : '신청'}${par([I.mabang.time && '시간: '+I.mabang.time, I.mabang.menu && '메뉴: '+N.menu(I.mabang.menu)])}`);
    const progs=(I.progs||[]).map(p=>{ const n = p.n && (p.unit==='명' || p.unit==='시간') ? p.n+p.unit : '', x = par([p.time && '시간: '+p.time, p.crs && '출발지: '+N.place(p.crs), p.plc && '장소: '+N.place(p.plc)]);
      return N.item(p.k, p.name) + (n ? ': '+n+x : x || ': 신청'); });
    if(+I.coupon>0) progs.push(`${N.item('gaga', '음료쿠폰(가가빈빈)')}: ${I.coupon}장`);
    const lines = a => a.length ? a.map(esc).join('<br>') : '없음';
    const row = (k, v) => N.off(k) ? '' : `<tr><th scope="row">${esc(N.row(k))}</th><td>${v}</td></tr>`;
    return `<table class="gd-info"><tbody>${row('org', esc(I.org||'-'))}
      ${row('date', I.date ? esc(dayK(I.date) + (I.tin ? `  ${I.tin} 입장` : '')) : '미정')}
      ${row('people', I.people ? `${esc(I.people)}명 (인솔 책임자 포함)` : '미정')}
      ${row('gate', esc(N.gate()))}${row('meal', lines(meals))}${row('prog', lines(progs))}
      ${row('owner', OWN ? `${esc(OWN.name)}(${ownTels()})<br>대표전화 ${telA(GDOC_ORG.tel)}` : `${I.owner ? `${esc(I.owner)}(${telA(GDOC_ORG.tel)})` : `대표전화 ${telA(GDOC_ORG.tel)}`}`)}</tbody></table>`;   // 영업 담당자 연락처 = 멤버관리 연락처 (없으면 예전처럼 대표전화)
  }
  function block(b){
    if(b.pb) return '<div class="gd-pb"></div>';   // 쪽 나눔 (인쇄 · PDF 에서 다음 쪽으로 · 화면에는 안 보임 · 2026-12-23)
    if(b.info) return infoTable();
    if(b.h) return `<h3>${txt(b.h)}</h3>`;
    if(b.p) return `<p>${txt(b.p)}</p>`;
    if(b.b) return `<p><b>${txt(b.b)}</b></p>`;
    if(b.box) return `<div class="gd-box">${txt(b.box)}</div>`;
    if(b.note) return `<p class="gd-note">※ ${txt(b.note)}</p>`;
    if(b.ul) return list(b.ul, 'ul');
    if(b.ol) return list(b.ol, 'ol');
    if(b.img){ const w=Math.round(+b.w); return `<figure class="gd-fig"><img src="${esc(GD_SRC(b.img))}" alt="${esc(b.alt||'')}"${w>=20 && w<100 ? ` style="width:${w}%"` : ''}></figure>`; }   // w = 그림 너비 % (편집기에서 고름 · 2026-12-23)
    if(b.visit) return visitLink(b);
    if(b.link && b.test && typeof SY_TEST_SITE!=='undefined' && SY_TEST_SITE) b=Object.assign({}, b, b.test);   // 테스트 사이트 · go-test = 테스트 쪽 주소 · QR (요청서 짧은 링크 · 2026-12-19)
    if(b.link) return linkBox(b.label, b.link, b.qr);
    if(b.table) return `<div class="gd-tw"><table class="gd-tbl"><thead><tr>${b.table[0].map(c=>`<th>${txt(c)}</th>`).join('')}</tr></thead><tbody>${b.table.slice(1).map(r=>`<tr>${r.map(c=>`<td>${txt(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    return '';
  }
  //  사전답사 신청 링크 + QR (안내서 02 · 2026-12-19 운영팀 「안내서에 사전답사 부분에 사전답사 신청 링크랑 qr코드」 · 워드 「사유원 단체관람 안내서_261217」의 자리 · 모양 그대로)
  //   링크 = 그 예약의 고객 사전답사 신청서 — 짧은 링크로 연 안내서(/g/열쇠)는 같은 서버의 /v/열쇠 · 사이트 주소 · 직원 보기는 visit.html?t=열쇠
  //   QR 은 화면 안에서 만듦(js/qr.js · 외부 서비스 없음) · PDF 저장(인쇄)에도 찍힘
  //   2026-12-23 운영팀 「사전 답사 신청 링크는 go.sayuwon 링크로」 — 사이트 주소로 연 안내서(직원 보기 · PDF)도 링크 서버(go · go-test) /v/열쇠 · 이 컴퓨터의 시험용 모드만 사이트 주소
  const GO_V = (typeof SY_MOCK_ON!=='undefined' && SY_MOCK_ON) || typeof SY_HOST==='undefined' || typeof SY_CF_SUBS==='undefined' ? '' : `https://${SY_HOST.name==='sayuwon-api-test' ? 'go-test' : 'go'}.${SY_CF_SUBS[SY_CF_SUBS.length-1]}.workers.dev`;   // 새 계정(sayuwon)의 링크 서버 — 예전 계정의 go 는 없음
  const visitUrl = () => G0.t ? `${location.origin}/v/${T}` : GO_V ? `${GO_V}/v/${T}` : new URL(`visit.html?t=${T}`, location.href).href;
  //  링크 · QR 상자 한 부품 (2026-12-24 운영팀 「안내서에 새로운 링크와 qr 코드를 넣을 수 있도록」): 왼쪽 굵은 제목 · 그 아래 주소 / 오른쪽 QR = 적은 주소로 화면 안에서 만듦(js/qr.js)
  //   사전답사 상자(visit)도 같은 부품 — 주소만 저절로(visitUrl · go 링크) · 예전에 고른 QR 그림(qr)은 QR 을 만들 수 없을 때만
  //   QR 그림을 올렸거나(편집기 QR 칸 · /file/…) 예전 글에 QR 그림이 있으면 그 그림 · 없으면 주소로 만듦 (2026-12-24 「qr 코드를 업로드할 수 있도록」)
  //   2026-12-24 저녁 「링크가 바뀌면 qr 도 · 서식을 다 동일하게」: 저장소의 예전 QR 그림(img/gdoc/…)은 쓰지 않고 늘 주소로 만듦 — 올린 QR(/file/…)만 그 그림
  function linkBox(label, u, img, cls){ let qr = img && /\/file\/f/.test(img) ? `<img src="${esc(GD_SRC(img))}" alt="${esc(label||'')} QR 코드">` : '';
    if(!qr) try{ qr = typeof SY_QR!=='undefined' && u ? SY_QR.svg(u, {label:`${label||'링크'} QR 코드`, cls:'gd-qr'}) : ''; }catch(_){ qr=''; }
    return `<div class="gd-link${cls ? ' '+cls : ''}"><div><b>${esc(label||'')}</b><a href="${esc(u)}" target="_blank" rel="noopener">${esc(u)}</a></div>${qr}</div>`; }
  function visitLink(b){ return linkBox(b.label, visitUrl(), '', 'gd-visit')
      + `<p>궁금하신 점은 사유원 대표전화(${telA(GDOC_ORG.tel)})${OWN ? ` 또는 영업 담당자 ${esc(OWN.name)}(${ownTels()})에게` : '로'} 연락 주세요.</p>`; }   // 문의 (2026-12-19 운영팀 「대표전화 혹은 영업담당자에게 연락」)
  const telA = p => `<a href="tel:${esc(String(p).replace(/[^\d+]/g,''))}">${esc(p)}</a>`;
  const ownTels = () => String((OWN||{}).phone||'').split(/\s*,\s*/).filter(Boolean).map(telA).join(', ');
  //  서약서 맨 아래 서약일 · 단체명 · 인솔 책임자(서명) — 아직 서명 전(고객 보기)이면 인솔 책임자 칸에서 바로 이름 · 서명을 쓰고 제출 (2026-12-19 운영팀 「인솔책임자 칸을 따로 만들지 말고 저기 위에 바로」)
  //  서명한 뒤 = 이름 + 「(서명)」 글자 위에 겹친 서명 그림(도장처럼 · 인쇄 · PDF 도 같게)
  //  서약일 (2026-12-23 운영팀 「접속한 날로 자동 · 원하면 수정 · 서명 안 하고 껐다 다시 접속하면 다시 접속한 날」) — 서명 전에는 이 화면을 연 날(저장하지 않음 · 다시 열면 그날) · 날짜 칸으로 고칠 수 있음 · 서명하면 그 날을 함께 보냄
  let SDATE = '';
  function signTable(){
    const p=ST.pledge, inPlace = !p && !STAFF; if(inPlace && !SDATE) SDATE=SY.ymd(new Date());
    return `<div class="gd-box gd-oath">${txt(TX.oath)}</div>
      <table class="gd-info gd-signt"><tbody><tr><th scope="row">서약일</th><td>${p ? esc(dayK(p.date || SY.ymd(new Date(p.at)))) : inPlace ? `<span class="gd-sdbox"><input type="date" id="gdSDate" value="${esc(SDATE)}" aria-label="서약일"></span><span class="gd-sdp" id="gdSDateP">${esc(dayK(SDATE))}</span>` : '20____년 ____월 ____일'}</td></tr>
      <tr><th scope="row">${RENT ? '업체명' : '단체명'}</th><td>${esc(INFO.org||'')}</td></tr>
      <tr><th scope="row">인솔 책임자</th><td>${inPlace ? signIn() : `<div class="gd-signer"><span>${p ? esc(p.name) : ''}</span><span class="gd-sigslot"><i>(서명)</i>${p && SIG ? `<img src="${esc(SIG)}" alt="서명">` : ''}</span></div>`}</td></tr></tbody></table>
      <p class="gd-to">${esc(TX.to)}</p>`;
  }
  function render(){
    document.title = `${TX.title}${INFO.org ? ' · '+INFO.org : ''}`;
    $('gdCrumb').textContent = RENT ? (D==='guide' ? '대관 사전 안내' : '대관 서약서') : D==='guide' ? '단체관람 안내서' : '단체관람 서약서';
    $('gdPdf').hidden = false;
    main.innerHTML = `${stat()}<article class="gd-doc" id="gdDoc">
      <header class="gd-dh"><div class="gd-han">${esc(GDOC_ORG.han)}</div><h1>${esc(TX.title)}</h1>${TX.en ? `<div class="gd-en">${esc(TX.en)}</div>` : ''}</header>
      ${!String(TX.lead||'').trim() ? '' : D==='pledge' ? `<div class="gd-box gd-lead">${txt(TX.lead)}</div>` : `<p class="gd-lead">${txt(TX.lead)}</p>`}
      ${TX.sections.map(s=>`<section class="gd-sec">${s.title || s.no ? `<h2><span class="gd-no">${esc(s.no)}</span>${esc(s.title)}</h2>` : ''}${s.blocks.map(block).join('')}</section>`).join('')}
      ${D==='pledge' ? signTable() : ''}
      <footer class="gd-ft"><b>${esc(GDOC_ORG.name)} ${esc(GDOC_ORG.han)}</b><span>${esc(GDOC_ORG.addr)} · ${esc(GDOC_ORG.tel)} · ${esc(GDOC_ORG.mail)}</span></footer>
    </article>${STAFF ? '' : act()}`;
    if(!STAFF) bindAct();
  }
  //  직원 보기: 맨 위 상태 한 줄
  function stat(){
    if(!STAFF || PV || EDIT) return '';
    const s = D==='guide' ? (ST.guide ? `열람 완료 · ${atK(ST.guide.at)}` : '미열람') : (ST.pledge ? `서명 완료 · ${atK(ST.pledge.at)}` : '미서명');
    return `<p class="gd-stat${(D==='guide' ? ST.guide : ST.pledge) ? ' on' : ''}">${esc(s)}</p>`;
  }

  // ---------- 안내서: 다 읽었습니다 ----------
  function act(){
    if(D==='guide') return `<section class="gd-act" id="gdAct"><label class="gd-chk"><input type="checkbox" id="gdRead"${read ? ' checked disabled' : ''}><span>안내서를 끝까지 모두 읽었습니다</span></label>
      <p class="gd-done" id="gdReadAt">${read && ST.guide ? `확인했습니다 · ${esc(atK(ST.guide.at))}` : ''}</p><p class="gd-err" id="gdErr" role="alert"></p></section>`;
    if(ST.pledge) return `<section class="gd-act"><p class="gd-done">서명했습니다 · ${esc(atK(ST.pledge.at))}</p></section>`;
    return '';   // 서명 전에는 표의 인솔 책임자 칸에서 (signIn)
  }
  //  서약서 인솔 책임자 칸 안의 이름 · 서명 · 제출 (인쇄 · PDF 에는 빠짐)
  function signIn(){
    return `<div class="gd-signin" id="gdAct">
      <input id="gdName" type="text" maxlength="30" autocomplete="name" placeholder="성함" aria-label="인솔 책임자 성함">
      <div class="sy-seg gd-seg" role="group" aria-label="서명 방법"><button type="button" aria-pressed="true" data-m="draw">직접 쓰기</button><button type="button" aria-pressed="false" data-m="img">서명 이미지 첨부</button></div>
      <div class="gd-pad" id="gdPadBox"><canvas id="gdPad" aria-label="서명 칸"></canvas><span class="gd-padph" id="gdPadPh">(서명)</span><button type="button" class="btn sm gd-clear" id="gdClear">지우기</button></div>
      <div class="gd-imgbox" id="gdImgBox" hidden><label class="btn">이미지 고르기<input type="file" id="gdFile" accept="image/png,image/jpeg" hidden></label><img id="gdImgPrev" alt="첨부한 서명" hidden></div>
      <p class="gd-err" id="gdErr" role="alert"></p>
      <button type="button" class="btn primary gd-send" id="gdSend">서명 제출</button></div>`;
  }
  function bindAct(){
    if(D==='guide'){ const c=$('gdRead'); if(!c || read) return;
      c.addEventListener('change', async ()=>{ if(!c.checked) return; c.disabled=true; $('gdErr').textContent='';
        try{ const r=await SY.callRaw({action:'gdocRead', t:T}); if(!r || !r.ok) throw Object.assign(new Error(r && r.error), {code:r && r.error});
          read=true; ST.guide={at:r.at}; $('gdReadAt').textContent=`확인했습니다 · ${atK(r.at)}`; }
        catch(x){ c.checked=false; c.disabled=false; $('gdErr').textContent=MSG[x && x.code] || MSG.net; } });
      return; }
    if(ST.pledge || !$('gdPad')) return;
    { const sd=$('gdSDate'); if(sd){ SY.dateBox(sd, {bad:m=>{ $('gdErr').textContent=m; }}); sd.addEventListener('change', ()=>{ if(/^\d{4}-\d{2}-\d{2}$/.test(sd.value)){ SDATE=sd.value; const pp=$('gdSDateP'); if(pp) pp.textContent=dayK(SDATE); } }); } }
    signBind();
  }

  // ---------- 서약서: 서명 (직접 쓰기 · 이미지) ----------
  let mode='draw', drawn=false, imgData='', imgMime='';
  function signBind(){
    const pad=$('gdPad'), box=$('gdPadBox'), ink=getComputedStyle(document.documentElement).getPropertyValue('--ink').trim() || '#000';
    let ctx=null, drawing=false, last=null, w=0;
    const size = () => { const r=pad.getBoundingClientRect(); if(!r.width || Math.round(r.width)===w) return; w=Math.round(r.width);
      const keep = drawn ? pad.toDataURL() : '', dpr=Math.max(1, Math.min(3, window.devicePixelRatio||1));
      pad.width=Math.round(r.width*dpr); pad.height=Math.round(r.height*dpr); ctx=pad.getContext('2d'); ctx.setTransform(dpr,0,0,dpr,0,0);
      ctx.lineCap='round'; ctx.lineJoin='round'; ctx.lineWidth=2.6; ctx.strokeStyle=ink; ctx.fillStyle=ink;
      if(keep){ const im=new Image(); im.onload=()=>ctx.drawImage(im, 0, 0, r.width, r.height); im.src=keep; } };
    size(); window.addEventListener('resize', size);
    const pt = e => { const r=pad.getBoundingClientRect(); return {x:e.clientX-r.left, y:e.clientY-r.top}; };
    const mark = () => { if(!drawn){ drawn=true; $('gdPadPh').hidden=true; } $('gdErr').textContent=''; };
    pad.addEventListener('pointerdown', e=>{ if(e.button>0) return; e.preventDefault(); size(); try{ pad.setPointerCapture(e.pointerId); }catch(_){}
      drawing=true; last=pt(e); ctx.beginPath(); ctx.arc(last.x, last.y, 1.3, 0, Math.PI*2); ctx.fill(); mark(); });
    pad.addEventListener('pointermove', e=>{ if(!drawing) return; e.preventDefault();
      (()=>{ const c=e.getCoalescedEvents ? e.getCoalescedEvents() : []; return c && c.length ? c : [e]; })().forEach(ev=>{ const p=pt(ev); ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke(); last=p; }); });
    ['pointerup','pointercancel','lostpointercapture'].forEach(n=>pad.addEventListener(n, ()=>{ drawing=false; }));
    pad.addEventListener('touchmove', e=>e.preventDefault(), {passive:false});   // 쓰는 동안 화면이 움직이지 않게 (touch-action 을 모르는 기기)
    $('gdClear').onclick = () => { if(ctx){ ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,pad.width,pad.height); ctx.restore(); } drawn=false; $('gdPadPh').hidden=false; };
    $('gdAct').querySelector('.gd-seg').addEventListener('click', e=>{ const b=e.target.closest('[data-m]'); if(!b) return; mode=b.dataset.m;
      $('gdAct').querySelectorAll('.gd-seg [data-m]').forEach(x=>x.setAttribute('aria-pressed', String(x===b)));
      box.hidden = mode!=='draw'; $('gdImgBox').hidden = mode!=='img'; $('gdErr').textContent=''; if(mode==='draw'){ w=0; size(); } });
    $('gdFile').addEventListener('change', e=>{ const f=e.target.files && e.target.files[0]; e.target.value=''; if(!f) return;
      if(!/^image\/(png|jpeg)$/.test(f.type)){ $('gdErr').textContent='png · jpg 이미지만 첨부할 수 있습니다.'; return; }
      if(f.size>15*1024*1024){ $('gdErr').textContent=MSG.too_big; return; }
      const url=URL.createObjectURL(f), im=new Image();
      im.onload=()=>{ const k=Math.min(1, 800/Math.max(im.naturalWidth, im.naturalHeight)), c=document.createElement('canvas');
        c.width=Math.max(1, Math.round(im.naturalWidth*k)); c.height=Math.max(1, Math.round(im.naturalHeight*k));
        const x=c.getContext('2d'); if(f.type==='image/jpeg'){ x.fillStyle='#fff'; x.fillRect(0,0,c.width,c.height); } x.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        imgMime = f.type==='image/png' ? 'image/png' : 'image/jpeg'; imgData = c.toDataURL(imgMime, .85);
        const pv=$('gdImgPrev'); pv.src=imgData; pv.hidden=false; $('gdErr').textContent=''; };
      im.onerror=()=>{ URL.revokeObjectURL(url); $('gdErr').textContent=MSG.bad_sign; };
      im.src=url; });
    $('gdSend').onclick = () => {
      const name=$('gdName').value.trim(), err=$('gdErr');
      if(!name){ err.textContent=MSG.need_name; $('gdName').focus(); return; }
      const data = mode==='draw' ? (drawn ? padPng(pad) : '') : imgData;
      if(!data){ err.textContent=MSG.need_sign; return; }
      pop('서명을 제출할까요?', '제출한 뒤에는 고칠 수 없습니다.', [{label:'취소'}, {label:'제출', primary:true, fn:()=>send(name, data)}]);
    };
  }
  //  쓴 서명만 잘라 (빈 곳 빼고 · 너비 600 까지) png 로
  function padPng(pad){
    const W=pad.width, H=pad.height, px=pad.getContext('2d').getImageData(0,0,W,H).data;
    let x0=W, y0=H, x1=-1, y1=-1;
    for(let y=0; y<H; y+=2) for(let x=0; x<W; x+=2) if(px[(y*W+x)*4+3]>20){ if(x<x0) x0=x; if(x>x1) x1=x; if(y<y0) y0=y; if(y>y1) y1=y; }
    if(x1<0) return '';
    const m=12; x0=Math.max(0,x0-m); y0=Math.max(0,y0-m); x1=Math.min(W,x1+m); y1=Math.min(H,y1+m);
    const k=Math.min(1, 600/(x1-x0)), c=document.createElement('canvas'); c.width=Math.max(1,Math.round((x1-x0)*k)); c.height=Math.max(1,Math.round((y1-y0)*k));
    c.getContext('2d').drawImage(pad, x0, y0, x1-x0, y1-y0, 0, 0, c.width, c.height);
    return c.toDataURL('image/png');
  }
  async function send(name, data){
    const b=$('gdSend'), err=$('gdErr'); b.disabled=true; b.textContent='보내는 중…'; err.textContent='';
    try{ const r=await SY.callRaw({action:'gdocSign', t:T, name, data, doc:TX, date:SDATE});   // 서명할 때 본 글을 함께 남김 (설정이 없을 때 · 있으면 서버가 저장된 글을 남김) if(!r || !r.ok) throw Object.assign(new Error(r && r.error), {code:r && r.error});
      ST.pledge={at:r.at, name, date:r.date||SDATE}; SIG=data; render(); const st=document.querySelector('.gd-signt'); if(st) st.scrollIntoView({block:'center'}); }
    catch(x){ if(x && x.code==='already'){ load(); return; } err.textContent=MSG[x && x.code] || MSG.net; b.disabled=false; b.textContent='서명 제출'; }
  }

  // ---------- 팝업 · 나가기 ----------
  function pop(title, msg, btns){ const M=$('gdPop'); $('gdPopT').textContent=title; $('gdPopMsg').textContent=msg;
    $('gdPopBtns').innerHTML = btns.map((b,i)=>`<button type="button" class="btn${b.primary ? ' primary' : ''}" data-i="${i}">${esc(b.label)}</button>`).join('');
    $('gdPopBtns').onclick = e=>{ const b=e.target.closest('button'); if(!b) return; M.hidden=true; const f=btns[+b.dataset.i].fn; if(f) f(); };
    M.hidden=false; M.querySelector('.gd-pop').focus(); }
  const unread = () => D==='guide' && !STAFF && !read && !left && !!TX && !!document.getElementById('gdRead');
  const toCheck = () => { const a=$('gdAct'); if(a) a.scrollIntoView({block:'center', behavior:'smooth'}); };
  const askUnread = onLeave => pop('안내서를 다 읽지 않으셨습니다', '끝까지 읽고 맨 아래 「안내서를 끝까지 모두 읽었습니다」를 체크해 주세요.', [{label:'그래도 나가기', fn:onLeave}, {label:'끝까지 읽기', primary:true, fn:toCheck}]);
  window.addEventListener('beforeunload', e=>{ if(unread()){ e.preventDefault(); e.returnValue=''; } });   // 탭 닫기 · 새로 고침 · 주소 바꾸기 = 브라우저 창
  window.addEventListener('popstate', ()=>{ if(!unread()){ history.back(); return; } history.pushState({gd:1}, '', location.href); askUnread(()=>{ left=true; history.go(-2); }); });   // 뒤로 가기
  document.addEventListener('keydown', e=>{ if(e.key!=='Escape') return; const z=document.querySelector('.man-zoom'); if(z){ z.remove(); return; } if(!$('gdPop').hidden) $('gdPop').hidden=true; });
  //  그림 크게 보기 (2026-12-19 운영팀 「이미지를 클릭하면 그것만 팝업으로 크게」): 문서 안 그림 · QR 을 누르면 그 그림만 어두운 바탕 가운데에 · 바깥 · × · Esc 로 닫힘 (모양 = 매뉴얼 그림과 같은 css/menu.css .man-zoom)
  //  편집기(EDIT · 안내서 관리 · 서약서 관리 창 안)에서는 띄우지 않음 — 그림을 누르는 것은 고르기 · 크기 조절이라서 (2026-12-24 운영팀 「안내서 관리 안에서 사진을 누르면 확대 되는 팝업 안 나오게」) · 고객 화면 · 미리보기(PV)는 그대로
  main.addEventListener('click', e=>{ if(EDIT) return; const im=e.target.closest('.gd-fig img, .gd-link img'); if(!im) return;
    const z=document.createElement('div'); z.className='man-zoom'; z.setAttribute('role','dialog'); z.setAttribute('aria-modal','true'); z.setAttribute('aria-label', im.alt || '그림 크게 보기');
    z.innerHTML='<img alt=""><button type="button" class="win-x" title="닫기" aria-label="닫기">×</button>'; z.firstChild.src=im.currentSrc || im.src; z.firstChild.alt=im.alt||'';
    z.onclick=()=>z.remove(); document.body.appendChild(z); });
  // ---------- PDF 저장 (브라우저 인쇄 → PDF) ----------
  //  카카오톡 · 네이버 앱 · 인스타그램 같은 앱 안 브라우저는 인쇄가 막혀 있어 눌러도 아무 일이 없음(2026-12-19 운영팀 「pdf 저장이 작동을 안 해」)
  //  → 그런 곳이면 인쇄를 부르지 않고 「다른 브라우저로 열기」(카카오톡 · 안드로이드) · 「링크 복사」 창 · 그 밖의 브라우저도 인쇄 창이 안 열렸으면 같은 창
  const UA = navigator.userAgent || '', KAKAO = /KAKAOTALK/i.test(UA), ANDROID = /Android/i.test(UA), IOS = /iPhone|iPad|iPod/i.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1);
  const INAPP = KAKAO || /NAVER\(inapp|Instagram|FBAN|FBAV|FB_IAB|Line\/|DaumApps|KAKAOSTORY|everytimeApp|BAND\/|; wv\)/i.test(UA);
  const outside = () => { const u=location.href; left=true; setTimeout(()=>{ left=false; }, 2000);
    location.href = KAKAO ? 'kakaotalk://web/openExternal?url='+encodeURIComponent(u) : 'intent://'+u.replace(/^https?:\/\//,'')+'#Intent;scheme=https;end'; };
  const copyLink = async () => { const ok=await SY.copy(location.href);
    pop(ok ? '링크를 복사했습니다' : '링크를 복사하지 못했습니다', ok ? `${IOS ? 'Safari' : 'Chrome'} 주소창에 붙여 넣어 열고 「PDF 저장」을 눌러 주세요.` : location.href, [{label:'확인', primary:true}]); };
  const noPrint = () => {
    const ext = INAPP && (KAKAO || ANDROID);
    pop('이 화면에서는 PDF 로 저장할 수 없습니다', ext ? '다른 브라우저로 열어 「PDF 저장」을 눌러 주세요.' : `링크를 복사해 ${IOS ? 'Safari' : 'Chrome'} 에서 열고 「PDF 저장」을 눌러 주세요.`,
      ext ? [{label:'링크 복사', fn:copyLink}, {label:'다른 브라우저로 열기', primary:true, fn:outside}] : [{label:'닫기'}, {label:'링크 복사', primary:true, fn:copyLink}]);
  };
  //  쪽 모양 규칙(css/gdoc.css html.gd-pr …)을 인쇄에도 — 한 곳에 적은 규칙을 인쇄용 묶음으로 옮겨 붙임(어느 브라우저 · 인쇄 방법이든 같게) · 편집기는 html.gd-pr 로 늘 켬 → 편집기의 쪽 나눔 = 인쇄 결과 (2026-12-23)
  (function(){ try{ const out=[]; for(const sh of document.styleSheets){ let rs; try{ rs=sh.cssRules; }catch(_){ continue; }
      for(const r of rs) if(r.selectorText && r.selectorText.includes('html.gd-pr')) out.push(r.cssText.replace(/html\.gd-pr /g, 'html ')); }
    if(out.length){ const st=document.createElement('style'); st.media='print'; st.textContent=out.join('\n'); document.head.appendChild(st); } }catch(_){} })();
  $('gdPdf').onclick = () => {
    if(INAPP){ noPrint(); return; }
    const t=document.title; let shown=false; const on=()=>{ shown=true; }, mq=window.matchMedia ? matchMedia('print') : null;
    window.addEventListener('beforeprint', on); if(mq && mq.addEventListener) mq.addEventListener('change', on);
    document.title=`${TX.file}${INFO.org ? ' - '+INFO.org : ''}`;
    let err=false; try{ window.print(); }catch(_){ err=true; }
    setTimeout(()=>{ window.removeEventListener('beforeprint', on); if(mq && mq.removeEventListener) mq.removeEventListener('change', on); document.title=t;
      if(err || (!shown && !IOS)) noPrint(); }, 1500);   // 아이폰 사파리는 인쇄 창이 늦게 떠 알림이 늦을 수 있어 막힌 경우(오류)만 봄
  };

  // ---------- 불러오기 ----------
  const fail = m => { main.innerHTML=`<section class="gd-act gd-fail"><h2>링크를 열 수 없습니다</h2><p>${esc(m).replace(GDOC_ORG.tel, telA(GDOC_ORG.tel))}</p></section>`; };   // 대표전화는 누르면 전화 (2026-12-21)
  async function load(){
    if(!TX || !/^([a-f0-9]{24}|[a-z0-9]{8})$/.test(T)){ fail(MSG.bad_link); return; }
    try{ const cp = D==='guide' ? catGet() : null, r=await SY.callRaw({action:'gdocGet', t:T, d:D});
      if(!r || !r.ok){ fail(r && r.error==='bad_link' ? MSG.bad_link : MSG.net); return; }
      if(r.rent && !RENT){ RENT=true; TX=GDOC_TEXT[TK()]; }   // 대관 예약의 링크 (2026-12-26)
      if(r.doc && typeof r.doc==='object' && Array.isArray(r.doc.sections)) TX = {...GDOC_TEXT[TK()], ...r.doc};
      INFO=r.info||{}; ST=r.state||{}; SIG=r.sig||''; OWN=r.own && r.own.phone ? r.own : null; NAMES=r.names||null; if(cp) CAT=await cp; read=!!ST.guide; render();
      if(unread() && !(history.state && history.state.gd)) history.pushState({gd:1}, '', location.href);
    }catch(_){ fail(MSG.net); }
  }
  //  보기 예약 (미리 보기 · 편집기) — 쪽 수가 실제와 비슷하게 흔한 줄 수로
  const SAMPLE = () => { const x=new Date(); x.setDate(x.getDate()+30); return { org:'', date:SY.ymd(x), tin:'10:00', people:30, meals:[{name:'식사', n:30}], progs:[{name:'프로그램', n:30, unit:'명'}] }; };
  const DRAFT = 'gde-draft:' + location.pathname.replace(/[^/]*$/, '') + TK();   // 대관은 rguide · rpledge (대관고객 응대 「관리」 의 미리보기)   // 「PDF 미리보기」 가 넘기는 저장 전 글 (같은 폴더의 단체 화면이 씀)
  if(EDIT && TX){ document.documentElement.classList.add('gd-pr'); INFO=SAMPLE();
    //  편집기도 열어 둔 예약의 내용으로 (열쇠 t 가 오면 · 2026-12-24) — 받으면 편집기에 「gd-info」 → 방문 정보 표만 다시 그림
    if(D==='guide' && /^([a-f0-9]{24}|[a-z0-9]{8})$/.test(T)) (async()=>{ try{ const r=await SY.callRaw({action:'gdocGet', t:T, d:D}); if(r && r.ok){ INFO=r.info||INFO; OWN=r.own && r.own.phone ? r.own : null; if(!CAT) CAT=await catGet(); window.dispatchEvent(new Event('gd-info')); } }catch(_){} })();
    window.GD_R = { D, K:TK(), rent:RENT, setNames:(c, n)=>{ CAT=c || CAT; NAMES=n; }, block, linkBox, signTable, fill, li, esc, setTX:x=>{ TX=x; } }; }
  else if(PV && TX){ INFO=SAMPLE(); try{ const x=JSON.parse(localStorage.getItem(DRAFT)||'null'); if(x && Array.isArray(x.sections)) TX={...GDOC_TEXT[TK()], ...x}; }catch(_){}
    //  열어 둔 예약의 열쇠가 오면(단체 화면 「PDF 미리보기」 · 2026-12-23) 그 예약의 내용(단체명 · 방문일 · 인원 · 담당)으로 — 글은 저장 전 글 그대로 · 서명 · 열람 상태는 보이지 않음(빈 서약서)
    if(/^([a-f0-9]{24}|[a-z0-9]{8})$/.test(T)){ (async()=>{ try{ const r=await SY.callRaw({action:'gdocGet', t:T, d:D}); if(r && r.ok){ INFO=r.info||INFO; OWN=r.own && r.own.phone ? r.own : null; NAMES=r.names||null; } }catch(_){} if(D==='guide') CAT=await catGet(); render(); })(); }
    else render(); }
  else load();
})();
