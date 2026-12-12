/* =========================================================
   산학협력단 WORKSPACE — 회의실 예약 화면
   ---------------------------------------------------------
   RoomsCore 의 규칙을 화면에 그립니다.
   · 일반 교직원 : 빈 시간 확인 → 사용 신청 → 내 예약 취소
   · 관리자      : 전체 예약 승인/반려/수정/삭제, 차단, 호실 설정,
                   드라이브 연결, 앱 관리
   ========================================================= */
window.RoomsApp = (function () {
  'use strict';

  var C = window.RoomsCore;
  var state = {
    date: C.todayStr(),
    view: 'all',
    pane: 'rooms',
    adminTab: 'bookings',
    filters: { date: '', room: '', status: '' },
    draft: { roomId: '', start: '', end: '', dept: '', purpose: '', headcount: 4 },
    editing: null
  };

  var rootEl = null, lastOpts = {};
  var bookings = [], rooms = [];
  var sync = { mode: 'local', url: '', error: '', busy: false };
  var toastTimer = null;

  /* ---------------- helpers ---------------- */
  function $(id) {
    if (!rootEl) return document.getElementById(id);
    return rootEl.querySelector('#' + id);
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function trim(v) { return String(v == null ? '' : v).trim(); }
  function toast(msg) {
    if (typeof lastOpts.onToast === 'function') { lastOpts.onToast(msg); return; }
    var t = $('rmToast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('on'); }, 3000);
  }
  function emitChanged() {
    try {
      var ev;
      if (typeof window.CustomEvent === 'function') {
        ev = new window.CustomEvent('rooms:changed', { detail: {} });
      } else {
        ev = document.createEvent('Event');
        ev.initEvent('rooms:changed', true, true);
      }
      window.dispatchEvent(ev);
    } catch (e) {}
  }

  function emitApiChanged() {
    try {
      var ev;
      if (typeof window.CustomEvent === 'function') ev = new window.CustomEvent('hub:api-changed', { detail: {} });
      else { ev = document.createEvent('Event'); ev.initEvent('hub:api-changed', true, true); }
      window.dispatchEvent(ev);
    } catch (e) {}
  }

  /* ---------------- 데이터 ---------------- */
  function refreshLocal() {
    bookings = C.listBookings();
    rooms = C.rooms();
  }

  function setSync(mode, msg) {
    sync.mode = mode;
    if (msg != null) sync.error = msg;
    var pill = $('rmSync');
    if (!pill) return;
    var icon = '💾', text = '이 브라우저에 저장', cls = 'syncPill';
    if (mode === 'cloud') { icon = '☁️'; text = '구글 시트 동기화'; cls += ' cloud'; }
    else if (mode === 'demo') { icon = '🧪'; text = '체험 모드 · 로컬 저장'; }
    else if (mode === 'busy') { icon = '⏳'; text = '동기화 중…'; cls += ' busy'; }
    else if (mode === 'error') { icon = '⚠️'; text = '연결 실패 · 로컬 저장'; cls += ' error'; }
    pill.className = cls;
    pill.title = mode === 'error' ? (sync.error || '구글 시트에 연결하지 못했습니다.') : text;
    pill.innerHTML = '<span aria-hidden="true">' + icon + '</span> ' + esc(text);
  }

  function syncInit() {
    var rawUrl = window.HubApi.readUrl();
    if (!rawUrl) { sync.url = ''; setSync('local'); return; }
    if (window.HubAuth && window.HubAuth.canUseCloud && !window.HubAuth.canUseCloud()) {
      sync.url = '';
      setSync('demo');
      return;
    }
    sync.url = rawUrl;
    setSync('busy');
    window.HubApi.loadRooms().then(function (res) {
      if (!res || res.ok !== true) throw new Error((res && res.error) || '불러오지 못했습니다.');
      applyRemote(res);
      setSync('cloud');
    }).catch(function (err) {
      setSync('error', (err && err.message) || '구글 시트에 연결하지 못했습니다.');
    });
  }

  function applyRemote(res) {
    if (Array.isArray(res.rooms) && res.rooms.length) {
      for (var i = 0; i < res.rooms.length; i++) {
        C.saveRoomConfigLocal(res.rooms[i]);
      }
    }
    if (Array.isArray(res.bookings)) {
      var server = res.bookings;
      var serverIds = {};
      for (var s = 0; s < server.length; s++) serverIds[server[s].id] = true;

      /* 시트에 아직 없는 이 브라우저 기록은 지우지 않고 함께 올린다 */
      var local = C.listBookings();
      var extra = [];
      for (var l = 0; l < local.length; l++) {
        var lb = local[l];
        if (!lb || lb.sample || serverIds[lb.id]) continue;
        extra.push(lb);
      }

      bookings = server.concat(extra);
      C.replaceBookings(bookings);

      if (extra.length && sync.url) {
        for (var e = 0; e < extra.length; e++) pushExtra(extra[e]);
      }
    }
    rooms = C.rooms();
    renderAll();
    emitChanged();
  }

  /* 연결 전에 이 브라우저에만 있던 기록을 시트로 올린다 */
  function pushExtra(b) {
    window.HubApi.createBooking(b).then(function (r) {
      if (r && r.ok && r.booking) {
        C.saveBooking(r.booking);
      } else if (r && r.code === 'conflict') {
        C.removeBooking(b.id);
        toast('“' + (b.purpose || '예약') + '”은 다른 예약과 겹쳐 시트에 올리지 못했습니다.');
      }
      refreshLocal();
      renderAll();
      emitChanged();
    }).catch(function () {});
  }

  /* ---------------- 시험용 예시 ---------------- */
  function seedIfEmpty() {
    try {
      if (localStorage.getItem('rooms:seeded') === '1') return;
    } catch (e) {}
    var ids = C.listBookings();
    if (ids.length) {
      try { localStorage.setItem('rooms:seeded', '1'); } catch (e) {}
      return;
    }
    var today = C.todayStr();
    var tmr = C.addDays(today, 1);
    var samples = [
      {
        id: C.makeId(), kind: 'booking', roomId: 'r8', date: today,
        start: '10:00', end: '11:00', name: '김민수', email: 'minsu@g.deu.ac.kr',
        dept: '산학기획팀', purpose: '[예시] ANCHOR 주간 회의', headcount: 6,
        status: 'approved', createdAt: C.isoNow(), updatedAt: C.isoNow(), decidedBy: '원진희 팀장', sample: true
      },
      {
        id: C.makeId(), kind: 'booking', roomId: 'r7', date: today,
        start: '14:00', end: '15:00', name: '이서연', email: 'seoyeon@g.deu.ac.kr',
        dept: '산학협력팀', purpose: '[예시] 해외 공동연구 화상회의', headcount: 4,
        status: 'pending', createdAt: C.isoNow(), updatedAt: C.isoNow(), decidedBy: '', sample: true
      },
      {
        id: C.makeId(), kind: 'block', roomId: 'r8', date: tmr,
        start: '13:00', end: '15:00', name: '관리자', email: '',
        dept: '', purpose: '[예시] 내부 행사 준비', headcount: 0,
        status: 'blocked', createdAt: C.isoNow(), updatedAt: C.isoNow(), decidedBy: '', sample: true
      }
    ];
    for (var i = 0; i < samples.length; i++) C.saveBooking(samples[i]);
    try { localStorage.setItem('rooms:seeded', '1'); } catch (e) {}
  }

  /* ---------------- 그리기 : 뼈대 ---------------- */
  function renderShell() {
    var s = state;
    var adminHidden = window.HubAuth.can('rooms') ? '' : ' hidden';
    rootEl.innerHTML = [
      '<div class="roomsApp">',
      '  <button class="backLink" type="button" data-act="go-home">← 워크스페이스로</button>',
      '  <div class="roomsTop">',
      '    <div class="roomsIntro pageHead">',
      '      <div class="pageHeadTop"><h1 class="pageTitle">회의실 예약</h1><p class="eyebrow">SPACE RESERVATION</p></div>',
      '      <p class="pageSub">8층 회의실과 7층 화상회의실의 빈 시간을 확인하고 사용을 신청합니다.</p>',
      '    </div>',
      '    <div class="roomsTopRight">',
      '      <span class="rolePill" id="rmRole"></span>',
      '      <span class="syncPill" id="rmSync">💾 이 브라우저에 저장</span>',
      '      <button class="iconBtn" id="rmReload" type="button" title="구글 시트에서 새로 불러오기" aria-label="새로 불러오기">↻</button>',
      '    </div>',
      '  </div>',
      '  <div class="segTabs" id="rmSeg" role="tablist" aria-label="회의실 메뉴">',
      '    <button type="button" data-act="pane" data-pane="rooms" role="tab" aria-selected="' + (s.pane === 'rooms') + '">예약 현황</button>',
      '    <button type="button" data-act="pane" data-pane="admin" role="tab"' + adminHidden + ' aria-selected="' + (s.pane === 'admin') + '">관리자 콘솔 <span class="tabCount hide" id="rmPendingDot"></span></button>',
      '  </div>',

      '  <div id="rmPaneRooms"' + (s.pane === 'rooms' ? '' : ' hidden') + '>',
      '    <div class="card dateCard">',
      '      <div class="dateRow">',
      '        <button class="iconBtn" id="rmPrev" type="button" aria-label="이전 날짜">‹</button>',
      '        <label class="dateField"><span class="srOnly">날짜</span><input type="date" id="rmDate"></label>',
      '        <span class="dateBig" id="rmDateLabel"></span>',
      '        <button class="iconBtn" id="rmNext" type="button" aria-label="다음 날짜">›</button>',
      '        <button class="btn sm ghost" id="rmToday" type="button">오늘</button>',
      '      </div>',
      '      <div class="dayStrip" id="rmDayStrip"></div>',
      '    </div>',

      '    <div class="roomTabs" id="rmRoomTabs" role="tablist" aria-label="호실 선택"></div>',

      '    <div class="roomsMain">',
      '      <div class="roomCol">',
      '        <div id="rmBoard"></div>',
      '        <div class="legend" aria-hidden="true">',
      '          <span><i class="sw free"></i>예약 가능</span>',
      '          <span><i class="sw pending"></i>승인 대기</span>',
      '          <span><i class="sw booked"></i>예약됨</span>',
      '          <span><i class="sw blocked"></i>사용 불가</span>',
      '          <span><i class="sw past"></i>지난 시간</span>',
      '        </div>',
      '      </div>',

      '      <aside class="bookCard card">',
      '        <div class="bookHead">',
      '          <h3>사용 신청</h3>',
      '          <div class="bookWho" id="rmWho"></div>',
      '        </div>',
      '        <div class="formMsg" id="rmMsg" role="alert" hidden></div>',
      '        <form id="rmForm" novalidate>',
      '          <div class="fld">',
      '            <label for="rmRoom">호실</label>',
      '            <select id="rmRoom"></select>',
      '            <em class="fErr" id="rmErrRoom"></em>',
      '          </div>',
      '          <div class="fld">',
      '            <label for="rmFormDate">날짜</label>',
      '            <input type="date" id="rmFormDate">',
      '            <em class="fErr" id="rmErrDate"></em>',
      '          </div>',
      '          <div class="fld2">',
      '            <div class="fld"><label for="rmStart">시작</label><select id="rmStart"></select></div>',
      '            <div class="fld"><label for="rmEnd">종료</label><select id="rmEnd"></select></div>',
      '          </div>',
      '          <em class="fErr" id="rmErrTime"></em>',
      '          <div class="fld">',
      '            <label for="rmDept">소속 부서·팀</label>',
      '            <input type="text" id="rmDept" autocomplete="organization" placeholder="예: 산학기획팀">',
      '            <em class="fErr" id="rmErrDept"></em>',
      '          </div>',
      '          <div class="fld">',
      '            <label for="rmPurpose">회의 목적</label>',
      '            <input type="text" id="rmPurpose" placeholder="예: RISE 사업 주간 점검">',
      '            <em class="fErr" id="rmErrPurpose"></em>',
      '          </div>',
      '          <div class="fld">',
      '            <label for="rmHead">참석 인원</label>',
      '            <input type="number" id="rmHead" min="1" max="200" step="1" inputmode="numeric">',
      '            <em class="fErr" id="rmErrHead"></em>',
      '          </div>',
      '          <button class="btn primary block" id="rmSubmit" type="submit">예약 신청</button>',
      '          <p class="fine">신청하면 <b>승인 대기</b>로 접수되고, 관리자가 승인하면 확정됩니다.</p>',
      '        </form>',
      '      </aside>',
      '    </div>',

      '    <section class="card myCard">',
      '      <div class="cardHead2"><h3>내 예약</h3><span class="count" id="rmMyCount">0건</span></div>',
      '      <div id="rmMyList" class="rows"></div>',
      '    </section>',
      '  </div>',

      '  <div id="rmPaneAdmin"' + (s.pane === 'admin' ? '' : ' hidden') + '>',
      '    <div class="segTabs small" id="rmAdminTabs" role="tablist" aria-label="관리자 메뉴"></div>',
      '    <div id="rmAdminBody"></div>',
      '  </div>',

      '  <div class="modal" id="rmModal" role="dialog" aria-modal="true" aria-hidden="true">',
      '    <div class="sheet">',
      '      <h3 id="rmModalTitle"></h3>',
      '      <div id="rmModalBody"></div>',
      '      <div class="actions" id="rmModalFoot"></div>',
      '    </div>',
      '  </div>',

      '  <div id="rmToast" class="rmToast" role="status"></div>',
      '</div>'
    ].join('\n');

    var modal = $('rmModal');
    if (modal) {
      modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
    }
  }

  /* ---------------- 그리기 : 날짜 ---------------- */
  function renderDate() {
    var d = $('rmDate'), f = $('rmFormDate'), lab = $('rmDateLabel');
    if (d) d.value = state.date;
    if (f) f.value = state.date;
    if (lab) lab.textContent = C.dateLabel(state.date);
    if (state.draft) state.draft.date = state.date;

    var strip = $('rmDayStrip');
    if (!strip) return;
    var today = C.todayStr();
    var base = state.date < today ? today : state.date;
    var start = base;
    /* 오늘~6일을 기본으로, 다른 날짜를 보고 있으면 그 날짜부터 보여 준다 */
    var html = [];
    for (var i = 0; i < 7; i++) {
      var date = C.addDays(start, i);
      var count = 0;
      for (var j = 0; j < bookings.length; j++) {
        if (bookings[j].date === date && C.occupies(bookings[j])) count++;
      }
      var on = date === state.date ? ' on' : '';
      var wk = C.isWeekend(date) ? ' wk' : '';
      html.push(
        '<button type="button" class="dayChip' + on + wk + '" data-act="pick-date" data-date="' + date + '">' +
        '<b>' + esc(C.shortLabel(date)) + '</b>' +
        '<span>' + esc(C.weekday(date)) + '</span>' +
        (count ? '<i>' + count + '</i>' : '') +
        '</button>'
      );
    }
    strip.innerHTML = html.join('');
  }

  /* ---------------- 그리기 : 호실 탭 ---------------- */
  function renderRoomTabs() {
    var box = $('rmRoomTabs');
    if (!box) return;
    var html = ['<button type="button" role="tab" data-act="room-tab" data-room="all" aria-selected="' + (state.view === 'all') + '" class="' + (state.view === 'all' ? 'on' : '') + '">전체 비교</button>'];
    for (var i = 0; i < rooms.length; i++) {
      var r = rooms[i];
      html.push('<button type="button" role="tab" data-act="room-tab" data-room="' + esc(r.id) + '" aria-selected="' + (state.view === r.id) + '" class="' + (state.view === r.id ? 'on' : '') + '">' + esc(r.floor) + ' · ' + esc(r.name) + '</button>');
    }
    box.innerHTML = html.join('');
  }

  /* ---------------- 그리기 : 호실 카드 ---------------- */
  function slotLabel(st) {
    if (st === 'free') return '가능';
    if (st === 'booked') return '예약됨';
    if (st === 'pending') return '대기';
    if (st === 'blocked') return '사용 불가';
    return '지난 시간';
  }

  function renderRoomCard(room) {
    var slots = C.buildSlots(room, state.date, bookings);
    var free = 0;
    var htmlSlots = [];
    for (var i = 0; i < slots.length; i++) {
      var s = slots[i];
      if (s.state === 'free') free++;
      var cls = 'slot ' + s.state + (state.draft.start === s.start && state.draft.roomId === room.id ? ' sel' : '');
      var aria = room.name + ' ' + s.start + '~' + s.end + ' ' + slotLabel(s.state);
      if (s.entry) aria += ' · ' + (s.entry.kind === 'block' ? trim(s.entry.purpose) : trim(s.entry.name));
      htmlSlots.push(
        '<button type="button" class="' + cls + '" data-act="slot" data-room="' + esc(room.id) + '" data-start="' + s.start + '" data-end="' + s.end + '"' +
        (s.entry ? ' data-id="' + esc(s.entry.id) + '"' : '') +
        (s.state === 'past' ? ' disabled' : '') +
        ' aria-label="' + esc(aria) + '">' +
        '<b>' + s.start + '</b><span>' + slotLabel(s.state) + '</span>' +
        '</button>'
      );
    }
    var eq = '';
    if (Array.isArray(room.equipment)) {
      var tags = [];
      for (var e = 0; e < room.equipment.length; e++) tags.push('<span class="eq">' + esc(room.equipment[e]) + '</span>');
      eq = '<div class="eqRow">' + tags.join('') + '</div>';
    }
    return [
      '<article class="roomCard" data-room="' + esc(room.id) + '">',
      '  <header class="roomCardHead">',
      '    <span class="floorBadge" aria-hidden="true">' + esc(room.floor) + '</span>',
      '    <div class="roomCardTxt">',
      '      <h3>' + esc(room.name) + ' <span class="capChip">' + room.capacity + '명</span></h3>',
      '      <p>' + esc(room.use || '') + '</p>',
      '      <p class="roomHours">운영 ' + esc(room.open) + '~' + esc(room.close) + ' · ' + room.slotMin + '분 단위</p>',
      eq,
      '    </div>',
      '    <span class="freeChip' + (free ? '' : ' none') + '">' + (free ? free + '칸 가능' : '예약 마감') + '</span>',
      '  </header>',
      '  <div class="slots">' + htmlSlots.join('') + '</div>',
      room.notice ? '  <p class="notice">ⓘ ' + esc(room.notice) + '</p>' : '',
      '</article>'
    ].join('\n');
  }

  function renderBoard() {
    var box = $('rmBoard');
    if (!box) return;
    var list = [];
    for (var i = 0; i < rooms.length; i++) {
      if (state.view === 'all' || state.view === rooms[i].id) list.push(rooms[i]);
    }
    if (!list.length) { box.innerHTML = '<p class="empty">호실 정보가 없습니다.</p>'; return; }
    var html = [];
    for (var j = 0; j < list.length; j++) html.push(renderRoomCard(list[j]));
    box.innerHTML = html.join('');
  }

  /* ---------------- 그리기 : 신청 폼 ---------------- */
  function timeOptions(room, fromStart, isEnd) {
    var out = [];
    if (!room) return out;
    var open = C.timeToMin(room.open), close = C.timeToMin(room.close), step = room.slotMin;
    var from = isEnd ? (fromStart || open + step) : open;
    for (var t = from; t < close; t += step) {
      var v = C.minToTime(t);
      var isLast = (t + step >= close);
      if (isEnd) out.push(v);
      else out.push(v);
      if (isLast) break;
    }
    return out;
  }

  function optionHtml(list, selected) {
    var html = [];
    for (var i = 0; i < list.length; i++) {
      html.push('<option value="' + list[i] + '"' + (list[i] === selected ? ' selected' : '') + '>' + list[i] + '</option>');
    }
    return html.join('');
  }

  function renderForm() {
    var d = state.draft;
    var room = C.roomById(d.roomId) || rooms[0];
    if (room) d.roomId = room.id;

    var who = $('rmWho');
    var s = window.HubAuth.current();
    if (who && s) {
      who.innerHTML = '<span class="avatar sm" aria-hidden="true">' + esc((s.name || '?').slice(0, 1)) + '</span>' +
        '<span class="whoTxt"><b>' + esc(s.name) + '</b><i>' + esc(s.email) + '</i></span>';
    }

    var sel = $('rmRoom');
    if (sel) {
      var opts = [];
      for (var i = 0; i < rooms.length; i++) {
        opts.push('<option value="' + esc(rooms[i].id) + '"' + (rooms[i].id === d.roomId ? ' selected' : '') + '>' + esc(rooms[i].name) + '</option>');
      }
      sel.innerHTML = opts.join('');
    }

    var startSel = $('rmStart'), endSel = $('rmEnd');
    if (room && startSel && endSel) {
      var starts = timeOptions(room, null, false);
      if (!d.start || starts.indexOf(d.start) < 0) d.start = starts[0] || '';
      startSel.innerHTML = optionHtml(starts, d.start);
      var ends = [];
      var st = C.timeToMin(d.start);
      for (var t = st + room.slotMin; t <= C.timeToMin(room.close); t += room.slotMin) ends.push(C.minToTime(t));
      if (!d.end || ends.indexOf(d.end) < 0) d.end = ends[0] || '';
      endSel.innerHTML = optionHtml(ends, d.end);
    }

    var dept = $('rmDept'), purpose = $('rmPurpose'), head = $('rmHead'), fdate = $('rmFormDate');
    if (dept && dept.value !== d.dept) dept.value = d.dept || '';
    if (purpose && purpose.value !== d.purpose) purpose.value = d.purpose || '';
    if (head && String(head.value) !== String(d.headcount)) head.value = d.headcount || 4;
    if (fdate) fdate.value = state.date;

    clearErrors();
  }

  function clearErrors() {
    var ids = ['rmErrRoom', 'rmErrDate', 'rmErrRoom', 'rmErrTime', 'rmErrDept', 'rmErrPurpose', 'rmErrHead'];
    for (var i = 0; i < ids.length; i++) {
      var n = $(ids[i]);
      if (n) { n.textContent = ''; n.className = 'fErr'; }
    }
    var msg = $('rmMsg');
    if (msg) { msg.hidden = true; msg.textContent = ''; msg.className = 'formMsg'; }
    var fields = ['rmRoom', 'rmFormDate', 'rmStart', 'rmEnd', 'rmDept', 'rmPurpose', 'rmHead'];
    for (var j = 0; j < fields.length; j++) {
      var f = $(fields[j]);
      if (f) f.classList.remove('bad');
    }
  }

  function showErrors(errors) {
    var map = { room: 'rmErrRoom', date: 'rmErrDate', start: 'rmErrTime', end: 'rmErrTime', time: 'rmErrTime', dept: 'rmErrDept', purpose: 'rmErrPurpose', headcount: 'rmErrHead' };
    var fieldMap = { room: 'rmRoom', date: 'rmFormDate', start: 'rmStart', end: 'rmEnd', time: 'rmStart', dept: 'rmDept', purpose: 'rmPurpose', headcount: 'rmHead' };
    for (var i = 0; i < errors.length; i++) {
      var e = errors[i];
      var box = $(map[e.field]);
      if (box) { box.textContent = e.message; box.className = 'fErr on'; }
      var f = $(fieldMap[e.field]);
      if (f) f.classList.add('bad');
    }
    var msg = $('rmMsg');
    if (msg && errors.length) {
      msg.hidden = false;
      msg.className = 'formMsg bad';
      msg.textContent = errors[0].message;
    }
  }

  /* ---------------- 그리기 : 내 예약 ---------------- */
  function statusChip(st) {
    return '<span class="chip ' + esc(st) + '">' + esc(C.statusLabel(st)) + '</span>';
  }

  function renderMy() {
    var box = $('rmMyList'), cnt = $('rmMyCount');
    if (!box) return;
    var s = window.HubAuth.current();
    var mine = [];
    for (var i = 0; i < bookings.length; i++) {
      var b = bookings[i];
      if (!b || b.kind === 'block' || !s) continue;
      if (String(b.email).toLowerCase() !== String(s.email).toLowerCase()) continue;
      if (b.status === 'canceled') continue;
      mine.push(b);
    }
    mine = C.sortBookings(mine);
    if (cnt) cnt.textContent = mine.length + '건';
    if (!mine.length) {
      box.innerHTML = '<p class="empty">신청한 예약이 없습니다. 위에서 빈 시간을 골라 신청해 보세요.</p>';
      return;
    }
    var html = [];
    for (var j = 0; j < mine.length; j++) {
      var b = mine[j];
      var canCancel = (b.status === 'pending' || b.status === 'approved');
      html.push(
        '<div class="rowItem">' +
        '<div class="rowDate"><b>' + esc(C.shortLabel(b.date)) + '</b><span>' + esc(C.weekday(b.date)) + '</span></div>' +
        '<div class="rowMain">' +
        '<p class="rowTitle"><b>' + esc(b.start) + '~' + esc(b.end) + '</b> · ' + esc(roomName(b.roomId)) + '</p>' +
        '<p class="rowSub">' + esc(trim(b.dept) || '—') + ' · ' + esc(b.headcount || 0) + '명</p>' +
        '<p class="rowSub">' + esc(b.purpose) + '</p>' +
        '</div>' +
        '<div class="rowSide">' + statusChip(b.status) +
        (canCancel ? '<button class="btn sm ghost" type="button" data-act="cancel" data-id="' + esc(b.id) + '">취소</button>' : '') +
        '</div></div>'
      );
    }
    box.innerHTML = html.join('');
  }

  function roomName(id) {
    for (var i = 0; i < rooms.length; i++) {
      if (rooms[i].id === id) return rooms[i].name;
    }
    return id;
  }

  /* ---------------- 모달 ---------------- */
  function showModal(opts) {
    return new Promise(function (resolve) {
      var m = $('rmModal');
      if (!m) { resolve({ value: 'close' }); return; }
      var t = $('rmModalTitle'), body = $('rmModalBody'), foot = $('rmModalFoot');
      if (t) t.textContent = opts.title || '';
      if (body) body.innerHTML = opts.bodyHtml || '';
      if (foot) {
        foot.innerHTML = '';
        var acts = opts.actions && opts.actions.length ? opts.actions : [{ label: '닫기', value: 'close', primary: true }];
        for (var i = 0; i < acts.length; i++) {
          (function (a) {
            var b = document.createElement('button');
            b.type = 'button';
            b.className = 'btn sm ' + (a.primary ? 'primary' : (a.kind || 'ghost'));
            b.textContent = a.label;
            b.addEventListener('click', function () {
              var data = typeof a.collect === 'function' ? a.collect(m) : null;
              if (typeof a.validate === 'function') {
                var message = a.validate(m, data);
                if (message) {
                  var box = m.querySelector('.modalErr');
                  if (box) { box.textContent = message; box.className = 'fErr on modalErr'; }
                  return;
                }
              }
              closeModal();
              resolve({ value: a.value, data: data });
            });
            foot.appendChild(b);
          })(acts[i]);
        }
      }
      m.classList.add('on');
      m.setAttribute('aria-hidden', 'false');
      if (typeof opts.onMount === 'function') opts.onMount(m);
    });
  }
  function closeModal() {
    var m = $('rmModal');
    if (!m) return;
    m.classList.remove('on');
    m.setAttribute('aria-hidden', 'true');
  }

  /* ---------------- 신청 ---------------- */
  function submitBooking(ev) {
    if (ev) ev.preventDefault();
    var s = window.HubAuth.current();
    if (!s) { toast('로그인 후 신청할 수 있습니다.'); return; }

    var draft = {
      roomId: state.draft.roomId,
      date: (($('rmFormDate') || {}).value) || state.date,
      start: state.draft.start,
      end: state.draft.end,
      dept: trim(state.draft.dept),
      purpose: trim(state.draft.purpose),
      headcount: state.draft.headcount
    };
    var check = C.validateDraft(draft, { bookings: bookings, rooms: rooms });
    if (!check.ok) {
      showErrors(check.errors);
      if (check.conflicts.length) {
        var lines = [];
        for (var i = 0; i < check.conflicts.length; i++) {
          var b = check.conflicts[i];
          lines.push('<li><b>' + esc(b.start + '~' + b.end) + '</b> ' + esc(C.isBlock(b) ? (b.purpose || '사용 불가') : (b.name + ' · ' + C.statusLabel(b.status))) + '</li>');
        }
        showModal({
          title: '겹치는 예약이 있습니다',
          bodyHtml: '<p class="modalLead">선택한 시간에 이미 예약이나 차단이 있습니다. 다른 시간을 골라 주세요.</p><ul class="modalList">' + lines.join('') + '</ul>',
          actions: [{ label: '확인', value: 'ok', primary: true }]
        });
      }
      return;
    }

    var room = C.roomById(draft.roomId);
    var booking = {
      id: C.makeId(),
      kind: 'booking',
      roomId: draft.roomId,
      roomName: room ? room.name : draft.roomId,
      date: draft.date,
      start: draft.start,
      end: draft.end,
      name: s.name,
      email: s.email,
      dept: draft.dept,
      purpose: draft.purpose,
      headcount: draft.headcount,
      status: 'pending',
      createdAt: C.isoNow(),
      updatedAt: C.isoNow(),
      decidedBy: ''
    };

    bookings.push(booking);
    C.saveBooking(booking);
    renderBoard(); renderMy(); renderDate(); emitChanged();

    state.draft.purpose = '';
    var purposeEl = $('rmPurpose');
    if (purposeEl) purposeEl.value = '';
    clearErrors();

    showModal({
      title: '신청이 접수되었습니다',
      bodyHtml: '<p class="modalLead">' + esc(C.dateLabel(booking.date)) + ' <b>' + esc(booking.start + '~' + booking.end) + '</b><br>' + esc(room ? room.name : '') + ' · ' + esc(booking.purpose) + '</p>' +
        '<p class="modalNote">관리자 승인 전까지는 <b>승인 대기</b>로 표시됩니다. 승인되면 예약이 확정됩니다.</p>',
      actions: [{ label: '확인', value: 'ok', primary: true }]
    });

    if (sync.url) {
      setSync('busy');
      window.HubApi.createBooking(booking).then(function (res) {
        if (!res || res.ok !== true) {
          var err = (res && res.error) || '구글 시트에 저장하지 못했습니다.';
          if (res && res.code === 'conflict') {
            /* 서버에 더 새로운 예약이 있었다 → 이 화면의 신청을 되돌린다 */
            C.removeBooking(booking.id);
            C.replaceBookings(bookings.filter(function (x) { return x.id !== booking.id; }));
            refreshLocal(); renderAll();
            showModal({
              title: '다른 분이 먼저 예약했습니다',
              bodyHtml: '<p class="modalLead">' + esc(err) + '</p><p class="modalNote">목록을 새로 불러왔습니다. 다른 시간을 선택해 주세요.</p>',
              actions: [{ label: '확인', value: 'ok', primary: true }]
            });
          }
          throw new Error(err);
        }
        if (res.booking) C.saveBooking(res.booking);
        refreshLocal(); renderAll();
        setSync('cloud');
      }).catch(function (e) {
        setSync('error', (e && e.message) || '');
        toast('이 브라우저에는 저장했습니다. 구글 시트 연결을 확인해 주세요.');
      });
    } else {
      toast('신청이 접수되었습니다.');
    }
  }

  function cancelBooking(id) {
    var b = null;
    for (var i = 0; i < bookings.length; i++) if (bookings[i].id === id) b = bookings[i];
    if (!b) return;
    showModal({
      title: '예약을 취소할까요?',
      bodyHtml: '<p class="modalLead">' + esc(C.dateLabel(b.date)) + ' <b>' + esc(b.start + '~' + b.end) + '</b><br>' + esc(roomName(b.roomId)) + ' · ' + esc(b.purpose) + '</p>',
      actions: [
        { label: '그만두기', value: 'no' },
        { label: '예약 취소', value: 'yes', kind: 'danger', primary: true }
      ]
    }).then(function (r) {
      if (r.value !== 'yes') return;
      b.status = 'canceled';
      b.updatedAt = C.isoNow();
      C.saveBooking(b);
      refreshLocal(); renderAll(); emitChanged();
      toast('예약을 취소했습니다.');
      if (sync.url) {
        setSync('busy');
        window.HubApi.updateBookingStatus(b.id, 'canceled', (window.HubAuth.current() || {}).name || '').then(function (res) {
          if (!res || res.ok !== true) throw new Error((res && res.error) || '');
          setSync('cloud');
        }).catch(function (e) {
          setSync('error', (e && e.message) || '');
          toast('시트에는 반영하지 못했습니다.');
        });
      }
    });
  }

  function openSlotDetail(id) {
    var b = null;
    for (var i = 0; i < bookings.length; i++) if (bookings[i].id === id) b = bookings[i];
    if (!b) return;
    var s = window.HubAuth.current() || {};
    var mine = String(b.email).toLowerCase() === String(s.email).toLowerCase();
    var lines = [
      '<dl class="defList">',
      '<div><dt>일시</dt><dd>' + esc(C.dateLabel(b.date)) + ' ' + esc(b.start + '~' + b.end) + '</dd></div>',
      '<div><dt>호실</dt><dd>' + esc(roomName(b.roomId)) + '</dd></div>',
      '<div><dt>상태</dt><dd>' + statusChip(b.status) + '</dd></div>'
    ];
    if (b.kind === 'block') {
      lines.push('<div><dt>사유</dt><dd>' + esc(b.purpose) + '</dd></div>');
    } else {
      lines.push('<div><dt>신청자</dt><dd>' + esc(b.name) + (b.dept ? ' · ' + esc(b.dept) : '') + '</dd></div>');
      lines.push('<div><dt>목적</dt><dd>' + esc(b.purpose) + '</dd></div>');
      lines.push('<div><dt>인원</dt><dd>' + esc(b.headcount || 0) + '명</dd></div>');
    }
    lines.push('</dl>');
    var acts = [{ label: '닫기', value: 'close' }];
    if (mine && b.kind !== 'block' && (b.status === 'pending' || b.status === 'approved')) {
      acts.push({ label: '예약 취소', value: 'cancel', kind: 'danger', primary: true });
    } else {
      acts[0].primary = true;
    }
    showModal({
      title: b.kind === 'block' ? '사용 불가 시간' : '예약 상세',
      bodyHtml: lines.join(''),
      actions: acts
    }).then(function (r) {
      if (r.value === 'cancel') cancelBooking(b.id);
    });
  }

  /* ---------------- 관리자 ---------------- */
  /* 권한에 따라 관리자 콘솔 메뉴를 고른다 : 회의실 관리 = can('rooms'), 앱 관리 = can('apps'),
     드라이브 연결·권한 관리 = 관리자만 */
  function adminTabs() {
    var A = window.HubAuth;
    var t = [];
    if (A.can('rooms')) t.push(['bookings', '예약 관리'], ['blocks', '차단 관리'], ['rooms', '호실 설정']);
    if (A.isAdmin()) t.push(['drive', '드라이브 연결']);
    if (A.can('apps')) t.push(['apps', '앱 관리']);
    if (A.isAdmin()) t.push(['perms', '권한 관리']);
    return t;
  }
  function adminTabAllowed(tab) {
    var t = adminTabs();
    for (var i = 0; i < t.length; i++) if (t[i][0] === tab) return true;
    return false;
  }
  function renderAdminTabs() {
    var box = $('rmAdminTabs');
    if (!box) return;
    var tabs = adminTabs();
    var html = [];
    for (var i = 0; i < tabs.length; i++) {
      var on = state.adminTab === tabs[i][0];
      html.push('<button type="button" role="tab" data-act="admin-tab" data-tab="' + tabs[i][0] + '" aria-selected="' + on + '" class="' + (on ? 'on' : '') + '">' + tabs[i][1] +
        (tabs[i][0] === 'bookings' ? ' <span class="tabCount" id="rmPendingBadge"></span>' : '') + '</button>');
    }
    box.innerHTML = html.join('');
  }

  function renderAdmin() {
    if (!adminTabAllowed(state.adminTab)) {
      var t = adminTabs();
      state.adminTab = t.length ? t[0][0] : 'bookings';
    }
    renderAdminTabs();
    var box = $('rmAdminBody');
    if (!box) return;
    if (state.adminTab === 'bookings') box.innerHTML = adminBookingsHtml();
    else if (state.adminTab === 'blocks') { box.innerHTML = adminBlocksHtml(); buildBlockTimes(); }
    else if (state.adminTab === 'rooms') box.innerHTML = adminRoomsHtml();
    else if (state.adminTab === 'drive') box.innerHTML = adminDriveHtml();
    else if (state.adminTab === 'perms') box.innerHTML = adminPermsHtml();
    else box.innerHTML = adminAppsHtml();
    updatePendingBadge();
  }

  function updatePendingBadge() {
    var n = C.pendingCount(bookings);
    var a = $('rmPendingBadge'), b = $('rmPendingDot');
    if (a) { a.textContent = n ? String(n) : ''; a.className = 'tabCount' + (n ? '' : ' hide'); }
    if (b) { b.textContent = n ? String(n) : ''; b.className = 'tabCount' + (n ? '' : ' hide'); }
  }

  function adminBookingsHtml() {
    var f = state.filters;
    var list = [];
    for (var i = 0; i < bookings.length; i++) {
      var b = bookings[i];
      if (!b || b.kind === 'block') continue;
      if (f.date && b.date !== f.date) continue;
      if (f.room && b.roomId !== f.room) continue;
      if (f.status && b.status !== f.status) continue;
      list.push(b);
    }
    list.sort(function (a, b) {
      if (a.date !== b.date) return a.date < b.date ? -1 : 1;
      return (C.timeToMin(a.start) || 0) - (C.timeToMin(b.start) || 0);
    });

    var roomOpts = ['<option value="">전체 호실</option>'];
    for (var r = 0; r < rooms.length; r++) {
      roomOpts.push('<option value="' + esc(rooms[r].id) + '"' + (f.room === rooms[r].id ? ' selected' : '') + '>' + esc(rooms[r].name) + '</option>');
    }
    var stOpts = ['<option value="">전체 상태</option>'];
    var sts = ['pending', 'approved', 'rejected', 'canceled'];
    for (var s = 0; s < sts.length; s++) {
      stOpts.push('<option value="' + sts[s] + '"' + (f.status === sts[s] ? ' selected' : '') + '>' + esc(C.statusLabel(sts[s])) + '</option>');
    }

    var rows = [];
    if (!list.length) rows.push('<p class="empty">조건에 맞는 예약이 없습니다.</p>');
    for (var j = 0; j < list.length; j++) {
      var b2 = list[j];
      var btns = [];
      if (b2.status === 'pending') {
        btns.push('<button class="miniBtn ok" type="button" data-act="approve" data-id="' + esc(b2.id) + '">승인</button>');
        btns.push('<button class="miniBtn" type="button" data-act="reject" data-id="' + esc(b2.id) + '">반려</button>');
      } else if (b2.status === 'approved') {
        btns.push('<button class="miniBtn" type="button" data-act="reject" data-id="' + esc(b2.id) + '">예약 취소</button>');
      }
      btns.push('<button class="miniBtn" type="button" data-act="edit" data-id="' + esc(b2.id) + '">수정</button>');
      btns.push('<button class="miniBtn danger" type="button" data-act="del" data-id="' + esc(b2.id) + '">삭제</button>');
      rows.push(
        '<div class="rowItem">' +
        '<div class="rowDate"><b>' + esc(C.shortLabel(b2.date)) + '</b><span>' + esc(C.weekday(b2.date)) + '</span></div>' +
        '<div class="rowMain">' +
        '<p class="rowTitle"><b>' + esc(b2.start + '~' + b2.end) + '</b> · ' + esc(roomName(b2.roomId)) + (b2.sample ? ' <span class="sampleTag">예시</span>' : '') + '</p>' +
        '<p class="rowSub">' + esc(b2.name) + ' · ' + esc(trim(b2.dept) || '—') + ' · ' + esc(b2.headcount || 0) + '명</p>' +
        '<p class="rowSub">' + esc(b2.purpose) + '</p>' +
        '</div>' +
        '<div class="rowSide">' + statusChip(b2.status) + '<div class="rowBtns">' + btns.join('') + '</div></div>' +
        '</div>'
      );
    }

    return [
      '<div class="card adminCard">',
      '  <div class="adminFilters">',
      '    <label class="srOnly" for="rmFDate">날짜</label><input type="date" id="rmFDate" value="' + esc(f.date) + '">',
      '    <label class="srOnly" for="rmFRoom">호실</label><select id="rmFRoom">' + roomOpts.join('') + '</select>',
      '    <label class="srOnly" for="rmFStatus">상태</label><select id="rmFStatus">' + stOpts.join('') + '</select>',
      '    <button class="btn sm ghost" type="button" data-act="filter-clear">초기화</button>',
      '    <span class="adminCount">' + list.length + '건</span>',
      '  </div>',
      '  <div class="rows">' + rows.join('') + '</div>',
      '</div>'
    ].join('\n');
  }

  function adminBlocksHtml() {
    var roomOpts = [];
    for (var i = 0; i < rooms.length; i++) {
      roomOpts.push('<option value="' + esc(rooms[i].id) + '"' + (state.draft.roomId === rooms[i].id ? ' selected' : '') + '>' + esc(rooms[i].name) + '</option>');
    }
    var list = [];
    for (var j = 0; j < bookings.length; j++) {
      if (bookings[j] && bookings[j].kind === 'block') list.push(bookings[j]);
    }
    list.sort(function (a, b) { return a.date < b.date ? -1 : (a.date > b.date ? 1 : 0); });
    var rows = [];
    if (!list.length) rows.push('<p class="empty">등록된 사용 불가 시간이 없습니다.</p>');
    for (var k = 0; k < list.length; k++) {
      var b = list[k];
      rows.push(
        '<div class="rowItem">' +
        '<div class="rowDate"><b>' + esc(C.shortLabel(b.date)) + '</b><span>' + esc(C.weekday(b.date)) + '</span></div>' +
        '<div class="rowMain">' +
        '<p class="rowTitle"><b>' + esc(b.start + '~' + b.end) + '</b> · ' + esc(roomName(b.roomId)) + '</p>' +
        '<p class="rowSub">' + esc(b.purpose) + (b.sample ? ' <span class="sampleTag">예시</span>' : '') + '</p>' +
        '</div>' +
        '<div class="rowSide"><span class="chip blocked">사용 불가</span>' +
        '<div class="rowBtns"><button class="miniBtn danger" type="button" data-act="block-del" data-id="' + esc(b.id) + '">해제</button></div></div>' +
        '</div>'
      );
    }
    return [
      '<div class="card adminCard pad">',
      '  <h3 class="adminH3">사용 불가 시간 등록</h3>',
      '  <p class="adminHelp">점검·내부 행사 등으로 비워 둘 시간을 등록합니다. 등록된 시간에는 신청할 수 없습니다.</p>',
      '  <div class="blockForm">',
      '    <label class="srOnly" for="rmBRoom">호실</label><select id="rmBRoom">' + roomOpts.join('') + '</select>',
      '    <label class="srOnly" for="rmBDate">날짜</label><input type="date" id="rmBDate" value="' + esc(state.date) + '">',
      '    <label class="srOnly" for="rmBStart">시작</label><select id="rmBStart"></select>',
      '    <span class="tilde">~</span>',
      '    <label class="srOnly" for="rmBEnd">종료</label><select id="rmBEnd"></select>',
      '    <input type="text" id="rmBReason" placeholder="사유 (예: 내부 행사 준비)" class="wide">',
      '    <button class="btn primary sm" type="button" data-act="block-add">등록</button>',
      '  </div>',
      '  <em class="fErr" id="rmBErr"></em>',
      '  <div class="rows">' + rows.join('') + '</div>',
      '</div>'
    ].join('\n');
  }

  function adminRoomsHtml() {
    var html = ['<div class="card adminCard pad"><h3 class="adminH3">호실 운영 설정</h3><p class="adminHelp">운영 시간과 안내 문구를 바꾸면 예약 화면의 시간표에 바로 반영됩니다.</p><div class="roomCfgGrid">'];
    for (var i = 0; i < rooms.length; i++) {
      var r = rooms[i];
      html.push(
        '<div class="roomCfg" data-room="' + esc(r.id) + '">',
        '  <div class="roomCfgHead"><span class="floorBadge sm" aria-hidden="true">' + esc(r.floor) + '</span><h4>' + esc(r.name) + '</h4></div>',
        '  <div class="fld2">',
        '    <div class="fld"><label for="rmOpen-' + esc(r.id) + '">시작</label><input type="time" id="rmOpen-' + esc(r.id) + '" value="' + esc(r.open) + '" step="1800"></div>',
        '    <div class="fld"><label for="rmClose-' + esc(r.id) + '">종료</label><input type="time" id="rmClose-' + esc(r.id) + '" value="' + esc(r.close) + '" step="1800"></div>',
        '  </div>',
        '  <div class="fld"><label for="rmCap-' + esc(r.id) + '">정원(명)</label><input type="number" id="rmCap-' + esc(r.id) + '" value="' + r.capacity + '" min="1" max="200" inputmode="numeric"></div>',
        '  <div class="fld"><label for="rmNotice-' + esc(r.id) + '">안내 문구</label><textarea id="rmNotice-' + esc(r.id) + '" rows="2">' + esc(r.notice || '') + '</textarea></div>',
        '  <button class="btn sm" type="button" data-act="room-save" data-room="' + esc(r.id) + '">저장</button>',
        '  <em class="fErr" id="rmCfgErr-' + esc(r.id) + '"></em>',
        '</div>'
      );
    }
    html.push('</div></div>');
    return html.join('\n');
  }

  function adminDriveHtml() {
    var url = window.HubApi.readUrl();
    return [
      '<div class="card adminCard pad">',
      '  <h3 class="adminH3">구글 드라이브(스프레드시트) 연결</h3>',
      '  <p class="adminHelp">Apps Script 웹 앱 주소를 넣으면 예약과 호실 설정이 구글 스프레드시트에 저장됩니다. 비워 두면 이 브라우저에만 저장됩니다.</p>',
      '  <div class="fld"><label for="rmApiUrl">웹 앱 주소</label><input type="url" id="rmApiUrl" spellcheck="false" placeholder="https://script.google.com/macros/s/..../exec" value="' + esc(url) + '"></div>',
      '  <div class="actions">',
      '    <button class="btn sm" type="button" data-act="drive-test">연결 테스트</button>',
      '    <button class="btn sm primary" type="button" data-act="drive-save">저장</button>',
      '    <button class="btn sm ghost" type="button" data-act="drive-clear">연결 해제</button>',
      '  </div>',
      '  <p class="testState" id="rmDriveState">' + (url ? '연결 주소가 저장되어 있습니다.' : '아직 연결하지 않았습니다.') + '</p>',
      '  <details class="help"><summary>주소는 어디서 얻나요?</summary><ol>' +
      '<li>구글 드라이브에서 새 <b>스프레드시트</b>를 만듭니다.</li>' +
      '<li><b>확장 프로그램 &gt; Apps Script</b>를 열고 <code>gas/Code.gs</code> 내용을 붙여넣습니다.</li>' +
      '<li><b>배포 &gt; 새 배포 &gt; 웹 앱</b> (실행: 나, 액세스: 모든 사용자)으로 배포합니다.</li>' +
      '<li>나오는 주소를 위 칸에 붙여넣고 저장합니다.</li></ol></details>',
      '</div>'
    ].join('\n');
  }

  function appsEnabled() {
    var off = [];
    try { off = JSON.parse(localStorage.getItem('hub:apps:off') || '[]'); } catch (e) { off = []; }
    if (!Array.isArray(off)) off = [];
    return off;
  }

  function adminAppsHtml() {
    var c = window.WEB_HUB_CONFIG || {};
    var apps = Array.isArray(c.APPS) ? c.APPS : [];
    var off = appsEnabled();
    var rows = [];
    for (var i = 0; i < apps.length; i++) {
      var a = apps[i];
      var on = off.indexOf(a.id) < 0;
      rows.push(
        '<div class="appRow">',
        '  <span class="appIcon" aria-hidden="true">' + esc(a.icon || '📄') + '</span>',
        '  <div class="appTxt"><b>' + esc(a.name) + '</b><small>' + esc(a.desc || '') + '</small></div>',
        '  <label class="switch"><input type="checkbox" data-act="app-toggle" data-app="' + esc(a.id) + '"' + (on ? ' checked' : '') + '><span>표시</span></label>',
        '</div>'
      );
    }
    return [
      '<div class="card adminCard pad">',
      '  <h3 class="adminH3">앱 관리</h3>',
      '  <p class="adminHelp">워크스페이스에 보여 줄 앱을 고릅니다. 끄면 카드가 숨겨집니다.</p>',
      rows.join(''),
      '</div>'
    ].join('\n');
  }

  /* ---------------- 관리자 : 권한 관리 ---------------- */
  function permRecs() {
    try { return (window.HubStore && window.HubStore.list) ? (window.HubStore.list('permissions') || []) : []; }
    catch (e) { return []; }
  }
  function permFind(email) {
    var e = String(email || '').trim().toLowerCase();
    var l = permRecs();
    for (var i = 0; i < l.length; i++) if (String(l[i].email || l[i].id || '').toLowerCase() === e) return l[i];
    return null;
  }
  function permSave(rec) {
    try {
      rec.updatedAt = C.isoNow();
      window.HubStore.save('permissions', rec);
      return true;
    } catch (e) { return false; }
  }
  function permKeyBoxes(email, p) {
    var A = window.HubAuth, html = [];
    for (var i = 0; i < A.PERM_KEYS.length; i++) {
      var k = A.PERM_KEYS[i];
      html.push('<label class="permChk"><input type="checkbox" data-act="perm-toggle" data-email="' + esc(email) + '" data-key="' + esc(k) + '"' +
        (p[k] ? ' checked' : '') + '><span>' + esc(A.PERM_LABEL[k] || k) + '</span></label>');
    }
    return '<div class="permGrid">' + html.join('') + '</div>';
  }

  function adminPermsHtml() {
    var A = window.HubAuth;
    var admins = ((window.WEB_HUB_CONFIG || {}).ADMIN_EMAILS || []);
    var recs = permRecs();
    var html = [];

    html.push('<div class="card adminCard pad">');
    html.push('  <h3 class="adminH3">@g.deu.ac.kr 계정과 권한</h3>');
    html.push('  <p class="adminHelp">동의대 계정을 등록하고 영역별 관리 권한을 줍니다. 권한이 없으면 그 화면은 보기만 할 수 있고, 수정·삭제·관리자 콘솔은 열리지 않습니다. 권한을 “관리자”로 올리면 모든 영역을 관리할 수 있습니다.</p>');

    html.push('  <h4 class="permH4">기본 관리자</h4>');
    for (var i = 0; i < admins.length; i++) {
      html.push('<div class="permRow locked"><div class="permWho"><b>' + esc(admins[i]) + '</b>' +
        '<small>설정(config.js)에 등록된 관리자 · 모든 권한</small></div><span class="permTag adm">관리자 고정</span></div>');
    }

    html.push('  <h4 class="permH4">등록한 계정 <span class="adminCount">' + recs.length + '건</span></h4>');
    if (!recs.length) {
      html.push('<p class="empty">아직 등록한 계정이 없습니다. 아래에서 @g.deu.ac.kr 계정을 등록해 권한을 주세요.</p>');
    }
    for (var j = 0; j < recs.length; j++) {
      var r = recs[j];
      var email = String(r.email || r.id || '');
      var isAdm = (String(r.role || 'user').toLowerCase() === 'admin');
      var p = A.permsOf(email);
      html.push('<div class="permRow">');
      html.push('  <div class="permHead">');
      html.push('    <div class="permWho"><b>' + esc(email) + '</b><small>' + esc(r.name || '이름 미등록') +
        (r.updatedAt ? ' · ' + esc(C.shortLabel(String(r.updatedAt).slice(0, 10))) + ' 변경' : '') + '</small></div>');
      html.push('    <div class="permTools">');
      html.push('      <label class="permSel"><span class="srOnly">역할</span><select data-act="perm-role" data-email="' + esc(email) + '">' +
        '<option value="user"' + (isAdm ? '' : ' selected') + '>교직원</option>' +
        '<option value="admin"' + (isAdm ? ' selected' : '') + '>관리자</option></select></label>');
      html.push('      <button class="miniBtn danger" type="button" data-act="perm-del" data-email="' + esc(email) + '">삭제</button>');
      html.push('    </div>');
      html.push('  </div>');
      html.push(isAdm ? '<p class="permNote">관리자 · 모든 영역을 관리할 수 있습니다.</p>' : permKeyBoxes(email, p));
      html.push('</div>');
    }

    html.push('  <div class="permAdd">');
    html.push('    <div class="permAddFlds">');
    html.push('      <label class="fld"><span>계정</span><input type="email" id="rmPaEmail" placeholder="name@g.deu.ac.kr" autocomplete="off"></label>');
    html.push('      <label class="fld"><span>이름</span><input type="text" id="rmPaName" placeholder="예: 홍길동" autocomplete="off"></label>');
    html.push('      <label class="fld"><span>역할</span><select id="rmPaRole"><option value="user">교직원</option><option value="admin">관리자</option></select></label>');
    html.push('    </div>');
    html.push('    <button class="btn sm primary" type="button" data-act="perm-add">계정 등록</button>');
    html.push('    <p class="adminHelp">@g.deu.ac.kr · @deu.ac.kr 계정만 등록됩니다. 교직원으로 등록한 뒤 위 체크박스로 영역별 권한을 주세요.</p>');
    html.push('  </div>');
    html.push('</div>');
    return html.join('\n');
  }

  function permAdd() {
    var A = window.HubAuth;
    if (!A.isAdmin()) { toast('관리자만 계정 권한을 등록할 수 있습니다.'); return; }
    var email = String(($('rmPaEmail') || {}).value || '').trim().toLowerCase();
    var name = String(($('rmPaName') || {}).value || '').trim();
    var role = String(($('rmPaRole') || {}).value || 'user');
    if (!email || email.indexOf('@') < 1) { toast('계정(이메일)을 입력해 주세요.'); return; }
    if (!A.domainAllowed(email)) { toast('@g.deu.ac.kr 또는 @deu.ac.kr 계정만 등록할 수 있습니다.'); return; }
    if (permFind(email)) { toast('이미 등록된 계정입니다.'); return; }
    var rec = { id: email, email: email, name: name, role: role, perms: A.permAll(role === 'admin') };
    if (!permSave(rec)) { toast('권한을 저장하지 못했습니다.'); return; }
    renderAdmin();
    toast(name ? name + ' 계정을 등록했습니다.' : email + ' 계정을 등록했습니다.');
  }

  function permToggle(email, key, on) {
    if (!window.HubAuth.isAdmin()) { toast('관리자만 권한을 바꿀 수 있습니다.'); return; }
    var rec = permFind(email);
    if (!rec) return;
    if (String(rec.role || 'user').toLowerCase() === 'admin') return;  /* 관리자는 항상 모든 권한 */
    rec.perms = rec.perms || {};
    rec.perms[key] = !!on;
    if (!permSave(rec)) { toast('권한을 저장하지 못했습니다.'); return; }
    toast((window.HubAuth.PERM_LABEL[key] || key) + (on ? ' 권한을 주었습니다.' : ' 권한을 해제했습니다.'));
  }

  function permSetRole(email, role) {
    if (!window.HubAuth.isAdmin()) { toast('관리자만 역할을 바꿀 수 있습니다.'); return; }
    var rec = permFind(email);
    if (!rec) return;
    rec.role = (role === 'admin') ? 'admin' : 'user';
    rec.perms = window.HubAuth.permAll(rec.role === 'admin');
    if (!permSave(rec)) { toast('역할을 저장하지 못했습니다.'); return; }
    renderAdmin();
    toast(rec.role === 'admin' ? '관리자로 바꿨습니다.' : '교직원으로 바꿨습니다.');
  }

  function permDelete(email) {
    if (!window.HubAuth.isAdmin()) { toast('관리자만 권한을 삭제할 수 있습니다.'); return; }
    var rec = permFind(email);
    if (!rec) return;
    showModal({
      title: '이 계정의 권한을 지울까요?',
      bodyHtml: '<p class="modalLead"><b>' + esc(email) + '</b> 계정의 권한 기록을 지웁니다.</p><p class="modalNote">지우면 이 계정은 조회만 할 수 있습니다. @g.deu.ac.kr 계정 자체가 지워지는 것은 아닙니다.</p>',
      actions: [
        { label: '닫기', value: 'no' },
        { label: '삭제', value: 'yes', kind: 'danger', primary: true }
      ]
    }).then(function (r) {
      if (r.value !== 'yes') return;
      try { window.HubStore.remove('permissions', rec.id || email); } catch (e) {}
      renderAdmin();
      toast('권한 기록을 삭제했습니다.');
    });
  }

  function renderRole() {
    var n = $('rmRole');
    if (!n) return;
    var s = window.HubAuth.current();
    if (!s) { n.textContent = ''; n.hidden = true; return; }
    n.hidden = false;
    n.textContent = (window.HubAuth.isAdmin() ? '👑 관리자' : '👤 교직원') + ' · ' + s.name;
  }

  function renderAll() {
    renderRole();
    renderDate();
    renderRoomTabs();
    renderBoard();
    renderForm();
    renderMy();
    if (window.HubAuth.can('rooms') && state.pane === 'admin') renderAdmin();
    updatePendingBadge();
  }

  /* ---------------- 관리자 동작 ---------------- */
  function updateStatus(id, status) {
    var b = null;
    for (var i = 0; i < bookings.length; i++) if (bookings[i].id === id) b = bookings[i];
    if (!b) return;
    var me = window.HubAuth.current() || {};
    b.status = status;
    b.updatedAt = C.isoNow();
    b.decidedBy = me.name || '';
    C.saveBooking(b);
    refreshLocal(); renderAll(); emitChanged();
    toast(status === 'approved' ? '승인했습니다.' : '예약을 취소 처리했습니다.');
    if (sync.url) {
      setSync('busy');
      window.HubApi.updateBookingStatus(id, status, me.name || '').then(function (res) {
        if (!res || res.ok !== true) throw new Error((res && res.error) || '');
        setSync('cloud');
      }).catch(function (e) {
        setSync('error', (e && e.message) || '');
        toast('시트에는 반영하지 못했습니다.');
      });
    }
  }

  function deleteEntry(id) {
    var b = null;
    for (var i = 0; i < bookings.length; i++) if (bookings[i].id === id) b = bookings[i];
    if (!b) return;
    showModal({
      title: b.kind === 'block' ? '차단을 해제할까요?' : '예약을 삭제할까요?',
      bodyHtml: '<p class="modalLead">' + esc(C.dateLabel(b.date)) + ' <b>' + esc(b.start + '~' + b.end) + '</b><br>' + esc(roomName(b.roomId)) +
        (b.kind === 'block' ? ' · ' + esc(b.purpose) : ' · ' + esc(b.name)) + '</p><p class="modalNote">삭제한 기록은 되돌릴 수 없습니다. 기록을 남기려면 <b>취소</b>를 사용하세요.</p>',
      actions: [
        { label: '닫기', value: 'no' },
        { label: '삭제', value: 'yes', kind: 'danger', primary: true }
      ]
    }).then(function (r) {
      if (r.value !== 'yes') return;
      C.removeBooking(id);
      refreshLocal(); renderAll(); emitChanged();
      toast(b.kind === 'block' ? '차단을 해제했습니다.' : '예약을 삭제했습니다.');
      if (sync.url) {
        setSync('busy');
        window.HubApi.deleteBooking(id).then(function (res) {
          if (!res || res.ok !== true) throw new Error((res && res.error) || '');
          setSync('cloud');
        }).catch(function (e) {
          setSync('error', (e && e.message) || '');
          toast('시트에는 반영하지 못했습니다.');
        });
      }
    });
  }

  function editEntry(id) {
    var b = null;
    for (var i = 0; i < bookings.length; i++) if (bookings[i].id === id) b = bookings[i];
    if (!b) return;

    var roomOpts = [];
    for (var r = 0; r < rooms.length; r++) {
      roomOpts.push('<option value="' + esc(rooms[r].id) + '"' + (rooms[r].id === b.roomId ? ' selected' : '') + '>' + esc(rooms[r].name) + '</option>');
    }
    var body =
      '<div class="fld"><label for="rmEditRoom">호실</label><select id="rmEditRoom">' + roomOpts.join('') + '</select></div>' +
      '<div class="fld"><label for="rmEditDate">날짜</label><input type="date" id="rmEditDate" value="' + esc(b.date) + '"></div>' +
      '<div class="fld2">' +
      '  <div class="fld"><label for="rmEditStart">시작</label><input type="time" id="rmEditStart" value="' + esc(b.start) + '" step="1800"></div>' +
      '  <div class="fld"><label for="rmEditEnd">종료</label><input type="time" id="rmEditEnd" value="' + esc(b.end) + '" step="1800"></div>' +
      '</div>' +
      '<div class="fld"><label for="rmEditDept">부서</label><input type="text" id="rmEditDept" value="' + esc(b.dept || '') + '"></div>' +
      '<div class="fld"><label for="rmEditPurpose">목적</label><input type="text" id="rmEditPurpose" value="' + esc(b.purpose || '') + '"></div>' +
      '<div class="fld"><label for="rmEditHead">인원</label><input type="number" id="rmEditHead" min="1" max="200" value="' + esc(b.headcount || 1) + '"></div>' +
      '<p class="fErr modalErr" id="rmEditErr"></p>';

    showModal({
      title: '예약 수정',
      bodyHtml: body,
      actions: [
        { label: '닫기', value: 'no' },
        {
          label: '저장', value: 'save', primary: true,
          collect: function (m) {
            return {
              roomId: m.querySelector('#rmEditRoom').value,
              date: m.querySelector('#rmEditDate').value,
              start: m.querySelector('#rmEditStart').value,
              end: m.querySelector('#rmEditEnd').value,
              dept: m.querySelector('#rmEditDept').value,
              purpose: m.querySelector('#rmEditPurpose').value,
              headcount: m.querySelector('#rmEditHead').value
            };
          },
          validate: function (m, d) {
            if (!d) return '입력한 내용을 읽지 못했습니다.';
            var check = C.validateDraft({
              id: b.id, roomId: d.roomId, date: d.date, start: d.start, end: d.end,
              dept: d.dept, purpose: d.purpose, headcount: d.headcount
            }, { bookings: bookings, rooms: rooms });
            return check.ok ? null : check.errors[0].message;
          }
        }
      ]
    }).then(function (r) {
      if (r.value !== 'save' || !r.data) return;
      var d = r.data;
      b.roomId = d.roomId;
      b.date = d.date;
      b.start = d.start;
      b.end = d.end;
      b.dept = trim(d.dept);
      b.purpose = trim(d.purpose);
      b.headcount = parseInt(d.headcount, 10) || 1;
      b.updatedAt = C.isoNow();
      C.saveBooking(b);
      refreshLocal(); renderAll(); emitChanged();
      toast('예약을 수정했습니다.');
      if (sync.url) {
        setSync('busy');
        window.HubApi.updateBooking(b).then(function (res) {
          if (!res || res.ok !== true) throw new Error((res && res.error) || '');
          setSync('cloud');
        }).catch(function (e) {
          setSync('error', (e && e.message) || '');
          toast('시트에는 반영하지 못했습니다.');
        });
      }
    });
  }

  function addBlock() {
    var roomId = ($('rmBRoom') || {}).value;
    var date = ($('rmBDate') || {}).value;
    var start = ($('rmBStart') || {}).value;
    var end = ($('rmBEnd') || {}).value;
    var reason = trim(($('rmBReason') || {}).value);
    var err = $('rmBErr');
    function fail(msg) { if (err) { err.textContent = msg; err.className = 'fErr on'; } }
    if (err) { err.textContent = ''; err.className = 'fErr'; }

    if (!roomId) { fail('호실을 선택해 주세요.'); return; }
    if (!C.isValidDate(date)) { fail('날짜를 선택해 주세요.'); return; }
    if (!start || !end || C.timeToMin(start) == null || C.timeToMin(end) == null) { fail('시간을 선택해 주세요.'); return; }
    if (C.timeToMin(end) <= C.timeToMin(start)) { fail('종료 시간은 시작 시간보다 늦어야 합니다.'); return; }
    if (!reason) { fail('사유를 적어 주세요.'); return; }
    var room = C.roomById(roomId);
    if (room) {
      if (C.timeToMin(start) < C.timeToMin(room.open) || C.timeToMin(end) > C.timeToMin(room.close)) {
        fail(room.name + ' 운영 시간(' + room.open + '~' + room.close + ') 안에서 등록해 주세요.');
        return;
      }
    }
    var conflicts = C.conflictsWith({ roomId: roomId, date: date, start: start, end: end }, bookings);
    if (conflicts.length) {
      fail('같은 시간에 이미 예약이나 차단이 있습니다: ' + C.describeEntry(conflicts[0]));
      return;
    }

    var me = window.HubAuth.current() || {};
    var block = {
      id: C.makeId(), kind: 'block', roomId: roomId, date: date, start: start, end: end,
      name: me.name || '관리자', email: me.email || '', dept: '', purpose: reason, headcount: 0,
      status: 'blocked', createdAt: C.isoNow(), updatedAt: C.isoNow(), decidedBy: me.name || ''
    };
    bookings.push(block);
    C.saveBooking(block);
    refreshLocal(); renderAll(); emitChanged();
    toast('사용 불가 시간을 등록했습니다.');
    if (sync.url) {
      setSync('busy');
      window.HubApi.createBooking(block).then(function (res) {
        if (!res || res.ok !== true) throw new Error((res && res.error) || '');
        if (res.booking) C.saveBooking(res.booking);
        setSync('cloud');
      }).catch(function (e) {
        setSync('error', (e && e.message) || '');
      });
    }
  }

  function saveRoom(roomId) {
    var open = ($('rmOpen-' + roomId) || {}).value;
    var close = ($('rmClose-' + roomId) || {}).value;
    var cap = ($('rmCap-' + roomId) || {}).value;
    var notice = ($('rmNotice-' + roomId) || {}).value;
    var err = $('rmCfgErr-' + roomId);
    function fail(msg) { if (err) { err.textContent = msg; err.className = 'fErr on'; } }
    if (err) { err.textContent = ''; err.className = 'fErr'; }

    if (C.timeToMin(open) == null || C.timeToMin(close) == null) { fail('시간을 입력해 주세요.'); return; }
    if (C.timeToMin(close) <= C.timeToMin(open)) { fail('종료 시간은 시작 시간보다 늦어야 합니다.'); return; }
    var capacity = parseInt(cap, 10);
    if (!capacity || capacity < 1) { fail('정원을 1명 이상으로 입력해 주세요.'); return; }

    var room = { id: roomId, open: open, close: close, capacity: capacity, notice: trim(notice) };
    C.saveRoomConfigLocal(room);
    refreshLocal();
    var saved = C.roomById(roomId);
    if (saved) { room.name = saved.name; room.slotMin = saved.slotMin; }
    renderAll(); emitChanged();
    toast('호실 설정을 저장했습니다.');
    if (sync.url) {
      setSync('busy');
      window.HubApi.saveRoomConfig(room).then(function (res) {
        if (!res || res.ok !== true) throw new Error((res && res.error) || '');
        setSync('cloud');
      }).catch(function (e) {
        setSync('error', (e && e.message) || '');
      });
    }
  }

  /* ---------------- 이벤트 ---------------- */
  function onClick(e) {
    var t = e.target;
    var hit = t.closest ? t.closest('[data-act]') : null;
    if (!hit) return;
    var act = hit.getAttribute('data-act');

    if (act === 'pick-date') {
      state.date = hit.getAttribute('data-date');
      refreshLocal(); renderAll();
    } else if (act === 'go-home') {
      if (window.__HUB && typeof window.__HUB.route === 'function') window.__HUB.route('home', true);
      else { try { location.href = '../../index.html'; } catch (e) {} }
    } else if (act === 'gate-admin') {
      if (window.HubAuth.isAdmin()) { remount(); return; }
      toast('관리자 계정으로 로그인해 주세요.');
    } else if (act === 'gate-user') {
      if (window.HubAuth.isSignedIn()) { remount(); return; }
      toast('@g.deu.ac.kr 계정으로 로그인해 주세요.');
    } else if (act === 'room-tab') {
      state.view = hit.getAttribute('data-room');
      if (state.view !== 'all') state.draft.roomId = state.view;
      renderAll();
    } else if (act === 'slot') {
      var rid = hit.getAttribute('data-room');
      var st = hit.getAttribute('data-start');
      var en = hit.getAttribute('data-end');
      var id = hit.getAttribute('data-id');
      if (id) { openSlotDetail(id); return; }
      if (hit.classList.contains('past') || hit.disabled) return;
      state.draft.roomId = rid;
      state.draft.start = st;
      state.draft.end = en;
      renderForm(); renderBoard();
      var card = $('rmForm');
      if (card && card.scrollIntoView) { try { card.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (err) {} }
      toast(roomName(rid) + ' ' + st + '~' + en + ' 선택');
    } else if (act === 'pane') {
      state.pane = hit.getAttribute('data-pane');
      var pr = $('rmPaneRooms'), pa = $('rmPaneAdmin');
      if (pr) pr.hidden = state.pane !== 'rooms';
      if (pa) pa.hidden = state.pane !== 'admin';
      var segs = rootEl.querySelectorAll('#rmSeg [data-pane]');
      for (var i = 0; i < segs.length; i++) segs[i].setAttribute('aria-selected', String(segs[i].getAttribute('data-pane') === state.pane));
      if (state.pane === 'admin') renderAdmin();
    } else if (act === 'admin-tab') {
      var wantTab = hit.getAttribute('data-tab');
      if (!adminTabAllowed(wantTab)) return;
      state.adminTab = wantTab;
      renderAdmin();
    } else if (act === 'filter-clear') {
      state.filters = { date: '', room: '', status: '' };
      renderAdmin();
    } else if (act === 'approve') {
      updateStatus(hit.getAttribute('data-id'), 'approved');
    } else if (act === 'reject') {
      updateStatus(hit.getAttribute('data-id'), 'rejected');
    } else if (act === 'del') {
      deleteEntry(hit.getAttribute('data-id'));
    } else if (act === 'block-del') {
      deleteEntry(hit.getAttribute('data-id'));
    } else if (act === 'edit') {
      editEntry(hit.getAttribute('data-id'));
    } else if (act === 'cancel') {
      cancelBooking(hit.getAttribute('data-id'));
    } else if (act === 'block-add') {
      addBlock();
    } else if (act === 'room-save') {
      saveRoom(hit.getAttribute('data-room'));
    } else if (act === 'drive-test') {
      driveTest();
    } else if (act === 'drive-save') {
      driveSave();
    } else if (act === 'drive-clear') {
      driveClear();
    } else if (act === 'perm-add') {
      permAdd();
    } else if (act === 'perm-del') {
      permDelete(hit.getAttribute('data-email'));
    }
  }

  function onChange(e) {
    var t = e.target;
    if (!t) return;
    if (t.getAttribute && t.getAttribute('data-act') === 'app-toggle') {
      toggleApp(t.getAttribute('data-app'), t.checked);
      return;
    }
    if (t.getAttribute && t.getAttribute('data-act') === 'perm-toggle') {
      permToggle(t.getAttribute('data-email'), t.getAttribute('data-key'), t.checked);
      return;
    }
    if (t.getAttribute && t.getAttribute('data-act') === 'perm-role') {
      permSetRole(t.getAttribute('data-email'), t.value);
      return;
    }
    if (!t.id) return;
    var id = t.id;

    if (id === 'rmDate' || id === 'rmFormDate') {
      if (C.isValidDate(t.value)) {
        state.date = t.value;
        refreshLocal(); renderAll();
      }
      return;
    }
    if (id === 'rmPrev' || id === 'rmNext' || id === 'rmToday') return;

    if (id === 'rmRoom') {
      state.draft.roomId = t.value;
      state.draft.start = '';
      state.draft.end = '';
      renderForm(); renderBoard();
      return;
    }
    if (id === 'rmStart') {
      state.draft.start = t.value;
      state.draft.end = '';
      renderForm(); renderBoard();
      return;
    }
    if (id === 'rmEnd') {
      state.draft.end = t.value;
      renderBoard();
      return;
    }
    if (id === 'rmFDate' || id === 'rmFRoom' || id === 'rmFStatus') {
      state.filters.date = ($('rmFDate') || {}).value || '';
      state.filters.room = ($('rmFRoom') || {}).value || '';
      state.filters.status = ($('rmFStatus') || {}).value || '';
      renderAdmin();
      return;
    }
    if (id === 'rmBRoom') {
      buildBlockTimes();
      return;
    }
    if (id === 'rmBStart') {
      buildBlockTimes();
      return;
    }
  }

  function onInput(e) {
    var t = e.target;
    if (!t || !t.id) return;
    if (t.id === 'rmDept') state.draft.dept = t.value;
    else if (t.id === 'rmPurpose') state.draft.purpose = t.value;
    else if (t.id === 'rmHead') state.draft.headcount = parseInt(t.value, 10) || 0;
  }

  function buildBlockTimes() {
    var roomId = ($('rmBRoom') || {}).value;
    var room = C.roomById(roomId) || rooms[0];
    var sSel = $('rmBStart'), eSel = $('rmBEnd');
    if (!room || !sSel || !eSel) return;
    var starts = timeOptions(room, null, false);
    var prevStart = sSel.value;
    var start = starts.indexOf(prevStart) >= 0 ? prevStart : starts[0];
    sSel.innerHTML = optionHtml(starts, start);
    var ends = [];
    for (var t = C.timeToMin(start) + room.slotMin; t <= C.timeToMin(room.close); t += room.slotMin) ends.push(C.minToTime(t));
    var prevEnd = eSel.value;
    var end = ends.indexOf(prevEnd) >= 0 ? prevEnd : (ends[0] || '');
    eSel.innerHTML = optionHtml(ends, end);
  }

  function driveTest() {
    var input = $('rmApiUrl');
    var st = $('rmDriveState');
    var url = input ? trim(input.value) : '';
    if (!window.HubApi.looksLikeUrl(url)) {
      if (st) { st.textContent = 'https:// 로 시작하는 주소를 넣어 주세요.'; st.className = 'testState ng'; }
      return;
    }
    if (st) { st.textContent = '확인 중…'; st.className = 'testState'; }
    window.HubApi.ping(url).then(function (res) {
      if (!res || res.ok !== true) throw new Error((res && res.error) || '응답을 확인할 수 없습니다.');
      if (st) { st.textContent = '연결 성공 — [저장]을 누르면 적용됩니다.'; st.className = 'testState ok'; }
    }).catch(function (err) {
      if (st) { st.textContent = '연결 실패 — ' + ((err && err.message) || '주소를 확인하세요.'); st.className = 'testState ng'; }
    });
  }

  function driveSave() {
    var input = $('rmApiUrl');
    var url = input ? trim(input.value) : '';
    if (url && !window.HubApi.looksLikeUrl(url)) { toast('주소는 https:// 로 시작해야 합니다.'); return; }
    window.HubApi.setUrl(url);
    toast(url ? '연결 주소를 저장했습니다.' : '주소를 지웠습니다. 이 브라우저에만 저장됩니다.');
    syncInit();
    renderAdmin();
    emitApiChanged();
  }

  function driveClear() {
    window.HubApi.clearUrl();
    syncInit();
    renderAdmin();
    emitApiChanged();
    toast('연결을 해제했습니다.');
  }

  function toggleApp(id, on) {
    var off = appsEnabled();
    var i = off.indexOf(id);
    if (on && i >= 0) off.splice(i, 1);
    if (!on && i < 0) off.push(id);
    try { localStorage.setItem('hub:apps:off', JSON.stringify(off)); } catch (e) {}
    try { window.dispatchEvent(new Event('hub:apps-changed')); } catch (e) {}
    toast(on ? '앱을 표시합니다.' : '앱 카드를 숨겼습니다.');
  }

  function bind() {
    if (!rootEl.__rmBound) {
      rootEl.__rmBound = true;
      rootEl.addEventListener('click', onClick);
      rootEl.addEventListener('change', onChange);
      rootEl.addEventListener('input', onInput);
    }

    var prev = $('rmPrev'), next = $('rmNext'), today = $('rmToday'), reload = $('rmReload');
    if (prev) prev.addEventListener('click', function () { state.date = C.addDays(state.date, -1); refreshLocal(); renderAll(); });
    if (next) next.addEventListener('click', function () { state.date = C.addDays(state.date, 1); refreshLocal(); renderAll(); });
    if (today) today.addEventListener('click', function () { state.date = C.todayStr(); refreshLocal(); renderAll(); });
    if (reload) reload.addEventListener('click', function () {
      if (!window.HubApi.readUrl()) { toast('드라이브가 연결되어 있지 않습니다. 관리자 콘솔에서 연결해 주세요.'); return; }
      syncInit();
      toast('구글 시트에서 새로 불러옵니다.');
    });

    var form = $('rmForm');
    if (form) form.addEventListener('submit', submitBooking);

    var d = $('rmDate');
    if (d) d.addEventListener('click', function () { try { if (d.showPicker) d.showPicker(); } catch (e) {} });
  }

  /* ---------------- 로그인 안내(단독 페이지) ---------------- */
  function renderGate() {
    var clientId = window.HubAuth.googleClientId();
    var back = (window.__HUB && typeof window.__HUB.route === 'function')
      ? '<button class="btn sm ghost" type="button" data-act="go-home">← 워크스페이스로</button>'
      : '<a class="btn sm ghost" href="../../index.html">← 워크스페이스로</a>';
    rootEl.innerHTML = [
      '<div class="gate card">',
      '  <p class="eyebrow">SPACE RESERVATION</p>',
      '  <h2 class="secTitle">회의실 예약</h2>',
      '  <p class="gateLead">동의대학교 산학협력단 구성원만 이용할 수 있습니다.<br><b>@g.deu.ac.kr</b> 계정으로 로그인해 주세요.</p>',
      '  <div class="gateGoogle" id="rmGateGoogle"></div>',
      '  <p class="gateNote" id="rmGateNote">' + (clientId ? '' : '구글 로그인은 GOOGLE_CLIENT_ID 설정 후 사용할 수 있습니다.') + '</p>',
      '  <p class="gateMsg" id="rmGateMsg"></p>',
      back,
      '</div>'
    ].join('\n');

    if (clientId) {
      window.HubAuth.renderGoogleButton($('rmGateGoogle'), {
        onProfile: function (p, token) { var r = window.HubAuth.signIn(p, 'google', token); if (r.ok) remount(); else gateMsg(r.message); },
        onFail: function () { gateMsg('구글 로그인을 불러오지 못했습니다.'); }
      });
    }
  }
  function gateMsg(m) {
    var n = $('rmGateMsg');
    if (n) { n.textContent = m || ''; n.className = 'gateMsg on'; }
  }
  function remount() {
    if (rootEl) mount(rootEl, lastOpts);
  }

  /* ---------------- 시작 ---------------- */
  function mount(el, opts) {
    rootEl = el;
    lastOpts = opts || {};
    if (!rootEl) return;
    bind();
    if (lastOpts.mode === 'admin') state.pane = 'admin';
    else if (lastOpts.mode === 'rooms') state.pane = 'rooms';
    if (!window.HubAuth.can('rooms')) state.pane = 'rooms';

    renderShell();
    refreshLocal();
    if (!state.draft.roomId && rooms.length) state.draft.roomId = rooms[0].id;
    state.draft.date = state.date;
    bind();
    renderAll();
    syncInit();
  }

  function unmount() {
    if (rootEl) rootEl.innerHTML = '';
    rootEl = null;
  }

  return {
    mount: mount,
    unmount: unmount,
    seedIfEmpty: seedIfEmpty,
    refresh: function () { refreshLocal(); renderAll(); },
    state: state,
    sync: sync
  };
})();
