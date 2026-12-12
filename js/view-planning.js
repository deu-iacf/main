/* =========================================================
   기획·성과 — 산학협력실태조사 · 재무제표 · 중장기 성과지표 통합 화면
   ---------------------------------------------------------
   · 상단 서브 탭 3개로 한 화면에서 전환합니다.
   · 각 탭은 기존 화면(view-survey / view-finance / view-kpi)을 그대로 씁니다.
     (그래프·표·관리자 입력·구글 시트 저장 기능 모두 동일)
   · 주소(#/survey, #/finance, #/kpi)로 바로 들어와도 해당 탭이 열립니다.
   ========================================================= */
window.HubViews = window.HubViews || {};

window.HubViews.planning = (function () {
  'use strict';

  var TABS = [
    { id: 'survey', go: 'survey', label: '산학협력실태조사', icon: '📈' },
    { id: 'finance', go: 'finance', label: '산학협력단 재무제표', icon: '💰' },
    { id: 'kpi', go: 'kpi', label: '중장기 발전과제 성과지표', icon: '🎯' }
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
        ' data-tab="' + TABS[i].id + '" aria-selected="false" aria-controls="planPane-' + TABS[i].id + '">' +
        '<span class="tIcon" aria-hidden="true">' + TABS[i].icon + '</span>' + TABS[i].label + '</button>');
    }
    var panes = [];
    for (var j = 0; j < TABS.length; j++) {
      panes.push('<div class="hubPane hide" id="planPane-' + TABS[j].id + '" data-pane="' + TABS[j].id +
        '" role="tabpanel" aria-label="' + TABS[j].label + '"></div>');
    }
    return '<div data-planning-shell="1">' +
      '<div class="pageHead">' +
      '<div class="pageHeadTop"><h1 class="pageTitle">기획·성과</h1><p class="eyebrow">PLANNING</p></div>' +
      '<p class="pageSub">산학협력실태조사 · 산학협력단 재무제표 · 중장기 발전과제 성과지표를 탭으로 전환해 봅니다.</p>' +
      '</div>' +
      '<div class="segTabs2 hubTabs" role="tablist" aria-label="기획·성과 탭">' + tabs.join('') + '</div>' +
      panes.join('') +
      '</div>';
  }

  function render(root, tab) {
    if (!root) return;
    var active = tabOf(tab).id;
    if (!root.querySelector('[data-planning-shell]')) root.innerHTML = shellHtml();
    var shell = root.querySelector('[data-planning-shell]');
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

    var pane = shell.querySelector('[data-pane="' + active + '"]');
    var mod = window.HubViews[active];
    if (!pane || !mod) return;
    mod.render(pane);
    if (!bound[active] && typeof mod.bind === 'function') {
      mod.bind(pane);
      bound[active] = true;
    }
  }

  /* 탭 이동은 허브의 주소 체계(#/survey 등)를 그대로 쓴다 → data-hubgo */
  function bind() { /* 탭 클릭은 hub.js 의 [data-hubgo] 위임이 처리합니다 */ }

  return { render: render, bind: bind, TABS: TABS };
})();
