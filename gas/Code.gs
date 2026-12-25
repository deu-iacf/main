/**
 * =========================================================
 *  동의대 산학협력단 AI 허브 — 구글 스프레드시트 저장소
 *  (Google Apps Script)
 * =========================================================
 *  쓰는 방법 (자세한 설명은 설치가이드.md 참고)
 *   1) 구글 드라이브에서 새 스프레드시트를 만든다.
 *   2) 메뉴 [확장 프로그램 > Apps Script]를 연다.
 *   3) 이 파일 내용 전체를 복사해 Code.gs 에 붙여넣고 저장한다.
 *   4) [배포 > 새 배포] → 유형 '웹 앱'
 *        · 실행 주체      : 나
 *        · 액세스 권한    : 모든 사용자
 *      로 두고 배포한 뒤 나오는 '웹 앱 URL'을 복사한다.
 *   5) 허브의 [관리자 콘솔 > 드라이브 연결]에 그 주소를 붙여넣고 저장한다.
 *
 *  만든 시트(자동 생성)
 *   · 앱_설정     : 앱별 저장 내용(JSON) 한 줄          (경품 룰렛)
 *   · 당첨_기록   : 당첨될 때마다 한 줄씩 쌓이는 기록    (경품 룰렛)
 *   · 회의실_예약 : 회의실 예약·차단 한 줄씩
 *   · 회의실_설정 : 호실별 운영 시간·정원·안내 문구
 *   · 공모_목록 / 가족회사 / 맛집_목록 / 규정_서식 /
 *     공지_일정 / FAQ / AI앱_목록 / 권한_설정 : 메뉴별 자료 한 줄씩
 *     (ID · 표시명 · 내용(JSON) · 수정시각)
 *     · 권한_설정(permissions)은 관리자만 저장·삭제할 수 있습니다.
 * =========================================================
 */

var SHEET_STATE   = '앱_설정';
var SHEET_WIN     = '당첨_기록';
var SHEET_ROOMS   = '회의실_예약';
var SHEET_ROOMCFG = '회의실_설정';

var STATE_HEADERS = ['앱', '상태(JSON)', '수정시각'];
var WIN_HEADERS   = ['앱', '경품ID', '경품명', '당첨자', '당첨시각'];
var BOOK_HEADERS  = ['예약ID', '종류', '호실ID', '호실', '날짜', '시작', '종료',
                     '신청자', '이메일', '부서', '목적', '인원', '상태',
                     '등록시각', '수정시각', '처리자'];
var CFG_HEADERS   = ['호실ID', '호실명', '시작', '종료', '슬롯(분)', '정원', '안내문구', '수정시각'];

var DEFAULT_ROOMS = [
  { id: 'r8', name: '8층 회의실', open: '09:00', close: '18:00', slotMin: 30, capacity: 14,
    notice: '30분 단위로 신청할 수 있습니다. 회의가 끝나면 의자와 장비를 정리해 주세요.' },
  { id: 'r7', name: '7층 화상회의실', open: '09:00', close: '18:00', slotMin: 30, capacity: 8,
    notice: '화상 장비는 사용 10분 전에 켜 두고, 연결이 안 되면 산학기획팀에 알려 주세요.' }
];

var OCCUPY_STATUS = { 'pending': true, 'approved': true, 'blocked': true };

/* ---------------------------------------------------------
   메뉴별 자료 시트 (허브 메뉴별 목록·공지·맛집 등)
   자료 하나를 한 줄로 저장합니다. 칸 구성이 바뀌어도
   JSON 한 칸만 읽으면 되므로 예전 줄과 섞여도 안전합니다.
   --------------------------------------------------------- */
/* ---------------------------------------------------------
   로그인 확인 — 구글 ID 토큰 2단계 검증
   ---------------------------------------------------------
   브라우저가 로그인 때 받은 ID 토큰을 요청에 함께 보내면,
   여기서 구글 tokeninfo 로 한 번 더 확인합니다.
     · 토큰이 우리 클라이언트(aud)가 발급한 것인지
     · 유효기간(exp)이 남았는지
     · 메일이 허용 도메인(@g.deu.ac.kr 등)인지
   설정 방법
     1) 아래 GOOGLE_CLIENT_ID 에 허브 js/config.js 와 같은 값을 넣습니다.
     2) REQUIRE_AUTH 를 true 로 바꿉니다. (기본 false = 기존처럼 동작)
   --------------------------------------------------------- */
