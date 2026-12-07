/* =========================================================
   동의산단 AI 워크스페이스 — 화면 틀
   ---------------------------------------------------------
   · 11개 메뉴(홈·연구과제·가족회사·실태조사·재무회계·발전지표·
     AI앱스·회의실·점심·서식·공지) 전환
   · 로그인 모달(구글 · 체험용 전환)
   · 로그인 전에는 회의실·앱·경영 대시보드·관리자 화면을 잠급니다
   ========================================================= */
(function () {
  'use strict';

  var A = window.HubAuth;
  var U = window.HubUI;
  var S = window.HubStore;

  var VIEWS = ['home', 'projects', 'family', 'survey', 'finance', 'kpi', 'apps', 'rooms', 'lunch', 'forms', 'notices', 'admin'];
  var VIEW_META = {
    home: { root: 'viewHome', label: '홈' },
    projects: { root: 'viewProjects', label: '연구과제 도우미' },
    family: { root: 'viewFamily', label: '가족회사' },
    survey: { root: 'viewSurvey', label: '실태조사' },
    finance: { root: 'viewFinance', label: '재무회계' },
    kpi: { root: 'viewKpi', label: '발전지표' },
    apps: { root: 'viewApps', label: 'AI 앱스' },
    rooms: { root: 'viewRooms', label: '회의실 예약' },
    lunch: { root: 'viewLunch', label: '오늘 점심' },
    forms: { root: 'viewForms', label: '서식·규정' },
    notices: { root: 'viewNotices', label: '공지·일정' },
    admin: { root: 'viewAdmin', label: '관리자' }
  };
  var LOGIN_REQUIRED = { rooms: true, apps: true, admin: true, survey: true, finance: true, kpi: true };

  var current = 'home';
  var lastFocus = null;
  var boundRoots = {};

  function $(id) { return document.getElementById(id); }
  function cfg() { return window.WEB_HUB_CONFIG || {}; }

  /* ---------------- 계정 표시 ---------------- */
  var accountMenuBound = false;
  function renderAccount() {
    var box = $('accountBox');
    var badge = $('navAdmin');
    var s = A.current();
    if (badge) badge.classList.toggle('hide', !(s && s.role === 'admin'));
    if (!box) return;

    if (!s) {
      box.innerHTML = '<button class="btn sm primary" type="button" id="btnLogin">로그인</button>';
      var b = $('btnLogin');
      if (b) b.addEventListener('click', function () { openLogin(''); });
    } else {
      var initial = U.esc((s.name || '?').slice(0, 1));
      box.innerHTML =
        '<button class="accountBtn" type="button" id="btnAccount" aria-haspopup="true" aria-expanded="false">' +
        '<span class="avatar" aria-hidden="true">' + initial + '</span>' +
        '<span class="accTxt"><b>' + U.esc(s.name) + '</b><i>' + (s.role === 'admin' ? '관리자' : '교직원') + '</i></span>' +
        '</button>' +
        '<div class="accMenu" id="accMenu" hidden>' +
        '<p class="accMail">' + U.esc(s.email) + '</p>' +
        '<p class="accVia">' + (s.via === 'google' ? '구글 계정 로그인' : '체험용 로그인') + '</p>' +
        (s.role === 'admin' ? '<button class="btn sm ghost block" type="button" id="btnAdminGo" style="margin-bottom:6px">관리자 콘솔</button>' : '') +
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
        U.toast('로그아웃했습니다.');
        route('home', true);
      });
      var ag = $('btnAdminGo');
      if (ag) ag.addEventListener('click', function () { route('admin', true); });
    }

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
          onProfile: function (p, token) {
            var r = A.signIn(p, 'google', token);
            if (r.ok) { closeLogin(); U.toast(r.session.name + '님, 환영합니다.'); }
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

  /* ---------------- 화면 전환 ---------------- */
  function mountView(view) {
    var meta = VIEW_META[view];
    if (!meta) return;
    var root = $(meta.root);
    if (!root) return;
    if (view === 'rooms') {
      window.RoomsApp.mount(root, { mode: 'rooms', onToast: U.toast });
      return;
    }
    if (view === 'admin') {
      window.RoomsApp.mount(root, { mode: 'admin', onToast: U.toast });
      return;
    }
    var mod = window.HubViews[view];
    if (!mod) return;
    mod.render(root);
    if (!boundRoots[view] && typeof mod.bind === 'function') {
      mod.bind(root);
      boundRoots[view] = true;
    }
    if (view === 'home') renderHomeActions(root);
  }

  function renderHomeActions(root) {
    /* 홈은 다시 그릴 때마다 새로 만들어지므로 위임을 매번 연결한다 */
    if (root.getAttribute('data-bound') === '1') return;
    root.setAttribute('data-bound', '1');
    root.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-act]') : null;
      if (!b) return;
      var act = b.getAttribute('data-act');
      if (act === 'login') openLogin('');
      else if (act === 'preview') openLogin('체험용 전환으로 화면을 먼저 확인해 보세요.');
      else if (act === 'demo-admin') {
        var r1 = A.demo('admin');
        if (r1.ok) { U.toast('관리자(원진희 팀장)로 보는 중입니다.'); route('home', true); }
      } else if (act === 'demo-user') {
        var r2 = A.demo('user');
        if (r2.ok) { U.toast('일반 교직원으로 보는 중입니다.'); route('home', true); }
      }
    });
  }

  function showView(view) {
    for (var k in VIEW_META) {
      if (!Object.prototype.hasOwnProperty.call(VIEW_META, k)) continue;
      var n = $(VIEW_META[k].root);
      if (n) n.classList.toggle('hide', k !== view);
    }
    var nav = document.querySelectorAll('#mainNav [data-view]');
    for (var i = 0; i < nav.length; i++) {
      var on = nav[i].getAttribute('data-view') === view;
      nav[i].classList.toggle('on', on);
      nav[i].setAttribute('aria-current', on ? 'page' : 'false');
    }
    if (view !== 'rooms' && view !== 'admin') {
      /* 회의실·관리자 화면은 다른 메뉴로 갈 때 비워 둔다 */
      var rr = $('viewRooms'), ar = $('viewAdmin');
      if (rr) rr.innerHTML = '';
      if (ar) ar.innerHTML = '';
    }
    try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, 0); }
  }

  function route(view, push) {
    if (VIEWS.indexOf(view) < 0) view = 'home';
    var s = A.current();
    if (!s && LOGIN_REQUIRED[view]) {
      openLogin('로그인 후 이용할 수 있습니다.');
      view = 'home';
    }
    if (view === 'admin' && !(s && s.role === 'admin')) {
      if (s) U.toast('관리자만 열 수 있는 화면입니다.');
      view = 'home';
    }
    current = view;
    if (push) {
      try {
        if (('#' + '/' + view) !== location.hash) location.hash = '#/' + view;
      } catch (e) {}
    }
    mountView(view);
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

    /* 헤더의 관리자 뱃지 */
    var adminBadge = $('navAdmin');
    if (adminBadge) adminBadge.addEventListener('click', function () { route('admin', true); });

    /* 어느 화면에서든 [data-go] 로 메뉴 이동 */
    document.addEventListener('click', function (e) {
      var g = e.target.closest ? e.target.closest('[data-go]') : null;
      if (!g) return;
      e.preventDefault();
      route(g.getAttribute('data-go'), true);
    });
    /* 어느 화면에서든 로그인 요청 */
    document.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-act="login"]') : null;
      if (!b) return;
      var home = $('viewHome');
      if (home && home.contains(b)) return; /* 홈은 자체 처리 */
      if (current === 'admin' || current === 'rooms') return;
      e.preventDefault();
      openLogin('로그인 후 이용할 수 있습니다.');
    });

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
          U.toast(kind === 'admin' ? '관리자(원진희 팀장)로 로그인했습니다.' : '일반 교직원으로 로그인했습니다.');
          route('home', true);
        });
      }
    }

    var info = $('infoModal');
    if (info) {
      info.addEventListener('click', function (e) {
        if (e.target === info || (e.target.closest && e.target.closest('[data-act="info-close"]'))) {
          info.classList.remove('on');
          info.setAttribute('aria-hidden', 'true');
        }
      });
    }

    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      closeLogin();
      if (info) { info.classList.remove('on'); info.setAttribute('aria-hidden', 'true'); }
    });

    window.addEventListener('hashchange', function () {
      var v = (location.hash || '').replace(/^#\/?/, '') || 'home';
      if (v !== current) route(v, false);
    });

    window.addEventListener('rooms:changed', function () {
      if (current === 'home') { mountView('home'); }
    });
    window.addEventListener('hub:data-changed', function (e) {
      var coll = e && e.detail ? e.detail.collection : '';
      if (current === 'home' && (coll === 'projects' || coll === 'apps')) mountView('home');
      if (current === 'apps' && coll === 'apps') mountView('apps');
    });
    /* 실태조사·재무회계·발전지표 문서(구글 시트 앱_설정)가 바뀌면 그 화면만 다시 그린다 */
    window.addEventListener('hubdoc:changed', function (e) {
      var key = e && e.detail ? e.detail.key : '';
      if (!key) return;
      if (current === key) mountView(key);
    });

    A.onChange(function () {
      renderAccount();
      mountView(current);
      showView(current);
    });
  }

  function init() {
    A.init();
    try { window.RoomsApp.seedIfEmpty(); } catch (e) {}
    bindPage();
    renderAccount();
    var v = (location.hash || '').replace(/^#\/?/, '') || 'home';
    if (VIEWS.indexOf(v) < 0) v = 'home';
    if (!A.current() && LOGIN_REQUIRED[v]) v = 'home';
    if (v === 'admin' && !A.isAdmin()) v = 'home';
    current = v;
    mountView(v);
    showView(v);
  }

  window.HubNav = {
    go: function (view) { route(view, true); },
    openLogin: openLogin,
    currentView: function () { return current; }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  /* 테스트용 최소 노출 */
  window.__HUB = {
    route: route,
    currentView: function () { return current; },
    mountView: mountView,
    openLogin: openLogin
  };
})();
