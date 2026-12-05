// ===== 유류비 지불증 (fuel.html · 2026-12-03 · 테스트에만) — 개인 차량 운행 · 주유 기록과 사람별 잔여량 · 엑셀 내려받기 =====
// 팀이 쓰던 엑셀 「유류비 지불증」(시트 유류대) 양식 그대로:
//   한 줄 = 출장일 · 연비 · 사용자 · 출발지 · 목적지 · 편도 · 이동거리 · 경비(주유 L) · 주유일 · 사용량(L) · 잔여량(L)
//   경비(주유 L) = 올림(이동거리 ÷ 연비) · 잔여량 = 경비 − 사용량 · 위 「유류비 잔여량」 = 사람마다 경비 합 · 사용량 합 · 그 차이
//   이동 기준(연비)은 처음 7.5km/L — 바꾸면 그 뒤에 더하는 줄부터 (줄마다 그때의 연비를 같이 저장)
// 저장: 공유 기록(calls) 한 줄 = 운행 한 건 · 통화 구분 「유류비」 · 수정 기록 칸 {kind:'fuel', d:{…}, log:[…]} · 지우기 = 지운 표시(서버 del)
//   이동 기준 = id fueldb · 통화 구분 「유류비설정」 · {eff, log}
// 주소: ?open=<id> = 그 줄을 바로 엶 · ?open=fuel = 빈 주유 창 · ?open=new&who=이름&date=YYYY-MM-DD&to=목적지&trip=<출장 id> = 그 값으로 채운 새 줄
//   (trip 이 같은 줄이 이미 있으면 새로 만들지 않고 그 줄을 엶 — 근무일정표의 출장 과업이 여기로 이어짐)
(function(){
  const $ = s => document.querySelector(s), esc = SY.esc;
  const user = SY.user() || {}; $('#me').innerHTML = user.name ? `👤 <b>${esc(user.name)}</b>` : '';
  let toastT; const toast = (m, ms=2600) => { const t=$('#toast'); t.textContent=m; t.classList.add('on'); clearTimeout(toastT); toastT=setTimeout(()=>t.classList.remove('on'), ms); };
  const st = (txt, cls) => { const el=$('#st'); el.textContent=txt; el.className='save-st '+(cls||''); };
  const TYPE='유류비', CFG_ID='fueldb', CFG_TYPE='유류비설정', DEF_EFF=7.5, DEF_FROM='사유원';
  const DOW='일월화수목금토';
  const num = v => { const n=parseFloat(String(v==null?'':v).replace(/,/g,'')); return isFinite(n) ? n : 0; };
  const fmt = n => { n=Math.round((+n||0)*10)/10; return n.toLocaleString('ko-KR'); };
  const fuelOf = (dist, eff) => dist>0 && eff>0 ? Math.ceil(Math.round(dist/eff*1e6)/1e6) : 0;   // 엑셀 ROUNDUP(이동거리/연비, 0)
  const dayTxt = v => { if(!v) return ''; const t=new Date(v+'T00:00'); return isNaN(t) ? v : `${v} (${DOW[t.getDay()]})`; };
  const newId = () => Date.now().toString(36)+Math.random().toString(36).slice(2,7);
  const today = () => { const t=new Date(); return `${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,'0')}-${String(t.getDate()).padStart(2,'0')}`; };

  let rows=[], cfg={eff:DEF_EFF, log:[], item:null}, members=[], loaded=false, busy=false, editId=null, base='', mode='trip', TH=null;

  // ---------- 팀 (2026-12-05 운영팀 「유류비 지불도 팀 단위로」 → 같은 날 「팀 명에 대한 드롭다운 · 그 팀이 아닌 사람은 그 팀 엑셀에서 안 보이게」) ----------
  //  줄마다 d.team = 팀 id (새 줄 = 고른 팀 · 「모든 팀 / 팀 없음」을 보고 있으면 사용자와 내가 같이 속한 팀 → 내 첫 팀)
  //  d.team 이 없거나 지운 팀인 예전 줄(팀 단위 전에 적은 것 · 엑셀에서 옮긴 것) = 사용자가 지금 속한 팀으로 셈 · 아무 팀에도 없으면 「팀 없음」
  //  위 「팀」 고르기(#fTeam) = 그 팀의 줄만 (목록 · 잔여량 · 사용자 고르기 · 엑셀) · 처음은 내 첫 팀(팀이 없으면 모든 팀) · 다른 팀 · 팀 없음 · 모든 팀도 고를 수 있음 — 기록은 지우지 않음
  const ALL='*', NONE='-';
  const myTeams = () => TH && user.name ? SY_TEAM.of(TH, user.name) : [];
  const teamIds = th => new Set(th ? SY_TEAM.list(th).map(t=>t.id) : []);
  const rowTeams = d => d.team && teamIds(TH).has(d.team) ? [d.team] : (TH ? SY_TEAM.of(TH, String(d.who||'').trim()) : []);
  const pick = () => $('#fTeam').value || ALL;
  const visible = x => { const t=pick(); if(t===ALL) return true; const T=rowTeams(x.d); return t===NONE ? !T.length : T.includes(t); };
  const vis = () => rows.filter(visible);
  const teamFor = who => { const M=myTeams(), W=TH ? SY_TEAM.of(TH, who) : []; return W.find(id=>M.includes(id)) || M[0] || W[0] || ''; };
  let teamSet=false;   // 처음 한 번만 내 팀으로 맞춤 (그 뒤로는 사람이 고른 팀 그대로)
  function paintTeam(){ const sel=$('#fTeam'), cur=sel.value, T=TH ? SY_TEAM.list(TH) : [], M=myTeams();
    const L=[...T.filter(t=>M.includes(t.id)), ...T.filter(t=>!M.includes(t.id))], none=rows.some(x=>!rowTeams(x.d).length);
    sel.innerHTML = L.map(t=>`<option value="${esc(t.id)}">${esc(t.name||t.id)}</option>`).join('') + (none ? `<option value="${NONE}">팀 없음</option>` : '') + `<option value="${ALL}">모든 팀</option>`;
    const ok = v => [...sel.options].some(o=>o.value===v);
    sel.value = !teamSet && loaded ? (M.find(ok) || ALL) : ok(cur) ? cur : (M.find(ok) || ALL);
    if(loaded) teamSet=true; sel.hidden = !T.length; }
  const teamName = id => id===ALL ? '' : id===NONE ? '팀 없음' : ((TH ? SY_TEAM.list(TH) : []).find(t=>t.id===id)||{}).name || '';
  //  주유만 한 줄 = d.kind 'fuel' (2026-12-05 「＋ 주유」 단추) · 예전 줄은 이동거리 없이 사용량만 있으면 주유
  const kindOf = d => d.kind==='fuel' || (d.kind!=='trip' && !num(d.dist) && num(d.used)>0) ? 'fuel' : 'trip';

  // ---------- 받기 ----------
  const parse = r => { try{ const j=JSON.parse(r.history||'{}'); return j && j.kind==='fuel' && j.d ? j : null; }catch(_){ return null; } };
  function fromItems(items){
    const L=(items||[]).filter(r=>r && !r.deleted);
    const out=L.filter(r=>r.callType===TYPE).map(r=>{ const j=parse(r); return j ? {r, d:j.d, log:Array.isArray(j.log)?j.log:[]} : null; }).filter(Boolean);
    const c=L.find(r=>r.id===CFG_ID); let h=null; try{ h=JSON.parse((c && c.history)||'null'); }catch(_){}
    const tm=L.find(r=>r.id===SY_TEAM.ID); let th=null; try{ th=JSON.parse((tm && tm.history)||'null'); }catch(_){}
    return {th, rows:out, cfg:{eff:num(h && h.eff)||DEF_EFF, log:(h && Array.isArray(h.log))?h.log:[], item:c||null}};
  }
  async function fetchNow(){ const j=await SY.list(); return fromItems(j.items); }
  async function load(){
    if(!loaded){ st('불러오는 중…','wait'); $('#body').innerHTML=`<tr><td colspan="11">${SY.skel('table', 6, {cols:6, label:'유류비 지불증을 불러오는 중'})}</td></tr>`; }
    try{ const r=await fetchNow(); rows=r.rows; cfg=r.cfg; TH=r.th; loaded=true; st('',''); render(); return true; }
    catch(e){ loaded=true; st(e.code==='bad_key' ? SY.authFail() : '불러오지 못함 — 잠시 뒤 다시 열어 주세요', 'bad'); render(); return false; } }
  function loadMembers(){ return SY.call({action:'members'}).then(j=>{ members=[...new Set((j.members||[]).filter(x=>!x.deleted).map(x=>String(x.name||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ko')); }).catch(()=>{}); }

  // ---------- 계산 ----------
  const calc = d => { const eff=num(d.eff)||DEF_EFF, dist=num(d.dist), fuel=fuelOf(dist, eff), used=num(d.used); return {eff, dist, fuel, used, left:fuel-used}; };
  const byDate = (a,b) => String(a.d.date||'').localeCompare(String(b.d.date||'')) || String(a.r.saved||'').localeCompare(String(b.r.saved||''));
  function sums(list){ const m=new Map();
    list.forEach(x=>{ const w=String(x.d.who||'').trim()||'(이름 없음)', c=calc(x.d), s=m.get(w)||{who:w, fuel:0, used:0, first:x.d.date||''}; s.fuel+=c.fuel; s.used+=c.used; if(x.d.date && (!s.first || x.d.date<s.first)) s.first=x.d.date; m.set(w, s); });
    return [...m.values()].sort((a,b)=>String(a.first).localeCompare(String(b.first)) || a.who.localeCompare(b.who,'ko')); }

  // ---------- 그리기 ----------
  const shown = () => { const w=$('#fWho').value, q=$('#q').value.trim().toLowerCase().replace(/\s/g,'');
    return vis().filter(x=>(!w || String(x.d.who||'')===w) && (!q || [x.d.who, x.d.from, x.d.to].join(' ').toLowerCase().replace(/\s/g,'').includes(q))); };
  function paintWho(){ const sel=$('#fWho'), cur=sel.value, names=[...new Set(vis().map(x=>String(x.d.who||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ko'));
    sel.innerHTML='<option value="">사용자 전체</option>'+names.map(n=>`<option${n===cur?' selected':''}>${esc(n)}</option>`).join(''); if(cur && !names.includes(cur)) sel.value=''; }
  function render(){
    $('#effBtn').textContent=`이동 기준 ${fmt(cfg.eff)}km/L`;
    paintTeam(); paintWho();
    const V=vis(), S=sums(V), w=$('#fWho').value;
    $('#sum').innerHTML = !loaded ? SY.skel('table', 3, {cols:4}) : !S.length ? '<p class="fl-empty">기록이 없습니다</p>' :
      `<div class="tw"><table class="fl-s"><thead><tr><th>사용자</th><th class="num">경비(L)</th><th class="num">사용량(L)</th><th class="num">잔여량(L)</th></tr></thead><tbody>${
        S.map(s=>`<tr data-who="${esc(s.who)}"${s.who===w?' class="on"':''} title="이 사용자만 보기"><td>${esc(s.who)}</td><td class="num">${fmt(s.fuel)}</td><td class="num">${fmt(s.used)}</td><td class="num${s.fuel-s.used<0?' minus':''}"><b>${fmt(s.fuel-s.used)}</b></td></tr>`).join('')}</tbody></table></div>`;
    if(!loaded) return;
    const list=shown().sort(byDate).reverse();
    $('#cnt').textContent = V.length ? (list.length===V.length ? `${V.length}건` : `${list.length} / ${V.length}건`) : '';
    const td = (l, v, c) => `<td data-l="${l}"${c?` class="${c}"`:''}>${v}</td>`;
    $('#body').innerHTML = list.length ? list.map(x=>{ const d=x.d, c=calc(d);
      return `<tr data-id="${esc(x.r.id)}">${td('출장일', esc(dayTxt(d.date))+(kindOf(d)==='fuel'?' <small>주유</small>':''), 'c-date')}${td('연비', fmt(c.eff)+'km/L', 'num c-eff')}${td('사용자', `<b>${esc(d.who||'')}</b>`, 'c-who')}${td('출발지', esc(d.from||''))}${td('목적지', esc(d.to||''))}`
        +`${td('편도', d.oneway!==''&&d.oneway!=null ? fmt(num(d.oneway)) : '', 'num')}${td('이동거리', c.dist ? fmt(c.dist)+(d.round?' <small>왕복</small>':'') : '', 'num')}${td('경비(주유 L)', c.fuel ? fmt(c.fuel) : '', 'num')}`
        +`${td('주유일', esc(dayTxt(d.refuel)))}${td('사용량(L)', c.used ? fmt(c.used) : '', 'num')}${td('잔여량(L)', fmt(c.left), 'num'+(c.left<0?' minus':''))}</tr>`; }).join('')
      : `<tr><td colspan="11" class="empty">${V.length ? '찾는 기록이 없습니다' : '기록이 없습니다'}</td></tr>`;
  }

  // ---------- 고치기 창 ----------
  const F = { date:'#eDate', who:'#eWho', from:'#eFrom', to:'#eTo', oneway:'#eOne', dist:'#eDist', refuel:'#eRefuel', used:'#eUsed' };
  const setDate = (sel, v) => { const p=$(sel); p.value=v||''; if(p.__paintBox) p.__paintBox(); };
  const form = () => mode==='fuel' ? { date:$('#eDate').value, who:$('#eWho').value, from:'', to:'', oneway:'', round:false, dist:'', refuel:$('#eDate').value, used:$('#eUsed').value.trim() } : ({ date:$('#eDate').value, who:$('#eWho').value, from:$('#eFrom').value.trim(), to:$('#eTo').value.trim(), oneway:$('#eOne').value.trim(), round:$('#eRound').checked,
    dist:$('#eDist').value.trim(), refuel:$('#eRefuel').value, used:$('#eUsed').value.trim() });
  const snap = () => JSON.stringify(form());
  const effNow = () => { const x=editId && rows.find(r=>r.r.id===editId); return x ? (num(x.d.eff)||DEF_EFF) : cfg.eff; };
  function paintCalc(){ const f=form(), eff=effNow(), fuel=fuelOf(num(f.dist), eff);
    $('#eFuel').textContent = `${fmt(fuel)} L`; $('#eLeft').textContent = `${fmt(fuel-num(f.used))} L`;
    $('#eOk').classList.toggle('dirty', snap()!==base); }
  function whoOptions(cur){ const T=SY.teamPick(cur && !members.includes(cur) ? [...members, cur] : members, cur);   // 기본 = 내 팀 멤버 + 맨 끝 「다른 팀 보기…」 (헌법 스물넷) · 지금 사용자는 멤버에서 빠졌어도 그대로 (예전 기록을 고쳐도 사용자가 바뀌지 않게)
    $('#eWho').innerHTML = (cur ? '' : '<option value="">고르기</option>') + T.names.map(n=>`<option${n===cur?' selected':''}>${esc(n)}</option>`).join('') + T.more; }
  function places(){ const m=new Map(); vis().sort(byDate).forEach(x=>{ [x.d.to, x.d.from].forEach((p, i)=>{ p=String(p||'').trim(); if(p) m.set(p, i===0 && num(x.d.oneway) ? num(x.d.oneway) : (m.get(p)||0)); }); });
    return m; }
  function openEdit(x, pre, kind){ editId = x ? x.r.id : null; mode = x ? kindOf(x.d) : (kind==='fuel' ? 'fuel' : 'trip');
    const d = x ? x.d : {date:today(), who:user.name||'', from:mode==='fuel' ? '' : DEF_FROM, ...(pre||{})};
    $('#eTitle').textContent = (mode==='fuel' ? '주유' : '운행')+(x ? ' 고치기' : ' 추가'); $('#eDateLab').textContent = mode==='fuel' ? '주유일' : '출장일';
    //  운행 = 출발지 · 목적지 · 거리(새 줄은 주유일 · 사용량 없이 — 예전 줄에 값이 있으면 보임) · 주유 = 날짜 · 사용자 · 사용량만
    const hasFuel = !!(x && (d.refuel || num(d.used)));
    document.querySelectorAll('#editModal [data-m]').forEach(el=>{ const m=el.dataset.m; el.hidden = mode==='fuel' ? m!=='used' : (m!=='trip' && !hasFuel); });
    whoOptions(d.who||''); setDate('#eDate', d.date); setDate('#eRefuel', d.refuel);
    $('#eFrom').value=d.from||''; $('#eTo').value=d.to||''; $('#eOne').value=d.oneway==null?'':d.oneway; $('#eDist').value=d.dist==null?'':d.dist; $('#eRound').checked=!!d.round; $('#eUsed').value=d.used==null?'':d.used;
    if(!x && d.to && !d.oneway){ const km=places().get(d.to); if(km){ $('#eOne').value=km; autoDist(); } }
    $('#placeList').innerHTML=[...places().keys()].map(p=>`<option value="${esc(p)}">`).join('');
    $('#eDel').hidden=!x; $('#eBtns').classList.toggle('win-top', !x);
    $('#eErr').textContent=''; base=snap(); paintCalc();
    $('#editModal').hidden=false; $('#editModal .fl-edit').focus();
    const u=new URL(location.href); u.searchParams.set('open', x ? x.r.id : mode==='fuel' ? 'fuel' : 'new'); ['who','date','to','trip'].forEach(k=>{ if(x) u.searchParams.delete(k); }); history.replaceState(null, '', u);
    openEdit.trip = !x && pre && pre.trip ? String(pre.trip) : ''; }
  function closeEdit(force){ if(!force && snap()!==base) return ask('저장하지 않은 수정이 있습니다. 닫을까요?', ()=>closeEdit(true), '닫기');
    $('#editModal').hidden=true; editId=null; const u=new URL(location.href); ['open','who','date','to','trip'].forEach(k=>u.searchParams.delete(k)); history.replaceState(null, '', u); }
  function autoDist(){ const one=num($('#eOne').value); if($('#eOne').value.trim()==='') return; $('#eDist').value = String(Math.round(one*($('#eRound').checked?2:1)*10)/10); }
  $('#eOne').addEventListener('input', ()=>{ autoDist(); paintCalc(); });
  $('#eRound').addEventListener('change', ()=>{ autoDist(); paintCalc(); });
  $('#eTo').addEventListener('change', ()=>{ const km=places().get($('#eTo').value.trim()); if(km && $('#eOne').value.trim()===''){ $('#eOne').value=km; autoDist(); } paintCalc(); });
  ['#eDate','#eWho','#eFrom','#eTo','#eDist','#eRefuel','#eUsed'].forEach(s=>{ $(s).addEventListener('input', paintCalc); $(s).addEventListener('change', paintCalc); });
  // 날짜 칸은 코드가 값을 바꿀 때 이벤트가 없을 수 있어 잠깐마다 점을 다시 봄
  setInterval(()=>{ if(!$('#editModal').hidden) $('#eOk').classList.toggle('dirty', snap()!==base); }, 500);
  $('#eX').onclick = () => closeEdit();
  $('#editModal').addEventListener('mousedown', e=>{ if(e.target.id==='editModal') closeEdit(); });

  async function save(){ if(busy) return; const f=form();
    if(!f.date) return void ($('#eErr').textContent='출장일을 넣어 주세요');
    if(!f.who) return void ($('#eErr').textContent='사용자를 골라 주세요');
    if(mode==='fuel' && !num(f.used)) return void ($('#eErr').textContent='사용량을 넣어 주세요');
    if(!num(f.dist) && !num(f.used)) return void ($('#eErr').textContent='이동거리를 넣어 주세요');
    busy=true; $('#eErr').textContent=''; st('저장 중…','wait');
    try{ const cur=await fetchNow(); const old=editId ? cur.rows.find(x=>x.r.id===editId) : null;
      if(editId && !old) throw Object.assign(new Error('gone'), {code:'gone'});
      const now=new Date().toISOString(), eff = old ? (num(old.d.eff)||DEF_EFF) : cur.cfg.eff;
      const d={...(old?old.d:{}), date:f.date, who:f.who, from:f.from, to:f.to, oneway:f.oneway===''?'':num(f.oneway), round:f.round, dist:f.dist===''?'':num(f.dist), refuel:f.refuel, used:f.used===''?'':num(f.used), eff, kind:mode};
      if(!d.team || !teamIds(cur.th).has(d.team)){ TH=cur.th; const sel=pick(), real=sel!==ALL && sel!==NONE && teamIds(cur.th).has(sel) ? sel : '';   // 팀 (새 줄 = 고른 팀 · 팀이 없던 예전 줄 = 사용자의 지금 팀 — 고쳐도 그 팀에 남게 적어 둠)
        const t = old ? (rowTeams(old.d)[0] || real) : (real || teamFor(d.who)); if(t) d.team=t; }
      if(!old && openEdit.trip) d.trip=openEdit.trip;
      const c=calc(d), what = old ? '고침' : '추가', log=[...(old?old.log:[]), {at:now, by:user.name||'', what}].slice(-60);
      const item={...(old?old.r:{}), id: old ? old.r.id : newId(), callType:TYPE, saved:(old && old.r.saved)||now, takenBy:(old && old.r.takenBy)||user.name||'', owner:d.who,
        summary:`유류비 ${d.date} ${d.who} ${[d.from, d.to].filter(Boolean).join('→')} ${c.dist ? fmt(c.dist)+'km ' : ''}경비 ${fmt(c.fuel)}L${c.used ? ' · 사용 '+fmt(c.used)+'L' : ''}`.slice(0,120),
        history:JSON.stringify({kind:'fuel', d, log})};
      delete item.date; delete item.org;   // 방문일 · 업체 칸은 비워 둠 (단체 화면 예약 현황에 섞이지 않게)
      await SY.call({action:'put', item}); try{ SY.live.post({t:'put', item}); }catch(_){}
      const i=cur.rows.findIndex(x=>x.r.id===item.id), nr={r:item, d, log}; if(i>=0) cur.rows[i]=nr; else cur.rows.push(nr);
      rows=cur.rows; cfg=cur.cfg; TH=cur.th; base=snap(); closeEdit(true); render(); st(`저장됨 ${new Date().toTimeString().slice(0,5)}`, 'ok'); toast('저장했습니다'); }
    catch(e){ st('저장 못 함','bad'); $('#eErr').textContent = e.code==='bad_key' ? SY.authFail() : e.code==='gone' ? '그 사이 다른 곳에서 지워졌습니다' : '저장하지 못했습니다: '+(e.code||e.message); }
    finally{ busy=false; } }
  $('#eOk').onclick = save;
  $('#eDel').onclick = () => { const x=rows.find(r=>r.r.id===editId); if(!x) return;
    ask(`${esc(dayTxt(x.d.date))} · ${esc(x.d.who||'')} · ${esc([x.d.from, x.d.to].filter(Boolean).join(' → '))} 운행을 삭제할까요?`, async ()=>{
      st('삭제 중…','wait');
      try{ await SY.call({action:'del', id:x.r.id}); try{ SY.live.post({t:'del', id:x.r.id}); }catch(_){}
        rows=rows.filter(r=>r.r.id!==x.r.id); closeEdit(true); render(); st('',''); toast('삭제했습니다'); }
      catch(e){ st('삭제 못 함','bad'); toast(e.code==='bad_key' ? SY.authFail() : '삭제하지 못했습니다: '+(e.code||e.message)); } }, '삭제'); };

  // ---------- 확인 창 ----------
  let askFn=null; function ask(html, fn, yes){ $('#askMsg').innerHTML=html; $('#askYes').textContent=yes||'확인'; askFn=fn; $('#askModal').hidden=false; }
  $('#askNo').addEventListener('click', () => { $('#askModal').hidden=true; askFn=null; });
  $('#askYes').addEventListener('click', () => { $('#askModal').hidden=true; const f=askFn; askFn=null; if(f) f(); });

  // ---------- 이동 기준 (연비) ----------
  let effBase='';
  $('#effBtn').onclick = () => { $('#effIn').value=cfg.eff; effBase=$('#effIn').value; $('#effErr').textContent=''; $('#effOk').classList.remove('dirty'); SY.setWin($('#effModal')); $('#effModal').hidden=false; $('#effIn').focus(); };   // 사이드바 설정 창 (헌법 열둘)
  $('#effIn').addEventListener('input', ()=>$('#effOk').classList.toggle('dirty', $('#effIn').value!==effBase));
  const effClose = () => { $('#effModal').hidden=true; };
  $('#effX').onclick = effClose;   // 설정 창은 바깥을 눌러도 닫히지 않음 (헌법 열둘 · × · Esc)
  $('#effOk').onclick = async () => { const v=num($('#effIn').value); if(!(v>0)) return void ($('#effErr').textContent='연비를 넣어 주세요');
    if(busy) return; busy=true; st('저장 중…','wait');
    try{ const cur=await fetchNow(), now=new Date().toISOString(), log=[...cur.cfg.log, {at:now, by:user.name||'', what:`연비 ${fmt(cur.cfg.eff)} → ${fmt(v)}`}].slice(-60);
      const item={...(cur.cfg.item||{}), id:CFG_ID, callType:CFG_TYPE, saved:(cur.cfg.item && cur.cfg.item.saved)||now, takenBy:user.name||'', owner:'', summary:`유류비 이동 기준 ${fmt(v)}km/L`, history:JSON.stringify({eff:v, log})};
      delete item.date; delete item.org;
      await SY.call({action:'put', item}); try{ SY.live.post({t:'put', item}); }catch(_){}
      rows=cur.rows; cfg={eff:v, log, item}; effClose(); render(); st(`저장됨 ${new Date().toTimeString().slice(0,5)}`, 'ok'); }
    catch(e){ st('저장 못 함','bad'); $('#effErr').textContent = e.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다: '+(e.code||e.message); }
    finally{ busy=false; } };

  document.addEventListener('keydown', e=>{ if(e.key!=='Escape') return;
    if(!$('#askModal').hidden){ $('#askNo').click(); return; } if(!$('#effModal').hidden){ effClose(); return; } if(!$('#editModal').hidden) closeEdit(); });

  // ---------- 엑셀 내려받기 (원래 양식 모양 · ExcelJS · 계산 칸은 수식으로) ----------
  const loadJs = (ok, src) => ok() ? Promise.resolve() : new Promise((res, no)=>{ const s=document.createElement('script'); s.src=src; s.onload=res; s.onerror=()=>no(new Error('도구를 불러오지 못했습니다')); document.head.appendChild(s); });
  const saveBlob = (blob, name) => { const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href), 3000); };
  // 엑셀은 CSS 이름을 못 읽음 → css/tokens.css 의 값을 그때 읽어 ARGB 로
  const tok = n => { const v=getComputedStyle(document.documentElement).getPropertyValue(n).trim(); const m=v.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
    if(m){ let h=m[1]; if(h.length===3) h=h.split('').map(c=>c+c).join(''); return 'FF'+h.toUpperCase(); }
    const r=v.match(/rgba?\((\d+)[ ,]+(\d+)[ ,]+(\d+)/); return r ? 'FF'+[r[1],r[2],r[3]].map(x=>(+x).toString(16).padStart(2,'0')).join('').toUpperCase() : 'FFFFFFFF'; };
  $('#xlBtn').onclick = async () => {
    const list=shown().sort(byDate); if(!list.length) return toast('내려받을 기록이 없습니다');
    const b=$('#xlBtn'); b.disabled=true;
    try{ await loadJs(()=>window.ExcelJS, 'https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js');
      const wb=new ExcelJS.Workbook(); wb.calcProperties.fullCalcOnLoad=true;   // 열 때 수식을 다시 셈
      const ws=wb.addWorksheet('유류대', {views:[{state:'frozen', ySplit:10}]});
      const head={argb:tok('--card-2')}, line={style:'thin', color:{argb:tok('--line')}}, box={top:line, left:line, bottom:line, right:line};
      const W={B:12, C:10, D:12, E:20, F:20, G:10, H:12.25, I:16.63, J:12, K:10, L:10, M:10, N:10, O:10, P:10, R:12, S:10};
      Object.entries(W).forEach(([k,w])=>{ ws.getColumn(k).width=w; }); ws.getColumn('A').width=2; ws.getColumn('Q').width=2;
      const put = (ref, v, o) => { const c=ws.getCell(ref); c.value=v; o=o||{}; if(o.b||o.h){ c.font={bold:true}; } if(o.h){ c.fill={type:'pattern', pattern:'solid', fgColor:head}; c.alignment={horizontal:'center', vertical:'middle'}; } if(o.box) c.border=box; if(o.fmt) c.numFmt=o.fmt; if(o.c) c.alignment={horizontal:'center', vertical:'middle'}; return c; };
      // 제목 · 이동 기준
      ws.mergeCells('F2:H4'); put('F2', '유류비 지불증'); ws.getCell('F2').font={bold:true, size:16}; ws.getCell('F2').alignment={horizontal:'center', vertical:'middle'};
      if(teamName(pick())){ put('B7', '◎ 팀', {b:1}); put('C7', teamName(pick())); }   // 어느 팀의 지불증인지
      put('B8', '◎ 이동기준', {b:1}); put('C8', cfg.eff, {fmt:'0.0"km/L"'});
      // 운행 표 (B10 ~)
      const H=['출장일시','연비','사용자','출발지','목적지','편도','이동거리','경비(주유 L)','주유일시','사용량(L)','잔여량(L)'];
      'BCDEFGHIJKL'.split('').forEach((k,i)=>put(k+'10', H[i], {h:1, box:1}));
      const dt = v => { if(!v) return null; const [y,m,d]=v.split('-').map(Number); return new Date(Date.UTC(y, m-1, d)); };
      list.forEach((x, i)=>{ const r=11+i, d=x.d, c=calc(d);
        put('B'+r, dt(d.date), {box:1, fmt:'yyyy-mm-dd', c:1}); put('C'+r, c.eff, {box:1, fmt:'0.0"km/L"', c:1}); put('D'+r, d.who||'', {box:1, c:1});
        put('E'+r, d.from||'', {box:1}); put('F'+r, d.to||'', {box:1});
        put('G'+r, d.oneway===''||d.oneway==null ? null : num(d.oneway), {box:1, c:1}); put('H'+r, d.dist===''||d.dist==null ? null : num(d.dist), {box:1, c:1});
        put('I'+r, {formula:`ROUNDUP(H${r}/C${r},0)`, result:c.fuel}, {box:1, c:1});
        put('J'+r, dt(d.refuel), {box:1, fmt:'yyyy-mm-dd', c:1}); put('K'+r, d.used===''||d.used==null ? null : num(d.used), {box:1, c:1});
        put('L'+r, {formula:`I${r}-K${r}`, result:c.left}, {box:1, c:1}); });
      const last=10+list.length;
      // 유류비 잔여량 (M1 ~ P)
      ws.mergeCells('M1:P1'); put('M1', '유류비 잔여량', {h:1, box:1});
      ['사용자','경비(L)','사용량(L)','잔여량(L)'].forEach((t,i)=>put('MNOP'[i]+'2', t, {h:1, box:1}));
      sums(list).forEach((s, i)=>{ const r=3+i;
        put('M'+r, s.who, {box:1, c:1}); put('N'+r, {formula:`SUMIF($D$11:$D$${last},$M${r},$I$11:$I$${last})`, result:s.fuel}, {box:1, c:1});
        put('O'+r, {formula:`SUMIF($D$11:$D$${last},$M${r},$K$11:$K$${last})`, result:s.used}, {box:1, c:1}); put('P'+r, {formula:`N${r}-O${r}`, result:s.fuel-s.used}, {box:1, c:1, b:1}); });
      // 구분 · 편도거리 (자주 가는 곳 · R2 ~)
      const cnt=new Map(); list.forEach(x=>{ const p=String(x.d.to||'').trim(), km=num(x.d.oneway); if(p && km){ const o=cnt.get(p)||{n:0, km}; o.n++; o.km=km; cnt.set(p, o); } });
      const top=[...cnt.entries()].sort((a,b)=>b[1].n-a[1].n).slice(0,12);
      if(top.length){ put('R2', '구분', {h:1, box:1}); put('S2', '편도거리', {h:1, box:1}); top.forEach(([p,o], i)=>{ put('R'+(3+i), p, {box:1}); put('S'+(3+i), o.km, {box:1, fmt:'0.0#"km"', c:1}); }); }
      saveBlob(new Blob([await wb.xlsx.writeBuffer()], {type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}), `유류비지불증_${teamName(pick()) ? teamName(pick()).replace(/[\\/:*?"<>|\s]+/g,'')+'_' : ''}${today()}.xlsx`);
      toast('엑셀을 내려받았습니다'); }
    catch(e){ toast('내려받지 못했습니다: '+(e.message||e)); }
    finally{ b.disabled=false; } };

  // ---------- 나머지 ----------
  $('#addBtn').onclick = () => openEdit(null);
  $('#fuelBtn').onclick = () => openEdit(null, null, 'fuel');
  $('#body').addEventListener('click', e=>{ const tr=e.target.closest('tr[data-id]'); if(!tr) return; const x=rows.find(r=>r.r.id===tr.dataset.id); if(x) openEdit(x); });
  $('#sum').addEventListener('click', e=>{ const tr=e.target.closest('tr[data-who]'); if(!tr) return; const s=$('#fWho'); s.value = s.value===tr.dataset.who ? '' : tr.dataset.who; render(); });
  $('#fWho').addEventListener('change', render); $('#fTeam').addEventListener('change', ()=>{ $('#fWho').value=''; render(); }); $('#q').addEventListener('input', render);
  try{ SY.live.onRev(()=>{ if($('#editModal').hidden && !busy) load(); }); }catch(_){}
  // 머리줄(초록 띠) 높이 → --fl-hd: 넓은 PC 에서 본문이 그 아래 화면 높이에 딱 맞게 (css/fuel.css · 글자 크기 · 폭이 바뀌어도)
  { const hd=document.querySelector('body > header'), set=()=>document.documentElement.style.setProperty('--fl-hd', (hd ? hd.offsetHeight : 0)+'px');
    set(); addEventListener('resize', set); try{ if(hd) new ResizeObserver(set).observe(hd); }catch(_){} }

  render();
  Promise.all([load(), loadMembers()]).then(([ok])=>{ if(!ok) return; const p=new URLSearchParams(location.search), open=p.get('open'); if(!open) return;
    if(open==='fuel') return openEdit(null, null, 'fuel');
    if(open==='new'){ const trip=p.get('trip')||''; const had=trip && rows.find(x=>String(x.d.trip||'')===trip);
      if(had) return openEdit(had);
      const pre={}; ['who','date','to','trip'].forEach(k=>{ const v=(p.get(k)||'').trim(); if(v) pre[k]=v; }); if(pre.date && !/^\d{4}-\d{2}-\d{2}$/.test(pre.date)) delete pre.date;
      return openEdit(null, pre); }
    const x=rows.find(r=>r.r.id===open); if(x) openEdit(x); else toast('그 운행 기록을 찾지 못했습니다'); });
})();
