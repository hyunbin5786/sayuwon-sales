// ▣ js/portal/07-mailfwd.js — 첫 화면 「고객 요청 사안」의 메일 포워딩 줄 (2026-12-23 · 메일 포워딩 화면 mailfwd.html · 자료는 js/mailfwdlib.js SY_MF)
//  처리 전인 메일 포워딩 한 줄씩 · 모두에게 보임(고객 요청 사안은 보이는 사람의 제한이 없는 대시보드 · 2026-12-23 운영팀) · 생성일 = 보낸 날 · 오른쪽 = 담당 = 포워딩 대상(누구나 여기서 바꿈 — 메일 포워딩 화면의 대상도 같이 바뀜 · 2026-12-23 운영팀 「고객 요청 사안에서도 · 메일 포워딩에서도 담당 변경」 · 내가 대상이면 초록 · 2026-12-23 운영팀 「포워딩 받는 사람이 담당자로」)
//  앞 체크는 누구나 (2026-12-23 운영팀 「모두가 체크를 할 수 있도록 · 막아둘 필요는 없어」 · 예전에는 포워딩 대상만)
//  이름을 누르면 메일 포워딩 화면의 그 메일(본문 · 누가 처리했나 · mailfwd.html?open=) · 앞 체크 → 「처리 완료할까요?」 → 메일 전체가 처리 완료(d.done[내 이름]) → 모든 대상자의 이 칸에서 빠지고 보낸 사람 화면에 「처리 완료」
//  켜기 · 끄기 · 이름은 고객 요청 사안 › 관리 (commondb rules 의 mailfwd · js/common/06-auto.js SY_AUTO 의 mailfwd 줄)
function mfReqRows(me, mem){
  if(typeof SY_MF==='undefined' || !me || !lastItems || !cmOn('mailfwd')) return [];
  mfSyncSoon(); const R=cmRule('mailfwd'), title=R.title||'메일 포워딩';
  return SY_MF.pending(lastItems, me).map(x=>{ const d=x.d, made=SY.atYmd(d.at||x.r.saved||'')||opsToday(), name=`${title} · ${d.title||'(제목 없음)'}`, T=SY_MF.to(d), mine=T.includes(me);
    const h = `<li class="drec cmx mfx"><label class="cmx-ck" title="체크하면 처리 완료"><input type="checkbox" data-mfck="${esc(x.r.id)}" data-name="${esc(name)}" data-made="${esc(made)}" aria-label="${esc(name)} 처리 완료"></label>`
      + `<a href="mailfwd.html?open=${encodeURIComponent(x.r.id)}" title="${esc(name)} (메일 열기)"><span class="dr-h">${pwSrcTag('mailfwd')}<b>${esc(pwName('mailfwd', name))}</b></span>`
      + `<span class="dr-t cmx-made">생성일 ${esc(SY.dateDisp(made))}</span></a>`
      + ((mem||[]).length ? SY.whoBtn({sel:T, names:[...new Set([...mem, ...T])].sort((a,b)=>a.localeCompare(b,'ko')), def:'담당 없음', need:1, cls:'cmx-who dwho'+(mine ? ' me' : ''), title:'담당 (포워딩 대상) 변경 · '+(T.join(', ')||'없음'), attrs:`data-mfreqwho="${esc(x.r.id)}" aria-label="${esc(name)} 담당"`})
        : `<span class="cmx-who dwho dwho-ro${mine ? ' me' : ''}" title="담당 (포워딩 대상) · ${esc(T.join(', ')||'없음')}">${esc(T.length>1 ? `${T[0]} 외 ${T.length-1}` : (T[0]||'담당 없음'))}</span>`) + `</li>`;
    return {made, at:String(d.at||''), name, h}; }); }
//  나의 할일 › 운영 과업 줄 맞추기 (js/mailfwdlib.js sync · 2026-12-23 운영팀 「담당이 올라가면 나의 할일 › 운영에」) — 고객 요청 사안을 그릴 때마다 잠깐 뒤 · 맞으면 아무것도 안 함
let mfSyncT=0;
function mfSyncSoon(){ clearTimeout(mfSyncT); mfSyncT=setTimeout(async()=>{ const me=(getUser()||{}).name||''; if(!me || !lastItems) return;
  const L=await SY_MF.sync(lastItems, me).catch(()=>[]); if(!L.length) return;
  lastItems=[...lastItems.filter(x=>!L.some(s=>s.id===x.id)), ...L]; renderDash(); }, 400); }
