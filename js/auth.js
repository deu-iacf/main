/* =========================================================
   산학협력단 WORKSPACE — 로그인·권한
   ---------------------------------------------------------
   · 구글 계정(g.deu.ac.kr) 로그인 : Google Identity Services 를 필요할 때
     동적으로 불러옵니다. (오프라인·미니앱에서 실패해도 화면은 그대로 동작)
   · 관리자 : ADMIN_EMAILS 의 계정, 또는 관리자 PIN
   · 체험용 전환 : 관리자 / 일반 교직원 / 외부 계정
   ========================================================= */
window.HubAuth = (function () {
  'use strict';

  var SESSION_KEY = 'hub:session';
  var DOMAIN_MESSAGE = '동의대(@g.deu.ac.kr) 계정만 이용할 수 있습니다.';

  var session = null;
  var listeners = [];
  var idToken = '';      /* 구글 로그인 때 받은 ID 토큰 — 저장하지 않고 이번 방문 동안만 씁니다 */
  var google = { state: 'idle', error: '' };   /* idle | loading | ready | failed */

  function cfg() {
    return (window.WEB_HUB_CONFIG || {});
  }
  function trim(v) { return String(v == null ? '' : v).trim(); }
  function lower(v) { return trim(v).toLowerCase(); }

  /* ---------- 이메일 판정 (화면 없이도 시험할 수 있는 순수 함수) ---------- */
  function domainOf(email) {
    var e = lower(email);
    var at = e.lastIndexOf('@');
    return at < 0 ? '' : e.slice(at + 1);
  }
  function domainAllowed(email) {
    var d = domainOf(email);
    if (!d) return false;
    var list = cfg().ALLOWED_DOMAINS || [];
    for (var i = 0; i < list.length; i++) {
      var a = lower(list[i]).replace(/^@/, '');
      if (a && (d === a || d.slice(-(a.length + 1)) === '.' + a)) return true;
    }
    return false;
  }
  function adminEmail(email) {
    var e = lower(email);
    if (!e) return false;
    var list = cfg().ADMIN_EMAILS || [];
    for (var i = 0; i < list.length; i++) {
      if (lower(list[i]) === e) return true;
    }
    return false;
  }

  /* ---------- 계정별 권한 (관리자 콘솔 > 권한 관리) ----------
     · 기본 관리자(config.ADMIN_EMAILS)는 언제나 모든 권한을 가집니다.
     · 그 밖의 @g.deu.ac.kr 계정은 관리자 콘솔에서 등록한 권한만 가집니다.
     · 권한 기록은 HubStore 'permissions' 자료에 저장됩니다(구글 시트 연결 시 함께).
       레코드 모양 : { id: 이메일, email, name, role: 'admin'|'user', perms: { rooms, projects, forms, planning, family, apps, notices } } */
  var PERM_KEYS = ['rooms', 'projects', 'forms', 'planning', 'family', 'apps', 'notices'];
  var PERM_LABEL = {
    rooms: '회의실 승인·호실 설정',
    projects: '공고·FAQ 관리',
    forms: '서식·규정 관리',
    planning: '기획·성과 관리',
    family: '가족회사 관리',
    apps: '앱 관리',
    notices: '공지·일정 관리'
  };

  function permAll(on) {
    var o = {};
    for (var i = 0; i < PERM_KEYS.length; i++) o[PERM_KEYS[i]] = !!on;
    return o;
  }
  function permRecords() {
    try {
      var st = window.HubStore;
      if (!st || typeof st.list !== 'function') return [];
      var l = st.list('permissions');
      return Array.isArray(l) ? l : [];
    } catch (e) { return []; }
  }
  function permRecord(email) {
    var e = lower(email);
    if (!e) return null;
    var l = permRecords();
    for (var i = 0; i < l.length; i++) {
      if (lower(l[i].email || l[i].id) === e) return l[i];
    }
    return null;
  }
  function roleOf(email) {
    var e = lower(email);
    if (!e) return '';
    if (adminEmail(e)) return 'admin';
    var r = permRecord(e);
    return (r && lower(r.role) === 'admin') ? 'admin' : 'user';
  }
  function permsOf(email) {
    var e = lower(email);
    if (!e) return permAll(false);
    if (roleOf(e) === 'admin') return permAll(true);
    var r = permRecord(e);
    var out = permAll(false);
    if (r && r.perms) {
      for (var k in r.perms) {
        if (!Object.prototype.hasOwnProperty.call(r.perms, k)) continue;
        if (PERM_KEYS.indexOf(k) >= 0) out[k] = !!r.perms[k];
      }
    }
    return out;
  }

  /* 어떤 계정으로 로그인할 수 있는지 결정한다.
     → { ok:true, role:'admin'|'user' } 또는 { ok:false, code:'domain'|'invalid', message } */
  function evaluate(email) {
    var e = lower(email);
    if (!e || e.indexOf('@') < 1 || e.indexOf('.') < 0) {
      return { ok: false, code: 'invalid', role: null, message: '이메일 주소를 확인할 수 없습니다.' };
    }
    if (adminEmail(e)) return { ok: true, role: 'admin', email: e };
    if (domainAllowed(e)) return { ok: true, role: 'user', email: e };
    return { ok: false, code: 'domain', role: null, email: e, message: DOMAIN_MESSAGE };
  }

  /* ---------- 세션 ---------- */
  function makeSession(profile, via) {
    var p = profile || {};
    var ev = evaluate(p.email);
    if (!ev.ok) return null;
    return {
      email: ev.email,
      name: trim(p.name) || ev.email.split('@')[0],
      picture: trim(p.picture),
      role: roleOf(ev.email),
      via: via || 'google',
      at: new Date().toISOString()
    };
  }

  function save(s) {
    session = s;
    try {
      if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s));
      else localStorage.removeItem(SESSION_KEY);
    } catch (e) { /* 저장할 수 없는 화면에서도 이번 방문 동안은 유지 */ }
  }

  function notify() {
    for (var i = 0; i < listeners.length; i++) {
      try { listeners[i](session); } catch (e) {}
    }
  }

  function load() {
    var raw = null;
    try { raw = localStorage.getItem(SESSION_KEY); } catch (e) { raw = null; }
    if (!raw) { session = null; return null; }
    var s = null;
    try { s = JSON.parse(raw); } catch (e) { s = null; }
    if (!s || !s.email) { save(null); return null; }
    /* 설정이 바뀌었을 수 있으니 지금 기준으로 다시 판정한다 */
    var again = makeSession({ email: s.email, name: s.name, picture: s.picture }, s.via);
    if (!again) { save(null); return null; }
    session = again;
    return session;
  }

  function current() { return session; }
  function isSignedIn() { return !!session; }
  /* 로그인하지 않은 상태에서는 관리자 기능을 열지 않는다.
     로그인한 계정도 ADMIN_EMAILS 이거나 관리자 콘솔에서 역할을 '관리자' 로 받은 경우만 관리자다. */
  function isAdmin() { return !!session && roleOf(session.email) === 'admin'; }
  /* 관리 영역별 권한 — 로그인하지 않으면 모두 false (조회만 가능) */
  function can(key) {
    if (!session) return false;
    var p = permsOf(session.email);
    return !!p[key];
  }
  function perms() { return permsOf(session ? session.email : ''); }
  /* 관리자가 권한을 바꿨을 때 이번 방문의 세션 역할을 다시 읽는다 */
  function refreshSession() {
    if (!session) return;
    var r = roleOf(session.email);
    if (r !== session.role) { session.role = r; notify(); }
  }
  function canUseCloud() { return !!(session && session.via === 'google' && idToken); }

  function signIn(profile, via, token) {
    if (token) idToken = String(token);
    var s = makeSession(profile, via);
    if (!s) {
      var ev = evaluate(profile && profile.email);
      return { ok: false, code: ev.code, message: ev.message };
    }
    save(s);
    notify();
    return { ok: true, session: s };
  }

  /* 체험용 전환 : admin | user | outsider */
  function demo(kind) {
    if (kind === 'admin') {
      return signIn({ email: 'jhwon@g.deu.ac.kr', name: '원진희 팀장' }, 'demo');
    }
    if (kind === 'user') {
      return signIn({ email: 'staff@g.deu.ac.kr', name: '체험 교직원' }, 'demo');
    }
    if (kind === 'outsider') {
      var ev = evaluate('guest@gmail.com');
      return { ok: false, code: ev.code, message: ev.message };
    }
    return { ok: false, code: 'invalid', message: '알 수 없는 체험 유형입니다.' };
  }

  function signInWithPin(pin) {
    var expect = trim(cfg().DEMO_ADMIN_PIN);
    if (!expect) return { ok: false, message: '관리자 PIN이 설정되어 있지 않습니다.' };
    if (trim(pin) !== expect) return { ok: false, message: '관리자 PIN이 맞지 않습니다.' };
    return signIn({ email: 'jhwon@g.deu.ac.kr', name: '원진희 팀장' }, 'pin');
  }

  function signOut() {
    save(null);
    idToken = '';
    notify();
  }

  function googleIdToken() { return idToken; }

  function onChange(fn) {
    if (typeof fn === 'function') listeners.push(fn);
    return function () {
      var i = listeners.indexOf(fn);
      if (i >= 0) listeners.splice(i, 1);
    };
  }

  /* ---------- 구글 로그인 (동적 로드) ---------- */
  var B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  function b64bytes(str) {
    var s = String(str || '').replace(/[^A-Za-z0-9+/=]/g, '');
    var out = [], i = 0;
    function idx(ch) { return ch === '' ? -1 : B64.indexOf(ch); }
    while (i < s.length) {
      var c1 = idx(s.charAt(i++));
      var c2 = idx(s.charAt(i++));
      var c3 = idx(s.charAt(i++));
      var c4 = idx(s.charAt(i++));
      if (c1 < 0 || c2 < 0) break;
      out.push((c1 << 2) | (c2 >> 4));
      if (c3 >= 0) out.push(((c2 & 15) << 4) | (c3 >> 2));
      if (c4 >= 0) out.push(((c3 & 3) << 6) | c4);
    }
    return out;
  }
  function utf8(bytes) {
    var out = '', i = 0;
    while (i < bytes.length) {
      var b = bytes[i++];
      if (b < 0x80) out += String.fromCharCode(b);
      else if (b < 0xE0) out += String.fromCharCode(((b & 0x1F) << 6) | (bytes[i++] & 0x3F));
      else if (b < 0xF0) out += String.fromCharCode(((b & 0x0F) << 12) | ((bytes[i++] & 0x3F) << 6) | (bytes[i++] & 0x3F));
      else {
        var cp = ((b & 0x07) << 18) | ((bytes[i++] & 0x3F) << 12) | ((bytes[i++] & 0x3F) << 6) | (bytes[i++] & 0x3F);
        cp -= 0x10000;
        out += String.fromCharCode(0xD800 + (cp >> 10), 0xDC00 + (cp & 0x3FF));
      }
    }
    return out;
  }

  function decodeJwt(token) {
    try {
      var parts = String(token || '').split('.');
      if (parts.length < 2) return null;
      var b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      return JSON.parse(utf8(b64bytes(b64)));
    } catch (e) { return null; }
  }

  function googleClientId() { return trim(cfg().GOOGLE_CLIENT_ID); }
  function googleState() { return google; }

  function loadGoogleScript(cb) {
    if (window.google && window.google.accounts && window.google.accounts.id) {
      google.state = 'ready';
      cb(null);
      return;
    }
    if (google.state === 'failed') { cb(new Error(google.error || '구글 로그인을 불러오지 못했습니다.')); return; }
    if (google.state === 'loading') {
      /* 이미 불러오는 중이면 잠시 뒤 다시 확인한다 */
      var tries = 0;
      var wait = setInterval(function () {
        tries++;
        if (window.google && window.google.accounts && window.google.accounts.id) {
          clearInterval(wait); google.state = 'ready'; cb(null);
        } else if (tries > 30) {
          clearInterval(wait); google.state = 'failed';
          google.error = '구글 로그인을 불러오지 못했습니다.';
          cb(new Error(google.error));
        }
      }, 200);
      return;
    }
    google.state = 'loading';
    var done = false;
    var timer = setTimeout(function () {
      if (done) return;
      done = true;
      google.state = 'failed';
      google.error = '네트워크가 막혀 있어 구글 로그인을 불러오지 못했습니다.';
      cb(new Error(google.error));
    }, 7000);

    var s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.defer = true;
    s.onload = function () {
      if (done) return;
      done = true;
      clearTimeout(timer);
      if (window.google && window.google.accounts && window.google.accounts.id) {
        google.state = 'ready';
        cb(null);
      } else {
        google.state = 'failed';
        google.error = '구글 로그인을 불러오지 못했습니다.';
        cb(new Error(google.error));
      }
    };
    s.onerror = function () {
      if (done) return;
      done = true;
      clearTimeout(timer);
      google.state = 'failed';
      google.error = '네트워크가 막혀 있어 구글 로그인을 불러오지 못했습니다.';
      cb(new Error(google.error));
    };
    document.head.appendChild(s);
  }

  /* 구글 버튼을 그린다. 성공하면 true, 설정이 없으면 false */
  function renderGoogleButton(box, handlers) {
    var h = handlers || {};
    var clientId = googleClientId();
    if (!clientId) return false;
    if (!box) return false;
    loadGoogleScript(function (err) {
      if (err) { if (h.onFail) h.onFail(err); return; }
      try {
        window.google.accounts.id.initialize({
          client_id: clientId,
          ux_mode: 'popup',
          auto_select: false,
          cancel_on_tap_outside: true,
          callback: function (resp) {
            var t = resp && (resp.credential || (resp.clientId && resp.credential));
            var p = decodeJwt(t);
            if (!p || !p.email) { if (h.onFail) h.onFail(new Error('구글 계정 정보를 읽지 못했습니다.')); return; }
            if (h.onProfile) h.onProfile({ email: p.email, name: p.name, picture: p.picture }, t);
          }
        });
        box.innerHTML = '';
        window.google.accounts.id.renderButton(box, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          text: 'signin_with',
          logo_alignment: 'left',
          locale: 'ko',
          width: 320
        });
      } catch (e) {
        if (h.onFail) h.onFail(e);
      }
    });
    return true;
  }

  function init() {
    load();
    return session;
  }

  return {
    SESSION_KEY: SESSION_KEY,
    DOMAIN_MESSAGE: DOMAIN_MESSAGE,
    init: init,
    load: load,
    current: current,
    isSignedIn: isSignedIn,
    isAdmin: isAdmin,
    can: can,
    perms: perms,
    permsOf: permsOf,
    permRecord: permRecord,
    permRecords: permRecords,
    roleOf: roleOf,
    permAll: permAll,
    PERM_KEYS: PERM_KEYS,
    PERM_LABEL: PERM_LABEL,
    refreshSession: refreshSession,
    canUseCloud: canUseCloud,
    evaluate: evaluate,
    domainOf: domainOf,
    domainAllowed: domainAllowed,
    adminEmail: adminEmail,
    signIn: signIn,
    demo: demo,
    signInWithPin: signInWithPin,
    signOut: signOut,
    onChange: onChange,
    googleIdToken: googleIdToken,
    decodeJwt: decodeJwt,
    googleClientId: googleClientId,
    googleState: googleState,
    renderGoogleButton: renderGoogleButton
  };
})();
