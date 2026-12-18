// ▣ js/group/20-apply-mgr.js — 단체 화면 머리줄 「신청서 관리」: 고객 단체예약 신청(apply.html) 「원하는 품목」에 보일 품목 · 고객 가격 (설정 창 모듈 SY.settings · 목록은 js/common/16-apply-items.js SY_APPLY · 2026-12-18)
// ===== 신청서 관리 (2026-12-18 운영팀 「원하는 품목에 들어가는 상품들이 무엇인지 · 가격을 다 관리 · 품목관리에 있는 모든 것을 다 고객에게 보여줄 필요는 없다」) =====
//  줄마다 「보이기」 체크 · 품목 관리 가격 · 고객 가격(비우면 품목 관리 가격) — 평일 · 주말 가격이 다른 줄은 평일 · 주말 칸 따로 · 학생 가격이 있는 줄은 학생 칸도
//  저장 = 품목 자료의 apply 칸 (SY.quote.post op 'apply' · 서버 gaApplyCfg) — 품목 관리 자료와 같은 곳이라 신청 화면이 로그인 없이 읽음
(function(){
  const btn = document.getElementById('gaMgrBtn'); if(!btn) return;
  const ns = SY_APPLY.ns, won = n => n==null ? '' : Number(n).toLocaleString('ko-KR');
  let D = null, cfg = {hide:{}, p:{}}, base = '', api = null;
  const GRPS = [['view','관람'],['meal','관람 + 식사'],['mbm','몽몽마방 메뉴'],['prog','프로그램'],['coupon','음료쿠폰'],['goods','굿즈'],['sp','특별 할인']];   // 특별 할인 = 신청서 「할인 대상」에 보일 것만 고름 (이름 · 할인율은 「특별 할인 설정」 · 열쇠 sp:열쇠 · 2026-12-18)
  //  평일 · 주말 두 목록을 열쇠로 묶음 → [{key, name, wd:{price, sprice}, we:{…}}]
  function rows(){
    const items = SY_APPLY.build(D), A = SY_APPLY.lines(D, items, {we:false, raw:true}), B = SY_APPLY.lines(D, items, {we:true, raw:true}), out = {};
    const add = (g, r, day) => { const k=r.key; (out[g] ||= new Map()); const m=out[g]; if(!m.has(k)) m.set(k, {key:k, name:r.name}); m.get(k)[day] = {price:r.price, sprice:r.sprice}; };
    [[A,'wd'],[B,'we']].forEach(([L, day])=>{ ['view','meal','prog','coupon','goods'].forEach(g=>L[g].forEach(r=>{ if(r.type==='mb'){ add('meal', {key:'mb', name:r.name}, day); r.menus.forEach(m=>add('mbm', m, day)); } else add(g, r, day); })); });
    out.sp = new Map([...(typeof SPECIAL!=='undefined' ? SPECIAL : []).filter(s=>!s.off && s.rate>0 && !['dStaff','dGuide'].includes(s.k)).map(s=>['sp:'+s.k, {key:'sp:'+s.k, name:`${s.name} ${Math.round(s.rate*100)}%`}]), ['sp:promo', {key:'sp:promo', name:'제휴 기업 (기업 프로모션 할인 · 진행 중인 업체)'}]]);   // 직원 · 가이드는 고객 신청서에 없음 (2026-12-18)
    return Object.fromEntries(GRPS.map(([g])=>[g, [...((out[g]||new Map()).values())]]));
  }
  const pin = (k, f, v, ph) => `<input type="text" inputmode="numeric" class="gam-p" data-k="${esc(k)}" data-f="${f}" value="${v==null ? '' : esc(won(v))}" placeholder="${esc(won(ph))}" aria-label="고객 가격">`;
  function rowHTML(r){ const o=cfg.p[r.key]||{}, wd=r.wd||{}, we=r.we||{}, same = (wd.price===we.price && wd.sprice===we.sprice) || !r.wd || !r.we, stu = (wd.sprice!=null || we.sprice!=null);
    const dayCells = (lab, d, fa, fs) => `<div class="gam-day">${lab ? `<span class="gam-dl">${lab}</span>` : ''}<span class="gam-cat">${d.price!=null ? won(d.price)+'원' : '가격 없음'}${stu && d.sprice!=null ? ` · 학생 ${won(d.sprice)}원` : ''}</span>`
      + `<span class="gam-in">${pin(r.key, fa, o[fa], d.price)}${stu ? `<i>학생</i>${pin(r.key, fs, o[fs], d.sprice)}` : ''}</span></div>`;
    const on = !cfg.hide[r.key];
    return `<tr class="${on ? '' : 'off'}"><td class="gam-ck"><input type="checkbox" data-show="${esc(r.key)}"${on ? ' checked' : ''} aria-label="${esc(r.name)} 신청서에 보이기"></td><td class="gam-n">${esc(r.name)}</td>`
      + `<td>${r.key==='mb' || /^sp:/.test(r.key) ? '' : same ? dayCells('', r.wd||r.we, 'a', 's') : dayCells('평일', wd, 'a', 's') + dayCells('주말 · 공휴일', we, 'wa', 'ws')}</td></tr>`; }
  const tbl = list => !list.length ? '<p class="hint">품목이 없습니다.</p>'
    : `<table class="gam-tbl"><thead><tr><th>보이기</th><th>품목</th><th>품목 관리 가격 · 고객 가격</th></tr></thead><tbody>${list.map(rowHTML).join('')}</tbody></table>`;
  const snap = () => JSON.stringify(cfg);
  const dirty = () => api && api.win.querySelector('[data-gamsave]').classList.toggle('dirty', snap()!==base);
  function paint(){ const R=rows(), act=api ? api.win.dataset.setOn : '';
    api = SY.settings({id:'gaMgrWin', title:'단체예약 신청서 관리', top:`${SY.openIcon('', {label:'신청서 열기', href:'apply.html'})}<button type="button" class="btn primary" data-gamsave>저장</button>`,
      sections: GRPS.map(([g,l])=>({key:g, label:l, html:tbl(R[g])})), active: act||'view'}); dirty(); }
  async function open(){
    try{ const j = await SY.quote.get(); D = (j && j.data) || {}; }catch(_){ toast('품목 자료를 불러오지 못했습니다'); return; }
    if(!D.base){ toast('품목 자료를 불러오지 못했습니다'); return; }
    const c = SY_APPLY.cfgOf(D); cfg = JSON.parse(JSON.stringify(c)); base = snap(); api = null; paint(); api.open(); }
  btn.addEventListener('click', open);
  document.addEventListener('change', e=>{ const w=e.target.closest && e.target.closest('#gaMgrWin'); if(!w) return; const k=e.target.dataset.show;
    if(k!=null){ if(e.target.checked) delete cfg.hide[k]; else cfg.hide[k]=1; e.target.closest('tr').classList.toggle('off', !e.target.checked); dirty(); } });
  document.addEventListener('input', e=>{ const t=e.target; if(!t.classList || !t.classList.contains('gam-p') || !t.closest('#gaMgrWin')) return;
    const n=String(t.value).replace(/\D/g,'').slice(0,9); t.value = n ? won(+n) : ''; const k=t.dataset.k, f=t.dataset.f, o=(cfg.p[k] ||= {});
    if(n) o[f]=+n; else delete o[f]; if(!Object.keys(o).length) delete cfg.p[k];
    //  평일 · 주말이 같은 줄(칸 하나)은 주말 가격도 같게
    if(!t.closest('td').querySelector('[data-f="wa"]') && (f==='a' || f==='s')){ const g=f==='a' ? 'wa' : 'ws'; const p=(cfg.p[k] ||= {}); if(n) p[g]=+n; else delete p[g]; if(!Object.keys(p).length) delete cfg.p[k]; }
    dirty(); });
  document.addEventListener('click', async e=>{ const b=e.target.closest && e.target.closest('#gaMgrWin [data-gamsave]'); if(!b) return;
    if(snap()===base){ api.close(); return; }
    b.disabled=true;
    try{ const r = await SY.quote.post({ops:[{op:'apply', apply:cfg}]}); if(!r || r.ok===false) throw new Error((r && r.error) || '');
      if(r.data) D = r.data; base = snap(); dirty(); toast('신청서 품목을 저장했습니다'); }
    catch(x){ toast(x && x.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다'); }
    finally{ b.disabled=false; } });
})();