function mfckClose(){ const M=document.getElementById('mfckModal'); if(M){ M.hidden=true; M.innerHTML=''; } document.querySelectorAll('[data-mfck]:checked').forEach(x=>{ x.checked=false; }); }
document.addEventListener('change', e=>{ const t=e.target; if(!t.matches || !t.matches('[data-mfck]') || !t.checked) return;
  let M=document.getElementById('mfckModal'); if(!M){ M=document.createElement('div'); M.id='mfckModal'; M.className='cm-modal'; document.body.appendChild(M); }
  M.dataset.id=t.dataset.mfck;
  M.innerHTML = `<div class="cm-panel cmx-panel" role="dialog" aria-modal="true" aria-labelledby="mfckT" tabindex="-1"><h2 id="mfckT">처리 완료할까요?</h2><button type="button" class="win-x" data-mfckno title="닫기 (Esc)" aria-label="닫기">×</button>`
    + `<p class="cmx-what"><b>${esc(t.dataset.name||'')}</b><span>생성일 ${esc(SY.dateDisp(t.dataset.made||''))}</span></p>`
    + `<p class="err" id="mfckErr"></p><div class="cm-btns win-top"><button type="button" class="btn-sm" id="mfckOk">처리 완료</button></div></div>`;
  M.hidden=false; M.querySelector('.cmx-panel').focus(); });
document.addEventListener('keydown', e=>{ const M=document.getElementById('mfckModal'); if(e.key==='Escape' && M && !M.hidden){ e.preventDefault(); mfckClose(); } });
document.addEventListener('click', async e=>{ const M=document.getElementById('mfckModal'); if(!M || M.hidden || !M.contains(e.target)) return;
  if(e.target===M || e.target.closest('[data-mfckno]')){ mfckClose(); return; }
  const ok=e.target.closest('#mfckOk'); if(!ok) return; const me=(getUser()||{}).name||'', r=(lastItems||[]).find(x=>x.id===M.dataset.id);
  if(!r || !me){ M.querySelector('#mfckErr').textContent='메일을 찾지 못했습니다. 화면을 새로 고쳐 주세요.'; return; }
  ok.disabled=true; ok.textContent='처리하는 중…';
  try{ const s=await SY_MF.setDone(r, me, true); lastItems=[...lastItems.filter(x=>x.id!==s.id), s]; mfckClose(); renderDash(); }
  catch(err){ ok.disabled=false; ok.textContent='처리 완료'; M.querySelector('#mfckErr').textContent = err.code==='bad_key' ? SY.authFail() : '처리하지 못했습니다: '+(err.message||''); } });
// 고객 요청 사안에서 담당(포워딩 대상) 바꾸기 — 메일 포워딩 줄의 d.to 를 바꿈 (그사이 바뀌었으면 최신 줄 위에 다시 · SY_MF.change) · 한 명 이상 (2026-12-23)
document.addEventListener('sy-who', async e=>{ const D=e.detail||{}; if(!D.ds || !D.ds.mfreqwho) return; const me=(getUser()||{}).name||'', to=SY.names(D.list), r=(lastItems||[]).find(x=>x.id===D.ds.mfreqwho);
  if(!r || !to.length){ renderDash(); return; }
  try{ const s=await SY_MF.change(r, j=>{ if(SY.names(j.d.to).join(',')===to.join(',')) return null; j.d.to=to; j.log=[...(j.log||[]), {at:new Date().toISOString(), by:me, what:'포워딩 대상 '+to.join(', ')}].slice(-60); return j; });
    if(s && s.id) lastItems=[...lastItems.filter(x=>x.id!==s.id), s]; if(typeof cmToast==='function') cmToast(`담당을 ${to.join(', ')} 님으로 정했습니다.`); }
  catch(err){ if(typeof cmToast==='function') cmToast(err.code==='bad_key' ? SY.authFail() : '담당을 바꾸지 못했습니다: '+(err.message||'')); }
  renderDash(); });
