/* 青衿诗卷 · 手机联动 App 前端逻辑
 * 原生桥：AndroidBridge.startWatch / refreshWatch / sendToWatch / pickFile / saveFile / appInfo
 * 原生回调：__onWatchStatus / __onWatchMessage / __onWatchSend / __onFilePicked / __onFileCancel / _onFileError / __onFileSaved
 */
(function () {
  'use strict';

  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var KEY = 'qingjin_phone_lib_v1';
  var AB = window.AndroidBridge || null;
  var hasBridge = !!(AB && typeof AB.startWatch === 'function');

  var poems = [];
  var synced = {};
  var watch = { state: 'idle', connected: false, listening: false, deviceName: '', error: '', custom: null, ids: null, version: '', listOk: false };
  var editingId = null;
  var draftId = null;
  var previewPoem = null;
  var previewTab = 'orig';
  var sending = {};
  var pending = {};
  var reqSeq = 0;
  var toastTimer = null;
  var armed = {};
  var fetchTimer = null;
  var wasConnected = false;

  /* ---------------- 基础工具 ---------------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function trim(s) { return String(s == null ? '' : s).replace(/^\s+|\s+$/g, ''); }
  function clip(s, n) { s = trim(s); return s.length > n ? s.slice(0, n) : s; }
  function uid() { return 'u_' + Date.now().toString(36) + Math.floor(Math.random() * 46656).toString(36); }
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function toast(msg, type) {
    var el = $('#toast');
    el.textContent = msg;
    el.className = 'toast' + (type === 'err' ? ' err' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.add('hidden'); }, type === 'err' ? 3200 : 2300);
  }

  /* 与手表端 poem.js 完全一致的切句规则 */
  function splitSentences(paras) {
    var src = (paras || []).join('').replace(/\|/g, '');
    var out = [];
    var cur = '';
    for (var i = 0; i < src.length; i++) {
      var ch = src.charAt(i);
      if (ch === '\n' || ch === '\r' || ch === ' ' || ch === '\t') continue;
      cur += ch;
      if ('。！？；'.indexOf(ch) >= 0) { out.push(cur); cur = ''; }
    }
    if (cur.length) out.push(cur);
    return out;
  }
  function stripNumber(line) {
    return trim(String(line || '')
      .replace(/^第\s*\d+\s*句\s*[：:、.．)）]?\s*/, '')
      .replace(/^\d+\s*[、.．)）]\s*/, ''));
  }
  function splitPair(line, maxKey) {
    var s = trim(line);
    var p = s.indexOf('：'); if (p < 0) p = s.indexOf(':');
    if (p > 0 && (!maxKey || p <= maxKey)) {
      return [clip(s.slice(0, p), maxKey || 20), trim(s.slice(p + 1))];
    }
    return ['', s];
  }
  function linesOf(v) {
    if (v == null) return [];
    if (Array.isArray(v)) return v.map(function (x) { return typeof x === 'string' ? x : ''; }).filter(function (x) { return trim(x); });
    return String(v).split(/\r?\n/).filter(function (x) { return trim(x); });
  }

  /* ---------------- 本地存储 ---------------- */
  function loadLocal() {
    try {
      var d = JSON.parse(localStorage.getItem(KEY) || '{}');
      poems = Array.isArray(d.poems) ? d.poems.filter(function (p) { return p && p.id && p.t; }) : [];
      synced = d.synced && typeof d.synced === 'object' ? d.synced : {};
    } catch (e) { poems = []; synced = {}; }
  }
  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify({ v: 1, poems: poems, synced: synced })); } catch (e) {}
  }

  /* ---------------- 数据规范化 ---------------- */
  var KEYMAP = {
    t: 't', title: 't', 标题: 't', 题目: 't', 诗名: 't',
    a: 'a', author: 'a', 作者: 'a',
    dy: 'dy', dynasty: 'dy', era: 'dy', 朝代: 'dy', 年代: 'dy',
    g: 'g', genre: 'g', 体裁: 'g', 类型: 'g',
    o: 'o', orig: 'o', original: 'o', 原文: 'o', 正文: 'o',
    r: 'r', trans: 'r', translation: 'r', 译文: 'r', 翻译: 'r',
    n: 'n', notes: 'n', 注释: 'n', 注: 'n',
    s: 's', appr: 's', appreciation: 's', 赏析: 's', 鉴赏: 's',
    j: 'j', sent: 'j', sentences: 'j', 逐句: 'j', 逐句分析: 'j', 句析: 'j', 逐句解析: 'j'
  };

  function normId(raw) {
    var id = String(raw || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 28);
    if (!id) id = uid();
    if (id.indexOf('u_') !== 0) id = 'u_' + id;
    return id;
  }
  function normNotes(v) {
    var arr = Array.isArray(v) ? v : (v == null ? [] : (typeof v === 'string' ? String(v).split(/\r?\n/) : [v]));
    var out = [];
    for (var i = 0; i < arr.length && out.length < 60; i++) {
      var it = arr[i], k = '', val = '';
      if (Array.isArray(it)) { k = it[0]; val = it[1]; }
      else if (it && typeof it === 'object') { k = it.k || it[0] || it.t || ''; val = it.v || it[1] || it.d || ''; }
      else if (typeof it === 'string') { var pr = splitPair(it, 20); k = pr[0]; val = pr[1]; }
      k = clip(k, 20); val = clip(val, 180);
      if (k || val) out.push([k || '注', val]);
    }
    return out;
  }
  function normPairs(v, maxItems, maxK, maxV) {
    var arr = Array.isArray(v) ? v : (v == null ? [] : (typeof v === 'string' ? String(v).split(/\r?\n/) : [v]));
    var out = [];
    for (var i = 0; i < arr.length && out.length < maxItems; i++) {
      var it = arr[i], k = '', val = '';
      if (Array.isArray(it)) { k = it[0]; val = it[1]; }
      else if (it && typeof it === 'object') { k = it.k || it.h || it.t || ''; val = it.v || it.d || it.text || ''; }
      else if (typeof it === 'string') { var pr = splitPair(it, maxK); k = pr[0]; val = pr[1]; }
      k = clip(k, maxK); val = clip(val, maxV);
      if (val) out.push([k, val]);
    }
    return out;
  }
  function finishPoem(p) {
    var sents = splitSentences(p.o);
    var ex = [];
    for (var i = 0; i < sents.length && ex.length < 2; i++) if (sents[i].length <= 24) ex.push(sents[i]);
    if (!ex.length) ex.push(clip(sents[0] || p.t, 22));
    p.st = p.t.length > 9 ? p.t.slice(0, 9) : p.t;
    p.seal = p.t.charAt(0);
    p.ex = ex;
    p.bk = '自定义';
    p.kb = false;
    p.custom = true;
    return p;
  }
  function normalizeRaw(raw) {
    if (!raw || typeof raw !== 'object') throw new Error('数据不是诗文对象');
    if (raw.poem && typeof raw.poem === 'object' && !raw.o && !raw.orig) raw = raw.poem;
    var src = {};
    Object.keys(raw).forEach(function (k) { src[k] = raw[k]; });
    var g = function () {
      for (var i = 0; i < arguments.length; i++) if (src[arguments[i]] != null && src[arguments[i]] !== '') return src[arguments[i]];
      return '';
    };
    var t = clip(g('t', 'title', '标题', '题目', '诗名'), 30);
    if (!t) throw new Error('缺少标题');
    var oRaw = g('o', 'orig', 'original', '原文', '正文');
    var o = [];
    var oArr = Array.isArray(oRaw) ? oRaw : String(oRaw).split(/\r?\n/);
    var total = 0;
    for (var i = 0; i < oArr.length && o.length < 80; i++) {
      var seg = trim(oArr[i]);
      if (!seg) continue;
      total += seg.length; if (total > 4200) break;
      o.push(clip(seg, 220));
    }
    if (!o.length) throw new Error('缺少原文');
    if (o.length === 1) {
      var ss = splitSentences(o);
      if (ss.length > 1) o = ss;
    }
    var rRaw = g('r', 'trans', 'translation', '译文', '翻译');
    var r = [];
    var rArr = Array.isArray(rRaw) ? rRaw : (rRaw ? String(rRaw).split(/\r?\n/) : []);
    for (var k = 0; k < rArr.length && r.length < 80; k++) {
      var rs = clip(typeof rArr[k] === 'string' ? rArr[k] : '', 260);
      if (rs) r.push(rs);
    }
    var n = normNotes(g('n', 'notes', '注释', '注'));
    var s = normPairs(g('s', 'appr', 'appreciation', '赏析', '鉴赏'), 12, 16, 260);
    var jRaw = g('j', 'sent', 'sentences', '逐句', '逐句分析', '句析', '逐句解析');
    var jArr = Array.isArray(jRaw) ? jRaw : (jRaw ? String(jRaw).split(/\r?\n/) : []);
    var j = [];
    for (var m = 0; m < jArr.length && j.length < 240; m++) {
      var js = jArr[m];
      if (typeof js === 'string') { var jt = clip(stripNumber(js), 160); if (jt) j.push(jt); }
      else if (js && typeof js === 'object') { var jo = clip(js.a || js.d || js.x || js.j || '', 160); if (jo) j.push(jo); }
    }
    var p = {
      id: normId(g('id')),
      t: t,
      a: clip(g('a', 'author', '作者'), 20) || '佚名',
      dy: clip(g('dy', 'dynasty', 'era', '朝代', '年代'), 10) || '自定义',
      g: clip(g('g', 'genre', '体裁', '类型'), 14) || '自定义篇目',
      o: o, r: r, n: n, s: s, j: j,
      updatedAt: Date.now()
    };
    return finishPoem(p);
  }

  /* ---------------- 文本格式解析 ---------------- */
  var HEADERS = {
    '标题': 'title', '题目': 'title', '诗名': 'title',
    '作者': 'author',
    '朝代': 'dynasty', '年代': 'dynasty',
    '体裁': 'genre', '类型': 'genre',
    '原文': 'orig', '正文': 'orig',
    '译文': 'trans', '翻译': 'trans',
    '注释': 'notes', '注': 'notes',
    '赏析': 'appr', '鉴赏': 'appr',
    '逐句': 'sent', '逐句分析': 'sent', '句析': 'sent', '逐句解析': 'sent'
  };
  function cleanHeaderLine(line) {
    var s = trim(line);
    s = s.replace(/^#{1,4}\s*/, '');
    s = s.replace(/^\*\*([^*]{1,10})\*\*\s*[：:]?\s*/, '$1：');
    s = s.replace(/^【\s*([^】]{1,10})\s*】\s*[：:]?\s*/, '$1：');
    s = s.replace(/^\[\s*([^\]]{1,10})\s*\]\s*[：:]?\s*/, '$1：');
    s = s.replace(/^[-*•]\s+/, '');
    return s;
  }
  function parseTextPoem(text) {
    var lines = String(text || '').replace(/^\uFEFF/, '').split(/\r?\n/);
    var buckets = { title: [], author: [], dynasty: [], genre: [], orig: [], trans: [], notes: [], appr: [], sent: [] };
    var cur = null;
    var recognized = 0;
    var fallback = [];
    for (var i = 0; i < lines.length; i++) {
      var rawLine = lines[i];
      var s = cleanHeaderLine(rawLine);
      if (!s) continue;
      var matched = false;
      var m = s.match(/^([^：:]{1,8})\s*[：:]\s*(.*)$/);
      if (m) {
        var key = trim(m[1]).replace(/\s+/g, '');
        if (HEADERS[key]) {
          cur = HEADERS[key];
          recognized++;
          if (trim(m[2])) buckets[cur].push(trim(m[2]));
          matched = true;
        }
      }
      if (matched) continue;
      fallback.push(s);
      if (cur) buckets[cur].push(trim(s));
    }

    // 没有栏目标题时：首行作标题，其余作原文
    if (!recognized) {
      var rawLines = lines.map(cleanHeaderLine).filter(function (x) { return !!x; });
      if (!rawLines.length) throw new Error('文件是空的');
      buckets.title.push(clip(rawLines[0].replace(/^标题[：:]\s*/, ''), 30));
      cur = 'orig';
      for (var x = 1; x < rawLines.length; x++) buckets.orig.push(trim(rawLines[x]));
    }

    var t = clip(buckets.title.join(' '), 30);
    if (!t) throw new Error('缺少「标题：」');
    var o = buckets.orig.map(trim).filter(Boolean);
    if (!o.length) throw new Error('缺少「原文：」');
    if (o.length === 1) {
      var ss = splitSentences(o);
      if (ss.length > 1) o = ss;
    }
    var r = buckets.trans.map(trim).filter(Boolean);
    var n = buckets.notes.map(trim).filter(Boolean).map(function (line) {
      var pr = splitPair(line, 20);
      return [pr[0] || '注', pr[1]];
    }).filter(function (p) { return p[0] || p[1]; });
    var s = buckets.appr.map(trim).filter(Boolean).map(function (line) { return splitPair(line, 16); });
    var j = buckets.sent.map(trim).filter(Boolean).map(stripNumber).filter(Boolean);

    var p = {
      id: normId(''),
      t: t,
      a: clip(buckets.author.join(' '), 20) || '佚名',
      dy: clip(buckets.dynasty.join(' '), 10) || '自定义',
      g: clip(buckets.genre.join(' '), 14) || '自定义篇目',
      o: o, r: r, n: n, s: s, j: j,
      updatedAt: Date.now()
    };
    return finishPoem(p);
  }

  function parseFile(name, text) {
    text = String(text || '').replace(/^\uFEFF/, '');
    if (!trim(text)) throw new Error('文件是空的');
    var lower = String(name || '').toLowerCase();
    var head = trim(text).charAt(0);
    var looksJson = /\.json$/.test(lower) || head === '{' || head === '[';
    if (looksJson) {
      var data;
      try { data = JSON.parse(text); } catch (e) { throw new Error('JSON 解析失败：' + (e.message || '格式有误')); }
      var arr;
      if (Array.isArray(data)) arr = data;
      else if (data && typeof data === 'object') {
        if (Array.isArray(data.poems)) arr = data.poems;
        else if (Array.isArray(data.list)) arr = data.list;
        else if (Array.isArray(data.items)) arr = data.items;
        else if (data.poem && typeof data.poem === 'object') arr = [data.poem];
        else arr = [data];
      } else arr = [];
      arr = arr.filter(function (x) { return x && typeof x === 'object'; });
      if (!arr.length) throw new Error('JSON 里没有找到诗文对象');
      var out = [];
      for (var i = 0; i < arr.length; i++) {
        try { out.push(normalizeRaw(arr[i])); }
        catch (e) { throw new Error('第 ' + (i + 1) + ' 篇：' + (e.message || '格式有误')); }
      }
      return { kind: 'json', poems: out };
    }
    return { kind: 'text', poems: [parseTextPoem(text)] };
  }

  /* ---------------- 状态渲染 ---------------- */
  function renderStatus() {
    var dot = $('#watchDot'), title = $('#watchTitle'), sub = $('#watchSub'), btn = $('#btnConnect');
    if (!hasBridge) {
      dot.className = 'dot off';
      title.textContent = '网页预览模式 · 未接入手表';
      sub.textContent = '安装手机 APK 后即可连接手表';
      btn.textContent = '连接手表';
      return;
    }
    if (watch.connected) {
      dot.className = 'dot ok';
      title.textContent = '已连接 · ' + (watch.deviceName || 'Redmi Watch 5');
      if (watch.listOk) {
        sub.textContent = '手表已存 ' + (watch.custom == null ? 0 : watch.custom) + ' 篇自定义' + (watch.version ? ' · 手表端 v' + watch.version : '');
      } else {
        sub.textContent = '已连接，请保持手表端「青衿诗卷」打开';
      }
      btn.textContent = '刷新';
    } else if (watch.state === 'error' || watch.error) {
      dot.className = 'dot off';
      title.textContent = '未连接手表';
      sub.textContent = watch.error || '请确保小米运动健康已连接手表，并打开青衿诗卷';
      btn.textContent = '重试连接';
    } else {
      dot.className = 'dot wait';
      title.textContent = watch.state === 'idle' ? '正在连接手表…' : '正在寻找手表…';
      sub.textContent = '请确保小米运动健康已连接手表，并打开青衿诗卷';
      btn.textContent = '连接手表';
    }
  }
  function sentCount() {
    var n = 0;
    for (var i = 0; i < poems.length; i++) if (synced[poems[i].id]) n++;
    return n;
  }
  function renderStats() {
    $('#statLocal').textContent = poems.length;
    $('#statWatch').textContent = watch.listOk && watch.custom != null ? watch.custom : (watch.custom != null ? watch.custom : '–');
    $('#statSent').textContent = sentCount();
    $('#watchCountInline').textContent = watch.custom != null ? watch.custom : '–';
  }

  function renderLibrary() {
    var list = $('#libraryList'), empty = $('#libraryEmpty');
    var sorted = poems.slice().sort(function (a, b) { return (b.updatedAt || 0) - (a.updatedAt || 0); });
    if (!sorted.length) {
      list.innerHTML = '';
      empty.classList.remove('hidden');
      return;
    }
    empty.classList.add('hidden');
    var html = '';
    sorted.forEach(function (p) {
      var sents = splitSentences(p.o);
      var jn = (p.j || []).length;
      var isSynced = !!synced[p.id];
      var isSending = !!sending[p.id];
      var delKey = 'del:' + p.id, unKey = 'un:' + p.id;
      var badges = '<span class="badge">原文 ' + sents.length + ' 句</span>';
      if (jn > 0) {
        var ok = jn === sents.length;
        badges += '<span class="badge ' + (ok ? 'badge-gold' : 'badge-warn') + '">句析 ' + jn + (ok ? ' 条' : '/' + sents.length + ' 条') + '</span>';
      } else {
        badges += '<span class="badge">暂无句析</span>';
      }
      if (isSynced) {
        badges += '<button type="button" class="badge badge-ok badge-btn" data-act="unsend" data-id="' + esc(p.id) + '">' + (armed[unKey] ? '再按从手表移除' : '手表已收 · 点此移除') + '</button>';
      } else {
        badges += '<span class="badge">未发送</span>';
      }
      html += '<div class="poem-card' + (isSending ? ' sending' : '') + '" data-id="' + esc(p.id) + '">' +
        '<div class="poem-top">' +
          '<div class="poem-seal">' + esc((p.t || '诗').charAt(0)) + '</div>' +
          '<div class="poem-info">' +
            '<div class="poem-title">' + esc(p.t) + '</div>' +
            '<div class="poem-meta">' + esc(p.a || '佚名') + ' · ' + esc(p.dy || '自定义') + (p.g ? ' · ' + esc(p.g) : '') + '</div>' +
            '<div class="poem-badges">' + badges + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="poem-actions">' +
          '<button type="button" class="act send" data-act="send" data-id="' + esc(p.id) + '"' + (isSending ? ' disabled' : '') + '>' + (isSending ? '发送中…' : (isSynced ? '重新发送' : '发送到手表')) + '</button>' +
          '<button type="button" class="act" data-act="edit" data-id="' + esc(p.id) + '">编辑</button>' +
          '<button type="button" class="act del" data-act="del" data-id="' + esc(p.id) + '">' + (armed[delKey] ? '再按删除' : '删除') + '</button>' +
        '</div>' +
      '</div>';
    });
    list.innerHTML = html;
  }
  function renderAll() { renderStatus(); renderStats(); renderLibrary(); }

  /* ---------------- 与手表通信 ---------------- */
  function nextReqId() { reqSeq++; return 'p' + reqSeq + '_' + Date.now().toString(36); }

  function sendObj(type, extra, timeoutMs, timeoutMsg) {
    return new Promise(function (resolve, reject) {
      if (!hasBridge) { reject(new Error('请在手机 App 内使用手表联动')); return; }
      var reqId = nextReqId();
      var payload = { type: type, reqId: reqId };
      if (extra) Object.keys(extra).forEach(function (k) { payload[k] = extra[k]; });
      var timer = setTimeout(function () {
        if (pending[reqId]) {
          delete pending[reqId];
          reject(new Error(timeoutMsg || '手表没有回应：请先在手表上打开「青衿诗卷」并保持联机'));
        }
      }, timeoutMs || 10000);
      pending[reqId] = { resolve: resolve, reject: reject, timer: timer };
      try {
        AB.sendToWatch(reqId, JSON.stringify(payload));
      } catch (e) {
        clearTimeout(timer); delete pending[reqId];
        reject(new Error('调用原生发送失败：' + (e && e.message ? e.message : e)));
      }
    });
  }

  function applyWatchMeta(d) {
    if (!d) return;
    if (typeof d.count === 'number') watch.custom = d.count;
    if (d.version) watch.version = d.version;
  }

  function scheduleFetch() {
    clearTimeout(fetchTimer);
    if (!hasBridge || !watch.connected) return;
    fetchTimer = setTimeout(function () { fetchWatchList(); }, 350);
  }

  function fetchWatchList() {
    if (!hasBridge || !watch.connected) return;
    sendObj('qingjin/state', {}, 6000).then(function (ack) {
      if (!ack || ack.action !== 'list') return;
      if (typeof ack.count === 'number') watch.custom = ack.count;
      if (ack.version) watch.version = ack.version;
      if (Array.isArray(ack.custom)) {
        var ids = {};
        ack.custom.forEach(function (c) { if (c && c.id) ids[c.id] = true; });
        watch.ids = Object.keys(ids);
        poems.forEach(function (p) {
          if (ids[p.id]) synced[p.id] = true;
          else if (synced[p.id]) delete synced[p.id];
        });
        persist();
      }
      watch.listOk = true;
      renderAll();
    }).catch(function () {
      watch.listOk = false;
      renderStatus();
    });
  }

  window.__onWatchStatus = function (raw) {
    var st = {};
    try { st = JSON.parse(raw || '{}'); } catch (e) {}
    var now = !!st.connected;
    watch.connected = now;
    watch.listening = !!st.listening;
    watch.deviceName = st.deviceName || '';
    watch.error = st.error || '';
    watch.state = now ? 'connected' : (watch.error ? 'error' : 'wait');
    if (now) {
      if (!wasConnected) { watch.listOk = false; }
      scheduleFetch();
    } else {
      watch.listOk = false;
    }
    wasConnected = now;
    renderAll();
  };

  window.__onWatchMessage = function (raw) {
    var d = raw;
    try { if (typeof d === 'string') d = JSON.parse(d); } catch (e) { return; }
    var guard = 0;
    while (d && typeof d === 'object' && d.data != null && guard < 4) {
      d = d.type ? d : d.data;
      if (typeof d === 'string') { try { d = JSON.parse(d); } catch (e) { return; } }
      guard++;
    }
    if (!d || typeof d !== 'object' || !d.type) return;
    if (d.type === 'qingjin/ack') {
      applyWatchMeta(d);
      var rid = d.reqId || '';
      if (rid && pending[rid]) {
        var p = pending[rid];
        clearTimeout(p.timer);
        delete pending[rid];
        p.resolve(d);
      }
      return;
    }
    if (d.type === 'qingjin/hello') {
      applyWatchMeta(d);
      watch.listOk = false;
      scheduleFetch();
      renderStats();
    }
  };

  window.__onWatchSend = function (reqId, ok, error) {
    var p = pending[reqId];
    if (!p) return;
    if (!ok) {
      clearTimeout(p.timer);
      delete pending[reqId];
      p.reject(new Error(error || '发送失败'));
    }
  };

  function connectWatch() {
    if (!hasBridge) { toast('当前为网页预览，安装手机 App 后才能连接手表', 'err'); return; }
    watch.error = '';
    if (watch.connected) { watch.state = 'wait'; renderStatus(); }
    try { AB.refreshWatch(); } catch (e) { toast('无法调用手表服务：' + (e && e.message ? e.message : e), 'err'); }
    if (watch.connected) scheduleFetch();
  }

  function sendPoemById(id) {
    var p = null;
    for (var i = 0; i < poems.length; i++) if (poems[i].id === id) { p = poems[i]; break; }
    if (!p) return;
    if (sending[id]) return;
    if (!hasBridge) { toast('当前为网页预览，安装手机 App 后才能下发到手表', 'err'); return; }
    if (!watch.connected) {
      connectWatch();
      toast('还没连上手表，请确认手表端已打开「青衿诗卷」后重试', 'err');
      return;
    }
    var sents = splitSentences(p.o);
    if ((p.j || []).length && p.j.length !== sents.length) {
      toast('提示：逐句分析 ' + p.j.length + ' 条，与原文 ' + sents.length + ' 句不一致', 'err');
    }
    sending[id] = true;
    renderLibrary();
    sendObj('qingjin/import', { poem: p }, 12000).then(function (ack) {
      if (!ack.ok) throw new Error(ack.error || '手表拒绝了这一篇');
      synced[id] = true;
      applyWatchMeta(ack);
      if (watch.ids) { if (watch.ids.indexOf(id) < 0) watch.ids.push(id); }
      else watch.ids = [id];
      persist();
      delete sending[id];
      renderAll();
      toast('《' + p.t + '》已写入手表' + (ack.replaced ? ' · 已覆盖旧版' : ''), 'ok');
    }).catch(function (e) {
      delete sending[id];
      renderAll();
      toast(e && e.message ? e.message : '发送失败，请重试', 'err');
    });
  }

  function removeFromWatch(id) {
    var p = null;
    for (var i = 0; i < poems.length; i++) if (poems[i].id === id) { p = poems[i]; break; }
    if (!p) return;
    if (!hasBridge) { toast('当前为网页预览', 'err'); return; }
    if (!watch.connected) { connectWatch(); toast('还没连上手表，稍后再试', 'err'); return; }
    watch.version = watch.version || '';
    sendObj('qingjin/delete', { id: id }, 10000).then(function (ack) {
      if (!ack.ok) throw new Error(ack.error || '手表端移除失败');
      delete synced[id];
      applyWatchMeta(ack);
      if (watch.ids) watch.ids = watch.ids.filter(function (x) { return x !== id; });
      persist();
      renderAll();
      toast('已从手表移除《' + p.t + '》', 'ok');
    }).catch(function (e) {
      toast(e && e.message ? e.message : '移除失败，请重试', 'err');
    });
  }

  /* ---------------- 标签页 ---------------- */
  function setTab(name) {
    $$('.tab').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-tab') === name); });
    ['library', 'import', 'help'].forEach(function (n) {
      var pane = $('#pane-' + n);
      if (pane) pane.classList.toggle('hidden', n !== name);
    });
  }

  /* ---------------- 编辑弹层 ---------------- */
  function editorEls() {
    return {
      title: $('#fTitle'), author: $('#fAuthor'), dynasty: $('#fDynasty'), genre: $('#fGenre'),
      orig: $('#fOrig'), sent: $('#fSent'), trans: $('#fTrans'), notes: $('#fNotes'), appr: $('#fAppr')
    };
  }
  function readEditorRaw() {
    var e = editorEls();
    return {
      title: trim(e.title.value), author: trim(e.author.value), dynasty: trim(e.dynasty.value), genre: trim(e.genre.value),
      orig: e.orig.value, sent: e.sent.value, trans: e.trans.value, notes: e.notes.value, appr: e.appr.value
    };
  }
  function readEditorPoem() {
    var raw = readEditorRaw();
    var origLines = raw.orig.split(/\r?\n/).map(trim).filter(Boolean);
    if (origLines.length === 1) {
      var ss = splitSentences(origLines);
      if (ss.length > 1) origLines = ss;
    }
    var jLines = raw.sent.split(/\r?\n/).map(stripNumber).filter(Boolean);
    var nLines = raw.notes.split(/\r?\n/).map(trim).filter(Boolean).map(function (line) {
      var pr = splitPair(line, 20);
      return [pr[0] || '注', pr[1]];
    });
    var sLines = raw.appr.split(/\r?\n/).map(trim).filter(Boolean).map(function (line) { return splitPair(line, 16); });
    var rLines = raw.trans.split(/\r?\n/).map(trim).filter(Boolean);
    var existing = editingId ? findPoem(editingId) : null;
    var p = {
      id: existing ? existing.id : (draftId || normId('')),
      t: clip(raw.title, 30),
      a: clip(raw.author, 20) || '佚名',
      dy: clip(raw.dynasty, 10) || '自定义',
      g: clip(raw.genre, 14) || '自定义篇目',
      o: origLines.map(function (x) { return clip(x, 220); }).slice(0, 80),
      r: rLines.map(function (x) { return clip(x, 260); }).slice(0, 80),
      n: nLines.slice(0, 60),
      s: sLines.filter(function (x) { return x[1]; }).slice(0, 12),
      j: jLines.map(function (x) { return clip(x, 160); }).slice(0, 240),
      updatedAt: Date.now()
    };
    return finishPoem(p);
  }
  function updateEditorStats() {
    var e = editorEls();
    var origLines = e.orig.value.split(/\r?\n/).map(trim).filter(Boolean);
    if (origLines.length === 1) {
      var ss = splitSentences(origLines);
      if (ss.length > 1) origLines = ss;
    }
    var n = splitSentences(origLines).length;
    var m = e.sent.value.split(/\r?\n/).map(stripNumber).filter(Boolean).length;
    $('#origStat').textContent = '原文 ' + n + ' 句';
    $('#sentStat').textContent = '分析 ' + m + ' 条' + (n ? ' · 原文 ' + n + ' 句' : '');
    var hint = $('#sentHint');
    if (!n) {
      hint.textContent = '先填写原文，这里会按「。！？；」自动计算句数。';
      hint.className = 'hint';
    } else if (m === 0) {
      hint.textContent = '未填写逐句分析也可以发送；手表端「句析」会提示暂无。';
      hint.className = 'hint';
    } else if (m === n) {
      hint.textContent = '✓ 一一对应：原文 ' + n + ' 句，分析 ' + m + ' 条。';
      hint.className = 'hint ok';
    } else if (m < n) {
      hint.textContent = '还差 ' + (n - m) + ' 条：缺少分析的句子在手表上不会显示。';
      hint.className = 'hint warn';
    } else {
      hint.textContent = '多出 ' + (m - n) + ' 条：超出的分析不会在手表上显示，建议删除。';
      hint.className = 'hint warn';
    }
  }
  function findPoem(id) {
    for (var i = 0; i < poems.length; i++) if (poems[i].id === id) return poems[i];
    return null;
  }
  function openEditor(poem, opts) {
    opts = opts || {};
    editingId = poem && poem.id && findPoem(poem.id) ? poem.id : null;
    draftId = !editingId && poem && poem.id ? poem.id : null;
    var e = editorEls();
    var p = poem || {};
    e.title.value = p.t || '';
    e.author.value = p.a && p.a !== '佚名' ? p.a : '';
    e.dynasty.value = p.dy && p.dy !== '自定义' ? p.dy : '';
    e.genre.value = p.g && p.g !== '自定义篇目' ? p.g : '';
    e.orig.value = (p.o || []).join('\n');
    e.sent.value = (p.j || []).join('\n');
    e.trans.value = (p.r || []).join('\n');
    e.notes.value = (p.n || []).map(function (kv) { return (kv[0] && kv[0] !== '注' ? kv[0] + '：' : '') + (kv[1] || ''); }).join('\n');
    e.appr.value = (p.s || []).map(function (kv) { return kv[0] ? kv[0] + '：' + kv[1] : kv[1]; }).join('\n');
    $('#editorTitle').textContent = editingId ? '编辑诗文' : '新建诗文';
    $('#btnEditorDelete').classList.toggle('hidden', !editingId);
    $('#btnEditorSave').textContent = opts.fromFile ? '存入本地' : '存本地';
    updateEditorStats();
    $('#editorMask').classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    if (!opts.focusOrig) {
      try { e.title.focus(); } catch (err) {}
    } else {
      try { e.orig.focus(); } catch (err) {}
    }
  }
  function closeEditor() {
    $('#editorMask').classList.add('hidden');
    if ($('#previewMask').classList.contains('hidden')) document.body.style.overflow = '';
    editingId = null;
    draftId = null;
  }
  function upsertPoem(p) {
    var idx = -1;
    for (var i = 0; i < poems.length; i++) if (poems[i].id === p.id) { idx = i; break; }
    if (idx >= 0) poems[idx] = p; else poems.unshift(p);
    persist();
  }
  function validateEditor(p) {
    if (!p.t) { toast('请填写标题', 'err'); return false; }
    if (!p.o.length) { toast('请填写原文', 'err'); return false; }
    return true;
  }
  function saveEditor(close) {
    var p = readEditorPoem();
    if (!validateEditor(p)) return null;
    upsertPoem(p);
    renderAll();
    if (close) closeEditor();
    return p;
  }

  /* ---------------- 预览 ---------------- */
  function openPreview() {
    var p = readEditorPoem();
    if (!validateEditor(p)) return;
    previewPoem = p;
    previewTab = 'orig';
    $('#previewMask').classList.remove('hidden');
    renderPreview();
  }
  function closePreview() {
    $('#previewMask').classList.add('hidden');
    if ($('#editorMask').classList.contains('hidden')) document.body.style.overflow = '';
  }
  function renderPreview() {
    var p = previewPoem;
    if (!p) return;
    var sents = splitSentences(p.o);
    var tabs = [['orig', '原文'], ['trans', '译文'], ['notes', '注释'], ['appr', '赏析'], ['sent', '句析']];
    var html = '<div class="pv-head">' +
      '<div class="pv-crumb">‹ 青衿诗卷 · 我的</div>' +
      '<div class="pv-title">' + esc(p.t) + '</div>' +
      '<div class="pv-meta">' + esc(p.a) + ' · ' + esc(p.dy) + ' · ' + esc(p.g) + ' · 自定义</div>' +
    '</div><div class="pv-tabs">';
    tabs.forEach(function (t) {
      html += '<button type="button" data-pvtab="' + t[0] + '" class="' + (previewTab === t[0] ? 'on' : '') + '">' + t[1] + '</button>';
    });
    html += '</div><div id="pvContent"></div>';
    $('#previewBody').innerHTML = html;
    var c = '';
    if (previewTab === 'orig') {
      p.o.forEach(function (line) { c += '<div class="pv-block"><div class="pv-quote">' + esc(line) + '</div></div>'; });
    } else if (previewTab === 'trans') {
      if (!p.r.length) c = '<div class="pv-empty">暂无译文</div>';
      else p.r.forEach(function (line) { c += '<div class="pv-block"><div class="pv-line">' + esc(line) + '</div></div>'; });
    } else if (previewTab === 'notes') {
      if (!p.n.length) c = '<div class="pv-empty">暂无注释</div>';
      else p.n.forEach(function (kv) {
        c += '<div class="pv-line"><b style="color:var(--gold)">' + esc(kv[0]) + '</b>　' + esc(kv[1]) + '</div>';
      });
      c = '<div class="pv-block">' + c + '</div>';
    } else if (previewTab === 'appr') {
      if (!p.s.length) c = '<div class="pv-empty">暂无赏析</div>';
      else p.s.forEach(function (kv) {
        c += '<div class="pv-block">' + (kv[0] ? '<div class="pv-sub">' + esc(kv[0]) + '</div>' : '') + '<div class="pv-line">' + esc(kv[1]) + '</div></div>';
      });
    } else {
      if (!sents.length) c = '<div class="pv-empty">暂无原文</div>';
      else {
        for (var i = 0; i < sents.length; i++) {
          var an = p.j[i] || '';
          c += '<div class="pv-block">' +
            '<div class="pv-sent">第 ' + (i + 1) + ' 句</div>' +
            '<div class="pv-quote">' + esc(sents[i]) + '</div>' +
            (an ? '<div class="pv-an"><b>析：</b>' + esc(an) + '</div>' : '<div class="pv-an" style="color:var(--dim)">暂无分析</div>') +
          '</div>';
        }
      }
    }
    $('#pvContent').innerHTML = c;
  }

  /* ---------------- 文件导入 / 导出 ---------------- */
  function pickFile() {
    if (hasBridge) {
      try { AB.pickFile(); } catch (e) { toast('无法打开文件选择器', 'err'); }
    } else {
      $('#webFileInput').click();
    }
  }
  function handleWebFile(file) {
    if (!file) return;
    if (file.size > 320 * 1024) { toast('文件超过 320KB，请精简后再导入', 'err'); return; }
    var reader = new FileReader();
    reader.onload = function () {
      var buf = reader.result;
      var text = '';
      try {
        text = new TextDecoder('utf-8').decode(buf);
        if (text.indexOf('\uFFFD') >= 0) {
          try { var alt = new TextDecoder('gb18030').decode(buf); if (alt.indexOf('\uFFFD') < 0) text = alt; } catch (e2) {}
        }
      } catch (e) {
        text = '';
      }
      window.__onFilePicked(file.name || 'poem.txt', text);
    };
    reader.onerror = function () { toast('读取文件失败', 'err'); };
    reader.readAsArrayBuffer(file);
  }
  function handlePickedFile(name, text) {
    var fname = String(name || '未命名文件');
    var res;
    try {
      res = parseFile(fname, text);
    } catch (e) {
      toast((e && e.message ? e.message : '文件解析失败'), 'err');
      return;
    }
    if (res.kind === 'json' && res.poems.length > 1) {
      var added = 0, updated = 0;
      res.poems.forEach(function (np) {
        var existed = false;
        for (var i = 0; i < poems.length; i++) if (poems[i].id === np.id) { existed = true; poems[i] = np; break; }
        if (!existed) { poems.unshift(np); added++; } else updated++;
      });
      persist(); renderAll();
      setTab('library');
      toast('已导入 ' + res.poems.length + ' 篇：新增 ' + added + ' 篇' + (updated ? '，更新 ' + updated + ' 篇' : ''));
      return;
    }
    var p = res.poems[0];
    if (res.kind === 'json') {
      // 单篇 JSON：若同 id 已存在则保持覆盖提示；打开编辑器让用户确认
      openEditor(p, { fromFile: true, focusOrig: false });
      toast('已解析《' + p.t + '》，核对后点「存本地」或「保存并发送到手表」');
    } else {
      openEditor(p, { fromFile: true, focusOrig: false });
      toast('已解析《' + p.t + '》，核对后点「存本地」或「保存并发送到手表」');
    }
  }
  window.__onFilePicked = function (name, text) { handlePickedFile(name, text); };
  window.__onFileCancel = function () {};
  window.__onFileError = function (msg) { toast(msg || '文件读取失败', 'err'); };
  window.__onFileSaved = function (ok) { toast(ok ? '文件已保存' : '保存失败或已取消', ok ? 'ok' : 'err'); };

  function exportAll() {
    if (!poems.length) { toast('本地还没有篇目可以导出', 'err'); return; }
    var out = {
      v: 1, app: 'qingjin', format: 'qingjin-poems', exportedAt: new Date().toISOString(),
      poems: poems.map(function (p) {
        return { id: p.id, t: p.t, a: p.a, dy: p.dy, g: p.g, o: p.o, r: p.r, n: p.n, s: p.s, j: p.j };
      })
    };
    var text = JSON.stringify(out, null, 2);
    var d = new Date();
    var fname = '青衿诗卷-自定义备份-' + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + '.qj';
    if (hasBridge) {
      try { AB.saveFile(fname, text); } catch (e) { toast('无法保存文件：' + (e && e.message ? e.message : e), 'err'); }
    } else {
      try {
        var blob = new Blob([text], { type: 'application/json;charset=utf-8' });
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = fname;
        document.body.appendChild(a); a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 800);
        toast('已导出备份文件', 'ok');
      } catch (e2) { toast('导出失败', 'err'); }
    }
  }

  /* ---------------- 示例内容 ---------------- */
  var SAMPLE_TEXT = [
    '标题：登鹳雀楼',
    '作者：王之涣',
    '朝代：唐代',
    '体裁：五言绝句',
    '原文：',
    '白日依山尽，黄河入海流。',
    '欲穷千里目，更上一层楼。',
    '译文：',
    '夕阳依傍着西山慢慢沉没，黄河朝着大海汹涌奔流。',
    '若想把千里的风光景物看够，那就要登上更高的一层城楼。',
    '注释：',
    '白日：太阳。',
    '依：依傍。',
    '穷：尽，使达到极点。',
    '赏析：',
    '主旨：诗人登上鹳雀楼极目远眺，以壮阔景象写出昂扬向上的进取精神。',
    '名句：“欲穷千里目，更上一层楼”由景入理，成为勉励人不断进取的千古名句。',
    '逐句：',
    '前两句写登楼所见：夕阳依山而尽，黄河奔流入海，一静一动，气象壮阔。',
    '后两句由景入理：想要看尽千里风光，就要再上一层楼，点明站得高才看得远的哲理。'
  ].join('\n');

  function samplePoem() {
    var p = parseTextPoem(SAMPLE_TEXT);
    p.id = normId('');
    return p;
  }
  function jsonSampleText() {
    var p = samplePoem();
    return JSON.stringify({ t: p.t, a: p.a, dy: p.dy, g: p.g, o: p.o, r: p.r, n: p.n, s: p.s, j: p.j }, null, 2);
  }
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast('已复制', 'ok'); }).catch(function () { fallbackCopy(text); });
    } else fallbackCopy(text);
  }
  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      var ok = document.execCommand('copy');
      ta.remove();
      toast(ok ? '已复制' : '复制失败，请长按选择文本', ok ? 'ok' : 'err');
    } catch (e) { toast('复制失败，请长按选择文本', 'err'); }
  }

  /* ---------------- 事件绑定 ---------------- */
  function arm(key) {
    if (armed[key]) { clearTimeout(armed[key]); delete armed[key]; return true; }
    armed[key] = setTimeout(function () { delete armed[key]; renderLibrary(); }, 2800);
    return false;
  }
  function bindEvents() {
    $('#btnConnect').addEventListener('click', connectWatch);
    $('#btnTopHelp').addEventListener('click', function () { setTab('help'); $('#tabs').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    $('#btnImport').addEventListener('click', function () { setTab('import'); $('#tabs').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    $('#btnNew').addEventListener('click', function () { openEditor(null); });
    $('#btnEmptyNew').addEventListener('click', function () { openEditor(null); });
    $('#btnSample').addEventListener('click', function () {
      openEditor(samplePoem(), { fromFile: true });
    });
    $$('.tab').forEach(function (b) {
      b.addEventListener('click', function () { setTab(b.getAttribute('data-tab')); });
    });

    // 篇目列表事件委托
    $('#libraryList').addEventListener('click', function (ev) {
      var t = ev.target.closest ? ev.target.closest('[data-act]') : ev.target;
      if (!t) return;
      var act = t.getAttribute('data-act'), id = t.getAttribute('data-id');
      if (!id) return;
      if (act === 'send') { sendPoemById(id); return; }
      if (act === 'edit') {
        var p = findPoem(id);
        if (p) openEditor(p);
        return;
      }
      if (act === 'del') {
        if (!arm('del:' + id)) { renderLibrary(); return; }
        var existed = findPoem(id), wasSynced = !!synced[id];
        poems = poems.filter(function (x) { return x.id !== id; });
        delete synced[id];
        persist(); renderAll();
        toast('已删除《' + (existed ? existed.t : '') + '》' + (wasSynced ? '；手表中的副本仍在，可先在手表端移除' : ''));
        return;
      }
      if (act === 'unsend') {
        if (!arm('un:' + id)) { renderLibrary(); return; }
        removeFromWatch(id);
      }
    });

    // 导入区
    $('#btnPickFile').addEventListener('click', pickFile);
    $('#webFileInput').addEventListener('change', function (ev) {
      var f = ev.target.files && ev.target.files[0];
      handleWebFile(f);
      ev.target.value = '';
    });
    $('#btnRefreshList').addEventListener('click', function () {
      if (!hasBridge) { toast('当前为网页预览', 'err'); return; }
      if (!watch.connected) { connectWatch(); return; }
      watch.listOk = false; renderStatus();
      fetchWatchList();
      try { AB.refreshWatch(); } catch (e) {}
    });
    $('#btnExportAll').addEventListener('click', exportAll);
    $('#btnShowTxtSample').addEventListener('click', function () { setTab('help'); $('#helpTxtSample').scrollIntoView({ behavior: 'smooth', block: 'center' }); });
    $('#btnShowJsonSample').addEventListener('click', function () { setTab('help'); $('#helpJsonSample').scrollIntoView({ behavior: 'smooth', block: 'center' }); });
    $$('.copy-btn').forEach(function (b) {
      b.addEventListener('click', function () { copyText($(b.getAttribute('data-copy')).textContent); });
    });

    // 编辑器
    var e = editorEls();
    Object.keys(e).forEach(function (k) {
      e[k].addEventListener('input', updateEditorStats);
    });
    $('#btnEditorClose').addEventListener('click', closeEditor);
    $('#btnEditorSave').addEventListener('click', function () {
      var p = saveEditor(true);
      if (p) toast('已存入本地诗卷', 'ok');
    });
    $('#btnEditorDelete').addEventListener('click', function () {
      if (!editingId) return;
      var id = editingId, existed = findPoem(id), wasSynced = !!synced[id];
      poems = poems.filter(function (x) { return x.id !== id; });
      delete synced[id];
      persist(); renderAll(); closeEditor();
      toast('已删除《' + (existed ? existed.t : '') + '》' + (wasSynced ? '；手表中的副本仍在' : ''));
    });
    $('#btnEditorPreview').addEventListener('click', openPreview);
    $('#btnEditorSend').addEventListener('click', function () {
      var p = saveEditor(true);
      if (!p) return;
      if (!hasBridge) { toast('已存入本地；请在手机 App 内发送到手表'); return; }
      sendPoemById(p.id);
    });

    // 预览
    $('#btnPreviewClose').addEventListener('click', closePreview);
    $('#previewMask').addEventListener('click', function (ev) { if (ev.target === $('#previewMask')) closePreview(); });
    $('#previewBody').addEventListener('click', function (ev) {
      var t = ev.target.closest ? ev.target.closest('[data-pvtab]') : null;
      if (!t) return;
      previewTab = t.getAttribute('data-pvtab');
      renderPreview();
    });

    // 点击遮罩空白处关闭编辑弹层（仅点最外层）
    $('#editorMask').addEventListener('click', function (ev) { if (ev.target === $('#editorMask')) closeEditor(); });

    // Android 返回键
    window.__handleBack = function () {
      if (!$('#previewMask').classList.contains('hidden')) { closePreview(); return true; }
      if (!$('#editorMask').classList.contains('hidden')) { closeEditor(); return true; }
      return false;
    };

    // 页面回到前台时刷新一次手表列表
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && hasBridge && watch.connected) fetchWatchList();
    });
  }

  function init() {
    loadLocal();
    bindEvents();
    $('#helpTxtSample').textContent = SAMPLE_TEXT;
    $('#helpJsonSample').textContent = jsonSampleText();
    renderAll();
    setTab('library');
    if (hasBridge) {
      try { AB.startWatch(); } catch (e) { watch.error = '启动手表服务失败'; renderStatus(); }
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  // 供调试/截图脚本使用（不影响正常功能）
  window.__qingjin = {
    getState: function () { return { poems: poems, synced: synced, watch: watch }; },
    sampleText: SAMPLE_TEXT,
    handlePickedFile: handlePickedFile,
    openEditor: openEditor,
    openPreview: openPreview
  };
})();