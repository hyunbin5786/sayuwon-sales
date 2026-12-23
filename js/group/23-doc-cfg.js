// ▣ js/group/23-doc-cfg.js — 문서 허브 창의 문서마다 설정 단추(톱니): 신청서 = 「예약 신청서 관리」 › 받을 항목 · 사전답사 = 「사전답사 신청서 관리」 · 안내서 · 서약서 = 고객에게 보일 글 (설정 창 모듈 SY.settings · 2026-12-23)
// ===== 문서 설정 (2026-12-23 운영팀 「문서 허브 옆 폴더 버튼에 각 문서마다 설정하는 버튼 · 신청서는 예약 신청서 버튼 · 각 문서마다 비슷한 버튼 · 고객으로부터 받을 항목이랑 미정버튼을 만들지, 필수로 할지」 · docs/화면/문서-설정.md) =====
//  받을 항목 표(GD_FLD) = 신청서 관리(js/group/20-apply-mgr.js)와 사전답사 신청서 관리가 같이 씀 — 칸마다 보이기 · 필수 · 미정 버튼 · 칸 이름 · 안내 글 「?」 (값 · 처음 값 · 잠금은 js/common/20-form-fields.js SY_FORMF)
//  저장: 사전답사 · 안내서 · 서약서 = 서버 gdocCfgSet(kv gdoccfg · base = 연 때의 저장 일시 → 그사이 다른 사람이 저장했으면 알림) · 신청서 = 품목 자료 apply.fld (gaApplyCfg)
//  안내서 · 서약서 글: 칸 하나에 쉬운 표시로 적음(아래 GD_MK) — 저장하면 고객 화면(gdoc.html)이 그 글로 · 이미 서명한 서약서는 서명할 때의 글 그대로(서버 h.pledge.doc)
var GD_FLD = (()=>{
  const e = s => SY.esc(String(s==null ? '' : s));
  const LOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
  const lock = (why, lab) => `<span class="gdf-cb"><span class="gdf-lock" title="${e(why)}" aria-label="${e(lab)} 바꿀 수 없음">${LOCK}</span><span class="gdf-ml">${lab}</span></span>`;
  //  표 그리기 — fld = 저장된 설정(없으면 처음 값)
  function html(form, fld){ const F=SY_FORMF.eff(form, fld);
    const rows = SY_FORMF.list(form).map(d=>{ const c=F[d.k], L=d.lock||'';
      const ck = (attr, on, lab) => `<label class="gdf-cb"><input type="checkbox" ${attr}${on ? ' checked' : ''} aria-label="${e(d.l)} ${lab}"><span class="gdf-ml">${lab}</span></label>`;
      return `<tr data-f="${d.k}" class="${c.show ? '' : 'off'}"><td class="gdf-n">${e(d.l)}</td>`
        + `<td class="gdf-c">${L.includes('s') ? lock(d.why, '보이기') : ck('data-fs', c.show, '보이기')}</td>`
        + `<td class="gdf-c">${L.includes('r') ? lock(d.why, '필수') : ck('data-fr', c.req, '필수')}</td>`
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

//  안내서 · 서약서 글의 쉬운 표시 ↔ 블록 (js/gdoc.js block() 이 그리는 모양)
var GD_MK = (()=>{
  const lst = (arr, top) => { const out=[]; arr.forEach((x, i)=>{ if(Array.isArray(x)) x.forEach(y=>out.push('  - '+y)); else out.push(top(i)+x); }); return out; };
  function toText(blocks){ let n=0;
    return (blocks||[]).map(b=>{
      if(b.info) return '[방문 정보]';
      if(b.visit) return `[사전 답사 신청 링크: ${b.label||''}]`;
      if(b.img) return `[그림: ${b.img} | ${b.alt||''}]`;
      if(b.link) return `[바로가기: ${b.label||''} | ${b.link}${b.qr ? ' | '+b.qr : ''}]`;
      if(b.h!=null) return '## '+b.h;
      if(b.b!=null) return '**'+b.b+'**';
      if(b.box!=null) return String(b.box).split('\n').map(l=>'> '+l).join('\n');
      if(b.note!=null) return String(b.note).split('\n').map(l=>'※ '+l).join('\n');
      if(b.ul) return lst(b.ul, ()=>'- ').join('\n');
      if(b.ol){ n=0; return lst(b.ol, ()=>(++n)+'. ').join('\n'); }
      if(b.table) return b.table.map(r=>'| '+r.join(' | ')+' |').join('\n');
      if(b.p!=null) return String(b.p);
      return ''; }).filter(s=>s!=='').join('\n\n'); }
  //  처음 글의 바로가기에 붙은 테스트 사이트 주소(test)는 같은 주소면 그대로 이어 붙임
  const testOf = link => { for(const D of Object.values(GDOC_TEXT)) for(const s of D.sections) for(const b of s.blocks) if(b.link===link && b.test) return b.test; return null; };
  function toBlocks(text){ const out=[]; let cur=null;
    const kindOf = l => /^\s+[-•]\s/.test(l) ? 'sub' : /^[-•]\s/.test(l) ? 'ul' : /^\d+[.)]\s/.test(l) ? 'ol' : /^>\s?/.test(l) ? 'box' : /^※\s?/.test(l) ? 'note' : /^\|/.test(l) ? 'table' : /^##\s/.test(l) ? 'h' : /^\*\*.+\*\*$/.test(l.trim()) ? 'b' : /^\[(방문 정보|사전 답사 신청 링크|그림|바로가기)[:\]]/.test(l.trim()) ? 'sp' : 'p';
    const end = () => { if(cur) out.push(cur); cur=null; };
    String(text||'').replace(/\r\n?/g, '\n').split('\n').forEach(raw=>{ const l=raw.replace(/\s+$/,''); if(!l.trim()){ end(); return; }
      let k=kindOf(l);
      if(k==='sub'){ if(cur && (cur.ul || cur.ol)){ const a=cur.ul||cur.ol, last=a[a.length-1]; const v=l.replace(/^\s+[-•]\s+/, ''); if(Array.isArray(last)) last.push(v); else a.push([v]); return; } k='ul'; }
      if(k==='ul' || k==='ol'){ const v = k==='ul' ? l.replace(/^[-•]\s+/, '') : l.replace(/^\d+[.)]\s+/, ''); if(!(cur && cur[k])){ end(); cur={[k]:[]}; } cur[k].push(v); return; }
      if(k==='box' || k==='note'){ const v=l.replace(k==='box' ? /^>\s?/ : /^※\s?/, ''); if(cur && cur[k]!=null) cur[k]+='\n'+v; else { end(); cur={[k]:v}; } return; }
      if(k==='table'){ const cells=l.replace(/^\|/, '').replace(/\|$/, '').split('|').map(c=>c.trim()); if(cur && cur.table) cur.table.push(cells); else { end(); cur={table:[cells]}; } return; }
      if(k==='h'){ end(); out.push({h:l.replace(/^##\s+/, '').trim()}); return; }
      if(k==='b'){ end(); out.push({b:l.trim().replace(/^\*\*|\*\*$/g, '').trim()}); return; }
      if(k==='sp'){ end(); const t=l.trim().slice(1, -1), i=t.indexOf(':'), nm=i<0 ? t : t.slice(0, i).trim(), parts=(i<0 ? '' : t.slice(i+1)).split('|').map(s=>s.trim());
        if(nm==='방문 정보') out.push({info:1});
        else if(nm==='사전 답사 신청 링크') out.push({visit:1, label:parts[0]||'사전 답사 신청하기'});
        else if(nm==='그림') out.push({img:parts[0], alt:parts[1]||''});
        else if(nm==='바로가기'){ const b={link:parts[1]||'', label:parts[0]||''}; if(parts[2]) b.qr=parts[2]; const t2=testOf(b.link); if(t2) b.test=t2; out.push(b); }
        return; }
      if(cur && cur.p!=null) cur.p+='\n'+l; else { end(); cur={p:l}; } });
    end(); return out; }
  return { toText, toBlocks };
})();

(function(){
  const $ = id => document.getElementById(id), e = SY.esc;
  const NAME = { apply:'예약 신청서 관리', visit:'사전답사 신청서 관리', guide:'안내서 관리', pledge:'서약서 관리' };
  const MSG_CONF = '그사이 다른 사람이 저장했습니다. 창을 닫고 다시 열어 주세요.';
  let CFG = {};   // 서버 gdocCfg 의 cfg (연 때)
  async function loadCfg(){ const r = await SY.call({action:'gdocCfg'}); if(!r || !r.ok) throw Object.assign(new Error((r && r.error) || ''), {code:r && r.error}); CFG = r.cfg || {}; return CFG; }
  const failMsg = x => x && x.code==='bad_key' ? SY.authFail() : '불러오지 못했습니다';

  // ---------- 사전답사 신청서 관리 ----------
  let VW=null, vBase='', vAt='';
  const vRead = () => JSON.stringify(GD_FLD.read(VW.win.querySelector('.gdf-tbl')));
  const vDirty = () => VW && VW.win.querySelector('[data-gvsave]').classList.toggle('dirty', vRead()!==vBase);
  async function visitOpen(){
    try{ await loadCfg(); }catch(x){ toast(failMsg(x)); return; }
    const c=CFG.visit||{}; vAt=String(c.at||'');
    VW = SY.settings({id:'gdVisitWin', title:NAME.visit, top:`<button type="button" class="btn" data-gvreset>처음 값으로</button><button type="button" class="btn primary" data-gvsave>저장</button>`,
      sections:[{key:'fld', label:'받을 항목', html:GD_FLD.html('visit', c.fld)}], active:'fld'});
    vBase = vRead(); vDirty(); VW.open('fld'); GD_FLD.fitAll(VW.win); }
  async function visitSave(reset){
    const b=VW.win.querySelector('[data-gvsave]'); b.disabled=true;
    try{ const r = await SY.call({action:'gdocCfgSet', d:'visit', base:vAt, ...(reset ? {reset:true} : {fld:GD_FLD.read(VW.win.querySelector('.gdf-tbl'))})});
      if(!r || !r.ok) throw Object.assign(new Error((r && r.error) || ''), {code:r && r.error});
      if(r.conflict){ toast(MSG_CONF); return; }
      CFG = r.cfg || CFG; vAt = String((CFG.visit||{}).at||'');
      if(reset){ VW.sec('fld').innerHTML = GD_FLD.html('visit', null); GD_FLD.fitAll(VW.win); }
      vBase = vRead(); vDirty(); toast(reset ? '처음 값으로 되돌렸습니다' : '사전답사 신청서 받을 항목을 저장했습니다'); }
    catch(x){ toast(x && x.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다'); }
    finally{ b.disabled=false; } }
  document.addEventListener('input', ev=>{ if(ev.target.closest && ev.target.closest('#gdVisitWin .gdf-tbl')) vDirty(); });
  document.addEventListener('change', ev=>{ if(ev.target.closest && ev.target.closest('#gdVisitWin .gdf-tbl')) vDirty(); });
  document.addEventListener('click', ev=>{ if(!ev.target.closest) return;
    if(ev.target.closest('#gdVisitWin [data-gvsave]')){ if(vRead()===vBase){ VW.close(); return; } visitSave(false); }
    if(ev.target.closest('#gdVisitWin [data-gvreset]')) SY.ask('사전답사 신청서의 받을 항목을 처음 값으로 되돌릴까요?', ()=>visitSave(true), '되돌리기'); });

  // ---------- 안내서 · 서약서 관리 ----------
  let DW=null, dKind='', dBase='', dAt='';
  const DOCDEF = k => GDOC_TEXT[k];
  const secCard = s => `<div class="gdc-sec" data-gsec>${SY.dragHandle('끌어서 순서 바꾸기')}<div class="gdc-sbody"><div class="gdc-shead"><input type="text" class="gam-nmi gdc-no" data-gno value="${e(s.no||'')}" maxlength="6" aria-label="번호" placeholder="번호"><input type="text" class="gam-nmi gdc-st" data-gst value="${e(s.title||'')}" maxlength="120" aria-label="항목 제목" placeholder="항목 제목"><button type="button" class="btn sm" data-gsdel>빼기</button></div><textarea class="gam-nmi gdc-tx" data-gtx rows="8" aria-label="${e(s.title||'항목')} 본문">${e(GD_MK.toText(s.blocks))}</textarea></div></div>`;
  function docOf(){ const W=DW.win, v=s=>{ const x=W.querySelector(s); return x ? x.value : ''; };
    const doc = { title:v('[data-gdt]').trim(), en:v('[data-gde]').trim(), lead:v('[data-gdl]').trim(),
      sections:[...W.querySelectorAll('[data-gsec]')].map(c=>({no:c.querySelector('[data-gno]').value.trim(), title:c.querySelector('[data-gst]').value.trim(), blocks:GD_MK.toBlocks(c.querySelector('[data-gtx]').value)})) };
    if(W.querySelector('[data-gdo]')){ doc.oath=v('[data-gdo]').trim(); doc.to=v('[data-gdto]').trim(); }
    return doc; }
  const dSnap = () => JSON.stringify(docOf());
  const dDirty = () => DW && DW.win.querySelector('[data-gdsave]').classList.toggle('dirty', dSnap()!==dBase);
  const HELP = () => '<p>본문은 한 칸에 적고, 빈 줄로 덩어리를 나눕니다.</p><ul>'
    + ['<b>## 소제목</b>', '<b>**굵은 줄**</b>', '<b>- 목록</b> · 그 아래 <b>␣␣- 하위 목록</b>', '<b>1. 번호 목록</b>', '<b>&gt; 상자</b> (줄마다)', '<b>※ 작은 글</b>', '<b>| 칸 | 칸 |</b> 표 (첫 줄이 제목)',
       '<b>[방문 정보]</b> 예약의 방문 정보 표', '<b>[사전 답사 신청 링크: 글자]</b>', '<b>[그림: img/gdoc/파일 | 설명]</b>', '<b>[바로가기: 글자 | https://주소 | QR 그림]</b>',
       '<b>{결제기한} {답사기한} {대표번호} {전화시간} {단체명}</b> 은 그때의 값으로 바뀜'].map(x=>`<li>${x}</li>`).join('') + '</ul><p>목록 줄의 「앞말: 뒷말」 은 앞말이 굵게 보입니다.</p>';
  function docPaint(doc){
    const head = `<div class="gdc-f"><label>제목</label><input type="text" class="gam-nmi" data-gdt value="${e(doc.title)}" maxlength="120"></div>`
      + `<div class="gdc-f"><label>영문 제목</label><input type="text" class="gam-nmi" data-gde value="${e(doc.en)}" maxlength="120"></div>`
      + `<div class="gdc-f"><label>머리글</label><textarea class="gam-nmi gdc-tx" data-gdl rows="3">${e(doc.lead)}</textarea></div>`;
    const body = `<div class="gdc-bar"><button type="button" class="btn sm" data-gsadd>＋ 항목</button><button type="button" class="sy-help" data-gdhelp aria-label="본문 적는 법">?</button></div><div class="gdc-list" data-gslist>${(doc.sections||[]).map(secCard).join('')}</div>`;
    const end = 'oath' in DOCDEF(dKind) ? `<div class="gdc-f"><label>서약 글</label><textarea class="gam-nmi gdc-tx" data-gdo rows="4">${e(doc.oath||'')}</textarea></div><div class="gdc-f"><label>받는 곳</label><input type="text" class="gam-nmi" data-gdto value="${e(doc.to||'')}" maxlength="120"></div>` : '';
    const S = [{key:'head', label:'제목 · 머리글', html:head}, {key:'body', label:'본문', html:body}]; if(end) S.push({key:'end', label:'끝맺음', html:end});
    const act = DW ? DW.win.dataset.setOn : '';
    DW = SY.settings({id:'gdDocWin', title:NAME[dKind], top:`<button type="button" class="btn" data-gdreset>처음 글로</button><button type="button" class="btn primary" data-gdsave>저장</button>`, sections:S, active:act||'body'});
    const hb = DW.win.querySelector('[data-gdhelp]'); if(hb && !hb.dataset.wired){ hb.dataset.wired='1'; SY.help(hb, HELP); }
    const L = DW.win.querySelector('[data-gslist]'); SY.sortable(L, {item:'[data-gsec]', handle:'.sy-drag', onEnd:()=>dDirty()}); }
  //  본문 칸은 글 길이만큼 (최대 480 · 넘으면 칸 안에서 스크롤) — 창을 열거나 항목을 바꿀 때 (숨은 항목은 잴 수 없어서)
  const txFit = t => { if(!t.offsetParent) return; t.style.height='auto'; t.style.height=Math.min(t.scrollHeight+2, 480)+'px'; };
  const txFitAll = () => DW && DW.win.querySelectorAll('.gdc-tx').forEach(txFit);
  document.addEventListener('input', ev=>{ if(ev.target.closest && ev.target.closest('#gdDocWin') && ev.target.classList.contains('gdc-tx')) txFit(ev.target); });
  document.addEventListener('click', ev=>{ if(ev.target.closest && ev.target.closest('#gdDocWin .sy-setnav [data-setgo]')) setTimeout(txFitAll); });
  async function docOpen(k){
    try{ await loadCfg(); }catch(x){ toast(failMsg(x)); return; }
    dKind=k; const c=CFG[k]||{}; dAt=String(c.at||''); const doc = c.doc && Array.isArray(c.doc.sections) ? {...DOCDEF(k), ...c.doc} : DOCDEF(k);
    DW=null; docPaint(doc); dBase=dSnap(); dDirty(); DW.open('body'); txFitAll(); }
  async function docSave(reset){
    const b=DW.win.querySelector('[data-gdsave]'), doc=docOf();
    if(!reset){ if(!doc.title){ toast('제목을 넣어 주세요'); return; } if(!doc.sections.length){ toast('본문 항목이 하나도 없습니다'); return; }
      const badImg = doc.sections.some(s=>s.blocks.some(x=>(x.img!=null && !/^img\/gdoc\/[\w.-]{1,80}$/.test(x.img)) || (x.link!=null && !/^https:\/\/\S{3,}$/.test(x.link))));
      if(badImg){ DW.show('body'); toast('그림은 img/gdoc/ 의 파일 · 바로가기는 https:// 주소만 넣을 수 있습니다'); return; } }
    b.disabled=true;
    try{ const r = await SY.call({action:'gdocCfgSet', d:dKind, base:dAt, ...(reset ? {reset:true} : {doc})});
      if(!r || !r.ok) throw Object.assign(new Error((r && r.error) || ''), {code:r && r.error});
      if(r.conflict){ toast(MSG_CONF); return; }
      CFG = r.cfg || CFG; dAt = String((CFG[dKind]||{}).at||'');
      if(reset) docPaint(DOCDEF(dKind));
      dBase=dSnap(); dDirty(); toast(reset ? '처음 글로 되돌렸습니다' : `${GD_DOCS[dKind][0]} 글을 저장했습니다`); }
    catch(x){ toast(x && x.code==='bad_key' ? SY.authFail() : x && x.code==='bad_doc' ? '글을 저장할 수 없습니다. 그림 · 바로가기 주소를 확인해 주세요' : '저장하지 못했습니다'); }
    finally{ b.disabled=false; } }
  document.addEventListener('input', ev=>{ if(ev.target.closest && ev.target.closest('#gdDocWin .sy-setbody')) dDirty(); });
  document.addEventListener('click', ev=>{ const t=ev.target; if(!t.closest || !t.closest('#gdDocWin')) return;
    if(t.closest('[data-gdsave]')){ if(dSnap()===dBase){ DW.close(); return; } docSave(false); return; }
    if(t.closest('[data-gdreset]')){ SY.ask(`${GD_DOCS[dKind][0]} 글을 처음 글로 되돌릴까요? 이미 서명한 서약서는 그때의 글 그대로입니다.`, ()=>docSave(true), '되돌리기'); return; }
    if(t.closest('[data-gsadd]')){ const L=DW.win.querySelector('[data-gslist]'), n=L.querySelectorAll('[data-gsec]').length+1;
      L.insertAdjacentHTML('beforeend', secCard({no:String(n).padStart(2,'0'), title:'', blocks:[]})); L.lastElementChild.querySelector('[data-gst]').focus(); dDirty(); return; }
    if(t.closest('[data-gsdel]')){ const c=t.closest('[data-gsec]'), nm=c.querySelector('[data-gst]').value.trim()||'이 항목';
      SY.ask(`「${e(nm)}」 항목을 뺄까요? 저장해야 고객 화면에 반영됩니다.`, ()=>{ c.remove(); dDirty(); }, '빼기'); return; } });

  // ---------- 톱니 단추 (문서 허브 창 머리줄 · 지금 고른 문서의 설정) ----------
  document.addEventListener('click', ev=>{ if(!ev.target.closest || !ev.target.closest('#gdCfg') || !gdKind) return;
    const k=gdKind; if(k==='apply'){ if(typeof gaMgrOpen==='function') gaMgrOpen('fld'); } else if(k==='visit') visitOpen(); else docOpen(k); });
  window.gdCfgName = k => NAME[k] || '';
})();
