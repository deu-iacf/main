/* =========================================================
   산학협력단 WORKSPACE — 가벼운 SVG 차트
   ---------------------------------------------------------
   · 외부 라이브러리 없이 순수 SVG 문자열을 만들어 돌려줍니다.
   · 색은 CSS 변수/클래스를 쓰므로 라이트·다크 모드가 함께 바뀝니다.
   · 막대(barChart) · 꺾은선(lineChart) · 원형 게이지(gauge)
   ========================================================= */
window.HubCharts = (function () {
  'use strict';

  var PALETTE = ['#3b82f6', '#10b981', '#f59e0b', '#a78bfa', '#ef4444', '#14b8a6', '#f472b6', '#64748b'];

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  /* 숫자 → 보기 좋은 글자 (기본: 소수는 한 자리까지) */
  function fmt(v, digits) {
    if (v == null || v === '' || isNaN(Number(v))) return '—';
    var n = Number(v);
    var d = digits == null ? (Math.abs(n % 1) > 0.0001 ? 1 : 0) : digits;
    try {
      return n.toLocaleString('ko-KR', { minimumFractionDigits: d, maximumFractionDigits: d });
    } catch (e) {
      return String(n);
    }
  }

  /* 증감률(%) */
  function pct(cur, prev) {
    if (cur == null || prev == null || !Number(prev)) return null;
    return (Number(cur) - Number(prev)) / Math.abs(Number(prev)) * 100;
  }

  function pctLabel(p) {
    if (p == null || isNaN(p)) return '—';
    var r = Math.round(p * 10) / 10;
    return (r > 0 ? '+' : '') + fmt(r, 1) + '%';
  }

  function niceStep(raw) {
    if (!(raw > 0)) return 1;
    var exp = Math.floor(Math.log(raw) / Math.LN10);
    var base = Math.pow(10, exp);
    var n = raw / base;
    var nice = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
    return nice * base;
  }

  function xLabels(labels, padL, plotW, n, H) {
    var out = [];
    for (var i = 0; i < n; i++) {
      var x = n > 1 ? padL + plotW * i / (n - 1) : padL + plotW / 2;
      out.push('<text class="axis xlab" x="' + x.toFixed(1) + '" y="' + (H - 11) + '">' + esc(labels[i] == null ? '' : labels[i]) + '</text>');
    }
    return out.join('');
  }

  /* ---------------- 막대 차트 ----------------
     o = { labels, values, title, unit, valueLabel(v,i), height } */
  function barChart(o) {
    o = o || {};
    var labels = o.labels || [], values = o.values || [];
    var n = values.length;
    if (!n) return '<p class="empty">표시할 자료가 없습니다.</p>';
    var W = o.width || 680, H = o.height || 268;
    var padL = 52, padR = 16, padT = 26, padB = 34;
    var plotW = W - padL - padR, plotH = H - padT - padB;

    var max = 0;
    for (var i = 0; i < n; i++) {
      var rv = values[i];
      if (rv == null || rv === '' || isNaN(Number(rv))) continue;
      if (Number(rv) > max) max = Number(rv);
    }
    if (!(max > 0)) max = 1;
    var step = niceStep(max / 4);
    max = Math.ceil(max / step) * step;

    var slot = plotW / n;
    var bw = Math.max(10, Math.min(76, slot * 0.48));
    var out = [];

    for (var g = 0; g <= 4; g++) {
      var gy = padT + plotH - (plotH * g / 4);
      out.push('<line class="grid" x1="' + padL + '" y1="' + gy.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + gy.toFixed(1) + '"' + (g === 0 ? ' stroke-width="1.4"' : '') + '/>');
      out.push('<text class="axis" x="' + (padL - 8) + '" y="' + (gy + 3.5).toFixed(1) + '" text-anchor="end">' + esc(fmt(max * g / 4, 0)) + '</text>');
    }

    var pts = [];
    for (var j = 0; j < n; j++) {
      var raw = values[j];
      var missing = (raw == null || raw === '' || isNaN(Number(raw)));
      var v = missing ? 0 : Number(raw);
      var h = plotH * Math.max(0, v) / max;
      var x = padL + slot * j + (slot - bw) / 2;
      var y = padT + plotH - h;
      if (missing) {
        /* 값이 없는 해(미확인)는 막대를 그리지 않고 표시만 합니다. */
        out.push('<text class="barLabel missing" x="' + (padL + slot * j + slot / 2).toFixed(1) + '"' +
          ' y="' + (padT + plotH - 9).toFixed(1) + '" text-anchor="middle">' + esc(o.missingLabel || '미확인') + '</text>');
      } else {
        var cls = 'bar' + (j === n - 1 ? ' latest' : '');
        out.push('<rect class="' + cls + '" x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + Math.max(1, h).toFixed(1) + '" rx="5"/>');
        out.push('<text class="barLabel" x="' + (padL + slot * j + slot / 2).toFixed(1) + '" y="' + (y - 7).toFixed(1) + '" text-anchor="middle">' +
          esc(o.valueLabel ? o.valueLabel(v, j) : fmt(v)) + '</text>');
        pts.push([padL + slot * j + slot / 2, y]);
      }
      out.push('<text class="axis xlab" x="' + (padL + slot * j + slot / 2).toFixed(1) + '" y="' + (H - 11) + '">' + esc(labels[j] == null ? '' : labels[j]) + '</text>');
    }

    if (pts.length > 1) {
      var pl = [];
      for (var k = 0; k < pts.length; k++) pl.push(pts[k][0].toFixed(1) + ',' + pts[k][1].toFixed(1));
      out.push('<polyline class="trend" points="' + pl.join(' ') + '"/>');
      for (var k2 = 0; k2 < pts.length; k2++) {
        out.push('<circle class="trendDot" cx="' + pts[k2][0].toFixed(1) + '" cy="' + pts[k2][1].toFixed(1) + '" r="3"/>');
      }
    }

    return '<svg class="chartSvg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="' +
      esc(o.title || '연도별 막대 차트') + '">' +
      '<title>' + esc(o.title || '연도별 막대 차트') + '</title>' + out.join('') + '</svg>';
  }

  /* ---------------- 꺾은선 차트 ----------------
     o = { labels, series:[{name, values, color}], title, min, max, yFormat } */
  function lineChart(o) {
    o = o || {};
    var labels = o.labels || [], series = o.series || [];
    if (!series.length) return '<p class="empty">표시할 자료가 없습니다.</p>';
    var W = o.width || 680, H = o.height || 268;
    var padL = 46, padR = 58, padT = 18, padB = 34;
    var plotW = W - padL - padR, plotH = H - padT - padB;
    var all = [], i, j;
    for (i = 0; i < series.length; i++) {
      var vals = series[i].values || [];
      for (j = 0; j < vals.length; j++) if (vals[j] != null) all.push(Number(vals[j]));
    }
    var lo, hi;
    if (o.min != null && o.max != null) {
      lo = o.min; hi = o.max;
    } else {
      var mn = all.length ? Math.min.apply(null, all) : 0;
      var mx = all.length ? Math.max.apply(null, all) : 1;
      var span = (mx - mn) || Math.abs(mx) * 0.2 || 1;
      var step0 = niceStep((span * 1.6) / 4);
      lo = Math.floor((mn - span * 0.25) / step0) * step0;
      hi = Math.ceil((mx + span * 0.2) / step0) * step0;
      if (hi === lo) hi = lo + step0;
    }
    var n = labels.length;
    var out = [];

    for (var g = 0; g <= 4; g++) {
      var gy = padT + plotH - (plotH * g / 4);
      var gv = lo + (hi - lo) * g / 4;
      out.push('<line class="grid" x1="' + padL + '" y1="' + gy.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + gy.toFixed(1) + '"/>');
      out.push('<text class="axis" x="' + (padL - 8) + '" y="' + (gy + 3.5).toFixed(1) + '" text-anchor="end">' +
        esc(o.yFormat ? o.yFormat(gv) : fmt(gv, 0)) + '</text>');
    }

    out.push(xLabels(labels, padL, plotW, n, H));

    for (var s = 0; s < series.length; s++) {
      var ser = series[s];
      var color = ser.color || PALETTE[s % PALETTE.length];
      var pts = [];
      for (var p = 0; p < ser.values.length; p++) {
        var v = ser.values[p];
        if (v == null) continue;
        var x = ser.values.length > 1 ? padL + plotW * p / (ser.values.length - 1) : padL + plotW / 2;
        var y = padT + plotH * (1 - (Number(v) - lo) / (hi - lo || 1));
        pts.push([x, y]);
      }
      if (!pts.length) continue;
      var line = [];
      for (var q = 0; q < pts.length; q++) line.push(pts[q][0].toFixed(1) + ',' + pts[q][1].toFixed(1));
      out.push('<polyline class="series" points="' + line.join(' ') + '" stroke="' + color + '"/>');
      for (var q2 = 0; q2 < pts.length; q2++) {
        out.push('<circle class="seriesDot" cx="' + pts[q2][0].toFixed(1) + '" cy="' + pts[q2][1].toFixed(1) + '" r="3.2" fill="' + color + '"/>');
      }
      var last = pts[pts.length - 1];
      if (o.showSeriesTags !== false) {
        out.push('<text class="seriesTag" x="' + (last[0] + 8).toFixed(1) + '" y="' + (last[1] + 3.5).toFixed(1) + '" fill="' + color + '">' + esc(ser.name) + '</text>');
      }
    }

    return '<svg class="chartSvg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="' +
      esc(o.title || '추이 차트') + '">' +
      '<title>' + esc(o.title || '추이 차트') + '</title>' + out.join('') + '</svg>';
  }

  /* ---------------- 원형 게이지 ---------------- */
  function gauge(pctValue, opts) {
    opts = opts || {};
    var p = Math.max(0, Math.min(100, Number(pctValue) || 0));
    var r = 30, c = 2 * Math.PI * r, dash = c * p / 100;
    var tone = p >= 100 ? 'var(--ok)' : p >= 85 ? 'var(--brand)' : 'var(--warn)';
    return '<svg class="gaugeSvg" viewBox="0 0 76 76" role="img" aria-label="달성률 ' + Math.round(p) + '%">' +
      '<circle class="gaugeTrack" cx="38" cy="38" r="' + r + '"/>' +
      '<circle class="gaugeFill" cx="38" cy="38" r="' + r + '" stroke="' + tone + '" stroke-dasharray="' + dash.toFixed(1) + ' ' + c.toFixed(1) + '" transform="rotate(-90 38 38)"/>' +
      '<text class="gaugeNum" x="38" y="43" text-anchor="middle">' + Math.round(p) + '<tspan class="gaugePct">%</tspan></text>' +
      '</svg>';
  }

  return {
    PALETTE: PALETTE,
    esc: esc,
    fmt: fmt,
    pct: pct,
    pctLabel: pctLabel,
    barChart: barChart,
    lineChart: lineChart,
    gauge: gauge
  };
})();
