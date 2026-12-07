/* =========================================================
   실태조사 — 산학협력실태조사 대시보드 (실제 공시 수치)
   ---------------------------------------------------------
   · 동의대 예결산공고(2023~2026) · 대학알리미 공시(2024~2025)의
     확인된 수치만 보여 줍니다.
   · 공개 자료로 확인할 수 없는 항목은 0 이 아니라 '미확인'으로 두고,
     관리자가 [수정]으로 실제 실적을 바로 입력합니다.
   · 값이 없는 해는 그래프·증감률 계산에서 빼서 0으로 왜곡되지 않게 했습니다.
   · 자료는 구글 시트 '앱_설정'(survey_data_v3)에 저장됩니다.
   ========================================================= */
window.HubViews = window.HubViews || {};

window.HubViews.survey = (function () {
  'use strict';

  var U = window.HubUI;
  var D = window.HubDocs;
  var C = window.HubCharts;
  var X = window.HubExcel;

  var KEY = 'survey';
  var state = { item: '' };
  var pulled = false;

  function admin() { return window.HubAuth.isAdmin(); }
  function doc() {
    var d = D.open(KEY);
    if (!d || !Array.isArray(d.years) || !Array.isArray(d.items)) return { years: [], yearLabels: [], items: [] };
    return d;
  }
  function years() { return doc().years || []; }
  function labels() {
    var ys = years(), l = doc().yearLabels;
    if (Array.isArray(l) && l.length === ys.length) return l;
    return ys.map(function (y) { return String(y); });
  }
  function items() { return doc().items || []; }
  function findItem(id) {
    var list = items();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  /* 값이 없으면 null (0 으로 바꾸지 않습니다) */
  function val(item, idx) {
    if (!item || !item.values) return null;
    var v = item.values[idx];
    if (v == null || v === '' || isNaN(Number(v))) return null;
    return Number(v);
  }
  function firstIdx(item) {
    var ys = years();
    for (var i = 0; i < ys.length; i++) if (val(item, i) != null) return i;
    return -1;
  }
  function lastIdx(item) {
    var ys = years();
    for (var i = ys.length - 1; i >= 0; i--) if (val(item, i) != null) return i;
    return -1;
  }
  function prevIdx(item, idx) {
    for (var i = idx - 1; i >= 0; i--) if (val(item, i) != null) return i;
    return -1;
  }
  function hasData(item) { return firstIdx(item) >= 0; }
  function saveItems(list) {
    var d = doc();
    d.items = list;
    D.save(KEY, d);
    U.toast('실태조사 수치를 저장했습니다.');
  }

  /* ---------------- KPI 카드 ---------------- */
  function kpiCards() {
    var lb = labels();
    if (!lb.length) return '';
    var list = items().filter(function (it) { return it.kpi; });
    if (!list.length) list = items().slice(0, 4);
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var it = list[i];
      var li = lastIdx(it);
      var v = li >= 0 ? val(it, li) : null;
      var pi = li >= 0 ? prevIdx(it, li) : -1;
      var pv = pi >= 0 ? val(it, pi) : null;
      var pc = (v != null && pv != null) ? C.pct(v, pv) : null;
      var isBudget = li >= 0 && Array.isArray(it.budget) && it.budget.indexOf(years()[li]) >= 0;
      var tone = pc == null ? 'flat' : (pc > 0 ? 'up' : (pc < 0 ? 'down' : 'flat'));
      var meta;
      var cmpLabel = (pi >= 0 && li - pi === 1) ? '전년 대비 ' : (pi >= 0 ? lb[pi] + ' 대비 ' : '');
      if (isBudget) cmpLabel = '본예산 · 결산 대비 ';
      if (li < 0) meta = '미확인 · 내부 실적 입력 필요';
      else meta = lb[li] + ' 기준' + (pi >= 0 ? ' · ' + lb[pi] + ' ' + C.fmt(pv) + U.esc(it.unit || '') : ' · 최초 확인값');
      out.push('<div class="kpiCard">' +
        '<p class="kpiLabel">' + U.esc(it.name) + '</p>' +
        '<p class="kpiValue">' + (v == null ? '미확인' : C.fmt(v) + '<i>' + U.esc(it.unit || '') + '</i>') + '</p>' +
        '<p class="kpiFoot"><span class="kpiDelta ' + tone + '">' + (pc == null ? (v == null ? '공시 자료 없음' : '비교 자료 없음') : cmpLabel + C.pctLabel(pc)) + '</span></p>' +
        '<p class="kpiMeta">' + meta + '</p>' +
        '</div>');
    }
    return '<div class="kpiGrid">' + out.join('') + '</div>';
  }

  /* ---------------- 연도별 막대 ---------------- */
  function trendChart() {
    var lb = labels();
    var list = items();
    if (!lb.length || !list.length) return '';
    var it = findItem(state.item) || list[0];
    state.item = it.id;

    var chips = [];
    for (var i = 0; i < list.length; i++) {
      chips.push('<button type="button" class="fChip mini' + (list[i].id === it.id ? ' on' : '') + (hasData(list[i]) ? '' : ' muted') + '" data-item="' +
        U.esc(list[i].id) + '">' + U.esc(list[i].name) + '</button>');
    }

    var values = [];
    for (var j = 0; j < lb.length; j++) values.push(val(it, j));
    var body;
    if (!hasData(it)) {
      body = '<p class="empty">이 항목은 아직 공시로 확인된 수치가 없습니다. 관리자가 [수정]으로 내부 실적을 입력하면 그래프가 그려집니다.</p>';
    } else {
      body = C.barChart({
        labels: lb,
        values: values,
        title: it.name + ' 연도별 추이',
        valueLabel: function (v) { return C.fmt(v); }
      });
    }

    var fi = firstIdx(it), li = lastIdx(it);
    var growth = (fi >= 0 && li > fi) ? C.pct(val(it, li), val(it, fi)) : null;
    var foot = '<p class="chartFoot"><b>' + U.esc(it.unit || '') + '</b> 기준' +
      (fi >= 0 ? ' · ' + U.esc(lb[fi]) + '→' + U.esc(lb[li]) + '년 ' +
        '<b class="' + (growth != null && growth >= 0 ? 'up' : 'down') + '">' + (growth == null ? '비교 자료 없음' : C.pctLabel(growth)) + '</b>' : ' · 공시된 수치 없음') +
      (it.note ? ' · ' + U.esc(it.note) : '') +
      '</p>';

    return '<section class="chartCard card">' +
      '<div class="chartHead"><div><h2>연도별 추이</h2><p>항목을 눌러 그래프를 바꿔 볼 수 있습니다. 값이 확인되지 않은 해는 막대 없이 <b>미확인</b>으로 표시합니다.</p></div>' +
      '<span class="unitTag">단위 ' + U.esc(it.unit || '—') + '</span></div>' +
      '<div class="chipRow">' + chips.join('') + '</div>' +
      '<div class="chartBody">' + body + '</div>' +
      foot +
      '</section>';
  }

  /* ---------------- 지표별 성장 추이 (첫 확인 연도 = 100) ---------------- */
  function indexChart() {
    var lb = labels();
    var list = items().filter(function (it) { return it.kpi && hasData(it); });
    if (list.length < 2) list = items().filter(hasData);
    if (!lb.length || list.length < 2) return '';
    var series = [];
    for (var i = 0; i < list.length; i++) {
      var base = val(list[i], firstIdx(list[i]));
      if (!base) continue;
      var vals = [];
      for (var j = 0; j < lb.length; j++) {
        var v = val(list[i], j);
        vals.push(v == null ? null : Math.round(v / base * 1000) / 10);
      }
      series.push({ name: list[i].name, values: vals, color: C.PALETTE[i % C.PALETTE.length] });
    }
    if (!series.length) return '';
    var svg = C.lineChart({
      labels: lb,
      series: series,
      title: '지표별 성장 추이 (첫 확인값 = 100)',
      showSeriesTags: false,
      yFormat: function (v) { return C.fmt(v, 0); }
    });
    var legend = [];
    for (var k = 0; k < series.length; k++) {
      legend.push('<span><i style="background:' + series[k].color + '"></i>' + U.esc(series[k].name) + '</span>');
    }
    return '<section class="chartCard card">' +
      '<div class="chartHead"><div><h2>지표별 성장 추이</h2><p>각 항목의 첫 확인값을 100으로 두고 비교했습니다. 단위가 달라도 변화 방향을 나란히 볼 수 있습니다.</p></div></div>' +
      '<div class="chartBody">' + svg + '</div>' +
      '<div class="legend">' + legend.join('') + '</div>' +
      '</section>';
  }

  /* ---------------- 상세 비교표 ---------------- */
  function cell(it, idx) {
    var v = val(it, idx);
    if (v == null) return '<td class="num"><span class="muted">미확인</span></td>';
    return '<td class="num">' + C.fmt(v) + '</td>';
  }
  function tableHtml() {
    var lb = labels();
    var list = items();
    var adm = admin();
    if (!list.length) {
      return U.empty('📊', '등록된 실태조사 항목이 없습니다', '관리자로 로그인하면 항목을 추가할 수 있습니다.');
    }
    var head = '<tr><th scope="col">항목</th><th scope="col">범주</th>';
    for (var i = 0; i < lb.length; i++) head += '<th scope="col" class="num">' + U.esc(lb[i]) + '</th>';
    head += '<th scope="col" class="num">변화</th>';
    if (adm) head += '<th scope="col" class="num">관리</th>';
    head += '</tr>';

    var rows = [];
    for (var r = 0; r < list.length; r++) {
      var it = list[r];
      var cells = '<th scope="row" class="rowName"><b>' + U.esc(it.name) + '</b>' +
        (it.unit ? '<small>' + U.esc(it.unit) + '</small>' : '') +
        (it.note ? '<em>' + U.esc(it.note) + '</em>' : '') + '</th>' +
        '<td><span class="grpTag">' + U.esc(it.group || '—') + '</span></td>';
      for (var c = 0; c < lb.length; c++) cells += cell(it, c);
      var fi = firstIdx(it), li = lastIdx(it);
      var g = (fi >= 0 && li > fi) ? C.pct(val(it, li), val(it, fi)) : null;
      cells += '<td class="num ' + (g == null ? '' : (g >= 0 ? 'up' : 'down')) + '">' +
        (g == null ? '<span class="muted">—</span>' : C.pctLabel(g)) + '</td>';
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
      '<p class="tableNote">단위는 항목마다 다릅니다. 연구수익·간접비수익은 결산(3.1~2.28), 지식재산·기술이전 건수는 대학알리미 역년(1~12월) 기준입니다. ' +
      '2026회계연도는 2027.2.28에 끝나므로 2026 열의 연구수익·간접비수익은 본예산이고, 전담인력은 2026.9 기준값입니다. ' +
      '변화는 확인된 첫해와 마지막 해의 비교입니다.</p>' +
      '</section>';
  }

  /* ---------------- 미확인 항목 안내 ---------------- */
  function missingPanel() {
    var list = items().filter(function (it) { return !hasData(it); });
    if (!list.length) {
      return U.banner('note', '<b>공시로 확인된 항목만 표시하고 있습니다.</b> 모든 항목에 확인된 수치가 있습니다.');
    }
    var names = [];
    for (var i = 0; i < list.length; i++) names.push(U.esc(list[i].name));
    return U.banner('warn', '<b>미확인 항목 ' + list.length + '개 — 가짜 숫자를 넣지 않았습니다.</b> ' +
      names.join(' · ') + '. 공개 자료로 확인되지 않아 비워 두었습니다. ' +
      (admin() ? '관리자이므로 표의 [수정]으로 내부 실적표 수치를 바로 입력하세요.' : '내부 실적표가 있는 관리자가 [수정]으로 입력하면 그래프에 반영됩니다.'));
  }

  /* ---------------- 관리자 입력 ---------------- */
  function itemFields(ys) {
    var f = [
      { key: 'name', label: '항목명', required: true, placeholder: '예: 연구수익' },
      { key: 'group', label: '범주', required: true, placeholder: '예: 연구비 / 기술사업화 / 산학협력 / 창업보육 / 인력·조직' },
      { key: 'unit', label: '단위', required: true, placeholder: '예: 억원, 건, 개사, 명' },
      { key: 'kpi', label: '핵심 지표', type: 'select', options: [{ value: '1', label: 'KPI 카드·성장 그래프에 표시' }], hint: '선택하지 않으면 일반 항목입니다.' }
    ];
    var lb = labels();
    for (var i = 0; i < ys.length; i++) {
      f.push({ key: 'y' + ys[i], label: (lb[i] || ys[i]) + ' 수치', type: 'number', placeholder: '모르면 비워 두세요' });
    }
    f.push({ key: 'note', label: '메모', placeholder: '예: 미확인 · 내부 협약 관리대장 기준' });
    return f;
  }
  function openForm(existing) {
    var ys = years();
    if (!ys.length) { U.toast('연도 설정이 없습니다. 공시 자료로 되돌린 뒤 다시 시도해 주세요.'); return; }
    var vals = { kpi: '' };
    if (existing) {
      vals = { name: existing.name, group: existing.group, unit: existing.unit, note: existing.note || '', kpi: existing.kpi ? '1' : '' };
      for (var i = 0; i < ys.length; i++) {
        var v = val(existing, i);
        vals['y' + ys[i]] = v == null ? '' : String(v);
      }
    }
    U.form(existing ? '실태조사 항목 수정' : '실태조사 항목 추가',
      '연도별 수치를 입력하면 그래프와 비교표에 바로 반영됩니다. 확인되지 않은 해는 비워 두면 미확인으로 표시됩니다.',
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
    U.confirm('공시 자료로 되돌리기', '이 브라우저에 저장된 수치를 지우고 공시 기준 자료로 돌아갑니다. 직접 입력한 항목은 사라집니다.', '되돌리기').then(function (ok) {
      if (!ok) return;
      state.item = '';
      D.reset(KEY);
      U.toast('공시 자료로 되돌렸습니다.');
    });
  }

  /* ---------------- 화면 ---------------- */
  function render(root) {
    if (!root) return;
    var d = doc();
    var adm = admin();
    if (!state.item && d.items && d.items.length) state.item = d.items[0].id;

    root.innerHTML =
      '<div class="pageHead"><p class="eyebrow">SURVEY · 산학협력실태조사</p>' +
      '<h1 class="pageTitle">산학협력 실태조사 대시보드</h1>' +
      '<p class="pageSub">연구수익·간접비·기술이전·창업보육·전담인력을 연도별로 비교합니다. ' +
      U.esc(d.source || '동의대 예결산공고 · 대학알리미 공시 기준') + '</p></div>' +
      '<div class="dashHeadActions">' + D.badge(KEY) +
      (adm ? '<span class="spacer"></span>' + (X ? X.buttons() : '') +
        '<button class="btn sm ghost" type="button" data-reset="1">공시 자료로 되돌리기</button>' : '') +
      '</div>' +
      U.banner('note', '<b>출처: 동의대 예결산공고(2023~2026) · 대학알리미 공시(2023~2025) · UIONE 산학협력통계</b> (미확인 항목은 관리자 직접 입력). ' +
        U.esc(d.note || '')) +
      kpiCards() +
      trendChart() +
      indexChart() +
      tableHtml() +
      missingPanel() +
      (adm ? '<section class="adminBox"><div class="adminBoxHead"><h3>관리자 · 실태조사 자료 관리</h3>' +
        '<p>항목별 연도 수치를 고치면 그래프·표·KPI 카드가 함께 바뀝니다. 저장하면 구글 시트 survey_data_v3 에 기록됩니다.</p></div>' +
        '<div class="ctaRow">' + (X ? X.buttons() : '') +
        '<button class="btn sm primary" type="button" data-add="item">+ 항목 추가</button>' +
        '<button class="btn sm ghost" type="button" data-reset="1">공시 자료로 되돌리기</button></div></section>' : '');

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
    /* [📤 엑셀/CSV 업로드] · [📥 양식 다운로드] — 반영 후 이 화면을 다시 그린다 */
    if (X) X.bind(root, function () { render(root); });
  }

  return { render: render, bind: bind };
})();
