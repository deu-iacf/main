/* =========================================================
   동의대 산학협력단 AI 허브 — 회의실 예약 규칙(화면과 분리)
   ---------------------------------------------------------
   · 시간 계산, 슬롯 만들기, 겹침 검사, 신청 검증
   · 브라우저 저장(localStorage) 읽기/쓰기
   화면 없이도 시험할 수 있도록 DOM 을 쓰지 않습니다.
   ========================================================= */
window.RoomsCore = (function () {
  'use strict';

  var K = {
    ids: 'rooms:ids',
    booking: 'rooms:b:',
    roomCfg: 'rooms:c:'
  };

  var STATUS_LABEL = {
    pending: '승인 대기',
    approved: '승인됨',
    rejected: '반려됨',
    canceled: '취소됨',
    blocked: '사용 불가'
  };

  function trim(v) { return String(v == null ? '' : v).trim(); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  /* ---------- 시간 ---------- */
  function timeToMin(t) {
    var m = /^(\d{1,2}):(\d{2})$/.exec(trim(t));
    if (!m) return null;
    var h = parseInt(m[1], 10), mi = parseInt(m[2], 10);
    if (h > 23 || mi > 59) return null;
    return h * 60 + mi;
  }
  function minToTime(v) {
    v = Math.max(0, Math.min(24 * 60, Math.round(v)));
    return pad2(Math.floor(v / 60)) + ':' + pad2(v % 60);
  }

  /* ---------- 날짜 ---------- */
  function fmtDate(d) {
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function parseDate(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trim(s));
    if (!m) return null;
    var d = new Date(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10));
    if (fmtDate(d) !== trim(s)) return null;
    return d;
  }
  function isValidDate(s) { return !!parseDate(s); }
  function todayStr() { return fmtDate(new Date()); }
  function addDays(dateStr, n) {
    var d = parseDate(dateStr);
    if (!d) return '';
    d.setDate(d.getDate() + n);
    return fmtDate(d);
  }
  function diffDays(a, b) {
    var d1 = parseDate(a), d2 = parseDate(b);
    if (!d1 || !d2) return 0;
    return Math.round((d2.getTime() - d1.getTime()) / 86400000);
  }
  var WD = ['일', '월', '화', '수', '목', '금', '토'];
  function weekday(dateStr) {
    var d = parseDate(dateStr);
    return d ? WD[d.getDay()] : '';
  }
  function isWeekend(dateStr) {
    var d = parseDate(dateStr);
    return d ? (d.getDay() === 0 || d.getDay() === 6) : false;
  }
  /* 2026-12-07 → 12월 7일 (월) */
  function dateLabel(dateStr, withYear) {
    var d = parseDate(dateStr);
    if (!d) return dateStr;
    var head = withYear ? (d.getFullYear() + '년 ') : '';
    return head + (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + WD[d.getDay()] + ')';
  }
  function shortLabel(dateStr) {
    var d = parseDate(dateStr);
    if (!d) return dateStr;
    return (d.getMonth() + 1) + '/' + d.getDate();
  }
  function nowMin() {
    var d = new Date();
    return d.getHours() * 60 + d.getMinutes();
  }

  /* ---------- 저장소 ---------- */
  function ls() {
    try { return window.localStorage; } catch (e) { return null; }
  }
  function readJSON(key, dflt) {
    var s = ls();
    if (!s) return dflt;
    try {
      var raw = s.getItem(key);
      return raw == null ? dflt : JSON.parse(raw);
    } catch (e) { return dflt; }
  }
  function writeJSON(key, v) {
    var s = ls();
    if (!s) return false;
    try { s.setItem(key, JSON.stringify(v)); return true; } catch (e) { return false; }
  }
  function dropKey(key) {
    var s = ls();
    if (!s) return;
    try { s.removeItem(key); } catch (e) {}
  }

  /* ---------- 호실 ---------- */
  function configRooms() {
    var c = window.WEB_HUB_CONFIG || {};
    return Array.isArray(c.ROOMS) ? c.ROOMS : [];
  }
  function defaultRoom(id) {
    var list = configRooms();
    for (var i = 0; i < list.length; i++) {
      if (list[i] && list[i].id === id) return list[i];
    }
    return null;
  }
  function mergeRoom(base, over) {
    var r = {}, k;
    for (k in base) { if (Object.prototype.hasOwnProperty.call(base, k)) r[k] = base[k]; }
    if (over && typeof over === 'object') {
      var fields = ['name', 'use', 'capacity', 'open', 'close', 'slotMin', 'notice', 'floor', 'equipment'];
      for (var i = 0; i < fields.length; i++) {
        var f = fields[i];
        if (over[f] != null && over[f] !== '') r[f] = over[f];
      }
    }
    if (timeToMin(r.open) == null) r.open = '09:00';
    if (timeToMin(r.close) == null) r.close = '18:00';
    if (timeToMin(r.close) <= timeToMin(r.open)) r.close = minToTime(Math.min(24 * 60 - 30, timeToMin(r.open) + 9 * 60));
    var step = parseInt(r.slotMin, 10);
    r.slotMin = (step >= 15 && step <= 120) ? step : 30;
    var cap = parseInt(r.capacity, 10);
    r.capacity = (cap > 0 && cap <= 200) ? cap : 12;
    return r;
  }
  function rooms() {
    var list = configRooms(), out = [];
    for (var i = 0; i < list.length; i++) {
      var base = list[i];
      if (!base || !base.id) continue;
      out.push(mergeRoom(base, readJSON(K.roomCfg + base.id, null)));
    }
    return out;
  }
  function roomById(id) {
    var list = rooms();
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return null;
  }
  function saveRoomConfigLocal(room) {
    if (!room || !room.id) return null;
    var base = defaultRoom(room.id);
    if (!base) return null;
    var patch = {
      name: trim(room.name) || base.name,
      open: timeToMin(room.open) != null ? room.open : base.open,
      close: timeToMin(room.close) != null ? room.close : base.close,
      notice: trim(room.notice),
      slotMin: parseInt(room.slotMin, 10) || base.slotMin,
      capacity: parseInt(room.capacity, 10) || base.capacity
    };
    writeJSON(K.roomCfg + room.id, patch);
    return mergeRoom(base, patch);
  }
  function roomSeries() { return rooms(); }

  /* ---------- 예약 읽기/쓰기 ---------- */
  function listBookings() {
    var ids = readJSON(K.ids, []);
    if (!Array.isArray(ids)) return [];
    var out = [];
    for (var i = 0; i < ids.length; i++) {
      var b = readJSON(K.booking + ids[i], null);
      if (b && b.id) out.push(b);
    }
    return out;
  }
  function saveBooking(b) {
    if (!b || !b.id) return false;
    var ids = readJSON(K.ids, []);
    if (!Array.isArray(ids)) ids = [];
    if (ids.indexOf(b.id) < 0) {
      ids.push(b.id);
      writeJSON(K.ids, ids);
    }
    return writeJSON(K.booking + b.id, b);
  }
  function removeBooking(id) {
    var ids = readJSON(K.ids, []);
    if (!Array.isArray(ids)) ids = [];
    var keep = [];
    for (var i = 0; i < ids.length; i++) {
      if (ids[i] !== id) keep.push(ids[i]);
    }
    writeJSON(K.ids, keep);
    dropKey(K.booking + trim(id));
  }
  function replaceBookings(list) {
    var oldIds = readJSON(K.ids, []);
    if (Array.isArray(oldIds)) {
      for (var i = 0; i < oldIds.length; i++) dropKey(K.booking + oldIds[i]);
    }
    var ids = [];
    if (Array.isArray(list)) {
      for (var j = 0; j < list.length; j++) {
        var b = list[j];
        if (!b || !b.id) continue;
        ids.push(b.id);
        writeJSON(K.booking + b.id, b);
      }
    }
    writeJSON(K.ids, ids);
  }
  function clearAllLocal() {
    var ids = readJSON(K.ids, []);
    if (Array.isArray(ids)) {
      for (var i = 0; i < ids.length; i++) dropKey(K.booking + ids[i]);
    }
    writeJSON(K.ids, []);
  }

  /* ---------- 상태 ---------- */
  function occupies(b) {
    if (!b) return false;
    if (b.kind === 'block') return true;
    return b.status === 'pending' || b.status === 'approved';
  }
  function statusLabel(s) { return STATUS_LABEL[s] || s || ''; }
  function isBlock(b) { return !!b && b.kind === 'block'; }

  function overlaps(aStart, aEnd, bStart, bEnd) {
    if (aStart == null || aEnd == null || bStart == null || bEnd == null) return false;
    return aStart < bEnd && bStart < aEnd;
  }

  function entriesFor(bookings, roomId, date) {
    var out = [];
    for (var i = 0; i < bookings.length; i++) {
      var b = bookings[i];
      if (!b || b.roomId !== roomId || b.date !== date) continue;
      if (!occupies(b)) continue;
      out.push(b);
    }
    out.sort(function (x, y) {
      return (timeToMin(x.start) || 0) - (timeToMin(y.start) || 0);
    });
    return out;
  }

  /* ---------- 슬롯 ---------- */
  function buildSlots(room, date, bookings, refNow) {
    var open = timeToMin(room.open), close = timeToMin(room.close);
    if (open == null) open = 9 * 60;
    if (close == null || close <= open) close = 18 * 60;
    var step = room.slotMin >= 15 ? room.slotMin : 30;
    var entries = entriesFor(bookings || [], room.id, date);
    var now = refNow && typeof refNow.min === 'number' ? refNow : { date: todayStr(), min: nowMin() };
    var slots = [];

    for (var t = open; t < close; t += step) {
      var end = Math.min(t + step, close);
      var state = 'free', hit = null;
      for (var i = 0; i < entries.length; i++) {
        var e = entries[i];
        if (overlaps(t, end, timeToMin(e.start), timeToMin(e.end))) {
          hit = e;
          if (isBlock(e)) state = 'blocked';
          else if (e.status === 'pending') state = 'pending';
          else state = 'booked';
          break;
        }
      }
      if (state === 'free' && date === now.date && end <= now.min) state = 'past';
      slots.push({ start: minToTime(t), end: minToTime(end), state: state, entry: hit });
    }
    return slots;
  }

  /* ---------- 겹침 ---------- */
  function conflictsWith(candidate, bookings) {
    var out = [];
    if (!candidate) return out;
    var s = timeToMin(candidate.start), e = timeToMin(candidate.end);
    if (s == null || e == null || e <= s) return out;
    var list = bookings || [];
    for (var i = 0; i < list.length; i++) {
      var b = list[i];
      if (!b || b.id === candidate.id) continue;
      if (b.roomId !== candidate.roomId || b.date !== candidate.date) continue;
      if (!occupies(b)) continue;
      if (overlaps(s, e, timeToMin(b.start), timeToMin(b.end))) out.push(b);
    }
    out.sort(function (x, y) {
      return (timeToMin(x.start) || 0) - (timeToMin(y.start) || 0);
    });
    return out;
  }

  function describeEntry(b) {
    if (!b) return '';
    var who = b.kind === 'block' ? (trim(b.purpose) || '사용 불가') : (trim(b.name) || trim(b.email) || '신청자');
    return trim(b.start) + '~' + trim(b.end) + ' · ' + who;
  }

  /* ---------- 신청 검증 ---------- */
  function validateDraft(draft, ctx) {
    var d = draft || {};
    var context = ctx || {};
    var bookings = context.bookings || [];
    var roomList = context.rooms || rooms();
    var errors = [];
    var conflicts = [];

    function add(field, message) { errors.push({ field: field, message: message }); }

    var room = null;
    for (var i = 0; i < roomList.length; i++) {
      if (roomList[i].id === d.roomId) { room = roomList[i]; break; }
    }
    if (!room) add('room', '호실을 선택해 주세요.');

    if (!isValidDate(d.date)) {
      add('date', '날짜를 선택해 주세요.');
    } else if (diffDays(todayStr(), d.date) < 0) {
      add('date', '지난 날짜에는 신청할 수 없습니다.');
    }

    var s = timeToMin(d.start), e = timeToMin(d.end);
    if (s == null) add('start', '시작 시간을 선택해 주세요.');
    if (e == null) add('end', '종료 시간을 선택해 주세요.');
    if (s != null && e != null && e <= s) add('end', '종료 시간은 시작 시간보다 늦어야 합니다.');

    if (room && s != null && e != null) {
      var open = timeToMin(room.open), close = timeToMin(room.close);
      if (s < open || e > close) {
        add('time', room.name + ' 운영 시간은 ' + room.open + '~' + room.close + '입니다.');
      }
    }

    if (!trim(d.dept)) add('dept', '소속 부서/팀을 적어 주세요.');

    if (!trim(d.purpose)) {
      add('purpose', '회의 목적을 적어 주세요.');
    } else if (trim(d.purpose).length < 2) {
      add('purpose', '회의 목적을 두 글자 이상 적어 주세요.');
    }

    var head = parseInt(d.headcount, 10);
    if (!head || head < 1) {
      add('headcount', '참석 인원을 1명 이상 적어 주세요.');
    } else if (room && head > room.capacity) {
      add('headcount', room.name + ' 정원은 ' + room.capacity + '명입니다.');
    }

    if (isValidDate(d.date) && d.date === todayStr() && e != null && e <= nowMin()) {
      add('time', '이미 지난 시간입니다. 다른 시간을 선택해 주세요.');
    }

    if (!errors.length) {
      conflicts = conflictsWith({
        id: d.id,
        roomId: d.roomId,
        date: d.date,
        start: d.start,
        end: d.end
      }, bookings);
      if (conflicts.length) {
        var names = [];
        for (var c = 0; c < conflicts.length && c < 3; c++) names.push(describeEntry(conflicts[c]));
        add('time', '이미 예약된 시간과 겹칩니다: ' + names.join(' / '));
      }
    }

    return { ok: errors.length === 0, errors: errors, conflicts: conflicts };
  }

  /* ---------- 하루 요약 ---------- */
  function summarize(date, roomList, bookings, refNow) {
    var list = roomList && roomList.length ? roomList : rooms();
    var out = { date: date, rooms: [], totalFree: 0, totalBooked: 0, totalPending: 0, totalBlocked: 0, next: null };
    var now = refNow || { date: todayStr(), min: nowMin() };

    for (var i = 0; i < list.length; i++) {
      var r = list[i];
      var slots = buildSlots(r, date, bookings || [], now);
      var free = 0, booked = 0, pending = 0, blocked = 0;
      for (var j = 0; j < slots.length; j++) {
        var st = slots[j].state;
        if (st === 'free') free++;
        else if (st === 'booked') booked++;
        else if (st === 'pending') pending++;
        else if (st === 'blocked') blocked++;
      }
      out.rooms.push({
        id: r.id,
        name: r.name,
        floor: r.floor,
        total: slots.length,
        free: free,
        booked: booked,
        pending: pending,
        blocked: blocked
      });
      out.totalFree += free;
      out.totalBooked += booked;
      out.totalPending += pending;
      out.totalBlocked += blocked;
    }

    /* 오늘 기준 다음 일정 */
    var entries = [];
    for (var k = 0; k < (bookings || []).length; k++) {
      var b = bookings[k];
      if (!b || b.date !== date || isBlock(b)) continue;
      if (b.status !== 'approved' && b.status !== 'pending') continue;
      if (date === now.date && (timeToMin(b.start) || 0) < now.min) continue;
      entries.push(b);
    }
    entries.sort(function (x, y) {
      return (timeToMin(x.start) || 0) - (timeToMin(y.start) || 0);
    });
    if (entries.length) {
      var nb = entries[0];
      out.next = { id: nb.id, roomId: nb.roomId, start: nb.start, end: nb.end, name: nb.name, purpose: nb.purpose, status: nb.status };
    }
    return out;
  }

  /* ---------- 목록 정렬·필터 ---------- */
  function sortBookings(list) {
    return (list || []).slice().sort(function (a, b) {
      if (a.date !== b.date) return a.date < b.date ? 1 : -1;
      return (timeToMin(b.start) || 0) - (timeToMin(a.start) || 0);
    });
  }
  function pendingCount(bookings) {
    var n = 0;
    for (var i = 0; i < (bookings || []).length; i++) {
      if (bookings[i] && bookings[i].kind !== 'block' && bookings[i].status === 'pending') n++;
    }
    return n;
  }

  function makeId() {
    var t = (new Date()).getTime().toString(36);
    var r = Math.floor(Math.random() * 46656).toString(36);
    while (r.length < 3) r = '0' + r;
    return 'bk' + t + r;
  }

  function isoNow() { return new Date().toISOString(); }

  return {
    K: K,
    // 시간·날짜
    timeToMin: timeToMin,
    minToTime: minToTime,
    fmtDate: fmtDate,
    parseDate: parseDate,
    isValidDate: isValidDate,
    todayStr: todayStr,
    addDays: addDays,
    diffDays: diffDays,
    weekday: weekday,
    isWeekend: isWeekend,
    dateLabel: dateLabel,
    shortLabel: shortLabel,
    nowMin: nowMin,
    // 호실
    rooms: rooms,
    roomById: roomById,
    saveRoomConfigLocal: saveRoomConfigLocal,
    mergeRoom: mergeRoom,
    // 예약 저장
    listBookings: listBookings,
    saveBooking: saveBooking,
    removeBooking: removeBooking,
    replaceBookings: replaceBookings,
    clearAllLocal: clearAllLocal,
    // 규칙
    occupies: occupies,
    isBlock: isBlock,
    statusLabel: statusLabel,
    overlaps: overlaps,
    entriesFor: entriesFor,
    buildSlots: buildSlots,
    conflictsWith: conflictsWith,
    describeEntry: describeEntry,
    validateDraft: validateDraft,
    summarize: summarize,
    sortBookings: sortBookings,
    pendingCount: pendingCount,
    makeId: makeId,
    isoNow: isoNow
  };
})();
