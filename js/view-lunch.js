/* =========================================================
   오늘 점심 — 동의대역·서면 맛집 검색 + 랜덤 룰렛
   ========================================================= */
window.HubViews = window.HubViews || {};

window.HubViews.lunch = (function () {
  'use strict';

  var U = window.HubUI;
  var S = window.HubStore;

  var CATS = ['한식', '중식', '일식', '양식', '분식'];
  var AREAS = ['동의대역', '가야동', '서면', '개금동', '기타'];
  var state = { cat: 'all', area: 'all', q: '' };
  var rotation = 0;
  var spinning = false;

  function filtered() {
    var q = state.q.trim().toLowerCase();
    return S.list('restaurants').filter(function (r) {
      if (state.cat !== 'all' && r.category !== state.cat) return false;
      if (state.area !== 'all' && r.area !== state.area) return false;
      if (q) {
        var hay = (r.name + ' ' + r.menu + ' ' + r.address + ' ' + (r.note || '')).toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });
  }

  var COLORS = ['#1f5fd0', '#2a7fbf', '#0f7a4d', '#a9822c', '#b3261e', '#6a4fa3', '#0d6e7a', '#8a5a2b'];

  function wheelHtml(list) {
    var n = list.length;
    if (!n) return '';
    var seg = 360 / n;
    var stops = [];
    var labels = [];
    var showLabels = n <= 8;   /* 조각이 많으면 글자가 겹치므로 이름 없이 돌린다 */
    for (var i = 0; i < n; i++) {
      var c = COLORS[i % COLORS.length];
      stops.push(c + ' ' + (i * seg) + 'deg ' + ((i + 1) * seg) + 'deg');
      if (showLabels) {
        var mid = i * seg + seg / 2;
        labels.push('<span class="wheelLabel" style="transform:rotate(' + mid + 'deg)"><i>' + U.esc(String(list[i].name).slice(0, 10)) + '</i></span>');
      }
    }
    return '<div class="wheelWrap">' +
      '<div class="wheelPin" aria-hidden="true"></div>' +
      '<div class="wheel" id="lunchWheel" style="background:conic-gradient(' + stops.join(',') + ')">' +
      labels.join('') +
      '<span class="wheelHub" aria-hidden="true">🍚</span>' +
      '</div></div>';
  }

  function resultCard(name) {
    var el = document.getElementById('lunchResult');
    if (!el) return;
    if (!name) { el.innerHTML = '<p class="empty">룰렛을 돌리면 오늘의 한 곳을 골라 드립니다.</p>'; return; }
    var r = null;
    var list = S.list('restaurants');
    for (var i = 0; i < list.length; i++) if (list[i].name === name) r = list[i];
    if (!r) { el.innerHTML = ''; return; }
    el.innerHTML = '<div class="pickedCard">' +
      '<p class="pickedLabel">오늘의 점심</p>' +
      '<h2>' + U.esc(r.name) + '</h2>' +
      '<p class="pickedMeta"><span class="tag t-' + U.esc(r.category) + '">' + U.esc(r.category) + '</span> ' +
      U.esc(r.area) + ' · ' + U.esc(r.price || '') + ' · ' + U.esc(r.menu || '') + '</p>' +
      '<p class="pickedAddr">' + U.esc(r.address || '') + (r.phone ? ' · <a href="tel:' + U.esc(r.phone) + '">' + U.esc(r.phone) + '</a>' : '') + '</p>' +
      (r.note ? '<p class="pickedNote">' + U.esc(r.note) + '</p>' : '') +
      '</div>';
  }

  function cardRows(list, admin, logged) {
    var rows = [];
    for (var i = 0; i < list.length; i++) {
      var r = list[i];
      rows.push('<article class="foodRow">' +
        '<div class="foodCat c-' + U.esc(r.category) + '">' + U.esc(r.category) + '</div>' +
        '<div class="foodMain">' +
        '<h3>' + U.esc(r.name) + (r.sponsor ? ' <span class="sponsorTag">후원의 집</span>' : '') + '</h3>' +
        '<p class="foodMenu">' + U.esc(r.menu || '') + '</p>' +
        '<p class="foodMeta">' + U.esc(r.area) + ' · ' + U.esc(r.address || '') + ' · ' + U.esc(r.price || '') +
        (r.hours ? ' · ' + U.esc(r.hours) : '') + '</p>' +
        (r.note ? '<p class="foodNote">' + U.esc(r.note) + '</p>' : '') +
        '</div>' +
        '<div class="foodSide">' +
        (r.phone ? '<a class="btn sm ghost" href="tel:' + U.esc(r.phone) + '">전화</a>' : '') +
        (admin ? '<div class="rowBtns"><button class="miniBtn" type="button" data-edit="' + U.esc(r.id) + '">수정</button>' +
          '<button class="miniBtn danger" type="button" data-del="' + U.esc(r.id) + '">삭제</button></div>' : '') +
        '</div></article>');
    }
    if (!rows.length) rows.push(U.empty('🍽️', '조건에 맞는 맛집이 없습니다', '분류·지역 필터를 풀어 보세요.'));
    return rows.join('');
  }

  function fields() {
    return [
      { key: 'name', label: '가게 이름', required: true },
      { key: 'category', label: '분류', type: 'select', options: CATS, required: true },
      { key: 'area', label: '지역', type: 'select', options: AREAS, required: true },
      { key: 'menu', label: '대표 메뉴', placeholder: '예: 선지국밥 8,000원' },
      { key: 'price', label: '가격대', type: 'select', options: ['~1만', '1만~2만', '2만 이상'] },
      { key: 'address', label: '주소·위치' },
      { key: 'phone', label: '전화' },
      { key: 'hours', label: '영업시간', placeholder: '예: 11:00~20:00 (월 휴무)' },
      { key: 'note', label: '한 줄 메모', type: 'textarea', rows: 2 }
    ];
  }
  function addFood() {
    if (!window.HubAuth.current()) { U.toast('로그인 후 추천할 수 있습니다.'); return; }
    U.form('맛집 추천', '점심에 가 본 곳을 알려 주세요. 관리자가 확인하고 목록에 남깁니다.', fields(), {}, '추천').then(function (v) {
      if (!v) return;
      v.addedBy = (window.HubAuth.current() || {}).name || '';
      S.save('restaurants', v);
      U.toast('맛집을 추가했습니다.');
      rerender();
    });
  }
  function editFood(id) {
    var r = S.get('restaurants', id);
    if (!r) return;
    U.form('맛집 수정', r.name, fields(), r, '저장').then(function (v) {
      if (!v) return;
      v.id = id;
      v.sponsor = r.sponsor;
      S.save('restaurants', v);
      U.toast('수정했습니다.');
      rerender();
    });
  }
  function delFood(id) {
    var r = S.get('restaurants', id);
    if (!r) return;
    U.confirm('맛집 삭제', '“' + r.name + '”을(를) 목록에서 지웁니다.', '삭제').then(function (ok) {
      if (!ok) return;
      S.remove('restaurants', id);
      U.toast('삭제했습니다.');
      rerender();
    });
  }

  function spin() {
    if (spinning) return;
    var list = filtered();
    if (list.length < 2) { U.toast('룰렛을 돌리려면 맛집이 2곳 이상 필요합니다.'); return; }
    var wheel = document.getElementById('lunchWheel');
    if (!wheel) return;
    spinning = true;
    var idx = Math.floor(Math.random() * list.length);
    var seg = 360 / list.length;
    var mid = idx * seg + seg / 2;
    var target = 360 * 5 + (360 - mid);
    rotation += target;
    wheel.style.transition = 'transform 3.4s cubic-bezier(.17,.67,.16,1)';
    wheel.style.transform = 'rotate(' + rotation + 'deg)';
    var done = false;
    function finish() {
      if (done) return;
      done = true;
      spinning = false;
      resultCard(list[idx].name);
      U.toast('오늘의 점심: ' + list[idx].name);
    }
    wheel.addEventListener('transitionend', finish, { once: true });
    setTimeout(finish, 3800);
  }

  var rootEl = null;
  function rerender() { if (rootEl) render(rootEl); }

  function render(root) {
    rootEl = root;
    var admin = window.HubAuth.isAdmin();
    var logged = !!window.HubAuth.current();
    var list = filtered();
    var all = S.list('restaurants');
    var chips = [{ key: 'all', label: '전체', count: all.length }];
    for (var i = 0; i < CATS.length; i++) {
      var c = CATS[i];
      chips.push({ key: c, label: c, count: all.filter(function (r) { return r.category === c; }).length });
    }
    var areaChips = ['<button type="button" class="fChip mini' + (state.area === 'all' ? ' on' : '') + '" data-area="all">지역 전체</button>'];
    for (var j = 0; j < AREAS.length; j++) {
      areaChips.push('<button type="button" class="fChip mini' + (state.area === AREAS[j] ? ' on' : '') + '" data-area="' + U.esc(AREAS[j]) + '">' + U.esc(AREAS[j]) + '</button>');
    }

    root.innerHTML =
      '<div class="pageHead"><p class="eyebrow">LUNCH</p><h1 class="pageTitle">오늘 점심</h1>' +
      '<p class="pageSub">동의대역·가야동·서면 점심 후보를 골라 봅니다. 결정이 안 될 때는 룰렛을 돌려 보세요.</p></div>' +

      '<section class="lunchTop">' +
      '<div class="card rouletteCard">' +
      '<div class="rouletteHead"><h2>오늘 뭐 먹지?</h2><span class="count" id="poolCount">후보 ' + list.length + '곳</span></div>' +
      wheelHtml(list) +
      '<button class="btn primary block" type="button" data-spin="1">🎲 룰렛 돌리기</button>' +
      '<div id="lunchResult" class="lunchResult"><p class="empty">룰렛을 돌리면 오늘의 한 곳을 골라 드립니다.</p></div>' +
      '</div>' +
      '<div class="card lunchSide">' +
      '<h2>점심 고르는 요령</h2>' +
      '<ol class="previewSteps">' +
      '<li><b>시간이 없을 때</b><span>동의대역 5분 거리 국밥·분식</span></li>' +
      '<li><b>손님이 올 때</b><span>후원의 집 · 단체석 있는 가야정·냉수탕가든</span></li>' +
      '<li><b>가볍게</b><span>밀면·쌀국수·초밥</span></li>' +
      '<li><b>팀 회식</b><span>서면 고깃집·오리불고기</span></li>' +
      '</ol>' +
      '<p class="fine">전화번호·영업시간은 바뀔 수 있습니다. 방문 전에 가게에 확인해 주세요.</p>' +
      '</div></section>' +

      '<section class="homeSection"><div class="secHead"><h2>맛집 목록</h2><p>' + list.length + '곳</p>' +
      '<span class="spacer"></span>' +
      (logged ? '<button class="btn sm ghost" type="button" data-add="food">+ 맛집 추천</button>' : '') + '</div>' +
      U.filterBar(chips, state.cat, state.q, '가게·메뉴 검색', '<div class="subFilters">' + areaChips.join('') + '</div>') +
      '<div class="foodList">' + cardRows(list, admin, logged) + '</div></section>' +
      (logged ? '' : U.loginAsk());

    resultCard('');
  }

  function bind(root) {
    root.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      var f = t.closest('[data-filter]');
      if (f) { state.cat = f.getAttribute('data-filter'); render(root); return; }
      var a = t.closest('[data-area]');
      if (a) { state.area = a.getAttribute('data-area'); render(root); return; }
      if (t.closest('[data-spin]')) { spin(); return; }
      if (t.closest('[data-add="food"]')) { addFood(); return; }
      var ed = t.closest('[data-edit]');
      if (ed) { editFood(ed.getAttribute('data-edit')); return; }
      var dl = t.closest('[data-del]');
      if (dl) { delFood(dl.getAttribute('data-del')); return; }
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

  return { render: render, bind: bind };
})();
