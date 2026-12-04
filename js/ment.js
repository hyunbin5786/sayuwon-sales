// ===== 고객 응대 보조 · 전화응대 멘트 (ment.html, 2026-11-18) =====
// 자주 쓰는 안내 멘트(문자 · 카톡으로 보내는 글)를 모아 두고 「복사」로 바로 붙여 넣기
//  - 저장: 공유 기록(서버 DB 의 calls 표 · 단체 화면과 같은 서버)의 한 줄 id=mentdb (통화 구분 '응대멘트')
//          수정 기록 칸(history)에 JSON {items:[{id, title, body, imgs:[{id, name}]}], at, by}
//  - 이미지: 추가 · 수정할 때 「＋ 이미지」(여러 장) · 붙여넣기(Ctrl+V) · 끌어다 놓기 → 줄여서(긴 쪽 1600px) 구글 드라이브 '응대멘트 이미지' 폴더에
//           (서버 동작 mentImgPut · mentImgGet). 카드에 작은 그림 + 「이미지 복사」(크롬: 그림 그대로 클립보드 → 카톡에 Ctrl+V)
//  - 로그인하지 않아도 보고 복사할 수 있음 (팀 비밀번호는 필요). 추가 · 수정 · 삭제는 로그인한 사람만
//  - 처음(아직 아무것도 없을 때)은 기본 멘트 [홈페이지링크] 하나
//  - 화면 (2026-11-23): 컴퓨터 = 1열 제목 목록(순서 · ★ · ⠿) → 누르면 2열에 글 전체 + 올린 이미지 / 휴대폰 = 예전 그대로 (제목 + 복사 버튼 한 줄)
(function(){
  // 새 버전이 나오면 스스로 새로 불러옴 (2026-11-18): 휴대폰 · 컴퓨터 브라우저가 이 화면을 10분까지 기억해서 예전 코드(예전 즐겨찾기 방식 등)가 돌던 것
  (function(){ try{ const me=[...document.scripts].map(s=>s.src).find(s=>/js\/ment\.js\?v=/.test(s)), cur=me && me.split('?v=')[1];
    if(!cur || sessionStorage.getItem('sy_ment_fresh')===cur) return;
    fetch('ment.html?nc='+Date.now(), {cache:'no-store'}).then(r=>r.text()).then(t=>{ const m=t.match(/js\/ment\.js\?v=([\w-]+)/); if(m && m[1]!==cur && sessionStorage.getItem('sy_ment_fresh')!==m[1]){ sessionStorage.setItem('sy_ment_fresh', m[1]);   /* 한 번만 (끝없이 돌지 않게) */ location.replace(location.pathname+'?v='+m[1]+(/[?&]embed=1/.test(location.search)?'&embed=1':'')); } }).catch(()=>{});   /* 개인고객 응대 「전화응대」 탭 안이면 그대로 탭 안 모양 (2026-12-05) */
  }catch(_){} })();
  const $=s=>document.querySelector(s), esc=SY.esc;
  // 개인고객 응대의 「전화응대」 탭 안 (2026-12-05 · personal.html #mentFrame = ment.html?embed=1): 같은 화면 · 같은 자료(mentdb) 그대로 — 머리줄만 숨김(css/ment.css html.m-embed)
  //  복사하면 바깥 화면에 알림(postMessage 'sy-ment-use') → 개인고객 응대가 그 고객의 추후 과업을 만듦 (멘트의 추후과업 m.task · js/personal.js mentUse)
  const EMBED = /[?&]embed=1/.test(location.search) && window.parent!==window;
  if(EMBED) document.documentElement.classList.add('m-embed');
  const ID='mentdb', TYPE='응대멘트', CACHE_LS='sy_ment_cache', FAV_LS='sy_ment_fav';
  const LOCAL_FAVS=SY.readJSON(FAV_LS, []);   // 예전(이 브라우저만) 즐겨찾기 → 공유로 옮길 때 씀 (2026-11-18)
  const isFav = m => !!(m && m.fav);   // 즐겨찾기 = 멘트에 함께 저장 (공유 기록 · 휴대폰 · 컴퓨터 · 모든 사람 같음)
  const PFX='[사유원]', ttl = m => String((m&&m.title)||'').replace(/^\s*\[?\s*사유원\s*\]\s*/,'').trim();   // 복사할 때 맨 앞에 [사유원] (2026-12-02) · 화면 제목에서는 빼서 보임
  // 아이콘 = 선 그림 (2026-12-03 · CLAUDE.md 0절 헌법 열 · 이모지 ★ ⠿ 🖼 가 Windows 에서 다르게 보이던 것) — 모양은 css/menu.css .ic-btn
  const SVG = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const IC_STAR = SVG('<path d="M12 3.6l2.6 5.3 5.8.85-4.2 4.1 1 5.8L12 16.9l-5.2 2.75 1-5.8-4.2-4.1 5.8-.85z"/>');
  const IC_GRIP = SVG('<circle cx="9" cy="6" r=".9"/><circle cx="15" cy="6" r=".9"/><circle cx="9" cy="12" r=".9"/><circle cx="15" cy="12" r=".9"/><circle cx="9" cy="18" r=".9"/><circle cx="15" cy="18" r=".9"/>');
  const IC_IMG = SVG('<rect x="3.5" y="5" width="17" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M20.5 15.5l-4.5-4.5L7 19"/>');
  const isMobile = () => matchMedia('(max-width:700px)').matches;
  const canEdit = () => logged && !isMobile();   // 추가 · 수정 · 삭제 · 즐겨찾기 바꾸기는 컴퓨터에서 로그인한 사람만
  const DEFAULT=[{ id:'home', title:'홈페이지링크', body:'안녕하세요.\n사유원입니다.\n\n공식 홈페이지 링크 보내드립니다.\nhttps://sayuwon.com/\n\n감사합니다.' }];
  const user=SY.user(), logged=!!user;
  let pushing=false, failed=false, loaded=!!SY.readJSON(CACHE_LS, null);   // 이 기기에서 공유 멘트를 한 번이라도 받았는지 (못 받았으면 기본 멘트 대신 팀 비밀번호 안내)
  let row=null, items=SY.readJSON(CACHE_LS, null)||DEFAULT.slice(), edit=null, draftImgs=[], uploading=0;   // edit = 고치는 멘트 id ('new' = 새로) · draftImgs = 고치는 중 이미지
  let sel=null;   // 컴퓨터 화면(2열)에서 왼쪽 목록에서 고른 멘트 id (2026-11-23)
  // 유효기간 (2026-12-03 · 운영팀 「시즌에 따라 바뀌어야 하는 멘트 · 유효기간이 되면 공통 업무에 통화멘트 점검」): 멘트마다 until = 'YYYY-MM-DD' (없으면 기간 없음)
  //  그날부터 첫 화면 공통 업무 「통화멘트 점검 · 제목」(js/portal.js commonExtra 의 ment · 열쇠 「멘트 id|유효기간」) → 누르면 ment.html?open=멘트 id
  //  멘트를 고쳐 유효기간을 새로 넣거나 비우면 열쇠가 달라져 빠짐 (배정된 개인 업무도 js/opslib.js opsCmEnded). 유효기간 칸 · 표시는 로그인한 사람만
  let openId=new URLSearchParams(location.search).get('open')||'';
  const today = () => { const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
  const untilOf = m => /^\d{4}-\d{2}-\d{2}$/.test(String((m&&m.until)||'')) ? m.until : '';
  const over = m => !!untilOf(m) && untilOf(m)<=today();
  const untilTag = m => !logged || !untilOf(m) ? '' : `<span class="m-until${over(m)?' over':''}" title="${over(m)?'유효기간이 되어 점검할 멘트':'유효기간'}">~ ${esc(SY.dateDisp(untilOf(m)))}</span>`;
  const imgCache={}, imgWait={};   // 이미지 id → data URL (이 창에서만)
  $('#me').textContent = logged ? '👤 '+user.name : '';
  $('#addBtn').hidden = !logged;

  const toast = (m, ms=2200) => { const t=$('#toast'); t.textContent=m; t.hidden=false; clearTimeout(toast.t); toast.t=setTimeout(()=>{ t.hidden=true; }, ms); };
  const setSync = t => { $('#sync').textContent=t; };
  const needDeploy = () => '';   // (예전 서버가 이미지 기능이 없는 버전일 때 안내하던 것 — 이제 늘 됨)
  // 불러오기: 팀 비밀번호 없이 (서버 동작 mentList · 2026-11-18, 주로 휴대폰). 예전 배포면 비밀번호가 있는 기기만 전체 목록에서
  const applyRow = r => { row = r ? {...(row||{}), ...r} : row; let h=null; try{ h=r ? JSON.parse(r.history||'{}') : null; }catch(_){}
    items = h && Array.isArray(h.items) ? h.items : DEFAULT.slice(); SY.writeJSON(CACHE_LS, items); loaded=true; failed=false; setSync(''); if(!busy()) render(); goOpen();
    // 예전에 이 컴퓨터에서만 해 둔 즐겨찾기 → 공유 즐겨찾기로 한 번 옮김 (아직 아무 멘트도 즐겨찾기가 없을 때만)
    if(canEdit() && LOCAL_FAVS.length && r && !items.some(x=>x.fav)){ items=items.map(x=>LOCAL_FAVS.includes(x.id) ? {...x, fav:true} : x); try{ localStorage.removeItem(FAV_LS); }catch(_){} LOCAL_FAVS.length=0; if(items.some(x=>x.fav)) push('이 컴퓨터의 즐겨찾기를 휴대폰에도 보이게 옮겼습니다.'); } };
  async function pull(){
    if(pushing) return;   // 저장 중에는 다시 읽지 않음 (저장 전 내용으로 덮어쓰지 않게)
    setSync('불러오는 중…');
    try{ const j=await SY.call({action:'mentList'}); applyRow(j.ment||null); return; }
    catch(e){
      if(SY.getKey()){ try{ const j=await SY.call({action:'list'}); applyRow((j.items||[]).find(r=>r.id===ID)||null); return; } catch(_){} }
      failed=true; setSync('연결 안 됨 · 잠시 뒤 다시'); if(!loaded && !edit) render(); }
  }
  async function push(what){
    if(!logged){ toast('로그인한 사람만 고칠 수 있습니다.'); return false; }
    const now=new Date().toISOString();
    const item={...(row||{}), id:ID, callType:TYPE, saved:(row&&row.saved)||now, takenBy:user.name, summary:`전화응대 멘트 ${items.length}개`, history:JSON.stringify({items, at:now, by:user.name})};
    delete item.date; delete item.org;
    SY.writeJSON(CACHE_LS, items); render(); setSync('저장 중…');
    pushing=true; try{ await SY.call({action:'put', item}); row=item; pushing=false; setSync(''); toast(what); return true; }
    catch(e){ pushing=false; setSync('저장 못 함'); if(e.code==='bad_key'){ $('#keyBox').hidden=false; toast(SY.authFail(), 4000); } else toast('저장하지 못했습니다: '+(e.code||e.message)); return false; }   // 고치기만 비밀번호 필요
  }

  // ---------- 이미지 ----------
  // 불러오기 (한 번 받은 것은 이 창에 기억)
  function loadImg(id){
    if(imgCache[id]) return Promise.resolve(imgCache[id]);
    if(!imgWait[id]) imgWait[id]=SY.call({action:'mentImgGet', id}).then(j=>{ imgCache[id]=`data:${j.file.mime};base64,${j.file.data}`; return imgCache[id]; }).catch(e=>{ delete imgWait[id]; throw e; });
    return imgWait[id];
  }
  function paintImgs(){   // 화면의 작은 그림들 채우기
    document.querySelectorAll('#list img[data-imgid]').forEach(im=>{ const id=im.dataset.imgid; if(imgCache[id]){ if(im.src!==imgCache[id]) im.src=imgCache[id]; return; }
      loadImg(id).then(u=>{ document.querySelectorAll(`#list img[data-imgid="${CSS.escape(id)}"]`).forEach(x=>{ x.src=u; }); })
        .catch(e=>{ im.closest('.m-img')?.classList.add('err'); im.alt = needDeploy(e) ? '배포 필요' : '불러오지 못함'; im.title = needDeploy(e) || '이미지를 불러오지 못했습니다'; }); });
  }
  // 줄이기: 긴 쪽 1600px, 사진은 JPEG(0.85) · PNG/GIF(그림 · 글자)는 PNG 그대로 (너무 크면 JPEG)
  function shrink(file){ return new Promise((ok, no)=>{ const fr=new FileReader(); fr.onerror=()=>no(new Error('읽지 못함')); fr.onload=()=>{ const im=new Image(); im.onerror=()=>no(new Error('그림이 아님'));
      im.onload=()=>{ const max=1600, s=Math.min(1, max/Math.max(im.width, im.height)), w=Math.round(im.width*s), h=Math.round(im.height*s);
        const c=document.createElement('canvas'); c.width=w; c.height=h; const g=c.getContext('2d'); g.fillStyle='#fff'; if(!/png|gif/.test(file.type)) g.fillRect(0,0,w,h); g.drawImage(im,0,0,w,h);
        let mime=/png|gif/.test(file.type) ? 'image/png' : 'image/jpeg', url=c.toDataURL(mime, 0.85);
        if(mime==='image/png' && url.length > 2.5e6){ g.globalCompositeOperation='destination-over'; g.fillStyle='#fff'; g.fillRect(0,0,w,h); mime='image/jpeg'; url=c.toDataURL(mime, 0.85); }
        ok({mime, url}); }; im.src=fr.result; }; fr.readAsDataURL(file); }); }
  async function addFiles(files){
    const list=[...files].filter(f=>/^image\//.test(f.type)); if(!list.length){ toast('사진 파일만 넣을 수 있습니다.'); return; }
    for(const f of list){
      uploading++; paintDraft();
      try{ const {mime, url}=await shrink(f), name=`${($('#list .ment-edit .m-title')?.value||'멘트').trim()||'멘트'} ${draftImgs.length+1}`;
        const j=await SY.call({action:'mentImgPut', name:name+(mime==='image/png'?'.png':'.jpg'), mime, data:url.split(',')[1]});
        imgCache[j.file.id]=url; draftImgs.push({id:j.file.id, name:j.file.name}); }
      catch(e){ toast(needDeploy(e) || ('이미지를 올리지 못했습니다: '+(e.code||e.message)), 4000); }
      finally{ uploading--; paintDraft(); }
    }
  }
  function paintDraft(){   // 고치는 칸의 이미지 줄만 다시 그림 (적던 글자는 그대로)
    const box=$('#list .ment-edit .m-imgs'); if(!box) return;
    box.innerHTML = draftImgs.map((x,i)=>`<span class="m-img"><img data-imgid="${esc(x.id)}" alt="${esc(x.name)}"><button type="button" class="m-imgx" data-imgdel="${i}" title="이 이미지 빼기" aria-label="이미지 빼기">×</button></span>`).join('')
      + `<label class="btn sm m-imgadd" title="사진 고르기 (여러 장) · 이 칸에 붙여넣기(Ctrl+V) · 끌어다 놓기도 됨">＋ 이미지<input type="file" accept="image/*" multiple hidden data-imgpick></label>`
      + (uploading ? `<span class="hint">올리는 중… (${uploading})</span>` : '');
    paintImgs(); markDirty();
  }
  // 클립보드에 그림 그대로 (크롬 · 엣지: PNG로 바꿔서)
  // 이미지 복사 · 보내기 (2026-11-18 다시): 그림을 미리 받아 PNG 로 만들어 두고(pngCache), 누르는 순간 바로
  //  - 휴대폰: 공유 창(카카오톡 · 문자 등)으로 그림을 바로 보냄 (휴대폰 카톡은 붙여넣기로 그림이 잘 안 들어감) · 공유가 안 되는 브라우저는 클립보드로
  //  - 컴퓨터: 클립보드에 그림 그대로 → 카톡 PC에 Ctrl+V
  //  - 누르기 전에 받아 두지 않으면 휴대폰 브라우저가 「누른 직후」가 아니라고 막아서 안 되던 것
  const pngCache={}, pngWait={};
  function pngOf(id){
    if(pngCache[id]) return Promise.resolve(pngCache[id]);
    if(!pngWait[id]) pngWait[id]=loadImg(id).then(url=>new Promise((ok,no)=>{ const im=new Image(); im.onload=()=>{ const c=document.createElement('canvas'); c.width=im.naturalWidth; c.height=im.naturalHeight; c.getContext('2d').drawImage(im,0,0); c.toBlob(b=>{ if(!b) return no(new Error('png')); pngCache[id]=b; ok(b); }, 'image/png'); }; im.onerror=()=>no(new Error('img')); im.src=url; })).catch(e=>{ delete pngWait[id]; throw e; });
    return pngWait[id];
  }
  function preloadImgs(){ items.forEach(m=>(m.imgs||[]).forEach(x=>{ pngOf(x.id).catch(()=>{}); })); }
  async function copyImg(id, name){
    const fileOf = b => new File([b], (String(name||'이미지').replace(/[\/:*?"<>|]+/g,' ').trim()||'이미지')+'.png', {type:'image/png'});
    if(isMobile() && navigator.share){
      const b=pngCache[id] || await pngOf(id), f=fileOf(b);
      if(!navigator.canShare || navigator.canShare({files:[f]})){ await navigator.share({files:[f]}); return 'share'; }
    }
    // 클립보드: 누르는 순간 바로 쓰기 (그림이 아직이면 받는 중인 것을 넘김 — 사파리 · 크롬 모두)
    const data = pngCache[id] || pngOf(id);
    await navigator.clipboard.write([new ClipboardItem({'image/png': data})]);
    return 'copy';
  }
  // 휴대폰: 「이미지 저장」 버튼 하나로 그 멘트의 그림을 모두 갤러리에 저장 (2026-11-19)
  //  - 아이폰 · 아이패드: 공유 창 → 「이미지 n개 저장」(사진 앱) · 사파리는 내려받기를 파일 앱에 넣어서
  //  - 안드로이드: 내려받기(Download 폴더 → 갤러리 앱에 보임)
  const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints>1);
  async function saveImgs(m){
    const imgs=m.imgs||[], base=(String(ttl(m)||'이미지').replace(/[\/:*?"<>|]+/g,' ').trim()||'이미지');
    const blobs=imgs.every(x=>pngCache[x.id]) ? imgs.map(x=>pngCache[x.id]) : await Promise.all(imgs.map(x=>pngOf(x.id)));
    const files=blobs.map((b,i)=>new File([b], `${base}${imgs.length>1?'_'+(i+1):''}.png`, {type:'image/png'}));
    if(isIOS() && navigator.share && (!navigator.canShare || navigator.canShare({files}))){ await navigator.share({files}); return 'share'; }
    for(const f of files){ const u=URL.createObjectURL(f), a=document.createElement('a'); a.href=u; a.download=f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(u), 4000); await new Promise(r=>setTimeout(r, 400)); }
    return 'download';
  }

  // 다시 그려도 보던 자리 그대로 (2026-12-04 · 운영팀 「클릭하면 갑자기 처음으로 스크롤이 돼 · 그 위치에 그대로」): 목록(#list)을 통째로 다시 그려
  //  컴퓨터 왼쪽 멘트 목록(.m-nav · 칸 안에서 스크롤)이 누를 때마다 맨 위로 가던 것 → 왼쪽 목록 · 페이지 스크롤을 다시 그리기 전 값으로 되돌림
  //  다른 멘트를 고르거나 「＋ 멘트 추가」로 오른쪽 내용이 바뀐 때만: 내용의 맨 위가 가려져 있으면 그만큼만 올림 (왼쪽 목록은 머리줄 아래 붙어 있어 제자리)
  let drawnSel, drawnEdit;
  function render(){ const nv=$('#list .m-nav'), navTop=nv ? nv.scrollTop : 0, y=scrollY, picked = drawnSel!==undefined && (sel!==drawnSel || (edit==='new' && drawnEdit!=='new'));
    draw(); drawnSel=sel; drawnEdit=edit;
    const nv2=$('#list .m-nav'); if(nv2) nv2.scrollTop=navTop;
    let to=y; const d=$('#list .m-detail');
    if(picked && nv2 && d){ const top=d.getBoundingClientRect().top+scrollY-(parseFloat(getComputedStyle(nv2).top)||0); if(to>top) to=Math.max(0, top); }
    if(Math.abs(scrollY-to)>1) scrollTo(0, to); }
  function draw(){
    // 이 기기에서 아직 멘트를 못 받았으면 예전 기본 멘트 대신 「불러오는 중」 · 「불러오지 못함」 (팀 비밀번호는 필요 없음, 2026-11-18)
    if(!loaded && !edit){ $('#sum').textContent=''; $('#list').innerHTML = failed ? '<p class="need-key">멘트를 불러오지 못했습니다. 인터넷 연결을 확인하고 잠시 뒤 다시 열어 주세요.</p>' : SY.skel('list', 6, {label:'멘트를 불러오는 중'}); return; }   // 받는 동안 스켈레톤 (2026-11-27)
    const q=$('#q').value.trim().replace(/\s/g,'').toLowerCase();
    const list=items.filter(m=>!q || (m.title+m.body).replace(/\s/g,'').toLowerCase().includes(q))
      .map((m,i)=>({m,i})).sort((a,b)=>(isFav(b.m)-isFav(a.m)) || a.i-b.i).map(o=>o.m);   // 즐겨찾기한 멘트가 위로 (그 안에서는 원래 순서)
    $('#sum').textContent = `${items.length}개${q?` · 찾은 ${list.length}개`:''}`;
    const form = m => `<div class="ment ment-edit" data-id="${esc(m.id)}"><input class="m-title" data-ime="ko" placeholder="멘트 이름" value="${esc(ttl(m))}">`
      + `<textarea class="m-body" data-ime="ko" rows="8" placeholder="멘트 내용">${esc(m.body)}</textarea><div class="m-holes"></div><div class="m-task"></div>`
      + `<div class="m-imgs"></div>` + untilField(m)
      + `<div class="row-btns">${m.id==='new'?'':'<button type="button" class="btn" data-mdel>삭제</button>'}<span class="sp"></span><button type="button" class="btn" data-mcancel>취소</button><button type="button" class="btn primary" data-msave>저장</button></div></div>`;
    // 카드에는 그림 미리보기 없이 「글 복사」 옆에 「이미지 복사」 버튼만 (여러 장이면 이미지 1 · 2 …, 2026-11-18)
    const imgBtns = m => !(m.imgs||[]).length ? '' : isMobile() ? `<button type="button" class="btn sm" data-imgsave title="그림을 모두 갤러리에 저장">이미지 저장${m.imgs.length>1?` (${m.imgs.length})`:''}</button>` : (m.imgs||[]).map((x,i,a)=>`<button type="button" class="btn sm" data-imgcopy="${esc(x.id)}" title="${esc(x.name||'이미지')} · 그림을 복사 → 카톡에 Ctrl+V">이미지${a.length>1?(i+1):''}<span class="cp"> 복사</span></button>`).join('');
    const imgsHTML = () => '';
    const card = m => edit===m.id ? form(m) : `<div class="ment${isFav(m)?' fav':''}" data-id="${esc(m.id)}"><div class="m-head"><button type="button" class="m-star ic-btn${isFav(m)?' on':''}" data-mfav title="${isFav(m)?'즐겨찾기 빼기':'즐겨찾기 (위로)'}" aria-pressed="${isFav(m)}" aria-label="즐겨찾기">${IC_STAR}</button>${canEdit()?'<span class="m-grip ic-btn" draggable="true" data-mgrip title="끌어서 다른 멘트 위에 놓으면 그 자리로 (순서 바꾸기)" aria-label="순서 바꾸기">'+IC_GRIP+'</span>':''}<b>${esc(ttl(m)||'멘트')}</b>${untilTag(m)}<span class="sp"></span>`
      + `<button type="button" class="btn primary sm" data-mcopy title="제목과 글을 복사">${(m.imgs||[]).length?'글 복사':'복사'}</button>${imgBtns(m)}${canEdit()?'<button type="button" class="btn sm" data-medit>수정</button>':''}</div><div class="m-body-v">${holeHTML(m.body, m)}</div>${imgsHTML(m)}</div>`;
    const two = !isMobile(); $('#list').classList.toggle('md', two);
    if(two){
      // 컴퓨터 (2026-11-23): 1열 = 제목만 순서대로 (★ 즐겨찾기 · ⠿ 순서 바꾸기) → 누르면 2열에 그 멘트의 글 전체 + 올린 이미지 + 복사 · 수정
      if(!list.some(m=>m.id===sel)) sel = list.length ? list[0].id : null;
      const cur = list.find(m=>m.id===sel);
      const nav = list.length ? list.map((m,i)=>`<div class="ment m-item${isFav(m)?' fav':''}${m.id===sel && edit!=='new'?' on':''}${logged && over(m)?' over':''}" data-id="${esc(m.id)}" title="${esc(ttl(m)||'멘트')}"><button type="button" class="m-star ic-btn${isFav(m)?' on':''}" data-mfav title="${isFav(m)?'즐겨찾기 빼기':'즐겨찾기 (위로)'}" aria-pressed="${isFav(m)}" aria-label="즐겨찾기">${IC_STAR}</button>${canEdit()?'<span class="m-grip ic-btn" draggable="true" data-mgrip title="끌어서 다른 멘트 위에 놓으면 그 자리로 (순서 바꾸기)" aria-label="순서 바꾸기">'+IC_GRIP+'</span>':''}<span class="m-no">${i+1}</span><b>${esc(ttl(m)||'멘트')}</b>${(m.imgs||[]).length?`<span class="m-hasimg" title="이미지 ${m.imgs.length}장" aria-label="이미지 ${m.imgs.length}장">${IC_IMG}</span>`:''}${logged && over(m)?'<span class="m-chk" title="유효기간이 되어 점검할 멘트">점검</span>':''}</div>`).join('')
        : `<p class="hint">${q?'찾은 멘트가 없습니다.':'멘트가 없습니다.'}</p>`;
      const view = m => `<div class="ment m-view${isFav(m)?' fav':''}" data-id="${esc(m.id)}"><div class="m-head"><b>${esc(ttl(m)||'멘트')}</b><span class="sp"></span>${untilTag(m)}`
        + `<button type="button" class="btn primary sm" data-mcopy title="제목과 글을 복사">${(m.imgs||[]).length?'글 복사':'복사'}</button>${imgBtns(m)}${canEdit()?'<button type="button" class="btn sm" data-medit>수정</button>':''}</div><div class="m-body-v">${holeHTML(m.body, m)}</div>`
        + ((m.imgs||[]).length ? `<div class="m-imgs view">${m.imgs.map(x=>`<span class="m-img"><img data-imgid="${esc(x.id)}" alt="${esc(x.name||'이미지')}" title="누르면 크게"></span>`).join('')}</div>` : '') + `</div>`;
      // 바로 고치기 (2026-12-03 · 운영팀 「수정을 안 누르고 텍스트를 클릭하면 수정 · 저장 버튼 · 유효기간은 복사 버튼 옆」): 컴퓨터에서 로그인한 사람은 2열이 늘 고치는 칸
      //  이름 · 글을 바로 고침 · 머리줄 = 이름 | 유효기간 · 복사 · 이미지 복사 · 저장(고친 것이 있으면 노란 점) · 아래 = 이미지(× · ＋) · 삭제. 복사는 지금 칸의 글로
      const live = m => `<div class="ment m-view ment-edit m-live${isFav(m)?' fav':''}" data-id="${esc(m.id)}"><div class="m-head"><input class="m-title" data-ime="ko" placeholder="멘트 이름" value="${esc(ttl(m))}" aria-label="멘트 이름"><span class="sp"></span>${untilField(m)}`
        + `<button type="button" class="btn sm" data-mcopy title="제목과 글을 복사">${(m.imgs||[]).length?'글 복사':'복사'}</button>${imgBtns(m)}<button type="button" class="btn primary sm" data-msave>저장</button></div>`
        + `<textarea class="m-body" data-ime="ko" placeholder="멘트 내용" aria-label="멘트 내용">${esc(m.body)}</textarea><div class="m-holes"></div><div class="m-task"></div><div class="m-imgs view"></div>`
        + `<div class="row-btns"><button type="button" class="btn sm" data-mdel>삭제</button></div></div>`;
      const isLive = cur && edit!=='new' && edit!==cur.id && canEdit();
      if(isLive){ draftImgs=[...(cur.imgs||[])]; draftHoles={...(cur.holes||{})}; draftTask=tkCopy(cur.task); }
      const detail = edit==='new' ? form({id:'new', title:'', body:''}) : !cur ? '<p class="hint">왼쪽에서 멘트를 고르세요.</p>' : edit===cur.id ? form(cur) : isLive ? live(cur) : view(cur);
      $('#list').innerHTML = `<div class="m-nav">${nav}</div><div class="m-detail">${detail}</div>`;
    } else
    $('#list').innerHTML = (edit==='new' ? form({id:'new', title:'', body:''}) : '')
      + (list.length ? list.map(card).join('') : `<p class="hint">${q?'찾은 멘트가 없습니다.':'멘트가 없습니다.'}</p>`);
    paintDraft(); paintImgs(); preloadImgs();   // 이미지 복사 · 보내기를 누르는 순간 바로 되게 그림을 미리 받아 둠
    const fe=$('#list .ment-edit'); if(fe){ fe.querySelectorAll('.dpick').forEach(dateBox); paintHoles(); fe.dataset.snap=formSnap(fe); markDirty(); }
    const f=$('#list .ment-edit .m-title'); if(f && !f.value) f.focus();
  }
  function untilField(m){ return `<label class="m-until-f${m.id!=='new' && over(m)?' over':''}">유효기간 <span class="dbox"><input class="dtxt" readonly value="${esc(SY.dateDisp(untilOf(m)))}" placeholder="없음" title="누르면 달력 · 한 번 더 누르거나 숫자를 치면 직접 입력 · 지우면 없음" inputmode="numeric"><input type="date" class="dpick m-until-in" value="${esc(untilOf(m))}" tabindex="-1" aria-hidden="true"></span></label>`; }
  // 바로 고치는 칸에 저장하지 않은 수정이 있는지 · 그동안은 다시 그리지 않음 (적던 글이 날아가지 않게)
  const liveDirty = () => { const fe=$('#list .m-live'); return !!fe && formSnap(fe)!==fe.dataset.snap; };
  const busy = () => !!edit || liveDirty();
  // 저장하지 않은 수정을 버리고 넘어갈지 묻기 (삭제 확인 창을 같이 씀)
  function askDiscard(go){ $('#askTitle').textContent='저장하지 않은 수정'; $('#askMsg').textContent='고친 내용을 저장하지 않았습니다. 버리고 넘어갈까요?'; $('#askYes').textContent='버리기'; $('#askModal').hidden=false;
    $('#askYes').onclick=()=>{ $('#askModal').hidden=true; go(); }; }
  window.addEventListener('beforeunload', e=>{ if(liveDirty()){ e.preventDefault(); e.returnValue=''; } });
  // 고치는 칸의 지금 값 (저장 단추의 노란 점 · CLAUDE.md 0절 헌법 여섯)
  const formSnap = fe => JSON.stringify([fe.querySelector('.m-title').value, fe.querySelector('.m-body').value, fe.querySelector('.m-until-in').value, draftImgs.map(x=>x.id), holesOf(fe), tkOf(fe)]);
  function markDirty(){ const fe=$('#list .ment-edit'); if(!fe) return; fe.querySelector('[data-msave]')?.classList.toggle('dirty', formSnap(fe)!==fe.dataset.snap); }
  // 날짜 칸: 단체 방문일과 같은 방식 (칸 안에 「날짜 (요일)」 · 누르면 달력 · 한 번 더 누르거나 숫자를 치면 직접 입력 · 비우면 없음) — js/commonmgr.js cmDateBox 와 같음
  function dateBox(pick){ const txt=pick.parentElement.querySelector('.dtxt'); if(!txt || txt.dataset.ready) return; txt.dataset.ready='1';
    const paint=()=>{ if(!txt.dataset.editing) txt.value=SY.dateDisp(pick.value); };
    const openPick=()=>{ try{ pick.showPicker(); }catch(_){ pick.focus(); } };
    const startEdit=blank=>{ txt.dataset.editing='1'; txt.readOnly=false; txt.value=blank?'':pick.value; txt.focus(); if(!blank) txt.select(); };
    txt.addEventListener('mousedown', e=>{ if(txt.dataset.editing) return; if(Date.now()-(+txt.dataset.pickAt||0)<20000){ e.preventDefault(); txt.dataset.pickAt=''; startEdit(false); return; } txt.dataset.pickAt=String(Date.now()); setTimeout(openPick,0); });
    txt.addEventListener('keydown', e=>{ if(!txt.dataset.editing && /^\d$/.test(e.key)) startEdit(true); else if(!txt.dataset.editing && (e.key==='Delete'||e.key==='Backspace')){ e.preventDefault(); pick.value=''; pick.dispatchEvent(new Event('change',{bubbles:true})); } else if(!txt.dataset.editing && (e.key==='Enter'||e.key===' ')){ e.preventDefault(); openPick(); } else if(txt.dataset.editing && e.key==='Enter'){ e.preventDefault(); txt.blur(); } });
    txt.addEventListener('blur', ()=>{ if(!txt.dataset.editing) return; const d=txt.value.trim()==='' ? '' : SY.parseDateText(txt.value); delete txt.dataset.editing; txt.readOnly=true;
      if(d===null){ toast('날짜를 알아볼 수 없습니다. 2026-12-05 · 12/5 처럼 적어 주세요.', 3200); paint(); return; }
      if(d!==pick.value){ pick.value=d; pick.dispatchEvent(new Event('change',{bubbles:true})); } paint(); });
    pick.addEventListener('input', paint); pick.addEventListener('change', paint); paint(); }
  // ?open=멘트 id (공통 업무 「통화멘트 점검」 · 나의 할일 단추에서): 그 멘트를 골라 보임 — 컴퓨터는 2열에 · 휴대폰은 그 카드로 내려가 잠깐 표시 (한 번만)
  function goOpen(){ if(!openId || busy()) return; const m=items.find(x=>x.id===openId); if(!m) return; openId='';
    $('#q').value=''; sel=m.id; render();
    const b=document.querySelector(`#list .ment[data-id="${CSS.escape(m.id)}"]:not(.m-view)`) || document.querySelector(`#list .ment[data-id="${CSS.escape(m.id)}"]`);
    if(b){ b.scrollIntoView?.({block:'center'}); b.classList.add('m-hit'); setTimeout(()=>b.classList.remove('m-hit'), 2500); } }
  const copied = m => toast((m.imgs||[]).length ? (isMobile() ? `「${ttl(m)}」 글을 복사했습니다. 그림은 「이미지 저장」으로 저장해 보내세요.` : `「${ttl(m)}」 글을 복사했습니다. 붙여 넣은 뒤 「이미지 복사」로 그림도 붙여 넣으세요.`) : `「${ttl(m)}」 멘트를 제목과 함께 복사했습니다.`, 3200);   // 제목도 함께
  // 채울 곳 (2026-12-03 · 운영팀 「그대로 복사하지 않고 상황에 맞게 특정 내용을 더 넣어야 하는 멘트 · 기호로 적으면 복사할 때 팝업으로 그것만 물어봄」)
  //  멘트 글(· 제목)에 {방문일} 처럼 중괄호로 적은 곳 = 채울 곳. 「복사」를 누르면 창에 그 이름마다 칸 하나(같은 이름은 한 번만) → 「복사」 = 채운 글. 다 채워야 복사
  const HOLE=/\{([^{}\n]{1,30})\}/g;
  const holes = m => [...new Set([...`${ttl(m)}\n${(m&&m.body)||''}`.matchAll(HOLE)].map(x=>x[1].trim()).filter(Boolean))];
  const fillIn = (s, v) => String(s||'').replace(HOLE, (all, k) => Object.prototype.hasOwnProperty.call(v, k.trim()) ? v[k.trim()] : all);
  // 빈칸 형식 (2026-12-04 · 운영팀 「{시간} 처럼 넣고 어떤 형식인지 지정 · 복사하면 팝업으로 11:00 처럼 입력 · 한 멘트에 여럿」)
  //  멘트에 holes:{이름: 'time'|'date'|'num'|'won'|'tel'} 로 저장 (글자는 적지 않음 · 칸이 없는 예전 멘트 · 글에 직접 친 {…} = 글자)
  const HTYPES=[['text','글자'],['time','시간'],['date','날짜'],['num','숫자'],['won','금액'],['tel','전화번호']];
  const HLABEL=Object.fromEntries(HTYPES);
  const htype = (m, k) => { const t=((m&&m.holes)||{})[k]; return HLABEL[t] ? t : 'text'; };
  const holeHTML = (s, m) => { s=String(s||''); let out='', i=0;   // 보기 칸에서 채울 곳을 표시 (형식은 말풍선)
    s.replace(HOLE, (all, k, at) => { const t=htype(m, k.trim()); out+=esc(s.slice(i, at))+`<span class="m-ph"${t!=='text'?` title="${HLABEL[t]}"`:''}>{${esc(k)}}</span>`; i=at+all.length; return all; });
    return out+esc(s.slice(i)); };
  let draftHoles={};   // 고치는 칸의 빈칸 형식 (저장 전)
  const formHoles = fe => holes({title:fe.querySelector('.m-title').value, body:fe.querySelector('.m-body').value});
  const holesOf = fe => { const o={}; formHoles(fe).forEach(k=>{ const t=draftHoles[k]; if(HLABEL[t] && t!=='text') o[k]=t; }); return o; };   // 저장할 형식 (글에 있는 빈칸만)
  // 추후과업 (2026-12-05 · 운영팀 「특정 전화응대 멘트를 이 손님에게 붙여 넣으면 자동으로 추후과업이 생기도록」): 멘트마다 task:{title, due, time, who:[이름]} (이름을 비우면 칸을 뺌 = 과업 없음 · 예전 멘트 그대로)
  //  due = '0' 그날 · '1' · '2' · '3' · '7' 며칠 뒤 · 'h:이름' 그 날짜 빈칸 · 'h:이름|-1' 그 날짜 하루 전 / time = '' · 'h:이름' 그 시간 빈칸 / who = 비면 통화 담당
  //  과업 이름에도 {빈칸} 을 쓸 수 있음 (채운 글로) · 쓰는 곳 = 개인고객 응대 「전화응대」 탭에서 복사할 때 (js/personal.js mentUse · 자동 알림 SY_AUTO 'mentask')
  let draftTask={};
  const tkCopy = t => t && t.title ? {title:t.title, due:t.due||'0', time:t.time||'', who:[...(t.who||[])]} : {};
  const TK_DAYS=[['0','그날'],['1','다음날'],['2','2일 뒤'],['3','3일 뒤'],['7','7일 뒤']];
  const tkOf = fe => { const b=fe.querySelector('.m-task'), ti=b && b.querySelector('.m-tk-title'), title=(ti ? ti.value : String(draftTask.title||'')).trim(); if(!title) return null;
    const du=b && b.querySelector('.m-tk-due'), tm=b && b.querySelector('.m-tk-time');
    return {title, due:du ? du.value : (draftTask.due||'0'), time:tm ? tm.value : '', who:[...(draftTask.who||[])]}; };
  function paintTask(){ const fe=$('#list .ment-edit'), box=fe && fe.querySelector('.m-task'); if(!box) return;
    if(!box.innerHTML) box.innerHTML=`<label class="m-tk"><span>추후과업</span><input class="m-tk-title" data-ime="ko" maxlength="60" autocomplete="off" placeholder="없음" aria-label="추후과업 이름" value="${esc(draftTask.title||'')}"></label><span class="m-tk-opt"></span>`;
    const H=formHoles(fe), dH=H.filter(x=>draftHoles[x]==='date'), tH=H.filter(x=>draftHoles[x]==='time'), opt=box.querySelector('.m-tk-opt');
    opt.hidden=!box.querySelector('.m-tk-title').value.trim();
    const dOpts=[...TK_DAYS, ...dH.flatMap(x=>[['h:'+x, `{${x}}`], ['h:'+x+'|-1', `{${x}} 하루 전`]])], tOpts=[['', '없음'], ...tH.map(x=>['h:'+x, `{${x}}`])];
    const due=dOpts.some(o=>o[0]===draftTask.due) ? draftTask.due : '0', time=tOpts.some(o=>o[0]===draftTask.time) ? draftTask.time : '', who=draftTask.who||[];
    const k=JSON.stringify([dOpts, tOpts, due, time, who]); if(opt.dataset.k===k) return; opt.dataset.k=k;
    const sel = (cls, L, v, lab) => `<select class="sy-sel ${cls}" aria-label="${lab}">${L.map(([a,b])=>`<option value="${esc(a)}"${a===v?' selected':''}>${esc(b)}</option>`).join('')}</select>`;
    opt.innerHTML = `<label class="m-tk-f"><span>마감</span>${sel('m-tk-due', dOpts, due, '과업 마감')}</label>`
      + (tH.length ? `<label class="m-tk-f"><span>알림 시각</span>${sel('m-tk-time', tOpts, time, '과업 알림 시각')}</label>` : '')
      + `<span class="m-tk-f"><span>담당</span>${SY.whoBtn({sel:who, names:[...members].sort((a,b)=>a.localeCompare(b,'ko')), def:'통화 담당', attrs:'data-mtwho="1" aria-label="과업 담당"', cls:'sy-sel'})}</span>`; }
  document.addEventListener('sy-who', e=>{ if(e.detail.ds.mtwho==null) return; draftTask.who=e.detail.list.slice(); paintTask(); markDirty(); });
  // 「전화응대」 탭 안에서 복사함 → 바깥(개인고객 응대)에 알림: 멘트 id · 이름 · 추후과업 · 채운 값(v = 넣은 글 · raw = 날짜 'YYYY-MM-DD' · 시간 'HH:MM')
  //  과업이 있는 멘트면 바깥 화면이 알림 글을 띄우므로 여기 「복사했습니다」는 띄우지 않음 (true)
  function used(m, v, raw){ if(!EMBED || !m) return false; const t=m.task && m.task.title ? tkCopy(m.task) : null;
    try{ window.parent.postMessage({sy:'sy-ment-use', id:m.id, title:ttl(m), task:t, vals:v||{}, raw:raw||{}}, location.origin); }catch(_){ return false; }
    return !!t; }
  // 고치는 칸의 글 아래 한 줄: 글에 있는 빈칸마다 {이름} + 형식 고르기 · 「＋ 빈칸 넣기」
  function paintHoles(){ paintTask(); const fe=$('#list .ment-edit'), box=fe && fe.querySelector('.m-holes'); if(!box) return;
    const H=formHoles(fe), k=H.map(x=>x+'='+(draftHoles[x]||'text')).join('\n'); if(box.dataset.k===k && box.innerHTML) return; box.dataset.k=k;
    box.innerHTML = H.map(x=>`<span class="m-hole"><span class="m-ph">{${esc(x)}}</span><select class="sy-sel" data-htype="${esc(x)}" aria-label="${esc(x)} 형식" title="복사할 때 넣는 칸의 형식">${HTYPES.map(([v,l])=>`<option value="${v}"${(draftHoles[x]||'text')===v?' selected':''}>${l}</option>`).join('')}</select></span>`).join('')
      + `<button type="button" class="btn" data-holeadd title="글의 커서 자리에 {이름} 빈칸 넣기">＋ 빈칸 넣기</button>`; }
  // 빈칸 넣기 창: 형식 · 이름 → 글 칸의 커서 자리에 {이름} (이름을 비우면 형식 이름)
  const HM=$('#holeModal'); let holeFe=null, holeAt=[0,0];
  $('#holeType').innerHTML=HTYPES.map(([v,l])=>`<option value="${v}">${l}</option>`).join('');
  function holeOpen(fe){ holeFe=fe; const ta=fe.querySelector('.m-body'); holeAt = fe.dataset.bodyAt ? [ta.selectionStart, ta.selectionEnd] : [ta.value.length, ta.value.length];
    $('#holeType').value='time'; $('#holeName').value=''; $('#holeName').placeholder=HLABEL.time; $('#holeErr').textContent=''; HM.hidden=false; $('#holeType').focus(); }
  const holeClose = () => { HM.hidden=true; holeFe=null; };
  function holeOk(){ const fe=holeFe; if(!fe || !fe.isConnected){ holeClose(); return; }
    const t=$('#holeType').value, name=($('#holeName').value.trim()||HLABEL[t]).replace(/\s+/g,' ');
    if(/[{}]/.test(name) || name.length>30){ $('#holeErr').textContent='이름에는 { } 를 넣을 수 없고 30자까지입니다.'; $('#holeName').focus(); return; }
    const ta=fe.querySelector('.m-body'), ins=`{${name}}`; holeClose(); draftHoles[name]=t;
    ta.focus(); ta.setSelectionRange(holeAt[0], holeAt[1]); let ok=false; try{ ok=document.execCommand('insertText', false, ins); }catch(_){}   // 되돌리기(Ctrl+Z) 되게
    if(!ok){ ta.setRangeText(ins, holeAt[0], holeAt[1], 'end'); ta.dispatchEvent(new Event('input', {bubbles:true})); }
    fe.dataset.bodyAt='1'; paintHoles(); markDirty(); }
  $('#holeOk').onclick=holeOk; $('#holeX').onclick=holeClose;
  $('#holeType').addEventListener('change', ()=>{ $('#holeName').placeholder=HLABEL[$('#holeType').value]; });
  HM.addEventListener('keydown', e=>{ if(e.key==='Escape'){ e.preventDefault(); holeClose(); return; } if(e.key==='Enter' && !e.isComposing && e.target.id==='holeName'){ e.preventDefault(); holeOk(); } });
  // 복사할 때 묻는 창: 빈칸마다 형식에 맞는 칸 (시간 = 공통 시각 고르기 [00시 ▾][00분 ▾] SY.timeSel → 11:00 / 날짜 = 방문일 방식 → 「12월 5일(토)」 / 금액 쉼표 / 전화번호 / 글자)
  const dateOut = v => { const d=new Date(v+'T00:00:00'); return isNaN(d) ? '' : `${d.getMonth()+1}월 ${d.getDate()}일(${'일월화수목금토'[d.getDay()]})`; };
  function holeField(k, t){ const a=`data-hole="${esc(k)}" data-ht="${t}" autocomplete="off"`, L=`<span>${esc(k)}</span>`;
    if(t==='date') return `<div class="ef">${L}<input type="date" ${a}></div>`;
    if(t==='time') return `<div class="ef">${L}${SY.timeSel('', {attrs:`data-hole="${esc(k)}" data-ht="time"`, label:esc(k)})}</div>`;   // 다른 화면의 시각 고르기와 같은 드롭다운 (2026-12-04)
    if(t==='num' || t==='won') return `<label class="ef">${L}<input type="text" inputmode="numeric" ${a}></label>`;
    if(t==='tel') return `<label class="ef">${L}<input type="tel" data-tel placeholder="010-0000-0000" ${a}></label>`;
    return `<label class="ef">${L}<input type="text" data-ime="ko" ${a}></label>`; }
  const fillFocus = x => x.type==='date' ? (x.parentElement.querySelector('.dtxt')||x) : x.dataset.ht==='time' ? (x.querySelector('[data-cph]')||x) : x;   // 날짜 칸은 보이는 글자 칸 · 시간은 「시」 고르기
  const fillFields = () => [...$('#fillF').querySelectorAll('[data-hole]')];
  let fillM=null;
  function fillAsk(m){ fillM=m; const H=holes(m);
    $('#fillTitle').textContent=ttl(m)||'멘트'; $('#fillErr').textContent='';
    $('#fillF').innerHTML=H.map(k=>holeField(k, htype(m, k))).join('');
    SY.enhanceDates($('#fillF'), {bad: t=>{ $('#fillErr').textContent=t; }, ph:'누르면 달력'});
    $('#fillModal').hidden=false; const f=fillFields()[0]; if(f) fillFocus(f).focus(); }
  const fillClose = () => { $('#fillModal').hidden=true; $('#fillF').innerHTML=''; fillM=null; };
  function holeVal(x){ const t=x.dataset.ht; if(t==='time') return SY.timeRead(x);   // 넣을 글 · 비었으면 '' · 알아볼 수 없으면 null
    const s=x.value.trim();
    if(t==='date') return !s ? '' : dateOut(s)||null;
    if(t==='num' || t==='won'){ const d=SY.digits(s); return !d ? '' : t==='won' ? SY.won(d) : String(+d); }
    if(t==='tel') return SY.telBlank(s) ? '' : s;
    return s; }
  async function fillOk(){ const m=fillM; if(!m) return; const v={}, raw={}, miss=[], bad=[];
    fillFields().forEach(x=>{ const r=holeVal(x), k=x.dataset.hole; if(r) raw[k] = x.dataset.ht==='date' ? x.value : r; fillFocus(x).classList.toggle('bad', r==='' || r===null); if(r==='') miss.push(k); else if(r===null) bad.push(k); else v[k]=r; });
    if(miss.length || bad.length){ $('#fillErr').textContent=[miss.length?`채우지 않은 칸: ${miss.join(' · ')}`:'', bad.length?`알아볼 수 없는 값: ${bad.join(' · ')}`:''].filter(Boolean).join(' / ');
      const x=fillFields().find(y=>y.dataset.hole===(miss[0]||bad[0])); if(x) fillFocus(x).focus(); return; }
    await copy(`${PFX} ${fillIn(ttl(m), v)}\n${fillIn(m.body, v)}`); fillClose(); if(!used(m, v, raw)) copied(m); }
  $('#fillOk').onclick=fillOk; $('#fillX').onclick=fillClose;
  $('#fillModal').addEventListener('click', e=>{ if(e.target.id==='fillModal') fillClose(); });
  const fillNext = x => { const L=fillFields(), i=L.indexOf(x); if(i>=0 && i<L.length-1) fillFocus(L[i+1]).focus(); else fillOk(); };
  // 쓰는 동안 모양 맞추기 (금액 = 쉼표 · 숫자 = 숫자만)
  $('#fillF').addEventListener('input', e=>{ const x=e.target, t=x.dataset && x.dataset.ht; x.classList.remove('bad'); if(t==='date') fillFocus(x).classList.remove('bad');
    if(t==='won' || t==='num'){ const d=SY.digits(x.value).replace(/^0+(?=\d)/,''), f = t==='won' && d ? SY.won(d) : d; if(f!==x.value){ x.value=f; try{ x.setSelectionRange(f.length, f.length); }catch(_){} } } });
  // 날짜 칸의 Enter: 직접 치는 중이면 그 날짜를 넣고 · 날짜가 있으면 다음 칸 · 없으면 달력 (공통 날짜 칸보다 먼저 받음)
  $('#fillModal').addEventListener('keydown', e=>{ if(e.key!=='Enter' || e.isComposing || !e.target.matches('#fillF .dtxt')) return; e.preventDefault(); e.stopPropagation();
    const txt=e.target, pick=txt.parentElement.querySelector('[data-hole]'); if(txt.dataset.editing) txt.blur();
    if(pick.value) fillNext(pick); else { txt.focus(); try{ pick.showPicker(); }catch(_){} } }, true);
  $('#fillModal').addEventListener('keydown', e=>{ if(e.key==='Escape' && !(e.target.dataset && e.target.dataset.editing)){ e.preventDefault(); fillClose(); return; }
    const h=e.key==='Enter' && !e.isComposing && e.target.closest('#fillF [data-hole]'); if(h){ e.preventDefault(); fillNext(h); } });   // 시간은 「시」 · 「분」 어느 칸에서든
  async function copy(text){
    try{ await navigator.clipboard.writeText(text); }
    catch(_){ const t=document.createElement('textarea'); t.value=text; t.style.position='fixed'; t.style.opacity='0'; document.body.appendChild(t); t.select(); try{ document.execCommand('copy'); }catch(__){} t.remove(); }
  }
  $('#list').addEventListener('click', async e=>{
    const box=e.target.closest('.ment'); if(!box) return; const id=box.dataset.id, m=items.find(x=>x.id===id);
    if(box.classList.contains('m-item') && !e.target.closest('[data-mfav],[data-mgrip]')){   // 왼쪽 제목을 누름 → 오른쪽에 그 멘트
      if(edit){ toast('고치던 멘트를 먼저 저장하거나 취소해 주세요.'); return; } if(id===sel) return; if(liveDirty()){ askDiscard(()=>{ sel=id; render(); }); return; } sel=id; render(); return; }
    if(e.target.closest('[data-mcopy]') && m && box.classList.contains('m-live')){ const L={...m, title:box.querySelector('.m-title').value.trim()||m.title, body:box.querySelector('.m-body').value.replace(/\s+$/,''), holes:holesOf(box)};   // 바로 고치는 칸: 지금 칸의 글 · 빈칸 형식으로
      if(holes(L).length){ fillAsk(L); return; } await copy(`${PFX} ${ttl(L)}\n${L.body}`); if(!used(L)) copied(L); return; }
    if(e.target.closest('[data-mcopy]') && m){ if(holes(m).length){ fillAsk(m); return; } await copy(`${PFX} ${ttl(m)}\n${m.body}`); if(!used(m)) copied(m); return; }
    if(e.target.closest('[data-imgsave]') && m){   // 휴대폰: 그림 모두 저장
      try{ const how=await saveImgs(m), n=(m.imgs||[]).length; toast(how==='share' ? '「이미지 저장」을 고르면 사진 앱에 저장됩니다.' : `그림 ${n}장을 저장했습니다 (갤러리 · Download 폴더).`, 3200); }
      catch(err){ if(err && err.name==='AbortError') return; toast(needDeploy(err) || '그림을 저장하지 못했습니다. 잠시 뒤 다시 눌러 주세요 (그림을 받는 중일 수 있습니다).', 4000); } return; }
    const ic=e.target.closest('[data-imgcopy]'); if(ic){ const nm=ttl(items.find(x=>(x.imgs||[]).some(i=>i.id===ic.dataset.imgcopy)))||'이미지';
      try{ const how=await copyImg(ic.dataset.imgcopy, nm); toast(how==='share' ? '그림을 보냈습니다.' : isMobile() ? '그림을 복사했습니다. 붙여 넣기가 안 되면 「이미지」를 다시 눌러 공유로 보내세요.' : '이미지를 복사했습니다. 카톡 · 문자에 붙여 넣으세요 (Ctrl+V).', 3200); }
      catch(err){ if(err && err.name==='AbortError') return;   // 공유 창을 닫음
        toast(needDeploy(err) || (isMobile() ? '그림을 보내지 못했습니다. 잠시 뒤 다시 눌러 주세요 (그림을 받는 중일 수 있습니다).' : '이미지를 복사하지 못했습니다. 크롬 · 엣지에서 해 주세요.'), 4000); } return; }
    if(e.target.closest('[data-mfav]') && m){   // 즐겨찾기: 멘트에 저장 → 휴대폰 · 컴퓨터 · 모든 사람에게 같은 순서 (바꾸기는 컴퓨터에서 로그인한 사람만)
      if(!canEdit()){ toast(isMobile() ? '즐겨찾기는 컴퓨터에서 바꿀 수 있습니다.' : '로그인하면 즐겨찾기를 바꿀 수 있습니다.'); return; }
      if(liveDirty()){ toast('고친 멘트를 먼저 저장해 주세요.'); return; }
      const want=!m.fav; items=items.map(x=>x.id===id ? {...x, fav:want} : x);
      const ok=await push(want ? `「${ttl(m)}」 즐겨찾기 저장 중…` : `「${ttl(m)}」 즐겨찾기 빼는 중…`);
      if(!ok){ items=items.map(x=>x.id===id ? {...x, fav:m.fav} : x); SY.writeJSON(CACHE_LS, items); render(); return; }   // 저장 못 하면 되돌림 (팀 비밀번호 칸이 뜸)
      // 공유 기록에 정말 들어갔는지 다시 읽어서 확인 (휴대폰과 같은 길로)
      try{ const j=await SY.call({action:'mentList'}); let h={}; try{ h=JSON.parse((j.ment||{}).history||'{}'); }catch(_){}
        const s=(h.items||[]).find(x=>x.id===id); toast(s && !!s.fav===want ? (want ? `「${ttl(m)}」 즐겨찾기 · 휴대폰에도 맨 위에 보입니다.` : `「${ttl(m)}」 즐겨찾기를 뺐습니다 (휴대폰에도).`) : '즐겨찾기가 공유 기록에 저장되지 않았습니다. 잠시 뒤 다시 눌러 주세요.', 3500); }
      catch(_){ toast('저장은 했지만 확인하지 못했습니다. 휴대폰에서 새로고침해 보세요.', 3500); }
      return; }
    if(e.target.closest('[data-holeadd]')){ holeOpen(box); return; }
    const dl=e.target.closest('[data-imgdel]'); if(dl){ draftImgs.splice(+dl.dataset.imgdel, 1); paintDraft(); return; }
    if((e.target.closest('[data-medit]') || e.target.closest('[data-msave]') || e.target.closest('[data-mdel]')) && !canEdit()){ toast('멘트 추가 · 수정은 컴퓨터에서 할 수 있습니다.'); return; }   // 휴대폰에서는 복사만
    if(e.target.closest('[data-medit]')){ edit=id; draftImgs=[...((m&&m.imgs)||[])]; draftHoles={...((m&&m.holes)||{})}; draftTask=tkCopy(m&&m.task); render(); box.scrollIntoView?.({block:'nearest'}); return; }
    if(e.target.closest('[data-mcancel]')){ edit=null; draftImgs=[]; render(); return; }
    if(e.target.closest('[data-msave]')){
      if(uploading){ toast('이미지를 올리는 중입니다. 잠시 뒤 저장하세요.'); return; }
      const title=box.querySelector('.m-title').value.trim(), body=box.querySelector('.m-body').value.replace(/\s+$/,'');
      if(!body.trim() && !draftImgs.length){ toast('멘트 내용이나 이미지를 넣어 주세요.'); box.querySelector('.m-body').focus(); return; }
      const t=ttl({title}).replace(/^\[|\]$/g,'').trim()||body.split('\n')[0].slice(0,20)||'이미지';
      const imgs=draftImgs.slice(), until=box.querySelector('.m-until-in')?.value||'', hs=holesOf(box), tk=tkOf(box);
      const withUntil = x => { const y={...x}; if(/^\d{4}-\d{2}-\d{2}$/.test(until)) y.until=until; else delete y.until;   // 유효기간 (2026-12-03) · 비우면 칸을 뺌
        if(Object.keys(hs).length) y.holes=hs; else delete y.holes; if(tk) y.task=tk; else delete y.task; return y; };   // 빈칸 형식 (2026-12-04) · 모두 글자면 칸을 뺌 · 추후과업 (2026-12-05) · 이름이 없으면 칸을 뺌
      if(id==='new'){ sel=Date.now().toString(36)+Math.random().toString(36).slice(2,6); items=[withUntil({id:sel, title:t, body, imgs}), ...items]; }
      else items=items.map(x=>x.id===id ? withUntil({...x, title:t, body, imgs}) : x);
      edit=null; draftImgs=[]; await push(id==='new' ? `「${t}」 멘트를 추가했습니다.` : `「${t}」 멘트를 고쳤습니다.`); return; }
    if(e.target.closest('[data-mdel]') && m){
      $('#askTitle').textContent='삭제 확인'; $('#askYes').textContent='삭제'; $('#askMsg').textContent=`「${ttl(m)}」 멘트를 삭제할까요?`; $('#askModal').hidden=false;
      $('#askYes').onclick=async()=>{ $('#askModal').hidden=true; items=items.filter(x=>x.id!==id); edit=null; draftImgs=[]; await push(`「${ttl(m)}」 멘트를 삭제했습니다.`); }; }
  });
  // 이미지 넣기: 고르기 · 붙여넣기 · 끌어다 놓기 (고치는 칸에서만)
  $('#list').addEventListener('change', e=>{ if(e.target.matches('[data-htype]')){ draftHoles[e.target.dataset.htype]=e.target.value; paintHoles(); }
    if(e.target.matches('[data-imgpick]')){ addFiles(e.target.files); e.target.value=''; } markDirty(); });
  $('#list').addEventListener('input', e=>{ if(!e.target.closest('.ment-edit')) return; if(e.target.matches('.m-body,.m-title')) paintHoles(); if(e.target.matches('.m-tk-title')){ draftTask.title=e.target.value; paintTask(); } markDirty(); });
  $('#list').addEventListener('change', e=>{ if(e.target.matches('.m-tk-due')) draftTask.due=e.target.value; else if(e.target.matches('.m-tk-time')) draftTask.time=e.target.value; else return; markDirty(); });   // 추후과업 마감 · 알림 시각 (2026-12-05)
  $('#list').addEventListener('focusin', e=>{ if(e.target.matches('.ment-edit .m-body')) e.target.closest('.ment-edit').dataset.bodyAt='1'; });   // 빈칸 넣기 = 커서 자리 (글 칸을 누르지 않았으면 맨 끝)
  $('#list').addEventListener('paste', e=>{ if(!e.target.closest('.ment-edit')) return; const fs=[...(e.clipboardData?.items||[])].filter(x=>x.kind==='file' && /^image\//.test(x.type)).map(x=>x.getAsFile()).filter(Boolean); if(!fs.length) return; e.preventDefault(); addFiles(fs); });
  $('#list').addEventListener('dragover', e=>{ const b=e.target.closest('.ment-edit'); if(!b) return; e.preventDefault(); b.classList.add('drop'); });
  $('#list').addEventListener('dragleave', e=>{ e.target.closest('.ment-edit')?.classList.remove('drop'); });
  $('#list').addEventListener('drop', e=>{ const b=e.target.closest('.ment-edit'); if(!b) return; e.preventDefault(); b.classList.remove('drop'); if(e.dataTransfer?.files?.length) addFiles(e.dataTransfer.files); });
  // 순서 바꾸기 (2026-11-20): 멘트 이름 앞 ⠿ 를 끌어 다른 멘트 위에 놓으면 그 자리로 → 공유 기록에 저장 (모든 사람 · 휴대폰도 같은 순서)
  //  즐겨찾기는 늘 위에 모이므로 즐겨찾기끼리 · 나머지끼리만. 컴퓨터에서 로그인한 사람만
  let dragId=null;
  const clearDrag = () => document.querySelectorAll('#list .ment.dragging, #list .ment.drop-on').forEach(x=>x.classList.remove('dragging','drop-on'));
  $('#list').addEventListener('dragstart', e=>{ const g=e.target.closest?.('[data-mgrip]'); if(!g || busy()) return; const b=g.closest('.ment'); dragId=b.dataset.id; if(sel!==dragId){ /* 끌기 시작한 멘트는 그대로 두고 */ }
    e.dataTransfer.effectAllowed='move'; e.dataTransfer.setData('text/plain', dragId); try{ e.dataTransfer.setDragImage(b, 24, 20); }catch(_){} b.classList.add('dragging'); });
  $('#list').addEventListener('dragover', e=>{ if(!dragId) return; const b=e.target.closest('.ment:not(.ment-edit):not(.m-view)'); if(!b || b.dataset.id===dragId) return; e.preventDefault(); e.dataTransfer.dropEffect='move';
    if(!b.classList.contains('drop-on')){ document.querySelectorAll('#list .ment.drop-on').forEach(x=>x.classList.remove('drop-on')); b.classList.add('drop-on'); } });
  $('#list').addEventListener('drop', async e=>{ if(!dragId) return; const b=e.target.closest('.ment:not(.ment-edit):not(.m-view)'); const from=dragId; dragId=null; clearDrag(); if(!b || b.dataset.id===from) return; e.preventDefault();
    const a=items.find(x=>x.id===from), t=items.find(x=>x.id===b.dataset.id); if(!a || !t) return;
    if(isFav(a)!==isFav(t)){ toast('즐겨찾기한 멘트는 즐겨찾기끼리, 나머지는 나머지끼리 순서를 바꿀 수 있습니다.', 3200); return; }
    const old=items.slice(), i=items.indexOf(a), j=items.indexOf(t), next=items.filter(x=>x!==a); next.splice(next.indexOf(t)+(i<j?1:0), 0, a);   // 아래로 옮기면 그 멘트 뒤, 위로 옮기면 그 멘트 앞
    items=next; const ok=await push(`「${ttl(a)}」 순서를 바꿨습니다.`); if(!ok){ items=old; SY.writeJSON(CACHE_LS, items); render(); } });
  $('#list').addEventListener('dragend', ()=>{ dragId=null; clearDrag(); });
  // 그림을 누르면 크게 (누르거나 × · Esc 로 닫기 · 2026-12-03 오른쪽 위 공통 × 더함)
  $('#list').addEventListener('click', e=>{ const im=e.target.closest('.m-imgs.view img'); if(!im || !im.src) return; const z=document.createElement('div'); z.className='m-zoom'; z.innerHTML='<img alt=""><button type="button" class="win-x" title="닫기" aria-label="닫기">×</button>'; z.firstChild.src=im.src; z.onclick=()=>z.remove(); document.body.appendChild(z); });
  document.addEventListener('keydown', e=>{ if(e.key==='Escape') document.querySelector('.m-zoom')?.remove(); });
  $('#askNo').onclick=()=>{ $('#askModal').hidden=true; };
  $('#addBtn').onclick=()=>{ if(!canEdit()){ toast('멘트 추가는 컴퓨터에서 할 수 있습니다.'); return; } if(liveDirty()){ askDiscard(()=>{ edit='new'; draftImgs=[]; draftHoles={}; draftTask={}; $('#q').value=''; render(); }); return; } edit='new'; draftImgs=[]; draftHoles={}; draftTask={}; $('#q').value=''; render(); };
  $('#q').addEventListener('input', ()=>{ if(!busy()) render(); });
  // (팀 비밀번호 입력 칸은 없앰 · 2026-11-21 — 서버는 로그인으로 확인)
  window.addEventListener('focus', ()=>{ if(!edit) pull(); });
  matchMedia('(max-width:700px)').addEventListener?.('change', ()=>{ if(!busy()) render(); });
  // ---- 알림 관리 (2026-12-03 운영팀 「전화응대에서도 알림이 뜨니까 알림 관리도 헤더에 · 알림 단추 이름 · 창 모양 하나로」) ----
  //  머리줄 「알림 관리」(로그인한 컴퓨터만 · 꺼져 있으면 「알림 관리 · 꺼짐」) → 창: 알림 켜기 · 담당 · 아래에 나갈 알림(유효기간이 있는 멘트) — 모양은 css/menu.css .sy-al* (기업 프로모션 · 협업 여행사 · 근무일정표와 같음)
  //  설정 = 공통 업무 설정 줄 commondb(통화 구분 「공통업무설정」) rules[] 의 id 'ment' {on, owner} — 첫 화면 공통 업무 「관리」와 같은 자리 (js/commonmgr.js cmOn · cmAuto 가 읽음 · 다른 칸은 그대로 · 수정 기록 log 에 한 줄)
  //  받는 곳 = 배정된 사람(done.ment[「멘트 id|유효기간」].to) → 담당 → 공통 업무 · 상태 = 예정 · 나감(그날이 됨) · 배정 · 끝냄
  const CMID='commondb', CMTYPE='공통업무설정', AL=$('#alModal'), ALS=$('#alSave');
  let cmItem=null, alOwn='', alBase='', members=[];
  const cmHist = () => { try{ return JSON.parse((cmItem&&cmItem.history)||'{}')||{}; }catch(_){ return {}; } };
  const alRule = () => ((cmHist().rules||[]).find(r=>r.id==='ment')) || {};
  const alSnap = () => JSON.stringify([$('#alOn').checked, SY.names(alOwn).join(',')]);
  const alDirty = () => ALS.classList.toggle('dirty', alSnap()!==alBase);
  const alErr = m => { const p=$('#alErr'); p.textContent=m||''; p.hidden=!m; };
  const alPaintOwn = () => { $('#alOwnBox').innerHTML=SY.whoBtn({sel:SY.names(alOwn), names:[...members].sort((a,b)=>a.localeCompare(b,'ko')), def:'없음 (공통 업무)', one:1, team:1, attrs:'data-alown="1"', cls:'sy-sel'}); };
  function alBtnText(){ const off=alRule().on===false, b=$('#alBtn'); SY.bell(b, {off, title:off ? '통화멘트 점검 알림 (꺼짐)' : '통화멘트 점검 알림 · 유효기간이 된 날'}); }   // 종 아이콘 「알림」 (공통 단추 · 헌법 스물둘)
  async function alLoad(){ try{ const j=await SY.call({action:'list'}); cmItem=(j.items||[]).find(x=>x.id===CMID && !x.deleted)||null; }catch(_){} }
  function alList(){ const on=$('#alOn').checked, done=(cmHist().done||{}).ment||{}, td=today(), own=SY.names(alOwn);
    const L=on ? items.filter(m=>untilOf(m)).sort((a,b)=>untilOf(a).localeCompare(untilOf(b)) || ttl(a).localeCompare(ttl(b),'ko')) : [];
    $('#alList').innerHTML = `<thead><tr><th>알림 날짜</th><th>멘트</th><th>받는 곳</th></tr></thead><tbody>`
      + (L.length ? L.map(m=>{ const u=untilOf(m), d=done[m.id+'|'+u], who = d ? esc(d.to||'') : (own.length ? esc(own.join(', ')) : '공통 업무'), st = d ? (d.to ? '배정' : '끝냄') : u<=td ? '나감' : '예정';
          return `<tr class="${d?'done':u<=td?'now':''}"><td>${esc(SY.dateDisp(u))}</td><td>${esc(ttl(m))}</td><td>${who}<small>${st}</small></td></tr>`; }).join('')
        : `<tr><td colspan="3" class="empty">${on?'유효기간을 넣은 멘트가 없습니다.':'알림이 꺼져 있습니다.'}</td></tr>`) + `</tbody>`; }
  const alClose = () => { AL.hidden=true; };
  if(logged){ $('#alBtn').hidden=false; alLoad().then(alBtnText);
    SY.call({action:'members'}).then(j=>{ members=(j.members||[]).filter(x=>!x.deleted).map(x=>String(x.name||'').trim()).filter(Boolean); if(!AL.hidden) alPaintOwn(); }).catch(()=>{}); }
  $('#alBtn').onclick = async () => { const b=$('#alBtn'); b.disabled=true; await alLoad(); b.disabled=false;
    const R=alRule(); $('#alOn').checked=R.on!==false; alOwn=String(R.owner||''); alPaintOwn(); alErr(''); alBase=alSnap(); alDirty(); alList(); alBtnText(); SY.setWin(AL, {alerts:'ment'}); SY.setShow(AL, 'set'); AL.hidden=false; AL.querySelector('.sy-alwin').focus(); };   // 사이드바 설정 창 (헌법 열둘)
  $('#alX').onclick = alClose;
  AL.addEventListener('keydown', e=>{ if(e.key==='Escape') alClose(); });
  $('#alOn').addEventListener('change', ()=>{ alDirty(); alList(); });
  document.addEventListener('sy-who', e=>{ if(e.detail.ds.alown==null || AL.hidden) return; alOwn=e.detail.list.join(', '); alPaintOwn(); alDirty(); alList(); });
  ALS.onclick = async () => { if(alSnap()===alBase){ alClose(); return; }
    ALS.disabled=true;
    try{ await alLoad(); const it=cmItem, h=cmHist(), now=new Date().toISOString(), me=user.name||'', on=$('#alOn').checked, owner=SY.names(alOwn).join(', ');
      const rules=(Array.isArray(h.rules)?h.rules:[]).map(r=>({...r})), i=rules.findIndex(r=>r.id==='ment'), nr={...(i>=0 ? rules[i] : {id:'ment', sys:1}), on, owner}; if(i>=0) rules[i]=nr; else rules.push(nr);
      const what=`통화멘트 점검 알림 ${on?'켜짐':'꺼짐'} · 담당 ${owner||'없음'} (전화응대 멘트 화면)`;
      const item={...(it||{}), id:CMID, callType:(it&&it.callType)||CMTYPE, saved:(it&&it.saved)||now, takenBy:(it&&it.takenBy)||me, owner:'', summary:`공통 업무 알림 · ${what}`.slice(0,120),
        history:JSON.stringify({...h, rules, log:[...(h.log||[]), {at:now, by:me, what}].slice(-200)})};
      delete item.date; delete item.org;
      await SY.call({action:'put', item}); if(SY.live && SY.live.post) SY.live.post({t:'put', item}); cmItem=item;
      alClose(); alBtnText(); toast('저장했습니다.'); }
    catch(e){ alErr(e.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다: '+(e.code||e.message)); }
    finally{ ALS.disabled=false; } };

  render(); if(loaded) goOpen(); pull();
})();
