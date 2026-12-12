/* =========================================================
   AI 앱스 — 워크스페이스 안의 업무 도구 카드
   ========================================================= */
window.HubViews = window.HubViews || {};

window.HubViews.apps = (function () {
  'use strict';

  var U = window.HubUI;
  var S = window.HubStore;

  function isWebMode() {
    try { return location.protocol === 'http:' || location.protocol === 'https:'; } catch (e) { return false; }
  }
  function appList() {
    var list = S.list('apps');
    if (!list.length) {
      var base = (window.WEB_HUB_CONFIG || {}).APPS || [];
      for (var i = 0; i < base.length; i++) S.save('apps', base[i]);
      list = S.list('apps');
    }
    return list;
  }

  function cardHtml(a, admin) {
    var tags = (a.tags || []).map(function (t) { return '<span class="appTag">' + U.esc(t) + '</span>'; }).join('');
    return '<article class="appCard2" data-app="' + U.esc(a.id) + '"' +
      (a.view ? ' data-view="' + U.esc(a.view) + '"' : '') +
      (a.url ? ' data-url="' + U.esc(a.url) + '"' : '') + '>' +
      '<div class="appTop">' +
      '<span class="appIcon" aria-hidden="true">' + U.esc(a.icon || '📄') + '</span>' +
      '<span class="appName">' + U.esc(a.name) + '</span>' +
      '<span class="appState ' + U.esc(a.badgeKind || 'ready') + '">' + U.esc(a.badge || '사용 가능') + '</span>' +
      '</div>' +
      '<p class="appDesc">' + U.esc(a.desc || '') + '</p>' +
      (tags ? '<div class="appTags">' + tags + '</div>' : '') +
      '<div class="appFoot"><span>' + (a.view ? '워크스페이스에서 열기' : '앱 열기') + '</span><span class="arrow" aria-hidden="true">→</span></div>' +
      (admin ? '<div class="appAdmin"><button class="miniBtn" type="button" data-edit="' + U.esc(a.id) + '">수정</button>' +
        '<button class="miniBtn danger" type="button" data-del="' + U.esc(a.id) + '">삭제</button></div>' : '') +
      '</article>';
  }

  function fields() {
    return [
      { key: 'name', label: '앱 이름', required: true },
      { key: 'icon', label: '아이콘(이모지)', placeholder: '예: 🧮', hint: '이모지 하나를 붙여 넣으세요.' },
      { key: 'desc', label: '설명', type: 'textarea', rows: 2, required: true },
      { key: 'url', label: '주소(URL)', placeholder: './apps/새앱/index.html 또는 https://', hint: '워크스페이스 화면과 연결하려면 아래 화면 키를 대신 채우세요.' },
      { key: 'view', label: '워크스페이스 화면 키', type: 'select', options: ['', 'home', 'projects', 'planning', 'family', 'rooms', 'meals', 'lunch', 'forms'] },
      { key: 'tags', label: '태그', placeholder: '쉼표로 구분: 계산, 자동화' }
    ];
  }
  function addApp() {
    U.form('AI 앱 추가', '새 업무 도구를 카드로 붙입니다.', fields(), { icon: '🧰' }, '추가').then(function (v) {
      if (!v) return;
      v.tags = String(v.tags || '').split(',').map(function (t) { return t.trim(); }).filter(Boolean);
      v.badge = '사용 가능';
      v.badgeKind = 'ready';
      if (!v.url && !v.view) v.view = 'home';
      S.save('apps', v);
      U.toast('앱 카드를 추가했습니다.');
      rerender();
    });
  }
  function editApp(id) {
    var a = S.get('apps', id);
    if (!a) return;
    var v0 = {};
    for (var k in a) if (Object.prototype.hasOwnProperty.call(a, k)) v0[k] = a[k];
    v0.tags = (a.tags || []).join(', ');
    U.form('AI 앱 수정', a.name, fields(), v0, '저장').then(function (v) {
      if (!v) return;
      v.id = id;
      v.tags = String(v.tags || '').split(',').map(function (t) { return t.trim(); }).filter(Boolean);
      v.badge = a.badge || '사용 가능';
      v.badgeKind = a.badgeKind || 'ready';
      S.save('apps', v);
      U.toast('수정했습니다.');
      rerender();
    });
  }
  function delApp(id) {
    var a = S.get('apps', id);
    if (!a) return;
    U.confirm('앱 카드 삭제', '“' + a.name + '” 카드를 목록에서 지웁니다. (앱 자체 파일은 그대로 남습니다)', '삭제').then(function (ok) {
      if (!ok) return;
      S.remove('apps', id);
      U.toast('삭제했습니다.');
      rerender();
    });
  }

  function openApp(el) {
    var view = el.getAttribute('data-view');
    var url = el.getAttribute('data-url');
    if (view) { window.HubNav.go(view); return; }
    if (!url) return;
    if (isWebMode()) { location.href = url; return; }
    U.info('앱은 새 화면에서 열립니다',
      '<p>이 앱은 별도 화면으로 만들어져 있습니다. 웹(GitHub Pages)에 올린 뒤에는 카드를 누르면 바로 열립니다.</p>' +
      '<p class="modalNote">미리보기(미니앱)에서는 아래 경로의 앱을 따로 열어 주세요: <b>' + U.esc(url) + '</b></p>');
  }

  var rootEl = null;
  function rerender() { if (rootEl) render(rootEl); }

  function render(root) {
    rootEl = root;
    var admin = window.HubAuth.isAdmin();
    var list = appList();
    var cards = [];
    for (var i = 0; i < list.length; i++) cards.push(cardHtml(list[i], admin));
    var cloud = window.HubApi && window.HubApi.readUrl();

    root.innerHTML =
      '<div class="pageHead"><p class="eyebrow">AI APPS</p><h1 class="pageTitle">AI 앱스</h1>' +
      '<p class="pageSub">산학협력단 업무에 쓰는 도구를 모았습니다. 카드를 눌러 여세요.</p></div>' +
      '<div class="appToolbar">' +
      '<span class="syncPill ' + (cloud ? 'cloud' : '') + '">' + (cloud ? '☁️ 드라이브 연결됨' : '💾 이 브라우저에 저장 중') + '</span>' +
      '<span class="spacer"></span>' +
      (admin ? '<button class="btn sm primary" type="button" data-add="app">+ 새 앱 추가</button>' : '') +
      '</div>' +
      '<div class="appGrid2">' + cards.join('') +
      (admin ? '<button class="appSlot2" type="button" data-add="app"><span class="plus" aria-hidden="true">+</span><b>새 앱 추가</b><span class="slotSub">이름·설명·주소를 넣으면 카드가 생깁니다.</span></button>' : '') +
      '</div>' +
      '<p class="fine">앱 목록은 관리자 화면에서 바꿀 수 있습니다. 구글 드라이브(Apps Script)를 연결하면 카드 목록도 시트에 저장되어 함께 봅니다.</p>';
  }

  function bind(root) {
    root.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      if (t.closest('[data-add="app"]')) { addApp(); return; }
      var ed = t.closest('[data-edit]');
      if (ed) { editApp(ed.getAttribute('data-edit')); return; }
      var dl = t.closest('[data-del]');
      if (dl) { delApp(dl.getAttribute('data-del')); return; }
      var card = t.closest('[data-app]');
      if (card) { openApp(card); }
    });
  }

  return { render: render, bind: bind };
})();
