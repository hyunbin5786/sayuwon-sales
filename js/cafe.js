// ===== 운영보조 › 운영 참고 자료 · 카페 메뉴 (cafe.html · 2026-12-11) — 가가빈빈 · 몽몽차방 · 현암의 메뉴를 보고(전화 · 고객 응대) · 고치고(카페팀) · 바뀌면 첫 화면 공지에 알림 =====
// 저장: 공유 기록(calls) 카페마다 한 줄 — id cafegaga · cafemong · cafehyun · 통화 구분 「카페메뉴」 · 수정 기록 칸(history) =
//   {note(카페 덧붙임 글), cats:[{id, name, note, items:[{id, name, en, price, temp('' · both · hot · ice), tags:[글], desc, addAt(새로 올린 때), priceAt · was(가격을 바꾼 때 · 앞 가격)}]}],
//    off:[내린 메뉴 = 메뉴 + {cat, catName, offAt, offBy}], photos:[{id, name, at, by, off(뺀 때)}], log:[{at, by, what}], at, by}
//   아직 아무도 저장하지 않은 카페는 아래 DEFAULT(2026-12-11 메뉴판 사진 · 글에서 옮겨 적은 처음 자료)를 보이고 「카페팀 확인 전」 이름표 — 처음 저장할 때부터 DB 의 것
//   서버 코드는 그대로: 저장 = put + base(연 뒤 다른 저장이 있었으면 서버가 저장하지 않고 알려 줌 · api 34) · 사진 = mentImgPut · mentImgGet(멘트 이미지와 같은 저장소)
// 메뉴는 지우지 않는다: 「내리기」 = off 로 옮김(「내린 메뉴」 창에서 다시 올림) · 사진을 빼도 줄은 남음(off)
// 공지: 저장했을 때 새 메뉴 · 가격 바뀜 · 내린 메뉴가 있으면 첫 화면 공지(noticedb)에 글 하나 — 같은 날 같은 카페의 글이 있으면 그 글에 이어 적음 · 게시 7일 · 「공지에 올리지 않음」 체크면 안 올림
// 「글로 한꺼번에 넣기」: 정해진 모양의 글(아래 parseBulk)을 붙여 넣어 한 번에 — 글은 Claude Code 가 메뉴판 사진에서 만들어 줌(docs/화면/카페-메뉴.md). 붙여 넣은 글은 자료로만 읽음
(function(){
  const $ = s => document.querySelector(s), esc = SY.esc;
  const user = SY.user() || {}, me = user.name || ''; $('#me').innerHTML = me ? `👤 <b>${esc(me)}</b>` : '';
  const toast = (m, ms=2800) => SY.toast(m, ms), st = SY.saveSt;
  const CAFES = [['gaga','가가빈빈'], ['mong','몽몽차방'], ['hyun','현암']], NAME = Object.fromEntries(CAFES), TYPE = '카페메뉴';
  const ID = k => 'cafe'+k;
  const TEMP = {both:'HOT · ICE', hot:'HOT만', ice:'ICE만'};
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
  let cur = (()=>{ const c=new URLSearchParams(location.search).get('cafe'); return NAME[c] ? c : 'gaga'; })();
  let loaded=false, busy=false, E=null, base=null, dirty=false;   // E = 고치는 중인 사본 · base = 고치기 시작할 때의 모습(견줄 것)
  const editing = () => !!E;
  const actives = d => d.cats.flatMap(c=>c.items);
  const photosOn = d => (d.photos||[]).filter(p=>!p.off);

  function fromItems(items, k){ const it=(items||[]).find(x=>x.id===ID(k) && !x.deleted); let h=null; try{ h=JSON.parse((it && it.history)||'null'); }catch(_){}
    if(it && h && Array.isArray(h.cats)) return {note:h.note||'', cats:h.cats.map(c=>({...c, items:Array.isArray(c.items)?c.items:[]})), off:Array.isArray(h.off)?h.off:[], photos:Array.isArray(h.photos)?h.photos:[], log:Array.isArray(h.log)?h.log:[], row:it};
    return {...copy(DEFAULT[k]), row:null}; }
  async function fetchAll(fresh){ const j=await SY.list(fresh ? {fresh:1} : {}), items=SY.live.apply(j.items||[]); CAFES.forEach(([k])=>{ D[k]=fromItems(items, k); }); return items; }
  async function load(){ st('불러오는 중…','wait'); if(!loaded) $('#body').innerHTML=SY.skel('table', 8, {cols:3, label:'카페 메뉴를 불러오는 중'});
    try{ await fetchAll(); loaded=true; st('',''); }
    catch(e){ CAFES.forEach(([k])=>{ if(!D[k]) D[k]={...copy(DEFAULT[k]), row:null}; }); loaded=true; st(e.code==='bad_key' ? SY.authFail() : '불러오지 못함 — 잠시 뒤 다시 열어 주세요', 'bad'); }
    render(); }

  // ---------- 보는 화면 ----------
  const tempTag = t => TEMP[t] ? `<span class="cf-temp ${t}">${TEMP[t]}</span>` : '';
  const itemLi = (m, extra) => `<li class="cf-i"><div class="cf-il">${extra||''}<span class="cf-n">${esc(m.name)}</span>${m.en ? `<small class="cf-en">${esc(m.en)}</small>` : ''}${tempTag(m.temp)}`
    + (m.tags||[]).map(t=>`<span class="cf-tag">${esc(t)}</span>`).join('')
    + (recent(m.addAt) ? '<span class="cf-tag new">새 메뉴</span>' : recent(m.priceAt) ? `<span class="cf-tag chg" title="${esc(SY.won(m.was))} → ${esc(won(m.price))}">가격 바뀜</span>` : '')
    + `</div><b class="cf-p">${esc(won(m.price))}</b>${m.desc ? `<p class="cf-d">${esc(m.desc)}</p>` : ''}</li>`;
  const catBox = c => `<section class="cf-c"><h3><span>${esc(c.name)}</span>${c.note ? `<small>${esc(c.note)}</small>` : ''}</h3>`
    + (c.items.length ? `<ul class="cf-list">${c.items.map(m=>itemLi(m)).join('')}</ul>` : '<p class="hint">메뉴가 없습니다.</p>') + `</section>`;
  function viewHTML(){
    const q=SY.norm($('#q').value);
    if(q){ const hit=[]; CAFES.forEach(([k, nm])=>D[k].cats.forEach(c=>c.items.forEach(m=>{ if(SY.norm([m.name, m.en, m.desc, c.name, (m.tags||[]).join(' ')].join(' ')).includes(q)) hit.push(itemLi(m, `<span class="cf-tag cafe">${esc(nm)}</span>`)); })));
      return hit.length ? `<section class="cf-c cf-found"><h3><span>찾은 메뉴 ${hit.length}개</span></h3><ul class="cf-list">${hit.join('')}</ul></section>` : '<p class="hint cf-none">찾는 메뉴가 없습니다.</p>'; }
    const d=D[cur];
    return d.cats.length ? `<div class="cf-cols">${d.cats.map(catBox).join('')}</div>` : '<p class="hint cf-none">메뉴가 없습니다. 「수정」으로 넣어 주세요.</p>'; }
  function metaHTML(){ const d=D[cur], last=d.log[d.log.length-1], L=[];
    if(!d.row) L.push('<span class="cf-tag pre">카페팀 확인 전</span>');
    if(last) L.push(`<span>마지막 수정 ${esc(SY.dateDisp(ymd(new Date(last.at))))} · ${esc(last.by||'')}</span>`);
    if(d.note) L.push(`<span class="cf-cnote">※ ${esc(d.note)}</span>`);
    return L.join(''); }
  function render(){ if(!loaded) return;
    $('#tabs').innerHTML = CAFES.map(([k, nm])=>`<button type="button" role="tab" class="cf-tab${k===cur?' on':''}" aria-selected="${k===cur}" data-cafe="${k}"${editing()?' disabled':''}>${nm}</button>`).join('');
    $('#viewBar').hidden=editing(); $('#editBar').hidden=!editing();
    if(editing()){ renderEdit(); return; }
    const d=D[cur], n=photosOn(d).length, q=$('#q').value.trim();
    $('#meta').innerHTML = q ? '' : metaHTML(); $('#meta').hidden = !$('#meta').innerHTML;
    $('#phBtn').disabled=!n; $('#phBtn').textContent = n ? '메뉴판 사진 보기' : '메뉴판 사진 없음';
    $('#logBtn').disabled=!d.log.length;
    $('#body').innerHTML = viewHTML(); }
  $('#q').addEventListener('input', ()=>{ if(!editing()) render(); });
  $('#tabs').addEventListener('click', e=>{ const b=e.target.closest('[data-cafe]'); if(!b || editing()) return; cur=b.dataset.cafe; $('#q').value=''; history.replaceState(null, '', location.pathname+'?cafe='+cur+location.hash); render(); $('#body').scrollTop=0; });
  SY.help($('#helpBtn'), () => `<p>로그인한 누구나 「수정」으로 고칠 수 있습니다.</p><ul><li>새로 올린 메뉴는 「새 메뉴」, 가격을 바꾼 메뉴는 「가격 바뀜」 이름표가 ${NEW_DAYS}일 동안 붙습니다.</li><li>저장했을 때 새 메뉴 · 가격 바뀜 · 내린 메뉴가 있으면 첫 화면 공지에 글이 저절로 올라갑니다 (${NEW_DAYS}일 게시 · 같은 날 같은 카페는 한 글에 이어 적음).</li><li>내린 메뉴는 지워지지 않고 「수정」 › 「내린 메뉴」에서 다시 올릴 수 있습니다.</li><li>찾기는 세 카페를 한꺼번에 찾습니다.</li></ul>`);

  // ---------- 창 (공통: × · 바깥 · Esc) ----------
  const wins = ['#phWin', '#logModal', '#offModal', '#bulkModal', '#phModal'];
  const openWin = id => { $(id).hidden=false; }, closeWin = id => { $(id).hidden=true; };
  document.addEventListener('click', e=>{ const x=e.target.closest('[data-x]'); if(x){ closeWin('#'+x.closest('.pmodal,.cf-phview').id); return; }
    if(e.target.classList && e.target.classList.contains('pmodal') && e.target.id!=='askModal') closeWin('#'+e.target.id); });
  document.addEventListener('keydown', e=>{ if(e.key!=='Escape' || document.documentElement.classList.contains('sy-sorting')) return;
    if(!$('#askModal').hidden){ $('#askModal').hidden=true; return; } const w=wins.find(id=>!$(id).hidden); if(w) closeWin(w); });
  function tell(html){ $('#askMsg').innerHTML=html; $('#askNo').hidden=true; $('#askYes').textContent='확인'; $('#askModal').hidden=false; $('#askYes').onclick=()=>{ $('#askModal').hidden=true; $('#askNo').hidden=false; $('#askYes').onclick=null; }; }
  const ask = (html, yes, fn) => { $('#askNo').hidden=false; $('#askYes').onclick=null; SY.ask(html, fn, yes); };

  // ---------- 메뉴판 사진 ----------
  const phCache={}, phWait={};
  const phLoad = id => phCache[id] ? Promise.resolve(phCache[id]) : (phWait[id] ||= SY.call({action:'mentImgGet', id}).then(j=>(phCache[id]=`data:${j.file.mime};base64,${j.file.data}`)).catch(e=>{ delete phWait[id]; throw e; }));
  const phFill = root => root.querySelectorAll('img[data-ph]').forEach(im=>{ phLoad(im.dataset.ph).then(u=>{ im.src=u; }).catch(()=>{ im.alt='사진을 불러오지 못했습니다'; im.classList.add('bad'); }); });
  $('#phBtn').onclick=()=>{ const P=photosOn(D[cur]); if(!P.length) return;
    $('#phWinBody').innerHTML = P.map(p=>`<img data-ph="${esc(p.id)}" alt="${esc(NAME[cur])} 메뉴판 사진">`).join(''); openWin('#phWin'); phFill($('#phWinBody')); };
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
    const left=PH_MAX-photosOn(E).length, err=$('#phErr'); err.textContent = files.length>left ? `사진은 ${PH_MAX}장까지입니다.` : '';
    $('#phAddLab').classList.add('busy');
    for(const f of files.slice(0, Math.max(0, left))){
      try{ const s=await phShrink(f), j=await SY.call({action:'mentImgPut', name:`카페 메뉴판 ${NAME[cur]}.jpg`, mime:s.mime, data:s.data});
        phCache[j.file.id]=s.url; E.photos.push({id:j.file.id, name:j.file.name, at:new Date().toISOString(), by:me}); touch(); phEditPaint();
      }catch(er){ err.textContent='사진을 올리지 못했습니다: '+(er.code||er.message||er); } }
    $('#phAddLab').classList.remove('busy'); });

  // ---------- 수정 기록 ----------
  $('#logBtn').onclick=()=>{ const L=D[cur].log.slice().reverse();
    $('#logTitle').textContent=`수정 기록 · ${NAME[cur]}`;
    $('#logList').innerHTML = L.map(x=>{ const t=new Date(x.at); return `<li><small>${esc(SY.dateDisp(ymd(t)))} ${hm(t)} · ${esc(x.by||'')}</small><span>${esc(x.what||'')}</span></li>`; }).join(''); openWin('#logModal'); };

  // ---------- 고치는 화면 ----------
  const touch = () => { dirty=true; $('#saveBtn').classList.add('dirty'); };
  const catOf = id => E.cats.find(c=>c.id===id);
  const findItem = id => { for(const c of E.cats){ const i=c.items.findIndex(m=>m.id===id); if(i>=0) return {c, i, m:c.items[i]}; } return null; };
  const rowHTML = (m, c) => `<div class="cf-er" data-mid="${esc(m.id)}">${SY.dragHandle().replace('class="sy-drag"', 'class="sy-drag cf-mdrag"')}`
    + `<input class="cf-in f-name" data-f="name" value="${esc(m.name)}" placeholder="이름" aria-label="이름" data-ime="ko" maxlength="60" autocomplete="off">`
    + `<input class="cf-in f-en" data-f="en" value="${esc(m.en||'')}" placeholder="영문 이름" aria-label="영문 이름" maxlength="80" autocomplete="off">`
    + `<input class="cf-in f-price" data-f="price" value="${m.price===''||m.price==null ? '' : esc(SY.won(m.price))}" placeholder="가격" aria-label="가격 (원)" inputmode="numeric" maxlength="9" autocomplete="off">`
    + `<select class="sy-sel f-temp" data-f="temp" aria-label="HOT / ICE">${[['','표시 없음'],['both','HOT · ICE'],['hot','HOT만'],['ice','ICE만']].map(([v,l])=>`<option value="${v}"${(m.temp||'')===v?' selected':''}>${l}</option>`).join('')}</select>`
    + `<input class="cf-in f-tags" data-f="tags" value="${esc((m.tags||[]).join(', '))}" placeholder="이름표 (쉼표로 여럿)" aria-label="이름표" data-ime="ko" maxlength="60" autocomplete="off">`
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
    $('#meta').hidden=false; $('#meta').innerHTML=`<input class="cf-in cf-enote" id="eNote" value="${esc(E.note||'')}" placeholder="카페 덧붙임 글" aria-label="카페 덧붙임 글" data-ime="ko" maxlength="100" autocomplete="off">`;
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

  async function startEdit(){ if(busy || !loaded) return; busy=true; st('최신 내용을 받는 중…','wait');
    try{ await fetchAll(true); st('',''); }catch(e){ st('',''); toast(e.code==='bad_key' ? SY.authFail() : '최신 내용을 받지 못했습니다 — 잠시 뒤 다시 해 주세요.'); busy=false; return; }
    busy=false; const d=D[cur]; E={note:d.note, cats:copy(d.cats), off:copy(d.off), photos:copy(d.photos)}; base=copy(E); dirty=false; $('#noNotice').checked=false; $('#q').value=''; render(); }
  const endEdit = () => { E=null; base=null; dirty=false; wins.forEach(closeWin); render(); };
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
      const item={...(d.row||{}), id:ID(k), callType:TYPE, saved:(d.row && d.row.saved)||now, takenBy:me, owner:'', summary:`카페 메뉴 ${NAME[k]} ${n}개 · ${what}`.slice(0,120), history:JSON.stringify({note:E.note||'', cats:E.cats, off:E.off, photos:E.photos, log, at:now, by:me})};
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
  // 첫 화면 공지(js/portal/04-notice-workers.js 의 noticedb)에 글 하나 — 자료 모양은 공지 그대로(+ cafe · link 칸 · 공지 보기 창이 link 를 ↗ 단추로 보임)
  async function postNotice(k, lines){ const NT='noticedb';
    for(let t=0; t<3; t++){
      const j=await SY.list({fresh:1}), it=(j.items||[]).find(x=>x.id===NT && !x.deleted); let h={}; try{ h=JSON.parse((it||{}).history||'{}')||{}; }catch(_){}
      const rows=Array.isArray(h.rows) ? h.rows.slice() : [], D0=new Date(), now=D0.toISOString(), today=ymd(D0), to=new Date(D0); to.setDate(to.getDate()+NEW_DAYS);
      const i=rows.findIndex(r=>r.cafe===k && r.at && ymd(new Date(r.at))===today), title=`카페 메뉴가 바뀌었습니다 — ${NAME[k]}`;
      if(i>=0) rows[i]={...rows[i], body:`${rows[i].body||''}\n\n[${hm(D0)} ${me}]\n${lines.join('\n')}`.trim(), editBy:me, editAt:now, to:ymd(to)};
      else rows.push({id:'n'+Date.now().toString(36), title, body:lines.join('\n'), by:me, at:now, from:today, to:ymd(to), cafe:k, link:{href:'cafe.html?cafe='+k, label:'카페 메뉴 열기'}});
      const item={...(it||{}), id:NT, callType:'공지사항', saved:(it && it.saved)||now, takenBy:me, owner:'', summary:`공지사항 ${rows.length}건 · 카페 메뉴 ${NAME[k]}`.slice(0,120), history:JSON.stringify({rows, at:now, by:me})};
      delete item.date; delete item.org; delete item._pending;
      const r=await SY.call({action:'put', item, base:(it && it.updated)||''}); if(r.conflict) continue;   // 그사이 다른 공지가 올라왔으면 최신을 받아 다시
      item.updated=r.updated||now; SY.live.post({t:'put', item}); return; }
    throw new Error('공지가 계속 바뀌는 중'); }

  // ---------- 글로 한꺼번에 넣기 ----------
  //  한 줄씩: [분류 이름] 덧붙임 글  /  이름 | 영문 | 가격 | HOT/ICE | 이름표 | 설명  /  ※ 카페 덧붙임 글  /  # 으로 시작하는 줄 · 빈 줄은 건너뜀
  //  HOT/ICE 칸 = HOT/ICE(둘 다) · HOT · ICE · 비움 / 이름표 여럿은 쉼표 / 뒤 칸은 비워도 됨(이름 | 영문 | 가격 까지는 꼭)
  function parseBulk(text){ const out={note:'', cats:[], errs:[]}; let c=null;
    String(text||'').replace(/\r\n?/g,'\n').split('\n').forEach((raw, idx)=>{ const s=raw.trim(), no=idx+1; if(!s || s[0]==='#') return;
      if(/^[※*]/.test(s)){ out.note=s.replace(/^[※*]\s*/,'').slice(0,100); return; }
      const cm=s.match(/^\[([^\]]+)\]\s*(.*)$/); if(cm){ c={name:cm[1].trim().slice(0,40), note:cm[2].trim().slice(0,60), items:[]}; out.cats.push(c); return; }
      const p=s.split('|').map(x=>x.trim());
      if(p.length<3){ out.errs.push([no, '「이름 | 영문 | 가격」 모양이 아닙니다', s]); return; }
      if(!c){ out.errs.push([no, '이 줄 위에 [분류 이름] 줄이 없습니다', s]); return; }
      if(!p[0]){ out.errs.push([no, '이름이 비었습니다', s]); return; }
      const pr=p[2].replace(/[,\s원]/g,''); if(!/^\d{1,8}$/.test(pr)){ out.errs.push([no, `가격 「${p[2]}」을 숫자로 읽을 수 없습니다`, s]); return; }
      const tv=(p[3]||'').toUpperCase().replace(/\s/g,''), temp = !tv ? '' : /^(HOT[\/·,]?(ICE|ICED)|(ICE|ICED)[\/·,]?HOT|둘다)$/.test(tv) ? 'both' : /^(HOT|HOT만|ONLYHOT)$/.test(tv) ? 'hot' : /^(ICE|ICED|ICE만|ONLYICE)$/.test(tv) ? 'ice' : null;
      if(temp===null){ out.errs.push([no, `HOT/ICE 칸 「${p[3]}」은 HOT/ICE · HOT · ICE · 비움 중 하나여야 합니다`, s]); return; }
      c.items.push({name:p[0].slice(0,60), en:(p[1]||'').slice(0,80), price:+pr, temp, tags:(p[4]||'').split(/[,，]/).map(x=>x.trim()).filter(Boolean), desc:p.slice(5).join(' | ').slice(0,200)}); });
    return out; }
  function bulkPaint(){ const P=parseBulk($('#bulkText').value), n=P.cats.reduce((s,c)=>s+c.items.length, 0), has=$('#bulkText').value.trim();
    $('#bulkPrev').innerHTML = !has ? '' : (P.errs.length ? `<ul class="cf-berr">${P.errs.map(([no, why, s])=>`<li><b>${no}번째 줄</b> ${esc(why)}<code>${esc(s.slice(0,80))}</code></li>`).join('')}</ul>` : '')
      + (n ? `<p class="cf-bsum">읽은 메뉴 ${n}개 · 분류 ${P.cats.length}개${P.note ? ` · ※ ${esc(P.note)}` : ''}</p>` + P.cats.map(c=>`<section class="cf-c"><h3><span>${esc(c.name)}</span>${c.note ? `<small>${esc(c.note)}</small>` : ''}</h3><ul class="cf-list">${c.items.map(m=>itemLi(m)).join('')}</ul></section>`).join('') : (P.errs.length ? '' : '<p class="hint">읽은 메뉴가 없습니다.</p>'));
    $('#bulkOk').disabled = !n || !!P.errs.length; return P; }
  $('#bulkBtn').onclick=()=>{ $('#bulkText').value=''; $('#bulkAdd').checked=true; bulkPaint(); openWin('#bulkModal'); setTimeout(()=>$('#bulkText').focus(), 0); };
  $('#bulkText').addEventListener('input', bulkPaint);
  SY.help($('#bulkHelp'), () => `<p>한 줄에 하나씩 적습니다.</p><ul><li><b>[분류 이름] 덧붙임 글</b> — 분류 줄</li><li><b>이름 | 영문 | 가격 | HOT/ICE | 이름표 | 설명</b> — 메뉴 줄 (뒤 칸은 비워도 됨)</li><li>HOT/ICE 칸: HOT/ICE(둘 다) · HOT · ICE · 비움</li><li><b>※ 글</b> — 카페 덧붙임 글</li></ul><p>이름이 같은 메뉴는 새로 더하지 않고 그 메뉴를 고칩니다. 「바꾸기」는 글에 없는 메뉴를 「내린 메뉴」로 보냅니다(지우지 않음). 넣은 뒤 「저장」을 눌러야 저장됩니다.</p>`);
  $('#bulkOk').onclick=()=>{ const P=bulkPaint(); if($('#bulkOk').disabled || !E) return; const replace=$('#bulkRep').checked, now=new Date().toISOString();
    const byName=new Map(); actives(E).forEach(m=>{ const key=SY.norm(m.name); if(!byName.has(key)) byName.set(key, m); });
    const used=new Set(), catBy = nm => E.cats.find(c=>SY.norm(c.name)===SY.norm(nm)), fill = (ex, pi) => { used.add(ex.id); return Object.assign(ex, pi); };
    if(replace){ const old=E.cats, oldCat=new Map(); old.forEach(c=>c.items.forEach(m=>oldCat.set(m.id, c)));
      E.cats=P.cats.map(pc=>{ const ec=old.find(c=>SY.norm(c.name)===SY.norm(pc.name));
        return {id:ec ? ec.id : SY.newId('c'), name:pc.name, note:pc.note, items:pc.items.map(pi=>{ const ex=byName.get(SY.norm(pi.name)); return ex && !used.has(ex.id) ? fill(ex, pi) : {id:SY.newId('m'), ...pi}; })}; });
      old.forEach(c=>c.items.forEach(m=>{ if(!used.has(m.id)) E.off.push({...m, cat:c.id, catName:c.name, offAt:now, offBy:me}); }));
    }else P.cats.forEach(pc=>{ let c=catBy(pc.name); if(!c){ c={id:SY.newId('c'), name:pc.name, note:pc.note, items:[]}; E.cats.push(c); } else if(pc.note) c.note=pc.note;
      pc.items.forEach(pi=>{ const ex=byName.get(SY.norm(pi.name)); if(ex && !used.has(ex.id)) fill(ex, pi); else c.items.push({id:SY.newId('m'), ...pi}); }); });
    if(P.note) E.note=P.note;
    touch(); closeWin('#bulkModal'); renderEdit(); toast('넣었습니다. 확인하고 고친 뒤 「저장」을 눌러 주세요.', 4000); };

  load();
  SY.live.onRev(()=>{ if(!editing() && !busy) fetchAll().then(render).catch(()=>{}); });   // 다른 컴퓨터에서 바뀌면 바로 (고치는 중에는 그대로 두고 저장할 때 견줌)
})();
