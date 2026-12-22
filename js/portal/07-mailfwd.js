// ▣ js/portal/07-mailfwd.js — 첫 화면 「고객 요청 사안」의 메일 포워딩 줄 (2026-12-23 · 메일 포워딩 화면 mailfwd.html · 자료는 js/mailfwdlib.js SY_MF)
//  나에게 온 메일 포워딩 가운데 아직 아무도 처리하지 않은 것만 한 줄씩 (다른 사람에게는 안 보임) · 생성일 = 보낸 날 · 오른쪽 = 보낸 사람(바꿀 수 없음)
//  이름을 누르면 메일 포워딩 화면의 그 메일(본문 · 누가 처리했나 · mailfwd.html?open=) · 앞 체크 → 「처리 완료할까요?」 → 메일 전체가 처리 완료(d.done[내 이름]) → 모든 대상자의 이 칸에서 빠지고 보낸 사람 화면에 「처리 완료」
//  켜기 · 끄기 · 이름은 고객 요청 사안 › 관리 (commondb rules 의 mailfwd · js/common/06-auto.js SY_AUTO 의 mailfwd 줄)
function mfReqRows(me){
  if(typeof SY_MF==='undefined' || !me || !lastItems || !cmOn('mailfwd')) return [];
  const R=cmRule('mailfwd'), title=R.title||'메일 포워딩';
  return SY_MF.pending(lastItems, me).map(x=>{ const d=x.d, made=SY.atYmd(d.at||x.r.saved||'')||opsToday(), name=`${title} · ${d.title||'(제목 없음)'}`;
    const h = `<li class="drec cmx mfx"><label class="cmx-ck" title="체크하면 처리 완료"><input type="checkbox" data-mfck="${esc(x.r.id)}" data-name="${esc(name)}" data-made="${esc(made)}" aria-label="${esc(name)} 처리 완료"></label>`
      + `<a href="mailfwd.html?open=${encodeURIComponent(x.r.id)}" title="${esc(name)} (메일 열기)"><span class="dr-h">${SY_AUTO.tag('mailfwd')}<b>${esc(name)}</b></span>`
      + `<span class="dr-t cmx-made">생성일 ${esc(SY.dateDisp(made))}</span></a>`
      + `<span class="cmx-who dwho dwho-ro${d.by===me ? ' me' : ''}" title="보낸 사람">${esc(d.by||'')}</span></li>`;
    return {made, at:String(d.at||''), name, h}; }); }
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
