// ▣ js/prep/04-agency-guide-screen.js — 여행사 등록(늘 단체로 들어가는 업체) · 안내 명단(해오름 산책 · 선셋디너 등) · 화면 그리기 · 시작
// ===================== 여행사 등록 (2026-11-19): 아너드처럼 늘 단체로 들어가는 업체 =====================
// ② 「여행사 등록」 → 단체명 · 입장문 · 메모 목록 (팀 공유: 공유 기록 id prepagency). 엑셀을 읽으면 이 목록을 먼저 보고,
// 성명에 등록한 단체명이 들어 있으면 인원과 상관없이 티켓 발권 대상의 단체로 (입장문 기본값 · 메모는 비고에)
const AGENCY_ID='prepagency', AGENCY_LS='sayuwon_prep_agency';
let agencies = (()=>{ try{ return JSON.parse(localStorage.getItem(AGENCY_LS)||'[]')||[]; }catch(_){ return []; } })();
const agencyOf = x => { if(!x) return null; const nm=norm(x.name); return agencies.find(a=>a.name && nm.includes(norm(a.name))) || null; };
function agencyFrom(items){ const r=(items||[]).find(x=>x.id===AGENCY_ID); if(!r) return; try{ const j=JSON.parse(r.history||'{}'); if(Array.isArray(j.list)){ const was=JSON.stringify(agencies); agencies=j.list; try{ localStorage.setItem(AGENCY_LS, JSON.stringify(agencies)); }catch(_){} if(was!==JSON.stringify(agencies) && state) build(false); } }catch(_){} }
let agEdit=[];
function paintAg(){ $('#agBody').innerHTML = agEdit.map((a,i)=>`<tr><td><input data-ag="${i}|name" data-ime="ko" value="${esc(a.name||'')}" placeholder="단체명"></td>`
  + `<td><select class="sy-sel" data-ag="${i}|gate"><option value=""${a.gate?'':' selected'}>미정</option><option${a.gate==='치허문'?' selected':''}>치허문</option><option${a.gate==='곡신문'?' selected':''}>곡신문</option></select></td>`
  + `<td><input data-ag="${i}|time" value="${esc(a.time||'')}" placeholder="--:--" data-tp="1" readonly title="도착시간 (비워 두면 없음)"></td>`
  + `<td class="ag-veh"><label>버스<input data-ag="${i}|bus" value="${esc(a.bus||'')}" inputmode="numeric" placeholder="-">대</label><label>승용<input data-ag="${i}|car" value="${esc(a.car||'')}" inputmode="numeric" placeholder="-">대</label></td>`
  + `<td><input data-ag="${i}|memo" data-ime="ko" value="${esc(a.memo||'')}" placeholder="메모"></td><td><button type="button" class="btn sm" data-agdel="${i}" title="빼기">×</button></td></tr>`).join('')
  || '<tr><td colspan="6" class="hint">등록한 여행사가 없습니다. 「＋ 추가」를 눌러 주세요.</td></tr>'; }
