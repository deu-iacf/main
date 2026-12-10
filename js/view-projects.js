/* =========================================================
   연구과제 도우미 — 공모 목록 · 간이 계산기 · 체크리스트 · AI 프롬프트
   ========================================================= */
window.HubViews = window.HubViews || {};

window.HubViews.projects = (function () {
  'use strict';

  var U = window.HubUI;
  var S = window.HubStore;

  var state = { tab: 'list', cat: 'all', type: 'all', soon: false, q: '' };

  var CATS = ['과제', '사업', '채용', '입찰'];          /* 무엇을 뽑는 공고인가 */
  var TYPES = ['정부', '지자체', '교내', '민간'];       /* 누가 내는 공고인가 */

  var STAGES = [
    {
      id: 'st1', name: '1단계 · 공고 확인', desc: '공고문·FAQ 원문을 읽고 자격·평가 기준을 정리합니다.',
      items: ['공고문·FAQ 원문 저장', '신청 자격(기관·연구자) 확인', '평가 지표·배점 확인', '접수 마감·발표 일정 캘린더 등록']
    },
    {
      id: 'st2', name: '2단계 · 연구계획서', desc: '연구목표·추진체계·성과지표를 공고 평가 기준에 맞춥니다.',
      items: ['연구목표·필요성 1장 요약', '추진체계·역할 분담표', '정량 성과지표 초안', '기존 수행과제와 중복 검토']
    },
    {
      id: 'st3', name: '3단계 · 산단 사전검토', desc: '산학기획팀과 예산·간접비·참여율을 먼저 맞춥니다.',
      items: ['예산표(직접비·간접비) 작성', '참여연구자 참여율 확인', '기관 부담금·대응자금 확보 확인', '산학기획팀 사전검토 요청']
    },
    {
      id: 'st4', name: '4단계 · 온라인 접수', desc: 'IRIS 등 접수 시스템에서 제출하고 접수증을 보관합니다.',
      items: ['기관 인증서로 접수', '첨부파일 용량·형식 점검', '접수증·제출본 PDF 보관', '마감 전 최종 제출 확인']
    },
    {
      id: 'st5', name: '5단계 · 선정 후', desc: '협약·연구비 카드·계좌 설정까지 마무리합니다.',
      items: ['협약서 검토·날인', '연구비 계좌·카드 개설', '과제 착수보고 준비', '연구노트·증빙 보관 체계 정리']
    }
  ];

  var PROMPTS = [
    {
      id: 'pr1', name: '공고문 3줄 요약 + 체크포인트',
      text: '다음 공고문을 읽고 (1) 사업 목적, (2) 신청 자격과 지원 규모, (3) 평가 기준과 마감 일정을 표로 정리해 줘. ' +
        '그리고 우리 산학협력단이 준비해야 할 서류를 체크리스트로 뽑아 줘. 확인되지 않은 내용은 "공고문에 없음"이라고 표시해 줘.\n\n[공고문 붙여넣기]'
    },
    {
      id: 'pr2', name: '연구계획서 초안 뼈대',
      text: '아래 과제 개요로 평가위원이 보는 순서대로 연구계획서 뼈대를 만들어 줘. ' +
        '① 필요성·목표 ② 추진 내용·방법 ③ 추진체계와 역할 ④ 성과지표(정량) ⑤ 일정 ⑥ 예산 개요 순서로, 각 항목 5줄 이내로 써 줘. ' +
        '근거 없는 수치는 넣지 말고 [확인 필요]로 표시해 줘.\n\n[과제 개요]'
    },
    {
      id: 'pr3', name: '예산·참여율 검토',
      text: '아래 예산표를 검토해 줘. 인건비(참여율×기간), 직접비 합계, 간접비(직접비×간접비율), 총액을 다시 계산하고, ' +
        '참여율 상한·간접비율·기관부담금이 공고문 기준에 맞는지 점검해 줘. 틀린 칸과 이유를 표로 알려 줘.\n\n[예산표]'
    },
    {
      id: 'pr4', name: '정산 점검 체크리스트',
      text: '이번 과제의 연구비 집행 내역을 정산 관점에서 점검해 줘. 증빙 누락, 기준 초과, 기간 외 집행, 목적 외 사용 가능성이 있는 항목을 ' +
        '표로 뽑고, 각 항목에 보완 서류를 적어 줘. 규정 근거가 불확실하면 "규정 확인 필요"로 표시해 줘.\n\n[집행 내역]'
    }
  ];

  function chkKey(stageId, idx) { return 'hub:chk:' + stageId + ':' + idx; }
  function chkGet(stageId, idx) {
    try { return localStorage.getItem(chkKey(stageId, idx)) === '1'; } catch (e) { return false; }
  }
  function chkSet(stageId, idx, on) {
    try {
      if (on) localStorage.setItem(chkKey(stageId, idx), '1');
      else localStorage.removeItem(chkKey(stageId, idx));
    } catch (e) {}
  }

  /* ---------------- 공모 목록 ---------------- */
  function filtered() {
    var q = state.q.trim().toLowerCase();
    return S.list('projects').filter(function (p) {
      if (state.cat !== 'all' && p.cat !== state.cat) return false;
      if (state.type !== 'all' && p.type !== state.type) return false;
      if (state.soon) {
        var n = S.dday(p.deadline);
        if (!(n != null && n >= 0 && n <= 14)) return false;
      }
      if (q) {
        var hay = (p.title + ' ' + p.agency + ' ' + (p.note || '')).toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    }).sort(function (a, b) {
      var da = S.dday(a.deadline), db = S.dday(b.deadline);
      if (da == null && db == null) return 0;
      if (da == null) return 1;
      if (db == null) return -1;
      if (da < 0 && db >= 0) return 1;
      if (db < 0 && da >= 0) return -1;
      return da - db;
    });
  }

  function listHtml(admin) {
    var list = filtered();
    var all = S.list('projects');

    var catChips = [{ key: 'all', label: '유형 전체', count: all.length }];
    for (var c = 0; c < CATS.length; c++) {
      (function (cat) {
        catChips.push({ key: cat, label: cat, count: all.filter(function (p) { return p.cat === cat; }).length });
      })(CATS[c]);
    }
    var typeChips = [{ key: 'all', label: '기관 전체', count: all.length }];
    for (var t = 0; t < TYPES.length; t++) {
      (function (type) {
        typeChips.push({ key: type, label: type, count: all.filter(function (p) { return p.type === type; }).length });
      })(TYPES[t]);
    }

    var rows = [];
    for (var j = 0; j < list.length; j++) {
      var p = list[j];
      var d = S.dday(p.deadline);
      var closed = d != null && d < 0;
      rows.push(
        '<article class="projRow' + (closed ? ' closed' : '') + '">' +
        '<div class="projMain">' +
        '<div class="projTop">' +
        (p.cat ? '<span class="tag t-cat c-' + U.esc(p.cat) + '">' + U.esc(p.cat) + '</span>' : '') +
        (p.type ? '<span class="tag t-' + U.esc(p.type) + '">' + U.esc(p.type) + '</span>' : '<span class="tag">기관 미지정</span>') +
        (p.deadline ? U.ddayChip(p.deadline) : '<span class="dday far">상시</span>') +
        '<span class="projAgency">' + U.esc(p.agency || '') + '</span></div>' +
        '<h3>' + U.esc(p.title) + '</h3>' +
        (p.note ? '<p class="projNote">' + U.esc(p.note) + '</p>' : '') +
        '<div class="projMeta">' +
        (p.deadline ? '<span>마감 ' + U.esc(S.dateLabel(p.deadline)) + '</span>' : '<span>마감일 공고 확인</span>') +
        (p.amount ? '<span>' + U.esc(p.amount) + '</span>' : '') +
        '</div>' +
        '</div>' +
        '<div class="projSide">' +
        (p.link ? '<a class="btn sm primary" href="' + U.esc(p.link) + '" target="_blank" rel="noopener">원문 보기 ↗</a>' : '') +
        (admin ? '<div class="rowBtns"><button class="miniBtn" type="button" data-edit="' + U.esc(p.id) + '">수정</button>' +
          '<button class="miniBtn danger" type="button" data-del="' + U.esc(p.id) + '">삭제</button></div>' : '') +
        '</div></article>'
      );
    }
    if (!rows.length) rows.push(U.empty('🔎', '조건에 맞는 공고가 없습니다', '유형·기관 필터를 풀거나 검색어를 줄여 보세요.'));

    var filterHtml = U.filterBar(catChips, state.cat, state.q, '공고·기관 검색',
      '<div class="subFilters typeRow">' + typeChips.map(function (c) {
        return '<button type="button" class="fChip mini' + (c.key === state.type ? ' on' : '') + '" data-type="' + U.esc(c.key) + '">' +
          U.esc(c.label) + (c.count != null ? '<i>' + c.count + '</i>' : '') + '</button>';
      }).join('') +
      '<span class="spacer"></span>' +
      '<button type="button" class="fChip mini' + (state.soon ? ' on' : '') + '" data-soon="1">⏰ 마감 14일 이내</button>' +
      (admin ? '<button class="btn sm primary" type="button" data-add="project">+ 공고 등록</button>' : '') +
      '</div>');

    return U.banner('note', '공고는 <b>유형(과제·사업·채용·입찰)</b>과 <b>기관(정부·지자체·교내·민간)</b> 두 가지로 나눠 두었습니다. ' +
      '마감일이 확인된 원문만 날짜를 넣고, 상시 공고는 원문 사이트 링크로 연결합니다.') +
      filterHtml +
      '<div class="projList">' + rows.join('') + '</div>';
  }

  /* ---------------- 계산기 ----------------
     간접비는 동의대학교 「연구비관리규정」 제19조 [별표 1] 간접비 계상 기준의
     네 가지 경우를 그대로 따릅니다. (downloads/deu-6-0-3-연구비관리규정.hwp)
     ① 국가연구개발사업·중앙정부기관 지원 : 고시 비율
     ② 별도 규정(지침)이 있는 과제 : 해당 규정 적용
     ③ 그 외 국가(지자체) 계약 : 일반관리비(직접비의 6%) + 이윤(일반관리비 포함 10%)
     ④ 민간용역과제 : 총 연구비(부가가치세 제외)의 10% */
  var RULES = [
    {
      id: 'r1',
      group: '국가연구개발사업 연구과제 및 중앙정부기관 지원 연구과제',
      text: '[별표 1] 국가연구개발사업 연구과제 및 중앙정부기관 지원 연구과제 → <b>국가연구개발사업 간접비 고시 비율</b>을 적용합니다. (직접비 × 고시 비율)'
    },
    {
      id: 'r2',
      group: '간접비 계상에 대한 별도 규정(지침)이 있는 연구과제',
      text: '[별표 1] 간접비 계상에 대한 별도 규정(지침)이 있는 연구과제 → <b>해당 규정(지침) 적용</b>. 규정이 정한 기준(직접비·총액)과 비율을 넣어 계산합니다.'
    },
    {
      id: 'r3',
      group: '그 외 국가(지방자치단체)를 당사자로 하는 계약 연구과제',
      text: '[별표 1] 그 외 국가(지방자치단체)를 당사자로 하는 계약 연구과제 → <b>일반관리비 + 이윤</b>.<br>일반관리비 = (인건비 + 경비) × 6% · 이윤 = (인건비 + 경비 + 일반관리비) × 10% → 합계는 직접비의 16.6%입니다.'
    },
    {
      id: 'r4',
      group: '민간용역과제',
      text: '[별표 1] 민간용역과제 → <b>총 연구비(부가가치세 제외)의 10%</b>. 부가가치세는 별도입니다.'
    }
  ];

  function money(n) {
    if (!isFinite(n)) return '0원';
    return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '원';
  }

  function calcHtml() {
    var opts = RULES.map(function (r) {
      return '<option value="' + r.id + '">' + U.esc(r.group) + '</option>';
    }).join('');
    return [
      '<div class="calcGrid">',
      '  <section class="card calcCard">',
      '    <div class="calcCardHead"><h3>간접비</h3><span class="calcBadge">「연구비관리규정」 별표 1</span></div>',
      '    <p class="adminHelp">[별표 1] 간접비 계상 기준(제19조 관련)의 네 가지 경우 중 하나를 골라 계산합니다.</p>',
      '    <div class="fld"><label for="calcRule">과제 유형</label><select id="calcRule">' + opts + '</select></div>',
      '    <p class="ruleText" id="calcRuleText"></p>',
      '    <div class="ruleGroup" data-rule="r1">',
      '      <div class="fld"><label for="calcRateGosi">간접비율(%) — 고시 비율</label><input id="calcRateGosi" type="number" min="0" max="100" step="0.5" value="17" inputmode="numeric"></div>',
      '      <p class="calcHint">국가연구개발사업 간접비 고시 비율(17%)을 기본값으로 두었습니다. 공고의 실제 비율로 바꿔 주세요.</p>',
      '    </div>',
      '    <div class="ruleGroup hide" data-rule="r2">',
      '      <div class="fld"><label for="calcBasis">계상 기준</label><select id="calcBasis"><option value="direct">직접비 기준</option><option value="total">총액(총 연구비) 기준</option></select></div>',
      '      <div class="fld"><label for="calcRateRule">규정(지침) 비율(%)</label><input id="calcRateRule" type="number" min="0" max="100" step="0.5" value="10" inputmode="numeric"></div>',
      '      <div class="fld hide" id="fldRuleTotal"><label for="calcRuleTotal">총 연구비(원)</label><input id="calcRuleTotal" type="number" min="0" step="10000" value="0" inputmode="numeric"></div>',
      '    </div>',
      '    <div class="ruleGroup hide" data-rule="r3">',
      '      <p class="calcHint">별도 입력 없이 직접비(인건비+경비)에서 일반관리비와 이윤을 자동 계산합니다.</p>',
      '    </div>',
      '    <div class="ruleGroup hide" data-rule="r4">',
      '      <div class="fld"><label for="calcPrivateTotal">총 연구비(VAT 제외, 원)</label><input id="calcPrivateTotal" type="number" min="0" step="10000" placeholder="비우면 직접비 ÷ 0.9" inputmode="numeric"></div>',
      '      <p class="calcHint">비워 두면 직접비(인건비+경비) ÷ 0.9를 총 연구비로 보고 10%를 간접비로 계산합니다. 부가가치세 10%는 별도입니다.</p>',
      '    </div>',
      '    <div class="calcLink"><span>인건비 <i>인건비 카드에서 자동 반영</i></span><b id="outLaborLink">—</b></div>',
      '    <div class="fld"><label for="calcAct">연구활동비(원)</label><input id="calcAct" type="number" min="0" step="10000" value="2000000" inputmode="numeric"></div>',
      '    <div class="fld"><label for="calcMat">재료·시설비(원)</label><input id="calcMat" type="number" min="0" step="10000" value="3000000" inputmode="numeric"></div>',
      '    <div class="calcRows" id="outRows"></div>',
      '    <div class="calcOut"><span>간접비</span><b id="outIndirect">—</b></div>',
      '    <p class="calcHint calcNote" id="calcNote" hidden></p>',
      '  </section>',
      '  <section class="card calcCard">',
      '    <h3>인건비</h3>',
      '    <p class="adminHelp">월 인건비 기준액 × 참여율 × 기간으로 계산합니다. 이 합계가 간접비 계산의 인건비로 자동 반영됩니다.</p>',
      '    <div class="fld"><label for="calcMonthly">월 인건비 기준액(원)</label><input id="calcMonthly" type="number" min="0" step="10000" value="4000000" inputmode="numeric"></div>',
      '    <div class="fld"><label for="calcRate">참여율(%)</label><input id="calcRate" type="number" min="0" max="100" step="1" value="30" inputmode="numeric"></div>',
      '    <div class="fld"><label for="calcMonths">기간(개월)</label><input id="calcMonths" type="number" min="1" max="60" step="1" value="12" inputmode="numeric"></div>',
      '    <div class="calcOut"><span>인건비 합계</span><b id="outLabor">—</b></div>',
      '    <p class="calcHint">경비(연구활동비·재료·시설비)는 간접비 카드에서 입력합니다. 참여율 상한과 단가는 공고문·규정을 확인하세요.</p>',
      '  </section>',
      '</div>',
      '<section class="card calcTotal">',
      '  <div><span>직접비 합계</span><b id="outDirect">—</b><i class="calcSub" id="outDirectSub">인건비 + 경비</i></div>',
      '  <div><span>간접비</span><b id="outIndirect2">—</b><i class="calcSub" id="outIndirectSub">—</i></div>',
      '  <div class="grand"><span>총 연구개발비</span><b id="outTotal">—</b></div>',
      '</section>',
      U.banner('warn', '이 계산기는 <b>견적용 간이 계산</b>입니다. 실제 인건비 단가·참여율 상한·간접비율·기관부담금은 공고문과 「연구비관리규정」 [별표 1]에 따르므로, 접수 전 산학기획팀 사전검토를 받으세요.')
    ].join('\n');
  }

  function readCalc(root) {
    function num(id) {
      var el = root.querySelector('#' + id);
      var v = el ? parseFloat(el.value) : 0;
      return isFinite(v) ? v : 0;
    }
    function put(id, text) { var el = root.querySelector('#' + id); if (el) el.textContent = text; }
    function show(id, on) { var el = root.querySelector('#' + id); if (el) el.classList.toggle('hide', !on); }

    var labor = num('calcMonthly') * (num('calcRate') / 100) * num('calcMonths');
    var act = num('calcAct'), mat = num('calcMat');
    var cost = act + mat;
    var direct = labor + cost;
    var ruleEl = root.querySelector('#calcRule');
    var rule = ruleEl ? ruleEl.value : 'r1';
    var indirect = 0, rows = [], note = '', sub = '';
    var i;

    var groups = root.querySelectorAll('[data-rule]');
    for (i = 0; i < groups.length; i++) {
      groups[i].classList.toggle('hide', groups[i].getAttribute('data-rule') !== rule);
    }
    for (i = 0; i < RULES.length; i++) {
      if (RULES[i].id === rule) {
        var t = root.querySelector('#calcRuleText');
        if (t) t.innerHTML = RULES[i].text;
      }
    }

    if (rule === 'r1') {
      var p1 = num('calcRateGosi');
      indirect = direct * (p1 / 100);
      rows.push(['직접비 ' + money(direct) + ' × 고시 비율 ' + p1 + '%', money(indirect)]);
      sub = '고시 비율 ' + p1 + '%';
    } else if (rule === 'r2') {
      var basisEl = root.querySelector('#calcBasis');
      var basis = basisEl ? basisEl.value : 'direct';
      show('fldRuleTotal', basis === 'total');
      var p2 = num('calcRateRule');
      if (basis === 'total') {
        var tot2 = num('calcRuleTotal');
        indirect = tot2 * (p2 / 100);
        rows.push(['총 연구비 ' + money(tot2) + ' × 규정 비율 ' + p2 + '%', money(indirect)]);
        sub = '총액 기준 ' + p2 + '%';
      } else {
        indirect = direct * (p2 / 100);
        rows.push(['직접비 ' + money(direct) + ' × 규정 비율 ' + p2 + '%', money(indirect)]);
        sub = '직접비 기준 ' + p2 + '%';
      }
    } else if (rule === 'r3') {
      var mgmt = direct * 0.06;
      var profit = (direct + mgmt) * 0.10;
      indirect = mgmt + profit;
      rows.push(['일반관리비 (인건비+경비) × 6%', money(mgmt)]);
      rows.push(['이윤 (인건비+경비+일반관리비) × 10%', money(profit)]);
      rows.push(['일반관리비 + 이윤 (직접비의 16.6%)', money(indirect)]);
      sub = '일반관리비 ' + money(mgmt) + ' + 이윤 ' + money(profit);
    } else {
      var entered = num('calcPrivateTotal');
      var totalEx = entered > 0 ? entered : (direct > 0 ? direct / 0.9 : 0);
      indirect = totalEx * 0.10;
      rows.push(['총 연구비(VAT 제외) ' + (entered > 0 ? '(직접 입력)' : '(직접비 ÷ 0.9)'), money(totalEx)]);
      rows.push(['간접비 = 총 연구비 × 10%', money(indirect)]);
      rows.push(['참고 · 부가가치세 10%(별도)', money(totalEx * 0.10)]);
      sub = '총 연구비의 10%';
      if (entered > 0 && direct > 0) {
        var gap = direct - (totalEx - indirect);
        if (Math.abs(gap) >= 1) {
          note = '직접비 합계(' + money(direct) + ')가 입력한 총 연구비의 90%(' + money(totalEx * 0.9) + ')와 ' + money(Math.abs(gap)) + ' 차이납니다. 간접비는 입력한 총 연구비 기준 10%로 계산했습니다.';
        }
      }
    }

    var rr = root.querySelector('#outRows');
    if (rr) {
      rr.innerHTML = rows.map(function (x) {
        return '<div class="calcRow"><span>' + x[0] + '</span><b>' + x[1] + '</b></div>';
      }).join('');
    }

    put('outLabor', money(labor));
    put('outLaborLink', money(labor));
    put('outDirect', money(direct));
    put('outDirectSub', '인건비 ' + money(labor) + ' + 경비 ' + money(cost));
    put('outIndirect', money(indirect));
    put('outIndirect2', money(indirect));
    put('outIndirectSub', sub || '—');
    put('outTotal', money(direct + indirect));

    var ne = root.querySelector('#calcNote');
    if (ne) { ne.hidden = !note; ne.textContent = note; }
  }

  /* ---------------- 체크리스트 ---------------- */
  function checkHtml() {
    var total = 0, done = 0;
    var sections = [];
    for (var i = 0; i < STAGES.length; i++) {
      var st = STAGES[i];
      var rows = [];
      for (var j = 0; j < st.items.length; j++) {
        var on = chkGet(st.id, j);
        total++;
        if (on) done++;
        rows.push('<label class="checkItem' + (on ? ' on' : '') + '">' +
          '<input type="checkbox" data-chk="' + st.id + ':' + j + '"' + (on ? ' checked' : '') + '>' +
          '<span>' + U.esc(st.items[j]) + '</span></label>');
      }
      sections.push('<section class="card checkCard">' +
        '<div class="checkHead"><h3>' + U.esc(st.name) + '</h3><p>' + U.esc(st.desc) + '</p></div>' +
        '<div class="checkList">' + rows.join('') + '</div></section>');
    }
    var pct = total ? Math.round(done / total * 100) : 0;
    return '<section class="progressCard"><div class="progressTop"><b>전체 진행률</b><span id="chkCount">' + done + ' / ' + total + '</span></div>' +
      '<div class="progressBar"><i id="chkBar" style="width:' + pct + '%"></i></div></section>' +
      '<div class="checkGrid">' + sections.join('') + '</div>';
  }

  /* ---------------- AI 프롬프트 ---------------- */
  function promptHtml() {
    var cards = [];
    for (var i = 0; i < PROMPTS.length; i++) {
      var p = PROMPTS[i];
      cards.push('<section class="card promptCard">' +
        '<div class="promptHead"><h3>' + U.esc(p.name) + '</h3>' +
        '<button class="btn sm ghost" type="button" data-copy="' + p.id + '">복사</button></div>' +
        '<pre class="promptText">' + U.esc(p.text) + '</pre></section>');
    }
    return U.banner('note', '복사한 뒤 Claude·ChatGPT 등에 붙여 넣고 <b>[ ]</b> 부분만 바꾸세요. 결과의 숫자는 반드시 원문으로 다시 확인하세요.') +
      '<div class="promptGrid">' + cards.join('') + '</div>';
  }

  /* ---------------- 관리자 입력 ---------------- */
  function projectFields() {
    return [
      { key: 'title', label: '공고명', required: true },
      { key: 'agency', label: '기관명', required: true },
      { key: 'cat', label: '유형', type: 'select', options: CATS, required: true },
      { key: 'type', label: '기관 구분', type: 'select', options: TYPES, required: true },
      { key: 'deadline', label: '마감일', type: 'date', hint: '비우면 상시 공고로 표시됩니다.' },
      { key: 'amount', label: '지원 규모', placeholder: '예: 연 64억 원' },
      { key: 'link', label: '원문 링크', type: 'url', placeholder: 'https://' },
      { key: 'note', label: '메모', type: 'textarea', rows: 2 }
    ];
  }
  function addProject() {
    U.form('공고 등록', '산학협력단 구성원이 함께 보는 공모 목록에 추가합니다.', projectFields(), {}, '등록').then(function (v) {
      if (!v) return;
      S.save('projects', v);
      U.toast('공고를 등록했습니다.');
      rerender();
    });
  }
  function editProject(id) {
    var p = S.get('projects', id);
    if (!p) return;
    U.form('공고 수정', p.title, projectFields(), p, '저장').then(function (v) {
      if (!v) return;
      v.id = id;
      S.save('projects', v);
      U.toast('공고를 수정했습니다.');
      rerender();
    });
  }
  function delProject(id) {
    var p = S.get('projects', id);
    if (!p) return;
    U.confirm('공고 삭제', '“' + p.title + '”을(를) 목록에서 지웁니다.', '삭제').then(function (ok) {
      if (!ok) return;
      S.remove('projects', id);
      U.toast('삭제했습니다.');
      rerender();
    });
  }

  /* ---------------- 화면 ---------------- */
  var rootEl = null;
  function rerender() { if (rootEl) render(rootEl); }

  function render(root) {
    rootEl = root;
    var admin = window.HubAuth.isAdmin();
    var tabs = [
      { key: 'list', label: '공모 목록' },
      { key: 'calc', label: '간이 계산기' },
      { key: 'check', label: '신청 체크리스트' },
      { key: 'prompt', label: 'AI 프롬프트' }
    ];
    var tabHtml = [];
    for (var i = 0; i < tabs.length; i++) {
      tabHtml.push('<button type="button" class="seg' + (state.tab === tabs[i].key ? ' on' : '') + '" data-tab="' + tabs[i].key + '">' + tabs[i].label + '</button>');
    }
    var body = '';
    if (state.tab === 'list') body = listHtml(admin);
    else if (state.tab === 'calc') body = calcHtml();
    else if (state.tab === 'check') body = checkHtml();
    else body = promptHtml();

    root.innerHTML =
      '<div class="pageHead"><p class="eyebrow">PROJECTS</p><h1 class="pageTitle">연구과제 도우미</h1>' +
      '<p class="pageSub">공모 확인부터 접수·정산까지 한 흐름으로 정리했습니다.</p></div>' +
      '<div class="segTabs2">' + tabHtml.join('') + '</div>' + body;

    if (state.tab === 'calc') readCalc(root);
  }

  function bind(root) {
    root.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target : null;
      if (!t) return;
      var tab = t.closest('[data-tab]');
      if (tab) { state.tab = tab.getAttribute('data-tab'); render(root); return; }
      var f = t.closest('[data-filter]');
      if (f) { state.cat = f.getAttribute('data-filter'); render(root); return; }
      var g = t.closest('[data-type]');
      if (g) { state.type = g.getAttribute('data-type'); render(root); return; }
      if (t.closest('[data-soon]')) { state.soon = !state.soon; render(root); return; }
      if (t.closest('[data-add="project"]')) { addProject(); return; }
      var ed = t.closest('[data-edit]');
      if (ed) { editProject(ed.getAttribute('data-edit')); return; }
      var dl = t.closest('[data-del]');
      if (dl) { delProject(dl.getAttribute('data-del')); return; }
      var cp = t.closest('[data-copy]');
      if (cp) {
        var id = cp.getAttribute('data-copy');
        var item = null;
        for (var i = 0; i < PROMPTS.length; i++) if (PROMPTS[i].id === id) item = PROMPTS[i];
        if (item) {
          U.copy(item.text).then(function (ok) {
            U.toast(ok ? '프롬프트를 복사했습니다.' : '복사가 막혀 있습니다. 글자를 길게 눌러 선택해 복사해 주세요.');
          });
        }
      }
    });

    root.addEventListener('input', function (e) {
      var el = e.target;
      if (el && el.getAttribute && el.getAttribute('data-search') === '1') {
        state.q = el.value;
        var pos = el.selectionStart;
        render(root);
        var again = root.querySelector('[data-search="1"]');
        if (again) { again.focus(); try { again.setSelectionRange(pos, pos); } catch (err) {} }
        return;
      }
      if (state.tab === 'calc') readCalc(root);
    });

    root.addEventListener('change', function (e) {
      var el = e.target;
      if (!el || !el.getAttribute) return;
      if (state.tab === 'calc' && (el.id === 'calcRule' || el.id === 'calcBasis')) {
        readCalc(root);
        return;
      }
      var key = el.getAttribute('data-chk');
      if (key) {
        var parts = key.split(':');
        chkSet(parts[0], parts[1], el.checked);
        var total = 0, done = 0;
        for (var i = 0; i < STAGES.length; i++) {
          for (var j = 0; j < STAGES[i].items.length; j++) {
            total++;
            if (chkGet(STAGES[i].id, j)) done++;
          }
        }
        var bar = root.querySelector('#chkBar'), cnt = root.querySelector('#chkCount');
        if (bar) bar.style.width = (total ? Math.round(done / total * 100) : 0) + '%';
        if (cnt) cnt.textContent = done + ' / ' + total;
        var lab = el.closest('.checkItem');
        if (lab) lab.classList.toggle('on', el.checked);
      }
    });
  }

  return { render: render, bind: bind };
})();
