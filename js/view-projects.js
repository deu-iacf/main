/* =========================================================
   연구과제 도우미 — 공모 목록 · 집행·정산 기준 · 협약·변경·정산 · 간이 계산기 · 자주 묻는 질문
   ---------------------------------------------------------
   · 공모 목록 : config.js SEED.projects (아침 스캔에서 확인된 실제 공고)
   · 간이 계산기 : 간접비(「연구비관리규정」 별표1) + 인건비 + 참여율·단가 기준표
   · 집행·정산 기준 : 「연구비관리세부지침」 별표1~5 + 「연구비관리규정」 비목별 기준
     (2026-12-27 사용자 요청으로 화면에서 숨김 — 아래 PROJECT_TABS 의 hidden: true)
   · 협약·변경·정산 : 규정 제7~26조 단계별 서류·결재선·기한
     (2026-12-27 사용자 요청으로 화면에서 숨김 — 아래 PROJECT_TABS 의 hidden: true)
   · 연구과제(사업) 수주 현황 : 실태조사 공시 수치(2025 결산·2026 본예산)와
     관리자가 등록한 실제 수주 과제(HubDocs 'awards' → 구글 시트 awards_data_v1)
   · 자주 묻는 질문 : 2026-12-12 공지·일정 화면에서 옮겨 온 FAQ (태그 필터 · 아코디언 · 관리자 등록/수정/삭제)
   ========================================================= */
window.HubViews = window.HubViews || {};