// 2026-12-03 공통 설정 창(사이드바 · 헌법 열둘): 「취소」 → 오른쪽 위 × · 「저장」 = × 왼쪽 · 저장 안 한 수정은 「저장」에 노란 점(헌법 여섯)
let agBase='';
const agDirty = () => $('#agOk').classList.toggle('dirty', JSON.stringify(agEdit)!==agBase);
$('#agBtn').onclick=()=>{ agEdit=agencies.map(a=>({...a})); if(!agEdit.length) agEdit.push({name:'', gate:'', memo:''}); agBase=JSON.stringify(agEdit); paintAg(); agDirty(); SY.setWin($('#agModal')); $('#agModal').hidden=false; setTimeout(()=>$('#agBody input')?.focus(), 0); };
$('#agAdd').onclick=()=>{ agEdit.push({name:'', gate:'', memo:''}); paintAg(); agDirty(); const ins=document.querySelectorAll('#agBody input[data-ag$="|name"]'); ins[ins.length-1]?.focus(); };
$('#agNo').onclick=()=>{ $('#agModal').hidden=true; };
document.addEventListener('input', e=>{ const m=e.target.dataset && e.target.dataset.ag; if(!m) return; const [i,f]=m.split('|'); agEdit[+i][f]=e.target.value; agDirty(); });
document.addEventListener('change', e=>{ const m=e.target.dataset && e.target.dataset.ag; if(!m) return; const [i,f]=m.split('|'); agEdit[+i][f]=e.target.value; agDirty(); });
document.addEventListener('click', e=>{ const d=e.target.closest && e.target.closest('[data-agdel]'); if(d){ agEdit.splice(+d.dataset.agdel,1); paintAg(); agDirty(); } });
document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !$('#agModal').hidden) $('#agModal').hidden=true; });
$('#agOk').onclick=async()=>{
  const num=v=>{ const n=String(v||'').replace(/\D/g,''); return n && +n ? String(+n) : ''; };   // 차량 대수: 숫자만 · 0은 빈칸
  agencies=agEdit.map(a=>({name:String(a.name||'').trim(), gate:a.gate||'', time:fmtT(a.time), bus:num(a.bus), car:num(a.car), memo:String(a.memo||'').trim()})).filter(a=>a.name);   // 도착시간 · 차량 (2026-11-20, 비워 두면 없음)
  try{ localStorage.setItem(AGENCY_LS, JSON.stringify(agencies)); }catch(_){}
  $('#agModal').hidden=true; if(state) build(false); toast(`여행사 ${agencies.length}곳을 저장했습니다.`);
  if(getKey()) try{ await SY.call({action:'put', item:{id:AGENCY_ID, callType:'응대준비설정', saved:new Date().toISOString(), takenBy:user.name||'', owner:user.name||'', summary:`다음날 고객 응대 준비 · 여행사 ${agencies.length}곳`, history:JSON.stringify({list:agencies})}}); }catch(_){ toast('여행사 목록을 팀에 올리지 못했습니다.'); }
};
// ===================== 안내 명단 (2026-11-19): 해오름 산책 · 선셋디너처럼 고객님께 따로 알려야 하는 상품 =====================
// ② 티켓 발권 대상 위에 그날 엑셀의 상품 이름을 모두 띄우고 체크 → 체크한 상품을 예약한 고객을 ③ 표 아래 · 이미지 · 엑셀에 「이름(n명, 전화번호)」
// 기본: 관람만(네이버 포함) · 사담 런치 · 디너 · 몽몽마방 사유의 밥상 · 해오름 산책은 빼고 나머지(관람+식사 중 그 밖 · 선셋 등)는 체크
// 고른 것은 팀 공유(공유 기록 id prepnotice, 모든 날짜 공통) — 한 번 바꾸면 다음 날에도 그대로
const NOTICE_ID='prepnotice', NOTICE_LS='sayuwon_prep_notice';
let noticeSel = (()=>{ try{ return JSON.parse(localStorage.getItem(NOTICE_LS)||'{}')||{}; }catch(_){ return {}; } })();
const noticeDefault = p => { const s=String(p||'');
  if(/네이버/.test(s)) return false;
  if(/^(평일|주말\/공휴일|주말|공휴일)?\s*관람\s*\(/.test(s.replace(/\s/g,' ')) && !/,/.test(s)) return false;   // 관람권만 (9~18 · 13~18 · 학생 등)
  if(/사담\s*(런치|디너)/.test(s) || /몽몽마방\s*사유의\s*밥상/.test(s)) return false;
  if(/해오름/.test(s)) return false;   // 해오름 산책도 기본은 안 나옴 — 고를 때만 (2026-11-19)
  return true; };
const noticeOn = p => noticeSel[p]!=null ? !!noticeSel[p] : noticeDefault(p);
const allProds = () => { const m=new Map(); (state?state.rows:[]).forEach(x=>itemsOf(x).forEach(i=>{ if(i.n>0) m.set(i.p, (m.get(i.p)||0)+i.n); })); return [...m.entries()].sort((a,b)=>String(a[0]).localeCompare(String(b[0]),'ko')); };
// 체크한 상품마다 [상품, 「이름(n명, 전화번호)」 목록]
function noticeLists(){ return allProds().filter(([p])=>noticeOn(p)).map(([p])=>{ const ppl=state.rows.map(x=>{ const n=itemsOf(x).filter(i=>i.p===p).reduce((a,i)=>a+i.n,0); return n ? `${x.name}(${n}명${x.phone?', '+x.phone:''})` : ''; }).filter(Boolean);
  return [p, ppl.join(', ') + (/해오름/.test(p) && ppl.length ? ' · 고객 도착 AM 6:00' : '')]; }).filter(([,t])=>t); }
const noticeLabel = p => String(p).replace(/^(평일|주말\/공휴일)\s*/,'').replace(/^\((.*)\)$/,'$1').replace(/^관람,\s*/,'');   // 「평일(관람, 선셋디너)」 → 「선셋디너」
function noticeBoxHTML(){ const ps=allProds().sort((a,b)=>(noticeOn(b[0])-noticeOn(a[0])) || String(a[0]).localeCompare(String(b[0]),'ko')); if(!ps.length) return '';   // 체크한 것이 위 · 명수는 체크한 것만 (2026-11-19)
  return `<div class="notice-box"><b>안내 명단 상품</b><div class="nb-list">`
    + ps.map(([p,n])=>`<label class="${noticeOn(p)?'on':''}"><input type="checkbox" data-notice="${esc(p)}"${noticeOn(p)?' checked':''}> ${esc(p)}${noticeOn(p)?` <small>${n}명</small>`:''}</label>`).join('') + `</div></div>`; }
async function noticeSave(){ try{ localStorage.setItem(NOTICE_LS, JSON.stringify(noticeSel)); }catch(_){}
  if(!getKey()) return; try{ await SY.call({action:'put', item:{id:NOTICE_ID, callType:'응대준비설정', saved:new Date().toISOString(), takenBy:user.name||'', owner:user.name||'', summary:'다음날 고객 응대 준비 · 안내 명단 상품', history:JSON.stringify({sel:noticeSel})}}); }catch(_){ toast('안내 명단 상품 고른 것을 팀에 올리지 못했습니다.'); } }
function noticeFrom(items){ const r=(items||[]).find(x=>x.id===NOTICE_ID); if(!r) return; try{ const j=JSON.parse(r.history||'{}'); if(j && j.sel){ noticeSel=j.sel; try{ localStorage.setItem(NOTICE_LS, JSON.stringify(noticeSel)); }catch(_){} } }catch(_){} }
document.addEventListener('change', e=>{ const p=e.target.dataset && e.target.dataset.notice; if(p==null) return; noticeSel[p]=e.target.checked; render(); noticeSave(); });
// ===================== 화면 =====================
function render(){
  const s=state; [ '#p2','#p4' ].forEach(id=>$(id).classList.toggle('off', !s)); paintPrepDate();
  $('#noticeBox').innerHTML = s ? noticeBoxHTML() : '';   // 안내 명단 상품 (2026-11-19)
  if(!s){ $('#fileSum').innerHTML=''; $('#listBody').innerHTML=''; $('#outBody').innerHTML=''; $('#outFoot').innerHTML=''; return; }
  const total=s.rows.reduce((a,x)=>a+x.ppl,0), dg=dayGroups();
  $('#fileSum').innerHTML = `<span>파일 <b>${esc(s.file)}</b></span><span>방문일 <b>${esc(dLab(s.date))}</b></span><span>예약 <b>${s.rows.length}</b>건</span><span>방문 인원 <b>${total}</b>명</span>${(m=>m.length ? `<span class="tag warn">⚠ 품목관리에 없는 상품 ${m.length}개: ${m.map(esc).join(' · ')}</span>` : '')(missProds(s))}${(()=>{ const A=askList(s), p=A.filter(o=>(s.ask||{})[o.k]==null).length;   // 인원 확인 표시 (2026-12-17 · 누르면 묻는 창 · 답을 바꿀 때)
    return A.length ? `<button type="button" class="tag vx-tag${p?' warn':''}" id="askBtn" title="0명으로 셀 예약 · 특이사항의 올데이 패키지 · 관람 + 패키지 예약 — 눌러서 인원 확인">${p ? `⚠ 인원 확인 ${p}건` : `인원 확인 ${A.length}건${A.some(o=>!o.ml) ? ` · 넣기 ${A.filter(o=>s.ask[o.k]===true).length}` : ''}`}</button>` : ''; })()}<button class="btn" id="clearBtn" type="button">지우기</button>`;
  askSoon();
  // ② 목록
  // 연결: 「연결 안 함」 하나 + 그날 단체예약 (2026-11-19 · 자동으로 찾기 · 개인으로를 합침). 처음에는 자동으로 찾아 맞는 단체가 있으면 그것이 골라져 있음
  const linkOpts = (k, curId) => `<select class="link-sel sy-sel" data-link="${esc(k)}"><option value="none"${s.link[k]==='none' || !curId?' selected':''}>연결 안 함</option>${dg.map(r=>`<option value="${esc(r.id)}"${(s.link[k]||curId)===r.id?' selected':''}>${esc(r.org||r.contact||'(업체 미정)')} · ${esc(r.people||'')}명</option>`).join('')}</select>`;
  $('#listBody').innerHTML = rows.map(r=>`<tr class="${r.on?'':'dim'}"><td><input type="checkbox" data-sel="${esc(r.key)}"${r.on?' checked':''}></td><td>${r.agency?'<span class="tag ag" title="여행사 등록 목록에 있음">여행사</span>':r.group?'<span class="tag grp">단체</span>':'<span class="tag ind">개인</span>'}${r.missing?'<span class="tag warn" title="단체예약에는 있는데 전산 방문자내역에 없음">전산에 없음</span>':''}</td><td>${esc(r.xname||'-')}</td><td>${esc(r.phone)}</td><td class="num">${r.ppl}</td><td style="white-space:pre-line;font-size:var(--fs-12)">${esc(r.prods)}</td><td>${r.missing?esc(r.name):linkOpts(r.key, r.recId)}</td></tr>`).join('')
    || '<tr><td colspan="7" class="hint" style="text-align:center;padding:14px">기준 이상인 예약이 없습니다.</td></tr>';
  const on=rows.filter(r=>r.on);
  $('#p2Sum').textContent = `${on.length}팀 · ${on.reduce((a,r)=>a+r.ppl,0)}명 · 단체예약 ${dg.length}건 중 연결 ${rows.filter(r=>r.inList && !r.missing).length}${rows.some(r=>r.missing)?` · 전산에 없음 ${rows.filter(r=>r.missing).length}`:''}${groups.length?'':' (단체예약을 아직 못 불러옴)'}`;   // ③ 단체예약 정보 넣기는 없애고 여기에 요약 (2026-11-18)
  // ④ 결과 표 (도착 시간 순)
  const list=on.slice().sort((a,b)=>(toMin(a.time)??9999)-(toMin(b.time)??9999));
  rows.forEach(r=>{ const e=state.edit[r.key]||{}; r.orig.note = String(r.xnote||'').trim() || shortNote(r); r.note = e.note ?? r.orig.note; });   // 비고 = 엑셀의 비고 그대로 (2026-11-24 · 예전엔 간소화한 글). 엑셀 비고가 없는 줄만 간소화한 글(도착시간 · 입장문 · 여행사 메모). 직접 고치면 고친 글 · 이미지 · 엑셀 내보내기도 같은 글
  rows.forEach(r=>{ r._chg=new Set(rowChanges(r).map(c=>c.f)); });   // 저장 안 한 수정 칸 (노란 테두리)
  { const n=rows.reduce((a,r)=>a+r._chg.size,0), b=$('#saveEdits'); if(b){ b.title = n ? `저장 안 한 수정 ${n}건 — 눌러서 저장` : '표에 적힌 내용을 연결된 단체예약에 그대로 올림'; b.classList.toggle('dirty', n>0); } }
  const yy=s.date.slice(2).replace(/-/g,'');
  $('#outHead').innerHTML = `${yy}(${DOW[new Date(s.date+'T00:00').getDay()]||''})<br>${total}명+@`;
  $('#outBody').innerHTML = list.map(r=>`<tr class="${r.inList?'':'new'}">`
    + `<td class="called no-print${(state.edit[r.key]||{}).called?' on':''}"><label title="이 고객에게 연락했는지 (이 브라우저에 기억)"><input type="checkbox" data-call="${esc(r.key)}"${(state.edit[r.key]||{}).called?' checked':''}></label></td>`   // 연락 체크 = 맨 앞 열 (2026-11-19)
    + `<td class="name"><div class="nmw"><input class="nm${r._chg.has('name')?' chg':''}" data-e="${esc(r.key)}|name" value="${esc(r.name)}" data-ime="ko">${r.recId?`<button type="button" class="more no-print" data-open-rec="${esc(r.recId)}" title="자세히 — 다음 탭에 이 단체예약 열기 (단체고객 응대)" aria-label="자세히"><svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M15.5 15.5L21 21" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg></button>`:''}</div></td><td class="num"><input class="pp${r._chg.has('ppl')?' chg':''}" data-e="${esc(r.key)}|ppl" value="${r.ppl}" inputmode="numeric"></td>`
    + `<td><input class="t${r._chg.has('time')?' chg':''}" data-e="${esc(r.key)}|time" data-tp="1" readonly value="${esc(r.time)}" placeholder="${esc(r.timeHint||'시간')}"></td>`
    + `<td><select class="gate ${esc(r.gate||'none')}${r._chg.has('gate')?' chg':''}" data-e="${esc(r.key)}|gate"><option value=""${r.gate?'':' selected'}>미정</option><option${r.gate==='치허문'?' selected':''}>치허문</option><option${r.gate==='곡신문'?' selected':''}>곡신문</option></select></td>`   // 입장문: 관리하는 사람이 고름 (추천 없음, 2026-11-19)
    + `<td class="veh${!r.bus && !r.car ? ' tbd' : ''}"><label>버스<input class="vn${r._chg.has('bus')?' chg':''}" data-e="${esc(r.key)}|bus" value="${esc(r.bus)}" inputmode="numeric" placeholder="-">대</label><label>승용<input class="vn${r._chg.has('car')?' chg':''}" data-e="${esc(r.key)}|car" value="${esc(r.car)}" inputmode="numeric" placeholder="-">대</label></td><td><input class="p${r._chg.has('phone')?' chg':''}" type="tel" data-tel inputmode="tel" data-e="${esc(r.key)}|phone" value="${esc(r.phone)}"></td>`
    + `<td class="note"><textarea class="${r._chg.has('note')?'chg':''}" data-e="${esc(r.key)}|note" rows="1">${esc(r.note)}</textarea></td></tr>`).join('');
  const gSum=list.filter(r=>r.group).reduce((a,r)=>a+r.ppl,0), bus=list.reduce((a,r)=>a+(+r.bus||0),0), ind=total-list.reduce((a,r)=>a+(r.missing?0:r.ppl),0);
  const onsite=list.filter(r=>r.onsitePay || /현장/.test(r.xnote||'')).map(r=>r.name);
  $('#outFoot').innerHTML = `<tr><td class="no-print"></td><td class="g">단체</td><td class="g num">${gSum}</td><td></td><td></td><td class="bus">버스 ${bus}대+</td><td colspan="2" class="ind">개인고객 ${ind}명</td></tr>`
    + `<tr><td class="no-print"></td><td>현장결제건</td><td colspan="6" style="text-align:left">${esc(onsite.join(', ')||'-')}</td></tr>`
    + noticeLists().map(([p,t])=>`<tr class="notice"><td class="no-print"></td><td>${esc(noticeLabel(p))}</td><td colspan="6" style="text-align:left">${esc(t)}</td></tr>`).join('');   // 안내 명단 (고른 상품만 · 해오름 산책도 고를 때만, 2026-11-19)
  $('#p4Sum').textContent = `${list.length}팀 · 치허문 ${list.filter(r=>r.gate==='치허문').length} · 곡신문 ${list.filter(r=>r.gate==='곡신문').length} · 연락 ${list.filter(r=>(s.edit[r.key]||{}).called).length}/${list.length}`;
  document.querySelectorAll('.out textarea').forEach(t=>{ t.style.height='auto'; t.style.height=t.scrollHeight+'px'; });
}
document.addEventListener('change', e=>{ const t=e.target;
  if(t.dataset.sel){ state.sel[t.dataset.sel]=t.checked; saveState(); build(false); return; }
  if(t.dataset.call){ const e=(state.edit[t.dataset.call] ||= {}); if(t.checked) e.called=new Date().toISOString(); else delete e.called; saveState(); render(); return; }   // 연락 체크
  if(t.dataset.link!=null){ const k=t.dataset.link; if(t.value) state.link[k]=t.value; else delete state.link[k]; delete state.edit[k]; saveState(); build(false); return; }
  if(t.id==='minPpl'){ build(true); saveState(); return; }
  if(t.dataset.e){ const [k,f]=t.dataset.e.split('|'); if(f==='bus' || f==='car'){ t.value=t.value.replace(/\D/g,''); if(t.value==='0') t.value=''; }   /* 차량 대수: 숫자만 · 0은 빈칸 */ if(f==='phone') t.value=SY.telBlank(t.value) ? '' : (SY.fmtPhone(t.value)||t.value.trim());   /* 연락처: 010- 만 = 빈 것 (data-tel 공통 처리 · 2026-12-03) */(state.edit[k] ||= {})[f]=t.value; saveState(); if(f==='time' || f==='ppl' || f==='name') build(false); else { const r=rows.find(x=>x.key===k); if(r){ r[f]=t.value; } render(); } scheduleAuto(); }   // 저장 안 한 수정 알림은 표를 다시 계산한 뒤 (2026-11-19)
});
document.addEventListener('input', e=>{ const t=e.target; if(t.tagName==='TEXTAREA' && t.dataset.e){ const [k,f]=t.dataset.e.split('|'); (state.edit[k] ||= {})[f]=t.value; const r=rows.find(x=>x.key===k); if(r) r[f]=t.value; saveState(); scheduleAuto(); t.style.height='auto'; t.style.height=t.scrollHeight+'px'; } });
// 지우기 (2026-11-19): 팀이 함께 쓰는 내용이라 바로 지우지 않고 확인 팝업 → 「지우기」를 한 번 더 눌러야 모두의 화면에서 지움
document.addEventListener('click', e=>{ if(e.target.id==='clearBtn' && state){ $('#clrMsg').innerHTML=`<b>${esc(dLab(state.date))}</b> 엑셀 · 고른 줄 · 표에서 고친 내용 · 연락 체크를 지웁니다.<br>팀이 함께 보는 내용이라 <b>다른 사람 화면에서도 지워집니다.</b> (단체예약에 이미 올린 내용은 그대로)`; $('#clrModal').hidden=false; setTimeout(()=>$('#clrNo').focus(), 0); } });
$('#clrNo').onclick=()=>{ $('#clrModal').hidden=true; };
$('#clrYes').onclick=async()=>{ $('#clrModal').hidden=true; if(!state) return; const d=state.date; clearTimeout(pushT);
  if(getKey()){ try{ await SY.call({action:'del', id:PREP_ID(d)}); }catch(_){ toast('팀 공유 내용을 지우지 못했습니다. 잠시 뒤 다시 해 주세요.'); return; } }
  state=null; rows=[]; try{ localStorage.removeItem(STATE_LS); }catch(_){} render(); shareSt('', ''); toast(`${dLab(d)} 내용을 지웠습니다.`); };
document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !$('#clrModal').hidden) $('#clrModal').hidden=true; });
// 표 내용 (엑셀 · 이미지 공통): 도착 시간 순
function tableData(){ const s=state, list=rows.filter(r=>r.on).sort((a,b)=>(toMin(a.time)??9999)-(toMin(b.time)??9999)), total=s.rows.reduce((a,x)=>a+x.ppl,0);
  const head=[`${s.date.slice(2).replace(/-/g,'')}(${DOW[new Date(s.date+'T00:00').getDay()]}) ${total}명+@`,'인원(명)','도착시간','입장문','차량','연락처','비고'];
  return [head, ...list.map(r=>[r.name, r.ppl, r.time||r.timeHint||'', r.gate||'미정', r.vehicle, r.phone, r.note])]; }
