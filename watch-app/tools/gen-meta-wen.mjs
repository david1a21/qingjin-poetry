import fs from 'fs'
import w1 from '../src/common/data-wen1.js'
import w2 from '../src/common/data-wen2.js'
import { splitSentences } from '../src/common/poem.js'
const all = [...w1, ...w2]
const meta = all.map(p => {
  const ex = splitSentences(p.o).slice(0, 2).map(s => {
    s = String(s).replace(/^[”’」』]+/, '')
    return s.length > 20 ? s.slice(0, 19) + '…' : s
  })
  return { id: p.id, t: p.t, a: p.a, dy: p.dy, g: p.g, bk: p.bk, seal: p.seal || p.t.slice(0, 1), ex, wen: true }
})
fs.writeFileSync(new URL('../src/common/meta-wen.js', import.meta.url), '// 自动生成：17 篇文言文首页元数据（改源数据后运行 node tools/gen-meta-wen.mjs）\nexport default ' + JSON.stringify(meta) + '\n')
console.log('meta-wen', meta.length)
