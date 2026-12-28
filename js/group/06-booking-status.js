// ▣ js/group/06-booking-status.js — 그날 예약 현황 · 삭제된 단체 예약 · 예약 목록(몽몽마방 · 대관 · 도슨트 · 프로그램 · 음료쿠폰 = 예약 현황 공유 화면) · 직접 추가 · 찾기
// ===================== 그날 예약 현황 (식사·프로그램) =====================
const INFO_OF = k => isSub(k) ? null : OPT[GROUP_OF[k]]?.id || null;   // sadam · mabang · prog
let curInfoKey = null;
const numOf = v => { const s=String(v||'').trim(); return /^\d+(\s*\+\s*\d+)*\s*명?$/.test(s) ? s.match(/\d+/g).reduce((a,x)=>a+(+x),0) : 0; };   // 인원만 더함 (10:30 같은 시간은 제외)
function sameDay(){ return cache.filter(r=>r.date===rec.date && r.id!==editingId && r.callType!=="개인고객" && r.id!==MBDB_ID); }
// 관리자 사이트(admin.sayuwon.com) 사담·마방 현황: 서버(cloudflare/worker.js 의 syncAdmin)가 15분마다 가져와 둔 것
const ADMIN_SLOT = { sadam1:['L1','사담 런치1부'], sadam2:['L2','사담 런치2부'], sadamD:['D','사담 디너'], mabangL:['MB','마방 사유의 밥상'] };
const fmtAgo = s => { if(!s) return ''; const m=Math.round((Date.now()-new Date(s))/60000); return m<1?'방금':m<60?`${m}분 전`:`${Math.round(m/60)}시간 전`; };
function renderInfo(k){
  curInfoKey = k || null;
  document.querySelectorAll('#form .f.hot').forEach(w=>w.classList.remove('hot'));
  if(k) document.getElementById('w_'+k)?.classList.add('hot');
  Object.values(OPT).map(o=>o.id).forEach(box=>{
    const el=document.getElementById('info_'+box); if(!el) return;
    if(!rec.date){ el.innerHTML='<span class="none">방문일을 넣으면 그날 예약 현황이 여기에 보입니다.</span>'; return; }
    const day=sameDay(); const keys=FIELDS.filter(f=>INFO_OF(f[1])===box && !MB_INFO_SKIP.has(f[1])).map(f=>f[1]);
    if(k && INFO_OF(k)===box && !MB_INFO_SKIP.has(k)){
      const hits=day.filter(r=>r[k]);
      const tot=hits.reduce((s,r)=>s+numOf(r[k]),0);
      el.innerHTML = `<b>${dateLabel(rec.date)} ${LABEL[k]}</b> · ${hits.length? `이미 ${hits.length}건${tot?`, ${tot}${UNIT(k)}`:''}` : '<span class="none">다른 예약 없음</span>'}`
        + (hits.length? `<ul>${hits.map(r=>`<li>${esc(r.org||r.contact||'(업체 미정)')} · ${esc(r[k])}${/^\d+$/.test(r[k])?UNIT(k):''}${r.owner?` · ${esc(r.owner)}`:''}</li>`).join('')}</ul>` : '')
        ;
    } else {
      const parts=keys.map(key=>{ const hits=day.filter(r=>r[key]); if(!hits.length) return ''; const tot=hits.reduce((s,r)=>s+numOf(r[key]),0); return `${LABEL[key]} ${hits.length}건${tot?`(${tot}${UNIT(key)})`:''}`; }).filter(Boolean);
      el.innerHTML = `<b>${dateLabel(rec.date)} ${Object.values(OPT).find(o=>o.id===box).title} 예약 현황</b> · ` + (parts.length? esc(parts.join(' · ')) : '<span class="none">다른 예약 없음</span>') + ' <span class="none">(칸에 커서를 두면 업체별로 보입니다)</span>';
    }
  });
  renderDayAll();
}

// ===================== 예약 현황 (방문일 하루): 단체 · 몽몽마방 · 사담 =====================
// 단체 = 이 시스템의 다른 단체 예약 · 몽몽마방 = '몽몽마방 예약 목록'(NAS 엑셀 몽몽마방 예약 탭을 붙여 넣은 것) · 사담 = 예약 전산에서 확인
// 몽몽마방 예약 목록은 공유 기록(서버 DB 의 calls 표)에 한 줄(id mabangdb, 통화 구분 '몽몽마방예약')로 저장: 수정 기록 칸에 {rows:[{d,t,n,p,m}], at, by}
var MBDB_ID='mabangdb', MBDB_TYPE='몽몽마방예약';   // var: sameDay가 먼저 불려도 되게
function mbDb(){ const r=cache.find(x=>x.id===MBDB_ID); let j={}; try{ j=JSON.parse((r&&r.history)||'{}')||{}; }catch(_){} return { rows:Array.isArray(j.rows)?j.rows:[], at:j.at||'', by:j.by||'' }; }
const mbDbOn = d => mbDb().rows.filter(x=>x.d===d).sort((a,b)=>String(a.t).localeCompare(String(b.t)));
// 대관 · 도슨트 · 프로그램 현황: 예약접수가 된 단체 예약에서 자동으로 (저장된 예약 + 지금 화면의 예약)
//  대관 = 차방 대관(몽몽차방) · 당두봉갈 대관 / 도슨트 = 동행 도슨트(동행) · 세미나 도슨트(PPT) · 이름에 도슨트가 들어간 추가 프로그램 / 프로그램 = 그 밖의 개별 · 시간 프로그램
const RENT_PLACE = { chabang:'몽몽차방', dangdu:'당두봉갈' }, DOCENT_KIND = { donghaeng:'동행', seminar:'PPT', seminar2:'PPT' };
const isCoupon = k => /음료쿠폰/.test(LABEL[k]||'') || /음료쿠폰/.test(PROG_SRC[k]||'');   // 음료쿠폰(가가빈빈 · 몽몽차방)
const bookCat = k => RENT_PLACE[k] ? 'rent' : (DOCENT_KIND[k] || isDocent(LABEL[k])) ? 'docent' : isCoupon(k) ? 'coupon' : 'prog';
const BOOK_CATS = { rent:'대관', docent:'도슨트', prog:'프로그램', coupon:'음료쿠폰' };
function bookRows(withMe){ try{ return bookRows0(withMe); }catch(_){ return []; } }   // 초기화 중(아래 정의 전)에 불려도 되게
// withMe: 예약 목록 창 · 내 일정 출력은 지금 열어 둔 예약도 (화면의 값으로, 줄 바탕 노랗게 · 2026-11-23: 열어 둔 예약이 도슨트 명단에서 사라지던 것)
//         그날 건수 · 「다른 예약 n건」은 예전처럼 다른 예약만
function bookRows0(withMe){
  const out=[];
  const recs = (cache||[]).filter(r=>isGroupRec(r) && r.id!==editingId && r.date && isBooked(stageOfRec(r))).map(r=>({r, x:xOf(r)}));
  if(withMe && !BOOK_ONLY && rec && rec.date && isBooked(effStage(rec))) recs.push({r:{id:editingId||''}, x:rec, me:true});
  recs.forEach(({r,x,me})=>{
    const notes = Object.fromEntries(String(x.inotes||'').split(/\s*;\s*/).map(s=>{ const i=s.indexOf('='); return i>0 ? [s.slice(0,i).trim(), s.slice(i+1).trim()] : null; }).filter(Boolean));
    PROG_KEYS().forEach(k=>{ const v=x[k]; if(!v) return; const cat=bookCat(k), unit=UNIT(k);
      out.push({ cat, id:r.id, me:!!me, d:x.date, org:x.org||x.contact||'(업체 미정)', ct:contactLabel(x),   /* ct = 고객 쪽 담당자 이름(전화번호) — 음료쿠폰 예약 목록 이미지가 씀 (2026-12-14) */
        ppl: (cat==='prog' || cat==='coupon') && unit!=='시간' ? (numOf(v)||numOf(x.people)) : numOf(x.people),
        hrs: unit==='시간' ? ((k===DH_KEY ? dhEach(x) : numOf(v))||1) : 0, place:RENT_PLACE[k]||x['plc_'+k]||'', kind:DOCENT_KIND[k]||(cat==='docent'?LABEL[k]:''), item:LABEL[k]||k,
        tm:x['tm_'+k]||'', staff:String(x['stf_'+k]||'').trim()||x.owner||'', note:[notes[k], x['crs_'+k]&&`출발지 ${crsNorm(x['crs_'+k])}`].filter(Boolean).join(' · ') });
      { const o=out[out.length-1], p0=o.ppl, px=i=>numOf(sessPax(x, k, i))||p0; o.ppl=px(0);   // 회차마다 인원을 넣었으면 그 수 (2026-12-07)
        if(k==='seminar') semXKeys(x).forEach(sk=>out.push({...o, ppl:px(semNo(sk)-1), place:x['plc_'+sk]||'', tm:x['tm_'+sk]||'', staff:String(x['stf_'+sk]||'').trim()||o.staff, note:[notes[sk]].filter(Boolean).join(' · ')}));   // 세미나 도슨트 2회 이상: 회차마다 현황에 한 줄 (2회차 2026-11-18 · 3회차부터 2026-11-27)
        if(k===DH_KEY) itemSlots(x, k).forEach((v,i)=>{ const t=slotTm(v), c=slotCrs(v)||x['crs_'+k]; if(!t.replace('~','').trim()) return; out.push({...o, ppl:px(i+1), tm:t, staff:slotStf(v)||o.staff, note:[notes[dhNoteKey(i+2)], c&&`출발지 ${crsNorm(c)}`].filter(Boolean).join(' · ')}); });   // 동행 도슨트 2회차부터: 회차마다 한 줄 · 그 회차의 출발지 · 비고 (2026-12-07)
        else itemSlotTimes(x, k).forEach(v=>out.push({...o, tm:v})); }   // 대관에 더한 시작 · 끝: 시간대마다 한 줄 (2026-11-27)
    });
    // 굿즈로 넣은 음료쿠폰(예: 음료쿠폰(몽몽차방)) · 몽몽차방 · 가가빈빈 음료도 예약 현황 「음료쿠폰」에 (2026-11-18 · 음료 2026-11-21)
    goodsParse(x.goods).filter(g=>isDrinkSrc(g.src)).forEach(g=>out.push({ cat:'coupon', id:r.id, me:!!me, d:x.date, org:x.org||x.contact||'(업체 미정)', ct:contactLabel(x), ppl:g.qty||0, hrs:0, place:'', kind:'', item:goodsName(g.src), tm:'', staff:String(x.stf_goods||'').trim()||x.owner||'', note:notes['g:'+g.src]||'' }));
  });
  return out.sort((a,b)=>(a.d+(a.tm||'99')).localeCompare(b.d+(b.tm||'99')));
}
function renderDayAll(){
  if(BOOK_ONLY && !$('#bookModal').hidden) paintBook();   // 공유 페이지: 새 기록을 받으면 다시 그림
  const el=$('#dayAll'); if(!el) return;
  // 예약 현황 = 버튼 5개 (몽몽마방 · 대관 · 도슨트 · 프로그램 · 음료쿠폰). 누르면 예약 목록 창이 그 구분 탭으로. 방문일이 있으면 그날 건수
  const d=rec.date, rows = d ? [...bookRows(), ...manualRows()].filter(x=>x.d===d) : [], n = c => !d ? 0 : c==='mb' ? mbDbOn(d).length + mbAutoRows().filter(x=>x.d===d).length : rows.filter(x=>x.cat===c).length;
  el.innerHTML = `<div class="da-btns">${[['mb','몽몽마방'], ...Object.entries(BOOK_CATS)].map(([c,t])=>`<button type="button" class="da-btn" data-book="${c}" title="${t} 예약 목록${d?` (${dateLabel(d)} ${n(c)}건)`:''}">${t}${n(c)?` <b>${n(c)}</b>`:''}</button>`).join('')}</div>`
    + dayPicked(d, rows);
}
// 방문일 + 예약 내역에 고른 항목(몽몽마방 · 대관 · 도슨트 · 프로그램 · 음료쿠폰) → 그날 같은 구분의 다른 예약을 예약 현황 아래에 바로 (2026-11-18)
function dayPicked(d, rows){
  if(!d || BOOK_ONLY) return '';
  const cats=[]; (itemRows||[]).forEach(k=>{ const t=itemKind(k), c = t==='mb' ? 'mb' : t==='prog' ? bookCat(k) : t==='goods' && isDrinkSrc(k.slice(2)) ? 'coupon' : ''; if(c && !cats.includes(c)) cats.push(c); });
  if(!cats.length) return '';
  const order=['mb','rent','docent','prog','coupon']; cats.sort((a,b)=>order.indexOf(a)-order.indexOf(b));
  return cats.map(c=>{
    let li=[];
    if(c==='mb'){ const list=[...mbDbOn(d), ...mbAutoRows().filter(x=>x.d===d && !x.cur)].sort((a,b)=>String(a.t||'99').localeCompare(String(b.t||'99')));
      li=list.map(x=>`<li${x.auto?` data-bopen="${esc(x.id)}" class="r"`:''}><span class="dp-t">${esc(x.t||'시간 미정')}</span><b>${esc(x.n||'')}</b>${x.p?` · ${esc(x.p)}명`:''}${x.m?` · ${esc(x.m)}`:''}${x.pay?` · ${mbPayHTML(x.pay)}`:''}${x.ct?` · ${esc(x.ct)}`:''}${x.staff?` <small>(담당 ${esc(x.staff)})</small>`:''}${x.note?`<span class="dp-note">비고 ${esc(x.note)}</span>`:''}</li>`); }   // 2026-12-16: 결제(사무실 · 마방 · 미정) · 담당(영업 담당) · 비고   // 2026-12-14: 끝에 고객 담당자 「이름(전화번호)」 (contactLabel)
    else { const list=rows.filter(x=>x.cat===c).sort((a,b)=>String(a.tm||'99').localeCompare(String(b.tm||'99')));
      li=list.map(x=>`<li${x.manual?'':` data-bopen="${esc(x.id)}" class="r"`}><span class="dp-t">${esc(x.tm||'시간 미정')}</span><b>${esc(x.org||'')}</b>${x.ppl?` · ${x.ppl}${c==='coupon'?'장':'명'}`:''}${c==='rent'||c==='docent' ? [x.place, c==='docent'?x.kind:''].filter(Boolean).map(v=>` · ${esc(v)}`).join('') : x.item?` · ${esc(x.item)}`:''}${x.staff?` <small>(담당 ${esc(x.staff)})</small>`:''}${x.note?`<span class="dp-note">비고 ${esc(x.note)}</span>`:''}</li>`); }   // 비고가 있으면 줄 아래 (2026-12-16)
    return `<div class="dp-box"><div class="dp-h">${esc(dateLabel(d))} ${c==='mb'?'몽몽마방':BOOK_CATS[c]} <small>${li.length?`다른 예약 ${li.length}건`:'다른 예약 없음'}</small></div>${li.length?`<ul class="dp-list">${li.join('')}</ul>`:''}</div>`;
  }).join('');
}
// ===================== 삭제된 단체 예약 (서버 동작 'deleted') · 줄마다 「되살리기」 (2026-12-26 · 영업 담당만 · 서버 put 이 지운 표시를 걷음 · 수정 기록에 [되살림]) =====================
let trashItems=null, trashErr='';
const delInfo = r => { const h=parseHist(r).h, e=[...h].reverse().find(x=>/^\[삭제\]/.test(x.what||'')); return { by:e?e.by:'', why:e?String(e.what).replace(/^\[삭제\]\s*/,''):'(사유 기록 없음)' }; };
function paintTrash(){
  const q=$('#trashSearch').value.trim().replace(/\s/g,'').toLowerCase(), qd=q.replace(/\D/g,'');
  if(trashItems==null){ $('#trashBody').innerHTML = trashErr ? `<tr><td colspan="9" class="empty">${esc(trashErr)}</td></tr>` : SY.skel('table', 6, {cols:9, label:'삭제된 예약을 불러오는 중'}); $('#trashSum').textContent=''; return; }   // 받는 동안 스켈레톤 (2026-11-27)
  const all=trashItems.filter(r=>isGroupRec(r) && r.id!==MBDB_ID).map(r=>({r, ...delInfo(r)})).sort((a,b)=>String(b.r.deleted).localeCompare(String(a.r.deleted)));
  const list=all.filter(o=>!q || [o.r.org, contactCell(o.r).replace(/<[^>]+>/g,''), o.why, o.by, ownerOf(o.r)].join(' ').replace(/\s/g,'').toLowerCase().includes(q) || (qd.length>=3 && JSON.stringify(o.r).replace(/\D/g,'').includes(qd)));
  $('#trashSum').textContent = `${all.length}건${q?` · 찾은 ${list.length}건`:''}`;
  $('#trashBody').innerHTML = list.map(o=>`<tr><td>${esc(fmt(o.r.deleted))}</td><td>${esc(o.by)}</td><td class="note">${esc(o.why)}</td><td>${esc(dateLabel(o.r.date)||'')}</td><td><b>${esc(o.r.org||'(업체 미정)')}</b></td><td>${contactCell(o.r)}</td><td class="num">${esc(o.r.people||'')}</td><td class="owner">${esc(ownerOf(o.r)||'')}</td><td><button type="button" class="btn sm" data-tback="${esc(o.r.id)}">되살리기</button></td></tr>`).join('')
    || `<tr><td colspan="9" class="empty">${q?'찾은 예약이 없습니다.':'삭제된 단체 예약이 없습니다.'}</td></tr>`;
}
async function openTrash(){ $('#trashModal').hidden=false; $('#trashSearch').value=''; trashItems=null; trashErr=''; paintTrash();
  try{ const j=await SY.call({action:'deleted'}); trashItems=j.items||[]; }
  catch(e){ trashErr = '불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.'; }
  paintTrash(); }
