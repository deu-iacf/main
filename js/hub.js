/* =========================================================
   산학협력단 WORKSPACE — 화면 틀
   ---------------------------------------------------------
   · 상단 6개 메뉴(연구과제 도우미 · 성과관리 · AX 혁신 · 서식·규정 ·
     회의실 예약 · 앱스) 전환, 로고 클릭 시 홈
   · 통합 메뉴(성과관리 / AX 혁신 / 앱스)는 안쪽 서브 탭으로 전환하며,
     기존 주소(#/survey · #/finance · #/kpi · #/meals · #/lunch · #/apps)도
     그대로 해당 탭으로 열립니다.
   · 공지·일정 화면은 2026-12-12 사용자 요청으로 숨겼습니다. 예전 주소
     (#/notices)로 들어오면 연구과제 도우미의 자주 묻는 질문 탭으로 보냅니다.
   · 연구과제 도우미의 '집행·정산 기준'·'협약·변경·정산' 서브탭은 2026-12-27
     사용자 요청으로 숨겼습니다. 예전 서브탭 주소(#/projects-std, #/projects-step,
     #/projects-exec, #/projects-guide, #/projects-agreement)로 들어오면 기본 탭인
     공모 목록(#/projects)으로 조용히 옮깁니다.
   · 로그인 모달(구글 · 체험용 전환)
   · 로그인 전에는 회의실·성과관리·앱스 목록·관리자 화면을 잠급니다
     (오늘의 식사 · 행운권 추첨 탭은 예전처럼 로그인 없이 열립니다)
   ========================================================= */
