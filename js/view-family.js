/* =========================================================
   가족회사 — 가입 안내·등급별 혜택 · 협약 기업 검색
   ========================================================= */
window.HubViews = window.HubViews || {};

window.HubViews.family = (function () {
  'use strict';

  var U = window.HubUI;
  var S = window.HubStore;

  var state = { sector: 'all', grade: 'all', q: '' };
  var SECTORS = ['기계·부품', '전기·전자', 'IT·SW', '바이오·의료', '식품·가공', '건설·환경', '기타'];
  var GRADES = ['기본', 'Silver', 'Gold', 'Platinum'];

  function benefits() {
    var rows = [
      ['기술지도(애로기술)', '지원', '1회 무료', '3회 무료', '5회 무료'],
      ['공용장비 활용', '지원', '30~50% 할인', '30~50% 할인', '30~50% 할인'],
      ['산학공동기술개발과제', '지원', '가산점', '가산점', '가산점'],
      ['재직자 교육', '지원', '교육비 협의 지원', '교육비 협의 지원', '교육비 협의 지원'],
      ['상품화지원 프로그램', '지원', '가산점', '가산점', '가산점'],
      ['산학협의체(교류회)', '', '지원', '지원', '지원'],
      ['교수 매칭', '', '', '지원', '지원'],
      ['기업홍보', '', '', '지원', '지원'],
      ['국가과제 참여 상담', '', '', '', '지원']
    ];
    var html = ['<div class="tableWrap"><table class="benefitTable"><thead><tr>' +
      '<th>항목</th><th>기본<br><small>무료</small></th><th>Silver<br><small>100만 원</small></th>' +
      '<th>Gold<br><small>300만 원</small></th><th>Platinum<br><small>500만 원 이상</small></th></tr></thead><tbody>'];
    for (var i = 0; i < rows.length; i++) {
      html.push('<tr><th scope="row">' + U.esc(rows[i][0]) + '</th>' +
        '<td>' + U.esc(rows[i][1]) + '</td><td>' + U.esc(rows[i][2]) + '</td>' +
        '<td>' + U.esc(rows[i][3]) + '</td><td>' + U.esc(rows[i][4]) + '</td></tr>');
    }
    html.push('</tbody></table></div>' +
      '<p class="tableNote">출처: 동의대학교 산학협력단 가족회사 안내(2026). 등급·혜택은 협약 시점에 따라 달라질 수 있으니 신청 전 담당자에게 확인하세요.</p>');
    return html.join('');
  }

  function filtered() {
    var q = state.q.trim().toLowerCase();
    return S.list('companies').filter(function (c) {
      if (state.sector !== 'all' && c.sector !== state.sector) return false;
      if (state.grade !== 'all' && c.grade !== state.grade) return false;
      if (q) {
        var hay = ([c.name, c.sector, c.grade, c.contact, (c.tags || []).join(' '), c.note].join(' ')).toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    }).sort(function (a, b) {
      var order = { Platinum: 0, Gold: 1, Silver: 2, '기본': 3 };
      return (order[a.grade] == null ? 9 : order[a.grade]) - (order[b.grade] == null ? 9 : order[b.grade]);
    });
  }

  function companyList(admin) {
    var list = filtered();
    var chips = [{ key: 'all', label: '전체 업종', count: S.list('companies').length }];
    for (var i = 0; i < SECTORS.length; i++) {
      var sec = SECTORS[i];
      var n = S.list('companies').filter(function (c) { return c.sector === sec; }).length;
      if (n) chips.push({ key: sec, label: sec, count: n });
    }
    var rows = [];
    for (var j = 0; j < list.length; j++) {
      var c = list[j];
      var tags = (c.tags || []).map(function (t) { return '<span class="appTag">' + U.esc(t) + '</span>'; }).join('');
      rows.push('<article class="coRow">' +
        '<div class="coGrade g-' + U.esc(c.grade || '기본') + '">' + U.esc(c.grade || '기본') + '</div>' +
        '<div class="coMain">' +
        '<h3>' + U.esc(c.name) + (c.sample ? ' <span class="sampleTag">예시</span>' : '') + '</h3>' +
        '<p class="coMeta">' + U.esc(c.sector || '업종 미지정') + (c.since ? ' · ' + U.esc(c.since) + '년 협약' : '') +
        (c.contact ? ' · ' + U.esc(c.contact) : '') + '</p>' +
        '<p class="coContact">' + (c.phone ? '<a href="tel:' + U.esc(c.phone) + '">' + U.esc(c.phone) + '</a>' : '') +
        (c.email ? ' · <a href="mailto:' + U.esc(c.email) + '">' + U.esc(c.email) + '</a>' : '') + '</p>' +
        (tags ? '<div class="appTags">' + tags + '</div>' : '') +
        (c.note ? '<p class="coNote">' + U.esc(c.note) + '</p>' : '') +
        '</div>' +
        (admin ? '<div class="rowBtns"><button class="miniBtn" type="button" data-edit="' + U.esc(c.id) + '">수정</button>' +
          '<button class="miniBtn danger" type="button" data-del="' + U.esc(c.id) + '">삭제</button></div>' : '') +
        '</article>');
    }
    if (!rows.length) rows.push(U.empty('🤝', '조건에 맞는 기업이 없습니다', '업종 필터를 풀거나 검색어를 줄여 보세요.'));

    var gradeChips = ['<button type="button" class="fChip mini' + (state.grade === 'all' ? ' on' : '') + '" data-grade="all">등급 전체</button>'];
    for (var k = 0; k < GRADES.length; k++) {
      gradeChips.push('<button type="button" class="fChip mini' + (state.grade === GRADES[k] ? ' on' : '') + '" data-grade="' + U.esc(GRADES[k]) + '">' + U.esc(GRADES[k]) + '</button>');
    }

    return U.filterBar(chips, state.sector, state.q, '기업명·업종 검색',
      '<div class="subFilters">' + gradeChips.join('') +
      (admin ? '<span class="spacer"></span><button class="btn sm primary" type="button" data-add="company">+ 가족회사 등록</button>' : '') + '</div>') +
      '<div class="coList">' + rows.join('') + '</div>';
  }

  function fields() {
    return [
      { key: 'name', label: '기업명', required: true },
      { key: 'sector', label: '업종', type: 'select', options: SECTORS, required: true },
      { key: 'grade', label: '회원 등급', type: 'select', options: GRADES, required: true },
      { key: 'since', label: '협약 연도', placeholder: '예: 2024' },
      { key: 'contact', label: '담당 부서·직위' },
      { key: 'phone', label: '전화', placeholder: '051-000-0000' },
      { key: 'email', label: '이메일', type: 'email' },
      { key: 'tags', label: '협력 분야', placeholder: '쉼표로 구분: 공동연구, 현장실습', hint: '쉼표로 나누어 적으면 태그로 표시됩니다.' },
      { key: 'note', label: '메모', type: 'textarea', rows: 2 }
    ];
  }
  function normalize(v) {
    if (!v) return v;
    v.tags = String(v.tags || '').split(',').map(function (t) { return t.trim(); }).filter(Boolean);
    v.sample = false;
    return v;
  }
  function addCompany() {
    U.form('가족회사 등록', '협약이 끝난 기업만 등록해 주세요.', fields(), {}, '등록').then(function (v) {
      if (!v) return;
      S.save('companies', normalize(v));
      U.toast('가족회사를 등록했습니다.');
      rerender();
    });
  }
  function editCompany(id) {
    var c = S.get('companies', id);
    if (!c) return;
    var v0 = {};
    for (var k in c) if (Object.prototype.hasOwnProperty.call(c, k)) v0[k] = c[k];
    v0.tags = (c.tags || []).join(', ');
    U.form('가족회사 수정', c.name, fields(), v0, '저장').then(function (v) {
      if (!v) return;
      v.id = id;
      S.save('companies', normalize(v));
      U.toast('수정했습니다.');
      rerender();
    });
  }
  function delCompany(id) {
    var c = S.get('companies', id);
    if (!c) return;
    U.confirm('가족회사 삭제', '“' + c.name + '”을(를) 목록에서 지웁니다.', '삭제').then(function (ok) {
      if (!ok) return;
      S.remove('companies', id);
      U.toast('삭제했습니다.');
      rerender();
    });
  }

  var rootEl = null;
  function rerender() { if (rootEl) render(rootEl); }

  function render(root) {
    rootEl = root;
    var admin = window.HubAuth.can('family');
    root.innerHTML =
      '<div class="pageHead">' +
      '<div class="pageHeadTop"><h1 class="pageTitle">가족회사</h1><p class="eyebrow">FAMILY COMPANY</p></div>' +
      '<p class="pageSub">동의대학교와 기술·인력·장비를 함께 쓰는 기업 네트워크입니다.</p></div>' +

      '<section class="card introCard">' +
      '<h2>가족회사(DEU-Enterprise Partnership Program)란</h2>' +
      '<p>우리 대학과 산업체가 기술·경영지도, 공동연구, 현장실습(인턴십), 연구장비 공동활용 등으로 ' +
      '지속적인 협력관계를 유지하는 산학협력 제도입니다. 가입하면 기업 요청(애로기술·기술이전·협약)과 ' +
      '대학 지원(공용장비·재직자교육·채용연계)을 함께 받을 수 있습니다.</p>' +
      '<div class="benefitGrid">' +
      '<div><span aria-hidden="true">🔬</span><b>공동연구</b><i>산학공동기술개발과제·기술이전</i></div>' +
      '<div><span aria-hidden="true">🧪</span><b>장비활용</b><i>공용장비 30~50% 할인</i></div>' +
      '<div><span aria-hidden="true">🎓</span><b>교육</b><i>재직자 교육·기술지도</i></div>' +
      '<div><span aria-hidden="true">🧑‍🎓</span><b>현장실습</b><i>인턴십·채용연계</i></div>' +
      '</div></section>' +

      '<section class="card benefitCard"><h2>등급별 혜택</h2>' + benefits() + '</section>' +

      '<section class="card stepsCard"><h2>협약 절차</h2>' +
      '<ol class="stepList">' +
      '<li><b>신청서·현황표 작성</b><span>기업 기본정보와 협력 희망 분야를 적습니다.</span></li>' +
      '<li><b>신청 접수</b><span>산학협력단(051-890-2405, 40284@deu.ac.kr)으로 제출합니다.</span></li>' +
      '<li><b>협약서 송부(2부)</b><span>대학에서 협약서를 보냅니다.</span></li>' +
      '<li><b>날인 후 1부 회송</b><span>기업이 서명·날인해 한 부를 돌려줍니다.</span></li>' +
      '<li><b>협약 완료·상호 협력</b><span>가족회사 명단 등록, 프로그램 안내가 시작됩니다.</span></li>' +
      '</ol>' +
      '<div class="ctaRow"><a class="btn primary" href="https://sanhak.deu.ac.kr/rnd/sub02_02.do" target="_blank" rel="noopener">가족회사 안내 원문 ↗</a>' +
      '<a class="btn ghost" href="https://rise.deu.ac.kr/portal/Page/Default.aspx" target="_blank" rel="noopener">기업지원포탈에서 신청 ↗</a></div>' +
      '</section>' +

      '<section class="homeSection"><div class="secHead"><h2>협약 기업</h2>' +
      '<p>업종·등급으로 찾아볼 수 있습니다. 표시된 예시 자료는 관리자 화면에서 실제 협약 기업으로 바꿔 주세요.</p></div>' +
      companyList(admin) + '</section>';
  }

  function bind(root) {
    root.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      var f = t.closest('[data-filter]');
      if (f) { state.sector = f.getAttribute('data-filter'); render(root); return; }
      var g = t.closest('[data-grade]');
      if (g) { state.grade = g.getAttribute('data-grade'); render(root); return; }
      if (t.closest('[data-add="company"]')) { addCompany(); return; }
      var ed = t.closest('[data-edit]');
      if (ed) { editCompany(ed.getAttribute('data-edit')); return; }
      var dl = t.closest('[data-del]');
      if (dl) { delCompany(dl.getAttribute('data-del')); return; }
    });
    root.addEventListener('input', function (e) {
      var el = e.target;
      if (el && el.getAttribute && el.getAttribute('data-search') === '1') {
        state.q = el.value;
        var pos = el.selectionStart;
        render(root);
        var again = root.querySelector('[data-search="1"]');
        if (again) { again.focus(); try { again.setSelectionRange(pos, pos); } catch (err) {} }
      }
    });
  }

  /* 통합 검색에서 고른 말로 바로 거르기 */
  function setQuery(q) {
    state.sector = 'all'; state.grade = 'all';
    state.q = String(q == null ? '' : q);
    if (rootEl) render(rootEl);
  }

  return { render: render, bind: bind, setQuery: setQuery };
})();