let trashBusy=false;
async function trashBack(id){
  const r=(trashItems||[]).find(x=>x.id===id); if(!r || trashBusy) return;
  { const o=otherOwner(r); if(o){ toast(`${o}님 담당 예약이라 되살릴 수 없습니다.`); return; } }   // 지울 때와 같게 — 영업 담당만
  if(!(await SY.yes(`${[r.org||r.contact||'(업체 미정)', r.date&&dateLabel(r.date)].filter(Boolean).join(' · ')} 예약을 되살릴까요?`, '되살리기'))) return;
  trashBusy=true;
  try{ const now=new Date().toISOString(), ph=parseHist(r); ph.h.push({t:now, by:actName()||'', what:'[되살림]'});
    const item={...r, deleted:'', history:JSON.stringify({h:ph.h, tasks:ph.tasks, erp:ph.erp, memos:ph.memos, notes:ph.notes}), saved:now};
    const j=await SY.call({action:'put', item});   // base 없이 = 서버가 지운 표시를 걷고 저장 (worker.js put)
    const it={...item, updated:j.updated||''}; srvSet(it); SY.live.post({t:'put', item:it});
    trashItems=trashItems.filter(x=>x.id!==id); paintTrash(); renderList(); toast('되살렸습니다.');
  }catch(e){ toast('되살리지 못했습니다. 잠시 뒤 다시 눌러 주세요.'); }
  trashBusy=false;
}
$('#trashBody').addEventListener('click', e=>{ const b=e.target.closest('[data-tback]'); if(b) trashBack(b.dataset.tback); });
$('#trashBtn').onclick=openTrash;
$('#trashClose').onclick=()=>{ $('#trashModal').hidden=true; };
$('#trashSearch').addEventListener('input', paintTrash);
$('#trashModal').addEventListener('mousedown', e=>{ if(e.target.id==='trashModal') $('#trashModal').hidden=true; });
document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !$('#trashModal').hidden){ e.preventDefault(); e.stopImmediatePropagation(); $('#trashModal').hidden=true; } }, true);
// ===================== 예약 목록 창: 몽몽마방 · 대관 · 도슨트 · 프로그램 · 음료쿠폰 =====================
// 대관 · 도슨트 · 프로그램 = 예약접수된 단체 예약에서 자동 + 직접 넣은 예약 / 몽몽마방 = 직접 넣은 예약 (엑셀 붙여넣기는 없앰 · 2026-11-14)
// 직접 넣은 대관 · 도슨트 · 프로그램은 공유 기록 한 줄(id bookdb, 통화 구분 '예약현황추가') 수정 기록 칸에 {rows:[{id,cat,d,org,ppl,tm,place,kind,item,staff,note}], at, by}
var BKDB_ID='bookdb', BKDB_TYPE='예약현황추가';
function bkDb(){ const r=cache.find(x=>x.id===BKDB_ID); let j={}; try{ j=JSON.parse((r&&r.history)||'{}')||{}; }catch(_){} return { rows:Array.isArray(j.rows)?j.rows:[], at:j.at||'', by:j.by||'' }; }
async function bkDbSave(rows, msg){
  if(BOOK_GUEST){ toast('로그인한 사람만 고칠 수 있습니다.'); return; }
  const old=cache.find(x=>x.id===BKDB_ID), now=new Date().toISOString(), keep=ymd(new Date(Date.now()-180*864e5));
  rows=rows.filter(x=>x.d>=keep);   // 180일 지난 것은 정리
  const item={...(old||{}), id:BKDB_ID, callType:BKDB_TYPE, saved:now, takenBy:savedOwner()||'', summary:`예약 현황 직접 추가 ${rows.length}건`, history:JSON.stringify({rows, at:now, by:actName()||''})};
  await store.put(item); const ci=cache.findIndex(x=>x.id===BKDB_ID); if(ci>=0) cache[ci]=item; else cache.push(item);
  if(!$('#bookModal').hidden) paintBook(); renderDayAll(); toast(msg);
}
// ===== 예약 현황 직접 추가 · 몽몽마방 목록의 수정 기록 (2026-11-21): 추가 · 수정 · 빼기(사유 필수)를 모두 남김 =====
// 공유 기록 한 줄(id booklog, 통화 구분 '예약현황기록') 수정 기록 칸에 {log:[{t, by, act, db:'bk'|'mb', cat, row, chg, why}]}
// 한 칸(구글 시트 5만 자)에 다 차면 앞의 기록은 booklog-○○ 줄로 옮겨 두고 새로 (지우지 않음). 목록이 180 · 90일 지나 정리돼도 기록은 남음
var BKLOG_ID='booklog', BKLOG_TYPE='예약현황기록';
const BK_FLD = { d:'날짜', org:'업체', ppl:'인원', tm:'시간', place:'장소', kind:'종류', item:'항목', staff:'담당', note:'비고' };
const bkSnap = (db, x) => { x=x||{}; const o = db==='mb' ? {d:x.d, tm:x.t, org:x.n, ppl:x.p, item:x.m, by:x.by, guest:x.guest} : {d:x.d, org:x.org, ppl:x.ppl, tm:x.tm, place:x.place, kind:x.kind, item:x.item, staff:x.staff, note:x.note, by:x.by, guest:x.guest};
  Object.keys(o).forEach(k=>{ if(o[k]==null || o[k]==='' || o[k]===0) delete o[k]; else o[k]=String(o[k]); }); return o; };
const bkChg = (a, b) => Object.keys(BK_FLD).filter(k=>String(a[k]||'')!==String(b[k]||'')).map(k=>[k, a[k]||'', b[k]||'']);
function bkLogList(){ return (cache||[]).filter(r=>r.callType===BKLOG_TYPE).flatMap(r=>{ try{ const j=JSON.parse(r.history||'{}'); return Array.isArray(j.log) ? j.log : []; }catch(_){ return []; } }).sort((a,b)=>String(b.t).localeCompare(String(a.t))); }
async function bkLogAdd(entries){
  if(BOOK_GUEST || !entries.length) return;
  const now=new Date().toISOString(), by=savedOwner()||'';
  entries=entries.map(e=>({t:now, by, ...e}));
  const old=cache.find(x=>x.id===BKLOG_ID); let log=[]; try{ const j=JSON.parse((old&&old.history)||'{}'); if(Array.isArray(j.log)) log=j.log; }catch(_){}
  let next=[...log, ...entries];
  if(old && log.length && JSON.stringify({log:next}).length>40000){   // 칸이 차면 앞 기록을 따로 한 줄로 옮겨 둠
    const arch={...old, id:BKLOG_ID+'-'+Date.now().toString(36), saved:now, summary:`예약 현황 수정 기록 ${log.length}건 (보관)`}; await store.put(arch); cache.push(arch); next=entries; }
  const item={...(old||{}), id:BKLOG_ID, callType:BKLOG_TYPE, saved:now, takenBy:by, summary:`예약 현황 수정 기록 ${next.length}건`, history:JSON.stringify({log:next, at:now, by})};
  await store.put(item); const ci=cache.findIndex(x=>x.id===BKLOG_ID); if(ci>=0) cache[ci]=item; else cache.push(item);
  if($('#bkLogModal') && !$('#bkLogModal').hidden) paintBkLog();
}
// 수정 기록 창: 지금 탭(몽몽마방 · 대관 · 도슨트 · 프로그램 · 음료쿠폰) 것만, 「모든 구분」을 켜면 전부
function paintBkLog(){
  const all=$('#bkLogAll').checked, c=bookCatNow, list=bkLogList().filter(e=>all || (c==='mb' ? e.db==='mb' : e.db!=='mb' && e.cat===c));
  const catName = e => e.db==='mb' ? '몽몽마방' : BOOK_CATS[e.cat]||e.cat||'';
  const what = r => [r.d?dateLabel(r.d):'', r.tm, r.org?`<b>${esc(r.org)}</b>`:'', r.ppl?r.ppl+(r.cat==='coupon'?'장':'명'):'', r.place, r.kind, r.item, r.staff?`담당 ${r.staff}`:'', r.note?`비고 ${r.note}`:''].filter(Boolean).map(v=>/^<b>/.test(v)?v:esc(v)).join(' · ');
  $('#bkLogSum').textContent = `${list.length}건${all?'':` · ${c==='mb'?'몽몽마방':BOOK_CATS[c]}`}`;
  $('#bkLogBody').innerHTML = list.map(e=>`<tr class="bklog-${e.act==='빼기'?'del':e.act==='수정'?'edit':'add'}"><td>${esc(dtLabel(e.t))}</td><td>${esc(e.by||'')}</td><td><span class="tag">${esc(e.act)}</span>${all?`<small class="hint" style="margin:0;display:block">${esc(catName(e))}</small>`:''}</td><td>${what({...(e.row||{}), cat:e.cat})}</td>`
    + `<td>${e.act==='빼기' ? `사유: <b>${esc(e.why||'')}</b>` : e.act==='수정' ? (e.chg||[]).map(([k,a,b])=>`${esc(BK_FLD[k]||k)} ${esc(a||'(없음)')} → <b>${esc(b||'(없음)')}</b>`).join('<br>') || '바뀐 칸 없음' : esc(e.why||'')}</td></tr>`).join('')
    || `<tr><td colspan="5" class="empty">아직 기록이 없습니다. 직접 추가 · 수정 · 빼기를 하면 여기에 남습니다.</td></tr>`;
  labelCells('#bkLogBody', ['일시','누가','구분','예약','바뀐 것 · 사유']);
}
function openBkLog(){ $('#bkLogAll').checked=false; paintBkLog(); $('#bkLogModal').hidden=false; }
// 빼기: 사유를 꼭 적어야 뺌. 기록을 먼저 남기고 목록에서 뺌
let bkDelPend=null;   // {db:'bk'|'mb', id | i}
function openBkDel(p){
  const r = p.db==='mb' ? mbDb().rows[p.i] : bkDb().rows.find(x=>x.id===p.id); if(!r) return;
  bkDelPend={...p, snap:bkSnap(p.db, r), cat: p.db==='mb' ? 'mb' : r.cat};
  $('#bkDelMsg').textContent = p.db==='mb' ? `${dateLabel(r.d)} ${r.t||''} ${r.n} 몽몽마방 예약을 목록에서 뺍니다.` : `${dateLabel(r.d)} ${r.org} ${BOOK_CATS[r.cat]} 예약을 목록에서 뺍니다.`;
  $('#bkDelWhy').value=''; $('#bkDelErr').textContent=''; $('#bkDelModal').hidden=false; setTimeout(()=>$('#bkDelWhy').focus(), 0);
}
const closeBkDel = () => { $('#bkDelModal').hidden=true; bkDelPend=null; };
async function doBkDel(){
  const p=bkDelPend, why=$('#bkDelWhy').value.trim(); if(!p) return;
  if(!why){ $('#bkDelErr').textContent='빼는 사유를 적어 주세요.'; $('#bkDelWhy').focus(); return; }
  if(BOOK_GUEST){ toast('로그인한 사람만 뺄 수 있습니다.'); return; }
  $('#bkDelYes').disabled=true;
  try{
    await bkLogAdd([{act:'빼기', db:p.db, cat:p.cat, row:p.snap, why}]);   // 기록 먼저
    if(p.db==='mb'){ const rows=mbDb().rows, k=rows.findIndex(x=>JSON.stringify(bkSnap('mb', x))===JSON.stringify(p.snap)); if(k>=0) await mbDbSave(rows.filter((_,j)=>j!==k), '몽몽마방 예약을 목록에서 뺐습니다 (사유는 기록에 남겼습니다).'); }
    else await bkDbSave(bkDb().rows.filter(x=>x.id!==p.id), '예약을 목록에서 뺐습니다 (사유는 기록에 남겼습니다).');
    closeBkDel();
  } finally { $('#bkDelYes').disabled=false; }
}
let bookCatNow='rent', bookEdit=null;   // bookEdit: 고치는 줄 (몽몽마방은 {mb:번호}, 그 밖은 {id})
const BOOK_COLS = { rent:['일자','업체','인원','장소 · 시간','담당자 이름','비고사항',''], docent:['일자','업체','인원','시간','종류','담당자 이름','비고사항',''], prog:['일자','업체','인원','프로그램 항목','담당자 이름','비고사항',''], coupon:['일자','업체','매수','쿠폰 종류','담당자 이름','비고사항',''] };
// 예약 목록 표 (2026-11-25 통일): 다섯 목록 모두 같은 칸 · 같은 순서 — 날짜 · 시간 · 업체 · 인원 · 내용(목록마다 이름만 다름) · 담당자 · 비고 · (구분) / 줄마다 날짜
const BK_CONTENT = { mb:'메뉴', rent:'장소', docent:'종류 · 장소', prog:'프로그램', coupon:'쿠폰 종류' };
const BK_COLS = c => ['구분','날짜','시간','업체','인원'+(c==='coupon'?' (매수)':''),BK_CONTENT[c]||'내용','담당자', ...(c==='mb'?['결제']:[]),'비고'];   // 몽몽마방만 「결제」 열 (사무실 · 마방 · 미정 · 기타 · 2026-12-16 운영팀 「결제 열을 따로」)   // 2026-11-28: 끝의 빈 열(수정 · × 자리)을 없앰 — 비고가 마지막 열 (고치기 = 줄을 누름 · 빼기 = 고치는 창의 「이 예약 빼기」)
const BK_CLS = ['c-k','c-d','c-t','c-o','c-n','c-x','c-s','c-m'];
const bkClsOf = c => c==='mb' ? [...BK_CLS.slice(0,7),'c-p','c-m'] : BK_CLS;
const bkHeadHTML = c => `<tr>${BK_COLS(c).map((h,i)=>`<th class="${bkClsOf(c)[i]}">${h}</th>`).join('')}</tr>`;
// 「구분」 열 (2026-11-28 · 날짜 앞): 단체 예약에서 온 줄 = 「단체예약」 · 직접 넣은 줄 = 「직접 추가」 (v.src = 'g' | 'm' · 색은 css .bk-src)
const BK_SRC = { g:'단체예약', m:'직접 추가' };
const bkSrcTag = s => `<span class="tag bk-src ${s==='m'?'m':'g'}">${BK_SRC[s==='m'?'m':'g']}</span>`;
// 한 줄: v = {src, d, tm, org, n, x, staff, note} · cls/attr = 줄 표시 · acts = 오른쪽 끝
const bkRowHTML = (v, cls, attr, acts) => `<tr class="${cls}"${attr}><td class="c-k">${bkSrcTag(v.src)}${acts||''}</td><td class="c-d">${esc(dateLabel(v.d))}</td><td class="c-t">${esc(v.tm||'')}</td><td class="c-o">${v.sub ? `<span class="bk-org"><b>${esc(v.org||'')}</b><span class="bk-sub">${esc(v.sub)}</span></span>` : `<b>${esc(v.org||'')}</b>`}</td><td class="c-n num">${esc(v.n||'')}</td><td class="c-x">${v.x||''}</td><td class="c-s" style="white-space:pre-line">${esc(v.staff||'')}</td>${v.pay!=null ? `<td class="c-p">${v.pay}</td>` : ''}<td class="c-m note">${v.note||''}</td></tr>`;   // acts = 구분 칸 안에 더 넣을 것 (지금은 없음 · 열어 둔 예약은 tr.now 로 줄 바탕만 노랗게 — 2026-11-28)
function manualRows(){ try{ return bkDb().rows.map(x=>({...x, manual:true, ppl:+x.ppl||0})); }catch(_){ return []; } }   // 직접 넣은 대관 · 도슨트 · 프로그램
// ===== 예약 목록 찾기 (2026-11-25 · 2026-11-27 「기간 설정」 단추 없앰): 날짜 칸 두 개를 바로 누름 (비어 있으면 전체 · 하나만 고르면 그날 하루 · 둘이 다르면 기간 · 끝은 시작보다 앞설 수 없음 · 「초기화」 = 전체로) + 검색어(프로그램 · 업체명 · 담당자 이름 · 띄어 쓰면 모두 맞는 것) =====
function bkFind(){ const v=id=>(document.getElementById(id)||{}).value||'', q=v('bfQ').trim().toLowerCase();
  const from=v('bfFrom'), to=v('bfTo');
  let src='', q2=q.replace(/단체\s*예약/g, ()=>{ src=src||'g'; return ' '; }).replace(/직접\s*추가/g, ()=>{ src=src||'m'; return ' '; });   // 「단체예약」 · 「직접 추가」 라고 치면 그 구분의 줄만 (2026-11-28 · 나머지 글자는 전처럼 찾음)
  return { q, src, words:q2.split(/\s+/).filter(Boolean), field:v('bfField'), day:'', from, to, dated:!!(from||to), on:!!(q||from||to) }; }