var REQUIRE_AUTH = true;                         /* true 로 바꾸면 아래 검증을 강제합니다 */
var GOOGLE_CLIENT_ID = '34673724642-t36ol8levctua54f1eb9e0vlfc3e5sco.apps.googleusercontent.com';                        /* 예: '1234567890-abc.apps.googleusercontent.com' */
var ALLOWED_DOMAINS = ['g.deu.ac.kr', 'deu.ac.kr'];
var ADMIN_EMAILS = ['jhwon@g.deu.ac.kr', 'jhwon@deu.ac.kr'];

function verifyIdToken_(token) {
  if (!token) return null;
  var cache = null;
  try { cache = CacheService.getScriptCache(); } catch (e) { cache = null; }
  var ck = 'tok_' + token.slice(-40);
  if (cache) {
    var hit = cache.get(ck);
    if (hit) { try { return JSON.parse(hit); } catch (e) {} }
  }

  var info = null;
  try {
    var res = UrlFetchApp.fetch(
      'https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(token),
      { muteHttpExceptions: true }
    );
    if (res.getResponseCode() === 200) info = JSON.parse(res.getContentText());
  } catch (e) { info = null; }
  if (!info || !info.email) return null;
  if (info.exp && Number(info.exp) * 1000 < new Date().getTime()) return null;
  if (GOOGLE_CLIENT_ID && String(info.aud) !== String(GOOGLE_CLIENT_ID)) return null;

  var email = String(info.email).toLowerCase();
  var domain = email.indexOf('@') >= 0 ? email.split('@')[1] : '';
  var allowed = false;
  for (var i = 0; i < ALLOWED_DOMAINS.length; i++) {
    if (domain === String(ALLOWED_DOMAINS[i]).toLowerCase()) allowed = true;
  }
  var admin = false;
  for (var j = 0; j < ADMIN_EMAILS.length; j++) {
    if (email === String(ADMIN_EMAILS[j]).toLowerCase()) { admin = true; allowed = true; }
  }
  if (!allowed) return null;

  var out = { email: email, admin: admin };
  if (cache) cache.put(ck, JSON.stringify(out), 300);
  return out;
}

/* 요청에서 로그인 정보를 꺼내 확인한다. 필요하면 오류 응답을 돌려준다. */
function checkAuth_(p, body, needAdmin) {
  if (!REQUIRE_AUTH) return { ok: true, email: '', admin: false };
  var token = (body && body.idToken) || (p && p.id_token) || '';
  var who = verifyIdToken_(String(token));
  if (!who) return { ok: false, error: '로그인이 필요합니다. 허브에서 구글 계정으로 다시 로그인해 주세요.' };
  if (needAdmin && !who.admin) {
    /* 기본 관리자(ADMIN_EMAILS)가 아니어도 관리자 콘솔에서 역할을 '관리자'로 받은 계정은 허용 */
    if (!isPermissionAdmin_(who.email)) return { ok: false, error: '관리자만 할 수 있는 작업입니다.' };
    who.admin = true;
  }
  return { ok: true, email: who.email, admin: who.admin };
}

/* 권한_설정 시트에서 role 이 'admin' 인 계정인지 확인한다 (시트를 새로 만들지 않는다) */
function isPermissionAdmin_(email) {
  var name = DATA_SHEETS.permissions;
  var sh = null;
  try { sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name); } catch (e) { sh = null; }
  if (!sh) return false;
  var last = sh.getLastRow();
  if (last < 2) return false;
  var rows = sh.getRange(2, 1, last - 1, DATA_HEADERS.length).getValues();
  var e = String(email || '').toLowerCase();
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i][0] || '').toLowerCase() !== e) continue;
    try {
      var rec = JSON.parse(String(rows[i][2] || '{}'));
      return String(rec.role || '').toLowerCase() === 'admin';
    } catch (err) { return false; }
  }
  return false;
}

var DATA_HEADERS = ['ID', '표시명', '내용(JSON)', '수정시각'];
var DATA_SHEETS = {
  projects:    '공모_목록',
  companies:   '가족회사',
  restaurants: '맛집_목록',
  forms:       '규정_서식',
  notices:     '공지_일정',
  faqs:        'FAQ',
  apps:        'AI앱_목록',
  permissions: '권한_설정'    /* 관리자 콘솔 > 권한 관리 (저장·삭제는 관리자 전용) */
};

/* ---------------------------------------------------------
   GET  ?action=ping                 → 연결 확인
        ?action=load&app=roulette    → 저장 내용 + 당첨 기록
        ?action=loadRooms            → 회의실 예약 + 호실 설정
   --------------------------------------------------------- */
