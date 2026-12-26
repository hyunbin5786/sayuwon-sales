// 문서 설정 창 — 단체 화면(group.html)과 대관고객 응대(rentcs.html)가 같이 씀 · 2026-12-26 js/group/23-doc-cfg.js 에서 옮김(대관은 GD_CFG.open(k, {pre:'r'}) — 서버 kv gdoccfg 의 rvisit · rguide · rpledge · 단체 것과 따로) ·
//  문서 허브 창의 문서마다 설정 단추(톱니): 신청서 = 「예약 신청서 관리」 › 받을 항목 · 사전답사 = 「사전답사 신청서 관리」 · 안내서 · 서약서 = 고객에게 보일 글 (설정 창 모듈 SY.settings · 2026-12-23)
// ===== 문서 설정 (2026-12-23 운영팀 「문서 허브 옆 폴더 버튼에 각 문서마다 설정하는 버튼 · 신청서는 예약 신청서 버튼 · 각 문서마다 비슷한 버튼 · 고객으로부터 받을 항목이랑 미정버튼을 만들지, 필수로 할지」 · docs/화면/문서-설정.md) =====
//  받을 항목 표(GD_FLD) = 신청서 관리(js/group/20-apply-mgr.js)와 사전답사 신청서 관리가 같이 씀 — 칸마다 보이기 · 필수 · 미정 버튼 · 칸 이름 · 안내 글 「?」 (값 · 처음 값 · 잠금은 js/common/20-form-fields.js SY_FORMF)
//  저장: 사전답사 · 안내서 · 서약서 = 서버 gdocCfgSet(kv gdoccfg · base = 연 때의 저장 일시 → 그사이 다른 사람이 저장했으면 알림) · 신청서 = 품목 자료 apply.fld (gaApplyCfg)
//  안내서 · 서약서 글: 창 안 편집기(gdoc.html?edit=1 · js/gdocedit.js — 종이 위에서 바로 고침 · 쪽 나눔 = PDF) — 저장하면 고객 화면(gdoc.html)이 그 글로 · 이미 서명한 서약서는 서명할 때의 글 그대로(서버 h.pledge.doc)
//  단체 화면의 toast · GD_DOCS 가 없는 화면(대관)에서는 공통 것
const GDC_TOAST = m => (typeof toast==='function' ? toast : SY.toast)(m);
const GDC_DOCN = k => (typeof GD_DOCS!=='undefined' && GD_DOCS[k] ? GD_DOCS[k][0] : ({apply:'신청서', guide:'안내서', pledge:'서약서', visit:'사전답사'})[k] || '');
var GD_FLD = (()=>{
  const e = s => SY.esc(String(s==null ? '' : s));
  //  바꿀 수 없는 칸(잠금) = 늘 체크된 초록 체크 · 마우스는 금지 모양 · 누르면 토스트로 까닭 (2026-12-24 운영팀 「수정이 불가한 거는 마우스를 선택이 안되는 걸로 · 빨간색 금지 표시로 · 클릭을 하면 토스트로 변경 불가」 · 그 전 2026-12-23 늘 체크된 채 누를 수 없는 체크)
  const fixed = (why, lab) => `<span class="gdf-cb gdf-fix" role="button" tabindex="0" data-gdfix="${e(why)}" aria-label="${e(lab)} 바꿀 수 없음"><input type="checkbox" checked tabindex="-1" aria-hidden="true"><span class="gdf-ml">${lab}</span></span>`;   // 2026-12-24 운영팀 「마우스에 금지 표시 · 단체예약에서 내 영업담당이 아닐 때처럼」 — 칸은 늘 체크된 초록 체크 그대로 · 마우스만 금지 모양
  const fixMsg = el => GDC_TOAST('변경할 수 없는 항목입니다. ' + (el.dataset.gdfix || ''));
  document.addEventListener('click', ev=>{ const x = ev.target.closest && ev.target.closest('[data-gdfix]'); if(x){ ev.preventDefault(); fixMsg(x); } });
  document.addEventListener('keydown', ev=>{ const x = ev.target.closest && ev.target.closest('[data-gdfix]'); if(x && (ev.key==='Enter' || ev.key===' ')){ ev.preventDefault(); fixMsg(x); } });
  //  표 그리기 — fld = 저장된 설정(없으면 처음 값)
  function html(form, fld){ const F=SY_FORMF.eff(form, fld);
    const rows = SY_FORMF.list(form).map(d=>{ const c=F[d.k], L=d.lock||'';
      const ck = (attr, on, lab) => `<label class="gdf-cb"><input type="checkbox" ${attr}${on ? ' checked' : ''} aria-label="${e(d.l)} ${lab}"><span class="gdf-ml">${lab}</span></label>`;
      return `<tr data-f="${d.k}" class="${c.show ? '' : 'off'}"><td class="gdf-n">${e(d.l)}</td>`
        + `<td class="gdf-c">${L.includes('s') ? fixed(d.why, '보이기') : ck('data-fs', c.show, '보이기')}</td>`
        + `<td class="gdf-c">${L.includes('r') ? fixed(d.why, '필수') : ck('data-fr', c.req, '필수')}</td>`
        + `<td class="gdf-c">${d.tbd ? ck('data-ft', c.tbd, '미정 버튼') : ''}</td>`
        + `<td class="gdf-l"><input type="text" class="gam-nmi" data-fl value="${e(c.label===d.l ? '' : c.label)}" placeholder="${e(d.l)}" maxlength="40" aria-label="${e(d.l)} 칸 이름"></td>`
        + `<td class="gdf-q"><textarea class="gam-nmi gdf-qi" data-fq rows="1" maxlength="400" aria-label="${e(d.l)} 안내 글">${e(c.help)}</textarea></td></tr>`; }).join('');
    return `<table class="gdf-tbl" data-form="${form}"><thead><tr><th>칸</th><th>보이기</th><th>필수</th><th>미정 버튼</th><th>칸 이름</th><th>안내 글 「?」</th></tr></thead><tbody>${rows}</tbody></table>`; }
  //  표 → 저장할 설정 (처음 값과 다른 것만)
  function read(tbl){ const form=tbl.dataset.form, cur={};
    tbl.querySelectorAll('tr[data-f]').forEach(tr=>{ const k=tr.dataset.f, q=s=>tr.querySelector(s);
      cur[k] = { show: q('[data-fs]') ? q('[data-fs]').checked : true, req: q('[data-fr]') ? q('[data-fr]').checked : undefined, tbd: q('[data-ft]') ? q('[data-ft]').checked : false,
        label: q('[data-fl]').value, help: q('[data-fq]').value };
      if(cur[k].req===undefined) delete cur[k].req;
      tr.classList.toggle('off', !cur[k].show); });
    const d=SY_FORMF.list(form); d.forEach(x=>{ if(cur[x.k] && !('req' in cur[x.k])) cur[x.k].req=!!x.r; });
    return SY_FORMF.pack(form, cur); }
  //  안내 글 칸은 글 길이만큼 (한 줄부터)
  const fit = t => { t.style.height='auto'; t.style.height=Math.min(t.scrollHeight+2, 200)+'px'; };
  const fitAll = box => box.querySelectorAll('.gdf-qi').forEach(fit);
  document.addEventListener('input', ev=>{ if(ev.target.classList && ev.target.classList.contains('gdf-qi')) fit(ev.target); });
  return { html, read, fitAll };
})();


