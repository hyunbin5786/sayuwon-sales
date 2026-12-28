// ▣ js/group/08-history-save.js — 수정 기록(무엇이 바뀌었나 · 되돌리기) · 저장(save) · 30초 자동 저장 · 저장 안 한 표시 · 나갈 때 확인
// ===================== 예약 메모 = 쌓이는 기록 (2026-11-27) =====================
// 예약 기록의 수정 기록 칸(history JSON · 서버는 정해진 칸만 받으므로 과업 · 메모 알림처럼 여기에)의 notes:[{id, t(적은 시각), by(적은 사람), text, ed:{t,by}(고침), del:{t,by}(지움 — 줄은 남김)}] 가 기록 목록이고,
//  note(글 한 덩어리 · 예전부터 있던 값)에는 지우지 않은 기록을 「[2026-11-27 14:20 이름] 내용」 줄로 이어 함께 넣는다 — 보고 글자 · 엑셀 · 다음날 준비 · 예전 화면이 note 를 읽으므로.
//  - 예전 예약(notes 없음 · note 만): 그 글을 「예전 메모」 기록 하나로 보임 (저장된 자료를 한꺼번에 바꾸지 않음 — 열어서 저장할 때 notes 가 더해짐)
//  - 예전 화면이 저장하면 notes 는 빠지고 note 만 남는다 → 열 때 notes 를 이은 글과 note 가 다르면 note(글)를 기준으로 기록을 다시 읽어 낸다 (noteFromText · 내용이 사라지지 않게)
//  - 적는 자리(#memoBox)의 글 = 아직 확정 안 한 기록 하나(noteDraftId). 자동 저장은 그 기록을 같은 id 로 저장만 하고, 「저장」 · Ctrl+S 가 기록으로 쌓는다(확정)
//  - 저장할 때: 그사이 남이 더한 기록은 살리고(noteMerge), 내가 이번에 손댄 기록(noteOwn)만 내 것으로 덮는다
const NOTE_HDR = /^\[(?:(\d{4}-\d\d-\d\d) (\d\d:\d\d)(?: ([^\]]*))?|덧붙인 글)\] ?/;
const noteStamp = t => { const d=new Date(t); if(!t || isNaN(d)) return ''; const p=n=>String(n).padStart(2,'0'); return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`; };
const noteKey = n => n.t ? noteStamp(n.t)+' '+(n.by||'') : '';
const noteHash = s => { let h=0; for(let i=0;i<s.length;i++) h=(h*31+s.charCodeAt(i))|0; return (h>>>0).toString(36); };
const noteNewId = () => 'n'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
const noteSort = L => (L||[]).map((n,i)=>({n,i})).sort((a,b)=>String(a.n.t||'').localeCompare(String(b.n.t||'')) || a.i-b.i).map(x=>x.n);   // 적은 시각 순 (시각 모르는 예전 메모가 맨 위)
function noteJoin(L){ return noteSort(L).filter(n=>n && !n.del && String(n.text||'').trim()).map((n,i)=> n.t ? `[${noteStamp(n.t)}${n.by?' '+n.by:''}] ${n.text}` : i ? `[덧붙인 글] ${n.text}` : n.text).join('\n'); }
function noteSplit(text){   // 글 → [{t, by, text}] (머리표 「[날짜 시각 이름]」 로 시작하는 줄마다 기록 하나 · 머리표 앞의 글은 예전 메모)
  const out=[]; let cur=null;
  String(text||'').replace(/\r/g,'').split('\n').forEach(line=>{ const m=line.match(NOTE_HDR);
    if(m){ const d=m[1] ? new Date(m[1]+'T'+m[2]+':00') : null; cur={t: d && !isNaN(d) ? d.toISOString() : '', by:(m[3]||'').trim(), text:line.slice(m[0].length)}; out.push(cur); }
    else if(cur) cur.text+='\n'+line; else { cur={t:'', by:'', text:line}; out.push(cur); } });
  out.forEach(n=>{ n.text=n.text.replace(/\s+$/,''); }); return out.filter(n=>n.text.trim());
}
function noteFromText(text, L, who){   // 글이 기준: 글에 있는 기록은 살리고(같은 기록이면 id · 고침 표시 그대로), 글에 없는 기록은 지움 표시로 남김
  L=L||[]; const used=new Set(), ids=new Set(L.map(n=>n.id));
  const out=noteSplit(text).map(p=>{ const k=noteKey(p), free=n=>!n.del && !used.has(n.id) && noteKey(n)===k;
    const hit = L.find(n=>free(n) && String(n.text||'').trim()===p.text.trim()) || (k ? L.find(free) : null);
    if(hit){ used.add(hit.id); return {...hit, text:p.text}; }
    let id='p'+noteHash(k+'|'+p.text.trim()); while(ids.has(id)) id+='x'; ids.add(id); return {id, t:p.t, by:p.by, text:p.text}; });
  L.forEach(n=>{ if(!used.has(n.id)) out.push(n.del ? n : {...n, del:who||{t:'', by:''}}); });
  return out;
}
function notesOf(r){ r=r||{}; const hn=parseHist(r).notes, L=Array.isArray(hn) ? hn.filter(n=>n && n.id).map(n=>({...n})) : [], note=String(r.note||'');
  return noteJoin(L).trim()===note.trim() ? L : noteFromText(note, L); }
function noteDraft(){ const text=String($('#memoBox').value||'').trim(); if(!text) return null;
  if(!noteDraftId){ noteDraftId=noteNewId(); noteDraftT=new Date().toISOString(); noteOwn.add(noteDraftId); }
  const files=noteFilesIn(text); return {id:noteDraftId, t:noteDraftT, by:savedOwner()||rec.owner||'', text, ...(files.length ? {files} : {})}; }
// 메모에 붙인 파일 (2026-12-03 · 운영팀 「참고자료는 통화메모에 넣을 수 있도록 · 자료도 첨부하고 그에 대한 설명도」): 적는 줄의 📎 로 고르면 바로 올리고(서버 동작 upload · 사진 · PDF · 엑셀 · 파워포인트 · 10MB)
//  적는 자리에 「📎 파일이름」 줄이 들어감 → 그 줄이 남아 있는 파일만 기록의 files:[{id, name, url, mime, size}] 로 (줄을 지우면 첨부도 빠짐) · 설명은 같은 기록의 글
//  기록 글(text)에도 「📎 파일이름」 줄이 남으므로 note(글 한 덩어리) · 보고 글 · 엑셀에도 파일 이름이 나옴. 화면에서는 그 줄 대신 누르면 열리는 링크로 (15-lock-popups.js 「메모 첨부」)
const NOTE_CLIP = '[첨부] ', NOTE_CLIP_OLD = '\u{1F4CE} ';   // 적는 자리 · 기록 글의 표시 (처음엔 📎 이모지 — Windows 글꼴이 눈 달린 클립으로 그려서 글자로 · 같은 날)
const NOTE_CLIP_SVG = '<svg class="clip-ic" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21.4 11.1l-9.2 9.2a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5"/></svg>';   // 클립 그림 (선 · 글자색) — 📎 단추 · 파일 이름표
function noteFilesIn(text){ const L=new Set(String(text||'').split('\n').map(s=>s.trim())); const seen=new Set(); return noteFiles.filter(f=>L.has(NOTE_CLIP+f.name) && !seen.has(f.id) && seen.add(f.id)); }
const noteFileHref = f => String(f.url||'') + '/' + encodeURIComponent(f.name||'');   // 주소 끝 이름 = 탭 제목 (서버는 id 로 찾음 · api 8)
function noteTxtOf(n){ const fs=Array.isArray(n.files)?n.files:[]; if(!fs.length) return String(n.text||''); const names=new Set(fs.flatMap(f=>[NOTE_CLIP+f.name, NOTE_CLIP_OLD+f.name])); return String(n.text||'').split('\n').filter(s=>!names.has(s.trim())).join('\n').trim(); }
function noteFilesHTML(n){ const fs=Array.isArray(n.files)?n.files:[]; return fs.length ? `<div class="note-files">${fs.map(f=>`<a class="note-file" href="${esc(noteFileHref(f))}" target="_blank" rel="noopener" title="열기">${NOTE_CLIP_SVG}<span>${esc(f.name)}</span></a>`).join('')}</div>` : ''; }
const noteLive = () => { const d=noteDraft(); return d ? [...notes.filter(n=>n.id!==d.id), d] : notes.slice(); };
const noteFull = () => noteJoin(noteLive());
function noteMerge(theirs, mine){   // theirs = 지금 저장돼 있는 기록 · mine = 이 화면의 기록
  const T=(theirs||[]).filter(n=>n && n.id), tm=new Map(T.map(n=>[n.id,n])), ids=new Set(mine.map(n=>n.id)), same=new Set(mine.map(n=>noteKey(n)+'|'+String(n.text||'').trim()));
  return noteSort([...mine.map(n=>noteOwn.has(n.id) ? n : (tm.get(n.id)||n)), ...T.filter(n=>!ids.has(n.id) && !noteOwn.has(n.id) && !same.has(noteKey(n)+'|'+String(n.text||'').trim()))]); }
function noteLoad(r){ if(typeof noteLockFree==='function') noteLockFree(); notes = r ? noteSort(notesOf(r)) : []; noteDraftId=''; noteDraftT=''; noteOwn=new Set(); noteEditId=''; noteShown=new Set(); noteFiles=[]; $('#memoBox').value=''; renderNotes(true); }
function noteCommit(){   // 적는 자리의 글을 기록으로 쌓음 (저장이 끝난 뒤에 부름)
  const d=noteDraft(); if(d) notes=noteSort([...notes.filter(n=>n.id!==d.id), d]);
  $('#memoBox').value=''; noteDraftId=''; noteDraftT=''; noteOwn=new Set(); noteFiles=[]; renderNotes(true); }
const noteCan = n => !lockOwner || (!!n.by && n.by===savedOwner());   // 고치기 · 지우기: 영업 담당은 모두 · 담당이 아니면 내가 적은 기록만 · 다른 PC 에서 예약을 고치는 중(editLockBy)이어도 메모는 됨 (2026-12-09 — 같은 메모 한 건만 동시에 못 고침 · 15-lock-popups.js noteLockTake)
// 열어 둔 예약의 메모를 다른 사람이 더했거나 고쳤으면 화면의 기록에 받아 넣음 (2026-12-09 · 목록을 받을 때마다 · liveSync) — 내가 이번에 손댄 기록(noteOwn) · 적는 자리의 글은 그대로
//  받아 넣은 것은 내가 고친 것이 아니므로 「저장 안 함」(baseSnap)으로 치지 않음 · 메모 하나를 고치는 중(noteEditId)이면 건너뜀
function noteSync(){
  if(!editingId || noteEditId) return 0; const r=cache.find(x=>x.id===editingId); if(!r || r._pending) return 0;
  const did=noteDraftId, mine=noteSort(notes.filter(n=>n.id!==did)), nl=noteMerge(notesOf(r), mine).filter(n=>n.id!==did);
  if(JSON.stringify(nl)===JSON.stringify(mine)) return 0;
  const b0=noteJoin(mine).trim(); notes = did ? [...nl, ...notes.filter(n=>n.id===did)] : nl;
  if(baseSnap && baseSnap.note===b0) baseSnap.note=noteJoin(nl).trim();
  renderNotes(); return 1; }
function renderNotes(toEnd){
  const box=$('#noteList'); if(!box) return; const did=noteDraftId && String($('#memoBox').value||'').trim() ? noteDraftId : '';
  const L=noteSort(notes).filter(n=>n.id!==did && !n.del && String(n.text||'').trim()).reverse(), y=box.scrollTop;   // 최신 메모가 맨 위 (2026-12-23 운영팀 「가장 최신에 추가된 것이 가장 위에」 · 보이는 순서만 — 저장하는 순서 · note 글은 예전처럼 적은 시각 순)
  const et=box.querySelector('.note-edit'), keep = et && noteEditId && et.closest('li')?.dataset.nid===noteEditId ? {v:et.value, f:document.activeElement===et, a:et.selectionStart, b:et.selectionEnd, h:et.style.height} : null;   // 고치는 중인 글은 다시 그려도 그대로 (2026-12-09)
  box.hidden=false;   // 채팅처럼: 기록 자리는 늘 보이고 위에서부터 쌓임 · 적는 자리는 맨 아래 (같은 날 다시 · 운영팀 요청)
  box.innerHTML=L.map(n=>{ const can=noteCan(n), id=esc(n.id), when = n.t ? `<b class="note-when num">${esc(dtLabel(n.t))}</b>${n.by?`<span class="note-by">${esc(n.by)}</span>`:''}` : '<b class="note-when">예전 메모</b>';
    if(n.del) return `<li class="note-it del" data-nid="${id}"><div class="note-h">${when}<span class="note-ed">지운 기록${n.del.by?` · ${esc(n.del.by)}`:''}${n.del.t?` ${esc(dtLabel(n.del.t))}`:''}</span><span class="note-acts"><button type="button" class="note-btn" data-nshow="${id}">${noteShown.has(n.id)?'내용 접기':'내용 보기'}</button>${can?`<button type="button" class="note-btn" data-nback="${id}">되살리기</button>`:''}</span></div>${noteShown.has(n.id)?`${noteTxtOf(n)?`<div class="note-tx">${esc(noteTxtOf(n))}</div>`:''}${noteFilesHTML(n)}`:''}</li>`;
    if(noteEditId===n.id) return `<li class="note-it editing" data-nid="${id}"><div class="note-h">${when}</div><textarea class="note-edit" data-ime="ko" lang="ko" spellcheck="false">${esc(n.text)}</textarea><div class="note-edit-btns"><button type="button" class="btn primary" data-nok="${id}">고친 내용 넣기</button><button type="button" class="btn" data-ncancel="${id}">취소</button></div></li>`;
    return `<li class="note-it" data-nid="${id}"><div class="note-h">${when}${n.ed?`<span class="note-ed" title="${esc([n.ed.by, n.ed.t?dtLabel(n.ed.t):''].filter(Boolean).join(' · '))} 고침 — 고치기 전 글은 「수정 기록」에서">고침</span>`:''}${can?`<span class="note-acts"><button type="button" class="note-btn" data-nedit="${id}">고치기</button><button type="button" class="note-btn" data-ndel="${id}">지우기</button></span>`:''}</div>${noteTxtOf(n)?`<div class="note-tx">${esc(noteTxtOf(n))}</div>`:''}${noteFilesHTML(n)}</li>`; }).join('');
  if(keep){ const t2=box.querySelector('.note-edit'); if(t2){ t2.value=keep.v; t2.style.height=keep.h; if(keep.f){ t2.focus(); try{ t2.setSelectionRange(keep.a, keep.b); }catch(_){} } } }
  noteGrow(); box.scrollTop = toEnd ? 0 : y;   // toEnd = 최신 메모(맨 위)로
}
// 적는 자리 높이: 평소 한두 줄(css) · 길게 적으면 칸의 27% 까지 늘어남(처음 55% 의 절반 · 넘으면 그 안에서 스크롤) · 비우면 도로 (채팅 입력창처럼)
function noteGrow(){ const mb=$('#memoBox'), st=$('#memoStack'), box=$('#noteList'); if(!mb || !st) return; const end = box && box.scrollTop <= 4;   // 최신 메모(맨 위)를 보고 있었으면 그대로 맨 위 (2026-12-23)
  mb.style.height=''; if(mb.value && mb.scrollHeight>mb.clientHeight+2) mb.style.height=Math.min(mb.scrollHeight+2, Math.round(st.clientHeight*0.275))+'px';
  if(end && box) box.scrollTop=0; }
$('#memoBox').addEventListener('input', noteGrow);
// ===================== 수정 기록 =====================
// 저장할 때마다 바뀐 항목을 시각·영업 담당과 함께 남긴다 (시트 '수정 기록' 칸에 JSON)
const mealSum = r => [r.sadam1&&`사담1부 ${r.sadam1}`, r.sadam2&&`사담2부 ${r.sadam2}`, r.sadamD&&`사담디너 ${r.sadamD}`, r.mabangL&&`마방 ${r.mabangTime?r.mabangTime+' ':''}${r.mabangL}`, r.mabangD&&`마방디너 ${r.mabangD}`].filter(Boolean).join(" · ") || r.meal || "";
Object.assign(LABEL, { etcDisc:'기타 할인', etcDiscTo:'기타 할인 대상', etcDiscWhy:'기타 할인 사유', etcDiscTx:'기타 할인 과세(신라)', etcDiscTf:'기타 할인 비과세(사유원)', erpList:'전산 내역', tour:'사전 답사', tbd:'미정 체크', tbdLate:'답변일 늦춘 사유', stage:'예약 단계', erp:'전산 등록', note:'예약 메모' });
function snap(){ return snapOf(rec, tasks, erpList, noteFull().trim(), nContacts); }
// snapOf = 화면이 아닌 기록(저장된 것 · 남이 저장한 것)도 같은 칸으로 풀어 견줌 (2026-12-10 · 저장할 때 겹침 확인 · 18-merge.js recLoad)
function snapOf(rec, tasks, erpList, noteText, nC){
  const o={}, ks=[...KEYS]; for(let i=0;i<nC;i++) CFIELDS.forEach(([f])=>ks.push(`c${i}_${f}`));
  ks.forEach(k=>{ if(k!=='owner') o[k]=rec[k]||''; });
  o.tbd=rec.tbd||''; o.tbdLate=rec.tbdLate||''; if(typeof SPECIAL!=='undefined') SPECIAL.forEach(s=>o[s.k]=rec[s.k]||'');
  o.stage=effStage(rec); o.erp=rec.erp||''; o.note=noteText;
  { const es=etcSplit(rec); if(es.tx) o.etcDiscTx=String(es.tx); if(es.tf) o.etcDiscTf=String(es.tf); } ['etcDiscWhy','readDone','cancelWhy','cancelRemind'].forEach(k=>{ if(rec[k]) o[k]=rec[k]; });   /* 취소 사유 · 리마인드 날짜만 고쳐도 저장되게 (2026-12-11) */ if(erpList.length) o.erpList=erpList.map(x=>`${x.product} ${x.people}명 ${x.amount}`).join(', ');   // 기타 할인 · 전산 내역도 변경으로
  tasks.forEach(t=>{ o['task:'+t.id]=t.done?'완료':''; o['tmemo:'+t.id]=t.memo||''; o['tfile:'+t.id]=(t.files||[]).map(f=>f.name).join(', '); if(t.custom) o['tadd:'+t.id]=t.title; });
  tasks.forEach(t=>{ if(t.dueSet) o['tdue:'+t.id]=t.due||''; if(t.titleSet && !t.custom) o['tttl:'+t.id]=t.title; if(t.whoSet) o['twho:'+t.id]=SY.whoList(t).join(', '); if(t.time) o['ttime:'+t.id]=t.time; });   // twho = 직접 바꾼 과업 담당 (2026-11-30)   // 직접 바꾼 마감일 · 제목도 변경으로 (자동 저장이 놓치지 않게)
  tasks.forEach(t=>{ if(t.noteEdit) o['tnote:'+t.id]=t.noteEdit; });
  tasks.forEach(t=>{ if(t.erpAt) o['terp:'+t.id]=t.erpAt+'|'+(t.erpDiff||[]).join(' · '); });   // 사전답사 전산 내역 붙여넣음 (2026-12-22 · js/group/22-tour-erp.js)   // 직접 고친 문구
  tasks.forEach(t=>{ const s=[...Object.entries(t.subs||{}).map(([k,v])=>k+(v?'✓':'')), ...(t.xsubs||[]).map(x=>x.title+(x.done?'✓':''))].join(', '); if(s) o['tsub:'+t.id]=s; });   // 하위 과업 · 세부 과제
  o.taskOrder = tasks.filter(t=>t.ordSet).sort((a,b)=>a.ord-b.ord).map(t=>t.id).join(',');   // 직접 바꾼 순서만 (새 과업이 맨 아래 붙는 것은 변경 아님)   // ▲▼로 바꾼 과업 순서
  return o;
}
// 과업 완료가 풀린 까닭: 금액 연동으로 다시 열렸으면 「금액 변경으로 다시 열림 · 이전 → 새」 (2026-12-22 · js/group/09-tasks.js moneySync)
const taskReopenWhy = id => { const t=tasks.find(x=>x.id===id); return t && !t.done && t.amtChg ? `금액 변경으로 다시 열림 · ${t.amtChg.from} → ${t.amtChg.to}` : '완료 취소'; };
function diffSnap(a,b){
  const out=[];
  new Set([...Object.keys(a),...Object.keys(b)]).forEach(k=>{
    const x=a[k]||'', y=b[k]||''; if(x===y) return;
    if(k==='note'){ out.push(y.length>x.length && y.startsWith(x) ? '예약 메모 기록 더함' : '예약 메모 수정'); return; }
    if(k==='taskOrder'){ out.push('과업 순서 바꿈'); return; }
    if(k==='readDone'){ out.push(y ? '고객님께 확인 멘트 말씀드림' : '고객님께 확인 멘트 말씀드림 취소'); return; }
    const tm=k.match(/^(task|tmemo|tadd|tfile|tsub|tnote|tdue|tttl|twho|ttime|terp):(.+)$/);
    if(tm){ const title=(tasks.find(t=>t.id===tm[2])||{}).title||x||y;
      out.push(tm[1]==='terp' ? `[과업] ${title} 전산 내역 붙여넣음${y.split('|')[1] ? ` (다른 항목: ${y.split('|')[1]})` : ''}` : tm[1]==='ttime' ? `[과업] ${title} 알림 시각 ${y||'뺌'}` : tm[1]==='twho' ? `[과업] ${title} 담당 → ${y||'영업 담당'}` : tm[1]==='tdue' ? `[과업] ${title} 마감 ${y}` : tm[1]==='tttl' ? `[과업] 제목 → ${y}` : tm[1]==='task' ? `[과업] ${title} ${y?'완료':taskReopenWhy(tm[2])}` : tm[1]==='tnote' ? `[과업] ${title} 문구 직접 수정` : tm[1]==='tsub' ? `[과업] ${title} 세부 과제: ${y}` : tm[1]==='tfile' ? `[과업] ${title} 파일 올림` : tm[1]==='tadd' ? (y?`[과업] ${title} 추가`:`[과업] ${x} 삭제`) : `[과업] ${title} 메모 수정`); return; }
    const lab=LABEL[k]||k;
    out.push(!x ? `${lab} ${y} 입력` : !y ? `${lab} ${x} 지움` : `${lab} ${x} → ${y}`);
  });
  return out;
}
// 시트 '수정 기록' 칸: {h:[수정 기록], tasks:[추후 과업]} (예전 기록은 배열만)
function parseHist(r){ try{ const j=JSON.parse(r.history||'[]'); return Array.isArray(j) ? {h:j, tasks:[], erp:[], memos:[]} : {h:j.h||[], tasks:j.tasks||[], erp:j.erp||[], memos:j.memos||[], notes:Array.isArray(j.notes)?j.notes:undefined}; }catch(_){ return {h:[], tasks:[], erp:[], memos:[]}; } }   // memos: 담당이 아닌 사람이 남긴 메모 [{id,t,by,text,seen,seenAt}]
// ---- 바뀐 값의 흐름 (ch): {칸: [처음 값, 다음 값, …]} → "관람 인원 20 → 22 → 25". 자동 저장이 여러 번이어도 한 줄에 모든 변경이 남고, 되돌리기에도 씀
const fmtTime_ = t => dtLabel(t);
function chText(k, c){
  const x=c[0]||'', y=c[c.length-1]||'';
  if(k==='note') return y.length>x.length && y.startsWith(x) ? '예약 메모 기록 더함' : '예약 메모 수정';
  if(k==='taskOrder') return '과업 순서 바꿈';
  if(k==='erpList') return '전산 내역 붙여넣음';
  if(k==='readDone') return y ? '고객님께 확인 멘트 말씀드림' : '고객님께 확인 멘트 말씀드림 취소';
  const tm=k.match(/^(task|tmemo|tadd|tfile|tsub|tnote|tdue|tttl|twho|ttime|terp):(.+)$/);
  if(tm){ const title=(tasks.find(t=>t.id===tm[2])||{}).title||x||y;
    return tm[1]==='terp' ? `[과업] ${title} 전산 내역 붙여넣음${y.split('|')[1] ? ` (다른 항목: ${y.split('|')[1]})` : ''}` : tm[1]==='ttime' ? `[과업] ${title} 알림 시각 ${y||'뺌'}` : tm[1]==='twho' ? `[과업] ${title} 담당 → ${y||'영업 담당'}` : tm[1]==='tdue' ? `[과업] ${title} 마감 ${y}` : tm[1]==='tttl' ? `[과업] 제목 → ${y}` : tm[1]==='task' ? `[과업] ${title} ${y?'완료':taskReopenWhy(tm[2])}` : tm[1]==='tnote' ? `[과업] ${title} 문구 직접 수정` : tm[1]==='tsub' ? `[과업] ${title} 세부 과제: ${y||'없음'}` : tm[1]==='tfile' ? `[과업] ${title} 파일 올림` : tm[1]==='tadd' ? (y?`[과업] ${title} 추가`:`[과업] ${x} 삭제`) : `[과업] ${title} 메모 수정`; }
  const lab=LABEL[k]||k;
  if(c.length===2) return !x ? `${lab} ${y} 입력` : !y ? `${lab} ${x} 지움` : `${lab} ${x} → ${y}`;
  return `${lab} ${c.map(v=>v||'(빈칸)').join(' → ')}`;   // 여러 번 바뀐 것은 거쳐 간 값을 모두
}
const chWhat = ch => Object.entries(ch).map(([k,c])=>chText(k,c)).join(', ');
function addCh(ch, a, b){   // a(마지막 저장) → b(지금) 사이 바뀐 칸을 흐름에 이어 붙임
  new Set([...Object.keys(a),...Object.keys(b)]).forEach(k=>{ const x=a[k]||'', y=b[k]||''; if(x===y) return;
    if(!ch[k]) ch[k]=[x]; if(ch[k][ch[k].length-1]!==y) ch[k].push(y); if(ch[k].length>20) ch[k].splice(1, ch[k].length-20); });
  return ch;
}
// 되돌리기: 기록 i 를 저장한 직후의 상태 = 지금 상태에서 i 보다 뒤 기록들의 흐름을 거꾸로 첫 값으로
const REVERT_SKIP = /^(task|tmemo|tadd|tfile|tsub|tnote|tdue|tttl|ttime|terp):|^(taskOrder|erpList)$/;   // 과업 체크 · 메모 · 파일은 되돌리지 않음
function canRevertTo(i){ return i < hist.length-1 && hist.slice(i+1).every(h=>h.ch); }
function stateAt(i){
  const s={...(baseSnap||snap())};   // 마지막으로 저장한 상태에서 거꾸로
  for(let j=hist.length-1;j>i;j--) Object.entries(hist[j].ch||{}).forEach(([k,c])=>{ if(!REVERT_SKIP.test(k)) s[k]=c[0]||''; });
  return s;
}
function renderHist(){
  if(typeof gaPaint==='function') gaPaint();   // 「고객 신청서」 단추 (이 예약이 고객 단체예약 신청으로 만들어졌을 때만 · 19-apply-view.js)
  $('#histWrap').hidden = !hist.length; $('#histCount').textContent = hist.length ? hist.length+'건' : '';
  const n=hist.length;
  $('#histBox').innerHTML = hist.map((h,i)=>({h,i})).reverse().map(({h,i})=>`<li><time>${esc(fmtTime_(h.t))}</time><b>${esc(h.by||'담당 미입력')}</b>${esc(h.what)}`
    + (h.o && h.s===SID ? ' <span class="hist-open">자동 저장 중 · 저장 버튼을 누르면 확정</span>' : '')
    + (i===n-1 ? ' <span class="hist-now">지금 버전</span>' : canRevertTo(i) ? ` <button type="button" class="hist-rev" data-rev="${i}">이 버전으로 돌아가기</button>` : '')
    + `</li>`).join('');
  $('#autoSt').textContent = lastAuto ? `자동 저장 ${new Date(lastAuto).toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit'})}` : '';
}
// ---- 자동 저장: 마지막으로 고친 뒤 AUTO_SAVE_MS 가 지나면 저장. 한 번 열어 고치는 동안(세션)의 변경은 수정 기록 한 줄에 모임
// 저장 버튼을 누르면 그 줄을 확정하고, 다음 변경은 새 줄로
const AUTO_SAVE_MS = 30000;
let autoT=null, lastAuto=null, saving=false, emptySnap=null, SID=Math.random().toString(36).slice(2);
const canSave = () => !!(rec.org || rec.date);
const refSnap = () => baseSnap || emptySnap || {};
const isDirty = () => diffSnap(refSnap(), snap()).length>0;
function paintDirty(){ const ids=dirtyTaskIds(); document.querySelectorAll('#taskList textarea[data-tm]').forEach(ta=>{ const t=tasks.find(x=>x.id===ta.dataset.tm); if(t && ta.value!==(t.memo||'')) ids.add(t.id); });   // 치는 중인 과업 메모도 (칸을 벗어나야 반영되므로)
  $('#saveBtn').classList.toggle('dirty', isDirty() || ids.size>0); document.querySelectorAll('#taskList [data-tsave]').forEach(b=>b.classList.toggle('dirty', ids.has(b.dataset.tsave))); }   // 저장 안 한 변경: 저장 버튼 · 그 과업의 「저장」에 노란 점
// 저장 안 한 변경이 있는 과업 id (체크 · 메모 · 파일 · 마감 · 제목 · 문구 · 하위 과업)
function dirtyTaskIds(){ const a=refSnap(), b=snap(), s=new Set(); new Set([...Object.keys(a), ...Object.keys(b)]).forEach(k=>{ const m=k.match(/^(task|tmemo|tfile|tadd|tdue|tttl|tnote|tsub|twho|ttime|terp):(.+)$/); if(m && String(a[k]||'')!==String(b[k]||'')) s.add(m[2]); }); return s; }
let dirtyT=0; document.addEventListener('input', e=>{ if(!e.target.closest?.('#taskList')) return; clearTimeout(dirtyT); dirtyT=setTimeout(paintDirty, 60); });   // 과업 메모를 치는 동안에도
function scheduleAuto(){
  paintDirty(); clearTimeout(autoT);
  if(isDirty() && canSave()) autoT=setTimeout(()=>save({auto:true}), AUTO_SAVE_MS);
}
async function save(opt){
  const auto = !!(opt && opt.auto), quiet = opt===true || auto;
  if(saving){ if(auto){ clearTimeout(autoT); autoT=setTimeout(()=>save(opt), 3000); return; }   // 자동 저장 중이면: 자동은 잠시 뒤, 저장 버튼은 끝나기를 기다렸다가
    await new Promise(ok=>{ const iv=setInterval(()=>{ if(!saving){ clearInterval(iv); ok(); } }, 50); }); return save(opt); }
  if(lockOwner || editLockBy) return auto ? saveLockedParts() : saveLockedCommit();   // 다른 PC 에서 고치는 중(editLockBy): 예약은 저장 안 함 — 예약 메모만 최신 기록 위에 (2026-12-09 · 예전엔 메모도 막았음) ·   // 남이 담당인 예약: 예약 전체는 저장 안 함 — 예약 메모 · 내가 담당자인 과업만 (2026-11-24 · 15-lock-popups.js)
  if(!canSave()){ if(!auto) toast('업체나 방문일을 먼저 입력하세요.'); return; }
  if(typeof tbdIsLate==='function' && tbdIsLate(rec) && !rec.tbdLate){ if(!auto) openLate(()=>save(opt)); return; }   // 입력 기한을 전주 목요일보다 늦게 잡았으면 사유부터 (자동 저장은 기다림)
  if(auto && !isDirty()) return;
  clearTimeout(autoT);
  if(editingId && taskSync()) renderTasks();   // 그사이 다른 사람이 체크한 과업을 먼저 받음 — 예전 상태로 덮지 않게 (2026-12-01)
  // 저장할 때 겹침 확인 (2026-12-10 · 18-merge.js): 그사이 남이 저장한 것을 칸마다 합침 · 같은 칸이 겹치면 고르는 창(닫으면 저장 안 함) · 자동 저장은 겹친 칸(skip)만 그쪽 값 그대로 두고 나머지를 저장
  let skip=[]; if(editingId){ const g=await mergeGate(auto); if(g===false) return; skip=g; if(saving) return save(opt); }
  if(!rec.owner) rec.owner=savedOwner();
  if(typeof syncAutoTasks==='function') syncAutoTasks();   // 저장 직전에 자동 과업을 지금 칸 값에 맞춤 — 칸을 고치고 바로 「저장」을 누르면 과업이 고치기 전 모양으로 저장되던 것 (2026-12-16 · 몽몽마방 인원 · 음료쿠폰 매수가 바뀌어 다시 열린 과업)
  let swap=null; if(skip.length){ swap={rec, tasks, erpList}; rec={...rec}; tasks=tkCopy(tasks); erpList=tkCopy(erpList); skip.forEach(k=>{ const h=confHold.get(k); if(h) mergeApply(k, h.T); }); }
  const wasSaved=!!editingId, now=new Date().toISOString(), cur=snap(), me=savedOwner()||rec.owner||'', prevBase=baseSnap ? {...baseSnap} : null;
  // 이 세션의 줄(열려 있는 줄)에 이어 적기
  const last=hist[hist.length-1], open = last && last.o && last.s===SID ? last : null;
  let row = open ? {...open, ch:{...(open.ch||{})}} : null;
  if(!baseSnap){ row = row || {t:now, by:me, what:'처음 저장', s:SID, first:1}; }   // 새 예약: 첫 줄은 '처음 저장'
  else { const ch=addCh(row?row.ch:{}, baseSnap, cur); if(Object.keys(ch).length){ row = {...(row||{s:SID}), t:now, by:me, ch, what:(row&&row.first?'처음 저장 · ':'')+chWhat(ch)}; } }
  if(row){ row.t=now; if(auto) row.o=1; else delete row.o; }
  if(row && opt && opt.revert) row.what = `[되돌리기] ${opt.revert} 버전으로 · ${row.what}`;
  const changes = row && row.ch ? Object.keys(row.ch) : row ? ['처음 저장'] : [];
  let newHist = row ? [...(open ? hist.slice(0,-1) : hist), row].slice(-200) : hist;
  tasks.forEach(t=>{ if(t.amtChg && !t.done) t.amtChg.logged=1; });   // 금액 변경으로 다시 열린 것은 위 줄에 적힘 (조용한 과업 저장 syncSavedTasks 가 또 적지 않게)
  if(editingId){   // 내가 고치는 사이 다른 사람이 남긴 수정 기록 줄(예약 메모 · 과업 완료 — 세션 표시 s 가 없는 줄)이 내 저장으로 사라지지 않게 시각 순서 자리에 끼워 넣음 (2026-12-09)
    const has=new Set(newHist.map(y=>`${y.t}|${y.by}|${y.what}`)), ex=(parseHist(cache.find(x=>x.id===editingId)||{}).h||[]).filter(x=>x && x.t && !x.s && !x.ch && !has.has(`${x.t}|${x.by}|${x.what}`));
    if(ex.length){ newHist=newHist.slice(); ex.forEach(x=>{ let i=newHist.length; while(i>1 && String(newHist[i-1].t)>String(x.t)) i--; newHist.splice(i,0,x); }); newHist=newHist.slice(-200); } }
  const j=joinContacts(rec);
  const typed0=$('#memoBox').value, nl=noteMerge(editingId ? notesOf(cache.find(x=>x.id===editingId)||{}) : [], noteLive());   // 예약 메모 기록: 그사이 남이 더한 것까지 합침 (2026-11-27)
  // callStart(처음 받은 때): 이미 있는 예약을 고쳐 저장해도 처음 값을 지킨다 — 예전에는 고칠 때마다 지금 시각으로 바뀌어, 수정 기록이 없는 옛 예약은 목록의 「접수」 가 고친 시각으로 밀렸다 (2026-12-26 단체 QA · 개인고객 화면과 같게)
  const item={...rec, ...j, ...packExtra(rec), callType:effStage(rec), summary:autoSummary(), note:noteJoin(nl), takenBy:rec.owner,
    callStart:(editingId && String((cache.find(x=>x.id===editingId)||{}).callStart||'')) || (startedAt?startedAt.toISOString():''), id:editingId||(Date.now().toString(36)+Math.random().toString(36).slice(2,5)), saved:now, history:JSON.stringify({h:newHist, tasks, erp:erpList, memos:mergeMemos(memos, parseHist(cache.find(x=>x.id===editingId)||{}).memos), notes:nl})};   // 메모: 그사이 남이 남긴 것까지 합침
  // 구글 시트 칸 하나에는 5만 자까지만 들어감 → 수정 기록이 너무 길면 처음 저장 줄은 두고 오래된 기록부터 덜어 냄 (넘으면 저장이 계속 실패함)
  { const h2=fitHist(item); if(h2) newHist=h2; }
  Object.keys(item).forEach(k=>{ if(isCKey(k)) delete item[k]; });
  delete item.tbd; delete item.stage; delete item.erp; delete item.tbdDate; delete item.tbdLate; delete item.payContact;
  const sentTasks=tkCopy(tasks); if(swap){ rec=swap.rec; tasks=swap.tasks; erpList=swap.erpList; }   // 건너뛴 칸: 화면에는 내 값 그대로 (저장 안 한 것으로 남음)
  saving=true; let again=null;
  try{ const res=await store.putNow(item, wasSaved ? openedUpd : '', {full:1, o:prevBase});   // 서버가 「그사이 다른 저장이 있었다」고 하면 아래에서 합쳐 다시 (res = null: 연결이 안 돼 대기열로)
    if(res && res.conflict){ again=res; throw again; }
    editingId=item.id; tasksBase=sentTasks; openedRaw=rawPick(item); openedObj=liveVals(item); hist=newHist; baseSnap=cur;
    if(res){ openedRec={...item, updated:res.updated||''}; openedUpd=String(res.updated||''); confTry=0; } else if(!wasSaved){ openedRec=item; openedUpd=''; }
    { const did=noteDraftId, same=$('#memoBox').value===typed0;   // 예약 메모: 저장 버튼 · Ctrl+S = 적은 글을 기록으로 쌓고 적는 자리를 비움 · 자동 저장 = 적는 자리는 그대로 (저장하는 사이 더 적었으면 그대로 둠)
      if(!auto && same){ notes=nl; $('#memoBox').value=''; noteDraftId=''; noteDraftT=''; noteOwn=new Set(); noteFiles=[]; } else notes=nl.filter(n=>n.id!==did || !String($('#memoBox').value||'').trim());
      renderNotes(!auto && same); if(same) baseSnap.note=noteFull().trim(); }
    if(auto) lastAuto=now; renderHist(); paintDirty(); await renderList();
    if(!auto) toast(quiet ? `저장했습니다.` : `${item.callType}${grpRo(item.callType)} 저장했습니다.${changes.length?' 수정 기록에 반영했습니다.':' (바뀐 내용 없음)'}${needsErp(rec)&&!rec.erp?' 전산 등록을 잊지 마세요.':''}`);
    if(!auto) SID=Math.random().toString(36).slice(2);   // 저장 버튼 = 이 줄 확정, 다음 변경은 새 줄
  }
  catch(e){ if(e!==again) toast('저장하지 못했습니다: '+e.message); }
  finally{ saving=false; }
  if(again) return saveConflict(again, opt);
}
$('#saveBtn').onclick=()=>save();
// ---- 저장하지 않은 변경이 있으면: 창을 닫을 때 브라우저가 묻고, 새 통화 · 다른 예약으로 넘어갈 때 팝업
window.addEventListener('beforeunload', e=>{ if(isDirty()){ e.preventDefault(); e.returnValue=''; } });
document.addEventListener('visibilitychange', ()=>{ if(document.hidden && isDirty() && canSave()) save({auto:true}); });   // 다른 창으로 가면 바로 자동 저장
let leaveNext=null;
// 「으로 · 로」: 받침 없는 말(예약취소) · ㄹ 받침 뒤는 「로」 (2026-12-28 QA · 「예약취소으로 저장했습니다」)
function grpRo(w){ const c=String(w||'').trim().slice(-1).charCodeAt(0)-0xAC00; return c>=0 && c<11172 && c%28 && c%28!==8 ? '으로' : '로'; }
function guardLeave(fn){
  if(!isDirty()){ fn(); return; }
  leaveNext=fn;
  $('#leaveList').innerHTML = diffSnap(refSnap(), snap()).slice(0,12).map(s=>`<li>${esc(s)}</li>`).join('');
  $('#leaveMsg').textContent = canSave() ? '아래 내용을 아직 저장하지 않았습니다. 저장하지 않고 나가시겠어요?' : '업체나 방문일이 없어 저장할 수 없습니다. 저장하지 않고 나가면 입력한 내용이 사라집니다.';
  $('#leaveSave').hidden = !canSave();
  $('#leaveModal').hidden=false; setTimeout(()=>($('#leaveSave').hidden?$('#leaveCancel'):$('#leaveSave')).focus(),0);
}
const closeLeave = () => { $('#leaveModal').hidden=true; };
$('#leaveCancel').onclick=()=>{ leaveNext=null; closeLeave(); };
$('#leaveDiscard').onclick=()=>{ const f=leaveNext; leaveNext=null; closeLeave(); clearTimeout(autoT); baseSnap=snap(); emptySnap=baseSnap; f&&f(); };   // 버리고 이동
$('#leaveSave').onclick=async()=>{ const f=leaveNext; leaveNext=null; closeLeave(); await save(); if(!isDirty()) f&&f(); };
$('#leaveModal').addEventListener('click', e=>{ if(e.target.id==='leaveModal') $('#leaveCancel').click(); });
document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !$('#leaveModal').hidden){ e.preventDefault(); $('#leaveCancel').click(); } });
const openRecordG = r => guardLeave(()=>openRecord(r));
// ---- 수정 기록: 이 버전으로 돌아가기 → 미리보기(지금 / 돌아갈 버전) → 선택
let revTarget=null;
const revVal = (k,v) => k==='note' ? (v ? (v.length>40 ? v.slice(0,40)+'…' : v) : '') : v;
$('#histBox').addEventListener('click', e=>{
  const b=e.target.closest('[data-rev]'); if(!b) return;
  const i=+b.dataset.rev; if(!canRevertTo(i)) return;
  const target=stateAt(i), cur=snap();
  const keys=[...new Set([...Object.keys(target),...Object.keys(cur)])].filter(k=>!REVERT_SKIP.test(k) && (target[k]||'')!==(cur[k]||''));
  revTarget={i, target, label:fmtTime_(hist[i].t)};
  $('#revMsg').textContent = `${fmtTime_(hist[i].t)} 버전 (${hist[i].by||'담당 미입력'}) · 지금과 다른 항목 ${keys.length}개`;
  $('#revBody').innerHTML = keys.length ? keys.map(k=>`<tr><td>${esc(LABEL[k]||k)}</td><td>${esc(revVal(k,cur[k]||''))||'<span class="hint" style="margin:0">(빈칸)</span>'}</td><td><b>${esc(revVal(k,target[k]||''))||'<span class="hint" style="margin:0">(빈칸)</span>'}</b></td></tr>`).join('')
    : '<tr><td colspan="3" class="hint">지금과 같은 내용입니다.</td></tr>';
  $('#revOk').disabled = !keys.length;
  $('#revModal').hidden=false;
});
const closeRev = () => { $('#revModal').hidden=true; revTarget=null; };
$('#revCancel').onclick=closeRev;
$('#revModal').addEventListener('click', e=>{ if(e.target.id==='revModal') closeRev(); });
document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !$('#revModal').hidden){ e.preventDefault(); closeRev(); } });
$('#revOk').onclick=async()=>{
  if(!revTarget) return; const {target, label}=revTarget; closeRev();
  const lr=hist[hist.length-1]; if(isDirty() || (lr && lr.o && lr.s===SID)) await save();   // 지금까지 고친 것은 먼저 한 줄로 확정
  Object.entries(target).forEach(([k,v])=>{ if(REVERT_SKIP.test(k) || k==='stage') return;
    if(k==='note'){ notes=noteSort(noteFromText(v, notes, {t:new Date().toISOString(), by:actName()||''})); $('#memoBox').value=''; noteDraftId=''; noteDraftT=''; notes.forEach(n=>noteOwn.add(n.id)); renderNotes(true); return; }   // 예약 메모: 그 버전의 글에 있던 기록만 남기고 뒤에 더한 기록은 지움 표시로 (2026-11-27)
    rec[k]=v; if(v) touched.add(k); });
  rec.stage = target.stage && target.stage!==stageAuto(rec) ? target.stage : '';   // 결제로 정해지는 단계와 다를 때만 직접 고른 단계
  nContacts=Math.max(1,nContactsOf(rec)); renderContacts(); renderForm();
  await save({revert:label});
};
// 헤더의 영업 담당: 이 컴퓨터에 기억, 새 예약의 담당이 됨, 수정 기록에 이 이름이 남음
(()=>{ const el=$('#f_owner'), wrap=el.closest('.me');
  const paint=()=>wrap.classList.toggle('empty', !el.value.trim());
  el.value=savedOwner(); paint(); const mn=$('#meName'); if(mn) mn.textContent=savedOwner()||'(로그인 필요)';   // 영업 담당 = 로그인한 이름 (첫 화면에서 로그인)
  el.addEventListener('input', ()=>{ try{ localStorage.setItem('sayuwon_owner', el.value.trim()); }catch(_){} if(!editingId) rec.owner=el.value.trim(); paint(); renderSide(); });
})();
// 맨 위 예약 단계 줄의 미정 항목 입력 기한
$('#f_tbdDate').addEventListener('input', e=>{ rec.tbdDate=e.target.value; tbdAuto=false; touched.add('tbdDate'); startTimer(); paintFields(); renderSide(); });

