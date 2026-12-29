// 由 detail/detail.ux 模板生成 4 个分卷详情页 detail1..detail4（各自只打包一卷数据）
import fs from 'fs'
const tpl = fs.readFileSync(new URL('../src/detail/detail.ux', import.meta.url), 'utf8')
for (let k = 0; k < 4; k++) {
  const dir = new URL(`../src/detail${k + 1}/`, import.meta.url)
  fs.mkdirSync(dir, { recursive: true })
  const code = tpl.replace(/__PAGENO__/g, String(k + 1)).replace(/__IDX__/g, String(k))
  fs.writeFileSync(new URL(`detail${k + 1}.ux`, dir), code)
}
console.log('generated detail1..detail4')
