// ▣ js/common/17-scroll-keep.js — 다시 그려도 스크롤 자리 그대로 (모든 화면 · 할 일 없음 · 2026-12-22 운영팀 「다시 그려도 스크롤이 맨 위로 올라가지 않게 · 개인업무 말고 나의 할일 · 다른 곳도」 · 헌법 서른하나)
//  까닭: 화면들은 다른 사람이 저장하면(SY.live) · 30초마다 · 체크할 때 목록을 innerHTML 로 통째로 다시 그림 → 그 안에서 스크롤하던 상자(칸 · 카드 목록 · 표)가 새 상자로 바뀌어 맨 위로 감
//  하는 일: 사람이 스크롤한 상자를 기억해 두고(scroll 이벤트) · 어떤 요소의 innerHTML 을 바꾸기 바로 전에 그 안의 스크롤 자리를 재어 · 바꾼 뒤 같은 자리의 새 상자에 되돌림
//   같은 자리 = 바꾼 요소에서 그 상자까지의 길(층마다 태그 · id · data-… · class · 같은 것 가운데 몇째) — 순서가 바뀌어도 id · data-… 가 있으면 따라감
//   새 내용에 그 상자가 없으면(잠깐 「불러오는 중」 등) 5초 안에 같은 요소를 다시 그릴 때 되돌림
//   일부러 맨 위로 보내는 곳(탭 · 구분을 바꿈)은 그리기 전에 그 상자의 scrollTop=0 을 하면 그대로 0 (그리기 바로 전 값을 재므로) · 아예 빼려면 그 요소(나 감싼 상자)에 data-noscrollkeep
(function syScrollKeep(){ if(window.__syScrollKeep) return; window.__syScrollKeep=1;
  const D=Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML'); if(!D || !D.set) return;
  const seen=new Set();   // 사람이(또는 화면이) 스크롤한 상자
  document.addEventListener('scroll', e=>{ const t=e.target; if(t && t.nodeType===1 && t!==document.documentElement && t!==document.body) seen.add(t); }, {capture:true, passive:true});
  const step = el => { const p=el.parentElement, tag=el.tagName, id=el.id||'', da=[...el.attributes].filter(a=>/^data-/.test(a.name) && !/^data-sy-|^data-notip/.test(a.name)).map(a=>a.name+'='+a.value).join('&'),
      cls=[...el.classList].filter(c=>!/^(on|open|off|active|sel|selected|dirty|late|today|hidden|show|sy-drag\w*|sy-sort\w*)$/.test(c)).sort().join('.');
    const same = c => c.tagName===tag && (c.id||'')===id && (id || [...c.attributes].filter(a=>/^data-/.test(a.name) && !/^data-sy-|^data-notip/.test(a.name)).map(a=>a.name+'='+a.value).join('&')===da)
      && [...c.classList].filter(x=>!/^(on|open|off|active|sel|selected|dirty|late|today|hidden|show|sy-drag\w*|sy-sort\w*)$/.test(x)).sort().join('.')===cls;
    const n = p ? [...p.children].filter(same).indexOf(el) : 0; return {same, n, k:[tag, id, da, cls, n].join('|')}; };
  const pathOf = (root, el) => { const P=[]; for(let x=el; x && x!==root; x=x.parentElement) P.unshift(step(x)); return P; };
  const find = (root, P) => { let x=root; for(const s of P){ const c=[...x.children].filter(s.same)[s.n]; if(!c) return null; x=c; } return x; };
  const pend=new WeakMap();   // 되돌리지 못한 자리 (요소 → {L, at})
  const save = root => { const L=[]; seen.forEach(el=>{ if(!el.isConnected){ seen.delete(el); return; } if(el!==root && root.contains(el) && (el.scrollTop || el.scrollLeft) && !el.closest('[data-noscrollkeep]')){ const P=pathOf(root, el); L.push({P, k:P.map(s=>s.k).join('/'), t:el.scrollTop, l:el.scrollLeft}); } }); return L; };
  const put = (root, L) => L.filter(s=>{ const el=find(root, s.P); if(!el) return true; if(el.scrollTop!==s.t) el.scrollTop=s.t; if(el.scrollLeft!==s.l) el.scrollLeft=s.l; seen.add(el); return false; });
  Object.defineProperty(Element.prototype, 'innerHTML', {configurable:true, enumerable:D.enumerable, get(){ return D.get.call(this); },
    set(v){ if(!this.isConnected || !seen.size || this.closest('[data-noscrollkeep]')){ D.set.call(this, v); return; }
      let L=save(this), at=Date.now(); const old=pend.get(this); if(old && at-old.at<5000){ L=[...L, ...old.L.filter(o=>!L.some(s=>s.k===o.k))]; at=old.at; } pend.delete(this);
      D.set.call(this, v); if(!L.length) return;
      const left=put(this, L); if(left.length) pend.set(this, {L:left, at}); } });
})();
