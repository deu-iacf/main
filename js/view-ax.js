/* =========================================================
   AX 혁신 — DEU AX Portal 통합 화면
   ---------------------------------------------------------
   · 상단 6번째 메뉴('AX 혁신', #/ax)로 들어오며 5개 서브탭을 씁니다.
     종합현황(overview) · 부서별 자동화 과제(tasks) · 개발 진행률(dev) ·
     AX 성과지표(metrics) · 13주 로드맵(roadmap)
   · 화면의 모든 수치는 다음 세 가지 실제 값만 사용합니다.
       1) WORKSPACE 실제 저장소(HubStore · HubDocs · config)에서 지금 집계한
          실시간 건수
       2) 실제로 구현·배포되어 운영 중인 WORKSPACE 모듈
       3) 사용자가 직접 등록한 과제·시스템·지표·로드맵
     샘플·가정 수치는 두지 않으며, 값이 없는 항목은 미측정 · 목표 미설정 · —
     로 표시합니다.
   · 직접 등록하는 내용은 이 브라우저 localStorage(hub:ax:real:v1)에
     저장됩니다. 이전 저장 키(hub:ax:v1)의 샘플 묶음(sim)은 읽지 않습니다.
   ========================================================= */
window.HubViews = window.HubViews || {};

window.HubViews.ax = (function () {
  'use strict';

  var U = window.HubUI;
  var LS_KEY = 'hub:ax:real:v1';
  var OLD_KEY = 'hub:ax:v1';
  var VERSION = 1;

  var DEPTS = ['산학기획팀', '연구지원팀', '재무회계팀', '공통'];
  var STAGES = [
    { id: 'discover', label: '발굴' },
    { id: 'design', label: '설계' },
    { id: 'dev', label: '개발' },
    { id: 'test', label: '시험' },
    { id: 'apply', label: '적용' }
  ];
  var ROAD_STATUS = [
    { id: 'done', label: '완료' },
    { id: 'doing', label: '진행' },
    { id: 'delayed', label: '지연' },
    { id: 'todo', label: '예정' }
  ];
  var METRIC_GROUPS = ['효율', '품질', '활용'];
  var TABS = [
    { id: 'overview', label: '종합현황', icon: '📊' },
    { id: 'tasks', label: '부서별 자동화 과제', icon: '🗂️' },
    { id: 'dev', label: '개발 진행률', icon: '🛠️' },
    { id: 'metrics', label: 'AX 성과지표', icon: '🎯' },
    { id: 'roadmap', label: '13주 로드맵', icon: '🗓️' }
  ];
  var TOTAL_WEEKS = 13;

  /* ---------------- 실제로 배포되어 운영 중인 WORKSPACE 모듈 ----------------
     2026-12-27 기준 web-hub 코드로 확인한 화면들이며, 각 카드의 수치는 모두
     화면을 그릴 때마다 실제 저장소에서 다시 집계합니다. */
  var LIVE_SYSTEMS = [
    {
      id: 'live-projects', name: '사업 공고 분석 보드', dept: '산학기획팀', builtin: true, live: true,
      href: '#/projects', linkLabel: '공모 목록 보기', statKey: 'projects',
      desc: '연구과제 도우미 > 공모 목록. 공모를 매일 아침 자동 수집·게시하고 유형·기관 필터와 전체 목록 보기를 제공합니다.',
      p: { req: 100, design: 100, dev: 100, test: 100, deploy: 100 }
    },
    {
      id: 'live-projects-guide', name: '연구과제 실무 기준', dept: '연구지원팀', builtin: true, live: true,
      href: '#/projects', linkLabel: '연구과제 도우미 열기', statKey: 'guide',
      desc: '연구과제 도우미 > 집행·정산 기준 · 협약·변경·정산 · 연구과제(사업) 수주 현황 · 간이 계산기. 규정 별표와 단계별 서류·결재선을 정리했습니다.',
      p: { req: 100, design: 100, dev: 100, test: 100, deploy: 100 }
    },
    {
      id: 'live-planning', name: '산학협력단 성과관리', dept: '산학기획팀', builtin: true, live: true,
      href: '#/planning', linkLabel: '성과관리 열기', statKey: 'planning',
      desc: '산학협력실태조사 · 산학협력단 재무제표 · 중장기 발전과제 성과지표 3개 탭을 운영합니다.',
      p: { req: 100, design: 100, dev: 100, test: 100, deploy: 100 }
    },
    {
      id: 'live-forms', name: '서식·규정 자료실', dept: '공통', builtin: true, live: true,
      href: '#/forms', linkLabel: '서식·규정 열기', statKey: 'forms',
      desc: '연구비·정산·입찰·가족회사 서식과 규정·지침·매뉴얼을 한곳에서 검색합니다.',
      p: { req: 100, design: 100, dev: 100, test: 100, deploy: 100 }
    },
    {
      id: 'live-rooms', name: '회의실 예약 시스템', dept: '공통', builtin: true, live: true,
      href: '#/rooms', linkLabel: '회의실 예약 열기', statKey: 'rooms',
      desc: '8층 회의실 · 7층 화상회의실. 30분 단위 신청·취소·관리자 승인·반려·차단을 처리합니다.',
      p: { req: 100, design: 100, dev: 100, test: 100, deploy: 100 }
    },
    {
      id: 'live-apps', name: '앱스 · 오늘의 식사', dept: '공통', builtin: true, live: true,
      href: '#/meals', linkLabel: '오늘의 식사 열기', statKey: 'apps',
      desc: '동의대 주변 맛집 검색·룰렛·식사 기록과 행운권 추첨, 업무 지원 앱을 모았습니다.',
      p: { req: 100, design: 100, dev: 100, test: 100, deploy: 100 }
    },
    {
      id: 'live-family', name: '가족회사', dept: '산학기획팀', builtin: true, live: true,
      href: '#/family', linkLabel: '가족회사 열기', statKey: 'family',
      desc: '동의대학교와 기술·인력·장비를 함께 쓰는 기업 네트워크 화면입니다.',
      p: { req: 100, design: 100, dev: 100, test: 100, deploy: 100 }
    },
    {
      id: 'live-search', name: '통합 검색 (Ctrl+K)', dept: '공통', builtin: true, live: true,
      action: 'search', linkLabel: '통합 검색 열기', statKey: 'search',
      desc: '공모 목록·서식·규정·FAQ·맛집·가족회사·앱스·AX 항목을 한 번에 찾습니다. Ctrl+K(맥은 ⌘K)로도 열립니다.',
      p: { req: 100, design: 100, dev: 100, test: 100, deploy: 100 }
    },
    {
      id: 'live-admin', name: '관리자 콘솔 · 권한 관리', dept: '공통', builtin: true, live: true,
      href: '#/admin', linkLabel: '관리자 콘솔 열기', statKey: 'admin',
      desc: '@g.deu.ac.kr 관리자 로그인 전용. 회의실·공모·서식·성과관리·가족회사·앱스·공지 권한을 계정별로 부여합니다.',
      p: { req: 100, design: 100, dev: 100, test: 100, deploy: 100 }
    }
  ];

  var rootEl = null;
  var currentTab = 'overview';
  var draggedId = null;
  var state = null;
  var liveCache = null;
  var dataBound = false;

  /* ---------------- 작은 도우미 ---------------- */
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function n(v) {
    var x = Number(String(v == null ? '' : v).replace(/,/g, ''));
    return isFinite(x) ? x : 0;
  }
  function numOrNull(v) {
    if (v === null || v === undefined) return null;
    var s = String(v).replace(/,/g, '').trim();
    if (s === '') return null;
    var x = Number(s);
    return isFinite(x) ? x : null;
  }
  function hasValue(v) { return v !== null && v !== undefined && String(v).trim() !== ''; }
  function fmt1(v) {
    if (v == null || !isFinite(v)) return '0.0';
    return (Math.round(v * 10) / 10).toFixed(1);
  }
  function fmtVal(v) {
    if (v == null || v === '') return '';
    return String(Math.round(n(v) * 100) / 100);
  }
  function clampPct(v) { return Math.max(0, Math.min(100, n(v))); }
  function sum(arr) { var s = 0; for (var i = 0; i < arr.length; i++) s += arr[i]; return s; }
  function mean(arr) { return arr.length ? sum(arr) / arr.length : 0; }
  function sel(v, cur) { return String(v) === String(cur) ? ' selected' : ''; }
  function esc(s) { return U.esc(s); }
  function newId(prefix) {
    var t = (new Date()).getTime().toString(36);
    var r = Math.floor(Math.random() * 1296).toString(36);
    while (r.length < 2) r = '0' + r;
    return prefix + t + r;
  }
  function findById(arr, id) {
    for (var i = 0; i < arr.length; i++) if (arr[i] && arr[i].id === id) return arr[i];
    return null;
  }
  function stageInfo(id) {
    for (var i = 0; i < STAGES.length; i++) if (STAGES[i].id === id) return STAGES[i];
    return STAGES[0];
  }
  function roadInfo(id) {
    for (var i = 0; i < ROAD_STATUS.length; i++) if (ROAD_STATUS[i].id === id) return ROAD_STATUS[i];
    return ROAD_STATUS[0];
  }

  /* ---------------- 실제 저장소에서 실시간 집계 ---------------- */
  function storeList(coll) {
    try {
      if (window.HubStore && typeof window.HubStore.list === 'function') return window.HubStore.list(coll) || [];
    } catch (e) {}
    return [];
  }
  function docPlaces() {
    try {
      if (window.HubDocs && typeof window.HubDocs.open === 'function') {
        var d = window.HubDocs.open('mealsPlaces');
        if (d && Array.isArray(d.places)) return d.places;
      }
    } catch (e) {}
    return [];
  }
  function liveCounts() {
    if (liveCache) return liveCache;
    var cfg = window.WEB_HUB_CONFIG || {};
    var projects = storeList('projects');
    var companies = storeList('companies');
    var rooms = Array.isArray(cfg.ROOMS) ? cfg.ROOMS : [];
    liveCache = {
      projects: projects.length,
      projectLabel: (cfg.PROJECT_INFO && cfg.PROJECT_INFO.label) || '',
      forms: storeList('forms').length,
      faqs: storeList('faqs').length,
      companies: companies.length,
      companiesSample: companies.filter(function (c) { return c && c.sample; }).length,
      apps: storeList('apps').length,
      places: docPlaces().length,
      rooms: rooms.length,
      roomNames: rooms.map(function (r) { return (r.name || r.id || '회의실') + (r.capacity ? ' ' + r.capacity + '명' : ''); }).join(' · '),
      permCount: (window.HubAuth && window.HubAuth.PERM_KEYS && window.HubAuth.PERM_KEYS.length) || 0,
      today: todayStr()
    };
    return liveCache;
  }
  function liveStatText(s) {
    var L = liveCounts();
    switch (s.statKey) {
      case 'projects':
        return '연구과제 도우미 > 공모 목록 ' + L.projects + '건과 연계 운영 중' + (L.projectLabel ? ' (' + L.projectLabel + ')' : '');
      case 'guide':
        return '공모 목록 ' + L.projects + '건 · 자주 묻는 질문 ' + L.faqs + '건과 함께 운영 중';
      case 'planning':
        return '산학협력실태조사 · 산학협력단 재무제표 · 중장기 발전과제 성과지표 3개 탭 운영 중';
      case 'forms':
        return '서식·규정 자료 ' + L.forms + '건 게시 중';
      case 'rooms':
        return '회의실 ' + L.rooms + '실 운영 중' + (L.roomNames ? ' (' + L.roomNames + ')' : '');
      case 'apps':
        return '주변 맛집 ' + L.places + '곳 · 앱스 등록 ' + L.apps + '개';
      case 'family':
        return '가족회사 등록 ' + L.companies + '개사' + (L.companiesSample ? ' (예시 등록분 ' + L.companiesSample + '개사)' : '');
      case 'search':
        return '공모·서식·FAQ·맛집·가족회사·앱스·AX 항목을 한 화면에서 검색';
      case 'admin':
        return (L.permCount ? '권한 관리 ' + L.permCount + '개 영역' : '권한 관리') + ' · 관리자 로그인 전용';
    }
    return '';
  }

  /* ---------------- 상태 불러오기·저장 (직접 등록분만) ---------------- */
  function freshState() {
    return { version: VERSION, scope: 'all', dept: 'all', taskView: 'board', query: {}, tasks: [], systems: [], metrics: [], roadmap: [] };
  }
  function pickArrays(dst, src) {
    if (!src || typeof src !== 'object') return 0;
    var c = 0;
    ['tasks', 'systems', 'metrics', 'roadmap'].forEach(function (k) {
      if (Array.isArray(src[k])) { dst[k] = src[k]; c += src[k].length; }
    });
    return c;
  }
  function loadState() {
    if (state) return state;
    var def = freshState();
    var migrated = false;
    try {
      var raw = window.localStorage ? window.localStorage.getItem(LS_KEY) : null;
      if (raw) {
        var s = JSON.parse(raw);
        if (s && typeof s === 'object') {
          if (s.scope === 'plan' || s.scope === 'all') def.scope = s.scope;
          if (s.dept === 'all' || DEPTS.indexOf(s.dept) >= 0) def.dept = s.dept;
          if (s.taskView === 'table' || s.taskView === 'board') def.taskView = s.taskView;
          pickArrays(def, s);
        }
      } else {
        /* 이전 키에 사용자가 직접 등록한 실제 계획(real)만 옮깁니다.
           이전 키의 샘플 묶음(sim)은 읽지 않습니다. */
        var oldRaw = window.localStorage ? window.localStorage.getItem(OLD_KEY) : null;
        if (oldRaw) {
          var o = JSON.parse(oldRaw);
          if (o && o.real && typeof o.real === 'object') migrated = pickArrays(def, o.real) > 0;
        }
      }
    } catch (e) { /* localStorage를 못 쓰면 빈 상태로 동작 */ }
    if (def.scope === 'plan' && def.dept !== 'all' && !availableDept(def.dept)) def.dept = 'all';
    state = def;
    if (migrated) saveState();
    return state;
  }
  function saveState() {
    if (!state) return;
    try {
      if (window.localStorage) {
        window.localStorage.setItem(LS_KEY, JSON.stringify({
          version: VERSION, scope: state.scope, dept: state.dept, taskView: state.taskView,
          tasks: state.tasks, systems: state.systems, metrics: state.metrics, roadmap: state.roadmap
        }));
      }
    } catch (e) {}
  }
  function data() { return loadState(); }
  function allSystems() {
    var out = LIVE_SYSTEMS.slice();
    var user = loadState().systems;
    for (var i = 0; i < user.length; i++) out.push(user[i]);
    return out;
  }

  /* ---------------- 범위·필터 ---------------- */
  function availableDept(d) {
    var st = loadState();
    return st.scope !== 'plan' || d === '산학기획팀' || d === '공통';
  }
  function scopeOnly(rec) {
    if (!rec) return false;
    if (!availableDept(rec.dept)) return false;
    return true;
  }
  function inScope(rec) {
    var st = loadState();
    if (!scopeOnly(rec)) return false;
    if (st.dept !== 'all' && rec.dept !== st.dept) return false;
    return true;
  }
  function scopeText() {
    var st = loadState();
    if (st.dept !== 'all') return st.dept + (st.scope === 'plan' ? ' (기획팀 한정)' : '') + ' 기준';
    return st.scope === 'plan' ? '산학기획팀 한정(공통 포함) 기준' : '산학협력단 전체 기준';
  }
  function qTokens(tab) {
    var st = loadState();
    var q = st.query && st.query[tab] ? String(st.query[tab]) : '';
    return q.toLowerCase().split(/\s+/).filter(Boolean);
  }
  function qText(tab) {
    var st = loadState();
    return st.query && st.query[tab] ? String(st.query[tab]) : '';
  }
  function hit(tokens, parts) {
    if (!tokens.length) return true;
    var h = parts.join(' ').toLowerCase();
    for (var i = 0; i < tokens.length; i++) if (h.indexOf(tokens[i]) < 0) return false;
    return true;
  }

  /* ---------------- 계산 ---------------- */
  function sysScore(p) {
    if (!p) return 0;
    return (clampPct(p.req) * 10 + clampPct(p.design) * 20 + clampPct(p.dev) * 40 + clampPct(p.test) * 20 + clampPct(p.deploy) * 10) / 100;
  }
  function sysStatus(score) {
    if (score >= 100) return { cls: 'done', label: '배포 완료' };
    if (score >= 70) return { cls: 'test', label: '시험 중' };
    if (score > 0) return { cls: 'doing', label: '진행 중' };
    return { cls: 'idle', label: '발굴' };
  }
  function latestMeasured(m) {
    if (!m) return null;
    if (hasValue(m.mar)) return n(m.mar);
    if (hasValue(m.feb)) return n(m.feb);
    if (hasValue(m.jan)) return n(m.jan);
    return null;
  }
  function latestMonthLabel(m) {
    if (!m) return '';
    if (hasValue(m.mar)) return '3월';
    if (hasValue(m.feb)) return '2월';
    if (hasValue(m.jan)) return '1월';
    return '';
  }
  function metricRate(m) {
    var v = latestMeasured(m), t = n(m.target);
    if (v == null || t <= 0) return null;
    return v / t * 100;
  }
  function devAverage() {
    var list = allSystems().filter(inScope);
    return mean(list.map(function (s) { return sysScore(s.p); }));
  }
  function projectCount() {
    try {
      if (window.HubStore && typeof window.HubStore.list === 'function') return window.HubStore.list('projects').length;
    } catch (e) {}
    return 0;
  }

  /* 실시간 운영 지표 — WORKSPACE 실제 저장소에서 지금 집계한 값. 목표가 없으므로
     목표 미설정 · 달성률 — 로 둔다. */
  function liveMetrics() {
    var L = liveCounts();
    return [
      { id: 'lm-projects', name: '공모 목록 등록 건수', desc: '연구과제 도우미 > 공모 목록에 게시된 공모 수 (매일 아침 자동 갱신)', dept: '산학기획팀', value: L.projects, unit: '건', href: '#/projects', linkLabel: '공모 목록 보기' },
      { id: 'lm-forms', name: '서식·규정 자료 건수', desc: '서식·규정 화면에 게시된 규정·지침·매뉴얼·서식 수', dept: '공통', value: L.forms, unit: '건', href: '#/forms', linkLabel: '서식·규정 보기' },
      { id: 'lm-faqs', name: 'FAQ 등록 건수', desc: '연구과제 도우미 > 자주 묻는 질문에 등록된 질문 수', dept: '공통', value: L.faqs, unit: '건', href: '#/projects', linkLabel: '연구과제 도우미 보기' },
      { id: 'lm-places', name: '주변 맛집 등록 수', desc: '오늘의 식사에 등록된 동의대 주변 식당 수', dept: '공통', value: L.places, unit: '곳', href: '#/meals', linkLabel: '오늘의 식사 보기' },
      { id: 'lm-rooms', name: '운영 회의실 수', desc: '회의실 예약 화면에 등록된 회의실 수', dept: '공통', value: L.rooms, unit: '실', href: '#/rooms', linkLabel: '회의실 예약 보기' },
      { id: 'lm-companies', name: '가족회사 등록 건수', desc: '가족회사 화면에 등록된 기업 수' + (L.companiesSample ? ' (예시 등록분 ' + L.companiesSample + '개사)' : ''), dept: '산학기획팀', value: L.companies, unit: '개사', href: '#/family', linkLabel: '가족회사 보기' },
      { id: 'lm-apps', name: '앱스 등록 수', desc: '앱스 화면에 등록된 업무 지원 앱 수', dept: '공통', value: L.apps, unit: '개', href: '#/apps', linkLabel: '앱스 보기' },
      { id: 'lm-modules', name: '운영 중인 모듈 수', desc: 'WORKSPACE에 배포되어 가동 중인 화면(운영 모듈) 수', dept: '공통', value: LIVE_SYSTEMS.length, unit: '개', href: '#/ax', linkLabel: '개발 진행률 보기' }
    ];
  }

  function calc() {
    var st = loadState();
    var L = liveCounts();
    var systems = allSystems().filter(inScope);
    var tasks = st.tasks.filter(inScope);
    var metrics = st.metrics.filter(inScope);
    var road = st.roadmap.filter(inScope);
    var liveSys = systems.filter(function (s) { return !!s.builtin; });
    var userSys = systems.filter(function (s) { return !s.builtin; });
    var deployed = systems.filter(function (s) { return sysScore(s.p) >= 100; });
    var devAvg = mean(systems.map(function (s) { return sysScore(s.p); }));
    var applied = tasks.filter(function (t) { return t.stage === 'apply'; });
    var appliedHoursTasks = applied.filter(function (t) { return hasValue(t.hours); });
    var appliedHours = sum(appliedHoursTasks.map(function (t) { return n(t.hours); }));
    var rates = metrics.map(metricRate).filter(function (r) { return r != null; });
    var delayed = road.filter(function (r) { return r.status === 'delayed'; });
    return {
      live: L,
      systems: systems, liveSys: liveSys, userSys: userSys, deployed: deployed, totalSystems: systems.length,
      tasks: tasks, metrics: metrics, road: road,
      devAvg: devAvg,
      appliedCount: applied.length, appliedHours: appliedHours, appliedHoursTasks: appliedHoursTasks.length,
      measuredCount: rates.length, metricAvg: rates.length ? sum(rates) / rates.length : 0,
      delayed: delayed,
      liveMetricCount: liveMetrics().length,
      registeredCount: st.tasks.length + st.systems.length + st.metrics.length + st.roadmap.length
    };
  }

  function headline(c) {
    if (c.delayed.length) return '지연 과업 ' + c.delayed.length + '건을 먼저 처리해야 합니다';
    return '운영 중인 모듈 ' + c.liveSys.length + '개 · 실시간 공모 ' + c.live.projects + '건 기준입니다';
  }

  /* ---------------- CSV 내려받기 ---------------- */
  function csvCell(v) {
    var s = (v == null) ? '' : String(v);
    if (/[",\r\n]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"';
    return s;
  }
  function downloadCsv(name, rows) {
    var csv = '\uFEFF' + rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n');
    var blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      try { URL.revokeObjectURL(url); } catch (e) {}
      if (a.parentNode) a.parentNode.removeChild(a);
    }, 600);
  }

  /* ---------------- 공통 상단 ---------------- */
  function pageHeadHtml() {
    return '<div class="pageHead">' +
      '<div class="pageHeadTop"><h1 class="pageTitle">AX 혁신</h1><p class="eyebrow">AX PORTAL</p></div>' +
      '<p class="pageSub">부서별 자동화 과제, 개발 진행률, 성과지표, 13주 로드맵을 WORKSPACE의 실제 운영 데이터와 직접 등록한 내용만으로 보여 줍니다.</p>' +
      '</div>';
  }

  function controlBarHtml() {
    var st = loadState();
    var depts = DEPTS.filter(availableDept);
    var opts = '<option value="all"' + sel('all', st.dept) + '>전체 부서</option>' +
      depts.map(function (d) { return '<option value="' + esc(d) + '"' + sel(d, st.dept) + '>' + esc(d) + '</option>'; }).join('');
    return '<div class="axCtrl" role="group" aria-label="AX 혁신 공통 설정">' +
      '<label class="axCtrlField"><span class="axCtrlLbl">부서</span>' +
      '<select class="axSelect" data-ax-dept aria-label="부서 필터">' + opts + '</select></label>' +
      '<div class="axCtrlField"><span class="axCtrlLbl">범위</span>' +
      '<div class="axSeg" role="group" aria-label="범위 선택">' +
      '<button type="button" class="' + (st.scope === 'all' ? 'on' : '') + '" data-ax-scope="all" aria-pressed="' + (st.scope === 'all' ? 'true' : 'false') + '">통합</button>' +
      '<button type="button" class="' + (st.scope === 'plan' ? 'on' : '') + '" data-ax-scope="plan" aria-pressed="' + (st.scope === 'plan' ? 'true' : 'false') + '">기획팀 한정</button>' +
      '</div></div>' +
      '<span class="axCtrlHint">기획팀 한정 = 산학기획팀 + 공통</span>' +
      '</div>';
  }

  function bannerHtml() {
    return '<div class="axBanner real" role="note"><span class="axBannerIco" aria-hidden="true">✅</span><span>' +
      '<b>실제 운영 데이터 기준</b> — 공모 목록·서식·규정·FAQ·가족회사·맛집·회의실·앱스는 WORKSPACE 실시간 저장소에서 집계하고, ' +
      '자동화 과제·개발 시스템·성과지표·로드맵은 이 브라우저에 직접 등록한 내용만 표시합니다. 값을 입력하지 않은 항목은 미측정 · —로 둡니다.</span></div>';
  }

  function tabsHtml(active) {
    var out = [];
    for (var i = 0; i < TABS.length; i++) {
      var t = TABS[i], on = t.id === active;
      out.push('<button class="seg' + (on ? ' on' : '') + '" type="button" role="tab" id="axTab-' + t.id + '" data-axtab="' + t.id + '"' +
        ' aria-selected="' + (on ? 'true' : 'false') + '" aria-controls="axPane-' + t.id + '">' +
        '<span class="tIcon" aria-hidden="true">' + t.icon + '</span>' + esc(t.label) + '</button>');
    }
    return '<div class="segTabs2 hubTabs axTabs" role="tablist" aria-label="AX 혁신 탭">' + out.join('') + '</div>';
  }

  function queryNoteHtml(tab) {
    var q = qText(tab);
    if (!q) return '';
    return '<div class="axQueryNote"><span aria-hidden="true">🔎</span><span><b>“' + esc(q) + '”</b> 검색 결과만 표시하고 있습니다.</span>' +
      '<button class="miniBtn" type="button" data-ax-clearq="' + esc(tab) + '">검색 해제</button></div>';
  }

  function barHtml(pct, planPct, extraClass) {
    var w = Math.max(0, Math.min(100, pct)).toFixed(1);
    var h = '<div class="axBar' + (extraClass ? ' ' + extraClass : '') + '" role="img" aria-label="' + fmt1(pct) + '%">' +
      '<i style="width:' + w + '%"></i>';
    if (planPct != null) h += '<b style="left:' + Math.max(0, Math.min(100, planPct)).toFixed(1) + '%" title="계획 ' + fmt1(planPct) + '%"></b>';
    h += '</div>';
    return h;
  }

  /* ---------------- 1. 종합현황 ---------------- */
  function overviewHtml(c) {
    var st = loadState();
    var head = headline(c);
    var L = c.live;

    var kpis = [
      {
        cls: 'primary', label: '운영 중인 시스템',
        val: c.deployed.length + '<i> / ' + c.totalSystems + '개</i>',
        bar: barHtml(c.totalSystems ? c.deployed.length / c.totalSystems * 100 : 0, null),
        sub: c.totalSystems ? ('배포 완료 ' + c.deployed.length + '개 · 추진 중 ' + (c.totalSystems - c.deployed.length) + '개') : '등록된 시스템 없음',
        hint: '현재 범위의 WORKSPACE 운영 모듈 ' + c.liveSys.length + '개 + 직접 등록 시스템 ' + c.userSys.length + '개'
      },
      {
        cls: '', label: '개발 진행률',
        val: fmt1(c.devAvg) + '<i>%</i>',
        bar: barHtml(c.devAvg, null),
        sub: c.totalSystems + '개 시스템 가중 평균',
        hint: '요구정의 10 · 설계 20 · 개발 40 · 시험 20 · 배포 10 비중'
      },
      {
        cls: '', label: '자동화 과제',
        val: c.tasks.length + '<i>건</i>',
        bar: barHtml(c.tasks.length ? c.appliedCount / c.tasks.length * 100 : 0, null),
        sub: c.tasks.length ? ('적용 완료 ' + c.appliedCount + '건') : '등록된 과제 없음',
        hint: c.appliedHoursTasks ? ('적용 과제 절감시간 합계 ' + fmt1(c.appliedHours) + '시간/월') : '월 절감시간 미측정'
      },
      {
        cls: '', label: '성과지표',
        val: c.measuredCount ? (fmt1(c.metricAvg) + '<i>%</i>') : '미측정',
        bar: barHtml(c.measuredCount ? c.metricAvg : 0, null),
        sub: '측정 ' + c.measuredCount + ' / 등록 ' + c.metrics.length + '개 지표',
        hint: '직접 등록 지표의 평균 달성률(측정값 ÷ 목표) · 실시간 운영 지표 ' + c.liveMetricCount + '건 별도'
      },
      {
        cls: 'kpiDelay' + (c.delayed.length ? ' danger' : ''), label: '지연 과업',
        val: c.delayed.length + '<i>건</i>',
        bar: '',
        sub: c.delayed.length ? '먼저 처리 필요' : '지연 과업 없음',
        hint: '13주 로드맵 기준'
      }
    ];
    var kpiHtml = kpis.map(function (k) {
      return '<article class="axKpi card ' + k.cls + '">' +
        '<p class="axKpiLbl">' + k.label + '</p>' +
        '<p class="axKpiVal">' + k.val + '</p>' +
        (k.bar ? '<div class="axKpiBar">' + k.bar + '</div>' : '') +
        '<p class="axKpiSub">' + esc(k.sub) + '</p>' +
        '<p class="axKpiHint">' + esc(k.hint) + '</p>' +
        '</article>';
    }).join('');

    var html = '';
    html += '<section class="axHero card">' +
      '<div class="axHeroMain">' +
      '<p class="axHeroWeek">실제 운영 데이터 · 실시간 집계</p>' +
      '<h2 class="axHeroTitle">' + esc(head) + '</h2>' +
      '<p class="axHeroSub">' + esc(scopeText() + ' · ' + L.today + ' 기준' + (L.projectLabel ? ' · 공모 ' + L.projectLabel : '')) + '</p>' +
      '</div>' +
      '<div class="axHeroActions">' +
      '<button class="btn primary" type="button" data-ax-csv="report">⬇ CSV 보고서 내려받기</button>' +
      '</div>' +
      '</section>';

    html += '<section class="axKpiGrid" aria-label="핵심 지표 5종">' + kpiHtml + '</section>';

    if (!c.registeredCount) {
      html += U.empty('📝', '직접 등록한 AX 자동화 계획이 없습니다', '위 지표는 실제 운영 중인 WORKSPACE 데이터로 집계했습니다. 부서별 자동화 과제·개발 시스템·성과지표·13주 로드맵에서 + 등록으로 추진 내용을 추가하면 바로 반영됩니다.') +
        '<div class="axQuickRow">' +
        '<button class="btn sm primary" type="button" data-axtab="tasks">부서별 자동화 과제로 가기</button>' +
        '<button class="btn sm" type="button" data-axtab="dev">개발 진행률로 가기</button>' +
        '<button class="btn sm" type="button" data-axtab="metrics">AX 성과지표로 가기</button>' +
        '<button class="btn sm" type="button" data-axtab="roadmap">13주 로드맵으로 가기</button>' +
        '</div>';
    }

    if (c.delayed.length) {
      html += '<section class="axDelayBox" aria-label="지연 과업">' +
        '<p class="axDelayTitle"><span aria-hidden="true">⚠️</span> 지연 과업 ' + c.delayed.length + '건 — 먼저 처리해야 합니다</p>' +
        '<ul class="axDelayList">' +
        c.delayed.map(function (r) {
          return '<li><b>' + esc(r.title) + '</b><span>' + esc(r.week + '주차 · ' + r.dept + ' · 담당 구분 ' + (r.ownerType || '부서') + ' · 목표일 ' + (r.due || '—')) + '</span></li>';
        }).join('') +
        '</ul>' +
        '<div class="axDelayActions"><button class="btn sm" type="button" data-axtab="roadmap">13주 로드맵에서 처리하기</button></div>' +
        '</section>';
    }

    html += moduleTableHtml(c);
    var ds = deptSummaryHtml();
    if (ds) html += ds;

    return html;
  }

  /* 현재 운영 중인 WORKSPACE 모듈 현황 — 전부 실시간 집계 */
  function moduleTableHtml(c) {
    var L = c.live;
    var userSysCount = c.userSys.length;
    var rows = [
      { name: '연구과제 도우미 · 공모 목록', what: '공모 목록 (매일 아침 자동 갱신)', data: '공모 ' + L.projects + '건' + (L.projectLabel ? ' · ' + L.projectLabel : ''), href: '#/projects', link: '공모 목록' },
      { name: '연구과제 도우미 · 자주 묻는 질문', what: 'FAQ', data: 'FAQ ' + L.faqs + '건', href: '#/projects', link: '열기' },
      { name: '서식·규정', what: '규정 · 지침 · 매뉴얼 · 서식', data: '자료 ' + L.forms + '건', href: '#/forms', link: '열기' },
      { name: '성과관리', what: '산학협력실태조사 · 재무제표 · 중장기 성과지표', data: '3개 탭 운영 중', href: '#/planning', link: '열기' },
      { name: '회의실 예약', what: L.roomNames || '회의실', data: '회의실 ' + L.rooms + '실', href: '#/rooms', link: '열기' },
      { name: '오늘의 식사', what: '맛집 검색 · 룰렛 · 식사 기록', data: '맛집 ' + L.places + '곳', href: '#/meals', link: '열기' },
      { name: '가족회사', what: '기업 네트워크', data: '등록 ' + L.companies + '개사' + (L.companiesSample ? ' (예시 등록분 ' + L.companiesSample + '개사)' : ''), href: '#/family', link: '열기' },
      { name: '앱스', what: '오늘의 식사 · 행운권 추첨 · 업무 지원 앱', data: '앱 ' + L.apps + '개', href: '#/apps', link: '열기' },
      { name: 'AX 혁신 (직접 등록)', what: '자동화 과제 · 개발 시스템 · 성과지표 · 로드맵', data: '과제 ' + c.tasks.length + ' · 시스템 ' + userSysCount + ' · 지표 ' + c.metrics.length + ' · 로드맵 ' + c.road.length + '건', href: '#/ax', link: '열기' }
    ];
    var body = rows.map(function (r) {
      return '<tr>' +
        '<th scope="row">' + esc(r.name) + '</th>' +
        '<td>' + esc(r.what) + '</td>' +
        '<td class="nowrap">' + esc(r.data) + '</td>' +
        '<td class="nowrap"><a class="axModLink" href="' + esc(r.href) + '">' + esc(r.link) + ' →</a></td>' +
        '</tr>';
    }).join('');
    return '<section class="axSec" aria-label="WORKSPACE 운영 모듈 현황">' +
      '<div class="secHead"><h2>WORKSPACE 운영 모듈 현황</h2><span class="count">실시간 집계 · 전체 기준 · ' + L.today + '</span></div>' +
      '<div class="axTblWrap"><table class="axTable axModTable">' +
      '<thead><tr><th>모듈</th><th>제공 기능</th><th>실시간 데이터</th><th>바로가기</th></tr></thead>' +
      '<tbody>' + body + '</tbody></table></div></section>';
  }

  function deptSummaryHtml() {
    var st = loadState();
    var list = st.dept !== 'all' ? [st.dept] : DEPTS.filter(availableDept);
    var rows = [];
    list.forEach(function (dept) {
      var tasks = st.tasks.filter(function (t) { return t.dept === dept && scopeOnly(t); });
      var userSys = st.systems.filter(function (s) { return s.dept === dept && scopeOnly(s); });
      var road = st.roadmap.filter(function (r) { return r.dept === dept && scopeOnly(r); });
      if (!tasks.length && !userSys.length && !road.length) return;
      var applied = tasks.filter(function (t) { return t.stage === 'apply'; });
      var hKnown = applied.filter(function (t) { return hasValue(t.hours); });
      var hours = sum(hKnown.map(function (t) { return n(t.hours); }));
      var delayed = road.filter(function (r) { return r.status === 'delayed'; }).length;
      rows.push('<tr>' +
        '<th scope="row">' + esc(dept) + '</th>' +
        '<td>' + tasks.length + '건</td>' +
        '<td>' + applied.length + '건</td>' +
        '<td>' + (hKnown.length ? fmt1(hours) + '시간/월' : '—') + '</td>' +
        '<td>' + userSys.length + '개</td>' +
        '<td>' + (delayed ? '<span class="axBadge delayed">' + delayed + '건</span>' : '0건') + '</td>' +
        '</tr>');
    });
    if (!rows.length) return '';
    return '<section class="axSec" aria-label="부서별 현황">' +
      '<div class="secHead"><h2>부서별 현황</h2><span class="count">' + rows.length + '개 부서 · 직접 등록분</span></div>' +
      '<div class="axTblWrap"><table class="axTable axDeptTable">' +
      '<thead><tr><th>부서</th><th>자동화 과제</th><th>적용 완료</th><th>월 절감시간</th><th>등록 시스템</th><th>지연 과업</th></tr></thead>' +
      '<tbody>' + rows.join('') + '</tbody></table></div></section>';
  }

  /* ---------------- 2. 부서별 자동화 과제 ---------------- */
  function taskCardHtml(t) {
    var hasPri = hasValue(t.priority);
    var hasHours = hasValue(t.hours);
    var stageOpts = STAGES.map(function (s) { return '<option value="' + s.id + '"' + sel(s.id, t.stage) + '>' + s.label + '</option>'; }).join('');
    return '<article class="axCard card" draggable="true" data-ax-card="' + esc(t.id) + '">' +
      '<div class="axCardTop"><span class="axDeptTag">' + esc(t.dept) + '</span>' +
      (hasPri ? '<span class="axPri">우선순위 ' + esc(fmtVal(t.priority)) + '점</span>' : '') + '</div>' +
      '<h4 class="axCardTitle">' + esc(t.title) + '</h4>' +
      (t.desc ? '<p class="axCardDesc">' + esc(t.desc) + '</p>' : '') +
      '<div class="axCardMeta">' + (hasHours ? '<span>⏱ 월 ' + fmt1(n(t.hours)) + '시간</span>' : '<span>⏱ 절감시간 미측정</span>') + (t.due ? '<span>📅 ' + esc(t.due) + '</span>' : '') + '</div>' +
      '<div class="axCardFoot">' +
      '<label class="axStagePick"><span class="srOnly">단계</span>' +
      '<select class="axMiniSelect" data-ax-stage="' + esc(t.id) + '" aria-label="단계 변경">' + stageOpts + '</select></label>' +
      '<span class="axCardBtns"><button class="miniBtn" type="button" data-ax-edit="' + esc(t.id) + '">수정</button>' +
      '<button class="miniBtn danger" type="button" data-ax-del="' + esc(t.id) + '">삭제</button></span>' +
      '</div>' +
      '</article>';
  }

  function taskDisplayList() {
    var tokens = qTokens('tasks');
    return data().tasks.filter(inScope).filter(function (t) {
      return hit(tokens, [t.title, t.desc, t.dept, stageInfo(t.stage).label, t.owner]);
    });
  }

  function tasksHtml(c) {
    var st = loadState();
    var base = data().tasks.filter(function (t) { return scopeOnly(t); });
    var list = taskDisplayList();
    var deptLabel = st.dept === 'all' ? (st.scope === 'plan' ? '산학기획팀·공통' : '전체 부서') : st.dept;
    var desc = base.length
      ? (deptLabel + ' 과제 ' + c.tasks.length + '건입니다. 카드를 끌어 옮기거나 단계를 선택하면 저장됩니다.')
      : '등록된 자동화 과제가 없습니다. + 과제 등록으로 실제 추진 과제를 추가하세요.';

    var chips = [];
    chips.push('<button type="button" class="fChip' + (st.dept === 'all' ? ' on' : '') + '" data-ax-deptchip="all">전체<i>' + base.length + '</i></button>');
    DEPTS.filter(availableDept).forEach(function (d) {
      var cnt = base.filter(function (t) { return t.dept === d; }).length;
      chips.push('<button type="button" class="fChip' + (st.dept === d ? ' on' : '') + '" data-ax-deptchip="' + esc(d) + '">' + esc(d) + '<i>' + cnt + '</i></button>');
    });

    var body;
    if (!list.length) {
      body = U.empty('🗂️', qText('tasks') ? '검색 조건에 맞는 자동화 과제가 없습니다' : '등록된 자동화 과제가 없습니다',
        '+ 과제 등록으로 실제 추진 과제를 추가하세요.');
    } else if (st.taskView === 'table') {
      body = '<div class="axTblWrap"><table class="axTable axTaskTable">' +
        '<thead><tr><th>과제명</th><th>부서</th><th>단계</th><th>우선순위</th><th>월 절감시간</th><th>목표일</th><th>관리</th></tr></thead><tbody>' +
        list.map(function (t) {
          var opts = STAGES.map(function (s) { return '<option value="' + s.id + '"' + sel(s.id, t.stage) + '>' + s.label + '</option>'; }).join('');
          return '<tr>' +
            '<td class="axTTitle"><b>' + esc(t.title) + '</b>' + (t.desc ? '<small>' + esc(t.desc) + '</small>' : '') + '</td>' +
            '<td>' + esc(t.dept) + '</td>' +
            '<td><select class="axMiniSelect" data-ax-stage="' + esc(t.id) + '" aria-label="단계 변경">' + opts + '</select></td>' +
            '<td class="num">' + (hasValue(t.priority) ? esc(fmtVal(t.priority)) + '점' : '—') + '</td>' +
            '<td class="num">' + (hasValue(t.hours) ? fmt1(n(t.hours)) + '시간' : '—') + '</td>' +
            '<td class="nowrap">' + esc(t.due || '—') + '</td>' +
            '<td class="nowrap"><button class="miniBtn" type="button" data-ax-edit="' + esc(t.id) + '">수정</button> ' +
            '<button class="miniBtn danger" type="button" data-ax-del="' + esc(t.id) + '">삭제</button></td>' +
            '</tr>';
        }).join('') +
        '</tbody></table></div>';
    } else {
      var cols = STAGES.map(function (s) {
        var cards = list.filter(function (t) { return t.stage === s.id; });
        return '<section class="axCol" data-ax-col="' + s.id + '" aria-label="' + s.label + ' 단계">' +
          '<header class="axColHead"><span class="axColName">' + s.label + '</span><i class="axColCount">' + cards.length + '</i></header>' +
          '<div class="axColBody" data-ax-drop="' + s.id + '">' +
          (cards.length ? cards.map(taskCardHtml).join('') : '<p class="axColEmpty">카드 없음</p>') +
          '</div></section>';
      }).join('');
      body = '<div class="axBoardWrap"><div class="axBoard">' + cols + '</div></div>' +
        '<p class="axBoardHint">카드를 다른 단계 열로 끌어 옮기거나 카드의 단계 선택을 바꾸면 바로 저장됩니다.</p>';
    }

    return '<div class="axTabHead"><p class="axDesc">' + esc(desc) + '</p></div>' +
      '<div class="axToolbar">' +
      '<div class="viewToggle axViewToggle" role="group" aria-label="보기 방식">' +
      '<button class="fChip mini' + (st.taskView !== 'table' ? ' on' : '') + '" type="button" data-ax-taskview="board" aria-pressed="' + (st.taskView !== 'table' ? 'true' : 'false') + '">보드</button>' +
      '<button class="fChip mini' + (st.taskView === 'table' ? ' on' : '') + '" type="button" data-ax-taskview="table" aria-pressed="' + (st.taskView === 'table' ? 'true' : 'false') + '">표</button>' +
      '</div>' +
      '<button class="btn sm primary" type="button" data-ax-add="task">+ 과제 등록</button>' +
      '<button class="btn sm" type="button" data-ax-csv="tasks">⬇ CSV 내려받기</button>' +
      '</div>' +
      '<div class="filterBar axChips" role="group" aria-label="부서 필터">' + chips.join('') + '</div>' +
      queryNoteHtml('tasks') +
      body;
  }

  /* ---------------- 3. 개발 진행률 ---------------- */
  function sysDisplayList() {
    var tokens = qTokens('dev');
    return allSystems().filter(inScope).filter(function (s) {
      return hit(tokens, [s.name, s.desc, s.dept, s.scope, s.level]);
    });
  }

  function sysCardHtml(s) {
    var score = sysScore(s.p);
    var stt = sysStatus(score);
    var p = s.p || {};
    var isLive = !!s.builtin;
    var fields = [
      { k: 'req', label: '요구정의' },
      { k: 'design', label: '설계' },
      { k: 'dev', label: '개발' },
      { k: 'test', label: '시험' },
      { k: 'deploy', label: '배포' }
    ];
    var inputs;
    if (isLive) {
      inputs = '<div class="axInputs axInputsRo">' + fields.map(function (f) {
        return '<div class="axInputFld"><span>' + f.label + '</span><b>' + Math.round(clampPct(p[f.k])) + '%</b></div>';
      }).join('') + '</div>';
    } else {
      inputs = '<div class="axInputs">' + fields.map(function (f) {
        return '<label class="axInputFld"><span>' + f.label + '(%)</span>' +
          '<input type="number" min="0" max="100" step="1" inputmode="numeric" value="' + Math.round(clampPct(p[f.k])) + '"' +
          ' data-ax-sys="' + esc(s.id) + '" data-ax-field="' + f.k + '" aria-label="' + esc(s.name) + ' ' + f.label + '(%)"></label>';
      }).join('') + '</div>';
    }
    var meta = isLive
      ? esc(s.dept) + ' · WORKSPACE 실제 운영 모듈 · 배포 완료'
      : esc(s.dept) + ' · ' + esc(s.scope || '기본 범위') + ' · 난이도 ' + esc(s.level || '중') + ' · 목표일 ' + esc(s.due || '—');
    var live = '';
    if (isLive) {
      var statTxt = liveStatText(s);
      live = '<p class="axLive"><span aria-hidden="true">🔗</span> ' + esc(statTxt) + ' · ' +
        (s.action === 'search'
          ? '<button class="miniBtn" type="button" data-ax-opensearch>' + esc(s.linkLabel || '통합 검색 열기') + '</button>'
          : '<a href="' + esc(s.href || '#/home') + '">' + esc(s.linkLabel || '열기') + '</a>') +
        '</p>';
    }
    var foot = isLive ? '' : '<div class="axSysFoot"><button class="miniBtn" type="button" data-ax-edit-sys="' + esc(s.id) + '">수정</button>' +
      '<button class="miniBtn danger" type="button" data-ax-del-sys="' + esc(s.id) + '">삭제</button></div>';
    return '<article class="axSys card' + (isLive ? ' builtin' : '') + '" data-ax-syscard="' + esc(s.id) + '">' +
      '<div class="axSysHead">' +
      '<div class="axSysTitle"><h3>' + esc(s.name) + '</h3>' +
      '<p class="axSysMeta">' + meta + '</p></div>' +
      '<span class="axBadge ' + stt.cls + '" data-ax-sysbadge>' + stt.label + '</span>' +
      '</div>' +
      (s.desc ? '<p class="axSysDesc">' + esc(s.desc) + '</p>' : '') +
      live +
      '<div class="axSysProg"><span class="axSysProgLbl">종합 진행률</span>' +
      '<span class="pbar"><i data-ax-sysbar style="width:' + Math.min(100, score).toFixed(1) + '%"></i></span>' +
      '<b data-ax-sysscore>' + fmt1(score) + '%</b></div>' +
      inputs +
      foot +
      '</article>';
  }

  function devHtml(c) {
    var list = sysDisplayList();
    var descHtml = '단계별 진척률을 입력하면 요구정의 10%, 설계 20%, 개발 40%, 시험 20%, 배포 10% 비중으로 합산합니다. 현재 평균은 <b data-ax-devavg>' + fmt1(c.devAvg) + '%</b>입니다. ' +
      'WORKSPACE 운영 모듈 ' + c.liveSys.length + '개는 실제로 배포되어 운영 중(배포 완료 100%)입니다.';
    var body;
    if (!list.length) {
      body = U.empty('🛠️', '조건에 맞는 시스템이 없습니다',
        '+ 시스템 등록으로 추진 중인 시스템을 추가하면 가중 평균과 상태 배지가 자동 계산됩니다.');
    } else {
      body = '<div class="axSysGrid">' + list.map(sysCardHtml).join('') + '</div>';
      if (!c.userSys.length) {
        body += '<p class="axmLiveNote">직접 등록한 추진 시스템은 아직 없습니다. + 시스템 등록으로 추가하면 위 평균에 함께 반영됩니다.</p>';
      }
    }
    return '<div class="axTabHead"><p class="axDesc">' + descHtml + '</p></div>' +
      '<div class="axToolbar">' +
      '<button class="btn sm" type="button" data-ax-csv="dev">⬇ CSV 내려받기</button>' +
      '<button class="btn sm primary" type="button" data-ax-add="system">+ 시스템 등록</button>' +
      '</div>' +
      queryNoteHtml('dev') + body;
  }

  /* ---------------- 4. AX 성과지표 ---------------- */
  function metricDisplayList() {
    var tokens = qTokens('metrics');
    return data().metrics.filter(inScope).filter(function (m) {
      return hit(tokens, [m.name, m.desc, m.group, m.dept]);
    });
  }
  function metricGroups(list) {
    var out = METRIC_GROUPS.slice();
    list.forEach(function (m) { var g = m.group || '기타'; if (out.indexOf(g) < 0) out.push(g); });
    return out;
  }
  function liveMetricCardHtml(m) {
    return '<article class="axmCard card axmLive" data-ax-livemetric="' + esc(m.id) + '">' +
      '<div class="axmHead"><div class="axmTitle"><b>' + esc(m.name) + ' <span class="axBadge doing">실시간</span></b>' +
      (m.desc ? '<p>' + esc(m.desc) + '</p>' : '') + '</div>' +
      '<span class="axmRate none">목표 미설정</span></div>' +
      '<dl class="axmFacts">' +
      '<div><dt>현재값</dt><dd>' + esc(fmtVal(m.value)) + esc(m.unit || '') + '</dd></div>' +
      '<div><dt>목표(안)</dt><dd>미설정</dd></div>' +
      '<div><dt>달성률</dt><dd>—</dd></div>' +
      '<div><dt>집계 기준</dt><dd>' + esc(liveCounts().today) + '</dd></div>' +
      '</dl>' +
      '<div class="axmBar"><span class="pbar"><i style="width:0%"></i></span><b>—</b></div>' +
      '<div class="axmFoot"><span class="axmSrc">실시간 집계 · WORKSPACE 실제 저장소</span>' +
      '<a href="' + esc(m.href || '#/home') + '">' + esc(m.linkLabel || '화면 열기') + ' →</a></div>' +
      '</article>';
  }
  function metricCardHtml(m) {
    var r = metricRate(m);
    var tgt = n(m.target);
    var rateTxt = r == null ? (tgt > 0 ? '미측정' : '목표 미설정') : Math.round(r) + '%';
    var w = r == null ? 0 : Math.max(0, Math.min(100, r)).toFixed(1);
    var lm = latestMonthLabel(m);
    var lv = latestMeasured(m);
    var source = r == null
      ? (tgt > 0 ? '측정값 없음' : '목표·측정값 없음')
      : ('최근 측정: ' + lm + ' ' + fmtVal(lv) + esc(m.unit || ''));
    return '<article class="axmCard card">' +
      '<div class="axmHead"><div class="axmTitle"><b>' + esc(m.name) + '</b>' + (m.desc ? '<p>' + esc(m.desc) + '</p>' : '') + '</div>' +
      '<span class="axmRate' + (r == null ? ' none' : '') + '">' + rateTxt + '</span></div>' +
      '<dl class="axmFacts">' +
      '<div><dt>부서</dt><dd>' + esc(m.dept) + '</dd></div>' +
      '<div><dt>기준값</dt><dd>' + (fmtVal(m.base) === '' ? '—' : fmtVal(m.base)) + '</dd></div>' +
      '<div><dt>1월</dt><dd>' + (hasValue(m.jan) ? fmtVal(m.jan) : '미측정') + '</dd></div>' +
      '<div><dt>2월</dt><dd>' + (hasValue(m.feb) ? fmtVal(m.feb) : '미측정') + '</dd></div>' +
      '<div><dt>3월</dt><dd>' + (hasValue(m.mar) ? fmtVal(m.mar) : '미측정') + '</dd></div>' +
      '<div><dt>목표(안)</dt><dd>' + (tgt > 0 ? fmtVal(m.target) + esc(m.unit || '') : '미설정') + '</dd></div>' +
      '</dl>' +
      '<div class="axmBar"><span class="pbar"><i style="width:' + w + '%"></i></span><b>' + rateTxt + '</b></div>' +
      '<div class="axmFoot"><span class="axmSrc">' + source + '</span>' +
      '<span class="axCardBtns"><button class="miniBtn" type="button" data-ax-edit-metric="' + esc(m.id) + '">수정</button>' +
      '<button class="miniBtn danger" type="button" data-ax-del-metric="' + esc(m.id) + '">삭제</button></span></div>' +
      '</article>';
  }
  function metricsHtml(c) {
    var tokens = qTokens('metrics');
    var list = metricDisplayList();
    var liveAll = liveMetrics();
    var liveShown = tokens.length ? liveAll.filter(function (m) { return hit(tokens, [m.name, m.desc, m.dept]); }) : liveAll;
    var desc = c.measuredCount
      ? '측정된 ' + c.measuredCount + '개 지표의 평균 달성률은 ' + fmt1(c.metricAvg) + '%입니다. 실시간 운영 지표 ' + liveAll.length + '건은 WORKSPACE 실제 저장소에서 지금 집계한 값입니다.'
      : '직접 등록한 성과지표 중 측정된 지표가 없습니다(미측정). 실시간 운영 지표 ' + liveAll.length + '건은 WORKSPACE 실제 저장소에서 지금 집계한 값입니다.';

    var body = '';
    if (liveShown.length) {
      body += '<section class="axmGroup" aria-label="실시간 운영 지표">' +
        '<div class="axmGroupHead"><h3>실시간 운영 지표</h3><span class="count">' + liveShown.length + '개 · WORKSPACE 전체 기준</span></div>' +
        '<p class="axmLiveNote">HubStore · HubDocs에 저장된 실제 값을 화면을 그릴 때마다 다시 집계합니다. 목표(안)가 설정되지 않은 지표는 달성률을 —로 둡니다.</p>' +
        '<div class="axmList">' + liveShown.map(liveMetricCardHtml).join('') + '</div></section>';
    }

    if (!list.length) {
      body += U.empty('🎯', tokens.length ? '검색 조건에 맞는 성과지표가 없습니다' : '직접 등록한 AX 성과지표가 없습니다',
        '+ 지표 등록으로 목표·월별 실적을 직접 입력해 관리할 수 있습니다.');
    } else {
      var groups = metricGroups(list);
      var gh = '<div class="axmGroupHead"><h3>직접 등록한 성과지표</h3><span class="count">' + list.length + '개 지표</span></div>';
      body += gh + groups.map(function (g) {
        var items = list.filter(function (m) { return (m.group || '기타') === g; });
        if (!items.length) return '';
        return '<section class="axmGroup" aria-label="' + esc(g) + ' 지표">' +
          '<div class="axmGroupHead"><h3>' + esc(g) + '</h3><span class="count">' + items.length + '개 지표</span></div>' +
          '<div class="axmList">' + items.map(metricCardHtml).join('') + '</div></section>';
      }).join('');
    }
    return '<div class="axTabHead"><p class="axDesc">' + esc(desc) + '</p></div>' +
      '<div class="axToolbar">' +
      '<button class="btn sm primary" type="button" data-ax-add="metric">+ 지표 등록</button>' +
      '<button class="btn sm" type="button" data-ax-csv="metrics">⬇ CSV 내려받기</button>' +
      '</div>' +
      queryNoteHtml('metrics') + body;
  }

  /* ---------------- 5. 13주 로드맵 ---------------- */
  function roadDisplayList() {
    var tokens = qTokens('roadmap');
    return data().roadmap.filter(inScope).filter(function (r) {
      return hit(tokens, [r.title, r.dept, r.ownerType, roadInfo(r.status).label]);
    });
  }
  function roadSelectHtml(r, cls) {
    var opts = ROAD_STATUS.map(function (s) { return '<option value="' + s.id + '"' + sel(s.id, r.status) + '>' + s.label + '</option>'; }).join('');
    return '<select class="axRoadSel ' + (cls || '') + ' st-' + esc(r.status) + '" data-ax-road="' + esc(r.id) + '" aria-label="상태 변경">' + opts + '</select>';
  }
  function roadmapHtml(c) {
    var list = roadDisplayList();
    var desc = '13주 일정표(1~13주차) · ' + scopeText() + ' 과업 ' + c.road.length + '건 · 지연 ' + c.delayed.length + '건. 상태를 바꾸면 종합현황의 지연 과업 건수가 함께 바뀝니다.';
    var delayed = c.delayed;
    var body = '';
    if (delayed.length) {
      body += '<section class="axDelayBox" aria-label="지연 과업 강조">' +
        '<p class="axDelayTitle"><span aria-hidden="true">⚠️</span> 지연 과업 ' + delayed.length + '건 — 먼저 처리해야 합니다</p>' +
        '<div class="axDelayRows">' +
        delayed.map(function (r) {
          return '<div class="axDelayRow"><div class="axRoadMain"><b>' + esc(r.title) + '</b>' +
            '<p>' + esc(r.week + '주차 · ' + r.dept + ' · 담당 구분 ' + (r.ownerType || '부서') + ' · 목표일 ' + (r.due || '—')) + '</p></div>' +
            roadSelectHtml(r, '') + '</div>';
        }).join('') +
        '</div></section>';
    }
    if (!list.length) {
      body += U.empty('🗓️', qText('roadmap') ? '검색 조건에 맞는 로드맵 과업이 없습니다' : '등록된 로드맵 과업이 없습니다',
        '+ 과업 등록으로 실제 일정을 추가하세요.');
    } else {
      var weeks = [];
      for (var w = 1; w <= TOTAL_WEEKS; w++) {
        var items = list.filter(function (r) { return Math.round(n(r.week)) === w; });
        if (!items.length && qText('roadmap')) continue;
        var dues = items.map(function (r) { return r.due || ''; }).filter(Boolean).sort();
        var rangeTxt = dues.length ? (dues[0] === dues[dues.length - 1] ? dues[0] : dues[0] + ' ~ ' + dues[dues.length - 1]) : '';
        weeks.push('<section class="axWeek" aria-label="' + w + '주차">' +
          '<header class="axWeekHead"><b>' + w + '주차</b>' +
          (rangeTxt ? '<span class="axWeekRange">목표일 ' + esc(rangeTxt) + '</span>' : '') +
          '<span class="count">' + items.length + '건</span></header>' +
          '<div class="axWeekBody">' +
          (items.length ? items.map(function (r) {
            return '<div class="axRoadRow st-' + esc(r.status) + '">' +
              '<span class="axRoadDot" aria-hidden="true"></span>' +
              '<div class="axRoadMain"><b>' + esc(r.title) + '</b>' +
              '<p>' + esc(r.dept + ' · 담당 구분 ' + (r.ownerType || '부서') + ' · 목표일 ' + (r.due || '—')) + '</p></div>' +
              roadSelectHtml(r, '') +
              '<span class="axCardBtns"><button class="miniBtn" type="button" data-ax-edit-road="' + esc(r.id) + '">수정</button>' +
              '<button class="miniBtn danger" type="button" data-ax-del-road="' + esc(r.id) + '">삭제</button></span>' +
              '</div>';
          }).join('') : '<p class="axColEmpty">등록된 과업 없음</p>') +
          '</div></section>');
      }
      body += '<div class="axWeeks">' + weeks.join('') + '</div>';
    }
    return '<div class="axTabHead"><p class="axDesc">' + esc(desc) + '</p></div>' +
      '<div class="axToolbar">' +
      '<button class="btn sm" type="button" data-ax-csv="roadmap">⬇ CSV 내려받기</button>' +
      '<button class="btn sm primary" type="button" data-ax-add="road">+ 과업 등록</button>' +
      '</div>' +
      queryNoteHtml('roadmap') + body;
  }

  /* ---------------- 탭 그리기 ---------------- */
  function tabHtml(tab, c) {
    if (tab === 'tasks') return tasksHtml(c);
    if (tab === 'dev') return devHtml(c);
    if (tab === 'metrics') return metricsHtml(c);
    if (tab === 'roadmap') return roadmapHtml(c);
    return overviewHtml(c);
  }

  function render(root, tab) {
    if (!root) return;
    rootEl = root;
    liveCache = null;
    loadState();
    var active = 'overview';
    for (var i = 0; i < TABS.length; i++) if (TABS[i].id === tab) active = TABS[i].id;
    currentTab = active;
    var c = calc();
    root.innerHTML = '<div class="axWrap" data-ax-root="1">' +
      pageHeadHtml() +
      controlBarHtml() +
      bannerHtml() +
      tabsHtml(active) +
      '<div class="axPane" id="axPane-' + active + '" role="tabpanel" aria-labelledby="axTab-' + active + '">' +
      tabHtml(active, c) +
      '</div>' +
      '</div>';
  }
  function rerender() {
    if (rootEl) render(rootEl, currentTab);
  }

  /* ---------------- 폼(등록·수정) ---------------- */
  function formDeptOptions() {
    return DEPTS.filter(availableDept).map(function (d) { return { value: d, label: d }; });
  }
  function formStageOptions() {
    return STAGES.map(function (s) { return { value: s.id, label: s.label }; });
  }
  function defaultDept() {
    var st = loadState();
    if (st.dept !== 'all' && availableDept(st.dept)) return st.dept;
    return '산학기획팀';
  }

  function openTaskForm(existing) {
    var fields = [
      { key: 'title', label: '과제명', required: true, placeholder: '예: 집행 증빙 구비 점검' },
      { key: 'desc', label: '설명', type: 'textarea', rows: 2, placeholder: '과제 목적·대상 업무를 간단히 적어 주세요' },
      { key: 'dept', label: '부서', type: 'select', required: true, options: formDeptOptions() },
      { key: 'stage', label: '단계', type: 'select', required: true, options: formStageOptions() },
      { key: 'priority', label: '우선순위 점수', type: 'number', placeholder: '0~100 (선택 · 비우면 미입력)' },
      { key: 'hours', label: '월 절감시간 (시간/월)', type: 'number', placeholder: '선택 · 비우면 미측정', hint: '단계가 적용이면서 값을 입력한 과제만 절감시간 합계에 반영됩니다.' },
      { key: 'due', label: '목표일', placeholder: '예: 2027-01-15' },
      { key: 'owner', label: '담당', placeholder: '예: 산학기획팀 (선택)' }
    ];
    var vals = existing ? {
      title: existing.title, desc: existing.desc || '', dept: existing.dept, stage: existing.stage,
      priority: hasValue(existing.priority) ? String(existing.priority) : '',
      hours: hasValue(existing.hours) ? String(existing.hours) : '',
      due: existing.due || '', owner: existing.owner || ''
    } : { dept: defaultDept(), stage: 'discover' };
    U.form(existing ? '자동화 과제 수정' : '자동화 과제 등록', '입력한 과제는 이 브라우저에 직접 등록한 실제 계획에 저장됩니다.',
      fields, vals, existing ? '수정' : '등록').then(function (v) {
      if (!v) return;
      var d = data();
      var pr = numOrNull(v.priority);
      var hr = numOrNull(v.hours);
      var rec = {
        id: existing ? existing.id : newId('axt'),
        title: v.title, desc: v.desc || '', dept: v.dept, stage: v.stage,
        priority: pr == null ? null : Math.max(0, Math.min(100, Math.round(pr))),
        hours: hr == null ? null : Math.max(0, hr),
        due: v.due || '', owner: v.owner || ''
      };
      if (existing) {
        for (var i = 0; i < d.tasks.length; i++) if (d.tasks[i].id === existing.id) d.tasks[i] = rec;
      } else {
        d.tasks.push(rec);
      }
      saveState();
      rerender();
      U.toast(existing ? '과제를 수정했습니다.' : '“' + rec.title + '” 과제를 등록했습니다.');
    });
  }

  function openSystemForm(existing) {
    var fields = [
      { key: 'name', label: '시스템명', required: true, placeholder: '예: 정산 서류 점검표 자동 생성' },
      { key: 'dept', label: '부서', type: 'select', required: true, options: formDeptOptions() },
      { key: 'scope', label: '범위', type: 'select', required: true, options: [{ value: '기본 범위', label: '기본 범위' }, { value: '확장 범위', label: '확장 범위' }] },
      { key: 'level', label: '난이도', type: 'select', required: true, options: [{ value: '하', label: '하' }, { value: '중', label: '중' }, { value: '상', label: '상' }] },
      { key: 'due', label: '목표일', placeholder: '예: 2027-03-12' },
      { key: 'desc', label: '설명', type: 'textarea', rows: 2, placeholder: '시스템 목적과 대상 업무' },
      { key: 'req', label: '요구정의(%)', type: 'number', placeholder: '0~100' },
      { key: 'design', label: '설계(%)', type: 'number', placeholder: '0~100' },
      { key: 'dev', label: '개발(%)', type: 'number', placeholder: '0~100' },
      { key: 'test', label: '시험(%)', type: 'number', placeholder: '0~100' },
      { key: 'deploy', label: '배포(%)', type: 'number', placeholder: '0~100' }
    ];
    var p = existing && existing.p ? existing.p : {};
    var vals = existing ? {
      name: existing.name, dept: existing.dept, scope: existing.scope || '기본 범위', level: existing.level || '중',
      due: existing.due || '', desc: existing.desc || '',
      req: String(Math.round(clampPct(p.req))), design: String(Math.round(clampPct(p.design))), dev: String(Math.round(clampPct(p.dev))),
      test: String(Math.round(clampPct(p.test))), deploy: String(Math.round(clampPct(p.deploy)))
    } : { dept: defaultDept(), scope: '기본 범위', level: '중', req: '0', design: '0', dev: '0', test: '0', deploy: '0' };
    U.form(existing ? '개발 시스템 수정' : '개발 시스템 등록', '단계별 진척률(0~100)을 입력하면 요구정의 10 · 설계 20 · 개발 40 · 시험 20 · 배포 10 비중으로 합산합니다.',
      fields, vals, existing ? '수정' : '등록').then(function (v) {
      if (!v) return;
      var d = data();
      var rec = {
        id: existing ? existing.id : newId('axs'),
        name: v.name, dept: v.dept, scope: v.scope || '기본 범위', level: v.level || '중', due: v.due || '',
        desc: v.desc || '', live: false,
        p: {
          req: Math.round(clampPct(v.req)), design: Math.round(clampPct(v.design)), dev: Math.round(clampPct(v.dev)),
          test: Math.round(clampPct(v.test)), deploy: Math.round(clampPct(v.deploy))
        }
      };
      if (existing) {
        for (var i = 0; i < d.systems.length; i++) if (d.systems[i].id === existing.id) d.systems[i] = rec;
      } else {
        d.systems.push(rec);
      }
      saveState();
      rerender();
      U.toast(existing ? '시스템을 수정했습니다.' : '“' + rec.name + '” 시스템을 등록했습니다.');
    });
  }

  function openMetricForm(existing) {
    var fields = [
      { key: 'group', label: '분류', type: 'select', required: true, options: [{ value: '효율', label: '효율' }, { value: '품질', label: '품질' }, { value: '활용', label: '활용' }, { value: '기타', label: '기타' }] },
      { key: 'name', label: '성과지표명', required: true, placeholder: '예: 자동화 과제 적용 건수' },
      { key: 'desc', label: '설명', placeholder: '지표 정의·산출 기준' },
      { key: 'dept', label: '부서', type: 'select', required: true, options: formDeptOptions() },
      { key: 'base', label: '기준값', type: 'number', placeholder: '선택' },
      { key: 'jan', label: '1월 실적', type: 'number', placeholder: '미측정이면 비워 두세요' },
      { key: 'feb', label: '2월 실적', type: 'number', placeholder: '미측정이면 비워 두세요' },
      { key: 'mar', label: '3월 실적', type: 'number', placeholder: '미측정이면 비워 두세요' },
      { key: 'target', label: '목표(안)', type: 'number', placeholder: '비워 두면 목표 미설정' },
      { key: 'unit', label: '단위', placeholder: '예: 건, 시간, %, 점' }
    ];
    var vals = existing ? {
      group: existing.group || '효율', name: existing.name, desc: existing.desc || '', dept: existing.dept,
      base: hasValue(existing.base) ? String(existing.base) : '',
      jan: hasValue(existing.jan) ? String(existing.jan) : '',
      feb: hasValue(existing.feb) ? String(existing.feb) : '',
      mar: hasValue(existing.mar) ? String(existing.mar) : '',
      target: hasValue(existing.target) ? String(existing.target) : '', unit: existing.unit || ''
    } : { group: '효율', dept: defaultDept() };
    U.form(existing ? 'AX 성과지표 수정' : 'AX 성과지표 등록', '최근 측정값(3월 → 2월 → 1월 순)을 목표(안)과 비교해 달성률을 계산합니다. 비워 둔 값은 미측정으로 둡니다.',
      fields, vals, existing ? '수정' : '등록').then(function (v) {
      if (!v) return;
      var d = data();
      var rec = {
        id: existing ? existing.id : newId('axm'),
        group: v.group || '기타', name: v.name, desc: v.desc || '', dept: v.dept,
        base: numOrNull(v.base), jan: numOrNull(v.jan), feb: numOrNull(v.feb), mar: numOrNull(v.mar),
        target: numOrNull(v.target), unit: v.unit || ''
      };
      if (existing) {
        for (var i = 0; i < d.metrics.length; i++) if (d.metrics[i].id === existing.id) d.metrics[i] = rec;
      } else {
        d.metrics.push(rec);
      }
      saveState();
      rerender();
      U.toast(existing ? '성과지표를 수정했습니다.' : '“' + rec.name + '” 지표를 등록했습니다.');
    });
  }

  function openRoadForm(existing) {
    var fields = [
      { key: 'week', label: '주차 (1~13)', type: 'number', required: true, placeholder: '예: 5' },
      { key: 'title', label: '과업명', required: true, placeholder: '예: 공고 분석 보드 배포' },
      { key: 'dept', label: '부서', type: 'select', required: true, options: formDeptOptions() },
      { key: 'ownerType', label: '담당 구분', type: 'select', required: true, options: [{ value: '부서', label: '부서' }, { value: '공통', label: '공통' }] },
      { key: 'due', label: '목표일', required: true, placeholder: '예: 2027-01-29' },
      { key: 'status', label: '상태', type: 'select', required: true, options: ROAD_STATUS.map(function (s) { return { value: s.id, label: s.label }; }) }
    ];
    var vals = existing ? {
      week: String(existing.week), title: existing.title, dept: existing.dept,
      ownerType: existing.ownerType || '부서', due: existing.due || '', status: existing.status || 'todo'
    } : { dept: defaultDept(), ownerType: '부서', status: 'todo' };
    U.form(existing ? '로드맵 과업 수정' : '로드맵 과업 등록', '주차와 목표일을 입력하면 13주 로드맵의 해당 주차에 표시됩니다.',
      fields, vals, existing ? '수정' : '등록').then(function (v) {
      if (!v) return;
      var d = data();
      var rec = {
        id: existing ? existing.id : newId('axr'),
        week: Math.max(1, Math.min(TOTAL_WEEKS, Math.round(n(v.week)) || 1)),
        title: v.title, dept: v.dept, ownerType: v.ownerType || '부서', due: v.due || '', status: v.status || 'todo'
      };
      if (existing) {
        for (var i = 0; i < d.roadmap.length; i++) if (d.roadmap[i].id === existing.id) d.roadmap[i] = rec;
      } else {
        d.roadmap.push(rec);
      }
      saveState();
      rerender();
      U.toast(existing ? '로드맵 과업을 수정했습니다.' : '“' + rec.title + '” 과업을 등록했습니다.');
    });
  }

  /* ---------------- 삭제 ---------------- */
  function deleteRecord(kind, id) {
    var d = data();
    var arr = kind === 'task' ? d.tasks : (kind === 'system' ? d.systems : (kind === 'metric' ? d.metrics : d.roadmap));
    var rec = findById(arr, id);
    if (!rec) return;
    var label = kind === 'task' ? '과제' : (kind === 'system' ? '시스템' : (kind === 'metric' ? '지표' : '과업'));
    var name = kind === 'system' ? rec.name : (kind === 'metric' || kind === 'task' ? rec.name || rec.title : rec.title);
    U.confirm(label + ' 삭제', '“' + name + '” ' + label + '을(를) 지웁니다. 이 브라우저에서만 되돌릴 수 없습니다.', '삭제').then(function (ok) {
      if (!ok) return;
      for (var i = 0; i < arr.length; i++) if (arr[i].id === id) { arr.splice(i, 1); break; }
      saveState();
      rerender();
      U.toast(label + '을(를) 삭제했습니다.');
    });
  }

  /* ---------------- 값 변경 처리 ---------------- */
  function changeTaskStage(id, stage) {
    var t = findById(data().tasks, id);
    if (!t) return;
    if (t.stage === stage) return;
    t.stage = stage;
    saveState();
    rerender();
    U.toast('“' + t.title + '” → ' + stageInfo(stage).label + ' 단계로 저장했습니다.');
  }
  function changeRoadStatus(id, status) {
    var r = findById(data().roadmap, id);
    if (!r) return;
    if (r.status === status) return;
    r.status = status;
    saveState();
    rerender();
    U.toast('“' + r.title + '” → ' + roadInfo(status).label + ' 상태로 저장했습니다.');
  }
  function updateSysCardDom(sys) {
    if (!rootEl) return;
    var card = rootEl.querySelector('[data-ax-syscard="' + sys.id + '"]');
    if (!card) return;
    var score = sysScore(sys.p);
    var stt = sysStatus(score);
    var badge = card.querySelector('[data-ax-sysbadge]');
    if (badge) { badge.className = 'axBadge ' + stt.cls; badge.textContent = stt.label; }
    var val = card.querySelector('[data-ax-sysscore]');
    if (val) val.textContent = fmt1(score) + '%';
    var bar = card.querySelector('[data-ax-sysbar]');
    if (bar) bar.style.width = Math.min(100, score).toFixed(1) + '%';
    var avgEl = rootEl.querySelector('[data-ax-devavg]');
    if (avgEl) avgEl.textContent = fmt1(devAverage()) + '%';
  }
  function applySysInput(el, normalize) {
    var id = el.getAttribute('data-ax-sys'), field = el.getAttribute('data-ax-field');
    var sys = findById(data().systems, id);
    if (!sys) return;
    var raw = String(el.value == null ? '' : el.value).trim();
    var x = raw === '' ? 0 : n(raw);
    x = Math.max(0, Math.min(100, Math.round(x)));
    if (!sys.p) sys.p = {};
    if (sys.p[field] !== x) { sys.p[field] = x; saveState(); }
    if (normalize) {
      if (raw === '' || String(x) !== raw) el.value = String(x);
      updateSysCardDom(sys);
    } else {
      updateSysCardDom(sys);
    }
  }

  /* ---------------- CSV 내려받기 ---------------- */
  function downloadReport() {
    var c = calc();
    var L = c.live;
    var rows = [];
    rows.push(['구분', '항목', '값']);
    rows.push(['기본', '기준일', L.today]);
    rows.push(['기본', '범위', scopeText()]);
    rows.push(['기본', '집계 기준', 'WORKSPACE 실제 운영 데이터(실시간 집계) + 이 브라우저에 직접 등록한 AX 계획']);
    rows.push(['KPI', '운영 중인 시스템(개)', c.deployed.length + ' / ' + c.totalSystems]);
    rows.push(['KPI', 'WORKSPACE 운영 모듈(현재 범위)', c.liveSys.length]);
    rows.push(['KPI', '직접 등록한 시스템(현재 범위)', c.userSys.length]);
    rows.push(['KPI', '개발 진행률(%)', fmt1(c.devAvg)]);
    rows.push(['KPI', '자동화 과제(건)', c.tasks.length]);
    rows.push(['KPI', '적용 완료 과제(건)', c.appliedCount]);
    rows.push(['KPI', '적용 과제 월 절감시간(시간/월)', c.appliedHoursTasks ? fmt1(c.appliedHours) : '미측정']);
    rows.push(['KPI', '성과지표 측정 수(측정/등록)', c.measuredCount + ' / ' + c.metrics.length]);
    rows.push(['KPI', '성과지표 평균 달성률(%)', c.measuredCount ? fmt1(c.metricAvg) : '미측정']);
    rows.push(['KPI', '지연 과업(건)', c.delayed.length]);
    rows.push([]);

    rows.push(['WORKSPACE 운영 모듈 현황', '데이터', '값']);
    rows.push(['WORKSPACE 운영 모듈 현황', '공모 목록(건)', L.projects]);
    rows.push(['WORKSPACE 운영 모듈 현황', '서식·규정 자료(건)', L.forms]);
    rows.push(['WORKSPACE 운영 모듈 현황', 'FAQ(건)', L.faqs]);
    rows.push(['WORKSPACE 운영 모듈 현황', '가족회사(개사)', L.companies + (L.companiesSample ? ' (예시 등록분 ' + L.companiesSample + '개사)' : '')]);
    rows.push(['WORKSPACE 운영 모듈 현황', '주변 맛집(곳)', L.places]);
    rows.push(['WORKSPACE 운영 모듈 현황', '회의실(실)', L.rooms]);
    rows.push(['WORKSPACE 운영 모듈 현황', '앱스(개)', L.apps]);
    rows.push(['WORKSPACE 운영 모듈 현황', '운영 중인 모듈(개)', LIVE_SYSTEMS.length]);
    rows.push([]);

    rows.push(['실시간 운영 지표', '지표명', '현재값', '단위', '목표(안)', '달성률']);
    liveMetrics().forEach(function (m) {
      rows.push(['실시간 운영 지표', m.name, fmtVal(m.value), m.unit || '', '미설정', '—']);
    });
    rows.push([]);

    rows.push(['등록된 개발 시스템', '구분', '시스템명', '부서', '범위', '난이도', '목표일', '요구정의(%)', '설계(%)', '개발(%)', '시험(%)', '배포(%)', '종합 진행률(%)', '상태', '연계·데이터']);
    allSystems().filter(inScope).forEach(function (s) {
      var p = s.p || {};
      var score = sysScore(p);
      rows.push(['등록된 개발 시스템', s.builtin ? '운영 중(실제 모듈)' : '직접 등록', s.name, s.dept,
        s.scope || '', s.level || '', s.due || '',
        Math.round(clampPct(p.req)), Math.round(clampPct(p.design)), Math.round(clampPct(p.dev)), Math.round(clampPct(p.test)), Math.round(clampPct(p.deploy)),
        fmt1(score), sysStatus(score).label, s.builtin ? liveStatText(s) : '']);
    });
    rows.push([]);

    rows.push(['등록된 자동화 과제', '과제명', '부서', '단계', '우선순위 점수', '월 절감시간(시간)', '목표일', '담당']);
    c.tasks.forEach(function (t) {
      rows.push(['등록된 자동화 과제', t.title, t.dept, stageInfo(t.stage).label,
        hasValue(t.priority) ? fmtVal(t.priority) : '', hasValue(t.hours) ? fmt1(n(t.hours)) : '', t.due || '', t.owner || '']);
    });
    rows.push([]);

    rows.push(['등록된 성과지표', '분류', '성과지표명', '부서', '기준값', '1월', '2월', '3월', '목표(안)', '단위', '달성률(%)']);
    c.metrics.forEach(function (m) {
      var r = metricRate(m);
      rows.push(['등록된 성과지표', m.group || '기타', m.name, m.dept,
        hasValue(m.base) ? fmtVal(m.base) : '', hasValue(m.jan) ? fmtVal(m.jan) : '', hasValue(m.feb) ? fmtVal(m.feb) : '', hasValue(m.mar) ? fmtVal(m.mar) : '',
        n(m.target) > 0 ? fmtVal(m.target) : '미설정', m.unit || '', r == null ? '미측정' : fmt1(r)]);
    });
    rows.push([]);

    rows.push(['등록된 로드맵 과업', '주차', '과업명', '부서', '담당 구분', '목표일', '상태']);
    c.road.slice().sort(function (a, b) { return (n(a.week) - n(b.week)) || String(a.due || '').localeCompare(String(b.due || '')); }).forEach(function (r) {
      rows.push(['등록된 로드맵 과업', Math.round(n(r.week)) + '주차', r.title, r.dept, r.ownerType || '부서', r.due || '', roadInfo(r.status).label]);
    });

    downloadCsv('AX_종합현황_보고서_' + todayStr() + '.csv', rows);
    U.toast('종합현황 CSV 보고서를 내려받았습니다.');
  }
  function downloadTasks() {
    var list = taskDisplayList();
    if (!list.length) { U.toast('내려받을 과제가 없습니다.'); return; }
    var rows = [['ID', '과제명', '설명', '부서', '단계', '우선순위 점수', '월 절감시간(시간)', '목표일', '담당']];
    list.forEach(function (t) {
      rows.push([t.id, t.title, t.desc || '', t.dept, stageInfo(t.stage).label,
        hasValue(t.priority) ? fmtVal(t.priority) : '', hasValue(t.hours) ? fmt1(n(t.hours)) : '', t.due || '', t.owner || '']);
    });
    downloadCsv('AX_자동화과제_' + todayStr() + '.csv', rows);
    U.toast('자동화 과제 CSV를 내려받았습니다.');
  }
  function downloadDev() {
    var list = sysDisplayList();
    if (!list.length) { U.toast('내려받을 시스템이 없습니다.'); return; }
    var rows = [['구분', '시스템명', '부서', '범위', '난이도', '목표일', '요구정의(%)', '설계(%)', '개발(%)', '시험(%)', '배포(%)', '종합 진행률(%)', '상태', '연계·데이터']];
    list.forEach(function (s) {
      var p = s.p || {};
      var score = sysScore(p);
      rows.push([s.builtin ? '운영 중(실제 모듈)' : '직접 등록', s.name, s.dept, s.scope || '', s.level || '', s.due || '',
        Math.round(clampPct(p.req)), Math.round(clampPct(p.design)), Math.round(clampPct(p.dev)), Math.round(clampPct(p.test)), Math.round(clampPct(p.deploy)),
        fmt1(score), sysStatus(score).label, s.builtin ? liveStatText(s) : '']);
    });
    downloadCsv('AX_개발진행률_' + todayStr() + '.csv', rows);
    U.toast('개발 진행률 CSV를 내려받았습니다.');
  }
  function downloadMetrics() {
    var list = metricDisplayList();
    var live = liveMetrics();
    var rows = [['구분', '분류', '성과지표명', '설명', '부서', '현재값/기준값', '1월', '2월', '3월', '목표(안)', '단위', '달성률(%)']];
    live.forEach(function (m) {
      rows.push(['실시간 운영 지표', '운영 데이터', m.name, m.desc || '', m.dept, fmtVal(m.value), '', '', '', '미설정', m.unit || '', '—']);
    });
    list.forEach(function (m) {
      var r = metricRate(m);
      rows.push(['직접 등록', m.group || '기타', m.name, m.desc || '', m.dept,
        hasValue(m.base) ? fmtVal(m.base) : '', hasValue(m.jan) ? fmtVal(m.jan) : '', hasValue(m.feb) ? fmtVal(m.feb) : '', hasValue(m.mar) ? fmtVal(m.mar) : '',
        n(m.target) > 0 ? fmtVal(m.target) : '미설정', m.unit || '', r == null ? '미측정' : fmt1(r)]);
    });
    if (rows.length <= 1) { U.toast('내려받을 성과지표가 없습니다.'); return; }
    downloadCsv('AX_성과지표_' + todayStr() + '.csv', rows);
    U.toast('AX 성과지표 CSV를 내려받았습니다.');
  }
  function downloadRoadmap() {
    var list = roadDisplayList();
    if (!list.length) { U.toast('내려받을 로드맵 과업이 없습니다.'); return; }
    var rows = [['주차', '과업명', '부서', '담당 구분', '목표일', '상태']];
    list.slice().sort(function (a, b) { return (n(a.week) - n(b.week)) || String(a.due || '').localeCompare(String(b.due || '')); }).forEach(function (r) {
      rows.push([Math.round(n(r.week)) + '주차', r.title, r.dept, r.ownerType || '부서', r.due || '', roadInfo(r.status).label]);
    });
    downloadCsv('AX_13주로드맵_' + todayStr() + '.csv', rows);
    U.toast('13주 로드맵 CSV를 내려받았습니다.');
  }

  /* ---------------- 이벤트 ---------------- */
  function goTab(id) {
    if (!rootEl) return;
    var H = window.HubNav;
    if (id === currentTab) { rerender(); return; }
    if (H && typeof H.go === 'function') H.go(id === 'overview' ? 'ax' : 'ax-' + id);
    else rerender();
  }

  function onClick(e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var el;

    if ((el = t.closest('[data-axtab]'))) { goTab(el.getAttribute('data-axtab')); return; }
    if ((el = t.closest('[data-ax-opensearch]'))) {
      if (window.HubSearch && typeof window.HubSearch.open === 'function') window.HubSearch.open();
      return;
    }
    if ((el = t.closest('[data-ax-scope]'))) {
      var sc = el.getAttribute('data-ax-scope') === 'plan' ? 'plan' : 'all';
      if (state.scope !== sc) {
        state.scope = sc;
        if (state.dept !== 'all' && !availableDept(state.dept)) state.dept = 'all';
        saveState();
        rerender();
      }
      return;
    }
    if ((el = t.closest('[data-ax-deptchip]'))) {
      var dd = el.getAttribute('data-ax-deptchip');
      if (state.dept !== dd) { state.dept = dd; saveState(); rerender(); }
      return;
    }
    if ((el = t.closest('[data-ax-taskview]'))) {
      var tv = el.getAttribute('data-ax-taskview') === 'table' ? 'table' : 'board';
      if (state.taskView !== tv) { state.taskView = tv; saveState(); rerender(); }
      return;
    }
    if ((el = t.closest('[data-ax-add]'))) {
      var kind = el.getAttribute('data-ax-add');
      if (kind === 'task') openTaskForm(null);
      else if (kind === 'system') openSystemForm(null);
      else if (kind === 'metric') openMetricForm(null);
      else if (kind === 'road') openRoadForm(null);
      return;
    }
    if ((el = t.closest('[data-ax-edit]'))) { openTaskForm(findById(data().tasks, el.getAttribute('data-ax-edit'))); return; }
    if ((el = t.closest('[data-ax-edit-sys]'))) { openSystemForm(findById(data().systems, el.getAttribute('data-ax-edit-sys'))); return; }
    if ((el = t.closest('[data-ax-edit-metric]'))) { openMetricForm(findById(data().metrics, el.getAttribute('data-ax-edit-metric'))); return; }
    if ((el = t.closest('[data-ax-edit-road]'))) { openRoadForm(findById(data().roadmap, el.getAttribute('data-ax-edit-road'))); return; }
    if ((el = t.closest('[data-ax-del]'))) { deleteRecord('task', el.getAttribute('data-ax-del')); return; }
    if ((el = t.closest('[data-ax-del-sys]'))) { deleteRecord('system', el.getAttribute('data-ax-del-sys')); return; }
    if ((el = t.closest('[data-ax-del-metric]'))) { deleteRecord('metric', el.getAttribute('data-ax-del-metric')); return; }
    if ((el = t.closest('[data-ax-del-road]'))) { deleteRecord('road', el.getAttribute('data-ax-del-road')); return; }
    if ((el = t.closest('[data-ax-csv]'))) {
      var w = el.getAttribute('data-ax-csv');
      if (w === 'report') downloadReport();
      else if (w === 'tasks') downloadTasks();
      else if (w === 'dev') downloadDev();
      else if (w === 'metrics') downloadMetrics();
      else if (w === 'roadmap') downloadRoadmap();
      return;
    }
    if ((el = t.closest('[data-ax-clearq]'))) {
      var tab = el.getAttribute('data-ax-clearq');
      if (state.query) delete state.query[tab];
      rerender();
      return;
    }
  }

  function onChange(e) {
    var t = e.target;
    if (!t || !t.matches) return;
    if (t.matches('input[data-ax-sys]')) { applySysInput(t, true); return; }
    if (t.matches('select[data-ax-dept]')) {
      var v = t.value;
      if (v !== 'all' && DEPTS.indexOf(v) < 0) v = 'all';
      if (v !== 'all' && !availableDept(v)) v = 'all';
      state.dept = v; saveState(); rerender(); return;
    }
    if (t.matches('select[data-ax-stage]')) {
      changeTaskStage(t.getAttribute('data-ax-stage'), t.value); return;
    }
    if (t.matches('select[data-ax-road]')) {
      changeRoadStatus(t.getAttribute('data-ax-road'), t.value); return;
    }
  }
  function onInput(e) {
    var t = e.target;
    if (t && t.matches && t.matches('input[data-ax-sys]')) applySysInput(t, false);
  }

  function onDragStart(e) {
    var t = e.target;
    var card = t && t.closest ? t.closest('[data-ax-card]') : null;
    if (!card) return;
    draggedId = card.getAttribute('data-ax-card');
    try {
      if (e.dataTransfer) { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', draggedId); }
    } catch (err) {}
    card.classList.add('dragging');
  }
  function onDragEnd(e) {
    var t = e.target;
    var card = t && t.closest ? t.closest('[data-ax-card]') : null;
    if (card) card.classList.remove('dragging');
    if (rootEl) {
      var over = rootEl.querySelectorAll('.axColBody.over');
      for (var i = 0; i < over.length; i++) over[i].classList.remove('over');
    }
    draggedId = null;
  }
  function onDragOver(e) {
    var t = e.target;
    var col = t && t.closest ? t.closest('[data-ax-drop]') : null;
    if (!col || !draggedId) return;
    e.preventDefault();
    try { if (e.dataTransfer) e.dataTransfer.dropEffect = 'move'; } catch (err) {}
    if (!col.classList.contains('over')) col.classList.add('over');
  }
  function onDragLeave(e) {
    var t = e.target;
    var col = t && t.closest ? t.closest('[data-ax-drop]') : null;
    if (!col) return;
    if (e.relatedTarget && col.contains(e.relatedTarget)) return;
    col.classList.remove('over');
  }
  function onDrop(e) {
    var t = e.target;
    var col = t && t.closest ? t.closest('[data-ax-drop]') : null;
    if (!col) return;
    e.preventDefault();
    var id = draggedId;
    try { if (!id && e.dataTransfer) id = e.dataTransfer.getData('text/plain'); } catch (err) {}
    col.classList.remove('over');
    draggedId = null;
    if (!id) return;
    changeTaskStage(id, col.getAttribute('data-ax-drop'));
  }

  /* 실제 저장소(HubStore · HubDocs)가 바뀌면 지금 보고 있는 AX 화면을 다시 집계한다 */
  function bindDataWatchers() {
    if (dataBound) return;
    dataBound = true;
    var refresh = function () {
      liveCache = null;
      if (!rootEl) return;
      var hub = window.__HUB;
      if (hub && typeof hub.currentView === 'function' && hub.currentView() !== 'ax') return;
      rerender();
    };
    window.addEventListener('hub:data-changed', refresh);
    window.addEventListener('hubdoc:changed', refresh);
  }

  function bind(root) {
    if (!root) return;
    rootEl = root;
    root.addEventListener('click', onClick);
    root.addEventListener('change', onChange);
    root.addEventListener('input', onInput);
    root.addEventListener('dragstart', onDragStart);
    root.addEventListener('dragend', onDragEnd);
    root.addEventListener('dragover', onDragOver);
    root.addEventListener('dragleave', onDragLeave);
    root.addEventListener('drop', onDrop);
    bindDataWatchers();
  }

  /* ---------------- 통합 검색 연결 ---------------- */
  function getSearchItems() {
    var st = loadState();
    var sys = allSystems();
    return {
      tasks: st.tasks.map(function (t) {
        return {
          id: t.id, title: t.title,
          meta: [t.dept, stageInfo(t.stage).label, hasValue(t.hours) ? '월 ' + fmt1(n(t.hours)) + '시간' : '절감시간 미측정'].filter(Boolean).join(' · '),
          hay: [t.title, t.desc, t.dept, stageInfo(t.stage).label, t.owner, t.due].join(' ')
        };
      }),
      systems: sys.map(function (s) {
        var sc = sysScore(s.p);
        return {
          id: s.id, title: s.name,
          meta: s.builtin
            ? [s.dept, '운영 중 · 배포 완료 100%'].filter(Boolean).join(' · ')
            : [s.dept, '진행률 ' + fmt1(sc) + '%', sysStatus(sc).label].filter(Boolean).join(' · '),
          hay: [s.name, s.desc, s.dept, s.scope, s.level, s.builtin ? '운영 중 배포 완료' : sysStatus(sc).label].join(' ')
        };
      }),
      metrics: st.metrics.map(function (m) {
        return {
          id: m.id, title: m.name,
          meta: [m.group, m.dept, m.desc].filter(Boolean).join(' · '),
          hay: [m.name, m.desc, m.group, m.dept, m.unit].join(' ')
        };
      })
    };
  }
  function setQuery(q, tab) {
    loadState();
    if (!state.query) state.query = {};
    if (!tab || ['tasks', 'dev', 'metrics', 'roadmap'].indexOf(tab) < 0) tab = 'tasks';
    state.query[tab] = String(q || '').trim();
    /* 지금 이 화면을 보고 있지 않으면 다음 render 에서 반영됩니다 */
  }

  return {
    render: render,
    bind: bind,
    TABS: TABS,
    getSearchItems: getSearchItems,
    setQuery: setQuery,
    calc: calc
  };
})();
