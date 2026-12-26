// ▣ js/agency/05-alerts.js — 만료 알림(2달 · 1달 전) · 알림 관리 · 처음 불러오기
  // ---------- 만료 알림 (2026-12-01 운영팀 「기업 프로모션 할인처럼 2달이랑 1달 전 알림」 → 「만료 알림이라고 이름을 바꾸고 promo.html 과 같은 형태로」) ----------
  //  머리줄 「알림 관리」(꺼져 있으면 「알림 관리 · 꺼짐」 · 2026-12-03 이름 · 창 모양을 모든 알림과 같게 css/menu.css .sy-al*) → 창: 알림 켜기 · 횟수(1 ~ 4번) · 횟수만큼 「만료 n달 전」 고르기 · 기본 담당 · 아래에 나갈 알림 목록 — 기업 프로모션 화면의 창과 같은 모양(css/promo.css .pm-al*)
  //  설정 = 공통 업무 설정 줄(commondb · 통화 구분 「공통업무설정」) rules 의 agyear {on, months:'2, 1', owner} — 첫 화면 공통 업무 「관리」의 「협업 여행사 점검」과 같은 값 (js/commonmgr.js · 이름 등 다른 칸은 그대로)
  //  알림 = 고른 해 명단의 여행사마다 협업 끝(그 해 12월 31일)의 n 달 전 · 받는 곳 = 여행사 담당자 → 기본 담당 → 공통 업무 (js/portal.js commonExtra · js/commonmgr.js cmAuto)
  //  목록의 상태: 예정(날이 안 됨) · 나감(날이 된 것 가운데 가장 늦은 것 — 첫 화면에 나오는 것) · 지남(뒤 알림이 나와 안 보임) · 배정 / 끝냄(commondb done.agyear[연도|여행사 id|m달])
  const AW=$('#alWin'), ASv=$('#alSave'), CMID='commondb', CMTYPE='공통업무설정', AL_MAX=11;
  let alItems=[], alOwn='', alBase='';
  const alHist = () => { const it=alItems.find(x=>x.id===CMID && !x.deleted); try{ return JSON.parse((it && it.history)||'{}')||{}; }catch(_){ return {}; } };
  const alRule = h => ((h.rules||[]).find(r=>r.id==='agyear')) || {};
  const alParse = s => [...new Set(String(s||'').split(/[^\d]+/).map(Number).filter(n=>n>0 && n<=AL_MAX))].sort((a,b)=>b-a);
  const alGetM = () => [...document.querySelectorAll('#alMos select')].map(s=>+s.value);
  function alPaintMos(M){ $('#alMos').innerHTML = M.map((n,i)=>`<label><span>${i+1}번째</span><select class="sy-sel" data-mo="${i}">${Array.from({length:AL_MAX},(_,k)=>AL_MAX-k).map(v=>`<option value="${v}"${v===n?' selected':''}>만료 ${v}달 전</option>`).join('')}</select></label>`).join(''); }
  $('#alCnt').addEventListener('change', ()=>{ const c=+$('#alCnt').value, M=alGetM().slice(0,c);
    while(M.length<c){ const lo=Math.min(...M, AL_MAX+1)-1, v=lo>=1 ? lo : [...Array(AL_MAX)].map((_,k)=>k+1).find(x=>!M.includes(x)); M.push(v||1); }   // 더한 칸 = 가장 가까운 것보다 한 달 가까이 · 없으면 비어 있는 가장 가까운 달
    alPaintMos(M); alErr(''); alDirty(); alList(); });
  $('#alMos').addEventListener('change', ()=>{ alErr(''); alDirty(); alList(); });
  const alSnap = () => JSON.stringify([$('#alOn').checked, alParse(alGetM().join(',')).join(','), SY.names(alOwn).join(',')]);
  const alDirty = () => ASv.classList.toggle('dirty', alSnap()!==alBase);
  const alErr = m => { const p=$('#alErr'); p.textContent=m||''; p.hidden=!m; };
  const alPaintOwn = () => { $('#alOwnBox').innerHTML=SY.whoBtn({sel:SY.names(alOwn), names:members, def:'없음', team:1, attrs:'data-alown="1"', cls:'sy-sel'}); };
  function alBtnText(){ const R=alRule(alHist()), b=$('#alertBtn'); SY.bell(b, {off:R.on===false, title:R.on===false ? '만료 알림 (꺼짐)' : `만료 알림 · ${opsAgMonths(R.months).join(' · ')}달 전`}); }   // 종 아이콘 「알림」 · 꺼지면 「알림 · 꺼짐」 (공통 단추 · 헌법 스물둘)
  function alList(){ const h=alHist(), M=alParse(alGetM().join(',')), done=(h.done||{}).agyear||{}, td=opsToday(), on=$('#alOn').checked, end=`${Y}-12-31`;
    const due=M.map(n=>({n, due:opsAddMonths(end, -n)})), live=due.filter(a=>a.due<=td).sort((a,b)=>b.due.localeCompare(a.due))[0];   // live = 첫 화면에 나오는 것 (날이 된 것 가운데 가장 늦은 것)
    const L=on ? AG.listOf(T.data(), Y).filter(r=>String(r.name||'').trim()).flatMap(r=>due.map(a=>({r, ...a}))).sort((a,b)=>a.due.localeCompare(b.due) || line1(a.r.name).localeCompare(line1(b.r.name),'ko')) : [];
    $('#alList').innerHTML = `<thead><tr><th>알림 날짜</th><th>여행사</th><th>알림</th><th>받는 곳</th></tr></thead><tbody>`
      + (L.length ? L.map(a=>{ const d=done[`${Y}|${a.r.id}|m${a.n}`], to=SY.names(a.r.owner).length ? SY.names(a.r.owner) : SY.names(alOwn);
          const who = d ? esc(d.to||'') : (to.length ? esc(to.join(', ')) : '공통 업무'), st = d ? (d.to ? '배정' : '끝냄') : a.due>td ? '예정' : live && live.n===a.n ? '나감' : '지남';
          return `<tr class="${d||st==='지남'?'done':st==='나감'?'now':''}"><td>${esc(SY.dateDisp(a.due))}</td><td>${esc(line1(a.r.name))}</td><td>만료 ${a.n}달 전</td><td>${who}<small>${st}</small></td></tr>`; }).join('')
        : `<tr><td colspan="4" class="empty">${on?'나갈 알림이 없습니다.':'알림이 꺼져 있습니다.'}</td></tr>`) + `</tbody>`; }
  const alClose = async force => { if(!force && !AW.hidden && ASv.classList.contains('dirty') && !(await SY.yes('저장하지 않은 수정이 있습니다. 닫을까요?', '닫기'))) return; AW.hidden=true; };   // 고친 채 닫으면 묻는다 (2026-12-27 QA)
  $('#alertBtn').onclick = async () => { const b=$('#alertBtn'); b.disabled=true; try{ alItems=(await SY.list()).items||[]; }catch(_){} b.disabled=false;
    const R=alRule(alHist()); $('#alOn').checked=R.on!==false; const M0=opsAgMonths(R.months).slice(0,4); $('#alCnt').value=String(M0.length||1); alPaintMos(M0.length ? M0 : [1]); alOwn=String(R.owner||'');
    $('#alTitle').textContent=`알림 관리 · 협업 여행사 만료 · ${Y}년`; alPaintOwn(); alErr(''); alBase=alSnap(); alDirty(); alList(); alBtnText(); SY.setWin(AW, {alerts:'agyear'}); SY.setShow(AW, 'set'); AW.hidden=false; AW.querySelector('.sy-alwin').focus(); };   // 사이드바 설정 창 (헌법 열둘)
  AW.querySelector('.win-x').onclick = () => alClose();   // Esc 는 공통(js/common/24-esc-top.js)이 × 를 누름
  $('#alOn').addEventListener('change', ()=>{ alDirty(); alList(); });
  document.addEventListener('sy-who', e=>{ if(e.detail.ds.alown==null || AW.hidden) return; alOwn=e.detail.list.join(', '); alPaintOwn(); alDirty(); alList(); });
  ASv.onclick = async () => { const on=$('#alOn').checked, raw=alGetM(), M=alParse(raw.join(','));
    if(M.length!==raw.length){ alErr('같은 달을 두 번 골랐습니다.'); return; }
    if(alSnap()===alBase){ alClose(true); return; }
    ASv.disabled=true;
    try{ alItems=(await SY.list()).items||[]; const it=alItems.find(x=>x.id===CMID && !x.deleted), h=alHist(), now=new Date().toISOString(), me=user.name||'';
      const months=M.join(', '), owner=SY.names(alOwn).join(', '), rules=(Array.isArray(h.rules)?h.rules:[]).map(r=>({...r})), i=rules.findIndex(r=>r.id==='agyear');
      const nr={...(i>=0 ? rules[i] : {id:'agyear', sys:1}), on, months, owner}; if(i>=0) rules[i]=nr; else rules.push(nr);
      const what=`협업 여행사 알림 ${on?'켜짐':'꺼짐'} · ${months}달 전 · 기본 담당 ${owner||'없음'} (협업 여행사 화면)`;
      const item={...(it||{}), id:CMID, callType:(it && it.callType)||CMTYPE, saved:(it && it.saved)||now, takenBy:(it && it.takenBy)||me, owner:'', summary:`공통 업무 알림 · ${what}`.slice(0,120),
        history:JSON.stringify({...h, rules, log:[...(h.log||[]), {at:now, by:me, what}].slice(-200)})};
      delete item.date; delete item.org;
      await SY.call({action:'put', item}); try{ SY.live.post({t:'put', item}); }catch(_){}
      const k=alItems.findIndex(x=>x.id===CMID); if(k>=0) alItems[k]=item; else alItems.push(item);
      alClose(true); alBtnText(); toast('저장했습니다.'); }
    catch(e){ alErr(e.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다: '+(e.code||e.message)); }
    finally{ ASv.disabled=false; } };
  if(!GUEST) SY.list().then(j=>{ alItems=j.items||[]; alBtnText(); }).catch(()=>{});   // 머리줄 단추 글자 (꺼져 있으면 「알림 관리 · 꺼짐」)
})();
