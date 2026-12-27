/* =========================================================
   상단 통합 검색 — 공모 · 서식·규정 · FAQ · 맛집 · 가족회사 · 앱스 · AX 혁신
   ---------------------------------------------------------
   · AX 혁신(과제·시스템·성과지표)은 HubViews.ax.getSearchItems()에서 읽어
     같은 검색 결과에 함께 보여 주고, 누르면 해당 서브탭으로 이동합니다.
   · 상단 돋보기 버튼(또는 Ctrl/Cmd+K)으로 모달을 엽니다.
   · 입력하는 대로 카테고리별 결과와 건수를 보여 주고,
     결과를 누르면 그 화면(탭)으로 이동하며 검색어를 함께 채워 줍니다.
   · ESC · 닫기 버튼 · 바깥 클릭으로 닫힙니다.
   ========================================================= */
window.HubSearch = (function () {
  'use strict';

  var U = window.HubUI;
  function S() { return window.HubStore; }
  var MAX_ITEMS = 5;      /* 카테고리마다 펼쳐 보여 주는 최대 건수 */
  var SUGGEST = ['연구비', '정산', '간접비', '회의실', '가족회사', '국밥'];

  var modal = null, input = null, body = null, closeBtn = null, btn = null, lastFocus = null;

  function D() { return window.HubDocs; }
  function cfg() { return window.WEB_HUB_CONFIG || {}; }
  function norm(v) { return String(v == null ? '' : v).toLowerCase(); }
  function escRe(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  /* ---------- 검색 대상 모으기 (화면의 필터와 같은 범위를 본다) ---------- */

  function ddayText(deadline) {
    var n = S().dday(deadline);
    var label = S().dateLabel(deadline);
    if (n == null) return label || '';
    if (n < 0) return '마감 ' + label;
    return S().ddayLabel(deadline) + ' · ' + label;
  }

  function projectList() {
    var list = S().list('projects').filter(function (p) { return p && p.title; });
    list.sort(function (a, b) {
      var da = S().dday(a.deadline), db = S().dday(b.deadline);
      if (da == null) da = 99999;
      if (db == null) db = 99999;
      if (da < 0) da = 20000 + Math.abs(da);   /* 마감 지난 공고는 뒤로 */
      if (db < 0) db = 20000 + Math.abs(db);
      return da - db;
    });
    return list.map(function (p) {
      return {
        id: p.id, title: p.title,
        meta: [p.agency, p.cat, p.type, ddayText(p.deadline)].filter(Boolean).join(' · '),
        hay: [p.title, p.agency, p.cat, p.type, p.note, p.amount].join(' ')
      };
    });
  }

  function formList() {
    return S().list('forms').filter(function (f) { return f && f.title; }).map(function (f) {
      return {
        id: f.id, title: f.title,
        meta: [f.kind, f.team, f.version].filter(Boolean).join(' · '),
        hay: [f.title, f.kind, f.team, f.note, f.version].join(' ')
      };
    });
  }

  function faqList() {
    return S().list('faqs').filter(function (f) { return f && f.q; }).map(function (f) {
      return {
        id: f.id, title: f.q,
        meta: f.tag || '자주 묻는 질문',
        hay: [f.q, f.a, f.tag].join(' ')
      };
    });
  }

  function restaurantList() {
    var doc = null;
    try { doc = D().open('mealsPlaces'); } catch (e) { doc = null; }
    var places = (doc && Array.isArray(doc.places)) ? doc.places : [];
    return places.filter(function (p) { return p && p.name; }).map(function (p) {
      return {
        id: p.id, title: p.name,
        meta: [p.category, p.area, p.menu].filter(Boolean).join(' · '),
        hay: [p.name, p.category, p.menu, p.area, p.address, p.memo, p.phone].join(' ')
      };
    });
  }

  function companyList() {
    return S().list('companies').filter(function (c) { return c && c.name; }).map(function (c) {
      return {
        id: c.id, title: c.name,
        meta: [c.sector, c.grade, c.since ? c.since + '년' : ''].filter(Boolean).join(' · '),
        hay: [c.name, c.sector, c.grade, c.contact, (c.tags || []).join(' '), c.note].join(' ')
      };
    });
  }

  function appList() {
    var list = S().list('apps');
    if (!list.length) list = cfg().APPS || [];
    return list.filter(function (a) { return a && a.name; }).map(function (a) {
      return {
        id: a.id, title: (a.icon ? a.icon + ' ' : '') + a.name,
        meta: [a.badge].concat(a.tags || []).filter(Boolean).join(' · '),
        hay: [a.name, a.desc, (a.tags || []).join(' ')].join(' ')
      };
    });
  }

  /* AX 혁신 — 실제로 화면에 표시되는 운영 시스템(운영 모듈 포함)과 직접 등록한 과제·성과지표 */
  function axItems(kind) {
    try {
      var ax = window.HubViews && window.HubViews.ax;
      if (!ax || typeof ax.getSearchItems !== 'function') return [];
      var all = ax.getSearchItems();
      return (all && Array.isArray(all[kind])) ? all[kind] : [];
    } catch (e) { return []; }
  }

  var GROUPS = [
    { key: 'projects', label: '공모 목록', icon: '🧾', items: projectList },
    { key: 'axTasks', label: 'AX 자동화 과제', icon: '⚙️', items: function () { return axItems('tasks'); } },
    { key: 'axSystems', label: 'AX 개발 시스템', icon: '🛠️', items: function () { return axItems('systems'); } },
    { key: 'axMetrics', label: 'AX 성과지표', icon: '📈', items: function () { return axItems('metrics'); } },
    { key: 'forms', label: '서식·규정', icon: '📁', items: formList },
    { key: 'faqs', label: '자주 묻는 질문', icon: '❓', items: faqList },
    { key: 'restaurants', label: '맛집', icon: '🍽️', items: restaurantList },
    { key: 'companies', label: '가족회사', icon: '🤝', items: companyList },
    { key: 'apps', label: '앱스', icon: '🧩', items: appList }
  ];

  /* ---------- 찾기 ---------- */

  function tokenize(q) { return norm(q).split(/\s+/).filter(Boolean); }

  function match(hay, tokens) {
    var h = norm(hay);
    for (var i = 0; i < tokens.length; i++) if (h.indexOf(tokens[i]) < 0) return false;
    return true;
  }

  function search(q) {
    var tokens = tokenize(q);
    var out = [];
    if (!tokens.length) return out;
    for (var g = 0; g < GROUPS.length; g++) {
      var items;
      try { items = GROUPS[g].items() || []; } catch (e) { items = []; }
      var hits = [];
      for (var i = 0; i < items.length; i++) if (match(items[i].hay, tokens)) hits.push(items[i]);
      if (hits.length) out.push({ group: GROUPS[g], hits: hits });
    }
    return out;
  }

  /* 검색어를 <mark> 로 표시 — 원문을 먼저 잘라 각 조각을 따로 escape 한다 */
  function hl(text, tokens) {
    var raw = String(text == null ? '' : text);
    if (!tokens.length) return U.esc(raw);
    var sorted = tokens.slice().sort(function (a, b) { return b.length - a.length; });
    var re = new RegExp('(' + sorted.map(escRe).join('|') + ')', 'gi');
    var parts = raw.split(re);
    var out = '';
    for (var i = 0; i < parts.length; i++) {
      out += (i % 2 === 1) ? '<mark>' + U.esc(parts[i]) + '</mark>' : U.esc(parts[i]);
    }
    return out;
  }

  /* ---------- 그리기 ---------- */

  function chipsHtml() {
    return '<div class="gsChips">' + SUGGEST.map(function (s) {
      return '<button class="gsChip" type="button" data-gs-suggest="' + U.esc(s) + '">' + U.esc(s) + '</button>';
    }).join('') + '</div>';
  }

  function defaultHtml() {
    var cnt = [];
    for (var g = 0; g < GROUPS.length; g++) {
      var n = 0;
      try { n = (GROUPS[g].items() || []).length; } catch (e) { n = 0; }
      cnt.push(GROUPS[g].icon + ' ' + U.esc(GROUPS[g].label) + ' <b>' + n + '</b>');
    }
    return '<p class="gsHintTitle">어디에 있는 자료든 한 번에 찾아보세요</p>' +
      '<p class="gsScope">' + cnt.join(' · ') + '</p>' +
      chipsHtml();
  }

  function resultsHtml(q) {
    var tokens = tokenize(q);
    var res = search(q);
    if (!res.length) {
      return '<div class="gsEmpty"><b>“' + U.esc(q) + '”</b>에 맞는 자료가 없습니다.<br>다른 검색어로 찾아보세요.</div>' + chipsHtml();
    }
    var total = 0, html = [], i, j, k;
    for (i = 0; i < res.length; i++) total += res[i].hits.length;
    html.push('<p class="gsSummary"><b>“' + U.esc(q) + '”</b> 검색 결과 <b>' + total + '</b>건</p>');
    for (j = 0; j < res.length; j++) {
      var gr = res[j], g = gr.group, hits = gr.hits;
      var rows = [];
      for (k = 0; k < hits.length && k < MAX_ITEMS; k++) {
        var it = hits[k];
        rows.push('<button class="gsItem" type="button" data-gs-cat="' + U.esc(g.key) + '" data-gs-id="' + U.esc(it.id || '') + '">' +
          '<span class="gsItemTx"><b>' + hl(it.title, tokens) + '</b>' +
          (it.meta ? '<i>' + hl(it.meta, tokens) + '</i>' : '') + '</span>' +
          '<span class="gsGo" aria-hidden="true">→</span></button>');
      }
      html.push('<div class="gsGroup" data-gs-group="' + U.esc(g.key) + '">' +
        '<div class="gsGroupHead"><span class="gsGroupName">' + g.icon + ' ' + U.esc(g.label) + '</span>' +
        '<span class="gsCount">' + hits.length + '건</span></div>' +
        '<div class="gsList">' + rows.join('') + '</div>' +
        (hits.length > MAX_ITEMS ? '<button class="gsMore" type="button" data-gs-more="' + U.esc(g.key) + '">' +
          U.esc(g.label) + '에서 ' + hits.length + '건 모두 보기 →</button>' : '') +
        '</div>');
    }
    return html.join('');
  }

  function paint() {
    if (!body) return;
    var q = input ? input.value.trim() : '';
    body.innerHTML = q ? resultsHtml(q) : defaultHtml();
  }

  /* ---------- 이동 ---------- */

  function go(cat, q) {
    var V = window.HubViews || {}, H = window.HubNav;
    if (!H) return;
    var note = '';
    if (cat === 'projects') {
      if (V.projects && typeof V.projects.setQuery === 'function') V.projects.setQuery(q, 'list');
      H.projectsTab('list');
      note = '공모 목록에서 “' + q + '”(으)로 찾았습니다.';
    } else if (cat === 'faqs') {
      if (V.projects && typeof V.projects.setQuery === 'function') V.projects.setQuery(q, 'faq');
      H.projectsTab('faq');
      note = '자주 묻는 질문에서 “' + q + '”(으)로 찾았습니다.';
    } else if (cat === 'forms') {
      if (V.forms && typeof V.forms.setQuery === 'function') V.forms.setQuery(q);
      H.go('forms');
      note = '서식·규정에서 “' + q + '”(으)로 찾았습니다.';
    } else if (cat === 'restaurants') {
      if (V.meals && typeof V.meals.setQuery === 'function') V.meals.setQuery(q);
      H.go('meals');
      note = '오늘의 식사에서 “' + q + '”(으)로 찾았습니다.';
    } else if (cat === 'companies') {
      if (V.family && typeof V.family.setQuery === 'function') V.family.setQuery(q);
      H.go('family');
      note = '가족회사에서 “' + q + '”(으)로 찾았습니다.';
    } else if (cat === 'apps') {
      H.go('apps');
      note = '앱스 목록으로 이동했습니다.';
    } else if (cat === 'axTasks' || cat === 'axSystems' || cat === 'axMetrics') {
      var axTab = cat === 'axTasks' ? 'tasks' : (cat === 'axSystems' ? 'dev' : 'metrics');
      var axLabel = cat === 'axTasks' ? '부서별 자동화 과제' : (cat === 'axSystems' ? '개발 진행률' : 'AX 성과지표');
      if (V.ax && typeof V.ax.setQuery === 'function') V.ax.setQuery(q, axTab);
      H.go('ax-' + axTab);
      note = 'AX 혁신 > ' + axLabel + '에서 “' + q + '”(으)로 찾았습니다.';
    }
    if (note && U && U.toast) U.toast(note);
  }

  /* ---------- 열기 · 닫기 ---------- */

  function open() {
    if (!modal) return;
    lastFocus = document.activeElement;
    modal.classList.add('on');
    modal.setAttribute('aria-hidden', 'false');
    if (input) input.value = '';
    paint();
    setTimeout(function () { try { if (input) input.focus(); } catch (e) {} }, 30);
  }

  function close() {
    if (!modal || !modal.classList.contains('on')) return;
    modal.classList.remove('on');
    modal.setAttribute('aria-hidden', 'true');
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) {} }
  }

  function isOpen() { return !!(modal && modal.classList.contains('on')); }

  /* ---------- 연결 ---------- */

  function bind() {
    btn = document.getElementById('globalSearchBtn');
    modal = document.getElementById('searchModal');
    input = document.getElementById('globalSearchInput');
    body = document.getElementById('globalSearchBody');
    closeBtn = document.getElementById('globalSearchClose');
    if (!modal || !input || !body) return;

    if (btn) btn.addEventListener('click', open);
    if (closeBtn) closeBtn.addEventListener('click', close);
    modal.addEventListener('click', function (e) { if (e.target === modal) close(); });
    input.addEventListener('input', paint);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        var first = body.querySelector('.gsItem');
        if (first) { e.preventDefault(); first.click(); }
      } else if (e.key === 'ArrowDown') {
        var list = body.querySelectorAll('.gsItem, .gsMore, .gsChip');
        if (list.length) { e.preventDefault(); list[0].focus(); }
      }
    });
    body.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      var sg = t.closest('[data-gs-suggest]');
      if (sg) {
        input.value = sg.getAttribute('data-gs-suggest');
        paint();
        try { input.focus(); } catch (err) {}
        return;
      }
      var item = t.closest('[data-gs-cat]');
      if (item) {
        var c = item.getAttribute('data-gs-cat'), q = input.value.trim();
        close(); go(c, q);
        return;
      }
      var more = t.closest('[data-gs-more]');
      if (more) {
        var c2 = more.getAttribute('data-gs-more'), q2 = input.value.trim();
        close(); go(c2, q2);
      }
    });
    modal.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      var list = Array.prototype.slice.call(body.querySelectorAll('.gsItem, .gsMore, .gsChip'));
      if (!list.length) return;
      var idx = list.indexOf(document.activeElement);
      var next;
      if (idx < 0) next = e.key === 'ArrowDown' ? 0 : list.length - 1;
      else next = e.key === 'ArrowDown' ? (idx + 1) % list.length : (idx - 1 + list.length) % list.length;
      e.preventDefault();
      list[next].focus();
    });
    document.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        if (isOpen()) close(); else open();
      } else if (e.key === 'Escape') {
        close();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bind);
  } else {
    bind();
  }

  return { open: open, close: close, isOpen: isOpen, search: search };
})();
