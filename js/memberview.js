// ===== 멤버 조회 (memberview.html · 2026-12-04 운영팀 「멤버 편집 말고 조회만 · 모바일 · 로그인 없이」) =====
// 보기만: 이름 · 팀 · 연락처 (사번은 받지도 않음 — 서버 memberDir 가 이름 · 팀 · 연락처만 줌) · 팀별 보기(처음 = 전체) · 찾기(이름 · 연락처 숫자) · 가나다 순
// 고치기 · 추가 · 빼기는 멤버관리(index.html#members · js/portal.js) · 받은 것은 이 브라우저에 기억해 다음에 바로 보임(sy_mv_cache)
(function(){
  const $ = s => document.querySelector(s), esc = SY.esc, CK = 'sy_mv_cache';
  let D = SY.readJSON(CK, null), tf = '';   // D = {teams:[{id, name}], members:[{name, phone, teams:[id]}]} · tf = '' 전체 · '__none' 팀 없음 · 팀 id
  const teamName = id => ((D && D.teams || []).find(t=>t.id===id) || {}).name || '';
  function paintTeams(){ const s=$('#mvTeam'), T=(D && D.teams) || [];
    if(tf && tf!=='__none' && !T.some(t=>t.id===tf)) tf='';
    s.innerHTML = `<option value="">전체</option>${T.map(t=>`<option value="${esc(t.id)}">${esc(t.name)}</option>`).join('')}${T.length ? '<option value="__none">팀 없음</option>' : ''}`; s.value=tf; }
  function paint(){
    if(!D){ $('#mvList').innerHTML = SY.skel('list', 6, {lines:1, label:'멤버 목록을 불러오는 중'}); return; }
    paintTeams();
    const all=D.members || [], q=$('#mvQ').value.trim().toLowerCase().replace(/\s/g,''), qd=q.replace(/\D/g,'');
    const L=all.filter(m=>{ const t=m.teams || []; if(tf==='__none' ? t.length : (tf && !t.includes(tf))) return false;
        return !q || String(m.name||'').toLowerCase().replace(/\s/g,'').includes(q) || (qd.length>=3 && String(m.phone||'').replace(/\D/g,'').includes(qd)); })
      .sort((a,b)=>String(a.name||'').localeCompare(String(b.name||''), 'ko'));
    $('#mvSum').textContent = all.length ? (L.length===all.length ? `${all.length}명` : `${L.length} / ${all.length}명`) : '';
    $('#mvList').innerHTML = L.map(m=>{ const tn=(m.teams||[]).map(teamName).filter(Boolean), ph=String(m.phone||'');
      return `<div class="mv-row"><div class="mv-who"><b>${esc(m.name)}</b>${tn.map(n=>`<span class="mv-team">${esc(n)}</span>`).join('')}</div>`
        + (ph ? `<span class="mv-phs">${ph.split(/\s*,\s*/).filter(Boolean).map(p=>`<a class="mv-ph" href="tel:${esc(p.replace(/[^\d+]/g,''))}">${esc(p)}</a>`).join('')}</span>` : `<span class="mv-ph none">연락처 없음</span>`) + `</div>`; }).join('')   // 연락처 여러 개 = 번호마다 따로 (쉼표 · 2026-12-19)
      || `<p class="mv-empty">${all.length ? '맞는 멤버가 없습니다.' : '멤버가 없습니다.'}</p>`;
  }
  async function load(){ const e=$('#mvErr'); let j=null; try{ j=await SY.callRaw({action:'memberDir'}); }catch(_){ j=null; }
    if(j && j.ok && Array.isArray(j.members)){ D={teams:Array.isArray(j.teams) ? j.teams : [], members:j.members.map(m=>({name:String(m.name||''), phone:String(m.phone||''), teams:Array.isArray(m.teams) ? m.teams : []}))};
      SY.writeJSON(CK, D); e.hidden=true; paint(); return; }
    e.textContent = j && j.error==='bad_action' ? '멤버 조회는 서버를 새 코드로 바꾼 뒤부터 됩니다.' : j && j.error==='bad_key' ? SY.authFail() : '멤버 목록을 받지 못했습니다. 인터넷 연결을 확인하고 다시 열어 주세요.'; e.hidden=false;
    if(j && j.error==='bad_key'){ D=null; SY.writeJSON(CK, null); }   // 로그인이 안 맞으면 기억해 둔 목록도 지움 (2026-12-04 · 로그인한 사람만)
    if(!D) $('#mvList').innerHTML=''; }
  $('#mvTeam').addEventListener('change', e=>{ tf=e.target.value; paint(); });
  $('#mvQ').addEventListener('input', paint);
  paint(); load();
})();
