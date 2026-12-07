/* =========================================================
   실태조사 — 산학협력실태조사 대시보드
   ---------------------------------------------------------
   · 대학 산학협력실태조사 표준 항목(연구비·기술이전·가족회사·
     산학공동연구·창업보육·전담인력)의 연도별 추이를 봅니다.
   · 관리자는 항목과 연도별 수치를 직접 고치고 새 항목을 넣을 수 있습니다.
   · 자료는 구글 시트 '앱_설정'(survey_data)에 저장됩니다.
   ========================================================= */
window.HubViews = window.HubViews || {};

window.HubViews.survey = (function () {
  'use strict';

  var U = window.HubUI;
  var D = window.HubDocs;
  var C = window.HubCharts;

  var KEY = 'survey';
  var state = { item: '' };
  var rootEl = null;
  var pulled = false;

  function admin() { return window.HubAuth.isAdmin(); }
  function doc() {
    var d = D.open(KEY);
    if (!d || !Array.isArray(d.years) || !Array.isArray(d.items)) return { years: [], items: [] };
    return d;
  }
  function years() { return doc().years || []; }
  function items() { return doc().items || []; }
  function findItem(id) {
    var list = items();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function val(item, idx) {
    if (!item || !item.values) return null;
    var v = item.values[idx];
    return (v == null || v === '' || isNaN(Number(v))) ? null : Number(v);
  }
  function saveItems(list) {
    var d = doc();
    d.items = list;
    D.save(KEY, d);
    U.toast('실태조사 수치를 저장했습니다.');
  }

  /* ---------------- KPI 카드 ---------------- */
  function kpiCards() {
    var ys = years();
    if (!ys.length) return '';
    var last = ys.length - 1;
    var list = items().filter(function (it) { return it.kpi; });
    if (!list.length) list = items().slice(0, 4);
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var it = list[i];
      var v = val(it, last);
      var p = last > 0 ? val(it, last - 1) : null;
      var pc = C.pct(v, p);
      var tone = pc == null ? 'flat' : (pc > 0 ? 'up' : (pc < 0 ? 'down' : 'flat'));
      var first = val(it, 0);
      out.push('<div class="kpiCard">' +
        '<p class="kpiLabel">' + U.esc(it.name) + '</p>' +
        '<p class="kpiValue">' + C.fmt(v) + '<i>' + U.esc(it.unit || '') + '</i></p>' +
        '<p class="kpiFoot"><span class="kpiDelta ' + tone + '">' + (pc == null ? '비교 자료 없음' : '전년 대비 ' + C.pctLabel(pc)) + '</span></p>' +
        '<p class="kpiMeta">' + ys[last] + '년 실적 · ' + ys[0] + '년 ' + C.fmt(first) + U.esc(it.unit || '') + '</p>' +
        '</div>');
    }
    return '<div class="kpiGrid">' + out.join('') + '</div>';
  }

  /* ---------------- 연도별 막대 ---------------- */
  function chartTitle(it) {
    return (it ? it.name : '항목') + ' 연도별 추이';
  }
  function trendChart() {
    var ys = years();
    var list = items();
    if (!ys.length || !list.length) return '';
    var id = state.item;
    var it = findItem(id) || list[0];
    state.item = it.id;

    var chips = [];
    for (var i = 0; i < list.length; i++) {
      chips.push('<button type="button" class="fChip mini' + (list[i].id === it.id ? ' on' : '') + '" data-item="' +
        U.esc(list[i].id) + '">' + U.esc(list[i].name) + '</button>');
    }

    var values = [];
    for (var j = 0; j < ys.length; j++) values.push(val(it, j) || 0);
    var svg = C.barChart({
      labels: ys.map(function (y) { return y + '년'; }),
      values: values,
      title: chartTitle(it),
      valueLabel: function (v) { return C.fmt(v); }
    });

    var first = values[0], last = values[values.length - 1];
    var growth = C.pct(last, first);
    var n = values.length - 1;
    var cagr = (first > 0 && n > 0) ? (Math.pow(last / first, 1 / n) - 1) * 100 : null;
    var foot = '<p class="chartFoot">' +
      '<b>' + U.esc(it.unit || '') + '</b> 기준 · ' + ys[0] + '→' + ys[ys.length - 1] + '년 ' +
      '<b class="' + (growth != null && growth >= 0 ? 'up' : 'down') + '">' + C.pctLabel(growth) + '</b>' +
      (cagr != null ? ' (연평균 ' + C.pctLabel(cagr) + ')' : '') +
      (it.note ? ' · ' + U.esc(it.note) : '') +
      '</p>';

    return '<section class="chartCard card">' +
      '<div class="chartHead"><div><h2>연도별 추이</h2><p>항목을 눌러 그래프를 바꿔 볼 수 있습니다.</p></div>' +
      '<span class="unitTag">단위 ' + U.esc(it.unit || '—') + '</span></div>' +
      '<div class="chipRow">' + chips.join('') + '</div>' +
      '<div class="chartBody">' + svg + '</div>' +
      foot +
      '</section>';
  }

  /* ---------------- 지표별 성장 추이(2023=100) ---------------- */
  function indexChart() {
    var ys = years();
    var list = items().filter(function (it) { return it.kpi; });
    if (list.length < 2) list = items().slice(0, 4);
    if (!ys.length || list.length < 2) return '';
    var series = [];
    for (var i = 0; i < list.length; i++) {
      var base = val(list[i], 0);
      if (!base) continue;
      var vals = [];
      for (var j = 0; j < ys.length; j++) {
        var v = val(list[i], j);
        vals.push(v == null ? null : Math.round(v / base * 1000) / 10);
      }
      series.push({ name: list[i].name, values: vals, color: C.PALETTE[i % C.PALETTE.length] });
    }
    if (!series.length) return '';
    var svg = C.lineChart({
      labels: ys.map(function (y) { return String(y); }),
      series: series,
      title: '지표별 성장 추이 (첫해 = 100)',
      yFormat: function (v) { return C.fmt(v, 0); }
    });
    var legend = [];
    for (var k = 0; k < series.length; k++) {
      legend.push('<span><i style="background:' + series[k].color + '"></i>' + U.esc(series[k].name) + '</span>');
    }
    return '<section class="chartCard card">' +
      '<div class="chartHead"><div><h2>지표별 성장 추이</h2><p>' + ys[0] + '년 실적을 100으로 두고 비교했습니다. 단위가 달라도 성장 속도를 나란히 볼 수 있습니다.</p></div></div>' +
      '<div class="chartBody">' + svg + '</div>' +
      '<div class="legend">' + legend.join('') + '</div>' +
      '</section>';
  }

  /* ---------------- 상세 비교표 ---------------- */
  function tableHtml() {
    var ys = years();
    var list = items();
    var adm = admin();
    if (!list.length) {
      return U.empty('📊', '등록된 실태조사 항목이 없습니다', '관리자로 로그인하면 항목을 추가할 수 있습니다.');
    }
    var head = '<tr><th scope="col">항목</th><th scope="col">범주</th>';
    for (var i = 0; i < ys.length; i++) head += '<th scope="col" class="num">' + ys[i] + '</th>';
    head += '<th scope="col" class="num">' + ys[0] + '→' + ys[ys.length - 1] + '</th>';
    if (adm) head += '<th scope="col" class="num">관리</th>';
    head += '</tr>';

    var rows = [];
    for (var r = 0; r < list.length; r++) {
      var it = list[r];
      var cells = '<th scope="row" class="rowName"><b>' + U.esc(it.name) + '</b>' +
        (it.unit ? '<small>' + U.esc(it.unit) + '</small>' : '') +
        (it.note ? '<em>' + U.esc(it.note) + '</em>' : '') + '</th>' +
        '<td><span class="grpTag">' + U.esc(it.group || '—') + '</span></td>';
      for (var c = 0; c < ys.length; c++) {
        cells += '<td class="num">' + C.fmt(val(it, c)) + '</td>';
      }
      var g = C.pct(val(it, ys.length - 1), val(it, 0));
      cells += '<td class="num ' + (g == null ? '' : (g >= 0 ? 'up' : 'down')) + '">' + C.pctLabel(g) + '</td>';
      if (adm) {
        cells += '<td class="num tblBtns">' +
          '<button class="miniBtn" type="button" data-edit="' + U.esc(it.id) + '">수정</button>' +
          '<button class="miniBtn danger" type="button" data-del="' + U.esc(it.id) + '">삭제</button></td>';
      }
      rows.push('<tr>' + cells + '</tr>');
    }

    return '<section class="dashSection">' +
      '<div class="secHead"><h2>항목별 상세 비교</h2><span class="count">' + list.length + '개 항목</span>' +
      '<span class="spacer"></span>' +
      (adm ? '<button class="btn sm primary" type="button" data-add="item">+ 항목 추가</button>' : '') +
      '</div>' +
      '<div class="tableWrap"><table class="statTable"><caption class="srOnly">연도별 산학협력실태조사 항목 비교표</caption>' +
      '<thead>' + head + '</thead><tbody>' + rows.join('') + '</tbody></table></div>' +
      '<p class="tableNote">수치는 각 연도 12월 말 기준이며, 단위는 항목별로 다릅니다. 증감률은 첫해 대비 마지막 해 비교입니다.</p>' +
      '</section>';
  }

  /* ---------------- 관리자 입력 ---------------- */
  function itemFields(ys) {
    var f = [
      { key: 'name', label: '항목명', required: true, placeholder: '예: 연구비 수주 총액' },
      { key: 'group', label: '범주', required: true, placeholder: '예: 연구비 / 기술사업화 / 산학협력 / 창업보육 / 인력·조직' },
      { key: 'unit', label: '단위', required: true, placeholder: '예: 억원, 건, 개사, 명' },
      { key: 'kpi', label: '핵심 지표', type: 'select', options: [{ value: '1', label: 'KPI 카드·성장 그래프에 표시' }], hint: '선택하지 않으면 일반 항목입니다.' }
    ];
    for (var i = 0; i < ys.length; i++) {
      f.push({ key: 'y' + ys[i], label: ys[i] + '년 수치', type: 'number', placeholder: '0' });
    }
    f.push({ key: 'note', label: '메모', placeholder: '예: 교내·교외 연구비 합계' });
    return f;
  }
  function openForm(existing) {
    var ys = years();
    if (!ys.length) { U.toast('연도 설정이 없습니다. 예시 자료로 되돌린 뒤 다시 시도해 주세요.'); return; }
    var vals = { kpi: '' };
    if (existing) {
      vals = { name: existing.name, group: existing.group, unit: existing.unit, note: existing.note || '', kpi: existing.kpi ? '1' : '' };
      for (var i = 0; i < ys.length; i++) {
        var v = val(existing, i);
        vals['y' + ys[i]] = v == null ? '' : String(v);
      }
    }
    U.form(existing ? '실태조사 항목 수정' : '실태조사 항목 추가',
      '연도별 수치를 입력하면 그래프와 비교표에 바로 반영됩니다.',
      itemFields(ys), vals, '저장').then(function (v) {
        if (!v) return;
        var list = D.clone(items());
        var valuesArr = [];
        for (var j = 0; j < ys.length; j++) {
          var raw = String(v['y' + ys[j]] || '').replace(/,/g, '').trim();
          valuesArr.push(raw === '' ? null : Number(raw));
        }
        var rec = {
          id: existing ? existing.id : ('sv' + new Date().getTime().toString(36)),
          name: v.name,
          group: v.group,
          unit: v.unit,
          note: v.note || '',
          kpi: v.kpi === '1',
          values: valuesArr
        };
        if (existing) {
          for (var k = 0; k < list.length; k++) if (list[k].id === existing.id) list[k] = rec;
        } else {
          list.push(rec);
          state.item = rec.id;
        }
        saveItems(list);
      });
  }
  function delItem(id) {
    var it = findItem(id);
    if (!it) return;
    U.confirm('항목 삭제', '“' + it.name + '” 항목과 연도별 수치를 지웁니다.', '삭제').then(function (ok) {
      if (!ok) return;
      var list = items().filter(function (x) { return x.id !== id; });
      if (state.item === id) state.item = list.length ? list[0].id : '';
      saveItems(list);
    });
  }
  function resetAll() {
    U.confirm('예시 자료로 되돌리기', '이 브라우저에 저장된 수치를 지우고 설정 파일의 예시 수치로 돌아갑니다.', '되돌리기').then(function (ok) {
      if (!ok) return;
      state.item = '';
      D.reset(KEY);
      U.toast('예시 수치로 되돌렸습니다.');
    });
  }

  /* ---------------- 화면 ---------------- */
  function render(root) {
    if (!root) return;
    rootEl = root;
    var d = doc();
    var adm = admin();
    if (!state.item && d.items && d.items.length) state.item = d.items[0].id;

    root.innerHTML =
      '<div class="pageHead"><p class="eyebrow">SURVEY · 산학협력실태조사</p>' +
      '<h1 class="pageTitle">산학협력 실태조사 대시보드</h1>' +
      '<p class="pageSub">연구비·기술이전·가족회사·산학공동연구·창업보육·전담인력을 연도별로 비교합니다. ' +
      U.esc(d.source || '대학 산학협력실태조사 표준 항목 기준') + '</p></div>' +
      '<div class="dashHeadActions">' + D.badge(KEY) +
      (adm ? '<span class="spacer"></span><button class="btn sm ghost" type="button" data-reset="1">예시로 되돌리기</button>' : '') +
      '</div>' +
      U.banner('note', '<b>예시 수치입니다.</b> 실제 산학협력단 자료로 그대로 바꿔 쓸 수 있습니다. ' +
        (adm ? '관리자이므로 각 항목의 [수정]과 [+ 항목 추가]로 실제 수치를 입력하세요.' : '관리자에게 실제 수치 반영을 요청하세요.')) +
      kpiCards() +
      trendChart() +
      indexChart() +
      tableHtml() +
      (adm ? '<section class="adminBox"><div class="adminBoxHead"><h3>관리자 · 실태조사 자료 관리</h3>' +
        '<p>항목별 연도 수치를 고치면 그래프·표·KPI 카드가 함께 바뀝니다. 저장하면 구글 시트 survey_data 에 기록됩니다.</p></div>' +
        '<div class="ctaRow"><button class="btn sm primary" type="button" data-add="item">+ 항목 추가</button>' +
        '<button class="btn sm ghost" type="button" data-reset="1">예시 자료로 되돌리기</button></div></section>' : '');

    if (!pulled) { pulled = true; D.pull(KEY); }
  }

  function bind(root) {
    root.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      var chip = t.closest('[data-item]');
      if (chip) { state.item = chip.getAttribute('data-item'); render(root); return; }
      if (t.closest('[data-add="item"]')) { openForm(null); return; }
      var ed = t.closest('[data-edit]');
      if (ed) { openForm(findItem(ed.getAttribute('data-edit'))); return; }
      var dl = t.closest('[data-del]');
      if (dl) { delItem(dl.getAttribute('data-del')); return; }
      if (t.closest('[data-reset]')) { resetAll(); return; }
    });
  }

  return { render: render, bind: bind };
})();