// 찾기 구분 (2026-11-27 · #bfField): 전체(기본 = 예전과 같음) · 업체명 · 담당자 · 프로그램(내용 칸 = 프로그램 · 종류 · 장소 · 메뉴) · 비고 — 고르면 그 칸에서만 찾음
//  p = { org, staff, what, note, rest } (rest = 시간 · 목록 이름처럼 「전체」일 때만 찾는 것)
const bkHay = (F, p) => (F.field && F.field in p ? [p[F.field]] : [p.org, p.what, p.staff, p.rest, p.note]).flat().join(' ');
const bkFindOk = (F, d, hay) => (!F.day || d===F.day) && (!F.from || d>=F.from) && (!F.to || d<=F.to) && F.words.every(w=>String(hay).toLowerCase().includes(w));
const bfSet = (id, val) => { const p=document.getElementById(id); if(!p) return; p.value=val; const t=p.parentElement.querySelector('.dtxt'); if(t) t.value = val ? dateDisp(val) : ''; };
function bfPaintDate(){ const w=document.getElementById('bfRangeW'); if(!w) return;
  w.classList.remove('off'); w.querySelectorAll('.dtxt').forEach(t=>{ t.disabled=false; t.placeholder='전체'; });
  const f=$('#bfFrom'); if(f) $('#bfTo').min = f.value || '';   // 달력에서 시작보다 앞선 날은 못 고름
  const b=document.getElementById('bfRangeBtn'); if(b) b.hidden=true; }   // 예전 화면(HTML)이 남아 있을 때
function bkFindPaint(n, by){ const F=bkFind(), el=document.getElementById('bfN');   // by: 모든 목록에서 찾았을 때 목록마다 몇 건인지 (예: 「대관 2 · 도슨트 3」)
  if(el){ el.textContent=''; el.hidden=true; }   // 「찾은 예약 n건 (대관 1 · …)」 글은 없앰 (2026-11-27 운영팀 요청 · 건수는 목록별 상자 제목에)
  bfPaintDate(); }
document.addEventListener('change', e=>{ const id=e.target.id; if(id!=='bfFrom' && id!=='bfTo') return;
  const f=$('#bfFrom').value, t=$('#bfTo').value;
  if(id==='bfFrom' && f && (!t || t<f)) bfSet('bfTo', f);   // 시작만 고르면 그날 하루 · 시작을 끝보다 뒤로 옮기면 끝도 같이
  if(id==='bfTo' && t && f && t<f){ bfSet('bfTo', f); toast('끝나는 날은 시작하는 날보다 앞설 수 없습니다.'); }
  if(id==='bfTo' && t && !f) bfSet('bfFrom', t);   // 끝만 고르면 그날 하루
  if(!e.target.value){ bfSet('bfFrom',''); bfSet('bfTo',''); }   // 한쪽을 지우면 전체로
  paintBook(); });
document.addEventListener('input', e=>{ if(e.target.id==='bfQ') paintBook(); });
document.addEventListener('change', e=>{ if(e.target.id==='bfField') paintBook(); });
document.addEventListener('click', e=>{ if(e.target.id!=='bfReset') return; bfSet('bfFrom',''); bfSet('bfTo',''); const q=$('#bfQ'); if(q) q.value=''; const fd=$('#bfField'); if(fd) fd.value=''; paintBook(); });
function paintBook(){
  document.querySelectorAll('#bookTabs [data-bt]').forEach(b=>b.classList.toggle('on', b.dataset.bt===bookCatNow));
  const isMb = bookCatNow==='mb'; $('#bookMb').hidden=!isMb; $('#bookGen').hidden=isMb; $('#bookAll').hidden=true;
  if($('#bookAddBtn')) $('#bookAddBtn').hidden=BOOK_GUEST && !bookGuestAdd();   // 직접 추가 = 창으로 · 로그인한 사람만 (2026-11-28 되살림 · 로그인 없이는 단추가 없음)
  if($('#bookLogBtn')) $('#bookLogBtn').hidden=BOOK_GUEST;   // 수정 기록 = 로그인한 사람
  if($('#bookMineL')) $('#bookMineL').hidden=isMb;   // 몽몽마방 목록에는 담당 칸이 없음
  if($('#bookMe')) $('#bookMe').classList.toggle('nomine', isMb && !bkFind().q);   // 몽몽마방 목록 표시 (2026-12-04: 휴대폰에서 상자를 숨기던 css 는 없앰 · 출력하기를 다시 보임)
  if(bookAddClosed()) paintBookAdd();   // 팝업에 적는 중이면 (새 기록을 받아 다시 그려도) 적던 칸은 그대로
  { const q=$('#bfQ'); if(q && !q.dataset.all){ q.dataset.all='1'; q.placeholder='검색어 (모든 목록에서 찾음)'; q.title='글자를 넣으면 몽몽마방 · 대관 · 도슨트 · 프로그램 · 음료쿠폰 모든 목록에서 찾습니다. 지우면 고른 목록으로 돌아갑니다.'; } }
  const F=bkFind();   // 찾기 (날짜를 고르면 지난 예약도)
  if(F.q){ paintBookAll(F); return; }   // 검색어가 있으면 다섯 목록 모두에서 (2026-11-27)
  if(isMb){ paintMbDb(); $('#bookTitle').textContent='몽몽마방 예약 목록'; { const bs=$('#bookSum'); if(bs){ bs.textContent=''; bs.hidden=true; }   /* 2026-11-28: 「n건 · 단체 예약에서 자동으로 들어옴 + 직접 추가」 글을 없앰 (운영팀 요청 · 휴대폰에서 목록 단추와 직접 추가 사이에 끼어 보임 · 다른 네 목록처럼) */ } return; }
  const c=bookCatNow, today=todayYmd(), past=$('#bookPast').checked;
  bkFillNames();   // 담당 이름 목록 (새 예약 · 담당이 생기면)
  const me=bkMe(), mine=$('#bookMine').checked && !!me;   // 내 담당만 보기 (2026-11-21)
  const { all, list }=genVisible(c);
  bkFindPaint(list.length);
  $('#bookTitle').textContent = `${BOOK_CATS[c]} 예약 목록`; { const bs=$('#bookSum'); if(bs){ bs.textContent=''; bs.hidden=true; } }   // 건수 · 「단체 예약에서 자동 + 직접 추가」 문구는 없앰 (2026-11-21)
  $('#bookHead').innerHTML = bkHeadHTML(c);
  $('#bookBody').innerHTML = list.map(x=>bkGenRow(x, today, '')).join('')
    || `<tr><td colspan="8" class="empty">${F.on?'찾는 조건에 맞는 예약이 없습니다.':mine?`담당 「${esc(me)}」인 ${past?'':'앞으로 있을 '}예약이 없습니다.`:all.length?'앞으로 있을 예약이 없습니다.':BOOK_CATS[c]+' 예약이 없습니다.'}</td></tr>`;
  labelCells('#bookBody', BK_COLS(c));   // 휴대폰: 칸마다 이름 (카드 모양, 2026-11-21)
  if(!list.length && gWaiting()) $('#bookBody').innerHTML=SY.skel('table', 6, {cols:8, label:'예약 목록을 불러오는 중'});   // 사본이 없고 처음 받는 중 (2026-11-27 · 로그인 없이 볼 때 등)
}
// 대관 · 도슨트 · 프로그램 · 음료쿠폰 한 줄 (tag = 모든 목록에서 찾을 때 내용 칸 앞의 목록 이름표 · 수정 단추의 data-bcat = 그 줄의 목록)
// 대관 · 도슨트 · 프로그램 · 음료쿠폰 목록에 지금 보이는 줄 (찾기 · 지난 예약 · 내 담당만 그대로 · 화면 표와 이미지 출력이 같이 씀 · 2026-12-16)
function genVisible(c){ const F=bkFind(), today=todayYmd(), past=$('#bookPast').checked, me=bkMe(), mine=$('#bookMine').checked && !!me;
  const all=[...bookRows(true), ...manualRows()].filter(x=>x.cat===c).sort((a,b)=>(a.d+(a.tm||'99')).localeCompare(b.d+(b.tm||'99')));
  return { all, list: all.filter(x=>(past || F.dated || x.d>=today) && (!mine || isMine(x, me)) && bkFindOk(F, x.d, bkHay(F, {org:x.org, staff:mbCtHay(x), what:[x.item,x.kind,x.place], note:x.note, rest:x.tm}))) }; }
const bkWhat = x => x.cat==='rent' ? (x.place||'(장소 미정)') : x.cat==='docent' ? [x.kind, x.place].filter(Boolean).join(' · ') : (x.item||'');   // 내용 칸
const bkGenRow = (x, today, tag) => bkRowHTML({src:x.manual?'m':'g', d:x.d, tm:(x.tm||(x.cat==='docent'?'(미정)':'')),   /* 2026-11-28: 시간 뒤의 「(1시간)」 은 안 보임 (운영팀 요청 · 대관 · 도슨트 · 프로그램 · 음료쿠폰 모두) */  org:x.org, n:x.ppl?x.ppl+(x.cat==='coupon'?'장':'명'):'', x:esc(bkWhat(x)), staff:x.staff, sub:x.ct||'', note:esc(x.note||'')},   /* sub = 업체 이름 아래 고객 담당자 「이름(전화번호)」 (2026-12-16 운영팀 · 몽몽마방과 같게 · 직접 추가한 줄은 자료가 없어 빈칸) */
      `r${x.d<today?' past':''}${rec.date && x.d===rec.date?' same':''}${!x.manual && x.me?' now':''}`, x.manual?` data-bkrow="${esc(x.id)}" data-bcat="${esc(x.cat)}" title="누르면 고치는 창이 뜹니다 (직접 추가한 예약 · 빼기도 그 창에서)"`:` data-bopen="${esc(x.id)}"${x.me?' title="지금 화면에서 열어 둔 예약 (저장 전 내용도 바로)"':''}`, '');   // 끝 열의 「단체예약」 이름표는 없앰 (2026-11-27 · 줄을 누르면 그 예약이 열리는 것은 그대로)