function doGet(e) {
  var p = (e && e.parameter) ? e.parameter : {};
  var action = p.action || 'ping';

  try {
    if (action === 'ping') {
      return json_({ ok: true, message: '연결 성공', time: nowIso_() });
    }
    var auth0 = checkAuth_(p, null, false);
    if (!auth0.ok) return json_({ ok: false, error: auth0.error });
    if (action === 'load') {
      return json_(loadApp_(p.app || 'roulette'));
    }
    if (action === 'loadRooms') {
      return json_(loadRooms_());
    }
    if (action === 'loadData') {
      return json_(loadData_(String(p.collection || '')));
    }
    return json_({ ok: false, error: '알 수 없는 요청입니다: ' + action });
  } catch (err) {
    return json_({ ok: false, error: String((err && err.message) || err) });
  }
}

/* ---------------------------------------------------------
   POST (본문은 JSON 문자열, Content-Type: text/plain)
        action = saveState | addWinner | clearWinners | resetAll
               | createBooking | updateBooking | updateBookingStatus
               | deleteBooking | saveRoomConfig
   --------------------------------------------------------- */
function doPost(e) {
  var body = {};
  try {
    body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
  } catch (err) {
    return json_({ ok: false, error: '요청 형식을 읽지 못했습니다. (JSON 아님)' });
  }

  var action = body.action;
  var app = String(body.app || 'roulette');

  try {
    /* 관리자만 할 수 있는 작업 (예약 취소는 본인도 하므로 넣지 않습니다) */
    var adminOnly = { deleteBooking: true, saveRoomConfig: true,
                      deleteRecord: true, resetAll: true, clearWinners: true };
    /* 권한_설정(permissions) 저장도 관리자 전용 — 기존 saveRecord 요청 모양은 그대로 둡니다 */
    var needAdmin = adminOnly[action] === true ||
                    (action === 'saveRecord' && String(body.collection || '') === 'permissions');
    var auth = checkAuth_(null, body, needAdmin);
    if (!auth.ok) return json_({ ok: false, error: auth.error });
    /* ---------- 경품 룰렛 ---------- */
    if (action === 'saveState') {
      var stamp = saveState_(app, body.state);
      return json_({ ok: true, app: app, updatedAt: stamp });
    }
    if (action === 'addWinner') {
      addWinner_(app, body);
      return json_({ ok: true, app: app, winnerCount: countWinners_(app) });
    }
    if (action === 'clearWinners') {
      clearWinners_(app);
      return json_({ ok: true, app: app });
    }
    if (action === 'resetAll') {
      resetApp_(app);
      return json_({ ok: true, app: app });
    }

    /* ---------- 회의실 예약 ---------- */
    if (action === 'createBooking') {
      return json_(createBooking_(body.booking || {}));
    }
    if (action === 'updateBooking') {
      return json_(updateBooking_(body.booking || {}));
    }
    if (action === 'updateBookingStatus') {
      return json_(updateBookingStatus_(body.id, body.status, body.by));
    }
    if (action === 'deleteBooking') {
      return json_(deleteBooking_(body.id));
    }
    if (action === 'saveRoomConfig') {
      return json_(saveRoomConfig_(body.room || {}));
    }

    /* ---------- 메뉴별 자료 ---------- */
    if (action === 'saveRecord') {
      return json_(saveRecord_(String(body.collection || ''), body.record || {}));
    }
    if (action === 'deleteRecord') {
      return json_(deleteRecord_(String(body.collection || ''), String(body.id || '')));
    }

    return json_({ ok: false, error: '알 수 없는 요청입니다: ' + action });
  } catch (err) {
    return json_({ ok: false, error: String((err && err.message) || err) });
  }
}

/* ---------------------------------------------------------
   응답 도우미
   --------------------------------------------------------- */
function json_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function nowIso_() {
  return new Date().toISOString();
}

/* 동시에 두 곳에서 저장해도 줄이 엉키지 않게 잠금 */
function withLock_(fn) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    return fn();
  } finally {
    lock.releaseLock();
  }
}

/* ---------------------------------------------------------
   시트 준비
   --------------------------------------------------------- */
