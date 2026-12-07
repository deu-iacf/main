/* =========================================================
   산학협력단 WORKSPACE — 구글 드라이브(Apps Script) 연결
   ---------------------------------------------------------
   · 주소는 화면에서 넣은 값(localStorage) > config.js 의 API_URL 순서
   · GET  : ?action=ping / ?action=loadRooms
   · POST : JSON 본문을 text/plain 으로 보내 CORS 사전요청을 피한다
            createBooking / updateBooking / updateBookingStatus /
            deleteBooking / saveRoomConfig
   ========================================================= */
window.HubApi = (function () {
  'use strict';

  var API_KEY = 'webhub:apiUrl';   /* 워크스페이스 설정·룰렛과 같은 키 */

  function cfg() { return (window.WEB_HUB_CONFIG || {}); }
  function trim(v) { return String(v == null ? '' : v).trim(); }

  function readUrl() {
    try {
      var v = localStorage.getItem(API_KEY);
      if (v != null) return trim(v);
    } catch (e) {}
    var c = cfg();
    return typeof c.API_URL === 'string' ? trim(c.API_URL) : '';
  }
  function setUrl(u) {
    try { localStorage.setItem(API_KEY, trim(u)); } catch (e) {}
  }
  function clearUrl() {
    try { localStorage.removeItem(API_KEY); } catch (e) {}
  }
  function looksLikeUrl(u) {
    return /^https?:\/\/\S+$/i.test(trim(u));
  }

  /* params 가 있으면 GET, payload 가 있으면 POST */
  function request(params, payload, timeoutMs, urlOverride) {
    return new Promise(function (resolve, reject) {
      var base = trim(urlOverride != null ? urlOverride : readUrl());
      if (!base) { reject(new Error('연결 주소가 없습니다.')); return; }
      if (!looksLikeUrl(base)) { reject(new Error('주소 형식이 올바르지 않습니다.')); return; }

      var idToken = '';
      try { idToken = (window.HubAuth && window.HubAuth.googleIdToken) ? window.HubAuth.googleIdToken() : ''; } catch (e) { idToken = ''; }

      var url = base, opt;
      if (payload) {
        opt = {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(idToken ? (function () { var o = {}; for (var k in payload) if (Object.prototype.hasOwnProperty.call(payload, k)) o[k] = payload[k]; o.idToken = idToken; return o; })() : payload),
          redirect: 'follow',
          cache: 'no-store'
        };
      } else {
        var sep = url.indexOf('?') >= 0 ? '&' : '?';
        var parts = [];
        params = params || {};
        for (var k in params) {
          if (Object.prototype.hasOwnProperty.call(params, k)) {
            parts.push(encodeURIComponent(k) + '=' + encodeURIComponent(params[k]));
          }
        }
        if (idToken) parts.push('id_token=' + encodeURIComponent(idToken));
        url = url + sep + parts.join('&');
        opt = { method: 'GET', cache: 'no-store' };
      }

      var done = false, ctl = null;
      try { if (window.AbortController) ctl = new AbortController(); } catch (e) {}
      if (ctl) opt.signal = ctl.signal;

      var timer = setTimeout(function () {
        if (done) return;
        done = true;
        try { if (ctl) ctl.abort(); } catch (e) {}
        reject(new Error('응답이 없습니다. 연결 상태를 확인하세요.'));
      }, timeoutMs || 12000);

      fetch(url, opt).then(function (r) {
        return r.text().then(function (t) { return { ok: r.ok, text: t }; });
      }).then(function (o) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        var data = null;
        try { data = JSON.parse(o.text); } catch (e) {}
        if (!data || typeof data !== 'object') {
          reject(new Error('구글 시트가 아닌 응답입니다. 배포 주소를 확인하세요.'));
          return;
        }
        resolve(data);
      }).catch(function (err) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        reject(err instanceof Error ? err : new Error('연결하지 못했습니다.'));
      });
    });
  }

  function get(action, extra, timeoutMs, urlOverride) {
    var p = { action: action };
    if (extra) {
      for (var k in extra) {
        if (Object.prototype.hasOwnProperty.call(extra, k)) p[k] = extra[k];
      }
    }
    return request(p, null, timeoutMs, urlOverride);
  }
  function post(payload, timeoutMs) {
    return request(null, payload, timeoutMs);
  }

  return {
    API_KEY: API_KEY,
    readUrl: readUrl,
    setUrl: setUrl,
    clearUrl: clearUrl,
    looksLikeUrl: looksLikeUrl,
    request: request,
    get: get,
    post: post,
    ping: function (url) { return get('ping', null, 9000, url); },
    loadRooms: function () { return get('loadRooms', null, 14000); },
    createBooking: function (booking) { return post({ action: 'createBooking', booking: booking }, 14000); },
    updateBooking: function (booking) { return post({ action: 'updateBooking', booking: booking }, 14000); },
    updateBookingStatus: function (id, status, by) {
      return post({ action: 'updateBookingStatus', id: id, status: status, by: by || '' }, 14000);
    },
    deleteBooking: function (id) { return post({ action: 'deleteBooking', id: id }, 14000); },
    saveRoomConfig: function (room) { return post({ action: 'saveRoomConfig', room: room }, 14000); },
    loadData: function (collection) { return get('loadData', { collection: collection }, 16000); },
    saveRecord: function (collection, record) { return post({ action: 'saveRecord', collection: collection, record: record }, 14000); },
    deleteRecord: function (collection, id) { return post({ action: 'deleteRecord', collection: collection, id: id }, 14000); }
  };
})();
