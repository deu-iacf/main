/* =========================================================
   홈 — 오늘의 회의실 현황 · 마감 임박 공고 · 바로가기
   ========================================================= */
window.HubViews = window.HubViews || {};

window.HubViews.home = (function () {
  'use strict';

  var U = window.HubUI;
  var C = window.RoomsCore;

  function roomName(id, rooms) {
    for (var i = 0; i < rooms.length; i++) if (rooms[i].id === id) return rooms[i].name;
    return id;
  }

  function roomTiles() {
    var today = C.todayStr();
    var sum = C.summarize(today, C.rooms(), C.listBookings());
    var out = [];
    for (var i = 0; i < sum.rooms.length; i++) {
      var r = sum.rooms[i];
      var used = r.booked + r.pending + r.blocked;
      var pct = Math.round(used / (r.total || 1) * 100);
      out.push(
        '<button class="statTile" type="button" data-go="rooms">' +
        '<span class="statFloor">' + U.esc(r.floor) + '</span>' +
        '<span class="statName">' + U.esc(r.name) + '</span>' +
        '<span class="statNum">' + r.free + '<i>/' + r.total + '칸</i></span>' +
        '<span class="statBar"><i style="width:' + pct + '%"></i></span>' +
        '<span class="statSub">예약 ' + (r.booked + r.pending) + ' · 사용 불가 ' + r.blocked + '</span>' +
        '</button>'
      );
    }
    var next = sum.next
      ? '<b>' + U.esc(sum.next.start + '~' + sum.next.end) + '</b> · ' + U.esc(roomName(sum.next.roomId, C.rooms())) + ' · ' + U.esc(sum.next.purpose)
      : '오늘 남은 예약이 없습니다.';
    return {
      tiles: out.join(''),
      next: next,
      today: today
    };
  }

  function hero(s) {
    var t = roomTiles();
    var head;
    if (s) {
      head = '<p class="heroEyebrow">' + U.esc(C.dateLabel(t.today, true)) + ' · ' + U.esc((window.WEB_HUB_CONFIG || {}).org || '') + '</p>' +
        '<h1 class="heroTitle">' + U.esc(s.name) + '님, 안녕하세요.</h1>' +
        '<p class="heroLead">오늘 회의실 현황과 마감 임박 공고를 확인하고, 필요한 업무 도구를 바로 여세요.</p>' +
        '<div class="heroActions">' +
        '<button class="btn primary" type="button" data-go="rooms">회의실 예약하기</button>' +
        '<button class="btn ghost" type="button" data-go="projects">연구과제 공고 보기</button>' +
        (s.role === 'admin' ? '<button class="btn ghost" type="button" data-go="admin">관리자 콘솔</button>' : '') +
        '</div>';
    } else {
      head = '<p class="heroEyebrow">' + U.esc((window.WEB_HUB_CONFIG || {}).org || '') + ' · ' + U.esc((window.WEB_HUB_CONFIG || {}).nameEn || 'DEU IACF WORKSPACE') + '</p>' +
        '<h1 class="heroTitle">산학협력단 업무를<br>한 화면에서</h1>' +
        '<p class="heroLead">연구과제 공모, 가족회사, 회의실 예약, 서식·규정, 오늘 점심까지. ' +
        '<b>@g.deu.ac.kr</b> 계정으로 로그인하면 모두 이용할 수 있습니다.</p>' +
        '<div class="heroActions">' +
        '<button class="btn primary" type="button" data-act="login">로그인</button>' +
        '<button class="btn ghost" type="button" data-act="preview">체험용으로 둘러보기</button>' +
        '</div>';
    }
    return '<section class="hero">' +
      '<div class="heroCopy">' + head + '</div>' +
      '<div class="heroPanel">' +
      '<p class="panelLabel">오늘의 회의실 <span>' + U.esc(C.dateLabel(t.today)) + '</span></p>' +
      '<div class="statGrid">' + t.tiles + '</div>' +
      '<p class="panelNext"><span>다음 일정</span>' + t.next + '</p>' +
      '</div></section>';
  }

  function loginCard() {
    return '<section class="card loginCard">' +
      '<div class="loginCardHead">' +
      '<span class="lockMark" aria-hidden="true">🔐</span>' +
      '<div><h2>구성원 로그인</h2><p>동의대학교 산학협력단 <b>@g.deu.ac.kr</b> 계정만 이용할 수 있습니다.</p></div>' +
      '</div>' +
      '<div class="loginCardBody">' +
      '<button class="btn primary block" type="button" data-act="login">동의대 계정으로 로그인</button>' +
      '<p class="loginAlt">관리자(원진희 팀장)는 로그인 후 모든 기능을 사용할 수 있습니다.</p>' +
      '<div class="demoRow">' +
      '<button class="miniDemo" type="button" data-act="demo-admin">👑 관리자로 보기</button>' +
      '<button class="miniDemo" type="button" data-act="demo-user">👤 교직원으로 보기</button>' +
      '</div>' +
      '<p class="loginHint">구글 로그인은 GOOGLE_CLIENT_ID 설정 후 켜집니다. 지금은 체험용 전환으로 화면을 확인해 주세요.</p>' +
      '</div></section>';
  }

  function ddayProjects() {
    var list = window.HubStore.list('projects').filter(function (p) {
      var n = window.HubStore.dday(p.deadline);
      return n != null && n >= 0 && n <= 30;
    });
    list.sort(function (a, b) { return window.HubStore.dday(a.deadline) - window.HubStore.dday(b.deadline); });
    var rows = [];
    for (var i = 0; i < list.length && i < 4; i++) {
      var p = list[i];
      rows.push('<a class="deadRow" href="' + U.esc(p.link || '#/projects') + '"' + (p.link ? ' target="_blank" rel="noopener"' : ' data-go="projects"') + '>' +
        '<span class="deadDday">' + U.ddayChip(p.deadline) + '</span>' +
        '<span class="deadMain"><b>' + U.esc(p.title) + '</b>' +
        '<i class="deadTags">' +
        (p.cat ? '<span class="tag c-' + U.esc(p.cat) + '">' + U.esc(p.cat) + '</span>' : '') +
        (p.type ? '<span class="tag t-' + U.esc(p.type) + '">' + U.esc(p.type) + '</span>' : '') +
        '<span class="deadWhere">' + U.esc(p.agency || '') + ' · ' + U.esc(window.HubStore.dateLabel(p.deadline)) + '</span></i></span>' +
        '</a>');
    }
    if (!rows.length) rows.push('<p class="empty">30일 안에 마감하는 공고가 없습니다.</p>');
    return '<section class="card todayCard deadCard">' +
      '<div class="cardHead2"><h2>마감 임박 공고</h2><span class="count">' + list.length + '건</span><span class="spacer"></span>' +
      '<button class="btn sm ghost" type="button" data-go="projects">전체 보기</button></div>' +
      '<div class="deadList">' + rows.join('') + '</div></section>';
  }

  function quickLinks(s) {
    var menus = [
      { go: 'projects', icon: '🧾', name: '연구과제 도우미', sub: '공모·계산기·체크리스트' },
      { go: 'family', icon: '🤝', name: '가족회사', sub: '가입 안내·협약 기업' },
      { go: 'survey', icon: '📈', name: '실태조사', sub: '공시 실적·기술이전·창업보육' },
      { go: 'finance', icon: '💰', name: '재무회계', sub: '결산·본예산·재무상태표' },
      { go: 'kpi', icon: '🎯', name: '발전지표', sub: '목표 대비 달성률' },
      { go: 'rooms', icon: '🏢', name: '회의실 예약', sub: '8층·7층 빈 시간' },
      { go: 'lunch', icon: '🍚', name: '오늘 점심', sub: '동의대·가야·서면 맛집' },
      { go: 'forms', icon: '📁', name: '서식·규정', sub: '연구비·정산·입찰' },
      { go: 'notices', icon: '📢', name: '공지·일정', sub: 'D-Day·FAQ' }
    ];
    var out = [];
    for (var i = 0; i < menus.length; i++) {
      var m = menus[i];
      out.push('<button class="quickTile" type="button" data-go="' + m.go + '">' +
        '<span aria-hidden="true">' + m.icon + '</span><b>' + U.esc(m.name) + '</b><i>' + U.esc(m.sub) + '</i></button>');
    }
    if (s && s.role === 'admin') {
      out.push('<button class="quickTile adminTile" type="button" data-go="admin">' +
        '<span aria-hidden="true">⚙️</span><b>관리자 콘솔</b><i>승인·호실·자료 관리</i></button>');
    }
    return '<section class="homeSection"><div class="secHead"><h2>바로가기</h2><p>메뉴는 위쪽 가로 메뉴에서도 열 수 있습니다.</p></div>' +
      '<div class="quickGrid">' + out.join('') + '</div></section>';
  }

  function todayBookings() {
    var today = C.todayStr();
    var rooms = C.rooms();
    var list = C.listBookings().filter(function (b) {
      return b.date === today && !C.isBlock(b) && (b.status === 'approved' || b.status === 'pending');
    }).sort(function (a, b) { return (C.timeToMin(a.start) || 0) - (C.timeToMin(b.start) || 0); });
    var rows = [];
    for (var i = 0; i < list.length && i < 4; i++) {
      var x = list[i];
      rows.push('<div class="upRow">' +
        '<span class="upTime">' + U.esc(x.start) + '</span>' +
        '<span class="upMain"><b>' + U.esc(roomName(x.roomId, rooms)) + '</b><i>' + U.esc(x.purpose) + ' · ' + U.esc(x.name) + '</i></span>' +
        '<span class="chip ' + U.esc(x.status) + '">' + U.esc(C.statusLabel(x.status)) + '</span>' +
        '</div>');
    }
    if (!rows.length) rows.push('<p class="empty">오늘 등록된 예약이 없습니다.</p>');
    return '<section class="card todayCard">' +
      '<div class="cardHead2"><h2>오늘의 예약</h2><span class="count">' + list.length + '건</span><span class="spacer"></span>' +
      '<button class="btn sm ghost" type="button" data-go="rooms">전체 보기</button></div>' +
      '<div class="upList">' + rows.join('') + '</div></section>';
  }

  function render(root) {
    if (!root) return;
    var s = window.HubAuth.current();
    var html = [hero(s)];
    if (!s) {
      html.push('<div class="homeCols">' + loginCard() + '<div>' + ddayProjects() + '</div></div>');
    } else {
      html.push('<div class="homeCols2">' + todayBookings() + ddayProjects() + '</div>');
      html.push(quickLinks(s));
    }
    root.innerHTML = html.join('\n');
  }

  return { render: render };
})();