// ===== 모든 목록에서 찾기 (2026-11-27): 찾기 칸에 글자를 넣으면 고른 목록 하나가 아니라 몽몽마방 · 대관 · 도슨트 · 프로그램 · 음료쿠폰 다섯 목록을 한 표에 (한 사람이 여러 목록의 담당일 때가 있어서)
//  (2026-11-27 다시) 줄마다 이름표를 붙이지 않고 목록마다 상자를 나눠 그 안에 (#bookAll · 상자 제목 = 목록 이름 + 건수 · 표의 칸 이름은 그 목록 것) · 글자를 지우면 고른 목록으로 돌아감 · 날짜만 고른 것은 예전처럼 고른 목록 안에서 · 탭을 누르면 검색어를 지우고 그 목록으로
//  자료는 로그인한 사람(list) · 로그인 안 한 사람(bookList) 모두 다섯 목록 것을 한 번에 받아 두므로 서버는 그대로
const BK_ALL_NAME = { mb:'몽몽마방', ...BOOK_CATS };
const BK_ALL_COLOR = { mb:['var(--gray-92)','var(--yellow-37)'], rent:['var(--green-93a)','var(--green-42)'], docent:['var(--green-88)','var(--green-34)'], prog:['var(--amber-soft)','var(--yellow-42b)'], coupon:['var(--red-93)','var(--red-44)'] };   // [바탕, 글자] — 담당 일정 표 이미지(BK_COLOR)와 같은 색
const bkCatTag = c => `<span class="tag" style="background:${BK_ALL_COLOR[c][0]};color:${BK_ALL_COLOR[c][1]}">${BK_ALL_NAME[c]}</span>`;   // 상자 제목
function paintBookAll(F){
  const today=todayYmd(), past=$('#bookPast').checked, keys=Object.keys(BK_ALL_NAME);
  document.querySelectorAll('#bookTabs [data-bt]').forEach(b=>b.classList.remove('on'));   // 어느 한 목록이 아님
  $('#bookMb').hidden=true; $('#bookGen').hidden=true; $('#bookAll').hidden=false; if($('#bookMineL')) $('#bookMineL').hidden=false;
  bkFillNames();
  const me=bkMe(), mine=$('#bookMine').checked && !!me;
  const rows=[...mbAllRows().map(x=>({k:'mb', src:x.auto?'g':'m', d:x.d, t:String(x.t||''), staff:x.staff||'', hay:{org:x.n, staff:mbCtHay(x), what:x.m, note:x.note, rest:[x.t, '몽몽마방']}, x})),
    ...[...bookRows(true), ...manualRows()].filter(x=>BOOK_CATS[x.cat]).map(x=>({k:x.cat, src:x.manual?'m':'g', d:x.d, t:x.tm||'99', staff:x.staff||'', hay:{org:x.org, staff:mbCtHay(x), what:[x.item,x.kind,x.place], note:x.note, rest:[x.tm, BOOK_CATS[x.cat]]}, x}))];
  const list=rows.filter(v=>(past || F.dated || v.d>=today) && (!mine || isMine(v, me)) && (!F.src || v.src===F.src) && bkFindOk(F, v.d, bkHay(F, v.hay)))
    .sort((a,b)=>(a.d+a.t).localeCompare(b.d+b.t) || keys.indexOf(a.k)-keys.indexOf(b.k));
  bkFindPaint(list.length, keys.map(k=>{ const n=list.filter(v=>v.k===k).length; return n ? `${BK_ALL_NAME[k]} ${n}` : ''; }).filter(Boolean).join(' · '));
  $('#bookTitle').textContent='모든 예약 목록에서 찾기'; { const bs=$('#bookSum'); if(bs){ bs.textContent=''; bs.hidden=true; } }
  $('#bookAll').innerHTML = keys.map(k=>{ const part=list.filter(v=>v.k===k); if(!part.length) return '';
    return `<section class="bk-all-box"><h3>${bkCatTag(k)}<small>${part.length}건</small></h3><div class="tw"><table class="mbdb-t"><thead>${bkHeadHTML(k)}</thead><tbody id="bkAllB-${k}">${part.map(v=>k==='mb' ? mbRow(v.x, today, '') : bkGenRow(v.x, today, '')).join('')}</tbody></table></div></section>`; }).join('')
    || `<div class="bk-all-none">몽몽마방 · 대관 · 도슨트 · 프로그램 · 음료쿠폰 어디에도 찾는 조건에 맞는 ${past || F.dated ? '' : '앞으로 있을 '}예약이 없습니다.${mine?` (담당 「${esc(me)}」만 보는 중)`:''}</div>`;
  keys.forEach(k=>{ if(document.getElementById('bkAllB-'+k)) labelCells('#bkAllB-'+k, BK_COLS(k)); });   // 휴대폰: 칸마다 이름
}
// 모든 목록에서 찾은 표에서 「수정」을 누르면 그 줄의 목록으로 맞춘 뒤 고치는 창을 엶 (창의 칸이 목록마다 다름) · 몽몽마방 줄의 × 도 여기서
document.addEventListener('click', e=>{ const t=e.target; if(!t || !t.dataset || !t.closest || !t.closest('#bookAll')) return;
  if(t.dataset.bcat && (t.dataset.bcat==='mb' || BOOK_CATS[t.dataset.bcat])) bookCatNow=t.dataset.bcat;
  if(t.dataset.mbdel!=null && mbDb().rows[+t.dataset.mbdel]){ if(BOOK_GUEST){ toast('로그인한 사람만 뺄 수 있습니다.'); return; } openBkDel({db:'mb', i:+t.dataset.mbdel}); }
}, true);
// 예약 목록 표의 칸마다 머리글 이름(data-l) → 휴대폰에서는 줄마다 카드로, 칸 이름을 앞에 (css/group.css 「예약 현황 공유 휴대폰」)
function labelCells(sel, heads){ document.querySelectorAll(sel+' tr').forEach(tr=>{ [...tr.children].forEach((td,i)=>{ if(td.colSpan>1) return; const h=heads[i]||''; if(h) td.dataset.l=h; else td.removeAttribute('data-l'); }); }); }
// 직접 추가 · 수정 칸 (탭마다 칸이 다름) — 2026-11-21: 목록 아래가 아니라 「＋ 직접 추가」 · 「수정」을 누르면 팝업(#bookAddModal)으로
const bookAddClosed = () => !$('#bookAddModal') || $('#bookAddModal').hidden;
// 2026-11-28: 「＋ 직접 추가」 단추를 되살림 (로그인한 사람만) · 창 오른쪽 위 × · 꼭 넣는 칸에 * · 고칠 때는 창 안에서 「이 예약 빼기」 · 적던 것이 있으면 Esc 한 번으로는 닫히지 않음
// ===== 추가한 사람 이름 · 연락처 (2026-11-28 · 운영팀 요청): 직접 추가할 때 꼭 넣고, 그 줄을 눌러 뜨는 고치는 창에서만 보임 (목록에는 안 나옴) =====
//  예약 줄(bookdb · mabangdb 의 rows)에 넣지 않고 따로 한 줄에 둠: id bookwho · 통화 구분 '예약현황추가자' · 수정 기록 칸 {who:{줄 열쇠:{n:이름, t:연락처, at}}}
//  — bookdb · mabangdb 는 로그인 없이 보는 목록(서버 bookList)이 통째로 내보내므로 거기에 연락처를 넣으면 로그인 없는 사람에게도 나감. 이 줄은 로그인한 사람의 목록(list)에만 옴
//  줄 열쇠: 대관 · 도슨트 · 프로그램 · 음료쿠폰 = 줄의 id / 몽몽마방 = 줄의 at(넣은 일시), 없으면(예전 줄) 고칠 때 붙이는 wk
var BKWHO_ID='bookwho', BKWHO_TYPE='예약현황추가자';
function bkWhoAll(){ const r=(cache||[]).find(x=>x.id===BKWHO_ID); let j={}; try{ j=JSON.parse((r&&r.history)||'{}')||{}; }catch(_){} return j.who && typeof j.who==='object' ? j.who : {}; }
const bkWho = key => (key && bkWhoAll()[key]) || {};
const bkWhoKey = () => !bookEdit ? '' : bookEdit.mb!=null ? ((r=>r ? (r.at||r.wk||'') : '')(mbDb().rows[bookEdit.mb])) : (bookEdit.id||'');
const bkWhoLast = name => { if(!name) return ''; const L=Object.values(bkWhoAll()).filter(w=>w && w.n===name && w.t).sort((a,b)=>String(b.at||'').localeCompare(String(a.at||''))); return L.length ? L[0].t : ''; };   // 같은 이름으로 마지막에 넣은 연락처 (다시 치지 않게)
async function bkWhoSave(key, n, t){
  if(BOOK_GUEST || !key) return; const cur=bkWho(key); if((cur.n||'')===n && (cur.t||'')===t) return;
  const old=cache.find(x=>x.id===BKWHO_ID), now=new Date().toISOString(), who={...bkWhoAll(), [key]:{n, t, at:now}};
  const item={...(old||{}), id:BKWHO_ID, callType:BKWHO_TYPE, saved:(old&&old.saved)||now, takenBy:savedOwner()||'', summary:`예약 현황 추가한 사람 ${Object.keys(who).length}건`, history:JSON.stringify({who, at:now})};
  await store.put(item); const ci=cache.findIndex(x=>x.id===BKWHO_ID); if(ci>=0) cache[ci]=item; else cache.push(item);
}
// 로그인한 사람의 연락처 (2026-11-28 · 운영팀 요청): 새로 추가할 때 「추가한 사람 이름 · 연락처」에 로그인한 사람의 이름과 멤버 관리에 적힌 연락처를 미리 넣음 (다른 사람이면 고쳐 적음)
//  멤버 목록(서버 동작 members)에서 내 사번의 연락처를 한 번 받아 둠 · 멤버 관리에 연락처가 없으면 같은 이름으로 마지막에 넣은 연락처(bkWhoLast)
let bkMePhone=null;   // null = 아직 안 받음 · '' = 멤버 관리에 연락처 없음
async function bkMeLoad(){ if(bkMePhone!==null || BOOK_GUEST) return;
  try{ const j=await SY.callRaw({action:'members'}); if(!j || !j.ok) return; const up=v=>String(v||'').replace(/\s/g,'').toUpperCase(), u=(SY.user && SY.user())||{};
    const m=(j.members||[]).find(x=>u.emp && up(x.emp)===up(u.emp)); bkMePhone = m && m.phone ? (SY.fmtPhone(m.phone)||String(m.phone)) : ''; }catch(_){} }
// 로그인 없이도 직접 추가 (2026-11-28 · 운영팀이 정함 — 담당자 휴대폰에서도 넣게): 서버가 14 부터일 때만 (그 전 서버는 연락처를 받아 둘 곳이 없음 · bookPull 이 받은 BOOK_SRV)
//  로그인 없는 사람은 이름 · 연락처를 직접 적고 추가만 함 (서버 동작 bookAdd — 연락처는 서버가 bookwho 줄에 따로 저장) · 고치기 · 빼기는 로그인한 사람만
const bookGuestAdd = () => BOOK_GUEST && (+window.BOOK_SRV||0) >= 14;
let bookAddSnap='', bookAddEscAt=0;
const bookAddVals = () => [...document.querySelectorAll('#bookAdd input:not(.dtxt), #bookAdd select, #bookAdd textarea')].map(el=>el.id==='baWhoTel' && SY.telBlank && SY.telBlank(el.value) ? '' : el.value).join('\u0001');   // 저절로 들어간 010- 만 있는 것은 「적은 것」으로 치지 않음
const bookAddDirty = () => !bookAddClosed() && bookAddVals()!==bookAddSnap;
function bookAddOpen(){ if(BOOK_GUEST && !bookGuestAdd()){ toast('로그인한 사람만 직접 추가할 수 있습니다.'); return; }
  paintBookAdd(); $('#bookAddModal').hidden=false; bookAddSnap=bookAddVals(); bookAddEscAt=0; setTimeout(()=>($('#baOrg')||$('#bookAdd input'))?.focus(), 0);
  if(!bookEdit && bkMePhone===null){ const t0=($('#baWhoTel')||{}).value||'';   // 연락처를 아직 못 받았으면 받아서 넣음 (그 사이 사람이 칸을 고쳤으면 그대로 둠)
    bkMeLoad().then(()=>{ const t=$('#baWhoTel'); if(!bkMePhone || !t || bookAddClosed() || bookEdit || t.value!==t0) return; const clean=!bookAddDirty(); t.value=bkMePhone; if(clean) bookAddSnap=bookAddVals(); }); } }   // 초점은 첫 입력 칸에 (× 에 주지 않음)