// 엑셀로 내려받기 (예전 표 모양: 머리 초록 · 입장문 색 · 아래 합계)
$('#xlsxBtn').onclick=async()=>{ if(!state || !window.ExcelJS) return; const d=tableData(), wb=new ExcelJS.Workbook(), ws=wb.addWorksheet('다음날 고객 응대');
  ws.columns=[{width:16},{width:6},{width:8},{width:8},{width:7},{width:13},{width:24}];   // 핸드폰에서 보기 좋게 좁게 (비고는 줄바꿈)
  ws.pageSetup={orientation:'portrait', fitToPage:true, fitToWidth:1, fitToHeight:0, paperSize:9};
  d.forEach((r,i)=>{ const row=ws.addRow(r); row.eachCell(c=>{ c.alignment={horizontal:'center', vertical:'middle', wrapText:true}; c.border={top:{style:'thin'},left:{style:'thin'},bottom:{style:'thin'},right:{style:'thin'}}; });
    if(!i) row.eachCell(c=>{ c.font={bold:true, color:{argb:'FFFFFFFF'}}; c.fill={type:'pattern', pattern:'solid', fgColor:{argb:'FF5A6B4F'}}; });
    else { const g=row.getCell(4); g.fill={type:'pattern', pattern:'solid', fgColor:{argb: r[3]==='곡신문' ? 'FFDBE7F7' : 'FFDCEFD8'}}; } });
  const on=rows.filter(r=>r.on), total=state.rows.reduce((a,x)=>a+x.ppl,0), gSum=on.filter(r=>r.group).reduce((a,r)=>a+r.ppl,0), bus=on.reduce((a,r)=>a+(+r.bus||0),0), ind=total-on.reduce((a,r)=>a+(r.missing?0:r.ppl),0);
  const f=ws.addRow(['단체', gSum, '', '', `버스 ${bus}대+`, `개인고객 ${ind}명`, '']); ws.mergeCells(f.number,6,f.number,7);
  [[1,'FFD9EAD3'],[2,'FFD9EAD3'],[5,'FFF6C26B'],[6,'FFFFF200']].forEach(([c,col])=>{ const x=f.getCell(c); x.fill={type:'pattern', pattern:'solid', fgColor:{argb:col}}; x.font={bold:true}; x.alignment={horizontal:'center'}; });
  { const os=rows.filter(r=>r.on && (r.onsitePay || /현장/.test(r.xnote||''))).map(r=>r.name);   // 현장결제건 · 안내 명단 (2026-11-19)
    [['현장결제건', os.join(', ')||'-'], ...noticeLists().map(([p,t])=>[noticeLabel(p), t])].forEach(([l,t])=>{ const x=ws.addRow([l, t]); ws.mergeCells(x.number,2,x.number,7); x.getCell(1).font={bold:true}; x.getCell(1).alignment={vertical:'middle'}; x.getCell(2).alignment={wrapText:true, vertical:'middle'}; }); }
  const buf=await wb.xlsx.writeBuffer(), a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([buf])); a.download=`다음날_고객응대_${state.date.slice(2).replace(/-/g,'')}.xlsx`; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href), 2000); };


