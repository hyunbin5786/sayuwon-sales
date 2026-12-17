// ▣ js/personal/06-ment.js — 고객 응대 멘트(찾기 · 체크 → 추후 과업) · 머리줄 「알림」 → 알림 관리 창
// ===== 고객 응대 멘트 (2026-12-05 · 운영팀 「추후과업 아래에 고객 응대 멘트 · 어떤 멘트를 체크하면 바로 추후과업에 반영 · 검색하고 체크 · 1개 이상 · 과업마다 넣을 추후과업은 알림에」) =====
//  목록 = 고객 응대 멘트 화면과 같은 자료(기록 줄 mentdb · 같이 받는 목록에서 읽음 · 멘트 화면에서 고치면 여기에도) · 찾기 칸 + 체크 칸
//  체크 → 이 고객(통화)의 추후 과업 하나 {ment:멘트 id, auto:1, list:'@personal'} · 체크를 풀면 그 멘트의 안 끝난 과업을 뺌 · 체크 상태 = 그 멘트 과업이 이 통화에 있나
//  멘트마다 넣을 과업 = 머리줄 「알림」 창 「멘트 과업」(이름 · 마감 · 담당 — 비우면 「멘트 이름 메시지 전송」 · 그날 · 통화 담당) → 공통 업무 설정 줄 commondb 의 mentTask {멘트 id: {title, due, who}}
//   due = '0' 그날 · '1' · '2' · '3' · '7' 며칠 뒤 · 'v' 방문 일시 · 'v-1' 그 하루 전 (방문 일시가 비면 그날) · 자동 알림 SY_AUTO 'mentask' (꺼 두면 체크해도 과업이 안 생김)
//  통화 안의 과업이라 나의 할일 · 첫 화면에서 누르면 이 고객(personal.html?open=통화 id)으로 감 (헌법 여덟 · 개인고객 과업과 같은 길)
var mentItems = SY.readJSON('sy_ment_cache', null) || [], mentCm = null;   // 멘트 목록(멘트 화면이 이 브라우저에 둔 사본부터) · 공통 업무 설정 줄
function mentRows(all){ const m=(all||[]).find(r=>r && r.id==='mentdb' && !r.deleted); if(m){ try{ const h=JSON.parse(m.history||'{}'); if(Array.isArray(h.items)) mentItems=h.items; }catch(_){} }
  const c=(all||[]).find(r=>r && r.id==='commondb' && !r.deleted); if(c){ mentCm=c; SY_AUTO.isOn('mentask', all); } mentPaint(); }   // isOn(…, all) = 켜기 · 끄기도 새로 읽음
const mentTtl = m => String((m && m.title)||'').replace(/^\s*\[?\s*사유원\s*\]\s*/,'').trim() || '멘트';
const mentDefT = m => mentTtl(m)+' 메시지 전송';   // 과업 이름 기본 = 「멘트 제목 메시지 전송」 (2026-12-05 운영팀 · 예: 사전예약 안내 메시지 전송) — 알림 창에 이름을 적으면 그 이름
const mentCfg = () => { try{ return (JSON.parse((mentCm && mentCm.history)||'{}').mentTask) || {}; }catch(_){ return {}; } };
const mentSubs = a => (Array.isArray(a) ? a : []).map(s=>String(s||'').trim()).filter(Boolean).slice(0, 20);   // 세부 과업 이름들
const MT_DUE = [['0','그날'],['1','다음날'],['2','2일 뒤'],['3','3일 뒤'],['7','7일 뒤'],['v','방문 일시'],['v-1','방문 일시 하루 전']];
const mentAdd = (d, n) => { const x=new Date(d+'T00:00:00'); x.setDate(x.getDate()+n); return ymd(x); };
function mentDue(s){ s=String(s||'0'); const v=/^\d{4}-\d{2}-\d{2}$/.test(String(form.date||'')) ? form.date : '';
  if(s==='v') return v || todayYmd(); if(s==='v-1') return v ? mentAdd(v, -1) : todayYmd();
  return mentAdd(todayYmd(), Math.max(0, parseInt(s, 10)||0)); }
