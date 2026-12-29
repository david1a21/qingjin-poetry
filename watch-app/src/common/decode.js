// 把紧凑元组解码为统一诗篇结构
export function decode(tuples) {
  const out = []
  for (let i = 0; i < tuples.length; i++) {
    const a = tuples[i]
    const p = {
      id: a[0], t: a[1], a: a[2], dy: a[3], g: a[4], bk: a[5], kb: !!a[6],
      o: a[7], r: a[8], n: a[9], s: a[10], j: a[11] || []
    }
    if (!p.st) {
      if (p.t.indexOf('江城子') === 0) p.st = '江城子·记梦'
      else if (p.t.indexOf('长亭送别') === 0) p.st = '长亭送别'
      else p.st = p.t
    }
    if (!p.seal) p.seal = p.t.charAt(0)
    out.push(p)
  }
  return out
}
export default decode