(function () {
  'use strict';

  var A = window.HubAuth;
  var U = window.HubUI;
  var S = window.HubStore;

  var VIEWS = ['home', 'projects', 'planning', 'ax', 'forms', 'rooms', 'apps', 'family', 'admin'];
  var VIEW_META = {
    home: { root: 'viewHome', label: '홈' },
    projects: { root: 'viewProjects', label: '연구과제 도우미' },
    planning: { root: 'viewPlanning', label: '성과관리' },
    ax: { root: 'viewAx', label: 'AX 혁신' },
    forms: { root: 'viewForms', label: '서식·규정' },
    rooms: { root: 'viewRooms', label: '회의실 예약' },
    apps: { root: 'viewApps', label: '앱스' },
    family: { root: 'viewFamily', label: '가족회사' },
    admin: { root: 'viewAdmin', label: '관리자' }
  };
  /* 통합 메뉴 → 화면 모듈 (탭 id 는 기존 화면 키와 같게 둡니다) */
  var COMPOSITE = {
    planning: { module: 'planning', tabs: ['survey', 'finance', 'kpi'], def: 'survey' },
    ax: { module: 'ax', tabs: ['overview', 'tasks', 'dev', 'metrics', 'roadmap'], def: 'overview' },
    apps: { module: 'appsHub', tabs: ['meals', 'roulette', 'apps'], def: 'apps' }
  };
  /* 예전 주소 → 통합 메뉴의 탭 */
  var ALIAS = {
    survey: { view: 'planning', tab: 'survey' },
    finance: { view: 'planning', tab: 'finance' },
    kpi: { view: 'planning', tab: 'kpi' },
    /* AX 혁신 서브탭 (#/ax-tasks 또는 #/ax/tasks) */
    'ax-overview': { view: 'ax', tab: 'overview' },
    'ax-tasks': { view: 'ax', tab: 'tasks' },
    'ax-dev': { view: 'ax', tab: 'dev' },
    'ax-metrics': { view: 'ax', tab: 'metrics' },
    'ax-roadmap': { view: 'ax', tab: 'roadmap' },
    'ax/overview': { view: 'ax', tab: 'overview' },
    'ax/tasks': { view: 'ax', tab: 'tasks' },
    'ax/dev': { view: 'ax', tab: 'dev' },
    'ax/metrics': { view: 'ax', tab: 'metrics' },
    'ax/roadmap': { view: 'ax', tab: 'roadmap' },
    meals: { view: 'apps', tab: 'meals' },
    lunch: { view: 'apps', tab: 'meals' },
    roulette: { view: 'apps', tab: 'roulette' },
    /* 연구과제 도우미 서브탭 바로 열기 (#/projects-calc 등) — 숨긴 탭(std·step)은 HIDDEN 에서 받는다 */
    'projects-list': { view: 'projects', tab: 'list' },
    'projects-awards': { view: 'projects', tab: 'awards' },
    'projects-calc': { view: 'projects', tab: 'calc' },
    'projects-faq': { view: 'projects', tab: 'faq' }
  };
  /* 숨긴 화면 — 예전 주소·링크로 들어와도 오류 없이 이 화면·서브탭을 연다 */
  var HIDDEN = {
    notices: { view: 'projects', tab: 'faq', note: '공지·일정은 정리되어 자주 묻는 질문으로 이동했습니다.' },
    /* 2026-12-27 사용자 요청으로 화면에서 숨긴 연구과제 도우미 서브탭 — 기본 탭(공모 목록)으로 보낸다 */
    'projects-std': { view: 'projects', tab: 'list', note: '숨김 처리된 탭이라 공모 목록으로 이동했습니다.' },
    'projects-step': { view: 'projects', tab: 'list', note: '숨김 처리된 탭이라 공모 목록으로 이동했습니다.' },
    'projects-exec': { view: 'projects', tab: 'list', note: '숨김 처리된 탭이라 공모 목록으로 이동했습니다.' },
    'projects-guide': { view: 'projects', tab: 'list', note: '숨김 처리된 탭이라 공모 목록으로 이동했습니다.' },
    'projects-agreement': { view: 'projects', tab: 'list', note: '숨김 처리된 탭이라 공모 목록으로 이동했습니다.' }
  };
  var LOGIN_REQUIRED = {};

  var current = 'home';
  var currentTab = '';
  var lastFocus = null;
  var boundRoots = {};

  function $(id) { return document.getElementById(id); }
  function cfg() { return window.WEB_HUB_CONFIG || {}; }

  /* ---------------- 계정 표시 ---------------- */
  var accountMenuBound = false;
  function roleLabel(s) {
    if (!s) return '';
    return A.isAdmin() ? '관리자' : '교직원';
  }
  function permSummary(s) {
    if (!s || A.isAdmin()) return '';
    var p = A.perms(), out = [];
    for (var i = 0; i < A.PERM_KEYS.length; i++) {
      var k = A.PERM_KEYS[i];
      if (p[k]) out.push(A.PERM_LABEL[k] || k);
    }
    return out.length ? out.join(' · ') : '조회 권한만 있습니다.';
  }
  /* 상단 오른쪽 — 로그인 전에는 아무것도 두지 않고(로그인은 홈 웰컴 바의 버튼),
     로그인한 계정만 이름·역할·로그아웃 메뉴를 보인다. 관리자에게는 관리자 콘솔로 가는 길을 준다. */
  function renderAccount() {
    var box = $('accountBox');
    var badge = $('navAdmin');
    var s = A.current();
    if (badge) badge.classList.add('hide');   /* 예전 캐시에 남은 관리자 배지는 감춘다 */
    if (!box) return;

    if (!s) {
      box.innerHTML = '';
    } else {
      var initial = U.esc((s.name || '?').slice(0, 1));
      var isAdm = A.isAdmin();
      var pm = permSummary(s);
      box.innerHTML =
        '<button class="accountBtn" type="button" id="btnAccount" aria-haspopup="true" aria-expanded="false">' +
        '<span class="avatar" aria-hidden="true">' + initial + '</span>' +
        '<span class="accTxt"><b>' + U.esc(s.name) + '</b><i>' + roleLabel(s) + '</i></span>' +
        '</button>' +
        '<div class="accMenu" id="accMenu" hidden>' +
        '<p class="accMail">' + U.esc(s.email) + '</p>' +
        '<p class="accVia">' + (s.via === 'google' ? '구글 계정 로그인' : '체험용 로그인') + '</p>' +
        '<p class="accVia">' + (isAdm ? '권한 · 모든 영역' : '권한 · ' + U.esc(pm)) + '</p>' +
        (isAdm ? '<button class="btn sm ghost block" type="button" id="btnAdminGo" style="margin-bottom:6px">관리자 콘솔 · 권한 관리</button>' : '') +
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

    /* 상단 [드라이브 연결] 칩은 2026-12-12에 화면에서 없앴다.
       예전에 받아 둔 index.html 캐시에 요소가 남아 있어도 보이지 않게만 하고, 요소가 없어도 오류가 나지 않는다. */
    var chip = $('headSync');
    if (chip) {
      chip.hidden = true;
      chip.textContent = '';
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

    var comp = COMPOSITE[view];
    if (comp) {
      var cmod = window.HubViews[comp.module];
      if (!cmod) return;
      cmod.render(root, currentTab || comp.def);
      if (!boundRoots[view] && typeof cmod.bind === 'function') {
        cmod.bind(root);
        boundRoots[view] = true;
      }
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

  function needsLogin(view, tab) {
    if (!LOGIN_REQUIRED[view]) return false;
    /* 앱스 안의 오늘의 식사·행운권 추첨 탭은 로그인 없이도 열어 둔다 */
    if (view === 'apps' && (tab === 'meals' || tab === 'lunch' || tab === 'roulette')) return false;
    return true;
  }

  /* view : 메뉴 키 또는 예전 주소 키(survey·finance·kpi·meals·lunch·roulette) */
  function route(view, push) {
    var hidden = HIDDEN[view] || null;
    var alias = ALIAS[view] || null;
    var canonical = hidden ? hidden.view : (alias ? alias.view : view);
    var tab = hidden ? (hidden.tab || '') : (alias ? alias.tab : '');
    var hashKey = hidden ? canonical : view;

    if (VIEWS.indexOf(canonical) < 0) { canonical = 'home'; tab = ''; hashKey = 'home'; }

    var s = A.current();
    if (!s && needsLogin(canonical, tab)) {
      openLogin('로그인 후 이용할 수 있습니다.');
      if (push) return;                  /* 지금 보던 화면을 유지하고 로그인만 안내 */
      canonical = 'home'; tab = ''; hashKey = 'home';   /* 주소로 바로 들어온 경우 홈으로 */
    }
    if (canonical === 'admin' && !A.isAdmin()) {
      if (s) U.toast('관리자만 열 수 있는 화면입니다.');
      canonical = 'home'; tab = ''; hashKey = 'home';
    }

    var comp = COMPOSITE[canonical];
    var viewTab = tab;                       /* 숨긴 화면이 가리키는 서브탭 */
    if (comp && !tab) tab = comp.def;
    if (!comp) tab = '';

    current = canonical;
    currentTab = tab;

    /* 숨긴 화면에서 넘어온 경우 화면 모듈의 서브탭을 먼저 맞춰 둔다 */
    if (viewTab && !comp) setViewTab(canonical, viewTab, false);

    if (hidden) {
      /* 숨긴 주소는 기록을 남기지 않고 바꿔 두고, 문서가 다 열린 뒤 한 번 더 맞춘다 */
      fixHiddenUrl('#/' + hashKey);
    } else if (push) {
      try {
        if (('#' + '/' + hashKey) !== location.hash) location.hash = '#/' + hashKey;
      } catch (e) {}
    }
    mountView(canonical);
    showView(canonical);
    if (hidden && hidden.note) U.toast(hidden.note);
  }

  /* 주소표시줄의 숨긴 주소(#/notices)를 도착 화면 주소로 조용히 바꿔 준다 */
  function fixHiddenUrl(want) {
    function put() {
      try {
        if (location.hash === want) return;
        if (window.history && history.replaceState) {
          history.replaceState(null, '', location.pathname + location.search + want);
        } else {
          location.hash = want;
        }
      } catch (e) {}
    }
    put();
    setTimeout(put, 0);
    if (document.readyState !== 'complete') {
      window.addEventListener('load', function () { setTimeout(put, 0); }, { once: true });
    }
  }

  /* 화면 모듈이 스스로 서브탭을 가진 경우(연구과제 도우미) 그 탭을 연다 */
  function setViewTab(view, tab, redraw) {
    var mod = window.HubViews[view];
    if (!mod || typeof mod.setTab !== 'function') return false;
    mod.setTab(tab, redraw !== false);
    return true;
  }
  function routeProjectsTab(tab) {
    setViewTab('projects', tab, false);
    route('projects', true);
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
    /* 다른 화면에서 연구과제 도우미의 서브 탭을 바로 연다 (홈 · 예전 FAQ 링크) */
    document.addEventListener('click', function (e) {
      var p = e.target.closest ? e.target.closest('[data-ptab]') : null;
      if (!p) return;
      e.preventDefault();
      routeProjectsTab(p.getAttribute('data-ptab'));
    });
    /* 통합 메뉴 안의 서브 탭 : 예전 주소 키로 이동 (#/survey, #/lunch …) */
    document.addEventListener('click', function (e) {
      var h = e.target.closest ? e.target.closest('[data-hubgo]') : null;
      if (!h) return;
      e.preventDefault();
      var go = h.getAttribute('data-hubgo');
      if (COMPOSITE[current] && currentTab === ((ALIAS[go] || {}).tab || go)) return;
      route(go, true);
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
          route(currentTab ? currentTab : current, true);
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
      var a = ALIAS[v] || null;
      var c = a ? a.view : v;
      /* 주소가 가리키는 서브탭(주소에 탭이 없으면 통합 메뉴의 기본 탭)과 지금 화면이 같으면 그대로 둔다.
         예: #/ax-tasks 에서 #/ax 로 되돌아가면 기본 탭(overview)으로 전환 */
      var wantTab = a ? a.tab : (COMPOSITE[c] ? COMPOSITE[c].def : '');
      if (c === current && wantTab === currentTab) return;
      route(v, false);
    });

    window.addEventListener('rooms:changed', function () {
      if (current === 'home') { mountView('home'); }
    });
    window.addEventListener('hub:data-changed', function (e) {
      var coll = e && e.detail ? e.detail.collection : '';
      if (current === 'home' && (coll === 'projects' || coll === 'faqs' || coll === 'apps')) mountView('home');
      if (current === 'apps' && coll === 'apps') mountView('apps');
      /* 관리자가 권한을 바꾸면 이번 방문의 역할·상단 표시를 다시 읽는다 */
      if (coll === 'permissions') {
        try { A.refreshSession(); } catch (err) {}
        renderAccount();
        /* 회의실·관리자 화면은 스스로 다시 그리므로 여기서 통째로 다시 붙이지 않는다 */
        if (current !== 'rooms' && current !== 'admin') { mountView(current); showView(current); }
      }
    });
    /* 실태조사·재무회계·발전지표 문서(구글 시트 앱_설정)가 바뀌면 그 화면만 다시 그린다 */
    window.addEventListener('hubdoc:changed', function (e) {
      var key = e && e.detail ? e.detail.key : '';
      if (!key) return;
      if (current === 'planning' && COMPOSITE.planning.tabs.indexOf(key) >= 0) mountView('planning');
      /* 홈 3단 성과관리·오늘의 식사 타일도 같은 자료를 읽으므로 함께 다시 그린다 */
      if (current === 'home' && ['finance', 'survey', 'kpi', 'mealsPlaces', 'mealsLogs'].indexOf(key) >= 0) mountView('home');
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
    if (HIDDEN[v]) { route(v, true); return; }
    var alias = ALIAS[v] || null;
    var canonical = alias ? alias.view : v;
    if (VIEWS.indexOf(canonical) < 0) { v = 'home'; canonical = 'home'; alias = null; }
    if (!A.current() && needsLogin(canonical, alias ? alias.tab : '')) { v = 'home'; canonical = 'home'; alias = null; }
    if (canonical === 'admin' && !A.isAdmin()) { v = 'home'; canonical = 'home'; alias = null; }
    current = canonical;
    currentTab = alias ? alias.tab : (COMPOSITE[canonical] ? COMPOSITE[canonical].def : '');
    /* #/projects-calc 처럼 서브탭 주소로 바로 들어오면 그 탭을 먼저 열어 둔다 */
    if (alias && alias.tab && !COMPOSITE[canonical]) setViewTab(canonical, alias.tab, false);
    mountView(canonical);
    showView(canonical);
  }

  window.HubNav = {
    go: function (view) { route(view, true); },
    projectsTab: function (tab) { routeProjectsTab(tab); },
    openLogin: openLogin,
    currentView: function () { return current; },
    currentTab: function () { return currentTab; }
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
    currentTab: function () { return currentTab; },
    mountView: mountView,
    openLogin: openLogin
  };
})();