function bookAddClose(){ $('#bookAddModal').hidden=true; bookEdit=null; bookImp=null; bookAddEscAt=0; paintBookAdd(); }
const PLACE_OPTS=['몽몽차방','당두봉갈'], KIND_OPTS=['동행','PPT'], COUPON_OPTS=['음료쿠폰(가가빈빈)','음료쿠폰(몽몽차방)'];
// 프로그램 예약 직접 추가의 「프로그램 항목」 = 고르는 칸 (2026-11-28 · 운영팀 요청): 품목관리의 단체(개별) 품목 — 단체 화면 예약 내역의 「프로그램(개별)」 줄과 같은 목록 · 같은 이름
//  (FIELDS 의 기본 항목 + 품목관리에 새로 넣은 단체(개별) 품목 = addCatalogProgs · 음료쿠폰처럼 다른 목록으로 가는 것은 뺌 · 예전에 손으로 적어 둔 이름은 고칠 때 그대로 남음)
// 음료쿠폰 직접 추가의 「쿠폰 종류」 (2026-12-04): 예전 두 가지 + 품목 관리의 음료쿠폰 품목(구분 「음료쿠폰」 · 이름이 음료쿠폰인 굿즈 — 단체 예약에서 온 줄과 같은 이름)
function bookCouponOpts(){ let L=[]; try{ L=goodsItems().filter(it=>isDrinkSrc(it.src)).map(it=>goodsName(it.src)); }catch(_){} return [...new Set([...COUPON_OPTS, ...L].filter(Boolean))]; }
function bookProgOpts(){ try{ return [...new Set(FIELDS.filter(f=>f[0]==='프로그램(개별)' && !isSub(f[1]) && bookCat(f[1])==='prog').map(f=>LABEL[f[1]]||f[2]).filter(Boolean))]; }catch(_){ return []; } }
function paintBookAdd(){
  const c=bookCatNow, box=$('#bookAdd'); if(!box) return;
  if(BOOK_GUEST) bookEdit=null;   // 로그인 없이는 추가만 (고치기 · 빼기는 로그인한 사람, 2026-11-21)
  let x = {};
  if(bookEdit && bookEdit.mb!=null){ const r=mbDb().rows[bookEdit.mb]; if(r) x={d:r.d, tm:r.t, org:r.n, ppl:r.p, item:r.m}; }
  else if(bookEdit && bookEdit.id) x = bkDb().rows.find(r=>r.id===bookEdit.id) || {};
  const inp=(id,ph,v,cls='')=>`<input id="${id}" class="${cls}" placeholder="${ph}"${id==='baTm'?' data-tp="range" readonly':''} value="${esc(v==null?'':v)}" autocomplete="off"${/Org|Staff|Note|Item/.test(id)?' data-ime="ko"':''}>`;
  const sel=(id,opts,v)=>`<select class="sy-sel" id="${id}">${opts.map(o=>`<option${o===v?' selected':''}>${esc(o)}</option>`).join('')}${v && !opts.includes(v)?`<option selected>${esc(v)}</option>`:''}</select>`;
  const req='<i class="ba-req" title="꼭 넣는 칸">*</i>';
  const f = c==='mb'
    ? [`<label>시간 ${inp('baTm','',x.tm,'t')}</label>`, `<label><span>예약자${req}</span> ${inp('baOrg','',x.org)}</label>`, `<label><span>인원${req}</span> ${inp('baPpl','명',x.ppl,'n')}</label>`, `<label>메뉴 ${sel('baItem', mbMenus().map(m=>m.name), x.item||'')}</label>`]
    : [`<label><span>업체${req}</span> ${inp('baOrg','',x.org)}</label>`, `<label>${c==='coupon'?'매수':'인원'} ${inp('baPpl',c==='coupon'?'장':'명',x.ppl,'n')}</label>`, `<label>시간 ${inp('baTm','',x.tm,'t')}</label>`,
       c==='rent' ? `<label>장소 ${sel('baPlace', PLACE_OPTS, x.place||'')}</label>` : c==='docent' ? `<label>종류 ${sel('baKind', KIND_OPTS, x.kind||'')}</label>` : c==='coupon' ? `<label>쿠폰 종류 ${sel('baItem', bookCouponOpts(), x.item||'')}</label>` : `<label>프로그램 항목 ${sel('baItem', ['', ...bookProgOpts()], x.item||'')}</label>`,
       `<label>담당자 이름 ${inp('baStaff','',x.staff)}</label>`, `<label class="wide">비고사항 ${inp('baNote','',x.note)}</label>`];
  box.innerHTML = `<div class="ba-h"><b>${c==='mb'?'몽몽마방':BOOK_CATS[c]} ${bookEdit?'예약 고치기':'예약 직접 추가'}</b></div>`
    + `<div class="ba-row"><label><span>날짜${req}</span> ${dboxHTML('id="baDate"', x.d||rec.date||'')}</label>${f.join('')}</div>`
    + ((()=>{ const w=BOOK_GUEST ? {n:(()=>{ try{ return localStorage.getItem('sy_guest_name')||''; }catch(_){ return ''; } })(), t:''} : bookEdit ? bkWho(bkWhoKey()) : {n:savedOwner()||'', t:bkMePhone||bkWhoLast(savedOwner()||'')}, r=bookEdit?'':req;   // 새로 넣을 때는 꼭 · 예전 줄을 고칠 때는 비어 있어도 저장
        return `<div class="ba-row ba-by"><label><span>추가한 사람 이름${r}</span> <input id="baWho" data-ime="ko" placeholder="이름" autocomplete="off" value="${esc(w.n||'')}"></label><label><span>추가한 사람 연락처${r}</span> <input id="baWhoTel" type="tel" inputmode="tel" data-tel placeholder="010-0000-0000" autocomplete="off" value="${esc(w.t||'')}"></label></div>`; })())
    + `<div class="ba-btns${bookEdit && !BOOK_GUEST ? '' : ' win-top'}">${bookEdit && !BOOK_GUEST ? '<button type="button" class="btn ba-del" id="baDel" title="이 예약을 목록에서 뺍니다 (사유를 적는 창이 뜹니다 · 기록에 남음)">이 예약 빼기</button>' : ''}<button type="button" class="btn primary" id="baSave">${bookEdit?'고치기':'추가'}</button></div>`
}
async function bookAddSave(){
  const c=bookCatNow, v=id=>(($('#'+id)||{}).value||'').trim(), d=v('baDate'), org=v('baOrg'), ppl=parseInt(v('baPpl'))||0;
  if(ppl<0){ toast(c==='coupon'?'매수는 1 이상으로 적어 주세요.':'인원은 1 이상으로 적어 주세요.'); $('#baPpl').focus(); return false; }   // 「-5」 가 그대로 -5명으로 들어가던 것 (2026-12-28 QA)
  if(!d){ toast('날짜를 고르세요.'); return false; } if(!org){ toast(c==='mb'?'예약자를 적어 주세요.':'업체를 적어 주세요.'); $('#baOrg').focus(); return false; }
  const tm=(()=>{ const s=v('baTm'); const f=typeof fmtRange==='function' ? fmtRange(s) : ''; return f || s; })();
  if(BOOK_GUEST){   // 로그인 없이 추가 (2026-11-21): 적은 이름으로 서버에 한 건 (bookAdd) → 목록 다시 받음
    const by=v('baWho'), tel=(()=>{ let t=v('baWhoTel'); if(SY.telBlank && SY.telBlank(t)) t=''; return (t && typeof fmtPhone==='function' && fmtPhone(t)) || t; })();
    if(c==='mb' && !ppl){ toast('인원을 적어 주세요.'); $('#baPpl').focus(); return false; }
    if(!by){ toast('추가한 사람 이름을 적어 주세요.'); $('#baWho')?.focus(); return false; }
    if(!tel){ toast('추가한 사람 연락처를 적어 주세요.'); $('#baWhoTel')?.focus(); return false; }
    if(tel.replace(/0\d{1,2}-\d{3,4}-\d{4}/, '')!==''){ toast('연락처를 010-0000-0000 처럼 넣어 주세요.'); $('#baWhoTel')?.focus(); return false; }
    try{ localStorage.setItem('sy_guest_name', by); }catch(_){}
    const row = c==='mb' ? {d, t:tm, n:org, p:String(ppl), m:v('baItem')} : {cat:c, d, org, ppl:String(ppl), tm, place:c==='rent'?v('baPlace'):'', kind:c==='docent'?v('baKind'):'', item:(c==='prog'||c==='coupon')?v('baItem'):'', staff:v('baStaff'), note:v('baNote')};
    try{ const j=await SY.callRaw({action:'bookAdd', db: c==='mb'?MBDB_ID:BKDB_ID, row, by, who:{n:by, t:tel}});   // who = 서버가 예약 줄과 따로 저장 (api 14)
      if(!j.ok){ toast('추가하지 못했습니다: '+j.error, 4000); return false; } }
    catch(e){ toast('추가하지 못했습니다 (인터넷 연결). 잠시 뒤 다시 눌러 주세요.'); return false; }
    await bookPull(); toast(`${c==='mb'?'몽몽마방':BOOK_CATS[c]} 예약을 추가했습니다 (${by}).`); return true; }
  // 추가한 사람 이름 · 연락처 (2026-11-28): 새로 넣을 때는 둘 다 꼭 · 연락처는 010-0000-0000 모양으로 맞춤
  const who=v('baWho'), whoTel=(()=>{ let s=v('baWhoTel'); if(SY.telBlank && SY.telBlank(s)) s=''; return (s && typeof fmtPhone==='function' && fmtPhone(s)) || s; })();
  if(c==='mb' && !ppl){ toast('인원을 적어 주세요.'); $('#baPpl').focus(); return false; }
  if($('#baWho')){ if(!bookEdit && !who){ toast('추가한 사람 이름을 적어 주세요.'); $('#baWho').focus(); return false; }
    if(!bookEdit && !whoTel){ toast('추가한 사람 연락처를 적어 주세요.'); $('#baWhoTel').focus(); return false; }
    if(whoTel && whoTel.replace(/0\d{1,2}-\d{3,4}-\d{4}/, '')!==''){ toast('연락처를 010-0000-0000 처럼 넣어 주세요.'); $('#baWhoTel').focus(); return false; } }
  if(c==='mb'){
    const row={d, t:tm, n:org, p:ppl, m:v('baItem')}, rows=[...mbDb().rows];
    const was = bookEdit && bookEdit.mb!=null ? rows[bookEdit.mb] : null;
    if(was){ row.by=was.by; if(was.guest) row.guest=was.guest; if(was.at) row.at=was.at; if(was.wk) row.wk=was.wk; if(!row.at && !row.wk && (who || whoTel)) row.wk='w'+Date.now().toString(36); rows[bookEdit.mb]=row; } else { row.by=savedOwner()||''; row.at=new Date().toISOString(); rows.push(row); }   // at = 넣은 일시 (2026-11-28 · 첫 화면 공통 업무 「예약 현황 직접 추가」 알림이 이것으로 줄을 가림 · js/portal.js commonExtra)
    const ed=!!was; bookEdit=null; await mbDbSave(rows, ed?'몽몽마방 예약을 고쳤습니다.':'몽몽마방 예약을 추가했습니다.');
    if($('#baWho')) await bkWhoSave(row.at||row.wk, who, whoTel);
    await bkLogAdd([ed ? {act:'수정', db:'mb', cat:'mb', row:bkSnap('mb', row), chg:bkChg(bkSnap('mb', was), bkSnap('mb', row))} : {act:'추가', db:'mb', cat:'mb', row:bkSnap('mb', row)}]); return true; }
  const row={ id: (bookEdit&&bookEdit.id) || 'b'+Date.now().toString(36), cat:c, d, org, ppl, tm, place:c==='rent'?v('baPlace'):'', kind:c==='docent'?v('baKind'):'', item:(c==='prog'||c==='coupon')?v('baItem'):'', staff:v('baStaff'), note:v('baNote'), by:actName()||'' };
  const was = bookEdit && bookEdit.id ? bkDb().rows.find(r=>r.id===row.id) : null;
  if(was){ row.by=was.by||row.by; if(was.guest) row.guest=was.guest; if(was.at) row.at=was.at; } else row.at=new Date().toISOString();   // 처음 넣은 사람 · 넣은 일시(at)는 그대로
  const rows=bkDb().rows.filter(r=>r.id!==row.id); rows.push(row);
  const ed=!!was; bookEdit=null; await bkDbSave(rows, ed?'예약을 고쳤습니다.':`${BOOK_CATS[c]} 예약을 추가했습니다.`);
  if($('#baWho')) await bkWhoSave(row.id, who, whoTel);
  await bkLogAdd([ed ? {act:'수정', db:'bk', cat:c, row:bkSnap('bk', row), chg:bkChg(bkSnap('bk', was), bkSnap('bk', row))} : {act:'추가', db:'bk', cat:c, row:bkSnap('bk', row)}]); return true;
}
let bookImp=null;   // (2026-11-28) 「엑셀 표를 한 번에 넣기」 는 운영팀 요청으로 없앰 (창의 접힌 칸 · 읽는 코드 모두) — 이름만 남김 (창을 열고 닫는 곳이 비움)
document.addEventListener('click', async e=>{ const t=e.target;
  if(t.id==='bookAddBtn' || t.id==='bookAddBtn2'){   /* 2026-11-28: 「＋ 직접 추가」 되살림 (창으로 · 로그인한 사람만 — bookAddOpen 이 막음) · 검색 중(모든 목록)에는 고른 목록이 없으므로 마지막으로 본 목록에 */ bookEdit=null; bookAddOpen(); return; }
  if(t.id==='baX'){ bookAddClose(); return; }
  if(t.id==='baDel' && bookEdit){ const p = bookEdit.mb!=null ? {db:'mb', i:bookEdit.mb} : {db:'bk', id:bookEdit.id}; bookAddClose(); openBkDel(p); return; }   // 창 안의 「이 예약 빼기」 → 사유를 적는 창
  if(t.id==='baSave'){ t.disabled=true; const ok=await bookAddSave(); if(!ok){ t.disabled=false; return; } bookAddClose(); return; }
  if(t.id==='baCancel'){ bookAddClose(); return; }
  if(t.dataset.bkedit){ bookEdit={id:t.dataset.bkedit}; bookAddOpen(); return; }
  if(t.dataset.bkdel){ if(BOOK_GUEST){ toast('로그인한 사람만 뺄 수 있습니다.'); return; } openBkDel({db:'bk', id:t.dataset.bkdel}); return; }   // 사유를 적는 창 (2026-11-21)
  if(t.id==='bkDelYes'){ doBkDel(); return; }
  if(t.id==='bkDelNo'){ closeBkDel(); return; }
  if(t.id==='bookLogBtn'){ openBkLog(); return; }
  if(t.id==='bkLogClose'){ $('#bkLogModal').hidden=true; return; }
  if(t.id==='bkLogAll'){ paintBkLog(); return; }
  if(t.dataset.mbedit!=null){ bookEdit={mb:+t.dataset.mbedit}; bookAddOpen(); return; }
  // 직접 추가한 줄을 누르면 고치는 창 (2026-11-28 · 「수정」 단추 대신 · 로그인한 사람만 · 줄 끝 × 는 빼기) — 모든 목록에서 찾은 표에서는 그 줄의 목록으로 맞춤
  { const tr = t.closest && !t.closest('button') && t.closest('tr[data-bkrow], tr[data-mbrow]');
    if(tr && !BOOK_GUEST && bookAddClosed()){ const c=tr.dataset.bcat; if(c==='mb' || BOOK_CATS[c]) bookCatNow=c;
      bookEdit = tr.dataset.mbrow!=null ? {mb:+tr.dataset.mbrow} : {id:tr.dataset.bkrow}; bookAddOpen(); return; } }
});
// 직접 추가 팝업: Esc = 닫기 (뒤의 예약 목록 창보다 먼저)
//  적던 것이 있으면 한 번으로는 닫지 않음 (실수로 사라지지 않게 · 3초 안에 한 번 더 누르면 닫힘 · 2026-11-28)
document.addEventListener('keydown', e=>{ if(e.key!=='Escape' || bookAddClosed()) return; e.preventDefault(); e.stopImmediatePropagation();
  if(bookAddDirty() && Date.now()-bookAddEscAt>3000){ bookAddEscAt=Date.now(); toast('적던 내용이 있습니다. 닫으려면 Esc 를 한 번 더 누르세요.', 3000); return; }
  bookAddClose(); }, true);
// ===== 예약 현황 공유 (첫 화면 3열 → group.html?book=mb|rent|docent|prog|coupon): 예약 목록 창만 한 페이지로 =====
// 로그인하지 않은 사람(book-guest)은 보기만 (직접 추가 · 수정 · 빼기 · 줄 눌러 예약 열기 없음). 로그인한 사람은 단체 화면의 예약 목록 창과 똑같이
var BOOK_ONLY = (()=>{ const q=new URLSearchParams(location.search).get('book'); return q==null ? '' : (q==='mb' || BOOK_CATS[q]) ? q : 'mb'; })();
var BOOK_GUEST = !!BOOK_ONLY && document.documentElement.classList.contains('book-guest');
if(BOOK_ONLY){ $('#crumb').textContent='예약 현황 공유'; setTimeout(()=>openBook(BOOK_ONLY), 50); }
function bookPageSync(){ if(!BOOK_ONLY) return; const t=bookCatNow==='mb'?'몽몽마방':BOOK_CATS[bookCatNow]; document.title=`${t} · 예약 현황 공유 · 사유원 운영 시스템`; $('#crumb').textContent=`예약 현황 공유 › ${t}`; history.replaceState(null,'','group.html?book='+bookCatNow); }
const bookShut = () => { if(!BOOK_ONLY) $('#bookModal').hidden=true; };   // 공유 페이지는 닫지 않음 (메뉴로는 헤더)
// ===== 담당 일정 (2026-11-21 · 2026-11-23 고침): 「이름」 = 담당 칸에 있는 이름 중에서 고름(직접 치지 않음 · 이 브라우저에 기억)
//  담당 칸(대관 · 도슨트 · 프로그램 · 음료쿠폰)에 여러 이름이 있으면(쉼표 · 줄바꿈 · / · 띄어쓰기) 한 사람씩 나눔
//  출력하기 = 그 사람 일정을 표 이미지로 (일자 · 업체 · 인원 · 시간 · 종류, 휴대폰 세로 폭) · 모든 담당 출력 = 담당마다 한 장씩
var BKME_LS='sy_book_me', BKRANGE_LS='sy_book_range';
const staffNames = s => [...new Set(String(s||'').split(/[\n,\/·&+、;]+|\s+/).map(v=>v.replace(/[()[\]]/g,'').replace(/(선생님|님|담당)$/,'').trim()).filter(v=>v.length>=2 && !/^\d+$/.test(v)))];
function bkMe(){ const el=document.getElementById('bookMeName'); return el ? el.value.trim() : ''; }
const isMine = (x, me) => { if(!me) return false; if(staffNames(x.staff).includes(me)) return true; const n=normSrc(me); return !!n && normSrc(x.staff).includes(n); };
const bkRangeDays = () => { const el=document.getElementById('bookRange'); return Math.max(7, parseInt(el && el.value)||7); };
function bkDays(){ const t0=new Date(); t0.setHours(0,0,0,0); return [...Array(bkRangeDays()+1)].map((_,i)=>{ const d=new Date(t0); d.setDate(d.getDate()+i); return ymd(d); }); }   // 오늘 + n일
// 담당 이름 목록: 오늘 이후 대관 · 도슨트 · 프로그램 · 음료쿠폰의 담당 칸에 있는 이름 (가나다순)
function bkStaffList(){ const today=todayYmd(), set=new Set(); [...bookRows(true), ...manualRows()].filter(x=>x.d>=today && BOOK_CATS[x.cat]).forEach(x=>staffNames(x.staff).forEach(n=>set.add(n))); return [...set].sort((a,b)=>a.localeCompare(b,'ko')); }
function bkFillNames(){ try{ bkFillNames0(); }catch(e){ console.warn('담당 이름 목록', e); } }
function bkFillNames0(){ const el=document.getElementById('bookMeName'); if(!el || el.tagName!=='SELECT') return;
  const names=bkStaffList(); let cur=el.value || el.dataset.saved || '';
  if(!cur){ try{ cur=(SY.user()||{}).name || localStorage.getItem('sy_guest_name') || ''; }catch(_){} if(!names.includes(cur)) cur=''; }   // 처음: 로그인 이름이 담당 목록에 있으면 그 이름
  const list=cur && !names.includes(cur) ? [cur, ...names] : names, T=SY.teamPick(list, cur), sig=T.names.join('|')+'#'+cur+'#'+list.length;   // 고른 이름이 목록에서 없어져도 그대로 둠 · 기본은 내 팀 멤버만 + 「다른 팀 보기…」 (2026-12-05 · 헌법 스물넷)
  if(el.dataset.sig===sig) return; el.dataset.sig=sig;
  el.innerHTML = `<option value="">담당자 고르기</option>` + T.names.map(n=>`<option${n===cur?' selected':''}>${esc(n)}</option>`).join('') + T.more; el.value=cur; }
document.addEventListener('sy-teamdata', ()=>bkFillNames());
(function(){ const el=document.getElementById('bookMeName'); if(!el) return;
  try{ el.dataset.saved=localStorage.getItem(BKME_LS)||''; const rg=document.getElementById('bookRange'); if(rg){ const v=localStorage.getItem(BKRANGE_LS); if(v) rg.value=v; rg.addEventListener('change', ()=>{ try{ localStorage.setItem(BKRANGE_LS, rg.value); }catch(_){} }); } }catch(_){}
  // 이름 목록은 예약 목록을 그릴 때 채움 (paintBook · 여기서 부르면 아직 준비 안 된 함수가 있음)
  el.addEventListener('change', ()=>{ try{ localStorage.setItem(BKME_LS, el.value); }catch(_){} el.dataset.saved=el.value; if($('#bookMine').checked) paintBook(); });
  $('#bookMine').addEventListener('change', ()=>{ if($('#bookMine').checked && !bkMe()){ $('#bookMine').checked=false; toast('이름을 먼저 골라 주세요.'); el.focus(); return; } paintBook(); });
  $('#bookPrint').addEventListener('click', ()=>bookPrintImg());
  $('#bookPrintAll').addEventListener('click', ()=>bookPrintAll());
})();
const BK_COLOR = { rent:['#e7efe2','#4f6b3f'], docent:['#cfe3c6','#1f5a2c'], prog:['#f6ecdc','#8a5a1c'], coupon:['#f9e9e5','#b3412e'] };   // [바탕, 글자 · 테두리]
function bkTm(x){ const m=String(x.tm||'').match(/(\d{1,2})\s*:\s*(\d{2})(?:\s*[~\-–]\s*(\d{1,2})\s*:\s*(\d{2}))?/); if(!m) return null;
  const a=+m[1]*60+(+m[2]); let b = m[3]!=null ? +m[3]*60+(+m[4]) : a+(x.hrs?x.hrs*60:60); if(b<=a) b=a+60; return [a,b]; }
function bkTitle(x){ return x.cat==='docent' ? `도슨트${x.kind?' · '+x.kind:''}` : x.cat==='rent' ? `대관${x.place?' · '+x.place:''}` : x.cat==='coupon' ? (x.item||'음료쿠폰') : (x.item||'프로그램'); }
const bkHM = m => `${Math.floor(m/60)}:${String(m%60).padStart(2,'0')}`;
// 표 한 줄에 들어갈 값: 시간(시작~끝) · 종류(구분 + 자세히) · 덧붙임(출발지)
function bkRowVals(x){ const se=bkTm(x), hasEnd=/[~\-–]/.test(x.tm||'') || x.hrs;
  const time = se ? (hasEnd ? `${bkHM(se[0])}~${bkHM(se[1])}` : bkHM(se[0])) : (x.tm||'미정');
  const det = x.cat==='docent' ? [x.kind, x.hrs?`${x.hrs}시간`:''].filter(Boolean).join(' · ') : x.cat==='rent' ? [x.place, x.hrs?`${x.hrs}시간`:''].filter(Boolean).join(' · ') : x.cat==='coupon' ? (x.item||'') : [x.item, x.hrs?`${x.hrs}시간`:''].filter(Boolean).join(' · ');
  const crs=(String(x.note||'').match(/출발지\s*([^·]+)/)||[])[1];
  return { time, kind:BOOK_CATS[x.cat]||'', det, sub: crs ? `출발지 ${crs.trim()}` : '' }; }
