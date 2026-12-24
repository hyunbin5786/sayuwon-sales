// ▣ js/prep/02-date-state-share.js — 준비할 날짜(맨 위 · 기본 내일) · 이 브라우저 상태 · 팀 공유(날짜마다 공유 기록 한 줄 prepYYYYMMDD)
// ===================== 준비할 날짜 (2026-11-18): 맨 위 · 기본 = 내일 · 엑셀의 방문일이 다르면 팝업 =====================
const tomorrowYmd = () => { const d=new Date(); d.setDate(d.getDate()+1); return SY.ymd(d); };
let prepDate = tomorrowYmd(), dateAuto = true;   // 준비할 날짜 = 늘 내일 (직접 다른 날을 고르기 전까지, 자정이 지나면 저절로 다음 날, 2026-11-19)
function paintPrepDate(){ $('#prepDateTxt').value = SY.dateDisp(prepDate); $('#prepDate').value = prepDate;
  const h=$('#prepDateHint'), mis = state && state.date && state.date!==prepDate;
  h.className = mis ? 'bad' : ''; h.textContent = mis ? `읽어 둔 엑셀은 ${dLab(state.date)} 것입니다 — 파일을 바꿔 주세요` : ''; }
function showDateModal(html){ $('#dmMsg').innerHTML=html; $('#dateModal').hidden=false; setTimeout(()=>$('#dmPick').focus(), 0); }
$('#dmClose').onclick=()=>{ $('#dateModal').hidden=true; };
$('#dmPick').onclick=()=>{ $('#dateModal').hidden=true; $('#file').click(); };
document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !$('#dateModal').hidden) $('#dateModal').hidden=true; });
// 날짜 칸: 누르면 달력, 달력이 열린 뒤 한 번 더 누르면 직접 입력 (다른 화면의 방문일 칸과 같음)
{ const t=$('#prepDateTxt'), p=$('#prepDate'); let pickAt=0;
  t.addEventListener('click', ()=>{ if(!t.readOnly) return; if(Date.now()-pickAt<20000){ t.readOnly=false; t.select(); pickAt=0; return; } pickAt=Date.now(); try{ p.showPicker(); }catch(_){ p.focus(); } });
  const setD = async v => { if(!v || v===prepDate) { paintPrepDate(); return; } dateAuto = v===tomorrowYmd(); await switchDate(v); };   // 달력에서 날짜를 고르면 그날 마지막으로 저장된 기록   // 날짜를 바꾸면 하던 것은 저장, 새 날짜는 빈 화면 (팀이 준비해 둔 것이 있으면 그것, 2026-11-19)
  p.addEventListener('change', ()=>setD(p.value));
  t.addEventListener('blur', ()=>{ if(t.readOnly) return; t.readOnly=true; const v=SY.parseDateText(t.value); if(v) setD(v); else paintPrepDate(); });
  t.addEventListener('keydown', e=>{ if(e.key==='Enter') t.blur(); }); }

// ===================== 상태 (이 브라우저에만 · 새로고침해도 그대로) =====================
const STATE_LS='sayuwon_prep_state';
let state = (()=>{ try{ return fixPpl(JSON.parse(localStorage.getItem(STATE_LS)||'null')); }catch(_){ return null; } })();
const saveState = () => { try{ localStorage.setItem(STATE_LS, JSON.stringify(state)); }catch(_){} sharePush(); };
// ===================== 팀 공유 (2026-11-19): 준비할 날짜마다 공유 기록 한 줄 (id prepYYYYMMDD · 통화 구분 「응대준비」) =====================
// 엑셀 · 고른 줄 · 연결 · 표에서 고친 것 · 연락 체크를 모두 → 누가 열어도 같은 내용. 고칠 때마다 1.5초 뒤 올리고, 30초마다 남이 고친 것을 받아 옴 (마지막에 저장한 것이 이김)
const PREP_ID = d => 'prep'+String(d||'').replace(/\D/g,'');
let pushT=null, lastLocalEdit=0, pushing=false;
const shareSt = (txt, cls) => { const el=$('#shareSt'); if(el){ el.textContent=txt; el.className='share-st '+(cls||''); } };
// 시트 칸 하나는 5만 자까지 → 엑셀 줄을 짧게 (상품 이름은 한 번만 적고 번호로) 2026-11-19
function packState(st){ const P=[], pi=p=>{ let i=P.indexOf(p); if(i<0){ i=P.length; P.push(p); } return i; };
  const R=st.rows.map(x=>[x.id, x.kind||'', x.name||'', x.phone||'', x.items.map(i=>[pi(i.p), i.n]), x.ppl||0, x.pay||'', x.note||'']);
  const o={...st, rows:undefined, pk:2, P, R}; delete o.rows; return o; }