function sheet_(name, headers) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(name);

  if (!sh) {
    sh = ss.insertSheet(name);
  }
  if (sh.getLastRow() === 0) {
    sh.appendRow(headers);
    sh.getRange(1, 1, 1, headers.length)
      .setFontWeight('bold')
      .setBackground('#f3e7c4')
      .setNumberFormat('@');          /* 글자 그대로 저장 (이름이 = 로 시작해도 수식이 되지 않게) */
    sh.setFrozenRows(1);
    sh.setColumnWidth(1, 90);
    sh.setColumnWidth(2, name === SHEET_STATE ? 460 : 140);
    sh.setColumnWidth(3, name === SHEET_STATE ? 200 : 140);
  }
  return sh;
}

/* 앱_설정 시트에서 해당 앱 줄 번호 (없으면 0) */
function findRow_(sh, app) {
  var last = sh.getLastRow();
  if (last < 2) return 0;
  var vals = sh.getRange(2, 1, last - 1, 1).getValues();
  for (var i = 0; i < vals.length; i++) {
    if (String(vals[i][0]) === String(app)) return i + 2;
  }
  return 0;
}

function fmt_(v) {
  if (v instanceof Date) return v.toISOString();
  return String(v == null ? '' : v);
}

/* ---------------------------------------------------------
   불러오기 (경품 룰렛)
   --------------------------------------------------------- */
function loadApp_(app) {
  var state = null;
  var updatedAt = '';

  var sh = sheet_(SHEET_STATE, STATE_HEADERS);
  var r = findRow_(sh, app);
  if (r > 0) {
    var raw = sh.getRange(r, 2).getValue();
    updatedAt = fmt_(sh.getRange(r, 3).getValue());
    if (raw) {
      try { state = JSON.parse(String(raw)); } catch (err) { state = null; }
    }
  }

  var winners = [];
  var wsh = sheet_(SHEET_WIN, WIN_HEADERS);
  var last = wsh.getLastRow();
  if (last >= 2) {
    var rows = wsh.getRange(2, 1, last - 1, WIN_HEADERS.length).getValues();
    for (var i = 0; i < rows.length; i++) {
      if (String(rows[i][0]) !== String(app)) continue;
      winners.push({
        prizeId: String(rows[i][1]),
        prizeName: String(rows[i][2]),
        name: String(rows[i][3]),
        at: fmt_(rows[i][4])
      });
    }
  }

  return {
    ok: true,
    app: app,
    state: state,
    winners: winners,
    winnerCount: winners.length,
    updatedAt: updatedAt
  };
}

function countWinners_(app) {
  var wsh = sheet_(SHEET_WIN, WIN_HEADERS);
  var last = wsh.getLastRow();
  if (last < 2) return 0;
  var vals = wsh.getRange(2, 1, last - 1, 1).getValues();
  var n = 0;
  for (var i = 0; i < vals.length; i++) {
    if (String(vals[i][0]) === String(app)) n++;
  }
  return n;
}

/* ---------------------------------------------------------
   저장 (경품 룰렛)
   --------------------------------------------------------- */
function saveState_(app, state) {
  return withLock_(function () {
    var sh = sheet_(SHEET_STATE, STATE_HEADERS);
    var jsonStr = JSON.stringify(state || {});
    var stamp = nowIso_();
    var r = findRow_(sh, app);

    if (r > 0) {
      sh.getRange(r, 2).setNumberFormat('@').setValue(jsonStr);
      sh.getRange(r, 3).setValue(stamp);
    } else {
      var row = sh.getLastRow() + 1;
      sh.getRange(row, 1).setValue(app);
      sh.getRange(row, 2).setNumberFormat('@').setValue(jsonStr);
      sh.getRange(row, 3).setValue(stamp);
    }
    return stamp;
  });
}

function addWinner_(app, body) {
  withLock_(function () {
    var sh = sheet_(SHEET_WIN, WIN_HEADERS);
    var row = sh.getLastRow() + 1;
    sh.getRange(row, 1).setValue(app);
    sh.getRange(row, 2).setNumberFormat('@').setValue(String(body.prizeId || ''));
    sh.getRange(row, 3).setNumberFormat('@').setValue(String(body.prizeName || ''));
    sh.getRange(row, 4).setNumberFormat('@').setValue(String(body.name || ''));
    sh.getRange(row, 5).setValue(nowIso_());
  });
}

