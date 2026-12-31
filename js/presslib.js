// 홍보 기자 리스트 · 사유원 기사 화면이 같이 쓰는 것 (2026-12-15) — 기사 구분 목록 · 기사 구분 「자동」 짐작 · 매체 구분 짐작 (예전에는 js/press.js · js/pressart.js 에 두 벌)
//  기사 구분 「자동」 = 아래 근거를 차례로 보아 처음 맞는 것 하나 (근거가 약하면 비워 둠 → 화면은 「AI 대기」 · 틀린 자동보다 AI 대기가 낫다):
//   ① 직위 · 소속에 부서 이름(문화부 · 여행레저팀 …)이 하나만 맞음  ② 같은 기자(이메일 · 휴대폰이 같은 다른 줄)의 기사 구분
//   ③ 같은 매체 기자들(절반 넘게 같은 구분)  ④ 매체 이름 표기 차이를 맞춘 뒤 같은 매체(2명 넘게 · 60% 넘게)
//   ⑤ 매체 이름에 든 낱말(트래블 · 패션 · 경제 …)이 하나만 맞음  ⑥ 같은 회사 메일 주소(네이버 · 지메일 같은 개인 메일은 빼고 · 2명 넘게 · 60% 넘게)
//  「확인 필요」 · 목록에 없는 구분은 근거로 치지 않음 · 짐작은 저장하지 않음(사람이 창에서 저장할 때만 저장)
const SY_PRESS = (function(){
  const BEATS = ['여행 · 레저','호텔 · 유통','문화 · 공연','미술 · 건축 · 디자인','라이프스타일 · 리빙','패션 · 뷰티','푸드 · 와인','경제 · 산업','사회 · 지역','연예 · 스포츠','정치 · 국제','기타','확인 필요'];
  const beatsOf = r => String((r && r.beat)||'').split(',').map(s=>s.trim()).filter(Boolean);
  const good = b => b && b!=='확인 필요' && BEATS.includes(b);
  const K = s => SY.key(s||'');
  // 매체 이름 표기 차이 맞추기: 괄호 안 · ㈜ · 주식회사 · 기호 · 끝의 온라인 · 인터넷 · 디지털 · 닷컴 · .com 을 뺌
  const mNorm = m => { let s=String(m||'').replace(/[(\[（【][^)\]）】]*[)\]）】]/g,'').replace(/㈜|주식회사/g,'').toLowerCase().replace(/[^0-9a-z가-힣]/g,'');
    for(let i=0;i<3;i++) s=s.replace(/(온라인|인터넷판|인터넷|디지털|닷컴|com|cokr|kr)$/,''); return s.length>=2 ? s : ''; };
  // 직위 · 소속의 부서 낱말 → 기사 구분 (둘 넘게 맞으면 짐작하지 않음)
  const POS = [['여행 · 레저',/여행|레저|트래블|travel|관광|투어/i],['호텔 · 유통',/유통|호텔|hotel|리테일/i],['문화 · 공연',/문화|공연|뮤지컬|클래식|음악|culture/i],['미술 · 건축 · 디자인',/미술|건축|디자인|design|아트/i],
    ['라이프스타일 · 리빙',/리빙|라이프|living|lifestyle|인테리어/i],['패션 · 뷰티',/패션|뷰티|fashion|beauty/i],['푸드 · 와인',/푸드|와인|음식|요리|미식|food|wine/i],['경제 · 산업',/경제|산업|금융|증권|부동산|비즈|business|econom/i],
    ['사회 · 지역',/사회부|사회팀|지역|전국부|사건/i],['연예 · 스포츠',/연예|스포츠|체육|엔터|sports/i],['정치 · 국제',/정치|국제|외교|통일/i]];
  // 매체 이름의 낱말 → 기사 구분 (매체 이름은 넓어서 뚜렷한 것만 · 「문화일보」처럼 종합지 이름에 든 낱말은 넣지 않음)
  const MED = [['여행 · 레저',/여행|트래블|travel|투어|레저|관광|트립|trip/i],['호텔 · 유통',/호텔|hotel|유통|리테일|retail/i],['문화 · 공연',/공연|뮤지컬|클래식|객석|오페라|무용|연극|음악|music/i],
    ['미술 · 건축 · 디자인',/미술|건축|디자인|design|architect|아트/i],['라이프스타일 · 리빙',/리빙|living|까사|casa|메종|maison|인테리어|하우징|라이프|life/i],
    ['패션 · 뷰티',/패션|뷰티|fashion|beauty|vogue|보그|엘르|elle|하퍼스|bazaar|코스모|cosmo|얼루어|allure|마리끌레르|marie/i],['푸드 · 와인',/푸드|food|와인|wine|쿡|cook|요리|다이닝|dining|미식/i],
    ['경제 · 산업',/경제|비즈|business|biz|머니|money|파이낸|financ|증권|산업|이코노|econom|금융/i],['연예 · 스포츠',/스포츠|sports|연예|엔터|enter/i]];
  // 2026-12-29 검증(테스트 DB · 기사를 읽고 정한 581명과 견줌 · 예전 규칙 52% → 72%): 「유통」 부서는 호텔 · 유통과 경제 · 산업에 걸치고 · 「생활경제 · 소비자」 는 유통 · 소비재 · 「호텔」 출입은 호텔 · 유통과 여행 · 레저 → 둘을 함께 짐작
  const POS0 = [[/생활경제|소비자/, ['호텔 · 유통']], [/유통/, ['호텔 · 유통','경제 · 산업']], [/호텔|hotel/i, ['호텔 · 유통','여행 · 레저']]];
  //  매체 이름 · 같은 매체 기자로 짐작하지 않는 것: 종합지 · 일간지 · 방송 · 통신 · 경제지 · 온라인은 기자마다 분야가 달라 같은 매체 기자를 따르면 절반이 틀림 · 경제지 · 패션지 · 스포츠지 이름의 낱말도 기자 분야를 말해 주지 않음(문화 · 여행 · 라이프 기사를 많이 씀)
  const GEN = /종합|일간|방송|통신|경제지|온라인|서울중앙|인터넷/;
  const MED2 = MED.filter(x=>!['경제 · 산업','패션 · 뷰티','연예 · 스포츠'].includes(x[0]));
  const only = (L, s) => { if(!s) return ''; const hit=L.filter(([,re])=>re.test(s)).map(x=>x[0]); return hit.length===1 ? hit[0] : ''; };
  const FREE = /^(naver\.com|hanmail\.net|daum\.net|gmail\.com|kakao\.com|nate\.com|hotmail\.com|outlook\.com|live\.com|msn\.com|yahoo\.com|yahoo\.co\.kr|icloud\.com|me\.com|korea\.com|empas\.com|paran\.com|dreamwiz\.com|hanafos\.com|chol\.com|hanmir\.com|lycos\.co\.kr|naver\.net)$/i;
  const EM = /[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}/g;
  const emails = r => (String((r && r.email)||'').match(EM)||[]).map(e=>e.toLowerCase());
  const tel = r => { const d=SY.digits((r && r.phone)||''); return d.length>=9 ? d : ''; };
  const dom = e => { const d=e.split('@')[1]||''; return d && !FREE.test(d) ? d : ''; };
  // 근거 모음 (한 번 만들어 여러 줄에 씀): 열쇠마다 {구분: 줄 수} · 줄 id 도 기억(같은 기자의 「다른 줄」을 가리려고)
  function index(rows){ const I={m:new Map(), n:new Map(), e:new Map(), t:new Map(), d:new Map()};
    const put = (map, k, r, B) => { if(!k) return; let o=map.get(k); if(!o){ o=[]; map.set(k, o); } o.push({id:r.id, B}); };
    (rows||[]).forEach(r=>{ const B=beatsOf(r).filter(good); if(!B.length) return;
      put(I.m, K(r.media), r, B); put(I.n, mNorm(r.media), r, B); put(I.t, tel(r), r, B);
      const E=emails(r); E.forEach(e=>put(I.e, e, r, B)); [...new Set(E.map(dom).filter(Boolean))].forEach(d=>put(I.d, d, r, B)); });
    return I; }
  // 가장 많은 구분 하나 — 줄이 min 넘게 · 그 구분이 share 넘게 · 1등이 하나일 때만
  function top(list, selfId, min, share){ const L=(list||[]).filter(x=>!selfId || x.id!==selfId); if(L.length<min) return '';
    const n=new Map(); L.forEach(x=>x.B.forEach(b=>n.set(b, (n.get(b)||0)+1))); const s=[...n.entries()].sort((a,b)=>b[1]-a[1]);
    if(!s.length || (s[1] && s[1][1]===s[0][1]) || s[0][1]/L.length<share) return ''; return s[0][0]; }
  // r = {id, media, pos, email, phone} → {b 구분, why 근거} 또는 null
  // 소속(pos) 열은 2026-12-29 없앰 — 소속은 메모 맨 앞 「소속: …」 로 옮김 · 짐작은 거기서 읽음
  const posOf = r => String(r.pos||'') || ((String(r.memo||'').match(/소속:\s*([^·\n]+)/)||[])[1]||'').trim();
  const posMemo = (pos, memo) => { pos=String(pos||'').trim(); memo=String(memo||'').trim(); return pos ? '소속: '+pos+(memo ? ' · '+memo : '') : memo; };
  function guess(rows, r, I){ if(!r) return null; I=I||index(rows); const id=r.id||'', W=(b, why)=>{ const bs=(Array.isArray(b) ? b : [b]).filter(Boolean); return bs.length ? {b:bs.join(', '), bs, why} : null; };   // b = 「A, B」(저장 모양) · bs = 구분들
    const pos=posOf(r); for(const [re, B] of POS0) if(re.test(pos)) return W(B, '직위 · 소속');
    let b=only(POS, pos); if(b) return W(b, '직위 · 소속');
    const L=[]; emails(r).forEach(e=>L.push(...(I.e.get(e)||[]))); const t=tel(r); if(t) L.push(...(I.t.get(t)||[]));
    const seen=new Set(), P=L.filter(x=>x.id!==id && !seen.has(x.id) && seen.add(x.id)); b=top(P, id, 1, 0.5); if(b) return W(b, '같은 기자의 다른 줄');
    const gen=GEN.test(String(r.cat||'')) || GEN.test(String(catOf(rows, r.media)||''));
    if(!gen){ b=top(I.m.get(K(r.media)), id, 2, 0.67); if(b) return W(b, '같은 매체 기자'); }
    b=only(MED2, String(r.media||'')); if(b) return W(b, '매체 이름');
    return null; }
  // 예전 이름 그대로: 매체만 보고 짐작 (새 기자 칸)
  const beatOf = (rows, media) => { const g=guess(rows, {media}); return g ? g.b : ''; };
  // 매체 구분 = 리스트에서 같은 매체의 기자가 가진 값(가장 많은 것)
  function catOf(rows, media){ const k=K(media); if(!k) return ''; const n=new Map(); (rows||[]).forEach(r=>{ if(r.cat && K(r.media)===k) n.set(r.cat, (n.get(r.cat)||0)+1); }); return [...n.entries()].sort((x,y)=>y[1]-x[1]).map(x=>x[0])[0]||''; }
  // 「AI 대기」 대상 = 새로 들어온 기자(새 기사 · 직접 추가)인데 기사 구분이 빈 줄 (2026-12-10 규칙 그대로)
  const waiting = r => (r.list==='새 기사' || r.list==='직접 추가') && !beatsOf(r).length;
  // 매체 구분 「AI 대기」 (2026-12-31 운영팀 「기자 구분의 AI 대기와 동일하게」) = 새로 들어온 기자인데 매체 구분이 빈 줄 · 저장 값은 빈 그대로(표시만)
  //   같은 매체 기자가 있으면 표 · 수정 창은 그 매체 구분 + 「자동」 · 없으면 「AI 대기」 → 이 PC 의 예약 작업(tools/press-review.ps1 -Get -CatWait)이 매체 이름 · 누리집을 보고 제안 → 결과 표에서 「바꾸기 · 그대로」
  // 구분 (2026-12-31 운영팀 「팀메일이랑 기자 메일이랑은 결이 다르니 분류 위에 구분」): 저장 값 '기자' · '팀메일' · 빈 값 = 아직 안 정함 → 이름 · 직위로 짐작
  const teamGuess = r => /팀\s*메일|편집부|편집팀|공용|대표\s*메일|팀\s*계정/i.test(String((r && r.name)||'')+' '+String((r && r.pos)||''));
  const kindOf = r => { const k=String((r && r.kind)||'').trim(); return k==='기자' || k==='팀메일' ? k : (teamGuess(r) ? '팀메일' : '기자'); };
  const catWait = r => (r.list==='새 기사' || r.list==='직접 추가') && !String((r && r.cat)||'').trim();
  // ---------- 기자 리스트 · 사유원 기사가 같이 쓰는 것 (2026-12-15) ----------
  //  기사 한 줄로 모으기 (사유원 기사 화면): rows = 기자(pressList) · items = 찾아 둔 기사(pressNews all)
  //   같은 주소는 한 줄(기자 여럿) · 기자에게 달린 기사 = 등록(on) · 찾아 둔 기사 중 아직 안 정한 것 = 판단전(new) · 삭제(del) · 예전 「아님」(no) · 기자에게서 뺀 것(add) 은 뺌
  const IMPS = ['상','중','하'];   // 기사 판단 중요도 (2026-12-16)
  const host = u => { try{ return new URL(u).hostname.replace(/^(www|m|news)\./,''); }catch(_){ return ''; } };
  //   imps = 기사 판단 {주소: 상|중|하|del} (서버 pressNews all · api 50 · 2026-12-16): 기자가 달려 있어도 판단(상 · 중 · 하)이 없으면 판단전(new) — 예전 「등록」 은 다시 판단 · del = 삭제(안 보임 · 기자 줄의 기사는 그대로)
  function merge(rows, items, imps){ const by=new Map(), I=imps && typeof imps==='object' ? imps : null;
    (rows||[]).forEach(r=>{ let a=[]; try{ a=JSON.parse(r.arts||'[]'); }catch(_){ a=[]; }
      (Array.isArray(a)?a:[]).forEach(x=>{ const u=String((x && x.u)||''); if(!/^https?:\/\//.test(u)) return;
        let o=by.get(u); if(!o){ o={u, t:String(x.t||''), m:String(x.m||r.media||''), d:String(x.d||''), s:'', st:'on', who:[]}; by.set(u, o); }
        if(!o.t && x.t) o.t=String(x.t); if(!o.d && x.d) o.d=String(x.d);
        o.who.push({id:r.id, name:String(r.name||''), media:String(r.media||'')}); }); });
    const tk=t=>SY.key(t||''), titles=new Map([...by.values()].filter(o=>o.t).map(o=>[tk(o.t), o]));
    (items||[]).forEach(c=>{ const u=String(c.u||''); if(!/^https?:\/\//.test(u)) return; const had=by.get(u)||titles.get(tk(c.t));
      if(had){ if(!had.s && c.s) had.s=String(c.s); if(!had.d && c.d) had.d=String(c.d); if(!had.cid) had.cid=String(c.id||''); return; }
      if(c.st==='add' || c.st==='no' || c.st==='del') return;
      by.set(u, {id:String(c.id||''), u, t:String(c.t||''), m:String(c.m||''), d:String(c.d||''), s:String(c.s||''), st:'new', who:[], by:String(c.by||''), em:String(c.em||'')}); });
    return [...by.values()].filter(o=>!I || I[o.u]!=='del').map(o=>{ const imp=I && IMPS.includes(I[o.u]) ? I[o.u] : ''; return {...o, imp, st:I ? (o.who.length && imp ? 'on' : 'new') : o.st}; })
      .map(o=>({...o, m:o.m||host(o.u), whoT:o.who.length ? o.who.map(w=>w.name||w.media).join(', ') : (o.by||'')}))
      .sort((a,b)=>String(b.d).localeCompare(String(a.d)) || a.t.localeCompare(b.t)); }
  //  새 사유원 기사 후보 받기 (예전 서버면 null) · 오늘 아직 안 찾았으면(stale) 서버가 찾게 한 번 부르고 끝나면 after() — 예전에 기자 리스트의 「새 기사」 창이 하던 것
  let scanning=false, tried=false;   // tried = 이 화면에서 저절로 찾기를 이미 한 번 함 — 찾기가 실패해 stale 이 남아도 다시 부르지 않음(끝없이 되풀이되던 것 · 2026-12-15)
  async function news(){ try{ return await SY.call({action:'pressNews', all:1}); }catch(_){ return null; } }
  function scan(j, after, force){ if(scanning || !j || (!force && (!j.stale || tried))) return false; scanning=true; if(!force) tried=true;
    SY.call(force ? {action:'pressNewsScan', force:1} : {action:'pressNewsScan'}).then(r=>{ scanning=false; if(after) after(r); }, ()=>{ scanning=false; if(after) after(null); }); return true; }
  // ---------- 기사 보기 칸 (사유원 기사 판단 창 · 기자 리스트 「기사 n」 창이 같이 씀 · 2026-12-17 js/pressart.js 에서 옮김) ----------
  //  기사 사이트들이 남의 화면 안에 띄우기를 거부해서 서버가 기사 쪽을 받아 와(pressRead · 저장 안 함) iframe(srcdoc · sandbox) 에 보임
  //  기본 = 원본(raw:1) · 「원본 | 읽기 화면」 세그먼트 컨트롤(.sy-seg)로 바꿈 (2026-12-17 운영팀 「원본을 기본으로 · 읽기 화면은 선택」)
  //  네이버 뉴스 사본이면 ↗ 옆에 원문 안내 글 · 못 받으면 그 자리에 ↗ 단추 · 받은 것은 이 탭에서만 잠깐 기억
  //  V = {frame, msg, open(↗ 자리), host(매체 글자 · 없어도 됨), onBy(기사, 이름) — 서버가 기사 쪽에서 읽은 기자 이름(api 116 · 없어도 됨)} → {read(기사 {u,t,m}, raw 기본 true), stop()}
  //  불러오는 동안 = 읽기 화면과 같은 자리의 기사 모양(제목 · 날짜 줄 · 문단) — 가운데 동그라미 대신 (2026-12-29 운영팀 「스켈레톤과 실제 레이아웃이 달라」)
  const SKEL = (()=>{ const b=(w, c)=>`<span class="sy-skel-b${c ? ' '+c : ''}" style="width:${w}%"></span>`, P=[[96,92,98,88,60],[94,97,90,95,72],[98,91,96,45],[93,97,89,94,66]];
    return '<div class="pa-vskel sy-skel" role="status" aria-busy="true"><span class="sy-skel-sr">기사를 불러오는 중</span>'+b(78,'lg pa-vs-t')+b(46,'lg pa-vs-t')+b(26,'sm pa-vs-m')
      + P.map(L=>'<div class="pa-vs-p">'+L.map(w=>b(w)).join('')+'</div>').join('')+'</div>'; })();
  function viewer(V){ const RD=new Map(); let tok=0, raw=true, cur=null;
    const esc=SY.esc, ic=(u, sm)=>SY.openIcon('target="_blank" rel="noopener noreferrer"', {href:u, label:'새 창으로 열기', ...(sm ? {sm:1} : {})});
    const go=(u, cp, sg)=>{ V.open.innerHTML=(cp ? '<span class="pa-vnote">원문을 보려면 바로가기 버튼을 누르세요</span>' : '')
      + (sg ? `<div class="sy-seg" role="group" aria-label="기사 보기"><button type="button" data-raw="1" aria-pressed="${raw}">원본</button><button type="button" data-raw="0" aria-pressed="${!raw}">읽기 화면</button></div>` : '') + ic(u, 1); };
    async function read(a, r){ cur=a; raw=r!==false; const f=V.frame, msg=V.msg, t=++tok, ck=(raw ? 'raw:' : '')+a.u; if(V.host) V.host.textContent=a.m||a.u;
      const show=(html, u, cp)=>{ if(t!==tok) return; go(u||a.u, html && cp, !!html);
        if(html){ msg.hidden=true; f.hidden=false; f.srcdoc=html; } else { f.hidden=true; f.removeAttribute('srcdoc'); msg.hidden=false; msg.innerHTML=`<p>이 기사는 여기서 볼 수 없습니다.</p>${ic(u||a.u)}`; } };
      const by=(n, x)=>{ if(t===tok && V.onBy && (n || (x && (x.em || x.dt || x.mn)))) V.onBy(a, n, {em:(x && x.em)||'', dt:(x && x.dt)||'', mn:(x && x.mn)||''}); };   // n = 기자 이름 · em 메일 · dt 날짜 (api 119) · mn 매체 이름 (api 122)
      go(a.u); if(RD.has(ck)){ const x=RD.get(ck); show(x.html, x.u, x.cp); by(x.by, x); return; }
      f.hidden=true; f.removeAttribute('srcdoc'); msg.hidden=false; msg.innerHTML=SKEL;
      try{ const j=await SY.call({action:'pressRead', u:a.u, t:a.t, m:a.m, ...(raw ? {raw:1} : {})}); const x={html:String(j.html||''), u:String(j.u||a.u), cp:j.copy==='naver', by:String(j.by||''), em:String(j.em||''), dt:String(j.dt||''), mn:String(j.mn||'')}; RD.set(ck, x); if(RD.size>20) RD.delete(RD.keys().next().value); show(x.html, x.u, x.cp); by(x.by, x); }
      catch(e){ show('', a.u); } }
    V.open.addEventListener('click', e=>{ const b=e.target.closest('.sy-seg [data-raw]'); if(b && cur && (b.dataset.raw==='1')!==raw) read(cur, b.dataset.raw==='1'); });
    return {read, stop(){ tok++; cur=null; V.frame.removeAttribute('srcdoc'); }}; }
  return Object.freeze({IMPS, BEATS, beatsOf, index, guess, posOf, posMemo, beatOf, catOf, waiting, catWait, kindOf, teamGuess, mNorm, news, scan, merge, viewer});
})();
