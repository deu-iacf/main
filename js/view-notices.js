/* =========================================================
   공지·일정 — 산단 공지 · D-Day 일정 · FAQ
   ========================================================= */
window.HubViews = window.HubViews || {};

window.HubViews.notices = (function () {
  'use strict';

  var U = window.HubUI;
  var S = window.HubStore;

  /* q : 검색어(화면 조건) — 새로고침해도 그대로 유지합니다.
     busy : 조회 중, syncAt : 마지막 조회 시각, mode : cloud | local | offline */
  var state = { q: '', busy: false, syncAt: '', mode: '' };

  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function clock() {
    var d = new Date();
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds());
  }
  /* 구글 시트(Apps Script)를 실제로 조회할 수 있는 상태인지 */
  function cloudOn() {
    try {
      if (!window.HubApi || !window.HubApi.readUrl()) return false;
      if (window.HubAuth && window.HubAuth.canUseCloud && !window.HubAuth.canUseCloud()) return false;
      return true;
    } catch (e) { return false; }
  }
  function spinner() { return '<span class="ntSpin" aria-hidden="true"></span>'; }

  function syncLabel() {
    if (state.busy) return '<span class="noticeSync busy" role="status">' + spinner() + '불러오는 중…</span>';
    if (!state.syncAt) return '<span class="noticeSync local" role="status">기본 조회 전</span>';
    if (state.mode === 'cloud') return '<span class="noticeSync cloud" role="status">☁️ 구글 시트에서 조회 · ' + U.esc(state.syncAt) + '</span>';
    if (state.mode === 'offline') return '<span class="noticeSync error" role="status">⚠️ 시트에 연결하지 못해 브라우저 자료로 표시 · ' + U.esc(state.syncAt) + '</span>';
    return '<span class="noticeSync local" role="status">💾 이 브라우저 자료로 조회 · ' + U.esc(state.syncAt) + '</span>';
  }

  function headHtml() {
    return '<div class="pageHead noticeHead">' +
      '<div class="noticeHeadMain">' +
      '<p class="eyebrow">NOTICE</p><h1 class="pageTitle">공지·일정</h1>' +
      '<p class="pageSub">산단 공통 공지, 마감 일정, 자주 묻는 질문을 모았습니다.</p></div>' +
      '<div class="noticeHeadTools">' +
      '<button class="btn sm ghost refreshBtn" type="button" data-refresh="1" title="지금 화면의 검색 조건 그대로 다시 조회합니다"' +
      (state.busy ? ' disabled aria-busy="true"' : '') + '>' +
      (state.busy ? spinner() + '불러오는 중…' : '<span class="ntIco" aria-hidden="true">🔄</span> 새로고침') +
      '</button>' + syncLabel() + '</div></div>';
  }

  function schedules() {
    return S.list('notices').filter(function (n) { return n.kind === '일정' && n.date; })
      .sort(function (a, b) {
        var da = S.dday(a.date), db = S.dday(b.date);
        if (da == null && db == null) return 0;
        if (da == null) return 1;
        if (db == null) return -1;
        var fa = da < 0 ? 1 : 0, fb = db < 0 ? 1 : 0;
        if (fa !== fb) return fa - fb;
        return da - db;
      });
  }

  function scheduleHtml() {
    var list = schedules();
    var rows = [];
    for (var i = 0; i < list.length; i++) {
      var n = list[i];
      var nDay = S.dday(n.date);
      var pass = nDay != null && nDay < 0;
      rows.push('<a class="ddayCard' + (pass ? ' past' : '') + '" href="' + U.esc(n.link || '#/notices') + '"' +
        (n.link ? ' target="_blank" rel="noopener"' : '') + '>' +
        '<span class="ddayTop">' + (pass ? '<span class="dday past">마감</span>' : U.ddayChip(n.date)) +
        (n.cat ? '<span class="tag c-' + U.esc(n.cat) + '">' + U.esc(n.cat) + '</span>' : '') +
        (n.type ? '<span class="tag t-' + U.esc(n.type) + '">' + U.esc(n.type) + '</span>' : '') +
        '<span class="ddayDate">' + U.esc(S.dateLabel(n.date)) + (n.time ? ' ' + U.esc(n.time) : '') + '</span></span>' +
        '<b>' + U.esc(n.title) + '</b>' +
        '<i>' + U.esc(n.team || '산학협력단') + '</i>' +
        '</a>');
    }
    if (!rows.length) rows.push(U.empty('🗓️', '등록된 일정이 없습니다', '관리자 화면에서 일정을 추가할 수 있습니다.'));
    return '<section class="homeSection"><div class="secHead"><h2>D-Day 마감 일정</h2>' +
      '<p>가까운 마감부터 보여 줍니다.</p></div><div class="ddayGrid">' + rows.join('') + '</div></section>';
  }

  function noticeHtml(admin) {
    var q = state.q.trim().toLowerCase();
    var list = S.list('notices').filter(function (n) { return n.kind !== '일정'; })
      .filter(function (n) {
        if (!q) return true;
        return (n.title + ' ' + (n.body || '') + ' ' + (n.team || '')).toLowerCase().indexOf(q) >= 0;
      })
      .sort(function (a, b) {
        if (!!b.pinned !== !!a.pinned) return b.pinned ? 1 : -1;
        return String(b.date || '') < String(a.date || '') ? -1 : 1;
      });
    var rows = [];
    for (var i = 0; i < list.length; i++) {
      var n = list[i];
      rows.push('<details class="noticeItem"' + (n.pinned ? ' open' : '') + '>' +
        '<summary>' +
        (n.pinned ? '<span class="pin" aria-label="고정">📌</span>' : '') +
        '<span class="noticeTitle">' + U.esc(n.title) + '</span>' +
        '<span class="noticeMeta">' + U.esc(n.team || '') + ' · ' + U.esc(n.date ? S.dateLabel(n.date) : '') + '</span>' +
        '</summary>' +
        '<div class="noticeBody">' +
        (n.body ? '<p>' + U.esc(n.body) + '</p>' : '') +
        '<div class="noticeLinks">' +
        (n.link ? '<a class="btn sm ghost" href="' + U.esc(n.link) + '" target="_blank" rel="noopener">원문 보기 ↗</a>' : '') +
        (admin ? '<button class="miniBtn" type="button" data-edit="' + U.esc(n.id) + '">수정</button>' +
          '<button class="miniBtn danger" type="button" data-del="' + U.esc(n.id) + '">삭제</button>' : '') +
        '</div></div></details>');
    }
    if (!rows.length) rows.push(U.empty('📢', '공지가 없습니다', '관리자 화면에서 첫 공지를 등록해 보세요.'));
    return '<section class="homeSection"><div class="secHead"><h2>산단 공지</h2><span class="count">' + list.length + '건</span>' +
      '<span class="spacer"></span>' +
      '<label class="searchBox compact"><span aria-hidden="true">🔎</span><input type="search" data-search="1" value="' + U.esc(state.q) + '" placeholder="공지 검색" aria-label="공지 검색"></label>' +
      (admin ? '<button class="btn sm primary" type="button" data-add="notice">+ 공지 등록</button>' : '') +
      '</div><div class="noticeList">' + rows.join('') + '</div></section>';
  }

  function faqHtml(admin) {
    var list = S.list('faqs');
    var rows = [];
    for (var i = 0; i < list.length; i++) {
      var f = list[i];
      rows.push('<details class="faqItem">' +
        '<summary><span class="q">Q</span><span>' + U.esc(f.q) + '</span>' +
        (f.tag ? '<span class="faqTag">' + U.esc(f.tag) + '</span>' : '') + '</summary>' +
        '<div class="faqBody"><p>' + U.esc(f.a) + '</p>' +
        (admin ? '<div class="rowBtns"><button class="miniBtn" type="button" data-fedit="' + U.esc(f.id) + '">수정</button>' +
          '<button class="miniBtn danger" type="button" data-fdel="' + U.esc(f.id) + '">삭제</button></div>' : '') +
        '</div></details>');
    }
    if (!rows.length) rows.push(U.empty('❓', '등록된 FAQ가 없습니다', ''));
    return '<section class="homeSection"><div class="secHead"><h2>자주 묻는 질문</h2><p>워크스페이스 사용법과 산단 실무 안내</p>' +
      '<span class="spacer"></span>' +
      (admin ? '<button class="btn sm primary" type="button" data-add="faq">+ FAQ 등록</button>' : '') +
      '</div><div class="faqList">' + rows.join('') + '</div></section>';
  }

  function noticeFields() {
    return [
      { key: 'title', label: '제목', required: true },
      { key: 'kind', label: '구분', type: 'select', options: ['공지', '일정'], required: true },
      { key: 'date', label: '날짜', type: 'date', required: true, hint: '일정은 이 날짜로 D-Day를 계산합니다.' },
      { key: 'time', label: '시각', placeholder: '예: 10:00' },
      { key: 'cat', label: '유형(일정)', type: 'select', options: ['', '과제', '사업', '채용', '입찰'], hint: 'D-Day 카드에 표시됩니다.' },
      { key: 'type', label: '기관(일정)', type: 'select', options: ['', '정부', '지자체', '교내', '민간'] },
      { key: 'team', label: '담당', placeholder: '예: 산학기획팀' },
      { key: 'link', label: '원문 링크', type: 'url', placeholder: 'https://' },
      { key: 'body', label: '내용', type: 'textarea', rows: 3 },
      { key: 'pinned', label: '상단 고정', type: 'select', options: [{ value: '', label: '일반' }, { value: '1', label: '고정' }] }
    ];
  }
  function addNotice() {
    U.form('공지·일정 등록', '', noticeFields(), { kind: '공지', date: S.todayStr() }, '등록').then(function (v) {
      if (!v) return;
      v.pinned = v.pinned === '1';
      S.save('notices', v);
      U.toast('등록했습니다.');
      rerender();
    });
  }
  function editNotice(id) {
    var n = S.get('notices', id);
    if (!n) return;
    var v0 = {};
    for (var k in n) if (Object.prototype.hasOwnProperty.call(n, k)) v0[k] = n[k];
    v0.pinned = n.pinned ? '1' : '';
    U.form('공지·일정 수정', n.title, noticeFields(), v0, '저장').then(function (v) {
      if (!v) return;
      v.id = id;
      v.pinned = v.pinned === '1';
      S.save('notices', v);
      U.toast('수정했습니다.');
      rerender();
    });
  }
  function delNotice(id) {
    var n = S.get('notices', id);
    if (!n) return;
    U.confirm('삭제', '“' + n.title + '”을(를) 지웁니다.', '삭제').then(function (ok) {
      if (!ok) return;
      S.remove('notices', id);
      U.toast('삭제했습니다.');
      rerender();
    });
  }
  function faqForm(title, sub, v) {
    return U.form(title, sub, [
      { key: 'q', label: '질문', required: true },
      { key: 'a', label: '답변', type: 'textarea', rows: 4, required: true },
      { key: 'tag', label: '분류', placeholder: '예: 회의실, 서식' }
    ], v || {}, '저장');
  }
  function addFaq() {
    faqForm('FAQ 등록', '').then(function (v) {
      if (!v) return;
      S.save('faqs', v);
      U.toast('FAQ를 등록했습니다.');
      rerender();
    });
  }
  function editFaq(id) {
    var f = S.get('faqs', id);
    if (!f) return;
    faqForm('FAQ 수정', '', f).then(function (v) {
      if (!v) return;
      v.id = id;
      S.save('faqs', v);
      U.toast('수정했습니다.');
      rerender();
    });
  }
  function delFaq(id) {
    U.confirm('FAQ 삭제', '이 질문을 지웁니다.', '삭제').then(function (ok) {
      if (!ok) return;
      S.remove('faqs', id);
      rerender();
    });
  }

  var rootEl = null;
  function rerender() { if (rootEl) paint(rootEl); }

  function paint(root) {
    rootEl = root;
    var admin = window.HubAuth.isAdmin();
    root.innerHTML = headHtml() + scheduleHtml() + noticeHtml(admin) + faqHtml(admin);
  }

  /* 같은 조건(state.q 그대로)으로 자료를 다시 읽어 목록을 다시 그립니다.
     구글 시트에 연결돼 있으면 최신 자료를 받아 오고,
     연결이 없으면(체험 모드·비로그인) 이 브라우저 자료로 다시 조회합니다. */
  function refresh(root, opts) {
    opts = opts || {};
    if (state.busy) return;
    state.busy = true;
    paint(root);
    var started = Date.now();
    var jobs = [];
    if (cloudOn()) {
      jobs.push(S.pullCloud('notices'));
      jobs.push(S.pullCloud('faqs'));
    }
    Promise.all(jobs).then(function (res) {
      var ok = false, failed = false;
      for (var i = 0; i < res.length; i++) {
        if (res[i] && res[i].ok) ok = true;
        else if (res[i] && res[i].reason === 'error') failed = true;
      }
      state.mode = ok ? 'cloud' : (jobs.length && failed ? 'offline' : 'local');
    }).catch(function () {
      state.mode = jobs.length ? 'offline' : 'local';
    }).then(function () {
      var wait = 320 - (Date.now() - started);
      setTimeout(function () {
        state.busy = false;
        state.syncAt = clock();
        paint(root);
        if (!opts.auto) {
          var all = S.list('notices'), noti = 0, sch = 0;
          for (var i = 0; i < all.length; i++) {
            if (all[i].kind === '일정' && all[i].date) sch++; else noti++;
          }
          U.toast('같은 조건으로 다시 조회했습니다 · 공지 ' + noti + '건 · 일정 ' + sch + '건');
        }
      }, wait > 0 ? wait : 0);
    });
  }

  /* 화면에 들어올 때 한 번 기본 조회 — 들어올 때마다 최신 상태로 맞춥니다. */
  var syncTimer = null;
  function autoQuery(root) {
    if (syncTimer) clearTimeout(syncTimer);
    syncTimer = setTimeout(function () {
      syncTimer = null;
      refresh(root, { auto: true });
    }, 40);
  }

  function render(root) {
    paint(root);
    autoQuery(root);
  }

  function bind(root) {
    root.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      if (t.closest('[data-refresh]')) { refresh(root); return; }
      if (t.closest('[data-add="notice"]')) { addNotice(); return; }
      if (t.closest('[data-add="faq"]')) { addFaq(); return; }
      var ed = t.closest('[data-edit]');
      if (ed) { editNotice(ed.getAttribute('data-edit')); return; }
      var dl = t.closest('[data-del]');
      if (dl) { delNotice(dl.getAttribute('data-del')); return; }
      var fe = t.closest('[data-fedit]');
      if (fe) { editFaq(fe.getAttribute('data-fedit')); return; }
      var fd = t.closest('[data-fdel]');
      if (fd) { delFaq(fd.getAttribute('data-fdel')); return; }
    });
    root.addEventListener('input', function (e) {
      var el = e.target;
      if (el && el.getAttribute && el.getAttribute('data-search') === '1') {
        state.q = el.value;
        var pos = el.selectionStart;
        paint(root);
        var again = root.querySelector('[data-search="1"]');
        if (again) { again.focus(); try { again.setSelectionRange(pos, pos); } catch (err) {} }
      }
    });
  }

  return { render: render, bind: bind };
})();