function unpackState(o){ if(!o || o.pk!==2) return o; const st={...o}; delete st.pk; delete st.P; delete st.R;
  st.rows=(o.R||[]).map(a=>({id:a[0], kind:a[1], date:o.date, name:a[2], phone:a[3], items:(a[4]||[]).map(([i,n])=>({p:o.P[i], n})), ppl:a[5], pay:a[6], note:a[7]})); return fixPpl(st); }
function sharePush(){ if(!state || !getKey()) return; lastLocalEdit=Date.now(); clearTimeout(pushT); shareSt('팀에 올리는 중…', 'wait'); pushT=setTimeout(pushNow, 1500); }
async function pushNow(){
  if(!state || !getKey()) return false; while(pushing) await new Promise(ok=>setTimeout(ok, 200)); clearTimeout(pushT); pushT=null;
  pushing=true; const at=new Date().toISOString(), by=user.name||'';
  const st={...state, at, by}, body=JSON.stringify(packState(st));
  if(body.length>48000){ shareSt('너무 커서 팀에 못 올림 (이 PC에만 저장)', 'bad'); pushing=false; return false; }
  try{ await SY.call({action:'put', item:{id:PREP_ID(state.date), callType:'응대준비', saved:at, takenBy:by, owner:by, summary:`다음날 고객 응대 준비 ${state.date} · ${state.rows.length}건 · ${by}`.slice(0,120), history:body}});
    state.at=at; state.by=by; try{ localStorage.setItem(STATE_LS, JSON.stringify(state)); }catch(_){} histAdd(state.date, at);
    shareSt(`팀과 공유됨 · 최종 편집 ${editLab(at)}`, 'ok'); return true; }
  catch(e){ shareSt('팀에 못 올림 — 잠시 뒤 다시 올립니다', 'bad'); pushT=setTimeout(pushNow, 15000); return false; }
  finally{ pushing=false; }
}
// 공유된 것 받아 오기: 이 날짜의 공유 기록이 지금 화면 것보다 새로우면 바꿈 (방금 고치는 중이면 기다림)
async function pullShared(force){
  if(!getKey()) return false;
  const d=prepDate; let j; try{ j=await SY.list(); }catch(_){ return false; }
  noticeFrom(j.items); agencyFrom(j.items); paintHist(j.items);   // 안내 명단 상품 · 지난 기록 목록도
  const r=(j.items||[]).find(x=>x.id===PREP_ID(d)); if(!r){ if(state && state.date===d && (state.rows||[]).length && !state.at) sharePush(); return false; }   // 이 PC에만 있던 그날 내용은 팀에 올림 (지난 기록에도 나오게)
  let st=null; try{ st=unpackState(JSON.parse(r.history||'null')); }catch(_){} if(!st || !Array.isArray(st.rows)) return false;
  const mine = state && state.date===d ? String(state.at||'') : '';
  if(!force && mine && String(st.at||'')<=mine) return false;
  if(!force && (Date.now()-lastLocalEdit<8000 || pushing)) return false;   // 고치는 중
  if(document.activeElement && document.activeElement.closest && document.activeElement.closest('#outBody, #listBody') && !force) return false;
  const was = state && state.date===d && state.at;
  state=st; try{ localStorage.setItem(STATE_LS, JSON.stringify(state)); }catch(_){}
  build(false); paintPrepDate(); if(st.at) histAdd(d, st.at); shareSt(`팀과 공유됨 · 최종 편집 ${editLab(st.at)}`, 'ok');
  if(was && st.by && st.by!==(user.name||'')) toast(`다른 곳에서 고친 내용을 받아 왔습니다 (최종 편집 ${editLab(st.at)}).`);
  return true;
}
setInterval(()=>{ if(!document.hidden) pullShared(); }, 30000);
// 지난 기록 (2026-11-19): 팀이 준비해 둔 날짜(공유 기록 prepYYYYMMDD)를 골라 그날 내용 보기 · 고치기 — 늘 보이게 (없으면 「없음」)
let histItems=[];
function paintHist(items){ if(items) histItems=items.filter(x=>x.callType==='응대준비' && /^prep\d{8}$/.test(x.id||'')).map(x=>({id:x.id, at:x.saved||''}));
  const sel=$('#histSel'); if(!sel) return;
  const ds=histItems.map(x=>{ const d=x.id.slice(4); return {d:`${d.slice(0,4)}-${d.slice(4,6)}-${d.slice(6)}`, at:x.at}; }).sort((a,b)=>b.d.localeCompare(a.d));
  sel.innerHTML = `<option value="">지난 기록 (${ds.length})</option>` + (ds.length ? ds.map(o=>`<option value="${esc(o.d)}"${o.d===prepDate?' selected':''}>${esc(dLab(o.d))}${o.at?` · 최종 편집 ${esc(editLab(o.at))}`:''}</option>`).join('') : '<option value="" disabled>아직 팀에 저장된 날이 없습니다</option>');
  sel.hidden = false; }
