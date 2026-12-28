// ▣ js/common/03-sy-settings.js — SY 묶음 계속: 설정 창(settings) · 도움말 말풍선 · 아이콘 단추 · 순서 끌기 등 공통 모듈 · 복사 · 숫자 · 금액 · id
  // ===== 설정 창 (2026-12-03 운영팀 「설정 ui 를 하나로 · 사이드바」 · 헌법 열둘 · 모양 css/menu.css 「설정 창」) =====
  //  settings({id, title, sections:[{key, label, html, group}], top:'창 단추 HTML', active, onShow(key, 칸), onClose()}) → 창을 만들거나(같은 id 면 다시 씀) 내용을 바꿈 → {root, win, body, sec(key), show(key), open(key), close(), refresh()}
  //   onClose 가 false 를 돌려주면 닫지 않음(저장 안 한 수정 확인 등) · × · Esc 로 닫힘 (바깥을 눌러도 닫히지 않음 — 적던 것이 날아가지 않게)
  //  setWin(창 상자 .sy-setwin, {active, onShow, alerts}) = HTML 에 적어 둔 창 · 내용을 다시 그린 창의 사이드바를 (다시) 만듦 — 고른 항목은 그대로 · 항목 = .sy-setbody 바로 아래 .sy-setsec[data-sec][data-label] (data-group = 사이드바 묶음 이름 · data-nohead = 항목 제목을 붙이지 않음 — 내용 맨 위에 이름 칸이 있는 항목)
  //  setShow(창, key) = 그 항목으로 옮김
  setWin: (win, o) => { if(!win) return null; if(!win.classList.contains('sy-setwin')) win = win.querySelector('.sy-setwin'); if(!win) return null;
    win._setO = {...(win._setO||{}), ...(o||{})};
    const body = win.querySelector('.sy-setbody'); if(!body) return win;
    let grid = win.querySelector(':scope > .sy-setgrid'); if(!grid){ grid=document.createElement('div'); grid.className='sy-setgrid'; body.before(grid); grid.appendChild(body); }
    let nav = grid.querySelector(':scope > .sy-setnav'); if(!nav){ nav=document.createElement('nav'); nav.className='sy-setnav'; nav.setAttribute('aria-label','설정 항목'); grid.prepend(nav);
      nav.addEventListener('click', e=>{ const b=e.target.closest('[data-setgo]'); if(b) SY.setShow(win, b.dataset.setgo); }); }
    let top = nav.querySelector(':scope > .sy-setnavtop');   // 사이드바 맨 위 칸(찾기 등 · navTop) — 사이드바를 다시 그려도 그대로 둠(적던 글자 · 초점 유지)
    if(!top && win._setO.navTop){ top=document.createElement('div'); top.className='sy-setnavtop'; top.innerHTML=win._setO.navTop; nav.prepend(top); }
    [...nav.children].forEach(n=>{ if(n!==top) n.remove(); });
    const secs = [...body.querySelectorAll(':scope > .sy-setsec[data-sec]')]; let grp = null;
    nav.insertAdjacentHTML('beforeend', secs.map(s=>{ if(!s.hasAttribute('data-nohead') && !s.querySelector(':scope > .sy-setsec-h')) s.insertAdjacentHTML('afterbegin', `<h3 class="sy-setsec-h">${SY.esc(s.dataset.label||'')}</h3>`);
      const g = s.dataset.group||'', head = g && g!==grp ? `<div class="sy-setgrp">${SY.esc(g)}</div>` : ''; grp = g;
      return head+`<button type="button" data-setgo="${SY.esc(s.dataset.sec)}"${s.dataset.hide?' hidden':''}>${SY.esc(s.dataset.label||s.dataset.sec)}</button>`; }).join(''));
    const want = win._setO.active && !win.dataset.setOn ? win._setO.active : win.dataset.setOn;
    SY.setShow(win, secs.some(s=>s.dataset.sec===want) ? want : (secs[0] ? secs[0].dataset.sec : ''), 1);
    if(typeof SY_AUTO!=='undefined') SY_AUTO.decorate(win);   // {alerts:'id'} 를 주면 제목 옆에 구분 이름표 (2026-12-04 · 아래 SY_AUTO · 헌법 열여섯)
    return win; },
  setShow: (win, key, keep) => { if(!win) return; if(!win.classList.contains('sy-setwin')) win = win.querySelector('.sy-setwin'); if(!win) return;
    const body = win.querySelector('.sy-setbody'); if(!body) return; let on = null;
    body.querySelectorAll(':scope > .sy-setsec[data-sec]').forEach(s=>{ const y = s.dataset.sec===key; s.hidden = !y; if(y) on = s; });
    win.querySelectorAll('.sy-setnav > [data-setgo]').forEach(b=>{ const y = b.dataset.setgo===key; b.classList.toggle('on', y); if(y) b.setAttribute('aria-current','true'); else b.removeAttribute('aria-current'); });
    const changed = win.dataset.setOn!==key; win.dataset.setOn = key||'';
    if(changed && !keep){ body.scrollTop = 0; const g = win.querySelector('.sy-setgrid'); if(g && matchMedia('(max-width:700px)').matches) g.scrollTop = 0; }
    const f = (win._setO||{}).onShow; if(f && on && changed) f(key, on); },
  settings: o => { o = o||{}; let root = o.id && document.getElementById(o.id);
    if(!root){ root=document.createElement('div'); root.className='sy-set'; if(o.id) root.id=o.id; root.hidden=true;
      root.innerHTML = '<section class="sy-setwin" role="dialog" aria-modal="true" tabindex="-1"><h2 class="sy-setttl"></h2><div class="sy-settop"></div><button type="button" class="win-x" title="닫기" aria-label="닫기">×</button><div class="sy-setbody"></div></section>';
      document.body.appendChild(root); }
    const win = root.querySelector('.sy-setwin'), body = win.querySelector('.sy-setbody'), ttl = win.querySelector('.sy-setttl');
    if(o.title!=null){ ttl.textContent = o.title; if(!ttl.id) ttl.id = (root.id||'sySet')+'Ttl'; win.setAttribute('aria-labelledby', ttl.id); }
    if(o.top!=null) win.querySelector('.sy-settop').innerHTML = o.top;
    if(o.sections) body.innerHTML = o.sections.map(s=>`<section class="sy-setsec" data-sec="${SY.esc(s.key)}" data-label="${SY.esc(s.label)}"${s.group?` data-group="${SY.esc(s.group)}"`:''}>${s.html||''}</section>`).join('');
    const api = root._setApi || (root._setApi = { root, win, body,
      sec: k => body.querySelector(`:scope > .sy-setsec[data-sec="${CSS.escape(k)}"]`),
      show: k => SY.setShow(win, k),
      open: k => { root.hidden = false; if(k) SY.setShow(win, k); win.focus({preventScroll:true}); document.dispatchEvent(new Event('sy-setopen')); },   // sy-setopen → 메뉴(js/menu.js)가 접힘
      close: () => { const f = (win._setO||{}).onClose; if(f && f()===false) return; root.hidden = true; },
      refresh: () => SY.setWin(win) });
    if(!root._setWired){ root._setWired = 1;
      win.querySelector(':scope > .win-x').addEventListener('click', ()=>api.close());
      root.addEventListener('keydown', e=>{ if(e.key==='Escape' && !root.hidden && !(e.target.dataset && e.target.dataset.editing)){ e.stopPropagation(); api.close(); } }); }   // 날짜를 직접 치는 중(data-editing)의 Esc 는 그 칸 것
    SY.setWin(win, Object.fromEntries(Object.entries({active:o.active, onShow:o.onShow, onClose:o.onClose, alerts:o.alerts}).filter(([, v])=>v!==undefined)));   // 준 값만 — 내용만 다시 그리는 부름(sections 만)이 앞서 건 onShow · onClose 를 빈 값으로 덮어 「닫을 때 묻기」 가 사라지던 것 (2026-12-28 공통 QA · 공통 업무 알림 관리)   // alerts = 자동 알림 목록 id → 제목 옆 구분 이름표 (SY_AUTO)
    if(o.active) SY.setShow(win, o.active);
    return api; },
  //  copy(글): 클립보드에 넣음 (막혀 있으면 옛 방식으로) → true / false
  copy: async s => { s=String(s==null?'':s); try{ await navigator.clipboard.writeText(s); return true; }catch(_){}
    const t=document.createElement('textarea'); t.value=s; t.style.position='fixed'; t.style.opacity='0'; document.body.appendChild(t); t.select(); let ok=false; try{ ok=document.execCommand('copy'); }catch(_){} t.remove(); return ok; },
  digits: s => String(s==null?'':s).replace(/\D/g,''),              // 숫자만 (전화번호 · 예약번호 견주기)
  // 비슷한 글 찾기 (2026-12-05 · 무료입장 명부 소속 찾기) — SY.fuzzy(글, 찾는 말) → 2 그대로 들어 있음(띄어쓰기 · 기호 · 대소문자 무시) · 1 비슷함(오타) · 0 아님
  //  한글은 자모로 풀어 견줌: 찾는 말 2~3글자 = 자모 1개 · 4~6글자 = 2개 · 7글자부터 3개까지 틀려도(받침 · 모음이 다름 · 빠짐 · 더 들어감) · 3글자부터는 글자 하나를 통째로 빠뜨린 것 · 4글자부터는 하나 더 친 것도 · 1글자는 그대로 든 것만
  norm: s => String(s==null?'':s).toLowerCase().replace(/[^\p{L}\p{N}]/gu,''),
  jamo: s => { let o=''; for(const ch of String(s==null?'':s)){ const c=ch.charCodeAt(0)-0xAC00; if(c>=0 && c<11172){ o+=String.fromCharCode(0x1100+Math.floor(c/588), 0x1161+Math.floor(c%588/28)); if(c%28) o+=String.fromCharCode(0x11A7+c%28); } else o+=ch; } return o; },
  fuzzy: (text, query) => { const t=SY.norm(text), q=SY.norm(query); if(!q) return 2; if(!t) return 0; if(t.includes(q)) return 2;
    const L=[...q].length; if(L<2) return 0;
    const near=(T, Q, sub, qx)=>{ const n=Q.length; let prev=[], best; for(let i=0;i<=n;i++) prev[i]=i*qx; best=prev[n];   // 찾는 말 Q 를 글 T 의 어느 토막과 맞출 때 드는 가장 적은 고침 수 (sub 바꿈 · qx 찾는 말에만 있는 글자 · 글에만 있는 글자는 1)
      for(let j=0;j<T.length;j++){ const cur=[0]; for(let i=1;i<=n;i++) cur[i]=Math.min(prev[i-1]+(Q[i-1]===T[j]?0:sub), prev[i]+1, cur[i-1]+qx); if(cur[n]<best) best=cur[n]; prev=cur; } return best; };
    if(near(SY.jamo(t), SY.jamo(q), 1, 1) <= (L<4 ? 1 : L<7 ? 2 : 3)) return 1;
    return L>=3 && near([...t], [...q], 2, L>=4 ? 1 : 9) <= 1 ? 1 : 0; },
  pasteText: cd => syPasteText(cd),   // 붙여 넣을 글(클립보드) — 메일 빈 줄 바로잡기 · \r\n → \n · 앞뒤 빈칸 빼기 (2026-12-04 · 아래 「붙여 넣을 때」 · 헌법 열넷)
  trimEdge: s => String(s==null?'':s).replace(/^[\s​-‍⁠﻿]+|[\s​-‍⁠﻿]+$/g,''),   // 맨 앞 · 맨 뒤 빈칸만 뺌 (띄어쓰기 · 탭 · 줄바꿈 · 전각 빈칸 · 폭 없는 빈칸 · BOM) · 가운데는 그대로 (헌법 열넷)
  //  openIcon(속성, {label, href, sm}) = 그 곳으로 가는 ↗ 화살표 아이콘 단추 HTML (2026-12-04 운영팀 「열기 버튼을 우측 위로 향하는 화살표로」 · 헌법 스물 · 모양 = .ic-btn 헌법 열)
  //   label = 말풍선 · 화면 읽기 이름(기본 「열기」) · href 를 주면 <a> · sm = 「btn sm」 줄에 둘 때 그 높이(28) · 그림은 누름을 받지 않음(누르면 단추 자신의 data-… 가 e.target)
  openIcon: (attrs, o) => { o=o||{}; const L=SY.esc(o.label||'열기'), cls='ic-btn ic-go'+(o.sm?' sm':'');
    const svg='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" pointer-events="none"><path d="M7 17 17 7"/><path d="M8 7h9v9"/></svg>';
    return o.href!=null ? `<a class="${cls}" href="${SY.esc(o.href)}" title="${L}" aria-label="${L}" ${attrs||''}>${svg}</a>` : `<button type="button" class="${cls}" title="${L}" aria-label="${L}" ${attrs||''}>${svg}</button>`; },
  //  ===== 끌어서 순서 바꾸기 (2026-12-05 운영팀 「앞으로 모든 순서 변경은 드래그를 통해서」 · 헌법 스물셋 · 모양 css/menu.css 「끌어서 순서 바꾸기」) =====
  //  dragHandle(말풍선) = 줄 왼쪽에 둘 끄는 손잡이 HTML (선 그림 점 여섯 · 기본 말풍선 「끌어서 순서 바꾸기」)
  //  sortable(상자, {item, handle, onEnd}) = 상자 안에서 손잡이를 잡아 끌면 그 줄(item 고르개)이 같은 부모 안의 같은 줄들 사이로 따라 움직이고, 놓으면 onEnd(새 순서의 줄들, 옮긴 줄)
  //   마우스 · 터치 모두(pointer · 손잡이는 touch-action:none 이라 휴대폰에서 끄는 동안 화면이 같이 움직이지 않음) · 스크롤 상자 끝 가까이 끌면 저절로 스크롤 · 순서가 그대로면 onEnd 를 부르지 않음
  //   상자 안을 innerHTML 로 다시 그려도 그대로 돎(상자에 한 번만 걸어 둠) · 저장은 부르는 쪽이(놓으면 바로 저장 · 「저장」 단추 창이면 노란 점)
  //   움직임 (2026-12-05 운영팀 「확 들어가지지 않고 조금 더 사용자 친화적으로」 · 「다른 데도 동일한 그래픽」 — 순서를 끌어 바꾸는 곳은 모두 이 모듈 하나):
  //    끄는 줄은 떠서(.sy-dragging · 그림자) 손을 따라오고(목록 안에서만) · 놓일 자리는 점선 칸(.sy-sortlist::after)으로 보이고 ·
  //    옆 줄들은 짧게(MS) 미끄러져 비키고 · 놓으면 그 자리로 미끄러져 들어간 뒤 onEnd · Esc · 창이 가려짐 · 끌기가 끊김(pointercancel) = 처음 자리로 되돌리고 onEnd 를 부르지 않음(Esc 는 창을 닫지 않음)
  //    기기 설정이 「움직임 줄이기」면 미끄러짐 없이 바로 · 끄는 동안 · 들어가는 동안에는 html.sy-sorting (화면이 그 사이 목록을 다시 그리지 않게 볼 수 있음)
  //   모양이 다른 목록도 저절로: 위아래로 쌓인 줄(끄는 줄의 끝이 옆 줄의 가운데를 넘으면 자리 바꿈) · 가로로 늘어서 줄이 바뀌는 칩(같은 높이에 둘 이상 — 좌우로도 따라오고, 끄는 것의 가운데가 올라간 칩과 자리 바꿈) ·
  //    표의 줄(tr — 놓일 자리 칸은 표를 감싼 상자에 그림) · handle 이 줄 자신이면(칩처럼 눌러서 고르기도 하는 것) 조금 움직여야 끌기가 시작되고 끈 뒤의 누름(click)은 삼킴
  dragHandle: label => `<span class="sy-drag" title="${SY.esc(label||'끌어서 순서 바꾸기')}"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" pointer-events="none"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg></span>`,
  sortable: (box, o) => { if(!box || box._sySort) return box; o=o||{}; box._sySort=1; const IT=o.item||'[data-sort]', HD=o.handle||'.sy-drag', MS=170;
    box.addEventListener('pointerdown', e=>{ const h=e.target.closest && e.target.closest(HD); if(!h || !box.contains(h) || box._syBusy || (e.pointerType==='mouse' && e.button!==0)) return;
      const row=h.closest(IT); if(!row || !box.contains(row)) return; const list=row.parentNode, sibs=()=>[...list.children].filter(x=>x.matches(IT));
      if(sibs().length<2) return;
      const begin = at => { if(box._syBusy || !row.isConnected) return;
        const from=sibs(), home=row.nextSibling, root=document.documentElement, sc=(()=>{ for(let p=list; p && p!==root; p=p.parentElement){ const s=getComputedStyle(p); if(/(auto|scroll)/.test(s.overflowY) && p.scrollHeight>p.clientHeight) return p; } return document.scrollingElement; })();
        const calm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
        const tbl=/^(TBODY|THEAD|TFOOT|TABLE)$/.test(list.tagName), host = tbl ? (list.closest('table').parentElement||list) : list, posWas=host.style.position;   // 놓일 자리 칸을 그릴 상자 (표는 표를 감싼 상자)
        if(getComputedStyle(host).position==='static') host.style.position='relative';
        const r0=row.getBoundingClientRect(), gx=e.clientX-r0.left, gy=e.clientY-r0.top; let x=at.clientX, y=at.clientY, dx=0, dy=0, raf=0, done=0, skip=null, geo=new Map(); const rad=getComputedStyle(row).borderRadius;
        //  geo = 줄마다 제자리(목록 기준 · 미끄러지는 중의 자리가 아니라 놓여 있는 자리) — 줄을 옮길 때마다 다시 잼
        const measure = () => { const L=list.getBoundingClientRect(); geo=new Map(); sibs().forEach(el=>{ const r=el.getBoundingClientRect(), me=el===row; geo.set(el, {l:r.left-L.left-(me?dx:0), t:r.top-L.top-(me?dy:0), w:r.width, h:r.height}); }); };
        measure(); const grid=from.some((el,i)=>i && Math.abs(geo.get(el).t-geo.get(from[i-1]).t)<1);   // 같은 높이에 둘 이상 = 가로로 늘어선 칩
        box._syBusy=1; row.classList.add('sy-dragging'); host.classList.add('sy-sortlist'); if(tbl) host.classList.add('sy-sorttbl'); root.classList.add('sy-sorting'); try{ h.setPointerCapture(e.pointerId); }catch(_){}
        const slot = () => { const g=geo.get(row); if(!g) return; const L=list.getBoundingClientRect(), H=host.getBoundingClientRect(), s=host.style;
          s.setProperty('--sy-slot-x', (L.left+g.l-H.left-host.clientLeft+host.scrollLeft)+'px'); s.setProperty('--sy-slot-y', (L.top+g.t-H.top-host.clientTop+host.scrollTop)+'px'); s.setProperty('--sy-slot-w', g.w+'px'); s.setProperty('--sy-slot-h', g.h+'px'); s.setProperty('--sy-slot-r', rad); };
        const lift = (vx, vy) => { dx=vx; dy=vy; row.style.transform = vx || vy ? `translate3d(${vx}px,${vy}px,0)` : ''; };
        const mid = (v, a, b) => Math.max(a, Math.min(b, v));
        //  끄는 줄을 손 자리로 (목록 밖으로는 나가지 않음 · 위아래 목록은 위아래로만)
        const follow = () => { const g=geo.get(row); if(!g) return; const L=list.getBoundingClientRect();
          lift(grid ? mid(x-gx, L.left, Math.max(L.left, L.right-g.w))-(L.left+g.l) : 0, mid(y-gy, L.top, Math.max(L.top, L.bottom-g.h))-(L.top+g.t)); };
        //  줄을 옮길 때 다른 줄들은 앞 자리에서 새 자리로 미끄러짐
        const shift = fn => { const kids=[...list.children].filter(k=>k!==row), was=calm ? null : kids.map(k=>k.getBoundingClientRect()), vis=row.getBoundingClientRect();
          fn(); if(!calm) kids.forEach(k=>{ k.style.transition='none'; k.style.transform=''; });
          const nr=row.getBoundingClientRect(); lift(dx+vis.left-nr.left, dy+vis.top-nr.top); measure(); if(calm) return;
          const d=kids.map((k,i)=>{ const r=k.getBoundingClientRect(); return [was[i].left-r.left, was[i].top-r.top]; });
          kids.forEach((k,i)=>{ if(d[i][0] || d[i][1]) k.style.transform=`translate3d(${d[i][0]}px,${d[i][1]}px,0)`; }); void list.offsetHeight;
          kids.forEach(k=>{ k.style.transition=`transform ${MS}ms ease`; k.style.transform=''; }); };
        const place = () => { if(!row.isConnected) return;
          for(let n=0; n<200; n++){ const S=sibs(), i=S.indexOf(row), g=geo.get(row); if(!g) break;
            if(grid){   // 칩: 끄는 것의 가운데가 올라간 칩과 자리 바꿈 (방금 바꾼 칩은 벗어났다 다시 올라와야 — 폭이 달라도 떨리지 않게)
              const cx=g.l+dx+g.w/2, cy=g.t+dy+g.h/2, on=el=>{ const q=geo.get(el); return q && cx>=q.l && cx<=q.l+q.w && cy>=q.t && cy<=q.t+q.h; };
              if(skip && !on(skip)) skip=null; const over=S.find(el=>el!==row && el!==skip && on(el)); if(!over) break;
              shift(()=>list.insertBefore(row, S.indexOf(over)>i ? over.nextSibling : over)); skip=over; break; }
            //  줄: 끄는 줄의 아래 끝이 다음 줄의 가운데를 넘으면 그 뒤로 · 위 끝이 앞 줄의 가운데를 넘으면 그 앞으로
            const top=g.t+dy, nx=S[i+1], pv=S[i-1], gn=nx && geo.get(nx), gp=pv && geo.get(pv);
            if(gn && top+g.h > gn.t+gn.h/2) shift(()=>list.insertBefore(row, nx.nextSibling));
            else if(gp && top < gp.t+gp.h/2) shift(()=>list.insertBefore(row, pv));
            else break; }
          slot(); };
        const tick = () => { raf=0; const r = sc===document.scrollingElement ? {top:0, bottom:innerHeight} : sc.getBoundingClientRect(), E=Math.min(40, (r.bottom-r.top)/4);   // 끝 가까이 = 저절로 스크롤 (낮은 상자에서는 끝 구역도 좁게 — 가운데에서는 멈춰 있게)
          const v = y < r.top+E ? -Math.ceil((r.top+E-y)/4) : y > r.bottom-E ? Math.ceil((y-(r.bottom-E))/4) : 0;
          if(v){ const was=sc.scrollTop; sc.scrollTop+=v; if(sc.scrollTop!==was){ follow(); place(); raf=requestAnimationFrame(tick); } } };
        const move = ev => { if(ev.pointerId!==e.pointerId) return; ev.preventDefault(); x=ev.clientX; y=ev.clientY; follow(); place(); if(!raf) raf=requestAnimationFrame(tick); };
        const finish = back => { if(done) return; done=1; cancelAnimationFrame(raf);
          document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', end); document.removeEventListener('pointercancel', stop); window.removeEventListener('keydown', key, true); window.removeEventListener('blur', stop);
          try{ h.releasePointerCapture(e.pointerId); }catch(_){}
          if(h===row){ const eat=ev=>{ ev.stopPropagation(); ev.preventDefault(); }; window.addEventListener('click', eat, true); setTimeout(()=>window.removeEventListener('click', eat, true), 60); }   // 끈 뒤의 누름은 삼킴
          if(back && row.isConnected && sibs().some((el,i)=>el!==from[i])) shift(()=>list.insertBefore(row, home && home.parentNode===list ? home : null));
          if(row.isConnected) slot();
          const clean = () => { row.classList.remove('sy-dragging', 'sy-dropping'); row.style.transition=''; row.style.transform='';
            [...list.children].forEach(k=>{ k.style.transition=''; k.style.transform=''; }); host.classList.remove('sy-sortlist', 'sy-sorttbl'); ['x','y','w','h','r'].forEach(k=>host.style.removeProperty('--sy-slot-'+k)); host.style.position=posWas;
            root.classList.remove('sy-sorting'); box._syBusy=0;
            const now=sibs(); if(!back && now.some((el,i)=>el!==from[i]) && o.onEnd) o.onEnd(now, row); };
          if(calm || (Math.abs(dx)<1 && Math.abs(dy)<1) || !row.isConnected) return clean();
          row.classList.replace('sy-dragging', 'sy-dropping'); row.style.transition=`transform ${MS}ms ease, box-shadow ${MS}ms ease`; lift(0, 0); setTimeout(clean, MS+30); };   // 놓으면 제자리로 미끄러져 들어감
        const end = ev => { if(ev.pointerId===e.pointerId) finish(false); };
        const stop = ev => { if(ev.type!=='pointercancel' || ev.pointerId===e.pointerId) finish(true); };
        const key = ev => { if(ev.key==='Escape'){ ev.preventDefault(); ev.stopImmediatePropagation(); finish(true); } };
        document.addEventListener('pointermove', move, {passive:false}); document.addEventListener('pointerup', end); document.addEventListener('pointercancel', stop); window.addEventListener('keydown', key, true); window.addEventListener('blur', stop);   // Esc 는 창(window)에서 먼저 받음 — 화면의 「Esc = 창 닫기」보다 앞
        slot(); if(at!==e){ follow(); place(); } };
      if(h!==row){ e.preventDefault(); return begin(e); }
      //  줄 자신을 잡는 곳: 조금(6px) 움직여야 끌기 시작 — 그냥 누르면 원래 하던 일(고르기)
      const off = () => { document.removeEventListener('pointermove', pre); document.removeEventListener('pointerup', off); document.removeEventListener('pointercancel', off); };
      const pre = ev => { if(ev.pointerId!==e.pointerId) return; if(Math.hypot(ev.clientX-e.clientX, ev.clientY-e.clientY)>6){ off(); begin(ev); } };
      document.addEventListener('pointermove', pre); document.addEventListener('pointerup', off); document.addEventListener('pointercancel', off); });
    return box; },
  //  bell(단추, {label, off, title, aria}) = 머리줄 종 아이콘 「알림」 단추를 그리거나 상태를 고침 (2026-12-04 운영팀 「각 페이지의 알림을 모두 종 아이콘 알림으로 · 모듈로」 · 헌법 스물둘 · 모양 css/menu.css 「알림 단추」 .sy-bell)
  //   label 기본 「알림」 · off = 알림이 꺼져 있음(「알림 · 꺼짐」 · 옅게) · 다시 부를 때 준 것만 바뀜 · HTML 에 적은 <button class="sy-bell"> 은 저절로 그려짐(아래 맨 끝)
  //  bellBtn({id, cls, label, off, title, aria, onClick}) = 새 단추를 만들어 돌려줌 (넣을 자리는 부르는 쪽이)
  bell: (b, o) => { if(!b) return b; o=o||{}; b.classList.add('sy-bell'); if(o.label!=null) b.dataset.bell=o.label;
    if(o.off!=null) b.classList.toggle('off', !!o.off); if(o.title!=null) b.title=o.title; if(o.aria) b.setAttribute('aria-label', o.aria);
    const lab=b.dataset.bell||'알림', off=b.classList.contains('off');
    b.innerHTML='<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" pointer-events="none"><path d="M6 9a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4S6 14 6 9Z"/><path d="M10 19a2 2 0 0 0 4 0"/></svg>'
      +`<span>${SY.esc(lab)}${off ? ' · 꺼짐' : ''}</span>`; return b; },
  bellBtn: o => { o=o||{}; const b=document.createElement('button'); b.type='button'; b.className=('sy-bell '+(o.cls||'')).trim(); if(o.id) b.id=o.id;
    SY.bell(b, o); if(o.onClick) b.addEventListener('click', o.onClick); return b; },
  help: (btn, fn) => { if(btn) btn._syHelp = fn; },   // 기능 설명 ? 단추에 설명 글을 만드는 함수를 건다 — 올리면 · 누르면 공통 말풍선으로 (헌법 열하나 · 맨 아래 「말풍선」)
  fit: () => syFitRun(),   // 화면 맞춤(.sy-fit 상자들)을 다시 잼 — 보통은 저절로 · 위쪽 줄을 다시 그려 높이가 바뀌었을 때 불러도 됨 (헌법 스물다섯 · 맨 아래 「화면 맞춤」)
  key: s => String(s==null?'':s).replace(/\s/g,'').toLowerCase(),    // 견주기용 글자 (빈칸 없애고 소문자)
  won: n => Math.round(+n||0).toLocaleString('ko-KR'),               // 금액 글자 12,345 (원 단위 반올림)
  newId: (p, n) => (p||'')+Date.now().toString(36)+Math.random().toString(36).slice(2, 2+(n||4)),   // 새 기록 id (앞 글자 + 시각 + 무작위)
