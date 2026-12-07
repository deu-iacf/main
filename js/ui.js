/* =========================================================
   산학협력단 WORKSPACE — 공통 화면 도우미
   ---------------------------------------------------------
   · 목록·필터·관리자 입력 창·안내 창 등 메뉴가 함께 쓰는 조각
   ========================================================= */
window.HubUI = (function () {
  'use strict';

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function attr(s) { return esc(s); }

  /* ---------------- 토스트 ---------------- */
  var toastTimer = null;
  function toast(msg) {
    var t = $('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('on'); }, 3200);
  }

  /* ---------------- 안내 창 ---------------- */
  function info(title, bodyHtml) {
    var m = $('infoModal');
    if (!m) return;
    var t = $('infoTitle'), b = $('infoBody');
    if (t) t.textContent = title || '안내';
    if (b) b.innerHTML = bodyHtml || '';
    m.classList.add('on');
    m.setAttribute('aria-hidden', 'false');
  }

  /* ---------------- 함께 쓰는 모달(입력·확인) ---------------- */
  function modalHost() {
    var host = $('uiModal');
    if (host) return host;
    host = document.createElement('div');
    host.className = 'modal';
    host.id = 'uiModal';
    host.setAttribute('role', 'dialog');
    host.setAttribute('aria-modal', 'true');
    host.innerHTML = '<div class="sheet" id="uiSheet"></div>';
    document.body.appendChild(host);
    host.addEventListener('click', function (e) {
      if (e.target === host) closeModal(null);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && host.classList.contains('on')) closeModal(null);
    });
    return host;
  }
  var modalResolve = null;
  function closeModal(value) {
    var host = $('uiModal');
    if (host) { host.classList.remove('on'); host.setAttribute('aria-hidden', 'true'); }
    var r = modalResolve;
    modalResolve = null;
    if (r) r(value);
  }
  function openModal(html, onMount) {
    var host = modalHost();
    var sheet = $('uiSheet');
    sheet.innerHTML = '<button class="xBtn" type="button" data-ui="close" aria-label="닫기">✕</button>' + html;
    host.classList.add('on');
    host.setAttribute('aria-hidden', 'false');
    sheet.querySelectorAll('[data-ui="close"]').forEach(function (b) {
      b.addEventListener('click', function () { closeModal(null); });
    });
    if (typeof onMount === 'function') onMount(sheet);
    return new Promise(function (resolve) { modalResolve = resolve; });
  }

  /* 확인 창 → Promise<boolean> */
  function confirm(title, message, okLabel) {
    return openModal(
      '<h2>' + esc(title) + '</h2>' +
      '<p class="sheetSub">' + esc(message) + '</p>' +
      '<div class="actions">' +
      '<button class="btn ghost" type="button" data-ui="no">취소</button>' +
      '<button class="btn danger" type="button" data-ui="yes">' + esc(okLabel || '삭제') + '</button>' +
      '</div>',
      function (sheet) {
        sheet.querySelector('[data-ui="no"]').addEventListener('click', function () { closeModal(false); });
        sheet.querySelector('[data-ui="yes"]').addEventListener('click', function () { closeModal(true); });
      }
    );
  }

  /* 입력 창
     fields: [{key,label,type,required,options,placeholder,hint,rows}] */
  function form(title, sub, fields, values, submitLabel) {
    var v = values || {};
    var rows = [];
    for (var i = 0; i < fields.length; i++) {
      var f = fields[i];
      var val = v[f.key] == null ? '' : v[f.key];
      var id = 'uf_' + f.key;
      var input;
      if (f.type === 'textarea') {
        input = '<textarea id="' + id + '" data-key="' + attr(f.key) + '" rows="' + (f.rows || 3) + '" placeholder="' + attr(f.placeholder || '') + '">' + esc(val) + '</textarea>';
      } else if (f.type === 'select') {
        var opts = ['<option value="">선택</option>'];
        for (var j = 0; j < (f.options || []).length; j++) {
          var o = f.options[j];
          var ov = typeof o === 'string' ? o : o.value;
          var ol = typeof o === 'string' ? o : o.label;
          opts.push('<option value="' + attr(ov) + '"' + (String(val) === String(ov) ? ' selected' : '') + '>' + esc(ol) + '</option>');
        }
        input = '<select id="' + id + '" data-key="' + attr(f.key) + '">' + opts.join('') + '</select>';
      } else {
        input = '<input id="' + id + '" data-key="' + attr(f.key) + '" type="' + attr(f.type || 'text') + '" value="' + attr(val) + '" placeholder="' + attr(f.placeholder || '') + '"' +
          (f.type === 'number' ? ' inputmode="numeric"' : '') + '>';
      }
      rows.push(
        '<div class="fld">' +
        '<label for="' + id + '">' + esc(f.label) + (f.required ? ' <span class="req">*</span>' : '') + '</label>' +
        input +
        (f.hint ? '<p class="fhint">' + esc(f.hint) + '</p>' : '') +
        '</div>'
      );
    }
    var html = '<h2>' + esc(title) + '</h2>' +
      (sub ? '<p class="sheetSub">' + esc(sub) + '</p>' : '') +
      '<div class="formGrid">' + rows.join('') + '</div>' +
      '<p class="fErr" id="uiErr" role="alert"></p>' +
      '<div class="actions">' +
      '<button class="btn ghost" type="button" data-ui="cancel">취소</button>' +
      '<button class="btn primary" type="button" data-ui="save">' + esc(submitLabel || '저장') + '</button>' +
      '</div>';

    return openModal(html, function (sheet) {
      var err = sheet.querySelector('#uiErr');
      sheet.querySelector('[data-ui="cancel"]').addEventListener('click', function () { closeModal(null); });
      sheet.querySelector('[data-ui="save"]').addEventListener('click', function () {
        var out = {};
        var bad = null;
        for (var i = 0; i < fields.length; i++) {
          var f = fields[i];
          var el = sheet.querySelector('[data-key="' + f.key + '"]');
          var val = el ? String(el.value || '').trim() : '';
          if (f.required && !val) { bad = f.label + '을(를) 입력해 주세요.'; break; }
          out[f.key] = val;
        }
        if (bad) {
          err.textContent = bad;
          err.className = 'fErr on';
          return;
        }
        closeModal(out);
      });
      var first = sheet.querySelector('input,select,textarea');
      if (first) { try { first.focus(); } catch (e) {} }
    });
  }

  /* ---------------- 복사 ---------------- */
  function copy(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return copyFallback(text); });
    }
    return Promise.resolve(copyFallback(text));
  }
  function copyFallback(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }

  /* ---------------- 작은 조각 ---------------- */
  function ddayChip(dateStr) {
    var n = window.HubStore.dday(dateStr);
    if (n == null) return '';
    var cls = n < 0 ? 'past' : (n <= 3 ? 'hot' : (n <= 14 ? 'soon' : 'far'));
    return '<span class="dday ' + cls + '">' + esc(window.HubStore.ddayLabel(dateStr)) + '</span>';
  }

  function empty(icon, title, sub) {
    return '<div class="emptyBox"><span aria-hidden="true">' + esc(icon || '📭') + '</span>' +
      '<b>' + esc(title || '자료가 없습니다') + '</b>' +
      (sub ? '<p>' + esc(sub) + '</p>' : '') + '</div>';
  }

  function banner(kind, html) {
    return '<div class="banner ' + esc(kind || 'note') + '">' + html + '</div>';
  }

  function adminBox(title, help, bodyHtml) {
    return '<section class="adminBox">' +
      '<div class="adminBoxHead"><h3>' + esc(title) + '</h3>' + (help ? '<p>' + esc(help) + '</p>' : '') + '</div>' +
      bodyHtml +
      '</section>';
  }

  function loginAsk() {
    return '<div class="loginAsk"><span aria-hidden="true">🔐</span>' +
      '<p><b>로그인</b>하면 이용할 수 있습니다. @g.deu.ac.kr 계정 또는 체험용 전환으로 들어와 주세요.</p>' +
      '<button class="btn sm primary" type="button" data-act="login">로그인</button></div>';
  }

  /* 필터 줄 : chips = [{key,label,count}] */
  function filterBar(chips, active, search, placeholder, extraHtml) {
    var out = ['<div class="filterBar" role="group" aria-label="필터">'];
    for (var i = 0; i < chips.length; i++) {
      var c = chips[i];
      out.push('<button type="button" class="fChip' + (c.key === active ? ' on' : '') + '" data-filter="' + attr(c.key) + '">' +
        esc(c.label) + (c.count != null ? '<i>' + c.count + '</i>' : '') + '</button>');
    }
    out.push('<span class="spacer"></span>');
    out.push('<label class="searchBox"><span aria-hidden="true">🔎</span>' +
      '<input type="search" data-search="1" value="' + attr(search || '') + '" placeholder="' + attr(placeholder || '검색') + '" aria-label="검색"></label>');
    out.push('</div>');
    if (extraHtml) out.push(extraHtml);
    return out.join('');
  }

  return {
    $: $,
    esc: esc,
    toast: toast,
    info: info,
    openModal: openModal,
    closeModal: closeModal,
    confirm: confirm,
    form: form,
    copy: copy,
    ddayChip: ddayChip,
    empty: empty,
    banner: banner,
    adminBox: adminBox,
    loginAsk: loginAsk,
    filterBar: filterBar
  };
})();
