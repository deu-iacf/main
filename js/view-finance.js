/* =========================================================
   재무회계 — 산학협력단 재무제표 (실제 결산공고 수치)
   ---------------------------------------------------------
   · 동의대학교 산학협력단 결산공고(2023~2025회계연도)와
     2026회계연도 현금예산서(본예산)에 실린 수치만 씁니다.
   · 왼쪽(실적)은 2025회계연도 결산(2025.3.1~2026.2.28),
     오른쪽(예산)은 2026회계연도 본예산입니다.
   · 관리자는 계정과목을 추가·수정·삭제할 수 있고, 자료는
     구글 시트 '앱_설정'(finance_data_v2)에 저장됩니다.
   ========================================================= */
window.HubViews = window.HubViews || {};

window.HubViews.finance = (function () {
  'use strict';

  var U = window.HubUI;
  var D = window.HubDocs;
  var C = window.HubCharts;

  var KEY = 'finance';
  var TYPES = ['수익', '비용', '자산', '부채', '기본금'];
  var FILTERS = ['전체', '수익', '비용', '자산·부채·기본금'];
  var state = { filter: '전체', q: '' };
  var pulled = false;

  function admin() { return window.HubAuth.isAdmin(); }
  function doc() {
    var d = D.open(KEY);
    if (!d || !Array.isArray(d.accounts)) {
      return { schema: 2, fy: 2025, unit: '백만원', accounts: [], totals: {}, trend: [], balance: [], memo: [], notes: [] };
    }
    return d;
  }
  function accounts() { return doc().accounts || []; }
  function totals() { return doc().totals || {}; }
  function num(v) { return (v == null || v === '' || isNaN(Number(v))) ? null : Number(v); }
  function itemsOf(type) {
    return accounts().filter(function (a) { return a.type === type && (a.kind === 'item' || !a.kind); });
  }
  function sumOf(type) {
    var list = itemsOf(type), s = 0;
    for (var i = 0; i < list.length; i++) s += num(list[i].amount) || 0;
    return s;
  }
  function eok(v) { return C.fmt((Number(v) || 0) / 100, 1); }
  function totalOf(type) {
    var t = totals();
    if (type === '수익') return t.revenue;
    if (type === '비용') return t.expense;
    if (type === '자산') return t.assets;
    if (type === '부채') return t.liabilities;
    if (type === '기본금') return t.equity;
    return null;
  }
  function budgetOf(type) {
    var t = totals();
    if (type === '수익') return t.revenueBudget;
    if (type === '비용') return t.expenseBudget;
    return null;
  }
  function trendAt(year) {
    var tr = doc().trend || [];
    for (var i = 0; i < tr.length; i++) if (Number(tr[i].year) === Number(year)) return tr[i];
    return null;
  }

  /* ---------------- 요약 카드 ---------------- */
  function card(label, value, unit, foot, meta, tone) {
    return '<div class="kpiCard"><p class="kpiLabel">' + label + '</p>' +
      '<p class="kpiValue' + (tone ? ' ' + tone : '') + '">' + value + '<i>' + unit + '</i></p>' +
      '<p class="kpiFoot">' + foot + '</p><p class="kpiMeta">' + meta + '</p></div>';
  }
  function summaryCards() {
    var t = totals(), d = doc();
    var t25 = trendAt(2025), t24 = trendAt(2024);
    var revPc = C.pct(t25 && t25.revenue, t24 && t24.revenue);
    var expPc = C.pct(t25 && t25.expense, t24 && t24.expense);
    var opPc = C.pct(t25 && t25.operating, t24 && t24.operating);
    var debtRatio = (t.liabilities && t.equity) ? (t.liabilities / t.equity * 100) : null;
    var indRatio = (t.indirectRevenue && t.researchRevenue) ? (t.indirectRevenue / t.researchRevenue * 100) : null;
    var out = [];
    out.push(card('2025 운영수익 총계',
      eok(t.revenue), '억 원',
      '<span class="kpiDelta ' + (revPc >= 0 ? 'up' : 'down') + '">전년 대비 ' + C.pctLabel(revPc) + '</span>',
      C.fmt(t.revenue) + '백만원 · 2025.3.1~2026.2.28 결산'));
    out.push(card('2025 운영비용 합계',
      eok(t.expense), '억 원',
      '<span class="kpiDelta ' + (expPc >= 0 ? 'up' : 'down') + '">전년 대비 ' + C.pctLabel(expPc) + '</span>',
      C.fmt(t.expense) + '백만원 · 결산'));
    out.push(card('당기운영차익',
      (t.operating >= 0 ? '+' : '') + eok(t.operating), '억 원',
      '<span class="kpiDelta ' + (t.operating >= 0 ? 'up' : 'down') + '">' + (t.operating >= 0 ? '운영수지 흑자' : '운영수지 적자') + '</span>',
      C.fmt(Math.abs(t.operating)) + '백만원 흑자 · 전년 대비 ' + C.pctLabel(opPc), t.operating >= 0 ? 'up' : 'down'));
    out.push(card('2026 본예산 수입',
      eok(t.revenueBudget), '억 원',
      '<span class="kpiDelta flat">지출 예산 ' + C.fmt(t.expenseBudget) + '백만원</span>',
      C.fmt(t.revenueBudget) + '백만원 · 현금예산서(본예산)'));
    out.push(card('재무상태표 · 자산',
      eok(t.assets), '억 원',
      '<span class="kpiDelta flat">부채 ' + eok(t.liabilities) + '억 · 기본금 ' + eok(t.equity) + '억</span>',
      C.fmt(t.assets) + '백만원 · 부채÷기본금 ' + C.fmt(debtRatio, 1) + '% · 2026.2.28'));
    out.push(card('실제 간접비율',
      C.fmt(indRatio, 1), '%',
      '<span class="kpiDelta flat">간접비수익 ' + eok(t.indirectRevenue) + '억 ÷ 연구수익 ' + eok(t.researchRevenue) + '억</span>',
      '2025회계연도 결산 기준'));
    return '<div class="kpiGrid">' + out.join('') + '</div>';
  }

  /* ---------------- 연도별 추이 ---------------- */
  function trendSection() {
    var d = doc();
    var tr = d.trend || [];
    if (!tr.length) return '';
    var labels = [], rev = [], exp = [];
    for (var i = 0; i < tr.length; i++) {
      labels.push(tr[i].label || String(tr[i].year));
      rev.push(num(tr[i].revenue));
      exp.push(num(tr[i].expense));
    }
    var line = C.lineChart({
      labels: labels,
      series: [
        { name: '운영수익', values: rev, color: C.PALETTE[1] },
        { name: '운영비용', values: exp, color: C.PALETTE[0] }
      ],
      title: '운영수익·운영비용 연도별 추이',
      yFormat: function (v) { return C.fmt(v, 0); }
    });
    var ops = [];
    for (var j = 0; j < tr.length; j++) ops.push(num(tr[j].operating));
    var bar = C.barChart({
      labels: labels,
      values: ops,
      missingLabel: '산출 제외',
      title: '당기운영차익 연도별 추이',
      valueLabel: function (v) { return C.fmt(v); }
    });
    return '<section class="chartCard card">' +
      '<div class="chartHead"><div><h2>연도별 추이</h2><p>2023 → 2024 → 2025 결산 → 2026 본예산입니다. 2026 열은 결산 전 본예산이라 당기운영차익을 산출하지 않았습니다.</p></div>' +
      '<span class="unitTag">단위 백만원</span></div>' +
      '<div class="chartBody">' + line + '</div>' +
      '<div class="finSplit" style="margin-top:14px">' +
      '<div class="rateBlock"><h3 class="rateBlockTitle">당기운영차익</h3><div class="chartBody">' + bar + '</div></div>' +
      '<div class="rateBlock"><h3 class="rateBlockTitle">연도별 합계</h3>' +
      table3(tr) + '</div></div>' +
      '<p class="chartFoot">2026은 현금예산서 기준으로 수입 ' + C.fmt(totals().revenueBudget) + ' · 지출 ' + C.fmt(totals().expenseBudget) +
      '백만원이고, 현금유출 총계(투자활동 포함) ' + C.fmt(totals().expenseCashOut) + '백만원과는 다릅니다.</p>' +
      '</section>';
  }
  function table3(tr) {
    var rows = [];
    for (var i = 0; i < tr.length; i++) {
      var r = tr[i];
      rows.push('<tr><th scope="row">' + U.esc(r.label || r.year) + '</th>' +
        '<td class="num">' + C.fmt(r.revenue) + '</td>' +
        '<td class="num">' + C.fmt(r.expense) + '</td>' +
        '<td class="num">' + (r.operating == null ? '<span class="muted">—</span>' : C.fmt(r.operating)) + '</td></tr>');
    }
    return '<div class="tableWrap"><table class="statTable"><thead><tr><th scope="col">구분</th>' +
      '<th scope="col" class="num">운영수익</th><th scope="col" class="num">운영비용</th><th scope="col" class="num">당기운영차익</th>' +
      '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>';
  }

  /* ---------------- 재무상태표 ---------------- */
  function balanceSection() {
    var rows = doc().balance || [];
    if (!rows.length) return '';
    var html = [];
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      var v = r.values || [];
      html.push('<tr' + (r.total ? ' class="balTotal"' : '') + '>' +
        '<td><span class="grpTag">' + U.esc(r.group) + '</span></td>' +
        '<th scope="row" class="rowName"><b>' + U.esc(r.label) + '</b>' + (r.note ? '<em>' + U.esc(r.note) + '</em>' : '') + '</th>' +
        '<td class="num">' + C.fmt(v[0]) + '</td>' +
        '<td class="num">' + C.fmt(v[1]) + '</td>' +
        '<td class="num">' + C.fmt(v[2]) + '</td></tr>');
    }
    return '<section class="card finCard" style="margin-bottom:16px">' +
      '<div class="cardHead2"><h2>재무상태표</h2><span class="count">단위 백만원</span></div>' +
      '<div class="tableWrap"><table class="statTable"><caption class="srOnly">재무상태표 요약</caption><thead><tr>' +
      '<th scope="col">구분</th><th scope="col">계정</th>' +
      '<th scope="col" class="num">2024.2.28</th><th scope="col" class="num">2025.2.28</th><th scope="col" class="num">2026.2.28</th>' +
      '</tr></thead><tbody>' + html.join('') + '</tbody></table></div>' +
      '<p class="tableNote">자산 = 부채 + 기본금. 반올림 때문에 1백만원 차이가 날 수 있습니다. 2026.2.28 현재 부채비율(부채÷기본금)은 ' +
      C.fmt((totals().liabilities / totals().equity * 100), 1) + '%입니다.</p>' +
      '</section>';
  }

  /* ---------------- 수익·비용 구성 ---------------- */
  function composition(type, tone) {
    var list = itemsOf(type).slice();
    var total = totalOf(type) || sumOf(type);
    list.sort(function (a, b) { return (num(b.amount) || 0) - (num(a.amount) || 0); });
    var rows = [];
    for (var i = 0; i < list.length; i++) {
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
    var memo = '';
    if (type === '비용') {
      var m = doc().memo || [];
      if (m.length) {
        var lines = [];
        for (var k = 0; k < m.length; k++) {
          lines.push('<li><b>' + U.esc(m[k].label) + '</b> ' + C.fmt(m[k].amount) + '백만원' +
            (m[k].note ? ' <small>' + U.esc(m[k].note) + '</small>' : '') + '</li>');
        }
        memo = '<div class="memoBox"><p class="memoTitle">세부 참고 (위 항목과 중복 집계)</p><ul>' + lines.join('') + '</ul></div>';
      }
    }
    return '<section class="finCard card">' +
      '<div class="cardHead2"><h2>' + U.esc(type) + ' 구성</h2><span class="count">2025회계연도 결산</span></div>' +
      '<p class="finTotal">' + C.fmt(total) + ' <small>백만원 · ' + eok(total) + '억 원</small></p>' +
      '<div class="finRows">' + rows.join('') + '</div>' + memo +
      '</section>';
  }

  /* ---------------- 2025 결산 vs 2026 본예산 ---------------- */
  function compareBlock(type, tone) {
    var list = itemsOf(type).slice();
    if (!list.length) return '';
    list.sort(function (a, b) { return (num(b.amount) || 0) - (num(a.amount) || 0); });
    var max = 1, i;
    for (i = 0; i < list.length; i++) {
      max = Math.max(max, num(list[i].amount) || 0, num(list[i].budget) || 0);
    }
    var rows = [];
    for (i = 0; i < list.length; i++) {
      var a = list[i];
      var amt = num(a.amount), bud = num(a.budget);
      if (amt == null && bud == null) continue;
      var pc = (amt != null && bud) ? C.pct(amt, bud) : null;
      var pcHtml = pc == null ? '<span class="muted">—</span>' :
        '<b class="' + (pc >= 0 ? 'up' : 'down') + '">' + C.pctLabel(pc) + '</b>';
      rows.push('<div class="cmpRow">' +
        '<div class="finRowTop"><b>' + U.esc(a.name) + '</b>' +
        '<span class="cmpPct">' + pcHtml + '</span></div>' +
        '<div class="cmpBars">' +
        '<span class="cmpLine"><i class="' + tone + '" style="width:' + (amt ? Math.min(100, amt / max * 100).toFixed(1) : 0) + '%"></i>' +
        '<em>2025 결산 <b>' + (amt == null ? '—' : C.fmt(amt)) + '</b></em></span>' +
        '<span class="cmpLine alt"><i style="width:' + (bud ? Math.min(100, bud / max * 100).toFixed(1) : 0) + '%"></i>' +
        '<em>2026 예산 <b>' + (bud == null ? '—' : C.fmt(bud)) + '</b></em></span>' +
        '</div></div>');
    }
    if (!rows.length) return '';
    return '<div class="cmpBlock"><h3 class="rateBlockTitle">' + U.esc(type) + '</h3>' + rows.join('') + '</div>';
  }
  function compareSection() {
    var a = compareBlock('수익', 'rev'), b = compareBlock('비용', 'exp');
    if (!a && !b) return '';
    return '<section class="chartCard card">' +
      '<div class="chartHead"><div><h2>계정과목별 2025 결산 vs 2026 본예산</h2>' +
      '<p>막대 길이는 같은 구분 안에서 가장 큰 금액을 100으로 본 비율입니다. 오른쪽 %는 2026 본예산 대비 2025 결산의 비율입니다.</p></div>' +
      '<span class="unitTag">단위 백만원</span></div>' +
      '<div class="cmpGrid">' + a + b + '</div></section>';
  }

  /* ---------------- 계정과목 표 ---------------- */
  function matches(a) {
    var f = state.filter;
    if (f === '수익' || f === '비용') { if (a.type !== f) return false; }
    else if (f === '자산·부채·기본금') {
      if (a.type !== '자산' && a.type !== '부채' && a.type !== '기본금') return false;
    }
    var q = state.q.trim().toLowerCase();
    if (!q) return true;
    return (String(a.name || '') + ' ' + String(a.code || '') + ' ' + String(a.group || '') + ' ' + String(a.note || ''))
      .toLowerCase().indexOf(q) >= 0;
  }
  function countFor(key) {
    return accounts().filter(function (a) {
      if (key === '전체') return true;
      if (key === '자산·부채·기본금') return a.type === '자산' || a.type === '부채' || a.type === '기본금';
      return a.type === key;
    }).length;
  }
  function tableHtml() {
    var all = accounts();
    var chips = [];
    for (var f = 0; f < FILTERS.length; f++) {
      var key = FILTERS[f];
      chips.push('<button type="button" class="fChip' + (state.filter === key ? ' on' : '') + '" data-filter="' + U.esc(key) + '">' +
        U.esc(key) + '<i>' + countFor(key) + '</i></button>');
    }
    var list = all.filter(matches);
    var adm = admin();
    var d = doc();
    var lb = d.fyLabel || '2025 결산';
    var byLabel = (d.budgetYear || 2026) + ' 예산';

    var rows = [];
    for (var r = 0; r < list.length; r++) {
      var a = list[r];
      var amount = num(a.amount), budget = num(a.budget);
      var p = (amount != null && budget) ? amount / budget * 100 : null;
      var tone = p == null ? '' : (p > 105 ? 'over' : (p >= 95 ? 'ok' : 'under'));
      var base = totalOf(a.type);
      var share = (base && (a.type === '수익' || a.type === '비용') && amount != null) ? amount / base * 100 : null;
      var nameCell = '<th scope="row" class="rowName"><b>' + U.esc(a.name) + '</b>' +
        (a.group ? '<small>' + U.esc(a.group) + (a.kind === 'subtotal' ? ' · 소계' : a.kind === 'total' ? ' · 합계' : '') + '</small>' : '') +
        (a.note ? '<em>' + U.esc(a.note) + '</em>' : '') + '</th>';
      var rowCls = a.kind === 'total' ? ' rowTotal' : (a.kind === 'subtotal' ? ' rowSub' : '');
      rows.push('<tr class="' + rowCls.trim() + '">' +
        '<td class="code">' + U.esc(a.code || '—') + '</td>' +
        nameCell +
        '<td><span class="typeTag t-' + U.esc(a.type) + '">' + U.esc(a.type) + '</span></td>' +
        '<td class="num">' + (num(a.p2023) == null ? '<span class="muted">—</span>' : C.fmt(a.p2023)) + '</td>' +
        '<td class="num">' + (num(a.p2024) == null ? '<span class="muted">—</span>' : C.fmt(a.p2024)) + '</td>' +
        '<td class="num">' + (amount == null ? '<span class="muted">—</span>' : C.fmt(amount)) + '</td>' +
        '<td class="num">' + (budget == null ? '<span class="muted">—</span>' : C.fmt(budget)) + '</td>' +
        '<td class="num ' + tone + '">' + (p == null ? '<span class="muted">—</span>' : C.fmt(p, 1) + '%') + '</td>' +
        '<td class="num">' + (share == null ? '<span class="muted">—</span>' : C.fmt(share, 1) + '%') + '</td>' +
        (adm ? '<td class="num tblBtns"><button class="miniBtn" type="button" data-edit="' + U.esc(a.id) + '">수정</button>' +
          '<button class="miniBtn danger" type="button" data-del="' + U.esc(a.id) + '">삭제</button></td>' : '') +
        '</tr>');
    }
    if (!rows.length) rows.push('<tr><td colspan="' + (adm ? 10 : 9) + '" class="emptyCell">조건에 맞는 계정과목이 없습니다.</td></tr>');

    var footRows = [];
    function footRow(label, amount, budget) {
      var rate = (amount != null && budget) ? amount / budget * 100 : null;
      return '<tr><th scope="row" colspan="3">' + U.esc(label) + '</th>' +
        '<td class="num"></td><td class="num"></td>' +
        '<td class="num">' + (amount == null ? '—' : C.fmt(amount)) + '</td>' +
        '<td class="num">' + (budget == null ? '—' : C.fmt(budget)) + '</td>' +
        '<td class="num">' + (rate == null ? '—' : C.fmt(rate, 1) + '%') + '</td>' +
        '<td class="num">100.0%</td>' + (adm ? '<td></td>' : '') + '</tr>';
    }
    var showRev = state.filter === '전체' || state.filter === '수익';
    var showExp = state.filter === '전체' || state.filter === '비용';
    var showBal = state.filter === '전체' || state.filter === '자산·부채·기본금';
    if (showRev) footRows.push(footRow('수익 합계 (운영수익 총계)', totals().revenue, totals().revenueBudget));
    if (showExp) footRows.push(footRow('비용 합계 (운영비용 합계)', totals().expense, totals().expenseBudget));
    if (showBal) {
      footRows.push(footRow('자산총계', totals().assets, null));
      footRows.push(footRow('부채총계', totals().liabilities, null));
      footRows.push(footRow('기본금총계', totals().equity, null));
    }
    var foot = footRows.length ? '<tfoot>' + footRows.join('') + '</tfoot>' : '';

    return '<section class="dashSection">' +
      '<div class="secHead"><h2>계정과목 요약</h2><span class="count">' + list.length + '건</span>' +
      '<span class="spacer"></span>' +
      '<label class="searchBox compact"><span aria-hidden="true">🔎</span>' +
      '<input type="search" data-search="1" value="' + U.esc(state.q) + '" placeholder="계정명·코드 검색" aria-label="계정과목 검색"></label>' +
      (adm ? '<button class="btn sm primary" type="button" data-add="account">+ 계정과목 추가</button>' : '') +
      '</div>' +
      '<div class="filterBar" role="group" aria-label="구분 필터">' + chips.join('') + '</div>' +
      '<div class="tableWrap"><table class="statTable"><caption class="srOnly">계정과목별 결산·본예산 요약표</caption>' +
      '<thead><tr><th scope="col">코드</th><th scope="col">계정과목</th><th scope="col">구분</th>' +
      '<th scope="col" class="num">2023</th><th scope="col" class="num">2024</th>' +
      '<th scope="col" class="num">' + U.esc(lb) + '</th><th scope="col" class="num">' + U.esc(byLabel) + '</th>' +
      '<th scope="col" class="num">' + U.esc(byLabel) + ' 대비</th><th scope="col" class="num">구성비</th>' +
      (adm ? '<th scope="col" class="num">관리</th>' : '') + '</tr></thead>' +
      '<tbody>' + rows.join('') + '</tbody>' + foot + '</table></div>' +
      '<p class="tableNote">단위 백만원. 합계 행은 공시된 합계이고, 반올림 때문에 계정 합과 1백만원 안쪽으로 다를 수 있습니다. ' +
      '2023·2024 열은 결산, 2026 열은 본예산입니다. ‘2026 본예산 대비’는 (2025 결산 ÷ 2026 본예산)이고, ' +
      '구성비는 같은 구분(수익·비용)의 공시 합계에 대한 비중입니다.</p>' +
      '</section>';
  }

  /* ---------------- 관리자 입력 ---------------- */
  function accFields() {
    return [
      { key: 'code', label: '계정 코드', placeholder: '예: Ⅰ-1' },
      { key: 'name', label: '계정과목', required: true, placeholder: '예: 산학협력 연구수익' },
      { key: 'type', label: '구분', type: 'select', required: true, options: TYPES },
      { key: 'group', label: '세부 구분', placeholder: '예: 산학협력수익 / 지원금사업비' },
      { key: 'amount', label: '2025 결산 금액 · 백만원', type: 'number', placeholder: '0' },
      { key: 'budget', label: '2026 본예산 금액 · 백만원', type: 'number', placeholder: '0', hint: '자산·부채·기본금은 비워 두세요.' },
      { key: 'p2023', label: '2023 금액 · 백만원', type: 'number', placeholder: ' 모르면 비워 두세요' },
      { key: 'p2024', label: '2024 금액 · 백만원', type: 'number', placeholder: '모르면 비워 두세요' },
      { key: 'note', label: '비고', placeholder: '예: RISE 1차년도 포함' }
    ];
  }
  function blankToNull(v) {
    var s = String(v == null ? '' : v).replace(/,/g, '').trim();
    return s === '' ? null : Number(s);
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
      amount: existing.amount == null ? '' : String(existing.amount),
      budget: existing.budget == null ? '' : String(existing.budget),
      p2023: existing.p2023 == null ? '' : String(existing.p2023),
      p2024: existing.p2024 == null ? '' : String(existing.p2024),
      note: existing.note || ''
    } : { type: '수익' };
    U.form(existing ? '계정과목 수정' : '계정과목 추가',
      '금액 단위는 백만원입니다. 예: 343억 4천만 원 → 34339', accFields(), vals, '저장').then(function (v) {
        if (!v) return;
        var d = doc();
        var list = D.clone(d.accounts || []);
        var rec = {
          id: existing ? existing.id : ('fn' + new Date().getTime().toString(36)),
          code: v.code || '',
          name: v.name,
          type: v.type,
          group: v.group || '',
          kind: existing ? (existing.kind || 'item') : 'item',
          amount: blankToNull(v.amount),
          budget: blankToNull(v.budget),
          p2023: blankToNull(v.p2023),
          p2024: blankToNull(v.p2024),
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
    U.confirm('공시 자료로 되돌리기', '이 브라우저의 재무회계 자료를 지우고 결산공고 원자료로 돌아갑니다. 직접 입력한 계정은 사라집니다.', '되돌리기').then(function (ok) {
      if (!ok) return;
      D.reset(KEY);
      U.toast('공시 자료로 되돌렸습니다.');
    });
  }

  /* ---------------- 화면 ---------------- */
  function render(root) {
    if (!root) return;
    var d = doc();
    var adm = admin();
    var notes = d.notes || [];
    var noteHtml = '';
    if (notes.length) {
      var lis = [];
      for (var i = 0; i < notes.length; i++) lis.push('<li>' + U.esc(notes[i]) + '</li>');
      noteHtml = '<div class="memoBox"><p class="memoTitle">읽는 법</p><ul>' + lis.join('') + '</ul></div>';
    }
    root.innerHTML =
      '<div class="pageHead"><p class="eyebrow">FINANCE · 재무회계</p>' +
      '<h1 class="pageTitle">산학협력단 재무제표</h1>' +
      '<p class="pageSub">' + U.esc(d.fy || 2025) + '회계연도 결산(' + U.esc(d.period || '2025.3.1~2026.2.28') + ')과 ' +
      U.esc((d.budgetYear || 2026) + '회계연도 본예산') + '을 계정과목별로 비교합니다. ' +
      U.esc(d.basis || '산학협력단 회계처리규칙 기준') + '</p></div>' +
      '<div class="dashHeadActions">' + D.badge(KEY) +
      (adm ? '<span class="spacer"></span><button class="btn sm ghost" type="button" data-reset="1">공시 자료로 되돌리기</button>' : '') +
      '</div>' +
      U.banner('note', '<b>' + U.esc(d.source || '공식 결산 공고 기준') + '</b>') +
      summaryCards() +
      trendSection() +
      balanceSection() +
      '<div class="finSplit">' + composition('수익', 'rev') + composition('비용', 'exp') + '</div>' +
      compareSection() +
      tableHtml() +
      noteHtml +
      (adm ? '<section class="adminBox"><div class="adminBoxHead"><h3>관리자 · 재무회계 자료 관리</h3>' +
        '<p>계정 금액을 고치면 구성비·비교 차트·표가 함께 바뀝니다. 요약 카드와 합계 행은 공시된 합계를 그대로 씁니다. 저장하면 구글 시트 finance_data_v2 에 기록됩니다.</p></div>' +
        '<div class="ctaRow"><button class="btn sm primary" type="button" data-add="account">+ 계정과목 추가</button>' +
        '<button class="btn sm ghost" type="button" data-reset="1">공시 자료로 되돌리기</button></div></section>' : '');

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