/* 당첨 기록만 지우기 (경품·명단 설정은 남긴다) */
function clearWinners_(app) {
  withLock_(function () {
    var wsh = sheet_(SHEET_WIN, WIN_HEADERS);
    var last = wsh.getLastRow();
    if (last >= 2) {
      var rows = wsh.getRange(2, 1, last - 1, WIN_HEADERS.length).getValues();
      var keep = [];
      for (var i = 0; i < rows.length; i++) {
        if (String(rows[i][0]) !== String(app)) keep.push(rows[i]);
      }
      wsh.getRange(2, 1, last - 1, WIN_HEADERS.length).clearContent();
      if (keep.length) {
        wsh.getRange(2, 1, keep.length, WIN_HEADERS.length).setValues(keep);
      }
    }

    /* 앱_설정에 남아 있는 당첨자 목록도 비워 둔다 */
    var sh = sheet_(SHEET_STATE, STATE_HEADERS);
    var r = findRow_(sh, app);
    if (r > 0) {
      var raw = sh.getRange(r, 2).getValue();
      if (raw) {
        try {
          var st = JSON.parse(String(raw));
          if (st && Array.isArray(st.prizes)) {
            for (var p = 0; p < st.prizes.length; p++) st.prizes[p].winners = [];
          }
          sh.getRange(r, 2).setNumberFormat('@').setValue(JSON.stringify(st || {}));
          sh.getRange(r, 3).setValue(nowIso_());
        } catch (err) { /* 저장 내용이 깨졌으면 그대로 둔다 */ }
      }
    }
  });
}

/* 전체 초기화: 저장 내용과 당첨 기록을 모두 지운다 */
function resetApp_(app) {
  withLock_(function () {
    var sh = sheet_(SHEET_STATE, STATE_HEADERS);
    var r = findRow_(sh, app);
    if (r > 0) sh.deleteRow(r);

    var wsh = sheet_(SHEET_WIN, WIN_HEADERS);
    var last = wsh.getLastRow();
    if (last >= 2) {
      var rows = wsh.getRange(2, 1, last - 1, WIN_HEADERS.length).getValues();
      var keep = [];
      for (var i = 0; i < rows.length; i++) {
        if (String(rows[i][0]) !== String(app)) keep.push(rows[i]);
      }
      wsh.getRange(2, 1, last - 1, WIN_HEADERS.length).clearContent();
      if (keep.length) {
        wsh.getRange(2, 1, keep.length, WIN_HEADERS.length).setValues(keep);
      }
    }
  });
}

/* =========================================================
   회의실 예약
   ========================================================= */

/* 날짜 칸을 YYYY-MM-DD 로 */
function dateVal_(v) {
  if (v instanceof Date) {
    return Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  }
  var s = String(v == null ? '' : v).trim();
  if (!s) return '';
  var m = s.match(/^(\d{4})[-.\/](\d{1,2})[-.\/](\d{1,2})/);
  if (!m) return s;
  return m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2);
}

/* 시간 칸을 HH:MM 으로 */
function timeVal_(v) {
  if (v instanceof Date) {
    return Utilities.formatDate(v, Session.getScriptTimeZone(), 'HH:mm');
  }
  var s = String(v == null ? '' : v).trim();
  var m = s.match(/^(\d{1,2}):(\d{2})/);
  if (!m) return s;
  return ('0' + m[1]).slice(-2) + ':' + m[2];
}

function minutes_(t) {
  var m = String(t || '').match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  return parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
}

function overlaps_(s1, e1, s2, e2) {
  return s1 < e2 && s2 < e1;
}

/* 회의실_예약 시트의 모든 줄 */
function readBookings_() {
  var sh = sheet_(SHEET_ROOMS, BOOK_HEADERS);
  var out = [];
  var last = sh.getLastRow();
  if (last < 2) return out;
  var rows = sh.getRange(2, 1, last - 1, BOOK_HEADERS.length).getValues();
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];
    if (!String(r[0])) continue;
    out.push({
      id: String(r[0]),
      kind: String(r[1] || 'booking'),
      roomId: String(r[2]),
      roomName: String(r[3]),
      date: dateVal_(r[4]),
      start: timeVal_(r[5]),
      end: timeVal_(r[6]),
      name: String(r[7]),
      email: String(r[8]),
      dept: String(r[9]),
      purpose: String(r[10]),
      headcount: Number(r[11]) || 0,
      status: String(r[12]),
      createdAt: fmt_(r[13]),
      updatedAt: fmt_(r[14]),
      decidedBy: String(r[15])
    });
  }
  return out;
}

function bookRow_(sh, id) {
  var last = sh.getLastRow();
  if (last < 2) return 0;
  var vals = sh.getRange(2, 1, last - 1, 1).getValues();
  for (var i = 0; i < vals.length; i++) {
    if (String(vals[i][0]) === String(id)) return i + 2;
  }
  return 0;
}

function occupies_(b) {
  if (!b) return false;
  if (b.kind === 'block') return true;
  return OCCUPY_STATUS[b.status] === true;
}

