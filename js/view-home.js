/* =========================================================
   홈 — 포털형 대시보드
   ---------------------------------------------------------
   1단 : 슬림 웰컴 바(오늘 날짜 · 제목 · 로그인 · 요약 알약 3종, 관리자 콘솔은 우측 상단)
   2단 : 핵심 업무 2컬럼 (마감 임박 공고·자주 묻는 질문 / 오늘의 회의실·예약)
   3단 : 산단 경영·실적 하이라이트 4장
   4단 : 주요 업무 바로가기 3×2 그리드 (+ 가족회사)
   ※ 2026-12-12 공지·일정 메뉴를 숨기면서, 홈의 공지 탭은 연구과제 도우미의
     자주 묻는 질문 탭으로 바꿨습니다. 공고·FAQ 모두 연구과제 도우미 안으로 보냅니다.
   ========================================================= */
window.HubViews = window.HubViews || {};

window.HubViews.home = (function () {
  'use strict';

  var U = window.HubUI;
  var C = window.RoomsCore;
  var activeTab = 'dead';      /* dead : 마감 임박 공고 / faq : 자주 묻는 질문 */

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

  /* 자주 묻는 질문 — 연구과제 도우미의 5번째 탭으로 이동한 목록을 홈에 요약해 보여 준다 */
  function faqList() {
    return S().list('faqs').filter(function (f) { return f && f.q; });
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

  /* 요약 알약 3종 — 산단 공지 → 마감 임박 공고 → 남은 회의실 */
  function pills(s, st, deadCount, faqCount) {
    var roomsHint = st.over ? '<em>내일</em>' : '';
    var total = 0;
    for (var i = 0; i < st.sum.rooms.length; i++) total += st.sum.rooms[i].total;
    return '<div class="wbSide">' +
      '<button class="wbPill" type="button" data-go="projects">' +
        '<span class="wbPillK">🔥 마감 임박 공고</span>' +
        '<b>' + deadCount + '<i>건</i></b>' +
      '</button>' +
      '<button class="wbPill" type="button" data-ptab="faq">' +
        '<span class="wbPillK">❓ 자주 묻는 질문</span>' +
        '<b>' + faqCount + '<i>건</i></b>' +
      '</button>' +
      '<button class="wbPill" type="button" data-go="rooms">' +
        '<span class="wbPillK">🏢 남은 회의실' + roomsHint + '</span>' +
        '<b>' + st.sum.totalFree + '<i>/' + total + '칸</i></b>' +
      '</button>' +
      '</div>';
  }

  function welcome(s, st, deadCount, faqCount) {
    var sub, actions;
    if (s) {
      sub = '<b>' + U.esc(s.name) + '</b>님, 안녕하세요.';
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
      pills(s, st, deadCount, faqCount) +
      '</section>';
  }

  /* ---------------- 2단 : 마감 공고 · 자주 묻는 질문 ---------------- */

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

  function faqRow(f) {
    var inner = '<span class="evDday"><span class="tag">Q</span></span>' +
      '<span class="evMain"><b>' + U.esc(f.q) + '</b>' +
      '<i class="evMeta">' +
      (f.tag ? '<span class="tag">' + U.esc(f.tag) + '</span>' : '') +
      '</i></span>';
    return '<button class="evRow" type="button" data-ptab="faq">' + inner + '</button>';
  }

  function deadlineCard() {
    var list = upcoming();
    var rows = [];
    for (var i = 0; i < list.length && i < 4; i++) rows.push(projectRow(list[i]));
    var body = rows.length ? '<div class="evList">' + rows.join('') + '</div>'
      : '<p class="empty">30일 안에 마감하는 공고가 없습니다. 새 공고는 연구과제 도우미에서 확인하세요.</p>';
    return panel('dead', body, '<button class="btn ghost sm block" type="button" data-go="projects">전체 공고 보기 →</button>');
  }

  function faqCard() {
    var list = faqList();
    var rows = [];
    for (var i = 0; i < list.length && i < 4; i++) rows.push(faqRow(list[i]));
    var body = rows.length ? '<div class="evList">' + rows.join('') + '</div>'
      : '<p class="empty">등록된 질문이 없습니다. 연구과제 도우미에서 확인하세요.</p>';
    return panel('faq', body, '<button class="btn ghost sm block" type="button" data-ptab="faq">자주 묻는 질문 전체 보기 →</button>');
  }

  function panel(key, body, more) {
    return '<div class="dashBody' + (activeTab === key ? '' : ' hide') + '" data-home-panel="' + key + '"' + (activeTab === key ? '' : ' hidden') + '>' +
      body +
      '<div class="dashMore">' + more + '</div>' +
      '</div>';
  }

  function workCard() {
    var dead = upcoming();
    var faqs = faqList();
    return '<section class="card dashCard">' +
      '<div class="dashHead">' +
        '<div class="dashTabs" role="tablist" aria-label="홈 주요 소식">' +
          '<button class="dashTab' + (activeTab === 'dead' ? ' on' : '') + '" type="button" role="tab" data-home-tab="dead" aria-selected="' + (activeTab === 'dead') + '">🔥 마감 임박 공고<i>' + dead.length + '</i></button>' +
          '<button class="dashTab' + (activeTab === 'faq' ? ' on' : '') + '" type="button" role="tab" data-home-tab="faq" aria-selected="' + (activeTab === 'faq') + '">❓ 자주 묻는 질문<i>' + faqs.length + '</i></button>' +
        '</div>' +
      '</div>' +
      deadlineCard() + faqCard() +
      '</section>';
  }

  /* ---------------- 2단 : 오늘의 회의실 & 예약 ---------------- */

  /* 회의실 타일 — 가능한 시간을 칸으로 나눠 예약·불가를 한눈에 보여 준다 */
  var SLOT_LABEL = {
    free: '예약 가능',
    booked: '예약됨',
    pending: '승인 대기',
    blocked: '사용 불가',
    past: '지난 시간'
  };

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  /* 30분 1칸 = 0.5시간 — 1칸이면 0.5시간, 2칸이면 1시간, 꼬리 .0 은 붙이지 않는다 */
  function slotHours(n, stepMin) {
    var step = stepMin >= 15 ? stepMin : 30;
    return (Math.round(n * step / 60 * 10) / 10) + '시간';
  }

  /* 운영 시간 눈금 — 시작 · 3시간 간격 · 종료 (09 / 12 / 15 / 18). 칸과 같은 열에 맞춘다 */
  function tickLabels(conf, slotCount) {
    var open = conf ? C.timeToMin(conf.open) : null;
    var close = conf ? C.timeToMin(conf.close) : null;
    if (open == null) open = 9 * 60;
    if (close == null || close <= open) close = 18 * 60;
    var step = conf && conf.slotMin >= 15 ? conf.slotMin : 30;
    var n = slotCount || Math.max(1, Math.round((close - open) / step));
    var marks = [open];
    for (var t = open + 3 * 60; t < close; t += 3 * 60) marks.push(t);
    marks.push(close);
    var out = [];
    for (var i = 0; i < marks.length; i++) {
      var col = Math.round((marks[i] - open) / step) + 1;
      var last = marks[i] === close;
      if (col > n) col = n;
      out.push('<i style="grid-column:' + col + ';justify-self:' + (last ? 'end' : 'start') + '">' +
        pad2(Math.floor(marks[i] / 60)) + '</i>');
    }
    return '<span class="rtTicks" style="grid-template-columns:repeat(' + n + ',minmax(0,1fr))" aria-hidden="true">' +
      out.join('') + '</span>';
  }

  /* 칸 하나하나 — 상태별 색과 시간 툴팁 */
  function slotCells(conf, st, bookings) {
    var step = conf && conf.slotMin ? conf.slotMin : 30;
    var slots = conf ? C.buildSlots(conf, st.date, bookings) : [];
    var free = 0, booked = 0, blocked = 0, past = 0;
    var cells = [];
    for (var i = 0; i < slots.length; i++) {
      var s = slots[i];
      if (s.state === 'free') free++;
      else if (s.state === 'blocked') blocked++;
      else if (s.state === 'booked' || s.state === 'pending') booked++;
      else if (s.state === 'past') past++;
      var tip = s.start + '~' + s.end + ' ' + (SLOT_LABEL[s.state] || '');
      if (s.entry) {
        var who = String(C.isBlock(s.entry) ? (s.entry.purpose || '') : (s.entry.name || '')).trim();
        if (who) tip += ' · ' + who;
      }
      cells.push('<span class="rtCell ' + s.state + '" title="' + U.esc(tip) + '"></span>');
    }
    return { cells: cells, free: free, booked: booked, blocked: blocked, past: past, step: step };
  }

  function legend(hasPast) {
    var out = ['<span><i class="rtDot free"></i>가능</span>',
      '<span><i class="rtDot booked"></i>예약</span>',
      '<span><i class="rtDot blocked"></i>불가</span>'];
    if (hasPast) out.push('<span><i class="rtDot past"></i>지난 시간</span>');
    return '<p class="rtLegend">' + out.join('') + '</p>';
  }

  function roomTiles(st) {
    var bookings = C.listBookings();
    var when = st.over ? '내일' : '오늘';
    var out = [], hasPast = false;
    for (var i = 0; i < st.sum.rooms.length; i++) {
      var r = st.sum.rooms[i];
      var conf = C.roomById(r.id);
      var info = slotCells(conf, st, bookings);
      if (info.past) hasPast = true;
      var aria = r.floor + ' ' + r.name + ' · ' + when + ' 예약 ' + slotHours(info.booked, info.step) +
        ', 사용 불가 ' + slotHours(info.blocked, info.step) + ', 남은 ' + r.free + '칸';
      out.push(
        '<button class="roomTile" type="button" data-go="rooms" aria-label="' + U.esc(aria) + '">' +
        '<span class="rtTop"><b>' + U.esc(r.floor) + '</b><span>' + U.esc(r.name) + '</span></span>' +
        '<span class="rtNum">' + r.free + '<i>/' + r.total + '칸</i></span>' +
        '<span class="rtCells" style="grid-template-columns:repeat(' + (info.cells.length || 1) + ',minmax(0,1fr))">' + info.cells.join('') + '</span>' +
        tickLabels(conf, info.cells.length) +
        '<span class="rtFoot"><b>예약 ' + slotHours(info.booked, info.step) + '</b> · 불가 ' + slotHours(info.blocked, info.step) + '</span>' +
        '</button>'
      );
    }
    return { html: out.join(''), hasPast: hasPast };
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
      : '<p class="empty">' + when + ' 신청된 예약이 없습니다.</p>';
    var tiles = roomTiles(st);
    return '<section class="card dashCard">' +
      '<div class="dashHead">' +
        '<h2>🏢 오늘의 회의실</h2>' +
        '<span class="dashDateChip">' + U.esc(C.dateLabel(st.date, true)) + (st.over ? ' · 내일' : '') + '</span>' +
      '</div>' +
      '<div class="roomTiles">' + tiles.html + '</div>' +
      legend(tiles.hasPast) +
      '<div class="todayWrap">' +
        '<p class="todayCap"><span>예약 일정</span><span>' + list.length + '건</span></p>' +
        body +
      '</div>' +
      '<div class="dashFoot"><button class="btn primary sm block" type="button" data-go="rooms">예약 신청, 확인하기 →</button></div>' +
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
    return '<button class="scTile' + (m.admin ? ' admin' : '') + '" type="button" ' +
      (m.ptab ? 'data-ptab="' + U.esc(m.ptab) + '"' : 'data-go="' + U.esc(m.go) + '"') + '>' +
      '<span class="scIcon" aria-hidden="true">' + m.icon + '</span>' +
      '<span class="scTxt"><b>' + U.esc(m.name) + '</b><i>' + U.esc(m.sub) + '</i></span>' +
      '</button>';
  }

  function shortcuts(s) {
    var menus = [
      { go: 'projects', icon: '🧾', name: '연구과제 도우미', sub: '공모 · 정산 기준 · 계산기' },
      { ptab: 'faq', icon: '❓', name: '자주 묻는 질문', sub: '회의실 · 로그인 · 서식 안내' },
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
    if (tab !== 'dead' && tab !== 'faq') tab = 'dead';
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
    var faqs = faqList();

    root.innerHTML = [
      '<div class="homePortal">',
      welcome(s, st, dead.length, faqs.length),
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