const bkSortKey = x => x.d + String((bkTm(x)||[9999])[0]).padStart(4,'0');
// 한 사람 일정 → 표 이미지 (휴대폰 세로 폭 1080px). 돌려주는 값: {blob, name, n}
async function bkTableImg(me, days){
  const evs=[...bookRows(true), ...manualRows()].filter(x=>BOOK_CATS[x.cat] && days.includes(x.d) && isMine(x, me)).sort((a,b)=>bkSortKey(a).localeCompare(bkSortKey(b)));
  const W=1080, PAD=48, FONT=getComputedStyle(document.body).fontFamily || 'sans-serif', f=(px,b)=>`${b?'700 ':''}${px}px ${FONT}`;
  const COLS=[['구분',124,'c'],['일자',136,'c'],['업체',0,'l'],['인원',90,'c'],['시간',184,'c'],['종류',210,'c']], TW=W-PAD*2; COLS[2][1]=TW-COLS.reduce((s,c)=>s+c[1],0);   // 「구분」 열 (2026-11-28 · 일자 앞 · 단체예약 / 직접 추가)
  const probe=document.createElement('canvas').getContext('2d');
  const wrap=(text,w,px,b,max)=>{ probe.font=f(px,b); const out=[]; let line=''; for(const ch of String(text||'')){ if(probe.measureText(line+ch).width>w && line){ out.push(line); line=ch; } else line+=ch; } if(line) out.push(line);
    if(out.length>max){ const k=out.slice(0,max); let l=k[max-1]; while(l && probe.measureText(l+'…').width>w) l=l.slice(0,-1); k[max-1]=l+'…'; return k; } return out; };
  const rows=evs.map(x=>{ const v=bkRowVals(x), dt=new Date(x.d+'T00:00'), w1=COLS[2][1]-36, w4=COLS[5][1]-24;
    const org=wrap(x.org, w1, 30, 1, 3), sub=v.sub ? wrap(v.sub, w1, 24, 0, 1) : [], det=v.det ? wrap(v.det, w4, 24, 0, 2) : [];
    const h=Math.max(96, 30+org.length*40+sub.length*32, 30+38+det.length*32);
    return {x, v, org, sub, det, h, dl:`${dt.getMonth()+1}/${dt.getDate()}(${DOW[dt.getDay()]})`, red:isRedDay(x.d)}; });
  const HEAD=200, TH=84, FOOT=90, body=rows.reduce((s,r)=>s+r.h,0) || 130;
  const H=HEAD+TH+body+FOOT, cv=document.createElement('canvas'); cv.width=W; cv.height=H; const ctx=cv.getContext('2d'); ctx.textBaseline='top';
  ctx.fillStyle='#f5f3ee'; ctx.fillRect(0,0,W,H);
  ctx.fillStyle='#2b2a26'; ctx.font=f(52,1); ctx.fillText(`${me} 님 일정`, PAD, 50);
  const d0=new Date(days[0]+'T00:00'), d1=new Date(days[days.length-1]+'T00:00');
  ctx.fillStyle='#7a766b'; ctx.font=f(28); ctx.fillText(`사유원 · ${d0.getMonth()+1}/${d0.getDate()}(${DOW[d0.getDay()]}) ~ ${d1.getMonth()+1}/${d1.getDate()}(${DOW[d1.getDay()]}) · ${evs.length}건`, PAD, 124);
  // 표 (둥근 모서리)
  const tx=PAD, ty=HEAD, th=TH+body, R=18;
  ctx.save(); ctx.beginPath(); ctx.moveTo(tx+R,ty); ctx.arcTo(tx+TW,ty,tx+TW,ty+th,R); ctx.arcTo(tx+TW,ty+th,tx,ty+th,R); ctx.arcTo(tx,ty+th,tx,ty,R); ctx.arcTo(tx,ty,tx+TW,ty,R); ctx.closePath(); ctx.clip();
  ctx.fillStyle='#fff'; ctx.fillRect(tx,ty,TW,th);
  ctx.fillStyle='#3f5440'; ctx.fillRect(tx,ty,TW,TH);
  { let cx=tx; ctx.font=f(28,1); ctx.fillStyle='#fff'; COLS.forEach(([n,w,al])=>{ ctx.textAlign=al==='c'?'center':'left'; ctx.fillText(n, al==='c'?cx+w/2:cx+18, ty+26); cx+=w; }); ctx.textAlign='left'; }
  let y=ty+TH;
  rows.forEach((r,i)=>{ ctx.fillStyle= i%2 ? '#faf8f3' : '#fff'; ctx.fillRect(tx,y,TW,r.h); if(i){ ctx.fillStyle='#ebe7dd'; ctx.fillRect(tx,y,TW,2); }
    let cx=tx; const mid=y+r.h/2;
    { const m=!!r.x.manual, lb=BK_SRC[m?'m':'g']; ctx.textAlign='center'; ctx.font=f(21,1); const kw=ctx.measureText(lb).width+22; ctx.fillStyle=m?'#f6ecdc':'#e7efe2'; ctx.fillRect(cx+COLS[0][1]/2-kw/2, mid-16, kw, 32); ctx.fillStyle=m?'#8a5a1c':'#4f6b3f'; ctx.fillText(lb, cx+COLS[0][1]/2, mid-11); cx+=COLS[0][1]; }   // 구분 (색 이름표)
    ctx.textAlign='center'; ctx.font=f(28); ctx.fillStyle=r.red?'#b3412e':'#2b2a26'; ctx.fillText(r.dl, cx+COLS[1][1]/2, mid-16); cx+=COLS[1][1];   // 일자
    ctx.textAlign='left'; { const bh=r.org.length*40+r.sub.length*32; let yy=mid-bh/2;   // 업체 (+ 출발지)
      ctx.font=f(30,1); ctx.fillStyle='#2b2a26'; r.org.forEach(s=>{ ctx.fillText(s, cx+18, yy+2); yy+=40; });
      ctx.font=f(24); ctx.fillStyle='#7a766b'; r.sub.forEach(s=>{ ctx.fillText(s, cx+18, yy+2); yy+=32; }); } cx+=COLS[2][1];
    ctx.textAlign='center'; ctx.font=f(28); ctx.fillStyle='#2b2a26'; ctx.fillText(r.x.ppl?`${r.x.ppl}${r.x.cat==='coupon'?'장':'명'}`:'-', cx+COLS[3][1]/2, mid-16); cx+=COLS[3][1];   // 인원
    ctx.fillStyle=r.v.time==='미정'?'#b3412e':'#2b2a26'; ctx.fillText(r.v.time, cx+COLS[4][1]/2, mid-16); cx+=COLS[4][1];   // 시간
    { const [bg,fg]=BK_COLOR[r.x.cat]||BK_COLOR.prog, kh=30+(r.det.length?8+r.det.length*32:0); let ky=mid-kh/2;   // 종류: 구분 (색 이름표) + 자세히
      ctx.font=f(22,1); const kw=ctx.measureText(r.v.kind).width+26; ctx.fillStyle=bg; ctx.fillRect(cx+COLS[5][1]/2-kw/2, ky, kw, 30); ctx.fillStyle=fg; ctx.fillText(r.v.kind, cx+COLS[5][1]/2, ky+4); ky+=38;
      ctx.font=f(24); ctx.fillStyle='#4a4740'; r.det.forEach(s=>{ ctx.fillText(s, cx+COLS[5][1]/2, ky); ky+=32; }); }
    ctx.textAlign='left'; y+=r.h; });
  if(!rows.length){ ctx.textAlign='center'; ctx.font=f(28); ctx.fillStyle='#7a766b'; ctx.fillText('이 기간에 담당 일정이 없습니다', tx+TW/2, y+48); ctx.textAlign='left'; }
  ctx.restore();
  ctx.fillStyle='#9a968b'; ctx.font=f(22); ctx.fillText(`사유원 예약 현황 · 담당 「${me}」 · ${dtLabel(new Date().toISOString())} 출력`, PAD, H-FOOT+30);
  const blob=await new Promise(r=>cv.toBlob(r, 'image/png'));
  window.__bkPrintCanvas=cv;   // 마지막으로 만든 이미지 (확인용)
  return { blob, n:evs.length, name:`담당일정_${me}_${days[0].replace(/-/g,'')}-${days[days.length-1].slice(5).replace('-','')}.png` };
}
const bkDownload = (blob, name) => { const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href), 4000); };
async function bkSave(files, title){   // 휴대폰은 이미지 보기 창(저장 · 길게 눌러 저장 · 공유), 컴퓨터는 파일로 내려받기 (여러 장이면 차례로)
  if(!files.length) return false;
  if(matchMedia('(pointer:coarse)').matches){ await bkShowImg(files[0], title); return true; }   // 2026-11-24: 바로 공유 창을 띄우면 「이미지 저장」이 없는 휴대폰이 있어서
  for(let i=0;i<files.length;i++){ bkDownload(files[i], files[i].name); if(i<files.length-1) await new Promise(r=>setTimeout(r, 450)); } return true; }
