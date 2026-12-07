/* =========================================================
   발전지표 — 중장기 발전계획 지표 관리
   ---------------------------------------------------------
   · 4대 전략 영역별 목표치와 현재 실적, 달성률을 확인합니다.
   · 달성(100% 이상) · 순항(85% 이상) · 주의(85% 미만) 배지로 구분합니다.
   · 관리자는 실적을 입력하고 새 지표를 추가할 수 있습니다.
   · 자료는 구글 시트 '앱_설정'(kpi_data)에 저장됩니다.
   ========================================================= */
window.HubViews = window.HubViews || {};

window.HubViews.kpi = (function () {
  'use strict';

  var U = window.HubUI;
  var D = window.HubDocs;
  var C = window.HubCharts;

  var KEY = 'kpi';
  var state = { strategy: 'all' };
  var rootEl = null;
  var pulled = false;

  function admin() { return window.HubAuth.isAdmin(); }
  function doc() {
    var d = D.open(KEY);
    if (!d || !Array.isArray(d.items)) return { period: '', strategies: [], items: [] };
    return d;
  }
  function strategies() { return doc().strategies || []; }
  function items() { return doc().items || []; }
  function num(v) { return (v == null || v === '' || isNaN(Number(v))) ? null : Number(v); }
  function rate(it) {
    var t = num(it.target), c = num(it.current);
    if (!t || t <= 0 || c == null) return null;
    return c / t * 100;
  }
  function stateOf(it) {
    var r = rate(it);
    if (r == null) return 'none';
    if (r >= 100) return 'done';
    if (r >= 85) return 'ok';
    return 'warn';
  }
  var STATE_LABEL = { done: '달성', ok: '순항', warn: '주의', none: '미입력' };
  function stratName(id) {
    var list = strategies();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i].name;
    return '기타';
  }
  function stratShort(id) {
    var list = strategies();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i].short || list[i].name;
    return '기타';
  }
  function mean(list) {
    var s = 0, n = 0;
    for (var i = 0; i < list.length; i++) {
      var r = rate(list[i]);
      if (r != null) { s += r; n++; }
    }
    return n ? s / n : 0;
  }
  function counts(list) {
    var c = { done: 0, ok: 0, warn: 0, none: 0 };
    for (var i = 0; i < list.length; i++) c[stateOf(list[i])]++;
    return c;
  }
  function saveItems(list) {
    var d = doc();
    d.items = list;
    D.save(KEY, d);
    U.toast('발전지표를 저장했습니다.');
  }

  /* ---------------- 전체 요약 ---------------- */
  function summary() {
    var d = doc();
    var list = items();
    var avg = mean(list);
    var c = counts(list);
    return '<section class="kpiSummary card">' +
      '<div class="gaugeBox">' + C.gauge(avg) + '</div>' +
      '<div class="kpiSummaryMain">' +
      '<p class="kpiLabel">전체 평균 달성률</p>' +
      '<p class="kpiValue">' + C.fmt(avg, 1) + '<i>%</i></p>' +
      '<p class="kpiMeta">' + U.esc(d.period || '기준 분기 미지정') + ' · 지표 ' + list.length + '개 · ' + U.esc(d.plan || '중장기 발전계획') + '</p>' +
      '<div class="statusRow">' +
      '<span class="stateBadge s-done">달성 ' + c.done + '</span>' +
      '<span class="stateBadge s-ok">순항 ' + c.ok + '</span>' +
      '<span class="stateBadge s-warn">주의 ' + c.warn + '</span>' +
      (c.none ? '<span class="stateBadge s-none">미입력 ' + c.none + '</span>' : '') +
      '</div></div>' +
      '</section>';
  }

  /* ---------------- 전략 영역 카드 ---------------- */
  function strategyCards() {
    var list = strategies();
    if (!list.length) return '';
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var s = list[i];
      var mine = items().filter(function (x) { return x.strategy === s.id; });
      var avg = mean(mine);
      var c = counts(mine);
      out.push('<button type="button" class="stratCard card' + (state.strategy === s.id ? ' on' : '') + '" data-strategy="' + U.esc(s.id) + '">' +
        '<div class="stratHead">' + C.gauge(avg) +
        '<div class="stratTxt"><b>' + U.esc(s.name) + '</b><p>' + U.esc(s.desc || '') + '</p></div></div>' +
        '<p class="stratMeta">지표 ' + mine.length + '개 · 달성 ' + c.done + ' · 순항 ' + c.ok + ' · 주의 ' + c.warn + '</p>' +
        '</button>');
    }
    return '<div class="stratGrid">' + out.join('') + '</div>';
  }

  /* ---------------- 관리 필요 지표 ---------------- */
  function riskBox() {
    var list = items().filter(function (it) { return stateOf(it) === 'warn'; });
    if (!list.length) return '';
    var rows = [];
    for (var i = 0; i < list.length; i++) {
      var it = list[i];
      rows.push('<li><b>' + U.esc(it.name) + '</b> — ' + C.fmt(rate(it), 1) + '% · ' +
        U.esc(it.owner || '담당 미지정') + ' · ' + C.fmt(num(it.current)) + '/' + C.fmt(num(it.target)) + ' ' + U.esc(it.unit || '') + '</li>');
    }
    return '<section class="riskBox"><p class="riskTitle"><span aria-hidden="true">⚠️</span> 관리가 필요한 지표 ' + list.length + '개 <small>달성률 85% 미만</small></p>' +
      '<ul class="riskList">' + rows.join('') + '</ul></section>';
  }

  /* ---------------- 지표 목록 ---------------- */
  function filterChips() {
    var all = items();
    var chips = ['<button type="button" class="fChip' + (state.strategy === 'all' ? ' on' : '') + '" data-filter="all">전체<i>' + all.length + '</i></button>'];
    var list = strategies();
    for (var i = 0; i < list.length; i++) {
      var s = list[i];
      var n = all.filter(function (x) { return x.strategy === s.id; }).length;
      chips.push('<button type="button" class="fChip' + (state.strategy === s.id ? ' on' : '') + '" data-filter="' + U.esc(s.id) + '">' +
        U.esc(s.name) + '<i>' + n + '</i></button>');
    }
    return '<div class="filterBar" role="group" aria-label="전략 영역 필터">' + chips.join('') + '</div>';
  }

  function itemRows() {
    var adm = admin();
    var list = items().filter(function (it) {
      return state.strategy === 'all' || it.strategy === state.strategy;
    });
    if (!list.length) return U.empty('🎯', '해당 영역에 등록된 지표가 없습니다', '관리자로 로그인하면 지표를 추가할 수 있습니다.');
    var rows = [];
    for (var i = 0; i < list.length; i++) {
      var it = list[i];
      var r = rate(it);
      var st = stateOf(it);
      var w = r == null ? 0 : Math.min(100, r);
      rows.push('<div class="goalRow">' +
        '<div class="goalMain">' +
        '<div class="goalTop"><b>' + U.esc(it.name) + '</b>' +
        '<span class="stateBadge s-' + st + '">' + STATE_LABEL[st] + '</span>' +
        '<span class="stratTag">' + U.esc(stratShort(it.strategy)) + '</span></div>' +
        '<p class="goalMeta">' + U.esc(it.owner || '담당 미지정') + (it.due ? ' · 기한 ' + U.esc(it.due) : '') +
        (it.note ? ' · ' + U.esc(it.note) : '') + '</p>' +
        '</div>' +
        '<div class="goalNums"><b>' + C.fmt(num(it.current)) + '</b><span>/ ' + C.fmt(num(it.target)) + ' ' + U.esc(it.unit || '') + '</span></div>' +
        '<div class="goalBar">' +
        '<span class="pbar"><i class="t-' + st + '" style="width:' + w.toFixed(1) + '%"></i></span>' +
        '<span class="pbarNum t-' + st + '">' + (r == null ? '—' : C.fmt(r, 1) + '%') + '</span>' +
        '</div>' +
        (adm ? '<div class="goalActions">' +
          '<button class="miniBtn" type="button" data-edit="' + U.esc(it.id) + '">실적 입력</button>' +
          '<button class="miniBtn danger" type="button" data-del="' + U.esc(it.id) + '">삭제</button></div>' : '') +
        '</div>');
    }
    return '<div class="goalList">' + rows.join('') + '</div>';
  }

  /* ---------------- 관리자 입력 ---------------- */
  function findItem(id) {
    var list = items();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function goalFields() {
    var opts = [];
    var list = strategies();
    for (var i = 0; i < list.length; i++) opts.push({ value: list[i].id, label: list[i].name });
    return [
      { key: 'name', label: '지표명', required: true, placeholder: '예: 연구비 수주 총액' },
      { key: 'strategy', label: '전략 영역', type: 'select', required: true, options: opts },
      { key: 'unit', label: '단위', placeholder: '예: 억원, 건, 개사, 명', required: true },
      { key: 'target', label: '목표치', type: 'number', required: true, placeholder: '0' },
      { key: 'current', label: '현재 실적', type: 'number', placeholder: '0', hint: '입력하면 달성률과 상태 배지가 다시 계산됩니다.' },
      { key: 'owner', label: '담당 부서', placeholder: '예: 산학기획팀' },
      { key: 'due', label: '목표 시기', placeholder: '예: 2026-12' },
      { key: 'note', label: '메모', placeholder: '예: 전년 512억 원 대비 10.9% 증가' }
    ];
  }
  function openForm(existing) {
    var vals = existing ? {
      name: existing.name, strategy: existing.strategy, unit: existing.unit,
      target: existing.target == null ? '' : String(existing.target),
      current: existing.current == null ? '' : String(existing.current),
      owner: existing.owner || '', due: existing.due || '', note: existing.note || ''
    } : { strategy: (strategies()[0] || {}).id || '' };
    U.form(existing ? '지표 실적 수정' : '발전지표 추가',
      '목표치와 현재 실적을 입력하면 달성률과 상태 배지가 자동으로 계산됩니다.',
      goalFields(), vals, '저장').then(function (v) {
        if (!v) return;
        var list = D.clone(items());
        var rec = {
          id: existing ? existing.id : ('kp' + new Date().getTime().toString(36)),
          strategy: v.strategy,
          name: v.name,
          unit: v.unit,
          target: Number(String(v.target || '0').replace(/,/g, '')) || 0,
          current: String(v.current || '').trim() === '' ? null : Number(String(v.current).replace(/,/g, '')),
          owner: v.owner || '',
          due: v.due || '',
          note: v.note || ''
        };
        if (existing) {
          for (var i = 0; i < list.length; i++) if (list[i].id === existing.id) list[i] = rec;
        } else {
          list.push(rec);
        }
        saveItems(list);
      });
  }
  function delItem(id) {
    var it = findItem(id);
    if (!it) return;
    U.confirm('지표 삭제', '“' + it.name + '” 지표를 지웁니다.', '삭제').then(function (ok) {
      if (!ok) return;
      saveItems(items().filter(function (x) { return x.id !== id; }));
    });
  }
  function resetAll() {
    U.confirm('예시 자료로 되돌리기', '이 브라우저의 발전지표 자료를 지우고 설정 파일의 예시 값으로 돌아갑니다.', '되돌리기').then(function (ok) {
      if (!ok) return;
      D.reset(KEY);
      U.toast('예시 자료로 되돌렸습니다.');
    });
  }

  /* ---------------- 화면 ---------------- */
  function render(root) {
    if (!root) return;
    rootEl = root;
    var adm = admin();
    root.innerHTML =
      '<div class="pageHead"><p class="eyebrow">KPI · 중장기 발전계획</p>' +
      '<h1 class="pageTitle">중장기 발전계획 지표 관리</h1>' +
      '<p class="pageSub">4대 전략 영역의 목표치와 현재 실적을 비교합니다. 달성 100% 이상 · 순항 85% 이상 · 주의 85% 미만.</p></div>' +
      '<div class="dashHeadActions">' + D.badge(KEY) +
      (adm ? '<span class="spacer"></span><button class="btn sm primary" type="button" data-add="goal">+ 지표 추가</button>' +
        '<button class="btn sm ghost" type="button" data-reset="1">예시로 되돌리기</button>' : '') +
      '</div>' +
      U.banner('note', '<b>예시 수치입니다.</b> 실제 발전계획 목표·실적으로 그대로 바꿔 쓸 수 있습니다. ' +
        (adm ? '관리자이므로 [실적 입력]으로 현재 값을 갱신하세요.' : '관리자에게 실적 반영을 요청하세요.')) +
      summary() +
      strategyCards() +
      riskBox() +
      '<section class="dashSection"><div class="secHead"><h2>전략 영역별 지표</h2>' +
      '<span class="count">' + items().length + '개 지표</span><span class="spacer"></span>' +
      (adm ? '<button class="btn sm primary" type="button" data-add="goal">+ 지표 추가</button>' : '') +
      '</div>' + filterChips() + itemRows() + '</section>' +
      (adm ? '<section class="adminBox"><div class="adminBoxHead"><h3>관리자 · 발전지표 관리</h3>' +
        '<p>실적을 입력하면 달성률·상태 배지·영역 평균이 함께 바뀝니다. 저장하면 구글 시트 kpi_data 에 기록됩니다.</p></div>' +
        '<div class="ctaRow"><button class="btn sm primary" type="button" data-add="goal">+ 지표 추가</button>' +
        '<button class="btn sm ghost" type="button" data-reset="1">예시 자료로 되돌리기</button></div></section>' : '');

    if (!pulled) { pulled = true; D.pull(KEY); }
  }

  function bind(root) {
    root.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      var chip = t.closest('[data-filter]');
      if (chip) { state.strategy = chip.getAttribute('data-filter'); render(root); return; }
      var sc = t.closest('[data-strategy]');
      if (sc) {
        var id = sc.getAttribute('data-strategy');
        state.strategy = (state.strategy === id) ? 'all' : id;
        render(root);
        return;
      }
      if (t.closest('[data-add="goal"]')) { openForm(null); return; }
      var ed = t.closest('[data-edit]');
      if (ed) { openForm(findItem(ed.getAttribute('data-edit'))); return; }
      var dl = t.closest('[data-del]');
      if (dl) { delItem(dl.getAttribute('data-del')); return; }
      if (t.closest('[data-reset]')) { resetAll(); return; }
    });
  }

  return { render: render, bind: bind };
})();
