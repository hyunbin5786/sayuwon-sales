// ▣ js/qr.js — QR 코드 만들기 (화면 안에서 · 외부 서비스 · 외부 주소 없음 · 2026-12-19 · 단체관람 안내서의 사전답사 신청 링크 QR)
// ===== QR 코드 =====
//  쓰는 법: SY_QR.svg('https://…', {size:96, label:'사전 답사 신청 QR 코드'}) → <svg> 글자 (검은 네모 · 흰 바탕 · 둘레 여백 4칸 · 인쇄 · PDF 에도 선명)
//          SY_QR.matrix('글') → [[true|false, …], …] (줄 = y · 칸 = x · true = 검은 칸)
//  QR 규격(Model 2) 바이트 방식 · 오류 복원 M(약 15%) · 판 1 ~ 10 (영문 주소 약 210자까지) · 마스크는 여덟 가지 가운데 벌점이 가장 작은 것
//  계산법은 공개된 QR 규격(ISO/IEC 18004)의 표준 셈 그대로 — 판마다 오류 복원 칸 수 · 묶음 수 표만 아래에 적어 둠
var SY_QR = (function(){
  const ECC_PER_BLOCK = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26];   // 오류 복원 M · 판 1 ~ 10 · 묶음마다 복원 칸 수
  const NUM_BLOCKS    = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5];             // 오류 복원 M · 판 1 ~ 10 · 묶음 수
  const MAX_VER = 10;
  const bit = (x, i) => ((x >>> i) & 1) !== 0;
  //  판(ver)의 그림 칸 가운데 자료가 들어가는 칸 수
  function rawModules(ver){ let r = (16*ver + 128)*ver + 64;
    if(ver >= 2){ const na = Math.floor(ver/7) + 2; r -= (25*na - 10)*na - 55; if(ver >= 7) r -= 36; }
    return r; }
  const dataCodewords = ver => Math.floor(rawModules(ver)/8) - ECC_PER_BLOCK[ver]*NUM_BLOCKS[ver];
  //  GF(256) 곱셈 · 리드-솔로몬 나눗셈
  function gmul(x, y){ let z = 0; for(let i = 7; i >= 0; i--){ z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z & 0xFF; }
  function rsDivisor(deg){ const r = new Array(deg).fill(0); r[deg-1] = 1; let root = 1;
    for(let i = 0; i < deg; i++){ for(let j = 0; j < r.length; j++){ r[j] = gmul(r[j], root); if(j+1 < r.length) r[j] ^= r[j+1]; } root = gmul(root, 0x02); }
    return r; }
  function rsRemainder(data, div){ const r = div.map(() => 0);
    for(const b of data){ const f = b ^ r.shift(); r.push(0); div.forEach((c, i) => { r[i] ^= gmul(c, f); }); }
    return r; }
  //  글 → 바이트 (UTF-8)
  const utf8 = s => Array.from(new TextEncoder().encode(String(s)));
  //  자료 칸 만들기: 바이트 방식 머리(0100) · 글자 수 · 자료 · 끝 표시 · 채움
  function encode(bytes){
    let ver = 1;
    for(; ver <= MAX_VER; ver++){ const cc = ver <= 9 ? 8 : 16; if(bytes.length < (1 << cc) && 4 + cc + bytes.length*8 <= dataCodewords(ver)*8) break; }
    if(ver > MAX_VER) throw new Error('qr_too_long');
    const bits = [], put = (v, n) => { for(let i = n-1; i >= 0; i--) bits.push((v >>> i) & 1); };
    put(4, 4); put(bytes.length, ver <= 9 ? 8 : 16); bytes.forEach(b => put(b, 8));
    const cap = dataCodewords(ver)*8;
    put(0, Math.min(4, cap - bits.length)); put(0, (8 - bits.length % 8) % 8);
    for(let p = 0xEC; bits.length < cap; p ^= 0xEC ^ 0x11) put(p, 8);
    const cw = []; for(let i = 0; i < bits.length; i += 8){ let v = 0; for(let j = 0; j < 8; j++) v = (v << 1) | bits[i+j]; cw.push(v); }
    return { ver, cw };
  }
  //  오류 복원 칸을 붙이고 묶음끼리 섞음
  function withEcc(ver, data){
    const nb = NUM_BLOCKS[ver], ecl = ECC_PER_BLOCK[ver], raw = Math.floor(rawModules(ver)/8);
    const nShort = nb - raw % nb, shortLen = Math.floor(raw/nb), div = rsDivisor(ecl), blocks = [];
    for(let i = 0, k = 0; i < nb; i++){ const dat = data.slice(k, k + shortLen - ecl + (i < nShort ? 0 : 1)); k += dat.length;
      const ecc = rsRemainder(dat, div); if(i < nShort) dat.push(0); blocks.push(dat.concat(ecc)); }
    const out = [];
    for(let i = 0; i < blocks[0].length; i++) for(let j = 0; j < blocks.length; j++) if(i !== shortLen - ecl || j >= nShort) out.push(blocks[j][i]);
    return out;
  }
  function alignPos(ver, size){ if(ver === 1) return [];
    const na = Math.floor(ver/7) + 2, step = Math.ceil((ver*4 + 4)/(na*2 - 2))*2, r = [6];
    for(let pos = size - 7; r.length < na; pos -= step) r.splice(1, 0, pos);
    return r; }
  const MASKS = [ (x,y)=>(x+y)%2===0, (x,y)=>y%2===0, (x,y)=>x%3===0, (x,y)=>(x+y)%3===0,
    (x,y)=>(Math.floor(x/3)+Math.floor(y/2))%2===0, (x,y)=>x*y%2+x*y%3===0, (x,y)=>(x*y%2+x*y%3)%2===0, (x,y)=>((x+y)%2+x*y%3)%2===0 ];
  function build(ver, cw, mask){
    const size = ver*4 + 17, M = [], F = [];
    for(let y = 0; y < size; y++){ M.push(new Array(size).fill(false)); F.push(new Array(size).fill(false)); }
    const fn = (x, y, d) => { M[y][x] = d; F[y][x] = true; };
    for(let i = 0; i < size; i++){ fn(6, i, i%2 === 0); fn(i, 6, i%2 === 0); }   // 시간 줄
    [[3,3],[size-4,3],[3,size-4]].forEach(([cx, cy]) => {   // 찾기 무늬 (세 귀퉁이)
      for(let dy = -4; dy <= 4; dy++) for(let dx = -4; dx <= 4; dx++){ const x = cx+dx, y = cy+dy, d = Math.max(Math.abs(dx), Math.abs(dy));
        if(x >= 0 && x < size && y >= 0 && y < size) fn(x, y, d !== 2 && d !== 4); } });
    const ap = alignPos(ver, size), last = ap.length - 1;   // 맞춤 무늬
    ap.forEach((ax, i) => ap.forEach((ay, j) => { if((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) return;
      for(let dy = -2; dy <= 2; dy++) for(let dx = -2; dx <= 2; dx++) fn(ax+dx, ay+dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }));
    const format = () => { const data = (0 << 3) | mask; let rem = data;   // 오류 복원 M = 00
      for(let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
      const b = ((data << 10) | rem) ^ 0x5412;
      for(let i = 0; i <= 5; i++) fn(8, i, bit(b, i));
      fn(8, 7, bit(b, 6)); fn(8, 8, bit(b, 7)); fn(7, 8, bit(b, 8));
      for(let i = 9; i < 15; i++) fn(14 - i, 8, bit(b, i));
      for(let i = 0; i < 8; i++) fn(size - 1 - i, 8, bit(b, i));
      for(let i = 8; i < 15; i++) fn(8, size - 15 + i, bit(b, i));
      fn(8, size - 8, true); };
    format();
    if(ver >= 7){ let rem = ver; for(let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1F25);   // 판 번호 (7 부터)
      const b = (ver << 12) | rem;
      for(let i = 0; i < 18; i++){ const d = bit(b, i), a = size - 11 + i%3, c = Math.floor(i/3); fn(a, c, d); fn(c, a, d); } }
    let i = 0;   // 자료 칸 (오른쪽 아래부터 두 줄씩 지그재그)
    for(let right = size - 1; right >= 1; right -= 2){ if(right === 6) right = 5;
      for(let v = 0; v < size; v++) for(let j = 0; j < 2; j++){ const x = right - j, up = ((right + 1) & 2) === 0, y = up ? size - 1 - v : v;
        if(!F[y][x] && i < cw.length*8){ M[y][x] = bit(cw[i >>> 3], 7 - (i & 7)); i++; } } }
    for(let y = 0; y < size; y++) for(let x = 0; x < size; x++) if(!F[y][x] && MASKS[mask](x, y)) M[y][x] = !M[y][x];
    return M;
  }
  //  벌점 (규격의 네 가지 — 같은 색 다섯 칸 넘게 · 2×2 덩어리 · 찾기 무늬와 닮은 줄 · 검은 칸 비율)
  function penalty(M){
    const n = M.length; let p = 0, dark = 0;
    const line = get => { let s = 0, run = 1, prev = get(0);
      for(let k = 1; k < n; k++){ const c = get(k); if(c === prev){ run++; if(run === 5) s += 3; else if(run > 5) s += 1; } else { run = 1; prev = c; } }
      const a = []; for(let k = 0; k < n; k++) a.push(get(k) ? 1 : 0);
      const pat = [1,0,1,1,1,0,1];
      for(let k = 0; k + 7 <= n; k++){ if(!pat.every((v, t) => a[k+t] === v)) continue;
        const before = k >= 4 && a.slice(k-4, k).every(v => v === 0), after = k + 11 <= n && a.slice(k+7, k+11).every(v => v === 0);
        if(before || after) s += 40; }
      return s; };
    for(let y = 0; y < n; y++) p += line(k => M[y][k]);
    for(let x = 0; x < n; x++) p += line(k => M[k][x]);
    for(let y = 0; y < n - 1; y++) for(let x = 0; x < n - 1; x++){ const c = M[y][x]; if(c === M[y][x+1] && c === M[y+1][x] && c === M[y+1][x+1]) p += 3; }
    for(let y = 0; y < n; y++) for(let x = 0; x < n; x++) if(M[y][x]) dark++;
    p += Math.floor(Math.abs(dark*20 - n*n*10) / (n*n)) * 10;
    return p;
  }
  function matrix(text){
    const { ver, cw } = encode(utf8(text)), all = withEcc(ver, cw);
    let best = null, bp = Infinity;
    for(let m = 0; m < 8; m++){ const M = build(ver, all, m), p = penalty(M); if(p < bp){ bp = p; best = M; } }
    return best;
  }
  //  SVG (검은 칸을 한 길(path)로 · 둘레 여백 4칸)
  function svg(text, o){ o = o || {};
    const M = matrix(text), n = M.length, q = 4, w = n + q*2, d = [];
    for(let y = 0; y < n; y++) for(let x = 0; x < n; x++) if(M[y][x]) d.push(`M${x+q} ${y+q}h1v1h-1z`);
    const sz = o.size ? ` width="${+o.size}" height="${+o.size}"` : '', lab = String(o.label || 'QR 코드').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${w}"${sz} shape-rendering="crispEdges" role="img" aria-label="${lab}"${o.cls ? ` class="${String(o.cls).replace(/"/g,'')}"` : ''}><rect width="${w}" height="${w}" fill="#fff"/><path fill="#000" d="${d.join('')}"/></svg>`;
  }
  return Object.freeze({ matrix, svg });
})();
