// ▣ js/common/11-img-share.js — 그림 복사 · 저장 공통 모듈 (2026-12-14 · 전화응대 멘트 js/ment.js 의 것을 옮김 · 식음업장 메뉴 js/cafe.js 도 같이 씀)
//  SY_IMG.copy(그림, 이름)   그림 = PNG Blob 또는 그것을 주는 Promise(미리 받아 둔 것이 좋음 — 누르는 순간 바로 써야 휴대폰이 막지 않음)
//    휴대폰(폭 700 아래): 공유 창으로 그림을 바로 보냄 → 'share' · 공유가 안 되면 클립보드 / 컴퓨터: 클립보드에 그림 그대로 → 'copy'
//  (SY 묶음은 잠겨 있어 따로 된 이름 SY_IMG 로 둠)
//  SY_IMG.save([PNG Blob …], 이름)   휴대폰 「이미지 저장」: 아이폰 · 아이패드 = 공유 창(「이미지 저장」) → 'share' / 그 밖: 한 장 = 내려받기 → 'download' · 여러 장 = 공유 창 하나에 모두 → 'send'(못 담으면 차례로 내려받기)
//  SY_IMG.each()   공유 창에 그림을 못 담는 브라우저인가 — 그러면 화면은 여러 장을 장마다 따로 저장하는 단추로 보임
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
  // 여러 장 (2026-12-14 「2장인데 1장만 내려받아짐」): 안드로이드 크롬은 한 번 눌러 연달아 내려받으면 둘째부터 막음 → 여러 장은 어느 기기든 공유 창 하나에 모두 담음.
  //  공유 창에 그림을 못 담는 브라우저(each() = true)는 연달아 내려받기가 막힐 수 있으니 화면이 장마다 따로 누르는 단추를 보임(누를 때마다 한 장 = 막히지 않음)
  const canFiles = files => { try{ return !!navigator.share && (!navigator.canShare || navigator.canShare({files})); }catch(_){ return false; } };
  const each = () => !canFiles([new File([''], 'a.png', {type:'image/png'})]);
  const save = async (blobs, name) => { const base=clean(name);
    const files=blobs.map((b, i)=>new File([b], `${base}${blobs.length>1 ? '_'+(i+1) : ''}.png`, {type:'image/png'}));
    if((isIOS() || files.length>1) && canFiles(files)){
      try{ await navigator.share({files}); return isIOS() ? 'share' : 'send'; }
      catch(e){ if(e && e.name==='AbortError') throw e; }   // 공유가 거절되면 아래 내려받기로
    }
    for(const f of files){ const u=URL.createObjectURL(f), a=document.createElement('a'); a.href=u; a.download=f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(u), 20000); await new Promise(r=>setTimeout(r, 700)); }
    return 'download';
  };
  return {copy, save, each};
})();
