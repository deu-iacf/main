/* =========================================================
   🍽️ 오늘의 식사 — 동의대 주변 맛집 · 배달/예약/룸 · 식사 기록
   ---------------------------------------------------------
   · 탭 1  맛집 리스트 & 오늘의 메뉴 룰렛
     - 분류(한식/중식/일식/양식/분식/기타) + 조건(배달·예약·룸) + 검색
     - 카드에서 바로 '오늘 먹은 음식으로 기록'
   · 탭 2  맛집 추가·관리 (추가/수정/삭제/기본 목록으로 되돌리기)
   · 탭 3  식사·주문 기록 (날짜별 리스트업 · 월/구분 필터 · 요약 · CSV)
   · 저장 : HubDocs → 브라우저(localStorage) + 구글 시트 '앱_설정'
           meals_places_v1 / meals_logs_v1  (Code.gs 재배포 불필요)
   ========================================================= */
window.HubViews = window.HubViews || {};

window.HubViews.meals = (function () {
  'use strict';

  var U = window.HubUI;
  var D = window.HubDocs;

  var CATS = ['한식', '중식', '일식', '양식', '분식', '기타'];
  var KINDS = ['점심', '저녁', '회식·간식'];
  var WAYS = ['방문', '배달', '예약'];
  var UNKNOWN = '미확인';
  var REQS = [
    { key: 'delivery', label: '🛵 배달 가능' },
    { key: 'reservation', label: '📅 예약 가능' },
    { key: 'room', label: '🚪 룸 있음' }
  ];
  var COLORS = ['#1f5fd0', '#2a7fbf', '#0f7a4d', '#a9822c', '#b3261e', '#6a4fa3', '#0d6e7a', '#8a5a2b'];

  var state = { tab: 'places', cat: 'all', req: {}, q: '', month: 'all', kind: 'all', picked: '' };
  var rotation = 0, spinning = false, pulled = false, rootEl = null;

  /* ---------------- 작은 도우미 ---------------- */
  function canEdit() { return !!(window.HubAuth && window.HubAuth.current()); }
  function askLogin() {
    if (window.HubNav && window.HubNav.openLogin) window.HubNav.openLogin('로그인하면 맛집과 식사 기록을 저장할 수 있습니다.');
    else U.toast('로그인 후 이용할 수 있습니다.');
  }
  function newId(prefix) { return prefix + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36); }
  function todayStr() { return window.HubStore.todayStr(); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function nowHM() { var d = new Date(); return pad2(d.getHours()) + ':' + pad2(d.getMinutes()); }
  function won(n) {
    var v = Number(n);
    if (!isFinite(v) || !v) return '0원';
    return v.toLocaleString('ko-KR') + '원';
  }
  function num(v) { var n = Number(String(v == null ? '' : v).replace(/[^0-9.-]/g, '')); return isFinite(n) ? n : 0; }

  /* ---------------- 자료 ---------------- */
  function placesDoc() {
    var d = D.open('mealsPlaces');
    if (!d || typeof d !== 'object' || !Array.isArray(d.places)) d = { schema: 1, places: [] };
    return d;
  }
  function allPlaces() { return placesDoc().places.filter(function (p) { return p && p.name; }); }
  function savePlaces(doc) { doc.schema = 1; D.save('mealsPlaces', doc); }

  function logsDoc() {
    var d = D.open('mealsLogs');
    if (!d || typeof d !== 'object' || !Array.isArray(d.logs)) d = { schema: 1, logs: [] };
    return d;
  }
  function allLogs() { return logsDoc().logs.filter(function (l) { return l && l.date; }); }
  function saveLogs(doc) { doc.schema = 1; D.save('mealsLogs', doc); }

  function hasRoom(p) { return /단체석|있음/.test(String(p && p.room || '')); }
  function ok(v) { return String(v) === '가능'; }

  function filtered() {
    var q = state.q.trim().toLowerCase();
    return allPlaces().filter(function (p) {
      if (state.cat !== 'all' && p.category !== state.cat) return false;
      if (state.req.delivery && !ok(p.delivery)) return false;
      if (state.req.reservation && !ok(p.reservation)) return false;
      if (state.req.room && !hasRoom(p)) return false;
      if (q) {
        var hay = [p.name, p.category, p.menu, p.area, p.address, p.memo, p.phone].join(' ').toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });
  }

  /* ---------------- 배지 ---------------- */
  function bBadge(label, value) {
    var cls = value === '가능' ? 'ok' : (value === '불가' || value === '없음' ? 'no' : 'q');
    var mark = value === '가능' ? '' : (value === '불가' || value === '없음' ? ' ✕' : ' ?');
    return '<span class="mBadge ' + cls + '">' + U.esc(label) + mark + '</span>';
  }
  function roomBadge(room) {
    if (hasRoom({ room: room })) return '<span class="mBadge ok">🚪 ' + U.esc(room || '단체석') + '</span>';
    if (String(room) === '없음') return '<span class="mBadge no">🚪 룸 없음</span>';
    return '<span class="mBadge q">🚪 룸 ?</span>';
  }
  function badgesHtml(p) {
    return '<div class="mealBadges">' +
      bBadge('🛵 배달', p.delivery) +
      bBadge('📅 예약', p.reservation) +
      roomBadge(p.room) +
      (p.sponsor ? '<span class="sponsorTag">후원의 집</span>' : '') +
      '</div>';
  }

  /* ---------------- 룰렛 ---------------- */
  function wheelHtml(list) {
    var n = list.length;
    if (!n) return '<p class="empty">룰렛에 올릴 맛집이 없습니다. 필터를 풀어 보세요.</p>';
    var seg = 360 / n;
    var stops = [], labels = [];
    var showLabels = n <= 8;
    for (var i = 0; i < n; i++) {
      stops.push(COLORS[i % COLORS.length] + ' ' + (i * seg) + 'deg ' + ((i + 1) * seg) + 'deg');
      if (showLabels) {
        var mid = i * seg + seg / 2;
        labels.push('<span class="wheelLabel" style="transform:rotate(' + mid + 'deg)"><i>' + U.esc(String(list[i].name).slice(0, 10)) + '</i></span>');
      }
    }
    return '<div class="wheelWrap">' +
      '<div class="wheelPin" aria-hidden="true"></div>' +
      '<div class="wheel" id="mealWheel" style="background:conic-gradient(' + stops.join(',') + ')">' +
      labels.join('') +
      '<span class="wheelHub" aria-hidden="true">🍽️</span>' +
      '</div></div>';
  }

  function pickedCard(name) {
    if (!name) return '<p class="empty">룰렛을 돌리면 오늘의 한 곳을 골라 드립니다.</p>';
    var p = null;
    allPlaces().forEach(function (x) { if (x.name === name) p = x; });
    if (!p) return '';
    return '<div class="pickedCard">' +
      '<p class="pickedLabel">오늘의 식사</p>' +
      '<h2>' + U.esc(p.name) + '</h2>' +
      '<p class="pickedMeta"><span class="foodCat c-' + U.esc(p.category) + '">' + U.esc(p.category) + '</span> ' +
      U.esc(p.menu || '') + ' · ' + U.esc(p.price || '') + '</p>' +
      '<p class="pickedAddr">' + U.esc([p.area, p.walk, p.address].filter(Boolean).join(' · ')) +
      (p.phone ? ' · <a href="tel:' + U.esc(p.phone) + '">' + U.esc(p.phone) + '</a>' : '') + '</p>' +
      badgesHtml(p) +
      '<div class="mealActs"><button class="btn sm primary" type="button" data-eat="' + U.esc(p.id) + '">✅ 오늘 먹은 음식으로 기록</button></div>' +
      '</div>';
  }

  function spin() {
    if (spinning) return;
    var list = filtered();
    if (list.length < 2) { U.toast('룰렛을 돌리려면 후보가 2곳 이상 필요합니다.'); return; }
    var wheel = document.getElementById('mealWheel');
    if (!wheel) return;
    spinning = true;
    var idx = Math.floor(Math.random() * list.length);
    var seg = 360 / list.length;
    var mid = idx * seg + seg / 2;
    rotation += 360 * 5 + (360 - mid);
    wheel.style.transition = 'transform 3.4s cubic-bezier(.17,.67,.16,1)';
    wheel.style.transform = 'rotate(' + rotation + 'deg)';
    var done = false;
    function finish() {
      if (done) return;
      done = true;
      spinning = false;
      state.picked = list[idx].name;
      var box = document.getElementById('mealResult');
      if (box) box.innerHTML = pickedCard(state.picked);
      U.toast('오늘의 식사: ' + list[idx].name);
    }
    wheel.addEventListener('transitionend', finish, { once: true });
    setTimeout(finish, 3800);
  }

  /* ---------------- 맛집 카드 ---------------- */
  function placeCard(p) {
    var acts = '<div class="mealActs">' +
      '<button class="btn sm primary" type="button" data-eat="' + U.esc(p.id) + '">✅ 오늘 먹은 음식으로 기록</button>' +
      (p.phone ? '<a class="btn sm ghost" href="tel:' + U.esc(p.phone) + '">📞 전화</a>' : '') +
      (canEdit() ? '<button class="miniBtn" type="button" data-edit-place="' + U.esc(p.id) + '">✏️ 수정</button>' +
        '<button class="miniBtn danger" type="button" data-del-place="' + U.esc(p.id) + '">🗑️ 삭제</button>' : '') +
      '</div>';
    return '<article class="mealCard">' +
      '<div class="mealHead">' +
      '<span class="foodCat c-' + U.esc(p.category) + '">' + U.esc(p.category) + '</span>' +
      '<h3>' + U.esc(p.name) + '</h3>' +
      '</div>' +
      '<p class="mealMenu"><b>' + U.esc(p.menu || '대표 메뉴 미확인') + '</b>' + (p.price ? ' · ' + U.esc(p.price) : '') + '</p>' +
      '<p class="mealMeta">' + U.esc([p.area, p.walk, p.address].filter(Boolean).join(' · ')) + '</p>' +
      (p.hours ? '<p class="mealMeta">🕒 ' + U.esc(p.hours) + '</p>' : '') +
      badgesHtml(p) +
      (p.memo ? '<p class="mealMemo">' + U.esc(p.memo) + '</p>' : '') +
      acts +
      '</article>';
  }

  /* ---------------- 탭 1 : 맛집 리스트 ---------------- */
  function tabPlaces() {
    var list = filtered();
    var all = allPlaces();
    var chips = [{ key: 'all', label: '전체', count: all.length }];
    CATS.forEach(function (c) {
      chips.push({ key: c, label: c, count: all.filter(function (p) { return p.category === c; }).length });
    });
    var reqChips = REQS.map(function (r) {
      var n = all.filter(function (p) {
        if (r.key === 'room') return hasRoom(p);
        return ok(p[r.key]);
      }).length;
      return '<button class="reqChip' + (state.req[r.key] ? ' on' : '') + '" type="button" data-req="' + r.key + '" aria-pressed="' + (!!state.req[r.key]) + '">' +
        r.label + '<i>' + n + '</i></button>';
    }).join('');

    var delivery = all.filter(function (p) { return ok(p.delivery); }).length;
    var reserve = all.filter(function (p) { return ok(p.reservation); }).length;
    var rooms = all.filter(hasRoom).length;

    return '<section class="mealTop">' +
      '<div class="card rouletteCard">' +
      '<div class="rouletteHead"><h2>🎲 오늘 뭐 먹지?</h2><span class="count" id="mealPool">후보 ' + list.length + '곳</span></div>' +
      wheelHtml(list) +
      '<button class="btn primary block" type="button" data-spin="1">🎲 룰렛 돌리기</button>' +
      '<div id="mealResult" class="lunchResult">' + pickedCard(state.picked) + '</div>' +
      '</div>' +
      '<div class="card lunchSide">' +
      '<h2>오늘의 식사 고르는 법</h2>' +
      '<ul class="mealTips">' +
      '<li><b>바쁜 점심</b><span>동의대역·정문 쪽 국밥·분식 (도보 5분)</span></li>' +
      '<li><b>손님·회식</b><span>룸·단체석 ' + rooms + '곳 · 예약 가능 ' + reserve + '곳</span></li>' +
      '<li><b>배달</b><span>' + delivery + '곳 (중식·치킨·쌀국수)</span></li>' +
      '<li><b>가볍게</b><span>밀면·쌀국수·돈까스·카페</span></li>' +
      '</ul>' +
      '<p class="fine">배달·예약·룸 표시와 영업시간은 2026-12-07 조사 시점의 지도·업체 표시입니다. 방문 전에 가게에 확인해 주세요. 확인하지 못한 항목은 ‘미확인’으로 두었습니다.</p>' +
      '</div></section>' +

      '<section class="homeSection"><div class="secHead"><h2>🍽️ 맛집 목록</h2><p>' + list.length + '곳</p>' +
      '<span class="spacer"></span>' +
      '<button class="btn sm ghost" type="button" data-mtab="manage">＋ 맛집 추가</button></div>' +
      '<div class="filterBar" role="group" aria-label="분류 필터">' +
      chips.map(function (c) {
        return '<button type="button" class="fChip' + (c.key === state.cat ? ' on' : '') + '" data-mcat="' + U.esc(c.key) + '">' +
          U.esc(c.label) + '<i>' + c.count + '</i></button>';
      }).join('') +
      '<span class="spacer"></span>' +
      '<label class="searchBox"><span aria-hidden="true">🔎</span>' +
      '<input type="search" data-msearch="1" value="' + U.esc(state.q) + '" placeholder="가게·메뉴 검색" aria-label="맛집 검색"></label>' +
      '</div>' +
      '<div class="reqRow" role="group" aria-label="조건 필터">' + reqChips +
      ((state.req.delivery || state.req.reservation || state.req.room) ? '<button class="reqChip clear" type="button" data-req-clear="1">조건 해제 ✕</button>' : '') +
      '</div>' +
      '<div class="mealList">' + (list.length ? list.map(placeCard).join('') : U.empty('🍽️', '조건에 맞는 맛집이 없습니다', '분류·조건 필터를 풀거나 [＋ 맛집 추가]로 등록해 보세요.')) + '</div>' +
      '</section>' +
      (canEdit() ? '' : U.loginAsk());
  }

  /* ---------------- 입력 필드 ---------------- */
  function placeFields(v) {
    v = v || {};
    return [
      { key: 'name', label: '상호', required: true, placeholder: '예: 가야포차선지국밥' },
      { key: 'category', label: '분류', type: 'select', options: CATS, required: true },
      { key: 'area', label: '위치 (동네·건물)', placeholder: '예: 가야동·동의대 정문' },
      { key: 'walk', label: '거리', placeholder: '예: 도보 5분' },
      { key: 'menu', label: '대표 메뉴', placeholder: '예: 선지국밥 8,000원' },
      { key: 'price', label: '가격대', placeholder: '예: 9,000~12,000원' },
      { key: 'delivery', label: '배달', type: 'select', options: ['가능', '불가', '미확인'] },
      { key: 'reservation', label: '예약', type: 'select', options: ['가능', '불가', '미확인'] },
      { key: 'room', label: '룸·단체석', placeholder: '예: 단체석 8~16인 / 없음 / 미확인' },
      { key: 'phone', label: '전화번호', placeholder: '예: 051-894-6921' },
      { key: 'address', label: '주소' },
      { key: 'hours', label: '영업시간', placeholder: '예: 11:00~21:00 (월 휴무)' },
      { key: 'memo', label: '메모', type: 'textarea', rows: 2, placeholder: '후원의 집, 주차, 웨이팅 등' }
    ];
  }

  /* ---------------- 탭 2 : 추가·관리 ---------------- */
  function fieldControl(f, v) {
    var id = 'mp_' + f.key;
    var val = v[f.key] == null ? '' : String(v[f.key]);
    if (f.type === 'select') {
      var opts = ['<option value="">선택</option>'].map(function (x) { return x; });
      (f.options || []).forEach(function (o) {
        opts.push('<option value="' + U.esc(o) + '"' + (val === o ? ' selected' : '') + '>' + U.esc(o) + '</option>');
      });
      return '<select id="' + id + '" name="' + f.key + '"' + (f.required ? ' required' : '') + '>' + opts.join('') + '</select>';
    }
    if (f.type === 'textarea') {
      return '<textarea id="' + id + '" name="' + f.key + '" rows="' + (f.rows || 2) + '" placeholder="' + U.esc(f.placeholder || '') + '">' + U.esc(val) + '</textarea>';
    }
    if (f.type === 'number') {
      return '<input id="' + id + '" name="' + f.key + '" type="number" inputmode="numeric" value="' + U.esc(val) + '" placeholder="' + U.esc(f.placeholder || '') + '">';
    }
    return '<input id="' + id + '" name="' + f.key + '" type="' + (f.type || 'text') + '" value="' + U.esc(val) + '" placeholder="' + U.esc(f.placeholder || '') + '"' + (f.required ? ' required' : '') + '>';
  }

  function formGrid(fields, values) {
    return '<div class="mealFormGrid">' + fields.map(function (f) {
      return '<div class="fld' + (f.type === 'textarea' ? ' wide' : '') + '">' +
        '<label for="mp_' + f.key + '">' + U.esc(f.label) + (f.required ? ' <span class="req">*</span>' : '') + '</label>' +
        fieldControl(f, values || {}) + '</div>';
    }).join('') + '</div>';
  }

  function tabManage() {
    var list = allPlaces();
    var rows = list.map(function (p) {
      return '<div class="manageRow">' +
        '<div class="manageMain">' +
        '<b>' + U.esc(p.name) + '</b>' +
        '<span class="manageMeta">' + U.esc(p.category) + ' · ' + U.esc(p.menu || '메뉴 미확인') + (p.price ? ' · ' + U.esc(p.price) : '') + '</span>' +
        '<span class="manageMeta2">' + U.esc([p.area, p.walk, p.address].filter(Boolean).join(' · ')) +
        (p.phone ? ' · ' + U.esc(p.phone) : '') + (p.hours ? ' · ' + U.esc(p.hours) : '') + '</span>' +
        '<div class="mealBadges small">' + bBadge('🛵 배달', p.delivery) + bBadge('📅 예약', p.reservation) + roomBadge(p.room) + '</div>' +
        '</div>' +
        '<div class="manageActs">' +
        '<button class="miniBtn" type="button" data-edit-place="' + U.esc(p.id) + '">✏️ 수정</button>' +
        '<button class="miniBtn danger" type="button" data-del-place="' + U.esc(p.id) + '">🗑️ 삭제</button>' +
        '</div></div>';
    }).join('');

    return '<section class="homeSection"><div class="secHead"><h2>➕ 맛집 추가</h2><p>확인된 값만 적고, 모르는 항목은 ‘미확인’으로 두세요.</p></div>' +
      '<form class="mealForm card" data-form="place" novalidate>' +
      formGrid(placeFields(), { category: '한식', delivery: UNKNOWN, reservation: UNKNOWN, room: UNKNOWN }) +
      '<div class="mealFormFoot">' +
      '<button class="btn primary" type="submit">맛집 저장</button>' +
      '<span class="fine">저장하면 이 브라우저와 구글 시트(로그인 시)에 함께 기록됩니다.</span>' +
      '</div></form></section>' +

      '<section class="homeSection"><div class="secHead"><h2>🗂️ 등록된 맛집 관리</h2><p>' + list.length + '곳</p>' +
      '<span class="spacer"></span>' +
      '<button class="btn sm ghost" type="button" data-reset-places="1">↺ 기본 리스트로 되돌리기</button></div>' +
      '<div class="manageList">' + (rows || U.empty('🍽️', '등록된 맛집이 없습니다', '위 입력창에서 첫 맛집을 추가해 보세요.')) + '</div>' +
      '<p class="fine">‘기본 리스트로 되돌리기’는 이 브라우저에서 고친 목록을 지우고 기본 34곳으로 되돌립니다. 되돌린 뒤 한 번 저장하면 구글 시트도 같은 내용으로 맞춰집니다.</p>' +
      '</section>';
  }

  /* ---------------- 탭 3 : 식사 기록 ---------------- */
  function logFields(v) {
    v = v || {};
    var opts = ['<option value="">식당 선택 (아래 직접 입력 가능)</option>'];
    allPlaces().slice().sort(function (a, b) { return String(a.name).localeCompare(String(b.name), 'ko'); }).forEach(function (p) {
      opts.push('<option value="' + U.esc(p.name) + '"' + (v.placeName === p.name ? ' selected' : '') + '>' + U.esc(p.name) + '</option>');
    });
    return '<div class="mealFormGrid">' +
      '<div class="fld"><label for="ml_date">날짜 <span class="req">*</span></label><input id="ml_date" name="date" type="date" value="' + U.esc(v.date || todayStr()) + '" required></div>' +
      '<div class="fld"><label for="ml_kind">구분</label><select id="ml_kind" name="kind">' +
      KINDS.map(function (k) { return '<option value="' + U.esc(k) + '"' + ((v.kind || '점심') === k ? ' selected' : '') + '>' + U.esc(k) + '</option>'; }).join('') + '</select></div>' +
      '<div class="fld"><label for="ml_place">식당</label><select id="ml_place" name="placeName">' + opts.join('') + '</select></div>' +
      '<div class="fld"><label for="ml_place2">식당 직접 입력</label><input id="ml_place2" name="placeName2" value="" placeholder="목록에 없으면 여기에"></div>' +
      '<div class="fld wide"><label for="ml_menu">먹은·주문한 메뉴</label><input id="ml_menu" name="menu" value="' + U.esc(v.menu || '') + '" placeholder="예: 선지국밥 2그릇"></div>' +
      '<div class="fld"><label for="ml_way">방식</label><select id="ml_way" name="way">' +
      WAYS.map(function (w) { return '<option value="' + U.esc(w) + '"' + ((v.way || '방문') === w ? ' selected' : '') + '>' + U.esc(w) + '</option>'; }).join('') + '</select></div>' +
      '<div class="fld"><label for="ml_people">인원</label><input id="ml_people" name="people" type="number" inputmode="numeric" min="1" value="' + U.esc(v.people || 1) + '"></div>' +
      '<div class="fld"><label for="ml_amount">금액(원)</label><input id="ml_amount" name="amount" type="number" inputmode="numeric" min="0" step="100" value="' + U.esc(v.amount || '') + '" placeholder="예: 24000"></div>' +
      '<div class="fld wide"><label for="ml_memo">메모</label><input id="ml_memo" name="memo" value="' + U.esc(v.memo || '') + '" placeholder="예: 팀 회식, 손님 접대"></div>' +
      '</div>';
  }

  function monthOptions() {
    var set = {};
    allLogs().forEach(function (l) { set[String(l.date).slice(0, 7)] = true; });
    var months = Object.keys(set).sort().reverse();
    return months;
  }

  function logFiltered() {
    return allLogs().filter(function (l) {
      if (state.month !== 'all' && String(l.date).slice(0, 7) !== state.month) return false;
      if (state.kind !== 'all' && l.kind !== state.kind) return false;
      return true;
    }).sort(function (a, b) {
      if (a.date !== b.date) return String(b.date) > String(a.date) ? 1 : -1;
      return String(b.createdAt || '') > String(a.createdAt || '') ? 1 : -1;
    });
  }

  function logSummary(list) {
    var sum = 0, top = {};
    list.forEach(function (l) {
      sum += num(l.amount);
      var k = String(l.placeName || '미입력').trim() || '미입력';
      top[k] = (top[k] || 0) + 1;
    });
    var ranked = Object.keys(top).sort(function (a, b) { return top[b] - top[a]; }).slice(0, 3);
    return '<div class="mealSummary">' +
      '<div class="sumCard"><span>총 식비</span><b>' + won(sum) + '</b><i>' + list.length + '건</i></div>' +
      '<div class="sumCard"><span>1건 평균</span><b>' + won(list.length ? Math.round(sum / list.length) : 0) + '</b><i>건당</i></div>' +
      '<div class="sumCard wide"><span>자주 간 곳</span><b>' + (ranked.length ? ranked.map(function (n) { return U.esc(n) + ' <i>' + top[n] + '회</i>'; }).join(' · ') : '기록 없음') + '</b></div>' +
      '</div>';
  }

  function logRow(l) {
    var kindCls = l.kind === '점심' ? 'lunch' : (l.kind === '저녁' ? 'dinner' : 'etc');
    return '<div class="logRow">' +
      '<div class="logKind ' + kindCls + '">' + U.esc(l.kind || '식사') + '</div>' +
      '<div class="logMain">' +
      '<b>' + U.esc(l.placeName || '식당 미입력') + (l.menu ? ' — ' + U.esc(l.menu) : '') + '</b>' +
      '<span class="logMeta">' +
      '<span class="mBadge way">' + U.esc(l.way || '방문') + '</span>' +
      (l.people ? '<span class="mBadge">' + U.esc(l.people) + '명</span>' : '') +
      (l.amount ? '<span class="mBadge amt">' + won(l.amount) + '</span>' : '') +
      '</span>' +
      (l.memo ? '<span class="logMemo">' + U.esc(l.memo) + '</span>' : '') +
      '</div>' +
      '<div class="logActs">' +
      '<button class="miniBtn" type="button" data-edit-log="' + U.esc(l.id) + '">✏️</button>' +
      '<button class="miniBtn danger" type="button" data-del-log="' + U.esc(l.id) + '">🗑️</button>' +
      '</div></div>';
  }

  function tabLogs() {
    var list = logFiltered();
    var months = monthOptions();
    var groups = {};
    var order = [];
    list.forEach(function (l) {
      if (!groups[l.date]) { groups[l.date] = []; order.push(l.date); }
      groups[l.date].push(l);
    });
    var body = order.map(function (d) {
      return '<div class="logDay"><p class="logDate">' + U.esc(window.HubStore.dateLabel(d)) +
        '<span>' + U.esc(String(d).slice(0, 4)) + '</span></p>' +
        groups[d].map(logRow).join('') + '</div>';
    }).join('');

    return '<section class="homeSection"><div class="secHead"><h2>📝 오늘 먹은 음식 · 주문 내역 기록</h2><p>식당을 고르거나 직접 입력하세요.</p></div>' +
      '<form class="mealForm card" data-form="log" novalidate>' +
      logFields() +
      '<div class="mealFormFoot"><button class="btn primary" type="submit">기록 저장</button>' +
      '<span class="fine">구분은 점심·저녁·회식·간식, 방식은 방문·배달·예약입니다.</span></div>' +
      '</form></section>' +

      '<section class="homeSection"><div class="secHead"><h2>📋 식사·주문 기록</h2><p>' + list.length + '건</p>' +
      '<span class="spacer"></span>' +
      '<button class="btn sm ghost" type="button" data-csv="1">⬇️ CSV 내보내기</button></div>' +
      '<div class="filterBar" role="group" aria-label="기록 필터">' +
      '<label class="selWrap">월 <select data-month="1"><option value="all">전체</option>' +
      months.map(function (m) { return '<option value="' + U.esc(m) + '"' + (state.month === m ? ' selected' : '') + '>' + U.esc(m.replace('-', '년 ') + '월') + '</option>'; }).join('') +
      '</select></label>' +
      '<label class="selWrap">구분 <select data-kind="1"><option value="all">전체</option>' +
      KINDS.map(function (k) { return '<option value="' + U.esc(k) + '"' + (state.kind === k ? ' selected' : '') + '>' + U.esc(k) + '</option>'; }).join('') +
      '</select></label>' +
      '<span class="spacer"></span><span class="fine">' + D.badge('mealsLogs') + '</span>' +
      '</div>' +
      logSummary(list) +
      (order.length ? '<div class="logList">' + body + '</div>' : U.empty('📋', '기록이 없습니다', '위 입력창에서 오늘 먹은 음식이나 주문 내역을 기록해 보세요.')) +
      '</section>';
  }

  /* ---------------- 그리기 ---------------- */
  function headerHtml() {
    var tabs = [
      { id: 'places', label: '🍽️ 맛집·추천' },
      { id: 'manage', label: '➕ 추가·관리' },
      { id: 'logs', label: '📋 식사 기록' }
    ];
    return '<div class="paneMeta"><p class="paneNote">오늘의 식사 · 동의대 주변 <b>' + allPlaces().length + '곳</b>의 맛집을 분류·배달·예약·룸으로 골라 보고, 오늘 먹은 음식과 주문 내역을 날짜별로 기록합니다.</p>' +
      '<span class="paneMetaTools mealSync">' + D.badge('mealsPlaces') + '</span></div>' +
      '<div class="segTabs2 mealTabs" role="tablist" aria-label="오늘의 식사 탭">' +
      tabs.map(function (t) {
        return '<button class="seg' + (state.tab === t.id ? ' on' : '') + '" type="button" role="tab" aria-selected="' + (state.tab === t.id) + '" data-mtab="' + t.id + '">' + t.label + '</button>';
      }).join('') + '</div>';
  }

  function paneHtml() {
    if (state.tab === 'manage') return tabManage();
    if (state.tab === 'logs') return tabLogs();
    return tabPlaces();
  }

  function render(root) {
    if (!root) return;
    rootEl = root;
    root.innerHTML = '<div class="mealsApp">' + headerHtml() + '<div class="mealPane" id="mealPane">' + paneHtml() + '</div></div>';
    if (!pulled) {
      pulled = true;
      if (D.cloudOn()) {
        D.pull('mealsPlaces').then(function (r) { if (r && r.adopted) rerender(); });
        D.pull('mealsLogs').then(function (r) { if (r && r.adopted) rerender(); });
      }
    }
  }

  function rerender() { if (rootEl) render(rootEl); }

  /* ---------------- 저장 동작 ---------------- */
  function savePlaceFromForm(form) {
    if (!canEdit()) { askLogin(); return; }
    var v = {};
    placeFields().forEach(function (f) {
      var el = form.querySelector('[name="' + f.key + '"]');
      v[f.key] = el ? String(el.value || '').trim() : '';
    });
    if (!v.name) { U.toast('상호를 입력해 주세요.'); return; }
    if (!v.category) { U.toast('분류를 골라 주세요.'); return; }
    if (!v.delivery) v.delivery = UNKNOWN;
    if (!v.reservation) v.reservation = UNKNOWN;
    if (!v.room) v.room = UNKNOWN;
    v.id = newId('mp');
    var doc = placesDoc();
    doc.places.unshift(v);
    savePlaces(doc);
    U.toast('‘' + v.name + '’을(를) 맛집 목록에 추가했습니다.');
    state.tab = 'manage';
    rerender();
  }

  function editPlace(id) {
    if (!canEdit()) { askLogin(); return; }
    var doc = placesDoc();
    var cur = null;
    doc.places.forEach(function (p) { if (p.id === id) cur = p; });
    if (!cur) return;
    U.form('맛집 수정', cur.name, placeFields(), cur, '저장').then(function (v) {
      if (!v) return;
      for (var k in v) if (Object.prototype.hasOwnProperty.call(v, k)) cur[k] = v[k];
      cur.delivery = v.delivery || UNKNOWN;
      cur.reservation = v.reservation || UNKNOWN;
      cur.room = v.room || UNKNOWN;
      savePlaces(doc);
      U.toast('수정했습니다.');
      rerender();
    });
  }

  function delPlace(id) {
    if (!canEdit()) { askLogin(); return; }
    var doc = placesDoc();
    var cur = null;
    doc.places.forEach(function (p) { if (p.id === id) cur = p; });
    if (!cur) return;
    U.confirm('맛집 삭제', '“' + cur.name + '”을(를) 목록에서 지웁니다. 식사 기록은 그대로 남습니다.', '삭제').then(function (yes) {
      if (!yes) return;
      var keep = doc.places.filter(function (p) { return p.id !== id; });
      doc.places = keep;
      savePlaces(doc);
      U.toast('삭제했습니다.');
      rerender();
    });
  }

  function resetPlaces() {
    if (!canEdit()) { askLogin(); return; }
    U.confirm('기본 리스트로 되돌리기', '이 브라우저에서 추가·수정한 맛집을 지우고 기본 34곳으로 되돌립니다. 계속할까요?', '되돌리기').then(function (yes) {
      if (!yes) return;
      D.reset('mealsPlaces');
      U.toast('기본 맛집 목록으로 되돌렸습니다.');
      rerender();
    });
  }

  function quickLog(placeId) {
    if (!canEdit()) { askLogin(); return; }
    var p = null;
    allPlaces().forEach(function (x) { if (x.id === placeId) p = x; });
    if (!p) return;
    var hour = new Date().getHours();
    U.form('오늘 먹은 음식으로 기록', p.name, [
      { key: 'date', label: '날짜', type: 'date', required: true },
      { key: 'kind', label: '구분', type: 'select', options: KINDS, required: true },
      { key: 'menu', label: '먹은 메뉴', placeholder: p.menu || '' },
      { key: 'way', label: '방식', type: 'select', options: WAYS, required: true },
      { key: 'people', label: '인원', type: 'number' },
      { key: 'amount', label: '금액(원)', type: 'number' },
      { key: 'memo', label: '메모', type: 'textarea', rows: 2 }
    ], {
      date: todayStr(),
      kind: hour < 15 ? '점심' : (hour < 21 ? '저녁' : '회식·간식'),
      menu: p.menu || '',
      way: '방문',
      people: 1
    }, '기록').then(function (v) {
      if (!v) return;
      addLog({
        date: v.date || todayStr(), kind: v.kind || '점심', placeName: p.name,
        menu: v.menu || '', way: v.way || '방문', people: num(v.people) || 1,
        amount: num(v.amount), memo: v.memo || ''
      });
      U.toast('오늘의 식사로 기록했습니다.');
    });
  }

  function addLog(rec) {
    var doc = logsDoc();
    rec.id = newId('ml');
    rec.createdAt = new Date().toISOString();
    rec.at = nowHM();
    doc.logs.unshift(rec);
    saveLogs(doc);
  }

  function saveLogFromForm(form) {
    if (!canEdit()) { askLogin(); return; }
    function val(k) { var el = form.querySelector('[name="' + k + '"]'); return el ? String(el.value || '').trim() : ''; }
    var date = val('date') || todayStr();
    var pick = val('placeName');
    var typed = val('placeName2');
    var placeName = typed || pick;
    if (!placeName) { U.toast('식당을 고르거나 직접 입력해 주세요.'); return; }
    addLog({
      date: date, kind: val('kind') || '점심', placeName: placeName,
      menu: val('menu'), way: val('way') || '방문',
      people: num(val('people')) || 1, amount: num(val('amount')), memo: val('memo')
    });
    U.toast('식사 기록을 저장했습니다.');
    state.tab = 'logs';
    state.month = 'all';
    rerender();
  }

  function editLog(id) {
    if (!canEdit()) { askLogin(); return; }
    var doc = logsDoc();
    var cur = null;
    doc.logs.forEach(function (l) { if (l.id === id) cur = l; });
    if (!cur) return;
    U.form('기록 수정', cur.date + ' · ' + (cur.placeName || ''), [
      { key: 'date', label: '날짜', type: 'date', required: true },
      { key: 'kind', label: '구분', type: 'select', options: KINDS, required: true },
      { key: 'placeName', label: '식당', required: true },
      { key: 'menu', label: '메뉴' },
      { key: 'way', label: '방식', type: 'select', options: WAYS, required: true },
      { key: 'people', label: '인원', type: 'number' },
      { key: 'amount', label: '금액(원)', type: 'number' },
      { key: 'memo', label: '메모', type: 'textarea', rows: 2 }
    ], cur, '저장').then(function (v) {
      if (!v) return;
      cur.date = v.date || cur.date;
      cur.kind = v.kind || cur.kind;
      cur.placeName = v.placeName || cur.placeName;
      cur.menu = v.menu;
      cur.way = v.way || cur.way;
      cur.people = num(v.people) || 1;
      cur.amount = num(v.amount);
      cur.memo = v.memo;
      cur.updatedAt = new Date().toISOString();
      saveLogs(doc);
      U.toast('기록을 수정했습니다.');
      rerender();
    });
  }

  function delLog(id) {
    if (!canEdit()) { askLogin(); return; }
    var doc = logsDoc();
    var cur = null;
    doc.logs.forEach(function (l) { if (l.id === id) cur = l; });
    if (!cur) return;
    U.confirm('기록 삭제', cur.date + ' ' + (cur.placeName || '') + ' 기록을 지웁니다.', '삭제').then(function (yes) {
      if (!yes) return;
      doc.logs = doc.logs.filter(function (l) { return l.id !== id; });
      saveLogs(doc);
      U.toast('기록을 삭제했습니다.');
      rerender();
    });
  }

  function csvCell(v) {
    var s = String(v == null ? '' : v).replace(/"/g, '""');
    return '"' + s + '"';
  }
  function exportCsv() {
    var list = logFiltered();
    if (!list.length) { U.toast('내보낼 기록이 없습니다.'); return; }
    var rows = [['날짜', '구분', '식당', '메뉴', '방식', '인원', '금액(원)', '메모']];
    list.forEach(function (l) {
      rows.push([l.date, l.kind, l.placeName, l.menu, l.way, l.people, num(l.amount), l.memo]);
    });
    var csv = '\ufeff' + rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n');
    var blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = '오늘의식사_기록_' + todayStr() + '.csv';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 500);
    U.toast(list.length + '건을 CSV로 내보냈습니다.');
  }

  /* ---------------- 이벤트 ---------------- */
  function bind(root) {
    if (!root || root.getAttribute('data-meals-bound') === '1') return;
    root.setAttribute('data-meals-bound', '1');

    root.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;

      var tab = t.closest('[data-mtab]');
      if (tab) { state.tab = tab.getAttribute('data-mtab'); rerender(); return; }

      var cat = t.closest('[data-mcat]');
      if (cat) { state.cat = cat.getAttribute('data-mcat'); rerender(); return; }

      var req = t.closest('[data-req]');
      if (req) {
        var k = req.getAttribute('data-req');
        state.req[k] = !state.req[k];
        rerender();
        return;
      }
      if (t.closest('[data-req-clear]')) { state.req = {}; rerender(); return; }

      if (t.closest('[data-spin]')) { spin(); return; }

      var eat = t.closest('[data-eat]');
      if (eat) { quickLog(eat.getAttribute('data-eat')); return; }

      var ep = t.closest('[data-edit-place]');
      if (ep) { editPlace(ep.getAttribute('data-edit-place')); return; }

      var dp = t.closest('[data-del-place]');
      if (dp) { delPlace(dp.getAttribute('data-del-place')); return; }

      if (t.closest('[data-reset-places]')) { resetPlaces(); return; }

      var el = t.closest('[data-edit-log]');
      if (el) { editLog(el.getAttribute('data-edit-log')); return; }

      var dl = t.closest('[data-del-log]');
      if (dl) { delLog(dl.getAttribute('data-del-log')); return; }

      if (t.closest('[data-csv]')) { exportCsv(); return; }
    });

    root.addEventListener('submit', function (e) {
      var form = e.target;
      if (!form || !form.getAttribute) return;
      var kind = form.getAttribute('data-form');
      if (!kind) return;
      e.preventDefault();
      if (kind === 'place') savePlaceFromForm(form);
      else if (kind === 'log') saveLogFromForm(form);
    });

    root.addEventListener('change', function (e) {
      var t = e.target;
      if (!t || !t.getAttribute) return;
      if (t.getAttribute('data-month') === '1') { state.month = t.value || 'all'; rerender(); return; }
      if (t.getAttribute('data-kind') === '1') { state.kind = t.value || 'all'; rerender(); return; }
      if (t.getAttribute('name') === 'placeName') {
        var form = t.closest('form');
        var box = form ? form.querySelector('[name="placeName2"]') : null;
        var p = null;
        allPlaces().forEach(function (x) { if (x.name === t.value) p = x; });
        if (box && t.value) box.value = '';
        var menu = form ? form.querySelector('[name="menu"]') : null;
        if (menu && p && !menu.value) menu.value = p.menu || '';
      }
    });

    root.addEventListener('input', function (e) {
      var el = e.target;
      if (el && el.getAttribute && el.getAttribute('data-msearch') === '1') {
        state.q = el.value;
        var pos = el.selectionStart;
        rerender();
        var again = rootEl ? rootEl.querySelector('[data-msearch="1"]') : null;
        if (again) { again.focus(); try { again.setSelectionRange(pos, pos); } catch (err) {} }
      }
    });
  }

  /* 통합 검색에서 고른 말로 맛집 목록을 바로 거르기 */
  function setQuery(q) {
    state.tab = 'places'; state.cat = 'all'; state.req = {};
    state.q = String(q == null ? '' : q);
    if (rootEl) render(rootEl);
  }

  return { render: render, bind: bind, setQuery: setQuery };
})();
