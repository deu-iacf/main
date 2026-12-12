/* =========================================================
   산학협력단 WORKSPACE — 메뉴별 자료 저장소
   ---------------------------------------------------------
   · config.js 의 SEED 를 처음 값으로 쓰고, 관리자가 고친 내용은
     브라우저(localStorage)에 자료 하나당 한 칸씩 저장합니다.
   · 구글 드라이브(Apps Script)를 연결하면 같은 내용을 시트에도
     저장해 여러 사람이 함께 봅니다.
   · 화면과 분리되어 있어 DOM 없이도 시험할 수 있습니다.
   ========================================================= */
window.HubStore = (function () {
  'use strict';

  var COLLECTIONS = ['projects', 'companies', 'restaurants', 'forms', 'notices', 'faqs', 'apps', 'permissions'];

  function cfg() { return window.WEB_HUB_CONFIG || {}; }
  function seeds(coll) {
    var s = cfg().SEED || {};
    if (Array.isArray(s[coll])) return s[coll];
    /* 앱 카드는 config.js 의 APPS 를 처음 값으로 쓴다 */
    if (coll === 'apps') return Array.isArray(cfg().APPS) ? cfg().APPS : [];
    return [];
  }
  function ls() {
    try { return window.localStorage; } catch (e) { return null; }
  }
  function readRaw(key, dflt) {
    var s = ls();
    if (!s) return dflt;
    try {
      var raw = s.getItem(key);
      return raw == null ? dflt : JSON.parse(raw);
    } catch (e) { return dflt; }
  }
  function writeRaw(key, v) {
    var s = ls();
    if (!s) return false;
    try { s.setItem(key, JSON.stringify(v)); return true; } catch (e) { return false; }
  }
  function dropRaw(key) {
    var s = ls();
    if (!s) return;
    try { s.removeItem(key); } catch (e) {}
  }

  var idsKey = function (c) { return 'hub:ids:' + c; };
  var recKey = function (c, id) { return 'hub:rec:' + c + ':' + id; };

  function makeId(prefix) {
    var t = (new Date()).getTime().toString(36);
    var r = Math.floor(Math.random() * 1296).toString(36);
    while (r.length < 2) r = '0' + r;
    return (prefix || 'x') + t + r;
  }

  /* ---------- 처음 자료(SEED) 깔기 ----------
     · 처음 한 번만 깔아 둔다 (사용자가 지운 자료가 되살아나지 않게).
     · config.js 의 SEED_VERSION[coll] 이 올라가면 그 자료는 새 시드로 다시 깐다.
       이때 관리자가 직접 등록·수정한 자료(updatedAt 이 있는 자료)는 그대로 남기고,
       손대지 않은 옛 시드만 지운 뒤 새 시드를 채운다. */
  function seedVersion(coll) {
    var v = (cfg().SEED_VERSION || {})[coll];
    return (v == null ? 1 : v);
  }
  function seedFlag(coll) { return 'hub:seeded:' + coll + ':v' + seedVersion(coll); }
  function seedMap(coll) {
    var list = seeds(coll), map = {};
    for (var i = 0; i < list.length; i++) if (list[i] && list[i].id) map[list[i].id] = list[i];
    return map;
  }
  /* 손대지 않은(updatedAt 없는) 옛 시드인가 — 새 시드 목록에 없는 id 이면 옛 시드로 본다 */
  function isStaleSeed(coll, rec, map) {
    if (!rec || !rec.id || rec.updatedAt) return false;
    return !map[rec.id];
  }

  function ensureSeed(coll) {
    var flag = seedFlag(coll);
    if (readRaw(flag, false)) return;
    var map = seedMap(coll);
    var ids = readRaw(idsKey(coll), null);
    var keep = [], i, rec;

    if (!Array.isArray(ids)) {
      /* 이 브라우저에 처음 깔리는 경우 */
      for (var id in map) { if (Object.prototype.hasOwnProperty.call(map, id)) { writeRaw(recKey(coll, id), map[id]); keep.push(id); } }
      writeRaw(idsKey(coll), keep);
      writeRaw(flag, true);
      return;
    }

    /* 시드 버전이 올라간 경우(또는 예전 형식으로 깔린 경우) 한 번 정리 + 새 시드 채우기 */
    for (i = 0; i < ids.length; i++) {
      rec = readRaw(recKey(coll, ids[i]), null);
      if (!rec || !rec.id) continue;
      if (isStaleSeed(coll, rec, map)) { dropRaw(recKey(coll, rec.id)); continue; }
      keep.push(rec.id);
    }
    for (var sid in map) {
      if (!Object.prototype.hasOwnProperty.call(map, sid)) continue;
      if (keep.indexOf(sid) >= 0) continue;
      writeRaw(recKey(coll, sid), map[sid]);
      keep.push(sid);
    }
    writeRaw(idsKey(coll), keep);
    writeRaw(flag, true);
  }

  /* 설정 파일에 새 칸(예: 유형·기관)이 생기면 예전 자료에도 그 칸만 채워 준다.
     관리자가 고친 값은 건드리지 않는다. */
  function fillSeedFields(coll, rec) {
    var seed = null;
    var list0 = seeds(coll);
    for (var i = 0; i < list0.length; i++) if (list0[i] && list0[i].id === rec.id) { seed = list0[i]; break; }
    if (!seed) return rec;
    var changed = false;

    /* 이름이 바뀌거나 예시 값이 남은 예전 자료 정리 */
    if (coll === 'apps' && rec.id === 'hubguide' && rec.name === '허브 사용 안내') {
      rec.name = '워크스페이스 사용 안내'; changed = true;
    }
    if (coll === 'companies' && rec.sample && /^051-000-/.test(String(rec.phone || ''))) {
      rec.phone = ''; changed = true;
    }
    for (var k in seed) {
      if (!Object.prototype.hasOwnProperty.call(seed, k)) continue;
      if (rec[k] == null || rec[k] === '') {
        if (seed[k] != null && seed[k] !== '') { rec[k] = seed[k]; changed = true; }
      }
    }
    if (changed) writeRaw(recKey(coll, rec.id), rec);
    return rec;
  }

  function list(coll) {
    ensureSeed(coll);
    var ids = readRaw(idsKey(coll), []);
    if (!Array.isArray(ids)) return [];
    var map = seedMap(coll);
    var out = [];
    for (var i = 0; i < ids.length; i++) {
      var rec = readRaw(recKey(coll, ids[i]), null);
      /* 구글 시트에서 예전 시드가 다시 내려온 경우에도 화면에는 남기지 않는다 */
      if (rec && rec.id && !isStaleSeed(coll, rec, map)) out.push(fillSeedFields(coll, rec));
    }
    return out;
  }

  function get(coll, id) {
    var all = list(coll);
    for (var i = 0; i < all.length; i++) if (all[i].id === id) return all[i];
    return null;
  }

  function replaceAll(coll, records) {
    var old = readRaw(idsKey(coll), []);
    if (Array.isArray(old)) {
      for (var i = 0; i < old.length; i++) dropRaw(recKey(coll, old[i]));
    }
    var ids = [];
    for (var j = 0; j < records.length; j++) {
      var rec = records[j];
      if (!rec || !rec.id) continue;
      writeRaw(recKey(coll, rec.id), rec);
      ids.push(rec.id);
    }
    writeRaw(idsKey(coll), ids);
    writeRaw(seedFlag(coll), true);
  }

  function emit(coll) {
    try {
      window.dispatchEvent(new CustomEvent('hub:data-changed', { detail: { collection: coll } }));
    } catch (e) {}
  }

  function pushCloud(coll, rec) {
    try {
      if (!window.HubApi || !window.HubApi.readUrl()) return;
      window.HubApi.post({ action: 'saveRecord', collection: coll, record: rec }, 12000).catch(function () {});
    } catch (e) {}
  }
  function dropCloud(coll, id) {
    try {
      if (!window.HubApi || !window.HubApi.readUrl()) return;
      window.HubApi.post({ action: 'deleteRecord', collection: coll, id: id }, 12000).catch(function () {});
    } catch (e) {}
  }

  function save(coll, rec) {
    ensureSeed(coll);
    if (!rec) return null;
    var now = new Date().toISOString();
    var out = {};
    for (var k in rec) { if (Object.prototype.hasOwnProperty.call(rec, k)) out[k] = rec[k]; }
    if (!out.id) out.id = makeId(coll.charAt(0));
    out.updatedAt = now;
    if (!out.createdAt) out.createdAt = now;
    writeRaw(recKey(coll, out.id), out);

    var ids = readRaw(idsKey(coll), []);
    if (!Array.isArray(ids)) ids = [];
    if (ids.indexOf(out.id) < 0) {
      ids.push(out.id);
      writeRaw(idsKey(coll), ids);
    }
    emit(coll);
    pushCloud(coll, out);
    return out;
  }

  function remove(coll, id) {
    var ids = readRaw(idsKey(coll), []);
    if (!Array.isArray(ids)) return false;
    var keep = [];
    for (var i = 0; i < ids.length; i++) if (ids[i] !== id) keep.push(ids[i]);
    writeRaw(idsKey(coll), keep);
    dropRaw(recKey(coll, id));
    emit(coll);
    dropCloud(coll, id);
    return true;
  }

  function reset(coll) {
    var ids = readRaw(idsKey(coll), []);
    if (Array.isArray(ids)) for (var i = 0; i < ids.length; i++) dropRaw(recKey(coll, ids[i]));
    dropRaw(idsKey(coll));
    dropRaw(seedFlag(coll));
    ensureSeed(coll);
    emit(coll);
  }

  /* 시트 자료와 이 브라우저 자료를 id 로 맞춰 합칩니다.
     같은 id 는 더 최근에 고친 쪽(updatedAt)을 쓰고,
     시트에 아직 없는 브라우저 자료는 지우지 않고 남깁니다. */
  function mergeCloud(coll, remote) {
    var local = list(coll);
    var byId = {}, out = [], seen = {}, i;
    for (i = 0; i < local.length; i++) byId[local[i].id] = local[i];
    for (i = 0; i < remote.length; i++) {
      var rec = remote[i];
      if (!rec || !rec.id || seen[rec.id]) continue;
      seen[rec.id] = true;
      var l = byId[rec.id];
      if (l && String(l.updatedAt || '') > String(rec.updatedAt || '')) out.push(l);
      else out.push(rec);
    }
    for (i = 0; i < local.length; i++) {
      if (!seen[local[i].id]) out.push(local[i]);
    }
    return out;
  }

  /* 드라이브에 올린 자료를 이 브라우저로 가져온다 */
  function pullCloud(coll) {
    if (!window.HubApi || !window.HubApi.readUrl()) return Promise.resolve({ ok: false, reason: 'nourl' });
    return window.HubApi.get('loadData', { collection: coll }, 14000).then(function (res) {
      if (res && res.ok && Array.isArray(res.records) && res.records.length) {
        var merged = mergeCloud(coll, res.records);
        replaceAll(coll, merged);
        emit(coll);
        return { ok: true, count: res.records.length, total: merged.length };
      }
      return { ok: false, reason: 'empty' };
    }).catch(function (err) {
      return { ok: false, reason: 'error', message: String((err && err.message) || err) };
    });
  }

  /* 자료 전체를 드라이브에 올린다 (처음 연결할 때 한 번) */
  function pushAll(coll) {
    if (!window.HubApi || !window.HubApi.readUrl()) return Promise.resolve({ ok: false, reason: 'nourl' });
    var items = list(coll);
    var chain = Promise.resolve({ ok: true, count: 0 });
    for (var i = 0; i < items.length; i++) {
      (function (rec) {
        chain = chain.then(function (acc) {
          return window.HubApi.post({ action: 'saveRecord', collection: coll, record: rec }, 12000)
            .then(function () { acc.count++; return acc; })
            .catch(function () { acc.failed = (acc.failed || 0) + 1; return acc; });
        });
      })(items[i]);
    }
    return chain;
  }

  /* ---------- 날짜 도우미 ---------- */
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function parseDate(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '').trim());
    if (!m) return null;
    return new Date(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10));
  }
  function dday(dateStr) {
    var d = parseDate(dateStr);
    if (!d) return null;
    var t = parseDate(todayStr());
    return Math.round((d.getTime() - t.getTime()) / 86400000);
  }
  function ddayLabel(dateStr) {
    var n = dday(dateStr);
    if (n == null) return '';
    if (n === 0) return 'D-DAY';
    if (n > 0) return 'D-' + n;
    return 'D+' + Math.abs(n);
  }
  function dateLabel(dateStr) {
    var d = parseDate(dateStr);
    if (!d) return String(dateStr || '');
    var wd = ['일', '월', '화', '수', '목', '금', '토'][d.getDay()];
    return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + wd + ')';
  }

  return {
    COLLECTIONS: COLLECTIONS,
    list: list,
    get: get,
    save: save,
    remove: remove,
    reset: reset,
    replaceAll: replaceAll,
    pullCloud: pullCloud,
    pushAll: pushAll,
    makeId: makeId,
    todayStr: todayStr,
    dday: dday,
    ddayLabel: ddayLabel,
    dateLabel: dateLabel
  };
})();