window.HubViews.projects = (function () {
  'use strict';

  var U = window.HubUI;
  var S = window.HubStore;

  /* 서브탭 정의 — 순서는 화면에 보이는 그대로입니다.
     2026-12-27 사용자 요청("이 두개 메뉴는 숨겨줘 당분간 별다른 얘기가 있을때 까지")으로
     '집행·정산 기준'(std) 과 '협약·변경·정산'(step) 은 화면에서만 숨깁니다(hidden: true).
     코드·데이터(BUDGET · STEPS · stdHtml · stepHtml)와 렌더 분기는 그대로 남겨 두었으니
     다시 켜려면 아래 두 줄의 hidden: true 만 지우면 됩니다. */
  var PROJECT_TABS = [
    { key: 'list', label: '공모 목록' },
    { key: 'std', label: '집행·정산 기준', hidden: true },
    { key: 'step', label: '협약·변경·정산', hidden: true },
    { key: 'awards', label: '연구과제(사업) 수주 현황' },
    { key: 'calc', label: '간이 계산기' },
    { key: 'faq', label: '자주 묻는 질문' }
  ];
  function tabHidden(key) {
    for (var ti = 0; ti < PROJECT_TABS.length; ti++) {
      if (PROJECT_TABS[ti].key === key) return !!PROJECT_TABS[ti].hidden;
    }
    return true;
  }
  function visibleTabs() {
    return PROJECT_TABS.filter(function (t) { return !t.hidden; });
  }

  var state = {
    tab: 'list',
    view: 'card',            /* card = 카드 보기 · table = 📋 전체 목록보기 */
    cat: 'all', type: 'all', soon: false, nrf: false, moe: false, q: '',
    stdCat: 'all', stdQ: '', stdDeny: false,
    faqTag: 'all', faqQ: '',
    awYear: 'all', awKind: 'all', awQ: ''   /* 수주 현황 필터 */
  };

  var CATS = ['과제', '사업', '채용', '입찰'];          /* 무엇을 뽑는 공고인가 */
  var TYPES = ['정부', '지자체', '교내', '민간'];       /* 누가 내는 공고인가 */

  /* 안내 버튼·팝업이 함께 쓰는 아이콘 — 펼친 책(공모 목록 안내) */
  var GUIDE_ICON =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
    '<path d="M12 7v14"/>' +
    '<path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>' +
    '</svg>';
  var GUIDE_CHEVRON =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
    '<path d="M9 6l6 6-6 6"/></svg>';

  function info() { return (window.WEB_HUB_CONFIG || {}).PROJECT_INFO || {}; }

  /* 검색어·검색 대상 정규화 — macOS·일부 모바일에서 들어오는 NFD(자모 분리) 한글도
     NFC로 맞춘 뒤 대소문자를 무시하고 비교한다. */
  function normText(v) {
    var s = String(v == null ? '' : v);
    try { if (s.normalize) s = s.normalize('NFC'); } catch (e) {}
    return s.toLowerCase();
  }
  function normQuery(v) { return normText(v).replace(/^\s+|\s+$/g, ''); }

  /* 갱신일시 — PROJECT_INFO.updated(날짜+시간)를 그대로 쓴다.
     updated 가 비어 있으면 label 에서 날짜만 뽑아 쓴다(하드코딩하지 않음). */
  function updatedText() {
    var i = info();
    var u = String(i.updated || '').trim();
    if (u) return u;
    var m = String(i.label || '').match(/\d{4}[-./]\d{1,2}[-./]\d{1,2}/);
    if (m) return m[0];
    return String(i.label || '').trim();
  }

  /* 부제 — 제목의 갱신일시와 날짜·시간이 겹치지 않게 수집 출처만 보여 준다.
     출처 나열에 영문 약자 NRF 만 적힌 곳은 한국연구재단(NRF) 으로 펼쳐 보여 준다
     (이미 '한국연구재단(NRF)' 로 적힌 곳은 그대로 둔다). */
  function updatedSubText() {
    var s = String(info().source || '').trim();
    return s.replace(/(^|[·,\s])NRF(?=$|[·,\s])/g, '$1한국연구재단(NRF)');
  }

  /* 한국연구재단(NRF) 공고 판정 — 소관기관에 한국연구재단 또는 NRF(대소문자 무관)가
     있거나 원문 링크가 nrf.re.kr 인 경우. */
  function isNrf(p) {
    if (!p) return false;
    var a = normText(p.agency);
    var l = normText(p.link);
    return a.indexOf('한국연구재단') >= 0 || a.indexOf('nrf') >= 0 || l.indexOf('nrf.re.kr') >= 0;
  }

  /* 교육부 공고 판정 — 소관기관(agency)·제목·메모에 '교육부'가 들어 있는 공고.
     교육부·한국연구재단(NRF) 공동 공고와 교육부·한국산업기술진흥원(KIAT) 공동 공고도
     함께 잡히며, 🏛️ 한국연구재단(NRF) 필터와 같이 켜면 둘 다 해당하는 공고(교집합)만 남는다. */
  function isMoe(p) {
    if (!p) return false;
    var hay = normText([p.agency, p.title, p.note].join(' '));
    return hay.indexOf('교육부') >= 0;
  }

  /* =========================================================
     1) 공모 목록
     ========================================================= */
  function filtered() {
    var q = normQuery(state.q);
    return S.list('projects').filter(function (p) {
      if (state.cat !== 'all' && p.cat !== state.cat) return false;
      if (state.type !== 'all' && p.type !== state.type) return false;
      if (state.nrf && !isNrf(p)) return false;
      if (state.moe && !isMoe(p)) return false;
      if (state.soon) {
        var n = S.dday(p.deadline);
        if (!(n != null && n >= 0 && n <= 14)) return false;
      }
      if (q) {
        var hay = normText([p.title, p.agency, p.cat, p.type, p.note, p.amount].join(' '));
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

  /* 유형·기관 드롭다운 옵션 (건수를 함께 보여 준다) */
  function selectOpts(opts, active) {
    return opts.map(function (o) {
      return '<option value="' + U.esc(o.k) + '"' + (o.k === active ? ' selected' : '') + '>' +
        U.esc(o.label) + ' (' + o.n + ')</option>';
    }).join('');
  }

  function chipsHtml(items, active, attr) {
    return items.map(function (c) {
      return '<button type="button" class="fChip mini' + (c.key === active ? ' on' : '') + '" data-' +
        attr + '="' + U.esc(c.key) + '">' + U.esc(c.label) +
        (c.count != null ? '<i>' + c.count + '</i>' : '') + '</button>';
    }).join('');
  }

  function projectBar(all) {
    var i = info();
    var urgent = all.filter(function (p) {
      var n = S.dday(p.deadline);
      return n != null && n >= 0 && n <= 1;
    }).length;
    var week = all.filter(function (p) {
      var n = S.dday(p.deadline);
      return n != null && n >= 0 && n <= 7;
    }).length;
    var open = all.filter(function (p) {
      var n = S.dday(p.deadline);
      return n == null || n >= 0;
    }).length;
    var upd = updatedText();
    var sub = updatedSubText();
    return '<section class="projBar">' +
      '<div class="projBarTop">' +
      '<div class="projBarHead">' +
      '<div class="projBarTitleRow">' +
      '<span class="projBarIcon" aria-hidden="true">📡</span>' +
      '<b class="projBarTitle">갱신일시 ' + U.esc(upd || '—') + '</b>' +
      '</div>' +
      (sub ? '<i class="projBarSub">' + U.esc(sub) + '</i>' : '') +
      '</div>' +
      '<button class="guideBtn" type="button" data-guide="1" aria-haspopup="dialog" ' +
      'title="연구과제 공고를 어떻게 모으고 어디에 저장하며, 직접 등록은 어떻게 하는지">' +
      '<span class="guideBtnIco" aria-hidden="true">' + GUIDE_ICON + '</span>' +
      '<span class="guideBtnTx">연구과제 수집·저장·등록 안내</span>' +
      '<span class="guideBtnGo" aria-hidden="true">' + GUIDE_CHEVRON + '</span>' +
      '</button>' +
      '</div>' +
      '<div class="projStats">' +
      '<span><b>' + all.length + '</b>건 전체</span>' +
      '<span class="hot"><b>' + urgent + '</b>건 D-0~D-1</span>' +
      '<span class="soon"><b>' + week + '</b>건 7일 내</span>' +
      '<span><b>' + open + '</b>건 접수 중</span>' +
      '</div>' +
      (i.note ? '<p class="projBarNote">' + U.esc(i.note) + ' D-day는 오늘 날짜로 자동 계산됩니다.</p>' : '') +
      '</section>';
  }

  function listHtml(admin) {
    var list = filtered();
    var all = S.list('projects');
    var filterOn = hasFilter();

    var catOpts = [{ k: 'all', label: '유형 전체', n: all.length }];
    CATS.forEach(function (cat) {
      var n = all.filter(function (p) { return p.cat === cat; }).length;
      if (n || state.cat === cat) catOpts.push({ k: cat, label: cat, n: n });
    });
    var typeOpts = [{ k: 'all', label: '기관 전체', n: all.length }];
    TYPES.forEach(function (type) {
      var n = all.filter(function (p) { return p.type === type; }).length;
      if (n || state.type === type) typeOpts.push({ k: type, label: type, n: n });
    });

    var body = listResultsHtml(list, admin);

    var toolbar =
      '<div class="projToolbar">' +
      '<div class="ptRow ptTop">' +
      '<label class="searchBox ptSearch"><span aria-hidden="true">🔎</span>' +
      '<input type="search" data-search="1" value="' + U.esc(state.q) + '" placeholder="공고명·기관·규모 검색" aria-label="공고 검색"></label>' +
      '<label class="ptSel"><span class="ptSelTag">유형</span>' +
      '<select data-pcat="1" aria-label="유형 선택">' + selectOpts(catOpts, state.cat) + '</select></label>' +
      '<label class="ptSel"><span class="ptSelTag">기관</span>' +
      '<select data-ptype="1" aria-label="기관 선택">' + selectOpts(typeOpts, state.type) + '</select></label>' +
      '<button type="button" class="fChip mini ptToggle' + (state.soon ? ' on' : '') + '" data-soon="1" aria-pressed="' + (state.soon ? 'true' : 'false') + '">⏰ 마감 14일 이내</button>' +
      '<button type="button" class="fChip mini ptToggle' + (state.nrf ? ' on' : '') + '" data-nrf="1" aria-pressed="' + (state.nrf ? 'true' : 'false') + '">🏛️ 한국연구재단(NRF) (' + all.filter(isNrf).length + ')</button>' +
      '<button type="button" class="fChip mini ptToggle' + (state.moe ? ' on' : '') + '" data-moe="1" aria-pressed="' + (state.moe ? 'true' : 'false') + '">🎓 교육부 (' + all.filter(isMoe).length + ')</button>' +
      (filterOn ? '<button type="button" class="fChip mini reset" data-preset="1">🔄 전체 보기</button>' : '') +
      '</div>' +
      '<div class="ptRow ptBottom">' +
      '<span class="ptCount"><b>' + list.length + '</b>건 표시<i>전체 ' + all.length + '건</i></span>' +
      '<span class="spacer"></span>' +
      '<span class="viewToggle" role="group" aria-label="보기 방식">' +
      '<button type="button" class="fChip mini' + (state.view === 'card' ? ' on' : '') + '" data-pview="card" aria-pressed="' + (state.view === 'card') + '">🗂 카드 보기</button>' +
      '<button type="button" class="fChip mini' + (state.view === 'table' ? ' on' : '') + '" data-pview="table" aria-pressed="' + (state.view === 'table') + '">📋 전체 목록보기</button>' +
      '</span>' +
      (admin ? '<button class="btn sm primary ptAdd" type="button" data-add="project">+ 공고 등록</button>' : '') +
      '</div>' +
      '</div>';

    return projectBar(all) + toolbar + '<div class="projResults" data-presults="1">' + body + '</div>';
  }

  /* 결과 영역(카드 목록 또는 표) HTML */
  function listResultsHtml(list, admin) {
    return state.view === 'table' ? tableHtml(list, admin) : cardHtml(list, admin);
  }

  /* 조건부 버튼(🔄 전체 보기 등)을 검색창을 건드리지 않고 넣고 뺀다 */
  function syncResetBtn(row, selector, on, html) {
    if (!row) return;
    var btn = row.querySelector(selector);
    if (on && !btn) row.insertAdjacentHTML('beforeend', html);
    else if (!on && btn && btn.parentNode) btn.parentNode.removeChild(btn);
  }

  /* 공모 목록 검색 중 부분 갱신 — 검색창 <input>·툴바·상단 바는 그대로 두고
     표시 건수(.ptCount), 🔄 전체 보기 버튼 유무, 결과 목록만 갈아 끼운다.
     render()로 root.innerHTML를 통째로 바꾸면 <input> 노드가 매 글자마다 파괴되어
     한글 IME 조합(composition)이 끊기고 글자가 씹힌다. */
  function updateProjectResults(root) {
    var admin = window.HubAuth.can('projects');
    var list = filtered();
    var all = S.list('projects');
    var count = root.querySelector('.projToolbar .ptCount');
    if (count) count.innerHTML = '<b>' + list.length + '</b>건 표시<i>전체 ' + all.length + '건</i>';
    syncResetBtn(root.querySelector('.projToolbar .ptTop'), '[data-preset="1"]', hasFilter(),
      '<button type="button" class="fChip mini reset" data-preset="1">🔄 전체 보기</button>');
    var box = root.querySelector('[data-presults="1"]');
    if (box) box.innerHTML = listResultsHtml(list, admin);
  }

  /* =========================================================
     연구과제 수집·저장·등록 안내 팝업
     ---------------------------------------------------------
     · ① 아침 스캔 자동 수집 기준 ② 저장 위치(GitHub / 구글 시트)
     · ③ 화면에서 직접 등록·수정하는 절차
     ========================================================= */
  var GUIDE_SOURCES = [
    '교육부', '과학기술정보통신부', '한국연구재단(NRF)', 'IRIS', '기업마당',
    '고용노동부', 'KOTRA', '부산테크노파크(부산TP)', '부산시', '대학·산단 공고'
  ];

  /* ---------- 수집·갱신 기준 프롬프트 (팝업 하단) ----------
     다른 AI에게 그대로 붙여넣어 공모 목록을 수집·갱신할 수 있도록,
     실제 수집 기준을 공개·실무 내용만으로 풀어 쓴다.
     · 대상 기관은 PROJECT_INFO.source 에 적힌 실제 출처 목록을 그대로 뽑아 쓴다(하드코딩 금지).
     · 내부 작업 경로·시스템 이름은 넣지 않는다. */
  function promptOrgs() {
    var s = String(info().source || '');
    var k = s.indexOf('—');
    if (k >= 0) s = s.slice(k + 1);
    s = s.replace(/^\s+|\s+$/g, '').replace(/\s*공고\s*$/, '');
    return s;
  }

  function guidePromptText() {
    var orgs = promptOrgs() || '각 중앙부처·공공기관과 부산광역시·부산TP의 공식 공고 페이지';
    return [
      '당신은 동의대학교 산학협력단의 연구과제·지원사업 공고를 수집하는 담당자입니다.',
      '아래 기준으로 오늘 날짜 기준 신규 공고를 조사해 정리해 주세요.',
      '',
      '[1] 조사 대상 기관',
      orgs,
      '각 기관의 공식 공고 페이지에서 원문을 직접 확인합니다.',
      '',
      '[2] 포함 기준',
      '- 동의대학교(부산) 산학협력단이 신청·참여할 수 있는 연구과제·지원사업·입찰 공고만 포함합니다.',
      '- 접수 중이거나 새로 올라온 공고를 대상으로 합니다.',
      '- 유형은 과제 / 사업 / 입찰 중 하나로 분류합니다(채용 공고 제외).',
      '- 기관 구분은 정부 / 지자체 / 교내 / 민간 중 하나로 적습니다.',
      '- 사전규격·RFP 의견수렴·수요조사는 실제 과제 신청 공고와 구분해 제목에 표시합니다.',
      '',
      '[3] 제외 기준',
      '- 부산 소재 대학이 신청·참여할 수 없는 타 지역 전용 공고는 제외합니다.',
      '- 신청 주체가 맞지 않는 공고(지자체·특정 협회·기업 전용 등)는 제외합니다.',
      '- 기존 목록과 제목·기관·원문 URL을 대조해 중복 공고는 제외합니다(기존 목록은 이 프롬프트 아래에 붙여넣어 주세요).',
      '  같은 공고가 다시 게시된 경우에는 새 항목으로 추가하지 말고 기존 항목의 메모만 보강합니다.',
      '- 마감일이 지난 공고는 목록에서 정리합니다.',
      '',
      '[4] 실데이터 원칙',
      '- 모든 항목에 원문 URL을 반드시 붙입니다.',
      '- 원문에서 확인된 내용만 적습니다. 신청기간·지원규모가 확인되지 않으면 추정하지 말고 “확인 필요”로 표기합니다.',
      '- 가짜·임시 예시나 출처 없는 내용은 추가하지 않습니다.',
      '',
      '[5] 출력 형식',
      '공고 1건마다 아래 항목을 이 순서대로 적습니다.',
      '유형(과제/사업/입찰) · 기관구분(정부/지자체/교내/민간) · 부처/기관명 · 공고명 · 신청기간 · 마감일 · 지원규모 · 핵심 요약(1~2줄) · 원문 URL',
      '',
      '마지막에 신규 N건 · 마감 정리 N건을 요약해 주세요.'
    ].join('\n');
  }

  function guideHtml() {
    var chips = GUIDE_SOURCES.map(function (s) {
      return '<span>' + U.esc(s) + '</span>';
    }).join('');

    return '<button class="xBtn" type="button" data-guide-close aria-label="닫기">✕</button>' +
      '<div class="gHead">' +
      '<span class="gIcon solid" aria-hidden="true">' + GUIDE_ICON + '</span>' +
      '<div class="gHeadTxt">' +
      '<h2 id="projGuideTitle">연구과제 수집 · 저장 · 등록 안내</h2>' +
      '<p>이 목록이 어떻게 채워지고, 어디에 저장되고, 직접 등록은 어떻게 하는지 한 번에 봅니다.</p>' +
      '</div></div>' +

      '<div class="gBody">' +

      /* ① 자동 수집 */
      '<section class="gSec">' +
      '<div class="gSecHead"><span class="gNo" aria-hidden="true">1</span><div>' +
      '<h3>연구과제 목록을 가져오는 방법 — 자동 수집 기준</h3>' +
      '<p>매일 오전 <b>06:50</b> 정기 스캔에서 아래 기관의 접수 중·신규 공고를 모읍니다.</p>' +
      '</div></div>' +
      '<div class="gChips">' + chips + '</div>' +
      '<ul class="gRules">' +
      '<li><b>마감 정리</b><span>마감일이 지난 공고는 다음 스캔에서 자동으로 목록에서 빠집니다.</span></li>' +
      '<li><b>중복 제외</b><span>기존 목록과 제목·원문 주소가 겹치는 공고는 빼고, 신규 R&amp;D·지원사업만 반영합니다.</span></li>' +
      '<li><b>D-day 자동 계산</b><span>D-day는 접속한 당일 날짜로 계산합니다. 원문에서 확인되지 않은 신청기간·지원규모는 임의로 추정하지 않고 <em>확인 필요</em>로 표시합니다.</span></li>' +
      '</ul></section>' +

      /* ② 저장 구조 */
      '<section class="gSec">' +
      '<div class="gSecHead"><span class="gNo" aria-hidden="true">2</span><div>' +
      '<h3>공모 리스트가 저장되는 곳</h3>' +
      '<p>누가 등록했느냐에 따라 저장 위치가 나뉩니다.</p>' +
      '</div></div>' +
      '<div class="gStore">' +
      '<article class="gStoreCard">' +
      '<span class="gBadge">자동 수집 기본 목록</span>' +
      '<span class="gStoreWhere">GitHub · <code>js/config.js</code></span>' +
      '<h4>deu-iacf/main 저장소</h4>' +
      '<p>아침 스캔에서 확인한 공고가 <code>SEED.projects</code>에 담겨 배포됩니다. <b>별도 로그인 없이도</b> 모든 접속자가 화면을 열면 바로 최신 목록을 봅니다.</p>' +
      '<p class="gStoreFoot">갱신: 06:50 스캔 → GitHub 푸시 → 캐시 버전 갱신 → 화면 반영</p>' +
      '</article>' +
      '<article class="gStoreCard">' +
      '<span class="gBadge alt">화면에서 등록·수정한 공고</span>' +
      '<span class="gStoreWhere">Google Sheets · <code>동의산단 AI 워크스페이스 DB</code></span>' +
      '<h4>학교 계정의 구글 스프레드시트</h4>' +
      '<p>관리자(<b>jhwon@g.deu.ac.kr</b>)가 로그인 후 화면에서 등록·수정·삭제한 공고는 시트에 <b>실시간 저장</b>되어 여러 사용자가 함께 봅니다.</p>' +
      '<p class="gStoreFoot">등록·수정·삭제는 관리자만 할 수 있습니다.</p>' +
      '</article>' +
      '</div>' +
      '<p class="gNote"><b>참고</b> — 드라이브(구글 시트) 연결이 없거나 <b>체험 모드</b>로 볼 때는 지금 쓰는 브라우저의 <code>localStorage</code>에 임시로 저장됩니다. 그 브라우저 밖에서는 보이지 않고, 직접 등록한 공고는 이후 자동 갱신에서도 지워지지 않습니다.</p>' +
      '</section>' +

      /* ③ 직접 등록 */
      '<section class="gSec">' +
      '<div class="gSecHead"><span class="gNo" aria-hidden="true">3</span><div>' +
      '<h3>공고를 직접 등록·수정하는 방법</h3>' +
      '<p>관리자 계정으로 로그인하면 등록·수정 버튼이 나타납니다.</p>' +
      '</div></div>' +
      '<ol class="gSteps">' +
      '<li><span class="gStepNo" aria-hidden="true">1</span><div>' +
      '<b>로그인</b>' +
      '<p>오른쪽 위 <span class="gKey">로그인</span>에서 학교 계정(<b>@g.deu.ac.kr</b> 관리자 계정)으로 들어갑니다. 시연할 때는 로그인 창의 <b>체험용 전환 → 👑 관리자</b>를 쓰면 됩니다.</p>' +
      '</div></li>' +
      '<li><span class="gStepNo" aria-hidden="true">2</span><div>' +
      '<b>공고 등록</b>' +
      '<p>목록 필터 줄 오른쪽 <span class="gKey">+ 공고 등록</span>을 눌러 <b>공고명 · 구분(과제·사업·채용·입찰) · 기관 유형(정부·지자체·교내·민간) · 소관기관 · 마감일 · 지원규모 · 원문 링크 · 메모</b>를 입력해 저장합니다.</p>' +
      '</div></li>' +
      '<li><span class="gStepNo" aria-hidden="true">3</span><div>' +
      '<b>수정 · 삭제</b>' +
      '<p>내용을 고치거나 공고를 내릴 때는 각 항목의 <span class="gKey">수정</span> · <span class="gKey danger">삭제</span> 버튼을 씁니다. 카드 보기와 전체 목록보기 어디서든 같은 버튼이 있습니다.</p>' +
      '</div></li>' +
      '</ol></section>' +

      /* ④ 수집·갱신 기준 프롬프트 */
      '<section class="gSec gPromptSec">' +
      '<div class="gSecHead"><span class="gNo" aria-hidden="true">4</span><div>' +
      '<h3>수집·갱신 기준 프롬프트 (복사해서 사용)</h3>' +
      '<p>다른 AI로 공고를 수집·갱신할 때 아래 프롬프트를 그대로 복사해 붙여넣으면, 위 기준과 같은 내용으로 공고를 모읍니다.</p>' +
      '</div></div>' +
      '<div class="gPromptBox">' +
      '<div class="gPromptBar">' +
      '<span class="gPromptBarTx">공모 목록 수집·갱신 기준</span>' +
      '<button class="btn sm primary gPromptCopy" type="button" data-guide-copy="1">' +
      '<span class="gPromptCopyTx">프롬프트 복사</span></button>' +
      '</div>' +
      '<pre class="gPromptPre" id="projPromptText" tabindex="0" aria-label="수집·갱신 기준 프롬프트">' + U.esc(guidePromptText()) + '</pre>' +
      '</div>' +
      '</section>' +

      '</div>' +
      '<div class="gFoot"><span>문의 · 산학협력단 산학기획팀 051-890-2401</span>' +
      '<button class="btn sm primary" type="button" data-guide-close>확인</button></div>';
  }

  var guideCopyTimer = null;

  function copyGuidePrompt(btn) {
    var text = guidePromptText();
    var tx = btn.querySelector('.gPromptCopyTx');
    U.copy(text).then(function (ok) {
      if (ok) {
        U.toast('복사되었습니다.');
        btn.classList.add('done');
        if (tx) tx.textContent = '복사되었습니다.';
        clearTimeout(guideCopyTimer);
        guideCopyTimer = setTimeout(function () {
          btn.classList.remove('done');
          if (tx) tx.textContent = '프롬프트 복사';
        }, 1800);
      } else {
        /* 클립보드 API가 막힌 환경 — 내용을 선택해 수동 복사(길게 눌러 복사)로 안내 */
        var pre = document.getElementById('projPromptText');
        if (pre && window.getSelection && document.createRange) {
          var r = document.createRange();
          r.selectNodeContents(pre);
          var sel = window.getSelection();
          sel.removeAllRanges();
          sel.addRange(r);
        }
        U.toast('클립보드 복사가 막혀 내용을 선택했습니다. 길게 눌러 복사해 주세요.');
      }
    });
  }

  function closeGuide() {
    var m = document.getElementById('projGuide');
    if (!m) return;
    m.classList.remove('on');
    m.setAttribute('aria-hidden', 'true');
  }

  function openGuide() {
    var m = document.getElementById('projGuide');
    if (!m) {
      m = document.createElement('div');
      m.className = 'modal gmodal';
      m.id = 'projGuide';
      m.setAttribute('role', 'dialog');
      m.setAttribute('aria-modal', 'true');
      m.setAttribute('aria-labelledby', 'projGuideTitle');
      m.setAttribute('aria-hidden', 'true');
      m.innerHTML = '<div class="sheet gsheet">' + guideHtml() + '</div>';
      document.body.appendChild(m);
      m.addEventListener('click', function (e) {
        var tg = e.target;
        if (tg === m || (tg.closest && tg.closest('[data-guide-close]'))) { closeGuide(); return; }
        var cp = tg.closest && tg.closest('[data-guide-copy]');
        if (cp) copyGuidePrompt(cp);
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && m.classList.contains('on')) closeGuide();
      });
    }
    m.classList.add('on');
    m.setAttribute('aria-hidden', 'false');
    var x = m.querySelector('.xBtn');
    if (x) x.focus();
  }

  /* 필터·검색어가 하나라도 걸려 있는지 */
  function hasFilter() {
    return state.cat !== 'all' || state.type !== 'all' || state.soon || state.nrf || state.moe || !!(state.q && state.q.trim());
  }

  /* 카드 보기 */
  function cardHtml(list, admin) {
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
        (p.deadline ? U.ddayChip(p.deadline) : (p.always ? '<span class="dday far">상시</span>' : '<span class="dday soon">마감 미확인</span>')) +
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
    if (!rows.length) rows.push(U.empty('🔎', '조건에 맞는 공고가 없습니다', '유형·기관 필터나 한국연구재단 토글을 풀거나 검색어를 줄여 보세요.'));
    return '<div class="projList">' + rows.join('') + '</div>';
  }

  /* 전체 목록보기 — 표 한 장으로 전체를 훑어보는 화면 */
  function tableHtml(list, admin) {
    if (!list.length) {
      return U.empty('🔎', '조건에 맞는 공고가 없습니다', '상단의 [🔄 전체 보기]를 눌러 필터를 풀어 보세요.');
    }
    var head = '<tr>' +
      '<th scope="col" class="tno">번호</th>' +
      '<th scope="col">구분</th>' +
      '<th scope="col">D-day</th>' +
      '<th scope="col" class="ttl">사업 · 공고명</th>' +
      '<th scope="col">소관기관</th>' +
      '<th scope="col">마감일</th>' +
      '<th scope="col">지원규모</th>' +
      '<th scope="col">원문</th>' +
      '</tr>';

    var body = list.map(function (p, i) {
      var d = S.dday(p.deadline);
      var closed = d != null && d < 0;
      var ddayCell = p.deadline
        ? U.ddayChip(p.deadline)
        : (p.always ? '<span class="dday far">상시</span>' : '<span class="dday soon">미확인</span>');
      var amountCell = p.amount ? U.esc(p.amount) : (p.always ? '—' : '확인 필요');
      return '<tr' + (closed ? ' class="closed"' : '') + '>' +
        '<td class="tno">' + (i + 1) + '</td>' +
        '<td class="tkind">' +
        (p.cat ? '<span class="tag t-cat c-' + U.esc(p.cat) + '">' + U.esc(p.cat) + '</span>' : '') +
        (p.type ? '<span class="tag t-' + U.esc(p.type) + '">' + U.esc(p.type) + '</span>' : '<span class="tag">기관 미지정</span>') +
        '</td>' +
        '<td class="tdday">' + ddayCell + '</td>' +
        '<td class="ttl">' + U.esc(p.title) +
        (p.note ? '<small>' + U.esc(p.note) + '</small>' : '') + '</td>' +
        '<td class="tagency">' + U.esc(p.agency || '—') + '</td>' +
        '<td class="tdate">' + (p.deadline ? U.esc(S.dateLabel(p.deadline)) : (p.always ? '상시' : '공고 확인')) + '</td>' +
        '<td class="tamount">' + amountCell + '</td>' +
        '<td class="tlink">' +
        (p.link ? '<a class="btn sm primary" href="' + U.esc(p.link) + '" target="_blank" rel="noopener">원문 ↗</a>' : '<span class="tnone">링크 없음</span>') +
        (admin ? '<div class="rowBtns"><button class="miniBtn" type="button" data-edit="' + U.esc(p.id) + '">수정</button>' +
          '<button class="miniBtn danger" type="button" data-del="' + U.esc(p.id) + '">삭제</button></div>' : '') +
        '</td>' +
        '</tr>';
    }).join('');

    return '<div class="tableWrap projTableWrap"><table class="projTable">' +
      '<caption class="projTableCap">공모 전체 목록 · 표시 ' + list.length + '건</caption>' +
      '<thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>' +
      '<p class="tableNote">좁은 화면에서는 표를 좌우로 넘겨 볼 수 있습니다. 공고명 아래 작은 글씨는 아침 스캔에서 확인한 메모입니다.</p>';
  }

  /* =========================================================
     2) 간이 계산기 — 산학ERP 형식 (간접비계산기 · 인건비계산기)
     ---------------------------------------------------------
     · 화면 구성·계산식은 동의대 산학ERP 계산기(rcomm_0154_01 · rcomm_0224_01)를 따랐고,
       실제 계산·저장(초기값)은 js/view-calc.js(window.HubCalc)가 맡습니다.
     · 금액·비율 기본값은 0/빈칸이며, 입력값은 localStorage(hub:calc:indirect:v1 ·
       hub:calc:labor:v1)에 저장해 다시 열어도 저장한 값 그대로 불러옵니다.
     ========================================================= */
  function calcHtml() {
    return (window.HubCalc ? window.HubCalc.html() : '') +
      rateHtml() +
      U.banner('warn', '이 계산기는 <b>동의대 산학ERP 계산기 형식을 옮긴 간이 계산기</b>입니다. 실제 예산 편성·인건비 계상은 공고문과 「연구비관리규정」 [별표 1]·「연구비관리세부지침」에 따르므로, 접수 전 산학기획팀 사전검토를 받으세요.');
  }

  /* ---------- 참여율·단가 기준표 (「연구비관리세부지침」 별표 1~3) ---------- */
  function rateTable(head, rows, note) {
    var th = head.map(function (h) { return '<th>' + U.esc(h) + '</th>'; }).join('');
    var tr = rows.map(function (r) {
      return '<tr>' + r.map(function (c, i) {
        return (i === 0 ? '<th scope="row">' : '<td>') + c + (i === 0 ? '</th>' : '</td>');
      }).join('') + '</tr>';
    }).join('');
    return '<table class="rateTable"><thead><tr>' + th + '</tr></thead><tbody>' + tr + '</tbody></table>' +
      (note ? '<p class="rateNote">' + note + '</p>' : '');
  }

  function rateCard(title, src, body) {
    return '<article class="card rateCard">' +
      '<div class="rateHead"><h4>' + U.esc(title) + '</h4><span class="srcChip">' + U.esc(src) + '</span></div>' +
      body + '</article>';
  }

  function rateHtml() {
    var student = rateTable(['구분', '월 단가'], [
      ['대학원 박사과정', '<b>월 300만원</b>'],
      ['대학원 석사과정', '<b>월 220만원</b>'],
      ['학부생', '<b>월 130만원</b>']
    ], '학생인건비 현금 = 월 단가 × 참여개월수 × 인건비계상률. 정규 수업에 지장을 주지 않는 범위에서 계상합니다.');

    var labor = rateTable(['항목', '기준'], [
      ['인건비계상률 상한', '<b>월 단위 100% 이하</b> (4대보험 기관부담금·퇴직급여충당금은 제외)'],
      ['내부인건비', '전년도 연말정산 급여총액 ÷ 12 × 참여기간 × 참여율'],
      ['외부인건비', '원 소속기관장 확인서 제출 시 인정 · 소속기관 급여기준 산정 · <b>중복 지급 불가</b>'],
      ['총 인건비 구성', '급여액 + 4대보험 기관부담금 + 퇴직급여충당금'],
      ['학술연구용역 단가', '매년 중앙부처 고시 학술연구용역 인건비 지급단가']
    ], '인건비계상률 = 해당월 연구과제 인건비 ÷ 해당 인력 월급여.');

    var caps = rateTable(['항목', '한도'], [
      ['연구수당', '참여연구자 2명 이상이면 <b>1인당 70% 초과 지급 불가</b> (연구책임자 1인만 참여 시 100%)'],
      ['연구수당 기여도', '참여연구원 기여도 합계 100 · 지급액 = 연구수당 총액 × 기여도'],
      ['위탁연구개발비', '직접비에서 위탁비를 뺀 금액의 <b>40% 초과 불가</b> (지원기관장 사전 승인 시 예외)'],
      ['회의비', '사전 내부(전자)결재 + 외부인 1인 이상 포함 + <b>1인 5만원 이내</b> · 소속만 참여하는 회의는 식대 불가'],
      ['초과근무 식대', '부득이한 사유 시 <b>1인 2만원 이내</b>'],
      ['회의수당', '기본 20만원/일 · 초과 5만원 (3시간 이상 시 1일 1회)']
    ], '지원기관 별도 규정이 있으면 그 규정이 우선합니다(인문사회연구소 지원사업은 외부인 없이 회의비 집행 가능).');

    var travel = rateTable(['구분', '기준'], [
      ['국내 출장여비', '우리 대학 출장여비 지급기준 · <b>학생연구원은 연구원 기준</b>'],
      ['관내 출장', '연구출장복명서 필요 (교통증빙 생략)'],
      ['관외 출장', '연구출장복명서 + 왕복 교통증빙 필요'],
      ['공통', '출장 종료 즉시 연구출장보고서·복명서 제출 (시내출장 포함)'],
      ['국외 출장', '심의신청서 + 부실학회 체크리스트(국가R&D) · 탑승권·왕복 운임 카드전표·숙박 인보이스']
    ], '세부 단가(km당·일당)는 지침에 없어 대학 출장여비 지급기준과 공고를 따릅니다 — <b>공고·지침 확인</b>.');

    var lecture = rateTable(['등급', '1시간 상한', '일 최대'], [
      ['1등급 (기관장·저명인사)', '50만원', '100만원'],
      ['2등급 (책임급)', '40만원', '80만원'],
      ['3등급 (선임급)', '30만원', '60만원'],
      ['4등급 (원급 이하·내부강사·기타)', '20만원', '40만원'],
      ['국외 1등급', '$1,000', '$2,000'],
      ['국외 2등급', '$700', '$1,400'],
      ['국외 3등급', '$500', '$1,000']
    ], '강의·자문·심사료 공통. 부정청탁금지법 적용 대상자는 1시간을 넘겨도 1시간 상한의 150%를 넘을 수 없습니다.');

    var writings = rateTable(['세목', '기준'], [
      ['원고료 (국문·외국어)', 'A4 1장 5만원 이하 (200자 원고지 4매)'],
      ['원고료 (PPT)', '1매 2만 5,000원 이하 (슬라이드 2장)'],
      ['번역료', '외국어→한국어 A4 1장 3만원 · 한국어→외국어 5만원 이하'],
      ['교정료', '한국어 A4 1장 3,000원 · 외국어 6,000원 이하'],
      ['통역료', '수행통역 1인 1일 1시간 10만원 (초과 시간당 10만원 가산) · 국제회의 통역 10만원'],
      ['속기료', '기본 시간당 30만원 · 녹음재생 35만원 · 전문분야·외국어 40만원']
    ], '표지·목차·참고문헌은 원고료 매수에서 제외합니다.');

    return '<section class="rateSection">' +
      '<div class="rateSectionHead"><h2>참여율 · 인건비 · 여비 단가 기준표</h2>' +
      '<p>「연구비관리세부지침」(2025.08.01 시행) 별표 1~3의 동의대학교 기준입니다. 지침에 없는 수치는 <b>공고·지침 확인</b>으로 표시했습니다.</p></div>' +
      '<div class="rateGrid">' +
      rateCard('학생인건비 월 단가', '별표 1', student) +
      rateCard('인건비 계상 기준', '별표 1', labor) +
      rateCard('수당 · 위탁 · 회의 한도', '별표 1', caps) +
      rateCard('국내외 여비', '별표 1 · 별표 5', travel) +
      rateCard('강의 · 자문 · 심사료 상한', '별표 2 · 별표 3', lecture) +
      rateCard('원고 · 번역 · 통역 · 속기 단가', '별표 3', writings) +
      '</div></section>';
  }

  function readCalc(root) {
    if (window.HubCalc) window.HubCalc.init(root);
  }

  /* =========================================================
     3) 집행·정산 기준 — 「연구비관리세부지침」 별표 1~5 + 「연구비관리규정」
     ---------------------------------------------------------
     · rules = 사용기준, docs = 지출요구서 증빙(별표 5),
       deny = 규정·지침에 명시된 제한·회수 사유에서 확인되는 불인정·주의 사례
     ========================================================= */
  var BUDGET = [
    {
      id: 'b-labor', grp: '인건비', title: '인건비 (내부·외부)',
      src: '지침 별표1 · 규정 제12조',
      purpose: '연구에 직접 참여하는 연구원에게 지급하는 인건비. 내부인건비(우리 대학 재직)와 외부인건비(타기관 재직)로 나눕니다.',
      rules: [
        '총 인건비 = 급여액 + 4대보험 기관부담금 + 퇴직급여충당금',
        '인건비계상률 = 해당월 연구과제 인건비 ÷ 해당 인력 월급여 · <b>월 단위 100% 이하</b> (4대보험·퇴직충당금 제외)',
        '우리 대학 재직자 = 전년도 연말정산 급여총액 ÷ 12 × 참여기간 × 참여율',
        '타기관 재직자 = 원 소속기관장 확인서를 제출한 경우만 인정, 소속기관 급여기준으로 산정(중복 지급 불가)',
        '학술연구용역 기준단가 적용 시 매년 중앙부처 고시 인건비 지급단가를 따름'
      ],
      docs: '지출요구서 · 인건비 계상서식(엑셀 출력물) · 인사발령공문(신규임용·면직) · 인건비 재원 관련 공문(해당 시)',
      deny: [
        '참여율을 월 100%를 넘겨 계상 (별표 1)',
        '타기관 연구원을 기관장 확인서·소속기관 급여기준 없이 계상하거나 중복 지급 (별표 1)',
        '인사발령공문 없이 신규·면직 인건비를 청구 (별표 5)',
        '허위·부당 청구는 지급 중지·회수 대상 (규정 제15조)'
      ]
    },
    {
      id: 'b-student', grp: '학생인건비', title: '학생인건비',
      src: '지침 별표1',
      purpose: '연구에 직접 참여하는 학생연구원(박사후연구원·리서치펠로우 포함)에게 지급하는 인건비.',
      rules: [
        '박사과정 <b>월 300만원</b> × 참여개월수 × 인건비계상률',
        '석사과정 <b>월 220만원</b> × 참여개월수 × 인건비계상률',
        '학부생 <b>월 130만원</b> × 참여개월수 × 인건비계상률',
        '정규 수업에 지장을 주지 않는 범위에서 계상',
        '박사 수료 후 연구등록제: 2023학년도까지 입학생은 등록 유효일로부터 2년, 2024학년도 이후 입학생은 등록 유효학기'
      ],
      docs: '지출요구서 · 내부 결재공문(해당 시) · 박사 수료 후 연구등록 신청서(해당 시)',
      deny: [
        '월 단가 상한(박사 300·석사 220·학부 130만원) 초과 청구',
        '수업 시간과 겹치는 참여율 계상',
        '박사 수료 후 연구등록 유효기간이 지난 학생 계상'
      ]
    },
    {
      id: 'b-facility', grp: '시설·장비', title: '연구시설·장비비',
      src: '지침 별표1 · 규정 제25조',
      purpose: '연구시설·장비 구입·설치·임차·운영유지비, 연구인프라 조성비.',
      rules: [
        '최종연도(단계협약은 단계 최종연도) 협약기간 <b>종료 2개월 전까지 납품·검수 완료</b>',
        '해당 연구과제에 <b>최소 1개월 이상 사용</b>할 수 있어야 함',
        '자산으로 등재되는 연구물품은 구입과 동시에 산학협력단 재산으로 귀속',
        '연구인프라 조성비는 부지·시설 매입·임차·조성, 설계·건축·감리, 종합사업관리비 포함'
      ],
      docs: '지출요구서 · 연구비카드 매출전표(세금계산서·계좌이체증명) · 연구물품 귀속신고서 · 거래명세서 · 검사·검수조서 · 사진 · 구매요구서 · 견적서(필수)/비교견적서·계약서(해당) · 사업자등록증·통장사본',
      deny: [
        '협약 종료 2개월 전까지 납품·검수를 마치지 못한 장비',
        '검수조서·사진·견적서 등 증빙 누락',
        '1개월도 사용하지 못하는 시점의 구입',
        '자산 등재 대상인데 귀속신고를 빠뜨린 물품 (규정 제25조)'
      ]
    },
    {
      id: 'b-meeting', grp: '연구활동비', title: '연구활동비 — 회의비',
      src: '지침 별표1 · 별표5',
      purpose: '회의식대·다과비와 회의·학회·세미나 개최비.',
      rules: [
        '모든 회의비는 <b>사전 내부(전자)결재</b> 후 집행',
        '<b>외부인 1인 이상 포함</b>, <b>1인 5만원 이내</b>',
        '해당 기관 소속만 참여하는 회의는 <b>회의비 중 식대 계상 불가</b> (지원기관 별도 규정·인문사회연구소 지원사업 예외)',
        '부득이한 초과근무 시 식대는 1인 2만원 이내',
        '개최비는 계획서·결과보고서·회의록·방명록·사진·장소임차계약서로 증빙'
      ],
      docs: '지출요구서 · 카드 매출전표 · 거래명세서·사진(다과) · 회의록 · 회의 참석자 서명날인부 · 회의사전신청서 또는 사전품의 공문 · (개최비) 계획서·결과보고서·견적서',
      deny: [
        '사전 결재 없이 집행한 회의비',
        '외부인 없이 내부 직원만 참여한 회의의 식대',
        '1인 5만원 초과 집행',
        '회의록·참석자 서명부가 없는 회의비'
      ]
    },
    {
      id: 'b-travel', grp: '연구활동비', title: '연구활동비 — 국내외 여비',
      src: '지침 별표1 · 별표5',
      purpose: '연구과제 수행을 위한 국내·국외 출장 여비.',
      rules: [
        '국내 여비는 <b>우리 대학 출장여비 지급기준</b>에 따라 계상, <b>학생연구원은 연구원 기준</b>',
        '관내 출장은 복명서(교통증빙 생략), 관외 출장은 복명서 + 왕복 교통증빙',
        '<b>시내출장도</b> 종료 즉시 연구출장보고서·복명서 제출',
        '국외 출장은 심의신청서 + 부실학회 체크리스트(국가R&D), 탑승권·왕복 운임 카드전표·숙박 인보이스',
        '세부 단가는 지침에 없어 대학 기준·공고를 따름 — 공고·지침 확인'
      ],
      docs: '국내 — 지출요구서 · 국내여비 산출내역서 · 연구출장신청서 · 연구출장보고서 · 연구출장복명서 / 국외 — 국외여비 산출내역서 · 국외연구출장신청서 · 국외출장 일정표(별지10) · 탑승권 · 왕복 운임 카드전표 · 숙박 인보이스·카드전표 · 심의신청서·부실학회 체크리스트 · 학회 증빙 · 국외연구출장보고서 · 복명서',
      deny: [
        '출장보고서·복명서를 내지 않은 출장',
        '관외 출장인데 왕복 교통증빙이 없는 경우',
        '심의·부실학회 체크리스트 없이 국외 학회 참가',
        '대학 출장여비 기준을 넘는 여비 계상'
      ]
    },
    {
      id: 'b-expert', grp: '연구활동비', title: '연구활동비 — 전문가활용비',
      src: '지침 별표1~3 · 별표5',
      purpose: '외부 전문기술 활용비, 강의료·자문료·심사료·원고료·번역·통역·속기료.',
      rules: [
        '강의·자문·심사료 상한: 1등급 50만원/시간(일 100만원) · 2등급 40만원(80만원) · 3등급 30만원(60만원) · 4등급 20만원(40만원)',
        '국외: 1등급 $1,000($2,000) · 2등급 $700($1,400) · 3등급 $500($1,000)',
        '부정청탁금지법 대상자는 1시간을 넘겨도 1시간 상한의 150% 초과 불가',
        '원고료 A4 1장 5만원(PPT 1매 2만 5,000원) · 번역 3만/5만원 · 교정 3,000/6,000원 · 속기 30~40만원/시간',
        '계상 대상은 참여연구자 신규신청서에 없는 자로서, 연구책임자·참여연구원과 <b>같은 학부 소속이 아닌</b> 전문가가 원칙'
      ],
      docs: '지출요구서 · 전문가 활용보고서 · 활용 근거 서류 · 이력서·재직(학)증명서 · 내부품의 결재문(해당) · 개인정보 수집·이용 동의서 · 통장사본 · 신분증사본 · (원고료) 원고료 상세내역서·페이지 표시 증빙·문서통계 캡처',
      deny: [
        '1시간·1일 상한을 넘는 강의·자문·심사료',
        '부정청탁금지법 150% 상한 초과',
        '활용보고서·이력서·동의서 등 증빙 누락',
        '같은 학부 소속이나 참여연구자로 등록된 사람을 전문가로 계상'
      ]
    },
    {
      id: 'b-paper', grp: '연구활동비', title: '연구활동비 — 논문게재료·문헌구입비',
      src: '지침 별표1 · 별표5',
      purpose: '논문 게재료, 도서 등 문헌 구입비, 인쇄·복사·인화·슬라이드 제작비 등 과제와 직접 관련된 비용.',
      rules: [
        '논문 사본에 <b>시작·끝 페이지와 사사·저자표기</b>가 보여야 함',
        '게재예정증명서(해당 시)와 영수증철 첨부',
        '국외 논문·국외 학술발표 실적 등록 시 <b>부실학술지 체크리스트</b> 필수',
        '도서는 표지·판권·ISBN 사본과 도서귀속신고서로 증빙'
      ],
      docs: '논문게재료 — 지출요구서 · 영수증철 · 카드 매출전표 · 게재예정증명서(해당) · 논문 사본(사사·저자표기) · 부실학술지 체크리스트 · 사업자등록증·통장사본 / 도서 — 지출요구서 · 카드전표 · 도서귀속신고서 · 거래명세서 · 검수조서 · 표지·판권·ISBN 사본 · 구매요구서',
      deny: [
        '부실학술지 체크리스트 없이 국제 논문 실적 등록',
        '게재 확정 전이거나 증빙 없는 게재료 청구',
        '도서 귀속신고 누락',
        '과제와 무관한 도서·구독료'
      ]
    },
    {
      id: 'b-hr', grp: '연구활동비', title: '연구활동비 — 연구인력지원비',
      src: '지침 별표1 · 별표5',
      purpose: '국내외 교육훈련비, 학회·세미나 참가비, 초과근무 식대.',
      rules: [
        '교육훈련비는 교육기관 발급 수료증·수납영수증과 교육 안내문으로 증빙',
        '학회·세미나 참가비는 등록비 영수증과 참가증 등으로 증빙',
        '초과근무 식대는 <b>1인 2만원 이내</b>, 초과근무일지(별지19)와 활용내역서 필요'
      ],
      docs: '교육 — 지출요구서 · 카드전표 · 수료증·교육비 수납영수증 · 교육 안내문 / 학회 — 등록비 영수증 · 학회 참가증 / 초과근무 — 카드전표 · 초과근무식대 활용내역서 · 연구 수행 초과근무일지(별지19)',
      deny: [
        '교육·학회 참가 증빙 없는 청구',
        '초과근무일지 없이 식대만 청구',
        '1인 2만원을 넘는 초과근무 식대'
      ]
    },
    {
      id: 'b-lab', grp: '연구활동비', title: '연구활동비 — 연구실운영비·SW',
      src: '지침 별표1 · 별표5',
      purpose: '사무용품비·연구환경유지비, 소프트웨어·클라우드컴퓨팅서비스 활용비.',
      rules: [
        '소모품과 번들SW는 거래명세서·검수조서·사진으로 증빙',
        '<b>비소모품·반영구 SW</b>는 연구물품 귀속신고서와 비교견적서까지 필요',
        '연구과제와 직접 관련 있는 것만 계상'
      ],
      docs: '소모품 — 지출요구서 · 카드전표 · 거래명세서 · 검수조서 · 사진 · 구매요구서 · 견적서 · 비교견적서(해당) / 비소모품 — 위 항목 + 연구물품 귀속신고서',
      deny: [
        '귀속신고 대상(비소모품) 미신고',
        '과제와 무관한 사무용품·구독료',
        '검수조서·사진 누락'
      ]
    },
    {
      id: 'b-material', grp: '연구재료비', title: '연구재료비',
      src: '지침 별표1 · 별표5',
      purpose: '시약·재료 구입비와 부대비용, 연구과제 관리시스템 운영비, 시험제품·시험설비 제작비(자체·외부).',
      rules: [
        '자산으로 등록하는 시험제품·설비는 세금·운송비 등 부대비용까지 포함해 계상',
        '연구재료비는 <b>연구과제 종료일까지 구매(검수) 완료</b>',
        '견적서는 필수, 계약 시 비교견적서·계약서 추가'
      ],
      docs: '지출요구서 · 카드전표 · 연구물품 귀속신고서(해당) · 거래명세서 · 검사·검수조서 · 사진 · 구매요구서(해당) · 견적서(필수)/비교견적서·계약서 · 사업자등록증·통장사본',
      deny: [
        '과제 종료 후에 구매·검수한 재료',
        '검수조서·사진이 없는 재료비',
        '자산 등록 대상 미신고',
        '견적서 없는 구매'
      ]
    },
    {
      id: 'b-incentive', grp: '연구수당', title: '연구수당',
      src: '지침 별표1 · 별표5',
      purpose: '연구 수행에 참여하는 연구책임자·연구자(학생연구자 포함)에게 지급하는 장려금.',
      rules: [
        '참여연구자가 2명 이상이면 <b>한 사람에게 70%를 넘겨 지급 불가</b> (총 기간 중 연구책임자 1인만 참여하면 100% 가능)',
        '객관적 평가항목에 따른 <b>기여도 평가</b>로 집행',
        '참여연구원 기여도 합계는 100, 지급액 = 연구수당 총액 × 기여도'
      ],
      docs: '지출요구서 · 연구수당(인센티브) 지급 신청서(별지21) · 연구책임자의 기여도 평가서류(평가기준·방법·결과)',
      deny: [
        '1인 70% 초과 지급',
        '기여도 평가 없이 지급',
        '평가서류 없이 신청서만 제출'
      ]
    },
    {
      id: 'b-sub', grp: '위탁·간접비', title: '위탁연구개발비',
      src: '지침 별표1 · 별표5',
      purpose: '연구과제의 일부를 위탁할 때 위탁연구개발기관에 지급하는 비용.',
      rules: [
        '직접비에서 위탁연구개발비를 뺀 금액의 <b>40% 초과 계상 불가</b>',
        '지원기관장 사전 승인을 받으면 40%를 넘길 수 있음',
        '위탁기관과 계약서를 체결하고 지급청구서(별지22)로 청구'
      ],
      docs: '지출요구서 · (세금)계산서 또는 계좌이체증명 · 위탁연구개발비 지급청구서(별지22) · 계약서',
      deny: [
        '사전 승인 없이 40% 초과 계상',
        '계약서·지급청구서 없는 지급'
      ]
    },
    {
      id: 'b-indirect', grp: '위탁·간접비', title: '간접비',
      src: '규정 제18~21조 · 별표1',
      purpose: '산학협력단 회계에 편입해 산학연협력 활동 지원과 기반 조성에 쓰는 비용.',
      rules: [
        '징수는 [별표 1] 계상 기준에 따름: 고시 비율 / 별도 지침 / 일반관리비+이윤 / 민간용역 10%',
        '국가연구개발사업과 기타 사업을 <b>별도 계정</b>으로 관리',
        '집행은 산학협력단이 원칙 (지원기관 지침에 따라 연구책임자 배정분은 예외)',
        '당해연도 미집행 간접비는 다음 회계연도로 이월 가능',
        '연구개발능률성과급은 연구책임자별 간접비 총액의 10% 이내에서 평가 후 차등 지급'
      ],
      docs: '별도 지출요구서 없음 — 산학협력단이 징수·집행합니다. 연구책임자 배정분은 지원기관 지침과 산단 집행 절차를 따릅니다.',
      deny: [
        '간접비를 직접비처럼 연구책임자가 임의 집행 (규정 제21조)',
        '계상 기준을 적용하지 않은 과다·과소 징수',
        '간접비 계상 기준에 없는 과제를 임의 비율로 징수'
      ]
    },
    {
      id: 'b-common', grp: '공통', title: '공통 — 증빙·기한·보관',
      src: '규정 제12~15조·제26조 · 지침 제3조',
      purpose: '모든 비목에 함께 적용되는 청구 절차와 지출 제한, 보관 의무.',
      rules: [
        '별표 5의 지출요구서와 부속서류를 갖추어 <b>기한 내</b> 지급 청구',
        '연구비는 <b>연구기간 내 집행</b>이 원칙, 연구비카드·계좌로 집행',
        '잔액과 이자는 지원기관에 반납이 원칙 (반납 요청이 없으면 간접비 귀속)',
        '연구비 관리 서류는 <b>과제 종료 후 5년간</b> 보관 (지원기관 기간이 있으면 그 기간)'
      ],
      docs: '지출요구서와 비목별 부속서류(별표 5) · 카드 매출전표·세금계산서·계좌이체증명 · 산출내역서·보고서·복명서 등',
      deny: [
        '지출요구서를 기한 내 제출하지 않은 건 (지침 제3조④)',
        '절차를 따르지 않았거나 부속서류가 빠진 청구',
        '허위·부당한 방법의 지출 요구',
        '목적 외 사용·부당 집행·기간 경과 사용 (규정 제15조 — 지급 중지·회수)',
        '지원기관 환수 처분 시 연구책임자 책임, 미회수금은 구상권 행사'
      ]
    }
  ];

  var STD_GROUPS = ['인건비', '학생인건비', '시설·장비', '연구활동비', '연구재료비', '연구수당', '위탁·간접비', '공통'];

  function stdFiltered() {
    var q = normQuery(state.stdQ);
    return BUDGET.filter(function (b) {
      if (state.stdCat !== 'all' && b.grp !== state.stdCat) return false;
      if (state.stdDeny && !(b.deny && b.deny.length)) return false;
      if (!q) return true;
      var hay = normText([b.title, b.purpose, b.src, (b.rules || []).join(' '), b.docs || '', (b.deny || []).join(' ')].join(' '));
      return hay.indexOf(q) >= 0;
    });
  }

  function stdCardsHtml(list) {
    var cards = list.map(stdCard).join('');
    if (!cards) cards = U.empty('🔎', '조건에 맞는 비목이 없습니다', '비목 필터를 풀거나 검색어를 줄여 보세요.');
    return cards;
  }
  /* 집행·정산 기준(숨긴 탭) 검색 — 검색창은 그대로 두고 카드 그리드만 갈아 끼운다 */
  function updateStdResults(root) {
    var grid = root.querySelector('.stdGrid');
    if (grid) grid.innerHTML = stdCardsHtml(stdFiltered());
  }

  function stdCard(b) {
    var rules = (b.rules || []).map(function (r) { return '<li>' + r + '</li>'; }).join('');
    var deny = (b.deny || []).length
      ? '<div class="stdDeny"><b>⚠️ 불인정 · 주의</b><ul>' +
        b.deny.map(function (d) { return '<li>' + d + '</li>'; }).join('') + '</ul></div>'
      : '';
    return '<article class="stdCard" data-grp="' + U.esc(b.grp) + '">' +
      '<div class="stdHead"><span class="stdGrp">' + U.esc(b.grp) + '</span><h3>' + U.esc(b.title) + '</h3>' +
      '<span class="srcChip">' + U.esc(b.src) + '</span></div>' +
      '<p class="stdPurpose">' + U.esc(b.purpose) + '</p>' +
      '<ul class="stdList">' + rules + '</ul>' +
      '<div class="stdFoot">' +
      '<div class="stdDocs"><b>📎 증빙 서류</b><p>' + U.esc(b.docs) + '</p></div>' +
      deny +
      '</div></article>';
  }

  function stdHtml() {
    var list = stdFiltered();
    var all = BUDGET;
    var chips = [{ key: 'all', label: '비목 전체', count: all.length }];
    STD_GROUPS.forEach(function (g) {
      var n = all.filter(function (b) { return b.grp === g; }).length;
      if (n) chips.push({ key: g, label: g, count: n });
    });
    var cards = stdCardsHtml(list);

    return '<section class="stdBar">' +
      '<div class="stdBarTop"><span aria-hidden="true">🧾</span><div>' +
      '<b>비목별 집행·정산 기준</b>' +
      '<i>「연구비관리세부지침」(2025.08.01 시행) 별표 1~5 · 「연구비관리규정」(6-0-3) 근거</i></div></div>' +
      '<p class="stdBarNote">불인정·주의 항목은 규정·지침에 <b>명시된 제한·회수 사유</b>에서 확인되는 사례입니다. 실제 환수 판단은 지원기관(국가R&D는 국가연구개발혁신법) 기준을 따릅니다.</p>' +
      '</section>' +
      '<div class="filterBar" role="group" aria-label="비목 필터">' +
      chipsHtml(chips, state.stdCat, 'stdcat') +
      '<span class="spacer"></span>' +
      '<button type="button" class="fChip mini' + (state.stdDeny ? ' on' : '') + '" data-stddeny="1">⚠️ 불인정 사례만</button>' +
      '<label class="searchBox"><span aria-hidden="true">🔎</span>' +
      '<input type="search" data-stdsearch="1" value="' + U.esc(state.stdQ) + '" placeholder="비목·기준·증빙 검색" aria-label="비목 검색"></label>' +
      '</div>' +
      '<div class="stdGrid">' + cards + '</div>';
  }

  /* =========================================================
     4) 협약·변경·정산 — 단계별 필수 서류·결재선·기한
     ========================================================= */
  var STEPS = [
    {
      no: 1, name: '과제 신청 · 사전검토',
      goal: '공고 확인 → 연구계획서 → 기관 승인',
      src: '규정 제7조·제8조',
      deadline: '공고 마감 전 (기관 승인은 마감 1~2일 전 완료)',
      docs: [
        '공고문·FAQ 원문과 신청 자격·평가기준 정리',
        '연구계획서 (지원기관 양식)',
        '예산표(직접비·간접비)·참여연구자 참여율',
        '대응투자(시설·인력·공간·자금) 확보 내역 — 필요 시',
        'IRIS 등 접수시스템 기관 승인 (주관연구기관)'
      ],
      flow: [
        { who: '연구책임자', what: '계획서·예산 작성' },
        { who: '산학기획팀', what: '사전검토·공문' },
        { who: '산학협력단장', what: '기관 승인' }
      ],
      cautions: [
        { t: '산학협력단은 지원기관 지침에 따라 연구계획을 검토하고 수정·보완을 통보할 수 있습니다.', src: '제7조②' },
        { t: '대응투자가 필요한 과제는 본 대학교·산학협력단과 <b>사전 협의</b> 후 계획서를 제출해야 합니다.', src: '제7조③' },
        { t: '연구책임자가 개인 명의로 협약을 체결한 경우 즉시 산학협력단에 알리고 관리를 위임해야 합니다.', src: '제8조②' },
        { t: '접수 마감 후에는 변경·구제가 없으므로 기관 승인은 마감 당일 오전까지 끝내야 합니다.', src: '공고 기준' }
      ]
    },
    {
      no: 2, name: '협약 체결 · 연구등록',
      goal: '협약 → 별표 4 서류 → 연구비관리시스템 등록',
      src: '규정 제8조·제11조 · 지침 별표4',
      deadline: '협약일로부터 1개월 이내 연구등록',
      docs: [
        '협약서 (산학협력단장 명의 체결)',
        '실행예산 승인 신청서 (연구비관리시스템 출력)',
        '연구계획서 PDF (예산 확인용, 메일 제출)',
        '참여연구자 신규 신청서 · 연구참여확약서',
        '개인정보 수집·이용 및 제공 동의서',
        '연구 보안·윤리 준수 서약서',
        '건강보험 자격득실확인서 · 재직(학)증명서',
        '통장사본',
        '교외 연구참여자 인적사항 · 외부참여연구원 기관장확인서 (타대학·외부인)',
        '연구비 카드 매핑 요청서 (해당 시)'
      ],
      flow: [
        { who: '연구책임자', what: '서류 준비·제출' },
        { who: '연구지원팀', what: '서류 확인·시스템 등록' },
        { who: '산학협력단장', what: '연구등록 승인' }
      ],
      cautions: [
        { t: '모든 연구협약은 <b>산학협력단장</b>이 체결하는 것이 원칙입니다 (지원기관 요청 시 총장).', src: '제8조①' },
        { t: '협약정보·실행예산·참여인력은 <b>협약일로부터 1개월 이내</b> 연구비관리시스템에 등록하고 단장 승인을 받아야 합니다.', src: '제11조①' },
        { t: '연구비는 다른 용도와 분리해 산학협력단장 명의 계좌에 예치합니다.', src: '제12조①' },
        { t: '입금 전 선집행은 단장 승인 후 실행예산 범위에서 가능하며, 지원이 불가능해지면 전액 반환해야 합니다.', src: '제12조⑤' }
      ]
    },
    {
      no: 3, name: '실행예산 · 협약 변경',
      goal: '연구계획·예산·협약 변경 승인',
      src: '규정 제9조·제11조②·제12조',
      deadline: '변경 사유 발생 즉시 · 집행 전 승인',
      docs: [
        '협약 변경 신청서 (변경 내용·사유)',
        '연구계획 변경 승인 요청서',
        '실행예산 변경 신청 (연구비관리시스템)',
        '지원기관 승인 공문',
        '위임 사항은 내부 변경·통보로 처리 (관리기관 자체 승인분)'
      ],
      flow: [
        { who: '연구책임자', what: '변경 사유·내용 작성' },
        { who: '산학기획팀', what: '변경 검토·공문' },
        { who: '산학협력단장', what: '내부 승인·지원기관 제출' },
        { who: '지원기관', what: '최종 승인' }
      ],
      cautions: [
        { t: '협약 변경은 산학협력단을 경유해 <b>지원기관의 승인</b>을 받아야 합니다.', src: '제9조①' },
        { t: '지원기관장이 관리기관에 위임한 사항은 내부 변경·통보로 처리할 수 있습니다.', src: '제9조②' },
        { t: '연구비는 <b>실행예산 범위 안</b>에서 청구·지급됩니다 — 예산 변경 전 집행은 반려될 수 있습니다.', src: '제12조②' },
        { t: '연구기간을 넘긴 집행은 특별한 사유(지원기관 승인)가 없으면 인정되지 않습니다.', src: '제12조③' }
      ]
    },
    {
      no: 4, name: '중간 · 최종 정산',
      goal: '보고서 → 정산 → 잔액·이자 반납 → 5년 보관',
      src: '규정 제13~16조·제25조·제26조',
      deadline: '지원기관 기한 (보고서) · 종료 후 정산',
      docs: [
        '중간보고서 · 결과보고서 (산학협력단 경유)',
        '정산 내역과 지출요구서·증빙 일체 (별표 5)',
        '잔액·이자 반납 내역',
        '연구물품 귀속·자산 등재 확인',
        '연구노트·증빙 서류 5년 보관'
      ],
      flow: [
        { who: '연구책임자', what: '보고서·정산서 제출' },
        { who: '연구지원팀', what: '정산 검토·소명' },
        { who: '산학협력단장', what: '확인·지원기관 제출' },
        { who: '지원기관', what: '정산 확정' }
      ],
      cautions: [
        { t: '중간·결과보고서는 산학협력단을 경유해 지원기관이 정한 기한 내 제출합니다 (중간보고 생략 가능).', src: '제16조' },
        { t: '정산 소명 요청에는 연구책임자가 응해야 하며, 산학협력단·지원기관이 사용내역을 확인합니다.', src: '제14조' },
        { t: '미집행 잔액과 이자는 지원기관 반납이 원칙입니다 (반납 요청이 없으면 간접비 귀속).', src: '제13조' },
        { t: '자산 등재 연구물품은 산학협력단 재산으로 귀속됩니다.', src: '제25조' },
        { t: '연구비 관리·운영 서류는 <b>과제 종료 후 5년</b> 보관합니다 (지원기관 기간이 있으면 그 기간).', src: '제26조' }
      ]
    }
  ];

  function stepHtml() {
    var strip = '<div class="stepStrip">' +
      '<span><b>①</b> 공고 마감 전 기관 승인</span>' +
      '<span><b>②</b> 협약일 +1개월 내 연구등록</span>' +
      '<span><b>③</b> 변경은 집행 전 승인</span>' +
      '<span><b>④</b> 보고서 기한 · 5년 보관</span>' +
      '</div>';

    var cards = STEPS.map(function (s) {
      var docs = s.docs.map(function (d) { return '<li>' + d + '</li>'; }).join('');
      var flow = [];
      s.flow.forEach(function (f, i) {
        if (i) flow.push('<span class="flowArrow" aria-hidden="true">→</span>');
        flow.push('<span class="flowChip"><b>' + U.esc(f.who) + '</b><i>' + U.esc(f.what) + '</i></span>');
      });
      var cautions = s.cautions.map(function (c) {
        return '<li>' + c.t + ' <span class="srcInline">' + U.esc(c.src) + '</span></li>';
      }).join('');
      return '<article class="stepCard">' +
        '<div class="stepTop"><span class="stepNo">' + s.no + '</span>' +
        '<div class="stepTitle"><h3>' + U.esc(s.name) + '</h3><p>' + U.esc(s.goal) + '</p></div>' +
        '<div class="stepTags"><span class="srcChip">' + U.esc(s.src) + '</span>' +
        '<span class="stepDday">' + U.esc(s.deadline) + '</span></div></div>' +
        '<div class="stepBody">' +
        '<div class="stepCol"><b>📎 필수 서류</b><ul class="stepList">' + docs + '</ul></div>' +
        '<div class="stepCol"><b>🧭 결재선 · 처리 부서</b><div class="flow">' + flow.join('') + '</div></div>' +
        '<div class="stepCol"><b>⏱ 기한 · 주의</b><ul class="stepList caution">' + cautions + '</ul></div>' +
        '</div></article>';
    }).join('');

    return U.banner('note', '<b>「연구비관리규정」(6-0-3)과 「연구비관리세부지침」(2025.08.01 시행)</b>의 조항을 단계별로 묶었습니다. ' +
      '부서명(산학기획팀·연구지원팀)과 세부 결재 단계는 산단 조직·전자결재 기준이며, 규정에 명시된 승인 주체는 <b>산학협력단장</b>입니다.') +
      strip + '<div class="stepWrap">' + cards + '</div>';
  }

  /* =========================================================
     5) 자주 묻는 질문 — 공지·일정 화면에서 옮겨 온 FAQ
     ---------------------------------------------------------
     · 자료는 그대로 HubStore('faqs')를 쓴다 (config.js SEED.faqs · 구글 시트 FAQ 탭)
     · 태그 필터 + 검색 + 아코디언, 관리자는 등록·수정·삭제
     ========================================================= */
  function faqAll() {
    return S.list('faqs').filter(function (f) { return f && f.q; });
  }
  function faqTagOf(f) { return String((f && f.tag) || '').trim(); }
  function faqTags() {
    var list = faqAll(), out = [], seen = {};
    for (var i = 0; i < list.length; i++) {
      var t = faqTagOf(list[i]);
      if (!t || seen[t]) continue;
      seen[t] = true; out.push(t);
    }
    return out;
  }
  function faqFiltered() {
    var q = normQuery(state.faqQ);
    return faqAll().filter(function (f) {
      var t = faqTagOf(f);
      if (state.faqTag === 'none') { if (t) return false; }
      else if (state.faqTag !== 'all' && t !== state.faqTag) return false;
      if (!q) return true;
      return normText(f.q + ' ' + (f.a || '') + ' ' + t).indexOf(q) >= 0;
    });
  }
  function faqFilterOn() {
    return state.faqTag !== 'all' || !!(state.faqQ && state.faqQ.trim());
  }

  function faqRowsHtml(list, admin) {
    var rows = list.map(function (f) {
      var t = faqTagOf(f);
      return '<details class="faqItem">' +
        '<summary><span class="q">Q</span><span>' + U.esc(f.q) + '</span>' +
        (t ? '<span class="faqTag">' + U.esc(t) + '</span>' : '') + '</summary>' +
        '<div class="faqBody"><p>' + U.esc(f.a) + '</p>' +
        (admin ? '<div class="rowBtns"><button class="miniBtn" type="button" data-fedit="' + U.esc(f.id) + '">수정</button>' +
          '<button class="miniBtn danger" type="button" data-fdel="' + U.esc(f.id) + '">삭제</button></div>' : '') +
        '</div></details>';
    }).join('');
    if (!rows) {
      rows = faqFilterOn()
        ? U.empty('🔎', '조건에 맞는 질문이 없습니다', '분류를 전체로 바꾸거나 검색어를 줄여 보세요.')
        : U.empty('❓', '등록된 FAQ가 없습니다', admin ? '아래 [＋ FAQ 등록]으로 첫 질문을 넣어 보세요.' : '');
    }
    return rows;
  }
  /* FAQ 결과 영역(건수 안내 + 질문 목록) — 검색 중에는 이 부분만 갈아 끼운다 */
  function faqResultsHtml(admin) {
    var all = faqAll();
    var list = faqFiltered();
    return '<p class="tableNote">' + (faqFilterOn() ? '<b>' + list.length + '</b>건 표시 · 전체 ' + all.length + '건' : '질문 <b>' + all.length + '</b>건') + '</p>' +
      '<div class="faqList">' + faqRowsHtml(list, admin) + '</div>';
  }
  function updateFaqResults(root) {
    var box = root.querySelector('[data-faqresults="1"]');
    if (box) box.innerHTML = faqResultsHtml(window.HubAuth.can('projects'));
  }

  function faqHtml(admin) {
    var all = faqAll();
    var chips = [{ key: 'all', label: '전체', count: all.length }];
    faqTags().forEach(function (t) {
      var n = all.filter(function (f) { return faqTagOf(f) === t; }).length;
      chips.push({ key: t, label: t, count: n });
    });
    var noTag = all.filter(function (f) { return !faqTagOf(f); }).length;
    if (noTag) chips.push({ key: 'none', label: '분류 없음', count: noTag });

    return '<section class="stdBar">' +
      '<div class="stdBarTop"><span aria-hidden="true">❓</span><div>' +
      '<b>자주 묻는 질문</b>' +
      '<i>워크스페이스 사용법과 산단 실무 안내를 주제별로 모았습니다</i></div></div>' +
      '<p class="stdBarNote">질문을 누르면 답변이 펼쳐집니다. 분류를 눌러 주제별로 모아 보고, 궁금한 낱말로 바로 찾을 수도 있습니다.</p>' +
      '</section>' +
      '<div class="filterBar" role="group" aria-label="FAQ 분류 필터">' +
      chipsHtml(chips, state.faqTag, 'faqtag') +
      '<span class="spacer"></span>' +
      '<label class="searchBox"><span aria-hidden="true">🔎</span>' +
      '<input type="search" data-faqsearch="1" value="' + U.esc(state.faqQ) + '" placeholder="질문·답변·분류 검색" aria-label="FAQ 검색"></label>' +
      (admin ? '<button class="btn sm primary" type="button" data-add="faq">+ FAQ 등록</button>' : '') +
      '</div>' +
      '<div class="faqResults" data-faqresults="1">' + faqResultsHtml(admin) + '</div>';
  }

  function faqForm(title, sub, v) {
    return U.form(title, sub, [
      { key: 'q', label: '질문', required: true },
      { key: 'a', label: '답변', type: 'textarea', rows: 4, required: true },
      { key: 'tag', label: '분류', placeholder: '예: 회의실, 서식' }
    ], v || {}, '저장');
  }
  function addFaq() {
    faqForm('FAQ 등록', '연구과제 도우미의 자주 묻는 질문에 추가합니다.').then(function (v) {
      if (!v) return;
      S.save('faqs', v);
      U.toast('FAQ를 등록했습니다.');
      rerender();
    });
  }
  function editFaq(id) {
    var f = S.get('faqs', id);
    if (!f) return;
    faqForm('FAQ 수정', f.q, f).then(function (v) {
      if (!v) return;
      v.id = id;
      S.save('faqs', v);
      U.toast('수정했습니다.');
      rerender();
    });
  }
  function delFaq(id) {
    var f = S.get('faqs', id);
    if (!f) return;
    U.confirm('FAQ 삭제', '“' + f.q + '”을(를) 지웁니다.', '삭제').then(function (ok) {
      if (!ok) return;
      S.remove('faqs', id);
      U.toast('삭제했습니다.');
      rerender();
    });
  }

  /* =========================================================
     6) 연구과제(사업) 수주 현황
     ---------------------------------------------------------
     · 등록된 실제 수주 과제만 보여 줍니다. 예시·가상 과제를 만들지 않습니다.
     · 요약 카드 : 실태조사 공시 수치(config.js DOCS.survey 의 2025 결산·2026 본예산)
                   + 아래 목록에 등록된 과제 합계(건수·총사업비·간접비)
     · 저장 : HubDocs 'awards' → 구글 시트 '앱_설정' awards_data_v1 (saveState)
              Code.gs 재배포 없이 동작합니다.
     ========================================================= */
  var AW_KINDS = ['정부R&D', '지자체', '민간·산학', '기타'];
  var AW_STATUS = ['진행중', '협약대기', '완료'];
  var AW_CSV_HEAD = ['연도', '구분', '사업명(과제명)', '지원기관', '연구책임자', '사업기간', '사업시작일', '사업종료일', '연구비(백만원)', '간접비(백만원)', '진행상태', '원문 링크', '비고'];
  var AW_COLS = {
    year: ['연도', '회계연도', 'year'],
    kind: ['구분', '사업구분', 'kind'],
    title: ['사업명(과제명)', '사업명', '과제명', 'title'],
    agency: ['지원기관', '기관', 'agency'],
    pi: ['연구책임자', '책임자', 'pi'],
    start: ['사업시작일', '시작일', 'start'],
    end: ['사업종료일', '종료일', 'end'],
    period: ['사업기간', '기간', 'period'],
    amount: ['연구비(백만원)', '연구비', '사업비', '총사업비', 'amount'],
    indirect: ['간접비(백만원)', '간접비', 'indirect'],
    status: ['진행상태', '상태', 'status'],
    link: ['원문링크', '원문', '링크', 'url', 'link'],
    note: ['비고', '메모', 'note']
  };
  var awPulled = false;
  var awListening = false;

  function docsApi() { return window.HubDocs; }
  function awDoc() {
    var d = null;
    try { d = docsApi().open('awards'); } catch (e) { d = null; }
    if (!d || typeof d !== 'object') d = {};
    if (!Array.isArray(d.items)) d.items = [];
    return d;
  }
  function awSaveDoc(d) {
    try {
      d.schema = 1;
      d.updatedAt = new Date().toISOString();
      docsApi().save('awards', d);
    } catch (e) {}
  }
  function awList() {
    return awDoc().items.filter(function (a) { return a && String(a.title || '').trim(); });
  }
  function awText(v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }
  function awMoney(v) {
    if (v == null || v === '') return null;
    if (typeof v === 'number') return isFinite(v) ? v : null;
    var s = String(v).replace(/,/g, '').trim();
    if (!s) return null;
    var mult = 1;
    if (/억/.test(s)) mult = 100;            /* 3.2억원 → 320백만원 */
    else if (/천만/.test(s)) mult = 10;      /* 5천만원 → 50백만원 */
    var n = parseFloat(s.replace(/[^0-9.\-]/g, ''));
    if (!isFinite(n)) return null;
    return Math.round(n * mult * 10) / 10;
  }
  function awDate(v) {
    var m = /^(\d{4})[.\-\/]\s?(\d{1,2})[.\-\/]\s?(\d{1,2})$/.exec(awText(v));
    if (!m) return '';
    function p(x) { return x.length < 2 ? '0' + x : x; }
    return m[1] + '-' + p(m[2]) + '-' + p(m[3]);
  }
  function awDot(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
    return m ? m[1] + '.' + m[2] + '.' + m[3] : '';
  }
  function awPeriod(a) {
    var s = awDot(a.start), e = awDot(a.end);
    if (s && e) return s + ' ~ ' + e;
    if (s) return s + ' ~';
    if (e) return '~ ' + e;
    return awText(a.period) || '—';
  }
  /* CSV로 내보낼 때는 빈 기간을 '—' 대신 빈 칸으로 둔다 */
  function awPeriodText(a) {
    var t = awPeriod(a);
    return t === '—' ? '' : t;
  }
  function awComma(n) {
    if (n == null || !isFinite(n)) return '—';
    return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  function awEok(n) {           /* 백만원 → 억원 (소수 한 자리) */
    if (n == null || !isFinite(n)) return '—';
    return (Math.round(n / 10) / 10).toFixed(1);
  }
  function awFmt1(v) {
    if (v == null || !isFinite(v)) return '—';
    return (Math.round(v * 10) / 10).toFixed(1).replace(/\.0$/, '');
  }
  function awKindOf(v) {
    var s = awText(v);
    if (!s) return '기타';
    if (AW_KINDS.indexOf(s) >= 0) return s;
    if (/정부|국가|부처|R&D|연구재단|IRIS/i.test(s)) return '정부R&D';
    if (/지자체|지방|부산시|시청|구청|테크노파크|TP/i.test(s)) return '지자체';
    if (/민간|산학|기업|산업체|용역/i.test(s)) return '민간·산학';
    return '기타';
  }
  function awStateChip(st) {
    var s = awText(st);
    var cls = s === '완료' ? 'done' : (s === '협약대기' ? 'wait' : (s === '진행중' ? 'ing' : 'etc'));
    return '<span class="awState ' + cls + '">' + U.esc(s || '미지정') + '</span>';
  }

  /* 실태조사 공시 수치 — config.js DOCS.survey (저장본이 있으면 그 값) */
  function surveyFigures() {
    var s = {};
    try { s = docsApi().open('survey') || {}; } catch (e) { s = {}; }
    var items = Array.isArray(s.items) ? s.items : [];
    var years = Array.isArray(s.years) ? s.years : [];
    function pick(id) {
      for (var i = 0; i < items.length; i++) if (items[i] && items[i].id === id) return items[i];
      return null;
    }
    function at(item, year) {
      if (!item || !Array.isArray(item.values)) return null;
      var i = years.indexOf(year);
      if (i < 0) return null;
      var v = item.values[i];
      return (v == null || !isFinite(v)) ? null : Number(v);
    }
    return {
      rev25: at(pick('research'), 2025), ind25: at(pick('indirect'), 2025),
      rev26: at(pick('research'), 2026), ind26: at(pick('indirect'), 2026)
    };
  }

  function awSum(list) {
    var out = { n: 0, amount: null, indirect: null, missing: 0 };
    for (var i = 0; i < list.length; i++) {
      out.n++;
      var a = awMoney(list[i].amount), b = awMoney(list[i].indirect);
      if (a == null) out.missing++;
      else out.amount = (out.amount || 0) + a;
      if (b != null) out.indirect = (out.indirect || 0) + b;
    }
    return out;
  }

  function awFiltered() {
    var q = normQuery(state.awQ);
    return awList().filter(function (a) {
      if (state.awYear !== 'all' && String(parseInt(a.year, 10)) !== String(state.awYear)) return false;
      if (state.awKind !== 'all' && awKindOf(a.kind) !== state.awKind) return false;
      if (q) {
        var hay = normText([a.title, a.agency, a.pi, a.note, a.period].join(' '));
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    }).sort(function (a, b) {
      var ya = parseInt(a.year, 10), yb = parseInt(b.year, 10);
      if (ya !== yb) return (isFinite(yb) ? yb : 0) - (isFinite(ya) ? ya : 0);
      return String(a.title || '').localeCompare(String(b.title || ''), 'ko');
    });
  }
  function awFilterOn() {
    return state.awYear !== 'all' || state.awKind !== 'all' || !!(state.awQ && state.awQ.trim());
  }

  function awSummaryHtml() {
    var f = surveyFigures();
    var sum = awSum(awList());
    var eok = sum.amount == null ? null : sum.amount / 100;
    var share = (eok != null && f.rev25) ? (eok / f.rev25) * 100 : null;
    function card(label, value, unit, foot, meta) {
      return '<div class="kpiCard">' +
        '<p class="kpiLabel">' + U.esc(label) + '</p>' +
        '<p class="kpiValue">' + value + (unit ? '<i>' + U.esc(unit) + '</i>' : '') + '</p>' +
        '<p class="kpiFoot"><span class="kpiDelta flat">' + foot + '</span></p>' +
        '<p class="kpiMeta">' + U.esc(meta) + '</p></div>';
    }
    return '<section class="projBar awBar">' +
      '<div class="projBarTop">' +
      '<span class="projBarIcon" aria-hidden="true">📑</span>' +
      '<div><b>연구과제(사업) 수주 현황</b>' +
      '<i>실태조사·결산 공시 수치와, 관리자가 등록한 개별 수주 과제 합계를 함께 봅니다.</i></div>' +
      '<span class="awBadge">' + (docsApi().badge ? docsApi().badge('awards') : '') + '</span>' +
      '</div>' +
      '<div class="kpiGrid awGrid">' +
      card('2025 결산 · 연구수익 (연구비 수주)', awFmt1(f.rev25), '억원',
        '간접비 수익 <b>' + awFmt1(f.ind25) + '억원</b>', '실태조사·결산공시 (2025.3.1~2026.2.28)') +
      card('2026 본예산 · 연구수익', awFmt1(f.rev26), '억원',
        '간접비 수익 <b>' + awFmt1(f.ind26) + '억원</b>', '2026회계연도 본예산 (실적 아님)') +
      card('등록된 수주 과제', String(sum.n), '건',
        '총사업비 <b>' + (eok == null ? '—' : awEok(sum.amount) + '억원') + '</b> · 간접비 <b>' + (sum.indirect == null ? '—' : awEok(sum.indirect) + '억원') + '</b>',
        '아래 목록에 등록된 자료만 집계') +
      card('등록 합계 ÷ 2025 결산 연구수익', share == null ? '—' : awFmt1(share), share == null ? '' : '%',
        '등록 총사업비 기준 비중', '등록 자료가 일부일 수 있습니다') +
      '</div>' +
      '<p class="projBarNote">요약 카드의 2025 결산(' + awFmt1(f.rev25) + '억)·2026 본예산(' + awFmt1(f.rev26) + '억) 수치는 <b>실태조사·결산 공시값</b>이고, 등록 합계는 <b>아래 목록에 등록된 과제만</b> 더한 값입니다. 등록된 과제가 없으면 합계는 0건입니다.</p>' +
      '</section>';
  }

  function awToolbar(admin, all, list) {
    var ys = [];
    for (var i = 0; i < all.length; i++) {
      var y = parseInt(all[i].year, 10);
      if (isFinite(y) && ys.indexOf(y) < 0) ys.push(y);
    }
    ys.sort(function (a, b) { return b - a; });
    var yOpts = ['<option value="all"' + (state.awYear === 'all' ? ' selected' : '') + '>연도 전체 (' + all.length + ')</option>'];
    ys.forEach(function (yr) {
      var n = all.filter(function (a) { return String(parseInt(a.year, 10)) === String(yr); }).length;
      yOpts.push('<option value="' + yr + '"' + (String(state.awYear) === String(yr) ? ' selected' : '') + '>' + yr + ' (' + n + ')</option>');
    });
    var kOpts = ['<option value="all"' + (state.awKind === 'all' ? ' selected' : '') + '>구분 전체 (' + all.length + ')</option>'];
    AW_KINDS.forEach(function (k) {
      var n = all.filter(function (a) { return awKindOf(a.kind) === k; }).length;
      kOpts.push('<option value="' + U.esc(k) + '"' + (state.awKind === k ? ' selected' : '') + '>' + U.esc(k) + ' (' + n + ')</option>');
    });
    return '<div class="projToolbar awToolbar">' +
      '<div class="ptRow ptTop">' +
      '<label class="ptSel"><span class="ptSelTag">연도</span>' +
      '<select data-awyear="1" aria-label="연도 선택">' + yOpts.join('') + '</select></label>' +
      '<label class="ptSel"><span class="ptSelTag">구분</span>' +
      '<select data-awkind="1" aria-label="사업구분 선택">' + kOpts.join('') + '</select></label>' +
      '<label class="searchBox ptSearch"><span aria-hidden="true">🔎</span>' +
      '<input type="search" data-awsearch="1" value="' + U.esc(state.awQ) + '" placeholder="사업명·지원기관·책임자 검색" aria-label="수주 과제 검색"></label>' +
      (awFilterOn() ? '<button type="button" class="fChip mini reset" data-awreset="1">🔄 전체 보기</button>' : '') +
      '</div>' +
      '<div class="ptRow ptBottom">' +
      '<span class="ptCount"><b>' + list.length + '</b>건 표시<i>전체 ' + all.length + '건</i></span>' +
      '<span class="spacer"></span>' +
      (admin
        ? '<button class="btn sm primary" type="button" data-awadd="1">+ 수주 과제 등록</button>' +
          '<button class="btn sm ghost" type="button" data-awnotice="1">📌 공고에서 등록</button>' +
          '<button class="btn sm ghost" type="button" data-awimport="1">📤 CSV 일괄 등록</button>' +
          '<button class="btn sm ghost" type="button" data-awexport="1">📥 CSV 내보내기</button>'
        : '') +
      '</div></div>';
  }

  function awTableHtml(list, admin) {
    if (!list.length) {
      if (awFilterOn()) {
        return U.empty('🔎', '조건에 맞는 수주 과제가 없습니다', '연도·구분을 [전체]로 바꾸거나 검색어를 줄여 보세요.');
      }
      return U.empty('📑', '아직 등록된 개별 수주 과제가 없습니다', '관리자 로그인 후 등록하거나 공고에서 바로 등록할 수 있습니다.') +
        (admin ? '<div class="ctaRow awEmptyCta">' +
          '<button class="btn sm primary" type="button" data-awadd="1">+ 수주 과제 등록</button>' +
          '<button class="btn sm ghost" type="button" data-awnotice="1">📌 공고 목록에서 등록</button>' +
          '<button class="btn sm ghost" type="button" data-awimport="1">📤 CSV 일괄 등록</button>' +
          '</div>' : '');
    }
    var head = '<tr>' +
      '<th scope="col" class="tno">번호</th>' +
      '<th scope="col">연도</th>' +
      '<th scope="col">구분</th>' +
      '<th scope="col" class="ttl">사업명(과제명)</th>' +
      '<th scope="col">지원기관</th>' +
      '<th scope="col">연구책임자</th>' +
      '<th scope="col">사업기간</th>' +
      '<th scope="col" class="num">연구비<br>(백만 원)</th>' +
      '<th scope="col" class="num">간접비<br>(백만 원)</th>' +
      '<th scope="col">진행상태</th>' +
      '<th scope="col">원문</th>' +
      (admin ? '<th scope="col">관리</th>' : '') +
      '</tr>';
    var body = list.map(function (a, i) {
      return '<tr>' +
        '<td class="tno">' + (i + 1) + '</td>' +
        '<td class="awy">' + U.esc(a.year || '—') + '</td>' +
        '<td class="tkind"><span class="tag">' + U.esc(awKindOf(a.kind)) + '</span></td>' +
        '<td class="ttl">' + U.esc(a.title) + (a.note ? '<small>' + U.esc(a.note) + '</small>' : '') + '</td>' +
        '<td class="tagency">' + U.esc(a.agency || '—') + '</td>' +
        '<td class="awpi">' + U.esc(a.pi || '—') + '</td>' +
        '<td class="tdate">' + U.esc(awPeriod(a)) + '</td>' +
        '<td class="num">' + awComma(awMoney(a.amount)) + '</td>' +
        '<td class="num">' + awComma(awMoney(a.indirect)) + '</td>' +
        '<td>' + awStateChip(a.status) + '</td>' +
        '<td class="tlink">' + (a.link
          ? '<a class="btn sm primary" href="' + U.esc(a.link) + '" target="_blank" rel="noopener">원문 ↗</a>'
          : '<span class="tnone">—</span>') + '</td>' +
        (admin ? '<td class="tlink"><div class="rowBtns">' +
          '<button class="miniBtn" type="button" data-awedit="' + U.esc(a.id) + '">수정</button>' +
          '<button class="miniBtn danger" type="button" data-awdel="' + U.esc(a.id) + '">삭제</button></div></td>' : '') +
        '</tr>';
    }).join('');

    var sum = awSum(list);
    var foot = '<tfoot><tr>' +
      '<th scope="row" colspan="7">표시 ' + list.length + '건 합계</th>' +
      '<td class="num">' + awComma(sum.amount) + '</td>' +
      '<td class="num">' + awComma(sum.indirect) + '</td>' +
      '<td colspan="' + (admin ? 3 : 2) + '"></td>' +
      '</tr></tfoot>';

    return '<div class="tableWrap projTableWrap"><table class="projTable awTable">' +
      '<caption class="projTableCap">연구과제(사업) 수주 현황 · 표시 ' + list.length + '건 / 전체 ' + awList().length + '건</caption>' +
      '<thead>' + head + '</thead><tbody>' + body + '</tbody>' + foot + '</table></div>' +
      '<p class="tableNote">연구비·간접비 단위는 백만 원입니다. 좁은 화면에서는 표를 좌우로 넘겨 볼 수 있습니다.' +
      (sum.missing ? ' 금액이 비어 있는 과제 ' + sum.missing + '건은 합계에서 뺐습니다.' : '') + '</p>';
  }

  function awardsHtml(admin) {
    var all = awList();
    var list = awFiltered();
    return awSummaryHtml() + awToolbar(admin, all, list) +
      '<div class="awResults" data-awresults="1">' + awTableHtml(list, admin) + '</div>';
  }

  /* 수주 현황 검색 중 부분 갱신 — 검색창은 그대로 두고 건수·전체 보기 버튼·표만 갈아 끼운다 */
  function updateAwardsResults(root) {
    var admin = window.HubAuth.can('projects');
    var all = awList();
    var list = awFiltered();
    var count = root.querySelector('.awToolbar .ptCount');
    if (count) count.innerHTML = '<b>' + list.length + '</b>건 표시<i>전체 ' + all.length + '건</i>';
    syncResetBtn(root.querySelector('.awToolbar .ptTop'), '[data-awreset="1"]', awFilterOn(),
      '<button type="button" class="fChip mini reset" data-awreset="1">🔄 전체 보기</button>');
    var box = root.querySelector('[data-awresults="1"]');
    if (box) box.innerHTML = awTableHtml(list, admin);
  }

  /* ---------- 등록 · 수정 · 삭제 ---------- */
  function awFields() {
    return [
      { key: 'year', label: '연도', type: 'number', required: true, hint: '회계연도 4자리 (예: 2026)' },
      { key: 'kind', label: '사업구분', type: 'select', options: AW_KINDS, required: true },
      { key: 'title', label: '사업명(과제명)', required: true },
      { key: 'agency', label: '지원기관' },
      { key: 'pi', label: '연구책임자' },
      { key: 'start', label: '사업 시작일', type: 'date' },
      { key: 'end', label: '사업 종료일', type: 'date' },
      { key: 'amount', label: '연구비(백만 원)', type: 'number', hint: '총 연구비(직접비+간접비)를 백만 원 단위로 넣습니다. 예: 12억 5,000만원 → 1250' },
      { key: 'indirect', label: '간접비(백만 원)', type: 'number' },
      { key: 'status', label: '진행상태', type: 'select', options: AW_STATUS, required: true },
      { key: 'link', label: '원문·근거 링크', type: 'url', placeholder: 'https://' },
      { key: 'note', label: '비고', type: 'textarea', rows: 2 }
    ];
  }

  function awUpsert(v, id) {
    var d = awDoc();
    var rec = null;
    var i;
    if (id) {
      for (i = 0; i < d.items.length; i++) if (d.items[i] && d.items[i].id === id) { rec = d.items[i]; break; }
    }
    var now = new Date().toISOString();
    if (!rec) { rec = { id: S.makeId('aw'), createdAt: now }; d.items.push(rec); }
    rec.year = parseInt(String(v.year || '').replace(/[^0-9]/g, ''), 10) || null;
    rec.kind = awKindOf(v.kind);
    rec.title = awText(v.title);
    rec.agency = awText(v.agency);
    rec.pi = awText(v.pi);
    rec.start = awDate(v.start);
    rec.end = awDate(v.end);
    rec.amount = awMoney(v.amount);
    rec.indirect = awMoney(v.indirect);
    rec.status = awText(v.status) || '진행중';
    rec.link = awText(v.link);
    rec.note = awText(v.note);
    rec.updatedAt = now;
    awSaveDoc(d);
    U.toast(id ? '수주 과제를 수정했습니다.' : '수주 과제를 등록했습니다.');
    rerender();
  }

  function awForm(prefill, id) {
    var v = prefill || { year: String(new Date().getFullYear()), status: '진행중' };
    U.form(id ? '수주 과제 수정' : '수주 과제 등록',
      id ? '등록된 수주 과제의 내용을 고칩니다.' : '실제로 수주한 과제만 등록해 주세요. 예시·가상 과제는 넣지 않습니다.',
      awFields(), v, id ? '저장' : '등록').then(function (out) {
      if (!out) return;
      awUpsert(out, id);
    });
  }
  function awEdit(id) {
    var a = null;
    var list = awList();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) { a = list[i]; break; }
    if (!a) return;
    awForm(a, id);
  }
  function awDel(id) {
    var a = null;
    var list = awList();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) { a = list[i]; break; }
    if (!a) return;
    U.confirm('수주 과제 삭제', '“' + a.title + '”을(를) 목록에서 지웁니다.', '삭제').then(function (ok) {
      if (!ok) return;
      var d = awDoc();
      d.items = d.items.filter(function (x) { return x && x.id !== id; });
      awSaveDoc(d);
      U.toast('삭제했습니다.');
      rerender();
    });
  }

  /* 공모 목록의 공고를 그대로 수주 과제로 옮긴다 */
  function awFromNotice() {
    var list = S.list('projects');
    if (!list.length) { U.toast('공모 목록에 등록된 공고가 없습니다.'); return; }
    var opts = list.map(function (p) { return { value: p.id, label: p.title + ' · ' + (p.agency || '기관 미지정') }; });
    U.form('공고에서 수주 과제 등록', '공모 목록의 공고를 골라 수주 과제로 옮깁니다. 연구비·기간은 협약서를 보고 채워 주세요.', [
      { key: 'pid', label: '공고', type: 'select', options: opts, required: true }
    ], {}, '다음').then(function (v) {
      if (!v || !v.pid) return;
      var p = S.get('projects', v.pid);
      if (!p) return;
      var kind = p.type === '정부' ? '정부R&D' : (p.type === '지자체' ? '지자체' : (p.type === '민간' ? '민간·산학' : '기타'));
      awForm({ year: String(new Date().getFullYear()), title: p.title, agency: p.agency || '', kind: kind, link: p.link || '', status: '진행중', note: '공모 목록에서 옮김' }, null);
    });
  }

  /* ---------- CSV 내보내기 ---------- */
  function awCsvCell(v) {
    var s = String(v == null ? '' : v);
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function awCsvText(list) {
    var rows = [AW_CSV_HEAD.slice()];
    list.forEach(function (a) {
      rows.push([
        a.year || '', awKindOf(a.kind), a.title || '', a.agency || '', a.pi || '',
        awPeriodText(a), awDot(a.start), awDot(a.end), awMoney(a.amount), awMoney(a.indirect),
        a.status || '', a.link || '', a.note || ''
      ]);
    });
    return rows.map(function (r) { return r.map(awCsvCell).join(','); }).join('\r\n') + '\r\n';
  }
  function awDownload(name, text) {
    try {
      var blob = new Blob(['\ufeff' + text], { type: 'text/csv;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = name;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () {
        try { document.body.removeChild(a); URL.revokeObjectURL(url); } catch (e) {}
      }, 1200);
      return true;
    } catch (e) { return false; }
  }
  function awExport() {
    var list = awFiltered();
    if (!list.length) { U.toast('내보낼 수주 과제가 없습니다.'); return; }
    var name = '연구과제_수주현황_' + S.todayStr().replace(/-/g, '') + '.csv';
    if (awDownload(name, awCsvText(list))) U.toast('표시 중인 ' + list.length + '건을 CSV로 내려받았습니다.');
    else U.toast('CSV 내보내기에 실패했습니다. 브라우저 설정을 확인해 주세요.');
  }

  /* ---------- CSV 일괄 등록 ---------- */
  function awParseCsv(text) {
    text = String(text || '').replace(/^\ufeff/, '').replace(/\r\n?/g, '\n');
    var first = text.split('\n')[0] || '';
    var delim = (first.indexOf('\t') >= 0 && first.indexOf(',') < 0) ? '\t' : ',';
    var rows = [], row = [], cell = '', q = false, i = 0, ch;
    while (i < text.length) {
      ch = text.charAt(i);
      if (q) {
        if (ch === '"') {
          if (text.charAt(i + 1) === '"') { cell += '"'; i += 2; continue; }
          q = false; i++; continue;
        }
        cell += ch; i++; continue;
      }
      if (ch === '"') { q = true; i++; continue; }
      if (ch === delim) { row.push(cell); cell = ''; i++; continue; }
      if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; i++; continue; }
      cell += ch; i++;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (c) { return String(c).trim() !== ''; }); });
  }
  function awNormHead(h) { return String(h || '').replace(/\s+/g, '').toLowerCase(); }

  function awBuildPlan(text) {
    var rows = awParseCsv(text);
    var out = { lines: [], errors: [], dup: 0, map: [] };
    if (rows.length < 2) {
      out.errors.push({ row: 1, message: '머리글과 자료 줄이 있는 CSV가 필요합니다.' });
      return out;
    }
    var head = rows[0], map = {}, k, j, c;
    for (c = 0; c < head.length; c++) {
      var h = awNormHead(head[c]);
      for (k in AW_COLS) {
        if (!Object.prototype.hasOwnProperty.call(AW_COLS, k) || map[k] != null) continue;
        var al = AW_COLS[k];
        for (j = 0; j < al.length; j++) {
          var a = awNormHead(al[j]);
          if (h === a || (a && h.indexOf(a) === 0)) { map[k] = c; break; }
        }
      }
    }
    for (k in map) if (Object.prototype.hasOwnProperty.call(map, k)) out.map.push({ label: AW_COLS[k][0] });
    if (map.title == null || map.year == null) {
      out.errors.push({ row: 1, message: '머리글에 [연도]와 [사업명(과제명)] 열이 있어야 합니다.' });
      return out;
    }

    var seen = {};
    awList().forEach(function (a) { seen[(parseInt(a.year, 10) || '') + '|' + awText(a.title).toLowerCase()] = true; });

    for (var r = 1; r < rows.length; r++) {
      var row = rows[r];
      var get = function (key) {
        var ci = map[key];
        return ci == null ? '' : awText(row[ci]);
      };
      var year = parseInt(String(get('year')).replace(/[^0-9]/g, ''), 10);
      var title = get('title');
      if (!isFinite(year) || year < 1990 || year > 2100) {
        out.errors.push({ row: r + 1, message: '연도를 4자리 숫자로 읽지 못했습니다.' });
        continue;
      }
      if (!title) { out.errors.push({ row: r + 1, message: '사업명이 비어 있습니다.' }); continue; }
      var key = year + '|' + title.toLowerCase();
      if (seen[key]) { out.dup++; continue; }
      seen[key] = true;
      out.lines.push({
        year: year,
        kind: awKindOf(get('kind')),
        title: title,
        agency: get('agency'),
        pi: get('pi'),
        start: awDate(get('start')),
        end: awDate(get('end')),
        period: get('period'),
        amount: awMoney(get('amount')),
        indirect: awMoney(get('indirect')),
        status: get('status') || '진행중',
        link: get('link'),
        note: get('note')
      });
    }
    return out;
  }

  function awImport() {
    var sample = AW_CSV_HEAD.join(',');
    U.openModal(
      '<h2>CSV 일괄 등록</h2>' +
      '<p class="sheetSub">엑셀에서 <b>CSV(UTF-8)</b>로 저장한 파일을 올리거나, 아래 칸에 표를 붙여넣으세요. 머리글 이름이 조금 달라도 [연도]·[사업명]만 있으면 읽습니다.</p>' +
      '<div class="fld"><label for="awFile">CSV 파일</label><input type="file" id="awFile" accept=".csv,text/csv"></div>' +
      '<div class="fld"><label for="awPaste">표 붙여넣기</label>' +
      '<textarea id="awPaste" rows="7" placeholder="' + U.esc(sample) + '"></textarea>' +
      '<p class="fhint">엑셀에서 셀 범위를 복사해 붙여넣어도 됩니다(탭 구분 자동 인식).</p></div>' +
      '<p class="fErr" id="awImMsg" role="alert"></p>' +
      '<div class="actions">' +
      '<button class="btn ghost" type="button" data-ui="close">취소</button>' +
      '<button class="btn primary" type="button" data-awimpgo="1">검토</button>' +
      '</div>',
      function (sheet) {
        var fileEl = sheet.querySelector('#awFile');
        var pasteEl = sheet.querySelector('#awPaste');
        var msg = sheet.querySelector('#awImMsg');
        var go = sheet.querySelector('[data-awimpgo]');
        var plan = null;
        var say = function (text, ok) {
          msg.className = 'fErr on' + (ok ? ' awImpOk' : '');
          msg.textContent = text;
        };
        if (fileEl) fileEl.addEventListener('change', function () {
          var f = fileEl.files && fileEl.files[0];
          if (!f) return;
          var reader = new FileReader();
          reader.onload = function () {
            pasteEl.value = String(reader.result || '');
            plan = null;
            go.textContent = '검토';
            say('', false);
          };
          reader.readAsText(f, 'utf-8');
        });
        go.addEventListener('click', function () {
          if (plan) {
            var d = awDoc();
            var now = new Date().toISOString();
            plan.lines.forEach(function (line) {
              line.id = S.makeId('aw');
              line.createdAt = now;
              line.updatedAt = now;
              d.items.push(line);
            });
            awSaveDoc(d);
            U.toast(plan.lines.length + '건을 등록했습니다.');
            U.closeModal(null);
            rerender();
            return;
          }
          var text = pasteEl.value;
          if (!String(text || '').trim()) { say('CSV 파일을 올리거나 표를 붙여넣어 주세요.', false); return; }
          var built = awBuildPlan(text);
          if (!built.lines.length) {
            say('등록할 줄이 없습니다.' +
              (built.errors.length ? ' ' + built.errors[0].row + '행: ' + built.errors[0].message : '') +
              (built.dup ? ' (이미 등록된 ' + built.dup + '건)' : ''), false);
            return;
          }
          plan = built;
          say(built.lines.length + '건을 등록합니다.' +
            (built.dup ? ' 중복 ' + built.dup + '건은 건너뜁니다.' : '') +
            (built.errors.length ? ' 읽지 못한 ' + built.errors.length + '건 제외.' : '') +
            (built.map.length ? ' 인식한 열: ' + built.map.map(function (m) { return m.label; }).join(' · ') : ''), true);
          go.textContent = built.lines.length + '건 등록';
        });
      }
    );
  }

  /* =========================================================
     관리자 입력 (공모 등록·수정)
     ========================================================= */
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

  /* =========================================================
     화면
     ========================================================= */
  var rootEl = null;
  var imeOn = false;   /* 한글 IME 조합(composition) 진행 중 여부 */
  function rerender() { if (rootEl) render(rootEl); }

  function render(root) {
    rootEl = root;
    var admin = window.HubAuth.can('projects');
    /* 숨긴 탭(집행·정산 기준 · 협약·변경·정산)은 들어와도 기본 탭인 공모 목록으로 돌린다 */
    if (tabHidden(state.tab)) state.tab = 'list';
    var tabs = visibleTabs();
    var tabHtml = tabs.map(function (t) {
      return '<button type="button" class="seg' + (state.tab === t.key ? ' on' : '') + '" data-tab="' + t.key + '">' + t.label + '</button>';
    }).join('');

    var body = '';
    if (state.tab === 'list') body = listHtml(admin);
    else if (state.tab === 'awards') body = awardsHtml(admin);
    else if (state.tab === 'calc') body = calcHtml();
    else if (state.tab === 'std') body = stdHtml();
    else if (state.tab === 'faq') body = faqHtml(admin);
    else body = stepHtml();

    root.innerHTML =
      '<div class="pageHead">' +
      '<div class="pageHeadTop"><h1 class="pageTitle">연구과제 도우미</h1><p class="eyebrow">PROJECTS</p></div>' +
      '<p class="pageSub">공모 확인부터 접수·집행·정산, 자주 묻는 질문까지 실무 기준으로 정리했습니다.</p></div>' +
      '<div class="segTabs2">' + tabHtml + '</div>' + body;

    if (state.tab === 'calc') readCalc(root);

    /* 수주 현황 — 구글 시트(앱_설정 awards_data_v1)와 한 번 맞춰 보고,
       다른 창에서 저장되면 이 화면도 다시 그린다. */
    if (!awListening) {
      awListening = true;
      window.addEventListener('hubdoc:changed', function (e) {
        var k = e && e.detail ? e.detail.key : '';
        if (k === 'awards' && rootEl && state.tab === 'awards') render(rootEl);
      });
    }
    if (state.tab === 'awards' && !awPulled) {
      awPulled = true;
      try {
        docsApi().pull('awards').then(function (r) { if (r && r.adopted) rerender(); });
      } catch (e) {}
    }
  }

  function bind(root) {
    root.addEventListener('click', function (e) {
      if (state.tab === 'calc' && window.HubCalc && window.HubCalc.onClick(root, e)) return;
      var t = e.target.closest ? e.target : null;
      if (!t) return;
      if (t.closest('[data-guide]')) { openGuide(); return; }
      var tab = t.closest('[data-tab]');
      if (tab) { state.tab = tab.getAttribute('data-tab'); render(root); return; }
      var f = t.closest('[data-filter]');
      if (f) { state.cat = f.getAttribute('data-filter'); render(root); return; }
      var g = t.closest('[data-type]');
      if (g) { state.type = g.getAttribute('data-type'); render(root); return; }
      if (t.closest('[data-soon]')) { state.soon = !state.soon; render(root); return; }
      if (t.closest('[data-nrf]')) { state.nrf = !state.nrf; render(root); return; }
      if (t.closest('[data-moe]')) { state.moe = !state.moe; render(root); return; }
      var pv = t.closest('[data-pview]');
      if (pv) { state.view = pv.getAttribute('data-pview') === 'table' ? 'table' : 'card'; render(root); return; }
      if (t.closest('[data-preset]')) {
        state.cat = 'all'; state.type = 'all'; state.soon = false; state.nrf = false; state.moe = false; state.q = '';
        U.toast('필터를 모두 풀었습니다.');
        render(root);
        return;
      }
      var sc = t.closest('[data-stdcat]');
      if (sc) { state.stdCat = sc.getAttribute('data-stdcat'); render(root); return; }
      if (t.closest('[data-stddeny]')) { state.stdDeny = !state.stdDeny; render(root); return; }
      var fq = t.closest('[data-faqtag]');
      if (fq) { state.faqTag = fq.getAttribute('data-faqtag'); render(root); return; }
      if (t.closest('[data-add="project"]')) { addProject(); return; }
      if (t.closest('[data-add="faq"]')) { addFaq(); return; }
      if (t.closest('[data-awadd]')) { awForm(null, null); return; }
      if (t.closest('[data-awnotice]')) { awFromNotice(); return; }
      if (t.closest('[data-awimport]')) { awImport(); return; }
      if (t.closest('[data-awexport]')) { awExport(); return; }
      if (t.closest('[data-awreset]')) {
        state.awYear = 'all'; state.awKind = 'all'; state.awQ = '';
        U.toast('필터를 모두 풀었습니다.');
        render(root);
        return;
      }
      var awe = t.closest('[data-awedit]');
      if (awe) { awEdit(awe.getAttribute('data-awedit')); return; }
      var awd = t.closest('[data-awdel]');
      if (awd) { awDel(awd.getAttribute('data-awdel')); return; }
      var ed = t.closest('[data-edit]');
      if (ed) { editProject(ed.getAttribute('data-edit')); return; }
      var dl = t.closest('[data-del]');
      if (dl) { delProject(dl.getAttribute('data-del')); return; }
      var fe = t.closest('[data-fedit]');
      if (fe) { editFaq(fe.getAttribute('data-fedit')); return; }
      var fd = t.closest('[data-fdel]');
      if (fd) { delFaq(fd.getAttribute('data-fdel')); return; }
    });

    /* 검색창 판별 — 공모 목록·집행·정산 기준·자주 묻는 질문·수주 현황 */
    function isSearchInput(el) {
      if (!el || !el.getAttribute) return false;
      return el.getAttribute('data-search') === '1' || el.getAttribute('data-stdsearch') === '1' ||
        el.getAttribute('data-faqsearch') === '1' || el.getAttribute('data-awsearch') === '1';
    }
    /* 검색창 입력 처리 — render()로 화면 전체를 다시 그리지 않고 결과 영역만 갱신한다.
       <input> DOM 노드가 그대로 남으므로 한글 IME 조합이 끊기지 않고 글자가 씹히지 않는다. */
    function onSearchInput(el) {
      var v = el.value;
      if (el.getAttribute('data-search') === '1') { state.q = v; updateProjectResults(root); return; }
      if (el.getAttribute('data-stdsearch') === '1') { state.stdQ = v; updateStdResults(root); return; }
      if (el.getAttribute('data-faqsearch') === '1') { state.faqQ = v; updateFaqResults(root); return; }
      if (el.getAttribute('data-awsearch') === '1') { state.awQ = v; updateAwardsResults(root); return; }
    }

    root.addEventListener('input', function (e) {
      var el = e.target;
      /* 조합 중(isComposing)에도 <input>은 건드리지 않으므로 el.value 기준으로 바로 거른다 */
      if (isSearchInput(el)) { onSearchInput(el); return; }
      if (state.tab === 'calc' && window.HubCalc && window.HubCalc.onInput) window.HubCalc.onInput(root, el);
    });

    /* type="search"의 ✕ 지우기 버튼은 브라우저에 따라 input 대신 search 이벤트만 보낸다 */
    root.addEventListener('search', function (e) {
      if (isSearchInput(e.target)) onSearchInput(e.target);
    }, true);

    /* IME 조합 상태 추적 — 조합 중에도 입력창은 그대로이고 결과만 따라온다.
       조합이 끝나면 확정된 글자로 한 번 더 맞춰 브라우저별 compositionend 시점 차이를 덮는다. */
    root.addEventListener('compositionstart', function (e) {
      if (isSearchInput(e.target)) imeOn = true;
    }, true);
    root.addEventListener('compositionend', function (e) {
      if (!isSearchInput(e.target)) return;
      imeOn = false;
      onSearchInput(e.target);
    }, true);

    root.addEventListener('change', function (e) {
      var el = e.target;
      if (!el || !el.getAttribute) return;
      if (el.getAttribute('data-pcat')) {
        state.cat = el.value || 'all';
        render(root);
        return;
      }
      if (el.getAttribute('data-ptype')) {
        state.type = el.value || 'all';
        render(root);
        return;
      }
      if (el.getAttribute('data-awyear')) {
        state.awYear = el.value || 'all';
        render(root);
        return;
      }
      if (el.getAttribute('data-awkind')) {
        state.awKind = el.value || 'all';
        render(root);
        return;
      }
      if (state.tab === 'calc' && window.HubCalc) {
        window.HubCalc.onChange(root, el);
      }
    });
  }

  /* 통합 검색에서 고른 말로 공모 목록(state.q) 또는 자주 묻는 질문(state.faqQ)을 바로 걸러 보여 준다.
     tab : 'list'(기본) 또는 'faq' 등 연구과제 도우미 서브탭 키 */
  function setQuery(q, tab) {
    q = String(q == null ? '' : q);
    if (tab === 'faq') {
      state.tab = 'faq'; state.faqTag = 'all'; state.faqQ = q;
    } else if (!tab || tab === 'list') {
      state.tab = 'list'; state.cat = 'all'; state.type = 'all'; state.soon = false; state.nrf = false; state.moe = false; state.q = q;
    } else {
      if (['list', 'std', 'step', 'awards', 'calc', 'faq'].indexOf(tab) >= 0 && !tabHidden(tab)) state.tab = tab;
      else state.tab = 'list';
    }
    if (rootEl) render(rootEl);
  }

  return {
    render: render,
    bind: bind,
    /* 다른 화면(홈·예전 #/notices 주소)에서 서브탭을 지정해 불러올 때 쓴다.
       redraw=false 이면 다음 render에서 그 탭이 열린다. */
    setTab: function (key, redraw) {
      if (['list', 'std', 'step', 'awards', 'calc', 'faq'].indexOf(key) < 0) return false;
      if (tabHidden(key)) key = 'list';   /* 숨긴 탭으로 오면 공모 목록으로 */
      state.tab = key;
      if (redraw !== false && rootEl) render(rootEl);
      return true;
    },
    setQuery: setQuery,
    currentTab: function () { return state.tab; }
  };
})();
