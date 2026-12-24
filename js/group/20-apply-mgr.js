// ▣ js/group/20-apply-mgr.js — 단체 「예약 신청서 관리」 창(문서 허브 톱니로 엶 · 머리줄 단추는 2026-12-23 없앰)(2026-12-19 「신청서 관리」에서 이름 바꿈): 고객 단체예약 신청(apply.html) 「원하는 품목」에 보일 품목 (설정 창 모듈 SY.settings · 목록은 js/common/16-apply-items.js SY_APPLY · 2026-12-18)
// ===== 신청서 관리 (2026-12-18 운영팀 「원하는 품목에 들어가는 상품들이 무엇인지 · 가격을 다 관리 · 품목관리에 있는 모든 것을 다 고객에게 보여줄 필요는 없다」) =====
//  관람 · 관람 + 식사 · 관람 + 프로그램(2026-12-21) · 몽몽마방 메뉴 · 프로그램은 줄을 끌어 순서를 바꿈(apply.order · 고객 신청서도 그 순서) · 줄마다 「보이기」 체크 · 고객에게 보일 이름(비우면 원래 이름 · apply.nm) · 품목 관리 가격(글자로만 · 고칠 수 없음 · 2026-12-18) — 평일 · 주말 가격이 다른 줄은 평일 · 주말 따로 · 학생 가격이 있는 줄은 학생도
//  저장 = 품목 자료의 apply 칸 (SY.quote.post op 'apply' · 서버 gaApplyCfg) — 품목 관리 자료와 같은 곳이라 신청 화면이 로그인 없이 읽음
(function(){
  if(typeof SY_APPLY==='undefined' || typeof SY.settings!=='function') return;   // 머리줄 단추는 없앰(2026-12-23 운영팀) — 문서 허브 창 톱니(신청서)로만 엶 (gaMgrOpen)
  const ns = SY_APPLY.ns, won = n => n==null ? '' : Number(n).toLocaleString('ko-KR');
  let D = null, cfg = {hide:{}, p:{}, order:{}, nm:{}, tm:{}, fld:{}}, base = '', api = null, AT = '';   // AT = 연 때의 저장 일시 (그사이 다른 사람이 저장했으면 알림 · 2026-12-23)
  const SORT = new Set(['view','meal','vprog','mbm','prog']);   // 끌어서 순서 바꾸는 묶음 (2026-12-18 · 굿즈 · 음료쿠폰은 늘 가나다순 · 특별 할인은 그대로)
  const GRPS = [['view','관람'],['meal','관람 + 식사'],['vprog','관람 + 프로그램'],['mbm','몽몽마방 메뉴'],['prog','프로그램'],['coupon','음료쿠폰'],['goods','굿즈'],['etc','기타'],['sp','특별 할인']];   // 기타 = 어느 묶음에도 들지 않는 품목(처음엔 체크 안 됨 · SY_APPLY lines etc · 2026-12-24)   // 특별 할인 = 신청서 「할인 대상」에 보일 것만 고름 (이름 · 할인율은 「특별 할인 설정」 · 열쇠 sp:열쇠 · 2026-12-18)
  //  평일 · 주말 두 목록을 열쇠로 묶음 → [{key, name, wd:{price, sprice}, we:{…}}]
  function rows(){
    const items = SY_APPLY.build(D), A = SY_APPLY.lines(D, items, {we:false, raw:true, order:cfg.order}), B = SY_APPLY.lines(D, items, {we:true, raw:true, order:cfg.order}), out = {};
    const add = (g, r, day) => { const k=r.key; (out[g] ||= new Map()); const m=out[g]; if(!m.has(k)) m.set(k, {key:k, name:r.name}); m.get(k)[day] = {price:r.price, sprice:r.sprice}; if(r.time) m.get(k).time = true; };
    [[A,'wd'],[B,'we']].forEach(([L, day])=>{ ['view','meal','vprog','prog','coupon','goods','etc'].forEach(g=>(L[g]||[]).forEach(r=>{ if(r.type==='mb'){ add('meal', {key:'mb', name:r.name, time:true}, day); r.menus.forEach(m=>add('mbm', m, day)); } else add(g, r, day); })); });
    out.sp = new Map([...(typeof SPECIAL!=='undefined' ? SPECIAL : []).filter(s=>s && s.k && !s.off).map(s=>['sp:'+s.k, {key:'sp:'+s.k, name: !(s.rate>0) ? String(s.name||s.k) : `${s.name} ${Math.round(s.rate*100)}%`}]), ['sp:promo', {key:'sp:promo', name:'제휴 기업 (기업 프로모션 할인 · 진행 중인 업체)'}]]);   // 예약 내역 특별 할인 목록 전체(끈 것만 빼고) · 직원 · 가이드는 처음엔 체크 안 됨 — SY_APPLY.hidden (2026-12-18 운영팀 「예약 내역 특별 할인과 연동 · 다 넣고 체크로」)
    return Object.fromEntries(GRPS.map(([g])=>[g, [...((out[g]||new Map()).values())]]));
  }
  //  가격은 품목 관리 가격을 글자로만 (2026-12-18 운영팀 「가격은 못 바꾸게 · 보이기 체크박스만」)
  const defOf = r => SY_APPLY.defName({type:/^vw\|/.test(r.key) ? 'vw' : '', name:r.name});   // 기본 고객 이름 (관람 = 「관람」)
  //  고를 수 있는 시각 (2026-12-21 운영팀 「시간을 입력하는 프로그램은 시간을 각각 설정」) — 시각을 받는 줄만 [시작] ~ [끝] · 비우면 그쪽 끝 없음 · 처음 값은 SY_APPLY.TM_DEF
  const tmCell = r => { if(!r.time) return '<td class="gam-tm"></td>'; const t=SY_APPLY.tmOf(cfg, r.key), bad=t.a && t.b && t.a>t.b;
    return `<td class="gam-tm"><span class="gam-tmr${bad?' bad':''}" data-tm="${esc(r.key)}">${SY.timeSel(t.a, {none:'없음', label:r.name+' 고를 수 있는 시각 시작', attrs:'data-tme="a"'})}<i>~</i>${SY.timeSel(t.b, {none:'없음', label:r.name+' 고를 수 있는 시각 끝', attrs:'data-tme="b"'})}</span></td>`; };
  function rowHTML(r, g, tmc){ const wd=r.wd||{}, we=r.we||{}, same = (wd.price===we.price && wd.sprice===we.sprice) || !r.wd || !r.we, stu = (wd.sprice!=null || we.sprice!=null);
    const dayCells = (lab, d) => `<div class="gam-day">${lab ? `<span class="gam-dl">${lab}</span>` : ''}<span class="gam-cat">${d.price!=null ? won(d.price)+'원' : '가격 없음'}${stu && d.sprice!=null ? ` · 학생 ${won(d.sprice)}원` : ''}</span></div>`;
    const on = !SY_APPLY.hidden(cfg, r.key);
    return `<tr class="${on ? '' : 'off'}" data-k="${esc(r.key)}">${SORT.has(g) ? `<td class="gam-gr">${SY.dragHandle()}</td>` : ''}<td class="gam-ck"><input type="checkbox" data-show="${esc(r.key)}"${on ? ' checked' : ''} aria-label="${esc(r.name)} 신청서에 보이기"></td><td class="gam-n">${esc(r.name)}</td>`
      + (g==='sp' ? '' : `<td class="gam-nm"><input type="text" class="gam-nmi" data-nm="${esc(r.key)}" data-orig="${esc(defOf(r))}" value="${esc(cfg.nm[r.key] || (defOf(r)!==r.name ? defOf(r) : ''))}" placeholder="${esc(defOf(r))}" maxlength="60" aria-label="${esc(r.name)} 고객에게 보일 이름"></td>`)
      + (tmc ? tmCell(r) : '') + `<td>${r.key==='mb' || /^sp:/.test(r.key) ? '' : same ? dayCells('', r.wd||r.we) : dayCells('평일', wd) + dayCells('주말 · 공휴일', we)}</td></tr>`; }
  const tbl = (list, g) => { const tmc = list.some(r=>r.time); return !list.length ? '<p class="hint">품목이 없습니다.</p>'
    : `<table class="gam-tbl"><thead><tr>${SORT.has(g) ? '<th class="gam-gr"></th>' : ''}<th>보이기</th><th>품목</th>${g==='sp' ? '' : '<th>고객에게 보일 이름</th>'}${tmc ? '<th>고를 수 있는 시각</th>' : ''}<th>가격</th></tr></thead><tbody${SORT.has(g) ? ` data-ord="${g}"` : ''}>${list.map(r=>rowHTML(r, g, tmc)).join('')}</tbody></table>`; };
  // ---------- 드롭다운 선택지 (2026-12-24 운영팀 「받을 항목에 드롭다운에 들어가는 것들도 다 수정 · 결제 방법 드롭다운에 해당되는 결제 링크 이런 것들도」) ----------
  //  결제 방법 · 차량: 줄 = 선택지 하나 — 끌어서 순서 · 보이기 · 선택지 이름 · 단체 예약에 들어갈 값(직원이 더한 줄만 고름) · 딸린 칸 이름 · 안내 글 · 링크 · 빼기(더한 줄만)
  //   W = 창에서 고치는 목록(SY_FORMF.opts 모양) → cfg.opt[kind] = SY_FORMF.optPack (처음 값과 같으면 빼서 저장하지 않음) · 저장 = 품목 자료 apply.opt (서버 gaApplyCfg optClean)
  const OK = ['pay','veh'], OSEC = {pay:'opay', veh:'oveh'};
  let W = {pay:[], veh:[]};
  const optSync = kind => { const p=SY_FORMF.optPack(kind, W[kind]); cfg.opt ||= {}; if(p) cfg.opt[kind]=p; else delete cfg.opt[kind]; };
  const optRow = (kind, o) => { const D=SY_FORMF.ODEF[kind], dx=(D.find(d=>d.k===o.k)||{}).x||'', bad=o.u && !SY_FORMF.okUrl(o.u);
    const base = o.c ? `<select class="sy-sel" data-obase aria-label="${esc(o.label||'더한 선택지')} 단체 예약에 들어갈 값">${D.map(d=>`<option${d.k===o.k?' selected':''}>${esc(d.k)}</option>`).join('')}</select>` : `<span class="gam-ok">${esc(o.k)}</span>`;
    return `<tr class="${o.show ? '' : 'off'}" data-oid="${esc(o.id)}"><td class="gam-gr">${SY.dragHandle()}</td>`
      + `<td class="gam-ck"><input type="checkbox" data-os${o.show ? ' checked' : ''} aria-label="${esc(o.label||o.k)} 신청서에 보이기"></td>`
      + `<td class="gam-nm"><input type="text" class="gam-nmi" data-ol value="${esc(o.c || o.label!==o.k ? o.label : '')}" placeholder="${esc(o.c ? '선택지 이름' : o.k)}" maxlength="40" aria-label="${esc(o.label||o.k)} 선택지 이름"></td>`
      + `<td class="gam-ob">${base}</td>`
      + `<td class="gam-ox">${dx ? `<input type="text" class="gam-nmi" data-ox value="${esc(o.x===dx ? '' : o.x)}" placeholder="${esc(dx)}" maxlength="60" aria-label="${esc(o.label||o.k)} 딸린 칸 이름">` : ''}</td>`
      + `<td class="gam-oq"><textarea class="gam-nmi gdf-qi" data-oq rows="1" maxlength="400" placeholder="안내 글" aria-label="${esc(o.label||o.k)} 안내 글">${esc(o.q)}</textarea></td>`
      + `<td class="gam-ou"><input type="url" class="gam-nmi${bad ? ' bad' : ''}" data-ou value="${esc(o.u)}" placeholder="https://" maxlength="300" aria-label="${esc(o.label||o.k)} 링크"></td>`
      + `<td class="gam-od">${o.c ? `<button type="button" class="btn sm" data-odel>빼기</button>` : ''}</td></tr>`; };
  const optTbl = kind => `<div class="gam-otop"><button type="button" class="btn sm" data-oadd="${kind}">＋ 선택지 더하기</button></div>`
    + `<table class="gam-tbl gam-otbl" data-okind="${kind}"><thead><tr><th class="gam-gr"></th><th>보이기</th><th>선택지 이름</th><th><span title="단체 예약 · 이미 받은 신청서에 들어가는 값 (이름을 바꿔도 그대로)">단체 예약에는</span></th><th>딸린 칸 이름</th><th>안내 글</th><th>링크</th><th></th></tr></thead>`
    + `<tbody data-oord="${kind}">${W[kind].map(o=>optRow(kind, o)).join('')}</tbody></table>`;
  //  표 → W (줄 순서 그대로)
  function optRead(kind){ const tb=api && api.win.querySelector(`tbody[data-oord="${kind}"]`); if(!tb) return; const by=new Map(W[kind].map(o=>[o.id, o]));
    W[kind] = [...tb.querySelectorAll('tr[data-oid]')].map(tr=>{ const o={...by.get(tr.dataset.oid)}, q=x=>tr.querySelector(x), D=SY_FORMF.ODEF[kind];
      if(o.c && q('[data-obase]')) o.k=q('[data-obase]').value;
      const l=q('[data-ol]').value.trim(); o.label = o.c ? l : (l || o.k);
      o.show=q('[data-os]').checked; o.q=q('[data-oq]').value; o.u=q('[data-ou]').value.trim();
      const dx=(D.find(d=>d.k===o.k)||{}).x||''; o.x = q('[data-ox]') ? (q('[data-ox]').value.trim() || dx) : dx;
      tr.classList.toggle('off', !o.show); q('[data-ou]').classList.toggle('bad', !!o.u && !SY_FORMF.okUrl(o.u)); return o; });
    optSync(kind); }
  function optRepaint(kind){ const box=api.win.querySelector(`[data-obox="${kind}"]`); if(!box) return; box.innerHTML = optTbl(kind); optBind(box); GD_FLD.fitAll(box); }
  const optBind = box => box.querySelectorAll('tbody[data-oord]').forEach(tb=>SY.sortable(tb, {item:'tr[data-oid]', onEnd:()=>{ optRead(tb.dataset.oord); dirty(); }}));
  //  저장 전 확인: 더한 선택지 이름 · 링크 주소 · 보이는 선택지가 하나는 · 같은 이름 둘
  function optBad(){ for(const kind of OK){ const nm=SY_FORMF.ONAME[kind], sec=OSEC[kind], vis=W[kind].filter(o=>o.show), seen=new Set();
      const emp=W[kind].find(o=>o.c && !String(o.label||'').trim()); if(emp) return [sec, emp.id, `${nm} 선택지에 이름이 비어 있습니다`];
      const bu=W[kind].find(o=>o.u && !SY_FORMF.okUrl(o.u)); if(bu) return [sec, bu.id, `${nm} 「${bu.label}」 링크가 주소 모양이 아닙니다 (https:// 로 시작)`];
      if(!vis.length) return [sec, '', `${nm} 선택지를 하나는 보이게 해 주세요`];
      for(const o of vis){ const k=String(o.label).replace(/\s/g,''); if(seen.has(k)) return [sec, o.id, `${nm} 선택지 「${o.label}」 이름이 둘입니다`]; seen.add(k); } }
    return null; }
  const snap = () => JSON.stringify(cfg);
  const dirty = () => api && api.win.querySelector('[data-gamsave]').classList.toggle('dirty', snap()!==base);
  function paint(){ const R=rows(), act=api ? api.win.dataset.setOn : '';
    api = SY.settings({id:'gaMgrWin', title:'예약 신청서 관리', top:`${SY.openIcon('', {label:'신청서 열기', href:'apply.html'})}<button type="button" class="btn primary" data-gamsave>저장</button>`,
      sections: [{key:'fld', label:'받을 항목', group:'신청서 칸', html:GD_FLD.html('apply', cfg.fld)}, {key:'opay', label:'결제 방법 선택지', group:'신청서 칸', html:`<div data-obox="pay">${optTbl('pay')}</div>`}, {key:'oveh', label:'차량 선택지', group:'신청서 칸', html:`<div data-obox="veh">${optTbl('veh')}</div>`}, ...GRPS.map(([g,l])=>({key:g, label:l, group:'원하는 품목', html:tbl(R[g], g)}))], active: act||'view'});   // 받을 항목 = 칸마다 보이기 · 필수 · 미정 버튼 · 칸 이름 · 안내 글 (js/group/23-doc-cfg.js GD_FLD · 2026-12-23)
    GD_FLD.fitAll(api.win); optBind(api.win);
    //  끌어서 순서 바꾸기 (공통 모듈 SY.sortable · 헌법 스물셋) — 놓으면 그 묶음의 순서를 cfg.order 에 · 「저장」 에 노란 점
    api.win.querySelectorAll('tbody[data-ord]').forEach(tb=>SY.sortable(tb, {item:'tr[data-k]', onEnd:trs=>{ cfg.order[tb.dataset.ord]=trs.map(tr=>tr.dataset.k); dirty(); }}));
    dirty(); }
  async function open(sec){
    try{ const j = await SY.quote.get(); D = (j && j.data) || {}; }catch(_){ toast('품목 자료를 불러오지 못했습니다'); return; }
    if(!D.base){ toast('품목 자료를 불러오지 못했습니다'); return; }
    const c = SY_APPLY.cfgOf(D); AT = c.at||''; cfg = JSON.parse(JSON.stringify(c)); delete cfg.at; cfg.tm ||= {}; cfg.fld = SY_FORMF.pack('apply', SY_FORMF.eff('apply', c.fld));
    cfg.opt = {}; OK.forEach(k=>{ W[k] = SY_FORMF.opts(k, (c.opt||{})[k]); optSync(k); }); base = snap(); api = null; paint(); api.open(sec || 'view'); }
  window.gaMgrOpen = open;   // 문서 허브 창 톱니(신청서) → open('fld') (js/group/23-doc-cfg.js)
  //  받을 항목 바꿈 → cfg.fld (처음 값과 다른 것만)
  ['input','change'].forEach(ev=>document.addEventListener(ev, e=>{ if(!(e.target.closest && e.target.closest('#gaMgrWin .gdf-tbl'))) return; cfg.fld = GD_FLD.read(e.target.closest('.gdf-tbl')); dirty(); }));
  //  선택지 표 바꿈 → W · cfg.opt (단체 예약 값을 바꾸면 딸린 칸이 달라져 다시 그림)
  ['input','change'].forEach(ev=>document.addEventListener(ev, e=>{ const t=e.target.closest && e.target.closest('#gaMgrWin .gam-otbl'); if(!t) return; const kind=t.dataset.okind;
    optRead(kind); if(ev==='change' && e.target.matches('[data-obase]')) optRepaint(kind); dirty(); }));
  document.addEventListener('click', e=>{ const b=e.target.closest && e.target.closest('#gaMgrWin [data-oadd], #gaMgrWin [data-odel]'); if(!b) return;
    if(b.dataset.oadd){ const kind=b.dataset.oadd; optRead(kind); W[kind].push({id:'c'+Date.now().toString(36), k:kind==='pay' ? '기타' : '버스', c:true, label:'', show:true, q:'', u:'', x:''}); optRepaint(kind); optSync(kind); dirty();
      const ins=api.win.querySelectorAll(`tbody[data-oord="${kind}"] [data-ol]`); const last=ins[ins.length-1]; if(last){ last.focus(); last.scrollIntoView({block:'nearest'}); } return; }
    const tb=b.closest('tbody[data-oord]'), kind=tb.dataset.oord, id=b.closest('tr').dataset.oid; optRead(kind); W[kind]=W[kind].filter(o=>o.id!==id); optRepaint(kind); optSync(kind); dirty(); });
  //  고를 수 있는 시각 바꿈 → 처음 값과 같으면 cfg.tm 에서 뺌 · 시작이 끝보다 늦으면 칸을 빨갛게(저장 때 막음)
  const tmRead = box => { const v=x=>SY.timeRead(box.querySelector(`[data-tme="${x}"]`)); return {a:v('a'), b:v('b')}; };
  const tmBad = () => Object.entries(cfg.tm||{}).find(([,t])=>t && t.a && t.b && t.a>t.b);
  //  시작 · 끝은 함께 켜고 끔 (2026-12-24 운영팀 「하나가 없음이 되면 자동으로 다른 것도 없음 · 하나가 활성화되면 다른 것도 활성화」) — 한 품목 줄의 시작 「시」 · 끝 「시」 가 한 묶음
  //   하나를 「없음」 → 다른 쪽도 「없음」(분은 꺼짐) · 없음이던 하나를 고르면 → 다른 쪽도 그 품목의 처음 값(TM_DEF · 없으면 시작 09:00 · 끝 18:00 · 시작보다 이르지 않게)
  const tmSet = (box, v) => { const H=box.querySelector('[data-cph]'), M=box.querySelector('[data-cpm]'); if(!v){ H.value=''; M.disabled=true; return; }
    const h=String(+v.slice(0,2)), m=String(+v.slice(3)); if(![...H.options].some(o=>o.value===h)) H.add(new Option(v.slice(0,2)+'시', h)); H.value=h;
    if(![...M.options].some(o=>o.value===m)) M.add(new Option(v.slice(3)+'분', m)); M.value=m; M.disabled=false; };
  document.addEventListener('change', e=>{ const t=e.target; if(!(t.matches && t.matches('#gaMgrWin .gam-tmr [data-cph]'))) return;
    const tb=t.closest('.gam-tmr'), me=t.closest('[data-tme]'), side=me.dataset.tme, ot=tb.querySelector(`[data-tme="${side==='a'?'b':'a'}"]`), ov=SY.timeRead(ot);
    if(t.value===''){ if(ov) tmSet(ot, ''); return; }
    if(ov) return;
    const d=SY_APPLY.TM_DEF(tb.dataset.tm), mine=SY.timeRead(me); let v = side==='a' ? (d.b || '18:00') : (d.a || '09:00');
    if(side==='a' && v<mine) v=mine; if(side==='b' && v>mine) v=mine;
    tmSet(ot, v); }, true);
  document.addEventListener('change', e=>{ const tb=e.target.closest && e.target.closest('#gaMgrWin .gam-tmr'); if(!tb) return;
    setTimeout(()=>{ const k=tb.dataset.tm, t=tmRead(tb), d=SY_APPLY.TM_DEF(k); cfg.tm ||= {}; if(t.a===d.a && t.b===d.b) delete cfg.tm[k]; else cfg.tm[k]=t;
      tb.classList.toggle('bad', !!(t.a && t.b && t.a>t.b)); dirty(); }); });
  document.addEventListener('change', e=>{ const w=e.target.closest && e.target.closest('#gaMgrWin'); if(!w) return; const k=e.target.dataset.show;
    if(k!=null){ if(e.target.checked){ if(SY_APPLY.defOff(k)) cfg.hide[k]=0; else delete cfg.hide[k]; } else cfg.hide[k]=1; e.target.closest('tr').classList.toggle('off', !e.target.checked); dirty(); } });
  //  고객에게 보일 이름 (2026-12-18 운영팀 「고객에게 보이는 이름을 우리가 · 다르게 입력하면 다르게」) — 비우거나 원래 이름과 같으면 원래 이름
  document.addEventListener('input', e=>{ const t=e.target; if(!t.classList || !t.classList.contains('gam-nmi') || !t.closest('#gaMgrWin')) return;
    const k=t.dataset.nm; if(k==null) return; const v=String(t.value).trim(); cfg.nm ||= {}; if(v && v!==t.dataset.orig) cfg.nm[k]=v; else delete cfg.nm[k]; dirty(); });
  document.addEventListener('click', async e=>{ const b=e.target.closest && e.target.closest('#gaMgrWin [data-gamsave]'); if(!b) return;
    if(snap()===base){ api.close(); return; }
    const ob = optBad(); if(ob){ api.show(ob[0]); const r=ob[1] && api.win.querySelector(`tr[data-oid="${CSS.escape(ob[1])}"]`); if(r){ r.scrollIntoView({block:'center'}); const i=r.querySelector('[data-ou].bad') || r.querySelector('[data-ol]'); if(i) i.focus(); } toast(ob[2]); return; }
    const bad = tmBad(); if(bad){ const box=api.win.querySelector(`.gam-tmr[data-tm="${CSS.escape(bad[0])}"]`), sec=box && box.closest('[data-sec]'); if(sec) api.show(sec.dataset.sec); if(box) box.scrollIntoView({block:'center'});
      toast('고를 수 있는 시각의 시작이 끝보다 늦습니다'); return; }
    b.disabled=true;
    try{ const r = await SY.quote.post({ops:[{op:'apply', apply:cfg, base:AT}]}); if(!r || r.ok===false) throw new Error((r && r.error) || '');
      if(r.conflict){ toast('그사이 다른 사람이 저장했습니다. 창을 닫고 다시 열어 주세요.'); return; }
      if(r.data) D = r.data; AT = SY_APPLY.cfgOf(D).at||''; base = snap(); dirty(); toast('예약 신청서 설정을 저장했습니다'); }
    catch(x){ toast(x && x.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다'); }
    finally{ b.disabled=false; } });
})();
