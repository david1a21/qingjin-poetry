/*
 * 青衿诗卷 · 手机互联（小米 Vela @system.interconnect）
 * 协议（JSON 字符串）：
 *   手机 -> 手表  { type:'qingjin/hello' | 'qingjin/ping' | 'qingjin/import' | 'qingjin/delete' | 'qingjin/list' }
 *   手表 -> 手机  { type:'qingjin/hello' | 'qingjin/ack', reqId, ok, action, error, ... }
 * 要求：手机 APK 包名 = com.zhu.qingjin，且与 RPK 使用同一张签名证书。
 */
import interconnect from '@system.interconnect'
import store from './store.js'
import meta from './meta.js'
import metaWen from './meta-wen.js'

const VERSION = '1.3.0'
const BASE_TOTAL = meta.length + metaWen.length
let conn = null
let opened = false
let hooks = {}
let lastErr = ''

function stateObj() {
  return {
    connected: opened,
    custom: store.custom.length,
    total: BASE_TOTAL + store.custom.length,
    learned: store.countLearned(),
    version: VERSION
  }
}

function notifyState() {
  const st = stateObj()
  if (typeof hooks.onState === 'function') {
    try { hooks.onState(st) } catch (e) {}
  }
  return st
}

function sendObj(obj) {
  if (!conn) return false
  try {
    conn.send({
      data: JSON.stringify(obj),
      success: () => {},
      fail: (d, code) => { console.log('[qj-sync] send fail', code, d && d.data ? d.data : '') }
    })
    return true
  } catch (e) {
    console.log('[qj-sync] send error', e)
    return false
  }
}

function reply(reqId, action, res, extra) {
  const st = stateObj()
  const o = {
    type: 'qingjin/ack', reqId: reqId || '', action: action,
    ok: !!(res && res.ok), error: (res && res.error) || '',
    id: res && res.id ? res.id : '', title: res && res.title ? res.title : '',
    count: st.custom, total: st.total, learned: st.learned, version: VERSION
  }
  if (extra) {
    const ks = Object.keys(extra)
    for (let i = 0; i < ks.length; i++) o[ks[i]] = extra[ks[i]]
  }
  sendObj(o)
}

function unwrap(msg) {
  let d = msg
  let guard = 0
  while (d && typeof d === 'object' && d.data !== undefined && d.data !== null && guard < 4) { d = d.data; guard++ }
  if (typeof d === 'string') {
    try { d = JSON.parse(d) } catch (e) { return null }
  }
  if (!d || typeof d !== 'object' || !d.type) return null
  return d
}

function handle(d) {
  const reqId = d.reqId || d.req || ''
  if (d.type === 'qingjin/ack') return
  if (d.type === 'qingjin/hello' || d.type === 'qingjin/ping') {
    reply(reqId, 'pong', { ok: true, title: '' })
    return
  }
  if (d.type === 'qingjin/state' || d.type === 'qingjin/list') {
    const custom = []
    for (let i = 0; i < store.custom.length; i++) {
      const p = store.custom[i]
      custom.push({ id: p.id, t: p.t, a: p.a })
    }
    reply(reqId, 'list', { ok: true, title: '' }, { custom: custom })
    return
  }
  if (d.type === 'qingjin/import') {
    const res = store.importPoem(d.poem || d.poemData || d.data)
    if (res.ok && typeof hooks.onCustom === 'function') {
      try { hooks.onCustom({ action: 'import', id: res.id, title: res.title, count: res.count, replaced: res.replaced }) } catch (e) {}
    }
    reply(reqId, 'import', res, { replaced: !!(res && res.replaced) })
    return
  }
  if (d.type === 'qingjin/delete') {
    const res = store.deletePoem(String(d.id || ''))
    if (res.ok && typeof hooks.onCustom === 'function') {
      try { hooks.onCustom({ action: 'delete', id: res.id, title: res.title, count: res.count }) } catch (e) {}
    }
    reply(reqId, 'delete', res)
    return
  }
}

export function initSync(h) {
  hooks = h || {}
  if (conn) return conn
  try {
    const c = interconnect.instance()
    conn = c
    c.onopen = () => {
      opened = true
      lastErr = ''
      sendObj({ type: 'qingjin/hello', v: 1, device: 'watch', custom: store.custom.length, total: BASE_TOTAL + store.custom.length, learned: store.countLearned(), version: VERSION })
      notifyState()
    }
    c.onclose = () => {
      opened = false
      notifyState()
    }
    c.onerror = () => {
      opened = false
      lastErr = 'interconnect error'
      notifyState()
    }
    c.onmessage = (msg) => {
      const d = unwrap(msg)
      if (!d) return
      if (!opened) opened = true
      if (d.type === 'qingjin/import' || d.type === 'qingjin/delete') {
        store.init(() => { handle(d) })
      } else {
        handle(d)
      }
    }
  } catch (e) {
    console.log('[qj-sync] interconnect unavailable', e)
    lastErr = String(e && e.message ? e.message : e)
    opened = false
  }
  return conn
}

export function syncState() {
  return stateObj()
}

export default { initSync, syncState }