// 이미지의 비고 = 간소화 (2026-11-19): 「프로그램 / 현장결제 / 도착시간 입장문」
//  - 도착시간 · 입장문은 꼭 (예: 9시 치허문 · 10:30 곡신문) · 관람만이면 「관람」은 안 씀
//  - 런치 · 디너 · 일출 · 일몰 · 동행도슨트 · PPT세미나 · 자체세미나가 있으면 (상품 이름 · 엑셀 비고에서, 시간 · 괄호 설명은 그대로)
//  - 금액 · 출입구 미정 · 입장 시각 · 마방 식사 · 적은 사람 이름 등은 뺌. 표에서 비고를 직접 고쳤으면 고친 글 그대로
const PROG_RE = /런치|디너|일출|해오름|일몰|선셋|도슨트|세미나|PPT/i;
const shortT = t => { const m=fmtT(t).match(/(\d\d):(\d\d)/); return m ? (m[2]==='00' ? `${+m[1]}시` : `${+m[1]}:${m[2]}`) : String(t||'').trim(); };
// 현장결제 어느 문에서: 엑셀 비고 「현장결제필요합니다.(곡신)」 「현장 결제 (치허문)」 → 현장결제(곡신) · 현장결제(치허). 문이 없으면 현장결제
const onsiteLabel = note => { const m=String(note||'').match(/현장\s*결제[^/()]{0,20}\(\s*(곡신|치허)\s*문?\s*\)/); return m ? `현장결제(${m[1]})` : '현장결제'; };
// 엑셀 비고의 도착 시각 · 입장문: 「11:40 치허문」 「11시40분 곡신문」 → {time:'11:40', gate:'치허문'} (2026-11-21)
const noteArrive = note => { const s=String(note||''), m=s.match(/(\d{1,2})\s*(?::|시)\s*(\d{2})?\s*분?\s*(치허문|곡신문|치허|곡신)/);
  if(m) return { time:`${String(+m[1]).padStart(2,'0')}:${m[2]||'00'}`, gate: /^치허/.test(m[3]) ? '치허문' : '곡신문' };
  const t=s.match(/(\d{1,2}):(\d{2})\s*(?:도착|입장)/); return t ? { time:`${String(+t[1]).padStart(2,'0')}:${t[2]}`, gate:'' } : null; };
