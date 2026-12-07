/* =========================================================
   동의대 산학협력단 AI 허브 — 포털 화면
   ---------------------------------------------------------
   · 홈 / 앱 허브 / 회의실 예약 / 관리자 화면 전환
   · 로그인 모달(구글 · 체험용 전환 · 관리자 PIN)
   · 로그인 전에는 앱과 회의실 신청을 잠급니다
   ========================================================= */
(function () {
  'use strict';

  var A = window.HubAuth;
  var RC = window.RoomsCore;
  var VIEWS = ['home', 'apps', 'rooms', 'admin'];
  var current = 'home';
  var lastFocus = null;

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function cfg() { return window.WEB_HUB_CONFIG || {}; }
  function apps() {
    var list = cfg().APPS;
    return Array.isArray(list) ? list : [];
  }
  function isWebMode() {
    try { return location.protocol === 'http:' || location.protocol === 'https:'; } catch (e) { return false; }
  }
  function hiddenApps() {
    var off = [];
    try { off = JSON.parse(localStorage.getItem('hub:apps:off') || '[]'); } catch (e) { off = []; }
    return Array.isArray(off) ? off : [];
  }
  function visibleApps() {
    var off = hiddenApps(), out = [];
    var list = apps();
    for (var i = 0; i < list.length; i++) {
      if (off.indexOf(list[i].id) < 0) out.push(list[i]);
    }
    return out;
  }

  /* ---------------- 알림 ---------------- */
  var toastTimer = null;
  function toast(msg) {
    var t = $('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('on'); }, 3200);
  }

  /* ---------------- 계정 표시 ---------------- */
  var accountMenuBound = false;
  function renderAccount() {
    var box = $('accountBox');
    var adminNav = $('navAdmin');
    var s = A.current();
    if (adminNav) adminNav.classList.toggle('hide', !(s && s.role === 'admin'));
    if (!box) return;
    if (!s) {
      box.innerHTML = '<button class="btn sm primary" type="button" id="btnLogin">로그인</button>';
      var b = $('btnLogin');
      if (b) b.addEventListener('click', function () { openLogin(''); });
      return;
    }
    var initial = esc((s.name || '?').slice(0, 1));
    box.innerHTML =
      '<button class="accountBtn" type="button" id="btnAccount" aria-haspopup="true" aria-expanded="false">' +
      '<span class="avatar" aria-hidden="true">' + initial + '</span>' +
      '<span class="accTxt"><b>' + esc(s.name) + '</b><i>' + (s.role === 'admin' ? '관리자' : '교직원') + '</i></span>' +
      '</button>' +
      '<div class="accMenu" id="accMenu" hidden>' +
      '<p class="accMail">' + esc(s.email) + '</p>' +
      '<p class="accVia">' + (s.via === 'google' ? '구글 계정 로그인' : '체험용 로그인') + '</p>' +
      '<button class="btn sm ghost block" type="button" id="btnLogout">로그아웃</button>' +
      '</div>';
    var acc = $('btnAccount'), menu = $('accMenu');
    if (acc && menu) {
      acc.addEventListener('click', function (e) {
        e.stopPropagation();
        menu.hidden = !menu.hidden;
        acc.setAttribute('aria-expanded', String(!menu.hidden));
      });
      if (!accountMenuBound) {
        accountMenuBound = true;
        document.addEventListener('click', function () { var m = $('accMenu'); if (m) m.hidden = true; });
      }
    }
    var lo = $('btnLogout');
    if (lo) lo.addEventListener('click', function () {
      A.signOut();
      toast('로그아웃했습니다.');
      route('home', true);
    });

    var chip = $('headSync');
    if (chip) {
      var url = window.HubApi.readUrl();
      chip.hidden = !url;
      chip.textContent = url ? '☁️ 드라이브 연결' : '';
    }
  }

  /* ---------------- 로그인 모달 ---------------- */
  function openLogin(message) {
    var m = $('loginModal');
    if (!m) return;
    lastFocus = document.activeElement;
    var msg = $('loginMsg');
    if (msg) { msg.textContent = message || ''; msg.className = 'loginMsg' + (message ? ' on' : ''); }
    m.classList.add('on');
    m.setAttribute('aria-hidden', 'false');

    var note = $('googleNote'), box = $('googleLoginBox');
    if (!A.googleClientId()) {
      if (box) box.innerHTML = '<button class="googleFake" type="button" disabled>Google 계정으로 로그인</button>';
      if (note) note.textContent = '구글 로그인은 설치가이드의 GOOGLE_CLIENT_ID를 채운 뒤 사용할 수 있습니다. 미리보기는 아래 체험용 전환을 이용해 주세요.';
    } else {
      if (note) note.textContent = '';
      if (box && !box.getAttribute('data-ready')) {
        var ok = A.renderGoogleButton(box, {
          onProfile: function (p) {
            var r = A.signIn(p, 'google');
            if (r.ok) { closeLogin(); toast(r.session.name + '님, 환영합니다.'); }
            else loginError(r.message);
          },
          onFail: function (err) {
            if (note) note.textContent = (err && err.message) || '구글 로그인을 불러오지 못했습니다. 체험용 전환을 이용해 주세요.';
            if (box) box.innerHTML = '<button class="googleFake" type="button" disabled>Google 계정으로 로그인</button>';
          }
        });
        if (ok) box.setAttribute('data-ready', '1');
      }
    }
    setTimeout(function () {
      var p = $('pinInput');
      if (p) { try { p.focus(); } catch (e) {} }
    }, 80);
  }
  function closeLogin() {
    var m = $('loginModal');
    if (!m) return;
    m.classList.remove('on');
    m.setAttribute('aria-hidden', 'true');
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) {} }
  }
  function loginError(message) {
    var msg = $('loginMsg');
    if (msg) { msg.textContent = message || ''; msg.className = 'loginMsg on'; }
  }

  /* ---------------- 앱 카드 ---------------- */
  function appCardHtml(a, locked) {
    var ready = a.ready !== false;
    var tags = [];
    if (Array.isArray(a.tags)) {
      for (var i = 0; i < a.tags.length; i++) tags.push('<span class="appTag">' + esc(a.tags[i]) + '</span>');
    }
    var href = a.view ? '#' : (a.url || '#');
    return [
      '<a class="appCard' + (ready ? '' : ' off') + '" href="' + esc(href) + '" data-app="' + esc(a.id) + '"' +
      (a.view ? ' data-app-view="' + esc(a.view) + '"' : '') + (a.url ? ' data-app-url="' + esc(a.url) + '"' : '') + '>',
      '  <span class="appTop">',
      '    <span class="appIcon" aria-hidden="true">' + esc(a.icon || '📄') + '</span>',
      '    <span class="appName">' + esc(a.name) + '</span>',
      '    <span class="appState ' + esc(a.badgeKind || 'ready') + '">' + esc(a.badge || (ready ? '사용 가능' : '준비 중')) + '</span>',
      '  </span>',
      '  <span class="appDesc">' + esc(a.desc || '') + '</span>',
      tags.length ? '  <span class="appTags">' + tags.join('') + '</span>' : '',
      '  <span class="appFoot"><span>' + (locked ? '로그인 후 열기' : '앱 열기') + '</span><span class="arrow" aria-hidden="true">→</span></span>',
      '</a>'
    ].join('\n');
  }

  function renderAppGrid(box, locked) {
    if (!box) return;
    var list = visibleApps();
    var html = [];
    for (var i = 0; i < list.length; i++) html.push(appCardHtml(list[i], locked));
    html.push(
      '<div class="appSlot"><span class="plus" aria-hidden="true">+</span><b>새 앱 추가 자리</b>' +
      '<span class="slotSub">다른 업무 도구도 이곳에 하나씩 붙일 수 있습니다.</span></div>'
    );
    box.innerHTML = html.join('\n');
    if (locked) box.classList.add('locked'); else box.classList.remove('locked');
  }

  function bindAppCards(box) {
    if (!box) return;
    box.addEventListener('click', function (e) {
      var a = e.target.closest ? e.target.closest('.appCard') : null;
      if (!a) return;
      e.preventDefault();
      var view = a.getAttribute('data-app-view');
      var url = a.getAttribute('data-app-url');
      if (!A.current()) { openLogin('로그인 후 이용할 수 있습니다.'); return; }
      if (a.classList.contains('off')) { toast('준비 중인 앱입니다.'); return; }
      if (view) { route(view, true); return; }
      if (url) {
        if (isWebMode()) { location.href = url; return; }
        showAppNote();
      }
    });
  }

  function showAppNote() {
    var m = $('infoModal');
    if (!m) return;
    var t = $('infoTitle'), b = $('infoBody');
    if (t) t.textContent = '룰렛은 별도 앱입니다';
    if (b) {
      b.innerHTML = '<p>경품 룰렛은 <b>‘산단 송년회 경품 룰렛’</b> 미니앱 탭에서 열 수 있습니다. 이 허브를 웹(GitHub Pages)에 올린 뒤에는 카드를 누르면 바로 열립니다.</p>';
    }
    m.classList.add('on');
    m.setAttribute('aria-hidden', 'false');
  }

  /* ---------------- 홈 ---------------- */
  function heroHtml(signedIn, s) {
    var today = RC.todayStr();
    var bookings = RC.listBookings();
    var rooms = RC.rooms();
    var sum = RC.summarize(today, rooms, bookings);
    var stats = [];
    for (var i = 0; i < sum.rooms.length; i++) {
      var r = sum.rooms[i];
      var total = r.total || 1;
      var used = r.booked + r.pending + r.blocked;
      var pct = Math.round(used / total * 100);
      stats.push(
        '<button class="statTile" type="button" data-act="go-rooms">' +
        '<span class="statFloor">' + esc(r.floor) + '</span>' +
        '<span class="statName">' + esc(r.name) + '</span>' +
        '<span class="statNum">' + r.free + '<i>/' + r.total + '칸</i></span>' +
        '<span class="statBar"><i style="width:' + pct + '%"></i></span>' +
        '<span class="statSub">예약 ' + (r.booked + r.pending) + ' · 사용 불가 ' + r.blocked + '</span>' +
        '</button>'
      );
    }
    var nextLine = sum.next
      ? '<b>' + esc(sum.next.start + '~' + sum.next.end) + '</b> · ' + esc(roomName(sum.next.roomId, rooms)) + ' · ' + esc(sum.next.purpose)
      : '오늘 남은 예약이 없습니다.';

    var head;
    if (signedIn) {
      head = '<p class="heroEyebrow">' + esc(RC.dateLabel(today, true)) + ' · ' + esc((cfg().org || '')) + '</p>' +
        '<h1 class="heroTitle">' + esc(s.name) + '님, 안녕하세요.</h1>' +
        '<p class="heroLead">오늘 회의실 현황을 확인하고, 필요한 업무 도구를 바로 여세요.</p>' +
        '<div class="heroActions">' +
        '<button class="btn primary" type="button" data-act="go-rooms">회의실 예약하기</button>' +
        '<button class="btn ghost" type="button" data-act="go-apps">앱 허브 열기</button>' +
        (s.role === 'admin' ? '<button class="btn ghost" type="button" data-act="go-admin">관리자 콘솔</button>' : '') +
        '</div>';
    } else {
      head = '<p class="heroEyebrow">' + esc(cfg().org || '') + ' · AI HUB</p>' +
        '<h1 class="heroTitle">업무 자동화와 공간 예약을<br>한곳에서</h1>' +
        '<p class="heroLead">산학협력단 구성원을 위한 업무 포털입니다. <b>@g.deu.ac.kr</b> 계정으로 로그인하면 앱과 회의실 예약을 이용할 수 있습니다.</p>' +
        '<div class="heroActions">' +
        '<button class="btn primary" type="button" data-act="login">로그인</button>' +
        '<button class="btn ghost" type="button" data-act="preview">미리보기로 둘러보기</button>' +
        '</div>';
    }

    return [
      '<section class="hero">',
      '  <div class="heroCopy">' + head + '</div>',
      '  <div class="heroPanel">',
      '    <p class="panelLabel">오늘의 회의실 <span>' + esc(RC.dateLabel(today)) + '</span></p>',
      '    <div class="statGrid">' + stats.join('') + '</div>',
      '    <p class="panelNext"><span>다음 일정</span>' + nextLine + '</p>',
      '  </div>',
      '</section>'
    ].join('\n');
  }

  function roomName(id, rooms) {
    for (var i = 0; i < rooms.length; i++) if (rooms[i].id === id) return rooms[i].name;
    return id;
  }

  function loginCardHtml() {
    var clientId = A.googleClientId();
    return [
      '<section class="card loginCard" id="loginCard">',
      '  <div class="loginCardHead">',
      '    <span class="lockMark" aria-hidden="true">🔐</span>',
      '    <div><h2>구성원 로그인</h2><p>동의대학교 산학협력단 <b>@g.deu.ac.kr</b> 계정만 이용할 수 있습니다.</p></div>',
      '  </div>',
      '  <div class="loginCardBody">',
      '    <button class="btn primary block" type="button" data-act="login">동의대 계정으로 로그인</button>',
      '    <p class="loginAlt">관리자(원진희 팀장)는 로그인 후 모든 기능을 사용할 수 있습니다.</p>',
      '    <div class="demoRow">',
      '      <button class="miniDemo" type="button" data-act="demo-admin">👑 관리자로 보기</button>',
      '      <button class="miniDemo" type="button" data-act="demo-user">👤 교직원으로 보기</button>',
      '    </div>',
      '    <p class="loginHint">' + (clientId ? '구글 계정으로 로그인하거나, 위 체험용 전환으로 화면을 먼저 확인할 수 있습니다.' : '구글 로그인은 GOOGLE_CLIENT_ID 설정 후 켜집니다. 지금은 체험용 전환으로 화면을 확인해 주세요.') + '</p>',
      '  </div>',
      '</section>'
    ].join('\n');
  }

  function upcomingHtml() {
    var today = RC.todayStr();
    var bookings = RC.listBookings();
    var rooms = RC.rooms();
    var list = [];
    for (var i = 0; i < bookings.length; i++) {
      var b = bookings[i];
      if (b.date !== today || RC.isBlock(b)) continue;
      if (b.status !== 'approved' && b.status !== 'pending') continue;
      list.push(b);
    }
    list.sort(function (a, b) { return (RC.timeToMin(a.start) || 0) - (RC.timeToMin(b.start) || 0); });
    var rows = [];
    for (var j = 0; j < list.length && j < 5; j++) {
      var x = list[j];
      rows.push(
        '<div class="upRow">' +
        '<span class="upTime">' + esc(x.start) + '</span>' +
        '<span class="upMain"><b>' + esc(roomName(x.roomId, rooms)) + '</b><i>' + esc(x.purpose) + ' · ' + esc(x.name) + '</i></span>' +
        '<span class="chip ' + esc(x.status) + '">' + esc(RC.statusLabel(x.status)) + '</span>' +
        '</div>'
      );
    }
    if (!rows.length) rows.push('<p class="empty">오늘 등록된 예약이 없습니다.</p>');
    return [
      '<section class="card todayCard">',
      '  <div class="cardHead2"><h2>오늘의 예약</h2><span class="count">' + list.length + '건</span><span class="spacer"></span>' +
      '<button class="btn sm ghost" type="button" data-act="go-rooms">전체 보기</button></div>',
      '  <div class="upList">' + rows.join('') + '</div>',
      '</section>'
    ].join('\n');
  }

  function renderHome() {
    var box = $('viewHome');
    if (!box) return;
    var s = A.current();
    var html = [heroHtml(!!s, s)];

    if (!s) {
      html.push('<div class="homeCols">' + loginCardHtml() + '<div class="previewCol">' + upcomingPreviewHtml() + '</div></div>');
      html.push('<section class="homeSection"><div class="secHead"><h2>앱 허브</h2><p>로그인하면 아래 앱을 사용할 수 있습니다.</p></div><div class="appGrid locked" id="homeAppGrid"></div></section>');
    } else {
      html.push('<div class="homeCols2">' + upcomingHtml() + quickLinksHtml(s) + '</div>');
      html.push('<section class="homeSection"><div class="secHead"><h2>앱 허브</h2><p>' + esc(cfg().subtitle || '') + '</p><span class="spacer"></span><button class="btn sm ghost" type="button" data-act="go-apps">전체 보기</button></div><div class="appGrid" id="homeAppGrid"></div></section>');
    }
    box.innerHTML = html.join('\n');
    renderAppGrid($('homeAppGrid'), !s);
  }

  function upcomingPreviewHtml() {
    return [
      '<section class="card previewCard">',
      '  <h3>이렇게 쓰입니다</h3>',
      '  <ol class="previewSteps">',
      '    <li><b>빈 시간 확인</b><span>8층·7층 회의실의 30분 단위 시간표를 나란히 봅니다.</span></li>',
      '    <li><b>사용 신청</b><span>호실·시간·부서·목적·인원을 적어 신청합니다.</span></li>',
      '    <li><b>관리자 승인</b><span>팀장님이 승인하면 예약이 확정됩니다.</span></li>',
      '    <li><b>기록 보관</b><span>구글 시트에 예약과 승인 기록이 쌓입니다.</span></li>',
      '  </ol>',
      '</section>'
    ].join('\n');
  }

  function quickLinksHtml(s) {
    var pending = RC.pendingCount(RC.listBookings());
    return [
      '<section class="card quickCard">',
      '  <h2>바로가기</h2>',
      '  <button class="quickLink" type="button" data-act="go-rooms"><span>🏢</span><b>회의실 예약</b><i>빈 시간 확인 · 사용 신청</i></button>',
      '  <button class="quickLink" type="button" data-act="go-apps"><span>🧰</span><b>앱 허브</b><i>룰렛 등 업무 도구</i></button>',
      s.role === 'admin'
        ? '  <button class="quickLink" type="button" data-act="go-admin"><span>⚙️</span><b>관리자 콘솔</b><i>승인 ' + pending + '건 대기 · 호실 설정</i></button>'
        : '  <button class="quickLink" type="button" data-act="go-rooms"><span>📅</span><b>내 예약</b><i>신청한 회의실 확인 · 취소</i></button>',
      '</section>'
    ].join('\n');
  }

  function renderAppsView() {
    var box = $('viewApps');
    if (!box) return;
    var s = A.current();
    box.innerHTML = [
      '<div class="pageHead">',
      '  <p class="eyebrow">APP HUB</p>',
      '  <h1 class="pageTitle">앱 허브</h1>',
      '  <p class="pageSub">산학협력단 업무에 쓰는 도구를 모았습니다. 카드를 눌러 여세요.</p>',
      '</div>',
      '<div class="appGrid' + (s ? '' : ' locked') + '" id="appsGrid"></div>'
    ].join('\n');
    renderAppGrid($('appsGrid'), !s);
  }

  /* ---------------- 화면 전환 ---------------- */
  function showView(view) {
    var map = { home: 'viewHome', apps: 'viewApps', rooms: 'viewRooms', admin: 'viewAdmin' };
    for (var k in map) {
      if (!Object.prototype.hasOwnProperty.call(map, k)) continue;
      var n = $(map[k]);
      if (n) n.classList.toggle('hide', k !== view);
    }
    var nav = document.querySelectorAll('#mainNav [data-view]');
    for (var i = 0; i < nav.length; i++) {
      var on = nav[i].getAttribute('data-view') === view;
      nav[i].classList.toggle('on', on);
      nav[i].setAttribute('aria-current', on ? 'page' : 'false');
    }
    var roomsRoot = $('roomsRoot'), adminRoot = $('adminRoot');
    if (view === 'rooms') {
      if (adminRoot) adminRoot.innerHTML = '';
      if (roomsRoot) window.RoomsApp.mount(roomsRoot, { mode: 'rooms', onToast: toast });
    } else if (view === 'admin') {
      if (roomsRoot) roomsRoot.innerHTML = '';
      if (adminRoot) window.RoomsApp.mount(adminRoot, { mode: 'admin', onToast: toast });
    } else {
      if (roomsRoot) roomsRoot.innerHTML = '';
      if (adminRoot) adminRoot.innerHTML = '';
    }
    window.scrollTo ? window.scrollTo({ top: 0, behavior: 'smooth' }) : null;
  }

  function route(view, push) {
    if (VIEWS.indexOf(view) < 0) view = 'home';
    var s = A.current();
    if (!s && (view === 'rooms' || view === 'apps' || view === 'admin')) {
      openLogin('로그인 후 이용할 수 있습니다.');
      view = 'home';
    }
    if (view === 'admin' && !(s && s.role === 'admin')) {
      toast('관리자만 열 수 있는 화면입니다.');
      view = 'home';
    }
    current = view;
    if (push) {
      try { location.hash = '#/' + view; } catch (e) {}
    }
    if (view === 'home') renderHome();
    else if (view === 'apps') renderAppsView();
    showView(view);
  }

  /* ---------------- 이벤트 ---------------- */
  function bindPage() {
    var nav = $('mainNav');
    if (nav) {
      nav.addEventListener('click', function (e) {
        var b = e.target.closest ? e.target.closest('[data-view]') : null;
        if (!b) return;
        route(b.getAttribute('data-view'), true);
      });
    }
    var brand = $('brandLink');
    if (brand) brand.addEventListener('click', function (e) { e.preventDefault(); route('home', true); });

    var home = $('viewHome');
    if (home) {
      home.addEventListener('click', function (e) {
        var b = e.target.closest ? e.target.closest('[data-act]') : null;
        if (!b) return;
        var act = b.getAttribute('data-act');
        if (act === 'login') openLogin('');
        else if (act === 'preview') openLogin('체험용 전환으로 화면을 먼저 확인해 보세요.');
        else if (act === 'demo-admin') { if (A.demo('admin').ok) { renderAccount(); renderHome(); toast('관리자(원진희 팀장)로 보는 중입니다.'); } }
        else if (act === 'demo-user') { if (A.demo('user').ok) { renderAccount(); renderHome(); toast('일반 교직원으로 보는 중입니다.'); } }
        else if (act === 'go-rooms') route('rooms', true);
        else if (act === 'go-apps') route('apps', true);
        else if (act === 'go-admin') route('admin', true);
      });
    }
    var appsView = $('viewApps');
    if (appsView) bindAppCards(appsView);
    if (home) bindAppCards(home);

    /* 로그인 모달 */
    var lm = $('loginModal');
    if (lm) {
      lm.addEventListener('click', function (e) { if (e.target === lm) closeLogin(); });
      var close = $('loginClose');
      if (close) close.addEventListener('click', closeLogin);
      var demoBox = $('demoGrid');
      if (demoBox) {
        demoBox.addEventListener('click', function (e) {
          var b = e.target.closest ? e.target.closest('[data-demo]') : null;
          if (!b) return;
          var kind = b.getAttribute('data-demo');
          var r = A.demo(kind);
          if (!r.ok) { loginError(r.message); return; }
          closeLogin();
          toast(kind === 'admin' ? '관리자(원진희 팀장)로 로그인했습니다.' : '일반 교직원으로 로그인했습니다.');
        });
      }
      var pinBtn = $('pinBtn');
      function tryPin() {
        var el = $('pinInput');
        var r = A.signInWithPin(el ? el.value : '');
        if (!r.ok) { loginError(r.message); if (el) { el.value = ''; el.focus(); } return; }
        closeLogin();
        toast('관리자로 인증했습니다.');
      }
      if (pinBtn) pinBtn.addEventListener('click', tryPin);
      var pin = $('pinInput');
      if (pin) {
        pin.addEventListener('keydown', function (e) {
          if (e.key === 'Enter') { e.preventDefault(); tryPin(); }
        });
      }
    }

    var info = $('infoModal');
    if (info) {
      info.addEventListener('click', function (e) { if (e.target === info || e.target.closest('[data-act="info-close"]')) { info.classList.remove('on'); info.setAttribute('aria-hidden', 'true'); } });
    }

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { closeLogin(); if (info) { info.classList.remove('on'); info.setAttribute('aria-hidden', 'true'); } }
    });

    window.addEventListener('hashchange', function () {
      var v = (location.hash || '').replace(/^#\/?/, '') || 'home';
      if (v !== current) route(v, false);
    });
    window.addEventListener('rooms:changed', function () {
      if (current === 'home') renderHome();
    });
    window.addEventListener('hub:apps-changed', function () {
      if (current === 'home') renderHome();
      if (current === 'apps') renderAppsView();
    });
    window.addEventListener('hub:api-changed', function () {
      renderAccount();
    });

    A.onChange(function () {
      renderAccount();
      if (current === 'home') renderHome();
      if (current === 'apps') renderAppsView();
      if (current === 'admin' && !A.isAdmin()) route('home', true);
      if (current === 'rooms') window.RoomsApp.mount($('roomsRoot'), { mode: 'rooms', onToast: toast });
      if (current === 'admin') window.RoomsApp.mount($('adminRoot'), { mode: 'admin', onToast: toast });
    });
  }

  function init() {
    A.init();
    window.RoomsApp.seedIfEmpty();
    bindPage();
    renderAccount();
    var v = (location.hash || '').replace(/^#\/?/, '') || 'home';
    if (VIEWS.indexOf(v) < 0) v = 'home';
    if ((v === 'rooms' || v === 'apps' || v === 'admin' || v === 'admin') && !A.current()) v = 'home';
    if (v === 'admin' && !A.isAdmin()) v = 'home';
    current = v;
    if (v === 'home') renderHome();
    else if (v === 'apps') renderAppsView();
    showView(v);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  /* 테스트용 최소 노출 */
  window.__HUB = {
    route: route,
    currentView: function () { return current; },
    renderHome: renderHome,
    renderApps: renderAppsView,
    toast: toast,
    openLogin: openLogin
  };
})();
