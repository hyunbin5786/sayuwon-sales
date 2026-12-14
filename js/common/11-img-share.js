// ▣ js/common/11-img-share.js — 그림 복사 · 저장 공통 모듈 (2026-12-14 · 전화응대 멘트 js/ment.js 의 것을 옮김 · 식음업장 메뉴 js/cafe.js 도 같이 씀)
//  SY_IMG.copy(그림, 이름)   그림 = PNG Blob 또는 그것을 주는 Promise(미리 받아 둔 것이 좋음 — 누르는 순간 바로 써야 휴대폰이 막지 않음)
//    휴대폰(폭 700 아래): 공유 창으로 그림을 바로 보냄 → 'share' · 공유가 안 되면 클립보드 / 컴퓨터: 클립보드에 그림 그대로 → 'copy'
//  (SY 묶음은 잠겨 있어 따로 된 이름 SY_IMG 로 둠)
//  SY_IMG.save([PNG Blob], 이름)   휴대폰 「이미지 저장」 — 한 번에 한 장: 아이폰 · 아이패드 = 공유 창(「이미지 저장」) → 'share' / 그 밖 = 내려받기 → 'download'
//    그림이 여러 장인 화면은 장마다 단추를 따로 둠(본보기 js/ment.js imgBtns · js/cafe.js #saveBtns)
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
  // 한 번 누르면 한 장 (2026-12-14 「2장인데 1장만 내려받아짐」 → 「공유 창에 모아 담는 것은 별로 · 단추를 따로」): 휴대폰 브라우저는 한 번 눌러 연달아 내려받으면 둘째부터 막음
  //  → 그림이 여러 장이면 화면이 장마다 단추를 따로 보이고(「이미지1 저장 · 이미지2 저장」) 누를 때마다 그 한 장만 이 함수로 넘김. 여러 장을 넘기면 예전처럼 차례로 내려받음(막힐 수 있음)
  const save = async (blobs, name) => { const base=clean(name);
    const files=blobs.map((b, i)=>new File([b], `${base}${blobs.length>1 ? '_'+(i+1) : ''}.png`, {type:'image/png'}));
    if(isIOS() && navigator.share && (!navigator.canShare || navigator.canShare({files}))){ await navigator.share({files}); return 'share'; }
    for(const f of files){ const u=URL.createObjectURL(f), a=document.createElement('a'); a.href=u; a.download=f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(u), 20000); await new Promise(r=>setTimeout(r, 700)); }
    return 'download';
  };
  return {copy, save};
})();