// 휴대폰: 만든 표 이미지를 화면 가득 보여 주고 「이미지 저장」(내려받기) · 「공유」 · 길게 눌러 저장 (2026-11-24)
const bkDataUrl = blob => new Promise((ok, no)=>{ const r=new FileReader(); r.onload=()=>ok(r.result); r.onerror=no; r.readAsDataURL(blob); });
async function bkShowImg(file, title){
  let o=document.getElementById('bkImgView');
  if(!o){ o=document.createElement('div'); o.id='bkImgView'; o.className='bk-imgview';
    o.innerHTML='<div class="bkv-top"><b></b><button type="button" class="win-x in-row" data-bkv="x" title="닫기" aria-label="닫기">×</button></div><div class="bkv-img"><img alt="일정 표 이미지"></div>'
      + '<div class="bkv-btns"><a class="btn primary" data-bkv="save">이미지 저장</a><button type="button" class="btn" data-bkv="share">공유</button></div><p class="bkv-hint">저장이 안 되면 위 이미지를 길게 눌러 「이미지 저장」 · 「사진에 저장」을 고르세요.</p>';
    o.addEventListener('click', async e=>{ const a=e.target.closest('[data-bkv]'); if(!a) return;
      if(a.dataset.bkv==='x'){ o.hidden=true; return; }
      if(a.dataset.bkv==='share'){ const f=o._file; try{ if(navigator.canShare && navigator.canShare({files:[f]})) await navigator.share({files:[f], title:o._title}); else toast('이 휴대폰은 공유를 지원하지 않습니다. 「이미지 저장」을 눌러 주세요.'); }catch(_){} } });
    document.body.appendChild(o); }
  const url=await bkDataUrl(file);
  o._file=file; o._title=title; o.querySelector('.bkv-top b').textContent=title; o.querySelector('img').src=url;
  const a=o.querySelector('[data-bkv="save"]'); a.href=url; a.download=file.name;
  o.querySelector('[data-bkv="share"]').hidden=!(navigator.canShare && navigator.canShare({files:[file]}));
  o.hidden=false;
}
async function bookPrintImg(){
  const me=bkMe(); if(!me){ toast('이름을 먼저 골라 주세요.'); $('#bookMeName').focus(); return; }
  const r=await bkTableImg(me, bkDays()); if(!r.blob){ toast('이미지를 만들지 못했습니다.'); return; }
  if(await bkSave([new File([r.blob], r.name, {type:'image/png'})], `${me} 님 일정`)) toast(r.n ? `「${me}」 일정 ${r.n}건을 표로 저장했습니다.` : '이 기간에 담당 일정이 없습니다 (빈 표를 저장했습니다).', 3000);
}
// 모든 담당 출력 (관리자용): 이 기간에 일정이 있는 담당마다 한 장씩 → 그 사람에게 나눠 주기
async function bookPrintAll(){
  const days=bkDays(), rows=[...bookRows(true), ...manualRows()].filter(x=>BOOK_CATS[x.cat] && days.includes(x.d));
  const names=[...new Set(rows.flatMap(x=>staffNames(x.staff)))].sort((a,b)=>a.localeCompare(b,'ko'));
  if(!names.length){ toast('이 기간에 담당이 들어간 일정이 없습니다.'); return; }
  const btn=$('#bookPrintAll'), txt=btn.textContent; btn.disabled=true; btn.textContent='만드는 중…';
  try{ const files=[]; for(const n of names){ const r=await bkTableImg(n, days); if(r.blob && r.n) files.push(new File([r.blob], r.name, {type:'image/png'})); }
    if(await bkSave(files, '담당별 일정')) toast(`담당 ${files.length}명의 일정을 한 장씩 저장했습니다 (${names.join(' · ')}).`, 4200); }
  finally{ btn.disabled=false; btn.textContent=txt; }
}
// ===== 이미지 출력 (2026-12-04 운영팀 요청 · 제목 줄 #bookShot): 담당을 고르지 않고 지금 보이는 목록(고른 보기 · 찾기 · 지난 예약 · 이 담당만 보기 그대로)을 표 이미지 한 장으로
//  화면의 표를 읽어 그림판에 그림 — 보기마다 칸이 같음(BK_COLS) · 모든 목록에서 찾은 결과는 목록마다 묶음 · 휴대폰은 담당 일정과 같은 이미지 보기 창(bkSave)
function bkShotParts(){
  const read = tb => [...tb.querySelectorAll('tr:not(.sy-skel-tr)')].filter(tr=>tr.cells.length>1).map(tr=>[...tr.cells].map((td,i)=>{ const o=td.querySelector('.bk-org'), t=(o ? [...o.children].map(e=>e.textContent.trim()).filter(Boolean).join('\u0001') : i===6 ? td.innerText : td.textContent)||'';   /* 업체 이름 + 아래 고객 담당자 줄은 붙지 않게 「 · 」 로 (2026-12-16 · 예전엔 「가상고등학교이선생(…)」 처럼 붙어 나옴) */ return t.replace(/\s*\n\s*/g,' · ').replace(/\s+/g,' ').trim(); }));
  if(!$('#bookAll').hidden) return [...document.querySelectorAll('#bookAll .bk-all-box')].map(b=>{ const k=(b.querySelector('tbody')||{}).id||''; return { k:k.replace('bkAllB-',''), rows:read(b.querySelector('tbody')) }; });
  return [{ k:bookCatNow, rows:read(bookCatNow==='mb' ? $('#mbdbBody') : $('#bookBody')) }];
}
// 몽몽마방 줄은 「결제」 열이 하나 더 있음 → 다른 목록과 같은 8칸 그림에서는 결제를 비고 앞에 붙임 (모든 목록에서 찾은 결과 이미지)
const bkShot8 = (k, c) => k==='mb' && c.length===9 ? [...c.slice(0,7), [c[7] && `${c[7]} 결제`.replace('미정 결제','결제 미정'), c[8]].filter(Boolean).join(' · ')] : c;
async function bkShotImg(){
  const parts=bkShotParts(), n=parts.reduce((s,p)=>s+p.rows.length,0), all=!$('#bookAll').hidden;
  const W=1600, PAD=48, FONT=getComputedStyle(document.body).fontFamily || 'sans-serif', f=(px,b)=>`${b?'700 ':''}${px}px ${FONT}`;
  const FIX=[150,170,200,0,110,0,0,0], FLEX=[0,0,0,3,0,3,2,4], TW=W-PAD*2, rest=TW-FIX.reduce((s,v)=>s+v,0), fw=FLEX.reduce((s,v)=>s+v,0), CW=FIX.map((v,i)=>v||Math.floor(rest*FLEX[i]/fw));
  const AL=['c','c','c','l','c','l','l','l'];
  const probe=document.createElement('canvas').getContext('2d');
  const wrap=(text,w,px,b,max)=>{ probe.font=f(px,b); const fits=s=>probe.measureText(s).width<=w, out=[]; let line='';   // 띄어쓰기에서 먼저 줄을 바꾸고, 한 낱말이 칸보다 길면 글자 단위로
    for(const tok of String(text||'').split(/(?<=\s)/)){ if(fits(line+tok)){ line+=tok; continue; } if(line.trim()){ out.push(line.trim()); line=''; }
      for(const ch of tok){ if(!fits(line+ch) && line){ out.push(line); line=ch; } else line+=ch; } }
    if(line.trim()) out.push(line.trim());
    if(out.length>max){ const k=out.slice(0,max); let l=k[max-1]; while(l && probe.measureText(l+'…').width>w) l=l.slice(0,-1); k[max-1]=l+'…'; return k; } return out; };
  const LH=36, SEC=all?70:0, TH=72, HEAD=190, FOOT=86;
  const secs=parts.map(p=>({...p, rows:p.rows.map(c0=>{ let sub3=99; const c=bkShot8(p.k, c0), lines=c.map((t,i)=>i===0?[t]:i===3?(([a,b])=>{ const L=wrap(a, CW[3]-28, 27, true, 6); sub3=L.length; return b ? [...L, ...wrap(b.replace(/\s*\(/,' ('), CW[3]-28, 22, false, 3)] : L; })(String(t).split('\u0001')):wrap(t, CW[i]-28, 26, false, i===7?99:6));   /* 비고는 줄임표 없이 끝까지 (2026-12-16 운영팀 「모든 사안이 잘 보이게」) */ return {c, lines, sub3, h:Math.max(78, 26+Math.max(...lines.map(l=>l.length))*LH)}; })}));
  const body=secs.reduce((s,p)=>s+SEC+TH+(p.rows.reduce((a,r)=>a+r.h,0)||110)+(all?24:0),0);
  const H=HEAD+body+FOOT, cv=document.createElement('canvas'); cv.width=W; cv.height=H; const ctx=cv.getContext('2d'); ctx.textBaseline='top';
  ctx.fillStyle='#f5f3ee'; ctx.fillRect(0,0,W,H);
  const title=$('#bookTitle').textContent||'예약 목록';
  ctx.fillStyle='#2b2a26'; ctx.font=f(52,1); ctx.fillText(title, PAD, 48);
  const cond=bkShotCond(n);
  ctx.fillStyle='#7a766b'; ctx.font=f(28); ctx.fillText(`사유원 예약 현황 · ${cond}`, PAD, 122);
  let y=HEAD;
  secs.forEach(p=>{
    if(all){ const [bg,fg]=(BK_ALL_COLOR[p.k]||[]).map(v=>v.startsWith('var(')?getComputedStyle(document.documentElement).getPropertyValue(v.slice(4,-1)).trim()||'#ddd':v); ctx.font=f(28,1); const nm=`${BK_ALL_NAME[p.k]||''}`, kw=ctx.measureText(nm).width+36; ctx.fillStyle=bg; ctx.fillRect(PAD, y+12, kw, 44); ctx.fillStyle=fg; ctx.fillText(nm, PAD+18, y+20); ctx.fillStyle='#7a766b'; ctx.font=f(24); ctx.fillText(`${p.rows.length}건`, PAD+kw+14, y+24); y+=SEC; }
    const heads=BK_COLS(p.k).filter(h=>h!=='결제'), th=TH+(p.rows.reduce((a,r)=>a+r.h,0)||110), R=16;
    ctx.save(); ctx.beginPath(); ctx.moveTo(PAD+R,y); ctx.arcTo(PAD+TW,y,PAD+TW,y+th,R); ctx.arcTo(PAD+TW,y+th,PAD,y+th,R); ctx.arcTo(PAD,y+th,PAD,y,R); ctx.arcTo(PAD,y,PAD+TW,y,R); ctx.closePath(); ctx.clip();
    ctx.fillStyle='#fff'; ctx.fillRect(PAD,y,TW,th); ctx.fillStyle='#3f5440'; ctx.fillRect(PAD,y,TW,TH);
    { let cx=PAD; ctx.font=f(26,1); ctx.fillStyle='#fff'; heads.forEach((h,i)=>{ ctx.textAlign=AL[i]==='c'?'center':'left'; ctx.fillText(h, AL[i]==='c'?cx+CW[i]/2:cx+14, y+22); cx+=CW[i]; }); ctx.textAlign='left'; }
    let ry=y+TH;
    p.rows.forEach((r,ri)=>{ ctx.fillStyle=ri%2?'#faf8f3':'#fff'; ctx.fillRect(PAD,ry,TW,r.h); if(ri){ ctx.fillStyle='#ebe7dd'; ctx.fillRect(PAD,ry,TW,2); }
      let cx=PAD; const mid=ry+r.h/2;
      r.lines.forEach((ls,i)=>{ if(i===0){ const m=r.c[0]===BK_SRC.m; ctx.textAlign='center'; ctx.font=f(21,1); const kw=ctx.measureText(r.c[0]).width+22; ctx.fillStyle=m?'#f6ecdc':'#e7efe2'; ctx.fillRect(cx+CW[0]/2-kw/2, mid-16, kw, 32); ctx.fillStyle=m?'#8a5a1c':'#4f6b3f'; ctx.fillText(r.c[0], cx+CW[0]/2, mid-11); }
        else { ctx.textAlign=AL[i]==='c'?'center':'left'; let yy=mid-ls.length*LH/2+4; ls.forEach((s,k)=>{ const sb=i===3 && k>=r.sub3;   /* 업체 아래 고객 담당자 줄 = 작은 회색 (2026-12-16) */ ctx.font=sb ? f(22) : f(i===3?27:26, i===3); ctx.fillStyle=sb ? '#7a766b' : i===7?'#4a4740':'#2b2a26'; ctx.fillText(s, AL[i]==='c'?cx+CW[i]/2:cx+14, yy+(sb?4:0)); yy+=LH; }); }
        cx+=CW[i]; });
      ctx.textAlign='left'; ry+=r.h; });
    if(!p.rows.length){ ctx.textAlign='center'; ctx.font=f(28); ctx.fillStyle='#7a766b'; ctx.fillText('예약이 없습니다', PAD+TW/2, ry+40); ctx.textAlign='left'; }
    ctx.restore(); y+=th+(all?24:0); });
  ctx.fillStyle='#9a968b'; ctx.font=f(22); ctx.fillText(`사유원 예약 현황 · ${dtLabel(new Date().toISOString())} 출력`, PAD, H-FOOT+30);
  const blob=await new Promise(r=>cv.toBlob(r, 'image/png'));
  window.__bkPrintCanvas=cv;
  const nm=all ? '찾기' : (bookCatNow==='mb' ? '몽몽마방' : BOOK_CATS[bookCatNow]);
  return { blob, n, title, name:`예약현황_${nm}_${todayYmd().replace(/-/g,'')}.png` };
}
// 이미지 위 작은 줄: 고른 날짜 · 찾기 · 담당 · 건수
function bkShotCond(n){ const F=bkFind(), me=bkMe(), mine=$('#bookMine').checked && !!me && bookCatNow!=='mb', past=$('#bookPast').checked;
  return [F.from||F.to ? `날짜 ${F.from===F.to||!F.to ? dateLabel(F.from||F.to) : `${dateLabel(F.from)} ~ ${dateLabel(F.to)}`}` : (past?'지난 예약 포함':'오늘부터'), F.q?`찾기 「${$('#bfQ').value.trim()}」`:'', mine?`담당 「${me}」`:'', `${n}건`].filter(Boolean).join(' · '); }
// 몽몽마방 목록의 이미지 출력 (2026-12-16 운영팀 「이미지가 깨져서 나옴 · 추후과업 몽몽마방 것처럼」): 추후과업 「몽몽마방 관련 과업」의 예약 목록 이미지와 같은 그리기(listTableImg) —
//  단체 이름 아래 고객 담당자 「이름(전화번호)」 를 작은 둘째 줄로 · 지금 보이는 목록(찾기 · 지난 예약 그대로) · 결제(미정 빨강) · 담당(영업 담당) · 비고까지 · 폭 1280
async function mbShotImg(){ const list=mbVisible(), title=$('#bookTitle').textContent||'몽몽마방 예약 목록';
  const r=await listTableImg({ title, rows:list, w:900, head:`사유원 예약 현황 · ${bkShotCond(list.length)}`, empty:'보이는 몽몽마방 예약이 없습니다', note:x=>x.note,
    cols:[['일자',110,'c',x=>({t:dateLabel(x.d), red:isRedDay(x.d)})], ['시간',124,'c',x=>({t:x.t||'미정', red:!x.t})], ['단체',0,'l',x=>({t:x.n, px:21, b:1, sub:x.ct||''})], ['인원',64,'c',x=>({t:x.p ? x.p+'명' : '-'})], ['메뉴',140,'l',x=>({t:x.m||''})],
      ['결제',72,'c',x=>({t:mbPayTxt(x.pay).replace(/ ?결제 ?/,'')||'', red:x.pay==='미정'})], ['담당',100,'c',x=>({t:x.staff||''})]] });   /* 비고는 열이 아니라 그 줄 아래 표 폭 가득 · 폭 900 (2026-12-16 운영팀 「추후과업처럼 · 카카오톡에서 한눈에」) */
  return { ...r, title, name:`예약현황_몽몽마방_${todayYmd().replace(/-/g,'')}.png` }; }
// 대관 · 도슨트 · 프로그램 · 음료쿠폰 이미지 출력도 몽몽마방과 같게 (2026-12-16 운영팀): 폭 900 · 단체 아래 고객 담당자 · 비고는 그 줄 아래 표 폭 가득 · 어느 칸도 줄이지 않음
async function genShotImg(c){ const list=genVisible(c).list, title=$('#bookTitle').textContent||`${BOOK_CATS[c]} 예약 목록`;
  const r=await listTableImg({ title, rows:list, w:900, head:`사유원 예약 현황 · ${bkShotCond(list.length)}`, empty:`보이는 ${BOOK_CATS[c]} 예약이 없습니다`, note:x=>x.note,
    cols:[['일자',110,'c',x=>({t:dateLabel(x.d), red:isRedDay(x.d)})], ['시간',124,'c',x=>({t:x.tm||(c==='docent'?'미정':'-')})], ['단체',0,'l',x=>({t:x.org, px:21, b:1, sub:x.ct||''})],
      ['인원',64,'c',x=>({t:x.ppl ? x.ppl+(c==='coupon'?'장':'명') : '-'})], [BK_CONTENT[c]||'내용',170,'l',x=>({t:bkWhat(x)})], ['담당',110,'c',x=>({t:x.staff||''})]] });
  return { ...r, title, name:`예약현황_${BOOK_CATS[c]}_${todayYmd().replace(/-/g,'')}.png` }; }
async function bookShot(){
  if(document.querySelector('#bookModal .book-pane:not([hidden]) [aria-busy]')){ toast('예약 목록을 불러오는 중입니다. 잠시 뒤에 눌러 주세요.'); return; }
  const btn=$('#bookShot')||{}; btn.disabled=true;
  try{ const r=await (!$('#bookAll').hidden ? bkShotImg() : bookCatNow==='mb' ? mbShotImg() : genShotImg(bookCatNow)); if(!r.blob){ toast('이미지를 만들지 못했습니다.'); return; }
    if(await bkSave([new File([r.blob], r.name, {type:'image/png'})], r.title)) toast(r.n ? `${r.title} ${r.n}건을 표 이미지로 저장했습니다.` : '보이는 예약이 없습니다 (빈 표를 저장했습니다).', 3000); }
  finally{ btn.disabled=false; }
}
{ const sb=document.getElementById('bookShot'); if(sb) sb.addEventListener('click', ()=>bookShot()); }   // 예전 HTML(단추 없음)이 브라우저에 남아 있어도 화면이 멈추지 않게
function openBook(c){ bookTabWinOn(); bookCatNow=c; bookEdit=null; bookImp=null; $('#bookModal').hidden=false; paintBook(); bookPageSync(); bkMeLoad(); }
//  탭(몽몽마방 · 대관 · 도슨트 · 프로그램 · 음료쿠폰)을 바꿔도 창 윗변 그대로 (2026-12-24 · 공통 SY_TABWIN · 헌법 스물여덟 6) — 「예약 현황 공유」 한 화면 주소(book-only)는 창이 아니라 화면이라 걸지 않음
let bookTabWin=false;
function bookTabWinOn(){ if(bookTabWin || BOOK_ONLY) return; bookTabWin=true;
  SY_TABWIN.bind($('#bookModal > section'), {full:true}); }   // 탭 · 찾기 · 지난 예약 · 내 담당만으로 줄 수가 바뀌어도 — 가장 긴 높이 = 창의 높이 한계
document.addEventListener('click', e=>{ const b=e.target.closest && e.target.closest('[data-book]'); if(b) openBook(b.dataset.book); const t=e.target.closest && e.target.closest('#bookTabs [data-bt]'); if(t){ bookCatNow=t.dataset.bt; bookEdit=null; { const q=$('#bfQ'); if(q) q.value=''; } paintBook(); bookPageSync(); } });   // 탭을 누르면 검색어(모든 목록에서 찾기)를 지우고 그 목록으로 (2026-11-27)
$('#bookClose').onclick=bookShut;
$('#bookPast').onchange=paintBook;
$('#bookModal').addEventListener('mousedown', e=>{ if(e.target.id==='bookModal') bookShut(); });
document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !$('#bookModal').hidden && !BOOK_ONLY){ e.preventDefault(); $('#bookModal').hidden=true; } });
['#bookBody','#mbdbBody','#bookAll'].forEach(sel=>$(sel).addEventListener('click', e=>{ if(e.target.closest('button')) return; const tr=e.target.closest('tr[data-bopen]'); if(!tr || !tr.dataset.bopen) return; const r=cache.find(x=>x.id===tr.dataset.bopen); if(!r || BOOK_GUEST) return;
  if(BOOK_ONLY){ BOOK_ONLY=''; document.documentElement.classList.remove('book-only'); history.replaceState(null,'','group.html'); document.title='단체고객 응대 · 사유원 운영 시스템'; $('#crumb').textContent='단체고객 응대'; }   // 공유 페이지 → 단체 화면으로 바뀌며 그 예약을 엶 (나의 할일 단독 화면과 같음)
  $('#bookModal').hidden=true; openRecordG(r); }));

// 몽몽마방 예약 목록 (직접 추가 · 수정 · 빼기)
function mbYear(m,d){ const t=new Date(); t.setHours(0,0,0,0); let y=t.getFullYear(); const c=new Date(y,m-1,d); if(c-t < -120*864e5) y++; else if(c-t > 245*864e5) y--; return y; }   // 연도가 없으면 오늘에 가까운 쪽
// 몽몽마방 예약 목록 = 직접 넣은 예약 + 단체 예약(예약접수)의 몽몽마방 식사 자동 (대관 · 도슨트 · 프로그램처럼, 지금 열어 둔 예약은 빼고) (2026-11-16)
// 몽몽마방 예약 현황에 들어갈 식사: 몽몽마방 줄(mabangL · 시간 · 메뉴) + 관람+식사 패키지 중 몽몽마방이 든 것(예: 「관람 + 몽몽마방 사유의 밥상」)
//  2026-12-16 운영팀: 담당 = 그 예약의 영업 담당(owner · 몽몽마방은 따로 담당 칸이 없음 · 영업 담당을 바꾸면 따라감) · 결제(사무실 · 마방 · 미정 · 기타) · 비고(예약 내역 몽몽마방 줄의 비고 · 예전 마방 비고)
const mbNotesOf = x => Object.fromEntries(String(x.inotes||'').split(/\s*;\s*/).map(s=>{ const i=s.indexOf('='); return i>0 ? [s.slice(0,i).trim(), s.slice(i+1).trim()] : null; }).filter(Boolean));
function mbMealsOf(x){ const out=[], nt=mbNotesOf(x), staff=String(x.owner||'').trim();
  if(x.mabangL || x.mabangTime || x.mabangMenu) out.push({t:x.mabangTime||'', p:numOf(x.mabangL)||'', m:x.mabangMenu||'', pay:x.mabangPay||'', staff, note:[nt.mb, x.mabangNote].filter(Boolean).join(' · ')});
  viewsParse(x.views).forEach(v=>{ const pm=String(v.src).match(/\(관람,\s*(몽몽마방[^)]*)\)/); if(pm && v.qty) out.push({t:x.mabangTime||'', p:v.qty, m:pm[1].replace(/^몽몽마방\s*/,'')+' (관람 포함)', pay:'', staff, note:nt[dkey('v:'+v.src)]||nt['v:'+v.src]||''}); });
  return out; }
