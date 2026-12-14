// ===== 운영보조 › 운영 참고 자료 · 식음업장 메뉴 (2026-12-12 밤 「식음 메뉴」에서 이름을 바꿈 · fnb.html · 2026-12-12 저녁에 새로 짬 — 운영팀 「모든 기능을 갈아엎자 · 이전 코드를 다 없애고 새롭게」) — 업장(카페 · 식당)마다 메뉴판(사진이 있으면 사진 그대로 · 없으면 글)과 메모(알레르기 등)를 보고 누구나 고침 =====
// 화면: 왼쪽 세로 업장 목록(설정 창처럼) · 1열 메뉴판(제목 옆 「사진 올리기 · 변경」 창 — 올리기 · 빼기 · 지난 사진 다시 올리기 · 바로 저장 / 사진이 없으면 글 메뉴판 칸) · 2열 메모 칸 — 「수정」 · 「저장」 단추 없이 적는 대로 바로 저장(2026-12-12 운영팀 「메모는 수정을 누르지 않아도 바로 입력 · 사진 올리기 및 변경 버튼을 메뉴판 옆에」)
// 저장: 공유 기록(calls) 업장마다 한 줄 — id 'cafe'+열쇠(cafegaga · cafemong · cafehyun · 더한 곳 cafex…) · 통화 구분 「카페메뉴」 · 수정 기록 칸(history) =
//   {name(더한 업장의 이름), gone{at, by}(없앤 곳), photos:[{id, name, at, by, off(뺀 때)}], text(글 메뉴판), memo(메모), log:[{at, by, what}], at, by,
//    + 예전 화면의 자료는 건드리지 않고 그대로 실어 둠: note · cats(분류 · 메뉴 줄) · off(내린 메뉴) · past(지난 달 메뉴)}
//   text 가 아직 없으면 예전 메뉴 줄(cats)을 글로 바꿔 보임 · memo 가 아직 없으면 예전 「덧붙임 글」(note) — 처음 저장할 때부터 text · memo 로 남음 (2026-12-12 운영팀 「그대로 옮겨 보이기」)
//   아직 아무도 저장하지 않은 처음 세 곳은 아래 DEFAULT(2026-12-11 메뉴판에서 옮겨 적은 처음 자료)를 글로 보임
//   서버 코드는 그대로: 저장 = put + base(연 뒤 다른 저장이 있었으면 저장하지 않고 알려 줌) · 사진 = mentImgPut · mentImgGet(멘트 이미지와 같은 저장소)
// 없앤 것 (2026-12-12 운영팀): 사진의 글자 읽기 · 첫 화면 공지 · 「새 메뉴」 · HOT/ICE · 내린 메뉴 · 시기 고르기 · 담당(누구나 고침) · 매달 점검 알림(SY_AUTO 의 cafe · 공통 업무)
// 남긴 것: 업장 관리(추가 · 없애기 · 되살리기 — 줄은 지우지 않고 history.gone) · 메뉴판 복사(사진 = 클립보드 · 휴대폰은 공유 / 글 = 글자) · 지난 사진(뺀 사진 보기 · 다시 올리기)
(function(){
  const $ = s => document.querySelector(s), esc = SY.esc;
  const user = SY.user() || {}, me = user.name || '';
  // 로그인 없이 보기 (2026-12-14): 메뉴설정에서 이 메뉴의 「로그인 없이」 를 켜 두면 로그인하지 않은 사람도 메뉴판 · 영업 요일 · 시간을 봄(보기만 · 서버 fnbList — 메모 · 수정 기록 · 고친 사람은 오지 않음). 꺼져 있거나 없는 업장 주소면 첫 화면(로그인)으로
  const GUEST = !(user.name && user.emp); if(GUEST) document.documentElement.classList.add('guest');
  const toLogin = () => { location.replace('./'); }; $('#me').innerHTML = me ? `👤 <b>${esc(me)}</b>` : '';
  const toast = (m, ms=2800) => SY.toast(m, ms), st = SY.saveSt;
  const CAFES = [['gaga','가가빈빈'], ['mong','몽몽차방'], ['hyun','현암']], NAME = Object.fromEntries(CAFES), TYPE = '카페메뉴';
  const ID = k => 'cafe'+k, BASE_N = CAFES.length, nmKey = s => String(s||'').toLowerCase().replace(/\s+/g, '');
  const TEMP = {both:'HOT · ICE', hot:'HOT만', ice:'ICE만'}, DOWS = ['월','화','수','목','금','토','일'], PH_MAX = 5;   // 사진은 5장까지 (2026-12-12 운영팀)
  const pad = n => String(n).padStart(2,'0');
  const ymd = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`, hm = d => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const copy = o => JSON.parse(JSON.stringify(o));

  // ---------- 처음 자료 (2026-12-11 · 메뉴판 사진 2장 + 현암은 글) — [이름, 영문, 가격, HOT/ICE, 이름표, 설명] ----------
  const mk = (note, cats) => { let n=0; return {note, cats:cats.map(([name, cnote, rows], i)=>({id:'c'+(i+1), name, note:cnote, items:rows.map(([nm, en, price, temp, tags, desc])=>({id:'m'+(++n), name:nm, en:en||'', price, temp:temp||'', tags:tags||[], desc:desc||''}))})), off:[], photos:[], log:[]}; };
  const DEFAULT = {
    gaga: mk('', [
      ['Coffee', '디카페인 변경 가능', [
        ['아메리카노', 'Americano', 7000],
        ['카페라떼', 'Café Latte', 7000],
        ['바닐라빈 라떼', 'Vanilla Bean Latte', 8000, '', [], '고메 등급 바닐라빈의 깊은 향과 부드러운 단맛을 담은 라떼'],
        ['오렌지 카푸치노', 'Orange Cappuccino', 8000, 'hot', [], '오렌지의 달콤쌉사름한 풍미와 진한 에스프레소가 어우러진 시그니처 카푸치노'] ]],
      ['Beverage', '', [
        ['보늬밤 라떼', 'Chestnut Latte', 8000, 'hot', [], '정성껏 조린 보늬밤의 깊은 달콤함과 고소한 호두향을 담은 라떼'],
        ['모과 모히또', 'Quince Mojito', 8000, '', [], '300년 이상 된 사유원 모과나무의 모과청에 유자와 모히또를 더한 향긋하고 청량한 에이드'],
        ['자스민 자몽 에이드', 'Jasmine Grapefruit Ade', 8000, '', [], '자스민의 은은한 꽃향기와 생자몽의 상큼함을 담은 에이드'] ]],
      ['Tea', '', [
        ['모과차', 'Quince Tea', 8000, '', ['시그니처'], '300년 이상 된 사유원의 모과나무 열매로 만든 시그니처 차'],
        ['파인 키위 차', 'Pineapple Kiwi Black Tea', 7000, '', [], '블랙티에 파인애플과 키위를 더한 달콤하고 산뜻한 과일 차'],
        ['루이보스 호박차', 'Organic Rooibos Pumpkin Tea', 7000, '', [], '유기농 루이보스와 호박을 블렌딩한 카페인프리 차'] ]],
    ]),
    mong: mk('1인 1음료 주문 부탁드립니다.', [
      ['Coffee', '디카페인 변경 +1,000', [
        ['아메리카노', 'Americano', 5500, 'both'], ['카페라떼', 'Caffe latte', 6000, 'both'], ['바닐라라떼', 'Vanilla latte', 7000, 'both'], ['카푸치노', 'Cappuccino', 6500, 'hot'], ['아포가토', 'Affogato', 8000] ]],
      ['Tea Variation', '', [
        ['캐모마일', 'Chamomile', 7000, 'both'], ['페퍼민트', 'Peppermint', 7000, 'both'], ['루이보스', 'Rooibos', 7000, 'both'], ['루이보스 바닐라 라떼', 'Rouibos Vanilla Latte', 7000, 'both'], ['애플매실 티', 'Apple plum tea', 7000, 'both'] ]],
      ['Signature drinks', '', [
        ['300년 맑은 향 모과차', 'Quince tea', 8000, 'both', [], '300년 이상된 사유원의 모과나무 열매로 직접 재배하여 만든 모과청을 사용합니다.'] ]],
      ['Beverage', '', [
        ['딸기라떼', 'Strawberry latte', 8000, 'ice'], ['말차라떼', 'Matcha latte', 8000, 'both'], ['복숭아 아이스 티', 'Peach iced tea', 8000, 'ice'], ['애플 시나몬 티', 'Apple Cinnamon Tea', 8000, 'both'], ['금귤 티', 'Kumquat Tea', 8000, 'both'] ]],
      ['Beer & Cocktail', '', [
        ['KIPA 맥주', 'KIPA beer', 8000], ['자두살구 하이볼', 'Plum Apricot Highball', 8000] ]],
      ['Bakery & Dessert', '', [
        ['생크림 롤케이크(화이트)', 'Whipped Cream Roll Cake (White)', 6500], ['허니브레드', 'Honey Bread', 8000], ['블루베리 치즈케이크', 'Blueberry cheesecake', 6000] ]],
    ]),
    hyun: mk('', [
      ['차 세트', '', [
        ['사유의 온기', '', 18000, '', [], '(자유 선택) 블랜딩 티 + 단팥죽 + 다과 2종'],
        ['사유의 서정', '', 13000, '', [], '캐모마일 블랜딩 티 + 다과 3종'],
        ['사유의 정취', '', 13000, '', [], '산수유 블랜딩 티 + 다과 3종'],
        ['사유의 여운', '', 13000, '', [], '루이보스 블랜딩 티 + 다과 3종'] ]],
    ]),
  };

  // 예전 메뉴 줄(분류 · 이름 · 가격 …)을 글 메뉴판으로
  const catsText = h => { const L=[]; if(!h || !Array.isArray(h.cats)) return '';
    h.cats.forEach(c=>{ if(L.length) L.push(''); L.push(`[${c.name||''}]${c.note ? ' '+c.note : ''}`);
      (c.items||[]).forEach(m=>{ L.push([m.name, m.en ? `(${m.en})` : '', m.price!=='' && m.price!=null ? SY.won(m.price)+'원' : '', TEMP[m.temp] ? '· '+TEMP[m.temp] : '', (m.tags||[]).length ? '· '+m.tags.join(' · ') : ''].filter(Boolean).join(' ')); if(m.desc) L.push('  '+m.desc); }); });
    return L.join('\n'); };

  // ---------- 상태 ----------
  const D = {};   // 업장마다 {h(저장된 history 그대로 — 예전 자료 포함), photos, text, memo, log, at, row(DB 의 줄 · 없으면 null), name, gone}
  let cur = (q => q.get('shop') || q.get('cafe') || 'gaga')(new URLSearchParams(location.search));   // fnb.html?shop=mong (예전 ?cafe= 도 받음)
  const live = () => CAFES.filter(([k])=>!(D[k] && D[k].gone));   // 없애지 않은 업장
  const curFix = () => { if(!NAME[cur] || (D[cur] && D[cur].gone)) cur=(live()[0] || CAFES[0])[0]; };
  let loaded=false, busy=false;
  const photosOn = d => (d.photos||[]).filter(p=>!p.off), photosOff = d => (d.photos||[]).filter(p=>p.off);

  function shape(h, it){ return {h, photos:Array.isArray(h.photos) ? h.photos : [], text:h.text!=null ? String(h.text) : catsText(h), memo:h.memo!=null ? String(h.memo) : String(h.note||''), days:Array.isArray(h.days) ? h.days.filter(w=>DOWS.includes(w)) : [], open:SY.timeOk(h.open)||'', close:SY.timeOk(h.close)||'', log:Array.isArray(h.log) ? h.log : [], at:h.at||(it && it.updated)||'', row:it||null, ...(h.name ? {name:String(h.name)} : {}), ...(h.gone ? {gone:h.gone} : {})}; }
  function fromItems(items, k){ const it=(items||[]).find(x=>x.id===ID(k) && !x.deleted); let h=null; try{ h=JSON.parse((it && it.history)||'null'); }catch(_){}
    if(it && h && typeof h==='object' && (Array.isArray(h.cats) || h.text!=null)) return shape(h, it);
    return shape(DEFAULT[k] ? copy(DEFAULT[k]) : {cats:[], photos:[], log:[]}, null); }
  // 더한 업장: 통화 구분 「카페메뉴」 · id 'cafe…' · history.name 이 있는 줄 (처음 세 곳 뒤에 만든 순서로)
  function cafesFrom(items){ const ex=[]; (items||[]).forEach(it=>{ if(!it || it.deleted || it.callType!==TYPE || !/^cafe./.test(String(it.id))) return; const k=String(it.id).slice(4); if(CAFES.slice(0, BASE_N).some(c=>c[0]===k)) return;
      let h=null; try{ h=JSON.parse(it.history||'null'); }catch(_){} const nm=h && String(h.name||'').trim(); if(nm) ex.push([k, nm, it.saved||'']); });
    ex.sort((a, b)=>String(a[2]).localeCompare(String(b[2])));
    CAFES.slice(BASE_N).forEach(([k])=>{ delete NAME[k]; }); CAFES.length=BASE_N; ex.forEach(([k, nm])=>{ CAFES.push([k, nm]); NAME[k]=nm; }); }
  async function fetchAll(fresh){
    if(GUEST){ const j=await SY.callRaw({action:'fnbList'}).catch(()=>null); if(!j || !j.ok || j.off || !Array.isArray(j.items)){ toLogin(); throw new Error('guest_off'); }
      const want=cur; cafesFrom(j.items); CAFES.forEach(([k])=>{ D[k]=fromItems(j.items, k); }); if(!NAME[want] || (D[want] && D[want].gone)){ toLogin(); throw new Error('guest_shop'); } return j.items; }
    const j=await SY.list(fresh ? {fresh:1} : {}), items=SY.live.apply(j.items||[]); cafesFrom(items); CAFES.forEach(([k])=>{ D[k]=fromItems(items, k); }); curFix(); return items; }
  const skHTML = () => `<div class="sy-skel" role="status" aria-busy="true"><span class="sy-skel-sr">식음업장 메뉴를 불러오는 중</span>${[62,48,70,40,56].map(w=>`<span class="sy-skel-b" style="width:${w}%"></span>`).join('')}</div>`;
  async function load(){ st('불러오는 중…','wait'); if(!loaded) $('#menuBody').innerHTML=skHTML();
    try{ await fetchAll(); loaded=true; st('',''); }
    catch(e){ if(GUEST) return; CAFES.forEach(([k])=>{ if(!D[k]) D[k]=fromItems([], k); }); curFix(); loaded=true; st(e.code==='bad_key' ? SY.authFail() : '불러오지 못함 — 잠시 뒤 다시 열어 주세요', 'bad'); }
    render(); }

  // ---------- 창 ----------
  const wins = ['#zoomWin', '#phPick', '#phWin', '#cafeMgr'];
  const openWin = id => { const w=$(id); w.hidden=false; (w.querySelector('input:not([type=file]):not([hidden])') || w.querySelector('.panel')).focus({preventScroll:true}); };
  const closeWin = (id, sure) => { if(id==='#phWin' && !sure && sDirty){ ask('저장하지 않은 사진 변경이 있습니다.<br>저장하지 않고 닫을까요?', '닫기', ()=>{ sMark(false); S=null; closeWin('#phWin', true); }); return; } $(id).hidden=true; };
  document.addEventListener('click', e=>{ const x=e.target.closest('.pmodal [data-x]'); if(x){ closeWin('#'+x.closest('.pmodal').id); return; }
    if(e.target.classList && e.target.classList.contains('pmodal') && e.target.id!=='askModal') closeWin('#'+e.target.id); });
  document.addEventListener('keydown', e=>{ if(e.key!=='Escape') return; if(!$('#askModal').hidden){ $('#askModal').hidden=true; return; } const w=wins.find(id=>!$(id).hidden); if(w) closeWin(w); });
  function tell(html){ $('#askMsg').innerHTML=html; $('#askNo').hidden=true; $('#askYes').textContent='확인'; $('#askModal').hidden=false; $('#askYes').onclick=()=>{ $('#askModal').hidden=true; $('#askNo').hidden=false; $('#askYes').onclick=null; }; }
  const ask = (html, yes, fn) => { $('#askNo').hidden=false; $('#askYes').onclick=null; SY.ask(html, fn, yes); };

  // ---------- 사진 ----------
  const phCache={}, phWait={}, pngCache={}, pngWait={}, isMobile = () => matchMedia('(max-width:700px)').matches;
  const phLoad = id => phCache[id] ? Promise.resolve(phCache[id]) : (phWait[id] ||= SY.call({action:'mentImgGet', id}).then(j=>(phCache[id]=`data:${j.file.mime};base64,${j.file.data}`)).catch(e=>{ delete phWait[id]; throw e; }));
  const phFill = root => root.querySelectorAll('img[data-ph]').forEach(im=>{ phLoad(im.dataset.ph).then(u=>{ im.src=u; }).catch(()=>{ im.alt='사진을 불러오지 못했습니다'; im.classList.add('bad'); }); });
  // 복사: 그림을 미리 PNG 로 만들어 두고 누르는 순간 클립보드에 (전화응대 멘트의 이미지 복사와 같은 방식) · 휴대폰은 공유 창
  function pngOf(id){ if(pngCache[id]) return Promise.resolve(pngCache[id]);
    return pngWait[id] ||= phLoad(id).then(url=>new Promise((ok, no)=>{ const im=new Image(); im.onload=()=>{ const c=document.createElement('canvas'); c.width=im.naturalWidth; c.height=im.naturalHeight; c.getContext('2d').drawImage(im,0,0); c.toBlob(b=>{ if(!b) return no(new Error('png')); pngCache[id]=b; ok(b); }, 'image/png'); }; im.onerror=()=>no(new Error('img')); im.src=url; })).catch(e=>{ delete pngWait[id]; throw e; }); }
  // 공통 모듈(js/common/11-img-share.js — 전화응대 멘트와 같은 것): 컴퓨터 = 클립보드에 그림 · 휴대폰 = 「이미지 저장」(아이폰 공유 창 · 안드로이드 내려받기)
  async function phCopy(id){
    try{ const how=await SY_IMG.copy(pngCache[id] || pngOf(id), `${NAME[cur]} 메뉴판`); toast(how==='share' ? '그림을 보냈습니다.' : '메뉴판 사진을 복사했습니다. 보낼 곳에 붙여넣으세요 (Ctrl+V).', 3600); }
    catch(e){ if(e && e.name==='AbortError') return; toast('사진을 복사하지 못했습니다 — 잠시 뒤 다시 눌러 주세요.', 4000); } }
  async function phSaveAll(P, nm){
    try{ const how=await SY_IMG.save(P.every(p=>pngCache[p.id]) ? P.map(p=>pngCache[p.id]) : await Promise.all(P.map(p=>pngOf(p.id))), nm || `${NAME[cur]} 메뉴판`); toast(how==='share' ? '「이미지 저장」을 고르면 사진 앱에 저장됩니다.' : `그림 ${P.length}장을 저장했습니다 (갤러리 · Download 폴더).`, 3200); }
    catch(e){ if(e && e.name==='AbortError') return; toast('그림을 저장하지 못했습니다 — 잠시 뒤 다시 눌러 주세요.', 4000); } }
  function phShrink(file){ return new Promise((ok, no)=>{ const url=URL.createObjectURL(file), im=new Image();
    im.onload=()=>{ try{ const draw = (max, q) => { const k=Math.min(1, max/Math.max(im.naturalWidth, im.naturalHeight)), w=Math.max(1, Math.round(im.naturalWidth*k)), h=Math.max(1, Math.round(im.naturalHeight*k));
          const c=document.createElement('canvas'); c.width=w; c.height=h; const g=c.getContext('2d'); g.fillStyle='#fff'; g.fillRect(0,0,w,h); g.drawImage(im,0,0,w,h); return c.toDataURL('image/jpeg', q); };
        let u=draw(2400, 0.86); if(u.length>4.5e6) u=draw(1800, 0.8);   // 글자가 읽히게 크게 · 서버 한도(5MB) 안으로
        URL.revokeObjectURL(url); ok({mime:'image/jpeg', data:u.split(',')[1], url:u}); }catch(e){ URL.revokeObjectURL(url); no(e); } };
    im.onerror=()=>{ URL.revokeObjectURL(url); no(new Error('이 파일은 사진으로 열 수 없습니다')); }; im.src=url; }); }

  // ---------- 저장 (누르는 대로 · 적는 대로 바로 — 2026-12-12 운영팀 「메모는 수정을 누르지 않아도 바로 입력」 · 겹침 확인 put + base · 차례대로 하나씩) ----------
  let chain=Promise.resolve(); const run = fn => (chain=chain.then(fn, fn));
  async function commit(k, patch, what){ const d=D[k], now=new Date().toISOString();
    const h={...d.h, cats:Array.isArray(d.h.cats) ? d.h.cats : [], photos:d.photos, text:d.text, memo:d.memo, days:d.days, open:d.open, close:d.close, ...patch, log:[...d.log, {at:now, by:me, what}].slice(-200), at:now, by:me};
    const item={...(d.row||{}), id:ID(k), callType:TYPE, saved:(d.row && d.row.saved)||now, takenBy:me, owner:'', summary:`식음 메뉴 ${NAME[k]} · ${what}`.slice(0,120), history:JSON.stringify(h)};
    delete item.date; delete item.org; delete item._pending;
    const j=await SY.call({action:'put', item, base:(d.row && d.row.updated)||''});
    if(j.conflict){   // 내가 연 뒤 다른 저장이 있었음 → 덮어쓰지 않고 최신을 받음
      const who=(j.item && j.item.takenBy)||''; try{ await fetchAll(true); }catch(_){} Object.keys(draft).forEach(x=>{ if(x.startsWith(k+'|')){ clearTimeout(tm[x]); delete draft[x]; } }); st('',''); render(true);
      tell(`그사이 ${who ? `<b>${esc(who)}</b>님이` : '다른 곳에서'} 「${esc(NAME[k])}」을(를) 고쳐 저장했습니다.<br>방금 고친 것은 저장하지 않았습니다. 최신 내용을 받았으니 확인하고 다시 고쳐 주세요.`); return false; }
    item.updated=j.updated||now; SY.live.post({t:'put', item}); D[k]=fromItems([item], k); return true; }
  const fail = e => { st('저장 못 함 — 다시 해 주세요','bad'); toast(e.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다: '+(e.code||e.message)); };
  // 글 칸(메모 · 글 메뉴판): 칸을 눌러 바로 적고 · 칸 밖을 누르면(칸을 나가면) 저장 · 저장되면 알림 글 (2026-12-12 운영팀 「텍스트 박스 밖을 누르면 자동 저장 · 저장이 되면 토스트」)
  const draft={}, tm={}, WHAT={memo:'메모를', text:'글 메뉴판을'}, FID={eMemo:'memo', eText:'text'}, EID={memo:'eMemo', text:'eText'};
  function later(k, f, val){ const x=k+'|'+f; draft[x]=val; st('입력 중…','wait'); }
  function flush(k, f){ const x=k+'|'+f; if(!(x in draft)) return; clearTimeout(tm[x]); const val=draft[x]; delete draft[x];
    run(async()=>{ if(!D[k] || val===D[k][f]){ if(!Object.keys(draft).length) st('',''); return; } st('저장 중…','wait');
      try{ if(await commit(k, {[f]:val}, WHAT[f].slice(0, -1))){ st(`저장됨 ${hm(new Date())}`, 'ok'); toast(`${WHAT[f]} 저장했습니다.`); if(k===cur){ foot(); btnLab(); } } }catch(e){ if(!(x in draft)) draft[x]=val; fail(e); } }); }
  const flushAll = () => Object.keys(draft).forEach(x=>{ const i=x.lastIndexOf('|'); flush(x.slice(0, i), x.slice(i+1)); });
  window.addEventListener('beforeunload', e=>{ if(Object.keys(draft).length){ flushAll(); e.preventDefault(); e.returnValue=''; } });
  document.addEventListener('input', e=>{ const t=e.target; if(FID[t.id]) later(t.dataset.k, FID[t.id], t.value); });
  document.addEventListener('focusout', e=>{ const t=e.target; if(FID[t.id]) flush(t.dataset.k, FID[t.id]); });
  document.addEventListener('pointerdown', e=>{ if(!Object.keys(draft).length) return; const t=e.target.closest && e.target.closest('#eMemo, #eText'); Object.keys(draft).forEach(x=>{ const i=x.lastIndexOf('|'), f=x.slice(i+1); if(!t || t.id!==EID[f]) flush(x.slice(0, i), f); }); }, true);   // 칸 밖을 누르면 저장 (초점이 안 옮겨 가는 곳을 눌러도)

  // ---------- 화면 ----------
  const fig = (p, i, cap) => `<figure class="cf-ph"><img data-ph="${esc(p.id)}" alt="${esc(NAME[cur])} 메뉴판 사진 ${i+1}">${cap||''}</figure>`;
  const val = f => { const x=cur+'|'+f; return x in draft ? draft[x] : D[cur][f]; };
  const typing = id => { const el=$(id); return !!el && el.dataset.k===cur && document.activeElement===el; };   // 적고 있는 칸은 다시 그리지 않음
  const btnLab = () => { $('#phBtn').textContent = !photosOn(D[cur]).length && val('text').trim() ? '사진으로 변경하기' : '사진 올리기 및 변경'; };   // 글 메뉴판만 있는 업장은 「사진으로 변경하기」
  // 영업 요일(요일 단추 — 근무 기본 창과 같은 모양) · 영업시간(시각 고르기 공통 모듈 `SY.timeSel`) — 누르는 대로 바로 저장 (2026-12-12 운영팀 「텍스트가 아니라 터치로 · 이미 다른 곳에서 쓰는 ui」)
  function openPaint(){ const d=D[cur];
    $('#openBox').innerHTML = `<span class="cf-ol">영업 <span>요일</span></span><span class="wm-dows cf-dows">${DOWS.map(w=>`<label class="wm-dw"><input type="checkbox" data-oday="${w}"${d.days.includes(w) ? ' checked' : ''}${GUEST ? ' disabled' : ''}><span>${w}</span></label>`).join('')}</span>`
      + `<span class="cf-ol">영업<span>시간</span></span><span class="cf-hours">${SY.timeSel(d.open, {attrs:'data-otime="open"', label:'여는 시각'})}<span class="cf-dash">~</span>${SY.timeSel(d.close, {attrs:'data-otime="close"', label:'닫는 시각'})}</span>`; openLock(); }
  const openLock = () => { if(GUEST) $('#openBox').querySelectorAll('select').forEach(x=>{ x.disabled=true; }); };
  const openSave = (k, patch, what) => { if(GUEST) return; st('저장 중…','wait'); run(async()=>{ try{ if(await commit(k, patch, what)){ st(`저장됨 ${hm(new Date())}`, 'ok'); toast(`${what}을 저장했습니다.`); } }catch(e){ fail(e); } finally{ if(k===cur){ foot(); if($('#openBox') && !$('#openBox').contains(document.activeElement)) openPaint(); } } }); };
  document.addEventListener('change', e=>{ const t=e.target, k=cur; if(!t.closest || !t.closest('#openBox')) return;
    if(t.dataset.oday){ const on=[...document.querySelectorAll('#openBox [data-oday]:checked')].map(x=>x.dataset.oday); openSave(k, {days:DOWS.filter(w=>on.includes(w))}, '영업 요일'); return; }
    const box=t.closest('[data-otime]'); if(!box) return; const m=box.querySelector('[data-cpm]'); if(t.matches('[data-cph]')) m.disabled = t.value==='';
    openSave(k, {[box.dataset.otime]:SY.timeRead(box)}, '영업시간'); });
  function foot(){ const last=D[cur].log[D[cur].log.length-1], F=$('#foot'); F.textContent = last ? `마지막 수정 ${SY.dateDisp(ymd(new Date(last.at)))} · ${last.by||''}` : ''; F.hidden=!last; }
  function render(force){ if(!loaded) return; const d=D[cur], P=photosOn(d);
    $('#nav').innerHTML = live().map(([k, nm])=>`<button type="button" role="tab" class="cf-nv${k===cur?' on':''}" aria-selected="${k===cur}" data-cafe="${esc(k)}">${esc(nm)}</button>`).join('');
    $('#copyBtn').hidden = !P.length && !val('text').trim(); btnLab(); { const each = P.length>1 && isMobile(); $('#copyBtn').textContent = P.length && isMobile() ? '이미지 저장' : '복사'; if(each) $('#copyBtn').hidden=true;
      $('#saveBtns').innerHTML = each ? P.map((p, i)=>`<button type="button" class="btn sm" data-phsave="${i}" title="이 사진 저장" aria-label="이미지${i+1} 저장">이미지${i+1}</button>`).join('') : ''; }
    if(P.length){ $('#menuBody').innerHTML = `<div class="cf-phs">${P.map((p, i)=>fig(p, i)).join('')}</div>`; phFill($('#menuBody')); P.forEach(p=>{ pngOf(p.id).catch(()=>{}); }); }
    else if(GUEST) $('#menuBody').innerHTML = val('text').trim() ? `<div class="cf-text">${esc(val('text'))}</div>` : '<p class="hint cf-none">메뉴판이 없습니다.</p>';
    else if(force || !typing('#eText')) $('#menuBody').innerHTML = `<textarea class="cf-ta" id="eText" data-k="${esc(cur)}" placeholder="글 메뉴판" aria-label="글 메뉴판" data-ime="ko" maxlength="20000">${esc(val('text'))}</textarea>`;
    if(GUEST){ $('#memoBody').innerHTML = `<div class="cf-open" id="openBox"></div>`; openPaint(); $('#foot').hidden=true; return; }
    if(force || !typing('#eMemo')) $('#memoBody').innerHTML = `<div class="cf-open" id="openBox"></div><h3 class="cf-ch"><span>메모</span></h3><textarea class="cf-ta" id="eMemo" data-k="${esc(cur)}" aria-label="메모" data-ime="ko" maxlength="20000">${esc(val('memo'))}</textarea>`;
    if(!$('#openBox').contains(document.activeElement)) openPaint();
    foot(); }
  $('#nav').addEventListener('click', e=>{ const b=e.target.closest('[data-cafe]'); if(!b || b.dataset.cafe===cur) return; flushAll(); cur=b.dataset.cafe;
    const q=new URLSearchParams(location.search); q.delete('cafe'); q.set('shop', cur); history.replaceState(null, '', location.pathname+'?'+q.toString()+location.hash); render(true); $('#menuBody').scrollTop=0; });
  SY.help($('#helpBtn'), () => '<p>업장마다 메뉴판과 메모를 봅니다. 누구나 고칠 수 있습니다.</p><ul><li>메뉴판 사진이 있으면 사진만 보이고, 사진이 없으면 글 메뉴판을 적을 수 있습니다.</li><li>영업 요일 · 영업시간은 누르면 바로 저장됩니다.</li><li>메모 · 글 메뉴판은 칸을 눌러 적고, 칸 밖을 누르면 저장됩니다.</li><li>사진은 「사진 올리기 및 변경」 창에서 고친 뒤 「저장」 을 눌러야 저장됩니다.</li><li>사진을 올리면 글 메뉴판 내용은 없어집니다. 사진은 5장까지입니다.</li><li>사진을 빼도 지워지지 않고 「지난 사진」에 남습니다.</li></ul>');

  // 사진을 누르면 가운데에 크게
  $('#menuBody').addEventListener('click', e=>{ const im=e.target.closest('.cf-ph img[src]'); if(!im) return; $('#zoomImg').src=im.src; openWin('#zoomWin'); });
  // 복사
  $('#copyBtn').onclick=async()=>{ const P=photosOn(D[cur]);
    if(P.length && isMobile()){ phSaveAll(P); return; }   // 휴대폰: 전화응대 멘트처럼 「이미지 저장」
    if(!P.length){ try{ await SY.copy(val('text')); toast('메뉴판 글을 복사했습니다.'); }catch(_){ toast('복사하지 못했습니다.'); } return; }
    if(P.length===1){ phCopy(P[0].id); return; }
    $('#phPickList').innerHTML = P.map((p, i)=>`<button type="button" class="cf-phc" data-phcopy="${esc(p.id)}" title="이 사진 복사" aria-label="${i+1}번째 사진 복사"><img data-ph="${esc(p.id)}" alt="${esc(NAME[cur])} 메뉴판 사진 ${i+1}"></button>`).join(''); openWin('#phPick'); phFill($('#phPickList')); };
  $('#phPickList').addEventListener('click', e=>{ const b=e.target.closest('[data-phcopy]'); if(b) phCopy(b.dataset.phcopy).then(()=>closeWin('#phPick')); });
  // 휴대폰 · 사진 여러 장: 장마다 단추(「이미지1 저장」 …) — 누른 장만 저장 (전화응대 멘트와 같은 모양)
  $('#saveBtns').addEventListener('click', e=>{ const b=e.target.closest('[data-phsave]'); if(!b) return; const P=photosOn(D[cur]), i=+b.dataset.phsave; if(P[i]) phSaveAll([P[i]], `${NAME[cur]} 메뉴판_${i+1}`); });

  // ---------- 사진 올리기 및 변경 창 (메뉴판 제목 옆 단추) — 올리기 · 빼기 · 순서 · 다시 올리기를 창 안에서 모아 두었다가 「저장」 을 눌러야 저장 (2026-12-12 운영팀 「저장 버튼을 만들어줘」 · 노란 점 · 뺀 사진은 지우지 않고 「지난 사진」에) ----------
  let S=null, sDirty=false, sAdded=false;   // S = 창에서 고치는 사진 목록 사본
  const sMark = on => { sDirty=on; if(!on) sAdded=false; $('#phSave').classList.toggle('dirty', on); };
  function phPaint(){ if(!sDirty || !S) S=copy(D[cur].photos);
    const P=S.filter(p=>!p.off), O=S.filter(p=>p.off).sort((a, b)=>String(b.off).localeCompare(String(a.off)));
    $('#phCur').innerHTML = P.map((p, i)=>`<figure class="cf-ph" data-pid="${esc(p.id)}" title="끌어서 순서 바꾸기"><img draggable="false" data-ph="${esc(p.id)}" alt="${esc(NAME[cur])} 메뉴판 사진 ${i+1}"><button type="button" class="cf-phx" data-phoff="${esc(p.id)}" title="이 사진 빼기" aria-label="${i+1}번째 사진 빼기"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 12h12"/></svg></button></figure>`).join('');
    $('#phAddLab').hidden = P.length>=PH_MAX; $('#phCnt').textContent = `${P.length} / ${PH_MAX}`;
    $('#phPastBox').hidden=!O.length;
    $('#phPast').innerHTML = O.map(p=>`<figure class="cf-ph"><img data-ph="${esc(p.id)}" alt="지난 메뉴판 사진"><figcaption>${esc(SY.dateDisp(ymd(new Date(p.at||p.off))))} ~ ${esc(SY.dateDisp(ymd(new Date(p.off))))} <button type="button" class="btn sm" data-phback="${esc(p.id)}">다시 올리기</button></figcaption></figure>`).join('');
    phFill($('#phWin')); }
  $('#phBtn').onclick=()=>{ if(!loaded || GUEST) return; flushAll(); $('#phErr').textContent=''; sMark(false); S=null; phPaint(); openWin('#phWin'); };
  $('#phWin').addEventListener('click', e=>{ const o=e.target.closest('[data-phoff]'), b=e.target.closest('[data-phback]'); if(!o && !b) return; const id=(o||b).dataset[o ? 'phoff' : 'phback'];
    if(b && S.filter(p=>!p.off).length>=PH_MAX){ toast(`사진은 ${PH_MAX}장까지입니다.`); return; }
    const p=S.find(x=>x.id===id); if(!p) return; if(o) p.off=new Date().toISOString(); else delete p.off; sMark(true); phPaint(); });
  // 끌어서 순서 바꾸기 (공통 모듈) · 사진 파일을 창에 끌어다 놓으면 추가 (2026-12-12 운영팀 「드래그앤 드롭으로 최대 5장 · 드래그해서 순서 변경」)
  SY.sortable($('#phCur'), {item:'.cf-ph', handle:'.cf-ph', onEnd:rows=>{ const on=rows.map(r=>S.find(p=>p.id===r.dataset.pid)).filter(Boolean); if(on.length!==S.filter(p=>!p.off).length){ phPaint(); return; }
    S=[...on, ...S.filter(p=>p.off)]; sMark(true); phPaint(); }});
  const hasFiles = e => !!e.dataTransfer && [...(e.dataTransfer.types||[])].includes('Files');
  const PW=$('#phWin');
  PW.addEventListener('dragover', e=>{ if(!hasFiles(e)) return; e.preventDefault(); e.dataTransfer.dropEffect='copy'; $('#phAddLab').classList.add('over'); });
  PW.addEventListener('dragleave', e=>{ if(!PW.contains(e.relatedTarget)) $('#phAddLab').classList.remove('over'); });
  PW.addEventListener('drop', e=>{ if(!hasFiles(e)) return; e.preventDefault(); $('#phAddLab').classList.remove('over'); addFiles([...e.dataTransfer.files].filter(f=>/^image\//.test(f.type))); });
  $('#phFile').addEventListener('change', e=>{ const files=[...(e.target.files||[])]; e.target.value=''; addFiles(files); });
  async function addFiles(files){ if(!files.length || busy || !S) return; const k=cur; busy=true;
    const left=PH_MAX-S.filter(p=>!p.off).length, got=[]; let err = files.length>left ? `사진은 ${PH_MAX}장까지입니다.` : '';
    $('#phAddLab').classList.add('busy');
    for(const f of files.slice(0, Math.max(0, left))){
      try{ const s=await phShrink(f), j=await SY.call({action:'mentImgPut', name:`식음 메뉴판 ${NAME[k]}.jpg`, mime:s.mime, data:s.data}); phCache[j.file.id]=s.url; got.push({id:j.file.id, name:j.file.name, at:new Date().toISOString(), by:me}); }
      catch(er){ err='사진을 올리지 못했습니다: '+(er.code||er.message||er); } }
    $('#phAddLab').classList.remove('busy'); busy=false;
    if(got.length && S){ S=[...S.filter(p=>!p.off), ...got, ...S.filter(p=>p.off)]; sAdded=true; sMark(true); phPaint(); }
    $('#phErr').textContent=err; }
  // 「저장」: 사진을 새로 올렸으면 글 메뉴판 내용은 없앰 (2026-12-12 운영팀 「사진을 업로드하면 텍스트 메뉴 내용은 없어지도록」)
  $('#phSave').onclick=()=>{ if(busy) return; if(!sDirty){ closeWin('#phWin', true); return; } const k=cur, next=copy(S), wipe=sAdded; busy=true; st('저장 중…','wait');
    run(async()=>{ let ok=false; try{ if(wipe) delete draft[k+'|text']; ok=await commit(k, {photos:next, ...(wipe ? {text:''} : {})}, '메뉴판 사진'); if(ok){ st(`저장됨 ${hm(new Date())}`, 'ok'); toast('메뉴판 사진을 저장했습니다.'); } else st('',''); }catch(e){ fail(e); }
      finally{ busy=false; if(ok){ sMark(false); S=null; closeWin('#phWin', true); } render(true); } }); };

  // ---------- 업장 관리: 추가 = 이름 → 새 줄을 바로 만듦 · 없애기 = 줄을 지우지 않고 history.gone {at, by}(「없앤 업장」에서 되살리기) · 하나는 남아야 함 ----------
  const caErr = m => { $('#caErr').textContent=m||''; $('#caName').classList.toggle('bad', !!m); };
  function mgrPaint(){ const G=CAFES.filter(([k])=>D[k] && D[k].gone);
    $('#cmList').innerHTML = live().map(([k, nm])=>`<li><span><b>${esc(nm)}</b></span><button type="button" class="btn sm" data-cgone="${esc(k)}">없애기</button></li>`).join('');
    $('#cmGoneBox').hidden=!G.length; $('#cmGone').innerHTML = G.map(([k, nm])=>{ const g=D[k].gone||{}; return `<li><span><b>${esc(nm)}</b><small>${g.at ? `없앰 ${esc(SY.dateDisp(ymd(new Date(g.at))))} ${esc(g.by||'')}` : ''}</small></span><button type="button" class="btn sm" data-cback="${esc(k)}">되살리기</button></li>`; }).join(''); }
  $('#mgrBtn').onclick=()=>{ if(busy || !loaded) return; flushAll(); $('#caName').value=''; caErr(''); mgrPaint(); openWin('#cafeMgr'); };
  $('#caName').addEventListener('input', ()=>caErr(''));
  $('#caName').addEventListener('keydown', e=>{ if(e.key==='Enter' && !e.isComposing){ e.preventDefault(); $('#caOk').click(); } });
  $('#caOk').onclick=async()=>{ if(busy) return; const name=$('#caName').value.trim();
    if(!name){ caErr('업장 이름을 넣어 주세요.'); $('#caName').focus(); return; }
    const dup = () => { const c=CAFES.find(([, nm])=>nmKey(nm)===nmKey(name)); return !c ? '' : D[c[0]] && D[c[0]].gone ? '없앤 업장에 같은 이름이 있습니다. 되살려 주세요.' : '이미 있는 이름입니다.'; };
    if(dup()){ caErr(dup()); $('#caName').focus(); return; }
    busy=true; $('#caOk').disabled=true; st('저장 중…','wait');
    try{ await fetchAll(true); if(dup()){ caErr(dup()); st('',''); mgrPaint(); return; }   // 그사이 다른 곳에서 같은 이름을 더했으면
      const k=SY.newId('x'), now=new Date().toISOString();
      const item={id:ID(k), callType:TYPE, saved:now, takenBy:me, owner:'', summary:`식음 메뉴 ${name} · 업장 추가`.slice(0,120), history:JSON.stringify({name, note:'', cats:[], off:[], photos:[], text:'', memo:'', log:[{at:now, by:me, what:'업장 추가'}], past:{}, at:now, by:me})};
      const j=await SY.call({action:'put', item, base:''}); item.updated=j.updated||now; SY.live.post({t:'put', item});
      CAFES.push([k, name]); NAME[k]=name; D[k]=fromItems([item], k); $('#caName').value=''; st(`저장됨 ${hm(new Date())}`, 'ok'); render(); mgrPaint(); $('#caName').focus();
    }catch(e){ st('',''); caErr(e.code==='bad_key' ? SY.authFail() : '더하지 못했습니다: '+(e.code||e.message)); }
    finally{ busy=false; $('#caOk').disabled=false; } };
  async function goneSet(k, on){ if(busy) return; busy=true; st('저장 중…','wait');
    try{ await fetchAll(true); const d=D[k]; if(!d || !!d.gone===on){ st('',''); return; }
      if(on && live().length<=1){ st('',''); toast('업장이 하나는 남아 있어야 합니다.'); return; }
      const now=new Date().toISOString(), h={...d.h, cats:Array.isArray(d.h.cats) ? d.h.cats : [], photos:d.photos, log:[...d.log, {at:now, by:me, what:on ? '업장 없앰' : '업장 되살림'}].slice(-200)};
      if(on) h.gone={at:now, by:me}; else delete h.gone;
      const item={...(d.row||{}), id:ID(k), callType:TYPE, saved:(d.row && d.row.saved)||now, takenBy:me, owner:'', summary:`식음 메뉴 ${NAME[k]} · ${on ? '없앰' : '되살림'}`.slice(0,120), history:JSON.stringify(h)};
      delete item.date; delete item.org; delete item._pending;
      const j=await SY.call({action:'put', item, base:(d.row && d.row.updated)||''});
      if(j.conflict){ try{ await fetchAll(true); }catch(_){} st('',''); toast('그사이 다른 곳에서 바뀌었습니다 — 다시 해 주세요.'); return; }
      item.updated=j.updated||now; SY.live.post({t:'put', item}); D[k]=fromItems([item], k); curFix(); st(`저장됨 ${hm(new Date())}`, 'ok');
    }catch(e){ st('',''); toast(e.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다: '+(e.code||e.message)); }
    finally{ busy=false; render(); mgrPaint(); } }
  $('#cafeMgr').addEventListener('click', e=>{ const g=e.target.closest('[data-cgone]'), b=e.target.closest('[data-cback]');
    if(b){ goneSet(b.dataset.cback, false); return; } if(!g) return; const k=g.dataset.cgone;
    if(live().length<=1){ toast('업장이 하나는 남아 있어야 합니다.'); return; }
    ask(`「${esc(NAME[k])}」을(를) 없앨까요?<br>메뉴판 · 메모는 지워지지 않고 「없앤 업장」에서 되살릴 수 있습니다.`, '없애기', ()=>goneSet(k, true)); });

  load();
  if(!GUEST) SY.live.onRev(()=>{ if(!busy) fetchAll().then(()=>{ render(); if(!$('#cafeMgr').hidden) mgrPaint(); if(!$('#phWin').hidden && !sDirty) phPaint(); }).catch(()=>{}); });   // 다른 컴퓨터에서 바뀌면 바로 (고치는 중에는 그대로 두고 저장할 때 견줌)
})();
