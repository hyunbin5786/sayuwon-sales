// ===== 운영보조 › 운영 참고 자료 · 식음 메뉴 (fnb.html · 2026-12-11 · 2026-12-12 「카페 메뉴」 cafe.html 에서 이름 · 주소를 바꿈 — 음식점도 넣을 수 있게 · 저장 자료의 id 'cafe…' · 통화 구분 「카페메뉴」 · 알림 id 'cafe' 는 그대로) — 가가빈빈 · 몽몽차방 · 현암의 메뉴를 보고(전화 · 고객 응대) · 고치고(카페팀) · 바뀌면 첫 화면 공지에 알림 =====
// 저장: 공유 기록(calls) 카페마다 한 줄 — id cafegaga · cafemong · cafehyun · 통화 구분 「카페메뉴」 · 수정 기록 칸(history) =
//   {note(카페 덧붙임 글), cats:[{id, name, note, items:[{id, name, en, price, temp('' · both · hot · ice), tags:[글], desc, addAt(새로 올린 때), priceAt · was(가격을 바꾼 때 · 앞 가격)}]}],
//    off:[내린 메뉴 = 메뉴 + {cat, catName, offAt, offBy}], photos:[{id, name, at, by, off(뺀 때)}], log:[{at, by, what}], past:{'YYYY-MM':{note, cats}}(그 달 끝의 메뉴), at, by}
//   아직 아무도 저장하지 않은 카페는 아래 DEFAULT(2026-12-11 메뉴판 사진 · 글에서 옮겨 적은 처음 자료)를 보임(카페팀 허락을 받은 자료라 따로 표시하지 않음 · 2026-12-11) — 처음 저장할 때부터 DB 의 것
//   서버 코드는 그대로: 저장 = put + base(연 뒤 다른 저장이 있었으면 서버가 저장하지 않고 알려 줌 · api 34) · 사진 = mentImgPut · mentImgGet(멘트 이미지와 같은 저장소)
// 카페 관리 (2026-12-12 운영팀 「카페 관리라는 버튼 · 추가할 수도 없앨 수도」): 「카페 관리」 창 — 추가 = 새 줄 id 'cafe'+열쇠(x…) · 통화 구분 「카페메뉴」 · history 에 name(카페 이름) — 카페 목록 = 아래 세 곳 + 그런 줄들(만든 순서) · 없애기 = 줄은 그대로 두고 history.gone {at, by}(되살리기 = 그 값을 뺌) · 표 · 칸 · 서버는 그대로
// HOT / ICE 표시: 정하지 않은 메뉴(temp 가 빔)는 표시 없음 — 담당이 「수정」에서 직접 고름 (2026-12-12 운영팀 「정해지지 않으면 정해지지 않음으로 · 관리하는 사람이 직접 수정」 · 같은 날 잠깐 넣었던 「비어 있으면 둘 다」 는 뺌)
// 메뉴는 지우지 않는다: 「내리기」 = off 로 옮김(「내린 메뉴」 창에서 다시 올림) · 사진을 빼도 줄은 남음(off)
// 공지: 저장했을 때 새 메뉴 · 가격 바뀜 · 내린 메뉴가 있으면 첫 화면 공지(noticedb)의 「○월 카페 메뉴」 글 하나에(달마다 하나 · 세 카페 함께) 이어 적음 · 그 달 말일까지 게시 · 공지에서 누르면 이 화면으로 · 「공지에 올리지 않음」 체크면 안 올림
// 지난 메뉴: 달이 바뀐 뒤 처음 저장할 때 앞 달 끝의 메뉴를 past 에 남김 → 「시기」 고르기로 그 달의 메뉴를 봄(보기만)
// 담당 · 알림: 공통 업무 설정 줄 commondb rules 의 cafe {on, owner} — 매월 1일 「카페 메뉴 점검」(첫 화면 공통 업무 · 담당이 있으면 그 사람 나의 할일 · 그 달에 세 카페 메뉴가 모두 저장되면 누가 했든 빠짐 · 아니면 체크해서 끝냄 — js/opslib.js opsCafeSaved · js/portal/02-dash-tasks.js commonExtra · 자동 알림 목록 SY_AUTO 의 cafe)
(function(){
  const $ = s => document.querySelector(s), esc = SY.esc;
  const user = SY.user() || {}, me = user.name || ''; $('#me').innerHTML = me ? `👤 <b>${esc(me)}</b>` : '';
  const toast = (m, ms=2800) => SY.toast(m, ms), st = SY.saveSt;
  const CAFES = [['gaga','가가빈빈'], ['mong','몽몽차방'], ['hyun','현암']], NAME = Object.fromEntries(CAFES), TYPE = '카페메뉴';
  const ID = k => 'cafe'+k;
  const TEMP = {both:'HOT · ICE', hot:'HOT만', ice:'ICE만'}, tempOf = t => TEMP[t] ? t : '';   // 정하지 않았으면 표시 없음
  const BASE_N = CAFES.length, nmKey = s => String(s||'').toLowerCase().replace(/\s+/g, '');
  const NEW_DAYS = 7, PH_MAX = 6;
  const pad = n => String(n).padStart(2,'0');
  const ymd = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
  const hm = d => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const won = n => SY.won(n)+'원';
  const recent = iso => !!iso && Date.now()-new Date(iso).getTime() < NEW_DAYS*864e5;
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

  // ---------- 상태 ----------
  const D = {};   // 카페마다 {note, cats, off, photos, log, row(DB 의 줄 · 없으면 null)}
  let cur = (q => q.get('shop') || q.get('cafe') || 'gaga')(new URLSearchParams(location.search));   // fnb.html?shop=mong (예전 ?cafe= 도 받음)   // 더한 카페는 불러온 뒤에야 알 수 있어 그때 확인(curFix)
  const live = () => CAFES.filter(([k])=>!(D[k] && D[k].gone));   // 없애지 않은 카페
  const curFix = () => { if(!NAME[cur] || (D[cur] && D[cur].gone)) cur=(live()[0] || CAFES[0])[0]; };
  let loaded=false, busy=false, E=null, base=null, dirty=false, era='';   // E = 고치는 중인 사본 · base = 고치기 시작할 때의 모습(견줄 것) · era = 보는 시기('' = 지금 · 'YYYY-MM')
  const editing = () => !!E;
  let teamH=null;   // 팀 자료(teamdb) — 담당 후보의 F&B 팀
  const actives = d => d.cats.flatMap(c=>c.items);
  const photosOn = d => (d.photos||[]).filter(p=>!p.off);
  // 시기 (지난 메뉴): past['YYYY-MM'] = 그 달 끝의 메뉴 · 저장이 없던 달은 그 앞 달 것 그대로 · 마지막으로 저장한 달부터는 지금 메뉴
  const nowYm = () => ymd(new Date()).slice(0,7), ymOf = iso => iso ? ymd(new Date(iso)).slice(0,7) : '';
  const ymAdd = (ym, n) => { const [y,m]=ym.split('-').map(Number), x=new Date(y, m-1+n, 1); return `${x.getFullYear()}-${pad(x.getMonth()+1)}`; };
  const ymLab = ym => `${+ym.slice(0,4)}년 ${+ym.slice(5)}월`;
  const pastKeys = d => Object.keys(d.past||{}).filter(k=>/^\d{4}-\d{2}$/.test(k)).sort();
  const lastYm = d => (d.row && ymOf(d.at)) || nowYm();   // 지금 메뉴가 된 달
  function eras(d){ const now=nowYm(), first=[...pastKeys(d), lastYm(d), now].sort()[0], out=[]; for(let m=now, i=0; m>=first && i<240; m=ymAdd(m,-1), i++) out.push(m); return out; }   // 이번 달부터 거꾸로
  function eraOf(d){ if(!era || era>=lastYm(d)) return null; const k=pastKeys(d).filter(x=>x<=era).pop(); return k ? d.past[k] : null; }   // 그 달의 메뉴 {note, cats} · 지금 메뉴면 null

  function fromItems(items, k){ const it=(items||[]).find(x=>x.id===ID(k) && !x.deleted); let h=null; try{ h=JSON.parse((it && it.history)||'null'); }catch(_){}
    if(it && h && Array.isArray(h.cats)) return {note:h.note||'', cats:h.cats.map(c=>({...c, items:Array.isArray(c.items)?c.items:[]})), off:Array.isArray(h.off)?h.off:[], photos:Array.isArray(h.photos)?h.photos:[], log:Array.isArray(h.log)?h.log:[], past:(h.past && typeof h.past==='object') ? h.past : {}, at:h.at||it.updated||'', row:it, ...(h.name ? {name:String(h.name)} : {}), ...(h.gone ? {gone:h.gone} : {})};
    return {...copy(DEFAULT[k]), past:{}, at:'', row:null}; }
  async function fetchAll(fresh){ const j=await SY.list(fresh ? {fresh:1} : {}), items=SY.live.apply(j.items||[]); cafesFrom(items); CAFES.forEach(([k])=>{ D[k]=fromItems(items, k); }); curFix(); { const tm=items.find(x=>x.id===SY_TEAM.ID && !x.deleted); try{ teamH=JSON.parse((tm && tm.history)||'null')||teamH; }catch(_){} } return items; }
  // 더한 카페: 통화 구분 「카페메뉴」 · id 'cafe…' · history.name 이 있는 줄 (처음 세 곳 뒤에 만든 순서로)
  function cafesFrom(items){ const ex=[]; (items||[]).forEach(it=>{ if(!it || it.deleted || it.callType!==TYPE || !/^cafe./.test(String(it.id))) return; const k=String(it.id).slice(4); if(CAFES.slice(0, BASE_N).some(c=>c[0]===k)) return;
      let h=null; try{ h=JSON.parse(it.history||'null'); }catch(_){} const nm=h && Array.isArray(h.cats) && String(h.name||'').trim(); if(nm) ex.push([k, nm, it.saved||'']); });
    ex.sort((a, b)=>String(a[2]).localeCompare(String(b[2])));
    CAFES.slice(BASE_N).forEach(([k])=>{ delete NAME[k]; }); CAFES.length=BASE_N; ex.forEach(([k, nm])=>{ CAFES.push([k, nm]); NAME[k]=nm; }); }
  // 불러오는 동안 = 실제 화면과 같은 틀(분류 상자 · 이름 줄 · 가격) 안에 막대 (2026-12-11 운영팀 「스켈레톤이 화면이랑 안 맞음」)
  const skHTML = () => { const b=(w, c)=>`<span class="sy-skel-b${c ? ' '+c : ''}" style="width:${w}"></span>`, row=i=>`<li class="cf-i">${b([46,58,38,52][i%4]+'%')}${b('56px')}${i%2 ? `<p class="cf-d">${b([72,60][i%3%2]+'%', 'sm')}</p>` : ''}</li>`;
    return `<div class="cf-cols cf-skl sy-skel" role="status" aria-busy="true"><span class="sy-skel-sr">식음 메뉴를 불러오는 중</span>${[4,3,4].map(n=>`<section class="cf-c"><h3>${b('34%', 'lg')}</h3><ul class="cf-list">${Array.from({length:n}, (_, i)=>row(i)).join('')}</ul></section>`).join('')}</div>`; };
  async function load(){ st('불러오는 중…','wait'); if(!loaded) $('#body').innerHTML=skHTML();
    try{ await fetchAll(); loaded=true; st('',''); }
    catch(e){ CAFES.forEach(([k])=>{ if(!D[k]) D[k]={...copy(DEFAULT[k]), past:{}, at:'', row:null}; }); curFix(); loaded=true; st(e.code==='bad_key' ? SY.authFail() : '불러오지 못함 — 잠시 뒤 다시 열어 주세요', 'bad'); }
    render(); }

  // ---------- 보는 화면 ----------
  const tempTag = t => { t=tempOf(t); return TEMP[t] ? `<span class="cf-temp ${t}">${TEMP[t]}</span>` : ''; };
  const itemLi = (m, old) => `<li class="cf-i"><div class="cf-il"><span class="cf-n">${esc(m.name)}</span>${m.en ? `<small class="cf-en">${esc(m.en)}</small>` : ''}${tempTag(m.temp)}`
    + (m.tags||[]).map(t=>`<span class="cf-tag">${esc(t)}</span>`).join('')
    + (old ? '' : recent(m.addAt) ? '<span class="cf-tag new">새 메뉴</span>' : '')   // 「가격 바뀜」 이름표는 붙이지 않음 (2026-12-12 운영팀 「가격이 바뀌었더라도 가격바뀜이라고 안 뜨게」 · 바꾼 때 priceAt · 앞 가격 was 는 그대로 남김)
    + `</div><b class="cf-p">${esc(won(m.price))}</b>${m.desc ? `<p class="cf-d">${esc(m.desc)}</p>` : ''}</li>`;
  const catBox = (c, old) => `<section class="cf-c"><h3><span>${esc(c.name)}</span>${c.note ? `<small>${esc(c.note)}</small>` : ''}</h3>`
    + ((c.items||[]).length ? `<ul class="cf-list">${c.items.map(m=>itemLi(m, old)).join('')}</ul>` : '<p class="hint">메뉴가 없습니다.</p>') + `</section>`;
  function viewHTML(P){ const cats=(P || D[cur]).cats||[];
    return cats.length ? `<div class="cf-cols">${cats.map(c=>catBox(c, !!P)).join('')}</div>` : `<p class="hint cf-none">${P ? '메뉴가 없습니다.' : '메뉴가 없습니다. 「수정」으로 넣어 주세요.'}</p>`; }
  function metaHTML(P){ const d=D[cur], L=[];
    if(P){ if(P.note) L.push(`<span class="cf-cnote">※ ${esc(P.note)}</span>`); return L.join(''); }
    if(d.note) L.push(`<span class="cf-cnote">※ ${esc(d.note)}</span>`);
    return L.join(''); }
  function render(){ if(!loaded) return;
    $('#tabs').innerHTML = live().map(([k, nm])=>`<button type="button" role="tab" class="cf-tab${k===cur?' on':''}" aria-selected="${k===cur}" data-cafe="${esc(k)}"${editing()?' disabled':''}>${esc(nm)}</button>`).join('');
    $('#viewBar').hidden=editing(); $('#editBar').hidden=!editing();
    if(editing()){ $('#foot').hidden=true; renderEdit(); return; }
    const d=D[cur], n=photosOn(d).length, now=nowYm(), EL=eras(d); if(era && (era===now || !EL.includes(era))) era='';
    $('#era').innerHTML = EL.map(m=>`<option value="${m===now ? '' : m}"${(m===now ? '' : m)===era ? ' selected' : ''}>${ymLab(m)}${m===now ? ' (지금)' : ''}</option>`).join('');
    const P=eraOf(d);
    $('#meta').innerHTML = metaHTML(P); $('#meta').hidden = !$('#meta').innerHTML;
    { const last=d.log[d.log.length-1], F=$('#foot'); F.hidden = !!P || !last; F.textContent = last && !P ? `마지막 수정 ${SY.dateDisp(ymd(new Date(last.at)))} · ${last.by||''}` : ''; }   // 오른쪽 아래 (2026-12-11)
    $('#phBtn').disabled=!n || !!P; $('#phBtn').textContent = n ? '메뉴판 사진 복사' : '메뉴판 사진 없음';
    $('#editBtn').disabled=!!P || !canEdit(); $('#mgrBtn').disabled=!canEdit();
    $('#body').innerHTML = viewHTML(P); if(!P) phWarm(); }
  $('#era').addEventListener('change', e=>{ era=e.target.value; render(); $('#body').scrollTop=0; });
  $('#tabs').addEventListener('click', e=>{ const b=e.target.closest('[data-cafe]'); if(!b || editing()) return; cur=b.dataset.cafe; history.replaceState(null, '', location.pathname+'?shop='+encodeURIComponent(cur)+location.hash); render(); $('#body').scrollTop=0; });
  SY.help($('#helpBtn'), () => `<p>「담당」으로 고른 사람만 「수정」으로 고칠 수 있습니다 (담당이 없으면 누구나 · 관리자 계정은 늘).</p><ul><li>새로 올린 메뉴는 「새 메뉴」 이름표가 ${NEW_DAYS}일 동안 붙습니다.</li><li>저장했을 때 새 메뉴 · 가격 바뀜 · 내린 메뉴가 있으면 첫 화면 공지의 「○월 식음 메뉴」 글에 저절로 이어 적힙니다 (그 달 말일까지 게시).</li><li>내린 메뉴는 지워지지 않고 「수정」 › 「내린 메뉴」에서 다시 올릴 수 있습니다.</li><li>시기를 지난달로 고르면 그 달 끝의 메뉴가 보입니다 (보기만).</li><li>「수정」을 누를 때마다 메뉴판 사진을 그대로 둘지 묻고, 새 사진을 올리면 사진의 글자를 읽어 메뉴 이름 · 영문 이름 · 가격 · 설명 · HOT/ICE 를 먼저 채웁니다 — 빨간 칸은 검토가 필요한 곳(지금 메뉴와 사진이 다르거나 · 사진에서 채워 넣었거나 · 사진에서 못 읽은 메뉴), 노란 칸은 지금 메뉴에는 없고 사진에만 있는 새 메뉴입니다 (잘못 읽을 수 있으니 점검하고 저장해 주세요).</li><li>담당에게는 매월 1일 「식음 메뉴 점검」이 나의 할일로 갑니다 (담당이 없으면 첫 화면 공통 업무 · 머리줄 「알림」에서 켜고 끔). 그 달에 모든 카페의 메뉴가 저장되면 — 누가 저장했든 — 그 달 점검은 끝난 것으로 보고 사라지고, 아니면 체크해서 끝냅니다.</li></ul>`);

  // ---------- 창 (공통: × · 바깥 · Esc) ----------
  const wins = ['#cafeMgr', '#ocrWin', '#phChk', '#phPick', '#offModal', '#phModal'];
  const openWin = id => { $(id).hidden=false; }, closeWin = id => { $(id).hidden=true; };
  document.addEventListener('click', e=>{ const x=e.target.closest('[data-x]'); if(x){ closeWin('#'+x.closest('.pmodal').id); return; }
    if(e.target.classList && e.target.classList.contains('pmodal') && e.target.id!=='askModal' && e.target.id!=='alModal') closeWin('#'+e.target.id); });
  document.addEventListener('keydown', e=>{ if(e.key!=='Escape' || document.documentElement.classList.contains('sy-sorting')) return;
    if(!$('#askModal').hidden){ $('#askModal').hidden=true; return; } const w=wins.find(id=>!$(id).hidden); if(w) closeWin(w); });
  function tell(html){ $('#askMsg').innerHTML=html; $('#askNo').hidden=true; $('#askYes').textContent='확인'; $('#askModal').hidden=false; $('#askYes').onclick=()=>{ $('#askModal').hidden=true; $('#askNo').hidden=false; $('#askYes').onclick=null; }; }
  const ask = (html, yes, fn) => { $('#askNo').hidden=false; $('#askYes').onclick=null; SY.ask(html, fn, yes); };

  // ---------- 메뉴판 사진 ----------
  const phCache={}, phWait={};
  const phLoad = id => phCache[id] ? Promise.resolve(phCache[id]) : (phWait[id] ||= SY.call({action:'mentImgGet', id}).then(j=>(phCache[id]=`data:${j.file.mime};base64,${j.file.data}`)).catch(e=>{ delete phWait[id]; throw e; }));
  const phFill = root => root.querySelectorAll('img[data-ph]').forEach(im=>{ phLoad(im.dataset.ph).then(u=>{ im.src=u; }).catch(()=>{ im.alt='사진을 불러오지 못했습니다'; im.classList.add('bad'); }); });
  // 메뉴판 사진 복사 (2026-12-11 운영팀 「사진 보기 대신 복사」 · 전화응대 멘트의 이미지 복사와 같은 방식): 그림을 미리 PNG 로 만들어 두고 누르는 순간 클립보드에 → 카카오톡 등에 붙여넣기 · 휴대폰은 공유 창
  //  사진이 한 장이면 바로 · 여러 장이면 고르는 창(누른 사진을 복사)
  const pngCache={}, pngWait={}, isMobile = () => matchMedia('(max-width:700px)').matches;
  function pngOf(id){ if(pngCache[id]) return Promise.resolve(pngCache[id]);
    return pngWait[id] ||= phLoad(id).then(url=>new Promise((ok, no)=>{ const im=new Image(); im.onload=()=>{ const c=document.createElement('canvas'); c.width=im.naturalWidth; c.height=im.naturalHeight; c.getContext('2d').drawImage(im,0,0); c.toBlob(b=>{ if(!b) return no(new Error('png')); pngCache[id]=b; ok(b); }, 'image/png'); }; im.onerror=()=>no(new Error('img')); im.src=url; })).catch(e=>{ delete pngWait[id]; throw e; }); }
  const phWarm = () => photosOn(D[cur]).forEach(p=>{ pngOf(p.id).catch(()=>{}); });
  async function phCopy(id){
    try{
      if(isMobile() && navigator.share){ const f=new File([pngCache[id] || await pngOf(id)], `${NAME[cur]} 메뉴판.png`, {type:'image/png'});
        if(!navigator.canShare || navigator.canShare({files:[f]})){ await navigator.share({files:[f]}); return; } }
      await navigator.clipboard.write([new ClipboardItem({'image/png': pngCache[id] || pngOf(id)})]);
      toast('메뉴판 사진을 복사했습니다. 보낼 곳에 붙여넣으세요 (Ctrl+V).', 3600);
    }catch(e){ if(e && e.name==='AbortError') return; toast('사진을 복사하지 못했습니다 — 잠시 뒤 다시 눌러 주세요.', 4000); } }
  $('#phBtn').onclick=()=>{ const P=photosOn(D[cur]); if(!P.length) return; if(P.length===1){ phCopy(P[0].id); return; }
    $('#phPickList').innerHTML = P.map((p, i)=>`<button type="button" class="cf-phc" data-phcopy="${esc(p.id)}" title="이 사진 복사" aria-label="${i+1}번째 사진 복사"><img data-ph="${esc(p.id)}" alt="${esc(NAME[cur])} 메뉴판 사진 ${i+1}"></button>`).join(''); openWin('#phPick'); phFill($('#phPickList')); };
  $('#phPickList').addEventListener('click', e=>{ const b=e.target.closest('[data-phcopy]'); if(b) phCopy(b.dataset.phcopy).then(()=>closeWin('#phPick')); });
  function phShrink(file){ return new Promise((ok, no)=>{ const url=URL.createObjectURL(file), im=new Image();
    im.onload=()=>{ try{ const draw = (max, q) => { const k=Math.min(1, max/Math.max(im.naturalWidth, im.naturalHeight)), w=Math.max(1, Math.round(im.naturalWidth*k)), h=Math.max(1, Math.round(im.naturalHeight*k));
          const c=document.createElement('canvas'); c.width=w; c.height=h; const g=c.getContext('2d'); g.fillStyle='#fff'; g.fillRect(0,0,w,h); g.drawImage(im,0,0,w,h); return c.toDataURL('image/jpeg', q); };
        let u=draw(2400, 0.86); if(u.length>4.5e6) u=draw(1800, 0.8);   // 글자가 읽히게 크게 · 서버 한도(5MB) 안으로
        URL.revokeObjectURL(url); ok({mime:'image/jpeg', data:u.split(',')[1], url:u}); }catch(e){ URL.revokeObjectURL(url); no(e); } };
    im.onerror=()=>{ URL.revokeObjectURL(url); no(new Error('이 파일은 사진으로 열 수 없습니다')); }; im.src=url; }); }
  function phEditPaint(){ const P=photosOn(E);
    $('#phList').innerHTML = P.length ? P.map(p=>`<figure class="cf-ph"><img data-ph="${esc(p.id)}" alt="메뉴판 사진"><button type="button" class="btn sm" data-phoff="${esc(p.id)}">빼기</button></figure>`).join('') : '<p class="hint">올려 둔 메뉴판 사진이 없습니다.</p>';
    phFill($('#phList')); }
  $('#phEditBtn').onclick=()=>{ $('#phErr').textContent=''; phEditPaint(); openWin('#phModal'); };
  $('#phList').addEventListener('click', e=>{ const b=e.target.closest('[data-phoff]'); if(!b) return; const p=E.photos.find(x=>x.id===b.dataset.phoff); if(p){ p.off=new Date().toISOString(); touch(); phEditPaint(); } });
  $('#phFile').addEventListener('change', async e=>{ const files=[...(e.target.files||[])]; e.target.value=''; if(!files.length || !E) return;
    const gate=phGate; phGate=false; const old=gate ? photosOn(E).map(p=>p.id) : [], got=[];
    const left=PH_MAX-(gate ? 0 : photosOn(E).length), err=gate ? $('#phChkErr') : $('#phErr'); err.textContent = files.length>left ? `사진은 ${PH_MAX}장까지입니다.` : '';
    $('#phChkFix').disabled=true;
    $('#phAddLab').classList.add('busy');
    for(const f of files.slice(0, Math.max(0, left))){
      try{ const s=await phShrink(f), j=await SY.call({action:'mentImgPut', name:`카페 메뉴판 ${NAME[cur]}.jpg`, mime:s.mime, data:s.data});
        phCache[j.file.id]=s.url; if(gate && !got.length){ const now=new Date().toISOString(); E.photos.forEach(p=>{ if(old.includes(p.id)) p.off=now; }); }   // 새 사진이 올라간 뒤에 앞 사진을 뺌
        E.photos.push({id:j.file.id, name:j.file.name, at:new Date().toISOString(), by:me}); got.push(j.file.id); touch(); phEditPaint();
      }catch(er){ err.textContent='사진을 올리지 못했습니다: '+(er.code||er.message||er); } }
    $('#phAddLab').classList.remove('busy'); $('#phChkFix').disabled=false;
    if(got.length){ closeWin('#phChk'); closeWin('#phModal'); ocrRun(got); } });

  // ---------- 고치는 화면 ----------
  const touch = () => { dirty=true; $('#saveBtn').classList.add('dirty'); };
  const catOf = id => E.cats.find(c=>c.id===id);
  const findItem = id => { for(const c of E.cats){ const i=c.items.findIndex(m=>m.id===id); if(i>=0) return {c, i, m:c.items[i]}; } return null; };
  let ocrMark=new Map();   // 메뉴 id → 사진에서 읽어 넣은 표시(글자 여럿): n 새 줄 · p 가격 · e 영문 · d 설명 · t HOT/ICE · g 이름표 · x 사진에서 못 읽음 · c 지금 메뉴인데 사진의 가격이 다름(빨간 칸 — 정말 바뀐 것인지 잘못 읽은 것인지 사람이 봄 · 앞 가격은 ocrWas) (화면 표시만 · 저장 자료에 안 들어감)
  //  색 (2026-12-12 운영팀 「빨강 = 검토 필요한 모든 것 · 노랑 = 지금 메뉴에는 없는데 사진에는 있는 것」): 빨강 = 지금 메뉴의 줄에서 사진과 다르거나(c 가격 · E 영문 · T HOT/ICE · G 이름표 — 가격만 사진 값으로 바꾸고 나머지는 지금 값 그대로 · 사진 값은 말풍선) 사진에서 채운 빈 칸(e · d · t · g) · 사진에서 못 읽은 메뉴의 이름(x) / 노랑 = 사진에만 있는 새 줄(n)의 채워진 칸 모두 · 주황은 없앰
  let ocrWas=new Map();   // 메뉴 id → {price(사진을 읽기 전 가격), en · temp · tags(사진에서 읽은 값 — 지금 값과 달라 덮어쓰지 않은 것)} — 칸의 말풍선
  const tipOf = (m, f) => { const t=ocrWas.get(m.id); if(!t || t[f]==null) return ''; return ` title="${esc(f==='price' ? `앞 가격 ${won(t.price)} — 사진에서 읽은 가격이 다릅니다` : `사진에서는 「${t[f]}」`)}"`; };
  const rowHTML = (m, c) => `<div class="cf-er${[...(ocrMark.get(m.id)||'')].map(x=>' o-'+x).join('')}" data-mid="${esc(m.id)}">${SY.dragHandle().replace('class="sy-drag"', 'class="sy-drag cf-mdrag"')}`
    + `<input class="cf-in f-name" data-f="name" value="${esc(m.name)}" placeholder="이름" aria-label="이름" data-ime="ko" maxlength="60" autocomplete="off"${ocrMark.get(m.id)==='x' ? ' title="새 메뉴판 사진에서 읽지 못한 메뉴"' : ''}>`
    + `<input class="cf-in f-en" data-f="en" value="${esc(m.en||'')}" placeholder="영문 이름" aria-label="영문 이름" maxlength="80" autocomplete="off"${tipOf(m, 'en')}>`
    + `<input class="cf-in f-price" data-f="price" value="${m.price===''||m.price==null ? '' : esc(SY.won(m.price))}" placeholder="가격" aria-label="가격 (원)" inputmode="numeric" maxlength="9" autocomplete="off"${tipOf(m, 'price')}>`
    + `<select class="sy-sel f-temp${tempOf(m.temp) ? '' : ' t0'}" data-f="temp" aria-label="HOT / ICE"${tipOf(m, 'temp')}>${[['','표시 없음'],['both','HOT · ICE'],['hot','HOT만'],['ice','ICE만']].map(([v,l])=>`<option value="${v}"${tempOf(m.temp)===v?' selected':''}>${l}</option>`).join('')}</select>`
    + `<input class="cf-in f-tags" data-f="tags" value="${esc((m.tags||[]).join(', '))}" placeholder="이름표 (쉼표로 여럿)" aria-label="이름표" data-ime="ko" maxlength="60" autocomplete="off"${tipOf(m, 'tags')}>`
    + `<select class="sy-sel f-cat" data-f="cat" aria-label="분류" title="다른 분류로 옮기기">${E.cats.map(x=>`<option value="${esc(x.id)}"${x.id===c.id?' selected':''}>${esc(x.name||'(이름 없는 분류)')}</option>`).join('')}</select>`
    + `<button type="button" class="btn sm f-off" data-moff>내리기</button>`
    + `<input class="cf-in f-desc" data-f="desc" value="${esc(m.desc||'')}" placeholder="설명" aria-label="설명" data-ime="ko" maxlength="200" autocomplete="off"></div>`;
  const ecHTML = c => `<section class="cf-ec" data-cid="${esc(c.id)}"><div class="cf-ech">${SY.dragHandle('끌어서 분류 순서 바꾸기').replace('class="sy-drag"', 'class="sy-drag cf-cdrag"')}`
    + `<input class="cf-in c-name" data-cf="name" value="${esc(c.name)}" placeholder="분류 이름" aria-label="분류 이름" data-ime="ko" maxlength="40" autocomplete="off">`
    + `<input class="cf-in c-note" data-cf="note" value="${esc(c.note||'')}" placeholder="분류 덧붙임 글" aria-label="분류 덧붙임 글" data-ime="ko" maxlength="60" autocomplete="off">`
    + `<button type="button" class="btn sm" data-cdel>분류 빼기</button></div>`
    + `<div class="cf-erows">${c.items.map(m=>rowHTML(m, c)).join('')}</div><button type="button" class="btn sm cf-madd" data-madd>＋ 메뉴</button></section>`;
  function renderEdit(){ const y=$('#body').scrollTop;
    $('#eName').textContent=NAME[cur]; $('#offBtn').textContent=`내린 메뉴 ${E.off.length}`; $('#offBtn').disabled=!E.off.length;
    $('#saveBtn').classList.toggle('dirty', dirty);
    $('#meta').hidden=false; $('#meta').innerHTML=`<input class="cf-in cf-enote" id="eNote" value="${esc(E.note||'')}" placeholder="카페 덧붙임 글" aria-label="카페 덧붙임 글" data-ime="ko" maxlength="100" autocomplete="off">`
      + (ocrMark.size ? '<span class="cf-legend"><span class="cf-lg red">빨강</span>검토 필요 — 지금 메뉴와 사진이 다르거나 사진에 없는 것<span class="cf-lg yel">노랑</span>지금 메뉴에는 없고 사진에만 있는 것</span>' : '');   // 색의 뜻 (2026-12-12 운영팀 「각 색깔의 의미를 위에도」 · 사진을 읽은 뒤에만)
    $('#body').innerHTML = `<div class="cf-ed" id="edCats">${E.cats.map(ecHTML).join('')}</div>` + (E.cats.length ? '' : '<p class="hint cf-none">분류가 없습니다. 「＋ 분류」를 눌러 주세요.</p>');
    $('#body').scrollTop=y;
    SY.sortable($('#edCats'), {item:'.cf-ec', handle:'.cf-cdrag', onEnd:secs=>{ const ids=secs.map(s=>s.dataset.cid); E.cats.sort((a,b)=>ids.indexOf(a.id)-ids.indexOf(b.id)); touch(); }});
    $('#body').querySelectorAll('.cf-erows').forEach(box=>SY.sortable(box, {item:'.cf-er', handle:'.cf-mdrag', onEnd:rows=>{ const c=catOf(box.closest('.cf-ec').dataset.cid), ids=rows.map(r=>r.dataset.mid); if(c){ c.items.sort((a,b)=>ids.indexOf(a.id)-ids.indexOf(b.id)); touch(); } }})); }
  $('#meta').addEventListener('input', e=>{ if(e.target.id==='eNote' && E){ E.note=e.target.value.trim(); touch(); } });
  $('#body').addEventListener('input', e=>{ if(!E) return; const t=e.target;
    if(t.dataset.cf){ const c=catOf(t.closest('.cf-ec').dataset.cid); if(c){ c[t.dataset.cf]=t.value.trim(); touch(); } return; }
    const f=t.dataset.f, row=t.closest('.cf-er'); if(!f || !row || f==='cat') return; const F=findItem(row.dataset.mid); if(!F) return;
    if(f==='price'){ const dg=t.value.replace(/\D/g,''); t.value = dg ? SY.won(+dg) : ''; F.m.price = dg ? +dg : ''; }
    else if(f==='tags') F.m.tags = t.value.split(/[,，]/).map(s=>s.trim()).filter(Boolean);
    else F.m[f] = f==='temp' ? t.value : t.value.trim();
    t.classList.remove('bad'); touch(); });
  $('#body').addEventListener('change', e=>{ const t=e.target; if(!E || t.dataset.f!=='cat') return; const F=findItem(t.closest('.cf-er').dataset.mid), to=catOf(t.value); if(!F || !to || to===F.c) return;
    F.c.items.splice(F.i, 1); to.items.push(F.m); touch(); renderEdit(); });   // 다른 분류로 옮기기 (그 분류의 맨 끝)
  $('#body').addEventListener('click', e=>{ if(!E) return; const sec=e.target.closest('.cf-ec'); if(!sec) return; const c=catOf(sec.dataset.cid); if(!c) return;
    if(e.target.closest('[data-madd]')){ const m={id:SY.newId('m'), name:'', en:'', price:'', temp:'', tags:[], desc:''}; c.items.push(m); touch(); renderEdit(); const i=$(`.cf-er[data-mid="${m.id}"] .f-name`); if(i) i.focus(); return; }
    if(e.target.closest('[data-cdel]')){ if(c.items.length){ toast('이 분류의 메뉴를 먼저 다른 분류로 옮기거나 내려 주세요.'); return; } E.cats=E.cats.filter(x=>x!==c); touch(); renderEdit(); return; }
    if(e.target.closest('[data-moff]')){ const F=findItem(e.target.closest('.cf-er').dataset.mid); if(!F) return; F.c.items.splice(F.i, 1);
      if(String(F.m.name||'').trim()) E.off.push({...F.m, cat:c.id, catName:c.name, offAt:new Date().toISOString(), offBy:me});   // 이름도 없는 빈 줄은 그냥 뺌
      touch(); renderEdit(); } });
  $('#catAdd').onclick=()=>{ const c={id:SY.newId('c'), name:'', note:'', items:[]}; E.cats.push(c); touch(); renderEdit(); const i=$(`.cf-ec[data-cid="${c.id}"] .c-name`); if(i){ i.scrollIntoView({block:'nearest'}); i.focus(); } };
  // 내린 메뉴: 다시 올리기 = 원래 분류(없어졌으면 같은 이름 · 그것도 없으면 맨 끝 분류 · 분류가 없으면 새로)의 맨 끝으로
  function offPaint(){ $('#offList').innerHTML = E.off.length ? E.off.slice().reverse().map(m=>`<li><span><b>${esc(m.name)}</b> ${esc(won(m.price))}<small>${esc(m.catName||'')}${m.offAt ? ` · 내림 ${esc(SY.dateDisp(ymd(new Date(m.offAt))))} ${esc(m.offBy||'')}` : ''}</small></span><button type="button" class="btn sm" data-mon="${esc(m.id)}">다시 올리기</button></li>`).join('') : '<li class="hint">내린 메뉴가 없습니다.</li>'; }
  $('#offBtn').onclick=()=>{ offPaint(); openWin('#offModal'); };
  $('#offList').addEventListener('click', e=>{ const b=e.target.closest('[data-mon]'); if(!b) return; const i=E.off.findIndex(m=>m.id===b.dataset.mon); if(i<0) return;
    const {cat, catName, offAt, offBy, ...m}=E.off.splice(i, 1)[0];
    let c=catOf(cat) || E.cats.find(x=>x.name===catName) || E.cats[E.cats.length-1]; if(!c){ c={id:SY.newId('c'), name:catName||'메뉴', note:'', items:[]}; E.cats.push(c); }
    c.items.push(m); touch(); offPaint(); renderEdit(); });

  async function startEdit(){ if(busy || !loaded) return; busy=true; st('최신 내용을 받는 중…','wait'); await alLoad();
    if(!canEdit()){ busy=false; st('',''); render(); toast('담당만 수정할 수 있습니다.'); return; }
    try{ await fetchAll(true); st('',''); }catch(e){ st('',''); toast(e.code==='bad_key' ? SY.authFail() : '최신 내용을 받지 못했습니다 — 잠시 뒤 다시 해 주세요.'); busy=false; return; }
    busy=false; const d=D[cur]; E={note:d.note, cats:copy(d.cats), off:copy(d.off), photos:copy(d.photos)}; base=copy(E); dirty=false; era=''; ocrMark=new Map(); ocrWas=new Map(); $('#noNotice').checked=false; render(); phChkOpen(); }
  const endEdit = () => { E=null; base=null; dirty=false; ocrMark=new Map(); ocrWas=new Map(); wins.forEach(closeWin); render(); };
  $('#editBtn').onclick=startEdit;
  $('#cancelBtn').onclick=()=>{ if(!dirty){ endEdit(); return; } ask('저장하지 않은 수정이 있습니다. 버리고 나갈까요?', '버리고 나가기', endEdit); };
  window.addEventListener('beforeunload', e=>{ if(dirty){ e.preventDefault(); e.returnValue=''; } });

  // ---------- 저장 (겹침 확인 · 수정 기록 · 공지) ----------
  const norm1 = m => JSON.stringify([m.name, m.en||'', +m.price||0, m.temp||'', m.tags||[], m.desc||'']);
  function diff(){   // base(고치기 전) 와 E 를 메뉴 id 로 견줌
    const B=new Map(actives(base).map(m=>[m.id, m])), N=new Map(actives(E).map(m=>[m.id, m]));
    const added=[...N.values()].filter(m=>!B.has(m.id)), lowered=[...B.values()].filter(m=>!N.has(m.id)), priced=[...N.values()].filter(m=>B.has(m.id) && (+B.get(m.id).price||0)!==(+m.price||0)).map(m=>({m, was:+B.get(m.id).price||0}));
    const fixed=[...N.values()].filter(m=>B.has(m.id) && (+B.get(m.id).price||0)===(+m.price||0) && norm1(B.get(m.id))!==norm1(m)).length;
    const shape = x => JSON.stringify([x.note||'', x.cats.map(c=>[c.id, c.name, c.note||'', c.items.map(m=>m.id)])]), shp = o => JSON.stringify(photosOn(o).map(p=>p.id));
    return {added, lowered, priced, fixed, order: shape(base)!==shape(E), photo: shp(base)!==shp(E)}; }
  function check(){   // 빈 줄은 버리고 · 이름 · 가격 · 분류 이름이 비었으면 그 칸을 알림
    E.cats.forEach(c=>{ c.items=c.items.filter(m=>String(m.name||'').trim() || m.price!=='' && m.price!=null || m.en || m.desc); });
    let bad=null; const mark = (sel, msg) => { if(!bad) bad={sel, msg}; };
    E.cats.forEach(c=>{ if(!String(c.name||'').trim()) mark(`.cf-ec[data-cid="${c.id}"] .c-name`, '분류 이름을 넣어 주세요.');
      c.items.forEach(m=>{ if(!String(m.name||'').trim()) mark(`.cf-er[data-mid="${m.id}"] .f-name`, '메뉴 이름을 넣어 주세요.'); else if(m.price==='' || m.price==null) mark(`.cf-er[data-mid="${m.id}"] .f-price`, `「${m.name}」의 가격을 넣어 주세요.`); }); });
    return bad; }
  $('#saveBtn').onclick=async()=>{ if(busy || !E) return;
    const bad=check(); if(bad){ renderEdit(); const el=$(bad.sel); if(el){ el.classList.add('bad'); el.scrollIntoView({block:'center'}); el.focus(); } toast(bad.msg); return; }
    const df=diff(), any=df.added.length || df.lowered.length || df.priced.length || df.fixed || df.order || df.photo;
    if(!any){ toast('바뀐 것이 없습니다.'); endEdit(); return; }
    busy=true; st('저장 중…','wait'); const k=cur, d=D[k], now=new Date().toISOString();
    try{
      df.added.forEach(m=>{ m.addAt=now; delete m.priceAt; delete m.was; }); df.priced.forEach(({m, was})=>{ m.priceAt=now; m.was=was; });
      const wasOff=new Set(base.off.map(m=>m.id));   // 내렸다가 다시 올린 것은 「다시 올린 메뉴」로
      const lines=[...df.added.map(m=>`${wasOff.has(m.id) ? '다시 올린 메뉴' : '새 메뉴'}: ${m.name} ${won(m.price)}`), ...df.priced.map(({m, was})=>`가격 바뀜: ${m.name} ${SY.won(was)} → ${won(m.price)}`), ...df.lowered.map(m=>`내린 메뉴: ${m.name}`)];
      const what=[...lines, df.fixed ? `고침 ${df.fixed}건` : '', df.order ? '분류 · 순서 · 덧붙임 글' : '', df.photo ? '메뉴판 사진' : ''].filter(Boolean).join(' · ').slice(0, 600);
      const log=[...d.log, {at:now, by:me, what}].slice(-200), n=actives(E).length;
      const past={...(d.past||{})}, was=d.row ? ymOf(d.at) : ''; if(was && was<ymOf(now) && !past[was]) past[was]={note:d.note||'', cats:d.cats};   // 달이 바뀐 뒤 처음 저장 = 앞 달 끝의 메뉴를 남김 (시기 고르기)
      const item={...(d.row||{}), id:ID(k), callType:TYPE, saved:(d.row && d.row.saved)||now, takenBy:me, owner:'', summary:`식음 메뉴 ${NAME[k]} ${n}개 · ${what}`.slice(0,120), history:JSON.stringify({...(d.name ? {name:d.name} : {}), note:E.note||'', cats:E.cats, off:E.off, photos:E.photos, log, past, at:now, by:me})};
      delete item.date; delete item.org; delete item._pending;
      const j=await SY.call({action:'put', item, base:(d.row && d.row.updated)||''});
      if(j.conflict){   // 내가 연 뒤 다른 저장이 있었음 → 덮어쓰지 않고 최신을 받아 다시 고치게
        const who=(j.item && j.item.takenBy)||''; try{ await fetchAll(true); }catch(_){}
        busy=false; st('',''); endEdit(); tell(`그사이 ${who ? `<b>${esc(who)}</b>님이` : '다른 곳에서'} 「${esc(NAME[k])}」 메뉴를 고쳐 저장했습니다.<br>내 수정은 저장하지 않았습니다. 최신 내용을 받았으니 확인하고 다시 고쳐 주세요.`); return; }
      item.updated=j.updated||now; SY.live.post({t:'put', item}); D[k]=fromItems([item], k);
      const post=lines.length && !$('#noNotice').checked; busy=false; endEdit(); st(`저장됨 ${hm(new Date())}`, 'ok');
      if(post){ try{ await postNotice(k, lines); toast('저장했습니다. 첫 화면 공지에도 올렸습니다.'); }catch(e){ toast('저장했습니다. 공지에는 올리지 못했습니다: '+(e.code||e.message), 5000); } }
      else toast('저장했습니다.');
    }catch(e){ busy=false; st('저장 못 함 — 다시 해 주세요','bad'); toast(e.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다: '+(e.code||e.message)); } };
  // 카페 관리 (2026-12-12 운영팀 「카페 관리라는 버튼 · 새롭게 추가할 수도 있고 없앨 수도」 · 고칠 수 있는 사람만): 추가 = 이름 → 새 줄을 바로 만듦(빈 메뉴) · 없애기 = 줄을 지우지 않고 history.gone {at, by} 를 적음(목록 · 점검에서 빠짐 · 「없앤 카페」에서 되살리기) · 하나는 남아야 함 · 이름 고치기는 없음
  const caErr = m => { $('#caErr').textContent=m||''; $('#caName').classList.toggle('bad', !!m); };
  function mgrPaint(){ const G=CAFES.filter(([k])=>D[k] && D[k].gone);
    $('#cmList').innerHTML = live().map(([k, nm])=>`<li><span><b>${esc(nm)}</b></span><button type="button" class="btn sm" data-cgone="${esc(k)}">없애기</button></li>`).join('');
    $('#cmGoneBox').hidden=!G.length; $('#cmGone').innerHTML = G.map(([k, nm])=>{ const g=D[k].gone||{}; return `<li><span><b>${esc(nm)}</b><small>${g.at ? `없앰 ${esc(SY.dateDisp(ymd(new Date(g.at))))} ${esc(g.by||'')}` : ''}</small></span><button type="button" class="btn sm" data-cback="${esc(k)}">되살리기</button></li>`; }).join(''); }
  $('#mgrBtn').onclick=async()=>{ if(busy || !loaded || editing()) return; await alLoad(); if(!canEdit()){ render(); toast('담당만 관리할 수 있습니다.'); return; } $('#caName').value=''; caErr(''); mgrPaint(); openWin('#cafeMgr'); };
  $('#caName').addEventListener('input', ()=>caErr(''));
  $('#caName').addEventListener('keydown', e=>{ if(e.key==='Enter' && !e.isComposing){ e.preventDefault(); $('#caOk').click(); } });
  $('#caOk').onclick=async()=>{ if(busy || editing()) return; const name=$('#caName').value.trim();
    if(!name){ caErr('카페 이름을 넣어 주세요.'); $('#caName').focus(); return; }
    const dup = () => { const c=CAFES.find(([, nm])=>nmKey(nm)===nmKey(name)); return !c ? '' : D[c[0]] && D[c[0]].gone ? '없앤 카페에 같은 이름이 있습니다. 되살려 주세요.' : '이미 있는 카페 이름입니다.'; };
    if(dup()){ caErr(dup()); $('#caName').focus(); return; }
    busy=true; $('#caOk').disabled=true; st('저장 중…','wait');
    try{ await alLoad(); if(!canEdit()) throw new Error('담당만 더할 수 있습니다');
      await fetchAll(true); if(dup()){ caErr(dup()); st('',''); mgrPaint(); return; }   // 그사이 다른 곳에서 같은 이름을 더했으면
      const k=SY.newId('x'), now=new Date().toISOString();
      const item={id:ID(k), callType:TYPE, saved:now, takenBy:me, owner:'', summary:`식음 메뉴 ${name} 0개 · 카페 추가`.slice(0,120), history:JSON.stringify({name, note:'', cats:[], off:[], photos:[], log:[{at:now, by:me, what:'카페 추가'}], past:{}, at:now, by:me})};
      const j=await SY.call({action:'put', item, base:''}); item.updated=j.updated||now; SY.live.post({t:'put', item});
      CAFES.push([k, name]); NAME[k]=name; D[k]=fromItems([item], k); $('#caName').value=''; st(`저장됨 ${hm(new Date())}`, 'ok'); render(); mgrPaint(); $('#caName').focus();
    }catch(e){ st('',''); caErr(e.code==='bad_key' ? SY.authFail() : '더하지 못했습니다: '+(e.code||e.message)); }
    finally{ busy=false; $('#caOk').disabled=false; } };
  async function goneSet(k, on){ if(busy || editing()) return; busy=true; st('저장 중…','wait');
    try{ await alLoad(); if(!canEdit()) throw new Error('담당만 관리할 수 있습니다');
      await fetchAll(true); const d=D[k]; if(!d || !!d.gone===on){ st('',''); return; }
      if(on && live().length<=1){ st('',''); toast('카페가 하나는 남아 있어야 합니다.'); return; }
      const now=new Date().toISOString(); let h=null; try{ h=JSON.parse((d.row && d.row.history)||'null'); }catch(_){}
      if(!h || !Array.isArray(h.cats)) h={note:d.note||'', cats:d.cats, off:d.off||[], photos:d.photos||[], log:[], past:{}, at:now, by:me};   // 아직 저장한 적 없는 처음 자료
      h.log=[...(Array.isArray(h.log) ? h.log : []), {at:now, by:me, what:on ? '카페 없앰' : '카페 되살림'}].slice(-200); if(on) h.gone={at:now, by:me}; else delete h.gone;
      const item={...(d.row||{}), id:ID(k), callType:TYPE, saved:(d.row && d.row.saved)||now, takenBy:me, owner:'', summary:`식음 메뉴 ${NAME[k]} · ${on ? '없앰' : '되살림'}`.slice(0,120), history:JSON.stringify(h)};
      delete item.date; delete item.org; delete item._pending;
      const j=await SY.call({action:'put', item, base:(d.row && d.row.updated)||''});
      if(j.conflict){ try{ await fetchAll(true); }catch(_){} st('',''); toast('그사이 다른 곳에서 바뀌었습니다 — 다시 해 주세요.'); return; }
      item.updated=j.updated||now; SY.live.post({t:'put', item}); D[k]=fromItems([item], k); curFix(); st(`저장됨 ${hm(new Date())}`, 'ok');
    }catch(e){ st('',''); toast(e.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다: '+(e.code||e.message)); }
    finally{ busy=false; render(); mgrPaint(); } }
  $('#cafeMgr').addEventListener('click', e=>{ const g=e.target.closest('[data-cgone]'), b=e.target.closest('[data-cback]');
    if(b){ goneSet(b.dataset.cback, false); return; } if(!g) return; const k=g.dataset.cgone;
    if(live().length<=1){ toast('카페가 하나는 남아 있어야 합니다.'); return; }
    ask(`「${esc(NAME[k])}」을(를) 없앨까요?<br>메뉴는 지워지지 않고 「없앤 카페」에서 되살릴 수 있습니다.`, '없애기', ()=>goneSet(k, true)); });
  // 「수정」을 누를 때마다 메뉴판 사진 확인 (2026-12-11 운영팀 「수정 버튼을 누를 때마다 무조건 확인 · 있으면 유지할지 묻고 없으면 새로 올리라고」): 「그대로 유지」 = 그대로 고치기 · 「새 사진 올리기」 = 앞 사진을 빼고 새 사진으로(지우지 않고 목록에서만 뺌) → 사진의 글자를 읽어 확인 창
  let phGate=false;   // 지금 올리는 사진이 이 확인 창에서 고른 것인가 (앞 사진을 새 사진으로 바꿈)
  function phChkOpen(){ const P=photosOn(E);
    $('#phChkMsg').textContent = P.length ? '지금 올라가 있는 메뉴판 사진입니다. 그대로 유지할까요?' : '올려 둔 메뉴판 사진이 없습니다. 새 메뉴판 사진을 올려 주세요.';
    $('#phChkList').innerHTML = P.map((p, i)=>`<img data-ph="${esc(p.id)}" alt="${esc(NAME[cur])} 메뉴판 사진 ${i+1}">`).join(''); $('#phChkList').hidden=!P.length;
    $('#phChkOk').textContent = P.length ? '그대로 유지' : '사진 없이 수정'; $('#phChkFix').textContent = P.length ? '새 사진 올리기' : '사진 올리기';
    $('#phChkOk').classList.toggle('primary', !!P.length); $('#phChkFix').classList.toggle('primary', !P.length); $('#phChkFix').style.order = P.length ? '' : '1';   // 주된 단추는 늘 오른쪽
    $('#phChkErr').textContent='';
    openWin('#phChk'); phFill($('#phChkList')); }
  $('#phChkFix').onclick=()=>{ phGate=true; $('#phFile').click(); };
  $('#phChkOk').onclick=()=>closeWin('#phChk');

  // 메뉴판 사진의 글자 읽기 (2026-12-11 운영팀 「이미지에 있는 글자를 ocr 해서 내용을 채우고 그게 맞는지 확인」): 새 사진을 올리면 이 브라우저 안에서 글자를 읽어(예약 현황의 달력 사진 읽기와 같은 도구 tesseract.js · 사진은 어디에도 더 보내지 않음)
  //  읽은 것을 고치는 화면에 바로 채움(ocrFill · 빨간 칸 = 검토 필요 · 노란 칸 = 사진에만 있는 새 메뉴) — 저장은 담당이 점검하고 「저장」을 눌러야 됨(잘못 읽을 수 있으므로)
  let tessP=null;
  const loadTess = () => tessP ||= new Promise((ok, no)=>{ if(window.Tesseract) return ok(); const s=document.createElement('script');
    s.src='https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js'; s.onload=ok; s.onerror=()=>{ tessP=null; no(new Error('글자 읽기 도구를 불러오지 못했습니다 (인터넷 연결 확인)')); }; document.head.appendChild(s); });
  // 한 줄 = 「이름 (영문) 가격」 — 가격은 7,000 · 7000 · 7.0(천 원) · 줄 끝의 것. 가격이 없는 줄(분류 제목 · 설명)은 버림
  function ocrParse(text, kor){ const out=[], seen=new Set(), cats=(E ? E.cats : []).map(c=>[nkey(c.name), c.id]).filter(x=>x[0].length>=2); let cat='';   // kor = 한글만 읽은 것(이름은 앞쪽 한글 낱말만 · 영문 이름 자리는 깨져 나오므로 버림)
    String(text||'').split(/\n+/).forEach(raw=>{ const s=raw.replace(/[|·•…_~=—–-]{2,}|[|•…]/g, ' ').replace(/\s+/g, ' ').trim(); if(!s) return;
      const m=s.match(/^(.*?)[\s.:]*(\d{1,3}[,.]\d{3}|\d{4,6}|\d{1,2}[.,]\d)\s*원?\s*$/); if(!m){ const h=nkey(s), c=cats.find(x=>h===x[0] || h.includes(x[0]) && h.length<=x[0].length+3); if(c) cat=c[1]; return; }
      const p=m[2], price=/^\d{1,2}[.,]\d$/.test(p) ? Math.round(parseFloat(p.replace(',', '.'))*1000) : +p.replace(/\D/g, ''); if(!(price>=500 && price<=500000)) return;
      const nm=m[1].trim(), k=nm.match(/^[^A-Za-z]*[가-힣][^A-Za-z]*/), clean=x=>String(x||'').replace(/[^\w가-힣\s&()+'-]/g, ' ').replace(/\s+/g, ' ').trim();
      const kn=kor ? (nm.match(/^[가-힣]+(?:\s+[가-힣]+)*/)||[''])[0] : '';
      const name=kor ? clean(kn) : clean(k ? k[0] : nm), en=kor ? '' : (k ? clean(nm.slice(k[0].length)) : ''); if(name.replace(/\s/g, '').length<2 || seen.has(name)) return; seen.add(name); out.push({name, en, price, cat}); });
    return out; }
  const nkey = s => String(s||'').toLowerCase().replace(/[^0-9a-z가-힣]/g, '');
  // 글자 읽기 도구 (2026-12-11 운영팀 「무료 도구인데 더 좋은 것」 → 실제 메뉴판 사진으로 견줘 바꿈): PaddleOCR 한국어 모델(ppu-paddle-ocr · 브라우저 안에서만 · 사진은 어디에도 더 보내지 않음 · cafe.html 머리의 importmap 이 짝)
  //  줄마다 「조각(글 + 자리)」으로 돌려줌 → 이름 · 영문 이름 · 이름표(Only hot · Signature) · 가격이 조각으로 나뉘어 옴. 못 불러오면(막힌 망 등) 예전 도구(tesseract)로 읽음
  let padP=null;
  const loadPad = () => padP ||= import('https://cdn.jsdelivr.net/npm/ppu-paddle-ocr@6.11.0/web/index.js').catch(e=>{ padP=null; throw e; });
  const toCanvas = src => new Promise((ok, no)=>{ const im=new Image(); im.onload=()=>{ const c=document.createElement('canvas'); c.width=im.naturalWidth; c.height=im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0); ok(c); }; im.onerror=()=>no(new Error('사진을 열지 못했습니다')); im.src=src; });
  const priceIn = t => { const p=String(t||'').replace(/[원₩\s]/g, ''); if(!/^(\d{1,3}[,.]\d{3}|\d{4,6}|\d{1,2}[.,]\d)$/.test(p)) return 0;
    const v=/^\d{1,2}[.,]\d$/.test(p) ? Math.round(parseFloat(p.replace(',', '.'))*1000) : +p.replace(/\D/g, ''); return v>=500 && v<=500000 ? v : 0; };
  const HAN=/[가-힣]/, tidy = s => String(s||'').replace(/\s+/g, ' ').trim();
  const nameIn = s => { const t=tidy(s).split(' '); return t.length>=3 && t.every(x=>x.length===1) ? t.join('') : t.join(' '); };   // 글자 사이가 넓어 「카 페 라 떼」 로 읽힌 이름은 붙임
  // 줄들 → 메뉴 줄 [{name, en, price, temp, tags, desc, cat(지금 분류 id), catName(사진의 분류 제목)}]
  //  가격 조각이 나오면 그 앞 조각들이 메뉴 하나(두 단 메뉴판은 한 줄에 메뉴가 둘) · 가격이 없는 줄: 메뉴 이름보다 큰 글씨로 왼쪽 끝에 있으면 분류 제목 · 바로 앞 메뉴와 왼쪽 끝이 같으면 그 메뉴의 설명(두 줄까지)
  function padRows(lines){ const out=[], cats=(E ? E.cats : []).map(c=>[nkey(c.name), c.id]).filter(x=>x[0].length>=2); let cat='', catName='', prev=null;
    const L=(lines||[]).map(l=>(l||[]).filter(s=>s && tidy(s.text) && s.box).sort((a, b)=>a.box.x-b.box.x)).filter(l=>l.length);
    const firsts=L.filter(l=>l.some(s=>priceIn(s.text))).map(l=>l[0].box), mid = a => a.slice().sort((x, y)=>x-y)[Math.floor(a.length/2)]||0;
    const x0=mid(firsts.map(b=>b.x)), h0=mid(firsts.map(b=>b.height));
    L.forEach(l=>{ let buf=[], any=false;
      l.forEach(s=>{ const p=priceIn(s.text); if(!p){ buf.push(s); return; } any=true; const nm=buf.find(b=>HAN.test(b.text)) || buf[0]; if(!nm){ buf=[]; return; }
        //  이름 조각에 영문 이름이 붙어 읽히기도 함(「바닐라빈 라떼 Vanilla Bean Latte」) → 첫 영문자 앞까지가 이름 · 나머지 글에서 이름표(Only hot · Signature …)를 떼어 내고 남은 것이 영문 이름
        const sp=tidy(nm.text).match(/^([^A-Za-z]*[가-힣][^A-Za-z]*)(.*)$/) || [0, tidy(nm.text), '']; let R=tidy([sp[2], ...buf.filter(b=>b!==nm).map(b=>b.text)].join(' ')), temp=''; const tags=[];
        const cut = (re, f) => { if(re.test(R)){ R=tidy(R.replace(re, ' ')); f(); } };
        cut(/only\s*hot/i, ()=>temp='hot'); cut(/only\s*iced?/i, ()=>temp='ice'); cut(/hot\s*[\/·&]\s*iced?/i, ()=>temp='both'); cut(/signature\s*[★☆*]?|시그니처/i, ()=>tags.push('시그니처')); cut(/\bnew\b/i, ()=>tags.push('NEW')); cut(/\bbest\b/i, ()=>tags.push('BEST'));
        const name=nameIn(sp[1]), en=/[A-Za-z]{2}/.test(R) ? R.replace(/^[^A-Za-zÀ-ÿ]+|[^A-Za-zÀ-ÿ)]+$/g, '') : '';
        if(nkey(name).length>=2){ prev={name, en, price:p, temp, tags, desc:'', cat, catName, x:nm.box.x, h:nm.box.height, dn:0}; out.push(prev); } buf=[]; });
      if(any) return; const f=l[0], t=tidy(f.text), k=nkey(t), c=cats.find(x=>k===x[0] || k.startsWith(x[0]) && k.length<=x[0].length+3);
      if(c){ cat=c[1]; catName=''; prev=null; return; }
      if(x0 && Math.abs(f.box.x-x0)<=40 && f.box.height>h0*1.08 && t.length<=24 && k.length>=2){ cat=''; catName=t; prev=null; return; }   // 지금 분류에 없는 제목 = 새 분류
      if(prev && prev.dn<2 && HAN.test(t) && t.length>=6 && Math.abs(f.box.x-prev.x)<=30 && f.box.height<prev.h){ prev.desc=tidy(prev.desc+' '+l.map(s=>tidy(s.text)).join(' ')); prev.dn++; } });
    return out; }
  async function padRead(ids, say){ say('글자 읽기 도구를 준비하는 중…'); const mod=await loadPad(), s=new mod.PaddleOcrService({model:mod.V5_KOREAN_MOBILE_MODEL}); await s.initialize();
    try{ const out=[]; for(let i=0; i<ids.length; i++){ say(`사진의 글자를 읽는 중…${ids.length>1 ? ` (${i+1} / ${ids.length})` : ''}`); const r=await s.recognize(await toCanvas(await phLoad(ids[i]))); out.push(...padRows(r.lines)); } return out; }
    finally{ try{ await s.destroy(); }catch(_){} } }
  //  예전 도구(tesseract)로 읽기 — 두 번 읽음: 한글만(이름 · 가격이 더 정확) → 한글 + 영문(영문 이름 · 영문 분류 제목) — 줄 수가 같으면 영문 이름 · 분류를 같은 순서의 줄에 붙임
  async function tessRead(ids, say){ await loadTess();
    const read = async (langs, from) => { let out=''; const w=await Tesseract.createWorker(langs, 1, {logger:m=>{ if(m.status==='recognizing text') say(`사진의 글자를 읽는 중… ${Math.round(from+(m.progress||0)*50)}%`); }});
      try{ for(const id of ids){ const {data}=await w.recognize(await phLoad(id)); out+=(data.text||'')+'\n'; } } finally{ try{ await w.terminate(); }catch(_){} } return out; };
    const rows=ocrParse(await read(['kor'], 0), 1), both=ocrParse(await read(['kor', 'eng'], 50));
    if(both.length===rows.length) rows.forEach((r, i)=>{ const b=both[i]; if(b.price!==r.price) return; if(/^[A-Za-z][A-Za-z\s&'-]{2,}$/.test(b.en)) r.en=b.en; if(!r.cat && b.cat) r.cat=b.cat; });
    return rows; }
  // 읽은 것을 고치는 화면에 바로 채움 (2026-12-11 운영팀 「사진 내용이 곧 그대로 올라간다 · 직접 넣던 것을 사진에서 뽑아 먼저 넣고 · 확정 전에 담당이 다시 점검」) — 확인 창 없이 바로 · 저장은 사람이 「저장」을 눌러야 됨
  //  (2026-12-12 운영팀) 같은 이름인데 가격이 다르면 가격 칸을 빨갛게(표시 'c') — 정말 바뀐 것일 수도 잘못 읽은 것일 수도 있어 사람이 검토 · 「가격 바뀜」 이름표 대신
  //  같은 이름(띄어쓰기 · 한두 글자 차이까지)의 메뉴 = 가격은 사진 값으로 · 영문 이름 · 설명 · HOT/ICE · 이름표는 비어 있을 때만 채움(사람이 다듬어 둔 글을 잘못 읽은 글로 덮지 않게)
  //  없는 이름 = 새 줄(사진의 분류 제목이 지금 분류와 같으면 그 분류 · 지금 분류에 없는 제목이면 새 분류 · 제목이 없으면 바로 앞 메뉴의 분류)
  //  사진에서 못 읽은 지금 메뉴는 지우지 않고 그대로 두고 표시만(ocrMark 'x') — 잘못 읽어 빠진 것일 수 있어 내릴지는 사람이 정함
  function ocrFill(rows){ const A=actives(E), used=new Set(), seen=new Set(); let n=0, last=null, chg=0; ocrMark=new Map(); ocrWas=new Map();
    rows.forEach(r=>{ const k=nkey(r.name); if(seen.has(k)) return; seen.add(k);
      const m=A.find(x=>!used.has(x.id) && nkey(x.name)===k) || (k.length>=3 ? A.find(x=>!used.has(x.id) && SY.fuzzy(x.name, r.name)>=1 && Math.abs(nkey(x.name).length-k.length)<=1) : null);
      if(m){ used.add(m.id); const F=findItem(m.id); if(F) last=F.c; let mk='';
        const tip={};
        if(r.en){ if(!m.en){ m.en=r.en; mk+='e'; } else if(nkey(m.en)!==nkey(r.en)){ mk+='E'; tip.en=r.en; } }
        if(!m.desc && r.desc){ m.desc=r.desc; mk+='d'; }
        if(r.temp){ if(!tempOf(m.temp)){ m.temp=r.temp; mk+='t'; } else if(m.temp!==r.temp){ mk+='T'; tip.temp=TEMP[r.temp]; } }
        if((r.tags||[]).length){ if(!(m.tags||[]).length){ m.tags=r.tags.slice(); mk+='g'; } else if(r.tags.some(t=>!m.tags.includes(t))){ mk+='G'; tip.tags=r.tags.join(', '); } }
        if((+m.price||0)!==r.price){ tip.price=+m.price||0; m.price=r.price; mk+='c'; }
        if(mk){ ocrMark.set(m.id, mk); ocrWas.set(m.id, tip); chg++; } return; }
      let c=catOf(r.cat) || (r.catName ? E.cats.find(x=>nkey(x.name)===nkey(r.catName)) : null);
      if(!c && r.catName){ c={id:SY.newId('c'), name:r.catName, note:'', items:[]}; E.cats.push(c); }
      c=c || last || E.cats[0]; if(!c){ c={id:SY.newId('c'), name:'메뉴', note:'', items:[]}; E.cats.push(c); }
      const it={id:SY.newId('m'), name:r.name, en:r.en||'', price:r.price, temp:r.temp||'', tags:(r.tags||[]).slice(), desc:r.desc||''}; c.items.push(it); ocrMark.set(it.id, 'n'); last=c; n++; });
    let miss=0; A.forEach(x=>{ if(!used.has(x.id)){ ocrMark.set(x.id, 'x'); miss++; } });
    return {n, miss, chg}; }
  async function ocrRun(ids){ if(!E || !ids.length) return; openWin('#ocrWin');
    const say = t => { $('#ocrBody').innerHTML=`<p class="cf-ocrwait" role="status">${esc(t)}</p>`; }; say('사진의 글자를 읽는 중…');
    try{ let rows; try{ rows=await padRead(ids, say); }catch(e){ console.warn('PaddleOCR 로 읽지 못해 예전 도구로 읽음', e); rows=await tessRead(ids, say); }
      if(!E || $('#ocrWin').hidden) return;
      if(!rows.length){ $('#ocrBody').innerHTML='<p class="hint">사진에서 메뉴 · 가격을 읽지 못했습니다. 메뉴를 직접 넣어 주세요.</p>'; return; }
      const R=ocrFill(rows); closeWin('#ocrWin'); if(R.n || R.chg) touch(); renderEdit();
      toast(R.n || R.chg || R.miss ? [R.chg+R.miss ? `검토할 메뉴 ${R.chg+R.miss}개 (빨간 칸)` : '', R.n ? `사진에만 있는 새 메뉴 ${R.n}개 (노란 칸)` : ''].filter(Boolean).join(' · ')+' — 확인하고 「저장」을 눌러 주세요.' : '사진의 메뉴 · 가격이 지금 메뉴와 같습니다.', 6000);
    }catch(e){ $('#ocrBody').innerHTML=`<p class="err">글자를 읽지 못했습니다: ${esc(e.message||e)}</p>`; } }
  // 첫 화면 공지(js/portal/04-notice-workers.js 의 noticedb)의 「○월 카페 메뉴」 글 — 달마다 하나(cafeYm) · 세 카페의 바뀐 것을 [날짜 카페] 묶음으로 이어 적음 · 그 달 말일까지 게시
  //  자료 모양은 공지 그대로(+ cafeYm · link {href, label, go:1} — 첫 화면 공지 목록에서 누르면 바로 이 화면으로 · 내용 보기 · 고치기 · 삭제는 공지 「아카이브」에서)
  async function postNotice(k, lines){ const NT='noticedb';
    for(let t=0; t<3; t++){
      const j=await SY.list({fresh:1}), it=(j.items||[]).find(x=>x.id===NT && !x.deleted); let h={}; try{ h=JSON.parse((it||{}).history||'{}')||{}; }catch(_){}
      const rows=Array.isArray(h.rows) ? h.rows.slice() : [], D0=new Date(), now=D0.toISOString(), today=ymd(D0), ym=today.slice(0,7), end=ymd(new Date(D0.getFullYear(), D0.getMonth()+1, 0));
      const head=`[${D0.getMonth()+1}/${D0.getDate()} ${NAME[k]}]`, i=rows.findIndex(r=>r.cafeYm===ym);
      if(i>=0){ const b=String(rows[i].body||''), same=b.split('\n\n').pop().startsWith(head+'\n');   // 같은 날 같은 카페를 또 고쳤으면 그 묶음에 줄만 더함
        rows[i]={...rows[i], body:(same ? `${b}\n${lines.join('\n')}` : `${b}\n\n${head}\n${lines.join('\n')}`).trim(), editBy:me, editAt:now, to:end}; }
      else rows.push({id:'n'+Date.now().toString(36), title:`${D0.getMonth()+1}월 식음 메뉴`, body:`${head}\n${lines.join('\n')}`, by:me, at:now, from:today, to:end, cafeYm:ym, link:{href:'fnb.html', label:'식음 메뉴 열기', go:1}});
      const item={...(it||{}), id:NT, callType:'공지사항', saved:(it && it.saved)||now, takenBy:me, owner:'', summary:`공지사항 ${rows.length}건 · 식음 메뉴 ${NAME[k]}`.slice(0,120), history:JSON.stringify({rows, at:now, by:me})};
      delete item.date; delete item.org; delete item._pending;
      const r=await SY.call({action:'put', item, base:(it && it.updated)||''}); if(r.conflict) continue;   // 그사이 다른 공지가 올라왔으면 최신을 받아 다시
      item.updated=r.updated||now; SY.live.post({t:'put', item}); return; }
    throw new Error('공지가 계속 바뀌는 중'); }

  // ---------- 담당 · 알림 관리 (매월 1일 「카페 메뉴 점검」) ----------
  //  설정 = 공통 업무 설정 줄 commondb(통화 구분 「공통업무설정」) rules[] 의 id 'cafe' {on, owner} — 첫 화면 공통 업무 「관리」 · 머리줄 「담당」과 같은 자리(js/commonmgr.js cmOn · cmAuto 가 읽음 · 다른 칸은 그대로 · 수정 기록 log 에 한 줄)
  //  화면의 「담당」 칸 = 고르면 바로 저장 · 머리줄 종 「알림」 = 알림 관리 창(켜기 · 담당 · 알림 일정) — 창 모양은 전화응대 멘트 · 기업 프로모션과 같음(css/menu.css .sy-al*)
  const CMID='commondb', CMTYPE='공통업무설정', AL=$('#alModal'), ALS=$('#alSave');
  let cmItem=null, alOwn='', alBase='', members=[];
  const cmHist = () => { try{ return JSON.parse((cmItem && cmItem.history)||'{}')||{}; }catch(_){ return {}; } };
  const alRule = () => ((cmHist().rules||[]).find(r=>r.id==='cafe')) || {};
  //  담당 후보 = F&B 팀 멤버 먼저(멤버관리의 팀 이름에 F&B · 에프앤비 · 식음이 든 팀) · 「다른 팀 보기」 = 모두 · 그런 팀이 없으면 공통 기본(내 팀) · 관리자 계정은 후보에서 빠짐(공통)
  //  고칠 수 있는 사람 = 담당으로 고른 사람 · 관리자 계정 · 담당이 아직 없으면 누구나 (2026-12-11 운영팀 「담당으로 눌러진 사람만 수정 · admin 은 모두」) — 메뉴 수정 · 담당 바꾸기 · 알림 설정 모두
  const fnb = () => { const T=SY_TEAM.list(teamH).filter(x=>/f\s*[&＆n]\s*b|에프앤비|식음/i.test(x.name)).map(x=>x.id); return T.length ? members.filter(n=>SY_TEAM.of(teamH, n).some(id=>T.includes(id))) : []; };
  const canEdit = () => { const O=SY.names(alRule().owner); return !O.length || O.includes(me) || SY_TEAM.admin(); };
  const whoHTML = (sel, attrs, def) => { const P=fnb(); return SY.whoBtn({sel:SY.names(sel), names:[...members].sort((a,b)=>a.localeCompare(b,'ko')), def, ...(P.length ? {pool:P} : {}), attrs:attrs+(canEdit() ? '' : ' disabled'), cls:'sy-sel'}); };
  const ownPaint = () => { $('#ownBox').innerHTML=whoHTML(alRule().owner, 'data-cfown="1"', '없음'); };
  const alPaintOwn = () => { $('#alOwnBox').innerHTML=whoHTML(alOwn, 'data-alown="1"', '없음 (공통 업무)'); };
  const alSnap = () => JSON.stringify([$('#alOn').checked, SY.names(alOwn).join(',')]);
  const alDirty = () => ALS.classList.toggle('dirty', alSnap()!==alBase);
  const alErr = m => { const p=$('#alErr'); p.textContent=m||''; p.hidden=!m; };
  function alBtnText(){ const off=alRule().on===false; SY.bell($('#alBtn'), {off, title:off ? '식음 메뉴 점검 알림 (꺼짐)' : '식음 메뉴 점검 알림 · 매월 1일'}); }   // 종 아이콘 「알림」 (공통 단추 · 헌법 스물둘)
  async function alLoad(){ try{ const j=await SY.call({action:'list'}); cmItem=(j.items||[]).find(x=>x.id===CMID && !x.deleted)||null; }catch(_){} }
  async function ruleSave(patch){ await alLoad(); if(!canEdit()){ ownPaint(); throw new Error('담당만 바꿀 수 있습니다'); } const it=cmItem, h=cmHist(), now=new Date().toISOString();
    const rules=(Array.isArray(h.rules)?h.rules:[]).map(r=>({...r})), i=rules.findIndex(r=>r.id==='cafe'), nr={...(i>=0 ? rules[i] : {id:'cafe', sys:1}), ...patch}; if(i>=0) rules[i]=nr; else rules.push(nr);
    const what=`식음 메뉴 점검 알림 ${nr.on===false?'꺼짐':'켜짐'} · 담당 ${nr.owner||'없음'} (식음 메뉴 화면)`;
    const item={...(it||{}), id:CMID, callType:(it && it.callType)||CMTYPE, saved:(it && it.saved)||now, takenBy:(it && it.takenBy)||me, owner:'', summary:`공통 업무 알림 · ${what}`.slice(0,120),
      history:JSON.stringify({...h, rules, log:[...(h.log||[]), {at:now, by:me, what}].slice(-200)})};
    delete item.date; delete item.org;
    await SY.call({action:'put', item}); if(SY.live && SY.live.post) SY.live.post({t:'put', item}); cmItem=item; ownSync(); alBtnText(); }
  function alList(){ const on=$('#alOn').checked, done=(cmHist().done||{}).cafe||{}, now=nowYm(), own=SY.names(alOwn), saved=live().every(([k])=>D[k] && D[k].row && ymOf(D[k].at)===now);   // saved = 이번 달에 모든 카페 메뉴가 저장됨 → 이번 달 점검은 끝난 것 (js/opslib.js opsCafeSaved 와 같은 기준)
    $('#alList').innerHTML = `<thead><tr><th>알림 날짜</th><th>알림</th><th>받는 곳</th></tr></thead><tbody>`
      + (on ? [0,1,2,3].map(n=>{ const ym=ymAdd(now, n), d=done[ym], who = d && d.to ? esc(d.to) : (own.length ? esc(own.join(', ')) : '공통 업무'), s = !n && saved ? '메뉴 저장됨' : d ? (d.to ? '배정' : '끝냄') : n ? '예정' : '나감';
          return `<tr class="${d || (!n && saved) ? 'done' : n ? '' : 'now'}"><td>${esc(SY.dateDisp(ym+'-01'))}</td><td>식음 메뉴 점검 · ${+ym.slice(5)}월</td><td>${who}<small>${s}</small></td></tr>`; }).join('')
        : `<tr><td colspan="3" class="empty">알림이 꺼져 있습니다.</td></tr>`) + `</tbody>`; }
  const alClose = () => { AL.hidden=true; };
  const ownSync = () => { ownPaint(); if(!AL.hidden) alPaintOwn(); if(loaded && !editing()){ $('#editBtn').disabled = !!eraOf(D[cur]) || !canEdit(); $('#mgrBtn').disabled=!canEdit(); } };
  ownPaint(); alLoad().then(()=>{ ownSync(); alBtnText(); });
  document.addEventListener('sy-teams', ownSync); document.addEventListener('sy-teamdata', ownSync);
  SY.call({action:'members'}).then(j=>{ members=(j.members||[]).filter(x=>!x.deleted).map(x=>String(x.name||'').trim()).filter(Boolean); ownSync(); }).catch(()=>{});
  $('#alBtn').onclick = async () => { const b=$('#alBtn'); b.disabled=true; await alLoad(); b.disabled=false;
    const R=alRule(); $('#alOn').checked=R.on!==false; alOwn=String(R.owner||''); alPaintOwn(); alErr(''); alBase=alSnap(); alDirty(); alList(); alBtnText(); SY.setWin(AL, {alerts:'cafe'}); SY.setShow(AL, 'set'); AL.hidden=false; AL.querySelector('.sy-alwin').focus(); };   // 사이드바 설정 창 (헌법 열둘)
  $('#alX').onclick = alClose;
  AL.addEventListener('keydown', e=>{ if(e.key==='Escape') alClose(); });
  $('#alOn').addEventListener('change', ()=>{ alDirty(); alList(); });
  document.addEventListener('sy-who', e=>{ const ds=e.detail.ds, owner=e.detail.list.join(', ');
    if(ds.alown!=null && !AL.hidden){ alOwn=owner; alPaintOwn(); alDirty(); alList(); return; }
    if(ds.cfown!=null){ if(owner===SY.names(alRule().owner).join(', ')) return; st('저장 중…','wait');
      ruleSave({owner}).then(()=>st(`저장됨 ${hm(new Date())}`, 'ok')).catch(er=>{ ownPaint(); st('',''); toast(er.code==='bad_key' ? SY.authFail() : '담당을 저장하지 못했습니다: '+(er.code||er.message)); }); } });
  ALS.onclick = async () => { if(alSnap()===alBase){ alClose(); return; }
    ALS.disabled=true;
    try{ await ruleSave({on:$('#alOn').checked, owner:SY.names(alOwn).join(', ')}); alClose(); toast('저장했습니다.'); }
    catch(e){ alErr(e.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다: '+(e.code||e.message)); }
    finally{ ALS.disabled=false; } };

  load();
  SY.live.onRev(()=>{ if(!editing() && !busy) fetchAll().then(()=>{ render(); if(!$('#cafeMgr').hidden) mgrPaint(); }).catch(()=>{}); });   // 다른 컴퓨터에서 바뀌면 바로 (고치는 중에는 그대로 두고 저장할 때 견줌)
})();
