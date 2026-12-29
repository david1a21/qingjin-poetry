// 诗篇结构工具：分句（与逐句分析数据对齐）与自定义篇目校验
export function splitSentences(paras) {
  const src = (paras || []).join('').replace(/\|/g, '')
  const out = []
  let cur = ''
  for (let i = 0; i < src.length; i++) {
    const ch = src.charAt(i)
    if (ch === '\n' || ch === '\r' || ch === ' ' || ch === '\t') continue
    cur += ch
    if ('。！？；'.indexOf(ch) >= 0) {
      out.push(cur)
      cur = ''
    }
  }
  if (cur.length) out.push(cur)
  return out
}

function clip(s, n) {
  s = String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim()
  return s.length > n ? s.slice(0, n) : s
}

function toArr(v) {
  if (v == null) return []
  if (Array.isArray(v)) return v
  return [v]
}

function toParas(v) {
  if (Array.isArray(v)) return v
  if (typeof v === 'string') return v.split(/\n+/)
  return []
}

function normNotes(v) {
  const out = []
  const arr = toArr(v)
  for (let i = 0; i < arr.length; i++) {
    const it = arr[i]
    let k = '', val = ''
    if (Array.isArray(it)) { k = it[0]; val = it[1] }
    else if (it && typeof it === 'object') { k = it.k || it[0] || it.t || ''; val = it.v || it[1] || it.d || '' }
    else if (typeof it === 'string') {
      const p = it.indexOf('：') >= 0 ? it.indexOf('：') : it.indexOf(':')
      if (p > 0) { k = it.slice(0, p); val = it.slice(p + 1) }
      else { k = it; val = '' }
    }
    k = clip(k, 20); val = clip(val, 180)
    if (k || val) out.push([k, val])
    if (out.length >= 60) break
  }
  return out
}

function normPairs(v, maxItems, maxK, maxV) {
  const out = []
  const arr = toArr(v)
  for (let i = 0; i < arr.length; i++) {
    const it = arr[i]
    let k = '', val = ''
    if (Array.isArray(it)) { k = it[0]; val = it[1] }
    else if (it && typeof it === 'object') { k = it.k || it.h || it.t || ''; val = it.v || it.d || it.text || '' }
    else if (typeof it === 'string') {
      const p = it.indexOf('：') >= 0 ? it.indexOf('：') : it.indexOf(':')
      if (p > 0 && p <= maxK) { k = it.slice(0, p); val = it.slice(p + 1) }
      else { val = it }
    }
    k = clip(k, maxK); val = clip(val, maxV)
    if (val) out.push([k || ('要点 ' + (out.length + 1)), val])
    if (out.length >= maxItems) break
  }
  return out
}

// 校验并规整从手机导入的一篇诗文；失败返回 { error }
export function normalizePoem(raw) {
  if (!raw || typeof raw !== 'object') return { error: '数据格式不正确' }
  // 兼容 { type:'qingjin/import', poem:{...} } 或直接传篇目对象
  if (raw.poem && typeof raw.poem === 'object' && !raw.o && !raw.oText) raw = raw.poem
  const t = clip(raw.t || raw.title, 30)
  if (!t) return { error: '缺少标题' }
  let o = toParas(raw.o != null ? raw.o : (raw.orig != null ? raw.orig : raw.original))
  const paras = []
  let total = 0
  for (let i = 0; i < o.length && paras.length < 80; i++) {
    const seg = clip(o[i], 220).replace(/^\s+|\s+$/g, '')
    if (!seg) continue
    total += seg.length
    if (total > 4200) break
    paras.push(seg)
  }
  if (!paras.length) return { error: '缺少原文' }

  let id = String(raw.id || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 28)
  if (!id) id = 'u_' + Date.now().toString(36) + Math.floor(Math.random() * 46656).toString(36)
  if (id.indexOf('u_') !== 0) id = 'u_' + id

  const a = clip(raw.a || raw.author, 20) || '佚名'
  const dy = clip(raw.dy || raw.dynasty || raw.era, 10) || '自定义'
  const g = clip(raw.g || raw.genre, 14) || '自定义篇目'
  const r = []
  const rArr = toArr(raw.r != null ? raw.r : raw.trans)
  for (let i = 0; i < rArr.length && r.length < 80; i++) {
    const s = clip(rArr[i], 260)
    if (s) r.push(s)
  }
  const n = normNotes(raw.n != null ? raw.n : raw.notes)
  const s = normPairs(raw.s != null ? raw.s : raw.appr, 12, 16, 260)
  const j = []
  const jArr = toArr(raw.j != null ? raw.j : raw.sent)
  for (let i = 0; i < jArr.length && j.length < 240; i++) {
    if (typeof jArr[i] === 'string') {
      const s0 = clip(jArr[i], 160)
      if (s0) j.push(s0)
    } else if (jArr[i] && typeof jArr[i] === 'object') {
      const s0 = clip(jArr[i].a || jArr[i].d || jArr[i].x || jArr[i].j || '', 160)
      if (s0) j.push(s0)
    }
  }
  const ex = []
  const sents = splitSentences(paras)
  for (let i = 0; i < sents.length && ex.length < 2; i++) {
    if (sents[i].length <= 24) ex.push(sents[i])
  }
  if (!ex.length) ex.push(clip(sents[0] || t, 22))
  const p = {
    id: id, t: t, a: a, dy: dy, g: g, bk: '自定义', kb: false,
    o: paras, r: r, n: n, s: s, j: j,
    st: t.length > 9 ? t.slice(0, 9) : t, seal: t.charAt(0),
    ex: ex, custom: true
  }
  return { poem: p }
}

export function metaOf(p) {
  return {
    id: p.id, t: p.t, a: p.a, dy: p.dy, g: p.g, seal: p.seal || p.t.charAt(0),
    st: p.st || p.t, ex: p.ex || splitSentences(p.o).slice(0, 2), custom: true
  }
}
