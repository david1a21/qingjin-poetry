import fs from 'fs'
import g1 from '../src/common/data-g1.js';import g2 from '../src/common/data-g2.js';import x1 from '../src/common/data-x1.js';import x2 from '../src/common/data-x2.js';import x3a from '../src/common/data-x3a.js';import x3b from '../src/common/data-x3b.js';import kb from '../src/common/data-kb.js';import w1 from '../src/common/data-wen1.js';import w2 from '../src/common/data-wen2.js'
const all=[].concat(g1,g2,x1,x2,x3a,x3b,kb,w1,w2)
const jdb=JSON.parse(fs.readFileSync(new URL('../tools/j-src.json',import.meta.url),'utf8'))
const wenPath=new URL('../tools/wen-j.json',import.meta.url)
const wj=fs.existsSync(wenPath)?JSON.parse(fs.readFileSync(wenPath,'utf8')):{}
// 紧凑元组：[id,t,a,dy,g,bk,kb,o,r,n,s,j]，去掉重复的字段名，由 RPK 的 zip 层继续压缩
const tuples=all.map(p=>[p.id,p.t,p.a,p.dy,p.g,p.bk,p.kb?1:0,p.o,p.r,p.n,p.s,(jdb[p.id]||wj[p.id]||[])])
// 详情页按 3 个分卷拆包，避免单页 JS 过大（342KB）在手表真机上加载失败/卡死
// 分卷保持原顺序：古诗词 + 文言文依次排列，按 JSON 字节数尽量均分
const NCHUNK = 4
const sizes = tuples.map(t => Buffer.byteLength(JSON.stringify(t)))
const totalBytes = sizes.reduce((a, b) => a + b, 0)
const chunks = Array.from({ length: NCHUNK }, () => [])
let cum = 0, ci = 0
for (let i = 0; i < tuples.length; i++) {
  const remainItems = tuples.length - i
  const remainChunks = NCHUNK - ci
  if (ci < NCHUNK - 1 && remainItems > remainChunks && cum >= totalBytes * (ci + 1) / NCHUNK) {
    ci++
  }
  chunks[ci].push(tuples[i])
  cum += sizes[i]
}
// 如果最后分卷为空，回退合并
for (let k = 0; k < NCHUNK; k++) {
  if (!chunks[k].length) throw new Error('empty chunk ' + k)
}
const header = '// 自动生成：分卷全文（紧凑元组 [id,t,a,dy,g,bk,kb,o,r,n,s,j]），改源数据后运行 node tools/build-data.mjs\n'
for (let k = 0; k < NCHUNK; k++) {
  const json = JSON.stringify(chunks[k])
  fs.writeFileSync(new URL(`../src/common/packed${k + 1}.js`, import.meta.url), header + 'export default ' + json + '\n')
  console.log(`packed${k + 1}: poems ${chunks[k].length} json bytes ${Buffer.byteLength(json)} first=${chunks[k][0][0]} last=${chunks[k][chunks[k].length - 1][0]}`)
}
// 路由所需的轻量索引：id -> 分卷号，以及每卷首尾 id（跨卷上一篇/下一篇）
const byId = {}
for (let k = 0; k < NCHUNK; k++) for (const t of chunks[k]) byId[t[0]] = k
const route = `// 自动生成：详情页分卷路由（改数据后重新运行 node tools/build-data.mjs）\n` +
  `export const CHUNK_PAGES = ${JSON.stringify(chunks.map((_, k) => 'detail' + (k + 1)))}\n` +
  `export const CHUNK_BOUNDS = ${JSON.stringify(chunks.map(c => ({ first: c[0][0], last: c[c.length - 1][0] })))}\n` +
  `export const CHUNK_BY_ID = ${JSON.stringify(byId)}\n`
fs.writeFileSync(new URL('../src/common/route.js', import.meta.url), route)
console.log('poems', tuples.length, 'j items', tuples.reduce((a, p) => a + p[11].length, 0), 'json bytes', totalBytes, 'chunks', chunks.map(c => c.length).join('/'))
