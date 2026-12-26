// ▣ document/js/reqmgr.js — 견적서 화면 머리줄 「요청서 관리」: 견적서 · 거래명세서 요청서(request.html) 「체험비로 바꿔 발급」에 보일 품목 (설정 창 모듈 SY.settings · 단체 화면 「예약 신청서 관리」와 같은 모양 · 2026-12-19)
//  목록 = document/js/reqitems.js SY_REQX (품목 관리의 단체(시간) · 단체(개별) · 굿즈) · 줄마다 「보이기」 체크 · 고객에게 보일 이름(비우면 품목 관리 이름) · 가격(품목 관리 가격 · 글자로만)
//  저장 = 품목 관리와 같은 자료 · 같은 서버 동작(op set · setAdded 의 칸 rqoff · rqnm) — 바뀐 품목만 보냄
(function(){
  var btn = document.getElementById("open-reqmgr"); if(!btn || typeof SY_REQX === "undefined" || !SY.settings) return;
  var esc = SY.esc, won = function(n){ return n == null ? "" : Number(n).toLocaleString("ko-KR"); };
  var items = [], cfg = {}, base = "", api = null;   // cfg = {품목 id:{off, nm}}
  var say = function(t){ if(SY.toast) SY.toast(t); else alert(t); };
  function rowHTML(x){
    var c = cfg[x.id], on = !c.off;
    return '<tr class="' + (on ? "" : "off") + '" data-k="' + esc(x.id) + '"><td class="gam-ck"><input type="checkbox" data-rqshow="' + esc(x.id) + '"' + (on ? " checked" : "") + ' aria-label="' + esc(x.name) + ' 요청서에 보이기"></td><td class="gam-n">' + esc(x.name) + "</td>"
      + '<td class="gam-nm"><input type="text" class="gam-nmi" data-rqnm="' + esc(x.id) + '" value="' + esc(c.nm) + '" placeholder="' + esc(x.name) + '" maxlength="60" aria-label="' + esc(x.name) + ' 고객에게 보일 이름"></td>'
      + '<td><span class="gam-cat">' + (x.price != null ? won(x.price) + "원" : "가격 없음") + "</span></td></tr>";
  }
  function tbl(list){
    return !list.length ? '<p class="hint">품목이 없습니다.</p>'
      : '<table class="gam-tbl"><thead><tr><th>보이기</th><th>품목</th><th>고객에게 보일 이름</th><th>가격</th></tr></thead><tbody>' + list.map(rowHTML).join("") + "</tbody></table>";
  }
  var snap = function(){ return JSON.stringify(cfg); };
  function dirty(){ if(api) api.win.querySelector("[data-rqsave]").classList.toggle("dirty", snap() !== base); }
  function paint(){
    var act = api ? api.win.dataset.setOn : "";
    api = SY.settings({ id:"rqMgrWin", title:"요청서 관리",
      top: SY.openIcon("", { label:"요청서 열기", href:"request.html" }) + '<button type="button" class="btn primary" data-rqsave>저장</button>',
      sections: Object.keys(SY_REQX.KIND).map(function(k){ return { key:k, label:SY_REQX.KIND[k], html:tbl(items.filter(function(x){ return x.kind === k; })) }; }),
      active: act || "gtime",
      onClose: function(){   // × · Esc 로 닫아도 저장된다 — 「저장」 단추로도, × 로도 (2026-12-26 운영팀 · 품목 관리와 같게 · 못 저장하면 닫지 않음)
        if(snap() === base || closing) return;
        save().then(function(ok){ if(ok){ closing = true; try { api.close(); } finally { closing = false; } } });
        return false;
      } });
    dirty();
  }
  async function open(){
    var L = null;
    try { var j = await SY.quote.get(); L = SY_REQX.build(j && j.data); } catch(e){ L = null; }
    if(!L){ say("품목 자료를 불러오지 못했습니다"); return; }
    items = L; cfg = {}; L.forEach(function(x){ cfg[x.id] = { off:x.off, nm:x.nm }; });
    base = snap(); api = null; paint(); api.open();
  }
  btn.addEventListener("click", open);
  document.addEventListener("change", function(e){ var t = e.target, k = t.dataset && t.dataset.rqshow; if(k == null || !t.closest("#rqMgrWin")) return;
    cfg[k].off = !t.checked; t.closest("tr").classList.toggle("off", !t.checked); dirty(); });
  document.addEventListener("input", function(e){ var t = e.target, k = t.dataset && t.dataset.rqnm; if(k == null || !t.closest("#rqMgrWin")) return;
    var v = String(t.value).trim(), x = items.filter(function(i){ return i.id === k; })[0]; cfg[k].nm = v && (!x || v !== x.name) ? v : ""; dirty(); });
  var closing = false, saving = null;
  function save(){   // 바뀐 품목만 보냄 · 됐으면 true (「저장」 단추 · × 가 같이 씀)
    if(saving) return saving;
    if(snap() === base) return Promise.resolve(true);
    var now = snap(), was = JSON.parse(base), ops = [], b = api && api.win.querySelector("[data-rqsave]");
    var op = function(id, field, value){ ops.push(id.indexOf("u:") === 0 ? { op:"setAdded", uid:id.slice(2), field:field, value:value } : { op:"set", src:id.slice(2), field:field, value:value }); };
    Object.keys(cfg).forEach(function(id){ var a = cfg[id], p = was[id] || {};
      if(!!a.off !== !!p.off) op(id, "rqoff", !!a.off);
      if((a.nm || "") !== (p.nm || "")) op(id, "rqnm", a.nm || ""); });
    if(b) b.disabled = true;
    saving = (async function(){
      try { var r = await SY.quote.post({ ops:ops }); if(!r || r.ok === false) throw new Error((r && r.error) || "");
        base = now; dirty(); say("요청서 품목을 저장했습니다");
        try { window.dispatchEvent(new Event("focus")); } catch(_){}   // 견적서 화면의 품목 자료도 새로 받음 (document.js pullShared)
        return true;
      } catch(x){ say(x && x.code === "bad_key" && SY.authFail ? SY.authFail() : "저장하지 못했습니다"); return false; }
      finally { if(b) b.disabled = false; saving = null; }
    })();
    return saving;
  }
  document.addEventListener("click", function(e){ var b = e.target.closest && e.target.closest("#rqMgrWin [data-rqsave]"); if(!b) return;
    if(snap() === base){ api.close(); return; }
    save();
  });
})();
