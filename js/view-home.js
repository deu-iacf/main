/* =========================================================
   홈 — 포털형 대시보드
   ---------------------------------------------------------
   1단 : 슬림 웰컴 바(오늘 날짜 · 제목 · 로그인 · 요약 알약 2종)
   1-2단 : 역할별 빠른 동선 — 교원(연구자)용 / 직원용 탭 전환
   2단 : 핵심 업무 2컬럼 (마감 임박 공고·자주 묻는 질문 / 오늘의 회의실·예약)
   3단 : 산학협력단 성과관리 4장 — PERF_YEARS 목록(2025년 기준 / 2026년 현황) 전환
   4단 : 주요 업무 바로가기 3×2 그리드 (+ 오늘의 식사·식사 기록, 가족회사, 관리자)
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

  /* 실태조사 값 — 연도를 지정해 읽습니다(값이 없으면 null). 2025 확정 공시 / 2026 입력값 구분에 씁니다. */
  function surveyAt(d, id, year) {
    var items = (d && d.items) || [];
    var years = (d && d.years) || [];
    var idx = years.indexOf(year);
    for (var i = 0; i < items.length; i++) {
      if (items[i].id !== id) continue;
      var vals = items[i].values || [];
      if (idx < 0) idx = vals.length - 1;
      var v = vals[idx];
      return (v == null || v === '') ? null : v;
    }
    return null;
  }

  /* 그 해 열이 채워진 실태조사 항목 수 — '입력 대기' 안내에 씁니다 (열이 없으면 마지막 열) */
  function surveyYear(d, year) {
    var items = (d && d.items) || [];
    var years = (d && d.years) || [];
    var idx = years.indexOf(Number(year));
    if (idx < 0) idx = items.length ? Math.max(0, ((items[0].values || []).length) - 1) : 0;
    var filled = 0;
    for (var i = 0; i < items.length; i++) {
      var v = (items[i].values || [])[idx];
      if (v != null && v !== '') filled++;
    }
    return { filled: filled, total: items.length };
  }

  /* 화면에 저장된 입력일 — 구글 시트·브라우저에 저장한 시각(YYYY-MM-DD) */
  function stampOf(key) {
    var at = '';
    try {
      if (window.HubDocs && typeof window.HubDocs.updatedAt === 'function') at = window.HubDocs.updatedAt(key);
    } catch (e) { at = ''; }
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(at || ''));
    return m ? m[1] + '-' + m[2] + '-' + m[3] : '';
  }

  /* 오늘의 식사 타일 — 맛집·배달·기록 수 */
  function mealStats() {
    var places = [];
    var logs = [];
    try { places = (doc('mealsPlaces').places || []); } catch (e) { places = []; }
    try { logs = (doc('mealsLogs').logs || []); } catch (e) { logs = []; }
    return {
      places: places.length,
      delivery: places.filter(function (p) { return p && p.delivery === '가능'; }).length,
      logs: logs.length
    };
  }

  /* 발전지표 — 지표 수·평균 달성률·상태별 개수 */
  function kpiInfo(d) {
    var items = (d && d.items) || [];
    var count = items.length, hit = 0, sum = 0, done = 0, ok = 0, warn = 0, none = 0;
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (!isNum(it.target) || it.target <= 0 || !isNum(it.current)) { none++; continue; }
      var r = Math.min(it.current / it.target, 1) * 100;
      sum += r;
      hit++;
      if (it.current >= it.target) done++;
      else if (r >= 85) ok++;
      else warn++;
    }
    return { count: count, avg: hit ? Math.round(sum / hit) : null, done: done, ok: ok, warn: warn, none: none };
  }

  /* ---------------- 1단 : 슬림 웰컴 바 ---------------- */

  /* 요약 알약 2종 — 마감 임박 공고 → 남은 회의실 */
  function pills(s, st, deadCount) {
    var roomsHint = st.over ? '<em>내일</em>' : '';
    var total = 0;
    for (var i = 0; i < st.sum.rooms.length; i++) total += st.sum.rooms[i].total;
    return '<div class="wbSide">' +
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

  function welcome(s, st, deadCount) {
    var sub, actions;
    if (s) {
      sub = '<b>' + U.esc(s.name) + '</b>님, 안녕하세요.';
      actions = '';
    } else {
      sub = '동의대학교 <b>@g.deu.ac.kr</b> 계정으로 로그인하면 회의실 예약·서식·규정까지 모두 이용할 수 있습니다.';
      actions = '<button class="btn primary sm wbLogin" type="button" data-act="login">@g.deu.ac.kr 로그인</button>';
    }
    return '<section class="wb">' +
      '<div class="wbMain">' +
        '<p class="wbDate">' + U.esc(todayLabel()) + ' · ' + U.esc(cfg().org || '동의대학교 산학협력단') + '</p>' +
        '<div class="wbTitleRow">' +
          '<h1 class="wbTitle">산학협력단 <span>WORKSPACE</span></h1>' +
          actions +
        '</div>' +
        '<p class="wbSub">' + sub + '</p>' +
      '</div>' +
      pills(s, st, deadCount) +
      '</section>';
  }

  /* ---------------- 1-2단 : 역할별 빠른 동선 ---------------- */
  /* 웰컴 바 아래의 전환형 바로가기 — 교원(연구자)용 / 직원용 두 벌을 탭으로 바꿔 보여 줍니다.
     각 버튼은 실제 해시 라우트(data-go)나 연구과제 도우미 서브탭(data-ptab)으로 이동합니다. */
  var ROLE_LINKS = {
    faculty: [
      { icon: '🧾', label: '공모 목록', ptab: 'list' },
      { icon: '📊', label: '수주 현황', ptab: 'awards' },   /* 2026-12-27: '집행·정산 기준' 탭 숨김에 따라 수주 현황으로 교체 */
      { icon: '🧮', label: '간이 계산기', ptab: 'calc' },
      { icon: '📁', label: '서식·규정', go: 'forms' }
    ],
    staff: [
      { icon: '🏢', label: '회의실 예약', go: 'rooms' },
      { icon: '📈', label: '성과관리', go: 'planning' },
      { icon: '❓', label: '자주 묻는 질문', ptab: 'faq' },
      { icon: '🧩', label: '앱스', go: 'apps' }
    ]
  };
  var ROLE_TABS = [
    { id: 'faculty', label: '🎓 교원(연구자)용' },
    { id: 'staff', label: '🧑‍💼 직원용' }
  ];
  var roleMode = '';    /* '' : 아직 고르지 않음 → 로그인 여부로 정함(로그인 = 직원용, 비로그인 = 교원용) */
  var rolePicked = false;   /* 탭을 직접 눌러 고른 뒤에는 로그인 상태가 바뀌어도 그 선택을 유지한다 */

  function roleLinksHtml(role) {
    var list = ROLE_LINKS[role] || [];
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var m = list[i];
      out.push('<button class="roleLink" type="button" ' +
        (m.ptab ? 'data-ptab="' + U.esc(m.ptab) + '"' : 'data-go="' + U.esc(m.go) + '"') + '>' +
        '<span class="roleIco" aria-hidden="true">' + m.icon + '</span>' + U.esc(m.label) + '</button>');
    }
    return out.join('');
  }

  function roleBar(s) {
    if (!rolePicked || !ROLE_LINKS[roleMode]) roleMode = s ? 'staff' : 'faculty';
    var tabs = [], panels = [], i, t, on;
    for (i = 0; i < ROLE_TABS.length; i++) {
      t = ROLE_TABS[i];
      on = roleMode === t.id;
      tabs.push('<button class="roleTab' + (on ? ' on' : '') + '" type="button" role="tab" data-role-tab="' + t.id + '"' +
        ' aria-selected="' + on + '" aria-controls="rolePanel-' + t.id + '">' + t.label + '</button>');
      panels.push('<div class="rolePanel' + (on ? '' : ' hide') + '" id="rolePanel-' + t.id + '" data-role-panel="' + t.id + '" role="tabpanel" aria-label="' + U.esc(t.label) + ' 빠른 동선">' +
        roleLinksHtml(t.id) + '</div>');
    }
    return '<section class="roleBar" aria-label="역할별 빠른 동선">' +
      '<div class="roleTabs" role="tablist" aria-label="역할 선택">' + tabs.join('') + '</div>' +
      '<div class="roleLinks">' + panels.join('') + '</div>' +
      '</section>';
  }

  function bindRole(root) {
    if (root.getAttribute('data-role-bound') === '1') return;
    root.setAttribute('data-role-bound', '1');
    root.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-role-tab]') : null;
      if (!b) return;
      rolePicked = true;
      setRole(root, b.getAttribute('data-role-tab'));
    });
  }

  function setRole(root, id) {
    if (!ROLE_LINKS[id]) id = 'faculty';
    roleMode = id;
    var tabs = root.querySelectorAll('[data-role-tab]');
    for (var i = 0; i < tabs.length; i++) {
      var on = tabs[i].getAttribute('data-role-tab') === id;
      tabs[i].classList.toggle('on', on);
      tabs[i].setAttribute('aria-selected', String(on));
    }
    var panels = root.querySelectorAll('[data-role-panel]');
    for (var j = 0; j < panels.length; j++) {
      panels[j].classList.toggle('hide', panels[j].getAttribute('data-role-panel') !== id);
    }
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

  /* ---------------- 3단 : 산학협력단 성과관리 ---------------- */
  /* 연도 전환 목록 — 새 회계연도를 더할 때는 이 배열에 한 줄만 추가합니다.
     · kind 'actual'  : 결산·공시 확정치 카드
     · kind 'current' : 본예산·화면 입력값 카드 (확정 실적이 없는 회계연도)
     연도별 실태조사 값은 survey 문서의 해당 연도 열에서 읽습니다.
     · 2026회계연도는 2027.2.28에 끝나므로 확정 실적이 없습니다. 없는 값은 '입력 대기'로 둡니다.
     · 입력일은 구글 시트·이 브라우저에 저장된 시각(HubDocs.updatedAt)을 씁니다. */

  var PERF_YEARS = [
    { id: '2025', label: '2025년 기준', kind: 'actual' },
    { id: '2026', label: '2026년 현황<i>· 입력일 기준</i>', kind: 'current' }
  ];
  var perfTab = PERF_YEARS[0].id;

  function perfYear(id) {
    for (var i = 0; i < PERF_YEARS.length; i++) if (PERF_YEARS[i].id === id) return PERF_YEARS[i];
    return null;
  }

  function perfCard(c) {
    return '<button class="hlCard' + (c.cls ? ' ' + c.cls : '') + '" type="button" data-go="' + U.esc(c.go) + '">' +
      '<span class="hlTop"><span class="hlLabel">' + c.label + '</span>' +
      '<span class="hlBasis' + (c.wait ? ' wait' : '') + '">' + c.basis + '</span></span>' +
      '<span class="hlValue' + (c.vwait ? ' wait' : '') + '">' + c.value + '</span>' +
      '<span class="hlMeta">' + c.meta + '</span>' +
      '<span class="hlDate">' + c.date + '</span>' +
      '<span class="hlGo">' + c.foot + '</span>' +
      '</button>';
  }

  /* 발전지표 목표 연도 — 기준 기간(예: '2026년 4분기 실적 기준')에서 읽고, 없으면 현황 연도를 쓴다 */
  function kpiTargetYear(kp) {
    var m = /(\d{4})/.exec(String((kp && kp.period) || ''));
    if (m) return m[1];
    var cur = null;
    for (var i = 0; i < PERF_YEARS.length; i++) if (PERF_YEARS[i].kind === 'current') cur = PERF_YEARS[i].id;
    return cur || PERF_YEARS[PERF_YEARS.length - 1].id;
  }

  /* kind 'actual' — 결산공고 · 대학알리미 공시 확정 수치 */
  function cardsActual(id, fin, sv, kp) {
    var t = (fin && fin.totals) || {};
    var isFin = String((fin && fin.fy) || '') === String(id);
    var rev = isFin && isNum(t.revenue) ? (t.revenue / 100).toFixed(1) : '—';
    var op = isFin && isNum(t.operating) ? (t.operating / 100).toFixed(1) : null;
    var period = isFin && fin.period ? fin.period : (id + '.3.1~' + (Number(id) + 1) + '.2.28');
    var rv = surveyAt(sv, 'research', Number(id));
    var ind = surveyAt(sv, 'indirect', Number(id));
    var cnt = surveyAt(sv, 'techCount', Number(id));
    var fee = surveyAt(sv, 'techFee', Number(id));
    var pat = surveyAt(sv, 'patent', Number(id));
    var ki = kpiInfo(kp);
    var targetYear = kpiTargetYear(kp);
    return [
      { go: 'finance', cls: 'fin', label: '결산 운영수익', basis: id + ' 결산',
        value: rev + '<i>억</i>',
        meta: op != null ? '당기운영차익 <b>+' + op + '억</b>' : '산학협력단 결산공고 기준',
        date: period + ' · 결산공고',
        foot: '재무회계 →' },
      { go: 'kpi', cls: 'kpi', label: '중장기 발전지표', basis: '지표 관리',
        value: ki.count + '<i>개</i>',
        meta: ki.avg != null ? targetYear + '년 목표 대비 평균 <b>' + ki.avg + '%</b>' : '목표·실적 입력 대기',
        date: '발전지표 화면 기준 · ' + id + ' 실적 열 없음',
        foot: '발전지표 →' },
      { go: 'survey', cls: 'survey', label: '산학협력실태조사', basis: id + ' 공시',
        value: (rv != null ? rv : '—') + '<i>억</i>',
        meta: '연구비 수주 · 간접비 <b>' + (ind != null ? ind + '억' : '—') + '</b>',
        date: '대학알리미 · UIONE ' + id + ' 공시',
        foot: '실태조사 →' },
      { go: 'survey', cls: 'tech', label: '기술이전 · 특허', basis: id + ' 공시',
        value: (cnt != null ? cnt : '—') + '<i>건</i>' + (fee != null ? ' · ' + (fee / 100).toFixed(2) + '<i>억</i>' : ''),
        meta: pat != null ? '지식재산 출원 <b>' + pat + '건</b>' : '대학알리미 공시 기준',
        date: '대학알리미 12-타 · 12-파 ' + id,
        foot: '실태조사 →' }
    ];
  }

  /* kind 'current' — 그 해 본예산(공고)과 화면에 입력된 값. 없는 항목은 입력 대기 */
  function cardsCurrent(id, fin, sv, kp) {
    var t = (fin && fin.totals) || {};
    var isBudget = String((fin && fin.budgetYear) || '') === String(id);
    var yr = Number(id);
    var rv = surveyAt(sv, 'research', yr);
    var ind = surveyAt(sv, 'indirect', yr);
    var staff = surveyAt(sv, 'staff', yr);
    var ok = surveyYear(sv, yr);
    var ki = kpiInfo(kp);
    var kiDate = (kp && kp.period ? kp.period : '기준 분기 미지정') + (stampOf('kpi') ? ' · 입력 ' + stampOf('kpi') : ' · 화면 입력값');
    var bud = isBudget && isNum(t.revenueBudget) ? (t.revenueBudget / 100).toFixed(1) : null;
    var exp = isBudget && isNum(t.expenseBudget) ? (t.expenseBudget / 100).toFixed(1) : null;
    return [
      { go: 'finance', cls: 'fin', label: '운영수익 (본예산)', basis: id + ' 본예산',
        value: (bud != null ? bud : '—') + '<i>억</i>',
        meta: exp != null ? '지출 예산 <b>' + exp + '억</b> · 결산 전' : id + '회계연도 본예산',
        date: id + '회계연도 본예산(현금예산서)' + (stampOf('finance') ? ' · 입력 ' + stampOf('finance') : ''),
        foot: '재무회계 →' },
      { go: 'kpi', cls: 'kpi', label: '중장기 발전지표', basis: id + ' 현황',
        value: ki.avg != null ? ki.avg + '<i>%</i>' : '—',
        meta: '지표 ' + ki.count + '개 · 달성 ' + ki.done + ' · 순항 ' + ki.ok + ' · 주의 ' + ki.warn,
        date: kiDate,
        foot: '발전지표 →' },
      { go: 'survey', cls: 'survey', label: '산학협력실태조사', basis: ok.filled ? id + ' 현황' : '입력 대기', wait: !ok.filled,
        value: rv != null ? rv + '<i>억</i>' : '—',
        meta: (rv != null ? '연구비 수주 본예산 · ' : '') + '간접비 <b>' + (ind != null ? ind + '억(예산)' : '입력 대기') + '</b>' +
          (staff != null ? ' · 전담 ' + staff + '명' : ''),
        date: id + ' 값 ' + ok.filled + '/' + ok.total + '항목 입력' + (ok.filled < ok.total ? ' · 나머지 입력 대기' : ''),
        foot: '실태조사에서 입력 →' },
      { go: 'survey', cls: 'tech', label: '기술이전 · 특허', basis: '입력 대기', wait: true, vwait: true,
        value: '입력 대기',
        meta: '기술이전·특허 ' + id + ' 실적은 공시·결산 때 확정',
        date: '실태조사 ' + id + ' 열에서 입력',
        foot: '실태조사에서 입력 →' }
    ];
  }

  /* 연도 목록(PERF_YEARS)의 kind 로 카드를 고릅니다 */
  function cardsForYear(y, fin, sv, kp) {
    return (y.kind === 'actual' ? cardsActual : cardsCurrent)(y.id, fin, sv, kp);
  }

  function perfPanel(id, cards) {
    var on = perfTab === id;
    return '<div class="perfPanel' + (on ? '' : ' hide') + '" data-perf-panel="' + id + '"' + (on ? '' : ' hidden') + '>' +
      '<div class="hlGrid">' + cards.map(perfCard).join('') + '</div></div>';
  }

  function perfFoot() {
    var last = stampOf('survey') || stampOf('finance') || stampOf('kpi');
    var act = [], cur = [], i;
    for (i = 0; i < PERF_YEARS.length; i++) {
      if (PERF_YEARS[i].kind === 'actual') act.push(PERF_YEARS[i].id); else cur.push(PERF_YEARS[i].id);
    }
    var txt = '';
    if (act.length) txt += act.join('·') + '년은 결산·공시 확정 수치, ';
    if (cur.length) {
      var cy = cur[cur.length - 1];
      txt += cur.join('·') + '년은 본예산과 화면에 입력된 현황입니다. ' +
        cy + '회계연도는 ' + (Number(cy) + 1) + '.2.28에 끝나 확정 실적이 없고, 값이 없는 항목은 <b>입력 대기</b>로 표시합니다.';
    } else if (txt) {
      txt = txt.replace(/, $/, '.') + ' 값이 없는 항목은 <b>입력 대기</b>로 표시합니다.';
    }
    return '<p class="perfFoot">' + txt +
      (last ? ' · 마지막 입력일 <b>' + last + '</b>' : ' · 화면 저장 이력 없음(공고·공시 기본 자료)') +
      '</p>';
  }

  function performanceSection() {
    var fin = doc('finance');
    var sv = doc('survey');
    var kp = doc('kpi');
    var tabs = [], panels = [], i, y;
    for (i = 0; i < PERF_YEARS.length; i++) {
      y = PERF_YEARS[i];
      tabs.push('<button class="perfTab' + (perfTab === y.id ? ' on' : '') + '" type="button" role="tab" data-perf-tab="' + U.esc(y.id) + '"' +
        ' aria-selected="' + (perfTab === y.id) + '">' + y.label + '</button>');
      panels.push(perfPanel(y.id, cardsForYear(y, fin, sv, kp)));
    }
    return '<section class="dashSection perfSection">' +
      '<div class="secHead2 perfHead">' +
        '<h2>📊 산학협력단 성과관리</h2>' +
        '<div class="perfSwitch" role="tablist" aria-label="성과관리 기준 연도">' + tabs.join('') + '</div>' +
        '<p>카드를 누르면 해당 화면이 열립니다.</p>' +
      '</div>' +
      panels.join('') +
      perfFoot() +
      '</section>';
  }

  function bindPerf(root) {
    if (root.getAttribute('data-perf-bound') === '1') return;
    root.setAttribute('data-perf-bound', '1');
    root.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-perf-tab]') : null;
      if (!b) return;
      setPerf(root, b.getAttribute('data-perf-tab'));
    });
  }

  function setPerf(root, id) {
    if (!perfYear(id)) id = PERF_YEARS[0].id;
    perfTab = id;
    var tabs = root.querySelectorAll('[data-perf-tab]');
    for (var i = 0; i < tabs.length; i++) {
      var on = tabs[i].getAttribute('data-perf-tab') === id;
      tabs[i].classList.toggle('on', on);
      tabs[i].setAttribute('aria-selected', String(on));
    }
    var panels = root.querySelectorAll('[data-perf-panel]');
    for (var j = 0; j < panels.length; j++) {
      var show = panels[j].getAttribute('data-perf-panel') === id;
      panels[j].classList.toggle('hide', !show);
      if (show) panels[j].removeAttribute('hidden');
      else panels[j].setAttribute('hidden', 'hidden');
    }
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
      { go: 'projects', icon: '🧾', name: '연구과제 도우미', sub: '공모 · 수주 현황 · 계산기' },
      { ptab: 'faq', icon: '❓', name: '자주 묻는 질문', sub: '회의실 · 로그인 · 서식 안내' },
      { go: 'planning', icon: '📈', name: '성과관리', sub: '실태조사 · 재무 · 발전지표' },
      { go: 'forms', icon: '📁', name: '서식·규정', sub: '연구비 · 정산 · 입찰' },
      { go: 'rooms', icon: '🏢', name: '회의실 예약', sub: '8층 · 7층 빈 시간' },
      { go: 'apps', icon: '🧩', name: '앱스', sub: '오늘의 식사 · 경품 룰렛' }
    ];
    var out = [];
    for (var i = 0; i < menus.length; i++) out.push(shortcutTile(menus[i]));

    /* 오늘의 식사·식사 기록 — 3단 성과관리에서 이 아랫단(앱스 옆)으로 내렸습니다.
       수치는 맛집·배달·기록에서 그때그때 계산합니다. */
    var ms = mealStats();
    var extra = '<button class="scTile meals" type="button" data-go="meals">' +
      '<span class="scIcon" aria-hidden="true">🍚</span>' +
      '<span class="scTxt"><b>오늘의 식사 · 식사 기록</b><i>' + ms.places + '곳 · 배달 ' + ms.delivery + '곳 · 기록 ' + ms.logs + '건</i></span></button>';
    extra += '<button class="scTile" type="button" data-go="family">' +
      '<span class="scIcon" aria-hidden="true">🤝</span>' +
      '<span class="scTxt"><b>가족회사</b><i>가입 안내 · 협약 기업</i></span></button>';
    if (window.HubAuth.isAdmin()) {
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

    root.innerHTML = [
      '<div class="homePortal">',
      welcome(s, st, dead.length),
      roleBar(s),
      '<div class="dash2">' + workCard() + roomCard(st) + '</div>',
      performanceSection(),
      shortcuts(s),
      '</div>'
    ].join('\n');

    bindTabs(root);
    bindPerf(root);
    bindRole(root);
    setTab(root, activeTab);
    setPerf(root, perfTab);
    setRole(root, roleMode);
  }

  return { render: render };
})();
