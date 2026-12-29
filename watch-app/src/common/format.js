// 文本按固定字数切行：宁可早一点换行，也不让 Vela 自动断行把标点甩到行首
const NO_HEAD = '，。！？；：、）》」』”’…—·,.!?;:)]}'

export function wrapText(str, max) {
  const out = []
  let s = String(str == null ? '' : str)
  if (!s) return out
  while (s.length > max) {
    let cut = max
    // 如果下一行会以标点开头，就从本行末尾退一字下来，避免标点孤零零落在行首
    let guard = 0
    while (cut > max - 4 && guard < 6 && NO_HEAD.indexOf(s.charAt(cut)) >= 0) {
      cut--
      guard++
    }
    out.push(s.slice(0, cut))
    s = s.slice(cut)
  }
  if (s.length) out.push(s)
  return out
}

export function wrapParagraphs(arr, max) {
  const out = []
  for (let i = 0; i < arr.length; i++) {
    const ls = wrapText(arr[i], max)
    for (let j = 0; j < ls.length; j++) out.push(ls[j])
  }
  return out
}