function conflicts_(candidate, list) {
  var s = minutes_(candidate.start), e = minutes_(candidate.end);
  if (s == null || e == null) return [];
  var out = [];
  for (var i = 0; i < list.length; i++) {
    var b = list[i];
    if (!b || b.id === candidate.id) continue;
    if (b.roomId !== candidate.roomId || b.date !== candidate.date) continue;
    if (!occupies_(b)) continue;
    var bs = minutes_(b.start), be = minutes_(b.end);
    if (bs == null || be == null) continue;
    if (overlaps_(s, e, bs, be)) out.push(b);
  }
  return out;
}

function conflictMessage_(list) {
  var parts = [];
  for (var i = 0; i < list.length && i < 3; i++) {
    var b = list[i];
    parts.push(b.start + '~' + b.end + ' (' + (b.kind === 'block' ? (b.purpose || '사용 불가') : (b.name || '신청자')) + ')');
  }
  return '이미 예약된 시간과 겹칩니다: ' + parts.join(' / ');
}

/* 호실 설정 읽기 (없으면 기본값으로 채운다) */
function ensureRoomConfig_() {
  var sh = sheet_(SHEET_ROOMCFG, CFG_HEADERS);
  if (sh.getLastRow() < 2) {
    for (var i = 0; i < DEFAULT_ROOMS.length; i++) {
      var d = DEFAULT_ROOMS[i];
      sh.appendRow([d.id, d.name, d.open, d.close, d.slotMin, d.capacity, d.notice, nowIso_()]);
    }
    sh.getRange(2, 1, DEFAULT_ROOMS.length, CFG_HEADERS.length).setNumberFormat('@');
  }
  return sh;
}

function loadRoomConfig_() {
  var sh = ensureRoomConfig_();
  var out = [];
  var last = sh.getLastRow();
  if (last < 2) return out;
  var rows = sh.getRange(2, 1, last - 1, CFG_HEADERS.length).getValues();
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];
    if (!String(r[0])) continue;
    out.push({
      id: String(r[0]),
      name: String(r[1]),
      open: timeVal_(r[2]),
      close: timeVal_(r[3]),
      slotMin: Number(r[4]) || 30,
      capacity: Number(r[5]) || 0,
      notice: String(r[6] || '')
    });
  }
  return out;
}

function roomCfgRow_(sh, id) {
  var last = sh.getLastRow();
  if (last < 2) return 0;
  var vals = sh.getRange(2, 1, last - 1, 1).getValues();
  for (var i = 0; i < vals.length; i++) {
    if (String(vals[i][0]) === String(id)) return i + 2;
  }
  return 0;
}

function roomById_(id) {
  var list = loadRoomConfig_();
  for (var i = 0; i < list.length; i++) {
    if (list[i].id === id) return list[i];
  }
  return null;
}

function loadRooms_() {
  var bookings = readBookings_();
  var rooms = loadRoomConfig_();
  return { ok: true, bookings: bookings, rooms: rooms, updatedAt: nowIso_() };
}

function createBooking_(b) {
  return withLock_(function () {
    var room = roomById_(b.roomId);
    if (!room) return { ok: false, error: '없는 호실입니다.' };
    if (!dateVal_(b.date)) return { ok: false, error: '날짜가 없습니다.' };
    var s = minutes_(b.start), e = minutes_(b.end);
    if (s == null || e == null || e <= s) return { ok: false, error: '시간을 확인해 주세요.' };
    if (!String(b.purpose || '').trim()) return { ok: false, error: '사용 사유(목적)가 없습니다.' };

    var list = readBookings_();
    var hit = conflicts_({
      id: b.id,
      roomId: String(b.roomId),
      date: dateVal_(b.date),
      start: timeVal_(b.start),
      end: timeVal_(b.end)
    }, list);
    if (hit.length) {
      return { ok: false, code: 'conflict', error: conflictMessage_(hit), conflicts: hit };
    }

    var id = String(b.id || ('bk' + new Date().getTime().toString(36)));
    if (bookRow_(sheet_(SHEET_ROOMS, BOOK_HEADERS), id) > 0) {
      return { ok: false, error: '이미 같은 번호의 예약이 있습니다.' };
    }
    var kind = b.kind === 'block' ? 'block' : 'booking';
    var now = nowIso_();
    var booking = {
      id: id,
      kind: kind,
      roomId: String(b.roomId),
      roomName: room.name,
      date: dateVal_(b.date),
      start: timeVal_(b.start),
      end: timeVal_(b.end),
      name: String(b.name || (kind === 'block' ? '관리자' : '')),
      email: String(b.email || ''),
      dept: String(b.dept || ''),
      purpose: String(b.purpose || ''),
      headcount: Number(b.headcount) || 0,
      status: kind === 'block' ? 'blocked' : 'pending',
      createdAt: String(b.createdAt || now),
      updatedAt: now,
      decidedBy: String(b.decidedBy || '')
    };

    var sh = sheet_(SHEET_ROOMS, BOOK_HEADERS);
    var row = sh.getLastRow() + 1;
    sh.getRange(row, 1, 1, BOOK_HEADERS.length).setNumberFormat('@').setValues([[
      booking.id, booking.kind, booking.roomId, booking.roomName, booking.date,
      booking.start, booking.end, booking.name, booking.email, booking.dept,
      booking.purpose, String(booking.headcount), booking.status,
      booking.createdAt, booking.updatedAt, booking.decidedBy
    ]]);

    return { ok: true, booking: booking, updatedAt: booking.updatedAt };
  });
}

