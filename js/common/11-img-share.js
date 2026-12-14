// ▣ js/common/11-img-share.js — 그림 복사 · 저장 공통 모듈 (2026-12-14 · 전화응대 멘트 js/ment.js 의 것을 옮김 · 식음업장 메뉴 js/cafe.js 도 같이 씀)
//  SY_IMG.copy(그림, 이름)   그림 = PNG Blob 또는 그것을 주는 Promise(미리 받아 둔 것이 좋음 — 누르는 순간 바로 써야 휴대폰이 막지 않음)
//    휴대폰(폭 700 아래): 공유 창으로 그림을 바로 보냄 → 'share' · 공유가 안 되면 클립보드 / 컴퓨터: 클립보드에 그림 그대로 → 'copy'
//  (SY 묶음은 잠겨 있어 따로 된 이름 SY_IMG 로 둠)
//  SY_IMG.save([PNG Blob …], 이름)   휴대폰 「이미지 저장」: 아이폰 · 아이패드 = 공유 창(「이미지 저장」) → 'share' / 그 밖 = 한 장씩 내려받기 → 'download'
const SY_IMG = (function(){
  const clean = n => String(n||'이미지').replace(/[\/:*?"<>|]+/g,' ').trim() || '이미지';
  const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints>1);
  const copy = async (data, name) => {
    if(matchMedia('(max-width:700px)').matches && navigator.share){
      const f=new File([await data], clean(name)+'.png', {type:'image/png'});
      if(!navigator.canShare || navigator.canShare({files:[f]})){ await navigator.share({files:[f]}); return 'share'; }
    }
    await navigator.clipboard.write([new ClipboardItem({'image/png': data})]);   // 누르는 순간 바로 쓰기 (그림이 아직이면 받는 중인 것을 넘김 — 사파리 · 크롬 모두)
    return 'copy';
  };
  const save = async (blobs, name) => { const base=clean(name);
    const files=blobs.map((b, i)=>new File([b], `${base}${blobs.length>1 ? '_'+(i+1) : ''}.png`, {type:'image/png'}));
    if(isIOS() && navigator.share && (!navigator.canShare || navigator.canShare({files}))){ await navigator.share({files}); return 'share'; }
    for(const f of files){ const u=URL.createObjectURL(f), a=document.createElement('a'); a.href=u; a.download=f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(u), 4000); await new Promise(r=>setTimeout(r, 400)); }
    return 'download';
  };
  return {copy, save};
})();