function mentPaint(){ const box=$('#mentList'); if(!box || !mentItems) return;   // 이 파일을 다 읽기 전(첫 그리기)에는 건너뜀 — 아래 맨 끝에서 다시
  const q=SY.key($('#mentQ').value), cfg=mentCfg(), on=new Set((form.tasks||[]).filter(t=>t.ment).map(t=>t.ment));
  const L=mentItems.map((m,i)=>({m,i})).sort((a,b)=>(!!b.m.fav-!!a.m.fav) || a.i-b.i).map(o=>o.m).filter(m=>!q || SY.key(mentTtl(m)+(m.body||'')).includes(q)).filter(m=>on.has(m.id) || !(cfg[m.id]||{}).off);   // 즐겨찾기가 위 (멘트 화면과 같은 순서) · 「추후 과업 만들기」를 끈 멘트는 빠짐(이미 체크된 것만 남김 · 2026-12-05)
  box.innerHTML = L.length ? L.map(m=>`<li${on.has(m.id)?' class="on"':''}><label title="${esc(String(m.body||'').slice(0,300))}"><input type="checkbox" data-mck="${esc(m.id)}"${on.has(m.id)?' checked':''}><span>${esc(mentTtl(m))}</span></label></li>`).join('')
    : `<li class="empty">${q?'찾은 멘트가 없습니다.':'멘트가 없습니다.'}</li>`; }
$('#mentQ').addEventListener('input', mentPaint);
//  멘트 화면에서 더하기 · 지우기 · 순서 · ★ 를 바꾸면: 같은 브라우저의 다른 창이면 바로(멘트 화면이 이 브라우저 사본 sy_ment_cache 를 고침 → storage 이벤트), 다른 컴퓨터면 바뀜 알림(onRev → pull → mentRows) · 창으로 돌아올 때 · 30초마다 (2026-12-05 운영팀 「삭제 · 추가 · 순서도 연동되는지」)
window.addEventListener('storage', e=>{ if(!/(^|:)sy_ment_cache$/.test(String(e.key||''))) return;   // 열쇠 앞에 mock: · test: 가 붙음(js/common.js 칸막이) — 읽기는 SY.readJSON 이 제 것으로
  const v=SY.readJSON('sy_ment_cache', null); if(Array.isArray(v)){ mentItems=v; mentPaint(); if(mentAlW && !mentAlW.root.hidden) mentAlRows(); } });
$('#mentList').addEventListener('change', e=>{ const c=e.target.closest('[data-mck]'); if(!c) return; const id=c.dataset.mck, m=mentItems.find(x=>x.id===id); if(!m) return;
  if(c.checked){
    if(!SY_AUTO.isOn('mentask')){ c.checked=false; toast('고객 응대 멘트 과업 알림이 꺼져 있습니다 (머리줄 「알림」).'); return; }
    const C=mentCfg()[id]||{}; if(C.off){ c.checked=false; toast('추후 과업이 없는 멘트입니다 (머리줄 「알림」 › 「멘트 과업」).'); return; }
    const title=String(C.title||'').trim()||mentDefT(m), due=mentDue(C.due);
    const t={id:SY.newId('m'), title, done:false, memo:'', at:new Date().toISOString(), due, by:user.name||'', auto:1, ment:id, list:SY_AUTO.listOf('mentask')};
    const who=SY.names((C.who||[]).join(', ')); if(who.length) SY.setWho(t, who);
    const subs=mentSubs(C.subs); if(subs.length) t.xsubs=subs.map((s,i)=>({id:'x'+Date.now().toString(36)+i, title:s, done:false}));   // 세부 과업 (2026-12-05) — 과업의 세부 과제 칸 그대로
    form.tasks=form.tasks.filter(x=>!(x.id==='inqcheck' && !x.done && !x.titleSet));   // 저절로 생긴 문의 과업(문의 내용 · 문의 처리 현황 점검)은 뺌 — 끝냈거나 이름을 직접 고친 것은 그대로 (2026-12-05)
    form.tasks.push(t); taskChanged(); toast(`과업 「${title}」 넣었습니다 (마감 ${dLabel(due)}).`);
  } else {
    if(!(form.tasks||[]).some(t=>t.ment===id && !t.done)){ c.checked=true; toast('이미 끝낸 과업이라 그대로 둡니다.'); return; }
    form.tasks=form.tasks.filter(t=>!(t.ment===id && !t.done)); taskChanged(); toast(`「${mentTtl(m)}」 과업을 뺐습니다.`); }
});
// ---- 머리줄 「알림」(「고객 응대 목록」 오른쪽 · 2026-12-17 헌법 서른 — 예전 「＋ 새 응대」 오른쪽) → 알림 관리 창: 켜기 · 끄기 + 멘트 과업 ----
const mentBell = SY.bellBtn({cls:'sy-albtn', title:'개인고객 응대 알림 · 멘트 과업', onClick:()=>mentAlOpen()});
if(user.name) $('#allCallsBtn').after(mentBell);
//  멘트마다 「추후 과업 만들기」 체크를 끄면 off:1 = 추후 과업 없음 → 개인고객 응대의 체크 목록에서 빠짐 (2026-12-05 운영팀 「모든 통화응대가 다 추후과업이 필요한 게 아니야」)
//  「멘트 과업」 = 왼쪽 멘트 찾기 · 목록(넣을 과업 · 마감 · 세부 n 요약) / 오른쪽 고른 멘트의 과업 이름 · 마감 · 담당 · 세부 과업(여럿 · 2026-12-05 운영팀 「멘트 과업에서 세부과업도」)
var mentAlW=null, mentAlBase='', mentAlFrom={}, mentAlDraft={}, mentAlSel='';
const mentNorm = o => { const r={}; Object.keys(o||{}).sort().forEach(k=>{ const c=o[k]||{}, title=String(c.title||'').trim(), due=MT_DUE.some(x=>x[0]===c.due) ? c.due : '0', who=SY.names((c.who||[]).join(', ')), subs=mentSubs(c.subs), off=c.off ? 1 : 0;
  if(off) r[k]={off}; else if(title || due!=='0' || who.length || subs.length) r[k]={title, due, who, subs}; }); return r; };   // off = 추후 과업 없음 (2026-12-05 · 다른 칸은 남기지 않음)
