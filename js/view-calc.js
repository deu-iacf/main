/* =========================================================
   연구과제 도우미 — 간이 계산기 (동의대 산학ERP 형식)
   ---------------------------------------------------------
   · 간접비계산기 : sanhakerp.deu.ac.kr/rcomm_0154_01.act 화면 구성
     ※ 도움말 → ▶ 간접비계산기준(절사단위·절사구분·계산기준·산출내역)
     → ▶ 간접비계산기(간접비율·총연구비·부가세·위탁연구비·비고) → 결과값
   · 인건비계산기 : sanhakerp.deu.ac.kr/rcomm_0224_01.act 화면 구성
     ▶ 인건비모의계산 → 인건비 지출 예상액 → 4대보험 요율 및 부담금 상세 → <안내사항>
   · 입력값·기준값은 이 브라우저(localStorage)에 저장해 두고 다시 열어도
     저장해 둔 값 그대로 불러옵니다.
       hub:calc:indirect:v1  ·  hub:calc:labor:v1
   · 금액·비율 기본값은 0/빈칸입니다. 임의의 예시 금액이나 추정 요율은 넣지 않습니다.
     (인건비 4대보험 요율의 초기값만 2026년 공식 고시 요율이며, 모두 직접 수정 가능)
   ========================================================= */
