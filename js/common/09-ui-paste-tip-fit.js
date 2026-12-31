// ▣ js/common/09-ui-paste-tip-fit.js — 화면 공통 동작 ②: 붙여 넣을 때 앞뒤 빈칸 없애기 · 말풍선(title) · 알림 단추(종) · 화면 맞춤(sy-fit)
// ===== 붙여 넣을 때 앞뒤 빈칸 없애기 (2026-12-03 · 헌법 열넷): 모든 글자 칸에 저절로 — 화면에서 따로 할 일 없음 =====
//  대상 = input(text · search · tel · email · url · number · type 없음) · textarea · contenteditable — 읽기 전용 · 꺼진 칸 · 비밀번호 · 파일 칸은 뺌
//  다른 곳(전산 · 엑셀 · 메일)에서 복사한 글의 맨 앞 · 맨 뒤 빈칸만 SY.trimEdge 로 빼고 커서 자리에 넣음 · 가운데 빈칸 · 줄바꿈은 그대로 · 빼낼 것이 없으면 브라우저에 맡김
//  execCommand('insertText') = 되돌리기(Ctrl+Z) 되고 input 이벤트가 나감(저장 · 노란 점 · 전화 모양) · 안 되면 setRangeText + input 이벤트
//  빼려면 칸(이나 감싼 상자)에 data-notrim · 화면이 먼저 처리한 붙여넣기(사진 붙여넣기 등 preventDefault)는 건드리지 않음 — 그래서 window 에서 맨 나중에 받음
  // 메일 글의 빈 줄이 세 배로 들어가는 것 막기 (2026-12-04 운영팀 「메일을 붙여넣을 때 길게 enter 가 쳐져 · 원문은 안 그래」):
  //  웹 메일은 줄마다 <p>(위아래 여백 0) · 빈 줄은 &nbsp; 만 든 <p> 로 씀 → 브라우저가 글자로 바꿀 때 <p> 마다 빈 줄을 하나 더 넣어 「A ⏎ ⏎ (빈칸) ⏎ ⏎ B」(빈 줄 1 → 3)
  //  그래서 글자에 빈 줄이 둘 넘게 이어지면(빈칸만 든 줄 포함) 함께 온 HTML 을 화면에 보이는 대로 줄로 바꿔 씀: 여백 없는 <p> · <div> = 줄 하나 · 여백 있는 <p>(보통 문단) = 빈 줄 하나 · <br> = 줄
  //  HTML 은 스크립트가 돌지 않는 숨은 창(sandbox)에 넣어 모양(<style> 포함)만 읽음 · 그림 · 바깥 주소는 부르지 않음 · 띄어쓰기 · 글자가 원래 글과 하나라도 다르면 원래 글 그대로