const mentAlSnap = () => JSON.stringify([mentNorm(mentAlDraft), SY_AUTO.switchSnap(mentAlW.root)]);
const mentAlDirty = () => mentAlW.root.querySelector('[data-mtsave]').classList.toggle('dirty', mentAlSnap()!==mentAlBase);
const mentAlD = id => (mentAlDraft[id] ||= {});
const mentAlSum = m => { const C=mentAlDraft[m.id]||{}; if(C.off) return '추후 과업 없음'; const n=mentSubs(C.subs).length, d=(MT_DUE.find(x=>x[0]===(C.due||'0'))||MT_DUE[0])[1];
  return `${String(C.title||'').trim()||mentDefT(m)} ·${d}${n?` · 세부 ${n}`:''}`; };
function mentAlList(){ const W=mentAlW.root, q=SY.key(W.querySelector('[data-mtq]').value);
  const L=mentItems.map((m,i)=>({m,i})).sort((a,b)=>(!!b.m.fav-!!a.m.fav) || a.i-b.i).map(o=>o.m).filter(m=>!q || SY.key(mentTtl(m)+(m.body||'')).includes(q));
  W.querySelector('[data-mtlist]').innerHTML = L.length ? L.map(m=>`<li><button type="button" class="mt-it${m.id===mentAlSel?' on':''}${(mentAlDraft[m.id]||{}).off?' off':''}" data-mtpick="${esc(m.id)}"><b>${esc(mentTtl(m))}</b><small>${esc(mentAlSum(m))}</small></button></li>`).join('')
    : `<li class="empty">${q?'찾은 멘트가 없습니다.':'멘트가 없습니다.'}</li>`; }
