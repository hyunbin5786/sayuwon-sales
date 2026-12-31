// ===== 사유원 운영 보조 시스템 · 공유 기록 서버 (Cloudflare Worker + D1) =====
// 예전 서버(구글 Apps Script · legacy/apps-script/group-intake.gs)가 하던 일을 그대로 옮긴 것 (2026-11-23). 화면은 js/common.js 의 SY.call 로 예전과 같은 요청을 보냄 (docs 11절 「서버 동작 목록」)
//   요청: POST 본문 = JSON { action, who:{name, emp}, … }  (Content-Type 없이 보내도 됨 — 사전 확인 요청 없이 바로 옴)
//   응답: { ok:true, … } 또는 { ok:false, error }
// 연결(바인딩): DB = D1 데이터베이스 (cloudflare/schema.sql 로 표를 만든 것)
// 견적서 서버(품목 목록 · 발급 내역)도 여기에 (quoteGet · quotePost) · 틀린 로그인이 이어지면 그곳을 15분 막음 (too_many)
// 비밀 값(Worker 설정 → 변수와 비밀): MIGRATE_KEY (예전 서버에서 자료를 들여올 때만 · 끝나면 지움) · ADMIN_ID · ADMIN_PW (관리자 사이트 자동 가져오기를 쓸 때만) · MAIL_USER · MAIL_PASS (견적서 메일 보내기 · 2026-12-12)
// ── 다른 DB(사내 DB 등)로 옮길 때 (docs 20절) ──
//   · 화면과의 약속은 api() 의 action 목록뿐 — 새 서버가 같은 요청에 같은 답을 주면 화면은 js/common.js 의 주소만 바꾸면 됨
//   · 자료는 action 'export' 로 표마다 통째로 내려받음 (tools/export.html) — DB 종류와 상관없는 JSON
//   · SQL 은 표준 문법만 쓰되, 아래 셋만 SQLite(D1) 방식이라 다른 DB 에서는 그 DB 문법으로 바꿈:
//       ① 있으면 고치고 없으면 넣기  INSERT … ON CONFLICT(id) DO UPDATE  (MySQL: ON DUPLICATE KEY UPDATE · MSSQL/Oracle: MERGE)
//       ② 없을 때만 넣기  INSERT OR IGNORE / INSERT OR REPLACE
//       ③ 넣은 순서  rowid  (다른 DB: 자동 증가 번호 칸 seq 를 만들어 그 칸으로 정렬)
// 파일(이미지 · PDF)도 같은 DB 에 저장 (files · file_chunks). 볼 때는 GET /file/<id> — id 가 길고 무작위라 주소를 아는 사람만 열 수 있음
// 이 파일은 브라우저에서도 그대로 돌아감 (로컬 시험: js/devcf.js 가 SQLite 로 흉내 낸 DB 를 붙여 줌)

const KEYS = ['id', 'saved', 'callStart', 'takenBy', 'callType', 'summary', 'date', 'org', 'owner', 'pay', 'vehicle', 'inout', 'people',
  'sadam1', 'sadam2', 'sadamD', 'mabangL', 'mabangD', 'chabang', 'donghaeng', 'dangdu', 'yoga', 'gaga', 'teaMed', 'gayageum', 'cabin',
  'contact', 'phone', 'email', 'tin', 'tout', 'meal', 'mabangMenu', 'memo', 'note', 'updated', 'deleted', 'history'];   // 구글 시트 calls 의 38칸과 같은 이름 · 순서
const ADMIN_API = 'https://admin-api.sayuwon.com/api/v1';
const BIG_TEAM = 15;          // 이 인원 이상이면 목록에 자동 등록
const LOOKAHEAD_DAYS = 180;   // 오늘부터 며칠 뒤 예약까지 가져올지
const ID_OK = /^[a-z0-9]{4,40}$/;
const UPLOAD_MAX = 10 * 1024 * 1024, MENT_MAX = 5 * 1024 * 1024, CHUNK = 1000000;   // 파일 10MB · 멘트 사진 5MB · DB 값 하나에 base64 100만 자씩
const UPLOAD_TYPES = /^(image\/(jpeg|png|gif|webp|heic|heif)|application\/pdf|application\/vnd\.openxmlformats-officedocument\.spreadsheetml\.sheet|application\/vnd\.ms-powerpoint|application\/vnd\.openxmlformats-officedocument\.presentationml\.presentation)$/;   // 파워포인트(ppt · pptx)도 — 예약 메모 첨부 (2026-12-10 · api 33)
const BOOK_KEYS = ['id', 'callType', 'date', 'org', 'owner', 'people', 'sadam1', 'sadam2', 'sadamD', 'mabangL', 'mabangD', 'chabang', 'donghaeng', 'dangdu', 'yoga', 'gaga', 'teaMed', 'gayageum', 'cabin', 'tin', 'tout', 'meal', 'mabangMenu', 'memo', 'saved', 'updated'];
const BOOK_DB_IDS = { mabangdb: '몽몽마방예약', bookdb: '예약현황추가' };
const GROUP_TYPES = ['단체예약', '예약상담', '가예약', '예약확정', '예약접수', '상담', '공식예약'];
//  대관고객 응대 (rentcs.html · 2026-12-26 · api 105): 대관 예약 한 줄 = calls 의 통화 구분 「대관응대」 — 단체 목록 · 예약 현황 · 집계 · 단체 과업은 GROUP_TYPES 만 세므로 섞이지 않음
//   내용은 history JSON {kind:'rent', d:{stage, progs, progEtc, contacts, gate, pay, …}, h:[수정 기록], notes:[예약 메모]} · 문서 허브(신청서 · 안내서 · 서약서 · 사전답사)는 단체와 같은 문서 줄(단체문서 · gid = 대관 예약 id)
//   프로그램 고르기 목록은 js/rentcs.js PROGS 와 같게 (고객 대관 신청서 rapply.html 은 gdocGet 의 progs 를 그대로 씀)
const RENT_TYPE = '대관응대', RENT_PROGS = ['드라마 촬영', '영화 촬영', '화보 촬영', '광고 촬영', '기업 행사', '이벤트(웨딩,돌잔치 등)', '기타'];
const gdRent = g => !!g && String(g.callType || '') === RENT_TYPE;

// ---------- 작은 도구 ----------
const iso = () => new Date().toISOString();
const kstDate = (t = Date.now()) => new Date(t + 9 * 3600e3);                       // 한국 시각을 UTC 칸에 담은 Date
const kstYmd = t => kstDate(t).toISOString().slice(0, 10);                         // yyyy-MM-dd
const kstStamp = t => kstDate(t).toISOString().slice(0, 16).replace('T', ' ');     // yyyy-MM-dd HH:mm
const normName = v => String(v || '').replace(/\s+/g, '');
const normEmp = v => String(v || '').replace(/\s+/g, '').toUpperCase();
const fail = code => { const e = new Error(code); e.code = code; return e; };
const rand = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, '0')).join('');
const q = (env, sql, ...args) => env.DB.prepare(sql).bind(...args);
const rows = async (env, sql, ...args) => (await q(env, sql, ...args).all()).results || [];
const kvGet = async (env, k) => { const r = await q(env, 'SELECT v FROM kv WHERE k=?', k).first(); return r ? r.v : null; };
const kvSet = (env, k, v) => q(env, 'INSERT INTO kv (k, v) VALUES (?1, ?2) ON CONFLICT(k) DO UPDATE SET v=?2', k, v).run();

// ---------- 틀린 로그인 횟수 제한 (2026-11-23) ----------
//  같은 곳(IP)에서 10분 안에 「멤버 목록에 없는 이름 + 사번(또는 전화번호 · 2026-12-04)」을 서로 다른 것으로 8번 넣으면 그곳을 15분 동안 막음 (그동안은 맞는 이름 · 사번도 안 받음 → 사번 · 번호를 하나씩 넣어 보며 맞추는 것을 막음)
//  - 같은 틀린 값을 되풀이하는 것(멤버에서 빠진 사람의 브라우저가 30초마다 다시 묻는 것 등)은 한 번으로 셈 → 사무실 전체가 막히지 않게
//  - 로그인하지 않은 요청(이름 · 사번이 없는 것)과 로그인 없이 되는 동작(멘트 보기 · 예약 현황 공유 · 고객 견적 요청)은 세지도 막지도 않음
const FAIL_WINDOW = 10 * 60e3, FAIL_MAX = 8, FAIL_BLOCK = 15 * 60e3;
const pairHash = (n, e) => { let h = 2166136261; const s = n + '|' + e; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
async function failState(env, ip) { if (!ip) return null; try { return JSON.parse((await kvGet(env, 'fail:' + ip)) || 'null'); } catch (x) { return null; } }
const isBlocked = st => !!(st && st.until > Date.now());
async function noteFail(env, ip, name, emp) {
  const n = normName(name), e = normEmp(emp); if (!ip || !n || !e) return;
  const now = Date.now(); let st = await failState(env, ip);
  if (!st || now - st.t0 > FAIL_WINDOW) st = { t0: now, set: [] };
  const h = pairHash(n, e); if (st.set.includes(h)) return;
  st.set.push(h); if (st.set.length >= FAIL_MAX) st.until = now + FAIL_BLOCK;
  await kvSet(env, 'fail:' + ip, JSON.stringify(st));
}

// ---------- 견적서 서버 (품목 관리에서 바꾼 것 · 발급 내역) — 예전에는 따로 있던 Apps Script(shared-catalog.gs)를 여기로 (2026-11-23) ----------
//  품목 목록: kv 'catalog' = { base:{raw:['상품명|정상가|할인 대상 1'], goods, gtime, geach, mabang:[상품명], mbName:{}, tax:{상품명:[과세, 비과세]}}(기본 품목 · 2026-12-15 코드에서 DB 로 · op 'base' 로 한 번만), edits:{예약상품명:{바꾼 칸:값}}, added:[{uid, src, name, kind, form, price, disc}] } — 읽기는 로그인 없이(가격표), 고치기는 로그인한 사람만
//  발급 내역: quote_history 한 줄 = 한 번 발급 (data = 내역 전체 JSON). 읽기 · 쓰기 모두 로그인한 사람만 (고객 이름 · 금액이 들어 있음)
const readCatalog = async env => { try { return JSON.parse((await kvGet(env, 'catalog')) || '{}') || {}; } catch (x) { return {}; } };
//  신청서 관리 설정 다듬기: {hide:{열쇠:1}, p:{열쇠:{a, s, wa, ws}}} — 열쇠 300개 · 열쇠 80자 · 가격은 숫자 9자리까지 (빈 값 = 품목 관리 가격)
function gaApplyCfg(x, prev) {
  const okKey = k => typeof k === 'string' && k.length > 0 && k.length <= 80, hide = {}, p = {}, src = x && typeof x === 'object' ? x : {};
  Object.keys(src.hide || {}).filter(okKey).slice(0, 300).forEach(k => { if (src.hide[k]) hide[k] = 1; else if (src.hide[k] === 0) hide[k] = 0; });   // 0 = 처음엔 숨김인 것(직원 · 가이드 할인)을 보이게 고름 (2026-12-18 api 72)
  Object.keys(src.p || {}).filter(okKey).slice(0, 300).forEach(k => { const v = src.p[k] || {}, o = {};
    ['a', 's', 'wa', 'ws'].forEach(f => { const n = String(v[f] == null ? '' : v[f]).replace(/\D/g, '').slice(0, 9); if (n) o[f] = +n; });
    if (Object.keys(o).length) p[k] = o; });
  //  order = 묶음마다 품목 순서(열쇠 목록) — 신청서 관리에서 끌어 바꿈 · 굿즈 · 음료쿠폰은 늘 가나다순이라 없음 (2026-12-18 api 70)
  const order = {};
  //  vprog = 관람 + 프로그램 (2026-12-21 api 82)
  ['view', 'meal', 'vprog', 'mbm', 'prog'].forEach(g => { const a = (src.order || {})[g]; if (!Array.isArray(a)) return; const L = [...new Set(a.filter(okKey))].slice(0, 300); if (L.length) order[g] = L; });
  //  nm = 고객에게 보일 이름 (신청서 관리 「고객에게 보일 이름」 · 비우면 원래 이름 · 직원에게는 원래 이름이 감 · 2026-12-18 api 72)
  const nm = {};
  Object.keys(src.nm || {}).filter(okKey).slice(0, 300).forEach(k => { const v = String(src.nm[k] == null ? '' : src.nm[k]).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 60); if (v) nm[k] = v; });
  //  tm = 고를 수 있는 시각 {열쇠:{a 시작, b 끝}} ('HH:MM' · 빈 값 = 그쪽 끝 없음 · 시작이 끝보다 늦으면 뺌) — 신청서 관리 · 고객 신청서 시각 고르기 (2026-12-21 api 87)
  //   tm 을 보내지 않는 예전 화면이 저장하면 있던 tm 을 그대로 둠
  const tm = {}, hm = v => { const s = String(v == null ? '' : v); return /^([01]\d|2[0-3]):[0-5]\d$/.test(s) ? s : ''; };
  const tsrc = src.tm && typeof src.tm === 'object' ? src.tm : (prev && prev.tm) || {};
  Object.keys(tsrc).filter(okKey).slice(0, 300).forEach(k => { const v = tsrc[k] || {}, a = hm(v.a), b = hm(v.b); if (a && b && a > b) return; tm[k] = { a, b }; });
  const out = { hide, p };
  if (Object.keys(order).length) out.order = order;
  if (Object.keys(nm).length) out.nm = nm;
  if (Object.keys(tm).length) out.tm = tm;
  //  fld = 받을 항목 (예약 신청서 관리 › 받을 항목 · 2026-12-23 api 95) — fld 를 보내지 않는 예전 화면이 저장하면 있던 것을 그대로 둠
  { const f = src.fld && typeof src.fld === 'object' ? fldClean('apply', src.fld) : (prev && prev.fld) || null; if (f && Object.keys(f).length) out.fld = f; }
  //  opt = 드롭다운 선택지(결제 방법 pay · 차량 veh — 이름 · 보이기 · 순서 · 안내 글 · 링크 · 딸린 칸 이름 · 직원이 더한 선택지 · 2026-12-24 api 103) — opt 를 보내지 않는 예전 화면이 저장하면 있던 것을 그대로 둠
  { const o = src.opt && typeof src.opt === 'object' ? optClean(src.opt) : (prev && prev.opt) || null; if (o && Object.keys(o).length) out.opt = o; }
  out.at = iso();   // 저장 일시 — 두 사람이 같은 창을 열고 저장하면 나중 사람에게 알림(quotePost 의 base · api 95)
  return out;
}
//  드롭다운 선택지 다듬기 (화면 쪽 js/common/20-form-fields.js SY_FORMF.ODEF · optPack 과 같은 모양) — {pay:[{k, id?, c?, l?, h?, q?, u?, x?}], veh:[…]}
//   k = 단체 예약에 들어가는 값(GA_PAYS · GA_VEH 중 · 미정 빼고) · c = 직원이 더한 선택지(id 'c…' · 이름 꼭) · u = 링크(http · https 주소만) · 줄 20개까지
const GA_OPTK = { pay: ['결제링크', '현장 결제', '세금계산서', '수기카드', '기타'], veh: ['버스', '승용', '혼합'] };
function optClean(x) {
  const out = {}, tx = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
  Object.keys(GA_OPTK).forEach(kind => { const a = x[kind]; if (!Array.isArray(a)) return; const L = [], seen = new Set();
    a.slice(0, 20).forEach(r => { if (!r || typeof r !== 'object' || !GA_OPTK[kind].includes(r.k)) return; const c = !!r.c, id = c ? tx(r.id, 20) : r.k, l = tx(r.l, 40);
      if (!id || seen.has(id) || (c && (!/^c[a-z0-9]+$/.test(id) || !l))) return; seen.add(id);
      const o = c ? { id, k: r.k, c: 1, l } : { k: r.k }; if (!c && l && l !== r.k) o.l = l;
      if (r.h === 1 || r.h === 0) o.h = r.h; if ('q' in r) o.q = tx(String(r.q == null ? '' : r.q).replace(/\n/g, ' '), 400);
      const u = tx(r.u, 300); if (/^https?:\/\/[^\s/$.?#][^\s]*\.[^\s]+$/i.test(u)) o.u = u; const xx = tx(r.x, 60); if (xx) o.x = xx;
      L.push(o); });
    if (L.length) out[kind] = L; });
  return out;
}
//  ---------- 고객 신청서의 받을 항목 (2026-12-23 운영팀 「고객으로부터 받을 항목이랑 미정버튼을 만들지, 필수로 할지 등의 여부도 다 결정이 될 수 있도록」 · api 95) ----------
//   칸마다 {h 숨김 · r 필수 1|0 · t 미정 버튼 1|0 · l 칸 이름 · q 안내 글} (처음 값과 다른 것만) — 화면 쪽 같은 처음 값 · 잠금 js/common/20-form-fields.js SY_FORMF (바꾸면 둘 다)
//   r = 처음 필수 · t = 처음 미정 버튼 · tbd = 미정 버튼을 둘 수 있는 칸 · lock s = 숨길 수 없음 · r = 필수를 풀 수 없음
const FLD_DEF = {
  apply: { org: { r: 1, lock: 'sr' }, name: { r: 1, lock: 'sr' }, phone: { r: 1, lock: 'sr' }, email: { r: 1 }, date: { r: 1, t: 1, tbd: 1, lock: 's' }, tin: { r: 1, t: 1, tbd: 1 },
    people: { r: 1, t: 1, tbd: 1, lock: 's' }, veh: { r: 1, t: 1, tbd: 1 }, pay: { r: 1, t: 1, tbd: 1 }, items: { r: 1, lock: 's' }, memo: { r: 0 } },
  visit: { date: { r: 1, tbd: 1, lock: 's' }, tin: { r: 0, tbd: 1 }, people: { r: 1, tbd: 1, lock: 's' }, name: { r: 1, lock: 'sr' }, phone: { r: 1, lock: 'sr' }, memo: { r: 0 } },
  //  대관 신청서 (rapply.html · 대관고객 응대 문서 창 톱니 「대관 신청서 관리」 · kv gdoccfg 의 rapply.fld · api 107)
  rapply: { org: { r: 1, lock: 'sr' }, name: { r: 1, lock: 'sr' }, phone: { r: 1, lock: 'sr' }, email: { r: 0 }, date: { r: 0, t: 1, tbd: 1 }, people: { r: 0, t: 1, tbd: 1 }, tin: { r: 0 }, tout: { r: 0 },
    pay: { r: 0, t: 1, tbd: 1 }, veh: { r: 0, t: 1, tbd: 1 }, progs: { r: 1, lock: 'sr' }, memo: { r: 0 } } };
function fldClean(form, x) {
  const D = FLD_DEF[form] || {}, out = {}, src = x && typeof x === 'object' ? x : {};
  Object.keys(D).forEach(k => { const c = src[k]; if (!c || typeof c !== 'object') return; const d = D[k], L = d.lock || '', o = {};
    if (!L.includes('s') && c.h) o.h = 1;
    if (!L.includes('r') && 'r' in c && !!c.r !== !!d.r) o.r = c.r ? 1 : 0;
    if (d.tbd && 't' in c && !!c.t !== !!d.t) o.t = c.t ? 1 : 0;
    const l = String(c.l == null ? '' : c.l).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 40); if (l) o.l = l;
    if ('q' in c) o.q = String(c.q == null ? '' : c.q).replace(/[\u0000-\u0009\u000b-\u001f]/g, ' ').trim().slice(0, 400);
    if (Object.keys(o).length) out[k] = o; });
  return out;
}
//  그 칸을 받아야 하나(보이고 · 필수) → need(열쇠) · 보이나 → shown(열쇠)
function fldOf(form, fld) { const D = FLD_DEF[form] || {}, F = fld && typeof fld === 'object' ? fld : {};
  const shown = k => !D[k] || (D[k].lock || '').includes('s') || !(F[k] && F[k].h);
  const need = k => { const d = D[k]; if (!d) return false; if (!shown(k)) return false; if ((d.lock || '').includes('r')) return !!d.r; return F[k] && 'r' in F[k] ? !!F[k].r : !!d.r; };
  return { shown, need }; }
function applyOp(d, o) {
  d = d || {};
  const keep = d.base;
  if (o.op === 'set') { d.edits = d.edits || {}; d.edits[o.src] = d.edits[o.src] || {}; d.edits[o.src][o.field] = o.value; }
  else if (o.op === 'setAdded') (d.added || []).forEach(a => { if (String(a.uid) === String(o.uid)) a[o.field] = o.value; });
  else if (o.op === 'add') { d.added = d.added || []; if (!d.added.some(a => String(a.uid) === String(o.item.uid))) d.added.unshift(o.item); }
  else if (o.op === 'delAdded') d.added = (d.added || []).filter(a => String(a.uid) !== String(o.uid));
  else if (o.op === 'reset') d = {};
  else if (o.op === 'replace') d = o.data || {};
  else if (o.op === 'apply') d.apply = gaApplyCfg(o.apply, d.apply);   // 고객 단체예약 신청에 보일 품목 · 고객 가격 (단체 화면 「신청서 관리」 · js/common/16-apply-items.js SY_APPLY · 2026-12-18 api 68)
  else if (o.op === 'base') { if (!d.base && o.base && Array.isArray(o.base.raw) && o.base.raw.length) d.base = o.base; }   // 기본 품목 목록을 DB 로 옮김 — 한 번만(이미 있으면 그대로 · 2026-12-15 api 40)
  if (keep && !d.base) d.base = keep;   // 「기본값으로」 · 「이 컴퓨터 목록으로 통일」(예전 화면)도 DB 의 기본 품목 목록(base)은 지우지 않음
  return d;
}
const histStmt = (env, h) => q(env, 'INSERT OR IGNORE INTO quote_history (id, at, data) VALUES (?, ?, ?)', String(h.id), String(h.at || ''), JSON.stringify(h));   // 같은 발급을 두 번 보내도 한 줄만
async function quotePost(env, req) {
  const out = { ok: true };
  const hist = (req.history || []).filter(h => h && h.id);
  if ((req.history || []).length) { for (let i = 0; i < hist.length; i += 40) await env.DB.batch(hist.slice(i, i + 40).map(h => histStmt(env, h))); out.saved = req.history.length; }
  if ((req.cancel || []).length) { let done = 0;
    for (const c of req.cancel) { if (!c || !c.id) continue;
      const row = await q(env, 'SELECT data FROM quote_history WHERE id=?', String(c.id)).first(); if (!row) continue;
      const h = JSON.parse(row.data); h.canceled = String(c.canceled || ''); h.cancelNote = String(c.cancelNote || '');
      await q(env, 'UPDATE quote_history SET data=? WHERE id=?', JSON.stringify(h), String(c.id)).run(); done++; }
    out.canceled = done; }
  if ((out.saved != null || out.canceled != null) && !(req.ops || []).length) return out;
  let d = await readCatalog(env);
  //  예약 신청서 관리: 연 뒤 그사이 다른 사람이 저장했으면 저장하지 않고 알림 (base = 창을 열 때 읽은 apply.at · 예전 화면은 base 를 보내지 않음 · 2026-12-23 api 95)
  if ((req.ops || []).some(o => o && o.op === 'apply' && typeof o.base === 'string' && o.base !== String(((d.apply || {}).at) || ''))) return { ok: true, conflict: 'changed', data: d };
  (req.ops || []).forEach(o => { d = applyOp(d, o); });
  await kvSet(env, 'catalog', JSON.stringify(d));
  return { ok: true, data: d };
}

// ---------- 멤버 · 로그인 ----------
// 멤버 연락처 칸 phone (2026-11-24): 예전 DB 에는 없으므로 처음 쓸 때 한 번 더함 (이미 있으면 오류 → 그냥 넘어감)
let memPhoneReady = false;
async function ensureMemberPhone(env) {
  if (memPhoneReady) return;
  try { await q(env, "ALTER TABLE members ADD COLUMN phone TEXT NOT NULL DEFAULT ''").run(); } catch (x) { /* 이미 있음 */ }
  memPhoneReady = true;
}
//  멤버 연락처: 여러 개면 쉼표로 (2026-12-19 · api 81 · 운영팀 「연락처를 2개 이상 · 쉼표로 · 순서는 다른 번호, 010으로 시작하는 번호」) — 번호마다 숫자 · - 만 · 같은 번호는 하나 · 다른 번호 먼저 · 010 번호 뒤 (각 줄에서는 넣은 순서) · 예전 한 번호도 그대로
const memPhones = v => { const L = [], seen = new Set();
  String(v || '').split(/[,\n/]+/).forEach(x => { const p = x.replace(/[^\d-]/g, '').slice(0, 20), d = p.replace(/\D/g, ''); if (d && !seen.has(d)) { seen.add(d); L.push(p); } });
  return [...L.filter(p => !/^010/.test(p.replace(/\D/g, ''))), ...L.filter(p => /^010/.test(p.replace(/\D/g, '')))].slice(0, 5); };
const memPhone = v => memPhones(v).join(', ');
//  멤버 목록 기억 (2026-12-31 · api 129 · D1 하루 읽기 한도 초과 — 요청마다 로그인 확인(authOk)이 members 표 전체를 읽었음 · 화면이 20 ~ 30초마다 여러 요청 → 하루 읽기의 큰 몫):
//   이 서버(isolate) 안에 마지막으로 읽은 멤버 목록을 두고, kv 'cachev'(멤버 표를 바꿀 때마다 올림 · memChanged) 한 줄만 읽어 같으면 그대로 씀 · 다르면 다시 읽음
//   다른 서버(isolate)가 멤버를 고쳐도 cachev 가 바뀌므로 바로 다시 읽음 · 혹시 빠진 길이 있어도 5분이면 다시 읽음 · fresh = 늘 표에서
let memCache = null;
const MEM_TTL = 5 * 60000;
const memChanged = async env => { memCache = null; await kvSet(env, 'cachev', iso() + ':' + Math.random().toString(36).slice(2, 8)); };
async function readMembers(env, fresh) {
  await ensureMemberPhone(env);
  const v = (await kvGet(env, 'cachev')) || '';
  if (!fresh && memCache && memCache.v === v && Date.now() - memCache.at < MEM_TTL) return memCache.list.map(m => ({ ...m }));
  const list = await rows(env, "SELECT name, emp, phone, added, \"by\" FROM members WHERE deleted='' AND name<>'' AND emp<>'' ORDER BY rowid");
  memCache = { v, at: Date.now(), list: list.map(m => ({ ...m })) };
  return list;
}
//  빠진 멤버의 연락처 (2026-12-11 · api 35): 단체 예약의 영업 담당을 새로 정할 때 과업 메모에 「전 영업 담당 이름 (연락처)」를 남기려고 — 이름이 같은 줄 가운데 가장 나중 것의 연락처만 (사번 · 다른 칸은 주지 않음 · 로그인한 사람만 · 빠진 멤버도 줄은 남아 있음)
async function memberWas(env, name) {
  await ensureMemberPhone(env); name = String(name || '').trim(); if (!name) return '';
  const R = await rows(env, "SELECT phone FROM members WHERE name=? AND phone<>'' ORDER BY rowid DESC LIMIT 1", name);
  return R.length ? String(R[0].phone || '') : '';
}
//  멤버 조회 (휴대폰 memberview.html · 2026-12-04 · api 21 · 2026-12-04 api 22 부터 로그인한 사람만 — 이름 + 전화번호로 로그인하게 되어서): 이름 · 팀 · 연락처만 — 사번 · 추가 일시 · 추가한 사람은 절대 넣지 않음 · 빠진 멤버 뺌
//   팀 = calls 설정 줄 teamdb {teams:[{id, name}], of:{이름:팀 id}, ofs:{이름:[팀 id]}} (읽는 법은 js/common.js SY_TEAM.of 와 같게)
async function memberDir(env) {
  await ensureMemberPhone(env);
  const M = await rows(env, "SELECT name, phone FROM members WHERE deleted='' AND name<>'' AND emp<>'' ORDER BY rowid");
  let h = null; try { const o = await getItem(env, 'teamdb'); h = o && !o.deleted ? JSON.parse(o.history || 'null') : null; } catch (x) { h = null; }
  const okId = id => /^t[a-z0-9]{2,12}$/.test(String(id || ''));
  const teams = (h && Array.isArray(h.teams) ? h.teams : []).filter(t => t && okId(t.id) && String(t.name || '').trim()).map(t => ({ id: String(t.id), name: String(t.name).trim() }));
  const V = new Set(teams.map(t => t.id)), of = (h && h.of) || {}, ofs = (h && h.ofs) || {};
  const teamsOf = name => { const one = String(of[name] || ''), many = ofs[name]; const L = Array.isArray(many) && many.length && many[0] === one ? many : (one ? [one] : []); return [...new Set(L.map(String))].filter(id => V.has(id)); };
  const seen = new Set(), members = [];
  M.forEach(m => { const name = String(m.name || '').trim(); if (!name || seen.has(name)) return; seen.add(name); members.push({ name, phone: memPhone(m.phone), teams: teamsOf(name) }); });
  return { teams, members };
}
async function setMemberPhone(env, emp, phone) {
  await ensureMemberPhone(env);
  const e = normEmp(emp); if (!e) throw fail('bad_emp');
  let n = 0;
  for (const m of await rows(env, "SELECT rowid AS r, emp FROM members WHERE deleted=''")) if (normEmp(m.emp) === e) { await q(env, 'UPDATE members SET phone=? WHERE rowid=?', memPhone(phone), m.r).run(); n++; }
  if (!n) throw fail('not_found');
  await memChanged(env);
}
// 담당 지정 (2026-11-23): kv 'role:quote' = 견적서 · 거래명세서 담당자의 사번 목록(JSON). 고객 견적 요청이 이 사람의 할일로 나옴 (표를 바꾸지 않으려고 kv 에 둠)
const ROLES = ['quote'];
async function readRoles(env) {
  const out = {};
  for (const r of ROLES) { try { const a = JSON.parse((await kvGet(env, 'role:' + r)) || '[]'); out[r] = Array.isArray(a) ? a.map(String) : []; } catch (x) { out[r] = []; } }
  return out;
}
async function setRole(env, role, emp, on) {
  if (!ROLES.includes(role)) throw fail('bad_role');
  const e = normEmp(emp); if (!e) throw fail('bad_emp');
  const cur = (await readRoles(env))[role].filter(x => normEmp(x) !== e);
  if (on) cur.push(String(emp).trim());
  await kvSet(env, 'role:' + role, JSON.stringify(cur));
}
// 로그인 (2026-12-04 · api 22 · 운영팀 「로그인을 이름이랑 전화번호로 · 사번을 모르는 분들도 많을 것 같아」): 이름 + 전화번호 또는 이름 + 사번
//  화면은 칸 하나(전화번호)에 받은 글을 그대로 보냄(req.id · 예전 화면은 req.emp) — 맞는 사람의 사번을 돌려주고, 브라우저는 그 사번으로 예전처럼 who:{name, emp} 를 붙임
//  (그래서 다른 모든 동작 · 기록 · 백업 · 테스트 도구는 그대로). 사번은 이름 + 번호가 맞을 때만 돌려줌 · 같은 이름 + 같은 번호가 여럿이면 들어가지 못함(dup)
//  전화번호 = 숫자만 견줌(9자리 이상 · 010- 만 든 값 · 빈 값은 안 됨) · 사번 = 대소문자 · - 상관없이(전화번호 칸이 숫자 사이에 - 를 넣으므로)
const digits = v => String(v || '').replace(/\D/g, '');
const empKey = v => normEmp(v).replace(/-/g, '');
function findLogin(list, name, id) {
  const n = normName(name), raw = String(id || '').trim(), d = digits(raw), k = empKey(raw);
  if (!n || !raw) return [];
  const hit = list.filter(m => normName(m.name) === n && ((k && empKey(m.emp) === k) || (d.length >= 9 && memPhones(m.phone).some(p => digits(p) === d))));
  return [...new Map(hit.map(m => [normEmp(m.emp), m])).values()];
}
async function memberLogin(env, name, id) {
  const list = await readMembers(env);
  if (!list.length) return { ok: true, member: true, empty: true };   // 처음 설정: 멤버를 추가하기 전
  const hit = findLogin(list, name, id);
  if (hit.length > 1) return { ok: true, member: false, dup: true, api: 22 };
  return hit.length ? { ok: true, member: true, emp: String(hit[0].emp), api: 22 } : { ok: true, member: false, api: 22 };
}
// 요청의 who = {name, emp} 가 멤버 목록에 있으면 OK (멤버가 한 명도 없으면 누구나 — 처음 설정용)
async function authOk(env, req) {
  const w = req.who || {}, n = normName(w.name), e = normEmp(w.emp);
  if (!n || !e) return false;
  const hit = L => L.some(m => normName(m.name) === n && normEmp(m.emp) === e);
  let list = await readMembers(env);
  if (!list.length) list = await readMembers(env, true);
  if (!list.length) return true;   // 처음 설정 (멤버가 아직 없음)
  return hit(list) || hit(await readMembers(env, true));   // 기억한 목록에 없으면 표에서 한 번 더 (2026-12-31)
}
async function addMembers(env, list, by) {
  const have = {}; (await readMembers(env)).forEach(m => { have[normEmp(m.emp)] = true; });
  let added = 0;
  for (const m of (list || [])) {
    const name = String((m && m.name) || '').trim(), emp = String((m && m.emp) || '').trim();
    if (!name || !/^[0-9A-Za-z-]{2,20}$/.test(emp) || have[normEmp(emp)]) continue;   // 같은 사번은 한 번만
    await q(env, 'INSERT INTO members (emp, name, phone, added, "by", deleted) VALUES (?, ?, ?, ?, ?, \'\')', emp, name, memPhone(m.phone), kstStamp(), String(by || '')).run();
    have[normEmp(emp)] = true; added++;
  }
  if (added) await memChanged(env);
  return added;
}
async function delMember(env, emp, by) {
  const e = normEmp(emp), list = await rows(env, "SELECT rowid AS r, emp FROM members WHERE deleted=''");
  let done = 0;
  for (const m of list) if (normEmp(m.emp) === e) { await q(env, 'UPDATE members SET deleted=? WHERE rowid=?', kstStamp() + ' ' + String(by || ''), m.r).run(); done++; }
  if (done) await memChanged(env);
  return done;
}

// ---------- 멤버를 빼기 전에: 그 사람이 담당인 것 찾기 · 넘기기 (2026-12-11 · api 36 · 운영팀 「담당으로 지정된 것이 있으면 다른 사람으로 바꾸게 · 담당한 것이 없을 때에만 빠지게」) ----------
//  「넘겨야 하는 것」 = 앞으로 할 일이 남은 곳에 그 사람 이름이 담당으로 적힌 것. 찾기(memberDuty) · 넘기기(memberHand) · 빼기 막기(memberDel)가 모두 아래 「걷기」 함수 하나를 같이 쓴다 — 한쪽만 아는 곳이 없게
//   단체 예약(방문일이 30일 전 ~ 앞으로 · 날짜 없는 것 · 취소는 리마인드가 남은 것만): 영업 담당 · 품목 담당(방문일이 오늘부터인 것만) · 안 끝난 추후 과업의 과업 담당
//   개인고객: 안 끝난 과업이 있는 통화의 담당 · 과업 담당 / 업무(나의 할일): 남이 맡겼거나 다른 화면과 이어진 안 끝난 업무(혼자 적은 개인 업무는 아님)
//   사고(처리 완료 전) · 예약 취소 요청(처리 전) · 예약 현황에 직접 추가한 줄의 담당(오늘부터) · 기업 프로모션(폐지 전) · 협업 여행사 줄의 담당
//   설정: 공통 업무 · 자동 알림의 담당(commondb rules) · 멘트 과업 담당(mentTask) · 단체 추후 과업의 담당 설정(taskcfg) · 근태 관리자(workcfg)
//  넘기지 않는 것(기록): 끝난 과업 · 지난 예약 · 취소 · 삭제된 것 · 수정 기록 속 이름 · 받은 사람(takenBy) · 근무표의 이름 · 팀 · 직책
//  걷기: visit({k, g, t, d, s, own, solo, href}) 가 바꿀 이름들을 돌려주면(빈 목록 = 이 사람만 뺌 · 혼자 담당이면 안 됨) 그 자리만 고치고 그 기록의 수정 기록에 한 줄 — 다른 칸은 건드리지 않음
const dNames = v => [...new Set((Array.isArray(v) ? v : String(v == null ? '' : v).split(',')).map(s => String(s == null ? '' : s).trim()).filter(Boolean))];
const dJ = s => { try { return JSON.parse(s || 'null'); } catch (_) { return null; } };
const dWho = t => !t ? [] : dNames(Array.isArray(t.whos) && t.whos.length ? t.whos : [t.who]);
const dSetWho = (t, L) => { if (L.length) { t.who = L[0]; if (L.length > 1) t.whos = L; else delete t.whos; } else { delete t.who; delete t.whos; } };
const dSetOwners = (d, L) => { d.owner = L[0] || ''; if (L.length > 1) d.owners = L; else delete d.owners; };
const dSan = s => String(s || '').replace(/[,/:|;=]/g, ' ').trim();   // 비고 칸에 묶어 적는 품목 담당 이름 (js/group/02-state-form.js packExtra 와 같게)
const D_NO_OWNER = ['quote', 'noowner', 'cancel', 'work'];   // 담당이 없는 공통 업무 알림 · 없앤 알림
function dutyWalk(o, name, C, visit) {   // o = 기록 한 줄(고쳐 씀) · C = {today, from30, by, now, cx:{요청 id: 바꿀 이름들 | true}} → 바뀌었으면 true
  const id = String(o.id || ''), ct = o.callType || '', S = dSan(name); let ch = false;
  // 바꿀 이름들을 물어 새 담당 목록을 만듦 (없으면 그대로)
  const ask = (it, L) => { const solo = L.length < 2, r = visit({ ...it, own: L, solo }); if (!Array.isArray(r)) return null;
    const to = dNames(r).filter(n => n !== name); if (!to.length && solo) return null; return dNames(L.flatMap(n => n === name ? to : [n])); };
  const H = dJ(o.history);
  // ---- 설정 · 표 한 줄에 모인 것 ----
  if (id === 'commondb' && H) { const log = [];
    (Array.isArray(H.rules) ? H.rules : []).forEach(r => { if (!r || r.removed || D_NO_OWNER.includes(r.id)) return; const L = dNames(r.owner); if (!L.includes(name)) return;
      const n = ask({ k: 's:cm:' + r.id, g: 'alert', t: r.title || '', s: r.id, href: '' }, L); if (n) { r.owner = n.join(', '); log.push(`${r.title || r.id} 담당 ${L.join(', ')} → ${n.join(', ')}`); } });
    Object.entries(H.mentTask && typeof H.mentTask === 'object' ? H.mentTask : {}).forEach(([mid, c]) => { if (!c) return; const L = dNames(c.who); if (!L.includes(name)) return;
      const n = ask({ k: 's:mt:' + mid, g: 'ment', t: c.title || '', s: mid, href: 'personal.html#sy-alerts@ment' }, L); if (n) { c.who = n; log.push(`멘트 과업 ${c.title || ''} 담당 ${L.join(', ')} → ${n.join(', ')}`); } });
    if (log.length) { H.log = [...(Array.isArray(H.log) ? H.log : []), { at: C.now, by: C.by, what: '멤버 정리 · ' + log.join(' · ') }].slice(-200); o.history = JSON.stringify(H); ch = true; }
    return ch; }
  if (id === 'taskcfg' && H) { const log = [];
    const one = (key, c, tid) => { if (!c) return; const L = dNames(c.who); if (!L.includes(name)) return;
      const n = ask({ k: key, g: 'gcfg', t: c.title || '', s: tid, href: 'group.html#sy-open=tcfgBtn@b:' + tid }, L); if (n) { c.who = n.join(', '); log.push(`${c.title || tid} 담당 ${L.join(', ')} → ${n.join(', ')}`); } };
    Object.entries(H.b && typeof H.b === 'object' ? H.b : {}).forEach(([tid, c]) => one('s:tb:' + tid, c, tid));
    (Array.isArray(H.c) ? H.c : []).forEach(c => c && one('s:tc:' + c.id, c, c.id));
    if (log.length) { H.log = [...(Array.isArray(H.log) ? H.log : []), { at: C.now, by: C.by, what: '멤버 정리 · ' + log.join(' · ') }].slice(-200); o.history = JSON.stringify(H); ch = true; }
    return ch; }
  if ((id === 'promodb' || id === 'agencydb') && H) { const pm = id === 'promodb', log = [];
    (Array.isArray(H.rows) ? H.rows : []).forEach(r => { if (!r || (pm && r.ended)) return; const L = dNames(r.owner); if (!L.includes(name)) return;
      const n = ask({ k: (pm ? 's:pm:' : 's:ag:') + r.id, g: pm ? 'promo' : 'agency', t: r.name || '', s: pm ? String(r.period || '') : '', href: pm ? 'promo.html' : 'agency.html' }, L);
      if (n) { r.owner = n.join(', '); if (pm) { r.ownerAt = C.now; delete r.ownerTask; } log.push(`담당자: ${r.name || ''} ${L.join(', ')} → ${n.join(', ')}`); } });
    if (log.length) { H.log = [...(Array.isArray(H.log) ? H.log : []), { at: C.now, by: C.by, what: '멤버 정리 · ' + log.join(' · ') }].slice(-200); o.history = JSON.stringify(H); ch = true; }
    return ch; }
  if (id === 'workcfg' && H) { const log = [];
    const one = (key, team, cur, set) => { const L = dNames(cur); if (!L.includes(name)) return; const n = ask({ k: key, g: 'att', t: '', s: team, href: 'work.html' }, L); if (n) { set(n.join(', ')); log.push(`근태 관리자 ${L.join(', ')} → ${n.join(', ')}`); } };
    one('s:wa', '', H.attAdmins, v => { H.attAdmins = v; });
    Object.keys(H.attAdminsBy && typeof H.attAdminsBy === 'object' ? H.attAdminsBy : {}).forEach(t => one('s:wa:' + t, t, H.attAdminsBy[t], v => { H.attAdminsBy[t] = v; }));
    if (log.length) { H.log = [...(Array.isArray(H.log) ? H.log : []), { at: C.now, by: C.by, what: '멤버 정리 · ' + log.join(' · ') }].slice(-200); o.history = JSON.stringify(H); ch = true; }
    return ch; }
  if (id === 'bookdb' && H) {
    (Array.isArray(H.rows) ? H.rows : []).forEach(r => { if (!r || String(r.d || '') < C.today || String(r.staff || '').trim() !== name) return;
      const n = ask({ k: 's:bk:' + r.id, g: 'bk', t: r.org || '', d: r.d, s: [r.item, r.kind, r.place].filter(Boolean).join(' · '), href: 'status.html' }, [name]); if (n) { r.staff = n[0]; ch = true; } });
    if (ch) { H.at = C.now; H.by = C.by; o.history = JSON.stringify(H); }
    return ch; }
  if (ct === '취소요청') { if (!H || !Array.isArray(H.rows) || String(H.at || '') !== C.cxAt) return false;
    H.rows.forEach(r => { if (!r || r.done) return; const L = dNames(r.owner); if (!L.includes(name)) return;
      const n = ask({ k: 'c:' + r.id, g: 'cx', t: r.name || r.no || r.phone || '', d: r.date, s: '', href: 'cancel.html?open=' + encodeURIComponent(r.id) }, L);
      C.cx[r.id] = n || true; if (n) { r.owner = n.join(', '); ch = true; } });
    if (ch) o.history = JSON.stringify(H);
    return ch; }
  // ---- 업무 (나의 할일 · 개인업무) ----
  if (ct === '개인업무') { if (!H || H.kind !== 'task') return false; const d = H.d || {};
    if ((d.cm && d.cm.id === 'work') || (d.list === '근태' && (d.cm || d.lv || d.link || d.acc))) return false;   // 없앤 자동 과업 (js/opslib.js opsTaskOff)
    const L = d.owners && d.owners.length ? dNames(d.owners) : dNames([d.owner || o.takenBy]); if (!L.includes(name)) return false;
    const rep = ['daily', 'weekly', 'monthly'].includes(d.repeat);
    if (rep ? (d.stop && String(d.stop) < C.today) : Object.keys(d.done || {}).length) return false;   // 끝난 업무
    const tb = String(o.takenBy || '').trim(), shared = !!(d.cm || d.acc || d.link || (tb && !L.includes(tb))); if (!shared) return false;   // 혼자 적은 개인 업무는 넘기지 않음
    let n = null;
    if (d.cm && d.cm.id === 'cancel') { const key = (Array.isArray(d.cm.keys) ? d.cm.keys : [])[0], x = C.cx[key];   // 예약 취소 요청의 담당 과업 = 그 요청 줄과 같이 감 (요청이 끝났으면 끝난 과업)
      if (!C.cxOpen.has(key)) return false;
      if (x) { if (x === true) return false; n = dNames(L.flatMap(m => m === name ? x.filter(y => y !== name) : [m])); if (!n.length) return false; } }
    if (!n) n = ask({ k: 'o:' + id, g: 'task', t: d.title || '', d: d.due || d.start || '', s: rep ? '반복' : '', href: d.link && d.link.href ? d.link.href : d.acc ? 'accident.html?open=' + encodeURIComponent(d.acc) : d.cm && d.cm.href ? d.cm.href : '' }, L);
    if (!n) return false;
    dSetOwners(d, n); o.owner = n[0] || ''; H.d = d; H.log = [...(Array.isArray(H.log) ? H.log : []), { at: C.now, by: C.by, what: `담당 변경 (${L.join(', ')} → ${n.join(', ')}) · 멤버 정리` }].slice(-100);
    o.history = JSON.stringify(H); return true; }
  // ---- 사고 ----
  if (ct === '사고') { if (!H || H.kind !== 'accident') return false; const d = H.d || {}, st = String(d.status || '');
    if (st === '처리 완료' || (!['사고 발생', '보험 접수', '손해사정사 현장 방문', '손해사정중'].includes(st) && /완료|종결/.test(st))) return false;
    const L = d.owners && d.owners.length ? dNames(d.owners) : dNames(d.owner || o.owner || o.takenBy); if (!L.includes(name)) return false;
    const n = ask({ k: 'a:' + id, g: 'acc', t: [d.type, d.place].filter(Boolean).join(' ') || '사고', d: d.date || '', s: st, href: 'accident.html?open=' + encodeURIComponent(id) }, L); if (!n) return false;
    dSetOwners(d, n); o.owner = n[0] || ''; H.d = d; H.log = [...(Array.isArray(H.log) ? H.log : []), { at: C.now, by: C.by, what: `담당자 ${L.join(', ')} → ${n.join(', ')} · 멤버 정리` }].slice(-60);
    o.history = JSON.stringify(H); return true; }
  // ---- 개인고객 통화 (구분이 빠져 저장된 예전 응대도 — js/common.js SY.pcLost) ----
  const hist = Array.isArray(H) ? { h: H } : (H && typeof H === 'object' ? H : {}), tasks = Array.isArray(hist.tasks) ? hist.tasks : [];
  if (ct === '개인고객' || (!ct && (hist.eds || hist.reportTo || hist.reserved))) { const open = tasks.filter(t => t && !t.done), log = [];
    let own = String(o.owner || o.takenBy || '').trim(); const t0 = o.contact || o.org || o.phone || '(이름 없음)', href = 'personal.html?open=' + encodeURIComponent(id), free = open.filter(t => !dWho(t).length).length;
    if (own === name && free) { const n = ask({ k: 'p:o:' + id, g: 'pown', t: t0, d: o.date || '', s: `안 끝난 과업 ${free}개`, href }, [name]);
      if (n) { own = n[0]; o.owner = own; hist.ownerSet = { to: own, at: C.now, by: C.by }; log.push(`[담당 변경] ${name} → ${own}`); } }
    open.forEach(t => { const L = dWho(t); if (!L.includes(name)) return; const n = ask({ k: 'p:t:' + id + ':' + t.id, g: 'ptask', t: t0, d: t.due || o.date || '', s: t.title || '', href }, L);
      if (n) { t.whoSet = 1; dSetWho(t, n.length === 1 && n[0] === own ? [] : n); log.push(`[과업 담당 변경] ${t.title || ''} ${L.join(', ')} → ${n.join(', ')}`); } });
    if (log.length) { hist.h = [...(Array.isArray(hist.h) ? hist.h : []), { t: C.now, by: C.by, what: log.join(' · ') + ' (멤버 정리)' }]; hist.tasks = tasks; o.history = JSON.stringify(hist); ch = true; }
    return ch; }
  // ---- 단체 예약 ----
  if (!(ct === '' || ct === '예약취소' || GROUP_TYPES.includes(ct))) return false;
  const cancel = ct === '예약취소', date = String(o.date || '');
  if (cancel ? !(/취소 리마인드 \d{4}-/.test(String(o.memo || '')) && !tasks.some(t => t && t.id === 'remind' && (t.done || t.removed))) : (date && date < C.from30)) return false;   // 과업이 뜨는 기간 (js/group/14-task-sim.js taskRecActive)
  const t0 = o.org || o.contact || o.phone || '(업체 미정)', href = 'group.html?open=' + encodeURIComponent(id), log = [], soon = !cancel && (!date || date >= C.today);
  let own = String(o.owner || o.takenBy || '').trim();
  if (own === name) { const n = ask({ k: 'g:o:' + id, g: 'gown', t: t0, d: date, s: ct || '단체예약', href }, [name]);
    if (n) { own = n[0]; if (String(o.takenBy || '').trim() === name || !String(o.owner || '').trim()) o.takenBy = own; o.owner = own; log.push(`영업 담당 ${name} → ${own}`); } }
  if (soon && String(o.memo || '').includes(S)) {   // 품목 담당: 비고 칸의 「프로그램 담당 품목:이름, …」 · 동행 도슨트 2회차부터 「항목 시간 더하기 donghaeng=시각|출발지|담당,…」
    const parts = String(o.memo).split(/\s+\/\s+/); let mch = false;
    parts.forEach((p, i) => {
      if (p.startsWith('프로그램 담당 ')) { parts[i] = '프로그램 담당 ' + p.slice(8).split(/\s*,\s*/).map(x => { const m = x.trim().match(/^(.+?):(.+)$/); if (!m || m[2].trim() !== S) return x.trim();
        const n = ask({ k: 'g:s:' + id + ':' + m[1].trim(), g: 'gstf', t: t0, d: date, s: m[1].trim(), href }, [name]); if (!n) return x.trim(); mch = true; log.push(`${m[1].trim()} 담당 ${name} → ${n[0]}`); return m[1].trim() + ':' + dSan(n[0]); }).join(', '); }
      else if (p.startsWith('항목 시간 더하기 ')) { parts[i] = '항목 시간 더하기 ' + p.slice(10).split(/\s*;\s*/).map(seg => { const e = seg.indexOf('='); if (e < 0) return seg; const key = seg.slice(0, e).trim();
        return key + '=' + seg.slice(e + 1).split(',').map((v, j) => { const f = v.split('|'); if (String(f[2] || '').trim() !== S) return v;
          const n = ask({ k: 'g:i:' + id + ':' + key + ':' + j, g: 'gstf', t: t0, d: date, s: (key === 'donghaeng' ? '동행 도슨트 ' : key + ' ') + (j + 2) + '회차', href }, [name]); if (!n) return v; mch = true; log.push(`${j + 2}회차 담당 ${name} → ${n[0]}`); f[2] = dSan(n[0]); return f.join('|'); }).join(','); }).join('; '); } });
    if (mch) o.memo = parts.join(' / '); }
  tasks.forEach(t => { if (!t || t.done || t.removed) return; const L = dWho(t); if (!L.includes(name)) return;
    if (soon && /^prep:/.test(String(t.id || '')) && !t.whoSet) return;   // 품목 담당을 따라가는 준비 과업 = 위 품목 담당 줄
    const n = ask({ k: 'g:t:' + id + ':' + t.id, g: 'gtask', t: t0, d: t.due || date, s: t.title || String(t.id || ''), href }, L);
    if (n) { t.whoSet = 1; dSetWho(t, n.length === 1 && n[0] === own ? [] : n); log.push(`[과업] ${t.title || t.id} 담당 ${L.join(', ')} → ${n.join(', ')}`); } });
  if (log.length) { hist.h = [...(Array.isArray(hist.h) ? hist.h : []), { t: C.now, by: C.by, what: '[담당 넘김] ' + log.join(' · ') + ' (멤버 정리)' }]; hist.tasks = tasks; o.history = JSON.stringify(hist); ch = true; }
  return ch;
}
// 그 사람 이름이 든 줄만 읽어(SQL 이 먼저 거름) 걷는다 → {items:[넘겨야 하는 것], changed:[{id, base, data}]} · ops = {열쇠: 바꿀 이름들} (없으면 찾기만)
async function dutyRun(env, name, ops, by) {
  const today = kstYmd(), C = { today, from30: kstYmd(Date.now() - 30 * 864e5), by: String(by || ''), now: iso(), cx: {}, cxOpen: new Set(), cxAt: '' }, items = [], changed = [];
  const cxs = await rows(env, "SELECT data, updated FROM calls WHERE deleted='' AND call_type='취소요청'");
  const cxp = cxs.map(r => ({ r, o: dJ(r.data) })).filter(x => x.o && /^cxreq\d+$/.test(x.o.id || ''));
  cxp.forEach(x => { const h = dJ(x.o.history); x.at = String((h && h.at) || ''); if (x.at > C.cxAt) C.cxAt = x.at; });   // 가장 나중에 저장한 묶음만 (js/cancel.js fromItems)
  cxp.forEach(x => { if (x.at !== C.cxAt) return; ((dJ(x.o.history) || {}).rows || []).forEach(r => { if (r && !r.done) C.cxOpen.add(r.id); }); });
  const fixed = await rows(env, "SELECT data, updated FROM calls WHERE deleted='' AND id IN ('commondb','taskcfg','promodb','agencydb','workcfg','bookdb') AND instr(data, ?1)>0", name);
  const recs = await rows(env, "SELECT data, updated FROM calls WHERE deleted='' AND instr(data, ?1)>0 AND ((call_type IN ('" + GROUP_TYPES.join("','") + "','') AND (visit_date='' OR visit_date>=?2)) "
    + "OR (call_type='예약취소' AND instr(data, '취소 리마인드')>0) OR (call_type='개인고객' AND instr(data, 'tasks')>0) OR call_type IN ('개인업무','사고')) "
    + "AND id NOT IN ('commondb','taskcfg','promodb','agencydb','workcfg','bookdb')", name, C.from30);
  const visit = it => { if (!ops) { items.push(it); return null; } const to = ops[it.k]; if (!Array.isArray(to)) { items.push(it); return null; } return to; };
  for (const x of [...cxp.map(x => ({ data: x.r.data, updated: x.r.updated, o: x.o })), ...fixed, ...recs]) {   // 취소 요청을 먼저 (그 담당 과업이 요청 줄을 따라감)
    const o = x.o || dJ(x.data); if (!o || !o.id) continue;
    let ch = false; try { ch = dutyWalk(o, name, C, visit); } catch (_) { ch = false; }
    if (ch) { o.updated = C.now; changed.push({ id: o.id, b: String(x.updated || ''), d: JSON.stringify(o) }); }
  }
  return { items, changed, now: C.now };
}
// 멤버(사번)의 이름 — 같은 이름의 멤버가 따로 남아 있으면(임시 사번 → 진짜 사번으로 바꾸는 중) same
async function dutyWho(env, emp) { const e = normEmp(emp), L = await readMembers(env), m = L.find(x => normEmp(x.emp) === e);
  return m ? { name: String(m.name || '').trim(), same: L.some(x => normEmp(x.emp) !== e && String(x.name || '').trim() === String(m.name || '').trim()), members: L } : null; }
async function memberDuty(env, emp) { const w = await dutyWho(env, emp); if (!w) throw fail('no_member'); if (w.same) return { name: w.name, items: [] };
  return { name: w.name, items: (await dutyRun(env, w.name, null, '')).items }; }
// 넘기기: ops = {열쇠:[새 담당들]} (빈 목록 = 이 사람만 뺌) → 그 자리만 고쳐 한 문장으로 저장 (읽은 뒤 그사이 바뀐 줄은 건너뜀 — 남은 것으로 다시 나옴) → {done, left:[남은 것]}
async function memberHand(env, emp, ops, by) { const w = await dutyWho(env, emp); if (!w) throw fail('no_member');
  const ok = new Set(w.members.map(m => String(m.name || '').trim())), O = {};
  Object.entries(ops && typeof ops === 'object' ? ops : {}).slice(0, 400).forEach(([k, v]) => { const L = dNames(v).filter(n => n !== w.name); if (L.every(n => ok.has(n))) O[String(k)] = L; });   // 멤버가 아닌 사람에게는 넘기지 않음
  const r = await dutyRun(env, w.name, O, by); let done = 0, pack = [], size = 0;
  const flush = async () => { if (!pack.length) return;
    const x = await q(env, "UPDATE calls SET updated=?2, data=j.d FROM (SELECT json_extract(value,'$.id') AS id, json_extract(value,'$.b') AS b, json_extract(value,'$.d') AS d FROM json_each(?1)) AS j WHERE calls.id=j.id AND calls.updated=j.b AND calls.deleted=''", JSON.stringify(pack), r.now).run();
    done += (x.meta && x.meta.changes) || 0; pack = []; size = 0; };
  for (const c of r.changed) { if (size + c.d.length > 600000) await flush(); pack.push(c); size += c.d.length + 100; }
  await flush();
  return { name: w.name, done, left: (await dutyRun(env, w.name, null, '')).items };
}

// ---------- 기록 (calls) ----------
//  calls 인덱스를 서버가 스스로 (2026-12-31 · api 129): schema.sql 의 세 인덱스가 배포 · 테스트 DB 에 꼭 있게 — 이미 있으면 아무것도 안 함 · 이 서버(isolate)에서 한 번만
let callsIdxReady = false;
async function ensureCallsIdx(env) {
  if (callsIdxReady) return; callsIdxReady = true;
  try { await env.DB.batch([q(env, 'CREATE INDEX IF NOT EXISTS calls_updated ON calls(updated)'), q(env, 'CREATE INDEX IF NOT EXISTS calls_deleted ON calls(deleted)'), q(env, 'CREATE INDEX IF NOT EXISTS calls_type_date ON calls(call_type, visit_date)')]); } catch (x) { /* 못 만들어도 목록은 그대로 돎 */ }
}
const getItem = async (env, id) => { const r = await q(env, 'SELECT data FROM calls WHERE id=?', id).first(); return r ? JSON.parse(r.data) : null; };
// 38칸만 · 모두 글자로 (구글 시트가 그랬던 것처럼). inout(입퇴장)은 입장 · 퇴장으로 만듦
function rowOf(item) {
  const it = {};
  KEYS.forEach(k => { const v = item[k]; it[k] = v == null ? '' : String(v); });
  it.inout = (it.tin || it.tout) ? it.tin + '~' + it.tout : '';
  return it;
}
const putStmt = (env, it) => q(env, 'INSERT INTO calls (id, call_type, visit_date, updated, deleted, data) VALUES (?1, ?2, ?3, ?4, ?5, ?6) ' +
  'ON CONFLICT(id) DO UPDATE SET call_type=?2, visit_date=?3, updated=?4, deleted=?5, data=?6', it.id, it.callType, it.date, it.updated, it.deleted, JSON.stringify(it));
// 저장: 같은 id 가 있으면 그 줄을 덮어씀 (줄 순서는 그대로) · 수정 일시는 서버가 적음 · 지워졌던 줄이면 되살아남
//  겹침 확인 (2026-12-10 · api 34 · 「고치는 중」 잠금 대신): 화면이 base(= 그 화면이 바탕으로 삼은 줄의 수정 일시 updated · 새 기록은 '')를 함께 보내면
//   그 줄이 그 뒤로 바뀌지 않았을 때만 저장한다 (UPDATE … WHERE updated=base — 한 문장이라 두 저장이 동시에 와도 하나만 통과)
//   그사이 다른 저장이 있었으면 저장하지 않고 { conflict:'changed', item:지금 줄 } · 그 줄이 지워졌으면 { conflict:'deleted', item } 을 돌려줌 → 화면이 칸마다 합쳐 다시 보냄
//   base 를 보내지 않는 예전 화면 · 다른 화면의 저장은 지금까지처럼 그대로 덮어씀 (철칙 12)
async function put(env, item, base) {
  const id = String((item && item.id) || '');
  if (!ID_OK.test(id)) throw fail('bad_id');
  const it = rowOf({ ...item, updated: iso(), deleted: '' });
  if (base === undefined || base === null) { await putStmt(env, it).run(); return { id, updated: it.updated }; }
  const r = await q(env, "UPDATE calls SET call_type=?2, visit_date=?3, updated=?4, deleted='', data=?5 WHERE id=?1 AND updated=?6 AND deleted=''", id, it.callType, it.date, it.updated, JSON.stringify(it), String(base)).run();
  if (r.meta && r.meta.changes) return { id, updated: it.updated };
  const cur = await q(env, 'SELECT deleted, data FROM calls WHERE id=?', id).first();
  if (!cur) { await putStmt(env, it).run(); return { id, updated: it.updated }; }   // 아직 없는 줄 = 새 기록
  return { id, conflict: cur.deleted ? 'deleted' : 'changed', item: JSON.parse(cur.data) };
}
// 견적서에서 단체 예약 메모에 한 줄 더하기 (2026-12-15 · 관람료를 뺀 사유 · 품목과 상관없이 직접 작성한 사유 · api 46)
//  단체 화면의 예약 메모와 같은 모양: note(글) 끝에 「[날짜 시각 이름] 글」 줄 + history.notes 가 있으면 기록 하나 (js/group/08-history-save.js 맨 위)
//  같은 글이 이미 있으면 건너뜀 · 그사이 다른 저장이 있으면 다시 읽어 세 번까지
async function noteAdd(env, req) {
  const id = String(req.id || ''); if (!ID_OK.test(id)) throw fail('bad_id');
  const text = String(req.text || '').replace(/\s+/g, ' ').trim().slice(0, 1000); if (!text) throw fail('no_text');
  const by = String((req.who && req.who.name) || '').trim().slice(0, 20);
  for (let n = 0; n < 3; n++) {
    const cur = await q(env, 'SELECT updated, deleted, data FROM calls WHERE id=?', id).first();
    if (!cur || cur.deleted) return { skipped: 'none' };
    const o = JSON.parse(cur.data);
    const note = String(o.note || '').replace(/\s+$/, '');
    if (note.includes(text)) return { skipped: 'same' };
    const t = iso(), stamp = kstDate(Date.parse(t)).toISOString().slice(0, 16).replace('T', ' ');
    o.note = (note ? note + '\n' : '') + '[' + stamp + (by ? ' ' + by : '') + '] ' + text;
    const hs = typeof o.history === 'string'; let h = null;
    if (hs) { try { h = JSON.parse(o.history || 'null'); } catch (e) { h = null; } } else if (o.history && typeof o.history === 'object') h = o.history;
    if (h && !Array.isArray(h) && Array.isArray(h.notes)) { h.notes.push({ id: 'q' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), t, by, text }); o.history = hs ? JSON.stringify(h) : h; }
    o.updated = t;
    const r = await q(env, "UPDATE calls SET updated=?2, data=?3 WHERE id=?1 AND updated=?4 AND deleted=''", id, t, JSON.stringify(o), cur.updated).run();
    if (r.meta && r.meta.changes) return { id, updated: t };
  }
  throw fail('busy');
}
async function del(env, id, base) {
  const it = await getItem(env, id); if (!it) return id;   // 없는 id 는 그냥 성공처럼 (예전 서버와 같음)
  if (base !== undefined && base !== null && !it.deleted && String(it.updated || '') !== String(base)) return { id, conflict: 'changed', item: it };   // 지우려는 사이 다른 저장이 있었음 (api 34)
  it.deleted = iso();
  await q(env, 'UPDATE calls SET deleted=?, data=? WHERE id=?', it.deleted, JSON.stringify(it), id).run();
  return id;
}
// 목록 응답은 저장해 둔 JSON 글자를 그대로 이어 붙임 (줄마다 풀었다 다시 싸지 않음 — 무료 요금제 CPU 10ms 안에 들어오게)
const rawRows = (key, rs, extra) => ({ __raw: '{"ok":true,"' + key + '":[' + rs.map(r => r.data).join(',') + ']' + extra + '}' });
const rawList = (rs, extra) => rawRows('items', rs, extra);
const adminRaw = async env => (await kvGet(env, 'admin')) || 'null';

// 예약 현황 공유 목록 (로그인 없이): 단체 예약(지난 120일 ~)의 예약 현황에 쓰는 칸 + 몽몽마방 · 대관 등 직접 추가 목록. 고객 연락처 · 이메일 · 통화 메모 · 수정 기록은 보내지 않음
async function bookList(env) {
  const from = kstYmd(Date.now() - 120 * 864e5);
  const rs = await rows(env, "SELECT data FROM calls WHERE deleted='' AND (id IN ('mabangdb','bookdb') OR (call_type IN ('" + GROUP_TYPES.join("','") + "','') AND visit_date<>'' AND visit_date>=?)) ORDER BY rowid", from);
  return rs.map(r => { const o = JSON.parse(r.data);
    if (BOOK_DB_IDS[o.id]) return { id: o.id, callType: o.callType, saved: o.saved, updated: o.updated, history: o.history };   // 직접 추가 목록 (내용 = history)
    const p = {}; BOOK_KEYS.forEach(k => { p[k] = o[k]; });
    p.memo = String(p.memo || '').replace(/\+?\d{2,3}[-.\s]?\d{3,4}[-.\s]?\d{4}/g, '').replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '');   // 비고 안에 적힌 전화번호 · 이메일도 지움
    return p; });
}
// 로그인 없이 한 건 추가: {db:'mabangdb'|'bookdb', row:{…}, by:이름} → 그 목록 줄에 더함 (고치기 · 빼기는 로그인한 사람만)
async function bookAdd(env, req) {
  const db = String(req.db || ''); if (!BOOK_DB_IDS[db]) throw fail('bad_db');
  const by = String(req.by || '').trim().slice(0, 20); if (!by) throw fail('no_name');
  if (!(await rateOk(env, 'bookadd_rate', 40))) throw fail('busy');   // 10분에 너무 많이 오면 잠시 막음 (2026-11-28 · 분실물 접수와 같은 방식)
  const src = req.row || {}, row = {};
  Object.keys(src).slice(0, 20).forEach(k => { if (/^[a-zA-Z]{1,10}$/.test(k)) row[k] = String(src[k] == null ? '' : src[k]).slice(0, 300); });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(row.d || '')) throw fail('bad_date');
  row.by = by; row.guest = '1'; if (db === 'bookdb') row.id = 'b' + Date.now().toString(36) + Math.floor(Math.random() * 1000);
  row.at = iso();   // 넣은 일시 (2026-11-28 · 첫 화면 공통 업무 「예약 현황 직접 추가」 알림 · 아래 추가한 사람 줄의 열쇠)
  delete row.tel; delete row.phone; delete row.who;   // 연락처는 예약 줄에 넣지 않음 (이 줄은 로그인 없이 보는 목록 bookList 로 통째로 나감)
  const item = (await getItem(env, db)) || { id: db, callType: BOOK_DB_IDS[db], saved: iso() };
  let j = {}; try { j = JSON.parse(item.history || '{}') || {}; } catch (x) { j = {}; }
  j.rows = (Array.isArray(j.rows) ? j.rows : []).concat([row]); j.at = iso(); j.by = by;
  item.history = JSON.stringify(j); item.summary = (db === 'mabangdb' ? '몽몽마방 예약 목록 ' : '예약 현황 직접 추가 ') + j.rows.length + '건'; item.takenBy = by;
  await put(env, item);
  // 추가한 사람 이름 · 연락처 (2026-11-28 · api 14): 예약 줄과 따로 한 줄(id bookwho · 통화 구분 「예약현황추가자」 · {who:{줄 열쇠:{n, t, at}}})에 — bookList 는 이 줄을 보내지 않으므로 로그인한 사람만 봄
  const w = req.who || {}, wn = String(w.n || by).trim().slice(0, 20), wt = String(w.t || '').replace(/[^\d-]/g, '').slice(0, 20);
  if (wt) { const key = db === 'bookdb' ? row.id : row.at;
    const wi = (await getItem(env, 'bookwho')) || { id: 'bookwho', callType: '예약현황추가자', saved: iso() };
    let wj = {}; try { wj = JSON.parse(wi.history || '{}') || {}; } catch (x) { wj = {}; }
    wj.who = (wj.who && typeof wj.who === 'object') ? wj.who : {}; wj.who[key] = { n: wn, t: wt, at: row.at, guest: '1' }; wj.at = iso();
    wi.history = JSON.stringify(wj); wi.summary = '예약 현황 추가한 사람 ' + Object.keys(wj.who).length + '건'; wi.takenBy = by;
    await put(env, wi); }
  return { id: db, history: item.history };
}

// ---------- 분실물 찾기 · 로그인 없이 (2026-11-24 · lost.html) ----------
//  lostList: 분실물 목록 — 로그인하지 않은 사람에게는 신고자 · 습득자 이름 일부 · 연락처 가운데 · 메모를 가림
//  lostAdd {d, by}: 새 분실물 신고 · 습득 한 건 (상태는 처음 상태로) — 고치기 · 상태 바꾸기 · 지우기는 로그인한 사람만 (put · del)
//  lostImgPut: 습득물 사진 올리기 (멘트 이미지와 같은 그림 저장 · kind 'ment' → mentImgGet 으로 보임)
//  셋 다 10분에 너무 많이 오면 잠시 막음 (rateOk)
async function rateOk(env, key, max) {
  let r = {}; try { r = JSON.parse((await kvGet(env, key)) || '{}'); } catch (x) { r = {}; }
  const now = Date.now(); if (!(r.until > now)) r = { n: 0, until: now + 600e3 };
  if (r.n >= max) return false;
  r.n++; await kvSet(env, key, JSON.stringify(r)); return true;
}
const LOST_FIRST = { '습득': '보관중', '분실 신고': '찾는 중' };
const maskPhone = p => { const d = String(p || '').replace(/\D/g, ''); return d.length >= 8 ? d.slice(0, 3) + '-****-' + d.slice(-4) : d ? '****' : ''; };
const maskName = n => { const s = String(n || '').trim(); return s.length <= 1 ? s : s.length === 2 ? s[0] + '*' : s[0] + '*'.repeat(s.length - 2) + s.slice(-1); };
// 기업 프로모션 할인(promodb) · 협업 여행사 할인 현황(agencydb)을 로그인 없이 보기만 (2026-12-01 · api 17): 표의 칸만 골라 줌
//  보내지 않는 것: 담당자(owner …) · 관련 문서(docs) · 폐지 사유 · 수정 기록(마지막 수정 일시만) · 알림 확인(acks) · 집계(records · daily — 인원 · 매출) · 찾는 이름(alias)
const SHARE_COLS = { promodb: ['tag', 'name', 'target', 'code', 'proof', 'ppl', 'period', 'view', 'food', 'cha', 'ma', 'gaga', 'corp', 'etc'], agencydb: ['cat', 'name', 'area', 'rate', 'note'] };
async function shareGet(env, id) {
  const cols = Object.prototype.hasOwnProperty.call(SHARE_COLS, id) ? SHARE_COLS[id] : null; if (!cols) throw fail('bad_id');
  const o = await getItem(env, id); if (!o || o.deleted) return null;
  let h = {}; try { h = JSON.parse(o.history || '{}') || {}; } catch (x) { h = {}; }
  const out = (Array.isArray(h.rows) ? h.rows : []).filter(r => r && typeof r === 'object').map(r => { const x = { id: String(r.id || '') };
    cols.forEach(k => { if (r[k] != null) x[k] = String(r[k]); });
    if (id === 'promodb') { if (r.ended) x.ended = { at: String(r.ended.at || '') }; if (r.renewed && r.renewed.to) x.renewed = { to: String(r.renewed.to) }; }
    if (id === 'agencydb' && r.yrs && typeof r.yrs === 'object') { x.yrs = {}; Object.keys(r.yrs).forEach(y => { if (/^\d{4}$/.test(y)) x.yrs[y] = String(r.yrs[y] == null ? '' : r.yrs[y]); }); }
    return x; });
  const lg = (Array.isArray(h.log) ? h.log : []).slice(-1)[0];
  return { id, history: JSON.stringify({ rows: out, log: lg && lg.at ? [{ at: String(lg.at) }] : [] }) };
}
// ---------- 식음업장 메뉴 · 로그인 없이 보기만 (2026-12-14 · api 39 · fnb.html) ----------
//  메뉴설정(menudb)의 cfg['fnb.html'].g(「로그인 없이」)가 켜져 있을 때만 줌 — 꺼져 있으면 {off:true}.
//  내주는 것: 없애지 않은 업장의 이름 · 지금 메뉴판 사진 id(그림은 mentImgGet) · 글 메뉴판(예전 메뉴 줄) · 영업 요일 · 영업시간.
//  내주지 않는 것: 메모 · 예전 note · 수정 기록 · 고친 사람 이름 · 뺀 사진 · 없앤 업장.
async function fnbList(env) {
  const m = await getItem(env, 'menudb'); let cfg = {}; try { cfg = (JSON.parse((m && !m.deleted && m.history) || '{}') || {}).cfg || {}; } catch (x) { cfg = {}; }
  if (!(cfg['fnb.html'] && cfg['fnb.html'].g === true)) return null;
  const rs = await rows(env, "SELECT data FROM calls WHERE deleted='' AND call_type='카페메뉴' ORDER BY rowid");
  const out = [];
  rs.forEach(r => { let o = null, h = null; try { o = JSON.parse(r.data); h = JSON.parse(o.history || 'null'); } catch (x) { h = null; }
    if (!o || !h || typeof h !== 'object' || !/^cafe./.test(String(o.id))) return;
    if (h.gone) { out.push({ id: String(o.id), callType: '카페메뉴', saved: String(o.saved || ''), history: JSON.stringify({ gone: {}, text: '', photos: [], log: [], ...(h.name ? { name: String(h.name) } : {}) }) }); return; }   // 없앤 업장: 없앴다는 것만 (화면이 처음 자료로 되살려 보이지 않게)
    const x = { photos: (Array.isArray(h.photos) ? h.photos : []).filter(p => p && p.id && !p.off).map(p => ({ id: String(p.id) })),
      days: Array.isArray(h.days) ? h.days.map(String) : [], open: String(h.open || ''), close: String(h.close || ''), memo: '', log: [] };
    if (h.name) x.name = String(h.name);
    if (h.text != null) x.text = String(h.text); else x.cats = Array.isArray(h.cats) ? h.cats : [];
    out.push({ id: String(o.id), callType: '카페메뉴', saved: String(o.saved || ''), history: JSON.stringify(x) }); });
  return out;
}
async function lostList(env) {
  const rs = await rows(env, "SELECT data FROM calls WHERE deleted='' AND call_type='분실물' ORDER BY rowid");
  return rs.map(r => { const o = JSON.parse(r.data); let h = {}; try { h = JSON.parse(o.history || '{}') || {}; } catch (x) { h = {}; }
    const d = { ...(h.d || {}) }; d.person = maskName(d.person); d.phone = maskPhone(d.phone); d.returnTo = maskName(d.returnTo); delete d.memo;
    delete d.reporter; delete d.reporterPhone;   // 분실물 신고자(고객) 이름 · 전화번호는 로그인하지 않은 사람에게 아예 보내지 않음 (2026-11-27 · api 13)
    return { id: o.id, saved: o.saved, updated: o.updated, d }; });
}
// 분실물 신고 자동 종료 · 기한 (2026-12-22 · api 88): 첫 화면 「고객 요청 사안 › 관리」가 commondb rules 의 lost 에 적은 close · days 를 로그인 없이 보는 분실물 화면에도 줌 (js/opslib.js opsLostSet)
//  두 값만 — 다른 알림 설정 · 담당 이름은 보내지 않음. 상태는 저장 값을 바꾸지 않고 화면이 읽을 때 날짜로 판단(미반환 종료)
async function lostCfg(env) {
  const o = await getItem(env, 'commondb'); let r = null; try { const h = JSON.parse((o && !o.deleted && o.history) || '{}') || {}; r = (Array.isArray(h.rules) ? h.rules : []).find(x => x && x.id === 'lost') || null; } catch (x) { r = null; }
  const n = parseInt(r && r.days, 10);
  return { auto: !(r && r.close === false), days: n >= 1 && n <= 365 ? n : 7 };
}
async function lostAdd(env, req) {
  if (!(await rateOk(env, 'lost_rate', 30))) throw fail('busy');
  const s = req.d || {}, t = (k, n) => String(s[k] == null ? '' : s[k]).replace(/\r\n?/g, '\n').trim().slice(0, n || 200);
  const kind = s.kind === '분실 신고' ? '분실 신고' : '습득';
  const d = { kind, date: /^\d{4}-\d{2}-\d{2}$/.test(s.date || '') ? s.date : kstYmd(), item: t('item', 100), feature: t('feature'), place: t('place'), person: t('person', 30), phone: t('phone', 20), memo: t('memo', 1000), status: LOST_FIRST[kind] };
  // 사진: 습득은 꼭 · 신고는 있으면 (2026-11-26 · api 11 — 고객이 보내 준 사진을 로그인 없이 넣는 신고에도. 예전에는 습득만 받고 신고의 사진은 버렸음)
  const photos = (Array.isArray(s.photos) ? s.photos : []).slice(0, 5).filter(p => p && /^m[0-9a-f]{32}$/.test(String(p.id || ''))).map(p => ({ id: String(p.id), name: cleanName(p.name || '사진') }));
  if (kind === '습득') { d.storage = t('storage'); d.photos = photos; } else if (photos.length) d.photos = photos;
  // 분실물 신고자(물건을 잃어버린 고객) 이름 · 전화번호 (2026-11-27 · api 13 · 신고만 · 적었을 때만). person · phone 은 이제 화면에서 「사유원 담당자」 칸 (저장 이름은 그대로)
  if (kind === '분실 신고') { const rp = t('reporter', 30), rt = t('reporterPhone', 20); if (rp) d.reporter = rp; if (rt) d.reporterPhone = rt; }
  // 방문일 · 방문 시간 (2026-11-30 · api 15 · 신고만 · 모양이 맞을 때만)
  if (kind === '분실 신고') { if (/^\d{4}-\d{2}-\d{2}$/.test(s.visitDate || '')) d.visitDate = s.visitDate; if (/^\d{1,2}:\d{2}$/.test(s.visitTime || '')) d.visitTime = s.visitTime; }
  if (!d.item) throw fail('no_item');
  if (kind === '습득' && !d.photos.length) throw fail('no_photo');
  const by = clT(req.by || d.person, 20) || '(로그인 없이)', now = iso();
  const item = { id: 'o' + Date.now().toString(36) + rand(3), callType: '분실물', saved: now, takenBy: by, owner: '', summary: `${kind} ${d.item} · ${d.status}`.slice(0, 120),
    history: JSON.stringify({ kind: 'lost', d, log: [{ at: now, by, what: '추가 (로그인 없이)' }] }) };
  await put(env, item);
  return item.id;
}
async function lostImgPut(env, req) {
  if (!(await rateOk(env, 'lostimg_rate', 60))) throw fail('busy');
  return mentImgPut(env, { ...req, name: '분실물 ' + cleanName(req.name || '사진', 50) });
}
// ---------- 사고 접수 · 로그인 없이 (2026-12-01 · api 16 · 휴대폰 사고현황 접수 — 분실 신고 접수와 같은 방식) ----------
//  받는 칸만: 사고 일자 · 시각 · 구분 · 장소 · 사고 내용 · 대상자 이름 · 연락처 · 부상 부위 · 접수자 이름 · 사진 (나머지는 버림). 담당자 없이 「접수」 단계로 저장 → 첫 화면 공통 업무 「사고 접수」(js/portal.js)
//  목록 보기 · 고치기는 로그인한 사람만 (여기에는 읽는 동작이 없음)
const ACC_KINDS = ['부상', '시설 파손', '분실 · 도난', '민원', '기타'];
async function accAdd(env, req) {
  if (!(await rateOk(env, 'acc_rate', 30))) throw fail('busy');
  const s = req.d || {}, t = (k, n) => String(s[k] == null ? '' : s[k]).replace(/\r\n?/g, '\n').trim().slice(0, n || 200);
  const d = { date: /^\d{4}-\d{2}-\d{2}$/.test(s.date || '') ? s.date : kstYmd(), time: /^\d{1,2}:\d{2}$/.test(s.time || '') ? s.time : '', type: ACC_KINDS.includes(s.type) ? s.type : '기타',
    place: t('place', 100), what: t('what', 2000), person: t('person', 30), phone: t('phone', 20), injury: t('injury', 200), staff: t('staff', 30), status: '접수', owner: '', guest: 1 };
  const photos = (Array.isArray(s.photos) ? s.photos : []).slice(0, 5).filter(p => p && /^m[0-9a-f]{32}$/.test(String(p.id || ''))).map(p => ({ id: String(p.id), name: cleanName(p.name || '사진') }));
  if (photos.length) d.photos = photos;
  if (!d.place) throw fail('no_place');
  if (!d.person) throw fail('no_person');   // 사고 대상자 이름 · 연락처도 꼭 (2026-12-01 · api 18 · 010- 만 든 값은 빈 것)
  if (d.phone.replace(/\D/g, '').length < 9) throw fail('no_phone');
  const by = d.staff || '(로그인 없이)', now = iso();
  const item = { id: 'o' + Date.now().toString(36) + rand(3), callType: '사고', saved: now, takenBy: '', owner: '', summary: `${d.type} ${d.place} · 접수`.slice(0, 120),
    history: JSON.stringify({ kind: 'accident', d, log: [{ at: now, by, what: '추가 (로그인 없이)' }] }) };
  await put(env, item);
  return item.id;
}
async function accImgPut(env, req) {
  if (!(await rateOk(env, 'accimg_rate', 60))) throw fail('busy');
  return mentImgPut(env, { ...req, name: '사고 ' + cleanName(req.name || '사진', 50) });
}

// ---------- 고객 견적 요청 ----------
const QR_KEYS = ['id', 'at', 'org', 'name', 'phone', 'email', 'date', 'pax', 'memo', 'status', 'by', 'doneAt', 'deleted'];
const QR_COLS = QR_KEYS.map(k => '"' + k + '"').join(',');   // by 는 SQL 예약어라 따옴표로
const qrText = (v, n) => String(v == null ? '' : v).replace(/\r\n?/g, '\n').trim().slice(0, n);
async function quoteReqAdd(env, it) {
  if (it.hp) return '';   // 사람 눈에 안 보이는 칸이 채워져 있으면 자동 입력(스팸) — 저장하지 않고 성공처럼
  let rate = {}; try { rate = JSON.parse((await kvGet(env, 'qr_rate')) || '{}'); } catch (x) { rate = {}; }
  const now = Date.now(); if (!(rate.until > now)) rate = { n: 0, until: now + 600e3 };
  if (rate.n >= 30) throw fail('busy');   // 10분에 30건 넘게 오면 잠시 막음
  rate.n++; await kvSet(env, 'qr_rate', JSON.stringify(rate));
  const o = { org: qrText(it.org, 60), name: qrText(it.name, 30), phone: qrText(it.phone, 20), email: qrText(it.email, 100),
    date: String(it.date || ''), pax: String(it.pax || '').replace(/\D/g, '').slice(0, 5), memo: qrText(it.memo, 1000) };
  if (!o.org || !o.name) throw fail('need_name');
  if (o.phone.replace(/\D/g, '').length < 9) throw fail('bad_phone');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(o.email)) throw fail('bad_email');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(o.date)) throw fail('bad_date');
  if (!it.agree) throw fail('need_agree');
  o.id = 'q' + Date.now().toString(36) + Math.floor(Math.random() * 1000);
  o.at = kstStamp(); o.status = '접수'; o.by = ''; o.doneAt = ''; o.deleted = '';
  await q(env, 'INSERT INTO quotereq (' + QR_COLS + ') VALUES (' + QR_KEYS.map(() => '?').join(',') + ')', ...QR_KEYS.map(k => o[k])).run();
  try { await qlAuto(env, o, await qlGroupsOn(env, [o.date]), false); } catch (_) {}   // 방문일 · 이름 · 전화가 모두 같은 단체 예약이 하나면 바로 연결 (2026-12-19 · api 78)
  return o.id;
}
// 지난 1년 접수 (최근이 위)
const quoteReqList = env => rows(env, "SELECT " + QR_COLS + " FROM quotereq WHERE deleted='' AND substr(at,1,10)>=? ORDER BY rowid DESC", kstYmd(Date.now() - 365 * 864e5));
async function quoteReqMark(env, req) {
  const id = String(req.id || ''), st = String(req.status || ''), by = String((req.who && req.who.name) || req.by || '').slice(0, 20);
  if (!/^(접수|출력|완료|삭제)$/.test(st)) throw fail('bad_status');
  const now = kstStamp();
  const r = st === '삭제' ? await q(env, 'UPDATE quotereq SET deleted=? WHERE id=?', now + ' ' + by, id).run()
    : await q(env, 'UPDATE quotereq SET status=?, "by"=?, doneAt=? WHERE id=?', st, by, now, id).run();
  const o = await q(env, 'SELECT ' + QR_COLS + ' FROM quotereq WHERE id=?', id).first();
  if (!o) throw fail('not_found');
  return o;
}
// ---------- 고객 견적 요청 ↔ 단체 예약 연결 (2026-12-19 · api 80 · docs/화면/견적-요청-단체예약-연결.md) ----------
//  연결은 요청마다 따로 된 줄 하나(calls · callType 「견적연결」 · id = 'ql' + 요청 id — 같은 요청은 늘 같은 줄 · 다시 해도 같은 결과)
//   history = { kind:'qreqLink', qid, gid(단체 예약 id), at, by, auto, set:{org, name, phone, email}(문서에 쓸 값), prev:{…}(연결 때 예약 값 · 보이기만), off:{at, by}(끊음 · 줄은 남김), log:[] }
//  규칙 (운영팀 2026-12-19): ① 방문일 · 담당자 이름 · 전화번호가 모두 같으면 저절로 연결 (요청이 들어올 때 · 예전 요청은 직원이 목록을 열 때 한 번)
//   ② 방문일만 같고 이름이나 전화가 다르면 사람이 확인 창에서 골라 연결 ③ 견적서 · 거래명세서에 쓸 값(set)은 고객이 적은 값이 기본 · 확인 창에서 고칠 수 있음 · 단체 예약 내용은 절대 바꾸지 않음
//   이름은 빈칸을 빼고 · 전화는 숫자만 견줌 · 방문일이 다르거나 취소 · 삭제된 예약은 후보가 아님 · 한 번 끊은 요청은 다시 저절로 잇지 않음
const QL_TYPE = '견적연결';
const qlN = { name: s => String(s || '').replace(/\s/g, ''), phone: s => String(s || '').replace(/\D/g, ''), org: s => String(s || '').replace(/\s/g, '') };
const qlTel = v => { const d = String(v || '').replace(/\D/g, ''); return /^02/.test(d) ? d.replace(/^(02)(\d{3,4})(\d{4})$/, '$1-$2-$3') : d.length === 11 ? d.replace(/^(\d{3})(\d{4})(\d{4})$/, '$1-$2-$3') : d.length === 10 ? d.replace(/^(\d{3})(\d{3})(\d{4})$/, '$1-$2-$3') : String(v || '').trim(); };   // 화면 SY.fmtPhone 과 같은 모양
const qlSplit = v => String(v || '').split(/\s*\/\s*/).map(s => s.trim());
const qlHist = o => { try { const h = JSON.parse((o && o.history) || '{}'); return h && h.kind === 'qreqLink' ? h : null; } catch (_) { return null; } };
//  단체 예약 한 줄을 요청과 견줌 → 후보 정보 (화면에 보일 칸만)
function qlCand(g, r) {
  const ns = qlSplit(g.contact), ps = qlSplit(g.phone), n = Math.max(ns.length, ps.length);
  let i = -1; for (let k = 0; k < n; k++) if (qlN.name(ns[k]) && qlN.name(ns[k]) === qlN.name(r.name) && qlN.phone(ps[k]) && qlN.phone(ps[k]) === qlN.phone(r.phone)) { i = k; break; }
  const nameSame = ns.some(x => qlN.name(x) && qlN.name(x) === qlN.name(r.name)), phoneSame = ps.some(x => qlN.phone(x) && qlN.phone(x) === qlN.phone(r.phone));
  return { id: g.id, org: qrText(g.org, 60), name: qrText(ns[0], 30), phone: qrText(ps[0], 20), email: qrText(qlSplit(g.email)[0], 100), people: qrText(g.people, 6), tin: qrText(g.tin, 5),
    stage: GROUP_TYPES.includes(String(g.callType || '단체예약')) ? String(g.callType || '단체예약') : '', owner: qrText(g.owner, 20), date: g.date,
    exact: i >= 0, same: { name: nameSame, phone: phoneSame, org: !!qlN.org(g.org) && qlN.org(g.org) === qlN.org(r.org) } };
}
const qlIsGroup = g => g && !g.deleted && GROUP_TYPES.includes(String(g.callType || '단체예약'));
//  연결 (by = 직원 이름 · auto = 저절로 · vals = 확인 창에서 고친 문서에 쓸 값) — 단체 예약 줄은 절대 고치지 않음 (2026-12-19 운영팀 「예약 내용은 절대 바뀌어서는 안돼」)
//   set = 이 요청으로 견적서 · 거래명세서를 낼 때 쓸 수신(단체명) · 담당자 · 전화 · 메일 (기본 = 고객이 적은 값 · 고객이 비워 둔 칸만 예약 값) · prev = 연결할 때의 예약 값(보이기만)
async function qlLink(env, r, gid, by, auto, vals) {
  const now = iso(), stamp = kstStamp(Date.now());
  const o = await getItem(env, gid);
  if (!qlIsGroup(o) || o.date !== r.date) throw fail('bad_target');
  const c = qlCand(o, r), prev = { org: c.org, name: c.name, phone: c.phone, email: c.email };
  const dflt = { org: String(r.org || '').trim() || prev.org, name: String(r.name || '').trim() || prev.name, phone: r.phone ? qlTel(r.phone) : prev.phone, email: String(r.email || '').trim() || prev.email };
  const lim = { org: 60, name: 30, phone: 20, email: 100 }, set = {};
  Object.keys(lim).forEach(k => { const v = vals && vals[k] != null ? String(vals[k]).trim().slice(0, lim[k]) : null; set[k] = v != null ? v : dflt[k]; });
  const old = await getItem(env, 'ql' + r.id), oh = qlHist(old) || {};
  const lh = { kind: 'qreqLink', qid: r.id, gid, at: now, by: by || '', auto: !!auto, set, prev, req: qlReq(r), ...(Array.isArray(oh.no) ? { no: oh.no } : {}), log: (Array.isArray(oh.log) ? oh.log : []).concat({ at: now, by: by || '(자동)', what: (auto ? '저절로 ' : '') + '연결 ' + gid }).slice(-30) };
  const row = { id: 'ql' + r.id, callType: QL_TYPE, saved: (old && old.saved) || now, takenBy: by || '', owner: '', date: r.date, org: qrText(r.org, 60), summary: `견적 요청 연결 ${qrText(r.org, 40)} ${r.date}`.slice(0, 120), history: JSON.stringify(lh) };
  await env.DB.batch([putStmt(env, rowOf({ ...row, updated: iso(), deleted: '' }))]);
  return { link: qlOut(lh), stamp };
}const qlOut = h => ({ gid: h.gid || '', at: h.at || '', by: h.by || '', auto: !!h.auto, set: h.set || null, prev: h.prev || null, off: h.off || null, no: Array.isArray(h.no) ? h.no : [] });
const qlReq = r => ({ at: r.at, org: qrText(r.org, 60), name: qrText(r.name, 30), phone: qrText(r.phone, 20), email: qrText(r.email, 100), pax: qrText(r.pax, 6), memo: qrText(r.memo, 400) });   // 단체 화면이 보일 요청 내용 (요청 표를 따로 읽지 않게)
//  그 방문일들의 단체 예약 (취소 · 삭제 뺌)
async function qlGroupsOn(env, dates) {
  const ds = [...new Set(dates.filter(d => /^\d{4}-\d{2}-\d{2}$/.test(String(d || ''))))]; if (!ds.length) return [];
  return (await rows(env, "SELECT data FROM calls WHERE deleted='' AND visit_date IN (SELECT value FROM json_each(?))", JSON.stringify(ds))).map(x => JSON.parse(x.data)).filter(qlIsGroup);
}
//  요청 하나를 저절로 이을 수 있으면 이음 (모두 같은 예약이 딱 하나 · 연결 줄이 아직 없을 때만)
async function qlAuto(env, r, groups, hasRow) {
  if (!r || !r.date || hasRow) return null;
  const ex = groups.filter(g => g.date === r.date).map(g => qlCand(g, r)).filter(c => c.exact);
  return ex.length === 1 ? qlLink(env, r, ex[0].id, '', true) : null;
}
//  직원: 요청마다 연결 상태 · 같은 날 단체 예약 후보 { } → { items:[{qid, link, cands}] } (모두 같은 것이 하나면 여기서 저절로 이음 · 한 번에 8건까지)
async function qrMatch(env) {
  const reqs = await quoteReqList(env);
  const links = new Map((await rows(env, "SELECT data FROM calls WHERE call_type=? AND deleted=''", QL_TYPE)).map(x => JSON.parse(x.data)).map(o => [String(o.id).slice(2), qlHist(o)]).filter(x => x[1]));
  const groups = await qlGroupsOn(env, reqs.map(r => r.date));
  let auto = 0;
  for (const r of reqs) { if (auto >= 8 || links.has(r.id)) continue; try { const x = await qlAuto(env, r, groups, false); if (x) { auto++; links.set(r.id, { ...x.link, kind: 'qreqLink' }); } } catch (_) {} }
  return { auto, items: reqs.map(r => { const h = links.get(r.id), gOf = id => groups.find(g => g.id === id);
    const cands = groups.filter(g => g.date === r.date).map(g => qlCand(g, r));
    const link = h ? qlOut(h) : null; if (link && link.gid && !link.off) { const g = gOf(link.gid); link.org = g ? qrText(g.org, 60) : ''; link.date = g ? g.date : ''; link.gone = !g; }
    return { qid: r.id, link, cands }; }) };
}
//  직원: 연결 { qid, gid }
async function qrLink(env, req, by) {
  const r = await q(env, 'SELECT ' + QR_COLS + " FROM quotereq WHERE id=? AND deleted=''", String(req.qid || '')).first();
  if (!r || !ID_OK.test(String(req.gid || ''))) throw fail('not_found');
  const h = qlHist(await getItem(env, 'ql' + r.id)); if (h && h.gid && !h.off) throw fail('linked');   // 이미 이어져 있으면 먼저 끊고
  return qlLink(env, r, String(req.gid), by, false, req.set && typeof req.set === 'object' ? req.set : null);
}
//  직원: 「아니요」 { qid, gids } — 이 후보들은 이 요청의 예약이 아님 (연결 줄에 no 로 남김 · 연결은 하지 않음 · 그 뒤로 저절로 잇지 않음)
async function qrNo(env, req, by) {
  const r = await q(env, 'SELECT ' + QR_COLS + " FROM quotereq WHERE id=? AND deleted=''", String(req.qid || '')).first(); if (!r) throw fail('not_found');
  const id = 'ql' + r.id, o = await getItem(env, id), h = qlHist(o) || { kind: 'qreqLink', qid: r.id, gid: '', log: [] }, now = iso();
  if (h.gid && !h.off) throw fail('linked');
  const gids = (Array.isArray(req.gids) ? req.gids : []).map(String).filter(x => ID_OK.test(x)).slice(0, 30);
  h.no = [...new Set([...(Array.isArray(h.no) ? h.no : []), ...gids])].slice(-60); h.req = qlReq(r);
  h.log = (Array.isArray(h.log) ? h.log : []).concat({ at: now, by: by || '', what: '아니요 (이 예약 아님) ' + gids.join(', ') }).slice(-30);
  const row = { id, callType: QL_TYPE, saved: (o && o.saved) || now, takenBy: by || '', owner: '', date: r.date, org: qrText(r.org, 60), summary: `견적 요청 연결 ${qrText(r.org, 40)} ${r.date}`.slice(0, 120), history: JSON.stringify(h) };
  await env.DB.batch([putStmt(env, rowOf({ ...row, updated: iso(), deleted: '' }))]);
  return { link: qlOut(h) };
}
//  직원: 연결 끊기 { qid } — 연결 줄만 off 로 (줄은 남김 · 단체 예약은 건드리지 않음)
async function qrUnlink(env, req, by) {
  const id = 'ql' + String(req.qid || ''), o = await getItem(env, id), h = qlHist(o);
  if (!o || !h || h.off) throw fail('not_found');
  const now = iso();
  h.off = { at: now, by: by || '' }; h.log = (Array.isArray(h.log) ? h.log : []).concat({ at: now, by: by || '', what: '연결 끊음' }).slice(-30);
  await env.DB.batch([putStmt(env, rowOf({ ...o, history: JSON.stringify(h), updated: iso(), deleted: '' }))]);
  return { ok: true };
}
// ---------- 고객 단체예약 사전 신청 (2026-12-18 초안 · apply.html · 로그인 없이 · api 66) ----------
//  고객이 넣은 것을 calls 에 두 줄로 저장 (새 표 없음 · 한 번의 batch) — 돌려주는 것은 신청 id 하나뿐(다른 예약 · 고객 자료를 읽는 길 없음)
//   ① 신청서(callType 「단체신청」 · 고객이 넣은 그대로 · history.gid = ② 의 id) — 단체 화면 「고객 신청서」 단추 · 첫 화면 「고객 요청사안」이 읽음
//   ② 단체 예약(callType 「예약상담」 · 담당 없음) — 고객이 넣은 것을 단체 화면 칸 모양으로 (gaGroupRec · 2026-12-18 운영팀 「신청이 오면 바로 단체예약 예약 상담으로 · 고객님이 입력한 정보를 모두」)
//  품목은 품목 관리(kv catalog)에 있고 숨기지 않은 것만 받음 · 길이 · 개수 제한 · 10분에 20건 넘으면 잠시 막음 · 보이지 않는 칸(hp)이 채워지면 저장하지 않고 성공처럼
const GA_PAYS = ['미정', '결제링크', '현장 결제', '세금계산서', '수기카드', '기타'], GA_VEH = ['버스', '승용', '혼합', '미정'];   // 화면 목록(js/common/14-grp-opts.js SY_GOPT.PAYS · VTYPES)과 같은 이름 — 더하면 둘 다
const gaTime = v => { const s = String(v || '').trim(); return /^([01]\d|2[0-3]):[0-5]\d$/.test(s) ? s : ''; };
function gaCatalogNames(cat) {   // 품목 관리에서 숨기지 않은 품목 이름(빈칸 뺀 것) — 고객이 보낸 품목이 진짜 있는지 견줌
  const ns = s => String(s || '').replace(/\s/g, ''), out = new Set(), B = (cat && cat.base) || {}, ed = (cat && cat.edits) || {};
  (B.raw || []).forEach(line => { const src = String(line).split('|')[0].trim(), e = ed[src] || {}; if (src && !e.hidden) { out.add(ns(src)); if (e.name) out.add(ns(e.name)); } });
  ((cat && cat.added) || []).forEach(a => { if (!a.hidden) [a.src, a.name].forEach(n => n && out.add(ns(n))); });
  return out;
}
//  고객 신청서의 특별 할인 목록 (로그인 없이 · 2026-12-18 운영팀 「사전예약 · 단체예약 · 기타 할인 반영」) — 단체 화면 「특별 할인 설정」(calls 의 spdisc 줄)에서 쓰는 것만 · 이름 · 할인율 · 증빙만 돌려줌
//   기본 목록 = 단체 화면 js/group/10-price.js SPECIAL 과 같음 (설정 줄이 없거나 빠진 기본 할인)
const GA_SP_BASE = [
  { k: 'dKansong', name: '간송미술관 제휴', short: '간송', rate: .15, proof: '간송미술관 방문 티켓 (방문일 기준 6개월 이내 것)' },
  { k: 'dMerit', name: '국가유공자', short: '국가유공자', rate: .30, proof: '국가유공자 증서' },
  { k: 'dGunwi', name: '군위 주민', short: '군위 주민', rate: .50, proof: '주민등록증 또는 등본 (거주지 확인)' },
  { k: 'dClergy', name: '대구대교구 신부·수녀·신학생', short: '대구대교구', rate: 1, proof: '소속 증명서 또는 신분증' },
  { k: 'dStaff', name: '직원', short: '직원', rate: .30, proof: '사원증 (직원 확인)' },
  { k: 'dGuide', name: '가이드(무료)', short: '가이드(무료)', rate: 1, proof: '' }];
async function gaSpList(env) {
  let j = {}; try { const r = await getItem(env, 'spdisc'); j = JSON.parse((r && r.history) || '{}') || {}; } catch (_) {}
  const list = Array.isArray(j.list) && j.list.length ? j.list.concat(GA_SP_BASE.filter(b => !j.list.some(x => x && x.k === b.k))) : GA_SP_BASE;
  return list.filter(s => s && /^d[A-Za-z0-9]{1,20}$/.test(String(s.k || '')) && !s.off && (s.short || s.name))
    .map(s => ({ k: String(s.k), name: qrText(s.name || s.short, 40), short: qrText(s.short || s.name, 20), rate: Math.min(1, Math.max(0, +s.rate || 0)), proof: qrText(s.proof, 80) }))
    .filter(s => s.rate > 0); }
//  제휴 기업 할인 (2026-12-18 운영팀 「직원 할인은 제휴 기업마다 다름 · 기업 프로모션 할인 참고 · 프로모션 코드를 입력 · 업체 이름만」) — 기업 프로모션 할인(promodb)에서 진행 중인 것만
//   돌려주는 것: id · 업체명(첫 줄) · 관람 할인 · 식사 할인 · 증빙 · 허용 인원 · code(할인 코드가 등록돼 있으면 1 — 코드 값은 보내지 않음 · 맞는지는 서버가 봄 grpApplyPromoCheck · gaParse)
//   2026-12-26 (api 104 · 운영팀 「기업에 따라 할인코드가 있으면 띄워주고 없으면 안 띄워주고」): 코드가 없는 업체도 목록에 (신청서는 코드 칸 없이 · 받을 때도 코드를 보지 않음)
//   간송미술관 · 대구대교구 줄은 신청서에 따로 단추가 있어 뺌
const gaPeriodTo = s => { let y = null, last = ''; String(s || '').replace(/(?:(\d{2,4})\s*[.\-\/년]\s*)?(\d{1,2})\s*[.\-\/월]\s*(\d{1,2})/g, (m, yy, mm, dd) => { if (yy) y = yy.length === 2 ? 2000 + (+yy) : +yy; if (y) last = `${y}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`; return m; }); return last; };   // js/opslib.js opsPeriod 의 끝 날
async function gaPromoRows(env) {
  const o = await getItem(env, 'promodb'); if (!o || o.deleted) return [];
  let h = {}; try { h = JSON.parse(o.history || '{}') || {}; } catch (_) { h = {}; }
  const rows = (Array.isArray(h.rows) ? h.rows : []).filter(r => r && typeof r === 'object' && r.id), ids = new Set(rows.map(r => String(r.id))), today = kstYmd(Date.now());
  return rows.filter(r => { const to = gaPeriodTo(r.period), nm = String(r.name || ''); return !r.ended && !(r.renewed && ids.has(String(r.renewed.to))) && !(to && to < today) && !/간송|대구대교구/.test(nm); }); }
//  제휴 기업 할인 코드 견주기 (앞뒤 · 가운데 빈칸 무시 · 대소문자 무시 · 코드 칸에 여러 줄 · 쉼표면 그 가운데 하나) — 신청서 확인(gaPromoCheck) · 받기(gaParse) 같은 규칙
const gaCd = s => String(s || '').replace(/\s/g, '').toUpperCase();
const gaPromoCodes = r => String((r && r.code) || '').split(/[\n,]/).map(gaCd).filter(Boolean);
const gaPromoMatch = (r, code) => { const c = gaCd(code); return !!c && gaPromoCodes(r).includes(c); };
//  틀린 할인 코드 횟수 제한 (2026-12-26 · api 104): 같은 곳(IP)에서 10분 안에 10번 틀리면 그 10분이 끝날 때까지 코드를 확인하지 않음(맞는 코드도) — 코드를 하나씩 넣어 보며 맞추는 것을 막음
//   kv 'fail:pm:IP' (이름이 fail: 로 시작 → 백업 · 테스트 DB 복사 · 내보내기에서 빠짐 · 틀린 로그인 막기와 같은 곳)
const PM_WIN = 600e3, PM_MAX = 10;
async function pmState(env, ip) { try { const s = JSON.parse((await kvGet(env, 'fail:pm:' + (ip || '-'))) || 'null'); return s && Date.now() - (+s.t0 || 0) < PM_WIN ? s : null; } catch (_) { return null; } }
async function pmBlocked(env, ip) { const s = await pmState(env, ip); return !!(s && s.n >= PM_MAX); }
async function pmNoteFail(env, ip) { const s = (await pmState(env, ip)) || { t0: Date.now(), n: 0 }; s.n++; await kvSet(env, 'fail:pm:' + (ip || '-'), JSON.stringify(s)); }
//  고객 신청서: 제휴 기업 할인 코드가 맞는지만 (로그인 없이 · {id, code} → {match} · 코드 값은 돌려주지 않음 · 2026-12-26 api 104)
//   match true = 맞음 · 코드가 없는 업체(nocode) · false = 틀림(gone = 진행 중인 업체 목록에 없음)
async function gaPromoCheck(env, req, ip) {
  if (await pmBlocked(env, ip)) throw fail('busy_promo');
  if (!(await rateOk(env, 'pmchk_rate', 300))) throw fail('busy');
  const r = (await gaPromoRows(env)).find(x => String(x.id) === String(req.id || ''));
  if (!r) return { match: false, gone: true };
  if (!gaPromoCodes(r).length) return { match: true, nocode: true };
  if (gaPromoMatch(r, String(req.code || '').slice(0, 40))) return { match: true };
  await pmNoteFail(env, ip); return { match: false }; }
const gaPct = v => { const s = String(v || ''); if (/무료/.test(s)) return 1; const m = s.match(/(\d{1,3})\s*%/); return m ? Math.min(1, +m[1] / 100) : 0; };
//  같은 신청 번호(sid · 화면이 한 번 보낼 때마다 붙임)가 1시간 안에 또 오면 새 예약을 만들지 않음 (2026-12-22 api 90 · 「두 번 눌러 두 번 들어감 · 보내는 중에 연결이 끊김」)
//   서버는 받았는데 답이 고객에게 못 간 뒤 다시 누른 것 → 처음 만든 그 예약에 「수정」 으로(gdocApply · 바뀐 것이 없으면 아무것도 남지 않음) · 열쇠 kv 'ga_sids' 한 줄에 최근 것만
const GA_SID_MS = 3600e3;
async function gaSidGet(env, sid) { if (!/^[a-z0-9]{8,24}$/.test(String(sid || ''))) return null; let m = {}; try { m = JSON.parse((await kvGet(env, 'ga_sids')) || '{}') || {}; } catch (_) { m = {}; } const x = m[sid]; return x && Date.now() - (+x.at || 0) < GA_SID_MS ? x : null; }
async function gaSidPut(env, sid, v) { if (!/^[a-z0-9]{8,24}$/.test(String(sid || ''))) return; let m = {}; try { m = JSON.parse((await kvGet(env, 'ga_sids')) || '{}') || {}; } catch (_) { m = {}; }
  const now = Date.now(); Object.keys(m).forEach(k => { if (!(now - (+m[k].at || 0) < GA_SID_MS)) delete m[k]; }); m[sid] = { ...v, at: now }; await kvSet(env, 'ga_sids', JSON.stringify(m)); }
async function grpApplyAdd(env, it, ip) {
  if (it.hp) return '';
  { const was = await gaSidGet(env, it.sid); if (was && was.t) { try { await gdocApply(env, { t: was.t, item: it, __ip: ip }); } catch (e) { if (!/bad_link/.test(String(e && e.message))) throw e; } return { id: was.id, t: was.t }; } }
  if (!(await rateOk(env, 'ga_rate', 20))) throw fail('busy');
  const { d, items, vehicle, pay } = await gaParse(env, it, undefined, ip), now = iso();
  const { g, item } = gaNewRows(d, items, vehicle, pay, now), doc = gdNew(g.id, now, { apply: { at: now, n: 1, id: item.id } });
  const t2 = iso();
  await env.DB.batch([putStmt(env, rowOf({ ...item, updated: t2, deleted: '' })), putStmt(env, rowOf({ ...g, updated: t2, deleted: '' })), putStmt(env, rowOf({ ...doc, updated: t2, deleted: '' }))]);
  const r = { id: item.id, t: doc.id.slice(2) };   // t = 그 예약 문서 줄의 열쇠 — 보낸 뒤 「신청한 내용 수정하기」 로 고쳐 보낼 때 씀 (gdocApply · api 78)
  try { await gaSidPut(env, it.sid, r); } catch (_) {}
  return r;
}
//  일반 신청서로 생기는 새 예약 줄 + 신청서 줄 (grpApplyAdd · 아직 예약에 묶이지 않은 열쇠 링크로 처음 낼 때 gdocApply 가 같이 씀 · 2026-12-21)
//   문서 허브 (2026-12-19 · api 74): 일반 신청서로 처음 신청해도 단체예약 신청서 「제출됨」 → 단계 가예약 (운영팀 「1번이 제출되면 가예약」)
function gaNewRows(d, items, vehicle, pay, now) {
  const g = gaGroupRec(d, items, vehicle, pay, now);
  g.callType = '가예약';
  { const gh = JSON.parse(g.history); gh.h[0].what += ' · 단체예약 신청서 제출 → 가예약'; g.history = JSON.stringify(gh); }
  return { g, item: gaApplyRow(d, items, vehicle, pay, now, g.id) };
}
//  휴관일 (2026-12-22 운영팀 「휴장일 막아 줘」 · api 94) — 첫 화면 캘린더(calls 의 calendardb · 수정 기록 칸 rows)에서 구분 「휴관」 · 하루 종일(tm 없음)인 일정의 날짜만
//   기간 일정은 d ~ d2 의 모든 날 · 지운 일정은 rows 에서 빠지므로 저절로 빠짐 · 오늘 ~ 2년 뒤만 · 날짜 글자만 돌려줌(제목 · 작성자 등 내부 내용은 내보내지 않음)
//   고객 단체예약 신청서(gaParse) · 사전답사 신청서(gdocVisitIn)가 새 휴관 날짜를 거절 · 고객 화면은 closedDays 로 받아 달력에서 막음 · 화면 쪽 같은 규칙 js/common/19-closed-days.js SY_CLOSED
async function closedDays(env) {
  const o = await getItem(env, 'calendardb'); if (!o || o.deleted) return [];
  let h = {}; try { h = JSON.parse(o.history || '{}') || {}; } catch (_) { h = {}; }
  const from = kstYmd(Date.now()), to = kstYmd(Date.now() + 2 * 366 * 864e5), out = new Set(), ok = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || ''));
  (Array.isArray(h.rows) ? h.rows : []).forEach(r => {
    if (!r || typeof r !== 'object' || String(r.cat || '') !== '휴관' || String(r.tm || '').trim() || !ok(r.d)) return;
    const end = ok(r.d2) && r.d2 > r.d ? r.d2 : r.d, x = new Date(r.d + 'T00:00:00Z');
    for (let i = 0; i < 800; i++) { const v = x.toISOString().slice(0, 10); if (v > end || v > to) break; if (v >= from) out.add(v); x.setUTCDate(x.getUTCDate() + 1); } });
  return [...out].sort();
}
//  고객이 보낸 신청서 검사 · 다듬기 (일반 신청서 grpApplyAdd · 예약 전용 신청서 gdocApply 가 같이 씀 · 2026-12-19 나눔 — 받는 규칙은 그대로) → {d, items, vehicle, pay}
async function gaParse(env, it, okDates, ip) {   // ip = 틀린 할인 코드 횟수 제한(pmBlocked · 2026-12-26) · okDates = 휴관일이어도 받는 날짜(이미 낸 신청서 · 예약에 이미 있는 방문일 — 날짜를 바꾸지 않고 다시 낸 것 · 2026-12-22 api 94)
  const t = qrText, dg = (v, n) => String(v || '').replace(/\D/g, '').slice(0, n);
  //  숫자 칸은 숫자만 (2026-12-22 · api 90): 마이너스 · 소수 · 너무 긴 수는 받지 않음(예전엔 숫자만 남겨 「-5」 → 5 · 「1.5」 → 15 · 「12345」 → 1234 로 조용히 바뀜)
  //   예전 신청서 화면도 늘 숫자 글자만 보냈으므로 예전 화면 · 예전 신청서를 다시 낼 때는 걸리지 않음 · 인원 대조(관람 인원 ↔ 품목)는 화면이 막고 여기서는 기록만(d.chk)
  const isNum = (v, n) => v == null || v === '' || new RegExp('^\\d{1,' + n + '}$').test(String(v).trim());
  { const bad = !isNum(it.people, 4) || !isNum(it.stu, 4) || !isNum(it.vn, 3) || !isNum(it.vbus, 3) || !isNum(it.vcar, 3)
      || (Array.isArray(it.items) && it.items.some(x => x && (!isNum(x.qty, 4) || !isNum(x.stu, 4))))
      || (it.sp && typeof it.sp === 'object' && Object.values(it.sp).some(v => !isNum(v, 4))) || (it.spStu && typeof it.spStu === 'object' && Object.values(it.spStu).some(v => !isNum(v, 4)))
      || (it.promo && typeof it.promo === 'object' && (!isNum(it.promo.n, 4) || !isNum(it.promo.s, 4)));
    if (bad) throw fail('bad_num'); }
  const d = { org: t(it.org, 60), name: t(it.name, 30), phone: t(it.phone, 20), email: t(it.email, 100),
    dateTbd: !!it.dateTbd, tinTbd: !!it.tinTbd, peopleTbd: !!it.peopleTbd,   // 미정 체크 (단체 화면 「미정」 · 그 칸은 비워도 됨)
    //  미정을 체크해도 고객이 먼저 적은 값은 받음 (2026-12-19 운영팀 「입장시각 14시를 넣고 미정을 눌렀는데 안 넘어왔어」 · api 77) — 단체 예약 칸에 값 + 「미정 체크」 (단체 화면 미정 = 노란 칸 · 값은 그대로)
    date: String(it.date || ''), people: dg(it.people, 5), stu: dg(it.stu, 5), pchg: it.pchg ? '있음' : '', tin: gaTime(it.tin),
    vGuess: it.vtype === '미정' ? t(it.vGuess, 40) : '', pGuess: it.pay === '미정' ? t(it.pGuess, 40) : '',   // 차량 · 결제 미정일 때 고객이 골라 둔 것 (예약 메모 · 신청서 보기)
    vtype: GA_VEH.includes(it.vtype) ? it.vtype : '', vn: dg(it.vn, 3), vbus: it.vtype === '혼합' ? dg(it.vbus, 3) : '', vcar: it.vtype === '혼합' ? dg(it.vcar, 3) : '',   // 혼합 = 버스 · 승용 대수 따로 (2026-12-18 · 예전 화면은 vn 하나)
    pay: GA_PAYS.includes(it.pay) ? it.pay : '', payEtc: it.pay === '기타' ? t(it.payEtc, 40) : '', memo: t(it.memo, 1000),
    //  직원이 더한 드롭다운 선택지를 고르면 그 이름 (예약 신청서 관리 › 결제 방법 · 차량 선택지 · 단체 예약 칸에는 k 값 · 예약 메모에 이 이름 · 2026-12-24 api 103)
    vOpt: GA_VEH.includes(it.vtype) ? t(it.vOpt, 40) : '', pOpt: GA_PAYS.includes(it.pay) && it.pay !== '기타' ? t(it.pOpt, 40) : '',
    //  결제 방법마다 단체 화면에 있는 칸 (2026-12-18 운영팀 「칸은 만들어 두되 필수로 넣지는 말 것」) — 결제링크 = 현장 재결제 · 세금계산서 = 발행일 · 미정 = 답변일 · 모두 비워도 됨
    onsite: it.pay === '결제링크' && !!it.onsite, taxDate: it.pay === '세금계산서' && /^\d{4}-\d{2}-\d{2}$/.test(String(it.taxDate || '')) ? String(it.taxDate) : '',
    tbdDate: it.pay === '미정' && /^\d{4}-\d{2}-\d{2}$/.test(String(it.tbdDate || '')) ? String(it.tbdDate) : '' };
  //  받을 항목 (예약 신청서 관리 › 받을 항목 · 2026-12-23 api 95): 숨긴 칸은 받지 않음(비움) · 필수인 칸만 비우면 막음 · 설정이 없으면 예전 규칙 그대로
  //   미정 체크는 설정에서 미정 버튼을 껐어도 받음 — 직원 · 고객 브라우저에 남은 예전 신청서 화면이 낸 것도 받게 (철칙 12)
  const cat = await readCatalog(env), FL = fldOf('apply', ((cat && cat.apply) || {}).fld), need = FL.need;
  if (!FL.shown('email')) d.email = '';
  if (!FL.shown('tin')) { d.tin = ''; d.tinTbd = false; }
  if (!FL.shown('veh')) { d.vtype = ''; d.vn = ''; d.vbus = ''; d.vcar = ''; d.vGuess = ''; d.vOpt = ''; }
  if (!FL.shown('pay')) { d.pay = ''; d.payEtc = ''; d.pGuess = ''; d.onsite = false; d.taxDate = ''; d.tbdDate = ''; d.pOpt = ''; }
  if (!FL.shown('memo')) d.memo = '';
  d.off = ['email', 'tin', 'veh', 'pay', 'memo'].filter(k => !FL.shown(k));   // 신청서에서 숨긴 칸 (단체 예약 메모 「미정 체크」 에 넣지 않음)
  if (!d.org || !d.name) throw fail('need_name');
  if (d.phone.replace(/\D/g, '').length < 9) throw fail('bad_phone');
  if (!d.email && need('email')) throw fail('need_email');   // 이메일 필수 (2026-12-18 운영팀 · 받을 항목에서 필수를 풀 수 있음)
  if (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) throw fail('bad_email');
  if (!d.dateTbd && !d.date && !need('date')) { /* 필수가 아닌 방문일을 비움 */ }
  else if (!d.dateTbd && (!/^\d{4}-\d{2}-\d{2}$/.test(d.date) || d.date < kstYmd(Date.now()))) throw fail('bad_date');
  if (d.dateTbd && (!/^\d{4}-\d{2}-\d{2}$/.test(d.date) || d.date < kstYmd(Date.now()))) d.date = '';   // 미정인데 적어 둔 날짜가 틀리면 버림 (막지 않음)
  { const far = kstYmd(Date.now() + 3 * 366 * 864e5); if (d.date > far) { if (d.dateTbd) d.date = ''; else throw fail('bad_date'); } }   // 3년 넘게 남은 날짜 = 잘못 넣은 것 (화면은 2년 · 2026-12-22 api 90)
  if (d.date && !(okDates || []).includes(d.date) && (await closedDays(env)).includes(d.date)) { if (d.dateTbd) d.date = ''; else throw fail('closed_day'); }   // 휴관일 (api 94)
  if (!(+d.people > 0)) { d.people = ''; d.stu = ''; }
  if (!d.peopleTbd && !(+d.people > 0) && need('people')) throw fail('need_people');
  if (+d.stu > +d.people) d.stu = d.people;
  if (!d.tinTbd && !d.tin && need('tin')) throw fail('need_tin');
  if (d.tin && (d.tin < '09:00' || d.tin > '15:00')) { if (d.tinTbd) d.tin = ''; else throw fail('bad_tin'); }   // 입장은 09:00 ~ 15:00 (화면 시각 고르기와 같음 · 2026-12-22 api 90)
  if (d.vtype === '혼합' && (d.vbus || d.vcar)) d.vn = String((+d.vbus || 0) + (+d.vcar || 0));
  if (d.vtype ? (d.vtype !== '미정' && !(+d.vn > 0)) : need('veh')) throw fail('need_vehicle');   // 차종을 고르면 대수도 (받을 항목에서 필수를 풀면 비워도 됨)
  if (!d.pay && need('pay')) throw fail('need_pay');
  if (!d.memo && need('memo')) throw fail('need_memo');
  if (!it.agree) throw fail('need_agree');
  const names = gaCatalogNames(cat), ns = s => String(s || '').replace(/\s/g, '');
  const raw = Array.isArray(it.items) ? it.items : [];
  if (raw.length > 60) throw fail('too_many_items');
  //  가격 · 금액은 고객 화면이 품목 관리 가격으로 셈한 예상 값(직원 참고용 · 할인 없음) — 숫자만 · 9자리까지
  const items = raw.map(x => ({ src: t(x && x.src, 100), name: t(x && x.name, 60), menu: t(x && x.menu, 40), qty: dg(x && x.qty, 4), stu: dg(x && x.stu, 4), time: gaTime(x && x.time),
      kind: ['vw', 'pk', 'mb', 'pe', 'pt', 'gd'].includes(x && x.kind) ? x.kind : '', pk: /^(px:[^\s=;,/]{1,40}|[a-z0-9]{1,20})$/.test(String((x && x.pk) || '')) ? String(x.pk) : '',
      ttbd: !!(x && x.ttbd) && !gaTime(x && x.time),   // 시작시간 「미정」 (고객 신청서 시각 고르기의 미정 · 2026-12-18 api 71)
      price: dg(x && x.price, 9), sprice: dg(x && x.sprice, 9), amt: dg(x && x.amt, 10), dc: t(x && x.dc, 120), sp: String((x && x.sp) || '').slice(0, 200), pxf: dg(x && x.pxf, 9), pxt: dg(x && x.pxt, 9), pxr: t(x && x.pxr, 60) }))   // pxf · pxt = 단체 할인보다 더 깎는 몫(비과세 · 과세 · 관람료만 받는 할인 · 제휴 기업 할인) → 「항목 특별 할인」 기타 할인 · pxr = 그 사유   // amt = 할인 뒤 예상 금액 · dc = 할인 이름(사전예약 5% 등 · 2026-12-18)
    .filter(x => x.src && (+x.qty > 0 || d.peopleTbd)).map(x => (+x.stu > +x.qty ? { ...x, stu: x.qty } : x));
  if (items.some(x => !names.has(ns(x.src)))) throw fail('bad_item');
  //  원하는 품목 「필수」 는 화면만 막음 (예전 그대로 — 품목 없이 낸 예전 신청도 받음 · api 95)
  //  특별 할인 인원 (그 목록에 있는 것만 · 관람 인원까지) → 단체 예약 칸 rec[열쇠] (단체 화면이 할인 대상 줄에 위에서부터 나눠 셈 · 예전 기록과 같은 길)
  //  신청서 관리 「특별 할인」 체크대로 — 숨긴 것은 받지 않음 · 직원 · 가이드는 체크(hide 0)했을 때만 (2026-12-18 api 72)
  const spHide = ((cat && cat.apply) || {}).hide || {}, spOff = k => { const h = spHide['sp:' + k]; return h === 1 || h === true || (['dStaff', 'dGuide'].includes(k) && h !== 0); };
  const spl = (await gaSpList(env)).filter(s => !spOff(s.k)), spIn = (it.sp && typeof it.sp === 'object') ? it.sp : {};
  d.sp = Object.fromEntries(spl.map(s => [s.k, Math.min(+dg(spIn[s.k], 4) || 0, +d.people || 9999)]).filter(x => x[1] > 0));
  const stIn = (it.spStu && typeof it.spStu === 'object') ? it.spStu : {};   // 그 가운데 학생 (2026-12-18 api 73 · 신청서 보기에 「성인 · 학생」 · 금액은 화면이 셈한 줄마다 값 그대로)
  d.spStu = Object.fromEntries(Object.entries(d.sp).map(([k, n]) => [k, Math.min(+dg(stIn[k], 4) || 0, n, +d.stu || 0)]).filter(x => x[1] > 0));
  d.spShort = Object.fromEntries(spl.map(s => [s.k, s.short]));
  //  제휴 기업 할인: 진행 중인 업체 + 그 업체 할인 코드와 같을 때만 (대소문자 · 빈칸 무시 · 코드 칸에 여러 줄이면 그 가운데 하나) — 아니면 신청을 받지 않음(화면이 고치게)
  //   2026-12-26 (api 104): 코드가 없는 업체는 코드를 보지 않음(nocode) · 코드가 있는 업체인데 코드 없이 온 것(예전 화면 · 화면을 거치지 않은 신청)은 받되 「코드 미확인」(unchk · d.chk → 예약 메모 「확인 필요」)
  //    틀린 코드는 지금처럼 받지 않음(bad_promo · 틀린 횟수에 셈) · 그곳(IP)이 막혀 있으면 코드를 견주지 않고 busy_promo · 저장 칸은 그대로(d.promo 안의 표시만 더함)
  d.promo = null;
  if (it.promo && typeof it.promo === 'object' && it.promo.id) {
    const r = (await gaPromoRows(env)).find(x => String(x.id) === String(it.promo.id)), code = t(it.promo.code, 40), has = !!r && gaPromoCodes(r).length > 0;
    if (!r) throw fail('bad_promo');
    let unchk = false;
    if (has && !gaCd(code)) unchk = true;
    else if (has) { if (await pmBlocked(env, ip)) throw fail('busy_promo'); if (!gaPromoMatch(r, code)) { await pmNoteFail(env, ip); throw fail('bad_promo'); } }
    d.promo = { id: String(r.id), name: qrText(String(r.name || '').split('\n')[0], 60), code: has ? code : '', n: Math.min(+dg(it.promo.n, 4) || 0, +d.people || 9999), ...(has ? {} : { nocode: 1 }), ...(unchk ? { unchk: 1 } : {}) }; d.promo.s = Math.min(+dg(it.promo.s, 4) || 0, d.promo.n, +d.stu || 0); }
  //  줄마다 넣은 특별 할인 인원 (화면이 나눈 그대로 · 목록에 있는 열쇠만 · 그 줄 인원까지)
  //   2026-12-21 (api 85): 그 가운데 학생 「s.열쇠:인원」(그 줄 학생까지) · 제휴 기업 「pm.업체id.관람%.식사%」(코드가 맞은 그 업체만 · 신청 인원까지) — 단체 화면 특별 할인 창(03-special-discount.js ispMap)이 그대로 읽음
  { const pmOk = k => !!d.promo && new RegExp('^pm\\.' + d.promo.id.replace(/[^\w-]/g, '') + '\\.\\d{1,3}\\.\\d{1,3}$').test(k) && /^[\w-]+$/.test(d.promo.id), capOf = k => d.sp[k] || (pmOk(k) ? d.promo.n : 0);
    items.forEach(x => { const m = {}, ms = {}; x.sp.split(',').forEach(p => { const [k, n] = p.split(':'); if (!(+n > 0)) return;
        if (/^s\./.test(k || '')) { const b = k.slice(2); if (capOf(b)) ms[b] = Math.min(+n, +x.stu || 0, capOf(b)); return; }
        if (capOf(k)) m[k] = Math.min(+n, +x.qty || 0, capOf(k)); });
      x.sp = [...Object.entries(m).filter(([, n]) => n > 0).map(([k, n]) => k + ':' + n), ...Object.entries(ms).filter(([k, n]) => n > 0 && m[k]).map(([k, n]) => 's.' + k + ':' + Math.min(n, m[k]))].join(','); }); }
  items.forEach(x => { const q = +x.qty || 0, s = Math.min(+x.stu || 0, q), cap = (+x.price || 0) * (q - s) + (+x.sprice || +x.price || 0) * s;   // 더 깎는 몫은 그 줄 할인 전 금액까지
    if (+x.pxf + +x.pxt > cap) { x.pxf = ''; x.pxt = ''; } if (!d.promo) x.pxr = x.pxr.replace(/제휴[^·,]*/g, '').trim(); });
  //  인원이 맞지 않는 것은 막지 않고 기록만 (2026-12-22 api 90 · 화면이 막음 — 예전 화면 · 화면을 거치지 않은 신청은 여기 남아 직원이 봄): 신청서 d.chk · 단체 예약 메모 「확인 필요」
  { const P = +d.people || 0, inV = x => ['vw', 'pk', 'mb'].includes(x.kind) || (x.kind === 'pe' && x.pk === 'haeorum'), vs = items.filter(inV).reduce((a, x) => a + (+x.qty || 0), 0), chk = [];
    if (!d.peopleTbd && P) {
      if (vs && vs !== P) chk.push(`관람 인원 ${P}명 · 관람이 든 품목 인원 합 ${vs}명`);
      items.filter(x => x.kind === 'pe' && !inV(x) && +x.qty > P).forEach(x => chk.push(`${x.name} ${+x.qty}명 > 관람 인원 ${P}명`));
      const spSum = Object.values(d.sp || {}).reduce((a, n) => a + (+n || 0), 0) + ((d.promo && d.promo.n) || 0); if (spSum > P) chk.push(`할인 인원 합 ${spSum}명 > 관람 인원 ${P}명`); }
    if (d.promo && d.promo.unchk) chk.push(`제휴 기업 할인 코드 미확인 (${d.promo.name})`);
    d.chk = chk.join(' · ').slice(0, 300); }
  const vmix = [+d.vbus && `버스 ${+d.vbus}대`, +d.vcar && `승용 ${+d.vcar}대`].filter(Boolean).join(' + ');   // 단체 화면 vehJoin 과 같은 글 「혼합 (버스 1대 + 승용 2대)」
  const vehicle = !d.vtype ? '' : d.vtype === '미정' ? '미정' : d.vtype === '혼합' && vmix ? `혼합 (${vmix})` : `${d.vtype} ${d.vn}대`, pay = d.pay === '기타' && d.payEtc ? '기타(' + d.payEtc + ')' : d.pay;
  return { d, items, vehicle, pay };
}
//  신청서 한 줄(callType 「단체신청」 · 고객이 넣은 그대로 · history.gid = 그 단체 예약) — via = 'doc' 이면 예약 전용 신청서 링크로 받은 것 (2026-12-19)
const gaApplyRow = (d, items, vehicle, pay, now, gid, via) => ({ id: 'ga' + Date.now().toString(36) + rand(3), callType: '단체신청', saved: now, takenBy: '', owner: '', date: d.date, org: d.org, people: d.people, pay, vehicle,
  contact: d.name, phone: d.phone, email: d.email, tin: d.tin, memo: d.memo, summary: `${d.org} ${d.date || '방문일 미정'} ${d.people ? d.people + '명' : '인원 미정'} · 고객 신청`.slice(0, 120),
  history: JSON.stringify({ kind: 'groupApply', d, items, gid, status: '접수', ...(via ? { via } : {}), log: [{ at: now, by: '(고객)', what: via === 'doc' ? '예약 전용 신청서로 제출' : '신청' }] }) });
//  고객 신청 → 단체 예약 한 줄 (단체 화면 js/group/02-state-form.js packExtra · unpackExtra 와 같은 모양 — 칸 이름 · 비고(memo) 「이름 값 / 이름 값」)
//   시트 칸이 있는 것(sadam1 · mabangL · yoga · gaga · chabang · dangdu · donghaeng)은 그 칸 · 나머지 프로그램은 비고 「추가 프로그램」 · 관람 · 다른 관람+식사는 비고 「관람 품목」(src xN)
//   학생 = 「항목 학생」(sadam1=5; v:src=3) · 희망 시각 = 몽몽마방 「마방 시간」 · 동행 도슨트 「프로그램 시간대」 · 그 밖은 「항목 비고」(키=희망 14:00) · 고객이 쓴 기타 문의 = 예약 메모 첫 줄
//   단체 화면 프로그램 키 · 이름은 js/common/14-grp-opts.js SY_GOPT.PROGS 와 같음(GA_PROG) — 더하면 둘 다
const GA_PROG = { yoga: '요가', gaga: '음료쿠폰(가가빈빈)', sound: '사운드워킹', scent: '사유의 향', haeorum: '새벽 해오름 산책', chabang: '차방 대관', dangdu: '당두봉갈 대관', donghaeng: '동행 도슨트', seminar: '세미나 도슨트' };
const GA_SHEET = new Set(['yoga', 'gaga', 'chabang', 'dangdu', 'donghaeng']);
function gaGroupRec(d, items, vehicle, pay, now) {
  const clean = v => String(v || '').replace(/[/;=¦,]/g, ' ').replace(/\s+/g, ' ').trim();
  const g = { id: Date.now().toString(36) + rand(3), callType: '예약상담', saved: now, takenBy: '', owner: '', callStart: '', date: d.date, org: d.org, people: d.people, tin: d.tin,
    vehicle: d.vtype === '혼합' && !/\(/.test(vehicle) ? '혼합' : vehicle, pay: d.pay === '기타' ? '기타' : pay, contact: d.name, phone: d.phone, email: d.email };
  const views = [], istu = [], inotes = [], xprog = [], tms = [], goods = [], parts = [], rent = [], isp = [];   // isp = 항목 특별 할인 「줄=dKansong:2|0:0|」 (단체 화면 ispStr)
  const plus = (k, n) => { g[k] = String((+g[k] || 0) + (+n || 0) || (n === 0 && d.peopleTbd ? '0' : '')); };   // 인원 미정으로 수량을 비운 품목도 줄은 남김 (0 · 관람 품목 「x0」 과 같게 · 2026-12-18 api 71)
  const tnotes = {}, tnote = (k, v) => { (tnotes[k] = tnotes[k] || []).push(v); };   // 줄마다 미정 표시 → 항목 비고 (단체 화면 inotes 「키=시작시간 미정」 · 몽몽마방은 mb)
  items.forEach(x => {
    const n = +x.qty || 0, st = +x.stu || 0, nm = String(x.name || ''), want = x.time ? '희망 ' + x.time : '';
    const tb = k => { if (!n && d.peopleTbd) tnote(k, '수량 미정'); if (x.ttbd) tnote(k, '시작시간 미정'); };   // 고객이 고른 미정을 그 줄 비고에 (2026-12-18 api 71)
    if (x.kind === 'mb') { plus('mabangL', n); if (x.menu) g.mabangMenu = x.menu; if (x.time) g.mabangTime = x.time; tb('mb'); return; }
    if (x.kind === 'pt' && x.pk === 'rent') { rent.push([n ? n + '시간' : '수량 미정', x.time ? '시작 ' + x.time : x.ttbd ? '시작시간 미정' : ''].filter(Boolean).join(' · ')); return; }   // 장소 대관 = 장소는 직원이 정함 → 예약 메모 「대관 신청 들어옴」 (2026-12-18)
    if (x.kind === 'pe' || x.kind === 'pt') {
      const k = GA_PROG[x.pk] ? x.pk : /^px:/.test(x.pk || '') ? x.pk : '';
      if (!k) { xprog.push(clean(nm) + ' ' + (n || (d.peopleTbd ? '0' : ''))); return; }
      if (GA_SHEET.has(k)) plus(k, n); else xprog.push(clean(GA_PROG[k] || k.slice(3) || nm) + ' ' + (n || (d.peopleTbd ? '0' : '')));
      if (st && GA_PROG[k]) istu.push(k + '=' + Math.min(st, n));   // 학생 가격이 따로 있는 프로그램(개별)의 학생 — 단체 화면 「항목 학생」 줄 열쇠 = 프로그램 키 (2026-12-23 api 95 · 예전엔 버려짐)
      tb(k);
      if (want) { if (k === 'donghaeng') { const [hh, mm] = x.time.split(':').map(Number), e = Math.min(24 * 60, hh * 60 + mm + Math.round((n || 1) * 60)); tms.push('동행 도슨트:' + x.time + '~' + String(Math.floor(e / 60)).padStart(2, '0') + ':' + String(e % 60).padStart(2, '0')); } else inotes.push(k + '=' + want); }
      return; }
    if (x.kind === 'gd') { if (/^음료쿠폰\(가가빈빈\)$/.test(x.src)) plus('gaga', n); else goods.push(clean(x.src) + ' x' + n); return; }
    const sd = (x.src.match(/\(관람, 사담 (런치1부|런치2부|디너)\)$/) || [])[1], sk = sd && { 런치1부: 'sadam1', 런치2부: 'sadam2', 디너: 'sadamD' }[sd];
    const ispOf = k => (x.sp || +x.pxf || +x.pxt) ? isp.push(k + '=' + (x.sp || '') + '|' + (+x.pxf || 0) + ':' + (+x.pxt || 0) + '|' + ((+x.pxf || +x.pxt) ? clean(x.pxr || '할인') : '')) : 0;   // 단체 화면 ispStr 「줄=열쇠:인원|비과세:과세|사유」
    if (sk) { plus(sk, n); if (st) istu.push(sk + '=' + st); ispOf(sk); tb(sk); return; }
    const vk = 'v:' + x.src.replace(/^(평일|주말\/공휴일)/, '').replace(/\//g, '·');
    views.push(x.src + ' x' + n); if (st) istu.push(vk + '=' + st); ispOf(vk); tb('v:' + x.src);   // 항목 비고는 줄 열쇠 그대로(itemNote · 요일 앞말 있음) · 단체 화면 dkey 와 같은 열쇠 (요일 앞말 뺌 · / → ·)
  });
  Object.entries(tnotes).forEach(([k, v]) => { const i = inotes.findIndex(s => s.startsWith(k + '=')); const t = v.join(' · '); if (i >= 0) inotes[i] += ' · ' + t; else inotes.push(k + '=' + t); });
  const off = new Set(Array.isArray(d.off) ? d.off : []);   // 신청서에서 숨긴 칸은 「미정 체크」 에 넣지 않음 (api 95)
  const tbd = [(d.dateTbd || !d.date) && '방문일', (d.peopleTbd || d.pchg || !d.people) && '관람 인원', !off.has('tin') && (d.tinTbd || !d.tin) && '입장시각', d.vtype === '미정' && '차량 대수', d.pay === '미정' && '결제 방법'].filter(Boolean);   // 미정 체크는 값이 있어도 (api 77)
  if (d.taxDate) parts.push('세금계산서 발행일 ' + d.taxDate);
  if (tbd.length) parts.push('미정 체크 ' + tbd.join(', '));
  if (tbd.length && d.tbdDate) parts.push('미정 항목 답변일 ' + d.tbdDate);
  if (d.onsite) parts.push('현장 재결제 재결제 있음');
  if (g.mabangTime) parts.push('마방 시간 ' + g.mabangTime);
  if (goods.length) parts.push('굿즈 ' + goods.join(' · '));
  if (inotes.length) parts.push('항목 비고 ' + inotes.join('; '));
  if (views.length) parts.push('관람 품목 ' + views.join(' · '));
  if (istu.length) parts.push('항목 학생 ' + istu.join('; '));
  if (+d.people > 0) parts.push('관람 학생 ' + Math.min(+d.stu || 0, +d.people));   // 관람 인원 가운데 학생 (단체 화면 pstu · 2026-12-23 api 96 · 예전엔 신청서에만 있고 예약에 안 들어가 「연동이 잘 안 됨」)
  if (isp.length) parts.push('항목 특별 할인 ' + isp.join('; '));
  //  예약 전체 특별 할인 = 줄마다 넣은 것 가운데 큰 수 (단체 화면 ispSumUp · packExtra 「특별 할인 간송 2」)
  { const mx = {}; isp.forEach(s => s.split('=')[1].split('|')[0].split(',').forEach(p => { const [k, n] = p.split(':'); if (!/^d[A-Za-z0-9]+$/.test(k || '')) return; mx[k] = Math.max(mx[k] || 0, +n || 0); }));   // 학생(s.) · 제휴 기업(pm.)은 예약 전체 칸이 없음 (api 85)
    const sp = Object.entries(mx).filter(([, n]) => n > 0).map(([k, n]) => ((d.spShort || {})[k] || k) + ' ' + n); if (sp.length) parts.push('특별 할인 ' + sp.join(', '));
    //  기타 할인 = 줄마다 넣은 비과세 · 과세의 합 (단체 화면 ispSumUp)
    let tf = 0, tx = 0; isp.forEach(s => { const [a, b] = (s.split('|')[1] || '').split(':'); tf += +a || 0; tx += +b || 0; });
    if (tf || tx) { parts.push('기타할인 사유 ' + clean([...new Set(items.filter(x => +x.pxf || +x.pxt).map(x => x.pxr).filter(Boolean))].join(' ') || '할인')); if (tx) parts.push('기타할인 과세 ' + tx); if (tf) parts.push('기타할인 비과세 ' + tf); } }
  if (xprog.length) parts.push('추가 프로그램 ' + xprog.map(s => s.trim()).join(', '));
  if (tms.length) parts.push('프로그램 시간대 ' + tms.join(', '));
  g.memo = parts.join(' / ');
  delete g.mabangTime;
  const etc = [d.pay === '기타' && d.payEtc ? '결제 방법: ' + d.payEtc : '', d.pOpt ? '결제 방법(고객이 고른 것): ' + d.pOpt : '', d.vOpt ? '차량(고객이 고른 것): ' + d.vOpt : ''].filter(Boolean).join('\n');
  const guess = [d.vGuess && '차량 ' + d.vGuess, d.pGuess && '결제 ' + d.pGuess].filter(Boolean).join(' · ');   // 미정 체크한 차량 · 결제에 고객이 골라 둔 것 (api 77)
  const memoTxt = ['[고객 기타 문의] ' + (d.memo || '없음'), etc, guess ? '미정이지만 고객이 적은 것: ' + guess : '', d.promo ? `제휴 기업 할인 신청: ${d.promo.name} · 코드 ${d.promo.code} · ${d.promo.n}명 (코드 확인됨 · 현장 증빙 확인)` : '', d.sp && d.sp.dClergy ? '대구대교구 할인 신청 — 고객께 대표전화로 연락 달라고 안내함 (명단 등록)' : '', d.chk ? '확인 필요 (신청서 인원이 맞지 않음): ' + d.chk : '', rent.length ? '대관 신청 들어옴' + (rent.filter(Boolean).length ? ' (' + rent.filter(Boolean).join(', ') + ')' : '') : '', d.vtype === '혼합' && !/\(/.test(vehicle) && d.vn ? '차량: 혼합 ' + d.vn + '대' : ''].filter(Boolean).join('\n');
  g.note = '[' + kstDate(Date.parse(now)).toISOString().slice(0, 16).replace('T', ' ') + ' 고객 신청] ' + memoTxt;
  g.summary = `${d.org} ${d.date || '방문일 미정'} ${d.people ? d.people + '명' : ''} · 고객 단체예약 신청`.replace(/\s+/g, ' ').slice(0, 120);
  g.history = JSON.stringify({ h: [{ t: now, by: '(고객 신청)', what: '고객 단체예약 신청으로 만듦', first: 1 }], tasks: [], erp: [], memos: [], notes: [{ id: 'q' + Date.now().toString(36) + rand(2), t: now, by: '고객 신청', text: memoTxt }] });
  return g;
}

// ---------- 문서 허브: 단체예약 신청서 · 안내서 · 서약서 (2026-12-19 · api 74 · docs/화면/단체예약-문서-허브.md) ----------
//  예약마다 문서 줄 하나(calls · callType 「단체문서」 · id = 'gd' + 열쇠 24자 · 열쇠 = 고객 링크의 t=) — 단체 예약 줄과 따로 두어 직원 저장이 문서 상태를 덮지 않게
//   history = { kind:'groupDocs', gid(단체 예약 id), apply:{at, n, id(마지막 신청서 줄)}, guide:{at}, pledge:{at, name, file, n}, log:[] }
//  고객은 로그인 없이 열쇠로만 열고 씀 (gdocGet · gdocApply · gdocRead · gdocSign) — 열쇠가 맞지 않으면 아무것도 돌려주지 않음 · 돌려주는 것은 그 문서에 필요한 칸뿐(메모 · 과업 · 직원 자료 없음)
//  단계는 올라가기만(예약상담 → 가예약 → 예약확정) · 예약취소는 바꾸지 않음 · 단체 예약 줄의 수정 기록(h)에 「고객」으로 남김 → 단체 화면이 과업(전화 상담 진행 · 전산예약하기)을 만듦(js/group/09-tasks.js)
const GD_TYPE = '단체문서', GD_TOK = /^([a-f0-9]{24}|[a-z0-9]{8})$/, GD_SIG_MAX = 600 * 1024;   // 열쇠: 2026-12-19 저녁부터 8자(영문 소문자 · 숫자 — 짧은 링크) · 그 전 24자도 그대로
const rand36 = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => '0123456789abcdefghijklmnopqrstuvwxyz'[b % 36]).join('');
const gdNew = (gid, now, st) => ({ id: 'gd' + rand36(8), callType: GD_TYPE, saved: now, takenBy: '', owner: '', date: '', org: '', summary: '단체예약 문서',
  history: JSON.stringify({ kind: 'groupDocs', gid, ...(st || {}), log: [] }) });
const gdHist = o => { try { const h = JSON.parse(o.history || '{}'); return h && h.kind === 'groupDocs' ? h : null; } catch (_) { return null; } };
//  단계 순위 (단체 화면 STAGES · OLD_STAGE · stageAuto 와 같은 셈) — 예약취소는 -1 (건드리지 않음)
function gdRank(o) {
  const c = String(o.callType || '');
  if (c === '예약취소') return -1;
  if (c === '예약상담' || c === '상담') return 0;
  if (c === '가예약') return 1;
  if (['예약확정', '예약접수', '공식예약'].includes(c)) return 2;
  if (/^adm/.test(String(o.id || ''))) return 2;
  return o.pay && !/^미정/.test(String(o.pay)) ? 2 : /(^|\s\/\s)전산 등록 \S/.test(String(o.memo || '')) ? 1 : 0;
}
const GD_STAGE = ['예약상담', '가예약', '예약확정'];
//  한 줄을 읽어 고치고 그사이 다른 저장이 없을 때만 씀 (noteAdd 와 같은 길 · 세 번까지) — fn(o) 이 false 를 돌려주면 쓰지 않음
async function gdEdit(env, id, fn) {
  for (let n = 0; n < 3; n++) {
    const cur = await q(env, 'SELECT updated, deleted, data FROM calls WHERE id=?', id).first();
    if (!cur || cur.deleted) return null;
    const o = JSON.parse(cur.data), r = await fn(o);
    if (r === false) return { o, same: true };
    const t = iso(); o.updated = t;
    const it = rowOf({ ...o, updated: t, deleted: '' });
    const x = await q(env, "UPDATE calls SET call_type=?2, visit_date=?3, updated=?4, data=?5 WHERE id=?1 AND updated=?6 AND deleted=''", id, it.callType, it.date, t, JSON.stringify(it), cur.updated).run();
    if (x.meta && x.meta.changes) return { o: it };
  }
  throw fail('busy');
}
//  단체 예약 줄: 수정 기록 한 줄 + 단계 올리기(to 순위까지) · fill(o) = 그 밖에 고칠 것(신청서 빈 칸 채우기)
async function gdGroup(env, gid, what, to, fill) {
  let staged = '';
  const r = await gdEdit(env, gid, o => {
    const hs = typeof o.history === 'string'; let h = null;
    try { h = hs ? JSON.parse(o.history || 'null') : o.history; } catch (_) { h = null; }
    if (!h) h = { h: [], tasks: [], erp: [], memos: [] };
    const extra = fill ? fill(o, h) : '';
    const rk = gdRank(o); staged = '';
    //  대관 예약은 단계를 바꾸지 않음 (api 105)
    if (to != null && !gdRent(o) && rk >= 0 && rk < to) { staged = GD_STAGE[rk] + ' → ' + GD_STAGE[to]; o.callType = GD_STAGE[to]; }
    const line = { t: iso(), by: '고객', what: [what, extra, staged && '단계 ' + staged].filter(Boolean).join(' · ') };
    if (Array.isArray(h)) h.push(line); else { if (!Array.isArray(h.h)) h.h = []; h.h.push(line); }
    o.history = hs ? JSON.stringify(h) : h;
  });
  return r ? { staged } : null;
}
//  문서 줄 찾기 (열쇠) · 그 예약
//   blank = 아직 예약에 묶이지 않은 열쇠(단체 첫 화면 「단체예약 신청서 링크」 · gdocBlank · h.gid 빈 값)도 받음 → { o, h, g: null } — 신청서 열기 · 내기만 (안내서 · 서약서 · 사전답사는 bad_link 그대로)
async function gdByTok(env, t, blank) {
  if (!GD_TOK.test(String(t || ''))) throw fail('bad_link');
  const o = await getItem(env, 'gd' + t), h = o && !o.deleted && o.callType === GD_TYPE ? gdHist(o) : null;
  if (blank && h && h.blank && !h.gid) return { o, h, g: null };
  if (!h || !ID_OK.test(String(h.gid || ''))) throw fail('bad_link');
  const g = await getItem(env, h.gid);
  if (!g || g.deleted || !GROUP_TYPES.concat('예약취소', RENT_TYPE).includes(String(g.callType || '단체예약'))) throw fail('bad_link');   // 대관 예약도 (api 105)
  return { o, h, g };
}
//  고객 문서에 보일 예약 정보 (그 문서에 필요한 칸만) — 단체 화면 칸 · 비고(memo 「이름 값 / 이름 값」) 모양을 읽음 (js/group/02-state-form.js unpackExtra)
function gdInfo(g) {
  const parts = {}; String(g.memo || '').split(/\s+\/\s+/).forEach(p => { const m = p.match(/^(마방 시간|추가 프로그램|프로그램 시간대|프로그램 출발지|프로그램 장소|항목 시간 더하기) (.*)$/); if (m) parts[m[1]] = m[2].trim(); });
  const kv = s => { const out = {}; String(s || '').split(/\s*,\s*/).forEach(x => { const i = x.indexOf(':'); if (i > 0) out[x.slice(0, i).trim()] = x.slice(i + 1).trim(); }); return out; };
  const tm = kv(parts['프로그램 시간대']), crs = kv(parts['프로그램 출발지']), plc = kv(parts['프로그램 장소']), num = v => +String(v || '').replace(/[^\d.]/g, '') || 0;
  const slots = {}; String(parts['항목 시간 더하기'] || '').split(/\s*;\s*/).forEach(x => { const m = x.match(/^(\w+)=(.+)$/); if (m) slots[m[1]] = m[2].split(',').map(s => s.trim()).filter(Boolean); });
  const meals = [['sadam1', '사담 런치 1부'], ['sadam2', '사담 런치 2부'], ['sadamD', '사담 디너']].filter(([k]) => num(g[k]) > 0).map(([k, name]) => ({ k, name, n: num(g[k]) }));   // k = 예약 칸 (화면이 신청서 관리 이름을 찾음 · api 101)
  const mabang = num(g.mabangL) > 0 ? { time: parts['마방 시간'] || '', n: num(g.mabangL), menu: qrText(g.mabangMenu, 40) } : null;
  const progs = [], seen = new Set(), add = (name, n, unit, k) => { if (seen.has(name)) return; seen.add(name);
    progs.push({ k: k || '', name, n, unit, time: [tm[name], ...((k && slots[k]) || [])].filter(Boolean).join(', '), crs: crs[name] || '', plc: plc[name] || '' }); };
  [['donghaeng', '동행 도슨트', '시간'], ['chabang', '차방 대관', '시간'], ['dangdu', '당두봉갈 대관', '시간'], ['yoga', '요가', '명']].forEach(([k, name, unit]) => { if (num(g[k]) > 0) add(name, num(g[k]), unit, k); });
  String(parts['추가 프로그램'] || '').split(/\s*,\s*/).forEach(x => { const m = x.trim().match(/^(.+?)\s+(\d+(?:\.\d+)?)$/); if (m && +m[2] > 0) add(m[1].trim(), +m[2], /도슨트|대관/.test(m[1]) ? '시간' : /사운드|향|해오름|요가/.test(m[1]) ? '명' : '', ''); });
  Object.keys(tm).forEach(name => { if (!seen.has(name) && /^세미나 도슨트/.test(name)) add(name, 0, '', ''); });
  return { org: qrText(g.org, 60), date: /^\d{4}-\d{2}-\d{2}$/.test(String(g.date || '')) ? g.date : '', tin: gaTime(g.tin), people: num(g.people) || '', owner: qrText(g.owner, 20),
    meals, mabang, progs: progs.slice(0, 20), coupon: num(g.gaga) || 0 };
}
const gdState = h => ({ apply: h.apply && h.apply.at ? { at: h.apply.at, n: +h.apply.n || 1 } : null, guide: h.guide && h.guide.at ? { at: h.guide.at } : null,
  pledge: h.pledge && h.pledge.at ? { at: h.pledge.at, name: qrText(h.pledge.name, 30), ...(/^\d{4}-\d{2}-\d{2}$/.test(String(h.pledge.date || '')) ? { date: h.pledge.date } : {}) } : null, visit: h.visit && h.visit.at ? { at: h.visit.at, last: h.visit.last || h.visit.at, n: +h.visit.n || 1 } : null });
async function gdSig(env, h) {   // 서명 그림 (data: 주소) — 파일 kind 'gsig' 는 /file 주소로 열리지 않음(열쇠로만)
  const id = h.pledge && h.pledge.file; if (!id || !/^gs[a-f0-9]{24}$/.test(id)) return '';
  const f = await q(env, 'SELECT mime FROM files WHERE id=? AND kind=?', id, 'gsig').first(); if (!f) return '';
  const cs = await rows(env, 'SELECT data FROM file_chunks WHERE id=? ORDER BY n', id);
  return 'data:' + f.mime + ';base64,' + cs.map(c => c.data).join('');
}
//  고객: 문서 열기 { t, d:'apply'|'guide'|'pledge' } → 예약 정보 · 문서 상태 (신청서면 연락처 · 메일도 — 그 예약 고객 자신의 것 · 칸 미리 채움)
//  그 예약의 영업 담당자 (지금 멤버 · 멤버관리 연락처가 있을 때만) — 고객 화면에 「문의: 대표전화 또는 영업 담당자」 (2026-12-19 운영팀 「영업담당자 전화번호도 다 연동 · 멤버 관리의 연락처로」)
async function gdOwner(env, g) {
  const name = String(g.owner || '').split(/\s*,\s*/)[0].trim(); if (!name) return null;
  await ensureMemberPhone(env);
  const R = await rows(env, "SELECT phone FROM members WHERE deleted='' AND name=? AND emp<>'' ORDER BY rowid DESC LIMIT 1", name);
  const phone = R.length ? memPhone(R[0].phone) : ''; return phone ? { name: qrText(name, 30), phone } : null;
}
//  ---------- 문서 설정 (2026-12-23 운영팀 「문서 허브 폴더에 각 문서마다 설정하는 버튼」 · api 95 · docs/화면/문서-설정.md) ----------
//   kv 'gdoccfg' 한 줄 = { visit:{fld, txt, at}, guide:{doc, at}, pledge:{doc, at} } — 없으면 화면의 처음 값(js/gdoc-text.js · js/common/20-form-fields.js) 그대로
//    visit.fld = 사전답사 신청서 받을 항목(fldClean) · guide · pledge 의 doc = 고객에게 보일 글(gdDocClean · js/gdoc-text.js GDOC_TEXT 와 같은 모양) · at = 저장 일시(두 사람이 같은 창을 열고 저장하면 나중 사람에게 알림)
//   단체예약 신청서 받을 항목은 여기가 아니라 품목 자료(catalog)의 apply.fld (예약 신청서 관리가 원래 쓰던 곳 · gaApplyCfg)
//   고객은 gdocGet 으로 그 문서 것만 받음 · 직원(로그인)은 gdocCfg 로 모두 읽고 gdocCfgSet 으로 하나씩 저장
const gdCfgRead = async env => { try { const v = JSON.parse((await kvGet(env, 'gdoccfg')) || '{}'); return v && typeof v === 'object' ? v : {}; } catch (_) { return {}; } };
//  문서 글 다듬기 — 모양: {title, en, lead, oath?, to?, sections:[{no, title, blocks:[…]}]} · 블록은 js/gdoc.js block() 이 그리는 것만(글은 화면이 늘 글자로 보임 · 그림 · 링크 주소만 따로 확인)
function gdDocClean(x) {
  if (!x || typeof x !== 'object' || !Array.isArray(x.sections)) return null;
  const T = (v, n) => String(v == null ? '' : v).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f]/g, ' ').trim().slice(0, n);
  //  그림 = 저장소의 img/gdoc/ 파일 또는 편집기에서 올린 파일(우리 서버 /file/<id> · upload · 2026-12-24 api 100 「그림 · QR 을 눌러서 올리기」)
  const img = v => { const x = String(v || ''); return /^img\/gdoc\/[\w.-]{1,80}$/.test(x) || /^(https:\/\/[\w.-]{3,120}|http:\/\/localhost(:\d{2,5})?)(\/cf)?\/file\/f[A-Za-z0-9]{8,40}$/.test(x) ? x : ''; }, url = v => /^https:\/\/[^\s"'<>]{3,300}$/.test(String(v || '')) ? String(v) : '';
  const lst = a => Array.isArray(a) ? a.slice(0, 80).map(v => Array.isArray(v) ? v.slice(0, 40).map(y => T(y, 800)).filter(Boolean) : T(v, 800)).filter(v => Array.isArray(v) ? v.length : v) : [];
  const blk = b => { if (!b || typeof b !== 'object') return null;
    for (const k of ['p', 'b', 'h', 'box', 'note']) if (typeof b[k] === 'string') { const v = T(b[k], 3000); return v ? { [k]: v } : null; }
    if (Array.isArray(b.ul)) { const v = lst(b.ul); return v.length ? { ul: v } : null; }
    if (Array.isArray(b.ol)) { const v = lst(b.ol); return v.length ? { ol: v } : null; }
    if (Array.isArray(b.table)) { const v = b.table.slice(0, 30).filter(Array.isArray).map(r => r.slice(0, 8).map(c => T(c, 300))); return v.length ? { table: v } : null; }
    if (b.info) return { info: 1 };
    if (b.pb) return { pb: 1 };   // 쪽 나눔 (인쇄 · PDF 에서 다음 쪽으로 · 편집기 · api 98)
    if (b.visit) return { visit: 1, label: T(b.label, 80) };
    if (b.img) { const v = img(b.img); if (!v) return null; const o = { img: v, alt: T(b.alt, 120) }, w = Math.round(+b.w); if (w >= 20 && w < 100) o.w = w; return o; }   // w = 그림 너비 % (20 ~ 99 · 없으면 원래 크기 · api 99)
    if (b.link) { const v = url(b.link); if (!v) return null; const o = { link: v, label: T(b.label, 120) }; if (img(b.qr)) o.qr = img(b.qr);
      if (b.test && typeof b.test === 'object' && url(b.test.link)) o.test = { link: url(b.test.link), ...(img(b.test.qr) ? { qr: img(b.test.qr) } : {}) }; return o; }
    return null; };
  const out = { title: T(x.title, 120), en: T(x.en, 120), lead: T(x.lead, 2000),
    sections: x.sections.slice(0, 40).map(sx => sx && typeof sx === 'object' ? { no: T(sx.no, 6), title: T(sx.title, 120), blocks: (Array.isArray(sx.blocks) ? sx.blocks : []).slice(0, 120).map(blk).filter(Boolean) } : null).filter(Boolean) };
  if ('oath' in x) out.oath = T(x.oath, 2000);
  if ('to' in x) out.to = T(x.to, 120);
  return JSON.stringify(out).length > 200000 ? null : out;
}
//  방문 정보 표에 보일 이름 (안내서 관리 › 방문 정보 표 설정 · 2026-12-24 api 101 · 운영팀 「명칭들이 어떻게 나갈지 새로운 설정을 신청서처럼」)
//   row = 칸 이름 {org · date · people · gate · meal · prog · owner} · off = 숨긴 칸 · gate = 입장문 칸 글 · it = 품목 이름 {품목 열쇠: 이름} · pl = 장소 이름 {장소: 고객에게 보일 이름}
function infoNamesClean(x) {
  if (!x || typeof x !== 'object') return {};
  const T = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n), ROWS = ['org', 'date', 'people', 'gate', 'meal', 'prog', 'owner'];
  const map = (o, nk, nv, max) => { const out = {}; if (o && typeof o === 'object') Object.keys(o).slice(0, max).forEach(k => { const kk = T(k, nk), v = T(o[k], nv); if (kk && v) out[kk] = v; }); return out; };
  const row = {}, off = {}; ROWS.forEach(k => { const v = T(x.row && x.row[k], 30); if (v) row[k] = v; if (x.off && x.off[k]) off[k] = 1; });
  return { row, off, gate: T(x.gate, 200), it: map(x.it, 80, 60, 200), pl: map(x.pl, 40, 60, 60) };
}
//  사전답사 신청서의 글 (js/common/20-form-fields.js SY_FORMF.VTXT 의 열쇠 · 화면은 늘 글자로 보임)
function vtxtClean(x) { const o = {}; ['notice', 'pop'].forEach(k => { if (typeof x[k] === 'string') o[k] = x[k].replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f]/g, ' ').trim().slice(0, 1500); }); return o; }
async function gdocCfgSet(env, req) {
  const d = String(req.d || ''); if (!['visit', 'guide', 'pledge', 'info', 'rvisit', 'rguide', 'rpledge', 'rapply'].includes(d)) throw fail('bad_doc');   // r… = 대관 문서 (대관고객 응대 「관리」 · 단체 것과 따로 · api 105)
  const C = await gdCfgRead(env), cur = C[d] || {};
  if (typeof req.base === 'string' && req.base !== String(cur.at || '')) return { conflict: 'changed', cfg: C };   // 연 뒤 그사이 다른 사람이 저장함
  const at = iso();
  if (req.reset) delete C[d];   // 처음 글 · 처음 값으로 (저장소 코드의 것)
  else if (d === 'visit' || d === 'rvisit') { C[d] = { fld: fldClean('visit', req.fld), at };   // txt = 위 노란 안내 · 인원 2명 이상 창 글 (2026-12-24 api 102 · 처음 값과 다른 것만 · 예전 화면이 txt 없이 저장하면 앞의 것 그대로)
    const tx = req.txt && typeof req.txt === 'object' ? vtxtClean(req.txt) : cur.txt; if (tx && Object.keys(tx).length) C[d].txt = tx; }
  else if (d === 'rapply') { C.rapply = { fld: fldClean('rapply', req.fld), at };   // 대관 신청서 받을 항목 (api 107) · opt = 결제 방법 · 차량 드롭다운 선택지 글자(이름 · 보이기 · 순서 · 딸린 칸 이름 · 안내 글 · api 110 · 예전 화면이 opt 없이 저장하면 앞의 것 그대로)
    const o = req.opt && typeof req.opt === 'object' ? optClean(req.opt) : cur.opt; if (o && Object.keys(o).length) C.rapply.opt = o; }
  else if (d === 'info') C.info = { names: infoNamesClean(req.names), at };
  else { const doc = gdDocClean(req.doc); if (!doc) throw fail('bad_doc'); C[d] = { doc, at }; }
  if (req.reset) C[d] = { at };   // 되돌린 것도 저장 일시는 남김 (충돌 알림)
  await kvSet(env, 'gdoccfg', JSON.stringify(C));
  return { cfg: C };
}
async function gdocGet(env, req) {
  const d = String(req.d || ''), { h, g } = await gdByTok(env, req.t, d === 'apply');
  if (!g && h.rent) return { rent: 1, blank: true, info: {}, state: gdState({}), progs: RENT_PROGS, cur: [], pay: RENT_PAYS, veh: RENT_VTS };   // 대관 빈 신청서 (api 106)
  if (!g) return { info: {}, state: gdState({}), blank: true };   // 아직 예약에 묶이지 않은 열쇠 = 빈 신청서 (예약 정보 · 앞서 낸 것 없음 · 2026-12-21) · 신청서 받을 항목은 품목 자료(catalog apply.fld)에서 화면이 읽음
  if (gdRent(g)) return gdRentGet(env, d, h, g);   // 대관 예약 (api 105)
  const out = { info: gdInfo(g), state: gdState(h) };
  if (d === 'apply') out.pre = { org: qrText(g.org, 60), name: qrText(g.contact, 30), phone: qrText(g.phone, 20), email: qrText(g.email, 100), date: out.info.date, tin: out.info.tin, people: out.info.people };
  if (d === 'apply') { const L = await gaLast(env, h); if (L) out.last = L; }   // 앞서 낸 신청서 그대로 (고객이 고쳐 다시 보낼 때 신청서를 채움 · api 78)
  if (d === 'pledge' && out.state.pledge) out.sig = await gdSig(env, h);
  //  문서 설정 (안내서 · 서약서 글 · 사전답사 받을 항목 · 2026-12-23 api 95) — 없으면 화면의 처음 글 그대로 · 서명한 서약서는 서명할 때의 글(h.pledge.doc)
  { const C = await gdCfgRead(env);
    if (d === 'guide' && C.guide && C.guide.doc) out.doc = C.guide.doc;
    if (d === 'guide' && C.info && C.info.names) out.names = C.info.names;   // 방문 정보 표에 보일 이름 (api 101)
    if (d === 'pledge') { const p = h.pledge && h.pledge.at ? h.pledge : null; if (p && p.doc) out.doc = p.doc; else if (!p && C.pledge && C.pledge.doc) out.doc = C.pledge.doc; if (p) out.signedDoc = !!p.doc; }
    if (d === 'visit' && C.visit && C.visit.fld) out.fld = C.visit.fld;
    if (d === 'visit' && C.visit && C.visit.txt) out.vtxt = C.visit.txt; }   // 위 노란 안내 · 인원 2명 이상 창 글 (api 102)
  if (d === 'visit') { out.pre = { name: qrText(g.contact, 30), phone: qrText(g.phone, 20) }; if (h.visit && h.visit.d) out.last = h.visit.d; }
  { const own = await gdOwner(env, g); if (own) out.own = own; }   // 영업 담당자 이름 · 연락처(멤버관리 연락처 · 여러 개면 모두) — 안내서 · 사전답사 신청서의 「문의」 (2026-12-19 · api 81)   // 사전답사 신청서: 그 예약 고객 자신의 이름 · 연락처 · 앞서 낸 사전답사 신청 그대로 (api 79)
  return out;
}
//  고객: 예약 전용 링크로 신청서 제출 { t, item } → 새 예약을 만들지 않고 그 예약에 (빈 칸만 채움 · 품목은 예약에 품목이 하나도 없을 때만 · 나머지는 예약 메모 · 신청서 보기에)
const GD_ITEM_KEYS = ['sadam1', 'sadam2', 'sadamD', 'mabangL', 'mabangMenu', 'chabang', 'donghaeng', 'dangdu', 'yoga', 'gaga'];
const GD_ITEM_PARTS = ['관람 품목', '항목 비고', '항목 학생', '항목 특별 할인', '특별 할인', '기타할인 사유', '기타할인 과세', '기타할인 비과세', '추가 프로그램', '프로그램 시간대', '마방 시간', '굿즈'];
const GD_FILL = [['date', '방문일'], ['org', '단체명'], ['people', '관람 인원'], ['tin', '입장시각'], ['vehicle', '차량'], ['contact', '고객 이름'], ['phone', '연락처'], ['email', '메일']];
async function gdocApply(env, req) {
  const it = req.item || {}; if (it.hp) return { id: '' };
  if (!(await rateOk(env, 'gd_rate', 60))) throw fail('busy');
  const { o, h, g: g0 } = await gdByTok(env, req.t, true);
  if (!g0 && h.rent) return gdRentFirst(env, req, o, it);   // 대관 빈 링크로 처음 냄 → 새 대관 예약 (api 106)
  if (gdRent(g0)) return gdRentApply(env, o, h, it);   // 대관 신청서 (api 105 · 예약 내용 칸은 api 106)
  const okDates = [g0 && g0.date]; if (h.apply && h.apply.at) { const P = await gaPrev(env, h); if (P && P.h.d) okDates.push(P.h.d.date); }   // 휴관일이어도 날짜를 바꾸지 않았으면 받음 (api 94)
  const { d, items, vehicle, pay } = await gaParse(env, it, okDates.filter(Boolean), req.__ip), now = iso();   // __ip = 서버가 넣음(화면이 보낸 값은 api() 가 덮음)
  if (!g0) return gdApplyFirst(env, req, o, d, items, vehicle, pay, now);   // 아직 예약에 묶이지 않은 열쇠로 처음 냄 → 새 예약 (2026-12-21)
  if (h.apply && h.apply.at) return gdApplyEdit(env, o, h, d, items, vehicle, pay, now);   // 이미 낸 신청서를 고쳐 보냄 → 예약 칸은 그대로 (api 78)
  const p = gaGroupRec(d, items, vehicle, pay, now);
  const item = gaApplyRow(d, items, vehicle, pay, now, h.gid, 'doc');
  const pn = (() => { try { return JSON.parse(p.history).notes[0]; } catch (_) { return null; } })();
  const res = await gdGroup(env, h.gid, '단체예약 신청서 제출' + ((h.apply && h.apply.at) ? ' (다시 제출)' : ''), 1, (g, gh) => {
    const filled = [];
    GD_FILL.forEach(([k, l]) => { if (!String(g[k] || '').trim() && String(p[k] || '').trim()) { g[k] = p[k]; filled.push(l); } });
    if ((!g.pay || /^미정/.test(String(g.pay))) && p.pay && p.pay !== '미정') { g.pay = p.pay; filled.push('결제'); }
    const parts = String(g.memo || '').split(/\s+\/\s+/).filter(Boolean), has = l => parts.some(x => x.startsWith(l + ' '));
    const noItems = !GD_ITEM_KEYS.some(k => String(g[k] || '').trim() && String(g[k]) !== '0') && !GD_ITEM_PARTS.some(has);
    if (noItems) { GD_ITEM_KEYS.forEach(k => { if (String(p[k] || '').trim()) g[k] = p[k]; }); if (items.length) filled.push('품목'); }
    String(p.memo || '').split(/\s+\/\s+/).filter(Boolean).forEach(x => {
      const lab = [...GD_ITEM_PARTS, '세금계산서 발행일', '미정 체크', '미정 항목 답변일', '인원 변경', '현장 재결제'].sort((a, b) => b.length - a.length).find(L => x.startsWith(L + ' '));
      if (!lab || has(lab)) return; if (GD_ITEM_PARTS.includes(lab) && !noItems) return; parts.push(x); });
    g.memo = parts.join(' / ');
    if (!pn || String(pn.text || '').trim() !== '[고객 기타 문의] 없음') {   // 이미 있는 예약에는 고객이 쓴 것이 있을 때만 메모 한 줄 (빈 기타 문의 「없음」 만이면 안 남김)
      const note = String(g.note || '').replace(/\s+$/, ''); g.note = (note ? note + '\n' : '') + p.note;
      if (pn && !Array.isArray(gh) && Array.isArray(gh.notes)) gh.notes.push({ ...pn, id: 'q' + Date.now().toString(36) + rand(2) }); }
    return filled.length ? '빈 칸 채움: ' + filled.join(', ') : '';
  });
  if (!res) throw fail('bad_link');
  await env.DB.batch([putStmt(env, rowOf({ ...item, updated: iso(), deleted: '' }))]);
  await gdEdit(env, o.id, x => { const hh = gdHist(x) || { kind: 'groupDocs', gid: h.gid, log: [] }; hh.apply = { at: now, n: ((hh.apply && +hh.apply.n) || 0) + 1, id: item.id };
    (hh.log = Array.isArray(hh.log) ? hh.log : []).push({ at: now, what: '신청서 제출' }); hh.log = hh.log.slice(-50); x.history = JSON.stringify(hh); });
  return { id: item.id, staged: res.staged };
}
//  ---------- 예약 없이 미리 만든 열쇠 (2026-12-21 운영팀 「처음부터 열쇠가 들어간 링크가 생성되도록 · 처음에 보낼 때 무조건 다시 수정을 할 수 있도록」 · api 84) ----------
//   직원(로그인)이 단체 첫 화면 「단체예약 신청서 링크」 를 누를 때마다 gdocBlank → 문서 줄 하나(gid 빈 값 · blank:true) · 예약은 만들지 않음
//    (예약 목록 · 과업 · 첫 화면 숫자는 단체 예약 줄만 세고 문서 줄은 gid 가 있는 것만 읽으므로 보이지 않음 · 보내지 않은 열쇠가 남아도 지우지 않음 — 철칙 2)
//   고객이 그 링크(/a/열쇠)로 처음 내면 일반 신청서(grpApplyAdd)와 똑같은 새 예약(가예약) + 신청서 줄을 만들고 그 문서 줄을 그 예약에 묶음 → 그 뒤로는 예약 전용 링크와 같음(다시 열면 지난 내용 · 고쳐 내면 gdApplyEdit)
async function gdocBlank(env, req) {   // rent = 대관고객 응대 첫 화면 「대관예약 신청서 링크」 (api 106) — 처음 내면 새 대관 예약(gdRentFirst)
  const now = iso(), by = qrText(req.who && req.who.name, 20), o = gdNew('', now, { blank: true, by, ...(req.rent ? { rent: true } : {}) });
  await putStmt(env, rowOf({ ...o, updated: now, deleted: '' })).run();
  return { t: o.id.slice(2), ...(req.rent ? { rent: 1 } : {}) };
}
async function gdApplyFirst(env, req, o, d, items, vehicle, pay, now) {
  if (!(await rateOk(env, 'ga_rate', 20))) throw fail('busy');   // 새 예약이 생기므로 일반 신청서와 같은 막기
  const { g, item } = gaNewRows(d, items, vehicle, pay, now);
  let lost = false;   // 같은 열쇠로 거의 동시에 두 번 냈으면 먼저 묶은 쪽만 새 예약 · 다른 쪽은 그 예약에 「수정」 으로
  const r = await gdEdit(env, o.id, x => { const hh = gdHist(x); if (!hh || hh.gid) { lost = true; return false; }
    hh.gid = g.id; delete hh.blank; hh.apply = { at: now, n: 1, id: item.id };
    (hh.log = Array.isArray(hh.log) ? hh.log : []).push({ at: now, what: '신청서 제출 (새 예약)' }); x.history = JSON.stringify(hh); });
  if (!r) throw fail('bad_link');
  if (lost) return gdocApply(env, req);
  const t2 = iso();
  await env.DB.batch([putStmt(env, rowOf({ ...item, updated: t2, deleted: '' })), putStmt(env, rowOf({ ...g, updated: t2, deleted: '' }))]);
  return { id: item.id, staged: '', made: true };
}
//  ---------- 고객 신청서 수정 (2026-12-19 운영팀 「신청한 내용 수정하기 · 예약 내역에는 반영하지 말고 예약 메모에 이전에서 어떻게 바뀌었는지 · 추후과업 「예약 신청서 변경 내용 검토하기」」 · api 78) ----------
//   이미 신청서가 들어온 예약에 다시 내면(예약 전용 링크 · 일반 신청서를 낸 뒤 「신청한 내용 수정하기」) 단체 예약 칸 · 단계는 바꾸지 않고
//   ① 앞 신청서와 견준 바뀐 줄을 예약 메모(note · notes)에 「[일시 고객 신청서 수정] 예약 내역에는 반영 안 함 …」 ② 문서 줄 h.edit = {at, n, text} → 단체 화면이 과업 gedit 을 만들고 메모에 text (js/group/09-tasks.js)
//   ③ 고친 신청서도 신청서 줄로 남김(단체 화면 「신청서 보기」 = 가장 마지막 것) · 바뀐 것이 없으면 아무것도 남기지 않음
function gaFacts(d, items, vehicle, pay) {
  const tb = (on, v) => on ? (v ? v + ' · 미정' : '미정') : (v || ''), one = v => String(v || '').replace(/\s*\n\s*/g, ' ').trim();
  const ppl = +d.people ? d.people + '명' + (+d.stu ? ` (학생 ${d.stu})` : '') : '';
  const f = [['단체명', d.org], ['담당자', d.name], ['연락처', d.phone], ['이메일', d.email],
    ['방문일', tb(d.dateTbd, d.date)], ['입장 시각', tb(d.tinTbd, d.tin)], ['관람 인원', tb(d.peopleTbd, ppl)],
    ['차량', vehicle === '미정' ? tb(true, d.vGuess) : vehicle], ['결제', pay === '미정' ? tb(true, d.pGuess) : pay], ['차량 선택지', d.vOpt], ['결제 선택지', d.pOpt],
    ['현장 재결제', d.onsite ? '있음' : ''], ['세금계산서 발행일', d.taxDate], ['미정 항목 답변일', d.tbdDate],
    ['특별 할인', Object.entries(d.sp || {}).map(([k, n]) => ((d.spShort || {})[k] || k) + ' ' + n + '명' + ((d.spStu || {})[k] ? ` (학생 ${d.spStu[k]})` : '')).join(', ')],
    ['제휴 기업 할인', d.promo ? `${d.promo.name} ${d.promo.n}명` : ''], ['기타 문의', one(d.memo)]].map(([l, v]) => [l, one(v)]);
  const it = {};
  (items || []).forEach(x => { const k = one(x.name || x.src) + (x.menu ? ' · ' + one(x.menu) : ''), v = [+x.qty ? x.qty + (+x.stu ? ` (학생 ${x.stu})` : '') : '수량 미정', x.time ? '시작 ' + x.time : x.ttbd ? '시작시간 미정' : ''].filter(Boolean).join(' · ');
    it[k] = it[k] ? it[k] + ' / ' + v : v; });
  return { f, it };
}
function gaDiff(a, b) {   // a = 앞 신청서 · b = 고친 신청서 → 바뀐 줄 「방문일: 앞 → 뒤」 · 「품목 더함 · 빠짐」
  const out = [], show = v => v || '(없음)', af = Object.fromEntries(a.f);
  b.f.forEach(([l, v]) => { const p = af[l] || ''; if (p !== v) out.push(`${l}: ${show(p)} → ${show(v)}`); });
  Object.keys(a.it).forEach(k => { if (!(k in b.it)) out.push(`품목 빠짐: ${k} (${a.it[k]})`); });
  Object.keys(b.it).forEach(k => { if (!(k in a.it)) out.push(`품목 더함: ${k} (${b.it[k]})`); else if (a.it[k] !== b.it[k]) out.push(`${k}: ${a.it[k]} → ${b.it[k]}`); });
  return out;
}
//  앞서 낸 신청서 (문서 줄 h.apply.id · 그 예약 것만) → {row, h}
async function gaPrev(env, h) {
  const id = h && h.apply && h.apply.id; if (!id || !/^ga[a-z0-9]+$/.test(String(id))) return null;
  const r = await getItem(env, id); if (!r || r.deleted || r.callType !== '단체신청') return null;
  let ah = null; try { ah = JSON.parse(r.history || '{}'); } catch (_) { ah = null; }
  return ah && ah.kind === 'groupApply' && ah.gid === h.gid && ah.d ? { row: r, h: ah } : null;
}
//  고객 화면이 신청서를 다시 채울 값 (그 고객이 낸 것만)
async function gaLast(env, h) {
  const P = await gaPrev(env, h); if (!P) return null;
  const d = P.h.d, K = ['org', 'name', 'phone', 'email', 'date', 'dateTbd', 'people', 'stu', 'peopleTbd', 'tin', 'tinTbd', 'vtype', 'vn', 'vbus', 'vcar', 'vGuess', 'vOpt', 'pay', 'payEtc', 'pOpt', 'pGuess', 'onsite', 'taxDate', 'tbdDate', 'memo', 'sp', 'spStu'];
  return { d: { ...Object.fromEntries(K.filter(k => d[k] != null).map(k => [k, d[k]])), ...(d.promo ? { promo: { id: d.promo.id, code: d.promo.code, n: d.promo.n, ...(d.promo.s ? { s: d.promo.s } : {}) } } : {}) },
    items: (P.h.items || []).map(x => ({ src: x.src, name: x.name, kind: x.kind, pk: x.pk, menu: x.menu, qty: x.qty, stu: x.stu, time: x.time, ttbd: !!x.ttbd })) };
}
async function gdApplyEdit(env, o, h, d, items, vehicle, pay, now) {
  const P = await gaPrev(env, h), pf = P ? gaFacts(P.h.d, P.h.items, P.row.vehicle, P.row.pay) : { f: [], it: {} };
  const lines = gaDiff(pf, gaFacts(d, items, vehicle, pay));
  if (!lines.length) return { id: (h.apply && h.apply.id) || '', same: true };
  //  예약 메모 한 기록 = 단체 화면 메모 모양 「[날짜 시각 이름] 글」 (js/group/08-history-save.js noteJoin · gaGroupRec 의 「고객 신청」 과 같게) — note 글과 notes 기록이 같아야 화면이 기록으로 읽음
  const text = '예약 내역에는 반영 안 함\n' + lines.join('\n'), note = '[' + kstDate(Date.parse(now)).toISOString().slice(0, 16).replace('T', ' ') + ' 고객 신청서 수정] ' + text;
  const item = gaApplyRow(d, items, vehicle, pay, now, h.gid, 'doc');
  { const ih = JSON.parse(item.history); ih.edit = lines; ih.log = [{ at: now, by: '(고객)', what: '신청서 수정 (예약 내역에는 넣지 않음)' }]; item.history = JSON.stringify(ih); }
  const res = await gdGroup(env, h.gid, '단체예약 신청서 수정 (예약 내역은 그대로 · 바뀐 점은 예약 메모)', null, (g, gh) => {
    const n0 = String(g.note || '').replace(/\s+$/, ''); g.note = (n0 ? n0 + '\n' : '') + note;
    if (!Array.isArray(gh) && Array.isArray(gh.notes)) gh.notes.push({ id: 'q' + Date.now().toString(36) + rand(2), t: now, by: '고객 신청서 수정', text });
    return ''; });
  if (!res) throw fail('bad_link');
  await env.DB.batch([putStmt(env, rowOf({ ...item, updated: iso(), deleted: '' }))]);
  await gdEdit(env, o.id, x => { const hh = gdHist(x) || { kind: 'groupDocs', gid: h.gid, log: [] };
    hh.apply = { ...(hh.apply || {}), at: (hh.apply && hh.apply.at) || now, n: ((hh.apply && +hh.apply.n) || 0) + 1, id: item.id };   // 처음 낸 일시는 그대로 (전화 상담 진행 마감)
    hh.edit = { at: now, n: ((hh.edit && +hh.edit.n) || 0) + 1, text: note };   // text = 예약 메모에 넣은 그대로 → 과업 메모
    (hh.log = Array.isArray(hh.log) ? hh.log : []).push({ at: now, what: '신청서 수정' }); hh.log = hh.log.slice(-50); x.history = JSON.stringify(hh); });
  return { id: item.id, edit: lines.length };
}
//  고객: 안내서 「다 읽었습니다」 { t } → 열람 완료 일시 (처음 한 번만 · 단계 · 과업은 그대로)
async function gdocRead(env, req) {
  if (!(await rateOk(env, 'gd_rate', 60))) throw fail('busy');
  const { o, h, g } = await gdByTok(env, req.t);
  if (h.guide && h.guide.at) return { at: h.guide.at, same: true };
  const now = iso();
  await gdEdit(env, o.id, x => { const hh = gdHist(x); if (!hh || (hh.guide && hh.guide.at)) return false; hh.guide = { at: now };
    (hh.log = Array.isArray(hh.log) ? hh.log : []).push({ at: now, what: '안내서 열람 완료' }); x.history = JSON.stringify(hh); });
  await gdGroup(env, h.gid, (gdRent(g) ? '대관 안내서' : '단체관람 안내서') + ' 열람 완료 (다 읽었습니다 확인)', null);
  return { at: now };
}
//  고객: 서약서 서명 { t, name, data(그림 base64 또는 data: 주소), mime } → 서명 그림 · 일시 · 이름을 그 예약에 · 예약확정(아래 단계면) · 한 번만
async function gdocSign(env, req) {
  if (!(await rateOk(env, 'gd_rate', 60))) throw fail('busy');
  const { o, h, g } = await gdByTok(env, req.t);
  if (h.pledge && h.pledge.at) throw fail('already');
  const name = qrText(req.name, 30); if (!name) throw fail('need_name');
  let data = String(req.data || ''), mime = String(req.mime || '');
  const m = data.match(/^data:(image\/(?:png|jpeg));base64,(.*)$/); if (m) { mime = m[1]; data = m[2]; }
  if (!/^image\/(png|jpeg)$/.test(mime) || !/^[A-Za-z0-9+/]+=*$/.test(data) || data.length < 100) throw fail('bad_sign');
  if (b64Bytes(data) > GD_SIG_MAX) throw fail('too_big');
  const now = iso(), fid = 'gs' + rand(12);
  //  서약일 = 고객 화면이 보낸 날(처음엔 그 화면을 연 날 · 고칠 수 있음 · api 99) — 날짜 모양이 아니거나 없으면 빼고 서명 일시로 보임(예전 화면)
  const date = /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(String(req.date || '')) ? String(req.date) : '';
  //  서명할 때의 서약서 글을 그대로 남김 (2026-12-23 api 95 · 나중에 「서약서 관리」 에서 글을 고쳐도 서명한 서약서는 그때 글) — 저장한 글이 있으면 그것 · 없으면 화면이 보인 처음 글(같은 다듬기)
  const C = await gdCfgRead(env), PK = gdRent(g) ? 'rpledge' : 'pledge', doc = (C[PK] && C[PK].doc) || gdDocClean(req.doc);   // 대관은 대관 서약서 글 (api 105)
  await saveFile(env, fid, 'gsig', 'sign.' + (mime === 'image/png' ? 'png' : 'jpg'), mime, data, '고객');
  let dup = false;
  await gdEdit(env, o.id, x => { const hh = gdHist(x); if (!hh) return false; if (hh.pledge && hh.pledge.at) { dup = true; return false; }
    hh.pledge = { at: now, name, file: fid, n: 1, ...(date ? { date } : {}), ...(doc ? { doc } : {}) }; (hh.log = Array.isArray(hh.log) ? hh.log : []).push({ at: now, what: '서약서 서명' }); x.history = JSON.stringify(hh); });
  if (dup) throw fail('already');
  const res = await gdGroup(env, h.gid, (gdRent(g) ? '대관 서약서 서명 (서명자 ' : '단체관람 서약서 서명 (서명자 ') + name + ')', 2);   // 대관은 단계를 바꾸지 않음 (gdGroup)
  return { at: now, date, staged: res ? res.staged : '' };
}
//  ---------- 사전답사 신청서 (2026-12-19 운영팀 「사전답사를 받는 폼을 단체예약 신청서처럼 · 응답을 받으면 사전답사도 체크되고 추후과업으로 사전답사 전산에 등록하기」 · api 79) ----------
//   고객: 예약 전용 링크(/v/열쇠 · visit.html?t=열쇠 — 신청서 · 안내서 · 서약서와 같은 열쇠) → { t, item:{date, time, people, name, phone, memo, agree, hp} }
//   ① 단체 예약의 사전답사 칸(비고 「사전 답사 성명: 단체명(이름), 연락처: …, 일자: …, 인원: n명, 입장시각: …」 — 단체 화면 tourJoin 모양)이 비어 있을 때만 채움 → 사전답사 체크 · 과업 「사전답사 전산에 등록하기」(단체 화면 · js/group/09-tasks.js)
//      이미 사전답사 칸이 있으면(직원이 넣었거나 고객이 앞서 냄) 그 칸은 그대로 두고 예약 메모에 「[일시 고객 사전답사 신청] 사전답사 칸에는 반영 안 함」 + 낸 내용 (신청서 수정 규칙과 같게)
//   ② 문서 줄 h.visit = {at(처음), last, n, d(마지막에 낸 그대로), chg(다시 낸 것이면 바뀐 줄 「항목: 앞 → 뒤」)} · 수정 기록 「고객」 · 단계는 바꾸지 않음
//   ③ (2026-12-21 운영팀 「추후과업이 체크된 뒤에 고객이 고치면 예약 메모에 남기고 과업도 새 내용으로 다시」 · api 83) 다시 낸 것이면:
//      사전답사 칸이 고객이 앞서 낸 그대로(직원이 고치지 않음)면 새 내용으로 바꿈 · 직원이 고친 칸은 그대로 · 어느 쪽이든 예약 메모에 바뀐 점 →
//      단체 화면이 과업 「사전답사 전산에 등록하기」를 다시 엶(끝냈으면 완료를 풀고 · 열려 있으면 메모만 새것으로 · js/group/09-tasks.js tourReopen) · 앞과 똑같이 내면 아무것도 남기지 않음
//   입장 시각 = 09:00 ~ 15:00 (2026-12-21) · 앞서 낸 범위 밖 시각을 그대로 다시 내는 것은 받음
const GD_VISIT_T = ['09:00', '15:00'];
const GD_VISIT_KEYS = [['date', '답사 희망일'], ['time', '입장 시각'], ['people', '답사 인원'], ['name', '신청자'], ['phone', '연락처'], ['memo', '요청 사항']];
const gvClean = (v, n) => qrText(String(v || '').replace(/\s*[,\/]\s*/g, ' '), n);   // 사전답사 칸은 쉼표 · 「 / 」 로 나뉘므로 값 안의 것은 빈칸으로
//  처리하다 실패하면 먼저 적어 둔 sid 를 「실패」 로 — 다시 누르면 다시 처리 (2026-12-22 api 92)
async function gdocVisit(env, req) { try { return await gdocVisitIn(env, req); } catch (e) { if (req.sidMarked) await gaSidPut(env, req.sidMarked, { fail: 1 }).catch(() => {}); throw e; } }
async function gdocVisitIn(env, req) {
  const it = req.item || {}; if (it.hp) return { at: '' };
  if (!(await rateOk(env, 'gd_rate', 60))) throw fail('busy');
  const { o, h, g } = await gdByTok(env, req.t);
  const today = kstDate().toISOString().slice(0, 10);
  //  받을 항목 (사전답사 신청서 관리 · 2026-12-23 api 95): 숨긴 칸은 받지 않음 · 필수가 아닌 칸 · 미정을 체크한 칸은 비워도 됨 · 설정이 없으면 예전 규칙 그대로
  const FL = fldOf('visit', ((await gdCfgRead(env))[gdRent(g) ? 'rvisit' : 'visit'] || {}).fld), need = FL.need;   // 대관은 대관 사전답사 설정 (api 105)
  const tb = { date: !!it.dateTbd, time: !!it.timeTbd, people: !!it.peopleTbd };
  let date = String(it.date || '');
  if (!date && (tb.date || !need('date'))) date = '';
  else if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < today) { if (tb.date) date = ''; else throw fail('bad_date'); }
  if (date && /^\d{4}-\d{2}-\d{2}$/.test(String(g.date || '')) && date >= g.date) throw fail('after_visit');   // 사전 답사는 방문일 이전에만 (안내서)
  { const far = kstDate(); far.setUTCFullYear(far.getUTCFullYear() + 3); if (date > far.toISOString().slice(0, 10)) throw fail('bad_date'); }   // 3년 넘게 먼 날(잘못 친 연도)만 거절 (2026-12-22 api 92 · 화면은 방문일 미정일 때 1년)
  const prev = h.visit && h.visit.d && typeof h.visit.d === 'object' ? h.visit.d : null;
  if (date && !(prev && prev.date === date) && (await closedDays(env)).includes(date)) throw fail('closed_day');   // 휴관일 (2026-12-22 api 94 · 앞서 낸 그대로의 날짜는 받음)
  const time = !FL.shown('tin') ? '' : it.time ? gaTime(it.time) : ''; if (FL.shown('tin') && it.time && !time) throw fail('bad_time');
  if (!time && need('tin') && !tb.time) throw fail('need_time');
  if (time && (time < GD_VISIT_T[0] || time > GD_VISIT_T[1]) && !(prev && prev.time === time)) throw fail('bad_time');
  const pRaw = String(it.people == null ? '' : it.people).trim(), pOpt = !pRaw && (tb.people || !need('people'));
  if (!pOpt && !/^\d{1,2}$/.test(pRaw)) throw fail('need_people');   // 정수만 (2026-12-22 api 91 · 예전엔 숫자만 남겨 「1.5」 → 15 · 예전 화면도 정수 글자만 보냈음)
  const people = pOpt ? 0 : parseInt(pRaw, 10) || 0; if (!pOpt && (people < 1 || people > 99)) throw fail('need_people');
  const name = gvClean(it.name, 30), phone = String(it.phone || '').replace(/[^\d-]/g, '').slice(0, 14);
  if (!name) throw fail('need_name');
  { const pd = phone.replace(/\D/g, ''); if (!/^010\d{7,8}$/.test(pd) && !(prev && prev.phone === phone)) throw fail('bad_phone'); }   // 010 으로 시작하는 휴대폰 번호만 (2026-12-22 운영팀 · api 93 · 앞서 낸 그대로의 번호는 받음)
  if (!it.agree) throw fail('need_agree');
  //  같은 신청 번호(sid)가 다시 오면(연결이 끊겨 다시 누름 · 30초 시간 끝 뒤 다시 누름) 다시 받지 않고 앞의 답 (단체예약 신청서 grpApplyAdd 와 같은 kv ga_sids · 1시간 · 2026-12-22 api 92)
  //   처리 전에 먼저 적어 둠 — 앞 요청이 아직 도는 중에 같은 sid 가 와도 두 번 남기지 않게
  const sid = /^v[a-z0-9]{8,23}$/.test(String(it.sid || '')) ? String(it.sid) : '';
  if (sid) { const was = await gaSidGet(env, sid); if (was && !was.fail) return { at: '', same: true, again: true }; await gaSidPut(env, sid, { mark: 1 }); req.sidMarked = sid; }
  const memo = FL.shown('memo') ? qrText(String(it.memo || '').replace(/\s*\n\s*/g, ' '), 300) : '';
  if (!memo && need('memo')) throw fail('need_memo');
  const d = { date, time, people: people ? String(people) : '', name, phone, memo, ...(tb.date && !date ? { dateTbd: true } : {}), ...(tb.time && !time ? { timeTbd: true } : {}), ...(tb.people && !people ? { peopleTbd: true } : {}) }, now = iso();
  const org = gvClean(g.org, 60), who = x => { const n = gvClean(x.name, 30); return org && !n.includes(org) ? `${org}(${n})` : n; };
  const tourOf = x => [['성명', who(x)], ['연락처', x.phone], ['일자', x.date || (x.dateTbd ? '미정' : '')], ['인원', x.people ? x.people + '명' : x.peopleTbd ? '미정' : ''], ['입장시각', x.time || (x.timeTbd ? '미정' : '')], ['요청', gvClean(x.memo, 300)]].filter(([, v]) => v).map(([l, v]) => `${l}: ${v}`).join(', ');   // 미정 = 받을 항목에서 미정 버튼을 켠 칸 (api 95)
  const tour = tourOf(d), vv = (x, k) => { const t = { date: 'dateTbd', time: 'timeTbd', people: 'peopleTbd' }[k]; return !x[k] ? (t && x[t] ? '미정' : '') : k === 'people' ? x[k] + '명' : String(x[k]); };
  const show = GD_VISIT_KEYS.map(([k, l]) => vv(d, k) ? `${l}: ${vv(d, k)}` : '').filter(Boolean).join('\n');
  const chg = prev ? GD_VISIT_KEYS.filter(([k]) => vv(prev, k) !== vv(d, k)).map(([k, l]) => `${l}: ${vv(prev, k) || '(없음)'} → ${vv(d, k) || '(없음)'}`) : [];
  if (prev && !chg.length) return { at: '', same: true };   // 앞과 똑같이 다시 냄 → 남기지 않음 (과업도 그대로)
  let filled = false, swap = false;
  //  문서 줄(h.visit)을 먼저 — 그 예약을 열어 둔 단체 화면이 예약 줄 바뀜을 받아 다시 열 때 이미 새 신청(바뀐 점)을 보고 과업을 다시 열게 (2026-12-21)
  await gdEdit(env, o.id, x => { const hh = gdHist(x) || { kind: 'groupDocs', gid: h.gid, log: [] };
    const v0 = hh.visit || {}, hist = Array.isArray(v0.hist) ? v0.hist.slice() : (v0.d && typeof v0.d === 'object' ? [{ at: v0.last || v0.at || '', d: v0.d }] : []);   // 낸 회차마다 그대로 (단체 화면 문서 창의 회차 고르기 · api 86 · 그 전에 낸 것은 마지막 것만)
    hist.push({ at: now, d });
    hh.visit = { at: v0.at || now, last: now, n: (+v0.n || 0) + 1, d, ...(chg.length ? { chg } : {}), hist: hist.slice(-30) };
    (hh.log = Array.isArray(hh.log) ? hh.log : []).push({ at: now, what: '사전답사 신청' }); hh.log = hh.log.slice(-50); x.history = JSON.stringify(hh); });
  const res = await gdGroup(env, h.gid, '사전답사 신청서 제출 (' + (date || '날짜 미정') + (time ? ' ' + time : '') + ' · ' + (people ? people + '명' : '인원 미정') + ')', null, (x, gh) => {
    const parts = String(x.memo || '').split(/\s+\/\s+/).filter(Boolean), at = parts.findIndex(p => p.startsWith('사전 답사 '));
    if (at < 0 || !parts[at].slice(6).trim()) { if (at >= 0) parts.splice(at, 1); parts.push('사전 답사 ' + tour); x.memo = parts.join(' / '); filled = true; if (!prev) return '사전답사 칸 채움'; }
    else if (prev && parts[at].slice(6).trim() === tourOf(prev)) { parts[at] = '사전 답사 ' + tour; x.memo = parts.join(' / '); swap = true; }   // 고객이 앞서 낸 그대로인 칸만 새 내용으로 (직원이 고친 칸은 그대로)
    const text = (filled || swap ? '사전답사 칸도 새 내용으로 바꿈' : '사전답사 칸에는 반영 안 함') + '\n' + (chg.length ? '바뀐 점\n' + chg.join('\n') : show), note = '[' + kstDate(Date.parse(now)).toISOString().slice(0, 16).replace('T', ' ') + ' 고객 사전답사 신청] ' + text;   // 단체 화면 메모 모양 (gdApplyEdit 과 같게)
    const n0 = String(x.note || '').replace(/\s+$/, ''); x.note = (n0 ? n0 + '\n' : '') + note;
    if (!Array.isArray(gh) && Array.isArray(gh.notes)) gh.notes.push({ id: 'q' + Date.now().toString(36) + rand(2), t: now, by: '고객 사전답사 신청', text });
    return filled || swap ? '사전답사 칸을 새 내용으로 · 바뀐 점은 예약 메모' : '사전답사 칸은 그대로 · 낸 내용은 예약 메모'; });
  if (!res) throw fail('bad_link');
  return { at: now, filled: filled || swap };
}
//  ---------- 대관 예약의 문서 (대관고객 응대 · 2026-12-26 · api 105) ----------
//   신청서 = 프로그램 고르기만 (RENT_PROGS · 기타면 내용 한 줄) · 안내서 · 서약서 · 사전답사 = 단체와 같은 화면 · 글 · 받을 항목은 대관 것(kv gdoccfg 의 rguide · rpledge · rvisit · 없으면 화면의 처음 글)
//   대관 예약 줄은 단계 · 과업을 바꾸지 않음 — 수정 기록(h.h) 「고객」 한 줄 · 예약 메모(h.notes · note) 한 줄
const gdRentD = g => { try { const h = JSON.parse(g.history || '{}'); return h && h.d && typeof h.d === 'object' ? h.d : {}; } catch (_) { return {}; } };
async function gdRentGet(env, d, h, g) {
  const rd = gdRentD(g), C = await gdCfgRead(env);
  const out = { rent: 1, info: { org: qrText(g.org, 60), date: /^\d{4}-\d{2}-\d{2}$/.test(String(g.date || '')) ? g.date : '', tin: gaTime(g.tin), people: +String(g.people || '').replace(/[^\d]/g, '') || '', owner: qrText(g.owner, 20), meals: [], mabang: null, progs: [], coupon: 0,
    tout: gaTime(g.tout), rprogs: (Array.isArray(rd.progs) ? rd.progs : []).map(p => qrText(p, 40)).filter(Boolean).slice(0, 12), rpetc: qrText(rd.progEtc, 200), rg: gdRentGi(rd, g) }, state: gdState(h) };   // rprogs = 대관 프로그램 · rpetc = 기타 내용 · rg = 안내서 칸(대관 목적 · 대관 일시 · 집결 장소 · 사용 장소 · 대기실 · 예정 인원 · 차량 — 비면 안내서의 처음 글 · api 106)
  if (d === 'apply') { out.progs = RENT_PROGS; out.pay = RENT_PAYS; out.veh = RENT_VTS; out.cur = (Array.isArray(rd.progs) ? rd.progs : []).map(String).filter(p => RENT_PROGS.includes(p)); if (h.apply && h.apply.d) out.last = h.apply.d; if (C.rapply && C.rapply.fld) out.fld = C.rapply.fld; if (C.rapply && C.rapply.opt) out.opt = C.rapply.opt;
    const tb = Array.isArray(rd.tbd) ? rd.tbd : [];   // 신청서 = 예약 내용 칸 (api 106) — 지금 예약에 든 값으로 미리 채움
    out.pre = { org: qrText(g.org, 60), name: qrText(g.contact, 30), phone: qrText(g.phone, 20), email: qrText(g.email, 100), date: out.info.date, dateTbd: tb.includes('date'), people: out.info.people, peopleTbd: tb.includes('people'), tin: out.info.tin, tout: out.info.tout, vehicle: qrText(g.vehicle, 60), pay: qrText(g.pay, 40), onsite: !!rd.onsite, taxDate: /^\d{4}-\d{2}-\d{2}$/.test(String(rd.taxDate || '')) ? rd.taxDate : '', tbdDate: /^\d{4}-\d{2}-\d{2}$/.test(String(rd.tbdDate || '')) ? rd.tbdDate : '' }; }
  if (d === 'guide' && C.rguide && C.rguide.doc) out.doc = C.rguide.doc;
  if (d === 'pledge') { const p = h.pledge && h.pledge.at ? h.pledge : null; if (p && p.doc) out.doc = p.doc; else if (!p && C.rpledge && C.rpledge.doc) out.doc = C.rpledge.doc; if (p) { out.signedDoc = !!p.doc; out.sig = await gdSig(env, h); } }
  if (d === 'visit') { if (C.rvisit && C.rvisit.fld) out.fld = C.rvisit.fld; if (C.rvisit && C.rvisit.txt) out.vtxt = C.rvisit.txt; out.pre = { name: qrText(g.contact, 30), phone: qrText(g.phone, 20) }; if (h.visit && h.visit.d) out.last = h.visit.d; }
  { const own = await gdOwner(env, g); if (own) out.own = own; }
  return out;
}
//  안내서 칸 (rentcs 예약 내용 「안내서」 · d.gi) — 고객 안내서의 같은 이름 줄을 이 값으로 (비면 처음 글)
const RENT_GI = ['purpose', 'meet', 'place', 'wait'];
//  「예정 인원 · 차량」 줄(pv)은 칸이 없고 예약의 예정 인원 · 차량으로 (2026-12-26 밤 운영팀 「위에 입력되어 있는 정보이니 안내서에서는 빼고 위 정보를 가져오도록」 · api 107) — 둘 다 비면 안내서의 처음 글
const gdRentGi = (rd, rec) => { const g = rd && rd.gi && typeof rd.gi === 'object' ? rd.gi : {}, o = {}; RENT_GI.forEach(k => { const v = qrText(g[k], 200); if (v) o[k] = v; });
  const tb = Array.isArray(rd && rd.tbd) ? rd.tbd : [], ppl = qrText(rec && rec.people, 10), veh = qrText(rec && rec.vehicle, 60);
  //  「대관 일시」 줄(time)도 칸 없이 예약의 대관일 · 입장 · 퇴장 시각으로 (2026-12-27 운영팀 「대관일이 기본에 있으니 삭제」 · api 108) — 대관일이 없으면 예전에 적어 둔 값(gi.time) · 그것도 없으면 안내서의 처음 글
  { const dt = /^\d{4}-\d{2}-\d{2}$/.test(String(rec && rec.date || '')) ? rec.date : '', a = gaTime(rec && rec.tin), b = gaTime(rec && rec.tout);
    const day = dt ? dt.replace(/-/g, '.') + ' (' + '일월화수목금토'[new Date(dt + 'T00:00:00Z').getUTCDay()] + ')' + (tb.includes('date') ? ' (미정)' : '') : tb.includes('date') ? '대관일 미정' : '';   // 값을 적어 둔 채 미정이면 「(미정)」 을 붙임 (api 109)
    const tm = [day, (a || b) ? (a || '') + ' ~ ' + (b || '') : ''].filter(Boolean).join(' ').trim(), old = qrText(g.time, 200); if (dt ? tm : (old || tm)) o.time = dt ? tm : (old || tm); }
  const pv = [ppl ? ppl + '명' + (tb.includes('people') ? ' (미정)' : '') : tb.includes('people') ? '인원 미정' : '', veh ? '차량 ' + veh : ''].filter(Boolean).join(' · '); if (pv) o.pv = pv;
  return o; };
//  신청서 칸 = 예약 내용 칸 (2026-12-26 운영팀 「신청서는 예약 내용에 있는 내용을 기반으로」 · api 106): 업체명 · 담당자 성함 · 연락처 · 이메일 · 대관일 · 입장 · 퇴장 · 예정 인원 · 대관 프로그램 · 차량 · 결제 · 기타 문의
//   v 가 2 가 아닌 것 = 예전 신청서 화면(프로그램 고르기만) — 그대로 받음
const RENT_PAYS = ['결제링크', '현장 결제', '세금계산서', '수기카드', '기타'], RENT_VTS = ['버스', '승용', '혼합'];
function gdRentParse(it, fld) {
  const pick = RENT_PROGS.filter(p => (Array.isArray(it.progs) ? it.progs : []).map(String).includes(p));
  if (!pick.length) throw fail('need_progs');
  const etc = pick.includes('기타') ? qrText(String(it.etc || '').replace(/\s*\n\s*/g, ' '), 200) : '';
  if (pick.includes('기타') && !etc) throw fail('need_etc');
  if (+it.v !== 2) return { progs: pick, ...(etc ? { etc } : {}) };
  const one = v => qrText(String(v || '').replace(/\s*\n\s*/g, ' '), 200);
  const org = one(it.org).slice(0, 60), name = one(it.name).slice(0, 30), phone = one(it.phone).replace(/[^\d-]/g, '').slice(0, 20);
  if (!org) throw fail('need_org'); if (!name) throw fail('need_name'); if (phone.replace(/\D/g, '').length < 8) throw fail('need_phone');
  const date = /^\d{4}-\d{2}-\d{2}$/.test(String(it.date || '')) ? String(it.date) : '', n3 = v => String(Math.min(999, +String(v || '').replace(/\D/g, '') || 0) || '');
  const people = String(Math.min(99999, +String(it.people || '').replace(/\D/g, '') || 0) || '');
  const vt = RENT_VTS.includes(it.vtype) ? it.vtype : '';
  const vehicle = it.vtbd ? '미정' : vt === '혼합' ? (() => { const b = n3(it.vbus), c = n3(it.vcar), p = [b && `버스 ${b}대`, c && `승용 ${c}대`].filter(Boolean); return p.length ? `혼합 (${p.join(' + ')})` : '혼합'; })() : vt ? (n3(it.vn) ? `${vt} ${n3(it.vn)}대` : vt) : '';
  const pay = it.ptbd ? '미정' : RENT_PAYS.includes(it.pay) ? it.pay : '', payL = one(it.payL).slice(0, 40);
  //  받을 항목 (대관 신청서 관리 · api 107): 숨긴 칸은 받지 않음 · 필수인 칸이 비었고 미정도 아니면 거절 (설정이 없으면 예전 그대로 — 모두 선택)
  const FL = fldOf('rapply', fld), sh = FL.shown, ymd = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? String(v) : '';
  const o = { v: 2, org, name, phone, email: sh('email') ? one(it.email).slice(0, 100) : '', date: sh('date') ? date : '', dateTbd: sh('date') && !date && !!it.dateTbd, people: sh('people') ? people : '', peopleTbd: sh('people') && !people && !!it.peopleTbd,
    tin: sh('tin') ? gaTime(it.tin) : '', tout: sh('tout') ? gaTime(it.tout) : '', vehicle: sh('veh') ? vehicle : '', pay: sh('pay') ? pay : '', progs: pick, ...(etc ? { etc } : {}), memo: sh('memo') ? qrText(it.memo, 1000) : '' };
  if (o.pay && payL && payL !== o.pay) o.payL = payL;
  //  결제 방식마다 따라오는 칸 (단체예약 신청서와 같게): 결제링크 = 현장 재결제 · 세금계산서 = 발행일 · 미정이 하나라도 있으면 답변일
  if (o.pay === '결제링크' && it.onsite) o.onsite = true;
  if (o.pay === '세금계산서' && ymd(it.taxDate)) o.taxDate = ymd(it.taxDate);
  if ((o.dateTbd || o.peopleTbd || o.vehicle === '미정' || o.pay === '미정') && ymd(it.tbdDate)) o.tbdDate = ymd(it.tbdDate);
  [['email', o.email], ['date', o.date || o.dateTbd], ['people', o.people || o.peopleTbd], ['tin', o.tin], ['tout', o.tout], ['veh', o.vehicle], ['pay', o.pay], ['memo', o.memo]].forEach(([k, v]) => { if (FL.need(k) && !v) throw fail('need_' + k); });
  return o;
}
const gdRentText = d => d.v !== 2 ? '프로그램: ' + d.progs.join(', ') + (d.etc ? '\n기타 내용: ' + d.etc : '') : [
  '업체명: ' + d.org, '담당자: ' + [d.name, d.phone, d.email].filter(Boolean).join(' · '), '대관일: ' + (d.date || '미정'),
  (d.tin || d.tout) ? '입퇴장: ' + (d.tin || '미정') + ' ~ ' + (d.tout || '미정') : '', '예정 인원: ' + (d.people ? d.people + '명' : '미정'),
  '대관 프로그램: ' + d.progs.join(', '), d.etc ? '기타 내용: ' + d.etc : '', d.vehicle ? '차량: ' + d.vehicle : '', d.pay ? '결제: ' + d.pay + (d.payL ? ' (' + d.payL + ')' : '') : '',
  d.onsite ? '현장 재결제: 있음' : '', d.taxDate ? '세금계산서 발행일: ' + d.taxDate : '', d.tbdDate ? '미정 항목 답변일: ' + d.tbdDate : '',
  d.memo ? '기타 문의: ' + d.memo : ''].filter(Boolean).join('\n');
const gdRentNote = (g, gh, d, now) => { const text = gdRentText(d), stamp = kstDate(Date.parse(now)).toISOString().slice(0, 16).replace('T', ' ');
  const n0 = String(g.note || '').replace(/\s+$/, ''); g.note = (n0 ? n0 + '\n' : '') + '[' + stamp + ' 고객 대관 신청서] ' + text;
  if (!Array.isArray(gh.notes)) gh.notes = []; gh.notes.push({ id: 'q' + Date.now().toString(36) + rand(2), t: now, by: '고객 대관 신청서', text }); };
async function gdRentApply(env, o, h, it) {   // hp · 요청 수 제한은 gdocApply 가 먼저 봄
  const d = gdRentParse(it, ((await gdCfgRead(env)).rapply || {}).fld), now = iso(), prev = h.apply && h.apply.d;
  if (prev && JSON.stringify(prev) === JSON.stringify(d)) return { id: '', same: true };   // 앞과 똑같이 다시 냄 → 남기지 않음
  await gdEdit(env, o.id, x => { const hh = gdHist(x) || { kind: 'groupDocs', gid: h.gid, log: [] }; hh.apply = { at: now, n: ((hh.apply && +hh.apply.n) || 0) + 1, d };
    (hh.log = Array.isArray(hh.log) ? hh.log : []).push({ at: now, what: '대관 신청서 제출' }); hh.log = hh.log.slice(-50); x.history = JSON.stringify(hh); });
  //  예약 칸에 반영: 비어 있는 칸만 채움(직원이 넣은 값은 그대로 · 차량 · 결제는 「미정」 도 빈 것으로) · 프로그램은 더함(빼지 않음) · 기타 내용은 칸이 비었을 때만 · 낸 내용 전체는 예약 메모에 한 줄
  const res = await gdGroup(env, h.gid, '대관 신청서 제출' + (prev ? ' (다시 제출)' : ''), null, (g, gh) => {
    if (!gh.d || typeof gh.d !== 'object') gh.d = {};
    const rd = gh.d, cur = Array.isArray(rd.progs) ? rd.progs.map(String) : [], add = d.progs.filter(p => !cur.includes(p)), filled = [];
    rd.progs = RENT_PROGS.filter(p => cur.includes(p) || d.progs.includes(p)).concat(cur.filter(p => !RENT_PROGS.includes(p)));
    if (d.etc && !String(rd.progEtc || '').trim()) { rd.progEtc = d.etc; filled.push('기타 내용'); }
    if (d.v === 2) {
      const tb = new Set(Array.isArray(rd.tbd) ? rd.tbd : []);
      [['org', d.org, '업체명'], ['contact', d.name, '담당자 성함'], ['phone', d.phone, '연락처'], ['email', d.email, '이메일'], ['tin', d.tin, '입장시각'], ['tout', d.tout, '퇴장시각']]
        .forEach(([k, v, l]) => { if (v && !String(g[k] || '').trim()) { g[k] = v; filled.push(l); } });
      if (d.date && !String(g.date || '').trim()) { g.date = d.date; tb.delete('date'); filled.push('대관일'); }
      if (d.people && !String(g.people || '').trim()) { g.people = d.people; tb.delete('people'); filled.push('예정 인원'); }
      [['vehicle', d.vehicle, '차량'], ['pay', d.pay, '결제']].forEach(([k, v, l]) => { const c = String(g[k] || '').trim(); if (v && v !== '미정' && (!c || c === '미정')) { g[k] = v; tb.delete(k); filled.push(l); } });
      if (tb.size) rd.tbd = [...tb]; else delete rd.tbd;
      if (d.onsite && g.pay === '결제링크' && !rd.onsite) { rd.onsite = true; filled.push('현장 재결제'); }
      if (d.taxDate && g.pay === '세금계산서' && !rd.taxDate) { rd.taxDate = d.taxDate; filled.push('세금계산서 발행일'); }
      if (d.tbdDate && !rd.tbdDate) { rd.tbdDate = d.tbdDate; filled.push('미정 항목 답변일'); }
    }
    gdRentNote(g, gh, d, now);
    return [add.length ? '프로그램 더함: ' + add.join(', ') : '', filled.length ? '빈 칸 채움: ' + filled.join(', ') : ''].filter(Boolean).join(' · ');
  });
  if (!res) throw fail('bad_link');
  return { id: o.id, at: now };
}
//  예약 없이 만든 대관 열쇠로 처음 냄 → 새 대관 예약(예약상담 · 영업 담당 없음) + 문서 줄을 그 예약에 묶음 (api 106 · 단체 gdApplyFirst 와 같은 방식)
async function gdRentFirst(env, req, o, it) {
  const d = gdRentParse(it, ((await gdCfgRead(env)).rapply || {}).fld); if (d.v !== 2) throw fail('bad_link');
  if (!(await rateOk(env, 'ga_rate', 20))) throw fail('busy');
  const now = iso(), id = Date.now().toString(36) + rand(3), tbd = [d.dateTbd && 'date', d.peopleTbd && 'people', d.vehicle === '미정' && 'vehicle', d.pay === '미정' && 'pay'].filter(Boolean);
  const rd = { stage: '예약상담', progs: d.progs, ...(d.etc ? { progEtc: d.etc } : {}), ...(tbd.length ? { tbd } : {}), ...(d.onsite ? { onsite: true } : {}), ...(d.taxDate ? { taxDate: d.taxDate } : {}), ...(d.tbdDate ? { tbdDate: d.tbdDate } : {}) }, gh = { kind: 'rent', d: rd, h: [{ t: now, by: '고객', what: '고객 대관 신청서로 새 대관 예약' }], notes: [] };
  const g = { id, callType: RENT_TYPE, saved: now, takenBy: '', owner: '', org: d.org, date: d.date, people: d.people, contact: d.name, phone: d.phone, email: d.email, tin: d.tin, tout: d.tout,
    vehicle: d.vehicle, pay: d.pay, summary: '', memo: '', note: '' };
  gdRentNote(g, gh, d, now); g.history = JSON.stringify(gh);
  let lost = false;
  const r = await gdEdit(env, o.id, x => { const hh = gdHist(x); if (!hh || hh.gid) { lost = true; return false; }
    hh.gid = id; delete hh.blank; hh.apply = { at: now, n: 1, d };
    (hh.log = Array.isArray(hh.log) ? hh.log : []).push({ at: now, what: '대관 신청서 제출 (새 대관 예약)' }); x.history = JSON.stringify(hh); });
  if (!r) throw fail('bad_link');
  if (lost) return gdocApply(env, req);   // 거의 동시에 두 번 냄 → 먼저 묶인 예약에 「다시 제출」 로
  await env.DB.batch([putStmt(env, rowOf({ ...g, updated: iso(), deleted: '' }))]);
  return { id: o.id, at: now, made: 1 };
}
//  직원(로그인): 그 예약의 문서 줄 열쇠 { gid } → 없으면 만듦 · 여럿이면 먼저 만든 것
async function gdRowOf(env, gid) {
  const list = (await rows(env, "SELECT data FROM calls WHERE call_type=? AND deleted=''", GD_TYPE)).map(r => JSON.parse(r.data)).filter(x => { const hh = gdHist(x); return hh && hh.gid === gid; });
  return list.sort((a, b) => String(a.saved).localeCompare(String(b.saved)) || String(a.id).localeCompare(String(b.id)))[0] || null;
}
async function gdocLink(env, req) {
  const gid = String(req.gid || ''); if (!ID_OK.test(gid)) throw fail('bad_id');
  const g = await getItem(env, gid); if (!g || g.deleted) throw fail('not_found');
  let o = await gdRowOf(env, gid), made = false;
  if (!o) { o = gdNew(gid, iso()); await putStmt(env, rowOf({ ...o, updated: iso(), deleted: '' })).run(); o = (await gdRowOf(env, gid)) || o; made = true; }
  return { t: o.id.slice(2), made };
}

// ---------- 예약 고치는 중 표시: { id, sid(창마다 다른 값), by(이름), release? } ----------
async function editLock(env, req) {
  const id = String(req.id || ''), sid = String(req.sid || '');
  if (!ID_OK.test(id) || !sid) return { ok: false, error: 'bad_id' };
  const v = await q(env, 'SELECT sid, "by", at FROM locks WHERE id=?', id).first(), now = Date.now();
  if (req.release) { if (v && v.sid === sid) await q(env, 'DELETE FROM locks WHERE id=? AND sid=?', id, sid).run(); return { ok: true, released: true }; }
  //  api 34: 새 화면(sid 가 n2 로 시작)끼리는 서로 막지 않음 — 표시를 넘겨받기만 함(겹침은 저장할 때 put 의 base 로 가림). 새 화면이 표시를 계속 잡아 두는 까닭 = 아직 남은 예전 화면이 「고치는 중」으로 보고 통째로 덮어쓰지 않게
  //   예전 화면이 잡고 있으면 새 화면도 지금까지처럼 막힘(v2 없음) · 예약 메모 한 건 잠금(id 가 nl…)은 n2 가 아닌 sid 라 지금까지 그대로
  const v2 = /^n2/.test(sid) && !!v && /^n2/.test(String(v.sid));
  if (v && v.sid !== sid && now - v.at < 150000 && !v2) return { ok: true, locked: true, by: v.by, at: v.at };
  await q(env, 'INSERT INTO locks (id, sid, "by", at) VALUES (?1, ?2, ?3, ?4) ON CONFLICT(id) DO UPDATE SET sid=?2, "by"=?3, at=?4', id, sid, String(req.by || ''), now).run();
  return { ok: true, locked: false };
}

// ---------- 파일: base64 글자 그대로 100만 자씩 나눠 DB 에 (풀지 않고 넣고 꺼냄) ----------
const b64Bytes = s => Math.floor(s.length * 3 / 4) - (s.endsWith('==') ? 2 : s.endsWith('=') ? 1 : 0);
async function saveFile(env, id, kind, name, mime, data, by) {
  const stmts = [q(env, 'INSERT OR REPLACE INTO files (id, kind, name, mime, size, at, "by") VALUES (?, ?, ?, ?, ?, ?, ?)', id, kind, name, mime, b64Bytes(data), iso(), String(by || '')),
    q(env, 'DELETE FROM file_chunks WHERE id=?', id)];
  for (let i = 0, n = 0; i < data.length; i += CHUNK, n++) stmts.push(q(env, 'INSERT INTO file_chunks (id, n, data) VALUES (?, ?, ?)', id, n, data.slice(i, i + CHUNK)));
  await env.DB.batch(stmts);
}
async function readFile(env, id) {
  const f = await q(env, 'SELECT id, kind, name, mime, size, at FROM files WHERE id=?', id).first(); if (!f) return null;
  f.data = (await rows(env, 'SELECT data FROM file_chunks WHERE id=? ORDER BY n', id)).map(r => r.data).join('');
  return f;
}
const cleanName = (s, n = 60) => String(s || '').replace(/[\\/:*?"<>|\r\n]+/g, ' ').trim().slice(0, n);
async function upload(env, req, origin) {
  const mime = String(req.mime || ''), data = String(req.data || '');
  if (!UPLOAD_TYPES.test(mime)) throw fail('사진 · PDF · 엑셀 · 파워포인트만 올릴 수 있습니다');
  if (!data.length) throw fail('빈 파일');
  if (b64Bytes(data) > UPLOAD_MAX) throw fail('10MB 이하만 올릴 수 있습니다');
  const ext = (String(req.name || '').match(/\.[A-Za-z0-9]{1,5}$/) || [''])[0];
  const name = [cleanName(req.date), cleanName(req.org) || '단체', cleanName(req.kind) || '서류'].filter(String).join(' ') + ext;
  const id = 'f' + rand(16);
  await saveFile(env, id, 'doc', name, mime, data, req.who && req.who.name);
  return { id, name, url: origin + '/file/' + id, at: iso() };
}
async function mentImgPut(env, req) {
  const mime = String(req.mime || ''), data = String(req.data || '');
  if (!/^image\/(jpeg|png|gif|webp)$/.test(mime)) throw fail('사진만 올릴 수 있습니다');
  if (!data.length) throw fail('빈 파일');
  if (b64Bytes(data) > MENT_MAX) throw fail('5MB 이하만 올릴 수 있습니다');
  const name = cleanName(req.name || '멘트 이미지') || '멘트 이미지', id = 'm' + rand(16);
  await saveFile(env, id, 'ment', name, mime, data, req.who && req.who.name);
  return { id, name, at: iso() };
}
async function mentImgGet(env, id) {
  if (!id) throw fail('no_id');
  const f = await readFile(env, id);
  if (!f || f.kind !== 'ment') throw fail('not_allowed');   // 멘트 이미지만 (단체 서류는 돌려주지 않음)
  return { id, mime: f.mime, data: f.data };
}

// ---------- 관리자 사이트(admin.sayuwon.com) 자동 가져오기 ----------
//  - 사담 런치1부 · 2부 · 디너, 몽몽마방 사유의 밥상: 날짜별 정원 · 현재 인원 · 팀 수 → kv 'admin' (JSON)
//  - BIG_TEAM 명 이상 예약 → calls 에 「자동 등록 · 전화 필요」로 한 줄씩 (관리자 예약번호 adm… 로 한 번만)
function slotOf(name) {
  name = String(name || '');
  if (/사담\s*런치\s*1부/.test(name)) return 'L1';
  if (/사담\s*런치\s*2부/.test(name)) return 'L2';
  if (/사담\s*디너/.test(name)) return 'D';
  if (/사유의\s*밥상/.test(name) && !/단체/.test(name)) return 'MB';
  return '';
}
async function syncAdmin(env) {
  if (!env.ADMIN_ID || !env.ADMIN_PW) throw fail('ADMIN_ID · ADMIN_PW 비밀 값이 없습니다');
  const lr = await fetch(ADMIN_API + '/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ user_id: env.ADMIN_ID, password: env.ADMIN_PW }) });
  let lb = {}; try { lb = await lr.json(); } catch (x) { lb = {}; }
  if (lr.status !== 200 || !lb.access_token) throw fail('관리자 로그인 실패 (' + lr.status + ') ' + (lb.message || ''));
  const get = async path => { const r = await fetch(ADMIN_API + path, { headers: { Cookie: 'admin_access_token=' + lb.access_token } });
    if (r.status !== 200) throw fail('관리자 조회 실패 ' + path + ' (' + r.status + ') ' + (await r.text()).slice(0, 120)); return r.json(); };
  // 1) 사담 · 마방 현황: 이번 달부터 4개월
  const k = kstDate(), days = {};
  for (let i = 0; i < 4; i++) {
    const m = new Date(Date.UTC(k.getUTCFullYear(), k.getUTCMonth() + i, 1)), ym = m.toISOString().slice(0, 7).replace('-', '');
    (await get('/admin/product/sales-schedule/product/' + ym + '?search=')).forEach(p => {
      const slot = slotOf(p.name); if (!slot || !p.yyyymmdd) return;
      const d = String(p.yyyymmdd).replace(/(\d{4})(\d{2})(\d{2})/, '$1-$2-$3');
      (days[d] = days[d] || {})[slot] = { cur: p.current_confirm != null ? p.current_confirm : p.current, max: p.max_capacity, team: p.team_current, teamMax: p.team_max_capacity, close: p.close === 'Y' ? 1 : 0 };
    });
  }
  // 2) 15명 이상 예약 → calls 에 없으면 추가
  const list = await get('/admin/reservation/reservations?from_date=' + kstYmd() + '&to_date=' + kstYmd(Date.now() + LOOKAHEAD_DAYS * 864e5) + '&search=&product_gubun=&reservation_status=0');
  const big = list.filter(r => Number(r.all_cnt) >= BIG_TEAM), have = {};
  (await rows(env, "SELECT id FROM calls WHERE id>='adm' AND id<'adn'")).forEach(r => { have[r.id] = true; });
  let added = 0;
  for (const r of big) {
    const id = 'adm' + r.seq; if (have[id] || !ID_OK.test(id)) continue;
    const cnt = String(r.all_cnt), slot = slotOf(r.product_name);
    await put(env, { id, saved: iso(), takenBy: '자동', callType: '단체예약', summary: '자동 등록 · 전화 필요 · ' + (r.product_name || ''),
      date: r.visit_date || '', people: cnt, contact: r.member_name || '', phone: r.phone_number || '',
      sadam1: slot === 'L1' ? cnt : '', sadam2: slot === 'L2' ? cnt : '', sadamD: slot === 'D' ? cnt : '', mabangL: slot === 'MB' ? cnt : '',
      note: '관리자 예약 ' + (r.number || r.seq) + ' · ' + (r.product_name || '') + ' · ' + (r.visitor_cnt || cnt + '명') +
        ' · 결제 ' + (r.payment_amount != null ? Number(r.payment_amount).toLocaleString('en-US') + '원' : '-') + ' · ' + (r.reservation_type_name || '') });
    have[id] = true; added++;
  }
  await kvSet(env, 'admin', JSON.stringify({ updated: iso(), days }));
  return { sadamDays: Object.keys(days).length, big: big.length, added };
}

// ---------- 자료 옮기기 (구글 시트 → 여기 · 한 번만): MIGRATE_KEY 비밀 값이 있어야 하고 요청의 mkey 가 같아야 함 ----------
//  수정 일시 · 삭제 표시를 그대로 둔 채 넣음 (put 은 수정 일시를 지금으로 바꾸므로 쓰지 않음). 여러 번 보내도 같은 결과
async function importData(env, req) {
  if (!env.MIGRATE_KEY || String(req.mkey || '') !== env.MIGRATE_KEY) throw fail('bad_key');
  const out = { calls: 0, members: 0, quotereq: 0, files: 0, quoteHistory: 0, catalog: 0, skipped: [] };
  const batch = async stmts => { for (let i = 0; i < stmts.length; i += 40) await env.DB.batch(stmts.slice(i, i + 40)); };
  const cs = (req.calls || []).filter(x => { const ok = x && ID_OK.test(String(x.id || '')); if (!ok) out.skipped.push(String((x && x.id) || '(id 없음)')); return ok; }).map(x => putStmt(env, rowOf(x)));
  await batch(cs); out.calls = cs.length;
  if (Array.isArray(req.members)) {
    await ensureMemberPhone(env);
    const have = {}; (await rows(env, 'SELECT emp FROM members')).forEach(m => { have[normEmp(m.emp)] = true; });
    const ms = req.members.filter(m => m && m.name && m.emp && !have[normEmp(m.emp)]).map(m => q(env, "INSERT INTO members (emp, name, phone, added, \"by\", deleted) VALUES (?, ?, ?, ?, ?, '')", String(m.emp), String(m.name), memPhone(m.phone), String(m.added || ''), String(m.by || '')));
    await batch(ms); out.members = ms.length; if (ms.length) await memChanged(env);
  }
  const qs = (req.quotereq || []).filter(o => o && o.id).map(o => q(env, 'INSERT INTO quotereq (' + QR_COLS + ') VALUES (' + QR_KEYS.map((k, i) => '?' + (i + 1)).join(',') + ') ON CONFLICT(id) DO UPDATE SET ' + QR_KEYS.slice(1).map((k, i) => '"' + k + '"=?' + (i + 2)).join(','), ...QR_KEYS.map(k => String(o[k] == null ? '' : o[k]))));
  await batch(qs); out.quotereq = qs.length;
  for (const f of (req.files || [])) { if (!f || !f.id || !f.data) continue; await saveFile(env, String(f.id), ['doc', 'manual'].includes(f.kind) ? f.kind : 'ment', String(f.name || ''), String(f.mime || ''), String(f.data), '이관'); out.files++; }
  if (req.admin) await kvSet(env, 'admin', JSON.stringify(req.admin));
  if (Array.isArray(req.clergy) && req.clergy.length) {   // 무료입장 명부 (백업에서 되살리기 · 줄 그대로 · replace 면 같은 id 를 덮어씀)
    await ensureClergy(env);
    const C = ['id', 'visit_date', 'org', 'name', 'pos', 'phone', 'note', 'turn', 'who', 'added', 'by', 'updated', 'deleted'];
    const list = req.clergy.filter(r => r && r.id).map(r => Object.fromEntries(C.map(k => [k, String(r[k] == null ? '' : r[k])])));
    await q(env, 'INSERT OR ' + (req.replace ? 'REPLACE' : 'IGNORE') + ' INTO clergy (' + C.map(k => '"' + k + '"').join(',') + ') SELECT ' + C.map(k => "json_extract(value,'$." + k + "')").join(',') + ' FROM json_each(?)', JSON.stringify(list)).run();
    await kvSet(env, 'clergy_moved', '1'); out.clergy = list.length;
  }
  // 홍보 기자 리스트 · 고객 응대 매뉴얼 (2026-11-25 · 되살리기에 빠져 있던 것): export 가 준 줄 그대로 (수정 일시 · 지운 표시 유지) · replace 면 같은 id 를 덮어쓰고 아니면 없는 id 만
  for (const [t, ens] of [['press', ensurePress], ['manual', ensureManual]]) {
    const list = (Array.isArray(req[t]) ? req[t] : []).filter(r => r && r.id).map(r => Object.fromEntries(MIRROR[t].map(k => [k, k === 'ord' ? Number(r.ord) || 0 : k === 'data' ? (typeof r.data === 'string' ? r.data : JSON.stringify(r.data || {})) : String(r[k] == null ? '' : r[k])])));
    if (!list.length) continue;
    await ens(env);
    await q(env, 'INSERT OR ' + (req.replace ? 'REPLACE' : 'IGNORE') + ' INTO ' + t + ' (' + MIRROR[t].map(k => '"' + k + '"').join(',') + ') SELECT ' + MIRROR[t].map(k => "json_extract(value,'$." + k + "')").join(',') + ' FROM json_each(?)', JSON.stringify(list)).run();
    out[t] = list.length;
  }
  // 견적서 서버 자료: 발급 내역은 없는 id 만 더함 (있는 줄은 그대로 — 새 서버에서 한 발급 취소를 지우지 않게) · 품목 목록은 새 서버에 아직 없을 때만
  //   replace:true (tools/restore.html 의 「백업 때 모습으로 덮어쓰기」) 이면 발급 내역 · 품목 목록도 받은 것으로 바꿈
  const hs = (req.quoteHistory || []).filter(h => h && h.id).map(h => req.replace
    ? q(env, 'INSERT INTO quote_history (id, at, data) VALUES (?1, ?2, ?3) ON CONFLICT(id) DO UPDATE SET at=?2, data=?3', String(h.id), String(h.at || ''), JSON.stringify(h)) : histStmt(env, h));   // 있는 줄은 자리(순서)를 지킨 채 내용만 바꿈
  await batch(hs); out.quoteHistory = hs.length;
  if (req.catalog && (req.replace || !(await kvGet(env, 'catalog')))) { await kvSet(env, 'catalog', JSON.stringify(req.catalog)); out.catalog = 1; }
  return out;
}

// ---------- 테스트 DB 를 배포 DB 와 똑같이 만들기 (2026-11-25 · tools/test-start.ps1 · docs 45절) ----------
//  비밀 값 TEST_SYNC_KEY 가 있는 서버에서만 됨 — 이 값은 테스트 서버(sayuwon-api-test)에만 넣음. 배포 서버에는 절대 넣지 않음 (넣지 않으면 이 동작은 늘 bad_key → 배포 DB 는 지워질 수 없음)
//  mirror {key, step:'begin'} 모든 표를 비움 → {key, table, rows:[export 가 준 줄 그대로]} 넣은 순서대로 넣음 → {key, step:'done'} 화면에 알리고 표마다 줄 수를 돌려줌
const MIRROR = { members: ['emp', 'name', 'phone', 'added', 'by', 'deleted'], calls: ['id', 'call_type', 'visit_date', 'updated', 'deleted', 'data'], quotereq: QR_KEYS, quote_history: ['id', 'at', 'data'],
  files: ['id', 'kind', 'name', 'mime', 'size', 'at', 'by'], file_chunks: ['id', 'n', 'data'], press: ['id', 'list', 'cat', 'media', 'name', 'pos', 'phone', 'email', 'memo', 'ord', 'updated', 'by', 'deleted', 'beat', 'beatsrc', 'arts', 'upd', 'star', 'kind'],
  manual: ['id', 'kind', 'cat', 'title', 'start', 'end', 'ord', 'data', 'updated', 'by', 'deleted'], clergy: ['id', 'visit_date', 'org', 'name', 'pos', 'phone', 'note', 'turn', 'who', 'added', 'by', 'updated', 'deleted'], kv: ['k', 'v'] };
async function mirror(env, req) {
  if (!env.TEST_SYNC_KEY || String(req.key || '') !== env.TEST_SYNC_KEY) throw fail('bad_key');
  await ensureMemberPhone(env); await ensureClergy(env); await ensurePress(env); await ensureManual(env);
  const names = Object.keys(MIRROR);
  if (req.step === 'begin') { await env.DB.batch(names.map(t => q(env, 'DELETE FROM ' + t + (t === 'kv' ? " WHERE k NOT LIKE 'fail:%'" : ''))).concat(q(env, 'DELETE FROM locks'))); memCache = null; return { wiped: names }; }   // 한 묶음(트랜잭션)
  if (req.step === 'done') { await bumpRev(env); await memChanged(env);
    return { counts: await q(env, 'SELECT ' + names.map(t => '(SELECT count(*) FROM ' + t + (t === 'kv' ? " WHERE k NOT LIKE 'fail:%' AND k<>'qr_rate' AND k<>'rev' AND k<>'cachev'" : '') + ') AS ' + t).join(', ')).first() }; }
  const t = String(req.table || ''), cols = MIRROR[t]; if (!cols) throw fail('bad_table');
  const list = (Array.isArray(req.rows) ? req.rows : []).filter(Boolean); if (!list.length) return { table: t, rows: 0 };
  list.forEach(r => cols.forEach(k => { if (r[k] == null) r[k] = ''; }));   // 예전 서버가 준 줄에 없는 새 칸(기자 리스트 beat 등)은 빈 값으로 (2026-12-05)
  const C = cols.map(k => '"' + k + '"').join(',');
  // 줄이 적으면(큰 파일 조각 등) 값을 그대로 묶고, 많으면 한 문장으로 (D1 은 요청 하나에 쿼리 50번 · 값 하나 2MB 까지 — 보내는 쪽이 한 번에 0.7MB 아래로 끊어 보냄)
  if (list.length <= 5) await env.DB.batch(list.map(r => q(env, 'INSERT OR REPLACE INTO ' + t + ' (' + C + ') VALUES (' + cols.map(() => '?').join(',') + ')', ...cols.map(k => r[k] == null ? '' : r[k]))));
  else await q(env, 'INSERT OR REPLACE INTO ' + t + ' (' + C + ') SELECT ' + cols.map(k => "json_extract(value,'$." + k + "')").join(',') + ' FROM json_each(?)', JSON.stringify(list)).run();
  return { table: t, rows: list.length };
}

// ---------- 홍보 기자 리스트 (press · 2026-11-24 · press.html) ----------
//  한 줄 = 기자 한 명 (리스트 · 구분 · 매체 · 이름 · 직위/소속 · 휴대폰 · 이메일 · 메모). 개인 연락처이므로 로그인한 사람만 · 화면 코드(GitHub)에는 넣지 않음
//  pressList → {items:[…]} 지워지지 않은 줄 전체 · pressSave {rows} 있으면 고치고 없으면 더함(id) · pressDel {ids} 지운 표시 · 모두 바꾸면 rev 를 올려 다른 화면이 바로 받음
const PRESS_COLS = ['id', 'list', 'cat', 'media', 'name', 'pos', 'phone', 'email', 'memo', 'ord'];
let pressReady = false;
async function ensurePress(env) {
  if (pressReady) return;
  await env.DB.batch([
    q(env, "CREATE TABLE IF NOT EXISTS press (id TEXT PRIMARY KEY, list TEXT NOT NULL DEFAULT '', cat TEXT NOT NULL DEFAULT '', media TEXT NOT NULL DEFAULT '', name TEXT NOT NULL DEFAULT '', pos TEXT NOT NULL DEFAULT '', phone TEXT NOT NULL DEFAULT '', email TEXT NOT NULL DEFAULT '', memo TEXT NOT NULL DEFAULT '', ord REAL NOT NULL DEFAULT 0, updated TEXT NOT NULL DEFAULT '', \"by\" TEXT NOT NULL DEFAULT '', deleted TEXT NOT NULL DEFAULT '')"),
    q(env, 'CREATE INDEX IF NOT EXISTS press_list ON press(list)'),
  ]);
  for (const c of ['beat', 'beatsrc', 'arts', 'upd', 'star', 'kind']) { try { await q(env, 'ALTER TABLE press ADD COLUMN ' + c + " TEXT NOT NULL DEFAULT ''").run(); } catch (x) { /* 이미 있음 */ } }   // 기사 구분(「A, B」) · 근거 기사 주소(줄마다 하나) — 2026-12-05 · 사유원 기사 목록(arts · JSON 글자 [{u 주소, t 제목, m 매체, d 날짜, src 어떻게 들어왔는지}]) — 2026-12-07 · 수정일(upd · 그 기자 정보를 마지막으로 고친 날 YYYY-MM-DD · 빈 값 = 미정) — 2026-12-15
  pressReady = true;
}
const PRESS_JSON = "json_object('id',id,'list',list,'cat',cat,'media',media,'name',name,'pos',pos,'phone',phone,'email',email,'memo',memo,'beat',beat,'beatsrc',beatsrc,'arts',arts,'upd',upd,'star',star,'kind',kind,'ord',ord,'updated',updated,'by',\"by\")";
async function pressList(env) {
  const r = await q(env, "SELECT json_group_array(" + PRESS_JSON + ") AS j FROM (SELECT * FROM press WHERE deleted='' ORDER BY ord, rowid)").first();
  return { __raw: '{"ok":true,"items":' + ((r && r.j) || '[]') + ',"api":10}' };
}
async function pressSave(env, req) {
  const by = clT(req.who && req.who.name, 20), now = iso(), t = (v, n) => String(v == null ? '' : v).replace(/\r\n?/g, '\n').trim().slice(0, n);
  const list = (Array.isArray(req.rows) ? req.rows : []).slice(0, 3000).map((r, i) => ({ id: /^[a-z0-9]{4,40}$/.test(String(r.id || '')) ? String(r.id) : 'p' + rand(6) + i.toString(36),
    list: t(r.list, 80), cat: t(r.cat, 40), media: t(r.media, 80), name: t(r.name, 60), pos: t(r.pos, 120), phone: t(r.phone, 40), email: t(r.email, 120), memo: t(r.memo, 10000), ord: Number(r.ord) || 0, updated: now, by,
    hb: r.beat == null ? 0 : 1, beat: t(r.beat, 120), beatsrc: t(r.beatsrc, 2000), ha: r.arts == null ? 0 : 1, arts: pressArts(r.arts), hu: r.upd == null ? 0 : 1, upd: /^\d{4}-\d{2}-\d{2}$/.test(String(r.upd || '')) ? String(r.upd) : '',
    hk: r.kind == null ? 0 : 1, kind: ['기자', '팀메일'].includes(String(r.kind || '').trim()) ? String(r.kind).trim() : '' }));   // 구분 (2026-12-31 · api 132): '기자' · '팀메일' · '' = 아직 안 정함(화면이 이름 · 직위로 짐작) · 보낸 줄만 바꿈
  if (!list.length) return [];
  // 수정일(upd)은 서버가 적는다 (2026-12-15 · api 43 · 운영팀 「앞으로 수정일이 계속 기록되도록」): 새 줄 · 내용(구분 · 매체 · 이름 · 직위 · 연락처 · 메모 · 명단 · 기사 구분 · 사유원 기사)이 바뀐 줄 = 오늘(한국 날짜) · 순서만 바뀐 줄 · 그대로인 줄 = 그대로
  //   화면이 보낸 upd 는 쓰지 않음 — 관리자가 fillUpd:1 로 보낸 줄만 그 값(처음 자료 채워 넣기 · 저장소 밖 스크립트 · 빈 값은 그대로 둠)
  const fill = !!req.fillUpd, today = kstYmd(), old = new Map(); if (fill && !(await pressAdm(env, req.who && (req.who.acct || req.who.name)))) throw fail('not_admin');   // 관리자가 아니면 아무것도 바꾸지 않고 거절
  for (const o of (await q(env, "SELECT id, list, cat, media, name, pos, phone, email, memo, beat, beatsrc, arts, kind, deleted FROM press WHERE id IN (SELECT json_extract(value,'$.id') FROM json_each(?1))", JSON.stringify(list.map(r => ({ id: r.id })))).all()).results || []) old.set(o.id, o);
  for (const r of list) { const o = old.get(r.id);
    const ch = !o || !!o.deleted || ['list', 'cat', 'media', 'name', 'pos', 'phone', 'email', 'memo'].some(k => String(o[k] || '') !== r[k]) || (r.hb && (String(o.beat || '') !== r.beat || String(o.beatsrc || '') !== r.beatsrc)) || (r.ha && String(o.arts || '') !== r.arts) || (r.hk && String(o.kind || '') !== r.kind);
    if (fill && r.hu) { r.hu = r.upd ? 1 : 0; } else { r.hu = ch ? 1 : 0; r.upd = today; } }
  // 한 문장으로 (D1 은 요청 하나에 쿼리 50번까지): 있으면 고치고 없으면 더함
  await q(env, 'INSERT INTO press (id, list, cat, media, name, pos, phone, email, memo, ord, updated, "by", deleted) SELECT ' + ['id','list','cat','media','name','pos','phone','email','memo','ord','updated','by'].map(k => "json_extract(value,'$." + k + "')").join(',') + ", '' FROM json_each(?1) WHERE true "
    + 'ON CONFLICT(id) DO UPDATE SET list=excluded.list, cat=excluded.cat, media=excluded.media, name=excluded.name, pos=excluded.pos, phone=excluded.phone, email=excluded.email, memo=excluded.memo, ord=excluded.ord, updated=excluded.updated, "by"=excluded."by", deleted=\'\'', JSON.stringify(list)).run();
  // 기사 구분은 보낸 줄만 바꿈 — beat 를 모르는 예전 화면이 저장해도 지워지지 않게 (2026-12-05)
  if (list.some(r => r.hb)) await q(env, "UPDATE press SET beat=(SELECT json_extract(value,'$.beat') FROM json_each(?1) WHERE json_extract(value,'$.id')=press.id), "
    + "beatsrc=(SELECT json_extract(value,'$.beatsrc') FROM json_each(?1) WHERE json_extract(value,'$.id')=press.id) WHERE id IN (SELECT json_extract(value,'$.id') FROM json_each(?1) WHERE json_extract(value,'$.hb')=1)", JSON.stringify(list)).run();
  // 사유원 기사 목록도 보낸 줄만 바꿈 — arts 를 모르는 예전 화면이 저장해도 지워지지 않게 (2026-12-07)
  if (list.some(r => r.ha)) await q(env, "UPDATE press SET arts=(SELECT json_extract(value,'$.arts') FROM json_each(?1) WHERE json_extract(value,'$.id')=press.id) "
    + "WHERE id IN (SELECT json_extract(value,'$.id') FROM json_each(?1) WHERE json_extract(value,'$.ha')=1)", JSON.stringify(list)).run();
  // 구분(기자 · 팀메일)도 보낸 줄만 바꿈 — kind 를 모르는 예전 화면이 저장해도 지워지지 않게 (2026-12-31 · api 132)
  if (list.some(r => r.hk)) await q(env, "UPDATE press SET kind=(SELECT json_extract(value,'$.kind') FROM json_each(?1) WHERE json_extract(value,'$.id')=press.id) "
    + "WHERE id IN (SELECT json_extract(value,'$.id') FROM json_each(?1) WHERE json_extract(value,'$.hk')=1)", JSON.stringify(list)).run();
  // 수정일은 위에서 정한 줄만 바꿈(hu) — 바뀐 줄 = 오늘 · 관리자 채워 넣기 = 보낸 값 (2026-12-15 · api 43)
  if (list.some(r => r.hu)) await q(env, "UPDATE press SET upd=(SELECT json_extract(value,'$.upd') FROM json_each(?1) WHERE json_extract(value,'$.id')=press.id) "
    + "WHERE id IN (SELECT json_extract(value,'$.id') FROM json_each(?1) WHERE json_extract(value,'$.hu')=1)", JSON.stringify(list)).run();
  return list.map(r => r.id);
}
// 관리자인가 (멤버관리 teamdb 의 admins · 화면 SY_TEAM.admin 과 같은 자료) — 수정일 채워 넣기(fillUpd)에만 씀
async function pressAdm(env, name) { if (!name) return false; try { const o = await getItem(env, 'teamdb'); const h = o && !o.deleted ? JSON.parse(o.history || 'null') : null; return !!(h && h.admins && typeof h.admins === 'object' && h.admins[name]); } catch (x) { return false; } }
// 사유원 기사 목록을 다듬음: 주소(http · https)가 있는 것만 · 같은 주소는 한 번 · 200건까지 · 글자 수 자름 → JSON 글자 (없으면 빈 글자)
function pressArts(v) {
  let a = v; if (typeof a === 'string') { try { a = JSON.parse(a || '[]'); } catch (x) { a = []; } }
  const c = (x, n) => String(x == null ? '' : x).replace(/\s+/g, ' ').trim().slice(0, n), seen = new Set(), out = [];
  for (const x of (Array.isArray(a) ? a : [])) { if (!x) continue; const u = c(x.u, 600); if (!/^https?:\/\/\S+$/.test(u) || seen.has(u)) continue; seen.add(u);
    out.push({ u, t: c(x.t, 200), m: c(x.m, 80), d: /^\d{4}-\d{2}-\d{2}$/.test(String(x.d || '')) ? String(x.d) : '', src: c(x.src, 20) }); if (out.length >= 200) break; }
  return out.length ? JSON.stringify(out) : '';
}
// 별표 (2026-12-29 · api 126 · 운영팀 「자주 소통하는 기자에게는 별표」): 한 줄의 star 만 켜고 끔 — pressSave 는 star 를 건드리지 않음(예전 화면이 저장해도 지워지지 않게 · 철칙 12) · 수정일(upd)은 그대로
// 기자 구분 검토 (2026-12-30 · api 127 · 운영팀 「근거기사 업데이트로 기자 구분이 바뀌는 사람을 검토 · 6개월에 한 번 · 공통 업무에」)
//  kv pressreview = {req 화면의 「전체 검토」 요청 {at, by} 또는 null · run 마지막 검토 {at, by, n 살펴본 기자 수} · items 바뀌는 기자만 [{id, from 그때 구분, to 제안, why 근거 한 줄, src 근거 기사 주소(줄바꿈 · 5개까지), st ''|ok|no, sby, sat}]}
//  검토는 이 PC 의 Claude 가 기사를 찾아 읽고 tools/press-review.ps1 → pressReviewPut(관리자만 · 앞의 결과를 통째로 바꿈) · 화면은 줄마다 바꾸기 / 그대로 → pressReviewSet
//  바꾸기 = 그 기자의 beat · beatsrc 만 바꿈 · 수정일(upd)은 그대로(검토로 바꾼 것은 수정으로 치지 않음 · 운영팀 「정리는 수정으로 보면 안 돼」)
const PR_KEY = 'pressreview';
async function prLoad(env) { let o = null; try { o = JSON.parse((await kvGet(env, PR_KEY)) || 'null'); } catch (e) { o = null; } return o && Array.isArray(o.items) ? o : { req: null, run: null, items: [] }; }
function prView(o, full) { return { ok: true, api: 131, req: o.req || null, run: o.run || null, srun: o.srun || null, crun: o.crun || null, n: o.items.filter(x => !x.st).length, ...(full ? { items: o.items } : {}) }; }
const prSrc = v => [...new Set(String(v == null ? '' : v).split(/\s+/).filter(u => /^https?:\/\/\S+$/.test(u) && u.length <= 600))].slice(0, 5).join('\n');
async function pressReviewReq(env, req) { const o = await prLoad(env); o.req = req.off ? null : { at: iso(), by: clT(req.who && req.who.name, 20), ...(req.mode === 'nosrc' ? { mode: 'nosrc' } : {}) }; await kvSet(env, PR_KEY, JSON.stringify(o)); return o; }   // mode 'nosrc' = 근거 기사 없는 기자만 (api 128 · 없으면 전체)
async function pressReviewPut(env, req) {
  if (!(await pressAdm(env, req.who && (req.who.acct || req.who.name)))) throw fail('not_admin');   // 검토 결과는 관리자만 넣음 (이 PC 의 도구가 관리자 로그인으로)
  const nosrc = req.mode === 'nosrc', catm = req.mode === 'cat', by = clT(req.who && req.who.name, 20), at = iso();   // nosrc = 근거 기사 없는 기자만 살펴본 것 (api 128) — 앞 결과에 더하고 마지막 전체 검토(run)는 그대로 · cat = 매체 구분 AI 대기 기자만 (api 131 · 같은 방식 · crun)
  //  cto = 매체 구분 제안 (api 131 · 2026-12-31 · 매체 구분이 빈 기자만 — 「바꾸기」 때도 빈 칸일 때만 채움) · to 가 비면 기자 구분은 그대로(매체 구분만 제안)
  const seen = new Set(), items = (Array.isArray(req.items) ? req.items : []).slice(0, 3000).map(x => ({ id: String((x && x.id) || ''), from: clT(x && x.from, 120), to: clT(x && x.to, 120), why: clT(x && x.why, 300), src: prSrc(x && x.src), ...(x && x.cto ? { cto: clT(x.cto, 40) } : {}), st: '' }))
    .filter(x => /^[a-z0-9]{4,40}$/.test(x.id) && ((x.to && x.to !== x.from) || x.cto) && !seen.has(x.id) && seen.add(x.id));
  //  근거 기사만 바뀌는 기자(구분은 그대로 · api 128 · 운영팀 「검토 없이 바로 · 새 기사로 바꿈」) = 바로 beatsrc 를 새 기사로 · 수정일(upd)은 그대로 · 구분이 바뀌는 기자는 위 items 로(「바꾸기」 때 근거도 함께)
  const sseen = new Set(), srcs = (Array.isArray(req.srcs) ? req.srcs : []).slice(0, 3000).map(x => ({ id: String((x && x.id) || ''), beatsrc: prSrc(x && x.src) }))
    .filter(x => /^[a-z0-9]{4,40}$/.test(x.id) && x.beatsrc && !seen.has(x.id) && !sseen.has(x.id) && sseen.add(x.id));
  let sn = 0;
  if (srcs.length) { const r = await q(env, "UPDATE press SET beatsrc=(SELECT json_extract(value,'$.beatsrc') FROM json_each(?1) WHERE json_extract(value,'$.id')=press.id) "
    + "WHERE deleted='' AND id IN (SELECT json_extract(value,'$.id') FROM json_each(?1))", JSON.stringify(srcs)).run(); sn = (r.meta && r.meta.changes) || 0; }
  const old = await prLoad(env), stat = { at, by, n: Math.max(Number(req.n) || 0, items.length), src: sn };
  const o = nosrc ? { req: old.req && old.req.mode === 'nosrc' ? null : old.req, run: old.run, srun: stat, crun: old.crun || null, items: [...old.items.filter(x => !seen.has(x.id)), ...items] }
    : catm ? { req: old.req, run: old.run, srun: old.srun || null, crun: stat, items: [...old.items.filter(x => !seen.has(x.id)), ...items] }
    : { req: null, run: stat, srun: old.srun || null, crun: old.crun || null, items };
  await kvSet(env, PR_KEY, JSON.stringify(o)); return o;
}
async function pressReviewSet(env, req) {
  const ids = k => new Set((Array.isArray(req[k]) ? req[k] : []).map(String)), ok = ids('ok'), no = ids('no'), back = ids('back'), o = await prLoad(env), by = clT(req.who && req.who.name, 20), at = iso();
  const put = o.items.filter(x => !x.st && ok.has(x.id)).map(x => ({ id: x.id, beat: x.to || '', beatsrc: x.src, cat: x.cto || '' }));   // 빈 beat = 기자 구분 그대로 · cat 은 지금 빈 칸일 때만 (api 131)
  if (put.length) await q(env, "UPDATE press SET beat=COALESCE(NULLIF((SELECT json_extract(value,'$.beat') FROM json_each(?1) WHERE json_extract(value,'$.id')=press.id), ''), beat), "
    + "cat=CASE WHEN TRIM(COALESCE(cat,''))='' THEN COALESCE((SELECT json_extract(value,'$.cat') FROM json_each(?1) WHERE json_extract(value,'$.id')=press.id), '') ELSE cat END, "
    + "beatsrc=COALESCE(NULLIF((SELECT json_extract(value,'$.beatsrc') FROM json_each(?1) WHERE json_extract(value,'$.id')=press.id), ''), beatsrc) "
    + "WHERE deleted='' AND id IN (SELECT json_extract(value,'$.id') FROM json_each(?1))", JSON.stringify(put)).run();
  o.items.forEach(x => { if (!x.st && ok.has(x.id)) Object.assign(x, { st: 'ok', sby: by, sat: at }); else if (!x.st && no.has(x.id)) Object.assign(x, { st: 'no', sby: by, sat: at }); else if (x.st === 'no' && back.has(x.id)) Object.assign(x, { st: '', sby: '', sat: '' }); });
  await kvSet(env, PR_KEY, JSON.stringify(o)); return { o, changed: put.length };
}async function pressStar(env, req) {
  const id = String(req.id || ''); if (!/^[a-z0-9]{4,40}$/.test(id)) throw fail('bad_id');
  const r = await q(env, "UPDATE press SET star=?1 WHERE id=?2 AND deleted=''", req.on ? '1' : '', id).run();
  if (!((r.meta && r.meta.changes) || 0)) throw fail('not_found');
}
async function pressDel(env, req) {
  const ids = (Array.isArray(req.ids) ? req.ids : []).map(String).filter(x => /^[a-z0-9]{4,40}$/.test(x)).slice(0, 3000);
  if (!ids.length) return 0;
  const r = await q(env, "UPDATE press SET deleted=?1, updated=?2 WHERE deleted='' AND id IN (SELECT value FROM json_each(?3))", kstStamp() + ' ' + clT(req.who && req.who.name, 20), iso(), JSON.stringify(ids)).run();
  return (r.meta && r.meta.changes) || 0;
}
// 삭제된 기자 목록 · 되살리기 (2026-12-28 · api 111 · press.html 「삭제된 기자」 · 철칙 2 — 줄은 그대로 · 지운 표시만 걷음)
async function pressDeleted(env) {
  const r = await q(env, "SELECT json_group_array(json_object('id',id,'media',media,'name',name,'pos',pos,'cat',cat,'deleted',deleted)) AS j FROM (SELECT * FROM press WHERE deleted<>'' ORDER BY deleted DESC LIMIT 3000)").first();
  return { __raw: '{"ok":true,"items":' + ((r && r.j) || '[]') + ',"api":10}' };
}
async function pressRestore(env, req) {
  const ids = (Array.isArray(req.ids) ? req.ids : []).map(String).filter(x => /^[a-z0-9]{4,40}$/.test(x)).slice(0, 3000);
  if (!ids.length) return 0;
  const r = await q(env, "UPDATE press SET deleted='', updated=?1, \"by\"=?2 WHERE deleted<>'' AND id IN (SELECT value FROM json_each(?3))", iso(), clT(req.who && req.who.name, 20), JSON.stringify(ids)).run();
  return (r.meta && r.meta.changes) || 0;
}

// ---------- 새 사유원 기사 찾기 (2026-12-07 · press.html 「새 기사」 · 하루 한 번) ----------
//  인터넷 뉴스 검색에서 「사유원」 기사를 찾아 후보로 쌓아 둠 → 직원이 기사를 보고 「추가」(그 기자의 사유원 기사 목록 arts 에 · 화면이 pressSave 로) 또는 「아님」(다시 안 뜸)
//  찾는 곳: 구글 뉴스 RSS(열쇠 없음 · 제목 · 매체 · 날짜 · 원문 주소와 기자 이름은 안 줌) + 네이버 뉴스 검색(비밀 값 NAVER_ID · NAVER_SECRET 이 있을 때만 · 원문 주소를 줌 → 원문에서 기자 이름을 읽어 봄)
//  보내는 것은 검색어 「사유원」뿐 (기자 · 고객 자료를 바깥에 보내지 않음) · 받은 글은 자료로만(글자만 뽑아 저장 · 화면은 SY.esc 로 보임)
//  쌓는 곳: kv 의 pressnews 한 줄 = {day 마지막으로 찾은 날(한국), at, err, items:[{id, u 주소, t 제목, m 매체, d 기사 날짜, by 읽어 낸 기자 이름, src google|naver, found 찾은 날, st ''(새것)|add|no|del, pid 붙인 기자, sby, sat}]}
//  del = 「사유원 기사」 화면의 「폐기하기」(2026-12-15 · api 42): 줄은 지우지 않고 표시만(sby · sat = 누가 · 언제) · 어느 목록에도 보내지 않음(pnView) · 그대로 남아 있어 같은 기사가 다시 들어와도 또 올라오지 않음(pnMerge)
//  같은 기사는 제목으로 가림(구글 · 네이버 주소가 달라서) · 이미 어느 기자의 arts 에 있는 주소도 뺌 · 「아님」도 지우지 않고 표시만 · 1500건이 넘으면 처리한 것 중 오래된 것부터 뺌
//  도는 때: 이 PC 의 작업 스케줄러가 하루 한 번 tools/news.ps1(구글 뉴스 RSS → pressNewsPut) · 네이버 열쇠가 있으면 서버도 Cron(scheduled · 한국 07시 뒤 그날 처음) · 화면이 pressNewsScan 을 부를 때
const PN_KEY = 'pressnews', PN_Q = '사유원';
const PN_ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', middot: '·', hellip: '…', lsquo: '\u2018', rsquo: '\u2019', ldquo: '\u201c', rdquo: '\u201d', ndash: '–', mdash: '—', copy: '©', reg: '®', trade: '™', bull: '•', laquo: '«', raquo: '»', lsaquo: '‹', rsaquo: '›', times: '×', deg: '°', sdot: '⋅', prime: '′', hyphen: '-' };   // 읽기 화면에 &hellip; 같은 글자가 그대로 보이던 것 (api 63 · 2026-12-17)
const pnText1 = s => String(s == null ? '' : s).replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]*>/g, '').replace(/&([a-z]+);/g, (m, k) => PN_ENT[k] || m).replace(/&#(\d+);/g, (m, n) => String.fromCharCode(+n)).replace(/&#x([0-9a-f]+);/gi, (m, n) => String.fromCharCode(parseInt(n, 16)));
const pnText = s => pnText1(pnText1(s)).replace(/\s+/g, ' ').trim();   // 두 번 풂 (RSS 안의 &amp;quot; 등)
const pnKey = t => String(t || '').toLowerCase().replace(/[^0-9a-z가-힣]/g, '').slice(0, 60);
const pnDay = s => { const t = Date.parse(s); return isNaN(t) ? '' : kstYmd(t); };
async function pnLoad(env) { let o = null; try { o = JSON.parse((await kvGet(env, PN_KEY)) || 'null'); } catch (e) { o = null; } return o && Array.isArray(o.items) ? o : { day: '', at: '', err: '', items: [] }; }
function pnSave(env, o) {
  if (o.items.length > 1500) { const done = o.items.filter(x => x.st).sort((a, b) => String(b.found).localeCompare(String(a.found))); o.items = o.items.filter(x => !x.st).concat(done).slice(0, 1500); }
  return kvSet(env, PN_KEY, JSON.stringify(o));
}
// 빙(Bing) 뉴스 RSS — 열쇠 없이 서버에서 찾음 (2026-12-15 운영팀 「기사 검색하기」 · 네이버가 새 애플리케이션에 검색 API 를 내주지 않아서 · 구글은 Cloudflare 에서 503)
//   주소는 빙을 거치는 길(apiclick … &url=원문) → 원문 주소만 꺼내 씀 · 매체 = <News:Source> · 제목 · 요약에 「사유원」이 그대로 있는 것만
// 영어(외국) 기사 — 「Sayuwon」 을 영어 · 미국 설정으로도 찾음 (2026-12-29 운영팀 「영어도 찾기」 · api 121) · 제목 · 요약에 Sayuwon 이 그대로 있는 것만
const PN_QEN = 'Sayuwon';
async function pnBing(en) {
  if (typeof window !== 'undefined') throw new Error('bing_mock');   // 가짜 DB(브라우저 안에서 도는 서버 코드)는 빙을 부르지 않음 — 브라우저가 막아(CORS) 콘솔 오류가 남 · 진짜 서버(Cloudflare)에는 window 가 없음
  const q = en ? PN_QEN : PN_Q, has = s => en ? s.toLowerCase().includes(PN_QEN.toLowerCase()) : s.includes(PN_Q);
  const r = await fetch('https://www.bing.com/news/search?q=' + encodeURIComponent(q) + '&format=rss&count=100' + (en ? '&setlang=en&cc=US' : '&setlang=ko&cc=KR'), { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; sayuwon-news/1.0)', 'Accept-Language': en ? 'en-US,en;q=0.9' : 'ko-KR,ko;q=0.9' } });
  if (!r.ok) throw new Error('bing_' + r.status);
  const x = await r.text(), out = [], tag = (b, n) => { const m = b.match(new RegExp('<' + n + '>([\\s\\S]*?)</' + n + '>')); return m ? m[1] : ''; };
  for (const b of x.split('<item>').slice(1)) {
    const t = pnText(tag(b, 'title')), ds = pnText(tag(b, 'description'));
    let u = pnText(tag(b, 'link')); try { const q = new URL(u).searchParams.get('url'); if (q) u = q; } catch (e) { u = ''; }
    if (!t || !/^https?:\/\/\S+$/.test(u) || /(^|\.)bing\.com\//.test(u.replace(/^https?:\/\//, '')) || !has(t + ' ' + ds)) continue;
    let m = pnText(tag(b, 'News:Source')); if (!m) { try { m = new URL(u).hostname.replace(/^(www|m|news)\./, ''); } catch (e) { m = ''; } }
    out.push({ u: u.slice(0, 600), t: t.slice(0, 200), m: m.slice(0, 80), d: pnDay(tag(b, 'pubDate')), s: ds.slice(0, 200), src: 'bing' });
  }
  return out;
}
async function pnNaver(env) {
  // 2026-07-31 부터 네이버 검색 API 는 개발자 센터가 아니라 네이버 클라우드 「NAVER API HUB」에서 발급 (주소 · 헤더 이름이 다름 · 답 모양은 같음) — HUB 먼저 · 열쇠를 거절(401 · 403)하면 예전 개발자 센터 방식으로 한 번 더 (예전에 받아 둔 열쇠) · api 28
  const qs = '?query=' + encodeURIComponent(PN_Q) + '&display=100&sort=date';
  let r = await fetch('https://naverapihub.apigw.ntruss.com/search/v1/news' + qs, { headers: { 'X-NCP-APIGW-API-KEY-ID': env.NAVER_ID, 'X-NCP-APIGW-API-KEY': env.NAVER_SECRET } });
  if (r.status === 401 || r.status === 403) r = await fetch('https://openapi.naver.com/v1/search/news.json' + qs, { headers: { 'X-Naver-Client-Id': env.NAVER_ID, 'X-Naver-Client-Secret': env.NAVER_SECRET } });
  if (!r.ok) throw new Error('naver_' + r.status);
  const j = await r.json(), out = [];
  for (const it of ((j && j.items) || [])) {
    const t = pnText(it.title), ds = pnText(it.description), u = String(it.originallink || it.link || '').trim();
    if (!t || !/^https?:\/\/\S+$/.test(u) || !(t + ' ' + ds).includes(PN_Q)) continue;   // 제목 · 요약에 「사유원」이 그대로 있는 것만
    let h = ''; try { h = new URL(u).hostname.replace(/^(www|m|news)\./, ''); } catch (e) { h = ''; }
    out.push({ u: u.slice(0, 600), t: t.slice(0, 200), m: h.slice(0, 80), d: pnDay(it.pubDate), s: ds.slice(0, 200), src: 'naver' });   // s = 네이버가 준 짧은 요약 (「사유원 기사」 화면의 자세히 보기 · api 27)
  }
  return out;
}
// 기사 원문에서 기자 이름 읽기: author 메타 · JSON-LD author · 본문의 「○○○ 기자」(가장 많이 나온 이름) — 못 읽으면 빈 글자 (사람이 고름)
const PN_NOT = /^(취재|사진|담당|수습|인턴|선임|전문|본지|편집|객원|현장|해당|다른|일부|여러|동료|출입|방송|신문|후배|선배|본보|작성|영상|시민|대표|명예|스포츠|온라인|디지털|산업|경제|문화|사회|정치|여행|레저|전직|현직|일간지|주재|지역)$/;
// 기자 이름으로 볼 수 있나 (api 119 · 2026-12-29 운영팀 화면에 「미술전문」 · 「질문하는」 이 기자로 보인 것): 한글 2 ~ 4자 · 흔한 낱말 · 매체 이름 조각 · 「…하는 · …전문」 같은 끝은 사람 이름이 아님
const PN_NOT2 = /(하는|되는|있는|없는|같은|전문|담당|소속|기자단|에게|에서|으로|부터|까지|이며|이고|라며|했다|한다|이다|들이|님이|씨는)$|^(미술|질문|기사|관련|이번|지난|해외|국내|공동|특별|전담|단독|중앙|지방|주간|일간|외신|통신|객원|사회부|문화부|경제부|정치부|사진부|편집자|칼럼|기고|독자|관계|담당자|문화재|건축)$/;
function pnNameOk(s, md) { const mk = String(md || '').replace(/\s+/g, ''); s = String(s || '').replace(/\s*(기자|특파원|객원기자|에디터|편집장|논설위원)\s*$/, '').trim();
  return /^[가-힣]{2,4}$/.test(s) && !PN_NOT.test(s) && !PN_NOT2.test(s) && !(mk && mk.includes(s)) && !/(신문|일보|뉴스|경제|방송|투데이|타임즈|저널|매거진|코리아|닷컴|편집국|편집부|취재팀)$/.test(s) ? s : ''; }
function pnByline(html, md) {   // md = 매체 이름(있으면) — 매체 이름의 일부(「바끄로뉴스」의 「바끄로」)는 사람 이름이 아님 (api 116)
  const ok = s => pnNameOk(s, md);
  const A = '(?:author|article:author|dable:author|og:article:author)';
  for (const re of [new RegExp('<meta[^>]+(?:name|property)=["\']' + A + '["\'][^>]*content=["\']([^"\']{1,40})["\']', 'i'), new RegExp('<meta[^>]+content=["\']([^"\']{1,40})["\'][^>]*(?:name|property)=["\']' + A + '["\']', 'i'),
    /"author"\s*:\s*\[?\s*\{[^}]{0,200}?"name"\s*:\s*"([^"]{1,40})"/, /"author"\s*:\s*"([^"]{1,40})"/]) { const m = html.match(re), s = m && ok(pnText(m[1])); if (s) return s; }
  const c = new Map(), body = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]*>/g, ' ');
  for (const m of body.matchAll(/([가-힣]{2,4})\s*(?:기자|특파원)(?![가-힣])/g)) { const s = ok(m[1]); if (s) c.set(s, (c.get(s) || 0) + 1 + (/^[\s(\[]*[\w.+-]+@[\w-]+\.[\w.-]+/.test(body.slice(m.index + m[0].length, m.index + m[0].length + 60)) ? 5 : 0)); }   // 바로 뒤에 메일이 붙은 이름(기사 머리 · 끝의 「○○○ 기자 a@b.kr」)을 먼저 (api 119)
  let best = '', n = 0; for (const [s, k] of c) if (k > n) { best = s; n = k; }
  return best;
}
// 기사에 적힌 기자 메일 (api 119 · 2026-12-29 운영팀 「이메일도 넣어 줄 수 있다면」): 본문에서 「이름 기자」 바로 뒤 60자 안의 메일 — 이름이 없으면 비움(신문사 대표 메일을 잘못 넣지 않게)
function pnEmail(html, by) { if (!by) return '';
  const body = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<a[^>]+href=["']mailto:([^"'?]+)[^>]*>/gi, ' $1 ').replace(/<[^>]*>/g, ' ').replace(/&#64;|&commat;/g, '@');
  for (const m of body.matchAll(new RegExp(by + '\\s*(?:기자|특파원)?', 'g'))) { const e = body.slice(m.index + m[0].length, m.index + m[0].length + 60).match(/^[\s(\[=:|/]*([\w.+-]+@[\w-]+(?:\.[\w-]+)+)/); if (e && !/^(webmaster|admin|help|info|news|press|desk|editor|jebo|report)@/i.test(e[1])) return e[1].toLowerCase().slice(0, 80); }
  return ''; }
// 기사 날짜 (api 119 · 2026-12-29 운영팀 「날짜가 없는 경우도 있어」): published_time 메타 → JSON-LD datePublished → 본문의 「입력 · 등록 · 승인 · 발행 2026.12.09」 · 2000년부터 내일까지만
function pnDate(html) { const ok = (y, mo, d) => { y = +y; mo = +mo; d = +d; if (y < 2000 || mo < 1 || mo > 12 || d < 1 || d > 31) return ''; const v = y + '-' + String(mo).padStart(2, '0') + '-' + String(d).padStart(2, '0'); return v <= kstYmd(Date.now() + 864e5) ? v : ''; };
  for (const re of [/<meta[^>]+(?:property|name|itemprop)=["'](?:article:published_time|og:article:published_time|datePublished|pubdate|publish-date|article:published|dable:published_time)["'][^>]*content=["'](\d{4})-?(\d{2})-?(\d{2})/i, /<meta[^>]+content=["'](\d{4})-?(\d{2})-?(\d{2})[^"']*["'][^>]*(?:property|name|itemprop)=["'](?:article:published_time|datePublished)["']/i, /"datePublished"\s*:\s*"(\d{4})-(\d{2})-(\d{2})/]) { const m = html.match(re), v = m && ok(m[1], m[2], m[3]); if (v) return v; }
  const body = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]*>/g, ' ');
  const m = body.match(/(?:기사\s*)?(?:입력|등록|승인|발행|게재|작성)(?:일|일시)?\s*[:：]?\s*(20\d\d)\s*[.\-/년]\s*(\d{1,2})\s*[.\-/월]\s*(\d{1,2})/); return m ? ok(m[1], m[2], m[3]) : ''; }
// 매체 이름이 주소(kyongbuk.co.kr)로 들어간 기사 (2026-12-29 운영팀 「매체 이름을 왜 못 긁어오는 거야」 · api 122): 네이버 검색은 매체 이름을 주지 않고 · 구글 뉴스도 작은 신문사는 주소만 줌
//   → 기사 쪽이 스스로 밝힌 이름(og:site_name → application-name → JSON-LD publisher → 제목 끝)을 읽음 · 같은 사이트의 다른 기사가 이름을 갖고 있으면 그 이름
const pnIsHost = m => /^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(String(m || '').trim());
const pnHost = u => { try { return new URL(String(u || '')).hostname.toLowerCase().replace(/^(www|m|news)\./, ''); } catch (e) { return ''; } };
function pnSiteClean(s) { s = pnText(s).replace(/\s+/g, ' ').trim(); if (!s) return '';
  const P = s.split(/\s+[-|:·–—]\s+|\s*[|·–—]\s*|-(?=[가-힣])|(?<=[가-힣])-/).map(x => x.trim()).filter(x => x.length >= 2 && x.length <= 30 && !pnIsHost(x) && !/^(home|홈|메인|main|news|뉴스)$/i.test(x));
  return (P.find(x => /[가-힣]/.test(x)) || P[0] || '').slice(0, 40); }
function pnSite(html, title) { const h = String(html || '');
  for (const re of [/<meta[^>]+property=["']og:site_name["'][^>]*content=["']([^"']+)/i, /<meta[^>]+content=["']([^"']+)["'][^>]*property=["']og:site_name["']/i, /<meta[^>]+name=["']application-name["'][^>]*content=["']([^"']+)/i, /"publisher"\s*:\s*\{[^{}]*?"name"\s*:\s*"([^"]{2,40})"/]) { const m = h.match(re), v = m && pnSiteClean(m[1]); if (v) return v; }
  const tm = h.match(/<title[^>]*>([\s\S]{0,300}?)<\/title>/i); if (!tm) return ''; const t = pnText(tm[1]).trim(), k = pnKey(title).slice(0, 10);
  const parts = t.split(/\s+[-|:·–—]\s+|\s*[|·–—]\s*/).map(x => x.trim()).filter(Boolean); if (parts.length < 2) return '';
  const tail = parts.filter(x => !(k && pnKey(x).startsWith(k))); return tail.length && tail.length < parts.length ? pnSiteClean(tail[tail.length - 1]) : ''; }   // 제목 끝 「… - 경북일보」 (기사 제목이 든 조각은 뺌)
const PN_PORTAL = /(^|\.)(naver\.com|daum\.net|kakao\.com|msn\.com|google\.com|bing\.com|yahoo\.(com|co\.jp)|nate\.com|zum\.com|youtube\.com|tistory\.com|blog\.me|brunch\.co\.kr|medium\.com|example\.com)$/i;   // 여러 매체가 함께 쓰는 곳(포털 · 블로그)은 사이트 = 매체가 아님
const pnHostOf = m => String(m || '').trim().toLowerCase().replace(/^(www|m|news)\./, '');   // 매체 이름 자리에 든 주소 → 사이트
function pnHostNames(items, gmap) { const M = new Map(); for (const x of items || []) { const m = String(x.m || '').trim(); if (!m || pnIsHost(m)) continue; const g = pnGid(x.u), u = g ? String((gmap || {})[g] || '') : x.u; if (!u) continue; const h = pnHost(u); if (h && !PN_PORTAL.test(h) && !M.has(h)) M.set(h, m); } return M; }   // 같은 사이트 → 이미 아는 매체 이름
async function pnPage(u, full) {   // full = 기사 보기(pressRead) — 보통 브라우저처럼 부르고 {html, url 마지막 주소} 를 돌려줌
  if (typeof window !== 'undefined') return '';   // 가짜 DB(브라우저 안 서버 코드)는 바깥 사이트를 부르지 않음(CORS 콘솔 오류)
  const ac = new AbortController(), tm = setTimeout(() => ac.abort(), full ? 9000 : 6000);
  try {
    const r = await fetch(u, { headers: { 'User-Agent': full ? 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36' : 'Mozilla/5.0 (compatible)', 'Accept-Language': 'ko', ...(full ? { Accept: 'text/html,application/xhtml+xml' } : {}) }, redirect: 'follow', signal: ac.signal }); if (!r.ok) return '';
    const buf = await r.arrayBuffer(); if (buf.byteLength > 3e6) return '';
    let html = new TextDecoder('utf-8').decode(buf), cs = ((r.headers.get('content-type') || '').match(/charset=([\w-]+)/i) || [])[1] || (html.slice(0, 3000).match(/charset=["']?([\w-]+)/i) || [])[1] || '';
    if (cs && !/^utf-?8$/i.test(cs)) { try { html = new TextDecoder(cs.toLowerCase()).decode(buf); } catch (e) { /* 모르는 글자 인코딩 — utf-8 로 읽은 것 그대로 */ } }
    if (full && html.length < 6000 && /contrary to the Web firewall|have been blocked|<title>\s*(Access Denied|403 Forbidden|Attention Required)/i.test(html)) return '';   // 사이트 방화벽이 서버를 막고 「차단됨」 쪽을 준 것(바끄로뉴스 일부 주소 · 2026-12-29 api 115) → 못 받은 것으로(네이버 사본 · 「볼 수 없습니다」)
    return full ? { html, url: r.url || u } : html;
  } catch (e) { return ''; } finally { clearTimeout(tm); }
}
// ---------- 기사 보기 (pressRead · 2026-12-16 · api 51 · 사유원 기사 판단 창의 왼쪽) ----------
//  기사 사이트들은 남의 화면 안에 띄우기(iframe)를 거부함(X-Frame-Options · 「연결을 거부했습니다」) → 서버가 기사 쪽을 받아 와 화면이 자기 안(srcdoc)에 보임 — 운영팀 「한 번에 보는 게 가장 좋다」
//  저장하지 않음(그때 받아 바로 돌려줌 · 로그인한 사람만) · 스크립트 · 끼워 넣은 창 · 새로 고침 · 보안 정책 줄은 뺌(화면도 sandbox 로 스크립트를 막음) · 그림 · 모양은 원래 주소에서(base · 보내는 곳 숨김)
//  구글 뉴스 주소(news.google.com/rss/articles/…)는 원문이 아니라 → 제목으로 빙 뉴스에서 원문 주소를 찾아 그것을 받음(못 찾으면 빈 것 · 화면은 ↗ 새 창)
async function pnFind(t, md) {   // 제목 → 원문 주소 (네이버 뉴스 검색 → 네이버 통합 검색 · 제목 앞 12자가 같은 링크 · 매체 이름 md 가 곁에 있는 것 먼저 → 없으면 빙 뉴스 RSS · 앞 20자 → 덕덕고 · 앞 12자)
  const k = pnKey(t).slice(0, 20); if (k.length < 6) return '';
  // 네이버 뉴스 검색(api 53 · 30건 중 24건) → 없으면 네이버 통합 검색(api 59 · 네이버 뉴스에 안 들어가는 작은 매체 — 바끄로뉴스 · 간호사신문 · 대구경북일보)
  const md2 = String(md || '').replace(/\s+/g, '');
  for (const w of ['where=news&', '']) {
    try { const k2 = k.slice(0, 12), r = await fetch('https://search.naver.com/search.naver?' + w + 'query=' + encodeURIComponent(t), { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36', 'Accept-Language': 'ko-KR,ko;q=0.9' }, signal: AbortSignal.timeout(8000) });
      if (!r.ok) continue; const x = await r.text(), hits = [];
      for (const m of x.matchAll(/<a\s[^>]*href="(https?:\/\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/g)) { const u = pnText(m[1]); if (/naver\.com\//.test(u) || !/^https?:\/\/\S+$/.test(u)) continue;
        if (pnKey(pnText(m[2].replace(/<[^>]*>/g, ''))).startsWith(k2)) { hits.push({ u, i: m.index }); if (hits.length >= 6) break; } }
      if (hits.length) { const near = md2 ? hits.find(h => x.slice(Math.max(0, h.i - 1500), h.i + 1500).replace(/<[^>]*>|\s+/g, '').includes(md2)) : null;
        if (near) return near.u.slice(0, 600);
        if (w) return hits[0].u.slice(0, 600);   // 뉴스 검색은 제목이 같으면 그대로 (거의 그 매체)
        if (md2) { for (const h of hits.slice(0, 3)) { const pg = await pnPage(h.u); if (pg && String(pg).replace(/<[^>]*>|\s+/g, '').includes(md2)) return h.u.slice(0, 600); } return ''; }   // 통합 검색은 그 쪽에 같은 매체 이름이 있을 때만 — 같은 제목의 다른 곳(예: 대구소방 누리집)은 보이지 않고 「볼 수 없습니다」 (2026-12-17 운영팀 · api 60)
        return hits[0].u.slice(0, 600); }
    } catch (e) { /* 못 찾음 */ }
  }
  try { const r = await fetch('https://www.bing.com/news/search?q=' + encodeURIComponent(t) + '&format=rss&count=20&setlang=ko&cc=KR', { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; sayuwon-news/1.0)', 'Accept-Language': 'ko-KR,ko;q=0.9' } }); if (!r.ok) return '';
    const x = await r.text();
    for (const b of x.split('<item>').slice(1)) { const m = b.match(/<title>([\s\S]*?)<\/title>/), l = b.match(/<link>([\s\S]*?)<\/link>/); if (!m || !l || !pnKey(pnText(m[1])).startsWith(k)) continue;
      let u = pnText(l[1]); try { const q = new URL(u).searchParams.get('url'); if (q) u = q; } catch (e) { continue; } if (/^https?:\/\/\S+$/.test(u) && !/bing\.com\//.test(u)) return u.slice(0, 600); }
  } catch (e) { /* 못 찾음 */ }
  // 빙 뉴스에 없으면 덕덕고 검색(글자 판)에서 제목 앞 12자가 같은 첫 결과 (2026-12-17 · 구글 뉴스로 들어온 기사 대부분이 빙 뉴스에 없어서 · api 52)
  try { const k2 = k.slice(0, 12), r = await fetch('https://html.duckduckgo.com/html/?q=' + encodeURIComponent(t), { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36', 'Accept-Language': 'ko-KR,ko;q=0.9' } }); if (!r.ok) return '';
    const x = await r.text();
    for (const m of x.matchAll(/<a[^>]*class="result__a"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)) { if (!pnKey(pnText(m[2])).startsWith(k2)) continue;
      let u = pnText(m[1]); if (u.startsWith('//')) u = 'https:' + u; try { const q = new URL(u).searchParams.get('uddg'); if (q) u = q; } catch (e) { continue; }
      if (/^https?:\/\/\S+$/.test(u) && !/duckduckgo\.com\//.test(u)) return u.slice(0, 600); }
  } catch (e) { /* 못 찾음 */ } return '';
}
function pnClean(html, base) {
  const esc = v => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  let h = String(html)
    .replace(/<script\b[\s\S]*?<\/script\s*>/gi, '').replace(/<script\b[^>]*\/?>/gi, '')
    .replace(/<\/?noscript\b[^>]*>/gi, '')   // 스크립트가 없으니 noscript 안의 그림 · 글을 그대로 보임
    .replace(/<\/?(iframe|object|embed|frameset|frame)\b[^>]*>/gi, '')   // 끼운 창은 여는 · 닫는 태그만 뺌 — 예전엔 닫는 태그 없는 iframe(광고 추적 noscript 안)에서 먼 뒤의 「/>」 까지 통째로 지워 머리 · 틀이 사라짐(매일경제 · 2026-12-17 · api 57)
    .replace(/<meta\b[^>]*http-equiv[^>]*>/gi, '').replace(/<base\b[^>]*>/gi, '').replace(/<link\b[^>]*rel=["']?(preload|modulepreload|prefetch|manifest)[^>]*>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  h = h.replace(/<[a-z][^>]*>/gi, tag => tag.replace(/\stitle\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, ''));   // 기사 안의 마우스 말풍선(title)도 뺌 (2026-12-17 운영팀 「기사에서는 툴팁이 안 뜨게」 · api 54)
  // 늦게 불러오는 그림(data-src 등)은 스크립트가 없으면 안 뜸 → src 로
  h = h.replace(/<img\b[^>]*>/gi, tag => { const m = tag.match(/\sdata-(?:src|original|lazy-src|lazy|url)\s*=\s*["']([^"']+)["']/i); if (!m) return tag;
    return /\ssrc\s*=\s*["'](?!data:)[^"']+["']/i.test(tag) && !/\sclass=["'][^"']*lazy/i.test(tag) ? tag : tag.replace(/\ssrc\s*=\s*("[^"]*"|'[^']*')/i, '').replace(/^<img/i, '<img src="' + esc(m[1]) + '"'); });
  const head = '<base href="' + esc(base) + '" target="_blank"><meta name="referrer" content="no-referrer"><style>html{overflow-x:auto!important}body{overflow-x:visible!important}@media (max-width:1100px){html{zoom:.75}}</style>';
  h = /<head\b[^>]*>/i.test(h) ? h.replace(/<head\b[^>]*>/i, m => m + head) : head + h;
  return h.length > 2.5e6 ? '' : h;
}
async function pressRead(env, req) {
  let u = String(req.u || '').trim(); if (!/^https?:\/\/\S+$/.test(u) || u.length > 600) throw fail('bad_url');
  if (typeof window !== 'undefined') return { ok: true, html: '', u, why: 'mock', api: 51 };   // 가짜 DB(브라우저 안 서버 코드)는 바깥 사이트를 부르지 않음(CORS)
  const md = pnText(req.m).slice(0, 60);
  if (/^https?:\/\/news\.google\.com\//i.test(u)) { const g = pnGid(u) ? (await pnOrigLoad(env))[pnGid(u)] : '', f = g || await pnFind(pnText(req.t).slice(0, 200), md); if (!f) return { ok: true, html: '', u, why: 'google', api: 51 }; u = f; }   // PC 가 구글 뉴스에서 받아 둔 원문 주소 먼저(kv pngurl · api 115) → 없으면 예전처럼 제목으로 찾기
  if (/^https?:\/\/(www\.)?msn\.com\//i.test(u)) { const o = await pnMsn(u); if (o) u = o; }   // MSN 은 쪽을 스크립트로 그려 빈 쪽 → 원문 주소로 (api 58)
  let p = await pnPage(u, true);
  if ((!p || !p.html) && req.t) { const c = await pnNaverCopy(pnText(req.t).slice(0, 200)); if (c) { const q = await pnPage(c, true); if (q && q.html) p = { html: q.html, url: q.url || c, orig: u }; } }   // 사이트가 서버를 막으면(헤럴드경제) 네이버 뉴스에 실린 같은 기사로 (api 59 · ↗ 는 원래 주소 그대로)
  if (!p || !p.html) return { ok: true, html: '', u, why: 'fetch', api: 51 };
  const by = pnByline(String(p.html), md) || undefined, em = pnEmail(String(p.html), by) || undefined, dt = pnDate(String(p.html)) || undefined, mn = pnSite(String(p.html), req.t) || undefined;   // mn = 기사 쪽이 밝힌 매체 이름 (api 122)
    // em · dt = 기자 메일 · 기사 날짜 (api 119)   // 기사에 적힌 기자 이름 — 화면이 「기사에 적힌 이름」 · 기자 찾기에 씀 (2026-12-29 운영팀 「기자 이름을 자동으로 못 불러온다」 · api 116)
  const ar = req.raw ? null : pnArticle(p.html, p.url, md); if (ar) return { ok: true, html: ar, u: p.orig || p.url, why: '', reader: 1, by, em, dt, mn, ...(p.orig ? { copy: 'naver' } : {}), api: 64 };   // 어느 매체든 읽기 화면 먼저 (api 62) · raw = 「원본 보기」 때는 건너뜀 (api 64)
  const rd = pnReader(p.html, p.url); if (rd) return { ok: true, html: rd, u: p.orig || p.url, why: '', reader: 1, by, em, dt, mn, api: 56 };   // 본문을 스크립트로 채우는 사이트는 읽기 화면으로 (api 55)
  const html = pnClean(p.html, p.url); return { ok: true, html, u: p.orig || p.url, why: html ? '' : 'big', by, em, dt, mn, ...(p.orig ? { copy: 'naver' } : {}), api: 51 };
}
// 구글 뉴스 주소 → 원문 주소 표 (2026-12-29 · api 115 · 운영팀 「영남경제 신문은 옆에 띄우게 할 수 없나」)
//   구글 뉴스 주소의 기사 번호는 암호처럼 되어 있어 글자로 못 풂 · 구글 뉴스에 원문 주소를 묻는 길(batchexecute)은 서버(Cloudflare)에서 부르면 구글이 거절(429 · 시간 넘김)함 — PC 에서는 됨
//   → 매일 기사를 찾는 PC(tools/news.ps1)가 구글 뉴스에 물어 받은 원문 주소를 pressNewsOrig 로 넘기면 여기 kv pngurl 에 {구글 기사 번호: 원문 주소} 로 쌓아 둠 · 기사 보기(pressRead)가 이 표를 먼저 봄
//   찾아 둔 기사(kv pressnews)의 주소는 바꾸지 않음(따로 된 표 · 더하기만) · 영남경제처럼 네이버 · 빙 · 덕덕고 검색에 안 나오는 매체도 옆 창에 보임
const PN_GKEY = 'pngurl';
const pnGid = u => (String(u || '').match(/^https?:\/\/news\.google\.com\/(?:rss\/)?articles\/([A-Za-z0-9_-]{16,400})/i) || [])[1] || '';
async function pnOrigLoad(env) { let o = null; try { o = JSON.parse((await kvGet(env, PN_GKEY)) || 'null'); } catch (e) { o = null; } return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; }
//  pressNewsOrig {map:{구글 기사 주소 또는 번호: 원문 주소}} → 더함(이미 있는 번호는 그대로) · 돌려줌 {added, total, ids:[아는 번호 모두]} — map 없이 부르면 아는 번호만
async function pressNewsOrig(env, req) {
  const o = await pnOrigLoad(env), m = req.map && typeof req.map === 'object' ? req.map : {}; let added = 0;
  for (const k of Object.keys(m).slice(0, 300)) { const id = pnGid(k) || (/^[A-Za-z0-9_-]{16,400}$/.test(k) ? k : ''), v = String(m[k] || '').trim();
    if (!id || o[id] || !/^https?:\/\/\S+$/.test(v) || v.length > 600 || /(^|\.)google\.com\//i.test(v.replace(/^https?:\/\//i, ''))) continue; o[id] = v; added++; }
  const ids = Object.keys(o); if (ids.length > 4000) { for (const k of ids.slice(0, ids.length - 4000)) delete o[k]; }   // 너무 많아지면 오래 넣은 것부터 뺌 (kv 값 하나 2MB 안)
  if (added) await kvSet(env, PN_GKEY, JSON.stringify(o));
  // dates {구글 기사 번호: 'YYYY-MM-DD' 또는 ''} = PC 가 원문 쪽에서 읽은 기사 날짜 (api 120 · 서버가 못 여는 사이트 — 환경과조경 등) · '' = 읽어 봤지만 없음(다시 묻지 않음) · 정하기 전 기사만
  const dm = req.dates && typeof req.dates === 'object' ? req.dates : {}, po = await pnLoad(env); let dated = 0, ch = 0;
  for (const x of po.items) { const id = pnGid(x.u); if (!id || x.st || !Object.prototype.hasOwnProperty.call(dm, id)) continue; const v = String(dm[id] || '');
    if (/^20\d\d-\d\d-\d\d$/.test(v) && v <= kstYmd(Date.now() + 864e5)) { if (x.d !== v) dated++; x.d = v; } x.dk = 1; ch++; }
  if (added) { if (await pnFillBy(po, o, 15)) ch++; }   // 원문 주소가 생긴 기사의 기자 이름도 읽어 둠 (api 116)
  if (ch) await pnSave(env, po);
  const need = po.items.filter(x => !x.st && !x.dk && pnGid(x.u) && o[pnGid(x.u)]).map(x => ({ id: pnGid(x.u), u: o[pnGid(x.u)] })).slice(0, 60);   // PC 가 날짜를 읽어 줄 기사(원문 주소를 아는 · 정하기 전 · 아직 날짜를 안 읽어 본)
  return { ok: true, added, dated, total: Object.keys(o).length, ids: Object.keys(o), need, api: 120 };
}
// 찾아 둔 기사(kv pressnews)의 기자 이름 채우기 — 정하기 전 · 이름 없음 · 아직 안 읽어 본(bt) 기사를 n 건까지(5건씩 함께 · 한 기사에 한 번만) · 고친 수를 돌려줌 (pnSave 는 부르는 쪽이)
//   원문 주소 = 네이버 · 빙 · 웹으로 들어온 것은 그 주소 · 구글 뉴스 주소는 원문 주소 표(kv pngurl)에 있을 때만 (2026-12-29 운영팀 「기자 이름을 자동으로 못 불러온다」 · api 116 — 예전엔 네이버 · 빙만 읽어 구글 뉴스로 들어온 대부분이 빈 채)
async function pnFillBy(o, gmap, n) {
  const src = x => pnGid(x.u) ? String((gmap || {})[pnGid(x.u)] || '') : (/^https?:\/\//.test(String(x.u || '')) ? x.u : '');
  let fix = 0; o.items.forEach(x => { if (x.by && !pnNameOk(x.by, x.m)) { x.by = ''; x.em = ''; fix++; } });   // 예전 규칙으로 읽은 이름 아닌 것(「미술전문」 · 「질문하는」)은 바로 비움 (api 119)
  const gg = x => x.src === 'google' || !!pnGid(x.u);   // 구글 뉴스로 들어온 기사의 날짜는 구글이 다시 모은 날일 때가 있어(2025-11-28 기사가 2026-12-03) 기사 쪽 날짜로 바꿈 (api 120 · dk = 기사 날짜를 읽어 봄)
  const HN = pnHostNames(o.items, gmap); o.items.forEach(x => { if (pnIsHost(x.m)) { const n = HN.get(pnHost(src(x) || x.u)) || HN.get(pnHostOf(x.m)); if (n) { x.m = n; fix++; } } });   // 매체 이름이 주소인 것 — 같은 사이트의 다른 기사 이름 (api 122)
  const todo = o.items.filter(x => !x.st && src(x) && ((!(x.bt >= 4) && (!x.by || !x.em || !x.d || (gg(x) && !x.dk))) || (pnIsHost(x.m) && !x.mk))).sort((a, b) => (pnIsHost(b.m) - pnIsHost(a.m)) || (!!a.d - !!b.d) || String(b.d || '').localeCompare(String(a.d || ''))).slice(0, n); let got = 0;   // 매체 이름이 주소인 것 · 날짜 없는 것 먼저 · 새 기사부터   // bt 3 = api 119 부터 이름 · 메일 · 날짜를 읽어 봄(이름이 있던 것도 메일 · 날짜를 위해 한 번)
  for (let i = 0; i < todo.length; i += 5) await Promise.all(todo.slice(i, i + 5).map(async x => { x.bt = 4; const h = await pnPage(src(x)); if (h) { const b = pnByline(h, x.m); if (b) x.by = b; if (x.by && !x.em) x.em = pnEmail(h, x.by); const dt = pnDate(h); if (dt && (!x.d || gg(x))) { x.d = dt; x.dk = 1; } if (pnIsHost(x.m)) { x.mk = 1; const sn = pnSite(h, x.t); if (sn) { x.m = sn; got++; } } if (x.by) got++; } }));
  return todo.length || fix ? got || -1 : 0;
}
// MSN 기사(…/ar-AA…) → 원문 주소 (2026-12-17 · api 58): MSN 쪽은 본문을 스크립트로 그려 우리 창에서 빈 화면 → MSN 이 공개로 주는 기사 정보(assets.msn.com · 로그인 없음)의 sourceHref(원래 신문사 주소)
async function pnMsn(u) {
  const m = u.match(/msn\.com\/([a-z]{2}-[a-z]{2})\/[\s\S]*?\/ar-([A-Za-z0-9]+)/i); if (!m) return '';
  try { const r = await fetch('https://assets.msn.com/content/view/v2/Detail/' + m[1].toLowerCase() + '/' + m[2], { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; sayuwon-news/1.0)' }, signal: AbortSignal.timeout(8000) }); if (!r.ok) return '';
    const d = await r.json(), s = String(d && d.sourceHref || ''); return /^https?:\/\/\S+$/.test(s) && !/msn\.com\//i.test(s) ? s.slice(0, 600) : '';
  } catch (e) { return ''; }
}
// 네이버 뉴스에 실린 같은 기사(n.news.naver.com) 주소 (2026-12-17 · api 59): 네이버 뉴스 검색 화면에서 제목 앞 12자가 같은 링크 곁(앞뒤 3000자)의 「네이버뉴스」 링크 — 기사 쪽이 서버를 막을 때만 씀
async function pnNaverCopy(t) {
  const k = pnKey(t).slice(0, 12); if (k.length < 6) return '';
  try { const r = await fetch('https://search.naver.com/search.naver?where=news&query=' + encodeURIComponent(t), { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36', 'Accept-Language': 'ko-KR,ko;q=0.9' }, signal: AbortSignal.timeout(8000) }); if (!r.ok) return '';
    const x = await r.text();
    for (const m of x.matchAll(/<a\s[^>]*href="(https?:\/\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/g)) { if (!pnKey(pnText(m[2].replace(/<[^>]*>/g, ''))).startsWith(k)) continue;
      const w = x.slice(Math.max(0, m.index - 3000), m.index + 3000).match(/https:\/\/n\.news\.naver\.com\/mnews\/article\/\d+\/\d+/); if (w) return w[0]; }
  } catch (e) { /* 못 찾음 */ } return '';
}
// 읽기 화면 — 어느 매체든 (2026-12-17 · api 62 · 운영팀 「경북신문처럼 다른 곳도 읽기 화면으로 · 깔끔하고 좋다」): 쪽에서 기사 본문 칸을 찾아 제목 · 매체 · 날짜 · 본문(글 · 그림 · 그림 설명)만으로 된 쪽을 만듦 — 못 찾으면 null(원래 쪽 · 예전 길)
//   본문 칸 = ① 이름으로 아는 칸(itemprop=articleBody · 네이버 dic_area · 지역 신문 article-view-content-div · news_body_area · articleBody · article_body …) ② 없으면 id · class 에 article · news · view · content · body 같은 낱말이 든 칸 가운데 (링크 글을 뺀) 한글이 가장 많은 칸 · 거의 같으면 더 안쪽 칸
//   본문 안 광고 · 관련 기사 · 공유 · 댓글 칸은 뺌 · 한글 200자 못 되면 못 찾은 것 · 2026-12-17 사유원 기사 25건으로 맞춤(24건 됨 · 뉴스1 은 본문을 스크립트로 그려 원래 쪽)
const PN_STRONG = /itemprop\s*=\s*["']?articleBody|(?:id|class)\s*=\s*["']?[^"'>]*?\b(?:dic_area|article-view-content-div|news_body_area|articlebody|article_body|article-body|art_body|news_txt|view-text|newsct_article|articleBodyContent)\b/i;
const PN_CAND = /(?:id|class|itemprop)\s*=\s*["']?[^"'>]*(?:article|news|view|content|body|txt|text|story|cont|detail|post)/i;
const PN_JUNK = /(?:id|class)\s*=\s*["'](?:[^"']*?[\s_-])?(?:ad|ads|adv\w*|banner\w*|related\w*|relation\w*|recommend\w*|share\w*|sns\w*|social|comment\w*|reply|popular\w*|rank\w*|subscribe\w*|tags?|keyword\w*|copyright|promo\w*|hot\w*|most\w*|aside)(?:[\s_\d"'-]|$)/i;
function pnBlocks(h) {   // div · section · article · td 의 여는 자리 → 닫는 자리 (한 번 훑어 짝을 맞춤)
  const out = [], st = [];
  for (const m of h.matchAll(/<(\/?)(div|section|article|td)\b([^>]*)>/gi)) {
    const tag = m[2].toLowerCase();
    if (!m[1]) { const o = { tag, s: m.index, a: m[3], e: -1 }; st.push(o); out.push(o); continue; }
    for (let k = st.length - 1; k >= 0; k--) if (st[k].tag === tag) { st[k].e = m.index + m[0].length; st.length = k; break; }
  }
  return out.filter(o => o.e > 0);
}
function pnArticle(html, base, md) {
  let h = String(html || '').replace(/<!--[\s\S]*?-->/g, '');
  for (const t of ['script', 'style', 'noscript', 'iframe', 'form', 'nav', 'header', 'footer', 'aside', 'button', 'select', 'svg', 'template']) h = h.replace(new RegExp('<' + t + '\\b[\\s\\S]*?<\\/' + t + '\\s*>', 'gi'), ' ');
  const dejunk = b => { let x = b; for (let n = 0; n < 40; n++) { const bl = pnBlocks(x).find(o => PN_JUNK.test(o.a)); if (!bl) break; x = x.slice(0, bl.s) + x.slice(bl.e); } return x; };
  const score = b => (pnText1(b.replace(/<a\b[\s\S]*?<\/a>/gi, ' ').replace(/<[^>]*>/g, ' ')).match(/[가-힣]/g) || []).length;
  const all = pnBlocks(h).filter(o => !PN_JUNK.test(o.a) && (PN_STRONG.test(o.a) || PN_CAND.test(o.a)) && o.e - o.s < 400000);
  const strong = all.filter(o => PN_STRONG.test(o.a)), pool = [];
  for (const list of [strong, all]) { for (const o of list.slice(0, 80)) { o.n = score(dejunk(h.slice(o.s, o.e))); if (o.n >= 200) pool.push(o); } if (pool.length) break; }
  if (!pool.length) return null;
  pool.sort((a, b) => b.n - a.n); const best = pool[0];
  const pick = pool.filter(o => o.s >= best.s && o.e <= best.e && o.n >= best.n * 0.85).sort((a, b) => (a.e - a.s) - (b.e - b.s))[0];
  let b = dejunk(h.slice(pick.s, pick.e));
  b = b.replace(/<img\b[^>]*>/gi, tag => { const at = k => (tag.match(new RegExp('\\s' + k + '\\s*=\\s*["\']([^"\']+)["\']', 'i')) || [])[1] || ''; const u = pnText(at('data-src') || at('data-original') || at('data-lazy-src') || at('src')); return /^(https?:)?\/\/|^\//.test(u) && !/icon|logo|btn|blank|spacer|banner|\.gif(\?|$)/i.test(u) ? ' \u00b6\u0001' + u + '\u00b6 ' : ' '; });
  b = b.replace(/<br\s*\/?>|<\/(p|div|li|h\d|figure|figcaption|tr|table|blockquote|section|article|dd|dt)\s*>/gi, ' \u00b6');
  const items = []; let lastImg = false;
  for (const raw of b.split('\u00b6')) {
    const r = raw.trim(); if (!r) continue;
    if (r[0] === '\u0001') { items.push({ img: r.slice(1) }); lastImg = true; continue; }
    let x = pnText1(pnText(r.replace(/<[^>]*>/g, ' '))).replace(/다른\s*기사\s*보기|SNS\s*기사보내기/g, '').replace(/(저작권자\s*[©ⓒ]|Copyright\s*[©ⓒ]|ⓒ\s*\S+\s*무단|무단\s*전재\s*(및|·)?\s*재배포\s*금지)[\s\S]*$/i, '').trim();
    if (!x) continue;
    if (x.length > 600) { const ss = x.split(/(?<=(?:다|요|음|함|됨)\.["'\u201d\u2019]?)\s*(?=\S)/); if (ss.length > 3) { for (let k = 0; k < ss.length; k += 3) items.push({ p: ss.slice(k, k + 3).join(' ') }); lastImg = false; continue; } }   // 문단 나눔이 없는 본문(경북신문)은 세 문장씩
    items.push({ p: x, c: lastImg && x.length < 120 }); lastImg = false;
  }
  const txt = items.filter(i => i.p).map(i => i.p).join(' '); if ((txt.match(/[가-힣]/g) || []).length < 200) return null;
  const meta = k => { const m = String(html).match(new RegExp('<meta[^>]+(?:property|name)=["\']' + k + '["\'][^>]*content=["\']([^"\']*)', 'i')) || String(html).match(new RegExp('<meta[^>]+content=["\']([^"\']*)["\'][^>]*(?:property|name)=["\']' + k + '["\']', 'i')); return m ? pnText(m[1]) : ''; };
  const site = (/naver\.com\//.test(base) ? (md || meta('og:article:author') || '') : (meta('og:site_name') || md || '')).replace(/\s*\|\s*네이버.*$/, '');
  let t = meta('og:title') || pnText((String(html).match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || ''); if (site) t = t.replace(new RegExp('\\s*[-|:·]\\s*' + site.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*$'), '');   // 제목 끝의 「 - 매일경제」 「| 중앙일보」
  const dr = meta('article:published_time') || meta('og:regDate') || '', d = /^\d{8}/.test(dr) ? dr.slice(0, 4) + '-' + dr.slice(4, 6) + '-' + dr.slice(6, 8) : dr.slice(0, 10), og = meta('og:image');
  if (!items.some(i => i.img) && /^https?:\/\/\S+$/.test(og)) items.unshift({ img: og });
  const esc = v => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  // 우리 창 안에서만 보이는 따로 된 쪽이라 css/tokens.css 를 못 읽음 → 색 · 크기는 여기 숫자로 (pnReader 와 같은 모양)
  return '<!doctype html><html lang="ko"><head><meta charset="utf-8"><base href="' + esc(base) + '" target="_blank"><meta name="referrer" content="no-referrer"><style>html{overflow-x:auto}body{margin:0;padding:28px 32px 48px;font:16px/1.85 "Noto Sans KR","Malgun Gothic",sans-serif;color:#222;background:#fff}main{max-width:760px;margin:0 auto}h1{font-size:24px;line-height:1.45;margin:0 0 8px}.m{color:#777;font-size:13px;margin:0 0 20px}img{max-width:100%;height:auto;display:block;margin:0 auto 8px;border-radius:6px}p{margin:0 0 14px}p.c{color:#777;font-size:13px;line-height:1.6;margin:0 0 20px}@media (max-width:1100px){html{zoom:.85}}</style></head><body><main>'
    + '<h1>' + esc(t) + '</h1><p class="m">' + esc([site, d].filter(Boolean).join(' · ')) + '</p>'
    + items.map(i => i.img ? '<img src="' + esc(i.img) + '" alt="" loading="lazy">' : '<p' + (i.c ? ' class="c"' : '') + '>' + esc(i.p) + '</p>').join('') + '</main></body></html>';
}
// 읽기 화면 (2026-12-17 · api 55): 쪽을 받을 때 본문이 비어 있고 스크립트가 따로 채우는 사이트(예: 경북신문 — 본문은 나중에 json 으로 받음)는 스크립트를 뺀 우리 창에서 본문이 안 보임
//   → 검색 엔진용으로 숨겨 둔 본문(itemprop="articleBody" · JSON-LD "articleBody")이 있는데 그 첫머리가 보이는 글에 없으면, 제목 · 매체 · 날짜 · 대표 그림 · 본문만으로 된 쪽을 만들어 돌려줌 (보이는 글에 있으면 null = 원래 쪽 그대로)
function pnReader(html, base) {
  const h = String(html || ''), esc = v => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const meta = k => { const m = h.match(new RegExp('<meta[^>]+(?:property|name)=["\']' + k + '["\'][^>]*content=["\']([^"\']*)', 'i')) || h.match(new RegExp('<meta[^>]+content=["\']([^"\']*)["\'][^>]*(?:property|name)=["\']' + k + '["\']', 'i')); return m ? pnText(m[1]) : ''; };
  let raw = '', m = h.match(/<(div|section|article)\b[^>]*itemprop=["']?articleBody["']?[^>]*>([\s\S]*?)<\/\1>/i);
  if (m) { const at = h.indexOf(m[0]), he = h.search(/<\/head\s*>/i), hid = /display\s*:\s*none/i.test(m[0].slice(0, m[0].indexOf('>'))) || (he > 0 && at < he);
    if (!hid) return null;   // 본문 칸이 보이는 칸이면(대경일보 · 매일신문) 원래 쪽 그대로 — 숨긴 칸(display:none · 머리 부분 안 · 경북신문)일 때만 읽기 화면
    raw = m[2]; } else { const j = h.match(/"articleBody"\s*:\s*"((?:[^"\\]|\\.){200,})"/); if (j) { try { raw = JSON.parse('"' + j[1] + '"'); } catch (e) { raw = ''; } } }
  if (!raw) return null;
  const paras = raw.replace(/<br\s*\/?>|<\/p\s*>|<\/div\s*>|\n\s*\n/gi, '\u00b6').split('\u00b6').map(pnText).filter(Boolean);
  const out = (paras.length > 1 ? paras : paras.join(' ').split(/(?<=(?:다|요|음|함|됨)\.["'\u201d\u2019]?)\s*/)).map(x => x.trim()).filter(Boolean);
  const all = out.join(' '); if (all.length < 150) return null;
  const key = x => String(x || '').toLowerCase().replace(/[^0-9a-z가-힣]/g, ''), k = key(all).slice(0, 18);
  const vis = h.replace(/<head\b[\s\S]*?<\/head>|<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>|<noscript\b[\s\S]*?<\/noscript>/gi, ' ').replace(m ? m[0] : '\u0000', ' ');
  const seen = key(pnText1(vis.replace(/<[^>]*>/g, ' ')));
  if (k.length < 10 || seen.includes(k)) return null;
  const t = meta('og:title') || pnText((h.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || ''), site = meta('og:site_name'), d = (meta('article:published_time') || '').slice(0, 10), img = meta('og:image');
  const imgOk = /^https?:\/\/\S+$/.test(img);
  // 우리 창 안에서만 보이는 따로 된 쪽이라 css/tokens.css 를 못 읽음 → 색 · 크기는 여기 숫자로 (그림판 · 출력물과 같은 예외)
  return '<!doctype html><html lang="ko"><head><meta charset="utf-8"><base href="' + esc(base) + '" target="_blank"><meta name="referrer" content="no-referrer"><style>html{overflow-x:auto}body{margin:0;padding:28px 32px 48px;font:16px/1.85 "Noto Sans KR","Malgun Gothic",sans-serif;color:#222;background:#fff}main{max-width:760px;margin:0 auto}h1{font-size:24px;line-height:1.45;margin:0 0 8px}.m{color:#777;font-size:13px;margin:0 0 20px}img{max-width:100%;height:auto;display:block;margin:0 0 20px;border-radius:6px}p{margin:0 0 14px}@media (max-width:1100px){html{zoom:.85}}</style></head><body><main>'
    + '<h1>' + esc(t) + '</h1><p class="m">' + esc([site, d].filter(Boolean).join(' · ')) + '</p>' + (imgOk ? '<img src="' + esc(img) + '" alt="">' : '')
    + out.map(x => '<p>' + esc(x) + '</p>').join('') + '</main></body></html>';
}
// 찾은 기사(found)를 후보에 합침 — 같은 제목 · 이미 기자에게 달린 주소 · 제목은 뺌 (서버가 찾은 것 · PC 가 넘긴 것 모두 이 길 · api 29)
async function pnMerge(env, o, found) {
  await ensurePress(env);
  const today = kstYmd(), have = new Set(), byKey = new Map();
  for (const r of await rows(env, "SELECT arts FROM press WHERE deleted='' AND arts<>''")) { try { for (const a of JSON.parse(r.arts)) { have.add(String(a.u)); if (a.t) have.add('t:' + pnKey(a.t)); } } catch (e) { /* 깨진 줄은 건너뜀 */ } }
  const byU = new Map(); o.items.forEach(x => { byKey.set(pnKey(x.t), x); byU.set(String(x.u), x); have.add(String(x.u)); });
  let added = 0; const HN = pnHostNames(o.items.concat(found));   // 새 기사의 매체 이름이 주소면 같은 사이트의 아는 이름 (api 122)
  for (const f of found) { if (pnIsHost(f.m)) { const n = HN.get(pnHost(f.u)) || HN.get(pnHostOf(f.m)); if (n) f.m = n; }
    const k = pnKey(f.t); if (!k) continue; const old = byKey.get(k) || byU.get(f.u);
    if (old) { if (!old.st && old.src === 'google' && (f.src === 'naver' || f.src === 'web' || f.src === 'bing')) { old.u = f.u; old.src = f.src; if (!old.d) old.d = f.d; } if (!old.s && f.s) old.s = f.s; if (!old.by && f.by) old.by = f.by; continue; }   // 기자 이름은 비어 있을 때만 채움(api 32)   // 구글로 먼저 들어온 것에 원문 주소가 생김
    if (have.has(f.u) || have.has('t:' + k)) continue;
    const x = { id: 'n' + rand(5), u: f.u, t: f.t, m: f.m, d: f.d, by: f.by || '', s: f.s || '', src: f.src, found: today, st: '' }; o.items.push(x); byKey.set(k, x); have.add(f.u); added++;
  }
  return added;
}
// 서버가 직접 찾기 = 네이버 열쇠(NAVER_ID · NAVER_SECRET)가 있을 때만. 구글 뉴스는 서버(Cloudflare)에서 부르면 거절(503)해서 2026-12-07 부터 PC 가 찾아 넘김(tools\news.ps1 → pressNewsPut)
async function pressNewsScan(env, force) {
  const o = await pnLoad(env), today = kstYmd(), now = Date.now(), ago = o.at ? now - Date.parse(o.at) : 1e12;
  if (force ? ago < 5 * 60e3 : (o.day === today || ago < 30 * 60e3)) return { scanned: false, added: 0, o };   // 오늘 이미 찾음 · 방금 해 봄
  const errs = []; let found = [];
  if (env.NAVER_ID && env.NAVER_SECRET) { try { found = await pnNaver(env); } catch (e) { errs.push(String((e && e.message) || e)); } }
  try { found = found.concat(await pnBing()); } catch (e) { errs.push(String((e && e.message) || e)); }   // 빙은 늘 (열쇠 없음 · 2026-12-15)
  try { found = found.concat(await pnBing(1)); } catch (e) { errs.push('en ' + String((e && e.message) || e)); }   // 영어 「Sayuwon」 (api 121)
  const added = await pnMerge(env, o, found);
  // 원문 주소가 있는 새 후보에서 기자 이름 읽기 (한 번에 20건까지 · 5건씩 함께 · 한 기사에 한 번만)
  await pnFillBy(o, await pnOrigLoad(env), 20);   // api 116 부터 구글 뉴스로 들어온 것도(원문 주소 표에 있을 때)
  if (!errs.length) o.day = today;
  o.at = iso(); o.err = errs.join(' / ').slice(0, 200);
  await pnSave(env, o); if (added) await bumpRev(env);
  return { scanned: true, added, o };
}
// PC 가 찾아 넘긴 기사 받기 (tools\news.ps1 · 이 PC 의 작업 스케줄러가 하루 한 번 · 구글 뉴스 RSS · 한 번에 300건까지) — 받은 글은 자료로만(태그 뺌 · http(s) 주소만)
async function pressNewsPut(env, req) {
  const found = [];
  for (const it of (Array.isArray(req.items) ? req.items : []).slice(0, 300)) {
    const u = String((it && it.u) || '').trim(), t = pnText(it && it.t).slice(0, 200); if (!t || !/^https?:\/\/\S+$/.test(u) || u.length > 600) continue;
    found.push({ u, t, m: pnText(it.m).slice(0, 80), d: /^\d{4}-\d{2}-\d{2}$/.test(String(it.d || '')) ? String(it.d) : '', src: it.src === 'web' ? 'web' : 'google', by: it.src === 'web' ? pnNameOk(it.by, it.m) : '' });   // web = 원문 주소(tools/news.ps1 -Add · api 31)
  }
  const o = await pnLoad(env), added = await pnMerge(env, o, found);
  o.day = kstYmd(); o.at = iso(); o.err = '';
  await pnSave(env, o); if (added) await bumpRev(env);
  return { o, added, got: found.length };
}
const pnView = (env, o, full, all) => { const P = o.items.filter(x => !x.st), V = o.items.filter(x => x.st !== 'del');   // 폐기한 것(del)은 어느 화면에도 보내지 않음 (2026-12-15)
  return { ok: true, day: o.day, at: o.at, err: o.err || '', stale: o.day !== kstYmd() && !(o.at && Date.now() - Date.parse(o.at) < 30 * 60e3), naver: !!(env.NAVER_ID && env.NAVER_SECRET), scan: true, n: P.length, last: P.reduce((m, x) => (String(x.found) > m ? String(x.found) : m), ''),
    ...(all ? { items: V, imps: o.imps && typeof o.imps === 'object' ? o.imps : {}, dels: o.items.filter(x => x.st === 'del'), idel: o.idel && typeof o.idel === 'object' ? o.idel : {} } : full ? { items: P.concat(V.filter(x => x.st).sort((a, b) => String(b.sat || '').localeCompare(String(a.sat || ''))).slice(0, 100)) } : {}), api: 27 }; };   // all = 처리한 것까지 모두 (「사유원 기사」 화면 pressart.html)
async function pressNewsSet(env, req) {
  const ids = (Array.isArray(req.ids) ? req.ids : [req.id]).map(String), ed = req.edit && typeof req.edit === 'object' ? req.edit : null, st = ['', 'add', 'no', 'del'].includes(req.st) ? req.st : null;
  const im = req.imp && typeof req.imp === 'object' && /^https?:\/\/\S+$/.test(String(req.imp.u || '')) && ['상', '중', '하', 'del', ''].includes(req.imp.v) ? req.imp : null;   // imp:{u 기사 주소, v 상|중|하|del|'', from 예전 주소} = 기사 판단(중요도 · 삭제) — 기사 주소마다 o.imps 에 (2026-12-16 · api 50 · 기자에게 달린 기사도 · 기자 줄은 그대로)
  if (st == null && (req.st != null || (!ed && !im && !req.undel))) throw fail('bad_st');   // edit:{t,m,d,u} = 제목 · 매체 · 날짜 · 주소(api 31) 고치기 (사유원 기사 화면의 고치기 창 · api 30) — st 없이 edit 만 보내도 됨
  const o = await pnLoad(env), by = clT(req.who && req.who.name, 20); let n = 0;
  o.items.forEach(x => { if (!ids.includes(String(x.id))) return; n++;
    if (ed) { if (ed.t != null) { const t = pnText(ed.t).slice(0, 200); if (t) x.t = t; } if (ed.m != null) x.m = pnText(ed.m).slice(0, 80); if (ed.d != null) x.d = /^\d{4}-\d{2}-\d{2}$/.test(String(ed.d))
 ? String(ed.d) : ''; if (ed.u != null) { const u = String(ed.u).trim(); if (/^https?:\/\/\S+$/.test(u) && u.length <= 600) x.u = u; } }

    if (req.undel && x.st === 'del') { x.st = ''; x.sby = ''; x.sat = ''; x.pid = ''; return; }   // 삭제된 기사 되살리기 = 판단전으로 (2026-12-28 · api 111)
    if (st == null || x.st === 'del') return; x.st = st; x.sby = st ? by : ''; x.sat = st ? iso() : ''; x.pid = st === 'add' && /^[a-z0-9]{4,40}$/.test(String(req.pid || '')) ? String(req.pid) : ''; });   // 폐기한 것(del)은 다시 바꾸지 않음
  if (im) { const I = o.imps && typeof o.imps === 'object' ? o.imps : (o.imps = {}), u = String(im.u).slice(0, 600), f = String(im.from || ''); if (f && f !== u) delete I[f]; if (im.v) I[u] = im.v; else delete I[u];
    const D = o.idel && typeof o.idel === 'object' ? o.idel : (o.idel = {}); if (f && f !== u) delete D[f]; if (im.v === 'del') D[u] = { by, at: iso() }; else delete D[u]; n++; }   // idel = 누가 · 언제 삭제했나 (삭제된 기사 목록 · 2026-12-28 · api 111)
  if (n) { await pnSave(env, o); await bumpRev(env); }
  return o;
}

// ---------- 고객 응대 매뉴얼 (manual · 2026-11-24 · manual.html · js/manual.js) ----------
//  한 줄 = 매뉴얼의 한 조각. kind: sec(장 · 글) · prod(상품) · faq(응대 FAQ) · proc(내부 업무 절차) · notice(올린 안내문) · prop(안내문을 정리한 반영 제안)
//  title · cat(구분/카테고리) · start/end(판매 · 운영 기간, 비면 늘) · ord(순서) · data(그 밖의 칸 JSON 글자: 본문 · 가격 · 시간 · 고친 이력 hist 등)
//  manualList → 지워지지 않은 줄 전체 · manualSave {rows} 있으면 고치고 없으면 더함 · manualDel {ids} 지운 표시 · 로그인한 사람만 (내부 연락처 · 링크가 들어 있어 화면 코드(GitHub)에는 넣지 않음)
//  안내문 파일(이미지 · PDF · 워드): manualFilePut {name, mime, data(base64)} → {id} · manualFileGet {id} → {mime, name, data}
let manualReady = false;
async function ensureManual(env) {
  if (manualReady) return;
  await env.DB.batch([
    q(env, "CREATE TABLE IF NOT EXISTS manual (id TEXT PRIMARY KEY, kind TEXT NOT NULL DEFAULT '', cat TEXT NOT NULL DEFAULT '', title TEXT NOT NULL DEFAULT '', start TEXT NOT NULL DEFAULT '', \"end\" TEXT NOT NULL DEFAULT '', ord REAL NOT NULL DEFAULT 0, data TEXT NOT NULL DEFAULT '{}', updated TEXT NOT NULL DEFAULT '', \"by\" TEXT NOT NULL DEFAULT '', deleted TEXT NOT NULL DEFAULT '')"),
    q(env, 'CREATE INDEX IF NOT EXISTS manual_kind ON manual(kind)'),
  ]);
  manualReady = true;
}
const MANUAL_JSON = "json_object('id',id,'kind',kind,'cat',cat,'title',title,'start',start,'end',\"end\",'ord',ord,'data',data,'updated',updated,'by',\"by\")";
async function manualList(env) {
  const r = await q(env, "SELECT json_group_array(" + MANUAL_JSON + ") AS j FROM (SELECT * FROM manual WHERE deleted='' ORDER BY ord, rowid)").first();
  return { __raw: '{"ok":true,"items":' + ((r && r.j) || '[]') + ',"api":11}' };
}
const MANUAL_KINDS = /^(sec|prod|faq|proc|notice|prop)$/;
async function manualSave(env, req) {
  const by = clT(req.who && req.who.name, 20), now = iso(), t = (v, n) => String(v == null ? '' : v).replace(/\r\n?/g, '\n').trim().slice(0, n), ymd = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? String(v) : '';
  const list = (Array.isArray(req.rows) ? req.rows : []).slice(0, 1000).map((r, i) => { const d = typeof r.data === 'string' ? r.data : JSON.stringify(r.data || {});
    if (d.length > 200000) throw fail('한 항목이 너무 깁니다');
    return { id: /^[a-z0-9]{4,40}$/.test(String(r.id || '')) ? String(r.id) : 'm' + rand(6) + i.toString(36), kind: MANUAL_KINDS.test(String(r.kind || '')) ? String(r.kind) : 'sec',
      cat: t(r.cat, 60), title: t(r.title, 200), start: ymd(r.start), end: ymd(r.end), ord: Number(r.ord) || 0, data: d, updated: now, by }; });
  if (!list.length) return [];
  await q(env, 'INSERT INTO manual (id, kind, cat, title, start, "end", ord, data, updated, "by", deleted) SELECT ' + ['id','kind','cat','title','start','end','ord','data','updated','by'].map(k => "json_extract(value,'$." + k + "')").join(',') + ", '' FROM json_each(?1) WHERE true "
    + 'ON CONFLICT(id) DO UPDATE SET kind=excluded.kind, cat=excluded.cat, title=excluded.title, start=excluded.start, "end"=excluded."end", ord=excluded.ord, data=excluded.data, updated=excluded.updated, "by"=excluded."by", deleted=\'\'', JSON.stringify(list)).run();
  return list.map(r => r.id);
}
async function manualDel(env, req) {
  const ids = (Array.isArray(req.ids) ? req.ids : []).map(String).filter(x => /^[a-z0-9]{4,40}$/.test(x)).slice(0, 1000);
  if (!ids.length) return 0;
  const r = await q(env, "UPDATE manual SET deleted=?1, updated=?2 WHERE deleted='' AND id IN (SELECT value FROM json_each(?3))", kstStamp() + ' ' + clT(req.who && req.who.name, 20), iso(), JSON.stringify(ids)).run();
  return (r.meta && r.meta.changes) || 0;
}
const MANUAL_FILE_TYPES = /^(image\/(jpeg|png|gif|webp)|application\/pdf|application\/vnd\.openxmlformats-officedocument\.wordprocessingml\.document|text\/plain)$/;
async function manualFilePut(env, req) {
  const mime = String(req.mime || ''), data = String(req.data || '');
  if (!MANUAL_FILE_TYPES.test(mime)) throw fail('이미지 · PDF · 워드(docx) · 글(txt)만 올릴 수 있습니다');
  if (!data.length) throw fail('빈 파일');
  if (b64Bytes(data) > UPLOAD_MAX) throw fail('10MB 이하만 올릴 수 있습니다');
  const id = 'n' + rand(16), name = cleanName(req.name || '안내문', 80) || '안내문';
  await saveFile(env, id, 'manual', name, mime, data, req.who && req.who.name);
  return { id, name, mime, at: iso() };
}
async function manualFileGet(env, id) {
  const f = await readFile(env, String(id || ''));
  if (!f || f.kind !== 'manual') throw fail('not_allowed');
  return { id: f.id, name: f.name, mime: f.mime, data: f.data };
}

// ---------- 대구대교구 무료입장 명부 (clergy · 2026-11-23) ----------
//  한 줄 = 한 번 방문. 화면(js/clergy.js)은 열 때 · 바뀔 때(rev) 명부 전체를 받아 그 안에서 찾음 (천여 줄 · 약 150KB)
//  clergyList → {items:[{id, date, org, name, pos, phone, note, turn, added, by}], moved}
//  clergyAdd {row} → 회차(그해 같은 사람 방문 수 + 1)를 서버가 세어 넣음 (넣는 문장 안에서 세므로 둘이 같이 넣어도 맞음)
//  clergyDel {id} · clergyImport {rows, replace} (엑셀 불러오기 · replace 면 지금 명부를 지운 표시를 하고 바꿈 · 문장 하나로 모두 넣음 — D1 은 요청 하나에 쿼리 50번까지라)
let clergyReady = false;
async function ensureClergy(env) {   // 표가 없으면 만듦 (schema.sql 을 Console 에서 다시 돌리지 않아도 되게)
  if (clergyReady) return;
  await env.DB.batch([
    q(env, 'CREATE TABLE IF NOT EXISTS clergy (id TEXT PRIMARY KEY, visit_date TEXT NOT NULL DEFAULT \'\', org TEXT NOT NULL DEFAULT \'\', name TEXT NOT NULL DEFAULT \'\', ' +
      'pos TEXT NOT NULL DEFAULT \'\', phone TEXT NOT NULL DEFAULT \'\', note TEXT NOT NULL DEFAULT \'\', turn TEXT NOT NULL DEFAULT \'\', who TEXT NOT NULL DEFAULT \'\', ' +
      'added TEXT NOT NULL DEFAULT \'\', "by" TEXT NOT NULL DEFAULT \'\', updated TEXT NOT NULL DEFAULT \'\', deleted TEXT NOT NULL DEFAULT \'\')'),
    q(env, 'CREATE INDEX IF NOT EXISTS clergy_who ON clergy(who)'),
    q(env, 'CREATE INDEX IF NOT EXISTS clergy_date ON clergy(visit_date)'),
  ]);
  await clergyRewho(env);
  clergyReady = true;
}
const clT = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);
// 같은 사람 = 소속 · 이름 · 연락처가 모두 같음 (2026-11-23 · 화면 js/clergy.js 의 who 와 같은 규칙). 회차는 이것으로 셈
const clOrg = v => normName(v).replace(/^\((재|복|사)\)/, '').replace(/^천주교/, '');
const clWho = (org, name, phone) => clOrg(org) + '|' + normName(name) + '|' + String(phone || '').replace(/\D/g, '');
async function clergyRewho(env) {   // 예전 규칙(이름 · 연락처)으로 적힌 who 를 한 번 다시 적음 (kv clergy_who = '2')
  if ((await kvGet(env, 'clergy_who')) === '2') return;
  const list = (await rows(env, 'SELECT id, org, name, phone FROM clergy')).map(r => ({ id: r.id, w: clWho(r.org, r.name, r.phone) }));
  if (list.length) await q(env, "UPDATE clergy SET who=j.w FROM (SELECT json_extract(value,'$.id') AS id, json_extract(value,'$.w') AS w FROM json_each(?)) AS j WHERE clergy.id=j.id", JSON.stringify(list)).run();
  await kvSet(env, 'clergy_who', '2');
}
function clRow(r, by, i) {
  const o = { id: 'c' + rand(6) + (i == null ? '' : i.toString(36)), date: clT(r.date, 10), org: clT(r.org, 80), name: clT(r.name, 40), pos: clT(r.pos, 30),
    phone: clT(r.phone, 30), note: clT(r.note, 300), turn: clT(r.turn, 20), added: kstStamp(), by: clT(by, 20), updated: iso() };
  o.who = clWho(o.org, o.name, o.phone);
  return o;
}
const CL_JSON = "json_object('id',id,'date',visit_date,'org',org,'name',name,'pos',pos,'phone',phone,'note',note,'turn',turn,'added',added,'by',\"by\")";
async function clergyList(env) {
  const r = await q(env, "SELECT json_group_array(" + CL_JSON + ") AS j FROM (SELECT * FROM clergy WHERE deleted='' ORDER BY visit_date DESC, rowid)").first();
  return { __raw: '{"ok":true,"items":' + ((r && r.j) || '[]') + ',"moved":' + (await kvGet(env, 'clergy_moved') ? 'true' : 'false') + ',"api":8}' };
}
async function clergyAdd(env, req) {
  const o = clRow(req.row || {}, req.who && req.who.name);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(o.date)) throw fail('bad_date');
  if (!o.name) throw fail('no_name');
  await q(env, 'INSERT INTO clergy (id, visit_date, org, name, pos, phone, note, turn, who, added, "by", updated, deleted) ' +
    "SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, (SELECT COUNT(*) + 1 FROM clergy WHERE who=?8 AND deleted='' AND substr(visit_date,1,4)=substr(?2,1,4)) || '회차', ?8, ?9, ?10, ?11, ''",
    o.id, o.date, o.org, o.name, o.pos, o.phone, o.note, o.who, o.added, o.by, o.updated).run();
  const r = await q(env, 'SELECT ' + CL_JSON + ' AS j FROM clergy WHERE id=?', o.id).first();
  return JSON.parse(r.j);
}
async function clergyDel(env, req) {
  const id = String(req.id || ''), by = clT(req.who && req.who.name, 20);
  const r = await q(env, "UPDATE clergy SET deleted=?, updated=? WHERE id=? AND deleted=''", kstStamp() + ' ' + by, iso(), id).run();
  return (r.meta && r.meta.changes) || 0;
}
async function clergyImport(env, req, by) {
  const list = (Array.isArray(req.rows) ? req.rows : []).slice(0, 5000).map((r, i) => clRow(r || {}, by, i)).filter(o => o.name);
  const stmts = [];
  if (req.replace) stmts.push(q(env, "UPDATE clergy SET deleted=?, updated=? WHERE deleted=''", kstStamp() + ' ' + clT(by, 20) + ' (엑셀로 바꿈)', iso()));
  if (list.length) stmts.push(q(env, 'INSERT OR IGNORE INTO clergy (id, visit_date, org, name, pos, phone, note, turn, who, added, "by", updated, deleted) ' +
    "SELECT json_extract(value,'$.id'), json_extract(value,'$.date'), json_extract(value,'$.org'), json_extract(value,'$.name'), json_extract(value,'$.pos'), json_extract(value,'$.phone'), " +
    "json_extract(value,'$.note'), json_extract(value,'$.turn'), json_extract(value,'$.who'), json_extract(value,'$.added'), json_extract(value,'$.by'), json_extract(value,'$.updated'), '' FROM json_each(?)", JSON.stringify(list)));
  stmts.push(q(env, "INSERT INTO kv (k, v) VALUES ('clergy_moved', '1') ON CONFLICT(k) DO UPDATE SET v='1'"));
  await env.DB.batch(stmts);   // 한 묶음(트랜잭션) — 중간에 실패하면 지운 표시도 되돌아감
  return list.length;
}

// 내려받기에 쓰는 SQL (표마다 · seq = 넣은 순서). 틀린 로그인 횟수 · 견적 요청 수 제한 같은 잠깐 쓰는 값은 뺌
const EXPORT_SQL = () => { const tail = ' WHERE rowid>? ORDER BY rowid LIMIT ?'; return {
  calls: 'SELECT rowid AS seq, id, call_type, visit_date, updated, deleted, data FROM calls' + tail,
  members: 'SELECT rowid AS seq, emp, name, phone, added, "by", deleted FROM members' + tail,
  quotereq: 'SELECT rowid AS seq, ' + QR_COLS + ' FROM quotereq' + tail,
  quote_history: 'SELECT rowid AS seq, id, at, data FROM quote_history' + tail,
  files: 'SELECT rowid AS seq, id, kind, name, mime, size, at, "by" FROM files' + tail,
  file_chunks: 'SELECT rowid AS seq, id, n, data FROM file_chunks' + tail,
  press: 'SELECT rowid AS seq, id, list, cat, media, name, pos, phone, email, memo, ord, updated, "by", deleted, beat, beatsrc, arts, upd, star, kind FROM press' + tail,
  manual: 'SELECT rowid AS seq, id, kind, cat, title, start, "end", ord, data, updated, "by", deleted FROM manual' + tail,
  clergy: 'SELECT rowid AS seq, id, visit_date, org, name, pos, phone, note, turn, who, added, "by", updated, deleted FROM clergy' + tail,
  kv: "SELECT rowid AS seq, k, v FROM kv WHERE rowid>? AND k NOT LIKE 'fail:%' AND k<>'qr_rate' AND k<>'rev' AND k<>'wx' AND k<>'cachev' ORDER BY rowid LIMIT ?",
}; };

// ---------- 바뀜 기다리기 (2026-11-23 · 다른 컴퓨터에도 바로) ----------
//  kv 'rev' = 공유 기록이 마지막으로 바뀐 일시. 저장 · 삭제 · 고객 견적 요청 · 담당 지정 때마다 올림 (bumpRev)
//  동작 wait {rev}: 화면이 알고 있는 rev 와 달라질 때까지 서버가 붙잡고 기다렸다가(1초마다 확인 · 길어야 약 25초) 바뀌는 순간 답함 → 화면은 답을 받자마자 목록을 다시 받고 곧바로 또 기다림
//  = 서버가 먼저 알려 주는 것과 같은 효과 (약 1초 안). 요청 수는 화면이 25초마다 묻던 예전과 비슷 (바뀐 것이 없으면 25초에 한 번)
//  무료 요금제: 기다리는 시간은 CPU 시간에 안 들어감 · D1 조회는 요청 하나에 50번까지 → 25번만 확인
//  2026-12-31 (api 129 · D1 하루 읽기 한도): 확인을 2초마다 · 12번(약 24초)으로 · 같은 서버(isolate)에서 기다리는 화면들은 방금(1.5초 안) 읽은 rev 를 같이 씀
const revSeen = { v: null, at: 0 };
const bumpRev = async env => { const v = iso(); await kvSet(env, 'rev', v); revSeen.v = v; revSeen.at = Date.now(); };
const readRev = async env => { if (revSeen.v != null && Date.now() - revSeen.at < 1500) return revSeen.v; const v = (await kvGet(env, 'rev')) || '0'; revSeen.v = v; revSeen.at = Date.now(); return v; };
const WAIT_TICKS = 12, WAIT_MS = 2000;
async function waitRev(env, have) {
  let cur = '';
  for (let i = 0; i < WAIT_TICKS; i++) {
    cur = await readRev(env);
    if (!have || cur !== have) return { ok: true, rev: cur, changed: !!have };
    await new Promise(r => setTimeout(r, WAIT_MS));
  }
  return { ok: true, rev: cur, changed: false };
}

// ---------- 날씨 (2026-12-03 · 첫 화면 공지사항의 고정 공지 「군위 날씨」 · js/weather.js) ----------
//  기상청 단기예보 조회서비스(공공데이터포털 · 비밀 값 KMA_KEY = 일반 인증키 · Decoding · Encoding 어느 것이든) · 로그인 없이(공개 자료 · 받을 자리가 정해져 있음)
//  kv 'wx' 에 30분 기억 — 그 사이 누가 불러도 기상청을 다시 부르지 않음 (한 번 받을 때 기상청 2번 + 비 · 눈이 있으면 17번)
//  사유원: 오늘 02시 발표(02:15 전이면 어제 23시 발표)로 오늘 8~18시를 채우고, 더 최근 발표가 있으면 그 시각부터 덮어씀
//  그 시간대에 비 · 눈이 있으면 17개 시 · 도(도청 · 시청 자리)의 같은 시간대를 02시 발표로
//  강수는 시간당(1시간 강수량 PCP) — 시 · 도마다 p = 그 시간대 합(예전 화면용) · pm = 그 시간대에서 가장 많은 시간당 강수 (2026-12-05 운영팀 「시간당 강우로 다 바꿔」 · api 23 · 기억 칸 'wx' → 'wx2')
const WX_HERE = [36.06, 128.66];   // 사유원 (경북 군위 부계면 · 대략)
const WX_REG = [['11', 37.5665, 126.9780], ['26', 35.1796, 129.0756], ['27', 35.8714, 128.6014], ['28', 37.4563, 126.7052], ['29', 35.1595, 126.8526], ['30', 36.3504, 127.3845], ['31', 35.5384, 129.3114], ['50', 36.4800, 127.2890], ['41', 37.2636, 127.0286], ['42', 37.8813, 127.7298], ['43', 36.6424, 127.4890], ['44', 36.6588, 126.6728], ['45', 35.8242, 127.1480], ['46', 34.8161, 126.4629], ['47', 36.5684, 128.7294], ['48', 35.2280, 128.6811], ['49', 33.4996, 126.5312]];
function wxGrid(lat, lon) {   // 경위도 → 기상청 격자(nx, ny) — 기상청이 낸 람베르트 변환 그대로
  const RE = 6371.00877 / 5.0, D = Math.PI / 180, s1 = 30 * D, s2 = 60 * D, olon = 126 * D, olat = 38 * D;
  let sn = Math.log(Math.cos(s1) / Math.cos(s2)) / Math.log(Math.tan(Math.PI * 0.25 + s2 * 0.5) / Math.tan(Math.PI * 0.25 + s1 * 0.5));
  const sf = Math.pow(Math.tan(Math.PI * 0.25 + s1 * 0.5), sn) * Math.cos(s1) / sn, ro = RE * sf / Math.pow(Math.tan(Math.PI * 0.25 + olat * 0.5), sn);
  const ra = RE * sf / Math.pow(Math.tan(Math.PI * 0.25 + lat * D * 0.5), sn);
  let th = lon * D - olon; if (th > Math.PI) th -= 2 * Math.PI; if (th < -Math.PI) th += 2 * Math.PI; th *= sn;
  return [Math.floor(ra * Math.sin(th) + 43 + 0.5), Math.floor(ro - ra * Math.cos(th) + 136 + 0.5)];
}
const wxKst = () => new Date(Date.now() + 9 * 36e5);
const wxYmd = d => d.toISOString().slice(0, 10).replace(/-/g, '');
function wxBases() {   // [하루 전체를 채울 발표, (있으면) 가장 최근 발표] — 발표 뒤 15분쯤부터 받을 수 있음
  const d = wxKst(), hm = d.getUTCHours() * 60 + d.getUTCMinutes(), today = wxYmd(d);
  const day = hm >= 135 ? { date: today, time: '0200' } : { date: wxYmd(new Date(d.getTime() - 864e5)), time: '2300' };
  let last = null; for (const h of [23, 20, 17, 14, 11, 8, 5]) if (hm >= h * 60 + 15) { last = { date: today, time: String(h).padStart(2, '0') + '00' }; break; }
  return last && last.time !== day.time ? [day, last] : [day];
}
async function wxFetch(env, base, nx, ny, n) {
  const k = String(env.KMA_KEY).trim(), key = k.includes('%') ? k : encodeURIComponent(k);
  const r = await fetch(`https://apis.data.go.kr/1360000/VilageFcstInfoService_2.0/getVilageFcst?serviceKey=${key}&pageNo=1&numOfRows=${n}&dataType=JSON&base_date=${base.date}&base_time=${base.time}&nx=${nx}&ny=${ny}`);
  let j; try { j = JSON.parse(await r.text()); } catch (e) { throw new Error('kma_bad_response ' + r.status); }   // 열쇠가 틀리면 기상청이 JSON 이 아닌 글자로 답함
  const h = j && j.response && j.response.header; if (!h || h.resultCode !== '00') throw new Error('kma_' + ((h && h.resultCode) || 'err') + (h && h.resultMsg ? ' ' + h.resultMsg : ''));
  return (((j.response.body || {}).items || {}).item) || [];
}
const wxPcp = v => { v = String(v == null ? '' : v); if (!v || v === '강수없음' || v === '0') return 0; if (/미만/.test(v)) return 0.5; const m = v.match(/[\d.]+/); return m ? +m[0] : 0; };   // 「1.0mm 미만」 → 0.5 · 「30.0~50.0mm」 → 30
function wxHours(items, day, out) {   // 그날 8~18시만 · 시간마다 {h, t 기온, rh 습도, ws 풍속, wd 풍향, sky 하늘(1 맑음 · 3 구름많음 · 4 흐림), pty 강수 형태(0 없음 · 1 비 · 2 비/눈 · 3 눈 · 4 소나기), p 강수량 수, pt 기상청 글자}
  out = out || {};
  for (const it of items) { if (String(it.fcstDate) !== day) continue; const h = +String(it.fcstTime).slice(0, 2); if (h < 8 || h > 18) continue;
    const o = out[h] || (out[h] = { h }), v = it.fcstValue, c = it.category;
    if (c === 'TMP') o.t = +v; else if (c === 'REH') o.rh = +v; else if (c === 'WSD') o.ws = +v; else if (c === 'VEC') o.wd = +v;
    else if (c === 'SKY') o.sky = +v; else if (c === 'PTY') o.pty = +v; else if (c === 'PCP') { o.p = wxPcp(v); o.pt = String(v); } }
  return out;
}
// 기상특보 (2026-12-03 · 운영팀 「기상특보가 있는 날에는 기상특보도」) — 기상청 기상특보 조회서비스 getPwnStatus(지금 발효 중인 특보 전체 글) 에서 군위가 든 줄만
//  같은 열쇠 KMA_KEY 로 부름(공공데이터포털에서 「기상청_기상특보 조회서비스」도 활용신청해야 함 · 안 돼 있으면 특보 없이 날씨만)
//  글 모양: 「o 한파주의보 : 대구, 경상북도(구미, 칠곡, …)」 한 줄에 한 특보 — 지역에 「군위」가 있거나 「대구」 전체(괄호 없이)면 사유원에 걸린 특보
function wxWarnParse(t) {
  const out = [];
  for (const line of String(t || '').split(/\r?\n/)) {
    const m = line.match(/^\s*o\s*([^:：]+?)\s*[:：]\s*(.+)$/); if (!m) continue;
    const kind = m[1].replace(/\s+/g, ''), reg = m[2];
    if (!/(주의보|경보)$/.test(kind)) continue;
    if (/군위/.test(reg) || /(^|[\s,·])대구(?!\s*\()/.test(reg)) { if (!out.includes(kind)) out.push(kind); }
  }
  return out;
}
async function wxWarn(env) {   // [특보 이름 …] · 못 받으면 null (날씨는 그대로)
  try {
    const k = String(env.KMA_KEY).trim(), key = k.includes('%') ? k : encodeURIComponent(k);
    const r = await fetch(`https://apis.data.go.kr/1360000/WthrWrnInfoService/getPwnStatus?serviceKey=${key}&pageNo=1&numOfRows=10&dataType=JSON`);
    const j = JSON.parse(await r.text()), h = j && j.response && j.response.header;
    if (!h) return null; if (h.resultCode === '03') return [];   // 03 = 자료 없음(발효 중인 특보 없음)
    if (h.resultCode !== '00') return null;
    const it = (((j.response.body || {}).items || {}).item) || [];
    return wxWarnParse((it[0] || {}).t6);
  } catch (e) { return null; }
}
async function weather(env) {
  if (!env.KMA_KEY) return { ok: false, error: 'no_key', api: 23 };
  const day = wxYmd(wxKst());
  try { const c = JSON.parse((await kvGet(env, 'wx2')) || 'null'); if (c && c.day === day && Date.now() - c.at < 30 * 60 * 1000) return { ok: true, ...c, cached: true, api: 23 }; } catch (x) { /* 다시 받음 */ }
  const bases = wxBases(), [nx, ny] = wxGrid(WX_HERE[0], WX_HERE[1]);
  const hrs = wxHours(await wxFetch(env, bases[0], nx, ny, 300), day);
  if (bases[1]) wxHours(await wxFetch(env, bases[1], nx, ny, 160), day, hrs);   // 최근 발표가 덮어씀 (지난 시각은 앞 발표 그대로)
  const here = Object.values(hrs).filter(o => o.t != null).sort((a, b) => a.h - b.h);
  if (!here.length) throw new Error('kma_empty');
  let nat = null;
  if (here.some(o => o.p > 0 || o.pty > 0)) {
    nat = await Promise.all(WX_REG.map(async ([k, la, lo]) => { try {
      const [x, y] = wxGrid(la, lo), rs = Object.values(wxHours(await wxFetch(env, bases[0], x, y, 300), day)).filter(o => o.t != null), T = rs.map(o => o.t);
      const RK = { 3: 4, 2: 3, 1: 2, 4: 1 }, pty = rs.reduce((m, o) => (RK[o.pty] || 0) > (RK[m] || 0) ? o.pty : m, 0);   // 그 시간대에서 가장 센 것: 눈 > 비/눈 > 비 > 소나기
      return { k, p: +rs.reduce((s, o) => s + (o.p || 0), 0).toFixed(1), pm: Math.max(0, ...rs.map(o => o.p || 0)), pty, sky: Math.max(0, ...rs.map(o => o.sky || 0)), hi: T.length ? Math.max(...T) : null, lo: T.length ? Math.min(...T) : null };
    } catch (e) { return { k, err: 1 }; } }));
  }
  const warn = await wxWarn(env);   // 군위에 걸린 기상특보 (못 받으면 null)
  const out = { at: Date.now(), day, base: bases.map(b => b.date + b.time), here, nat, warn, src: 'kma' };
  await kvSet(env, 'wx2', JSON.stringify(out));
  return { ok: true, ...out, api: 23 };
}

// 다른 날 날씨 (2026-12-16 · api 48 · 운영팀 「오늘 이외의 날씨도 모두 기상청에서」 · 동작 weather 에 day:'YYYY-MM-DD' — day 가 없으면 예전 그대로 오늘)
//  앞날(내일 ~ 글피) = 기상청 단기예보(같은 getVilageFcst · 가장 최근 발표) · 지난 날(어제 ~ 365일 전) = 기상청 종관(ASOS) 시간자료 대구 관측소(143 · 사유원에서 약 20km)
//  ASOS 는 공공데이터포털에서 「기상청_지상(종관, ASOS) 시간자료 조회서비스」 도 활용신청해야 함(같은 열쇠 KMA_KEY) — 안 돼 있으면 오류 → 화면이 그때만 Open-Meteo 로
//  돌려주는 모양은 오늘과 같음: here = [{h, t, rh, ws, wd, sky, pty, p, pt}] · 지난 날 sky 는 전운량(0~5 맑음 · 6~8 구름많음 · 9~10 흐림)으로 · 비/눈은 시간 강수량 + 기온(0° 이하면 눈)
//  비 · 눈이 있으면 nat(17개 시 · 도) — 앞날은 도청 · 시청 자리 예보 · 지난 날은 시 · 도마다 대표 ASOS 관측소 · kv 'wxdays' 에 날마다 기억(지난 날 = 그대로 · 어제는 3시간 · 앞날은 30분 · 최근 40날만)
const WX_ASOS_HERE = 143;   // 대구 (2026-12-16 운영팀이 고름)
const WX_ASOS_REG = { '11': 108, '26': 159, '27': 143, '28': 112, '29': 156, '30': 133, '31': 152, '50': 239, '41': 119, '42': 101, '43': 131, '44': 177, '45': 146, '46': 165, '47': 136, '48': 155, '49': 184 };   // 서울 · 부산 · 대구 · 인천 · 광주 · 대전 · 울산 · 세종 · 수원 · 춘천 · 청주 · 홍성 · 전주 · 목포 · 안동 · 창원 · 제주
async function wxAsos(env, stn, ymd8) {
  const k = String(env.KMA_KEY).trim(), key = k.includes('%') ? k : encodeURIComponent(k);
  const r = await fetch(`https://apis.data.go.kr/1360000/AsosHourlyInfoService/getWthrDataList?serviceKey=${key}&pageNo=1&numOfRows=24&dataType=JSON&dataCd=ASOS&dateCd=HR&startDt=${ymd8}&startHh=08&endDt=${ymd8}&endHh=18&stnIds=${stn}`);
  const tx = await r.text(), peek = () => ' ' + r.status + ' ' + tx.replace(/\s+/g, ' ').slice(0, 160);   // 못 받았을 때 기상청이 준 글 앞부분(열쇠는 들어 있지 않음)
  let j; try { j = JSON.parse(tx); } catch (e) { throw new Error('asos_bad_response' + peek()); }   // 활용신청이 안 됐으면 JSON 이 아닌 글자로 답함
  const h = j && j.response && j.response.header; if (!h || h.resultCode !== '00') throw new Error('asos_' + ((h && h.resultCode) || 'err') + (h && h.resultMsg ? ' ' + h.resultMsg : '') + (h ? '' : peek()));
  const num = v => (v === '' || v == null || isNaN(+v)) ? null : +v;
  return ((((j.response.body || {}).items || {}).item) || []).map(it => {
    const hh = +String(it.tm || '').slice(11, 13), t = num(it.ta), p = num(it.rn) || 0, c = num(it.dc10Tca);
    return { h: hh, t, rh: num(it.hm), ws: num(it.ws), wd: num(it.wd), sky: c == null ? null : c <= 5 ? 1 : c <= 8 ? 3 : 4, pty: p > 0 ? (t != null && t <= 0 ? 3 : 1) : 0, p, pt: p > 0 ? p + 'mm' : '' };
  }).filter(o => o.h >= 8 && o.h <= 18 && o.t != null).sort((a, b) => a.h - b.h);
}
async function weatherDay(env, day) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) throw new Error('bad_day');
  const today = wxKst().toISOString().slice(0, 10); if (day === today) return weather(env);
  if (!env.KMA_KEY) return { ok: false, error: 'no_key', api: 48 };
  const dd = Math.round((Date.parse(day) - Date.parse(today)) / 864e5); if (dd < -365 || dd > 3) return { ok: false, error: 'out_of_range', api: 48 };
  const d8 = day.replace(/-/g, ''), past = dd < 0;
  let all = {}; try { all = JSON.parse((await kvGet(env, 'wxdays')) || '{}') || {}; } catch (x) { all = {}; }
  const c = all[d8], ttl = past ? (dd === -1 ? 3 * 36e5 : Infinity) : 30 * 60 * 1000;
  if (c && Date.now() - c.at < ttl) return { ok: true, ...c, cached: true, api: 48 };
  let here, nat = null, base = null;
  const wet = rs => rs.some(o => o.p > 0 || o.pty > 0);
  const natOf = rs => { const T = rs.map(o => o.t), RK = { 3: 4, 2: 3, 1: 2, 4: 1 }, pty = rs.reduce((m, o) => (RK[o.pty] || 0) > (RK[m] || 0) ? o.pty : m, 0);
    return { p: +rs.reduce((s, o) => s + (o.p || 0), 0).toFixed(1), pm: Math.max(0, ...rs.map(o => o.p || 0)), pty, sky: Math.max(0, ...rs.map(o => o.sky || 0)), hi: T.length ? Math.max(...T) : null, lo: T.length ? Math.min(...T) : null }; };
  if (past) {
    here = await wxAsos(env, WX_ASOS_HERE, d8);
    if (!here.length) throw new Error('asos_empty');
    if (wet(here)) nat = await Promise.all(WX_REG.map(async ([k]) => { try { return { k, ...natOf(await wxAsos(env, WX_ASOS_REG[k], d8)) }; } catch (e) { return { k, err: 1 }; } }));
  } else {
    const bs = wxBases(); base = bs[bs.length - 1]; const [nx, ny] = wxGrid(WX_HERE[0], WX_HERE[1]);
    here = Object.values(wxHours(await wxFetch(env, base, nx, ny, 1500), d8)).filter(o => o.t != null).sort((a, b) => a.h - b.h);
    if (here.length < 11) throw new Error('kma_not_yet');   // 그날 8~18시가 아직 예보에 다 없음(글피 · 이른 발표) → 화면이 Open-Meteo 로
    if (wet(here)) nat = await Promise.all(WX_REG.map(async ([k, la, lo]) => { try { const [x, y] = wxGrid(la, lo); return { k, ...natOf(Object.values(wxHours(await wxFetch(env, base, x, y, 1500), d8)).filter(o => o.t != null)) }; } catch (e) { return { k, err: 1 }; } }));
  }
  const out = { at: Date.now(), day: d8, kind: past ? 'past' : 'fc', stn: past ? WX_ASOS_HERE : null, base: base ? [base.date + base.time] : null, here, nat, src: 'kma' };
  all[d8] = out; const keys = Object.keys(all).sort((a, b) => all[b].at - all[a].at); keys.slice(40).forEach(x => delete all[x]);
  await kvSet(env, 'wxdays', JSON.stringify(all));
  return { ok: true, ...out, api: 48 };
}

// ---------- 견적서 메일 보내기 (2026-12-12 · api 37 · 동작 mailSend · 로그인한 사람만) ----------
//  견적서 화면의 「메일 보내기」: 회사 메일 서버(SMTP · 587 · STARTTLS)에 붙어 공용 주소에서 고객에게 보냄 — 받는 사람 + 숨은 참조로 공용 주소에도 한 통(보낸 사본)
//  비밀 값(Cloudflare › Settings › Variables and Secrets · Type = Secret): MAIL_USER = 메일 주소(로그인 아이디이자 보내는 주소) · MAIL_PASS = 그 메일의 비밀번호. 둘 중 하나라도 없으면 「메일 설정이 아직 안 됐습니다」
//  테스트 서버(TEST_SYNC_KEY 가 있는 서버)도 받는 사람에게 실제로 보냄 (2026-12-12 api 38 운영팀 「테스트 사이트에서 고객에게 갈 수 있도록」 · 그 전에는 공용 주소로만) — 제목 앞에 [테스트] 만 붙음
//  가짜 DB(js/devcf.js · env.MOCK)는 브라우저 안이라 소켓이 없음 → 메일 글만 만들고(globalThis.SY_MAIL_LAST 로 들여다봄) 보낸 것처럼 답함
//  첨부는 화면이 base64 를 76자마다 줄바꿈해 보냄 (서버는 그대로 흘려보내기만 — 큰 글을 다시 자르지 않음) · 보낸 기록은 그 발급 내역(quote_history data)의 mails 에 한 줄씩 (새 표 · 새 칸 없음)
const MAIL_HOST = 'smtp.whoisworks.com', MAIL_PORT = 587, MAIL_MAX = 14 * 1024 * 1024, MAIL_WAIT = 25000;   // 첨부 base64 모두 더해 14MB 글자(파일로는 10MB 쯤)까지
const MAIL_ADDR = /^[^\s@<>(),;:"\\]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/;
const b64utf = s => { const u = new TextEncoder().encode(String(s)); let b = ''; for (let i = 0; i < u.length; i += 0x8000) b += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(b); };
//  머리줄의 한글 (RFC 2047): 45바이트씩 끊어 =?UTF-8?B?…?= 여러 개로 (글자 가운데를 자르지 않음)
const mimeWord = s => { const out = []; let cur = '', n = 0; for (const ch of String(s)) { const l = new TextEncoder().encode(ch).length; if (n + l > 45) { out.push(cur); cur = ''; n = 0; } cur += ch; n += l; } if (cur) out.push(cur); return out.map(c => '=?UTF-8?B?' + b64utf(c) + '?=').join('\r\n '); };
const mimeName = s => encodeURIComponent(s).replace(/['()*!]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase());   // 첨부 이름 (RFC 2231 filename*)
//  메일 글 (머리줄 + 본문 + 첨부) 을 조각들로 — 첨부의 큰 base64 는 따로 한 조각 (이어 붙여 복사하지 않게)
function mailBuild(m) {
  const bd = '=_sy_' + rand(12), dom = m.from.split('@')[1] || 'localhost', parts = [];
  const text = b64utf(String(m.text || '').replace(/\r\n?/g, '\n').replace(/\n/g, '\r\n')).match(/.{1,76}/g) || [''];
  parts.push(['From: ' + mimeWord(m.fromName) + ' <' + m.from + '>', 'To: ' + m.to.map(a => '<' + a + '>').join(',\r\n '), 'Reply-To: <' + m.from + '>', 'Subject: ' + mimeWord(m.subject),
    'Date: ' + new Date().toUTCString().replace('GMT', '+0000'), 'Message-ID: <' + rand(16) + '@' + dom + '>', 'MIME-Version: 1.0', 'Content-Type: multipart/mixed;\r\n boundary="' + bd + '"', '',
    '--' + bd, 'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: base64', '', text.join('\r\n'), ''].join('\r\n'));
  for (const f of m.files) {
    parts.push(['--' + bd, 'Content-Type: application/pdf;\r\n name="' + mimeWord(f.name) + '"', 'Content-Transfer-Encoding: base64', "Content-Disposition: attachment;\r\n filename*=UTF-8''" + mimeName(f.name), '', ''].join('\r\n'));
    parts.push(f.data); parts.push('\r\n');
  }
  parts.push('--' + bd + '--\r\n');
  return parts;
}
//  SMTP 로 보내기 — 실패하면 운영팀이 읽을 글로 던짐 (비밀번호 · 계정은 글에 넣지 않음)
async function smtpSend(env, from, rcpt, parts) {
  const { connect } = await import('cloudflare:sockets');   // 서버(Cloudflare)에만 있는 것이라 쓸 때 부름 (맨 위에서 부르면 가짜 DB 가 이 파일을 못 읽음)
  const enc = new TextEncoder(), dec = new TextDecoder();
  let sock = connect({ hostname: MAIL_HOST, port: MAIL_PORT }, { secureTransport: 'starttls' }), rd, wr, buf = '', timer;
  const use = s => { rd = s.readable.getReader(); wr = s.writable.getWriter(); buf = ''; };
  const reply = async () => { for (;;) { const m = buf.match(/^(?:\d{3}-[^\n]*\n)*(\d{3})(?: [^\n]*)?\n/); if (m) { buf = buf.slice(m[0].length); return { code: +m[1], text: m[0].trim() }; }
    const { value, done } = await rd.read(); if (done) throw fail('메일 서버가 연결을 끊었습니다'); buf += dec.decode(value, { stream: true }); } };
  const cmd = async (line, want, what, quiet) => { if (line != null) await wr.write(enc.encode(line + '\r\n')); const r = await reply();
    if (!want.includes(r.code)) throw fail(what + ' (' + r.code + (quiet ? '' : ' · ' + r.text.replace(/\s+/g, ' ').slice(0, 120)) + ')'); return r; };
  const run = async () => {
    use(sock);
    await cmd(null, [220], '메일 서버가 받지 않았습니다');
    await cmd('EHLO sayuwon.com', [250], '메일 서버 인사에 실패했습니다');
    await cmd('STARTTLS', [220], '메일 서버와 암호화 연결을 못 했습니다');
    rd.releaseLock(); wr.releaseLock(); sock = sock.startTls(); use(sock);   // 암호화된 새 연결 (앞 연결은 여기서 끝)
    const hi = await cmd('EHLO sayuwon.com', [250], '메일 서버 인사에 실패했습니다');
    const bad = '메일 계정 · 비밀번호가 맞지 않습니다 — Cloudflare 의 비밀 값 MAIL_USER · MAIL_PASS 를 확인해 주세요';
    if (/AUTH[ =][^\n]*\bLOGIN\b/i.test(hi.text) || !/AUTH[ =][^\n]*\bPLAIN\b/i.test(hi.text)) { await cmd('AUTH LOGIN', [334], bad, 1); await cmd(b64utf(String(env.MAIL_USER).trim()), [334], bad, 1); await cmd(b64utf(String(env.MAIL_PASS)), [235], bad, 1); }
    else await cmd('AUTH PLAIN ' + b64utf('\0' + String(env.MAIL_USER).trim() + '\0' + String(env.MAIL_PASS)), [235], bad, 1);
    await cmd('MAIL FROM:<' + from + '>', [250], '보내는 주소를 메일 서버가 받지 않았습니다');
    for (const a of rcpt) await cmd('RCPT TO:<' + a + '>', [250, 251], '받는 주소를 메일 서버가 받지 않았습니다: ' + a);
    await cmd('DATA', [354], '메일 서버가 내용을 받지 않았습니다');
    for (const p of parts) await wr.write(enc.encode(p));
    await cmd('.', [250], '메일 서버가 메일을 받지 않았습니다');
    try { await wr.write(enc.encode('QUIT\r\n')); } catch (x) {}
  };
  try { await Promise.race([run(), new Promise((_, no) => { timer = setTimeout(() => no(fail('메일 서버가 답하지 않습니다 (시간 초과)')), MAIL_WAIT); })]); }
  finally { clearTimeout(timer); try { await sock.close(); } catch (x) {} }
}
async function mailSend(env, req) {
  const who = String((req.who && req.who.name) || ''), mock = !!env.MOCK, test = !!env.TEST_SYNC_KEY;
  const to = [...new Set(String(req.to || '').split(/[,;\s]+/).map(s => s.trim()).filter(Boolean))];
  if (!to.length) throw fail('받는 사람 주소를 넣어 주세요');
  const wrong = to.filter(a => !MAIL_ADDR.test(a) || a.length > 200);
  if (wrong.length) throw fail('메일 주소 모양이 맞지 않습니다: ' + wrong[0].slice(0, 60));
  if (to.length > 10) throw fail('받는 사람은 10명까지 넣을 수 있습니다');
  const subject = String(req.subject || '').replace(/[\r\n]+/g, ' ').trim().slice(0, 300), text = String(req.text || '').slice(0, 20000);
  if (!subject) throw fail('메일 제목을 넣어 주세요');
  const files = (Array.isArray(req.files) ? req.files : []).slice(0, 6).map(f => ({ name: String((f && f.name) || '').replace(/[\r\n"\\/]+/g, ' ').trim().slice(0, 150), data: String((f && f.data) || '').trim() }));
  if (!files.length || files.some(f => !f.name || !f.data)) throw fail('첨부할 파일이 없습니다 — 먼저 출력해 주세요');
  if (files.some(f => !/\.pdf$/i.test(f.name) || f.data.includes('\n.') || f.data.includes('\r.') || (f.data.length > 1000 && !f.data.slice(0, 1000).includes('\n')))) throw fail('첨부 파일을 읽지 못했습니다');
  if (files.reduce((s, f) => s + f.data.length, 0) > MAIL_MAX) throw fail('첨부 파일이 너무 큽니다 (모두 더해 10MB 까지)');
  if (!mock && (!env.MAIL_USER || !env.MAIL_PASS)) throw fail('메일 설정이 아직 안 됐습니다');
  const from = mock ? 'mock@example.com' : String(env.MAIL_USER).trim();
  if (!MAIL_ADDR.test(from)) throw fail('메일 설정이 아직 안 됐습니다');
  const m = { from, fromName: '사유원', to, subject: (test ? '[테스트] ' : '') + subject, files,
    text };
  const parts = mailBuild(m);
  if (mock) globalThis.SY_MAIL_LAST = { rcpt: [...new Set([...to, from])], head: parts[0], files: parts.filter((p, i) => i && p.length < 2000) };
  else await smtpSend(env, from, [...new Set([...to, from])], parts);   // 받는 사람 + 숨은 참조로 공용 주소 (머리줄에는 적지 않음)
  // 보낸 기록: 그 발급 내역 줄의 mails 에 한 줄 (보내기에 성공했을 때만 여기까지 옴)
  const at = iso(), rec = { at, to: to.join(', '), by: who }; let logged = 0;
  for (const id of (Array.isArray(req.ids) ? req.ids : []).slice(0, 4)) { try {
    const row = await q(env, 'SELECT data FROM quote_history WHERE id=?', String(id)).first(); if (!row) continue;
    const h = JSON.parse(row.data); h.mails = (Array.isArray(h.mails) ? h.mails : []).concat([rec]);
    await q(env, 'UPDATE quote_history SET data=? WHERE id=?', JSON.stringify(h), String(id)).run(); logged++; } catch (x) {} }
  return { ok: true, ...rec, logged, ...(test ? { test: true } : {}), ...(mock ? { fake: true } : {}), api: 38 };
}

// ---------- 요청 하나 처리 (예전 Apps Script 의 doPost 와 같은 순서) ----------
export async function api(req, env, origin = '', ip = '') {
  const a = req.action, err = (pre, e) => ({ ok: false, error: pre + String((e && e.message) || e) });
  // 로그인 없이 되는 것
  if (a === 'login') { if (isBlocked(await failState(env, ip))) return { ok: false, error: 'too_many' };   // 로그인 확인 (이름 + 전화번호 또는 사번이 멤버인지 · 맞으면 사번을 돌려줌 · 2026-12-04 api 22) · 틀린 로그인이 이어지면 잠시 막음
    const id = req.id != null ? req.id : req.emp;   // 새 화면 = id(전화번호 또는 사번) · 예전 화면 = emp
    const r = await memberLogin(env, req.name, id); if (!r.member) await noteFail(env, ip, req.name, id); return r; }
  if (a === 'quoteGet' && !req.history) return { ok: true, data: await readCatalog(env), historyApi: 3 };   // 품목 목록(가격표)은 로그인 없이 읽기
  if (a === 'mentList') { try { const o = await getItem(env, 'mentdb'); return { ok: true, ment: o && !o.deleted ? { history: o.history, saved: o.saved } : null }; } catch (e) { return err('mentlist: ', e); } }   // 전화응대 멘트 읽기
  if (a === 'menuGet') { try { const o = await getItem(env, 'menudb'); return { ok: true, menu: o && !o.deleted ? { history: o.history, updated: o.updated } : null, api: 12 }; } catch (e) { return err('menuget: ', e); } }   // 메뉴 설정 읽기 (PC · 모바일에 보일 메뉴 · 2026-11-26 · api 12 — 로그인하지 않은 화면의 메뉴도 이 설정을 따라야 해서 로그인 없이)
  if (a === 'mentImgGet') { try { return { ok: true, file: await mentImgGet(env, String(req.id || '')) }; } catch (e) { return err('mentimg: ', e); } }   // 멘트 이미지 한 장
  if (a === 'bookList') { try { return { ok: true, items: await bookList(env), api: 6, srv: 15 }; } catch (e) { return err('booklist: ', e); } }   // 예약 현황 공유 목록 (연락처 칸은 빼고 줌)
  if (a === 'fnbList') { try { const items = await fnbList(env); return items ? { ok: true, items, api: 39 } : { ok: true, off: true, api: 39 }; } catch (e) { return err('fnblist: ', e); } }   // 식음업장 메뉴 보기만 (로그인 없이 · 메뉴설정의 「로그인 없이」가 켜져 있을 때만 · 2026-12-14 · api 39)
  if (a === 'lostList') { try { return { ok: true, items: await lostList(env), cfg: await lostCfg(env), api: 15 }; } catch (e) { return err('lostlist: ', e); } }   // 분실물 목록 (로그인 없이 보는 화면용)
  if (a === 'shareGet') { try { return { ok: true, item: await shareGet(env, String(req.id || '')), api: 17 }; } catch (e) { return err('', e); } }   // 기업 프로모션 · 협업 여행사 표 보기만 (로그인 없이 · 칸을 골라 줌 · 2026-12-01 · api 17)
  if (a === 'lostAdd') { try { const id = await lostAdd(env, req); await bumpRev(env); return { ok: true, id, api: 9 }; } catch (e) { return err('', e); } }   // 분실물 접수
  if (a === 'accAdd') { try { const id = await accAdd(env, req); await bumpRev(env); return { ok: true, id, api: 16 }; } catch (e) { return err('', e); } }   // 사고 접수 (로그인 없이 · 휴대폰 · 2026-12-01 · api 16)
  if (a === 'accImgPut') { try { return { ok: true, file: await accImgPut(env, req), api: 16 }; } catch (e) { return err('', e); } }   // 사고 사진 올리기 (로그인 없이)
  if (a === 'lostImgPut') { try { return { ok: true, file: await lostImgPut(env, req), api: 9 }; } catch (e) { return err('', e); } }   // 습득물 사진 올리기
  if (a === 'bookAdd') { try { const item = await bookAdd(env, req); await bumpRev(env); return { ok: true, item, api: 6 }; } catch (e) { return err('bookadd: ', e); } }   // 예약 현황에 직접 추가
  if (a === 'quoteReqAdd') { try { const id = await quoteReqAdd(env, req.item || {}); await bumpRev(env); return { ok: true, id, api: 7 }; } catch (e) { return err('', e); } }   // 고객 견적 요청 넣기 (고객이 로그인 없이)
  if (a === 'grpApplyDisc') { try { return { ok: true, list: await gaSpList(env), partners: (await gaPromoRows(env)).map(r => ({ id: String(r.id), name: qrText(String(r.name || '').split('\n')[0], 60), view: gaPct(r.view), food: gaPct(r.food), proof: qrText(r.proof, 300), ppl: qrText(r.ppl, 80), ...(gaPromoCodes(r).length ? { code: 1 } : {}) })).filter(p => p.view > 0 || p.food > 0), api: 104 }; } catch (e) { return err('', e); } }
  if (a === 'grpApplyPromoCheck') { try { return { ok: true, ...(await gaPromoCheck(env, req, ip)), api: 104 }; } catch (e) { return err('', e); } }   // 고객 신청서 제휴 기업 할인 코드가 맞는지만 (로그인 없이 · 코드 값은 돌려주지 않음 · 틀린 횟수 제한 · 2026-12-26 api 104)   // 고객 신청서의 특별 할인 목록 (로그인 없이 · 이름 · 할인율 · 증빙만 · 2026-12-18 api 69)
  if (a === 'grpApplyAdd') { try { const r = await grpApplyAdd(env, req.item || {}, ip); await bumpRev(env); return { ok: true, id: (r && r.id) || '', ...(r && r.t ? { t: r.t } : {}), api: 90 }; } catch (e) { return err('', e); } }   // 고객 단체예약 사전 신청 (로그인 없이 · id 만 돌려줌 · 2026-12-18 초안 · api 66)
  if (a === 'import') { try { return { ok: true, imported: await importData(env, req) }; } catch (e) { return err('', e); } }   // 백업에서 되살리기 (서버에 MIGRATE_KEY 가 있을 때만)
  if (a === 'mirror') { try { return { ok: true, ...(await mirror(env, req)) }; } catch (e) { return err('', e); } }   // 테스트 서버에서만 (TEST_SYNC_KEY)
  if (a === 'weather') { try { return req.day ? await weatherDay(env, String(req.day)) : await weather(env); } catch (e) { return { ok: false, error: String((e && e.message) || e), api: 23 }; } }   // 첫 화면 「군위 날씨」 (기상청 · 비밀 값 KMA_KEY · 30분 기억 · 2026-12-03 · api 19)
  //  문서 허브 — 고객이 예약 전용 링크(열쇠 t)로 여는 신청서 · 안내서 · 서약서 (2026-12-19 · api 74 · 열쇠가 맞지 않으면 bad_link 만)
  if (a === 'gdocGet') { try { return { ok: true, ...(await gdocGet(env, req)), api: 76 }; } catch (e) { return err('', e); } }
  if (a === 'gdocApply') { try { req.__ip = ip; const r = await gdocApply(env, req); if (r.id) await bumpRev(env); return { ok: true, ...r, api: 78 }; } catch (e) { return err('', e); } }
  if (a === 'gdocRead') { try { const r = await gdocRead(env, req); if (!r.same) await bumpRev(env); return { ok: true, ...r, api: 76 }; } catch (e) { return err('', e); } }
  if (a === 'gdocSign') { try { const r = await gdocSign(env, req); await bumpRev(env); return { ok: true, ...r, api: 76 }; } catch (e) { return err('', e); } }
  if (a === 'gdocVisit') { try { const r = await gdocVisit(env, req); if (r.at) await bumpRev(env); return { ok: true, ...r, api: 79 }; } catch (e) { return err('', e); } }   // 사전답사 신청서 (로그인 없이 열쇠로 · 2026-12-19 · api 79)
  if (a === 'closedDays') { try { return { ok: true, days: await closedDays(env), api: 94 }; } catch (e) { return err('', e); } }   // 휴관 날짜만 (로그인 없이 · 고객 신청서 달력 · 제목 등 내용 없음 · 2026-12-22 api 94)
  // 여기부터 로그인(멤버)만
  if (req.who && isBlocked(await failState(env, ip))) return { ok: false, error: 'too_many' };
  if (!(await authOk(env, req))) { if (req.who) await noteFail(env, ip, req.who.name, req.who.emp); return { ok: false, error: 'bad_key' }; }
  //  관리자 계정으로 들어온 사람 (2026-12-15 · api 45 · 운영팀 「admin 으로 로그인해도 이름 · 전화번호로 확인한 그 사람이 한 것」): 화면이 관리자 접속 확인 창에서 확인한 본인 이름을 who.as 로 붙여 보냄
  //   로그인은 위에서 관리자 계정(who.name · who.emp)으로 확인했고, 그 계정이 관리자일 때만 「누가」(who.name)를 그 사람으로 바꿈 · 관리자 계정 이름은 who.acct (관리자만 되는 일은 acct 로 확인) · as 가 없는 예전 화면은 그대로
  //   공용 관리자 계정(이름 admin · 2026-12-22 · api 89)만 — 개인 관리자(자기 이름으로 들어온 관리자)는 본인 그대로 · 화면 SY.admAcct 와 같은 기준
  if (req.who && req.who.as) { const as = clT(req.who.as, 20); if (as && as !== req.who.name && /^admin\d*$/i.test(String(req.who.name || '').trim()) && await pressAdm(env, req.who.name)) req.who = { ...req.who, name: as, acct: req.who.name }; delete req.who.as; }
  if (a === 'memberDir') { try { return { ok: true, ...(await memberDir(env)), api: 22 }; } catch (e) { return err('', e); } }   // 멤버 조회 (휴대폰 · 이름 · 팀 · 연락처만 · 사번 없음 · 2026-12-04 api 21 · 이름 + 전화번호로 로그인하게 되어 로그인한 사람만 · api 22)
  // 견적서 발급 내역(최근 것부터) · 품목 목록 고치기 · 발급 내역 더하기 · 발급 취소
  if (a === 'quoteGet') return rawRows('history', await rows(env, 'SELECT data FROM (SELECT rowid AS r, data FROM quote_history ORDER BY rowid DESC LIMIT ?) ORDER BY r DESC', Number(req.limit) || 500), '');   // 견적서 발급 내역 (최근 것부터)
  if (a === 'quotePost') { try { return await quotePost(env, req); } catch (e) { return err('', e); } }   // 품목 고치기 · 발급 내역 더하기 · 발급 취소
  // 전체 내려받기 (백업 · 다른 DB 로 옮길 때): 표 하나를 넣은 순서대로 조금씩 — {table, after(마지막으로 받은 seq), limit} → {rows, next}. table 이 없으면 표 이름 목록
  if (a === 'mailSend') { try { const r = await mailSend(env, req); if (r.logged) await bumpRev(env); return r; } catch (e) { return err('', e); } }   // 견적서 메일 보내기 (SMTP · 비밀 값 MAIL_USER · MAIL_PASS · 보낸 기록은 발급 내역의 mails · 2026-12-12 api 37)
  if (a === 'pressList') { await ensurePress(env); return pressList(env); }   // 홍보 기자 리스트 (2026-11-24)
  if (a === 'pressSave') { try { await ensurePress(env); const ids = await pressSave(env, req); let nv = null;   // 기자 리스트 저장 (있으면 고치고 없으면 더함)
    if (req.news && typeof req.news === 'object') { const n = req.news, pid = Number.isInteger(n.pidAt) && ids[n.pidAt] ? ids[n.pidAt] : n.pid;   // news = 사유원 기사 「등록」 · 고치기 창이 찾아 둔 기사 표시(pressNewsSet 과 같은 값)까지 한 번에 (2026-12-16 · api 49 · 예전에는 두 번 불렀음) · pidAt = 이번에 새로 만든 기자의 순서(rows 안)
      nv = pnView(env, await pressNewsSet(env, { id: n.id, st: n.st, edit: n.edit, imp: n.imp, pid, who: req.who }), true, true); }   // imp = 기사 판단 상 · 중 · 하 (api 50)   // 찾아 둔 기사 전체(all)를 돌려줌 → 화면이 다시 받지 않음
    await bumpRev(env); return { ok: true, ids, ...(nv ? { news: nv } : {}), api: 10 }; } catch (e) { return err('', e); } }
  if (a === 'pressNews') { try { return pnView(env, await pnLoad(env), !req.peek, !!req.all); } catch (e) { return err('', e); } }   // 새 사유원 기사 후보 (peek = 수만 · stale = 오늘 아직 안 찾음) (2026-12-07)
  if (a === 'pressNewsScan') { try { const r = await pressNewsScan(env, !!req.force); return { ...pnView(env, r.o, true), scanned: r.scanned, added: r.added }; } catch (e) { return err('', e); } }   // 지금 찾기 (오늘 이미 찾았으면 그대로 · force = 5분에 한 번)
  if (a === 'pressNewsPut') { try { const r = await pressNewsPut(env, req); return { ...pnView(env, r.o, false), added: r.added, got: r.got }; } catch (e) { return err('', e); } }   // PC 가 찾아 넘긴 기사 (tools/news.ps1 · 2026-12-07 api 29)
  if (a === 'pressNewsOrig') { try { return await pressNewsOrig(env, req); } catch (e) { return err('', e); } }   // PC 가 구글 뉴스에서 받은 원문 주소를 넘김 (tools/news.ps1 · kv pngurl · 2026-12-29 api 115)
  if (a === 'pressRead') { try { return await pressRead(env, req); } catch (e) { return err('', e); } }   // 기사 보기 — 서버가 받아 와 화면 안에 (저장 안 함 · api 51 · 2026-12-16)
  if (a === 'pressNewsSet') { try { return pnView(env, await pressNewsSet(env, req), true); } catch (e) { return err('', e); } }   // 후보를 추가함(add) · 아님(no) · 되돌림('')으로 표시
  if (a === 'pressDeleted') { await ensurePress(env); return pressDeleted(env); }   // 삭제된 기자 목록 (2026-12-28 · api 111)
  if (a === 'pressRestore') { try { await ensurePress(env); const n = await pressRestore(env, req); if (n) await bumpRev(env); return { ok: true, restored: n, api: 10 }; } catch (e) { return err('', e); } }   // 삭제된 기자 되살리기
  if (a === 'pressReview') { try { return prView(await prLoad(env), !req.peek); } catch (e) { return err('', e); } }   // 기자 구분 검토 결과 (peek = 남은 수 · 요청 · 마지막 검토만) (2026-12-30 · api 127)
  if (a === 'pressReviewReq') { try { return prView(await pressReviewReq(env, req), false); } catch (e) { return err('', e); } }   // 「전체 검토」 요청 남김 · off = 요청 거둠
  if (a === 'pressReviewPut') { try { const o = await pressReviewPut(env, req); await bumpRev(env); return prView(o, false); } catch (e) { return err('', e); } }   // 검토 결과 넣기 (관리자 · tools/press-review.ps1)
  if (a === 'pressReviewSet') { try { await ensurePress(env); const r = await pressReviewSet(env, req); await bumpRev(env); return { ...prView(r.o, true), changed: r.changed }; } catch (e) { return err('', e); } }   // 줄마다 바꾸기(ok) · 그대로(no) · 그대로를 되돌림(back)
  if (a === 'pressStar') { try { await ensurePress(env); await pressStar(env, req); await bumpRev(env); return { ok: true, api: 10 }; } catch (e) { return err('', e); } }   // 기자 별표 켜기 · 끄기 (2026-12-29 · api 126)
  if (a === 'pressDel') { try { await ensurePress(env); const n = await pressDel(env, req); await bumpRev(env); return { ok: true, removed: n, api: 10 }; } catch (e) { return err('', e); } }   // 기자 리스트에서 지운 표시
  if (a === 'manualList') { await ensureManual(env); return manualList(env); }   // 고객 응대 매뉴얼 (2026-11-24)
  if (a === 'manualSave') { try { await ensureManual(env); const ids = await manualSave(env, req); await bumpRev(env); return { ok: true, ids, api: 11 }; } catch (e) { return err('', e); } }   // 매뉴얼 저장 (있으면 고치고 없으면 더함)
  if (a === 'manualDel') { try { await ensureManual(env); const n = await manualDel(env, req); await bumpRev(env); return { ok: true, removed: n, api: 11 }; } catch (e) { return err('', e); } }   // 매뉴얼에서 지운 표시
  if (a === 'manualFilePut') { try { return { ok: true, file: await manualFilePut(env, req), api: 11 }; } catch (e) { return err('', e); } }   // 매뉴얼 안내문 파일 올리기
  if (a === 'manualFileGet') { try { return { ok: true, file: await manualFileGet(env, req.id), api: 11 }; } catch (e) { return err('', e); } }   // 매뉴얼 안내문 파일 읽기
  if (a === 'clergyList') { await ensureClergy(env); return clergyList(env); }   // 무료입장 명부 읽기
  if (a === 'clergyAdd') { try { await ensureClergy(env); const item = await clergyAdd(env, req); await bumpRev(env); return { ok: true, item, api: 8 }; } catch (e) { return err('', e); } }   // 무료입장 명부에 한 명 추가 (그해 몇 회차인지 서버가 셈)
  if (a === 'clergyDel') { try { await ensureClergy(env); const n = await clergyDel(env, req); await bumpRev(env); return { ok: true, removed: n, api: 8 }; } catch (e) { return err('', e); } }   // 무료입장 명부에서 지운 표시
  if (a === 'clergyImport') { try { await ensureClergy(env); const n = await clergyImport(env, req, req.who && req.who.name); await bumpRev(env); return { ok: true, imported: n, api: 8 }; } catch (e) { return err('', e); } }   // 무료입장 명부 엑셀로 한꺼번에 넣기
  if (a === 'export') { if (req.table === 'clergy') await ensureClergy(env); if (req.table === 'press') await ensurePress(env); if (req.table === 'manual') await ensureManual(env); if (req.table === 'members') await ensureMemberPhone(env); const t = String(req.table || ''), sql = EXPORT_SQL()[t]; if (!sql) return { ok: true, tables: Object.keys(EXPORT_SQL()) };   // 전체 내려받기: 표 하나를 넣은 순서대로 조금씩 (백업 · 테스트 DB 복사가 씀)
    const lim = t === 'file_chunks' ? 1 : Math.min(Number(req.limit) || 200, 500), rs = await rows(env, sql, Number(req.after) || 0, lim);
    return { ok: true, table: t, rows: rs, next: rs.length === lim ? rs[rs.length - 1].seq : null }; }
  if (a === 'wait') return waitRev(env, String(req.rev || ''));   // 바뀜 기다리기: 다른 화면이 저장하면 그 순간 답함 (다른 컴퓨터에 바로 알리기)
  if (a === 'quoteReqList') return { ok: true, items: await quoteReqList(env), api: 7 };   // 고객 견적 요청 목록
  if (a === 'qrMatch') { try { const r = await qrMatch(env); if (r.auto) await bumpRev(env); return { ok: true, ...r, api: 80 }; } catch (e) { return err('', e); } }   // 고객 견적 요청 ↔ 단체 예약 연결 상태 · 후보 (모두 같은 것은 저절로 연결 · 2026-12-19)
  if (a === 'qrLink') { try { const r = await qrLink(env, req, String((req.who && req.who.name) || '').slice(0, 20)); await bumpRev(env); return { ok: true, ...r, api: 80 }; } catch (e) { return err('', e); } }   // 견적 요청을 단체 예약에 연결 (set = 문서에 쓸 값 · 단체 예약은 바꾸지 않음)
  if (a === 'qrNo') { try { const r = await qrNo(env, req, String((req.who && req.who.name) || '').slice(0, 20)); await bumpRev(env); return { ok: true, ...r, api: 80 }; } catch (e) { return err('', e); } }   // 「아니요」 이 후보는 이 요청의 예약이 아님
  if (a === 'qrUnlink') { try { const r = await qrUnlink(env, req, String((req.who && req.who.name) || '').slice(0, 20)); await bumpRev(env); return { ok: true, ...r, api: 80 }; } catch (e) { return err('', e); } }   // 연결 끊기
  if (a === 'quoteReqMark') { try { const item = await quoteReqMark(env, req); await bumpRev(env); return { ok: true, item, api: 7 }; } catch (e) { return err('', e); } }   // 고객 견적 요청 처리 표시 (완료 · 삭제)
  if (a === 'memberWas') { try { return { ok: true, phone: await memberWas(env, req.name), api: 35 }; } catch (e) { return err('', e); } }   // 빠진 멤버의 연락처 (이름으로 · 2026-12-11)
  if (a === 'members') return { ok: true, members: await readMembers(env), roles: await readRoles(env), srv: 15 };   // srv = 서버 번호 (맨 아래 api 와 같은 숫자 · 2026-11-27 · 로그인한 분실물 화면이 「분실물 신고자」 칸을 보여도 되는 서버인지 봄)   // 멤버 목록 · 담당 지정
  if (a === 'memberRole') { try { await setRole(env, String(req.role || ''), req.emp, !!req.on); await bumpRev(env); return { ok: true, members: await readMembers(env), roles: await readRoles(env) }; } catch (e) { return err('', e); } }   // 담당 지정 (견적서 담당 등)
  if (a === 'memberAdd') { try { return { ok: true, added: await addMembers(env, req.list || [], req.by), members: await readMembers(env), roles: await readRoles(env) }; } catch (e) { return err('', e); } }   // 멤버 추가
  if (a === 'memberPhone') { try { await setMemberPhone(env, req.emp, req.phone); return { ok: true, members: await readMembers(env), roles: await readRoles(env) }; } catch (e) { return err('', e); } }   // 멤버 연락처 고치기 (2026-11-24)
  if (a === 'memberDuty') { try { return { ok: true, ...(await memberDuty(env, req.emp)), api: 36 }; } catch (e) { return err('', e); } }   // 그 멤버가 담당인 것(넘겨야 하는 것) 찾기 (2026-12-11 · api 36)
  if (a === 'memberHand') { try { const r = await memberHand(env, req.emp, req.ops, (req.who && req.who.name) || req.by); if (r.done) await bumpRev(env); return { ok: true, ...r, api: 36 }; } catch (e) { return err('', e); } }   // 담당 넘기기 (그 자리만 고침 · 기록마다 수정 기록 한 줄)
  if (a === 'memberDel') { try {   // 멤버 빼기 (지운 표시) · 담당인 것이 남아 있으면 빼지 않음 (api 36 — 예전 화면은 「실패했습니다: …」 뒤에 아래 글이 보임)
      const w = await dutyWho(env, req.emp), left = w && !w.same ? (await dutyRun(env, w.name, null, '')).items.length : 0;
      if (left) return { ok: false, error: `${w.name} 님이 담당으로 지정된 것이 ${left}건 남아 있어 뺄 수 없습니다. 화면을 새로 고친 뒤(Ctrl+F5) 「빼기」를 다시 눌러 담당을 먼저 넘겨 주세요.`, duty: left };
      return { ok: true, removed: await delMember(env, req.emp, req.by), members: await readMembers(env), roles: await readRoles(env) }; } catch (e) { return err('', e); } }   // 멤버 빼기 (지운 표시)
  // 목록: since(ISO 일시)를 주면 그 뒤에 저장 · 삭제된 줄만 (delta · 삭제된 줄은 deleted 가 채워져 옴). 없으면 최근 2,000줄 중 지워지지 않은 것
  if (a === 'list') {   // 기록 목록: 전체 또는 since 뒤에 바뀐 것만 (예약 · 통화 · 업무 · 설정 줄 모두)
    const now = iso(), tail = ',"now":' + JSON.stringify(now) + ',"admin":' + (await adminRaw(env)) + ',"api":5';
    if (req.since) { await ensureCallsIdx(env); return rawList(await rows(env, 'SELECT data FROM calls WHERE updated>?1 OR deleted>?1 ORDER BY +rowid', String(req.since)), ',"delta":true' + tail); }   // +rowid (2026-12-31 · api 129): 「ORDER BY rowid」 이면 SQLite 가 인덱스를 버리고 calls 전체를 훑었음 — 받는 줄 · 순서는 그대로
    const lim = Number(req.limit) || 2000;
    return rawList(await rows(env, "SELECT data FROM (SELECT rowid AS r, data, deleted FROM calls ORDER BY rowid DESC LIMIT ?) WHERE deleted='' ORDER BY r", lim), tail);
  }
  if (a === 'deleted') return rawList(await rows(env, "SELECT data FROM (SELECT rowid AS r, data FROM calls WHERE deleted<>'' ORDER BY rowid DESC LIMIT ?) ORDER BY r", Number(req.limit) || 1000), ',"api":4');   // 지운 기록 목록 (화면의 「삭제된 …」)
  if (a === 'gdocBlank') { try { const r = await gdocBlank(env, req); return { ok: true, ...r, api: 84 }; } catch (e) { return err('', e); } }   // 단체 첫 화면 「단체예약 신청서 링크」: 예약 없이 열쇠만 (고객이 처음 내면 새 예약에 묶임 · 2026-12-21)
  if (a === 'gdocCfg') return { ok: true, cfg: await gdCfgRead(env), api: 95 };   // 문서 설정 읽기 (안내서 · 서약서 글 · 사전답사 받을 항목 · 2026-12-23)
  if (a === 'gdocCfgSet') { try { const r = await gdocCfgSet(env, req); if (!r.conflict) await bumpRev(env); return { ok: true, ...r, api: 95 }; } catch (e) { return err('', e); } }   // 문서 설정 저장 (문서 허브 폴더 › 설정 단추 · 로그인한 사람 · 예약 신청서 관리와 같은 사람)
  if (a === 'gdocLink') { try { const r = await gdocLink(env, req); if (r.made) await bumpRev(env); return { ok: true, ...r, api: 76 }; } catch (e) { return err('', e); } }   // 문서 허브: 그 예약의 고객 링크 열쇠 (없으면 만듦 · 2026-12-19)
  if (a === 'noteAdd') { try { const r = await noteAdd(env, req); if (r.updated) await bumpRev(env); return { ok: true, ...r, api: 46 }; } catch (e) { return err('', e); } }   // 견적서 → 단체 예약 메모 한 줄 (2026-12-15)
  if (a === 'lock') return editLock(env, req);   // 「고치는 중」 표시 잡기 · 풀기 (두 PC 가 같은 예약을 동시에 못 고치게)
  if (a === 'upload') { try { return { ok: true, file: await upload(env, req, origin) }; } catch (e) { return err('upload: ', e); } }   // 단체 서류 올리기 (사업자등록증 등)
  if (a === 'mentImgPut') { try { return { ok: true, file: await mentImgPut(env, req) }; } catch (e) { return err('mentimg: ', e); } }   // 멘트 이미지 올리기
  if (a === 'syncAdmin') { try { const result = await syncAdmin(env); return { ok: true, result, admin: JSON.parse(await adminRaw(env)) }; } catch (e) { return err('admin_sync: ', e); } }   // 관리자 사이트에서 지금 가져오기 (사담 · 마방 현황 · 큰 단체 자동 등록)
  try {
    if (a === 'put') { const r = await put(env, req.item || {}, req.base); if (r.conflict) return { ok: true, ...r }; await bumpRev(env); return { ok: true, ...r }; }   // 기록 한 줄 저장 (있으면 고치고 없으면 더함 · 수정 일시는 서버가 적음)
    if (a === 'del') { const r = await del(env, String(req.id || ''), req.base); if (r && r.conflict) return { ok: true, ...r }; await bumpRev(env); return { ok: true, id: String(req.id || '') }; }   // 기록 한 줄 삭제 = 지운 표시 (줄은 남음)
    return { ok: false, error: 'bad_action' };
  } catch (e) { return err('Error: ', e); }
}

// ---------- Cloudflare 가 부르는 곳 ----------
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' };
//  문서 허브 짧은 링크의 화면: 테스트 서버(sayuwon-api-test) = 테스트 사이트 · 배포 서버 = 배포 사이트
const GD_SITE = host => 'https://hyunbin5786.github.io/sayuwon-sales/' + (/^sayuwon-api-test\./.test(host) ? 'test/' : '');   // 화면 파일을 가져오는 곳 (고객 주소창에는 보이지 않음)
async function gdPage(url, k, t) {
  const site = GD_SITE(url.hostname), file = k === 'a' ? 'apply.html' : k === 'v' ? 'visit.html' : k === 'r' ? 'rapply.html' : 'gdoc.html';   // r = 대관 신청서 (api 105)
  let html = '';
  try { const r = await fetch(site + file, { cf: { cacheTtl: 60 } }); if (r.ok) html = await r.text(); } catch (_) { html = ''; }
  if (!html || !/<head[^>]*>/i.test(html)) return new Response('잠시 후 다시 열어 주세요.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
  const g = k === 'a' || k === 'v' || k === 'r' ? { t } : { t, d: k === 'g' ? 'guide' : 'pledge' };
  html = html.replace(/<head[^>]*>/i, h => `${h}<base href="${site}"><script>window.SY_GD=${JSON.stringify(g)};</script>`);
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', 'Referrer-Policy': 'no-referrer' } });
}
const jsonRes = body => new Response(typeof body === 'string' ? body : JSON.stringify(body), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...CORS } });
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    if (request.method === 'GET') {
      // 2026-11-23: /file/<id>/<보이는 이름> 도 받음 — 브라우저는 탭 제목 · 저장 이름을 주소 끝에서 가져가므로 화면에 보이는 이름을 주소 끝에 붙임 (뒤 이름은 무시하고 id 로 찾음)
      // 문서 허브 짧은 링크 (2026-12-19 저녁 운영팀 「링크는 줄여서 · sayuwon 이 들어가고 hyunbin5786 이 안 뜨게」): /a/열쇠 신청서 · /g/열쇠 안내서 · /p/열쇠 서약서
      //  이 서버가 사이트의 그 화면(apply.html · gdoc.html)을 받아 그대로 돌려줌 — 주소창은 이 서버 주소 그대로 · 그림 · 글꼴 · 화면 코드는 <base> 로 사이트에서 · 열쇠 확인은 화면이 하는 대로(gdocGet)
      const gm = url.pathname.match(/^\/([agpvr])\/([a-z0-9]{8}|[a-f0-9]{24})\/?$/);   // /r/열쇠 = 대관 신청서 (rapply.html · api 105)   // /v/열쇠 = 사전답사 신청서 (visit.html · api 79)
      if (gm) return gdPage(url, gm[1], gm[2]);
      if (/^\/a\/?$/.test(url.pathname)) return gdPage(url, 'a', '');   // 열쇠 없는 일반 신청서 (고객이 내면 새 예약이 가예약으로 · 단체 첫 화면 「단체예약 신청서 링크」 · 2026-12-19 밤 · api 76)
      const m = url.pathname.match(/^\/file\/([a-zA-Z0-9_-]{8,80})(?:\/[^/]*)?$/);
      if (!m) return jsonRes({ ok: true, app: 'sayuwon-group-intake', api: 132, db: 'd1', ...(env.TEST_SYNC_KEY ? { testSync: true } : {}), ...(env.MAIL_USER && env.MAIL_PASS ? { mail: true } : {}), ...(env.KMA_KEY ? { kma: true } : {}), ...(env.NAVER_ID && env.NAVER_SECRET ? { naver: true } : {}) });   // api 131 = 기자 구분 검토가 매체 구분도(pressReviewPut 결과 줄의 cto · mode 'cat' = 매체 구분 AI 대기 기자만 · crun · pressReviewSet 「바꾸기」 는 매체 구분이 빈 기자만 채움 · to 가 빈 줄 = 기자 구분 그대로 · 2026-12-31) · api 130 = 기자 리스트 메모를 10,000자까지(pressSave memo · 예전 600 — 쌓이는 메모 기록 「[날짜 시각 이름] 내용」 줄 · 2026-12-31) · api 129 = D1 읽기 줄이기(로그인 확인 · 멤버 목록은 kv cachev 로 기억 · list 바뀐 것만 받기가 인덱스를 씀(+rowid) · calls 인덱스를 서버가 스스로 · wait 2초마다 · 관리 사이트 가져오기의 adm 줄 찾기 · 2026-12-31) · api 128 = 기자 구분 검토 근거 기사(pressReviewPut 의 srcs = 구분은 그대로 · 근거 기사만 바로 새 기사로 · 수정일 그대로 · mode 'nosrc' = 근거 기사 없는 기자만 살펴본 결과 — 앞 결과에 더하고 마지막 전체 검토는 그대로 · srun · pressReviewReq 의 mode · 2026-12-30) · api 127 = 기자 구분 검토(kv pressreview · pressReview · pressReviewReq · pressReviewPut 관리자 · pressReviewSet — 바꾸기는 beat · beatsrc 만 · 수정일 그대로 · 2026-12-30) · api 126 = 기자 리스트 별표(press 칸 star · pressStar {id, on} · pressList 가 돌려줌 · pressSave 는 건드리지 않음 · 2026-12-29) · api 104 = 고객 신청서 제휴 기업 할인 — 코드가 없는 업체도 목록에(grpApplyDisc partners 의 code 표시만 · 코드 값은 보내지 않음) · 코드가 맞는지만 보는 grpApplyPromoCheck · 틀린 코드 10분에 10번이면 막음(kv fail:pm:IP) · 코드가 있는 업체인데 코드 없이 온 신청은 받되 「코드 미확인」(d.promo.unchk · d.chk · 2026-12-26) · api 103 = 예약 신청서 관리 드롭다운 선택지(catalog apply.opt · 결제 방법 · 차량 — 이름 · 보이기 · 순서 · 안내 글 · 링크 · 딸린 칸 이름 · 직원이 더한 선택지 · 고객 신청서의 vOpt · pOpt → 예약 메모 · 2026-12-24) · api 102 = 사전답사 신청서 글(gdocCfgSet visit 의 txt · gdocGet 의 vtxt — 위 노란 안내 · 인원 2명 이상 창 · 2026-12-24) · api 101 = 방문 정보 표에 보일 이름(gdocCfgSet d 'info' · gdocGet 안내서의 names · gdInfo 품목 열쇠 k · 2026-12-24) · api 100 = 안내서 · 서약서 글의 그림 · QR 에 편집기에서 올린 파일 주소(/file/<id>)도 받음(gdDocClean · 2026-12-24) · api 97 = 고객 신청서의 「인원 변경 가능성」(예전 화면)도 관람 인원 「미정」 으로(따로 「인원 변경 가능성 있음」 을 남기지 않음 · 2026-12-23) · api 96 = 고객 단체예약 신청서의 관람 인원 학생 수를 단체 예약에(비고 「관람 학생 n」 · 단체 화면 pstu) · 학생 가격이 있는 프로그램 줄의 학생도 「항목 학생」 에(2026-12-23) · api 95 = 문서 설정(2026-12-23): 예약 신청서 관리 받을 항목(catalog apply.fld · 숨김 · 필수 · 미정 버튼 · 칸 이름 · 안내 글 — 고객 신청서 받기 gaParse 도 그대로) · 저장 충돌 알림(apply.at · op base) · kv gdoccfg(사전답사 받을 항목 · 안내서 · 서약서 글 — gdocCfg · gdocCfgSet · gdocGet 의 doc · fld) · 서약서 서명 때 글을 그대로 남김(h.pledge.doc) · 사전답사 미정 · 필수 아닌 칸 · api 94 = 휴관일(첫 화면 캘린더 구분 「휴관」 · 하루 종일) 막기 — closedDays(로그인 없이 날짜만) · 고객 단체예약 · 사전답사 신청서가 새 휴관 날짜를 거절(날짜를 바꾸지 않고 다시 낸 것은 받음 · 2026-12-22) · api 93 = 사전답사 신청 연락처는 010 으로 시작하는 휴대폰 번호만(앞서 낸 그대로는 받음 · 2026-12-22) · api 92 = 사전답사 신청 받기 확인(연락처 0으로 시작 9 ~ 11자리 · 3년 넘는 답사일 거절 · 같은 신청 번호 sid 는 한 번만 · 2026-12-22) · api 91 = 사전답사 신청 인원은 정수 글자만(gdocVisit · 「1.5」 → 15 로 바뀌던 것 · 2026-12-22) · api 90 = 고객 단체예약 신청서 받기 확인(숫자 칸은 숫자만 · 입장 09:00 ~ 15:00 · 3년 넘는 방문일 · 인원이 맞지 않으면 기록 d.chk · 예약 메모 「확인 필요」 · 같은 신청 번호 sid 로 두 번 들어오면 새 예약을 만들지 않음 · 2026-12-22) · api 88 = 로그인 없는 분실물 목록(lostList)에 분실물 신고 자동 종료 · 기한 cfg {auto, days}(고객 요청 사안 › 관리 · commondb · 2026-12-22) · api 87 = 신청서 관리 품목마다 고를 수 있는 시각(apply.tm · 2026-12-21) · api 86 = 사전답사 신청을 낼 때마다 회차 그대로(문서 줄 visit.hist · 단체 화면 문서 창 회차 고르기 · 2026-12-21) · api 85 = 고객 신청서 할인 인원을 줄마다 학생(s.열쇠) · 제휴 기업(pm.…) 인원으로 받음(예전엔 기타 할인 금액 · 2026-12-21) · api 84 = 예약 없이 미리 만든 신청서 열쇠(gdocBlank · 문서 줄 gid 빈 값 · 고객이 처음 내면 새 가예약에 묶음 · gdocGet 은 빈 신청서 · 2026-12-21) · api 83 = 사전답사 신청을 다시 내면 바뀐 점(visit.chg) · 고객이 앞서 낸 그대로인 사전답사 칸은 새 내용으로 · 입장 시각 09:00 ~ 15:00 (2026-12-21) · api 82 = 신청서 관리 순서에 관람 + 프로그램 묶음(apply.order.vprog · 2026-12-21) · api 81 = 멤버 연락처 여러 개(쉼표 · 다른 번호 먼저 · 010 뒤 · 로그인은 어느 번호로도) · 고객 문서(gdocGet)에 영업 담당자 이름 · 연락처 own (2026-12-19) · api 79 = 사전답사 신청서(gdocVisit · /v/열쇠 · 문서 줄 visit · 단체 예약 사전답사 칸이 비었을 때만 채움 · 2026-12-19) · api 77 = 고객 신청서에서 미정을 체크해도 고객이 먼저 적은 방문일 · 입장 시각 · 인원(값 + 미정 체크) · 차량 · 결제(vGuess · pGuess → 예약 메모)를 받음(2026-12-19) · api 76 = 짧은 링크 /a (열쇠 없는 일반 신청서 · 2026-12-19 밤) · api 74 = 문서 허브(gdocGet · gdocApply · gdocRead · gdocSign 로그인 없이 열쇠로 · gdocLink · calls 의 「단체문서」 줄 · 일반 신청서도 가예약 + 문서 줄 · 2026-12-19) · api 73 = 고객 신청서 할인 인원 성인 · 학생(spStu · promo.s · 2026-12-18) · api 72 = 신청서 관리 고객에게 보일 이름(apply.nm) · 특별 할인 체크(hide 0 · 신청 받기도 체크대로) · api 71 = 고객 신청서의 「미정」을 단체 예약에 (품목 시작시간 미정 ttbd · 인원 미정으로 수량을 비운 품목도 줄을 남김 · 항목 비고 「시작시간 미정 · 수량 미정」 · 2026-12-18) · api 70 = 신청서 관리 품목 순서 · api 69 = 고객 신청서 할인(grpApplyDisc · grpApplyAdd 의 sp · 품목 dc · 2026-12-18) · api 68 = 신청서 결제별 칸 · 장소 대관 · 신청서 관리(applyOp apply) · api 66 = 고객 단체예약 사전 신청(grpApplyAdd · 로그인 없이 · calls 의 「단체신청」 줄 · 2026-12-18) · api 65 = api 64 에서 읽기 화면이 꺼져 있던 것 바로잡음(2026-12-17) · api 64 = 기사 보기 raw:1 = 읽기 화면 없이 원래 쪽(판단 창 「원본 보기」)(2026-12-17) · api 63 = 읽기 화면 다듬기(&hellip; 같은 글자 · 제목 끝 매체 이름 · 20261120 날짜 · 문단 없는 본문 나눔)(2026-12-17) · api 62 = 기사 보기는 어느 매체든 읽기 화면(pnArticle · 본문 칸을 못 찾으면 예전 길)(2026-12-17) · api 61 = 통합 검색 결과는 그 쪽을 열어 매체 이름이 있는지 봄(2026-12-17) · api 60 = 원문 찾기의 네이버 통합 검색은 같은 매체 이름이 곁에 있을 때만 · 아니면 빙 · 덕덕고도 건너뛰고 볼 수 없음(2026-12-17) · api 59 = 기사 보기: 원문 찾기에 네이버 통합 검색 · 매체 이름이 곁에 있는 결과 먼저(req.m) · 사이트가 서버를 막으면 네이버 뉴스에 실린 같은 기사(2026-12-17) · api 58 = 기사 보기: MSN 주소는 원문(sourceHref)으로(2026-12-17) · api 57 = 기사 보기에서 끼운 창(iframe) 태그만 빼고 사이 내용은 남김(매일경제 머리 · 틀이 지워지던 것 · 2026-12-17) · api 56 = 읽기 화면은 본문 칸이 숨겨져 있을 때만(대경일보 · 매일신문은 원래 쪽 · 2026-12-17) · api 55 = 기사 보기: 본문을 스크립트로 채우는 사이트는 읽기 화면(pnReader · 2026-12-17) · api 54 = 기사 보기에서 넓은 기사는 좌우로 스크롤(예전엔 오른쪽을 잘라 냄) · 기사 안 title 말풍선 뺌( · 2026-12-17) · api 53 = 구글 뉴스 원문 찾기에 네이버 뉴스 검색을 맨 먼저(2026-12-17) · api 52 = 기사 보기의 구글 뉴스 원문 찾기에 덕덕고(빙 뉴스에 없을 때 · 2026-12-17) · api 51 = 기사 보기(pressRead · 서버가 기사 쪽을 받아 와 돌려줌 · 저장 안 함 · 2026-12-16) · api 50 = 사유원 기사 판단(상 · 중 · 하 · 삭제)을 기사 주소마다 kv pressnews 의 imps 에(pressNewsSet · pressSave news 의 imp · pressNews all 이 imps 를 돌려줌 · 2026-12-16) · api 48 = 날씨 weather 에 day(다른 날 · 앞날 = 단기예보 · 지난 날 = 대구 ASOS 시간자료 · kv 'wxdays' · 2026-12-16) · api 43 = 기자 리스트 수정일을 서버가 적음(바뀐 줄 = 오늘 · 관리자 fillUpd = 보낸 값 · 2026-12-15) · api 42 = 새 사유원 기사 폐기(pressNewsSet st 'del' · 목록에서 빠짐 · 2026-12-15) · api 41 = 기자 리스트에 수정일(upd) 칸 · pressSave 는 upd 를 보낸 줄만 바꿈 (2026-12-15) · api 40 = 품목 목록 kv 'catalog' 에 기본 품목 base(op 'base' · 한 번만 · reset · replace 가 지우지 않음 · 2026-12-15) · api 38 = 테스트 서버도 메일을 받는 사람에게 실제로 보냄(제목 앞 [테스트] 만 · 2026-12-12) · api 37 = 견적서 메일 보내기(mailSend · mail 은 메일 비밀 값이 들어 있을 때만 보임 · 2026-12-12) · api 33 = upload 가 파워포인트(ppt · pptx)도 받음 (예약 메모 첨부 · 2026-12-10) · api 26 = 새 사유원 기사 찾기(pressNews · pressNewsScan · pressNewsSet · scheduled 에 하루 한 번 · naver 는 네이버 열쇠가 들어 있을 때만 보임 · 2026-12-07) · api 25 = 기자 리스트에 사유원 기사 목록(arts) 칸 (2026-12-07) · api 24 = 기자 리스트에 기사 구분(beat) · 근거 기사(beatsrc) 칸 · pressSave 는 beat 를 보낸 줄만 바꿈 · mirror 가 없는 칸을 빈 값으로 (2026-12-05) · api 23 = 날씨(weather)의 시 · 도마다 시간당 최대 강수 pm (2026-12-05) · api 22 =로그인을 이름 + 전화번호로(login 이 id 를 받고 사번을 돌려줌 · 사번도 그대로) · 멤버 조회(memberDir)는 로그인한 사람만 (2026-12-04) · api 21 = 멤버 조회(memberDir · 로그인 없이 · 사번 없음) · api 20 = 날씨에 기상특보(warn) · api 19 = 첫 화면 날씨(weather · 기상청 · 로그인 없이 · 2026-12-03 · kma 는 기상청 열쇠가 들어 있을 때만 보임) / api 18 = 로그인 없는 사고 접수(accAdd)가 사고 대상자 이름 · 연락처도 꼭 받음 (2026-12-01) / api 17 = 기업 프로모션 · 협업 여행사 표를 로그인 없이 보기만(shareGet · 2026-12-01) / api 16 = 로그인 없는 사고 접수(accAdd · accImgPut · 2026-12-01) /api 15 = 분실 신고의 방문일 · 방문 시간을 로그인 없는 접수(lostAdd)에서도 받음 · lostList 가 api 15 를 돌려줌 (2026-11-30) / api 14 = 예약 현황 로그인 없는 직접 추가(bookAdd)가 추가한 사람 이름 · 연락처를 따로 받아 둠 · bookList 응답에 srv (2026-11-28) / api 13 = 분실물 신고자(고객) 이름 · 전화번호: lostAdd 가 받고 lostList 는 로그인 없는 사람에게 보내지 않음 · members 가 srv 를 돌려줌 (2026-11-27) · api 8 = /file/<id>/<이름> 받음 · api 9 = mirror · api 10 = import 가 press · manual 도 받음 · api 11 = lostAdd 가 분실 신고의 사진도 받음 (lostList 도 api 11 을 돌려줌) · api 12 = menuGet (메뉴 설정 읽기) (testSync 는 테스트 서버에서만 보임)
      const f = await readFile(env, m[1]);
      if (!f || f.kind !== 'doc') return new Response('파일이 없습니다', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
      const bin = atob(f.data), bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return new Response(bytes, { headers: { 'Content-Type': f.mime || 'application/octet-stream', 'Content-Disposition': "inline; filename*=UTF-8''" + encodeURIComponent(f.name), 'Cache-Control': 'private, max-age=3600', 'X-Content-Type-Options': 'nosniff' } });
    }
    let req; try { req = JSON.parse((await request.text()) || '{}'); } catch (e) { return jsonRes({ ok: false, error: 'bad_json' }); }
    try { const r = await api(req, env, url.origin, request.headers.get('CF-Connecting-IP') || ''); return jsonRes(r && r.__raw ? r.__raw : r); }
    catch (e) { return jsonRes({ ok: false, error: String((e && e.message) || e) }); }
  },
  // 예약 작업(Cron Trigger · 15분마다): 관리자 사이트에서 가져오기. 비밀 값이 없으면 아무것도 안 함
  async scheduled(event, env, ctx) {
    if (kstDate().getUTCHours() >= 7) ctx.waitUntil(pressNewsScan(env, false).catch(e => console.log('pressNewsScan 실패: ' + ((e && e.message) || e))));   // 새 사유원 기사 찾기: 한국 07시 뒤 그날 처음 한 번 (오늘 이미 찾았으면 바로 끝남 · 2026-12-07)
    if (!env.ADMIN_ID || !env.ADMIN_PW) return;
    ctx.waitUntil(syncAdmin(env).catch(e => console.log('syncAdmin 실패: ' + ((e && e.message) || e))));
  },
};
