/* =========================================================
   앱스 — 오늘의 식사 · 행운권 추첨 · AI 앱스 목록 통합 화면
   ---------------------------------------------------------
   · 상단 서브 탭 3개로 전환합니다.
   · 탭 1 오늘의 식사 : 맛집·배달/예약/룸 필터 + 룰렛 + 식사 기록(#/meals)
   · 탭 2 행운권 추첨 : 송년회 경품 룰렛(apps/roulette)을 화면 안에 띄우고,
                        새 창에서 크게 열 수도 있습니다.
   · 탭 3 AI 앱스 목록 : 기존 #/apps 앱 카드 관리 화면
   · 주소(#/meals, #/lunch, #/roulette, #/apps)로 바로 들어와도 해당 탭이 열립니다.
   ========================================================= */
window.HubViews = window.HubViews || {};

window.HubViews.appsHub = (function () {
  'use strict';

  var TABS = [
    { id: 'meals', go: 'meals', label: '오늘의 식사', icon: '🍽️' },
    { id: 'roulette', go: 'roulette', label: '행운권 추첨', icon: '🎡' },
    { id: 'apps', go: 'apps', label: 'AI 앱스 목록', icon: '🧰' }
  ];
  var bound = {};

  function tabOf(id) {
    for (var i = 0; i < TABS.length; i++) if (TABS[i].id === id) return TABS[i];
    return TABS[0];
  }

  function shellHtml() {
    var tabs = [];
    for (var i = 0; i < TABS.length; i++) {
      tabs.push('<button class="seg" type="button" role="tab" data-hubgo="' + TABS[i].go + '"' +
        ' data-tab="' + TABS[i].id + '" aria-selected="false" aria-controls="appsPane-' + TABS[i].id + '">' +
        '<span class="tIcon" aria-hidden="true">' + TABS[i].icon + '</span>' + TABS[i].label + '</button>');
    }
    var panes = [];
    for (var j = 0; j < TABS.length; j++) {
      panes.push('<div class="hubPane hide" id="appsPane-' + TABS[j].id + '" data-pane="' + TABS[j].id +
        '" role="tabpanel" aria-label="' + TABS[j].label + '"></div>');
    }
    return '<div data-apps-shell="1">' +
      '<div class="pageHead">' +
      '<div class="pageHeadTop"><h1 class="pageTitle">앱스</h1><p class="eyebrow">APPS</p></div>' +
      '<p class="pageSub">오늘의 식사(맛집·식사 기록), 행운권 추첨(경품 룰렛), AI 앱스 목록을 탭으로 전환합니다.</p>' +
      '</div>' +
      '<div class="segTabs2 hubTabs" role="tablist" aria-label="앱스 탭">' + tabs.join('') + '</div>' +
      panes.join('') +
      '</div>';
  }

  function roulettePaneHtml() {
    return '<div class="embedBar">' +
      '<div class="embedTxt"><b>🎡 행운권 추첨</b>' +
      '<span>참석자 명단과 경품을 넣고 룰렛을 돌려 당첨자를 뽑습니다. 경품 설정과 당첨 기록은 구글 드라이브에 저장됩니다.</span></div>' +
      '<div class="embedActions">' +
      '<a class="btn sm primary" href="./apps/roulette/index.html" target="_blank" rel="noopener">새 창에서 크게 열기 ↗</a>' +
      '</div></div>' +
      '<iframe class="embedFrame" src="./apps/roulette/index.html" title="행운권 추첨 (송년회 경품 룰렛)" loading="lazy"></iframe>';
  }

  function renderPane(id) {
    var pane = document.getElementById('appsPane-' + id);
    if (!pane) return;
    if (id === 'roulette') {
      if (!pane.getAttribute('data-built')) {
        pane.innerHTML = roulettePaneHtml();
        pane.setAttribute('data-built', '1');
      }
      return;
    }
    var mod = id === 'meals' ? window.HubViews.meals : window.HubViews.apps;
    if (!mod) return;
    mod.render(pane);
    if (!bound[id] && typeof mod.bind === 'function') {
      mod.bind(pane);
      bound[id] = true;
    }
  }

  function render(root, tab) {
    if (!root) return;
    var active = tabOf(tab).id;
    if (!root.querySelector('[data-apps-shell]')) root.innerHTML = shellHtml();
    var shell = root.querySelector('[data-apps-shell]');
    if (!shell) return;

    var btns = shell.querySelectorAll('[data-tab]');
    for (var i = 0; i < btns.length; i++) {
      var on = btns[i].getAttribute('data-tab') === active;
      btns[i].classList.toggle('on', on);
      btns[i].setAttribute('aria-selected', on ? 'true' : 'false');
    }
    var panes = shell.querySelectorAll('[data-pane]');
    for (var j = 0; j < panes.length; j++) {
      panes[j].classList.toggle('hide', panes[j].getAttribute('data-pane') !== active);
    }
    renderPane(active);
  }

  function bind() { /* 탭 클릭은 hub.js 의 [data-hubgo] 위임이 처리합니다 */ }

  return { render: render, bind: bind, TABS: TABS };
})();