const SY_PASTE_BLANKS=/\n[ \t 　]*\n[ \t 　]*\n/;
function syHtmlText(html){ try{ let fr=syHtmlText.fr;
    if(!fr){ fr=syHtmlText.fr=document.createElement('iframe'); fr.setAttribute('sandbox','allow-same-origin'); fr.setAttribute('aria-hidden','true'); fr.tabIndex=-1;
      fr.style.cssText='position:fixed;left:-10000px;top:0;width:800px;height:10px;border:0;visibility:hidden'; document.body.appendChild(fr); }
    const doc=fr.contentDocument; if(!doc || !doc.body) return null;
    const src=new DOMParser().parseFromString(String(html).replace(/url\s*\(/gi,'x-url('), 'text/html');
    src.querySelectorAll('script,iframe,frame,object,embed,link,img,picture,video,audio,source,meta,base,form,svg,canvas').forEach(n=>n.remove());
    src.querySelectorAll('*').forEach(n=>[...n.attributes].forEach(a=>{ if(/^on|^(src|srcset|href|action|background)$/i.test(a.name)) n.removeAttribute(a.name); }));
    doc.head.innerHTML=[...src.querySelectorAll('style')].map(s=>s.outerHTML).join(''); src.querySelectorAll('style').forEach(s=>s.remove());
    doc.body.innerHTML=src.body ? src.body.innerHTML : ''; const W=fr.contentWindow;
    const out=[]; let line='';   // out = 글 조각 · 숫자 = 그 자리에 필요한 줄바꿈 수
    const brk = n => { out.push(line); line=''; out.push(n); };
    const walk = node => { for(const c of node.childNodes){
      if(c.nodeType===3){ const cs=W.getComputedStyle(c.parentElement), pre=/^pre/.test(cs.whiteSpace); let s=c.data;
        if(!pre){ s=s.replace(/[ \t\r\n\f]+/g,' '); if(!line || /[ ]$/.test(line)) s=s.replace(/^ /,''); } else s=s.replace(/\r\n?/g,'\n');
        if(pre && s.includes('\n')){ const p=s.split('\n'); p.forEach((x,i)=>{ if(i) brk(1); line+=x; }); } else line+=s; continue; }
      if(c.nodeType!==1) continue; const cs=W.getComputedStyle(c), d=cs.display; if(d==='none') continue;
      if(c.tagName==='BR'){ brk(1); continue; }
      if(d==='table-cell'){ if(c.previousElementSibling) line+='\t'; walk(c); continue; }
      if(/^(inline|contents|ruby)/.test(d)){ walk(c); continue; }   // 글 속 꾸밈(굵게 · 색 · 링크) = 같은 줄
      const fs=parseFloat(cs.fontSize)||16, gap=x=>parseFloat(x)>=fs*0.5;   // 위아래 여백이 글자 반 이상이면 빈 줄 하나
      brk(gap(cs.marginTop)?2:1); walk(c); brk(gap(cs.marginBottom)?2:1); } };
    walk(doc.body); out.push(line); doc.body.innerHTML=''; doc.head.innerHTML='';
    let txt='', need=0, started=false;
    for(const x of out){ if(typeof x==='number'){ need=Math.max(need,x); continue; } if(x===''){ continue; }
      if(started) txt+='\n'.repeat(need); txt+=x; need=0; started=true; }
    return txt.split('\n').map(l=>{ l=l.replace(/ /g,' '); return /^[ \t　]*$/.test(l) ? '' : l.replace(/[ ]+$/,''); }).join('\n');
  }catch(_){ return null; } }
// SY.pasteText(clipboardData) = 붙여 넣을 글 — 메일 빈 줄 바로잡기 → 줄바꿈 \r\n · \r 을 \n 으로 → 맨 앞 · 맨 뒤 빈칸 빼기 (붙여넣기를 직접 처리하는 화면도 이것을 씀)
function syPasteText(cd){ if(!cd) return ''; let t=String(cd.getData('text/plain')||'').replace(/\r\n?/g,'\n');
    if(SY_PASTE_BLANKS.test(t)){ const h=cd.getData('text/html'); if(h){ const v=syHtmlText(h), sq=s=>s.replace(/[\s 　​-‍⁠﻿]+/g,'');
      if(v!=null && sq(v)===sq(t)) t=v; } }   // 글자가 하나라도 다르면 쓰지 않음
    return SY.trimEdge(t); }
(function(){ const TXT=/^(text|search|tel|email|url|number)$/;
  const target = el => { if(!el || el.nodeType!==1 || el.readOnly || el.disabled || el.closest('[data-notrim]')) return null;
    if(el.tagName==='TEXTAREA') return el; if(el.tagName==='INPUT') return TXT.test(el.type) ? el : null;
    const ce=el.closest('[contenteditable]'); return ce && ce.isContentEditable ? ce : null; };
  addEventListener('paste', e=>{ if(e.defaultPrevented || !e.clipboardData) return; const el=target(e.target); if(!el) return;
    const raw=e.clipboardData.getData('text/plain'); if(!raw) return; const t=SY.pasteText(e.clipboardData); if(t===raw.replace(/\r\n?/g,'\n')) return;   // 바꿀 것이 없으면 브라우저 그대로 (\r\n 은 브라우저도 줄 하나로 넣음)
    e.preventDefault(); if(!t) return; let ok=false; try{ ok=document.execCommand('insertText', false, t); }catch(_){}
    if(ok) return;
    if(el.isContentEditable){ const s=getSelection(); if(!s.rangeCount) return; const r=s.getRangeAt(0); r.deleteContents(); const n=document.createTextNode(t); r.insertNode(n); r.setStartAfter(n); r.collapse(true); s.removeAllRanges(); s.addRange(r); }
    else { try{ el.setRangeText(t, el.selectionStart, el.selectionEnd, 'end'); }catch(_){ el.value=t; } }   // number · email 은 커서 자리를 못 읽음 → 칸 전체
    el.dispatchEvent(new Event('input', {bubbles:true})); });
})();
// ===== 말풍선 (2026-12-03 · 헌법 열다섯): title="글" 이 있는 모든 요소에 저절로 — 화면에서 따로 할 일 없음 · 모양은 css/menu.css 「말풍선」 =====
//  마우스를 올리면(키보드 초점도) 0.3초 뒤 공통 말풍선 · 올린 동안만 title 을 data-sy-title 로 잠시 옮겨 브라우저 기본 말풍선이 겹치지 않게 · 떠나면 되돌림
//  올린 동안 화면이 title 을 바꾸면(상태에 따라 바뀌는 단추) 그 글로 바뀜 · 비우면 사라짐 · aria-label 은 건드리지 않음 · 이벤트는 document 에 하나씩
//  터치(휴대폰)는 띄우지 않음 · 빼려면 data-notip (브라우저 기본 그대로) · 아예 안 뜨게는 data-tipoff (브라우저 기본도 막음) · css/menu.css 를 안 읽는 화면(고객 견적 요청)은 저절로 꺼짐
(function(){ if(typeof document==='undefined') return;
  let tip=null, cur=null, timer=0, poll=0, mo=null, off=false, viaKey=false, pinned=false;
  const make = () => { if(tip || off) return tip; if(!document.body) return null;
    tip=document.createElement('div'); tip.className='sy-tip'; tip.hidden=true; tip.setAttribute('role','tooltip'); tip.setAttribute('data-html2canvas-ignore','');
    document.body.appendChild(tip); if(getComputedStyle(tip).position!=='fixed'){ tip.remove(); tip=null; off=true; } return tip; };
  const textOf = el => el.getAttribute('data-sy-title') || '';
  const restore = el => { if(!el) return; if(el.hasAttribute('data-sy-title')){ if(!el.hasAttribute('title')) el.setAttribute('title', el.getAttribute('data-sy-title')); el.removeAttribute('data-sy-title'); }
    if(el.hasAttribute('data-sy-al')){ el.removeAttribute(el.getAttribute('data-sy-al')); el.removeAttribute('data-sy-al'); } };
  const keepName = (el, t) => {   // title 을 빼 둔 동안에도 화면 읽기 프로그램이 같은 이름 · 설명을 읽게 (글자 없는 단추 = 이름 · 글자 있는 단추 = 설명)
    if(el.hasAttribute('aria-label') || el.hasAttribute('aria-labelledby')) return; const a=el.textContent.trim() ? 'aria-description' : 'aria-label';
    if(el.hasAttribute(a)) return; el.setAttribute(a, t); el.setAttribute('data-sy-al', a); };
  const place = () => { if(!tip || !cur) return; const r=cur.getBoundingClientRect(), W=innerWidth, H=innerHeight, M=8, G=8;
    tip.style.left='0px'; tip.style.top='0px'; tip.style.width=''; const w=Math.ceil(tip.getBoundingClientRect().width), h=tip.offsetHeight, cx=r.left+r.width/2;
    tip.style.width=w+'px';   // 오른쪽으로 옮겨도 폭이 줄어 줄이 꺾이지 않게
    let x=Math.round(Math.min(Math.max(cx-w/2, M), Math.max(M, W-w-M))), below=r.top-h-G < M, y=below ? r.bottom+G : r.top-h-G;
    if(below && y+h > H-M) y=Math.max(M, H-h-M);
    tip.classList.toggle('below', below); tip.style.left=x+'px'; tip.style.top=Math.round(y)+'px';
    tip.style.setProperty('--tip-x', Math.round(Math.min(Math.max(cx-x, 10), w-10))+'px'); };
  const fade = () => { clearTimeout(timer); if(tip){ tip.classList.remove('on'); tip.hidden=true; } };   // 보이는 것만 숨김 — title 은 떠날 때까지 옮겨 둔 채(누른 뒤 기본 말풍선이 다시 뜨지 않게)
  const isHelp = el => !!(el && el.classList && el.classList.contains('sy-help'));   // 기능 설명 ? (헌법 열하나) — 설명은 SY.help 로 건 함수가 그때그때 만든 글(문단 · 목록)
  const helpHtml = el => { try{ return typeof el._syHelp==='function' ? String(el._syHelp()||'') : ''; }catch(_){ return ''; } };
  const mark = on => { if(isHelp(cur)){ cur.classList.toggle('on', on); cur.setAttribute('aria-expanded', String(on)); } };
  const hide = () => { fade(); clearInterval(poll); if(mo){ mo.disconnect(); mo=null; } mark(false); pinned=false; restore(cur); cur=null; };
  const show = () => { if(!cur || !cur.isConnected || !make()) return hide();
    if(isHelp(cur)){ const h=helpHtml(cur); if(!h.trim()) return; tip.innerHTML=h; tip.classList.add('rich'); }
    else { const t=textOf(cur); if(!t.trim()) return; tip.textContent=t; tip.classList.remove('rich'); }
    tip.hidden=false; place(); tip.classList.add('on'); };
  const watch = () => { clearInterval(poll); poll=setInterval(()=>{ if(!cur || !cur.isConnected || !cur.getClientRects().length || (!pinned && !(cur.matches(':hover') || (viaKey && cur===document.activeElement)))) hide(); else if(tip && !tip.hidden) place(); }, 400); };   // 다시 그려져 없어진 요소 · 닫힌 창 · 놓친 떠남
  const start = (el, key) => { if(el===cur){ if(key) viaKey=true; return; } hide(); if(off) return;
    if(isHelp(el)){ cur=el; viaKey=key; if(el.hasAttribute('title')) el.removeAttribute('title'); watch(); timer=setTimeout(show, 300); return; }
    const t=el.getAttribute('title') || el.getAttribute('data-sy-title'); if(!t || !t.trim()) return;   // 옮겨 둔 채 복사돼 다시 그려진 요소도
    cur=el; viaKey=key; el.setAttribute('data-sy-title', t); el.removeAttribute('title'); keepName(el, t);
    mo=new MutationObserver(()=>{ if(!cur || !cur.hasAttribute('title')) return; const n=cur.getAttribute('title'); cur.removeAttribute('title');
      if(!n.trim()){ cur.removeAttribute('data-sy-title'); const e=cur; hide(); e.setAttribute('title', n); return; }
      cur.setAttribute('data-sy-title', n); if(cur.hasAttribute('data-sy-al')) cur.setAttribute(cur.getAttribute('data-sy-al'), n); if(!tip || tip.hidden) return; tip.textContent=n; place(); });
    mo.observe(el, {attributes:true, attributeFilter:['title']});
    watch(); timer=setTimeout(show, 300); };
  //  2026-12-04 운영팀 「마우스가 금지이면 아예 툴팁도 안되게」: 마우스 모양이 금지(cursor:not-allowed — 막힌 칸 · 꺼진 단추 · 단체 화면의 남이 담당인 예약)인 곳에서는 띄우지 않음
  const banned = n => { try{ return !!(n && n.nodeType===1 && (n.closest('[data-tipoff]') || getComputedStyle(n).cursor==='not-allowed')); }catch(_){ return false; } };   // data-tipoff = 그 안은 말풍선이 아예 안 뜸(공통 · 브라우저 기본 모두 · 2026-12-31 홍보 기자 리스트 표)
  //  2026-12-24 운영팀 「전체를 나타내는 툴팁은 없애 줘 · 툴팁은 특정한 버튼들에만」: 창 · 상자 · 줄 · 카드 같은 넓은 자리에 걸린 title 은 띄우지 않음(브라우저 기본 말풍선도 — 아래 mute)
  //   내장 화면(iframe 등)의 title 은 화면 읽기 이름이라 말풍선이 아님 · 단추 · 링크 · 입력 칸은 크기와 상관없이 그대로
  const FRAME = /^(IFRAME|FRAME|OBJECT|EMBED)$/, CTRL = 'button,a[href],input,select,textarea,summary,[role="button"],.ic-btn,.btn';
  const wide = el => { if(FRAME.test(el.tagName)) return true; if(el.matches(CTRL)) return false;
    const r=el.getBoundingClientRect(); return r.height>120 || r.width*r.height>40000; };
  const find = n => { if(!n || !n.closest) return null; const h=n.closest('.sy-help'); if(h) return h;
    const el=n.closest('[title],[data-sy-title]'); return el && el!==document.documentElement && el!==document.body && !el.closest('[data-notip]') && !banned(n) && !banned(el) && !wide(el) ? el : null; };
  //  금지 자리에서는 브라우저 기본 말풍선도 안 뜨게: 올린 동안만 title 을 data-sy-mute 로 옮겨 두고, 떠나면 되돌림
  let muted=null; const unmute = () => { const m=muted; muted=null; if(m && m.hasAttribute('data-sy-mute')){ if(!m.hasAttribute('title')) m.setAttribute('title', m.getAttribute('data-sy-mute')); m.removeAttribute('data-sy-mute'); } };
  const mute = n => { const el=n && n.closest ? n.closest('[title]') : null; if(el===muted) return; if(el && FRAME.test(el.tagName)){ unmute(); return; } unmute(); if(!el || el===document.documentElement || el===document.body || el.closest('[data-notip]') || el.closest('.sy-help')) return;
    el.setAttribute('data-sy-mute', el.getAttribute('title')); el.removeAttribute('title'); muted=el; };
  document.addEventListener('pointerover', e=>{ if(e.pointerType==='touch' || pinned) return; if(muted && !muted.contains(e.target)) unmute();
    if(banned(e.target)){ if(cur && !viaKey) hide(); mute(e.target); return; }
    { const w=e.target.closest ? e.target.closest('[title]') : null; if(w && w!==document.body && w!==document.documentElement && !w.closest('[data-notip]') && !w.closest('.sy-help') && wide(w)){ if(cur && !viaKey) hide(); mute(e.target); return; } }
    const el=find(e.target); if(el) start(el, false); else if(cur && !viaKey && (!cur.contains(e.target) || banned(e.target))) hide(); }, true);
  addEventListener('blur', unmute);
  document.addEventListener('pointerout', e=>{ if(cur && !viaKey && !pinned && (!e.relatedTarget || !cur.contains(e.relatedTarget))) hide(); }, true);
  document.addEventListener('focusin', e=>{ if(pinned) return; const el=find(e.target); if(el && el===e.target && el.matches(':focus-visible')) start(el, true); else if(cur && viaKey) hide(); });
  document.addEventListener('focusout', e=>{ if(cur && viaKey && !pinned && e.target===cur) hide(); });
  document.addEventListener('pointerdown', e=>{ if(!cur) return; if(pinned && !cur.contains(e.target)) hide(); else fade(); }, true);
  document.addEventListener('click', e=>{ const b=e.target && e.target.closest ? e.target.closest('.sy-help') : null; if(!b) return;   // ? 를 누르면 말풍선이 붙어 있음(휴대폰은 이것뿐) · 다시 누르면 닫힘
    e.preventDefault(); if(pinned && cur===b){ hide(); return; } hide(); if(off) return; cur=b; pinned=true; mark(true); watch(); show(); });
  document.addEventListener('keydown', e=>{ if(!cur || !tip || tip.hidden) return; if(e.key==='Escape'){ if(pinned){ e.preventDefault(); e.stopPropagation(); hide(); } else fade(); } else if(viaKey && !pinned && e.key!=='Tab' && e.key!=='Enter' && e.key!==' ') fade(); }, true);
  addEventListener('scroll', ()=>{ if(!cur) return; if(pinned) place(); else fade(); }, true); addEventListener('blur', ()=>{ if(cur) hide(); });
})();
// ===== 알림 단추 (2026-12-04 · 헌법 스물둘): HTML 에 적어 둔 <button class="sy-bell"> 을 종 아이콘 「알림」으로 그림 — JS 로 만드는 것은 SY.bellBtn · 상태(꺼짐 · 말풍선)는 SY.bell(단추, {off, title}) =====
(function(){ const run = () => document.querySelectorAll('button.sy-bell').forEach(b=>{ if(!b.querySelector('svg')) SY.bell(b); });
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', run); else run(); })();
// ===== 화면 맞춤 (2026-12-05 · 헌법 스물다섯 「화면 전체가 스크롤되지 않게 · 표는 열 제목 아래만 스크롤」 · 모양 css/menu.css 「화면 맞춤」 · 본보기 무료입장 명부) =====
//  만드는 법: 창 높이에 맞출 상자에 class="sy-fit" (그 아래부터 화면 맨 아래까지가 그 상자의 높이) · 그 안에서 위아래로 쌓는 상자 sy-fit-col · 스크롤될 상자(표를 감싼 것) sy-fit-scroll · 짧은 옆 열 sy-fit-own
//   화면 JS 는 할 일 없음 — 여기서 상자가 시작하는 높이(--sy-fit-top)와 그 아래에 남길 높이(--sy-fit-bot · 바깥 상자들의 아래 여백 + 아래에 놓인 것)를 재어 넣고, 머리줄 · 위쪽 줄 높이나 창 크기가 바뀌면 다시 잼
//   넓은 화면에서만 켬(class on) — 기본 폭 901 부터 · 다르게는 data-fit-min="1181" · 휴대폰은 페이지 스크롤 그대로 · 위쪽 줄을 다시 그려 높이가 바뀌면 SY.fit() 을 한 번 불러도 됨
let syFitGo=null; function syFitRun(){ if(syFitGo) syFitGo(); }
(function(){ let ro=null, raf=0; const seen=new WeakSet();
  const below = el => { let bot=0; const base=el.getBoundingClientRect().bottom;
    for(let p=el; p && p!==document.documentElement; p=p.parentElement){ const cs=getComputedStyle(p); bot+=parseFloat(cs.marginBottom)||0; if(p!==el) bot+=(parseFloat(cs.paddingBottom)||0)+(parseFloat(cs.borderBottomWidth)||0);
      if(p!==document.body) for(let s=p.nextElementSibling; s; s=s.nextElementSibling){ if(!s.offsetParent || /SCRIPT|STYLE/.test(s.tagName)) continue; const ss=getComputedStyle(s); if(/fixed|absolute/.test(ss.position)) continue; const r=s.getBoundingClientRect(); if(!r.height || r.top < base-1) continue;
        bot+=r.height+(parseFloat(ss.marginTop)||0)+(parseFloat(ss.marginBottom)||0)+(parseFloat(getComputedStyle(p.parentElement).rowGap)||0); } }
    return bot; };
  const one = el => { const on = innerWidth >= (+el.dataset.fitMin||901) && !!el.offsetParent; el.classList.toggle('on', on); if(!on) return;
    const top=Math.ceil(el.getBoundingClientRect().top + scrollY)+'px', bot=Math.ceil(below(el))+'px';
    if(el.style.getPropertyValue('--sy-fit-top')!==top) el.style.setProperty('--sy-fit-top', top); if(el.style.getPropertyValue('--sy-fit-bot')!==bot) el.style.setProperty('--sy-fit-bot', bot); };
  const watch = el => { if(seen.has(el) || !ro) return; seen.add(el); ro.observe(el); for(let p=el; p && p!==document.body; p=p.parentElement) for(let s=p.previousElementSibling; s; s=s.previousElementSibling) ro.observe(s); };
  const run = () => { raf=0; document.querySelectorAll('.sy-fit').forEach(el=>{ watch(el); one(el); }); };
  const go = syFitGo = () => { if(!raf) raf=requestAnimationFrame(run); };
  try{ ro=new ResizeObserver(go); }catch(_){}
  const start = () => { run(); addEventListener('resize', go); addEventListener('load', go); try{ document.fonts.ready.then(go); }catch(_){} };
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', start); else start(); })();