function mentAlEd(){ const W=mentAlW.root, box=W.querySelector('[data-mted]'), m=mentItems.find(x=>x.id===mentAlSel);
  if(!m){ box.innerHTML='<p class="empty">멘트를 고르세요.</p>'; return; }
  const C=mentAlDraft[m.id]||{}, d=C.due||'0', id=esc(m.id), names=[...memberNames].sort((a,b)=>a.localeCompare(b,'ko')), subs=Array.isArray(C.subs)?C.subs:[];
  box.innerHTML = `<h3 class="mt-ed-h" title="${esc(String(m.body||'').slice(0,300))}">${esc(mentTtl(m))}</h3>`
    + `<label class="mt-on"><input type="checkbox" data-mton="${id}"${C.off?'':' checked'}><span>추후 과업 만들기</span></label><div class="mt-flds"${C.off?' hidden':''}>`
    + `<label class="mt-f"><span>과업 이름</span><input data-mtt="${id}" data-ime="ko" maxlength="60" autocomplete="off" placeholder="${esc(mentDefT(m))}" value="${esc(C.title||'')}"></label>`
    + `<div class="mt-f2"><label class="mt-f"><span>마감</span><select class="sy-sel" data-mtd="${id}">${MT_DUE.map(([v,l])=>`<option value="${v}"${d===v?' selected':''}>${l}</option>`).join('')}</select></label>`
    + `<div class="mt-f"><span>담당</span>${SY.whoBtn({sel:SY.names((C.who||[]).join(', ')), names, def:'통화 담당', attrs:`data-mtw="${id}" aria-label="과업 담당"`, cls:'sy-sel'})}</div></div>`
    + `<div class="mt-f"><span>세부 과업</span><ul class="mt-subs">${subs.map((s,i)=>`<li><input data-mts="${i}" data-ime="ko" maxlength="60" autocomplete="off" value="${esc(s)}" aria-label="세부 과업 ${i+1}"><button type="button" class="tsub-del" data-mtsdel="${i}" title="세부 과업 빼기" aria-label="세부 과업 빼기">×</button></li>`).join('')}</ul>`
    + `<div class="mt-sadd"><input data-mtsadd data-ime="ko" maxlength="60" autocomplete="off" placeholder="+ 세부 과업 추가 (적고 Enter)"><button type="button" class="btn" data-mtsaddbtn>추가</button></div></div></div>`; }
function mentAlRows(){ if(!mentItems.some(m=>m.id===mentAlSel)) mentAlSel=(mentItems.find(m=>mentAlDraft[m.id])||mentItems[0]||{}).id||''; mentAlList(); mentAlEd(); }
function mentAlSubAdd(){ const R=mentAlW.root, i=R.querySelector('[data-mtsadd]'), v=SY.trimEdge ? SY.trimEdge(i.value) : i.value.trim(); if(!v || !mentAlSel){ i.focus(); return; }
  const C=mentAlD(mentAlSel); C.subs=[...(Array.isArray(C.subs)?C.subs:[]), v]; mentAlEd(); mentAlList(); mentAlDirty(); R.querySelector('[data-mtsadd]').focus(); }
async function mentAlOpen(){ mentBell.disabled=true; let all=null; try{ const j=await SY.list(); all=SY.live && SY.live.apply ? SY.live.apply(j.items||[]) : (j.items||[]); mentRows(all); }catch(_){} mentBell.disabled=false;
  if(!mentAlW){ mentAlW=SY.settings({id:'syMentAl', title:'알림 관리 · 개인고객 응대', alerts:['pcask','mentask'], top:'<button type="button" class="btn primary" data-mtsave>저장</button>',
      sections:[{key:'set', label:'알림 켜기 · 끄기', html:'<div data-mtsw></div>'}, {key:'ment', label:'멘트 과업', html:'<div class="mt-two"><div class="mt-side"><input class="mt-cfg-q" type="search" data-mtq lang="ko" data-ime="ko" placeholder="멘트 찾기" autocomplete="off"><ul class="mt-list" data-mtlist></ul></div><div class="mt-ed" data-mted></div></div>'}]});
    const R=mentAlW.root;
    R.addEventListener('input', e=>{ const t=e.target, ds=t.dataset; if(t.matches('[data-mtq]')){ mentAlList(); return; }
      if(ds.mtt!=null) mentAlD(ds.mtt).title=t.value;
      else if(ds.mts!=null){ const C=mentAlD(mentAlSel); C.subs=[...(Array.isArray(C.subs)?C.subs:[])]; C.subs[+ds.mts]=t.value; }
      else return; mentAlList(); mentAlDirty(); });
    R.addEventListener('change', e=>{ const t=e.target; if(t.dataset.mtd!=null){ mentAlD(t.dataset.mtd).due=t.value; mentAlList(); }
      if(t.dataset.mton!=null){ const C=mentAlD(t.dataset.mton); if(t.checked) delete C.off; else C.off=1; mentAlEd(); mentAlList(); mentAlDirty(); return; } if(t.dataset.mtd!=null || t.matches('[data-asw]')) mentAlDirty(); });
    R.addEventListener('click', e=>{ const p=e.target.closest('[data-mtpick]'); if(p){ mentAlSel=p.dataset.mtpick; mentAlList(); mentAlEd(); return; }
      const x=e.target.closest('[data-mtsdel]'); if(x){ const C=mentAlD(mentAlSel); C.subs=(Array.isArray(C.subs)?C.subs:[]).filter((_,i)=>i!==+x.dataset.mtsdel); mentAlEd(); mentAlList(); mentAlDirty(); return; }
      if(e.target.closest('[data-mtsaddbtn]')) mentAlSubAdd(); });
    R.addEventListener('keydown', e=>{ if(e.key==='Enter' && !e.isComposing && e.target.matches('[data-mtsadd]')){ e.preventDefault(); mentAlSubAdd(); } });
    document.addEventListener('sy-who', e=>{ const id=e.detail.ds.mtw; if(id==null || !mentAlW || mentAlW.root.hidden) return; mentAlD(id).who=e.detail.list.slice(); mentAlEd(); mentAlDirty(); });
    R.querySelector('[data-mtsave]').onclick=mentAlSave; }
  mentAlFrom=mentNorm(mentCfg()); mentAlDraft=JSON.parse(JSON.stringify(mentAlFrom));
  mentAlW.root.querySelector('[data-mtsw]').innerHTML=SY_AUTO.switchHTML(['pcask','mentask'], all);
  mentAlW.root.querySelector('[data-mtq]').value=''; mentAlRows(); mentAlBase=mentAlSnap(); mentAlDirty(); mentAlW.open(mentAlW.win.dataset.setOn||'set'); }
