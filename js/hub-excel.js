/* =========================================================
   엑셀 업로드 · 양식 다운로드 — 산학협력실태조사
   ---------------------------------------------------------
   · [📥 양식 다운로드] : 지금 화면의 항목·연도·수치가 그대로
     채워진 실제 .xlsx 파일을 브라우저에서 바로 만듭니다.
     (SheetJS 가 없어도 ZIP 을 직접 써서 엑셀 파일을 만듭니다)
   · [📤 엑셀/CSV 업로드] : .xlsx / .xls / .csv 를 브라우저에서
     읽어 미리보기를 보여 주고, [반영하고 저장]을 누르면
     화면이 바로 바뀌고 구글 시트(saveState)에 저장됩니다.
   · 엑셀 읽기 : SheetJS 가 있으면 그것으로, 없으면(미니앱처럼
     외부 스크립트가 막힌 곳) 브라우저 내장 DecompressionStream
     으로 xlsx 를 직접 풀어 읽고, CSV 는 자체 파서를 씁니다.
   · 열 이름은 조금 달라도 됩니다(항목명/지표명/과목명,
     2025/2025년/2025결산 …). 숫자 칸의 콤마·%·억원, '미확인'
     같은 표기도 안전하게 해석합니다.
   ========================================================= */
window.HubExcel = (function () {
  'use strict';

  var U = window.HubUI;
  var D = window.HubDocs;

  var KEY = 'survey';

  /* =========================================================
     1) 값 해석 — 숫자 / 글자
     ========================================================= */
  var EMPTY_WORDS = /^(미확인|확인\s*불가|확인불가|자료\s*없음|모름|없음|해당\s*없음|n\/?a|null|nan|none|-|—|–|·|\.)$/i;

  function num(v) {
    if (v == null) return null;
    if (typeof v === 'number') return isFinite(v) ? v : null;
    var s = String(v).replace(/\uFEFF/g, '').trim();
    if (!s || EMPTY_WORDS.test(s)) return null;
    var neg = /^\(.*\)$/.test(s);
    /* 숫자만 남긴다 : 1,234 / 12.3% / 28.4억원 / 2 930 / +5 */
    var digits = s.replace(/[^0-9.+\-]/g, '');
    if (!/[0-9]/.test(digits)) return null;
    /* '2026-12' 같은 날짜형이 숫자 칸에 오면 앞 숫자만 읽지 않도록 거른다 */
    if (/^[0-9.]+-[0-9.]/.test(digits)) return null;
    var n = parseFloat(digits);
    if (!isFinite(n)) return null;
    return neg ? -Math.abs(n) : n;
  }

  function txt(v) {
    if (v == null) return '';
    if (typeof v === 'number') return isFinite(v) ? String(v) : '';
    return String(v).replace(/\uFEFF/g, '').replace(/\s+/g, ' ').trim();
  }

  /* =========================================================
     2) 열 정의 (현재 자료 구조에서 그대로 뽑는다)
     ========================================================= */
  function yearsOf(doc) { return (doc && Array.isArray(doc.years)) ? doc.years : []; }
  function labelsOf(doc) {
    var ys = yearsOf(doc), lb = doc && doc.yearLabels;
    if (Array.isArray(lb) && lb.length === ys.length) return lb.map(String);
    return ys.map(String);
  }
  function yearAliases(label) {
    var s = String(label).replace(/\s+/g, '');
    var out = [s];
    var m = s.match(/(\d{4})/);
    if (m) {
      var y = m[1];
      out.push(y, y + '년', y + '년도', y + '결산', y + '실적', y + '회계', y + '회계연도',
        y + '예산', y + '본예산', y + '년결산', y + '년실적', y + '년예산');
    }
    return out;
  }

  function columns(doc) {
    var lb = labelsOf(doc);
    var cols = [
      { key: 'id', header: 'ID', aliases: ['ID', '아이디', '번호', '코드'], kind: 'text', width: 12 },
      { key: 'group', header: '카테고리', aliases: ['카테고리', '범주', '구분', '분류', '영역', 'group'], kind: 'text', width: 16 },
      { key: 'name', header: '항목명', aliases: ['항목명', '항목', '지표명', '과목명', '지표', 'name'], kind: 'text', width: 34, req: true },
      { key: 'unit', header: '단위', aliases: ['단위', 'unit'], kind: 'text', width: 9 }
    ];
    for (var i = 0; i < lb.length; i++) {
      cols.push({ key: 'y' + i, index: i, header: lb[i], aliases: yearAliases(lb[i]), kind: 'num', width: 12 });
    }
    cols.push({ key: 'note', header: '비고', aliases: ['비고', '메모', '설명', 'note'], kind: 'text', width: 46 });
    return cols;
  }

  /* =========================================================
     3) 열 이름 맞추기
     ========================================================= */
  function norm(s) {
    return String(s == null ? '' : s)
      .replace(/\uFEFF/g, '')
      .replace(/[\s\u00a0]+/g, '')
      .replace(/[()\[\]{}<>]/g, '')
      .replace(/[·・._/\\|~`'"“”‘’]/g, '')
      .toLowerCase();
  }

  function scoreOf(def, header) {
    var h = norm(header);
    if (!h) return 0;
    var best = 0;
    var list = def.aliases || [def.header];
    for (var i = 0; i < list.length; i++) {
      var a = norm(list[i]);
      if (!a) continue;
      if (h === a) return 4;
      if (h.indexOf(a) === 0 || a.indexOf(h) === 0) best = Math.max(best, 3);
      else if (h.indexOf(a) >= 0) best = Math.max(best, 2);
    }
    return best;
  }

  function matchColumns(defs, headers) {
    var pairs = [];
    for (var d = 0; d < defs.length; d++) {
      for (var h = 0; h < headers.length; h++) {
        var sc = scoreOf(defs[d], headers[h]);
        if (sc > 0) pairs.push({ d: d, h: h, sc: sc });
      }
    }
    pairs.sort(function (a, b) { return b.sc - a.sc || a.d - b.d || a.h - b.h; });
    var byDef = {}, byHeader = {};
    for (var i = 0; i < pairs.length; i++) {
      var p = pairs[i];
      if (byDef[p.d] != null || byHeader[p.h]) continue;
      byDef[p.d] = p.h;
      byHeader[p.h] = p.d;
    }
    var out = { byKey: {}, byIndex: {}, ignored: [], missing: [], hasName: false };
    var matched = [];
    for (var k = 0; k < defs.length; k++) {
      var idx = byDef[k];
      if (idx == null) {
        if (defs[k].req) out.missing.push(defs[k].header);
        continue;
      }
      out.byKey[defs[k].key] = idx;
      out.byIndex[idx] = defs[k];
      matched.push(txt(headers[idx]));
      if (defs[k].key === 'name') out.hasName = true;
    }
    for (var j = 0; j < headers.length; j++) {
      if (byHeader[j] == null && txt(headers[j])) out.ignored.push(txt(headers[j]));
    }
    out.matched = matched;
    return out;
  }

  /* 머리글 줄 찾기 — 위에 제목 줄이 있어도 인식한다 */
  function pickHeaderRow(defs, rows) {
    var best = { index: 0, score: -1 };
    var limit = Math.min(rows.length, 12);
    for (var i = 0; i < limit; i++) {
      var map = matchColumns(defs, rows[i] || []);
      var score = Object.keys(map.byKey).length * 10 + (map.hasName ? 6 : 0);
      if (score > best.score) best = { index: i, score: score };
    }
    return best.score > 10 ? best.index : 0;
  }

  /* =========================================================
     4) 파일 읽기 — xlsx(SheetJS 또는 내장 해석) / csv
     ========================================================= */
  function readTable(file) {
    return Promise.resolve().then(function () {
      var name = String(file.name || '').toLowerCase();
      return file.arrayBuffer().then(function (buf) {
        var head = new Uint8Array(buf, 0, Math.min(8, buf.byteLength));
        var isZip = head[0] === 0x50 && head[1] === 0x4b;                    /* PK : xlsx */
        var isCfb = head[0] === 0xd0 && head[1] === 0xcf && head[2] === 0x11; /* 옛 .xls */
        if (isZip || isCfb || /\.xls[xm]$/.test(name)) return readXlsx(buf, file);
        return csvTable(buf);
      });
    });
  }

  function readXlsx(buf, file) {
    var X = window.XLSX;
    if (X && typeof X.read === 'function' && X.utils && X.utils.sheet_to_json) {
      var wb = X.read(new Uint8Array(buf), { type: 'array' });
      if (!wb || !wb.SheetNames || !wb.SheetNames.length) throw new Error('시트를 찾지 못했습니다.');
      var sheetName = wb.SheetNames[0];
      var aoa = X.utils.sheet_to_json(wb.Sheets[sheetName], { header: 1, raw: true, defval: '', blankrows: true });
      return {
        format: 'xlsx', sheetName: sheetName, sheets: wb.SheetNames,
        rows: (aoa || []).map(function (r) { return (r || []).slice(); }),
        engine: 'SheetJS'
      };
    }
    return miniXlsx(buf).then(function (res) {
      res.format = 'xlsx';
      res.fileName = file && file.name;
      res.engine = '내장 해석';
      return res;
    }).catch(function (err) {
      var e = new Error(String((err && err.message) || err));
      e.hint = /xls$|\.xls\b|시트를 찾지/.test('') ? '' : 'xlsx 를 읽지 못했습니다. 엑셀에서 [CSV UTF-8]로 저장해 올리시면 바로 반영됩니다.';
      throw e;
    });
  }

  function csvTable(buf) {
    var text = decodeText(buf);
    var rows = parseDelimited(text);
    return { format: 'csv', sheetName: '', rows: rows, engine: 'CSV 파서' };
  }

  function decodeText(buf) {
    var u8 = new Uint8Array(buf);
    try {
      return new TextDecoder('utf-8', { fatal: true }).decode(u8).replace(/^\uFEFF/, '');
    } catch (e) {
      try { return new TextDecoder('euc-kr').decode(u8); }
      catch (e2) { return new TextDecoder('utf-8').decode(u8).replace(/^\uFEFF/, ''); }
    }
  }

  function parseDelimited(text) {
    text = String(text || '').replace(/^\uFEFF/, '');
    var firstLine = text.split(/\r?\n/)[0] || '';
    var counts = { ',': (firstLine.match(/,/g) || []).length, ';': (firstLine.match(/;/g) || []).length, '\t': (firstLine.match(/\t/g) || []).length };
    var d = ',';
    if (counts['\t'] > counts[d] && counts['\t'] >= counts[';']) d = '\t';
    else if (counts[';'] > counts[d]) d = ';';

    var rows = [], row = [], cell = '', quote = false;
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (quote) {
        if (c === '"') {
          if (text[i + 1] === '"') { cell += '"'; i++; }
          else quote = false;
        } else cell += c;
      } else if (c === '"') {
        quote = true;
      } else if (c === d) {
        row.push(cell); cell = '';
      } else if (c === '\n') {
        row.push(cell); rows.push(row); row = []; cell = '';
      } else if (c === '\r') {
        /* CRLF · CR 모두 줄바꿈 */
      } else {
        cell += c;
      }
    }
    row.push(cell);
    if (!(row.length === 1 && row[0] === '')) rows.push(row);
    return rows;
  }

  /* ---- ZIP 풀기 (xlsx = zip) ---- */
  function miniXlsx(buf) {
    return unzip(buf).then(function (files) {
      var sheetName = '';
      var sheetPath = '';
      var wbFile = files['xl/workbook.xml'];
      var order = Object.keys(files).filter(function (n) { return /^xl\/worksheets\/sheet\d+\.xml$/.test(n); })
        .sort(function (a, b) { return (parseInt((a.match(/(\d+)\.xml$/) || [])[1], 10) || 0) - (parseInt((b.match(/(\d+)\.xml$/) || [])[1], 10) || 0); });

      var shared = [];
      var ssFile = files['xl/sharedStrings.xml'];
      var ssP = ssFile ? textOf(ssFile) : Promise.resolve('');
      var wbP = wbFile ? textOf(wbFile) : Promise.resolve('');

      return ssP.then(function (ssXml) {
        shared = parseShared(ssXml);
        return wbP;
      }).then(function (wbXml) {
        var names = [];
        var re = /<sheet\b[^>]*name="([^"]*)"[^>]*\/?>/g, m;
        while ((m = re.exec(wbXml))) names.push(xmlText(m[1]));
        if (!order.length) throw new Error('워크시트를 찾지 못했습니다.');
        sheetPath = order[0];
        sheetName = names[0] || 'Sheet1';
        return textOf(files[sheetPath]);
      }).then(function (xml) {
        return { rows: parseSheetXml(xml, shared), sheetName: sheetName };
      });
    });
  }

  function unzip(buf) {
    var u8 = new Uint8Array(buf), dv = new DataView(buf);
    var eocd = -1;
    for (var i = u8.length - 22; i >= Math.max(0, u8.length - 66000); i--) {
      if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) return Promise.reject(new Error('엑셀(zip) 구조를 찾지 못했습니다.'));
    var count = dv.getUint16(eocd + 10, true);
    var p = dv.getUint32(eocd + 16, true);
    var entries = [];
    for (var n = 0; n < count; n++) {
      if (p + 46 > u8.length || dv.getUint32(p, true) !== 0x02014b50) break;
      var method = dv.getUint16(p + 10, true);
      var csize = dv.getUint32(p + 20, true);
      var nameLen = dv.getUint16(p + 28, true);
      var extraLen = dv.getUint16(p + 30, true);
      var commentLen = dv.getUint16(p + 32, true);
      var lho = dv.getUint32(p + 42, true);
      var name = new TextDecoder('utf-8').decode(new Uint8Array(buf, p + 46, nameLen));
      var start = lho + 30 + dv.getUint16(lho + 26, true) + dv.getUint16(lho + 28, true);
      entries.push({ name: name, method: method, data: new Uint8Array(buf, start, csize) });
      p += 46 + nameLen + extraLen + commentLen;
    }
    var files = {};
    var jobs = entries.map(function (en) {
      if (en.method === 0) {
        files[en.name] = { method: 0, data: en.data };
        return Promise.resolve();
      }
      return inflateRaw(en.data).then(function (out) {
        files[en.name] = { method: 8, data: out };
      });
    });
    return Promise.all(jobs).then(function () { return files; });
  }

  function inflateRaw(data) {
    if (typeof DecompressionStream !== 'function') {
      return Promise.reject(new Error('이 브라우저에서는 압축된 엑셀을 풀 수 없습니다. 엑셀에서 CSV(UTF-8)로 저장해 올려 주세요.'));
    }
    try {
      var stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      return new Response(stream).arrayBuffer().then(function (b) { return new Uint8Array(b); });
    } catch (e) {
      return Promise.reject(new Error('엑셀 압축을 푸는 중 문제가 생겼습니다. CSV로 저장해 올려 주세요.'));
    }
  }

  function textOf(entry) {
    if (!entry || !entry.data) return Promise.resolve('');
    return Promise.resolve(new TextDecoder('utf-8').decode(entry.data));
  }

  function xmlText(s) {
    return String(s == null ? '' : s)
      .replace(/&lt;/g, '<').replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"').replace(/&apos;/g, "'")
      .replace(/&#(\d+);/g, function (_, d) { return String.fromCharCode(parseInt(d, 10)); })
      .replace(/&#x([0-9a-fA-F]+);/g, function (_, h) { return String.fromCharCode(parseInt(h, 16)); })
      .replace(/&amp;/g, '&');
  }

  function parseShared(xml) {
    var out = [];
    if (!xml) return out;
    var re = /<si\b[^>]*>([\s\S]*?)<\/si>/g, m;
    while ((m = re.exec(xml))) {
      var inner = m[1];
      if (/<r\b/.test(inner)) {
        var s = '', tr = /<t\b[^>]*>([\s\S]*?)<\/t>/g, t;
        while ((t = tr.exec(inner))) s += xmlText(t[1]);
        out.push(s);
      } else {
        var t2 = /<t\b[^>]*>([\s\S]*?)<\/t>/.exec(inner);
        out.push(t2 ? xmlText(t2[1]) : xmlText(inner.replace(/<[^>]+>/g, '')));
      }
    }
    return out;
  }

  function colIndex(ref) {
    var m = /^([A-Z]+)/i.exec(String(ref || ''));
    if (!m) return -1;
    var s = m[1].toUpperCase(), n = 0;
    for (var i = 0; i < s.length; i++) n = n * 26 + (s.charCodeAt(i) - 64);
    return n - 1;
  }

  function parseSheetXml(xml, shared) {
    var rows = [];
    var rowRe = /<row\b[^>]*>([\s\S]*?)<\/row>/g, rm;
    while ((rm = rowRe.exec(xml))) {
      var inner = rm[1];
      var cells = [];
      var cellRe = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g, cm;
      var auto = 0;
      while ((cm = cellRe.exec(inner))) {
        var attrs = cm[1] || '';
        var body = cm[2] || '';
        var refM = /r="([A-Z]+\d+)"/i.exec(attrs);
        var idx = refM ? colIndex(refM[1]) : auto;
        var type = (/t="([^"]+)"/.exec(attrs) || [])[1] || '';
        var value = '';
        if (type === 'inlineStr') {
          var tr = /<t\b[^>]*>([\s\S]*?)<\/t>/g, tm, s = '';
          while ((tm = tr.exec(body))) s += xmlText(tm[1]);
          value = s;
        } else {
          var vm = /<v\b[^>]*>([\s\S]*?)<\/v>/.exec(body);
          var raw = vm ? xmlText(vm[1]) : '';
          if (type === 's') value = shared[Number(raw)] == null ? '' : shared[Number(raw)];
          else if (type === 'b') value = raw === '1' ? 'TRUE' : 'FALSE';
          else value = raw;
        }
        if (idx >= 0) cells[idx] = value;
        auto = idx + 1;
      }
      for (var i = 0; i < cells.length; i++) if (cells[i] === undefined) cells[i] = '';
      rows.push(cells);
    }
    return rows;
  }

  /* =========================================================
     5) 양식(.xlsx) 만들기 — 저장형 ZIP 직접 작성
     ========================================================= */
  function colName(i) {
    var s = '', n = i + 1;
    while (n > 0) { var m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); }
    return s;
  }
  function xesc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function sheetXml(rows, widths, freeze) {
    var body = [];
    for (var r = 0; r < rows.length; r++) {
      var row = rows[r] || [];
      var cells = [];
      for (var c = 0; c < row.length; c++) {
        var v = row[c];
        if (v == null || v === '') continue;
        var ref = colName(c) + (r + 1);
        var style = (freeze && r === 0) ? ' s="1"' : '';
        if (typeof v === 'number' && isFinite(v)) {
          cells.push('<c r="' + ref + '"' + style + '><v>' + v + '</v></c>');
        } else {
          cells.push('<c r="' + ref + '" t="inlineStr"' + style + '><is><t xml:space="preserve">' + xesc(v) + '</t></is></c>');
        }
      }
      body.push('<row r="' + (r + 1) + '">' + cells.join('') + '</row>');
    }
    var cols = '';
    if (widths && widths.length) {
      var parts = [];
      for (var w = 0; w < widths.length; w++) {
        parts.push('<col min="' + (w + 1) + '" max="' + (w + 1) + '" width="' + widths[w] + '" customWidth="1"/>');
      }
      cols = '<cols>' + parts.join('') + '</cols>';
    }
    var width = 1;
    for (var k = 0; k < rows.length; k++) width = Math.max(width, (rows[k] || []).length);
    var height = Math.max(1, rows.length);
    var views = freeze
      ? '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>'
      : '<sheetViews><sheetView workbookViewId="0"/></sheetViews>';
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<dimension ref="A1:' + colName(width - 1) + height + '"/>' +
      views + cols + '<sheetData>' + body.join('') + '</sheetData></worksheet>';
  }

  var CRC_TABLE = null;
  function crc32(u8) {
    if (!CRC_TABLE) {
      CRC_TABLE = new Int32Array(256);
      for (var i = 0; i < 256; i++) {
        var c = i;
        for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
        CRC_TABLE[i] = c;
      }
    }
    var crc = -1;
    for (var n = 0; n < u8.length; n++) crc = (crc >>> 8) ^ CRC_TABLE[(crc ^ u8[n]) & 0xFF];
    return (crc ^ -1) >>> 0;
  }

  function zipStore(files) {
    var enc = new TextEncoder();
    var now = new Date();
    var dosTime = ((now.getHours() << 11) | (now.getMinutes() << 5) | Math.floor(now.getSeconds() / 2)) & 0xFFFF;
    var dosDate = (((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate()) & 0xFFFF;
    var locals = [], centrals = [], offset = 0, total = 0;
    for (var i = 0; i < files.length; i++) {
      var nameBytes = enc.encode(files[i].name);
      var data = files[i].data;
      var crc = crc32(data);
      var lh = new Uint8Array(30 + nameBytes.length);
      var lv = new DataView(lh.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 0x0800, true);
      lv.setUint16(8, 0, true);
      lv.setUint16(10, dosTime, true);
      lv.setUint16(12, dosDate, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, data.length, true);
      lv.setUint32(22, data.length, true);
      lv.setUint16(26, nameBytes.length, true);
      lv.setUint16(28, 0, true);
      lh.set(nameBytes, 30);

      var ch = new Uint8Array(46 + nameBytes.length);
      var cv = new DataView(ch.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, dosTime, true);
      cv.setUint16(14, dosDate, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, data.length, true);
      cv.setUint32(24, data.length, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      ch.set(nameBytes, 46);

      locals.push(lh, data);
      centrals.push(ch);
      offset += lh.length + data.length;
    }
    var centralSize = 0;
    for (var c = 0; c < centrals.length; c++) centralSize += centrals[c].length;
    var eocd = new Uint8Array(22);
    var ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(8, files.length, true);
    ev.setUint16(10, files.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);

    total = offset + centralSize + eocd.length;
    var out = new Uint8Array(total);
    var pos = 0, all = locals.concat(centrals, [eocd]);
    for (var a = 0; a < all.length; a++) { out.set(all[a], pos); pos += all[a].length; }
    return out;
  }

  var STYLES_XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<fonts count="2"><font><sz val="11"/><name val="맑은 고딕"/></font>' +
    '<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="맑은 고딕"/></font></fonts>' +
    '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FF0B2447"/><bgColor indexed="64"/></patternFill></fill></fills>' +
    '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
    '<cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
    '<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs>' +
    '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
    '</styleSheet>';

  function buildXlsx(sheets) {
    /* SheetJS 가 있으면 그것으로 (스타일·호환성), 없으면 직접 ZIP 작성 */
    var X = window.XLSX;
    if (X && X.utils && typeof X.write === 'function') {
      try {
        var wb = X.utils.book_new();
        for (var i = 0; i < sheets.length; i++) {
          var ws = X.utils.aoa_to_sheet(sheets[i].rows);
          if (sheets[i].widths) ws['!cols'] = sheets[i].widths.map(function (w) { return { wch: w }; });
          if (ws['!ref']) {
            var range = X.utils.decode_range(ws['!ref']);
            if (sheets[i].freeze !== false) {
              for (var c = range.s.c; c <= range.e.c; c++) {
                var head = ws[X.utils.encode_cell({ r: 0, c: c })];
                if (head) head.s = {
                  font: { bold: true, sz: 11, color: { rgb: 'FFFFFFFF' } },
                  fill: { patternType: 'solid', fgColor: { rgb: 'FF0B2447' } },
                  alignment: { vertical: 'center' }
                };
              }
              ws['!autofilter'] = { ref: X.utils.encode_range({ s: range.s, e: { r: range.e.r, c: range.e.c } }) };
            }
          }
          X.utils.book_append_sheet(wb, ws, sheets[i].name);
        }
        var arr = X.write(wb, { bookType: 'xlsx', type: 'array', cellStyles: true });
        return new Blob([arr], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      } catch (e) { /* 아래 직접 작성으로 넘어간다 */ }
    }

    var enc = new TextEncoder();
    var n = sheets.length;
    var ct = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
      '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>';
    for (var s = 0; s < n; s++) {
      ct += '<Override PartName="/xl/worksheets/sheet' + (s + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>';
    }
    ct += '</Types>';

    var rootRels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
      '</Relationships>';

    var wbXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ' +
      'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>';
    for (var w = 0; w < n; w++) {
      wbXml += '<sheet name="' + xesc(sheets[w].name) + '" sheetId="' + (w + 1) + '" r:id="rId' + (w + 1) + '"/>';
    }
    wbXml += '</sheets></workbook>';

    var wbRels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">';
    for (var r = 0; r < n; r++) {
      wbRels += '<Relationship Id="rId' + (r + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (r + 1) + '.xml"/>';
    }
    wbRels += '<Relationship Id="rId' + (n + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>';
    wbRels += '</Relationships>';

    var files = [
      { name: '[Content_Types].xml', data: enc.encode(ct) },
      { name: '_rels/.rels', data: enc.encode(rootRels) },
      { name: 'xl/workbook.xml', data: enc.encode(wbXml) },
      { name: 'xl/_rels/workbook.xml.rels', data: enc.encode(wbRels) },
      { name: 'xl/styles.xml', data: enc.encode(STYLES_XML) }
    ];
    for (var f = 0; f < n; f++) {
      files.push({ name: 'xl/worksheets/sheet' + (f + 1) + '.xml', data: enc.encode(sheetXml(sheets[f].rows, sheets[f].widths, sheets[f].freeze !== false)) });
    }
    return new Blob([zipStore(files)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }

  /* =========================================================
     6) 양식 내용 (현재 화면 자료 그대로)
     ========================================================= */
  function templateSheets(doc) {
    var defs = columns(doc);
    var lb = labelsOf(doc);
    var items = (doc && doc.items) || [];

    var head = [], widths = [];
    for (var i = 0; i < defs.length; i++) { head.push(defs[i].header); widths.push(defs[i].width || 14); }

    var rows = [head];
    for (var r = 0; r < items.length; r++) {
      var it = items[r], line = [];
      for (var c = 0; c < defs.length; c++) {
        var def = defs[c];
        if (def.key === 'id') line.push(it.id || '');
        else if (def.key === 'group') line.push(it.group || '');
        else if (def.key === 'name') line.push(it.name || '');
        else if (def.key === 'unit') line.push(it.unit || '');
        else if (def.key === 'note') line.push(it.note || '');
        else {
          var v = (it.values || [])[def.index];
          line.push(v == null || v === '' ? '' : Number(v));
        }
      }
      rows.push(line);
    }

    var guide = [
      ['산학협력실태조사 — 엑셀 입력 양식 작성 안내'],
      [''],
      ['1. [입력양식] 시트의 숫자만 고쳐 저장한 뒤, WORKSPACE → 기획·성과 → 산학협력실태조사 → [📤 엑셀/CSV 업로드]로 올려 주세요.'],
      ['2. ID 는 그대로 두시는 것이 좋습니다. ID 가 같으면 그 항목을 고치고, ID 가 없으면 항목명으로 찾습니다.'],
      ['3. 표에 없는 항목명을 넣으면 새 항목으로 추가됩니다(단위·카테고리를 함께 적어 주세요).'],
      ['4. 숫자 칸은 1,234 · 12.3% · 28.4억원 처럼 써도 숫자만 읽습니다. 미확인 · - · 빈칸은 "값 없음(미확인)"으로 저장됩니다.'],
      ['5. 값이 없는 해는 비워 두세요. 화면에서는 0 이 아니라 미확인으로 표시됩니다.'],
      ['6. 열 이름은 조금 달라도 됩니다(예: 항목명/지표명/과목명, ' + (lb[0] || '2023') + '/' + (lb[0] || '2023') + '년/' + (lb[0] || '2023') + '결산).'],
      ['7. 올리면 반영 전에 미리보기(신규·수정 건수)가 먼저 뜹니다. 확인을 누르면 구글 시트에 저장됩니다.'],
      ['8. 시트 이름·머리글 줄 위치는 달라도 됩니다. 머리글이 있는 줄을 찾아 읽습니다.']
    ];

    return [
      { name: '입력양식', rows: rows, widths: widths, freeze: true },
      { name: '작성 안내', rows: guide, widths: [110], freeze: false }
    ];
  }

  function downloadTemplate() {
    var doc = D.open(KEY);
    var blob = buildXlsx(templateSheets(doc));
    var d = new Date();
    function p(n) { return (n < 10 ? '0' : '') + n; }
    var name = '산학협력실태조사_입력양식_' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '.xlsx';
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      try { URL.revokeObjectURL(url); } catch (e) {}
      if (a.parentNode) a.parentNode.removeChild(a);
    }, 10000);
    U.toast('📥 ' + name + ' 을(를) 내려받았습니다. 숫자만 고쳐 다시 올려 주세요.');
    return name;
  }

  /* =========================================================
     7) 업로드 계획 세우기 (미리보기용)
     ========================================================= */
  function fmt(v) {
    if (v == null) return '미확인';
    var n = Number(v);
    if (!isFinite(n)) return '미확인';
    var s = (Math.round(n * 100) / 100).toString();
    return s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  function newId(taken) {
    var base = 'sv' + Date.now().toString(36);
    var id = base, i = 1;
    while (taken[id]) { id = base + i; i++; }
    return id;
  }

  function buildPlan(doc, table) {
    var defs = columns(doc);
    var heads = table.headers || [];
    var map = matchColumns(defs, heads);
    if (!map.hasName) {
      return {
        fatal: '머리글에서 [항목명] 열을 찾지 못했습니다. 먼저 [📥 양식 다운로드]로 받은 파일에 숫자를 채워 올리시면 확실합니다.',
        headers: heads
      };
    }

    var lb = labelsOf(doc);
    var items = (doc && doc.items) || [];
    var byId = {}, byName = {};
    for (var i = 0; i < items.length; i++) {
      if (items[i].id) byId[items[i].id] = items[i];
      var k = norm(items[i].name);
      if (k && !byName[k]) byName[k] = items[i];
    }

    var plan = {
      updates: [], adds: [], unchanged: [], errors: [],
      matched: map.matched, ignored: map.ignored, missing: map.missing,
      headerRow: table.headerRow || 0, years: lb.length, byKey: map.byKey
    };
    var seen = {};
    var seenHit = {};

    for (var r = 0; r < table.rows.length; r++) {
      var row = table.rows[r] || [];
      var any = false;
      for (var c = 0; c < row.length; c++) if (txt(row[c]) !== '') { any = true; break; }
      if (!any) continue;

      var rec = {}, had = {};
      for (var d = 0; d < defs.length; d++) {
        var def = defs[d];
        var idx = map.byKey[def.key];
        if (idx == null) continue;
        var raw = row[idx];
        if (def.kind === 'num') rec[def.key] = num(raw);
        else { var s = txt(raw); rec[def.key] = s; had[def.key] = s !== ''; }
      }

      var name = txt(rec.name);
      var rowNo = (table.headerRow || 0) + r + 2;
      var hit = null;
      var rid = txt(rec.id);
      if (rid && byId[rid]) hit = byId[rid];
      if (!hit && name) { var key = norm(name); if (byName[key]) hit = byName[key]; }

      if (hit) {
        if (seenHit[hit.id]) {
          plan.errors.push({ row: rowNo, label: name || hit.name, message: '같은 파일에 같은 항목이 두 번 있어 뒷줄은 건너뛰었습니다.' });
          continue;
        }
        seenHit[hit.id] = true;
        var changes = [];
        var merged = D.clone(hit);
        merged.values = (hit.values || []).slice();
        for (var y = 0; y < lb.length; y++) {
          var yk = 'y' + y;
          if (map.byKey[yk] == null) continue;
          var nv = rec[yk];
          var ov = merged.values[y] == null || merged.values[y] === '' ? null : Number(merged.values[y]);
          if ((nv == null) !== (ov == null) || (nv != null && Math.abs(nv - ov) > 1e-9)) {
            changes.push(lb[y] + ' ' + fmt(ov) + ' → ' + fmt(nv));
          }
          merged.values[y] = nv;
        }
        ['name', 'group', 'unit', 'note'].forEach(function (fk) {
          if (map.byKey[fk] == null) return;
          var oldV = txt(hit[fk]), newV = txt(rec[fk]);
          if (oldV !== newV) changes.push(({ name: '항목명', group: '카테고리', unit: '단위', note: '비고' })[fk] + ' “' + oldV + '” → “' + newV + '”');
          merged[fk] = newV;
        });
        if (!name) { plan.errors.push({ row: rowNo, label: txt(hit.name), message: '항목명이 비어 있어 건너뛰었습니다.' }); continue; }
        if (changes.length) plan.updates.push({ id: hit.id, record: merged, label: name, changes: changes });
        else plan.unchanged.push(name);
        continue;
      }

      if (!name) { plan.errors.push({ row: rowNo, label: '(항목명 없음)', message: '항목명이 비어 있어 건너뛰었습니다.' }); continue; }
      var nk = norm(name);
      if (seen[nk]) { plan.errors.push({ row: rowNo, label: name, message: '같은 파일 안에서 항목명이 겹칩니다. 한 번만 넣어 주세요.' }); continue; }
      seen[nk] = true;

      var values = [];
      for (var z = 0; z < lb.length; z++) values.push(rec['y' + z] == null ? null : rec['y' + z]);
      var rec2 = {
        id: (rid && !byId[rid] ? rid : newId(byId)),
        name: name,
        group: txt(rec.group) || '기타',
        unit: txt(rec.unit),
        note: txt(rec.note),
        kpi: false,
        values: values
      };
      byId[rec2.id] = rec2;
      byName[nk] = rec2;
      plan.adds.push({ id: rec2.id, record: rec2, label: name, changes: [] });
    }

    plan.totalRows = plan.updates.length + plan.adds.length + plan.unchanged.length + plan.errors.length;
    return plan;
  }

  function applyPlan(doc, plan) {
    var out = D.clone(doc);
    var list = (out.items || []).slice();
    for (var u = 0; u < plan.updates.length; u++) {
      for (var i = 0; i < list.length; i++) {
        if (list[i].id === plan.updates[u].id) { list[i] = plan.updates[u].record; break; }
      }
    }
    for (var a = 0; a < plan.adds.length; a++) list.push(plan.adds[a].record);
    out.items = list;
    return out;
  }

  /* =========================================================
     8) 미리보기 창
     ========================================================= */
  function chip(label, n, tone) {
    return '<span class="xlChip ' + tone + '">' + U.esc(label) + ' <b>' + n + '</b></span>';
  }

  function previewRows(plan) {
    var out = [], max = 18, shown = 0;
    function line(state, tone, label, detail) {
      out.push('<tr><td><span class="xlTag ' + tone + '">' + state + '</span></td>' +
        '<th scope="row" class="rowName"><b>' + U.esc(label) + '</b></th>' +
        '<td class="xlDetail">' + U.esc(detail || '') + '</td></tr>');
    }
    for (var a = 0; a < plan.adds.length && shown < max; a++, shown++) {
      line('신규', 'add', plan.adds[a].label, '새 항목으로 추가');
    }
    for (var u = 0; u < plan.updates.length && shown < max; u++, shown++) {
      line('수정', 'upd', plan.updates[u].label, plan.updates[u].changes.join(' · '));
    }
    for (var n = 0; n < plan.unchanged.length && shown < max; n++, shown++) {
      line('그대로', 'same', plan.unchanged[n], '바뀐 값 없음');
    }
    for (var e = 0; e < plan.errors.length && shown < max; e++, shown++) {
      line('제외', 'err', plan.errors[e].label, plan.errors[e].message);
    }
    var rest = (plan.updates.length + plan.adds.length + plan.unchanged.length + plan.errors.length) - shown;
    return { html: out.join(''), rest: rest };
  }

  function showPreview(file, table, plan, done) {
    var rows = previewRows(plan);
    var changes = plan.updates.length + plan.adds.length;
    var info = [];
    info.push('파일 <b>' + U.esc(file.name) + '</b>');
    if (table.format === 'xlsx') info.push('엑셀 · ' + U.esc(table.sheetName || '첫 시트'));
    else info.push('CSV');
    if (plan.headerRow > 0) info.push((plan.headerRow + 1) + '번째 줄을 머리글로 인식');
    if (plan.matched && plan.matched.length) info.push('인식한 열: ' + U.esc(plan.matched.join(' · ')));
    if (plan.ignored && plan.ignored.length) info.push('무시한 열: ' + U.esc(plan.ignored.slice(0, 8).join(' · ')));

    var html = '<h2>📤 업로드 미리보기 · 산학협력실태조사</h2>' +
      '<p class="sheetSub">' + info.join('<br>') + '</p>' +
      '<div class="xlSum">' +
      chip('신규', plan.adds.length, 'add') +
      chip('수정', plan.updates.length, 'upd') +
      chip('변경 없음', plan.unchanged.length, 'same') +
      (plan.errors.length ? chip('제외', plan.errors.length, 'err') : '') +
      '</div>' +
      (rows.html ? '<div class="tableWrap xlTable"><table class="statTable"><thead><tr>' +
        '<th scope="col">구분</th><th scope="col">항목</th><th scope="col">바뀌는 값</th></tr></thead>' +
        '<tbody>' + rows.html + '</tbody></table></div>' +
        (rows.rest > 0 ? '<p class="xlMore">외 ' + rows.rest + '건은 미리보기에 표시하지 않았습니다.</p>' : '') : '') +
      (plan.errors.length ? '<div class="banner warn xlErrBox"><b>제외된 줄 ' + plan.errors.length + '개</b><ul>' +
        plan.errors.slice(0, 6).map(function (e) { return '<li>' + e.row + '행 · ' + U.esc(e.label) + ' — ' + U.esc(e.message) + '</li>'; }).join('') +
        '</ul></div>' : '') +
      '<p class="xlNote">[반영하고 저장]을 누르면 이 화면이 바로 바뀌고 구글 시트(survey_data_v3)에 저장됩니다. 잘못되면 [공시 자료로 되돌리기]로 원래 공시 수치로 돌릴 수 있습니다.</p>' +
      '<div class="actions">' +
      '<button class="btn ghost" type="button" data-xl="cancel">취소</button>' +
      '<button class="btn primary" type="button" data-xl="apply"' + (changes ? '' : ' disabled') + '>' +
      (changes ? '반영하고 저장 (' + changes + '건)' : '반영할 변경 없음') + '</button>' +
      '</div>';

    U.openModal(html, function (sheet) {
      var cancel = sheet.querySelector('[data-xl="cancel"]');
      var apply = sheet.querySelector('[data-xl="apply"]');
      if (cancel) cancel.addEventListener('click', function () { U.closeModal('cancel'); });
      if (apply) apply.addEventListener('click', function () { U.closeModal('apply'); });
    }).then(function (v) {
      if (v !== 'apply' || !changes) return;
      var doc = D.open(KEY);
      var next = applyPlan(doc, plan);
      D.save(KEY, next);
      U.toast('📤 ' + changes + '건을 반영해 저장했습니다.' + (plan.errors.length ? ' (제외 ' + plan.errors.length + '건)' : ''));
      if (typeof done === 'function') done();
    });
  }

  function showError(title, lines) {
    U.info(title, '<p>' + lines.join('</p><p>') + '</p>');
  }

  /* =========================================================
     9) 버튼 · 연결
     ========================================================= */
  function buttons() {
    return '<button class="btn sm primary xlBtn" type="button" data-xl="upload" aria-label="엑셀 또는 CSV 파일 업로드">📤 엑셀/CSV 업로드</button>' +
      '<button class="btn sm ghost xlBtn" type="button" data-xl="template" aria-label="엑셀 입력 양식 다운로드">📥 양식 다운로드</button>';
  }

  var inputs = null;
  function fileInput() {
    if (inputs) return inputs;
    inputs = document.createElement('input');
    inputs.type = 'file';
    inputs.accept = '.xlsx,.xls,.xlsm,.csv,.txt,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv';
    inputs.style.position = 'fixed';
    inputs.style.left = '-9999px';
    inputs.style.top = '0';
    inputs.setAttribute('aria-hidden', 'true');
    document.body.appendChild(inputs);
    return inputs;
  }

  function handleFile(file, done) {
    var name = String(file.name || '');
    if (file.size === 0) { showError('빈 파일입니다', ['<b>' + U.esc(name) + '</b> 파일에 내용이 없습니다.', '숫자를 채운 뒤 다시 올려 주세요.']); return; }
    if (file.size > 12 * 1024 * 1024) { showError('파일이 너무 큽니다', ['12MB 보다 큰 파일은 올릴 수 없습니다.', '필요한 시트만 남겨 저장한 뒤 다시 시도해 주세요.']); return; }

    U.toast('📤 ' + name + ' 을(를) 읽는 중…');
    readTable(file).then(function (table) {
      var rows = (table.rows || []).filter(function (r) {
        return r && r.some(function (c) { return txt(c) !== ''; });
      });
      if (!rows.length) { showError('읽을 내용이 없습니다', ['<b>' + U.esc(name) + '</b> 파일에서 표를 찾지 못했습니다.', '첫 시트에 머리글과 데이터가 있는지 확인해 주세요.']); return; }
      var doc = D.open(KEY);
      var defs = columns(doc);
      var headerRow = pickHeaderRow(defs, rows);
      table.headerRow = headerRow;
      table.headers = (rows[headerRow] || []).slice();
      table.rows = rows.slice(headerRow + 1);
      var plan = buildPlan(doc, table);
      if (plan.fatal) { showError('업로드를 반영할 수 없습니다', [U.esc(plan.fatal)]); return; }
      if (!plan.totalRows) { showError('반영할 값이 없습니다', ['파일에서 데이터 줄을 찾지 못했습니다.', '머리글 아래에 값이 있는지 확인해 주세요.']); return; }
      showPreview(file, table, plan, done);
    }).catch(function (err) {
      var msg = String((err && err.message) || err);
      showError('엑셀 파일을 읽지 못했습니다', [
        U.esc(msg),
        '엑셀에서 <b>다른 이름으로 저장 → CSV UTF-8</b>로 저장한 파일을 올리시면 바로 반영됩니다.',
        '또는 [📥 양식 다운로드]로 받은 파일에 숫자를 채워 올려 주세요.'
      ]);
    });
  }

  function bind(root, again) {
    if (!root) return;
    if (root.getAttribute('data-xl-bound') === '1') { root.__xlAgain = again; return; }
    root.setAttribute('data-xl-bound', '1');
    root.__xlAgain = again;
    root.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('[data-xl]') : null;
      if (!t) return;
      var act = t.getAttribute('data-xl');
      if (act !== 'upload' && act !== 'template') return;
      e.preventDefault();
      if (act === 'template') { downloadTemplate(); return; }
      var inp = fileInput();
      inp.value = '';
      inp.onchange = function () {
        var f = inp.files && inp.files[0];
        if (!f) return;
        handleFile(f, root.__xlAgain);
      };
      inp.click();
    });
  }

  return {
    buttons: buttons,
    bind: bind,
    downloadTemplate: downloadTemplate,
    /* 테스트용 */
    _num: num,
    _columns: columns,
    _buildXlsx: buildXlsx,
    _templateSheets: templateSheets,
    _buildPlan: buildPlan,
    _readTable: readTable
  };
})();
