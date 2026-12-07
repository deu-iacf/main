/* =========================================================
   산학협력단 WORKSPACE — 경영·기획 문서 저장소
   ---------------------------------------------------------
   실태조사 · 재무회계 · 발전지표는 '표 한 줄'이 아니라
   화면 하나 분량의 자료(JSON)라서, 앱_설정 시트의 키-값 저장
   (Apps Script 의 saveState / load)을 그대로 씁니다.
   → Code.gs 를 고치지 않아도 되므로 웹 앱을 다시 배포할 필요가 없습니다.

   · 저장 순서: 이 브라우저(localStorage) → 구글 시트(앱_설정)
   · 구글 시트에 더 새 자료가 있으면 그것을 먼저 씁니다.
   ========================================================= */
window.HubDocs = (function () {
  'use strict';

  var PREFIX = 'hub:doc:';

  /* 화면 키 → 앱_설정 시트의 '앱' 이름 */
  var CLOUD_APP = {
    survey: 'survey_data',
    finance: 'finance_data',
    kpi: 'kpi_data'
  };

  var status = {};   /* key → { state, at, message } */

  function cfg() { return window.WEB_HUB_CONFIG || {}; }
  function ls() { try { return window.localStorage; } catch (e) { return null; } }
  function clone(o) { try { return JSON.parse(JSON.stringify(o)); } catch (e) { return o; } }
  function appName(key) { return CLOUD_APP[key] || key; }
  function cloudOn() { return !!(window.HubApi && window.HubApi.readUrl()); }

  function readLocal(key) {
    var s = ls();
    if (!s) return null;
    try {
      var raw = s.getItem(PREFIX + key);
      if (!raw) return null;
      var doc = JSON.parse(raw);
      if (doc && typeof doc === 'object' && doc.data) return doc;
    } catch (e) {}
    return null;
  }

  function writeLocal(key, data, stamp) {
    var s = ls();
    if (!s) return false;
    try {
      s.setItem(PREFIX + key, JSON.stringify({ data: data, updatedAt: stamp || new Date().toISOString() }));
      return true;
    } catch (e) { return false; }
  }

  function seedOf(key) {
    var docs = cfg().DOCS || {};
    return docs[key] ? clone(docs[key]) : null;
  }

  /* 화면이 읽는 값 (없으면 config.js 의 처음 자료) */
  function open(key) {
    var doc = readLocal(key);
    if (doc && doc.data) return clone(doc.data);
    return seedOf(key) || {};
  }

  function updatedAt(key) {
    var doc = readLocal(key);
    return doc ? (doc.updatedAt || '') : '';
  }

  function isSample(key) {
    var doc = readLocal(key);
    return !(doc && doc.data);
  }

  function emit(key) {
    try {
      window.dispatchEvent(new CustomEvent('hubdoc:changed', { detail: { key: key } }));
    } catch (e) {}
  }

  function push(key, data, stamp) {
    if (!cloudOn()) return;
    window.HubApi.post({
      action: 'saveState',
      app: appName(key),
      state: { data: data, updatedAt: stamp }
    }, 15000).then(function (res) {
      if (res && res.ok) {
        status[key] = { state: 'saved', at: res.updatedAt || stamp };
      } else {
        status[key] = { state: 'error', at: stamp, message: (res && res.error) || '구글 시트에 저장하지 못했습니다.' };
      }
      emit(key);
    }).catch(function (err) {
      status[key] = { state: 'offline', at: stamp, message: String((err && err.message) || err) };
      emit(key);
    });
  }

  /* 저장: 브라우저에 먼저 쓰고 구글 시트로 보냅니다. */
  function save(key, data) {
    var stamp = new Date().toISOString();
    var okLocal = writeLocal(key, data, stamp);
    status[key] = okLocal
      ? { state: cloudOn() ? 'saving' : 'local', at: stamp }
      : { state: 'error', at: stamp, message: '이 브라우저에 저장하지 못했습니다.' };
    if (cloudOn()) push(key, data, stamp);
    emit(key);
    return stamp;
  }

  /* 구글 시트에서 최신본을 받아 옵니다. 더 새 자료면 그것으로 바꿉니다. */
  function pull(key) {
    if (!cloudOn()) return Promise.resolve({ ok: false, reason: 'nourl' });
    return window.HubApi.get('load', { app: appName(key) }, 15000).then(function (res) {
      if (!res || !res.ok) throw new Error((res && res.error) || '구글 시트에서 불러오지 못했습니다.');
      var remote = null;
      if (res.state && res.state.data) {
        remote = { data: res.state.data, updatedAt: String(res.state.updatedAt || res.updatedAt || '') };
      }
      var local = readLocal(key);
      var adopted = false;

      if (remote) {
        if (!local || String(remote.updatedAt || '') > String(local.updatedAt || '')) {
          writeLocal(key, remote.data, remote.updatedAt || new Date().toISOString());
          adopted = true;
        }
        status[key] = { state: 'synced', at: remote.updatedAt || (local && local.updatedAt) || '' };
      } else if (local) {
        /* 시트가 비어 있으면 이 브라우저 자료를 올려 둡니다. */
        status[key] = { state: 'saving', at: local.updatedAt };
        push(key, local.data, local.updatedAt);
      } else {
        status[key] = { state: 'seed', at: '' };
      }
      if (adopted) emit(key);
      return { ok: true, adopted: adopted };
    }).catch(function (err) {
      status[key] = { state: 'offline', message: String((err && err.message) || err) };
      emit(key);
      return { ok: false, message: String((err && err.message) || err) };
    });
  }

  /* '예시로 되돌리기' — 이 브라우저 자료를 지우고 config.js 처음 자료를 다시 씁니다. */
  function reset(key) {
    var s = ls();
    if (s) { try { s.removeItem(PREFIX + key); } catch (e) {} }
    var data = seedOf(key);
    if (data) return save(key, data);
    status[key] = { state: 'seed', at: '' };
    emit(key);
    return '';
  }

  function statusOf(key) {
    return status[key] || { state: 'idle' };
  }

  function stampLabel(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    function p(n) { return (n < 10 ? '0' : '') + n; }
    return d.getFullYear() + '.' + p(d.getMonth() + 1) + '.' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  /* 화면 위쪽 저장 상태 한 줄 */
  function badge(key) {
    var st = statusOf(key);
    var cls = 'syncNote', text = '';
    if (st.state === 'saving') { cls += ' busy'; text = '☁️ 구글 시트에 저장하는 중…'; }
    else if (st.state === 'saved' || st.state === 'synced') { cls += ' cloud'; text = '☁️ 구글 시트에 저장됨'; }
    else if (st.state === 'local') { cls += ' local'; text = '💾 이 브라우저에만 저장됨 (구글 시트 미연결)'; }
    else if (st.state === 'offline') { cls += ' local'; text = '💾 브라우저 저장본으로 표시 중 · 구글 시트 연결 안 됨'; }
    else if (st.state === 'error') { cls += ' error'; text = '⚠️ ' + (st.message || '저장 상태를 확인하지 못했습니다.'); }
    else if (st.state === 'seed') { text = '📄 예시 자료로 표시 중 (관리자가 저장하면 시트에 기록)'; }
    else { text = cloudOn() ? '☁️ 구글 시트 연결됨' : '💾 이 브라우저에만 저장'; }
    var when = stampLabel(st.at || updatedAt(key));
    return '<span class="' + cls + '" role="status"' + (st.message ? ' title="' + String(st.message).replace(/"/g, '&quot;') + '"' : '') + '>' + text + (when ? ' · ' + when : '') + '</span>';
  }

  return {
    open: open,
    save: save,
    pull: pull,
    reset: reset,
    badge: badge,
    statusOf: statusOf,
    isSample: isSample,
    updatedAt: updatedAt,
    cloudOn: cloudOn,
    appName: appName,
    clone: clone,
    stampLabel: stampLabel
  };
})();