async function mentAlSave(){ const S=mentAlW.root.querySelector('[data-mtsave]'); if(mentAlSnap()===mentAlBase){ toast('바뀐 것이 없습니다.'); return; } S.disabled=true;
  try{ await SY_AUTO.switchSave(mentAlW.root, '개인고객 응대');
    const want=mentNorm(mentAlDraft), ids=[...new Set([...Object.keys(want), ...Object.keys(mentAlFrom)])].filter(k=>JSON.stringify(want[k])!==JSON.stringify(mentAlFrom[k]));
    if(ids.length){   // 고친 멘트만 지금 기록에 덮음 (그사이 다른 사람이 고친 다른 멘트는 그대로)
      const j=await SY.list(), all=SY.live && SY.live.apply ? SY.live.apply(j.items||[]) : (j.items||[]), it=all.find(x=>x.id==='commondb' && !x.deleted)||null;
      let h={}; try{ h=JSON.parse((it && it.history)||'{}')||{}; }catch(_){}
      const mt={...(h.mentTask||{})}; ids.forEach(k=>{ if(want[k]) mt[k]=want[k]; else delete mt[k]; });
      const now=new Date().toISOString(), me=user.name||'', what=`고객 응대 멘트 과업 ${ids.length}개 고침 (개인고객 응대)`;
      const item={...(it||{}), id:'commondb', callType:(it && it.callType)||'공통업무설정', saved:(it && it.saved)||now, takenBy:(it && it.takenBy)||me, owner:'', summary:`공통 업무 알림 · ${what}`.slice(0,120),
        history:JSON.stringify({...h, mentTask:mt, log:[...(Array.isArray(h.log) ? h.log : []), {at:now, by:me, what}].slice(-200)})};
      delete item.date; delete item.org;
      await SY.call({action:'put', item}); try{ SY.live.post({t:'put', item}); }catch(_){} mentCm=item; }
    mentAlFrom=mentNorm(mentCfg()); mentAlDraft=JSON.parse(JSON.stringify(mentAlFrom)); mentAlRows(); mentAlBase=mentAlSnap(); mentAlDirty(); mentPaint();   // 저장해도 창은 그대로 (2026-12-05 운영팀) · 새 기준으로 노란 점 지움
    toast('저장했습니다.'); }
  catch(e){ toast(e && e.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다: '+((e && (e.code||e.message))||'')); }
  finally{ S.disabled=false; } }
mentPaint();   // 첫 그리기 (위의 paintForm 은 이 부분을 읽기 전에 돌아서)