function updateBooking_(b) {
  return withLock_(function () {
    var sh = sheet_(SHEET_ROOMS, BOOK_HEADERS);
    var row = bookRow_(sh, b.id);
    if (!row) return { ok: false, error: '예약을 찾지 못했습니다.' };

    var current = readBookings_();
    var old = null;
    for (var i = 0; i < current.length; i++) if (current[i].id === String(b.id)) old = current[i];
    if (!old) return { ok: false, error: '예약을 찾지 못했습니다.' };

    var room = roomById_(b.roomId || old.roomId);
    if (!room) return { ok: false, error: '없는 호실입니다.' };
    var s = minutes_(b.start || old.start), e = minutes_(b.end || old.end);
    if (s == null || e == null || e <= s) return { ok: false, error: '시간을 확인해 주세요.' };

    var candidate = {
      id: old.id,
      roomId: String(b.roomId || old.roomId),
      date: dateVal_(b.date || old.date),
      start: timeVal_(b.start || old.start),
      end: timeVal_(b.end || old.end)
    };
    var hit = conflicts_(candidate, current);
    if (hit.length) {
      return { ok: false, code: 'conflict', error: conflictMessage_(hit), conflicts: hit };
    }

    var updated = {
      id: old.id,
      kind: old.kind,
      roomId: candidate.roomId,
      roomName: room.name,
      date: candidate.date,
      start: candidate.start,
      end: candidate.end,
      name: old.name,
      email: old.email,
      dept: String(b.dept != null ? b.dept : old.dept),
      purpose: String(b.purpose != null ? b.purpose : old.purpose),
      headcount: Number(b.headcount != null ? b.headcount : old.headcount) || 0,
      status: old.status,
      createdAt: old.createdAt,
      updatedAt: nowIso_(),
      decidedBy: old.decidedBy
    };

    sh.getRange(row, 1, 1, BOOK_HEADERS.length).setNumberFormat('@').setValues([[
      updated.id, updated.kind, updated.roomId, updated.roomName, updated.date,
      updated.start, updated.end, updated.name, updated.email, updated.dept,
      updated.purpose, String(updated.headcount), updated.status,
      updated.createdAt, updated.updatedAt, updated.decidedBy
    ]]);
    return { ok: true, booking: updated };
  });
}

function updateBookingStatus_(id, status, by) {
  return withLock_(function () {
    var allowed = { pending: true, approved: true, rejected: true, canceled: true };
    if (!allowed[status]) return { ok: false, error: '상태 값이 올바르지 않습니다.' };
    var sh = sheet_(SHEET_ROOMS, BOOK_HEADERS);
    var row = bookRow_(sh, id);
    if (!row) return { ok: false, error: '예약을 찾지 못했습니다.' };
    sh.getRange(row, 13).setNumberFormat('@').setValue(status);
    sh.getRange(row, 15).setValue(nowIso_());
    if (by) sh.getRange(row, 16).setNumberFormat('@').setValue(String(by));
    return { ok: true, id: String(id), status: status };
  });
}

function deleteBooking_(id) {
  return withLock_(function () {
    var sh = sheet_(SHEET_ROOMS, BOOK_HEADERS);
    var row = bookRow_(sh, id);
    if (!row) return { ok: false, error: '예약을 찾지 못했습니다.' };
    sh.deleteRow(row);
    return { ok: true, id: String(id) };
  });
}

/* =========================================================
   메뉴별 자료 (공모·가족회사·맛집·규정·공지·FAQ·앱)
   ========================================================= */