// 몽몽마방 결제 글 (예약 현황 · 예약 목록 · 이미지가 같이 씀) · 미정은 빨간 글자
const MB_PAY_TXT = { '사무실':'사무실 결제', '마방':'마방 결제', '미정':'결제 미정', '기타':'결제 기타' };
const mbPayTxt = p => MB_PAY_TXT[p]||'';
const mbPayHTML = p => mbPayTxt(p) ? `<span class="bk-pay${p==='미정'?' tbd':''}">${mbPayTxt(p)}</span>` : '';
function mbAutoRows(){ try{
  const others = (cache||[]).filter(r=>isGroupRec(r) && r.id!==editingId && r.date && isBooked(stageOfRec(r))).map(r=>({r, x:xOf(r)}))
    .flatMap(({r,x})=>mbMealsOf(x).map(m=>({auto:true, id:r.id, d:x.date, n:x.org||x.contact||'(업체 미정)', ct:contactLabel(x), ...m})));   // ct = 고객 쪽 담당자 「이름(전화번호)」 (2026-12-14 · 로그인 없이 보는 목록은 서버가 연락처를 빼고 주므로 비어 있음)
  // 지금 입력 중인 예약도: 예약 내역에 몽몽마방(또는 관람+몽몽마방)을 넣으면 저장 · 예약접수 전이라도 바로 (2026-11-16)
  const mine = !BOOK_ONLY && rec && rec.date ? mbMealsOf({...rec, owner:rec.owner||savedOwner()||''}).map(m=>({auto:true, cur:true, id:'', d:rec.date, n:rec.org||(contactsOf(rec)[0]||{}).name||'(지금 예약)', ct:contactLabel(rec), ...m})) : [];
  return [...others, ...mine];
}catch(_){ return []; } }
function mbAllRows(){ return [...mbDb().rows.map((x,i)=>({...x, i})), ...mbAutoRows()]; }   // 직접 넣은 것(i = 몇 번째) + 단체 예약에서 자동
// 몽몽마방 한 줄 (tag = 모든 목록에서 찾을 때 내용 칸 앞의 목록 이름표)
// 몽몽마방 목록의 「담당자」 칸 = 고객 쪽 담당자 「이름(전화번호)」 (2026-12-14 · 단체 예약에서 온 줄만 · 직접 추가한 줄은 담당자 자료가 없어 빈칸) · 찾기에는 번호를 숫자만으로도 걸리게
const mbCtHay = x => [x.staff, x.ct, String(x.ct||'').replace(/\D/g,'')];
function mbRow(x, today, tag){ return bkRowHTML({src:x.auto?'g':'m', d:x.d, tm:x.t, org:x.n, n:x.p?x.p+'명':'', x:esc(x.m||''), staff:x.staff||'', sub:x.ct||'',   /* 고객 쪽 담당자 「이름(전화번호)」 는 따로 열이 아니라 업체 이름 아래 작은 줄로 (2026-12-15 운영팀 「따로 열로 하지 말고 업체 아래에」 · 예약 목록 이미지와 같은 모양) */ pay:mbPayHTML(x.pay).replace(/(결제 |\s결제)/,''), note:esc(x.note||'')},   /* 결제는 따로 열 (2026-12-16 운영팀) — 「사무실 · 마방 · 미정(빨강) · 기타」 */
      `${x.auto?'r ':''}${x.d<today?'past':''}${rec.date && x.d===rec.date?' same':''}${x.cur?' now':''}`, x.auto ? (x.cur ? ' title="지금 화면에서 입력 중인 예약 (저장 전이어도 바로)"' : ` data-bopen="${esc(x.id)}"`) : ` data-mbrow="${x.i}" data-bcat="mb" title="누르면 고치는 창이 뜹니다 (직접 추가한 예약 · 빼기도 그 창에서)"`, ''); }   // 지금 열어 둔 예약 = 줄 바탕만 노랗게 (tr.now · 2026-11-28: 「지금 이 예약」 이름표는 없앰)
// 지금 몽몽마방 목록에 보이는 줄 (화면 표 · 이미지 출력이 같이 씀)
function mbVisible(){ const today=todayYmd(), past=$('#bookPast').checked, F=bkFind();   // 지난 예약도 보기 (예약 목록 창 공통)
  return mbAllRows().filter(x=>(past || F.dated || x.d>=today) && bkFindOk(F, x.d, bkHay(F, {org:x.n, staff:mbCtHay(x), what:x.m, note:[x.note, mbPayTxt(x.pay)].filter(Boolean).join(' '), rest:x.t}))).sort((a,b)=>(a.d+String(a.t)).localeCompare(b.d+String(b.t))); }
function paintMbDb(){
  const today=todayYmd(), all=mbAllRows(), F=bkFind(), list=mbVisible();
  bkFindPaint(list.length);
  $('#mbdbSum').textContent = all.length ? `${all.length}건 · 단체 예약(가예약 · 예약확정)에서 자동으로 들어옴 + 직접 추가` : '아직 없음';   // 「＋ 직접 추가」를 없애며 「직접 추가 마지막 저장」 글도 뺌 (2026-11-27)
  $('#mbdbHead').innerHTML = bkHeadHTML('mb');
  $('#mbdbBody').innerHTML = list.map(x=>mbRow(x, today, '')).join('')
    || `<tr><td colspan="9" class="empty">${F.on?'찾는 조건에 맞는 예약이 없습니다.':all.length?'앞으로 있을 몽몽마방 예약이 없습니다.':'몽몽마방 예약이 없습니다.'}</td></tr>`;
  labelCells('#mbdbBody', BK_COLS('mb'));   // 휴대폰: 칸마다 이름 (카드 모양, 2026-11-21)
  if(!list.length && gWaiting()) $('#mbdbBody').innerHTML=SY.skel('table', 6, {cols:9, label:'예약 목록을 불러오는 중'});   // 사본이 없고 처음 받는 중 (2026-11-27)
}
async function mbDbSave(rows, msg){
  if(BOOK_GUEST){ toast('로그인한 사람만 고칠 수 있습니다.'); return; }
  const old=cache.find(x=>x.id===MBDB_ID), now=new Date().toISOString(), keep=ymd(new Date(Date.now()-90*864e5));
  rows=rows.filter(x=>x.d>=keep).sort((a,b)=>(a.d+a.t).localeCompare(b.d+b.t));   // 90일 지난 것은 정리
  const item={...(old||{}), id:MBDB_ID, callType:MBDB_TYPE, saved:now, takenBy:savedOwner()||'', summary:`몽몽마방 예약 목록 ${rows.length}건`, history:JSON.stringify({rows, at:now, by:actName()||''})};
  await store.put(item); const ci=cache.findIndex(x=>x.id===MBDB_ID); if(ci>=0) cache[ci]=item; else cache.push(item);
  if(!$('#bookModal').hidden) paintBook(); renderDayAll(); toast(msg);
}
$('#mbdbBody').addEventListener('click', e=>{ const i=e.target.dataset.mbdel; if(i==null) return; if(!mbDb().rows[+i]) return;
  if(BOOK_GUEST){ toast('로그인한 사람만 뺄 수 있습니다.'); return; }
  openBkDel({db:'mb', i:+i}); });   // 사유를 적는 창 → 수정 기록에 남기고 뺌 (2026-11-21)
// 사유 창 · 수정 기록 창: Esc = 닫기, 사유 칸에서 Ctrl+Enter = 빼기
document.addEventListener('keydown', e=>{
  if(e.key==='Escape' && $('#bkDelModal') && !$('#bkDelModal').hidden){ e.preventDefault(); e.stopImmediatePropagation(); closeBkDel(); return; }
  if(e.key==='Escape' && $('#bkLogModal') && !$('#bkLogModal').hidden){ e.preventDefault(); e.stopImmediatePropagation(); $('#bkLogModal').hidden=true; return; }
  if(e.key==='Enter' && e.ctrlKey && e.target.id==='bkDelWhy'){ e.preventDefault(); doBkDel(); }
}, true);

// 확인할 것(팝업): 입력된 값끼리 맞지 않거나, 관리자 사이트 기준 자리가 모자랄 때
function fieldWarnings(r){
  const w=[];
  if(r.date){ const d=new Date(r.date+'T00:00'), t=new Date(); t.setHours(0,0,0,0); if(d<t) w.push({field:'date', reason:'지난 날짜입니다. 방문일을 다시 확인하세요.'}); }
  if(r.tin && !fmtTime(r.tin)) w.push({field:'tin', reason:'입장 시각을 24시간으로 적어 주세요 (예: 13:30).'});
  // 인원 맞추기 (2026-11-20): 관람 인원 = 예약 내역의 관람 · 관람+식사 인원 합 · 식사를 따로 예약했으면 (식사 + 관람+식사) = 관람 인원. 관람 · 식사 · 관람+식사 구분은 품목 관리 기준
  { const n0=numOf(r.people), cA=v=>v ? (numOf(v)||n0) : 0, vs=viewsParse(r.views);
    const kindOf = s => { const it=catalogItems().find(x=>normSrc(x.src)===normSrc(daySrc(s, r))); return it ? it.kind : /\(관람,/.test(s) ? 'package' : 'view'; };
    const viewQ=vs.filter(x=>kindOf(x.src)!=='package').reduce((a,x)=>a+(+x.qty||0),0), pkgQ=vs.filter(x=>kindOf(x.src)==='package').reduce((a,x)=>a+(+x.qty||0),0)+cA(r.sadam1)+cA(r.sadam2)+cA(r.sadamD), area=viewQ+pkgQ+cA(r.haeorum);
    if(n0 && area && area!==n0) w.push({field:'people', blur:1, reason:`관람 인원은 ${n0}명인데 예약 내역의 관람 · 관람+식사 인원(성인 + 학생)을 더하면 ${area}명입니다. 인원을 확인하세요.`});
    //  학생 맞추기 (2026-12-23): 관람 인원의 학생 ↔ 예약 내역에서 성인 · 학생으로 나눠 받는 줄의 학생 합 (나눠 받는 줄이 하나라도 있고 관람 인원을 나눴을 때만)
    else if(pplSplit(r)){ const im=istuMap(r), ks=[...['sadam1','sadam2','sadamD'].filter(k=>cA(r[k])), ...vs.map(x=>'v:'+x.src)].filter(k=>canStu(k, r)), stuRow=vs.filter(x=>/\(학생\)/.test(x.src)).reduce((a,x)=>a+(+x.qty||0),0);
      const st=ks.reduce((a,k)=>a+(im[dkey(k)]||0),0)+stuRow, ps=pplStu(r);
      if((ks.length || stuRow) && st!==ps) w.push({field:'people', blur:1, reason:`관람 인원의 학생은 ${ps}명인데 예약 내역의 학생을 더하면 ${st}명입니다. 학생 인원을 확인하세요.`}); }
    const meal=cA(r.mabangL), base=n0||area; if(meal && base && meal+pkgQ!==base) w.push({field:'mabangL', blur:1, reason:`식사 인원(몽몽마방 ${meal}명${pkgQ?` + 관람+식사 ${pkgQ}명`:''} = ${meal+pkgQ}명)이 관람 인원 ${base}명과 다릅니다. 식사 인원을 확인하세요.`}); }
  if(r.tout && !fmtTime(r.tout)) w.push({field:'tout', reason:'퇴장 시각을 24시간으로 적어 주세요 (예: 17:00).'});
  if(r.tin && r.tout && fmtTime(r.tin) && fmtTime(r.tout) && fmtTime(r.tout)<=fmtTime(r.tin)) w.push({field:'tout', reason:'퇴장 시각이 입장보다 빠릅니다. 24시간 표시인지 확인하세요 (오후 3시 = 15:00).'});
  if(r.date && r.tbdDate && r.tbdDate>r.date) w.push({field:'tbdDate', reason:'미정 항목 답변일이 방문일보다 늦습니다.'});
  else if(r.tbd && r.date && r.tbdDate && r.tbdDate>tbdLimit(r.date)) w.push({field:'tbdDate', reason: r.tbdLate ? `${tbdLimitName(r.date)}보다 늦음 · 사유: ${r.tbdLate}` : `미정 항목 답변일은 ${tbdLimitName(r.date)}(${mdLabel(tbdLimit(r.date))})까지입니다. 늦추려면 사유를 적어야 합니다.`});
  if(typeof SPECIAL!=='undefined') specialCounts(r).filter(s=>s.proof).forEach(s=>w.push({field:s.k, noval:1, reason:`${s.n}명 ${s.name} 할인 → 방문 때 ${s.proof} 지참을 안내하세요.`}));   // noval: 칸 값(인원)이 글에 이미 있음 — 「4 · 4명」 처럼 겹쳐 보이던 것 (2026-12-28 QA)
  const day = adminData && adminData.days && adminData.days[r.date];
  if(day) Object.entries(ADMIN_SLOT).forEach(([k,[slot,name]])=>{
    const s=day[slot], want=numOf(r[k]); if(!s || !want) return;
    const left = s.max!=null && s.cur!=null ? s.max-s.cur : null;
    if(s.close) w.push({field:k, reason:`관리자 사이트에서 ${name}이(가) 마감입니다. 다른 시간을 안내하세요.`});
    else if(left!=null && want>left) w.push({field:k, reason:`${name} 남은 자리는 ${left}명인데 ${want}명입니다.`});
  });
  return w;
}

// 이상한 값이 새로 생기면 (입력을 멈추고 1.2초 뒤) 바로 팝업. 한 번 보여 준 것은 이 예약을 여는 동안 다시 띄우지 않음
let warnSeen=new Set(), warnT=null;
const warnKey = w => w.field+'|'+w.reason;   // 인원 맞추기(blur)는 숫자가 바뀌면 다시 알림
// 인원 칸(관람 인원 · 예약 내역의 성인 · 학생 · 수량)을 나갈 때: 관람 인원 ≠ 성인 + 학생 합 · 식사 인원이 안 맞으면 팝업. 같은 줄 성인 → 학생으로 옮길 때는 아직 안 띄움 (2026-11-20)
document.addEventListener("focusout", e=>{ const el=e.target; if(!el || !(el.id==="f_people" || (el.dataset && el.dataset.pp) || (el.closest?.("#itemsBox") && (el.dataset.iq!=null || el.dataset.iqa!=null || el.dataset.istu!=null)))) return;
  setTimeout(()=>{ const a=document.activeElement, pair=el.closest(".it-q2, .ppl2"); if(pair && a && pair.contains(a)) return; checkWarn(true); }, 0); });
function scheduleWarn(){ clearTimeout(warnT); warnT=setTimeout(checkWarn, 1200); }
function checkWarn(onBlur){   // onBlur: 칸을 나갈 때 — 인원 맞추기(blur) 경고는 이때만 (치는 동안엔 안 띄움, 2026-11-20)
  if(!window.__autoReady || restoring) return;
  const all=fieldWarnings(rec).filter(w=>!w.blur || onBlur);
  const fresh=all.filter(w=>!warnSeen.has(warnKey(w)));
  if(!fresh.length) return;
  if([...document.querySelectorAll('.modal')].some(m=>!m.hidden)){ clearTimeout(warnT); warnT=setTimeout(()=>checkWarn(onBlur), 1200); return; }   // 다른 팝업이 떠 있으면 닫힌 뒤에
  fresh.forEach(w=>warnSeen.add(warnKey(w)));
  $('#warnList').innerHTML = fresh.map(w=>`<li><b>${esc(LABEL[w.field]||w.field)}</b>${rec[w.field] && !w.noval?` ${esc(rec[w.field])}`:''} · ${esc(w.reason)}</li>`).join('');
  $('#warnModal').hidden=false; setTimeout(()=>$('#warnOk').focus(),0);
}
const resetWarn = (seed) => { warnSeen=new Set(seed ? fieldWarnings(rec).map(warnKey) : []); clearTimeout(warnT); };   // 저장된 예약을 열 때는 원래 있던 것은 띄우지 않음
$('#warnOk').onclick=()=>{ $('#warnModal').hidden=true; };
$('#warnModal').addEventListener('click', e=>{ if(e.target.id==='warnModal') $('#warnModal').hidden=true; });
document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !$('#warnModal').hidden){ e.preventDefault(); $('#warnModal').hidden=true; } });

function autoSummary(){ return ['단체', rec.org, rec.people&&`${rec.people}명`, rec.date&&dateLabel(rec.date), rec.meal&&rec.meal!=='없음'&&`식사 ${rec.meal}`].filter(Boolean).join(' · '); }

