/* =========================================================
   재무회계 — 산학협력단 재무회계표 파악
   ---------------------------------------------------------
   · 산학협력단 회계처리규칙 기준으로 수익과 비용을 나눠 보고,
     예산 대비 집행률과 계정과목별 금액을 확인합니다.
   · 관리자는 계정과목을 추가하고 금액을 고칠 수 있습니다.
   · 자료는 구글 시트 '앱_설정'(finance_data)에 저장됩니다.
   ========================================================= */
window.HubViews = window.HubViews || {};

window.HubViews.finance = (function () {
  'use strict';

  var U = window.HubUI;
  var D = window.HubDocs;
  var C = window.HubCharts;

  var KEY = 'finance';
  var TYPES = ['수익', '비용', '자산', '부채'];
  var state = { filter: '전체', q: '' };
  var rootEl = null;
  var pulled = false;

  function admin() { return window.HubAuth.isAdmin(); }
  function doc() {
    var d = D.open(KEY);
    if (!d || !Array.isArray(d.accounts)) return { year: new Date().getFullYear(), unit: '백만원', accounts: [] };
    return d;
  }
  function accounts() { return doc().accounts || []; }
  function num(v) { return (v == null || v === '' || isNaN(Number(v))) ? null : Number(v); }
  function sumType(type) {
    var list = accounts(), s = 0;
    for (var i = 0; i < list.length; i++) if (list[i].type === type) s += num(list[i].amount) || 0;
    return s;
  }
  function sumBudget(type) {
    var list = accounts(), s = 0;
    for (var i = 0; i < list.length; i++) if (list[i].type === type) s += num(list[i].budget) || 0;
    return s;
  }
  function eok(v) { return C.fmt((Number(v) || 0) / 100, 1); }
  function rateLabel(amount, budget) {
    if (!budget) return '—';
    return C.pctLabel((Number(amount) - Number(budget)) / Number(budget) * 100);
  }

  /* ---------------- 요약 카드 ---------------- */
  function summaryCards() {
    var d = doc();
    var rev = sumType('수익'), exp = sumType('비용');
    var revB = sumBudget('수익'), expB = sumBudget('비용');
    var gap = rev - exp;
    var execRate = expB ? (exp / expB * 100) : null;
    return '<div class="kpiGrid">' +
      '<div class="kpiCard"><p class="kpiLabel">총수익</p><p class="kpiValue">' + eok(rev) + '<i>억 원</i></p>' +
      '<p class="kpiFoot"><span class="kpiDelta flat">' + C.fmt(revB) + ' 백만원 계획</span></p>' +
      '<p class="kpiMeta">' + d.year + '년 · 수익 계정 ' + accounts().filter(function (a) { return a.type === '수익'; }).length + '개</p></div>' +
      '<div class="kpiCard"><p class="kpiLabel">총비용</p><p class="kpiValue">' + eok(exp) + '<i>억 원</i></p>' +
      '<p class="kpiFoot"><span class="kpiDelta flat">' + C.fmt(expB) + ' 백만원 예산</span></p>' +
      '<p class="kpiMeta">집행률 ' + (execRate == null ? '—' : C.fmt(execRate, 1) + '%') + '</p></div>' +
      '<div class="kpiCard"><p class="kpiLabel">수지차 (수익 − 비용)</p>' +
      '<p class="kpiValue ' + (gap >= 0 ? 'up' : 'down') + '">' + eok(gap) + '<i>억 원</i></p>' +
      '<p class="kpiFoot"><span class="kpiDelta ' + (gap >= 0 ? 'up' : 'down') + '">' + (gap >= 0 ? '운영수지 흑자' : '운영수지 적자') + '</span></p>' +
      '<p class="kpiMeta">' + C.fmt(Math.abs(gap)) + ' 백만원 ' + (gap >= 0 ? '흑자' : '적자') + '</p></div>' +
      '<div class="kpiCard"><p class="kpiLabel">예산 집행률 (비용)</p>' +
      '<p class="kpiValue">' + (execRate == null ? '—' : C.fmt(execRate, 1)) + '<i>%</i></p>' +
      '<p class="kpiFoot"><span class="kpiDelta flat">예산 ' + C.fmt(expB) + ' · 집행 ' + C.fmt(exp) + '</span></p>' +
      '<p class="kpiMeta">단위 백만원</p></div>' +
      '</div>';
  }

  /* ---------------- 수익·비용 구성 ---------------- */
  function composition(type, tone) {
    var list = accounts().filter(function (a) { return a.type === type; });
    var total = 0, i;
    for (i = 0; i < list.length; i++) total += num(list[i].amount) || 0;
    var rows = [];
    list.sort(function (a, b) { return (num(b.amount) || 0) - (num(a.amount) || 0); });
    for (i = 0; i < list.length; i++) {
      var a = list[i];
      var amt = num(a.amount) || 0;
      var share = total ? amt / total * 100 : 0;
      rows.push('<div class="finRow">' +
        '<div class="finRowTop"><b>' + U.esc(a.name) + '</b>' +
        '<span class="finAmt">' + C.fmt(amt) + '</span>' +
        '<em>' + C.fmt(share, 1) + '%</em></div>' +
        '<span class="miniBar ' + tone + '"><i style="width:' + Math.min(100, share).toFixed(1) + '%"></i></span>' +
        '</div>');
    }
    if (!rows.length) rows.push('<p class="empty">등록된 계정이 없습니다.</p>');
    return '<section class="finCard card">' +
      '<div class="cardHead2"><h2>' + U.esc(type) + ' 구성</h2><span class="count">' + list.length + '개 계정</span></div>' +
      '<p class="finTotal">' + C.fmt(total) + ' <small>백만원 · ' + eok(total) + '억 원</small></p>' +
      '<div class="finRows">' + rows.join('') + '</div>' +
      '</section>';
  }

  /* ---------------- 예산 대비 집행률 막대 ---------------- */
  function rateRow(a) {
    var amount = num(a.amount) || 0, budget = num(a.budget);
    var p = budget ? amount / budget * 100 : null;
    var tone = p == null ? '' : (p > 100 ? 'over' : (p >= 90 ? 'ok' : 'under'));
    var diff = budget ? amount - budget : null;
    return '<div class="rateRow">' +
      '<div class="rateTop"><b>' + U.esc(a.name) + '</b>' +
      '<span class="rateNum ' + tone + '">' + (p == null ? '—' : C.fmt(p, 1) + '%') + '</span></div>' +
      '<span class="rateBar ' + tone + '"><i style="width:' + (p == null ? 0 : Math.min(100, p)).toFixed(1) + '%"></i></span>' +
      '<p class="rateMeta">' + (budget ? '예산 ' + C.fmt(budget) + ' · 실적 ' + C.fmt(amount) +
        ' · 차액 <b class="' + (diff >= 0 ? 'down' : 'up') + '">' + (diff > 0 ? '+' : '') + C.fmt(diff) + '</b>' : '예산 없음') +
      '</p></div>';
  }
  function rateChart() {
    var list = accounts().filter(function (a) { return a.budget != null && a.budget !== ''; });
    var exp = list.filter(function (a) { return a.type === '비용'; });
    var rev = list.filter(function (a) { return a.type === '수익'; });
    var blocks = [];
    if (exp.length) {
      blocks.push('<div class="rateBlock"><h3 class="rateBlockTitle">비용 집행률</h3>' + exp.map(rateRow).join('') + '</div>');
    }
    if (rev.length) {
      blocks.push('<div class="rateBlock"><h3 class="rateBlockTitle">수익 계획 대비 실적</h3>' + rev.map(rateRow).join('') + '</div>');
    }
    if (!blocks.length) return '';
    return '<section class="chartCard card">' +
      '<div class="chartHead"><div><h2>예산 대비 집행률</h2><p>예산(계획) 대비 실제 집행·실적 금액입니다. 100%를 넘으면 빨간색으로 표시됩니다.</p></div>' +
      '<span class="unitTag">단위 백만원</span></div>' +
      '<div class="rateGrid">' + blocks.join('') + '</div>' +
      '</section>';
  }

  /* ---------------- 계정과목 표 ---------------- */
  function filterList() {
    return ['전체', '수익', '비용', '자산·부채'];
  }
  function matches(a) {
    var f = state.filter;
    if (f === '수익' || f === '비용') { if (a.type !== f) return false; }
    else if (f === '자산·부채') { if (a.type !== '자산' && a.type !== '부채') return false; }
    var q = state.q.trim().toLowerCase();
    if (!q) return true;
    return (String(a.name || '') + ' ' + String(a.code || '') + ' ' + String(a.group || '') + ' ' + String(a.note || ''))
      .toLowerCase().indexOf(q) >= 0;
  }
  function tableHtml() {
    var all = accounts();
    var chips = [];
    for (var f = 0; f < filterList().length; f++) {
      var key = filterList()[f];
      var n = all.filter(function (a) {
        if (key === '전체') return true;
        if (key === '자산·부채') return a.type === '자산' || a.type === '부채';
        return a.type === key;
      }).length;
      chips.push('<button type="button" class="fChip' + (state.filter === key ? ' on' : '') + '" data-filter="' + U.esc(key) + '">' +
        U.esc(key) + '<i>' + n + '</i></button>');
    }
    var list = all.filter(matches);
    var adm = admin();
    var totalRev = 0, totalExp = 0, totalRevB = 0, totalExpB = 0;
    for (var i = 0; i < list.length; i++) {
      if (list[i].type === '수익') { totalRev += num(list[i].amount) || 0; totalRevB += num(list[i].budget) || 0; }
      if (list[i].type === '비용') { totalExp += num(list[i].amount) || 0; totalExpB += num(list[i].budget) || 0; }
    }

    var rows = [];
    for (var r = 0; r < list.length; r++) {
      var a = list[r];
      var budget = num(a.budget), amount = num(a.amount);
      var p = budget ? amount / budget * 100 : null;
      var tone = p == null ? '' : (p > 100 ? 'over' : (p >= 90 ? 'ok' : 'under'));
      var share = '';
      if (a.type === '수익') share = sumType('수익') ? amount / sumType('수익') * 100 : 0;
      else if (a.type === '비용') share = sumType('비용') ? amount / sumType('비용') * 100 : 0;
      rows.push('<tr>' +
        '<td class="code">' + U.esc(a.code || '—') + '</td>' +
        '<th scope="row" class="rowName"><b>' + U.esc(a.name) + '</b>' + (a.group ? '<small>' + U.esc(a.group) + '</small>' : '') +
        (a.note ? '<em>' + U.esc(a.note) + '</em>' : '') + '</th>' +
        '<td><span class="typeTag t-' + U.esc(a.type) + '">' + U.esc(a.type) + '</span></td>' +
        '<td class="num">' + (budget == null ? '—' : C.fmt(budget)) + '</td>' +
        '<td class="num">' + C.fmt(amount) + '</td>' +
        '<td class="num ' + tone + '">' + (p == null ? '—' : C.fmt(p, 1) + '%') + '</td>' +
        '<td class="num">' + (share === '' ? '—' : C.fmt(share, 1) + '%') + '</td>' +
        (adm ? '<td class="num tblBtns"><button class="miniBtn" type="button" data-edit="' + U.esc(a.id) + '">수정</button>' +
          '<button class="miniBtn danger" type="button" data-del="' + U.esc(a.id) + '">삭제</button></td>' : '') +
        '</tr>');
    }
    if (!rows.length) rows.push('<tr><td colspan="' + (adm ? 8 : 7) + '" class="emptyCell">조건에 맞는 계정과목이 없습니다.</td></tr>');

    var footRows = [];
    function footRow(label, amount, budget) {
      var rate = budget ? amount / budget * 100 : null;
      return '<tr><th scope="row" colspan="3">' + U.esc(label) + '</th>' +
        '<td class="num">' + (budget ? C.fmt(budget) : '—') + '</td>' +
        '<td class="num">' + C.fmt(amount) + '</td>' +
        '<td class="num">' + (rate == null ? '—' : C.fmt(rate, 1) + '%') + '</td>' +
        '<td class="num">100.0%</td>' + (adm ? '<td></td>' : '') + '</tr>';
    }
    var showTotals = state.filter !== '자산·부채';
    if (showTotals && totalRev) footRows.push(footRow('수익 합계', totalRev, totalRevB));
    if (showTotals && totalExp) footRows.push(footRow('비용 합계', totalExp, totalExpB));
    var foot = footRows.length ? '<tfoot>' + footRows.join('') + '</tfoot>' : '';

    return '<section class="dashSection">' +
      '<div class="secHead"><h2>계정과목 요약</h2><span class="count">' + list.length + '건</span>' +
      '<span class="spacer"></span>' +
      '<label class="searchBox compact"><span aria-hidden="true">🔎</span>' +
      '<input type="search" data-search="1" value="' + U.esc(state.q) + '" placeholder="계정명·코드 검색" aria-label="계정과목 검색"></label>' +
      (adm ? '<button class="btn sm primary" type="button" data-add="account">+ 계정과목 추가</button>' : '') +
      '</div>' +
      '<div class="filterBar" role="group" aria-label="구분 필터">' + chips.join('') + '</div>' +
      '<div class="tableWrap"><table class="statTable"><caption class="srOnly">계정과목별 예산·실적 요약표</caption>' +
      '<thead><tr><th scope="col">코드</th><th scope="col">계정과목</th><th scope="col">구분</th>' +
      '<th scope="col" class="num">예산(계획)</th><th scope="col" class="num">실적</th>' +
      '<th scope="col" class="num">집행률</th><th scope="col" class="num">구성비</th>' +
      (adm ? '<th scope="col" class="num">관리</th>' : '') + '</tr></thead>' +
      '<tbody>' + rows.join('') + '</tbody>' + foot + '</table></div>' +
      '<p class="tableNote">단위 백만원. 자산·부채 계정은 예산이 없어 집행률 대신 비중을 표시합니다. ' +
      '집행률 90% 미만은 파란색, 100% 초과는 빨간색입니다.</p>' +
      '</section>';
  }

  /* ---------------- 관리자 입력 ---------------- */
  function accFields() {
    return [
      { key: 'code', label: '계정 코드', placeholder: '예: 4110' },
      { key: 'name', label: '계정과목', required: true, placeholder: '예: 국고 연구수익' },
      { key: 'type', label: '구분', type: 'select', required: true, options: TYPES },
      { key: 'group', label: '세부 구분', placeholder: '예: 국고 / 지자체 / 인건비' },
      { key: 'budget', label: '예산(계획) · 백만원', type: 'number', placeholder: '0', hint: '자산·부채는 비워 두세요.' },
      { key: 'amount', label: '실적 금액 · 백만원', type: 'number', placeholder: '0', required: true },
      { key: 'note', label: '비고', placeholder: '예: 정부 R&D·부처 사업' }
    ];
  }
  function findAcc(id) {
    var list = accounts();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function openForm(existing) {
    var vals = existing ? {
      code: existing.code || '', name: existing.name || '', type: existing.type || '수익',
      group: existing.group || '',
      budget: existing.budget == null ? '' : String(existing.budget),
      amount: existing.amount == null ? '' : String(existing.amount),
      note: existing.note || ''
    } : { type: '수익' };
    U.form(existing ? '계정과목 수정' : '계정과목 추가',
      '금액 단위는 백만원입니다. 예: 246억 원 → 24600',
      accFields(), vals, '저장').then(function (v) {
        if (!v) return;
        var d = doc();
        var list = D.clone(d.accounts || []);
        var rec = {
          id: existing ? existing.id : ('fn' + new Date().getTime().toString(36)),
          code: v.code || '',
          name: v.name,
          type: v.type,
          group: v.group || '',
          budget: String(v.budget || '').trim() === '' ? null : Number(String(v.budget).replace(/,/g, '')),
          amount: Number(String(v.amount || '0').replace(/,/g, '')) || 0,
          note: v.note || ''
        };
        if (existing) {
          for (var i = 0; i < list.length; i++) if (list[i].id === existing.id) list[i] = rec;
        } else {
          list.push(rec);
        }
        d.accounts = list;
        D.save(KEY, d);
        U.toast('재무회계 계정을 저장했습니다.');
      });
  }
  function delAcc(id) {
    var a = findAcc(id);
    if (!a) return;
    U.confirm('계정 삭제', '“' + a.name + '” 계정을 지웁니다.', '삭제').then(function (ok) {
      if (!ok) return;
      var d = doc();
      d.accounts = (d.accounts || []).filter(function (x) { return x.id !== id; });
      D.save(KEY, d);
      U.toast('삭제했습니다.');
    });
  }
  function resetAll() {
    U.confirm('예시 자료로 되돌리기', '이 브라우저의 재무회계 자료를 지우고 설정 파일의 예시 값으로 돌아갑니다.', '되돌리기').then(function (ok) {
      if (!ok) return;
      D.reset(KEY);
      U.toast('예시 자료로 되돌렸습니다.');
    });
  }

  /* ---------------- 화면 ---------------- */
  function render(root) {
    if (!root) return;
    var d = doc();
    var adm = admin();
    root.innerHTML =
      '<div class="pageHead"><p class="eyebrow">FINANCE · 재무회계</p>' +
      '<h1 class="pageTitle">재무회계표 파악</h1>' +
      '<p class="pageSub">' + U.esc(d.year) + '년 산학협력단 수익·비용·자산·부채를 계정과목별로 확인합니다. ' +
      U.esc(d.basis || '산학협력단 회계처리규칙 기준') + '</p></div>' +
      '<div class="dashHeadActions">' + D.badge(KEY) +
      (adm ? '<span class="spacer"></span><button class="btn sm ghost" type="button" data-reset="1">예시로 되돌리기</button>' : '') +
      '</div>' +
      U.banner('note', '<b>예시 수치입니다.</b> 실제 결산·예산 자료로 그대로 바꿔 쓸 수 있습니다. ' +
        (adm ? '관리자이므로 표의 [수정]과 [+ 계정과목 추가]로 실제 금액을 입력하세요.' : '관리자에게 실제 금액 반영을 요청하세요.')) +
      summaryCards() +
      '<div class="finSplit">' + composition('수익', 'rev') + composition('비용', 'exp') + '</div>' +
      rateChart() +
      tableHtml() +
      (adm ? '<section class="adminBox"><div class="adminBoxHead"><h3>관리자 · 재무회계 자료 관리</h3>' +
        '<p>금액을 고치면 요약 카드·구성비·집행률이 함께 바뀝니다. 저장하면 구글 시트 finance_data 에 기록됩니다.</p></div>' +
        '<div class="ctaRow"><button class="btn sm primary" type="button" data-add="account">+ 계정과목 추가</button>' +
        '<button class="btn sm ghost" type="button" data-reset="1">예시 자료로 되돌리기</button></div></section>' : '');

    if (!pulled) { pulled = true; D.pull(KEY); }
  }

  function bind(root) {
    root.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      var chip = t.closest('[data-filter]');
      if (chip) { state.filter = chip.getAttribute('data-filter'); render(root); return; }
      if (t.closest('[data-add="account"]')) { openForm(null); return; }
      var ed = t.closest('[data-edit]');
      if (ed) { openForm(findAcc(ed.getAttribute('data-edit'))); return; }
      var dl = t.closest('[data-del]');
      if (dl) { delAcc(dl.getAttribute('data-del')); return; }
      if (t.closest('[data-reset]')) { resetAll(); return; }
    });
    root.addEventListener('input', function (e) {
      var el = e.target;
      if (!el || !el.getAttribute || el.getAttribute('data-search') !== '1') return;
      /* 한글·한자 조합 중에는 다시 그리지 않는다 (조합이 끊기지 않게) */
      if (e.isComposing) { state.q = el.value; return; }
      applySearch(root, el);
    });
    root.addEventListener('compositionend', function (e) {
      var el = e.target;
      if (el && el.getAttribute && el.getAttribute('data-search') === '1') applySearch(root, el);
    });
  }

  function applySearch(root, el) {
    state.q = el.value;
    var pos = el.selectionStart;
    render(root);
    var again = root.querySelector('[data-search="1"]');
    if (again) { again.focus(); try { again.setSelectionRange(pos, pos); } catch (err) {} }
  }

  return { render: render, bind: bind };
})();
