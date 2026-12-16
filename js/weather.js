// ===== 첫 화면 공지사항의 맨 위 고정 공지 「12/16(수) 날씨」 · ‹ › 로 다른 날 (2026-12-03 · 2026-12-16 · index.html 만 읽음 · 모양은 css/weather.css) =====
//  자료: 기상청 단기예보 — 서버 동작 weather(cloudflare/worker.js · 열쇠는 서버 비밀 값 KMA_KEY · 30분 기억) · 체감온도는 기상청 셈법으로 여기서 셈
//        기상청을 못 받으면(서버에 열쇠가 없음 · 기상청 오류) Open-Meteo(열쇠 없이 브라우저에서 바로)로 · 상자 오른쪽 아래 출처 글자가 「기상청」 / 「Open-Meteo」
//  사유원 = 경북 군위 부계면의 대략 좌표(공개 장소) · 오늘 8시 ~ 18시 한 시간마다
//  그 시간대에 비 · 눈이 있으면 전국 17개 시 · 도(도청 · 시청 자리 한 곳씩)를 한 번에 받아 작은 지도로 · 지도를 누르면 크게(이름 · 강수량)
//  지도 경계: Natural Earth 1:10m 시 · 도 경계(저작권 없음 · public domain)를 줄여 아래 WX_SHAPE 에 둠 (제주는 위로 당겨 그림 · 울릉 · 서해 먼 섬은 뺌)
//  같은 자료는 이 브라우저에 30분 동안 기억(localStorage sy_wx2) · 화면을 열어 둔 동안 30분마다 다시 받음
//  다른 날짜 보기 (2026-12-16 운영팀 「다른 날짜로 볼 수 있도록 · 과거와 미래 둘다」): 제목 「12/16(수) 날씨」 양옆 ‹ › 로 하루씩 · 「오늘」 로 돌아옴(오늘이 아닐 때만)
//    모든 날 기상청 (같은 날 운영팀 「모든 날씨는 기상청에서」): 오늘 = 서버 동작 weather · 다른 날 = weather 에 day(api 48) — 지난 날 = 대구 관측소(ASOS) 시간 기록 · 앞날 = 단기예보
//    기상청을 못 받을 때만 Open-Meteo(지난 날 = archive 지난 기록 · 앞날 = 예보) · 오른쪽 아래 글자가 「대구 관측소 기록 · 기상청」 / 「예보 · 기상청」 / 「… · Open-Meteo」
//    볼 수 있는 기간 = 지난 365일 ~ 글피(기상청 단기예보의 끝) · 끝에 닿으면 그쪽 단추가 흐려짐 · 다른 날 자료는 이 화면에서만 30분 기억
//  자리: js/portal.js renderDash 가 대시보드를 다시 그릴 때마다 .dnotice 의 「공지사항」 제목 바로 아래(공지 목록 맨 위 · 매일의 고정 공지)에 다시 끼움(MutationObserver) — portal.js 는 고치지 않음
(function(){
  if(!document.getElementById('dashBody')) return;
  const esc = SY.esc;
  const HERE = {lat:36.06, lon:128.66};   // 사유원 (경북 군위 부계면 · 대략)
  const PLACE = "경북 군위 부계면";   // 상자 이름(aria-label)만 · 제목은 「12/16(수) 날씨」 (2026-12-16 운영팀 — 지명을 빼고 보고 있는 날짜)
  const BACK = 365, AHEAD = 3;   // 볼 수 있는 기간: 오늘에서 지난 365일 ~ 글피(3일 뒤 · 기상청 단기예보가 주는 끝 · 2026-12-16 운영팀)
  const H0 = 8, H1 = 18, TTL = 30*60*1000, OM_TTL = 5*60*1000, KEY = "sy_wx3";   // sy_wx3 = 2026-12-05 시간당 강수 · 받아 온 시각(got)으로 바꾸며 (예전 합계 기억을 읽지 않게)   // 2026-12-03 기상청으로 바꾸며 기억 칸 이름도 바꿈 (예전 모양의 기억을 읽지 않게)
  // 17개 시 · 도: 코드(지도 모양 열쇠) · 이름 · 짧은 이름 · 날씨를 받을 자리(도청 · 시청) · 큰 지도의 이름 자리(lx, ly · 작은 곳은 바다 쪽으로 빼고 선으로 이음)
  const REG = [
    ['11','서울특별시','서울',37.5665,126.9780,198,108],
    ['26','부산광역시','부산',35.1796,129.0756,392,362],
    ['27','대구광역시','대구',35.8714,128.6014,330,277],
    ['28','인천광역시','인천',37.4563,126.7052,140,128],
    ['29','광주광역시','광주',35.1595,126.8526,192,345],
    ['30','대전광역시','대전',36.3504,127.3845,229,232],
    ['31','울산광역시','울산',35.5384,129.3114,412,318],
    ['50','세종특별자치시','세종',36.4800,127.2890,211,206],
    ['41','경기도','경기',37.2636,127.0286,226,76],
    ['42','강원특별자치도','강원',37.8813,127.7298,310,100],
    ['43','충청북도','충북',36.6424,127.4890,272,182],
    ['44','충청남도','충남',36.6588,126.6728,166,232],
    ['45','전북특별자치도','전북',35.8242,127.1480,218,298],
    ['46','전라남도','전남',34.8161,126.4629,196,388],
    ['47','경상북도','경북',36.5684,128.7294,346,218],
    ['48','경상남도','경남',35.2280,128.6811,300,336],
    ['49','제주특별자치도','제주',33.4996,126.5312,162,457]
  ];
  const DOT = {11:[199,111],26:[365,349],28:[173,119],31:[379,313]};   // 이름을 뺀 곳: 원래 자리(선의 끝)
  const WX_SHAPE = {
  '11':'M203 97L206 97L207 99L208 105L208 110L213 109L214 111L211 114L212 116L210 119L203 122L202 120L200 121L192 122L189 119L185 117L182 110L183 107L188 109L191 107L192 104L195 104L200 97Z',
  '26':'M376 349L370 350L370 354L368 356L365 353L362 359L360 357L359 360L357 361L356 358L357 352L360 347L361 341L364 339L369 339Z',
  '27':'M335 264L339 268L340 279L338 280L337 285L335 286L326 286L325 288L318 280L322 278L320 276L322 273L322 268L326 265Z',
  '28':'M176 127L171 126L169 129L167 127L169 124L166 121L165 118L169 115L168 115L166 114L166 110L174 110L179 114L180 119L182 121L180 125ZM163 114L164 116L158 118L153 123L150 121L147 121L146 118L156 115L159 112Z',
  '29':'M193 340L197 341L199 346L195 350L186 347L184 342L186 340Z',
  '30':'M224 242L222 229L216 219L227 217L228 222L231 223L234 221L236 223L237 228L235 236Z',
  '31':'M397 304L397 314L395 317L393 318L391 312L390 314L392 317L389 320L390 324L388 327L389 330L382 333L379 332L377 328L365 318L360 318L359 315L361 311L361 307L366 304L365 301L368 298L374 297L380 299L382 303L391 302Z',
  '41':'M171 82L171 71L179 67L186 57L192 52L195 44L201 47L205 53L213 58L214 51L217 54L223 51L222 57L228 59L234 58L237 69L243 70L244 73L247 74L249 77L247 82L242 86L242 94L240 97L241 98L243 97L242 105L263 112L265 114L260 120L260 125L247 153L240 164L238 165L236 164L230 171L229 174L219 177L215 177L209 172L202 175L195 174L198 172L198 168L202 166L197 167L196 171L194 172L191 172L185 167L184 165L189 164L188 163L191 164L189 158L189 155L188 156L186 161L178 160L178 158L180 152L187 150L188 147L184 149L182 146L174 153L173 151L174 149L171 149L172 146L175 144L172 143L171 140L172 139L179 140L181 143L184 138L188 138L186 136L177 134L173 132L176 127L180 125L182 121L180 119L179 114L174 110L166 110L163 104L161 88L171 89L171 98L178 101L172 96L174 91L173 86L174 82ZM141 85L144 85L144 88L136 89L135 88L137 84ZM146 95L148 98L146 99L140 95L142 91L143 90ZM158 105L156 104L150 105L147 102L151 100L147 92L148 85L152 83L159 88L161 102ZM167 139L167 142L161 145L162 138L161 137L164 136Z',
  '42':'M277 35L288 33L297 25L302 17L302 7L309 3L330 51L354 85L365 97L366 104L369 105L372 114L387 137L391 152L395 159L393 163L398 192L394 203L388 204L382 202L382 192L384 187L383 183L374 181L372 177L368 173L368 167L375 165L372 162L369 161L365 163L355 160L350 162L350 159L344 156L340 159L340 165L338 165L320 158L313 159L310 153L301 154L300 153L305 147L295 145L282 150L278 143L272 146L273 151L270 154L264 153L264 148L247 152L260 125L260 120L265 114L263 112L242 105L243 97L241 98L240 97L242 94L242 86L247 82L249 77L247 74L244 73L243 70L237 69L234 58L228 59L222 57L223 51L217 54L214 51L213 58L205 53L201 47L195 44L211 34L229 33L236 35L259 32L263 36Z',
  '43':'M238 165L247 152L264 148L264 153L270 154L273 151L272 146L278 143L282 150L295 145L305 147L300 153L301 154L310 153L313 159L320 158L332 163L317 174L313 180L315 182L314 186L307 189L304 188L298 182L295 187L289 185L287 188L284 187L281 193L284 198L275 195L268 201L266 207L262 209L263 211L266 211L270 217L268 221L267 229L268 232L265 236L266 241L269 240L275 243L279 242L281 243L282 249L278 248L276 250L277 256L273 263L267 266L265 265L258 267L248 262L245 256L243 246L238 244L236 245L237 235L242 226L240 225L237 228L235 221L231 223L228 222L227 218L227 211L215 211L217 204L222 194L224 193L226 189L224 184L219 177L229 174L230 171L236 164Z',
  '44':'M150 219L152 224L147 224L148 220L145 221L147 218L144 218L143 207L146 204L148 206L147 208ZM183 260L173 265L168 257L169 257L165 252L162 252L160 250L157 252L158 249L160 248L166 248L161 243L164 236L159 233L164 230L164 228L159 228L158 223L167 218L163 218L160 221L158 220L156 215L159 212L155 211L154 205L159 205L159 202L156 200L158 198L156 196L156 193L158 193L156 190L153 193L153 201L152 204L147 202L148 195L147 192L145 191L144 195L142 195L145 204L141 207L142 202L139 198L139 193L136 197L132 198L130 195L134 194L135 192L130 189L128 195L128 189L131 183L132 187L135 187L133 184L135 185L137 183L133 183L135 179L133 176L136 175L136 178L140 178L140 169L142 168L143 177L142 179L142 182L140 184L141 186L144 185L146 186L144 180L145 179L147 181L150 179L148 177L151 175L151 171L147 170L146 169L147 169L148 168L144 166L147 165L149 166L149 164L153 165L154 166L152 169L153 170L155 169L156 171L156 181L159 170L164 175L163 171L157 165L158 164L161 167L164 167L159 163L158 160L159 159L168 165L168 174L170 168L172 166L179 167L182 169L181 176L183 173L184 174L186 186L184 187L186 190L187 182L191 183L187 178L195 174L202 175L209 172L215 177L219 177L224 184L226 189L225 193L218 200L207 196L205 201L205 216L203 219L210 221L216 219L222 229L224 242L235 236L237 228L240 225L242 226L237 235L236 242L236 245L238 244L243 246L245 256L248 262L244 266L233 266L233 263L229 262L223 253L221 256L207 259L206 257L206 252L203 252L187 256Z',
  '45':'M153 328L151 326L152 323L157 312L165 311L169 308L173 312L172 306L159 307L155 305L155 301L166 294L168 287L171 286L177 286L181 289L181 286L174 280L176 279L182 279L185 276L183 274L177 276L167 276L167 272L163 270L160 271L159 268L178 266L188 260L188 259L183 260L187 256L203 252L206 252L206 257L207 259L221 256L223 253L229 262L233 263L233 266L240 266L244 266L248 262L259 267L265 265L267 266L269 264L273 270L272 276L268 282L260 285L255 292L249 313L251 314L252 321L254 324L248 337L238 332L233 336L222 337L219 335L208 337L207 334L207 331L204 327L205 325L204 322L201 322L199 327L197 327L189 319L181 322L178 331L165 336L163 335L165 326L162 325Z',
  '46':'M263 369L258 369L256 366L256 371L252 374L250 375L247 371L245 372L246 377L250 383L255 381L261 380L258 392L255 393L251 392L249 395L250 403L244 399L245 390L242 384L240 376L237 381L228 383L233 385L227 389L230 389L231 395L236 399L238 401L235 401L238 403L239 406L235 408L230 405L226 406L227 410L232 409L234 411L229 416L227 416L225 418L226 420L224 421L216 410L212 412L213 414L208 411L209 409L215 401L214 408L218 407L219 402L218 398L220 394L224 400L227 395L225 391L222 393L218 388L214 396L209 396L199 404L198 411L193 415L193 420L190 420L190 423L183 420L183 408L180 406L178 409L179 413L177 414L179 417L175 420L176 422L173 421L173 424L169 425L166 435L159 436L160 431L156 430L159 424L156 422L155 415L161 414L159 412L161 409L149 412L145 407L143 408L141 405L143 403L139 401L139 398L141 390L146 395L145 398L148 405L154 407L156 405L152 404L151 400L149 401L148 394L154 394L154 398L161 403L159 400L160 400L168 402L162 399L158 393L147 390L149 388L155 387L161 390L161 385L169 386L168 385L171 384L170 383L164 383L165 377L163 375L161 377L162 380L159 387L157 386L158 384L157 384L148 386L152 376L149 370L153 367L150 367L147 368L147 372L143 371L144 371L142 368L146 368L145 366L148 363L143 357L142 356L142 358L141 360L138 353L141 351L143 353L145 349L145 355L151 359L152 363L154 355L151 353L147 348L147 341L142 342L148 340L146 339L151 328L154 330L153 328L162 325L165 326L163 335L165 336L178 331L181 322L187 319L193 322L197 327L199 327L201 322L204 322L205 325L204 327L207 331L207 334L208 337L219 335L222 337L233 336L238 332L244 334L248 337L251 349L262 364ZM212 417L217 417L218 420L215 423L210 423L207 419ZM148 415L145 424L142 423L142 425L133 429L129 429L130 426L127 425L127 427L126 425L129 419L131 419L136 412L137 413L139 413L137 408L143 412L146 410ZM261 397L264 402L264 406L262 407L258 404L258 401L260 398L260 394L263 394ZM116 394L118 397L115 399L114 399L111 396L115 392ZM118 387L118 389L113 389L112 393L109 392L109 389L110 387L117 386ZM122 374L122 372L124 373L124 377L123 379L121 378L116 378L120 374ZM126 360L122 359L123 355L126 353L128 351L131 351L128 353L129 357ZM131 392L131 395L129 393L126 393L123 388L131 390ZM124 383L123 380L126 380L127 377L130 378L127 385L125 385ZM166 448L167 450L164 449L162 452L159 452L159 448L162 447ZM191 445L192 447L191 449L187 449L186 448L188 444ZM186 434L179 432L182 431L185 430L190 431L188 434ZM179 434L179 436L177 436L173 435L174 433L171 433L169 428L170 425L173 425L176 427ZM179 427L179 424L182 421L185 421L186 424L187 426L184 425L180 430ZM145 379L147 381L145 383L145 381L142 379L136 380L140 378L141 373L145 375L143 377ZM136 360L131 358L130 356L132 354L136 355L135 357L139 362L137 362Z',
  '47':'M394 203L396 216L396 224L392 231L391 245L395 255L391 261L397 266L405 257L408 263L403 271L400 290L396 301L397 304L391 302L382 303L380 299L374 297L368 298L365 301L366 304L361 307L358 308L353 306L343 312L335 310L329 311L324 306L324 301L320 305L318 305L313 307L307 304L297 304L296 299L297 294L289 286L277 283L273 279L273 270L269 264L273 263L274 260L277 256L276 250L278 248L282 249L281 243L279 242L275 243L269 240L266 241L265 236L268 232L267 229L268 221L270 217L266 211L263 211L262 209L264 208L268 201L275 195L284 198L281 193L284 187L287 188L289 185L295 187L298 182L304 188L307 189L314 186L315 182L313 180L317 174L332 163L340 165L340 159L344 156L350 159L350 162L355 160L365 163L369 161L375 163L375 165L373 167L371 166L368 167L368 173L372 177L374 181L383 183L384 187L382 192L382 202L388 204Z',
  '48':'M357 352L353 357L352 357L352 353L350 357L343 357L342 354L341 357L338 355L336 355L335 351L334 353L331 350L329 351L328 344L326 347L330 358L332 359L328 359L326 356L320 355L317 355L318 357L311 360L309 364L319 360L320 364L318 366L313 367L315 369L314 376L316 376L316 375L317 376L313 381L310 381L310 380L313 379L308 378L306 376L308 374L306 370L304 374L297 371L296 376L290 376L289 373L284 372L285 357L281 361L279 362L281 365L275 367L273 363L272 369L270 370L263 369L262 364L251 349L250 344L248 340L254 324L252 321L251 314L249 313L255 292L260 285L268 282L272 276L276 282L289 286L291 287L297 294L296 299L297 304L307 304L313 307L318 305L320 305L324 301L324 306L326 309L329 311L335 310L340 312L343 312L353 306L358 308L361 307L361 311L359 315L360 318L365 318L382 333L381 340L376 349L369 339L365 338L361 341L360 347ZM285 383L284 395L277 395L274 388L272 394L269 393L268 389L265 378L271 371L274 374L271 378L273 381L276 384ZM340 378L339 381L337 381L339 386L335 384L333 388L332 389L335 391L334 393L326 394L329 392L328 391L328 388L326 390L324 387L327 386L328 381L327 381L322 384L319 380L319 377L326 374L331 376L329 370L335 366L334 365L336 362L338 363L339 371L337 377L339 376ZM285 380L285 382L277 380L276 379L279 375L281 373L281 374L280 378L283 376ZM310 383L315 383L313 389L311 387L309 385L310 384L306 382L308 381Z',
  '49':'M194 447L193 452L188 458L185 464L180 464L177 467L169 469L163 472L144 471L139 475L131 468L130 465L133 458L142 449L157 443L181 439L190 443L193 449Z',
  '50':'M207 196L218 200L215 211L227 211L227 215L227 217L210 221L203 219L205 216L205 201Z'
  };
  const SAYU = [332, 259];   // 사유원 자리 (지도 좌표 · 경위도에서 같은 셈으로)
  const VB = '104 0 336 480';

  // 날씨 이름 · 그림 종류(w: sun · part · cloud · fog · rain · snow · storm) — 기상청 하늘 · 강수 형태 / Open-Meteo 날씨 코드(WMO)
  const kmaWx = (sky, pty) => pty===1?['rain','비']: pty===2?['rain','비/눈']: pty===3?['snow','눈']: pty===4?['rain','소나기']
    : sky===1?['sun','맑음']: sky===3?['part','구름많음']: sky===4?['cloud','흐림']: ['cloud',''];
  const wmoName = c => c===0?'맑음': c===1?'대체로 맑음': c===2?'구름 조금': c===3?'흐림': c===45||c===48?'안개'
    : c>=51&&c<=55?'이슬비': c===56||c===57?'어는 이슬비': c===61?'약한 비': c===63?'비': c===65?'강한 비': c===66||c===67?'어는 비'
    : c===71?'약한 눈': c===73?'눈': c===75?'많은 눈': c===77?'싸락눈': c>=80&&c<=82?'소나기': c===85||c===86?'소낙눈': c>=95?'뇌우':'';
  const wmoKind = c => c<=1?'sun': c===2?'part': c===3?'cloud': c<=48?'fog': (c>=71&&c<=77)||c===85||c===86?'snow': c>=95?'storm':'rain';
  const wmoWet = c => c>=51;
  // 체감온도 — 기상청 셈법: 10 ~ 4월 = 겨울(기온 10° 이하 · 바람 4.8km/h 이상일 때 바람 냉각) · 5 ~ 9월 = 여름(습구온도로)
  const feels = (t, rh, ws) => { if(t==null) return null; const mo=new Date(Date.now()+9*36e5).getUTCMonth()+1;
    if(mo>=5 && mo<=9){ if(rh==null) return t; const tw=t*Math.atan(0.151977*Math.sqrt(rh+8.313659))+Math.atan(t+rh)-Math.atan(rh-1.67633)+0.00391838*Math.pow(rh,1.5)*Math.atan(0.023101*rh)-4.686035;
      return +(-0.2442+0.55399*tw+0.45535*t-0.0022*tw*tw+0.00278*tw*t+3.0).toFixed(1); }
    const v=(ws||0)*3.6; if(t>10 || v<4.8) return t; const p=Math.pow(v,0.16); return +(13.12+0.6215*t-11.37*p+0.3965*p*t).toFixed(1); };
  const CL = 'M16.5 14H7.5a3.5 3.5 0 1 1 1-6.85A4.6 4.6 0 0 1 17.4 8.1 3 3 0 0 1 16.5 14z';   // 위쪽 구름 (비 · 눈 · 뇌우)
  const ICON = {
    sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
    part:'<circle cx="8" cy="8" r="2.6"/><path d="M8 2.5v1.3M2.5 8h1.3M4.1 4.1l.9.9M11.9 4.1l-.9.9"/><path d="M17 20H9.5a3.5 3.5 0 1 1 1-6.85A4.6 4.6 0 0 1 19.4 14 3 3 0 0 1 17 20z"/>',
    cloud:'<path d="M17 18.5H8a4 4 0 1 1 1.1-7.85A5.3 5.3 0 0 1 19.3 12 3.3 3.3 0 0 1 17 18.5z"/>',
    fog:'<path d="M4 8h16M3 12h18M5 16h14M8 20h8"/>',
    rain:`<path d="${CL}"/><path d="M8.5 17l-1 3M12.5 17l-1 3M16.5 17l-1 3"/>`,
    snow:`<path d="${CL}"/><path d="M8 18.5h.01M12 20.5h.01M16 18.5h.01M10 17h.01M14 17h.01"/>`,
    storm:`<path d="${CL}"/><path d="M12.5 15.5l-2 3.5h3l-2 3.5"/>`
  };
  const icon = w => `<svg class="wx-ic wx-${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[w]||ICON.cloud}</svg>`;
  const mm = v => v>=10 ? v.toFixed(0) : v.toFixed(1);
  // 강수는 모두 시간당(mm/시간 · 2026-12-05 운영팀 「시간당 강우로 다 바꿔」) — 시간별 표 = 그 한 시간 · 제목 옆 · 전국 = 8~18시에서 가장 많은 한 시간
  //  기상청 「1mm 미만」은 서버가 0.5 로 줌 → 「<1」
  const hr = (v, src) => !(v>0) ? '' : src==='kma' && v<1 ? '<1' : mm(v);
  const hrMm = (v, src) => { const t=hr(v, src); return t==='<1' ? '1mm 미만' : t ? t+'mm' : ''; };
  const hrShort = (v, src) => { const t=hr(v, src); return t ? t+'mm' : ''; };   // 전국 목록 · 지도 이름 = 「<1mm」 (시간 표의 「<1」과 같은 모양 · 2026-12-05 운영팀 「울산만 글씨가 이상해 · 다른 곳이랑 서식 맞추기」)
  const atLabel = t => { const d=new Date(t+9*36e5); return `${d.getUTCMonth()+1}/${d.getUTCDate()} ${String(d.getUTCHours()).padStart(2,'0')}:${String(d.getUTCMinutes()).padStart(2,'0')}`; };   // 받아 온 시각 「12/5 14:30」
  const deg = v => `${Math.round(v)}°`;

  // ---- 받기: 기상청(서버 동작 weather · 열쇠는 서버의 비밀 값) → 못 받으면 Open-Meteo ----
  const todayYmd = () => { const d=new Date(Date.now()+9*36e5); return d.toISOString().slice(0,10); };   // 한국 날짜
  const dayLabel = ymd => { const d=new Date(ymd+'T00:00:00Z'); return `${ymd.slice(0,4)!==todayYmd().slice(0,4) ? d.getUTCFullYear()+'년 ' : ''}${d.getUTCMonth()+1}/${d.getUTCDate()}(${"일월화수목금토"[d.getUTCDay()]})`; };   // 「12/16(수)」 · 다른 해면 「2025년 12/16(화)」
  const addDays = (ymd, n) => new Date(Date.parse(ymd+'T00:00:00Z')+n*864e5).toISOString().slice(0,10);
  // 시간마다 {h, t 기온, f 체감, rh 습도, p 강수 수, pd 강수 글자, w 그림 종류, n 날씨 이름, ws 풍속, wd 풍향} · 시 · 도마다 {k, p, pd, w, n, hi, lo}
  async function fetchKma(){
    const j=await SY.call({action:'weather'});
    const rows=(j.here||[]).map(o=>{ const [w,n]=kmaWx(o.sky, o.pty); return {h:o.h, t:o.t, f:feels(o.t, o.rh, o.ws), rh:o.rh, p:o.p||0, pd:/미만/.test(o.pt||'') ? '<1' : (o.p>0 ? mm(o.p) : ''), w, n, ws:o.ws, wd:o.wd}; });
    if(!rows.length) throw new Error('empty');
    const nat = j.nat ? j.nat.filter(n=>!n.err).map(n=>{ const [w,nm]=kmaWx(n.sky, n.pty), pm=n.pm!=null ? n.pm : (n.p||0); return {k:n.k, p:pm, pd:hrShort(pm, 'kma'), w, n:nm, hi:n.hi, lo:n.lo}; }) : null;   // p = 시간당 최대 (서버 api 23 의 pm · 예전 서버는 합 p)
    return {at:Date.now(), got:j.at||Date.now(), day:todayYmd(), rows, nat, warn:Array.isArray(j.warn) ? j.warn : null, src:'kma'};   // warn = 군위에 걸린 기상특보 이름들 (서버 api 20 · 못 받으면 null) · got = 서버가 기상청에서 받아 온 시각(서버 30분 기억)
  }
  const OM = 'https://api.open-meteo.com/v1/forecast';
  const OM_ARC = 'https://archive-api.open-meteo.com/v1/archive';   // 지난 기록 (재분석 · 최근 며칠은 아직 비어 있음)
  const omUrl = (lat, lon, vars, ymd, arc) => `${arc ? OM_ARC : OM}?latitude=${lat}&longitude=${lon}&hourly=${vars}&wind_speed_unit=ms&timezone=Asia%2FSeoul&` + (ymd ? `start_date=${ymd}&end_date=${ymd}` : 'forecast_days=1');
  const getJ = async u => { const r=await fetch(u); if(!r.ok) throw new Error('http '+r.status); return r.json(); };
  const pick = (h, keys) => { const out=[]; (h.time||[]).forEach((t,i)=>{ const hh=+t.slice(11,13); if(hh>=H0 && hh<=H1){ const o={h:hh}; keys.forEach(k=>o[k]=h[k][i]); out.push(o); } }); return out; };
  // ymd 를 주면 그날(다른 날 보기) · arc = 지난 기록 주소로
  async function fetchOm(ymd, arc){
    const j=await getJ(omUrl(HERE.lat, HERE.lon, 'temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,wind_direction_10m', ymd, arc));
    const rows=pick(j.hourly||{time:[]}, ['temperature_2m','apparent_temperature','relative_humidity_2m','precipitation','weather_code','wind_speed_10m','wind_direction_10m']).filter(o=>o.temperature_2m!=null && o.weather_code!=null)
      .map(o=>({h:o.h, t:o.temperature_2m, f:o.apparent_temperature, rh:o.relative_humidity_2m, p:o.precipitation||0, pd:o.precipitation>0 ? mm(o.precipitation) : '', w:wmoKind(o.weather_code), n:wmoName(o.weather_code), ws:o.wind_speed_10m, wd:o.wind_direction_10m, c:o.weather_code}));
    if(rows.length < H1-H0+1) throw new Error('empty');   // 지난 기록이 아직 덜 찬 날 → 부르는 쪽이 예보 주소로 다시
    let nat=null;
    if(rows.some(r=>r.p>0 || wmoWet(r.c))){
      try{
        const J=await getJ(omUrl(REG.map(r=>r[3]).join(','), REG.map(r=>r[4]).join(','), 'temperature_2m,precipitation,weather_code', ymd, arc)), A=Array.isArray(J) ? J : [J];
        nat=REG.map((r,i)=>{ const rs=pick((A[i]||{}).hourly||{time:[]}, ['temperature_2m','precipitation','weather_code']).filter(x=>x.temperature_2m!=null), T=rs.map(x=>x.temperature_2m), c=rs.length ? Math.max(...rs.map(x=>x.weather_code||0)) : 0, p=Math.max(0, ...rs.map(x=>x.precipitation||0));   // 시간당 최대
          return {k:r[0], p, pd:hrShort(p, 'om'), w:wmoKind(c), n:wmoName(c), hi:T.length?Math.max(...T):null, lo:T.length?Math.min(...T):null}; });
      }catch(e){ if(!ymd) throw e; }   // 다른 날은 전국을 못 받아도 사유원 날씨는 보임
    }
    const now=Date.now(); return {at:now, got:now, day:ymd||todayYmd(), rows, nat, src:'om', ...(ymd ? {kind: ymd<todayYmd() ? 'past' : 'fc'} : {})};
  }
  // 다른 날 (오늘이 아닌 날): 지난 날 = 지난 기록 → 안 되면 예보 주소의 지난 값 · 앞날 = 예보
  //  (2026-12-16 운영팀 「모든 날씨는 기상청에서」) 먼저 기상청 — 서버 동작 weather 에 day(api 48 · 지난 날 = 대구 관측소 기록 · 앞날 = 단기예보 글피까지)
  //  기상청을 못 받으면(서버가 api 48 전 · ASOS 활용신청 전 · 글피 예보가 아직 없음 · 기상청 오류) 그때만 Open-Meteo 로 · 오른쪽 아래 출처 글자가 바뀜
  async function fetchKmaDay(ymd){
    const j=await SY.call({action:'weather', day:ymd});
    if(!j || !j.ok || String(j.day)!==ymd.replace(/-/g,'')) throw new Error((j && j.error) || 'old_server');   // 예전 서버는 day 를 모르고 오늘 것을 줌 → 쓰지 않음
    const rows=(j.here||[]).map(o=>{ const [w,n]=kmaWx(o.sky, o.pty); return {h:o.h, t:o.t, f:feels(o.t, o.rh, o.ws), rh:o.rh, p:o.p||0, pd:/미만/.test(o.pt||'') ? '<1' : (o.p>0 ? mm(o.p) : ''), w, n, ws:o.ws, wd:o.wd}; });
    if(!rows.length) throw new Error('empty');
    const nat = j.nat ? j.nat.filter(n=>!n.err).map(n=>{ const [w,nm]=kmaWx(n.sky, n.pty), pm=n.pm!=null ? n.pm : (n.p||0); return {k:n.k, p:pm, pd:hrShort(pm, 'kma'), w, n:nm, hi:n.hi, lo:n.lo}; }) : null;
    return {at:Date.now(), got:j.at||Date.now(), day:ymd, rows, nat, src:'kma', kind:j.kind==='past' ? 'past' : 'fc'};
  }
  const fetchOmDay = async ymd => { if(ymd<todayYmd()){ try{ return await fetchOm(ymd, true); }catch(e){ if(ymd<addDays(todayYmd(), -92)) throw e; } } return await fetchOm(ymd, false); };
  const fetchDay = async ymd => { try{ return await fetchKmaDay(ymd); }catch(e){ return await fetchOmDay(ymd); } };
  const fetchAll = async () => { try{ return await fetchKma(); }catch(e){ return await fetchOm(); } };   // 기상청을 못 받으면(서버에 열쇠가 아직 없음 · 기상청 오류) Open-Meteo 로 · 상자 오른쪽 아래 출처 글자가 바뀜

  // ---- 그리기 ----
  let data=null, state='load';
  try{ const s=JSON.parse(localStorage.getItem(KEY)||'null'); if(s && s.day===todayYmd() && Array.isArray(s.rows) && (!s.rows.length || s.rows[0].w)) data=s; }catch(_){}
  const lvl = n => !n || !(n.p>0 || ["rain","snow","storm"].includes(n.w)) ? 0 : n.w==="snow" ? "s" : n.p>=15 ? 4 : n.p>=3 ? 3 : n.p>=1 ? 2 : 1;   // 시간당 최대: 1 아래 · 1~3 · 3~15 · 15 이상 (기상청 비의 세기 약한 비 3 · 강한 비 15 기준)
  function mapSVG(nat, big){
    const by={}; nat.forEach(n=>by[n.k]=n);
    let s=`<svg class="wx-map${big?' big':''}" viewBox="${VB}" role="img" aria-label="전국 시 · 도 날씨 지도">`;
    REG.forEach(r=>{ const n=by[r[0]]||{}; s+=`<path class="wx-rg l${lvl(n)}" d="${WX_SHAPE[r[0]]}"><title>${esc(r[1])} · ${esc(n.n||"")}${n.p>0?` · 시간당 최대 ${n.pd}`:""}${n.hi!=null?` · ${deg(n.lo)} ~ ${deg(n.hi)}`:''}</title></path>`; });
    s+=`<circle class="wx-sayu" cx="${SAYU[0]}" cy="${SAYU[1]}" r="6"><title>사유원</title></circle>`;
    if(big) REG.forEach(r=>{ const n=by[r[0]]||{}, [lx,ly]=[r[5],r[6]], d=DOT[r[0]];
      if(d) s+=`<path class="wx-lead" d="M${d[0]} ${d[1]}L${lx} ${ly}"/>`;
      s+=`<text class="wx-lb" x="${lx}" y="${ly}"><tspan class="wx-ln" x="${lx}" dy="-1">${esc(r[2])}</tspan><tspan class="wx-lv" x="${lx}" dy="10">${n.p>0 ? esc(n.pd) : esc(n.n||"")}</tspan></text>`; });
    return s+'</svg>';
  }
  const legend = mini => `<div class="wx-lg${mini?" mini":""}"><b>시간당</b><span><i class="l1"></i>1mm 아래</span><span><i class="l2"></i>1~3</span><span><i class="l3"></i>3~15</span><span><i class="l4"></i>15 이상</span><span><i class="ls"></i>눈</span><span><i class="sy"></i>사유원</span></div>`;
  // 기상특보 한 줄 (군위에 발효 중인 것 · 경보는 빨강 · 주의보는 주황 · 누르면 기상청 특보 화면)
  const WARN_IC = '<svg class="wx-wic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5 2.8 19.5h18.4z"/><path d="M12 10v4.5M12 17h.01"/></svg>';
  const warnHTML = w => !w || !w.length ? '' : `<a class="wx-warn${w.some(k=>/경보$/.test(k))?' hi':''}" href="https://www.weather.go.kr/w/special-report/overall.do" target="_blank" rel="noopener" title="기상청 특보 보기">${WARN_IC}<span>기상특보</span>${w.map(k=>`<b class="${/경보$/.test(k)?'hi':''}">${esc(k)}</b>`).join('')}</a>`;
  // 제목 줄: ‹ 「12/16(수) 날씨」 › [오늘] (2026-12-16) — 끝 날짜면 그쪽 단추가 흐려짐 · 「오늘」 은 오늘이 아닐 때만
  const CHEV = d => `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  function headHTML(sum){
    const t=todayYmd(), v=view||t, lo=addDays(t, -BACK), hi=addDays(t, AHEAD);
    return `<div class="wx-h"><span class="wx-nav"><button type="button" class="btn sm wx-nb" data-wxnav="-1" title="이전 날" aria-label="이전 날"${v<=lo?' disabled':''}>${CHEV('M15 6l-6 6 6 6')}</button>`
      + `<b>${dayLabel(v)} 날씨</b>`
      + `<button type="button" class="btn sm wx-nb" data-wxnav="1" title="다음 날" aria-label="다음 날"${v>=hi?' disabled':''}>${CHEV('M9 6l6 6-6 6')}</button>`
      + (view ? `<button type="button" class="btn sm" data-wxnav="0">오늘</button>` : '') + `</span>${sum||''}</div>`;
  }
  const cur = () => view ? other[view] : data;   // 보고 있는 날의 자료
  function boxHTML(){
    const data = cur(), st = view ? (otherSt[view]||'load') : state;
    if(!data) return headHTML() + (st==='err' ? `<p class="err wx-err">${view ? '그날 날씨를 불러오지 못했습니다.' : '날씨를 불러오지 못했습니다.'}</p>` : SY.skel('list', 3, {lines:1, label:'날씨 불러오는 중'}));
    const R=data.rows, T=R.map(r=>r.t), P=Math.max(0, ...R.map(r=>r.p||0));   // P = 시간당 최대
    const now = view ? (view<todayYmd() ? 99 : -1) : +new Date(Date.now()+9*36e5).toISOString().slice(11,13);   // 지난 날 = 모두 지난 칸 · 앞날 = 표시 없음
    const cell = (r, inner, title) => `<td class="${r.h===now?'now':r.h<now?'past':''}"${title?` title="${esc(title)}"`:''}>${inner}</td>`;
    const row = (lab, f, tf) => `<tr><th scope="row">${lab}</th>${R.map(r=>cell(r, f(r), tf && tf(r))).join('')}</tr>`;
    let h=headHTML(`<span class="wx-sum">${deg(Math.min(...T))} ~ ${deg(Math.max(...T))}${P>0?` · 시간당 최대 ${hrMm(P, data.src)}`:''}</span>`)
      + warnHTML(view ? null : data.warn)
      + `<div class="wx-tw"><table class="wx-t"><thead><tr><th scope="col">시</th>${R.map(r=>`<th scope="col" class="${r.h===now?'now':r.h<now?'past':''}">${r.h}</th>`).join('')}</tr></thead><tbody>`
      + row("날씨", r=>icon(r.w), r=>`${r.h}시 ${r.n}`)
      + row('기온', r=>deg(r.t), r=>`${r.h}시 기온 ${r.t}°`)
      + row("체감", r=>r.f==null?"":deg(r.f), r=>`${r.h}시 체감 ${r.f}°`)
      + row("강수", r=>r.p>0?esc(r.pd):"·", r=>`${r.h}시 시간당 강수 ${r.p>0 ? (r.pd==="<1" ? "1mm 미만" : r.pd+"mm") : "없음"}`)
      + `</tbody></table></div>`;
    if(data.nat){ const wet=data.nat.filter(n=>lvl(n)).sort((a,b)=>b.p-a.p), nm=k=>(REG.find(r=>r[0]===k)||[])[2];
      h+=`<div class="wx-nat"><div class="wx-mapcol"><button type="button" class="wx-mapbtn" data-wxmap title="전국 지도 크게 보기" aria-label="전국 지도 크게 보기">${mapSVG(data.nat)}</button><button type="button" class="btn-sm wx-more" data-wxmap>자세히 보기</button></div>`
        + `<div class="wx-natl"><b>전국</b>${wet.length ? `<ul>${wet.map(n=>`<li><span>${esc(nm(n.k))}</span><em>${n.p>0?esc(n.pd):esc(n.n||"")}</em></li>`).join('')}</ul>` : `<p class="wx-none">비 · 눈 없음</p>`}</div></div>` + legend(true);   // 작은 지도 아래 「자세히 보기」(큰 지도 창) · 범례는 작은 지도에도 (2026-12-03 운영팀)
    }
    if(view) return h + `<div class="wx-src"><span>${data.kind==='past' ? (data.src==='kma' ? '대구 관측소 기록' : '지난 기록') : '예보'}</span> · ` + (data.src==='kma' ? `<a href="https://www.weather.go.kr/" target="_blank" rel="noopener">기상청</a>` : `<a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a>`) + `</div>`;   // 다른 날: 받아 온 시각 대신 기록 · 예보 + 출처
    const at = data.got||data.at;   // 받아 온 시각 (기상청 = 서버가 기상청에서 받은 시각 · 2026-12-05 운영팀 「가지고 온 날짜를 적었으면」)
    return h + `<div class="wx-src"${at?` title="${esc(atLabel(at))}에 받아 온 예보"`:''}>${at?`<span>${esc(atLabel(at))} 기준</span> · `:''}`
      + (data.src==="kma" ? `<a href="https://www.weather.go.kr/" target="_blank" rel="noopener">기상청</a>` : `<a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a>`) + `</div>`;
  }
  let html='';
  const paint = () => { html=boxHTML(); document.querySelectorAll('.wx-box').forEach(b=>{ b.innerHTML=html; }); };
  const mount = () => { const n=document.querySelector('#dashBody .dnotice'); if(!n || n.querySelector(':scope > .wx-box')) return;
    const b=document.createElement('section'); b.className='wx-box'; b.setAttribute("aria-label", PLACE+" 날씨"); b.innerHTML=html||(html=boxHTML()); const hd=n.querySelector(":scope > .dcol-h"); if(hd) hd.after(b); else n.prepend(b); load(); };   // 공지사항 제목 바로 아래 = 공지 목록의 맨 위 (매일의 고정 공지 · 직접 올린 공지는 그 아래)
  let busy=false;
  async function load(force){
    if(busy || (!force && data && data.day===todayYmd() && Date.now()-data.at<(data.src==="kma" ? TTL : OM_TTL))) return;   // Open-Meteo 로 받은 것은 5분만 — 기상청이 돌아오면 곧 기상청으로 (2026-12-03 서버에 열쇠를 넣은 뒤에도 30분 동안 Open-Meteo 가 보이던 일)
    busy=true;
    try{ data=await fetchAll(); state='ok'; try{ localStorage.setItem(KEY, JSON.stringify(data)); }catch(_){} }
    catch(e){ if(!data) state='err'; }
    finally{ busy=false; paint(); }
  }
  // ---- 다른 날 보기 (2026-12-16) ----
  let view=null;   // null = 오늘 · 'YYYY-MM-DD' = 보고 있는 다른 날
  const other={}, otherSt={};   // 다른 날 자료 (이 화면에서만 · 30분)
  async function loadDay(ymd){
    const c=other[ymd]; if(c && Date.now()-c.at<TTL) return;
    if(otherSt[ymd]==='busy') return; otherSt[ymd]='busy'; if(!c) paint();
    try{ other[ymd]=await fetchDay(ymd); otherSt[ymd]='ok'; }
    catch(e){ otherSt[ymd]= other[ymd] ? 'ok' : 'err'; }
    if(view===ymd) paint();
  }
  function go(n, ymd){   // n = -1 이전 날 · 1 다음 날 · 0 오늘 · ymd 를 주면 그날로 (확인용 syWx.go)
    const t=todayYmd(), v=ymd || (n===0 ? t : addDays(view||t, n));
    if(v<addDays(t, -BACK) || v>addDays(t, AHEAD)) return;
    view = v===t ? null : v; paint();
    if(view) loadDay(view); else load();
  }
  document.addEventListener('click', e=>{ const b=e.target.closest('[data-wxnav]'); if(!b || b.disabled) return; go(+b.dataset.wxnav); });
  new MutationObserver(mount).observe(document.getElementById('dashBody'), {childList:true, subtree:true});
  mount();
  setInterval(()=>{ if(document.querySelector('.wx-box')) load(); else paint(); }, 5*60*1000);   // 5분마다 확인 · 30분 지났으면 다시 받음 (지금 시각 칸도 옮김)
  document.addEventListener('visibilitychange', ()=>{ if(!document.hidden && document.querySelector('.wx-box')) load(); });

  // ---- 큰 지도 창 ----
  function openMap(){
    const data=cur(); if(!data || !data.nat) return;
    let M=document.getElementById('wxPop');
    if(!M){ M=document.createElement('div'); M.id='wxPop'; M.className='wx-pop'; document.body.appendChild(M);
      M.addEventListener('click', e=>{ if(e.target===M || e.target.closest('.win-x')) M.hidden=true; }); }
    M.innerHTML=`<div class="wx-pop-box" role="dialog" aria-modal="true" aria-label="전국 날씨" tabindex="-1"><h2>전국 날씨 · ${dayLabel(view||todayYmd())} ${H0}~${H1}시</h2>${data.got && !view?`<p class="wx-popat">${esc(atLabel(data.got))} 기준 · 시간당 최대 강수</p>`:''}<button type="button" class="win-x" title="닫기 (Esc)" aria-label="닫기">×</button>${mapSVG(data.nat, true)}${legend()}</div>`;
    M.hidden=false; M.querySelector('.wx-pop-box').focus();
  }
  document.addEventListener('click', e=>{ if(e.target.closest('[data-wxmap]')) openMap(); });
  window.addEventListener('keydown', e=>{ const M=document.getElementById('wxPop'); if(e.key==='Escape' && M && !M.hidden){ e.preventDefault(); e.stopPropagation(); M.hidden=true; } }, true);   // 다른 Esc 처리(메뉴 등)보다 먼저
  window.syWx = {paint:d=>{ data=d; state='ok'; paint(); }, get data(){ return data; }, reload:()=>load(true), go:ymd=>go(0, ymd), get view(){ return view||todayYmd(); }, range:()=>[addDays(todayYmd(), -BACK), addDays(todayYmd(), AHEAD)]};   // 확인용 (콘솔에서 비 오는 날 자료로 바꿔 그려 보기)
})();