const histAdd = (d, at) => { const id=PREP_ID(d); const x=histItems.find(h=>h.id===id); if(x) x.at=at; else histItems.push({id, at}); paintHist(); };
const editLab = iso => { const x=new Date(iso||''); return isNaN(x) ? '' : `${x.getMonth()+1}/${x.getDate()}(${DOW[x.getDay()]}) ${String(x.getHours()).padStart(2,'0')}:${String(x.getMinutes()).padStart(2,'0')}`; };   // 최종 편집 시각 (여러 명이 함께 고치므로 이름 대신, 2026-11-19)
// 준비할 날짜를 바꾸면 (2026-11-19): 하던 날짜는 팀에 저장(이 PC에도 날짜별 사본) → 새 날짜는 팀이 준비해 둔 것이 있으면 그것, 없으면 완전히 빈 화면
const BAK_LS = d => 'sayuwon_prep_bak_'+String(d||'').replace(/\D/g,'');
async function switchDate(v){ if(!v) return false;
  if(state && state.date!==v){ try{ localStorage.setItem(BAK_LS(state.date), JSON.stringify(state)); }catch(_){}
    const done = getKey() ? await pushNow() : false; if(getKey() && !done) toast(`${dLab(state.date)} 내용을 팀에 못 올렸습니다 (이 PC에는 저장해 두었습니다).`); }
  prepDate=v; paintPrepDate(); paintHist();
  if(state && state.date===v) return true;
  if(await pullShared(true)) return true;
  let bak=null; try{ bak=JSON.parse(localStorage.getItem(BAK_LS(v))||'null'); }catch(_){}
  if(bak && bak.date===v && Array.isArray(bak.rows)){ state=bak; try{ localStorage.setItem(STATE_LS, JSON.stringify(state)); }catch(_){} build(false); paintPrepDate(); return true; }   // 팀에 없으면 이 PC 사본
  state=null; rows=[]; try{ localStorage.removeItem(STATE_LS); }catch(_){} render(); shareSt('', ''); return false; }
$('#histSel')?.addEventListener('change', async e=>{ const v=e.target.value; if(!v || v===prepDate && state && state.date===v) return; const ok=await switchDate(v); toast(ok ? `${dLab(v)} 기록을 불러왔습니다.` : '그날 기록을 불러오지 못했습니다.'); });
const keepTomorrow = () => { if(dateAuto && prepDate!==tomorrowYmd()) switchDate(tomorrowYmd()); };   // 켜 둔 채 날짜가 바뀌면 내일로
window.addEventListener('focus', ()=>{ keepTomorrow(); pullShared(); });
setInterval(keepTomorrow, 60000);

