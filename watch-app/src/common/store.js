/*
 * 青衿诗卷 · 本地数据
 * - qingjin_watch_v1  ：已背记录
 * - qingjin_custom_v1 ：手机端同步来的自定义篇目
 * 均使用 @system.storage 持久化，重启后保留。
 */
import storage from '@system.storage'
import { normalizePoem, metaOf } from './poem.js'

const KEY = 'qingjin_watch_v1'
const CKEY = 'qingjin_custom_v1'
const MAX_CUSTOM = 60

const store = {
  ready: false,
  loading: false,
  learned: {},
  custom: [],
  cbs: [],
  onCustom: null,

  init(cb) {
    if (this.ready) {
      if (cb) cb()
      return
    }
    if (cb) this.cbs.push(cb)
    if (this.loading) return
    this.loading = true

    let left = 2
    let learnedOk = false
    const finish = () => {
      if (--left > 0) return
      this.ready = true
      this.loading = false
      const list = this.cbs.slice()
      this.cbs = []
      for (let i = 0; i < list.length; i++) {
        try { list[i]() } catch (e) {}
      }
      if (learnedOk) this.emitCustom()
    }

    const getOne = (key, apply) => {
      let guard = setTimeout(() => { guard = null; apply('') }, 600)
      const run = (raw) => {
        if (guard === null) return
        clearTimeout(guard)
        guard = null
        apply(raw)
      }
      try {
        storage.get({ key: key, default: '', success: (raw) => run(raw), fail: () => run('') })
      } catch (e) {
        run('')
      }
    }

    getOne(KEY, (raw) => {
      let db = null
      try { db = raw ? JSON.parse(raw) : null } catch (e) { db = null }
      if (db && db.learned && typeof db.learned === 'object') {
        this.learned = db.learned
        learnedOk = true
      } else {
        this.learned = {}
      }
      finish()
    })

    getOne(CKEY, (raw) => {
      let db = null
      try { db = raw ? JSON.parse(raw) : null } catch (e) { db = null }
      const list = []
      const arr = db && Array.isArray(db.custom) ? db.custom : []
      for (let i = 0; i < arr.length && list.length < MAX_CUSTOM; i++) {
        const res = normalizePoem(arr[i])
        if (res.poem) {
          // 保持原 id，避免已背记录失联
          if (arr[i] && arr[i].id && String(arr[i].id).indexOf('u_') === 0) res.poem.id = String(arr[i].id)
          list.push(res.poem)
        }
      }
      this.custom = list
      finish()
    })
  },

  emitCustom() {
    if (typeof this.onCustom === 'function') {
      try { this.onCustom() } catch (e) {}
    }
  },

  saveLearned() {
    try {
      storage.set({ key: KEY, value: JSON.stringify({ learned: this.learned, updated: Date.now() }) })
    } catch (e) {}
  },

  saveCustom() {
    try {
      storage.set({ key: CKEY, value: JSON.stringify({ v: 1, custom: this.custom, updated: Date.now() }) })
    } catch (e) {}
  },

  isLearned(id) { return !!this.learned[id] },

  toggleLearned(id) {
    if (this.learned[id]) delete this.learned[id]
    else this.learned[id] = 1
    this.saveLearned()
    return !!this.learned[id]
  },

  countLearned() {
    let n = 0
    const keys = Object.keys(this.learned)
    for (let i = 0; i < keys.length; i++) {
      if (this.learned[keys[i]]) n++
    }
    return n
  },

  /* ---------- 自定义篇目 ---------- */

  customMeta() {
    const out = []
    for (let i = 0; i < this.custom.length; i++) out.push(metaOf(this.custom[i]))
    return out
  },

  // 导入/覆盖一篇自定义诗文；返回 { ok, action, id, title, count, replaced, error }
  importPoem(raw) {
    const res = normalizePoem(raw)
    if (res.error || !res.poem) return { ok: false, error: res.error || '内容格式不正确' }
    let p = res.poem
    let at = -1
    for (let i = 0; i < this.custom.length; i++) {
      if (this.custom[i].id === p.id) { at = i; break }
    }
    let replaced = false
    if (at >= 0) {
      this.custom[at] = p
      replaced = true
    } else {
      if (this.custom.length >= MAX_CUSTOM) {
        return { ok: false, error: '手表自定义篇目已满（最多 ' + MAX_CUSTOM + ' 篇）' }
      }
      this.custom.push(p)
    }
    this.saveCustom()
    this.emitCustom()
    return { ok: true, action: 'import', id: p.id, title: p.t, count: this.custom.length, replaced: replaced }
  },

  deletePoem(id) {
    let at = -1
    for (let i = 0; i < this.custom.length; i++) {
      if (this.custom[i].id === id) { at = i; break }
    }
    if (at < 0) return { ok: false, error: '未找到这篇自定义篇目' }
    const title = this.custom[at].t
    this.custom.splice(at, 1)
    if (this.learned[id]) {
      delete this.learned[id]
      this.saveLearned()
    }
    this.saveCustom()
    this.emitCustom()
    return { ok: true, action: 'delete', id: id, title: title, count: this.custom.length }
  }
}

export default store