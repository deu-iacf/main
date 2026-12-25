/* =========================================================
   서식·규정 — 산단 주요 규정·정산 서식 자료실
   ========================================================= */
window.HubViews = window.HubViews || {};

window.HubViews.forms = (function () {
  'use strict';

  var U = window.HubUI;
  var S = window.HubStore;

  var KINDS = ['규정', '지침', '서식', '매뉴얼'];
  var state = { kind: 'all', q: '' };

  function filtered() {
    var q = state.q.trim().toLowerCase();
    return S.list('forms').filter(function (f) {
      if (state.kind !== 'all' && f.kind !== state.kind) return false;
      if (q) {
        var hay = ([f.title, f.kind, f.team, f.note, f.version].join(' ')).toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    }).sort(function (a, b) {
      if (a.kind !== b.kind) {
        var order = { '규정': 0, '지침': 1, '매뉴얼': 2, '서식': 3 };
        return (order[a.kind] == null ? 9 : order[a.kind]) - (order[b.kind] == null ? 9 : order[b.kind]);
      }
      return String(b.updated || '') < String(a.updated || '') ? -1 : 1;
    });
  }

  function listHtml(admin) {
    var list = filtered();
    var all = S.list('forms');
    var chips = [{ key: 'all', label: '전체', count: all.length }];
    for (var i = 0; i < KINDS.length; i++) {
      var k = KINDS[i];
      chips.push({ key: k, label: k, count: all.filter(function (f) { return f.kind === k; }).length });
    }
    var rows = [];
    for (var j = 0; j < list.length; j++) {
      var f = list[j];
      rows.push('<article class="formRow">' +
        '<div class="formKind k-' + U.esc(f.kind) + '">' + U.esc(f.kind) + '</div>' +
        '<div class="formMain">' +
        '<h3>' + U.esc(f.title) + '</h3>' +
        '<p class="formMeta">' + U.esc(f.team || '산학협력단') +
        (f.version ? ' · ' + U.esc(f.version) : '') +
        (f.updated ? ' · ' + U.esc(S.dateLabel(f.updated)) + ' 갱신' : '') + '</p>' +
        (f.note ? '<p class="formNote">' + U.esc(f.note) + '</p>' : '') +
        '</div>' +
        '<div class="formSide">' +
        (f.link ? '<a class="btn sm primary" href="' + U.esc(f.link) + '" target="_blank" rel="noopener">열기 ↗</a>'
          : '<span class="btn sm ghost" aria-disabled="true">문의</span>') +
        (admin ? '<div class="rowBtns"><button class="miniBtn" type="button" data-edit="' + U.esc(f.id) + '">수정</button>' +
          '<button class="miniBtn danger" type="button" data-del="' + U.esc(f.id) + '">삭제</button></div>' : '') +
        '</div></article>');
    }
    if (!rows.length) rows.push(U.empty('📁', '조건에 맞는 자료가 없습니다', '검색어를 줄이거나 분류를 바꿔 보세요.'));

    return U.banner('note', '원문은 <b>산학협력단 자료실</b>에 있습니다. 링크가 없는 자료는 담당팀(산학기획 051-890-2401)에 문의하세요.') +
      '<div class="linkRow">' +
      '<a class="linkChip" href="https://www.deu.ac.kr/rnd/sub04_04.do" target="_blank" rel="noopener">📚 산학협력단 자료실</a>' +
      '<a class="linkChip" href="https://www.deu.ac.kr/www/rules.do" target="_blank" rel="noopener">⚖️ 학칙·규정</a>' +
      '<a class="linkChip" href="https://rise.deu.ac.kr/portal/Page/Default.aspx" target="_blank" rel="noopener">🏢 기업지원포탈</a>' +
      '<a class="linkChip" href="https://sanhak.deu.ac.kr/rnd/sub02_02.do" target="_blank" rel="noopener">🤝 가족회사 안내</a>' +
      '</div>' +
      U.filterBar(chips, state.kind, state.q, '규정·서식 검색',
        admin ? '<div class="subFilters"><span class="spacer"></span><button class="btn sm primary" type="button" data-add="form">+ 자료 등록</button></div>' : '') +
      '<div class="formList">' + rows.join('') + '</div>';
  }

  function fields() {
    return [
      { key: 'title', label: '자료명', required: true },
      { key: 'kind', label: '분류', type: 'select', options: KINDS, required: true },
      { key: 'team', label: '담당', placeholder: '예: 연구지원, 산학기획' },
      { key: 'version', label: '버전·시행일', placeholder: '예: 2025.08.01 시행' },
      { key: 'updated', label: '갱신일', type: 'date' },
      { key: 'link', label: '링크', type: 'url', placeholder: 'https://' },
      { key: 'note', label: '메모', type: 'textarea', rows: 2 }
    ];
  }
  function addForm() {
    U.form('자료 등록', '규정·지침·서식·매뉴얼을 자료실에 올립니다.', fields(), {}, '등록').then(function (v) {
      if (!v) return;
      S.save('forms', v);
      U.toast('자료를 등록했습니다.');
      rerender();
    });
  }
  function editForm(id) {
    var f = S.get('forms', id);
    if (!f) return;
    U.form('자료 수정', f.title, fields(), f, '저장').then(function (v) {
      if (!v) return;
      v.id = id;
      S.save('forms', v);
      U.toast('수정했습니다.');
      rerender();
    });
  }
  function delForm(id) {
    var f = S.get('forms', id);
    if (!f) return;
    U.confirm('자료 삭제', '“' + f.title + '”을(를) 목록에서 지웁니다.', '삭제').then(function (ok) {
      if (!ok) return;
      S.remove('forms', id);
      U.toast('삭제했습니다.');
      rerender();
    });
  }

  var rootEl = null;
  function rerender() { if (rootEl) render(rootEl); }

  function render(root) {
    rootEl = root;
    var admin = window.HubAuth.can('forms');
    root.innerHTML =
      '<div class="pageHead">' +
      '<div class="pageHeadTop"><h1 class="pageTitle">서식·규정</h1><p class="eyebrow">FORMS &amp; RULES</p></div>' +
      '<p class="pageSub">연구비·정산·입찰·가족회사 서식을 한곳에서 찾습니다.</p></div>' +
      listHtml(admin);
  }

  function bind(root) {
    root.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      var f = t.closest('[data-filter]');
      if (f) { state.kind = f.getAttribute('data-filter'); render(root); return; }
      if (t.closest('[data-add="form"]')) { addForm(); return; }
      var ed = t.closest('[data-edit]');
      if (ed) { editForm(ed.getAttribute('data-edit')); return; }
      var dl = t.closest('[data-del]');
      if (dl) { delForm(dl.getAttribute('data-del')); return; }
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
    state.kind = 'all';
    state.q = String(q == null ? '' : q);
    if (rootEl) render(rootEl);
  }

  return { render: render, bind: bind, setQuery: setQuery };
})();
