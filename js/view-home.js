/* =========================================================
   홈 — 포털형 대시보드
   ---------------------------------------------------------
   1단 : 슬림 웰컴 바(오늘 날짜 · 제목 · 로그인 · 요약 알약 3종, 관리자 콘솔은 우측 상단)
   2단 : 핵심 업무 2컬럼 (산단 공지·마감 임박 공고 / 오늘의 회의실·예약)
   3단 : 산단 경영·실적 하이라이트 4장
   4단 : 주요 업무 바로가기 3×2 그리드 (+ 가족회사)
   ========================================================= */
window.HubViews = window.HubViews || {};

window.HubViews.home = (function () {
  'use strict';

  var U = window.HubUI;
  var C = window.RoomsCore;
  var activeTab = 'notice';    /* notice : 산단 공지 / dead : 마감 임박 공고 */

  var WD = ['일', '월', '화', '수', '목', '금', '토'];

  function cfg() { return window.WEB_HUB_CONFIG || {}; }
  function S() { return window.HubStore; }
  function isNum(v) { return typeof v === 'number' && isFinite(v); }

  /* 실태조사·재무회계·발전지표는 화면에서 고친 값(HubDocs)을 먼저 읽는다 */
  function doc(key) {
    try {
      if (window.HubDocs && typeof window.HubDocs.open === 'function') {
        var d = window.HubDocs.open(key);
        if (d && typeof d === 'object') return d;
      }
    } catch (e) {}
    return (cfg().DOCS || {})[key] || {};
  }

  function todayLabel() {
    var d = new Date();
    return d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + WD[d.getDay()] + ')';
  }

  function roomName(id) {
    var rooms = C.rooms();
    for (var i = 0; i < rooms.length; i++) if (rooms[i].id === id) return rooms[i].name;
    return id;
  }

  /* ---------------- 자료 모으기 ---------------- */

  /* 운영 시간이 끝났으면 내일 기준으로 보여 준다 */
  function roomState() {
    var rooms = C.rooms();
    var closeMin = 0;
    for (var i = 0; i < rooms.length; i++) {
      var m = C.timeToMin(rooms[i].close);
      if (m != null && m > closeMin) closeMin = m;
    }
    var over = C.nowMin() >= (closeMin || 18 * 60);
    var today = C.todayStr();
    var date = over ? C.addDays(today, 1) : today;
    return {
      date: date,
      over: over,
      rooms: rooms,
      sum: C.summarize(date, rooms, C.listBookings())
    };
  }

  function dayBookings(st) {
    var list = C.listBookings().filter(function (b) {
      return b && b.date === st.date && !C.isBlock(b) && (b.status === 'approved' || b.status === 'pending');
    });
    list.sort(function (a, b) { return (C.timeToMin(a.start) || 0) - (C.timeToMin(b.start) || 0); });
    return list;
  }

  /* 30일 안에 마감하는 공고 — 마감이 가까운 순 */
  function upcoming() {
    var list = S().list('projects').filter(function (p) {
      var n = S().dday(p.deadline);
      return n != null && n >= 0 && n <= 30;
    });
    list.sort(function (a, b) { return S().dday(a.deadline) - S().dday(b.deadline); });
    return list;
  }

  /* 주요 공지 — 고정(pinned) 먼저, 일정은 마감이 가까운 순, 공지는 최근 순 */
  function noticeList() {
    var list = S().list('notices').filter(function (n) { return n && n.title; });
    list.sort(function (a, b) {
      var pa = a.pinned ? 0 : 1, pb = b.pinned ? 0 : 1;
      if (pa !== pb) return pa - pb;
      var sa = a.kind === '일정', sb = b.kind === '일정';
      if (sa !== sb) return sa ? -1 : 1;
      if (sa && sb) {
        var da = S().dday(a.date), db = S().dday(b.date);
        if (da != null && db != null && da !== db) return da - db;
      }
      return String(b.date || '') > String(a.date || '') ? 1 : (String(b.date || '') < String(a.date || '') ? -1 : 0);
    });
    return list;
  }

  function surveyValue(d, id) {
    var items = (d && d.items) || [];
    var years = d.years || [];
    for (var i = 0; i < items.length; i++) {
      if (items[i].id !== id) continue;
      var vals = items[i].values || [];
      var idx = years.indexOf(2025);
      if (idx < 0) idx = vals.length - 2;
      return vals[idx];
    }
    return null;
  }

  function kpiStats(d) {
    var items = (d && d.items) || [];
    var total = 0, hit = 0, sum = 0;
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      total++;
      if (!isNum(it.target) || it.target <= 0 || !isNum(it.current)) continue;
      sum += Math.min(it.current / it.target, 1) * 100;
      hit++;
    }
    return { count: total, avg: hit ? Math.round(sum / hit) : null };
  }

  /* ---------------- 1단 : 슬림 웰컴 바 ---------------- */

  /* 관리자 콘솔 — 웰컴 바 우측 상단(요약 알약 바로 위) 오른쪽 정렬 */
  function adminConsoleBtn(s) {
    if (!s || s.role !== 'admin') return '';
    return '<div class="wbSideTop">' +
      '<button class="wbAdminBtn" type="button" data-go="admin" aria-label="관리자 콘솔">' +
        '<span aria-hidden="true">👑</span> 관리자 콘솔</button>' +
      '</div>';
  }

  /* 요약 알약 3종 — 산단 공지 → 마감 임박 공고 → 남은 회의실 */
  function pills(s, st, deadCount, noticeCount) {
    var roomsHint = st.over ? '<em>내일</em>' : '';
    var total = 0;
    for (var i = 0; i < st.sum.rooms.length; i++) total += st.sum.rooms[i].total;
    return '<div class="wbSide">' +
      adminConsoleBtn(s) +
      '<button class="wbPill" type="button" data-go="notices">' +
        '<span class="wbPillK">📢 산단 공지</span>' +
        '<b>' + noticeCount + '<i>건</i></b>' +
      '</button>' +
      '<button class="wbPill" type="button" data-go="projects">' +
        '<span class="wbPillK">🔥 마감 임박 공고</span>' +
        '<b>' + deadCount + '<i>건</i></b>' +
      '</button>' +
      '<button class="wbPill" type="button" data-go="rooms">' +
        '<span class="wbPillK">🏢 남은 회의실' + roomsHint + '</span>' +
        '<b>' + st.sum.totalFree + '<i>/' + total + '칸</i></b>' +
      '</button>' +
      '</div>';
  }

  function welcome(s, st, deadCount, noticeCount) {
    var sub, actions;
    if (s) {
      sub = '<b>' + U.esc(s.name) + '</b>님, 안녕하세요. ' + (st.over ? '내일' : '오늘') +
        ' 남은 회의실 <b>' + st.sum.totalFree + '칸</b> · 마감 임박 공고 <b>' + deadCount + '건</b>입니다.';
      actions = '';
    } else {
      sub = '동의대학교 <b>@g.deu.ac.kr</b> 계정으로 로그인하면 연구과제 공모·회의실 예약·서식·규정까지 모두 이용할 수 있습니다.';
      actions = '<button class="btn primary sm" type="button" data-act="login">@g.deu.ac.kr 로그인</button>' +
        '<button class="miniDemo" type="button" data-act="demo-admin">👑 관리자로 보기</button>' +
        '<button class="miniDemo" type="button" data-act="demo-user">👤 교직원으로 보기</button>';
    }
    return '<section class="wb">' +
      '<div class="wbMain">' +
        '<p class="wbDate">' + U.esc(todayLabel()) + ' · ' + U.esc(cfg().org || '동의대학교 산학협력단') + '</p>' +
        '<h1 class="wbTitle">산학협력단 <span>WORKSPACE</span></h1>' +
        '<p class="wbSub">' + sub + '</p>' +
        (actions ? '<div class="wbActions">' + actions + '</div>' : '') +
      '</div>' +
      pills(s, st, deadCount, noticeCount) +
      '</section>';
  }

  /* ---------------- 2단 : 마감 공고 · 주요 공지 ---------------- */

  function projectRow(p) {
    var inner = '<span class="evDday">' + U.ddayChip(p.deadline) + '</span>' +
      '<span class="evMain"><b>' + U.esc(p.title) + '</b>' +
      '<i class="evMeta">' +
      (p.cat ? '<span class="tag c-' + U.esc(p.cat) + '">' + U.esc(p.cat) + '</span>' : '') +
      (p.type ? '<span class="tag t-' + U.esc(p.type) + '">' + U.esc(p.type) + '</span>' : '') +
      '<span class="evWhere">' + U.esc(p.agency || '') + ' · ' + U.esc(S().dateLabel(p.deadline)) + '</span></i></span>';
    if (p.link) {
      return '<a class="evRow" href="' + U.esc(p.link) + '" target="_blank" rel="noopener">' + inner + '</a>';
    }
    return '<button class="evRow" type="button" data-go="projects">' + inner + '</button>';
  }

  function noticeRow(n) {
    var inner = '<span class="evDday">' +
      (n.kind === '일정' && n.date ? U.ddayChip(n.date) : '<span class="tag c-' + U.esc(n.cat || '공지') + '">' + U.esc(n.kind || '공지') + '</span>') +
      '</span>' +
      '<span class="evMain"><b>' + (n.pinned ? '<span class="pinMark" aria-label="고정">📌 </span>' : '') + U.esc(n.title) + '</b>' +
      '<i class="evMeta">' +
      (n.team ? '<span class="tag">' + U.esc(n.team) + '</span>' : '') +
      '<span class="evWhere">' + U.esc(n.date ? S().dateLabel(n.date) : '') + (n.time ? ' ' + U.esc(n.time) : '') + '</span></i></span>';
    if (n.link) {
      return '<a class="evRow" href="' + U.esc(n.link) + '" target="_blank" rel="noopener">' + inner + '</a>';
    }
    return '<button class="evRow" type="button" data-go="notices">' + inner + '</button>';
  }

  function deadlineCard() {
    var list = upcoming();
    var rows = [];
    for (var i = 0; i < list.length && i < 4; i++) rows.push(projectRow(list[i]));
    var body = rows.length ? '<div class="evList">' + rows.join('') + '</div>'
      : '<p class="empty">30일 안에 마감하는 공고가 없습니다. 새 공고는 연구과제 도우미에서 확인하세요.</p>';
    return panel('dead', body, 'projects', '전체 공고 보기');
  }

  function noticeCard() {
    var list = noticeList();
    var rows = [];
    for (var i = 0; i < list.length && i < 4; i++) rows.push(noticeRow(list[i]));
    var body = rows.length ? '<div class="evList">' + rows.join('') + '</div>'
      : '<p class="empty">등록된 공지가 없습니다.</p>';
    return panel('notice', body, 'notices', '공지·일정 전체 보기');
  }

  function panel(key, body, go, label) {
    return '<div class="dashBody' + (activeTab === key ? '' : ' hide') + '" data-home-panel="' + key + '"' + (activeTab === key ? '' : ' hidden') + '>' +
      body +
      '<div class="dashMore"><button class="btn ghost sm block" type="button" data-go="' + go + '">' + label + ' →</button></div>' +
      '</div>';
  }

  function workCard() {
    var dead = upcoming();
    var notices = noticeList();
    return '<section class="card dashCard">' +
      '<div class="dashHead">' +
        '<div class="dashTabs" role="tablist" aria-label="홈 주요 소식">' +
          '<button class="dashTab' + (activeTab === 'notice' ? ' on' : '') + '" type="button" role="tab" data-home-tab="notice" aria-selected="' + (activeTab === 'notice') + '">📢 산단 공지<i>' + notices.length + '</i></button>' +
          '<button class="dashTab' + (activeTab === 'dead' ? ' on' : '') + '" type="button" role="tab" data-home-tab="dead" aria-selected="' + (activeTab === 'dead') + '">🔥 마감 임박 공고<i>' + dead.length + '</i></button>' +
        '</div>' +
      '</div>' +
      noticeCard() + deadlineCard() +
      '</section>';
  }

  /* ---------------- 2단 : 오늘의 회의실 & 예약 ---------------- */

  function roomTiles(st) {
    var out = [];
    for (var i = 0; i < st.sum.rooms.length; i++) {
      var r = st.sum.rooms[i];
      var conf = C.roomById(r.id);
      var cap = conf && conf.capacity ? conf.capacity + '명' : '';
      var used = r.booked + r.pending + r.blocked;
      var pct = Math.round(used / (r.total || 1) * 100);
      out.push(
        '<button class="roomTile" type="button" data-go="rooms">' +
        '<span class="rtTop"><b>' + U.esc(r.floor) + '</b><span>' + U.esc(r.name) + '</span>' +
        (cap ? '<i>' + U.esc(cap) + '</i>' : '') + '</span>' +
        '<span class="rtNum">' + r.free + '<i>/' + r.total + '칸</i></span>' +
        '<span class="rtBar"><i style="width:' + pct + '%"></i></span>' +
        '<span class="rtFoot">예약 ' + (r.booked + r.pending) + ' · 사용 불가 ' + r.blocked + '</span>' +
        '</button>'
      );
    }
    return out.join('');
  }

  function roomCard(st) {
    var list = dayBookings(st);
    var rows = [];
    for (var i = 0; i < list.length && i < 3; i++) {
      var x = list[i];
      rows.push('<div class="upRow">' +
        '<span class="upTime">' + U.esc(x.start) + '</span>' +
        '<span class="upMain"><b>' + U.esc(roomName(x.roomId)) + '</b><i>' + U.esc(x.purpose) + ' · ' + U.esc(x.name) + '</i></span>' +
        '<span class="chip ' + U.esc(x.status) + '">' + U.esc(C.statusLabel(x.status)) + '</span>' +
        '</div>');
    }
    var when = st.over ? '내일' : '오늘';
    var body = rows.length
      ? '<div class="upList">' + rows.join('') + '</div>'
      : '<p class="empty">' + when + ' 남은 예약이 없습니다.</p>';
    return '<section class="card dashCard">' +
      '<div class="dashHead">' +
        '<h2>🏢 오늘의 회의실</h2>' +
        '<span class="dashDateChip">' + U.esc(C.dateLabel(st.date, true)) + (st.over ? ' · 내일' : '') + '</span>' +
      '</div>' +
      (st.over ? '<p class="dashNote">오늘 운영(09:00~18:00)이 끝나 내일 일정으로 보여 드립니다.</p>' : '') +
      '<div class="roomTiles">' + roomTiles(st) + '</div>' +
      '<div class="todayWrap">' +
        '<p class="todayCap"><span>예약 일정</span><span>' + list.length + '건</span></p>' +
        body +
      '</div>' +
      '<div class="dashFoot"><button class="btn primary sm block" type="button" data-go="rooms">예약 신청하기 →</button></div>' +
      '</section>';
  }

  /* ---------------- 3단 : 경영·실적 하이라이트 ---------------- */

  function highlightCards() {
    var fin = doc('finance');
    var sv = doc('survey');
    var kp = doc('kpi');
    var t = (fin && fin.totals) || {};

    var rev = isNum(t.revenue) ? (t.revenue / 100).toFixed(1) : '—';
    var op = isNum(t.operating) ? (t.operating / 100).toFixed(1) : null;
    var techCount = surveyValue(sv, 'techCount');
    var techFee = surveyValue(sv, 'techFee');
    var patent = surveyValue(sv, 'patent');
    var ks = kpiStats(kp);
    /* 오늘의 식사 — 맛집 수·기록 수 (DOCS.mealsPlaces / mealsLogs) */
    var mealPlaces = [];
    var mealLogs = [];
    try { mealPlaces = (doc('mealsPlaces').places || []); } catch (e) { mealPlaces = []; }
    try { mealLogs = (doc('mealsLogs').logs || []); } catch (e) { mealLogs = []; }
    var lunchCount = mealPlaces.length;
    var deliveryCount = mealPlaces.filter(function (p) { return p && p.delivery === '가능'; }).length;

    var cards = [
      {
        go: 'finance', cls: 'fin',
        label: '2025 결산 운영수익',
        value: rev + '<i>억</i>',
        meta: op != null ? '당기운영차익 <b>+' + op + '억</b>' : '산학협력단 결산공고 기준',
        foot: '재무회계 →'
      },
      {
        go: 'survey', cls: 'tech',
        label: '기술이전 · 특허 (2025 공시)',
        value: (isNum(techCount) ? techCount : '—') + '<i>건</i>' +
          (isNum(techFee) ? ' · ' + (techFee / 100).toFixed(2) + '<i>억</i>' : ''),
        meta: isNum(patent) ? '특허 출원 <b>' + patent + '건</b>' : '대학알리미 공시 기준',
        foot: '실태조사 →'
      },
      {
        go: 'kpi', cls: 'kpi',
        label: '중장기 발전지표',
        value: ks.count + '<i>개</i>',
        meta: '핵심 지표 관리' + (ks.avg != null ? ' · 평균 달성 <b>' + ks.avg + '%</b>' : ''),
        foot: '발전지표 →'
      },
      {
        go: 'meals', cls: 'meals',
        label: '오늘의 식사 · 식사 기록',
        value: (lunchCount || '—') + '<i>곳</i>',
        meta: '배달 <b>' + deliveryCount + '곳</b> · 기록 <b>' + mealLogs.length + '건</b>',
        foot: '식사 앱 →'
      }
    ];

    var out = [];
    for (var i = 0; i < cards.length; i++) {
      var c = cards[i];
      out.push('<button class="hlCard ' + c.cls + '" type="button" data-go="' + c.go + '">' +
        '<span class="hlLabel">' + c.label + '</span>' +
        '<span class="hlValue">' + c.value + '</span>' +
        '<span class="hlMeta">' + c.meta + '</span>' +
        '<span class="hlGo">' + c.foot + '</span>' +
        '</button>');
    }
    return '<section class="dashSection">' +
      '<div class="secHead2"><h2>📊 산단 경영 · 실적 하이라이트</h2><p>카드를 누르면 해당 탭이 열립니다.</p></div>' +
      '<div class="hlGrid">' + out.join('') + '</div>' +
      '</section>';
  }

  /* ---------------- 4단 : 주요 업무 바로가기 ---------------- */

  function shortcutTile(m) {
    return '<button class="scTile' + (m.admin ? ' admin' : '') + '" type="button" data-go="' + m.go + '">' +
      '<span class="scIcon" aria-hidden="true">' + m.icon + '</span>' +
      '<span class="scTxt"><b>' + U.esc(m.name) + '</b><i>' + U.esc(m.sub) + '</i></span>' +
      '</button>';
  }

  function shortcuts(s) {
    var menus = [
      { go: 'notices', icon: '📢', name: '공지·일정', sub: 'D-Day 일정 · FAQ' },
      { go: 'projects', icon: '🧾', name: '연구과제 도우미', sub: '공모 · 계산기 · 체크리스트' },
      { go: 'planning', icon: '📈', name: '기획·성과', sub: '실태조사 · 재무 · 발전지표' },
      { go: 'forms', icon: '📁', name: '서식·규정', sub: '연구비 · 정산 · 입찰' },
      { go: 'rooms', icon: '🏢', name: '회의실 예약', sub: '8층 · 7층 빈 시간' },
      { go: 'apps', icon: '🧩', name: '앱스', sub: '오늘의 식사 · 경품 룰렛' }
    ];
    var out = [];
    for (var i = 0; i < menus.length; i++) out.push(shortcutTile(menus[i]));

    var extra = '<button class="scTile" type="button" data-go="family">' +
      '<span class="scIcon" aria-hidden="true">🤝</span>' +
      '<span class="scTxt"><b>가족회사</b><i>가입 안내 · 협약 기업</i></span></button>';
    if (s && s.role === 'admin') {
      extra += '<button class="scTile admin" type="button" data-go="admin">' +
        '<span class="scIcon" aria-hidden="true">⚙️</span>' +
        '<span class="scTxt"><b>관리자 콘솔</b><i>예약 승인 · 호실 · 자료 관리</i></span></button>';
    }
    return '<section class="dashSection">' +
      '<div class="secHead2"><h2>⚡ 주요 업무 바로가기</h2><p>위쪽 가로 메뉴에서도 열 수 있습니다.</p></div>' +
      '<div class="scGrid">' + out.join('') + '</div>' +
      '<div class="scSubRow">' + extra + '</div>' +
      '</section>';
  }

  /* ---------------- 그리기 ---------------- */

  function bindTabs(root) {
    if (root.getAttribute('data-home-tabs') === '1') return;
    root.setAttribute('data-home-tabs', '1');
    root.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-home-tab]') : null;
      if (!b) return;
      setTab(root, b.getAttribute('data-home-tab'));
    });
  }

  function setTab(root, tab) {
    if (tab !== 'dead' && tab !== 'notice') tab = 'notice';
    activeTab = tab;
    var tabs = root.querySelectorAll('[data-home-tab]');
    for (var i = 0; i < tabs.length; i++) {
      var on = tabs[i].getAttribute('data-home-tab') === tab;
      tabs[i].classList.toggle('on', on);
      tabs[i].setAttribute('aria-selected', String(on));
    }
    var panels = root.querySelectorAll('[data-home-panel]');
    for (var j = 0; j < panels.length; j++) {
      var show = panels[j].getAttribute('data-home-panel') === tab;
      panels[j].classList.toggle('hide', !show);
      if (show) panels[j].removeAttribute('hidden');
      else panels[j].setAttribute('hidden', 'hidden');
    }
  }

  function render(root) {
    if (!root) return;
    var s = window.HubAuth.current();
    var st = roomState();
    var dead = upcoming();
    var notices = noticeList();

    root.innerHTML = [
      '<div class="homePortal">',
      welcome(s, st, dead.length, notices.length),
      '<div class="dash2">' + workCard() + roomCard(st) + '</div>',
      highlightCards(),
      shortcuts(s),
      '</div>'
    ].join('\n');

    bindTabs(root);
    setTab(root, activeTab);
  }

  return { render: render };
})();