function dataSheet_(collection) {
  var name = DATA_SHEETS[collection];
  if (!name) return null;
  return sheet_(name, DATA_HEADERS);
}

function dataLabel_(collection, rec) {
  if (!rec) return '';
  if (collection === 'restaurants') return String(rec.name || '');
  if (collection === 'companies' || collection === 'apps') return String(rec.name || '');
  if (collection === 'faqs') return String(rec.q || '');
  return String(rec.title || rec.name || '');
}

function dataRow_(sh, id) {
  var last = sh.getLastRow();
  if (last < 2) return 0;
  var vals = sh.getRange(2, 1, last - 1, 1).getValues();
  for (var i = 0; i < vals.length; i++) {
    if (String(vals[i][0]) === String(id)) return i + 2;
  }
  return 0;
}

function loadData_(collection) {
  var sh = dataSheet_(collection);
  if (!sh) return { ok: false, error: '알 수 없는 자료 구분입니다: ' + collection };
  var out = [];
  var last = sh.getLastRow();
  if (last >= 2) {
    var rows = sh.getRange(2, 1, last - 1, DATA_HEADERS.length).getValues();
    for (var i = 0; i < rows.length; i++) {
      var id = String(rows[i][0] || '');
      var raw = rows[i][2];
      if (!id || !raw) continue;
      var rec = null;
      try { rec = JSON.parse(String(raw)); } catch (err) { rec = null; }
      if (!rec || typeof rec !== 'object') continue;
      rec.id = id;
      out.push(rec);
    }
  }
  return { ok: true, collection: collection, records: out, updatedAt: nowIso_() };
}

function saveRecord_(collection, record) {
  var sh = dataSheet_(collection);
  if (!sh) return { ok: false, error: '알 수 없는 자료 구분입니다: ' + collection };
  var id = String(record.id || '');
  if (!id) return { ok: false, error: '자료 ID가 없습니다.' };

  return withLock_(function () {
    var stamp = nowIso_();
    record.id = id;
    record.updatedAt = stamp;
    var payload = JSON.stringify(record);
    var row = dataRow_(sh, id);
    if (row > 0) {
      sh.getRange(row, 2).setNumberFormat('@').setValue(dataLabel_(collection, record));
      sh.getRange(row, 3).setNumberFormat('@').setValue(payload);
      sh.getRange(row, 4).setValue(stamp);
    } else {
      var next = sh.getLastRow() + 1;
      sh.getRange(next, 1, 1, DATA_HEADERS.length).setNumberFormat('@')
        .setValues([[id, dataLabel_(collection, record), payload, stamp]]);
    }
    return { ok: true, id: id, updatedAt: stamp };
  });
}

function deleteRecord_(collection, id) {
  var sh = dataSheet_(collection);
  if (!sh) return { ok: false, error: '알 수 없는 자료 구분입니다: ' + collection };
  if (!id) return { ok: false, error: '자료 ID가 없습니다.' };

  return withLock_(function () {
    var row = dataRow_(sh, id);
    if (!row) return { ok: false, error: '자료를 찾지 못했습니다.' };
    sh.deleteRow(row);
    return { ok: true, id: id };
  });
}

function saveRoomConfig_(room) {
  return withLock_(function () {
    var id = String(room.id || '');
    if (!id) return { ok: false, error: '호실 ID가 없습니다.' };
    var open = timeVal_(room.open), close = timeVal_(room.close);
    var so = minutes_(open), sc = minutes_(close);
    if (so == null || sc == null || sc <= so) return { ok: false, error: '운영 시간을 확인해 주세요.' };

    var sh = ensureRoomConfig_();
    var row = roomCfgRow_(sh, id);
    var existing = null;
    var list = loadRoomConfig_();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) existing = list[i];
    if (!existing) return { ok: false, error: '없는 호실입니다.' };

    var name = String(room.name || existing.name);
    var slotMin = Number(room.slotMin) || existing.slotMin || 30;
    var capacity = Number(room.capacity) || existing.capacity;
    var notice = String(room.notice != null ? room.notice : existing.notice);
    var stamp = nowIso_();

    sh.getRange(row, 1, 1, CFG_HEADERS.length).setNumberFormat('@').setValues([[
      id, name, open, close, String(slotMin), String(capacity), notice, stamp
    ]]);

    return {
      ok: true,
      room: { id: id, name: name, open: open, close: close, slotMin: slotMin, capacity: capacity, notice: notice }
    };
  });
}