(function(){
  const $ = id => document.getElementById(id), e = SY.esc, toast = GDC_TOAST;
  const NAME0 = { apply:'예약 신청서 관리', visit:'사전답사 신청서 관리', guide:'안내서 관리', pledge:'서약서 관리' };
  //  PRE = '' 단체 · 'r' 대관 (연 창마다 · 대관은 rentcs.html 이 GD_CFG.open(k, {pre:'r', tok}))
  let PRE='', TOK=null;
  const NAME = new Proxy({}, {get:(_, k)=>NAME0[k] ? (PRE ? '대관 ' : '') + NAME0[k] : undefined});
  const RQ = () => PRE ? '&r=1' : '';
  const tokGet = async () => { if(TOK) return TOK(); if(typeof editingId!=='undefined' && editingId && typeof gdTok==='function') return gdTok(); return ''; };
  const MSG_CONF = '그사이 다른 사람이 저장했습니다. 창을 닫고 다시 열어 주세요.';
  let CFG = {};   // 서버 gdocCfg 의 cfg (연 때)
  async function loadCfg(){ const r = await SY.call({action:'gdocCfg'}); if(!r || !r.ok) throw Object.assign(new Error((r && r.error) || ''), {code:r && r.error}); CFG = r.cfg || {}; return CFG; }
  const failMsg = x => x && x.code==='bad_key' ? SY.authFail() : '불러오지 못했습니다';

  // ---------- 사전답사 신청서 관리 ----------
  let VW=null, vBase='', vAt='', vForm='visit';   // vForm = visit(사전답사 신청서) · rapply(대관 신청서 — 받을 항목만 · 서버 kv gdoccfg 의 rapply · 2026-12-26)
  const vKey = () => vForm==='rapply' ? 'rapply' : PRE+'visit', vName = () => vForm==='rapply' ? '대관 신청서 관리' : NAME.visit;
  //  안내 글 (2026-12-24 운영팀 「사전 답사 신청서 설정에서 위에 노란색 글씨도 수정」) — 위 노란 안내 · 인원 2명 이상 창 (처음 값 SY_FORMF.VTXT)
  const VT_LAB = { notice:'위 노란 안내', pop:'답사 인원 2명 이상 창' };
  const vtHTML = t => { const T=SY_FORMF.vtxt(t); return Object.keys(VT_LAB).map(k=>`<label class="gdv-f"><span class="gdv-l">${VT_LAB[k]}</span><textarea class="gdv-t" data-vt="${k}" rows="4" maxlength="1500">${e(T[k])}</textarea></label>`).join(''); };
  const vtRead = () => { if(vForm!=='visit') return {}; const o={}; VW.win.querySelectorAll('[data-vt]').forEach(t=>{ o[t.dataset.vt]=t.value; }); return SY_FORMF.vtxtPack(o); };
  //  대관 신청서의 드롭다운 선택지 (2026-12-27 운영팀 「단체예약신청서와 같이 드롭다운 항목들에 대해서도 글자를 편집」) — 결제 방법 · 차량: 끌어서 순서 · 보이기 · 선택지 이름 · 딸린 칸 이름 · 안내 글
  //   모양 · 값은 단체 「예약 신청서 관리」(js/group/20-apply-mgr.js)와 같게(SY_FORMF.opts · optPack · css/menu.css gam-*) · 저장 = kv gdoccfg 의 rapply.opt (서버 optClean) · 선택지 더하기는 없음(대관 예약의 결제 방식 · 차량 값은 정해진 것만)
  const RO = ['pay','veh']; let RW = {pay:[], veh:[]};
  const roRow = (kind, o) => { const dx=((SY_FORMF.ODEF[kind]||[]).find(d=>d.k===o.k)||{}).x||'';
    return `<tr class="${o.show ? '' : 'off'}" data-oid="${e(o.id)}"><td class="gam-gr">${SY.dragHandle()}</td>`
      + `<td class="gam-ck"><input type="checkbox" data-os${o.show ? ' checked' : ''} aria-label="${e(o.label)} 신청서에 보이기"></td>`
      + `<td class="gam-ob"><span class="gam-ok">${e(o.k)}</span></td>`
      + `<td class="gam-nm"><input type="text" class="gam-nmi" data-ol value="${e(o.label!==o.k ? o.label : '')}" placeholder="${e(o.k)}" maxlength="40" aria-label="${e(o.k)} 선택지 이름"></td>`
      + `<td class="gam-ox">${dx ? `<input type="text" class="gam-nmi" data-ox value="${e(o.x===dx ? '' : o.x)}" placeholder="${e(dx)}" maxlength="60" aria-label="${e(o.k)} 딸린 칸 이름">` : ''}</td>`
      + `<td class="gam-oq"><textarea class="gam-nmi gdf-qi" data-oq rows="1" maxlength="400" placeholder="안내 글" aria-label="${e(o.k)} 안내 글">${e(o.q)}</textarea></td></tr>`; };
  const roHTML = kind => `<table class="gam-tbl gam-otbl" data-rokind="${kind}"><thead><tr><th class="gam-gr"></th><th>보이기</th><th><span title="대관 예약에 들어가는 값 (이름을 바꿔도 그대로)">대관 예약에는</span></th><th>선택지 이름</th><th>딸린 칸 이름</th><th>안내 글</th></tr></thead><tbody data-roord="${kind}">${RW[kind].map(o=>roRow(kind, o)).join('')}</tbody></table>`;
  function roRead(){ if(vForm!=='rapply' || !VW) return {}; const out={};
    RO.forEach(kind=>{ const tb=VW.win.querySelector(`tbody[data-roord="${kind}"]`); if(!tb) return; const by=new Map(RW[kind].map(o=>[o.id, o]));
      RW[kind] = [...tb.querySelectorAll('tr[data-oid]')].map(tr=>{ const o={...by.get(tr.dataset.oid)}, q=x=>tr.querySelector(x), dx=((SY_FORMF.ODEF[kind]||[]).find(d=>d.k===o.k)||{}).x||'';
        o.label=q('[data-ol]').value.trim() || o.k; o.show=q('[data-os]').checked; o.q=q('[data-oq]').value; o.x = q('[data-ox]') ? (q('[data-ox]').value.trim() || dx) : dx; tr.classList.toggle('off', !o.show); return o; });
      const p=SY_FORMF.optPack(kind, RW[kind]); if(p) out[kind]=p; }); return out; }
  const roBind = () => VW.win.querySelectorAll('tbody[data-roord]').forEach(tb=>SY.sortable(tb, {item:'tr[data-oid]', onEnd:()=>vDirty()}));
  const roPaint = opt => { RO.forEach(k=>{ RW[k]=SY_FORMF.opts(k, (opt||{})[k]).filter(o=>!o.c); const s=VW.sec('o'+k); if(s) s.innerHTML=roHTML(k); }); roBind(); };
  const vRead = () => JSON.stringify([GD_FLD.read(VW.win.querySelector('.gdf-tbl')), vtRead(), roRead()]);
  const vDirty = () => VW && VW.win.querySelector('[data-gvsave]').classList.toggle('dirty', vRead()!==vBase);
  //  × · Esc: 저장하지 않은 수정이 있으면 묻고 닫음 (2026-12-27 — 전에는 그냥 닫혀 적던 글이 사라짐 · 문서 편집 창 · 신청서 설정 창 · 단체 · 대관 같이)
  let closeOk=false;
  const closeAsk = (dirty, close) => { if(closeOk || !dirty()) return; SY.yes('저장하지 않은 수정이 있습니다. 닫을까요?', '닫기').then(ok=>{ if(!ok) return; closeOk=true; try{ close(); }finally{ closeOk=false; } }); return false; };
  async function visitOpen(form){ vForm = form==='rapply' ? 'rapply' : 'visit';
    try{ await loadCfg(); }catch(x){ toast(failMsg(x)); return; }
    const c=CFG[vKey()]||{}; vAt=String(c.at||'');
    VW = SY.settings({id:'gdVisitWin', title:vName(), top:`<button type="button" class="btn primary" data-gvsave>저장</button>`,
      sections:[{key:'fld', label:'받을 항목', html:GD_FLD.html(vForm, c.fld)}, ...(vForm==='visit' ? [{key:'txt', label:'안내 글', html:vtHTML(c.txt)}] : RO.map(k=>({key:'o'+k, label:SY_FORMF.ONAME[k], html:''})))], active:'fld', onClose:()=>closeAsk(()=>VW && vRead()!==vBase, ()=>VW.close())});
    if(vForm==='rapply') roPaint(c.opt);
    vBase = vRead(); vDirty(); VW.open('fld'); GD_FLD.fitAll(VW.win); }
  async function visitSave(reset){
    const b=VW.win.querySelector('[data-gvsave]'); b.disabled=true;
    try{ const r = await SY.call({action:'gdocCfgSet', d:vKey(), base:vAt, ...(reset ? {reset:true} : {fld:GD_FLD.read(VW.win.querySelector('.gdf-tbl')), txt:vtRead(), ...(vForm==='rapply' ? {opt:{pay:[], veh:[], ...roRead()}} : {})})});
      if(!r || !r.ok) throw Object.assign(new Error((r && r.error) || ''), {code:r && r.error});
      if(r.conflict){ toast(MSG_CONF); return; }
      CFG = r.cfg || CFG; vAt = String((CFG[vKey()]||{}).at||'');
      if(reset){ VW.sec('fld').innerHTML = GD_FLD.html(vForm, null); if(vForm==='visit') VW.sec('txt').innerHTML = vtHTML(null); else roPaint(null); GD_FLD.fitAll(VW.win); }
      vBase = vRead(); vDirty(); toast(reset ? '처음 값으로 되돌렸습니다' : vForm==='rapply' ? '대관 신청서 설정을 저장했습니다' : '사전답사 신청서 설정을 저장했습니다'); }
    catch(x){ toast(x && x.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다'); }
    finally{ b.disabled=false; } }
  document.addEventListener('input', ev=>{ if(ev.target.closest && ev.target.closest('#gdVisitWin :is(.gdf-tbl, [data-vt], .gam-otbl)')) vDirty(); });
  document.addEventListener('change', ev=>{ if(ev.target.closest && ev.target.closest('#gdVisitWin :is(.gdf-tbl, [data-vt], .gam-otbl)')) vDirty(); });
  document.addEventListener('click', ev=>{ if(!ev.target.closest) return;
    if(ev.target.closest('#gdVisitWin [data-gvsave]')){ if(vRead()===vBase){ VW.close(); return; } visitSave(false); }
    if(ev.target.closest('#gdVisitWin [data-gvreset]')) SY.ask('사전답사 신청서의 받을 항목 · 안내 글을 처음 값으로 되돌릴까요?', ()=>visitSave(true), '되돌리기'); });

  // ---------- 안내서 · 서약서 관리 (편집기 · 2026-12-23 운영팀 「편집기처럼 · pdf 로 출력되었을 때 문서에 딱 떨어지게」) ----------
  //  창 안에 gdoc.html?d=…&edit=1 (고객 화면과 같은 모양 · 인쇄 규칙 · 쪽 나눔) — 그 안의 GDE 로 글을 넣고(init) 꺼냄(get)
  let DW=null, dKind='', dBase='', dAt='', dDoc=null;
  const DOCDEF = k => GDOC_TEXT[PRE+k] || GDOC_TEXT[k];
  const GDE = () => { const f=DW && DW.win.querySelector('.gdc-frame'); try{ return f && f.contentWindow && f.contentWindow.GDE || null; }catch(_){ return null; } };
  const dSnap = () => { const g=GDE(); return g ? JSON.stringify(g.get()) : dBase; };
  const anyCh = () => dSnap()!==dBase || (dKind==='guide' && !PRE && iSnap()!==iBase);
  let dt=0; const dDirty = () => { clearTimeout(dt); dt=setTimeout(()=>{ if(DW) DW.win.querySelector('[data-gdsave]').classList.toggle('dirty', anyCh()); }, 120); };
  function frameInit(doc){ const g=GDE(); if(!g) return; try{ const R=DW.win.querySelector('.gdc-frame').contentWindow.GD_R; if(R && R.setNames) R.setNames(iCat, CFG.info && CFG.info.names); }catch(_){}
    g.init(doc, {onChange:dDirty, ask:SY.ask}); dBase=JSON.stringify(g.get()); dDirty(); }

  // ---------- 안내서 관리 › 방문 정보 표 (칸 이름 · 품목 이름 · 장소 이름 · 2026-12-24 운영팀 「예약 신청서 관리에 있는 명칭으로 · 명칭들이 어떻게 나갈지 새 설정」) ----------
  //  비운 칸 = 처음 값(칸 = 처음 이름 · 품목 = 예약 신청서 관리 이름 · 장소 = SY_GINFO.PL_DEF 또는 그대로) · 저장 = 서버 gdocCfgSet d 'info' (api 101)
  let iCat=null, iBase='', iAt='';
  const iSec = () => DW && DW.win.querySelector('.sy-setsec[data-sec="info"]');
  function iRead(){ const sec=iSec(), o={row:{}, off:{}, gate:'', it:{}, pl:{}}; if(!sec) return o;
    const val = (i, put) => { const v=String(i.value).trim(); if(v && v!==i.placeholder) put(v); };
    sec.querySelectorAll('[data-gir]').forEach(i=>val(i, v=>{ o.row[i.dataset.gir]=v; }));
    sec.querySelectorAll('[data-gioff]').forEach(c=>{ if(!c.checked) o.off[c.dataset.gioff]=1; c.closest('tr').classList.toggle('off', !c.checked); });
    sec.querySelectorAll('[data-gigate]').forEach(i=>val(i, v=>{ o.gate=v; }));
    sec.querySelectorAll('[data-giit]').forEach(i=>val(i, v=>{ o.it[i.dataset.giit]=v; }));
    sec.querySelectorAll('[data-gipl]').forEach(i=>val(i, v=>{ o.pl[i.dataset.gipl]=v; }));
    return o; }
  const iSnap = () => iSec() ? JSON.stringify(iRead()) : iBase;
  function iHTML(){ const c=(CFG.info && CFG.info.names)||{}, G=SY_GINFO, inp = (attr, v, ph, lab) => `<input type="text" class="gam-nmi" ${attr} value="${e(v||'')}" placeholder="${e(ph)}" maxlength="60" aria-label="${e(lab)}">`;
    const pls = [...G.PLACES, ...Object.keys(c.pl||{}).filter(k=>!G.PLACES.includes(k))];
    return `<h4>칸</h4><table class="gam-tbl gi-tbl"><thead><tr><th>보이기</th><th>칸</th><th>고객에게 보일 이름</th></tr></thead><tbody>${G.ROWS.map(([k,n])=>{ const on=!(c.off||{})[k];
        return `<tr class="${on ? '' : 'off'}"><td class="gam-ck"><input type="checkbox" data-gioff="${k}"${on ? ' checked' : ''} aria-label="${e(n)} 보이기"></td><td class="gam-n">${e(n)}</td><td>${inp(`data-gir="${k}"`, (c.row||{})[k], n, n+' 고객에게 보일 이름')}</td></tr>`
          + (k==='gate' ? `<tr><td></td><td class="gam-n">입장문 안내</td><td>${inp('data-gigate', c.gate, G.GATE, '입장문 칸에 보일 글').replace('maxlength="60"', 'maxlength="200"')}</td></tr>` : ''); }).join('')}</tbody></table>
      <h4>품목</h4><table class="gam-tbl gi-tbl"><thead><tr><th>예약 칸</th><th>예약 신청서 이름</th><th>고객에게 보일 이름</th></tr></thead><tbody>${G.itemRows(iCat).map(r=>
        `<tr><td class="gam-n">${e(r.base)}</td><td>${e(r.ap || '-')}</td><td>${inp(`data-giit="${e(r.k)}"`, (c.it||{})[r.k], r.ap || r.base, r.base+' 고객에게 보일 이름')}</td></tr>`).join('')}</tbody></table>
      <h4>장소</h4><table class="gam-tbl gi-tbl"><thead><tr><th>장소</th><th>고객에게 보일 이름</th></tr></thead><tbody>${pls.map(k=>
        `<tr><td class="gam-n">${e(k)}</td><td>${inp(`data-gipl="${e(k)}"`, (c.pl||{})[k], G.PL_DEF[k] || k, k+' 고객에게 보일 이름')}</td></tr>`).join('')}</tbody></table>`; }
  async function infoSave(){
    const r = await SY.call({action:'gdocCfgSet', d:'info', base:iAt, names:iRead()});
    if(!r || !r.ok) throw Object.assign(new Error((r && r.error) || ''), {code:r && r.error});
    if(r.conflict){ toast(MSG_CONF); return false; }
    CFG = r.cfg || CFG; iAt = String((CFG.info||{}).at||''); iBase = iSnap(); return true; }
  async function saveAll(){ const b=DW.win.querySelector('[data-gdsave]');
    if(dSnap()!==dBase && !(await docSave(false))) return;
    if(dKind==='guide' && !PRE && iSnap()!==iBase){ b.disabled=true;
      try{ if(await infoSave()) toast('방문 정보 표 이름을 저장했습니다'); }
      catch(x){ toast(x && x.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다'); }
      finally{ b.disabled=false; } }
    dDirty(); }
  //  고치는 동안 편집기의 방문 정보 표도 그 이름으로 (저장 전)
  ['input','change'].forEach(ev=>document.addEventListener(ev, e=>{ if(!(e.target.closest && e.target.closest('#gdDocWin .sy-setsec[data-sec="info"]'))) return; dDirty();
    try{ const fw=DW.win.querySelector('.gdc-frame').contentWindow; if(fw.GD_R && fw.GD_R.setNames){ fw.GD_R.setNames(iCat, iRead()); fw.dispatchEvent(new Event('gd-info')); } }catch(_){} }));
  async function docOpen(k){
    try{ await loadCfg(); }catch(x){ toast(failMsg(x)); return; }
    if(k==='guide' && !PRE) iCat = await SY.quote.get().then(j=>(j && j.data)||null).catch(()=>null);   // 예약 신청서 관리 이름 (품목 자료)
    dKind=k; const c=CFG[PRE+k]||{}; dAt=String(c.at||''); iAt=String((CFG.info||{}).at||''); dDoc = c.doc && Array.isArray(c.doc.sections) ? {...DOCDEF(k), ...c.doc} : DOCDEF(k);
    DW = SY.settings({id:'gdDocWin', title:NAME[k], top:`<button type="button" class="btn" data-gdpv>PDF 미리보기</button><button type="button" class="btn primary" data-gdsave>저장</button>`,
      sections:[{key:'doc', label:GDC_DOCN(k), html:`<h3 class="sy-setsec-h" hidden></h3><iframe class="gdc-frame" aria-label="${e(NAME[k])} 편집"></iframe>`},
        ...(k==='guide' && !PRE ? [{key:'info', label:'방문 정보 표', html:iHTML()}] : [])], active:'doc', onClose:()=>closeAsk(()=>DW && anyCh(), ()=>DW.close())});
    { const w=document.getElementById('gdDocWin'); if(w) w.classList.toggle('gd-two', k==='guide' && !PRE); }
    iBase = k==='guide' && !PRE ? iSnap() : '';
    //  열어 둔 예약이 있으면 그 예약의 열쇠(t) → 편집기의 방문 정보 표가 그 예약 내용으로 (2026-12-24 운영팀 「실제 내가 설정으로 들어온 예약에서 어떻게 보여질지」)
    let t=''; try{ if(k==='guide') t=await tokGet(); }catch(_){ t=''; }
    const f=DW.win.querySelector('.gdc-frame'); f.addEventListener('load', ()=>frameInit(dDoc), {once:true}); f.src=`gdoc.html?d=${k}&edit=1${RQ()}${t ? '&t='+encodeURIComponent(t) : ''}`;
    DW.open('doc'); }
  async function docSave(reset){
    const g=GDE(); if(!g) return; const b=DW.win.querySelector('[data-gdsave]'), doc=g.get();
    if(!reset){ if(!doc.title){ toast('제목을 넣어 주세요'); return; } if(!doc.sections.length){ toast('본문 항목이 하나도 없습니다'); return; }
      if((g.emptyLinks ? g.emptyLinks() : 0) || doc.sections.some(s=>s.blocks.some(x=>x.link!=null && !/^https:\/\/\S{3,}$/.test(x.link)))){ toast('링크 · QR 상자에 주소를 넣어 주세요 (https:// 로 시작하는 주소)'); return; } }
    b.disabled=true;
    try{ const r = await SY.call({action:'gdocCfgSet', d:PRE+dKind, base:dAt, ...(reset ? {reset:true} : {doc})});
      if(!r || !r.ok) throw Object.assign(new Error((r && r.error) || ''), {code:r && r.error});
      if(r.conflict){ toast(MSG_CONF); return; }
      CFG = r.cfg || CFG; dAt = String((CFG[PRE+dKind]||{}).at||'');
      if(reset){ dDoc=DOCDEF(dKind); frameInit(dDoc); } else { dBase=JSON.stringify(doc); b.classList.remove('dirty'); }
      toast(reset ? '처음 글로 되돌렸습니다' : `${GDC_DOCN(dKind)} 글을 저장했습니다`); return true; }
    catch(x){ toast(x && x.code==='bad_key' ? SY.authFail() : x && x.code==='bad_doc' ? '글을 저장할 수 없습니다. 그림 · 링크 주소를 확인해 주세요' : '저장하지 못했습니다'); }
    finally{ b.disabled=false; } }
  //  PDF 미리보기 = 저장 전 글 그대로 고객 화면(보기 예약)을 새 탭에 → 그 화면 「PDF 저장」 = 실제 PDF
  //   2026-12-23 운영팀 「PDF 미리보기에는 지금 접속한 예약의 내용이」 — 열어 둔 예약이 있으면 그 예약의 열쇠(t)를 함께 → 미리보기가 그 예약의 단체명 · 방문일 · 인원 · 담당으로 채움
  async function docPreview(){ const g=GDE(); if(!g) return;
    const w=window.open('about:blank', '_blank'); let t='';
    try{ t=await tokGet(); }catch(_){ t=''; }
    try{ localStorage.setItem('gde-draft:' + location.pathname.replace(/[^/]*$/, '') + PRE + dKind, JSON.stringify(g.get())); }catch(_){ if(w) w.close(); toast('미리보기를 열지 못했습니다'); return; }
    const u=`gdoc.html?d=${dKind}&pv=1${RQ()}${t ? '&t='+encodeURIComponent(t) : ''}`; if(w) w.location.href=u; else window.open(u, '_blank'); }
  document.addEventListener('click', ev=>{ const t=ev.target; if(!t.closest || !t.closest('#gdDocWin')) return;
    if(t.closest('[data-gdsave]')){ if(!anyCh()){ DW.close(); return; } saveAll(); return; }
    if(t.closest('[data-gdpv]')){ docPreview(); return; }
    if(t.closest('[data-gdreset]')){ SY.ask(`${GDC_DOCN(dKind)} 글을 처음 글로 되돌릴까요? 이미 서명한 서약서는 그때의 글 그대로입니다.`, ()=>docSave(true), '되돌리기'); return; } });

  // ---------- 톱니 단추 (문서 허브 창 머리줄 · 지금 고른 문서의 설정) ----------
  document.addEventListener('click', ev=>{ if(!ev.target.closest || !ev.target.closest('#gdCfg') || typeof gdKind==='undefined' || !gdKind) return;
    PRE=''; TOK=null; const k=gdKind; if(k==='apply'){ if(typeof gaMgrOpen==='function') gaMgrOpen('fld'); } else if(k==='visit') visitOpen(); else docOpen(k); }, false);
  window.gdCfgName = k => NAME0[k] || '';
  //  다른 화면에서 열기 (대관고객 응대 「관리」 · 2026-12-26) — k = visit · guide · pledge · o.pre 'r' · o.tok = 열어 둔 예약의 문서 열쇠를 돌려주는 함수
  window.GD_CFG = { open(k, o){ o=o||{}; PRE=o.pre||''; TOK=o.tok||null; if(k==='visit') visitOpen(); else if(k==='apply' && PRE) visitOpen('rapply'); else if(k==='guide' || k==='pledge') docOpen(k); },
    name(k, pre){ return k==='apply' && pre ? '대관 신청서 관리' : NAME0[k] ? (pre ? '대관 ' : '') + NAME0[k] : ''; } };
})();