window.HubCalc = (function () {
  'use strict';

  var U = window.HubUI;

  var IND_KEY = 'hub:calc:indirect:v1';
  var LAB_KEY = 'hub:calc:labor:v1';

  /* 2026년 공식 고시 요율 — 초기값이자 '2026년 공식 고시 요율 복원' 값
     · 국민연금 9.5%(노사 각 4.75%) · 건강보험 7.19%(각 3.595%)
     · 노인장기요양보험 건강보험료의 13.14% · 고용보험 실업급여 1.8%(각 0.9%)
     · 고용안정·직업능력개발사업(기관만): 0.25 / 0.45 / 0.65 / 0.85% — 사업장 선택
     · 산재보험(기관만): 업종별 — 직접 입력(기본 빈칸)
     출처: 국민연금공단(nps.or.kr) · 국민건강보험공단(nhis.or.kr) · 4대사회보험 정보연계센터(4insure.or.kr) */
  var RATE_2026 = {
    npEmp: '4.75', npEr: '4.75', npMin: '410000', npMax: '6590000',
    hiEmp: '3.595', hiEr: '3.595',
    ltcEmp: '13.14', ltcEr: '13.14',
    eiEmp: '0.9', eiErr: '0.9', eiStab: '0',
    wcEmp: '0', wcEr: ''
  };
  var RATE_KEYS = ['npEmp', 'npEr', 'npMin', 'npMax', 'hiEmp', 'hiEr', 'ltcEmp', 'ltcEr', 'eiEmp', 'eiErr', 'eiStab', 'wcEmp', 'wcEr'];
  var RATE_COMMA = { npMin: 1, npMax: 1 };
  var EXEMPT_KEYS = ['np', 'hi', 'ltc', 'ei', 'wc'];

  var indState = null;
  var labState = null;

  /* ---------- 공통 도우미 ---------- */
  function numOf(v) {
    if (v == null) return 0;
    var s = String(v).replace(/,/g, '').trim();
    if (s === '') return 0;
    var n = parseFloat(s);
    return isFinite(n) ? n : 0;
  }
  function isBlank(v) { return v == null || String(v).replace(/,/g, '').trim() === ''; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function digits(v) { return String(v == null ? '' : v).replace(/[^\d]/g, ''); }
  function withComma(intStr) {
    var raw = String(intStr == null ? '' : intStr).replace(/[^\d]/g, '');
    if (raw === '') return '';
    raw = raw.replace(/^0+(?=\d)/, '');
    return raw.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  function wonText(v, dec) {
    if (!isFinite(v)) v = 0;
    var neg = v < 0;
    v = Math.abs(v);
    var s = dec ? (Math.round(v * 10) / 10).toFixed(1) : String(Math.round(v));
    var p = s.split('.');
    p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (neg ? '-' : '') + p.join('.') + '원';
  }
  function rateText(v) {
    if (!isFinite(v)) v = 0;
    var s = String(Math.round(v * 100000) / 100000);
    return s;
  }
  function p2(n) { return n < 10 ? '0' + n : '' + n; }
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
  }
  function nowStr() {
    var d = new Date();
    return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes());
  }
  function lsGet(key) {
    try {
      var raw = window.localStorage ? window.localStorage.getItem(key) : null;
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }
  function lsSet(key, obj) {
    try { if (window.localStorage) window.localStorage.setItem(key, JSON.stringify(obj)); } catch (e) {}
  }
  function lsDel(key) {
    try { if (window.localStorage) window.localStorage.removeItem(key); } catch (e) {}
  }
  function setRad(root, name, val) {
    var els = root.querySelectorAll('input[name="' + name + '"]');
    for (var i = 0; i < els.length; i++) els[i].checked = (els[i].value === String(val));
  }
  function getRad(root, name) {
    var el = root.querySelector('input[name="' + name + '"]:checked');
    return el ? el.value : '';
  }
  function putText(root, sel, text) {
    var el = root.querySelector(sel);
    if (el) el.textContent = text;
  }
  function setVal(root, sel, val) {
    var el = root.querySelector(sel);
    if (el) el.value = val;
  }
  /* 천단위 콤마 입력칸: 값은 그대로 두고 커서 위치를 보정하며 콤마만 삽입 */
  function commaInput(el) {
    var before = el.value.slice(0, el.selectionStart == null ? el.value.length : el.selectionStart).replace(/[^\d]/g, '').length;
    var raw = digits(el.value);
    var out = withComma(raw);
    if (out === el.value) return;
    el.value = out;
    var count = 0, idx = 0;
    for (; idx < out.length; idx++) {
      if (out.charAt(idx) >= '0' && out.charAt(idx) <= '9') count++;
      if (count >= before) { idx++; break; }
    }
    try { el.setSelectionRange(idx, idx); } catch (e) {}
  }
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }

  /* =========================================================
     1) 간접비계산기 — sanhakerp rcomm_0154_01 형식
     ========================================================= */
  function indDefault() {
    return {
      trimUnit: '1000', trimMode: 'floor', basis: 'direct', detail: 'excl', adjRate: '',
      rate: '', total: '', vat: 'none', vatManual: false, vatAmount: '',
      sub: 'none', subAmount: '', note: '', savedAt: ''
    };
  }
  function indLoad() {
    var d = indDefault();
    var s = lsGet(IND_KEY);
    if (s && typeof s === 'object') {
      for (var k in d) {
        if (Object.prototype.hasOwnProperty.call(d, k) && s[k] != null) d[k] = s[k];
      }
    }
    return d;
  }

  function trimVal(v, unit, mode) {
    var q = v / unit;
    var e = 1e-7;
    var f;
    if (mode === 'ceil') f = Math.ceil(q - e);
    else if (mode === 'round') f = Math.floor(q + 0.5 + e);
    else f = Math.floor(q + e);
    var out = f * unit;
    if (unit === 0.1) out = Math.round(out * 10) / 10;
    return out;
  }
  function roundUnit(v, unit) {
    if (unit === 0.1) return Math.round(v * 10) / 10;
    return Math.round(v);
  }
  function unitLabel(u) {
    return u === 1000 ? '천원단위' : u === 100 ? '백원단위' : u === 10 ? '십원단위' : u === 1 ? '원단위' : '소수점 첫째자리';
  }
  function modeLabel(m) { return m === 'ceil' ? '올림' : m === 'round' ? '반올림' : '버림'; }

  function indCompute(st) {
    var rate = numOf(st.rate);
    var T = numOf(st.total);
    var subOn = (st.sub === 'yes');
    var sub = subOn ? numOf(st.subAmount) : 0;
    var net = T - sub;
    var vatMode = st.vat;
    var baseTotal = net, autoVat = 0;
    if (vatMode === 'incl') { baseTotal = net / 1.1; autoVat = net - baseTotal; }
    else if (vatMode === 'excl') { baseTotal = net; autoVat = net * 0.1; }

    var unit = parseFloat(st.trimUnit);
    if (!isFinite(unit) || unit <= 0) unit = 1;

    var adjMissing = false, effRate = rate;
    if (st.detail === 'incl') {
      if (isBlank(st.adjRate)) { adjMissing = true; effRate = 0; }
      else { effRate = rate * numOf(st.adjRate) / 100; }
    }
    var r = effRate / 100;
    var rawIndirect = (st.basis === 'direct') ? (baseTotal * r / (1 + r)) : (baseTotal * r);
    var indirect = trimVal(rawIndirect, unit, st.trimMode);
    var baseD = roundUnit(baseTotal, unit);
    var vat = (vatMode === 'none') ? 0 : (st.vatManual ? numOf(st.vatAmount) : roundUnit(autoVat, unit));
    var direct = baseD - indirect;
    var sum = direct + indirect + vat;
    return {
      rate: rate, effRate: effRate, adjMissing: adjMissing, T: T, subOn: subOn, sub: sub, net: net,
      baseTotal: baseTotal, baseD: baseD, vatMode: vatMode, vat: vat, autoVat: autoVat,
      rawIndirect: rawIndirect, indirect: indirect, direct: direct, sum: sum,
      unit: unit, dec: (unit === 0.1), negative: net < 0
    };
  }

  function indHtml() {
    var trimUnits = [['1000', '천원단위'], ['100', '백원단위'], ['10', '십원단위'], ['1', '원단위'], ['0.1', '소수점 첫째자리']];
    var trimModes = [['floor', '버림'], ['round', '반올림'], ['ceil', '올림']];
    var bases = [['direct', '(인건비포함)직접비'], ['total', '총액']];
    var details = [['excl', '조정비율미포함'], ['incl', '조정비율포함']];
    function rads(name, list, def) {
      return list.map(function (x) {
        return '<label class="erpRad"><input type="radio" name="' + name + '" value="' + x[0] + '"' + (x[0] === def ? ' checked' : '') + '><span>' + U.esc(x[1]) + '</span></label>';
      }).join('');
    }
    return [
      '<section class="calcErp" id="calcIndirect" aria-label="간접비계산기">',
      '  <div class="erpCard">',
      '    <div class="erpBar"><h3>간접비계산기</h3><span class="erpBarSub">산학ERP rcomm_0154_01 형식</span></div>',
      '    <div class="erpHelp">',
      '      <b>※ 도움말</b>',
      '      <p>※ 연구비예산서 작성의 수월성을 위하여 간접비율 및 총연구비를 입력하시면 직접비, 간접비, 부가세가 자동으로 계산됩니다. 검산 및 최종 확인 후에 활용하시기 바랍니다.</p>',
      '      <p>※ 부가세나 위탁연구비가 있는 경우 총 연구비에서 제외 후 계산합니다.</p>',
      '    </div>',
      '    <h4 class="erpSec"><span aria-hidden="true">▶</span> 간접비계산기준</h4>',
      '    <div class="erpTable">',
      '      <div class="erpR erpR2"><span class="erpL">절사단위</span><div class="erpV erpRads" role="radiogroup" aria-label="절사단위">' + rads('indTrimUnit', trimUnits, '1000') + '</div></div>',
      '      <div class="erpR erpR2"><span class="erpL">절사구분</span><div class="erpV erpRads" role="radiogroup" aria-label="절사구분">' + rads('indTrimMode', trimModes, 'floor') + '</div></div>',
      '      <div class="erpR erpR2"><span class="erpL">계산기준</span><div class="erpV erpRads" role="radiogroup" aria-label="계산기준">' + rads('indBasis', bases, 'direct') + '</div></div>',
      '      <div class="erpR erpR2"><span class="erpL">산출내역</span><div class="erpV erpRads" role="radiogroup" aria-label="산출내역">' + rads('indDetail', details, 'excl') + '</div></div>',
      '    </div>',
      '    <h4 class="erpSec"><span aria-hidden="true">▶</span> 간접비계산기</h4>',
      '    <div class="erpTable">',
      '      <div class="erpR">',
      '        <label class="erpL" for="indRate">간접비율</label>',
      '        <div class="erpV erpIn"><input id="indRate" type="number" min="0" step="0.01" inputmode="decimal" placeholder="0" autocomplete="off"><span class="erpU">%</span></div>',
      '        <label class="erpL erpL2" for="indNote">비고</label>',
      '        <div class="erpV erpIn erpTa"><textarea id="indNote" rows="2" placeholder="메모(선택)"></textarea></div>',
      '      </div>',
      '      <div class="erpR">',
      '        <label class="erpL" for="indTotal">총연구비</label>',
      '        <div class="erpV erpIn erpSpan3"><input id="indTotal" type="text" inputmode="numeric" placeholder="0" autocomplete="off" data-comma="1"><span class="erpU">원</span></div>',
      '      </div>',
      '      <div class="erpR" id="indAdjRow" hidden>',
      '        <label class="erpL" for="indAdj">조정비율</label>',
      '        <div class="erpV erpIn"><input id="indAdj" type="number" min="0" step="0.01" inputmode="decimal" placeholder="" autocomplete="off"><span class="erpU">%</span></div>',
      '        <span class="erpL erpL2">적용 간접비율</span>',
      '        <div class="erpV erpIn"><b id="indEffRate" class="erpEff">—</b></div>',
      '      </div>',
      '      <div class="erpR">',
      '        <label class="erpL" for="indVat">부가세</label>',
      '        <div class="erpV"><select id="indVat"><option value="none">없음</option><option value="incl">포함(10%)</option><option value="excl">별도(10%)</option></select></div>',
      '        <label class="erpL erpL2" for="indVatAmt">부가세금액</label>',
      '        <div class="erpV erpIn"><input id="indVatAmt" type="text" inputmode="numeric" placeholder="0" autocomplete="off" data-comma="1" disabled><span class="erpU">원</span></div>',
      '      </div>',
      '      <div class="erpR">',
      '        <label class="erpL" for="indSub">위탁연구비</label>',
      '        <div class="erpV"><select id="indSub"><option value="none">없음</option><option value="yes">있음(제외)</option></select></div>',
      '        <label class="erpL erpL2" for="indSubAmt">위탁연구비금액</label>',
      '        <div class="erpV erpIn"><input id="indSubAmt" type="text" inputmode="numeric" placeholder="0" autocomplete="off" data-comma="1" disabled><span class="erpU">원</span></div>',
      '      </div>',
      '    </div>',
      '    <div class="erpRes" id="indRes" aria-live="polite">',
      '      <div class="erpResRow"><span>직접비(부가세제외)</span><b id="indOutDirect">0원</b></div>',
      '      <div class="erpResRow"><span>간접비</span><b id="indOutIndirect">0원</b></div>',
      '      <div class="erpResRow"><span>부가세</span><b id="indOutVat">0원</b></div>',
      '      <div class="erpResRow erpResSum"><span>계</span><b id="indOutSum">0원</b></div>',
      '    </div>',
      '    <p class="erpCalcLine" id="indCalcLine"></p>',
      '    <p class="erpWarn" id="indWarn" hidden></p>',
      '    <div class="erpBtns">',
      '      <button type="button" class="btn sm primary" data-calc-btn="ind-save">초기값으로 저장</button>',
      '      <button type="button" class="btn sm ghost" data-calc-btn="ind-clear">초기값 지우기(0 초기화)</button>',
      '      <span class="erpSaved" id="indSaved"></span>',
      '    </div>',
      '    <details class="erpRef">',
      '      <summary>참고 · 「연구비관리규정」 제19조 [별표 1] 간접비 계상 기준</summary>',
      '      <ul>',
      '        <li>국가연구개발사업 연구과제 및 중앙정부기관 지원 연구과제 → <b>국가연구개발사업 간접비 고시 비율</b> 적용</li>',
      '        <li>간접비 계상에 대한 별도 규정(지침)이 있는 연구과제 → 해당 규정(지침) 적용</li>',
      '        <li>그 외 국가(지방자치단체)를 당사자로 하는 계약 연구과제 → 일반관리비 + 이윤</li>',
      '        <li>민간용역과제 → 총 연구비(부가가치세 제외)의 10%</li>',
      '      </ul>',
      '      <p>조정비율포함은 적용 간접비율 = 간접비율 × 조정비율 ÷ 100 으로 계산합니다. 부가세 포함(10%)은 공급가액 = (총연구비 − 위탁연구비) ÷ 1.1, 부가세 = 총연구비 − 위탁연구비 − 공급가액으로 계산합니다.</p>',
      '    </details>',
      '  </div>',
      '</section>'
    ].join('\n');
  }

  function indApply(root, st) {
    setRad(root, 'indTrimUnit', st.trimUnit);
    setRad(root, 'indTrimMode', st.trimMode);
    setRad(root, 'indBasis', st.basis);
    setRad(root, 'indDetail', st.detail);
    setVal(root, '#indRate', st.rate == null ? '' : st.rate);
    setVal(root, '#indNote', st.note == null ? '' : st.note);
    setVal(root, '#indTotal', withComma(digits(st.total)));
    setVal(root, '#indVat', st.vat);
    setVal(root, '#indVatAmt', withComma(digits(st.vatAmount)));
    setVal(root, '#indSub', st.sub);
    setVal(root, '#indSubAmt', withComma(digits(st.subAmount)));
    setVal(root, '#indAdj', st.adjRate == null ? '' : st.adjRate);
    indToggle(root, st);
  }
  function indToggle(root, st) {
    var vatAmt = root.querySelector('#indVatAmt');
    var subAmt = root.querySelector('#indSubAmt');
    if (vatAmt) vatAmt.disabled = (st.vat === 'none');
    if (subAmt) subAmt.disabled = (st.sub !== 'yes');
    var adjRow = root.querySelector('#indAdjRow');
    if (adjRow) adjRow.hidden = (st.detail !== 'incl');
  }
  function indRead(root, base) {
    var st = clone(base || indDefault());
    st.trimUnit = getRad(root, 'indTrimUnit') || '1000';
    st.trimMode = getRad(root, 'indTrimMode') || 'floor';
    st.basis = getRad(root, 'indBasis') || 'direct';
    st.detail = getRad(root, 'indDetail') || 'excl';
    var r = root.querySelector('#indRate'); st.rate = r ? String(r.value || '').trim() : '';
    var n = root.querySelector('#indNote'); st.note = n ? String(n.value || '') : '';
    var t = root.querySelector('#indTotal'); st.total = t ? digits(t.value) : '';
    var v = root.querySelector('#indVat'); st.vat = v ? v.value : 'none';
    var va = root.querySelector('#indVatAmt'); st.vatAmount = va ? digits(va.value) : '';
    var s = root.querySelector('#indSub'); st.sub = s ? s.value : 'none';
    var sa = root.querySelector('#indSubAmt'); st.subAmount = sa ? digits(sa.value) : '';
    var a = root.querySelector('#indAdj'); st.adjRate = a ? String(a.value || '').trim() : '';
    return st;
  }

  function indPaint(root, st) {
    indToggle(root, st);
    var c = indCompute(st);
    var dec = c.dec;
    var vatEl = root.querySelector('#indVatAmt');
    var warnEl = root.querySelector('#indWarn');
    var lineEl = root.querySelector('#indCalcLine');

    /* 부가세 자동 계산 — 직접 수정(vatManual) 전에는 자동값을 채운다 */
    if (vatEl && st.vat !== 'none' && !st.vatManual) {
      vatEl.value = c.autoVat ? withComma(String(Math.round(c.autoVat))) : '';
    }
    var effEl = root.querySelector('#indEffRate');
    if (effEl) effEl.textContent = (st.detail === 'incl' && !c.adjMissing) ? (rateText(c.effRate) + '%') : '—';

    var outs = ['#indOutDirect', '#indOutIndirect', '#indOutVat', '#indOutSum'];
    if (c.adjMissing) {
      for (var i = 0; i < outs.length; i++) putText(root, outs[i], '—');
    } else {
      putText(root, '#indOutDirect', wonText(c.direct, dec));
      putText(root, '#indOutIndirect', wonText(c.indirect, dec));
      putText(root, '#indOutVat', wonText(c.vat, dec));
      putText(root, '#indOutSum', wonText(c.sum, dec));
    }

    /* 안내·경고 */
    var warns = [];
    if (c.negative) warns.push('위탁연구비가 총연구비보다 큽니다. 입력값을 확인해 주세요.');
    if (c.adjMissing) warns.push('조정비율(%)을 입력하면 적용 간접비율을 계산합니다.');
    if (warnEl) {
      warnEl.hidden = warns.length === 0;
      warnEl.textContent = warns.join(' ');
    }

    /* 계산 내역 한 줄 */
    if (lineEl) {
      if (c.adjMissing) {
        lineEl.textContent = '산출내역이 조정비율포함으로 선택되어 조정비율 입력을 기다리는 중입니다.';
      } else if (c.T === 0 && c.rate === 0 && st.vat === 'none' && !c.subOn) {
        lineEl.textContent = '총연구비와 간접비율을 입력하면 직접비·간접비·부가세가 자동으로 계산됩니다.';
      } else {
        var parts = [];
        if (c.subOn) parts.push('위탁연구비 제외: ' + wonText(c.T, 0) + ' − ' + wonText(c.sub, 0) + ' = ' + wonText(c.net, 0));
        if (c.vatMode === 'incl') parts.push('부가세 포함(10%): 공급가액 ' + wonText(c.baseTotal, dec) + ' · 부가세 ' + wonText(c.autoVat, dec));
        else if (c.vatMode === 'excl') parts.push('부가세 별도(10%): 공급가액 ' + wonText(c.baseTotal, dec) + ' · 부가세 ' + wonText(c.autoVat, dec));
        if (st.detail === 'incl') parts.push('적용 간접비율 = ' + rateText(c.rate) + '% × 조정비율 ' + rateText(numOf(st.adjRate)) + '% = ' + rateText(c.effRate) + '%');
        var head = (st.basis === 'direct')
          ? ('간접비 = 공급가액 ' + wonText(c.baseTotal, dec) + ' × ' + rateText(c.effRate) + '% ÷ (1 + ' + rateText(c.effRate) + '%) = ' + wonText(c.rawIndirect, dec))
          : ('간접비 = 공급가액 ' + wonText(c.baseTotal, dec) + ' × ' + rateText(c.effRate) + '% = ' + wonText(c.rawIndirect, dec));
        parts.push(head + ' → ' + unitLabel(c.unit) + ' ' + modeLabel(st.trimMode) + ' ' + wonText(c.indirect, dec));
        if (c.vatMode !== 'none' && st.vatManual && Math.abs(numOf(st.vatAmount) - roundUnit(c.autoVat, c.unit)) >= 1) {
          parts.push('부가세금액은 직접 입력한 값 ' + wonText(c.vat, dec) + ' 사용 (자동 계산값 ' + wonText(c.autoVat, dec) + ')');
        }
        if (c.vatMode === 'incl' && c.unit >= 1 && (Math.abs(c.baseTotal - c.baseD) > 0.0001 || Math.abs(c.autoVat - roundUnit(c.autoVat, c.unit)) > 0.0001)) parts.push('원 단위 반올림 표시');
        lineEl.textContent = parts.join(' · ');
      }
    }
  }

  function indSavedNote(root, st) {
    var el = root.querySelector('#indSaved');
    if (!el) return;
    el.textContent = st.savedAt
      ? ('초기값 저장됨: ' + st.savedAt + ' (이 브라우저에 저장 · 다시 열어도 그대로 불러옴)')
      : '아직 저장된 초기값이 없습니다. 값을 입력하면 이 브라우저에 자동 저장됩니다.';
  }
  function indSave(root, explicit) {
    indState.savedAt = nowStr();
    lsSet(IND_KEY, indState);
    indSavedNote(root, indState);
    if (explicit) U.toast('간접비 계산기 초기값으로 저장했습니다.');
  }

  /* =========================================================
     2) 인건비계산기 — sanhakerp rcomm_0224_01 형식
     ========================================================= */
  function laborDefault() {
    var r = {};
    for (var i = 0; i < RATE_KEYS.length; i++) r[RATE_KEYS[i]] = RATE_2026[RATE_KEYS[i]];
    return {
      site: '동의대학교', siteCustom: '', basis: 'total', detail: 'both',
      amount: '', months: '',
      exempt: { np: false, hi: false, ltc: false, ei: false, wc: false },
      rates: r, savedAt: ''
    };
  }
  function laborLoad() {
    var d = laborDefault();
    var s = lsGet(LAB_KEY);
    if (s && typeof s === 'object') {
      if (s.site != null) d.site = String(s.site);
      if (s.siteCustom != null) d.siteCustom = String(s.siteCustom);
      if (s.basis === 'total' || s.basis === 'monthly') d.basis = s.basis;
      if (s.detail === 'both' || s.detail === 'ins' || s.detail === 'sev') d.detail = s.detail;
      if (s.amount != null) d.amount = digits(s.amount);
      if (s.months != null) d.months = digits(s.months);
      if (s.exempt && typeof s.exempt === 'object') {
        for (var j = 0; j < EXEMPT_KEYS.length; j++) d.exempt[EXEMPT_KEYS[j]] = !!s.exempt[EXEMPT_KEYS[j]];
      }
      if (s.rates && typeof s.rates === 'object') {
        for (var k = 0; k < RATE_KEYS.length; k++) {
          var key = RATE_KEYS[k];
          if (s.rates[key] != null) d.rates[key] = RATE_COMMA[key] ? digits(s.rates[key]) : String(s.rates[key]);
        }
      }
      if (s.savedAt != null) d.savedAt = String(s.savedAt);
    }
    return d;
  }

  function labRates(r0) {
    var r = r0 || {};
    function g(k) { return r[k] == null ? RATE_2026[k] : r[k]; }
    return {
      npEmp: numOf(g('npEmp')), npEr: numOf(g('npEr')), npMin: numOf(g('npMin')), npMax: numOf(g('npMax')),
      hiEmp: numOf(g('hiEmp')), hiEr: numOf(g('hiEr')), ltcEmp: numOf(g('ltcEmp')), ltcEr: numOf(g('ltcEr')),
      eiEmp: numOf(g('eiEmp')), eiErr: numOf(g('eiErr')), eiStab: numOf(g('eiStab')),
      wcEmp: numOf(g('wcEmp')), wcEr: numOf(g('wcEr'))
    };
  }
  function trunc10(v) { return Math.floor(v / 10 + 1e-9) * 10; }

  /* 월 기준 상세 (십단위절사: 10원 미만 버림) */
  function monthlyDetail(S, ex, R) {
    var npBase = 0;
    if (!ex.np) {
      npBase = S;
      if (R.npMin > 0 && npBase < R.npMin) npBase = R.npMin;
      if (R.npMax > 0 && npBase > R.npMax) npBase = R.npMax;
    }
    var npEmp = ex.np ? 0 : trunc10(npBase * R.npEmp / 100);
    var npEr = ex.np ? 0 : trunc10(npBase * R.npEr / 100);
    var hiEmp = ex.hi ? 0 : trunc10(S * R.hiEmp / 100);
    var hiEr = ex.hi ? 0 : trunc10(S * R.hiEr / 100);
    var ltcEmp = ex.ltc ? 0 : trunc10(hiEmp * R.ltcEmp / 100);
    var ltcEr = ex.ltc ? 0 : trunc10(hiEr * R.ltcEr / 100);
    var eiEmp = ex.ei ? 0 : trunc10(S * R.eiEmp / 100);
    var eiEr = ex.ei ? 0 : trunc10(S * (R.eiErr + R.eiStab) / 100);
    var wcEmp = ex.wc ? 0 : trunc10(S * R.wcEmp / 100);
    var wcEr = ex.wc ? 0 : trunc10(S * R.wcEr / 100);
    var empIns = npEmp + hiEmp + ltcEmp + eiEmp + wcEmp;
    var erIns = npEr + hiEr + ltcEr + eiEr + wcEr;
    var sev = trunc10(S / 12);
    return {
      S: S, npBase: npBase, npEmp: npEmp, npEr: npEr, hiEmp: hiEmp, hiEr: hiEr,
      ltcEmp: ltcEmp, ltcEr: ltcEr, eiEmp: eiEmp, eiEr: eiEr, wcEmp: wcEmp, wcEr: wcEr,
      empIns: empIns, erIns: erIns, sev: sev
    };
  }
  function monthSum(S, ex, R, includeIns, includeSev) {
    var m = monthlyDetail(S, ex, R);
    return S + (includeIns ? m.erIns : 0) + (includeSev ? m.sev : 0);
  }

  function laborSolve(st) {
    var R = labRates(st.rates);
    var ex = { np: !!st.exempt.np, hi: !!st.exempt.hi, ltc: !!st.exempt.ltc, ei: !!st.exempt.ei, wc: !!st.exempt.wc };
    var N = Math.floor(numOf(st.months));
    var amt = numOf(st.amount);
    var basis = st.basis === 'monthly' ? 'monthly' : 'total';
    var detail = (st.detail === 'ins' || st.detail === 'sev') ? st.detail : 'both';
    var includeIns = (detail !== 'sev');
    var includeSev = (detail !== 'ins');
    var out = {
      ok: false, reason: '', basis: basis, detail: detail, includeIns: includeIns, includeSev: includeSev,
      N: N, amount: amt, R: R, ex: ex, S: 0
    };
    if (amt <= 0) { out.reason = 'amount'; return out; }
    if (N < 1) { out.reason = 'months'; return out; }

    var S;
    if (basis === 'monthly') {
      S = trunc10(amt);
    } else {
      var M = amt / N;
      var lo = 0, hi = Math.floor(M / 10);
      var guard = 0;
      while (lo < hi && guard < 120) {
        guard++;
        var mid = Math.floor((lo + hi + 1) / 2);
        if (monthSum(mid * 10, ex, R, includeIns, includeSev) <= M + 1e-6) lo = mid;
        else hi = mid - 1;
      }
      S = lo * 10;
    }
    out.S = S;
    if (S < 350000) { out.reason = 'minwage'; return out; }

    var m = monthlyDetail(S, ex, R);
    var insM = includeIns ? m.erIns : 0;
    var sevM = includeSev ? m.sev : 0;
    var sumM = S + insM + sevM;
    out.ok = true;
    out.m = m;
    out.monthly = { give: S, ins: insM, sev: sevM, sum: sumM, bal: (basis === 'total' ? (amt / N) - sumM : null) };
    out.total = { give: S * N, ins: insM * N, sev: sevM * N, sum: sumM * N, bal: (basis === 'total' ? amt - sumM * N : null) };
    return out;
  }

  function laborHtml() {
    var d = new Date();
    var year = d.getFullYear();
    var rateIn = function (key, label, opts) {
      opts = opts || {};
      return '<span class="erpRateIn' + (opts.sm ? ' sm' : '') + '"><input type="number" step="0.001" min="0" inputmode="decimal" data-rate="' + key + '"' +
        ' aria-label="' + U.esc(label) + '" placeholder="' + (opts.placeholder || '0') + '"' +
        (RATE_COMMA[key] ? ' data-comma="1" type="text"' : '') + '>' + (opts.unit || '%') + '</span>';
    };
    var chk = function (key, label) {
      return '<label class="erpChk"><input type="checkbox" data-exempt="' + key + '"><span>' + label + '</span></label>';
    };
    var rateInput = function (key, label, attrs) {
      attrs = attrs || '';
      if (RATE_COMMA[key]) {
        return '<input type="text" inputmode="numeric" data-rate="' + key + '" data-comma="1" aria-label="' + U.esc(label) + '" placeholder="0"' + attrs + '>';
      }
      return '<input type="number" step="0.001" min="0" inputmode="decimal" data-rate="' + key + '" aria-label="' + U.esc(label) + '" placeholder="' + (key === 'wcEr' ? '입력' : '0') + '"' + attrs + '>';
    };

    return [
      '<section class="calcErp" id="calcLabor" aria-label="인건비계산기">',
      '  <div class="erpCard">',
      '    <div class="erpBar"><h3>인건비계산기</h3><span class="erpBarSub">산학ERP rcomm_0224_01 형식</span></div>',
      '    <div class="erpMeta" id="lbrYearDate">기준년도 : ' + year + '년 / 작성기준일 : ' + todayStr() + '</div>',
      '    <h4 class="erpSec"><span aria-hidden="true">▶</span> 인건비모의계산</h4>',
      '    <div class="erpTable">',
      '      <div class="erpR erpR2">',
      '        <label class="erpL" for="lbrSite">사업장</label>',
      '        <div class="erpV erpSiteV">',
      '          <select id="lbrSite" aria-label="사업장"><option value="동의대학교">동의대학교</option><option value="__custom">직접 입력</option></select>',
      '          <input id="lbrSiteCustom" type="text" placeholder="사업장명 직접 입력" aria-label="사업장명 직접 입력" hidden>',
      '        </div>',
      '      </div>',
      '      <div class="erpR erpR2">',
      '        <span class="erpL">계산기준</span>',
      '        <div class="erpV erpRads" role="radiogroup" aria-label="계산기준">',
      '          <label class="erpRad"><input type="radio" name="lbrBasis" value="total" checked><span>총인건비기준</span></label>',
      '          <label class="erpRad"><input type="radio" name="lbrBasis" value="monthly"><span>월급여기준</span></label>',
      '        </div>',
      '      </div>',
      '      <div class="erpR erpR2">',
      '        <span class="erpL">총인건비상세기준<span class="erpReq">*</span> <button type="button" class="erpHelpBtn" data-calc-btn="lbr-detail-help" aria-label="총인건비상세기준 안내">?</button></span>',
      '        <div class="erpV erpRads" role="radiogroup" aria-label="총인건비상세기준">',
      '          <label class="erpRad"><input type="radio" name="lbrDetail" value="both" checked><span>퇴직금+기관부담금 포함(1년이상 근로자)</span></label>',
      '          <label class="erpRad"><input type="radio" name="lbrDetail" value="ins"><span>기관부담금만 포함(1년미만 근로자)</span></label>',
      '          <label class="erpRad"><input type="radio" name="lbrDetail" value="sev"><span>퇴직금만 포함</span></label>',
      '        </div>',
      '      </div>',
      '      <div class="erpR">',
      '        <label class="erpL" for="lbrAmount"><span id="lbrAmountLabel">총인건비</span><span class="erpReq">*</span></label>',
      '        <div class="erpV erpIn"><input id="lbrAmount" type="text" inputmode="numeric" placeholder="0" autocomplete="off" data-comma="1"><span class="erpU">원</span></div>',
      '        <label class="erpL erpL2" for="lbrMonths">근로월수(연구과제 참여개월 수)<span class="erpReq">*</span></label>',
      '        <div class="erpV erpIn"><input id="lbrMonths" type="number" min="0" step="1" inputmode="numeric" placeholder="0" autocomplete="off"><span class="erpU">개월</span></div>',
      '      </div>',
      '      <div class="erpR erpR2">',
      '        <span class="erpL">4대보험대상여부 <button type="button" class="erpHelpBtn" data-calc-btn="lbr-exempt-help" aria-label="4대보험대상여부 안내">?</button></span>',
      '        <div class="erpV erpChecks" role="group" aria-label="4대보험 비대상 선택">',
      '          ' + chk('np', '국민연금비대상') + chk('hi', '건강보험비대상') + chk('ltc', '장기요양보험비대상') + chk('ei', '고용보험비대상') + chk('wc', '산재보험비대상'),
      '        </div>',
      '      </div>',
      '    </div>',
      '    <div class="erpRunRow"><button type="button" class="btn primary erpRun" data-calc-btn="lbr-run">계산하기</button></div>',
      '',
      '    <div class="erpTableWrap" id="lbrResWrap">',
      '      <table class="erpGrid erpResTable" id="lbrResTable">',
      '        <caption>인건비 지출 예상액</caption>',
      '        <thead>',
      '          <tr><th>구분</th><th>급여</th><th>4대보험 기관부담금</th><th>퇴직금</th><th>인건비 합계</th><th>연구과제 내 인건비잔액</th></tr>',
      '        </thead>',
      '        <tbody>',
      '          <tr><th scope="row">매월기준</th><td id="lbrM_give">—</td><td id="lbrM_ins">—</td><td id="lbrM_sev">—</td><td id="lbrM_sum">—</td><td id="lbrM_bal">—</td></tr>',
      '          <tr><th scope="row">총액기준</th><td id="lbrT_give">—</td><td id="lbrT_ins">—</td><td id="lbrT_sev">—</td><td id="lbrT_sum">—</td><td id="lbrT_bal">—</td></tr>',
      '        </tbody>',
      '      </table>',
      '    </div>',
      '    <p class="erpScrollHint">표가 넓어 좌우로 넘겨서 볼 수 있습니다.</p>',
      '    <p class="erpCalcLine" id="lbrCalcLine"></p>',
      '',
      '    <div class="erpRateBar">',
      '      <span class="erpRateNote">2026년 공식 고시 요율(NPS·NHIS·4insure 기준) 적용 · 요율은 모두 수정 가능하며, 고용안정/산재보험 기관 요율은 사업장별 직접 입력·저장 가능</span>',
      '      <span class="erpBtnsInline">',
      '        <button type="button" class="btn sm primary" data-calc-btn="lbr-save">초기값으로 저장</button>',
      '        <button type="button" class="btn sm ghost" data-calc-btn="lbr-clear">초기값 지우기</button>',
      '        <button type="button" class="btn sm ghost" data-calc-btn="lbr-rates-reset">2026년 공식 고시 요율 복원</button>',
      '      </span>',
      '    </div>',
      '    <p class="erpSaved" id="lbrSaved"></p>',
      '    <div class="erpLimits">',
      '      <span>국민연금 기준소득월액 하한 ' + rateInput('npMin', '국민연금 기준소득월액 하한', '') + ' 원</span>',
      '      <span>상한 ' + rateInput('npMax', '국민연금 기준소득월액 상한', '') + ' 원</span>',
      '      <span class="erpHint">2026.7.1~2027.6.30 (최저 41만·최고 659만 원) · 금액은 직접 수정 가능</span>',
      '    </div>',
      '',
      '    <div class="erpTableWrap">',
      '      <table class="erpGrid erpDetail" id="lbrDetailTable">',
      '        <caption>4대보험 요율 및 부담금 상세 <span class="erpCapSub">(매월기준 · 비고: 십단위절사)</span></caption>',
      '        <thead>',
      '          <tr><th rowspan="2">구분</th><th colspan="2">개인부담금</th><th colspan="2">기관부담금</th><th rowspan="2">비고<br>(십단위절사)</th></tr>',
      '          <tr><th>요율</th><th>계산금액</th><th>요율</th><th>계산금액</th></tr>',
      '        </thead>',
      '        <tbody>',
      '          <tr>',
      '            <th scope="row">국민연금</th>',
      '            <td class="erpRateCell">' + rateIn('npEmp', '국민연금 개인 요율') + '</td>',
      '            <td id="lbrD_np_empAmt">—</td>',
      '            <td class="erpRateCell">' + rateIn('npEr', '국민연금 기관 요율') + '</td>',
      '            <td id="lbrD_np_erAmt">—</td>',
      '            <td class="erpNote">기준소득월액 × 요율</td>',
      '          </tr>',
      '          <tr>',
      '            <th scope="row">건강보험</th>',
      '            <td class="erpRateCell">' + rateIn('hiEmp', '건강보험 개인 요율') + '</td>',
      '            <td id="lbrD_hi_empAmt">—</td>',
      '            <td class="erpRateCell">' + rateIn('hiEr', '건강보험 기관 요율') + '</td>',
      '            <td id="lbrD_hi_erAmt">—</td>',
      '            <td class="erpNote">월보수액 × 요율</td>',
      '          </tr>',
      '          <tr>',
      '            <th scope="row">노인장기요양보험</th>',
      '            <td class="erpRateCell"><span class="erpRateIn" aria-label="노인장기요양보험 개인 요율">건강보험료 × ' + rateIn('ltcEmp', '노인장기요양보험 개인 요율(건강보험료 대비)', { placeholder: '13.14' }) + '</span></td>',
      '            <td id="lbrD_ltc_empAmt">—</td>',
      '            <td class="erpRateCell"><span class="erpRateIn" aria-label="노인장기요양보험 기관 요율">건강보험료 × ' + rateIn('ltcEr', '노인장기요양보험 기관 요율(건강보험료 대비)', { placeholder: '13.14' }) + '</span></td>',
      '            <td id="lbrD_ltc_erAmt">—</td>',
      '            <td class="erpNote">건강보험료 × 요율</td>',
      '          </tr>',
      '          <tr>',
      '            <th scope="row">고용보험</th>',
      '            <td class="erpRateCell">' + rateIn('eiEmp', '고용보험 개인 요율(실업급여)') + '</td>',
      '            <td id="lbrD_ei_empAmt">—</td>',
      '            <td class="erpRateCell">' + rateIn('eiErr', '고용보험 기관 요율(실업급여)') +
      '<span class="erpRateSub"><select data-rate-preset="eiStab" aria-label="고용안정·직업능력개발사업 요율 프리셋">' +
      '<option value="">고안직능 프리셋</option><option value="0.25">150인 미만 0.25%</option><option value="0.45">150인 이상 우선지원 0.45%</option><option value="0.65">150~1,000인 미만 0.65%</option><option value="0.85">1,000인 이상·국가·지자체 0.85%</option></select>' +
      rateIn('eiStab', '고용안정·직업능력개발사업 기관 요율(고안직능)', { sm: true, placeholder: '0' }) + '</span>' +
      '<span class="erpRateSum" id="lbrEiErSum"></span></td>',
      '            <td id="lbrD_ei_erAmt">—</td>',
      '            <td class="erpNote">월보수액 × 요율<br>(기관 = 실업급여 + 고안직능)</td>',
      '          </tr>',
      '          <tr>',
      '            <th scope="row">산재보험</th>',
      '            <td class="erpRateCell">' + rateIn('wcEmp', '산재보험 개인 요율') + '</td>',
      '            <td id="lbrD_wc_empAmt">—</td>',
      '            <td class="erpRateCell">' + rateIn('wcEr', '산재보험 기관 요율(업종별 직접 입력)', { placeholder: '직접 입력' }) + '</td>',
      '            <td id="lbrD_wc_erAmt">—</td>',
      '            <td class="erpNote">월보수액 × 요율<br><span id="lbrWcHint"></span></td>',
      '          </tr>',
      '          <tr class="erpSumRow">',
      '            <th scope="row">합계</th>',
      '            <td>—</td>',
      '            <td id="lbrD_tot_empAmt">—</td>',
      '            <td>—</td>',
      '            <td id="lbrD_tot_erAmt">—</td>',
      '            <td class="erpNote"></td>',
      '          </tr>',
      '        </tbody>',
      '      </table>',
      '    </div>',
      '    <p class="erpScrollHint">표가 넓어 좌우로 넘겨서 볼 수 있습니다.</p>',
      '    <p class="erpDetailNote" id="lbrDetailNote"></p>',
      '    <div class="erpWarn" id="lbrWarn" hidden></div>',
      '    <div class="erpGuide">',
      '      <b>&lt;안내사항&gt;</b>',
      '      <ul>',
      '        <li>본 계산기는 4대보험료만 반영한 것이며, 근로자가 납부하여야 하는 소득세 및 지방소득세는 반영되어 있지 않습니다.</li>',
      '        <li>인건비 외에 연구수당 또는 인센티브를 받는 경우, 퇴직금 및 4대보험기관부담금이 증가됨을 알려드립니다.</li>',
      '        <li>본 계산기는 인건비 산정에 이해를 돕기 위한 것이며, 실제 고지되는 금액과 상이할 수 있습니다.</li>',
      '        <li>인건비 내 퇴직금 및 4대보험 기관부담금이 포함된 경우 사용합니다.</li>',
      '        <li>월 급여가 350,000원 미만인 경우 본 계산기 사용이 불가합니다. 이 경우 근로계약 담당자에게 문의하시길 바랍니다.</li>',
      '      </ul>',
      '    </div>',
      '  </div>',
      '</section>'
    ].join('\n');
  }

  function labApply(root, st) {
    var siteSel = root.querySelector('#lbrSite');
    var siteCustom = root.querySelector('#lbrSiteCustom');
    if (siteSel && siteCustom) {
      if (st.site && st.site !== '동의대학교') {
        siteSel.value = '__custom';
        siteCustom.value = st.site;
        siteCustom.hidden = false;
      } else {
        siteSel.value = '동의대학교';
        siteCustom.value = '';
        siteCustom.hidden = true;
      }
    }
    setRad(root, 'lbrBasis', st.basis);
    setRad(root, 'lbrDetail', st.detail);
    setVal(root, '#lbrAmount', withComma(digits(st.amount)));
    setVal(root, '#lbrMonths', st.months ? String(st.months) : '');
    var chks = root.querySelectorAll('input[data-exempt]');
    for (var i = 0; i < chks.length; i++) {
      var k = chks[i].getAttribute('data-exempt');
      chks[i].checked = !!st.exempt[k];
    }
    var rates = root.querySelectorAll('#calcLabor input[data-rate]');
    for (var j = 0; j < rates.length; j++) {
      var rk = rates[j].getAttribute('data-rate');
      var rv = st.rates[rk] == null ? '' : st.rates[rk];
      rates[j].value = RATE_COMMA[rk] ? withComma(digits(rv)) : rv;
    }
    var ps = root.querySelector('select[data-rate-preset="eiStab"]');
    if (ps) ps.value = presetMatch(st.rates.eiStab);
  }
  function presetMatch(v) {
    var s = String(v == null ? '' : v).trim();
    return (s === '0.25' || s === '0.45' || s === '0.65' || s === '0.85') ? s : '';
  }
  function labRead(root, base) {
    var st = clone(base || laborDefault());
    var siteSel = root.querySelector('#lbrSite');
    var siteCustom = root.querySelector('#lbrSiteCustom');
    if (siteSel) {
      if (siteSel.value === '__custom') {
        st.siteCustom = siteCustom ? siteCustom.value : '';
        st.site = (st.siteCustom || '').trim() || '동의대학교';
      } else {
        st.site = siteSel.value;
        st.siteCustom = '';
      }
    }
    st.basis = getRad(root, 'lbrBasis') || 'total';
    st.detail = getRad(root, 'lbrDetail') || 'both';
    var a = root.querySelector('#lbrAmount'); st.amount = a ? digits(a.value) : '';
    var m = root.querySelector('#lbrMonths'); st.months = m ? digits(m.value) : '';
    var chks = root.querySelectorAll('input[data-exempt]');
    for (var i = 0; i < chks.length; i++) st.exempt[chks[i].getAttribute('data-exempt')] = !!chks[i].checked;
    var rates = root.querySelectorAll('#calcLabor input[data-rate]');
    for (var j = 0; j < rates.length; j++) {
      var rk = rates[j].getAttribute('data-rate');
      var rv = String(rates[j].value == null ? '' : rates[j].value).trim();
      st.rates[rk] = RATE_COMMA[rk] ? digits(rv) : rv;
    }
    return st;
  }

  function labPaint(root, st) {
    var yd = root.querySelector('#lbrYearDate');
    var now = new Date();
    if (yd) yd.textContent = '기준년도 : ' + now.getFullYear() + '년 / 작성기준일 : ' + todayStr();
    var lbl = root.querySelector('#lbrAmountLabel');
    if (lbl) lbl.textContent = (st.basis === 'monthly') ? '월급여' : '총인건비';

    var rc = laborSolve(st);
    var warnEl = root.querySelector('#lbrWarn');
    var lineEl = root.querySelector('#lbrCalcLine');
    var detailNote = root.querySelector('#lbrDetailNote');
    var R = labRates(st.rates);
    var ex = rc.ex;
    var includeIns = rc.includeIns, includeSev = rc.includeSev;

    /* 요율 합계 표시·미입력 안내 (결과 유무와 무관) */
    var eiSumEl = root.querySelector('#lbrEiErSum');
    if (eiSumEl) {
      if (ex.ei) eiSumEl.textContent = '비대상';
      else eiSumEl.textContent = '기관 합 ' + rateText(R.eiErr + R.eiStab) + '%';
    }
    var wcHint = root.querySelector('#lbrWcHint');
    if (wcHint) {
      if (ex.wc) wcHint.textContent = '비대상';
      else if (!(R.wcEr > 0)) wcHint.textContent = '요율 미입력';
      else wcHint.textContent = '업종별 요율 적용';
    }

    var dashIds = ['#lbrM_give', '#lbrM_ins', '#lbrM_sev', '#lbrM_sum', '#lbrM_bal',
      '#lbrT_give', '#lbrT_ins', '#lbrT_sev', '#lbrT_sum', '#lbrT_bal',
      '#lbrD_np_empAmt', '#lbrD_np_erAmt', '#lbrD_hi_empAmt', '#lbrD_hi_erAmt',
      '#lbrD_ltc_empAmt', '#lbrD_ltc_erAmt', '#lbrD_ei_empAmt', '#lbrD_ei_erAmt',
      '#lbrD_wc_empAmt', '#lbrD_wc_erAmt', '#lbrD_tot_empAmt', '#lbrD_tot_erAmt'];
    var i;
    for (i = 0; i < dashIds.length; i++) putText(root, dashIds[i], '—');

    if (rc.ok) {
      var M = rc.monthly, T = rc.total, m = rc.m;
      putText(root, '#lbrM_give', wonText(M.give));
      putText(root, '#lbrM_ins', wonText(M.ins));
      putText(root, '#lbrM_sev', wonText(M.sev));
      putText(root, '#lbrM_sum', wonText(M.sum));
      putText(root, '#lbrM_bal', M.bal == null ? '—' : wonText(Math.round(M.bal)));
      putText(root, '#lbrT_give', wonText(T.give));
      putText(root, '#lbrT_ins', wonText(T.ins));
      putText(root, '#lbrT_sev', wonText(T.sev));
      putText(root, '#lbrT_sum', wonText(T.sum));
      putText(root, '#lbrT_bal', T.bal == null ? '—' : wonText(T.bal));

      putText(root, '#lbrD_np_empAmt', wonText(m.npEmp));
      putText(root, '#lbrD_np_erAmt', wonText(m.npEr));
      putText(root, '#lbrD_hi_empAmt', wonText(m.hiEmp));
      putText(root, '#lbrD_hi_erAmt', wonText(m.hiEr));
      putText(root, '#lbrD_ltc_empAmt', wonText(m.ltcEmp));
      putText(root, '#lbrD_ltc_erAmt', wonText(m.ltcEr));
      putText(root, '#lbrD_ei_empAmt', wonText(m.eiEmp));
      putText(root, '#lbrD_ei_erAmt', wonText(m.eiEr));
      putText(root, '#lbrD_wc_empAmt', wonText(m.wcEmp));
      putText(root, '#lbrD_wc_erAmt', wonText(m.wcEr));
      putText(root, '#lbrD_tot_empAmt', wonText(m.empIns));
      putText(root, '#lbrD_tot_erAmt', wonText(m.erIns));

      if (warnEl) { warnEl.hidden = true; warnEl.textContent = ''; }
      if (lineEl) {
        if (rc.basis === 'total') {
          var monthBudget = rc.amount / rc.N;
          lineEl.textContent = '총인건비 ' + wonText(rc.amount) + ' ÷ ' + rc.N + '개월 = 월 ' + wonText(Math.round(monthBudget)) +
            ' 기준 → 월 급여 ' + wonText(M.give) + (includeIns ? ' + 4대보험 기관부담금 ' + wonText(M.ins) : ' + 기관부담금 미포함') +
            (includeSev ? ' + 퇴직금 ' + wonText(M.sev) : ' + 퇴직금 미포함') +
            ' = 월 ' + wonText(M.sum) + ' × ' + rc.N + '개월 = ' + wonText(T.sum) + ' · 잔액 ' + wonText(T.bal) + ' (급여는 10원 단위 내림)';
        } else {
          lineEl.textContent = '월급여 ' + wonText(M.give) + (includeIns ? ' + 4대보험 기관부담금 ' + wonText(M.ins) : ' + 기관부담금 미포함') +
            (includeSev ? ' + 퇴직금 ' + wonText(M.sev) : ' + 퇴직금 미포함') +
            ' = 월 ' + wonText(M.sum) + ' × ' + rc.N + '개월 = ' + wonText(T.sum) + ' (월급여기준은 예산 총액을 입력하지 않아 잔액을 표시하지 않습니다)';
        }
      }
    } else {
      if (warnEl) {
        if (rc.reason === 'minwage') {
          warnEl.hidden = false;
          warnEl.textContent = '월 급여가 350,000원 미만(산출 월 급여 ' + wonText(rc.S) + ')이어서 본 계산기 사용이 불가합니다. 이 경우 근로계약 담당자에게 문의하시길 바랍니다.';
        } else {
          warnEl.hidden = true;
          warnEl.textContent = '';
        }
      }
      if (lineEl) {
        if (rc.reason === 'amount') lineEl.textContent = (rc.basis === 'monthly' ? '월급여' : '총인건비') + '를 입력하면 계산합니다.';
        else if (rc.reason === 'months') lineEl.textContent = '근로월수(연구과제 참여개월 수)를 입력하면 계산합니다.';
        else lineEl.textContent = '';
      }
    }

    /* 상세 표 아래 참고 문구 */
    if (detailNote) {
      var notes = [];
      if (rc.detail === 'sev') notes.push('총인건비상세기준이 「퇴직금만 포함」이라 인건비 합계에는 4대보험 기관부담금을 반영하지 않았습니다. 위 4대보험 상세 표는 월 급여 기준 참고 산출액입니다.');
      if (rc.detail === 'ins') notes.push('총인건비상세기준이 「기관부담금만 포함(1년미만 근로자)」이라 퇴직금은 인건비 합계에 반영하지 않았습니다.');
      if (!ex.wc && !(R.wcEr > 0)) notes.push('산재보험 기관 요율이 입력되지 않아 0%로 계산했습니다. 사업장 업종 요율을 입력해 주세요.');
      if (!ex.ei && !(R.eiStab > 0)) notes.push('고용안정·직업능력개발사업 요율(고안직능)이 선택되지 않아 0%로 계산했습니다. 사업장 규모에 맞는 프리셋을 고르거나 직접 입력해 주세요.');
      if (!ex.np && (R.npEr === 0) && R.npEmp !== 0) notes.push('국민연금 기관 요율이 0%로 입력되어 있습니다.');
      detailNote.textContent = notes.join(' ');
    }
  }

  function labSavedNote(root, st) {
    var el = root.querySelector('#lbrSaved');
    if (!el) return;
    el.textContent = st.savedAt
      ? ('초기값 저장됨: ' + st.savedAt + ' (이 브라우저에 저장 · 다시 열어도 그대로 불러옴)')
      : '아직 저장된 초기값이 없습니다. 값을 입력하면 이 브라우저에 자동 저장됩니다.';
  }
  function labSave(root, explicit) {
    labState.savedAt = nowStr();
    lsSet(LAB_KEY, labState);
    labSavedNote(root, labState);
    if (explicit) U.toast('인건비 계산기 초기값으로 저장했습니다.');
  }
  function labFlash(root) {
    var t = root.querySelector('#lbrResTable');
    if (!t) return;
    t.classList.remove('erpFlash');
    void t.offsetWidth;
    t.classList.add('erpFlash');
    setTimeout(function () { t.classList.remove('erpFlash'); }, 1100);
  }

  /* =========================================================
     공개 API — view-projects.js 에서 부른다
     ========================================================= */
  function html() {
    return indHtml() + '\n' + laborHtml();
  }

  function init(root) {
    if (!root) return;
    if (root.querySelector('#calcIndirect')) {
      indState = indLoad();
      indApply(root, indState);
      indPaint(root, indState);
      indSavedNote(root, indState);
    }
    if (root.querySelector('#calcLabor')) {
      labState = laborLoad();
      labApply(root, labState);
      labPaint(root, labState);
      labSavedNote(root, labState);
    }
  }

  /* 입력 이벤트 — 글자를 칠 때마다 실시간 계산 + 자동 저장 */
  function onInput(root, el) {
    if (!el || !el.getAttribute) return;
    var tag = el.tagName ? el.tagName.toUpperCase() : '';
    var type = String(el.type || '').toLowerCase();
    if (tag === 'SELECT' || type === 'checkbox' || type === 'radio') return;

    if (el.getAttribute('data-comma') === '1') commaInput(el);

    if (root.querySelector('#calcIndirect') && el.closest && el.closest('#calcIndirect')) {
      var prev = indState || indDefault();
      var st = indRead(root, prev);
      if (el.id === 'indVatAmt') st.vatManual = true;
      else if (el.id === 'indTotal' || el.id === 'indSubAmt') st.vatManual = false;
      indState = st;
      indSave(root, false);
      indPaint(root, st);
      return;
    }
    if (root.querySelector('#calcLabor') && el.closest && el.closest('#calcLabor')) {
      if (el.classList) el.classList.remove('erpBad');
      labState = labRead(root, labState || laborDefault());
      labSave(root, false);
      labPaint(root, labState);
    }
  }

  /* 변경 이벤트 — 라디오·체크박스·셀렉트·프리셋 */
  function onChange(root, el) {
    if (!el || !el.getAttribute) return;
    if (root.querySelector('#calcIndirect') && el.closest && el.closest('#calcIndirect')) {
      if (el.id === 'indVat') (indState || indDefault()).vatManual = false;
      var st = indRead(root, indState || indDefault());
      if (el.id === 'indVat' || el.id === 'indTotal' || el.id === 'indSub' || el.id === 'indSubAmt') st.vatManual = false;
      indState = st;
      indSave(root, false);
      indPaint(root, st);
      return;
    }
    if (root.querySelector('#calcLabor') && el.closest && el.closest('#calcLabor')) {
      if (el.getAttribute && el.getAttribute('data-rate-preset') === 'eiStab') {
        var val = el.value;
        var inp = root.querySelector('#calcLabor input[data-rate="eiStab"]');
        if (inp) inp.value = (val === '' ? '0' : val);
      }
      if (el.id === 'lbrSite') {
        var cu = root.querySelector('#lbrSiteCustom');
        if (cu) {
          cu.hidden = (el.value !== '__custom');
          if (el.value === '__custom') { try { cu.focus(); } catch (e) {} }
        }
      }
      var st2 = labRead(root, labState || laborDefault());
      if (el.getAttribute && el.getAttribute('data-rate-preset') === 'eiStab') {
        st2.rates.eiStab = (el.value === '' ? '0' : el.value);
        var ps = root.querySelector('select[data-rate-preset="eiStab"]');
        if (ps) ps.value = presetMatch(st2.rates.eiStab);
      }
      labState = st2;
      labSave(root, false);
      labPaint(root, labState);
    }
  }

  /* 클릭 — 저장·초기화·복원·계산하기·도움말 */
  function onClick(root, e) {
    var b = e && e.target && e.target.closest ? e.target.closest('[data-calc-btn]') : null;
    if (!b) return false;
    var act = b.getAttribute('data-calc-btn');

    if (act === 'ind-save') {
      if (!indState) indState = indRead(root, indDefault());
      indSave(root, true);
      return true;
    }
    if (act === 'ind-clear') {
      lsDel(IND_KEY);
      indState = indDefault();
      indApply(root, indState);
      indPaint(root, indState);
      indSavedNote(root, indState);
      U.toast('간접비 계산기 초기값을 지우고 0으로 초기화했습니다.');
      return true;
    }
    if (act === 'lbr-save') {
      if (!labState) labState = labRead(root, laborDefault());
      labSave(root, true);
      return true;
    }
    if (act === 'lbr-clear') {
      lsDel(LAB_KEY);
      labState = laborDefault();
      labApply(root, labState);
      labPaint(root, labState);
      labSavedNote(root, labState);
      U.toast('인건비 계산기 초기값을 지우고 0·기본값으로 초기화했습니다.');
      return true;
    }
    if (act === 'lbr-rates-reset') {
      if (!labState) labState = labRead(root, laborDefault());
      for (var i = 0; i < RATE_KEYS.length; i++) labState.rates[RATE_KEYS[i]] = RATE_2026[RATE_KEYS[i]];
      labApply(root, labState);
      labSave(root, false);
      labPaint(root, labState);
      U.toast('4대보험 요율을 2026년 공식 고시 요율로 복원했습니다.');
      return true;
    }
    if (act === 'lbr-run') {
      if (!labState) labState = labRead(root, laborDefault());
      var r = laborSolve(labState);
      var amtEl = root.querySelector('#lbrAmount');
      var moEl = root.querySelector('#lbrMonths');
      if (amtEl && amtEl.classList) amtEl.classList.remove('erpBad');
      if (moEl && moEl.classList) moEl.classList.remove('erpBad');
      if (!r.ok) {
        if (r.reason === 'amount') {
          if (amtEl) { amtEl.classList.add('erpBad'); try { amtEl.focus(); } catch (er) {} }
          U.toast((r.basis === 'monthly' ? '월급여' : '총인건비') + '를 입력하세요.');
        } else if (r.reason === 'months') {
          if (moEl) { moEl.classList.add('erpBad'); try { moEl.focus(); } catch (er2) {} }
          U.toast('근로월수(연구과제 참여개월 수)를 입력하세요.');
        } else if (r.reason === 'minwage') {
          U.toast('월 급여가 350,000원 미만이라 본 계산기를 사용할 수 없습니다.');
        }
      } else {
        U.toast('인건비를 계산했습니다.');
        labFlash(root);
      }
      return true;
    }
    if (act === 'lbr-detail-help') {
      U.info('총인건비상세기준 안내',
        '<ul class="erpHelpList">' +
        '<li><b>퇴직금+기관부담금 포함(1년이상 근로자)</b> — 연구과제 인건비에 퇴직금과 4대보험 기관부담금이 함께 포함된 경우(1년 이상 근로 예정 포함).</li>' +
        '<li><b>기관부담금만 포함(1년미만 근로자)</b> — 1년 미만 근로계약으로 퇴직금은 없고 4대보험 기관부담금만 포함된 경우.</li>' +
        '<li><b>퇴직금만 포함</b> — 퇴직금만 인건비에 포함된 경우.</li>' +
        '</ul>');
      return true;
    }
    if (act === 'lbr-exempt-help') {
      U.info('4대보험대상여부 안내',
        '<p class="sheetSub">비대상에 체크하면 그 보험의 개인·기관 부담금을 0으로 계산합니다. 예를 들어 국민연금비대상은 60세 이상 등 국민연금 가입 제외 대상, 장기요양보험비대상은 건강보험 비대상인 경우입니다.</p>');
      return true;
    }
    return false;
  }

  return {
    html: html,
    init: init,
    onInput: onInput,
    onChange: onChange,
    onClick: onClick,
    /* 테스트·검증용 */
    _indCompute: indCompute,
    _laborSolve: laborSolve,
    _defaults: { indirect: indDefault, labor: laborDefault, rate2026: RATE_2026 }
  };
})();