const MEAL_ONLY = s => /런치|디너/.test(s) && !/도슨트|세미나|PPT|일출|일몰/i.test(s);   // 식사(상품명)만 적힌 조각: 「런치2부」 「사담 디너」 → 비고에서 뺌
function shortNote(r){
  const out=[], add=s=>{ s=String(s||'').trim(); if(s && !out.some(x=>norm(x)===norm(s))) out.push(s); };
  const clean = s => String(s).replace(/사담\s*/g,'').replace(/런치\s*(\d)\s*부/g,'런치$1부').replace(/해오름\s*산책|해오름/g,'일출').replace(/선셋/g,'일몰').replace(/\s+/g,' ').trim();
  // 상품 이름은 비고에 안 씀 (2026-11-19 · 상품은 ② 티켓 발권 대상에서 담당자가 확인) — 엑셀 비고의 프로그램(금액 칸은 빼고) · 여행사 메모 · 현장결제 · 도착시간 입장문만
  String(r.xnote||'').replace(/\s*\(\s*[가-힣]{2,4}\s*\)\s*$/,'')   // 맨 끝 적은 사람 이름 「(문현빈)」은 뺌
    .split(/\s*\/\s*/).forEach(s=>{ if(PROG_RE.test(s) && !/\d[\d,]*\s*원/.test(s) && !MEAL_ONLY(clean(s))) add(clean(s)); });   // 런치 · 디너(예약 상품명)는 안 씀 (2026-11-20)
  if(r.agMemo) add(r.agMemo);   // 여행사 등록 메모 (2026-11-19)
  if(r.onsitePay || /현장\s*결제/.test(r.xnote||'')) add(onsiteLabel(r.xnote));   // 「현장결제필요합니다.(곡신)」 → 현장결제(곡신) = 곡신문에서 현장결제 (2026-11-21)
  const arrive = r.time ? `${shortT(r.time)} ${r.gate || '입장'}` : (r.gate || '');   // 입장문을 아직 안 골랐으면 「9시 입장」 (2026-11-19)
  // 시간이 적힌 프로그램이 있으면 도착부터 시간 순 (예: 13시 곡신문 / 13:30 동행도슨트 / 15-16시 자체세미나), 없으면 맨 뒤에 도착 (예: 런치1부 / 현장결제 / 10:30 곡신문)
  const startMin = s => { const m=String(s).match(/^(\d{1,2})(?::(\d\d))?(?=시|\s|-|~)/); return m ? +m[1]*60+(+m[2]||0) : null; };
  if(out.some(s=>startMin(s)!=null) && arrive){
    const timed=out.filter(s=>startMin(s)!=null), rest=out.filter(s=>startMin(s)==null);
    return [...rest, ...[arrive, ...timed].sort((a,b)=>(startMin(a)??-1)-(startMin(b)??-1))].join(' / ');
  }
  add(arrive);
  return out.join(' / ');
}
// 이미지로 저장: 핸드폰에서 보기 좋은 좁은 폭(430px)의 표를 화면 밖에 그려 PNG로 (카카오톡으로 보내기 좋게)
$('#pngBtn').onclick=async()=>{
  if(!state || !window.html2canvas){ toast('잠시 뒤 다시 눌러 주세요.'); return; }
  const s=state, list=rows.filter(r=>r.on).sort((a,b)=>(toMin(a.time)??9999)-(toMin(b.time)??9999)), total=s.rows.reduce((a,x)=>a+x.ppl,0);
  const gSum=list.filter(r=>r.group).reduce((a,r)=>a+r.ppl,0), bus=list.reduce((a,r)=>a+(+r.bus||0),0), ind=total-list.reduce((a,r)=>a+(r.missing?0:r.ppl),0);
  const onsite=list.filter(r=>r.onsitePay || /현장/.test(r.xnote||'')).map(r=>r.name);
  const box=$('#shot');
  box.innerHTML = `<div class="sh-h"><b>${esc(dLab(s.date))} 단체현황 · ${list.length}팀</b><span>방문 ${total}명+@</span></div>`
    + `<table><thead><tr><th>단체 · 고객</th><th>인원</th><th>도착</th><th>입장문</th><th>차량</th></tr></thead><tbody>`
    + list.map(r=>`<tr class="${r.inList?'':'new'}"><td class="nm"><b>${esc(r.name)}</b>${r.phone?`<small>${esc(r.phone)}</small>`:''}</td><td class="c">${r.ppl}</td><td class="c">${esc(r.time||r.timeHint||'')}</td><td class="c">${r.gate?`<span class="g ${esc(r.gate)}">${esc(r.gate)}</span>`:'<span class="g tbd">미정</span>'}</td><td class="c">${esc(r.vehicle||'')}</td></tr>`
      + ((n=>n ? `<tr class="nt"><td colspan="5" style="white-space:pre-line">${esc(n)}</td></tr>` : '')(String(r.note??shortNote(r)).trim()))).join('')   // 비고 = 표의 비고 그대로 (직접 고치거나 더한 것도, 2026-11-21)
    + `</tbody></table>`
    + `<div class="sh-f"><span class="g1">단체 ${gSum}명</span><span class="g2">버스 ${bus}대+</span><span class="g3">개인고객 ${ind}명</span></div>`
    + `<div class="sh-n">현장결제건: ${esc(onsite.join(', ')||'-')}</div>`
    + noticeLists().map(([p,t])=>`<div class="sh-n">${esc(noticeLabel(p))}: ${esc(t)}</div>`).join('');
  try{
    const cv=await html2canvas(box, {scale:2, backgroundColor:'#ffffff'});
    const blob=await new Promise(ok=>cv.toBlob(ok, 'image/png')), a=document.createElement('a');
    a.href=URL.createObjectURL(blob); a.download=`다음날_고객응대_${s.date.slice(2).replace(/-/g,'')}.png`; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href), 2000);
    toast('이미지로 저장했습니다.');
  }catch(_){ toast('이미지를 만들지 못했습니다.'); }
};

$("#saveEdits").onclick=onSaveClick;   // ③ 응대 표에서 고친 것 저장 (2026-11-19 · 버튼으로만)

if(state) build(false); else render();
paintHist(); loadGroups();
SY_KIND.load().then(()=>{ if(state && SY_KIND.ready()){ fixPpl(state); build(false); } });   // 품목관리 구분으로 인원 다시 셈 (2026-12-16 · 예전에 넣어 둔 날짜도)
paintPrepDate();
if(state && state.date && state.date!==prepDate){ const d=prepDate; prepDate=state.date; switchDate(d); } else pullShared();   // 어제 것이 남아 있으면: 그것은 저장하고 내일(준비할 날짜)은 빈 화면 (팀이 준비해 둔 것이 있으면 그것)
