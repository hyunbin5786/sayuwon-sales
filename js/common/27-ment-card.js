// ▣ js/common/27-ment-card.js — 전화응대 멘트 휴대폰 카드 한 곳 (SY_MENTCARD · 2026-12-31 운영팀 「매뉴얼의 전화응대멘트는 모바일이랑 동일하게」)
//  카드 = [★(즐겨찾기한 것만 보임 · 누를 수 없음)] 제목(한 줄 · 길면 …) [복사] [그 밖의 단추] — 글은 보이지 않음 (멘트 화면 휴대폰 모양 그대로)
//  쓰는 곳: 고객 응대 멘트 화면 휴대폰 목록(js/ment.js card) · 고객 응대 매뉴얼 3열 「전화응대 멘트」(js/manual/03-edit.js mvHomeList)
//  모양 = css/menu.css 「멘트 카드」 .sy-mcard (여러 장은 .sy-mcards 상자에) — 화면 CSS 에 카드 모양을 따로 적지 않음
//  만드는 법: SY_MENTCARD.html(멘트, {cls:'더할 class', copy:'복사 단추 속성(기본 data-mcopy)', extra:'복사 옆 단추 HTML'})
var SY_MENTCARD = (function(){
  const esc = s => SY.esc(s);
  const ttl = m => String((m&&m.title)||'').replace(/^\s*\[?\s*사유원\s*\]\s*/,'').trim();
  const STAR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.6l2.6 5.3 5.8.85-4.2 4.1 1 5.8L12 16.9l-5.2 2.75 1-5.8-4.2-4.1 5.8-.85z"/></svg>';
  const html = (m, o) => { o=o||{}; const fav=!!(m && m.fav), t=ttl(m)||'멘트';
    return `<div class="sy-mcard${fav?' fav':''}${o.cls?' '+o.cls:''}" data-id="${esc(m.id)}"><div class="m-head"><span class="m-star ic-btn${fav?' on':''}" aria-hidden="true">${STAR}</span><b title="${esc(t)}">${esc(t)}</b>`
      + `<button type="button" class="btn primary sm" ${o.copy||'data-mcopy'} title="제목과 글을 복사">${(m.imgs||[]).length?'글 복사':'복사'}</button>${o.extra||''}</div></div>`; };
  return Object.freeze({ html, ttl });
})();
