// 多设备自适应布局：按实际屏幕宽高与 DPR 计算三档布局（宽屏 / 中屏手环 / 胶囊手环），
// 通过内联样式下发尺寸，不依赖设备可能不支持的 CSS media query。
import device from '@system.device'

const DESIGN_W = 432
const F = { wide: 1, medium: 1.28, narrow: 2.25 }

function r(v) { return Math.round(v) }

function css(o) {
  let s = ''
  for (const k in o) {
    if (o[k] === undefined || o[k] === null || o[k] === '') continue
    s += k + ':' + (o[k] === 'auto' ? 'auto' : (o[k] + 'px')) + ';'
  }
  return s
}

function makeLayout(W, H, density, shape) {
  const w = W || 432
  const h = H || 514
  const dpr = density || 2
  const dp = w / dpr
  let mode = 'wide'
  if (dp <= 130) mode = 'narrow'
  else if (dp <= 200) mode = 'medium'
  // 无 screenDensity 的旧接口兜底：192/212 胶囊手环，336/390 矩形手环
  if (!density) {
    if (w <= 230) mode = 'narrow'
    else if (w <= 390) mode = 'medium'
    else mode = 'wide'
  }
  const f = F[mode]
  const narrow = mode === 'narrow'
  const pageH = Math.max(220, r(h * DESIGN_W / w))
  const scale = w / DESIGN_W

  // ---------- 首页 ----------
  const hdrH = narrow ? 126 : (mode === 'medium' ? 82 : 64)
  const hdrTop = narrow ? 9 : (mode === 'medium' ? 5 : 4)
  const progH = narrow ? 16 : (mode === 'medium' ? 10 : 8)
  const progTop = narrow ? 4 : (mode === 'medium' ? 3 : 2)
  const progBottom = narrow ? 16 : (mode === 'medium' ? 10 : 8)
  const homeChrome = hdrTop + hdrH + progTop + progH + progBottom
  const homeScrollH = pageH - homeChrome

  const heroBaseH = r(184 * f)
  const heroTitleLineH = r(38 * f)
  const heroExLineH = r(22 * f)

  // ---------- 详情页 ----------
  const dHdrTop = narrow ? 18 : (mode === 'medium' ? 23 : 18)
  const dHdrH = narrow ? 108 : (mode === 'medium' ? 82 : 64)
  const dTabsTop = narrow ? 9 : (mode === 'medium' ? 5 : 4)
  const dTabsH = narrow ? 230 : (mode === 'medium' ? 74 : 58)
  const dTabsBottom = narrow ? 14 : (mode === 'medium' ? 8 : 6)
  const dChromeTop = dHdrTop + dHdrH + dTabsTop + dTabsH + dTabsBottom
  const dBottomPad = narrow ? 22 : (mode === 'medium' ? 13 : 10)
  const budgetGap = narrow ? 54 : (mode === 'medium' ? 31 : 24)
  const dScrollH = pageH - dChromeTop - dBottomPad
  const budget = dScrollH - budgetGap

  return {
    mode: mode,
    narrow: narrow,
    f: f,
    W: w,
    H: h,
    dp: dp,
    scale: scale,
    pageH: pageH,
    homeScrollH: homeScrollH,
    dScrollH: dScrollH,
    budget: budget,

    // 首页 JS 分页/换行参数
    homePS: narrow ? 8 : (mode === 'medium' ? 10 : 12),
    dispChars: narrow ? 5 : (mode === 'medium' ? 7 : 10),
    metaChars: narrow ? 6 : (mode === 'medium' ? 11 : 15),
    heroChars: narrow ? 5 : (mode === 'medium' ? 9 : 12),
    exChars: narrow ? 10 : (mode === 'medium' ? 17 : 20),
    heroMetaChars: narrow ? 10 : (mode === 'medium' ? 17 : 40),
    subShort: narrow,
    dateShort: narrow,
    progMax: 380,
    heroBaseH: heroBaseH,
    heroTitleLineH: heroTitleLineH,
    heroExLineH: heroExLineH,
    homeBase: r(146 * f),
    poemH: r(104 * f),
    poemGap: r(10 * f),
    pagerH: r(56 * f),
    pagerGap: r(20 * f),
    emptyH: r(100 * f),
    noticeH: r(48 * f),

    // 详情页 JS 分页/换行参数
    titleChars: narrow ? 5 : (mode === 'medium' ? 9 : 10),
    hdrTitleChars: narrow ? 4 : (mode === 'medium' ? 5 : 7),
    pmetaChars: narrow ? 9 : (mode === 'medium' ? 17 : 30),
    crumbChars: narrow ? 9 : (mode === 'medium' ? 14 : 20),
    origMax: narrow ? 5 : (mode === 'medium' ? 10 : 13),
    txtMax: narrow ? 6 : (mode === 'medium' ? 11 : 15),
    origLineH: r(44 * f),
    bodyLineH: r(36 * f),
    shH: r(40 * f),
    jqGap: r(12 * f),
    blockPadV: narrow ? 72 : (mode === 'medium' ? 42 : 32),
    blockGap: r(10 * f),
    headTitleH: r(46 * f),
    headMetaH: r(30 * f),
    headTagH: r(38 * f),
    headTagTop: r(8 * f),
    headGap: r(8 * f),
    crumbBlockH: r(50 * f),
    pagerBlockH: r(64 * f),
    tailH: r(170 * f),
    tailGap: r(24 * f),
    topPad: r(8 * f),

    // 供样式生成使用
    _geom: {
      hdrH: hdrH, hdrTop: hdrTop, progH: progH, progTop: progTop, progBottom: progBottom,
      dHdrTop: dHdrTop, dHdrH: dHdrH, dTabsTop: dTabsTop, dTabsH: dTabsH, dTabsBottom: dTabsBottom
    }
  }
}

// ============ 首页动态样式 ============
export function homeStyles(L) {
  const m = L.mode
  const narrow = m === 'narrow'
  const med = m === 'medium'
  const f = F[m]
  const g = L._geom
  const st = {}
  const brandW = narrow ? 220 : 230
  const brandH = narrow ? 60 : (med ? 46 : 36)
  const brandSubH = narrow ? 36 : (med ? 26 : 20)
  const brandWrapH = r(60 * f)
  const pillW = narrow ? 168 : 142
  const pillH = r(48 * f)
  const pillFs = narrow ? 32 : r(18 * f)

  st.page = css({ width: 432, height: L.pageH })
  st.hdr = css({ width: 400, height: g.hdrH, 'margin-top': g.hdrTop })
  st.brandwrap = css({ width: brandW, height: brandWrapH, 'margin-right': narrow ? 12 : 0 })
  st.brand = css({ width: brandW, height: brandH, 'line-height': brandH, 'font-size': narrow ? 48 : r(30 * f) })
  st.brandsub = css({ width: brandW, height: brandSubH, 'line-height': brandSubH, 'font-size': narrow ? 28 : r(15 * f) })
  st.pill = css({ width: pillW, height: pillH, 'line-height': pillH, 'font-size': pillFs, 'border-radius': r(pillH / 2) })
  st.prog = css({ width: 396, height: g.progH, 'margin-top': g.progTop, 'margin-bottom': g.progBottom, 'border-radius': r(g.progH / 2) })
  st.progfill = css({ height: g.progH, 'border-radius': r(g.progH / 2) })
  st.hero = css({
    width: 400, 'margin-top': r(4 * f), padding: (narrow ? 22 : r(10 * f)) + 'px 18px',
    'border-radius': r(28 * f)
  })
  const hrowH = r(24 * f)
  st.hrow = css({ width: 364, height: hrowH })
  st.hlab = css({ height: hrowH, 'line-height': hrowH, 'font-size': narrow ? 36 : r(16 * f), 'letter-spacing': narrow ? 0 : 2 })
  st.hdate = css({ height: hrowH, 'line-height': hrowH, 'font-size': narrow ? 34 : r(15 * f) })
  st.htitle = css({ width: 364, height: L.heroTitleLineH, 'line-height': L.heroTitleLineH, 'font-size': narrow ? 65 : r(29 * f), 'margin-top': narrow ? 0 : r(2 * f) })
  st.hmeta = css({ width: 364, height: hrowH, 'line-height': hrowH, 'font-size': narrow ? 34 : r(15 * f) })
  st.hex = css({ width: 364, height: L.heroExLineH, 'line-height': L.heroExLineH, 'font-size': narrow ? 36 : r(16 * f) })
  const hrow2H = r(28 * f)
  st.hrow2 = css({ width: 364, height: hrow2H })
  st.hmore = css({ height: hrow2H, 'line-height': hrow2H, 'font-size': narrow ? 38 : r(17 * f) })
  st.harrow = css({ height: hrow2H, 'line-height': hrow2H, 'font-size': narrow ? 50 : r(22 * f), 'margin-left': r(4 * f) })
  const filterH = r(60 * f)
  st.filterbtn = css({ width: 400, height: filterH, 'margin-top': r(10 * f), padding: '0px ' + (narrow ? 24 : 22) + 'px', 'border-radius': r(filterH / 2) })
  st.ftxt = css({ height: filterH, 'line-height': filterH, 'font-size': narrow ? 45 : r(20 * f) })
  st.farrow = css({ height: filterH, 'line-height': filterH, 'font-size': narrow ? 41 : r(18 * f) })
  const noticeH = r(40 * f)
  st.notice = css({ width: 400, height: noticeH, 'line-height': noticeH, 'margin-top': r(8 * f), 'font-size': narrow ? 38 : r(17 * f), 'border-radius': r(noticeH / 2) })
  const secHeadH = r(40 * f)
  st.sechead = css({ width: 400, height: secHeadH, 'margin-top': r(8 * f) })
  st.secname = css({ height: secHeadH, 'line-height': secHeadH, 'font-size': narrow ? 50 : r(22 * f) })
  st.seccount = css({ height: secHeadH, 'line-height': secHeadH, 'font-size': narrow ? 36 : r(16 * f) })
  const poemH = r(104 * f)
  st.poem = css({ width: 400, height: poemH, 'margin-top': r(10 * f), padding: r(12 * f) + 'px 16px', 'border-radius': r(24 * f) })
  st.sealtx = css({ width: 52, height: 52, 'line-height': 52, 'font-size': narrow ? 40 : r(25 * f) })
  st.pinfo = css({ width: 238, height: r(68 * f) })
  st.pt = css({ width: 238, height: r(40 * f), 'line-height': r(40 * f), 'font-size': narrow ? 45 : r(23 * f) })
  st.pm = css({ width: 238, height: r(26 * f), 'line-height': r(26 * f), 'font-size': narrow ? 29 : r(15 * f) })
  const pmarkH = r(36 * f)
  st.pmark = css({ width: 60, height: pmarkH, 'line-height': pmarkH, 'font-size': narrow ? 27 : r(16 * f), 'border-radius': r(pmarkH / 2) })
  st.parrow = css({ width: 26, height: pmarkH, 'line-height': pmarkH, 'font-size': narrow ? 50 : r(28 * f) })
  const emptyH = r(100 * f)
  st.empty = css({ width: 400, height: emptyH, 'line-height': emptyH, 'font-size': narrow ? 43 : r(19 * f) })
  st.mask = css({ width: 432, height: L.pageH })
  st.sheet = css({ width: 432, height: L.pageH, 'padding-top': r(24 * f) })
  const sheetHeadH = r(54 * f)
  st.sheethead = css({ width: 400, height: sheetHeadH })
  st.sheettitle = css({ height: sheetHeadH, 'line-height': sheetHeadH, 'font-size': narrow ? 63 : r(28 * f) })
  const closeH = r(48 * f)
  st.sheetclose = css({ width: narrow ? 124 : r(104 * f), height: closeH, 'line-height': closeH, 'font-size': narrow ? 45 : r(20 * f), 'border-radius': r(closeH / 2) })
  st.srow = css({ width: 400, height: r(56 * f), 'margin-top': r(4 * f), 'justify-content': 'space-between' })
  const sbtnH = r(54 * f)
  st.sbtn = css({ width: 194, height: sbtnH, 'line-height': sbtnH, 'font-size': narrow ? 45 : r(20 * f), 'border-radius': r(sbtnH / 2), 'margin-right': 0 })
  st.pager = css({ width: 400, height: r(56 * f), 'margin-top': r(12 * f) })
  const pgBtnH = r(52 * f)
  st.pgbtn = css({ width: narrow ? 150 : 150, height: pgBtnH, 'line-height': pgBtnH, 'font-size': narrow ? 36 : r(20 * f), 'border-radius': r(pgBtnH / 2) })
  st.pgind = css({ width: narrow ? 96 : 80, height: pgBtnH, 'line-height': pgBtnH, 'font-size': narrow ? 24 : r(19 * f) })
  return st
}

// ============ 详情页动态样式 ============
export function detailStyles(L) {
  const m = L.mode
  const narrow = m === 'narrow'
  const med = m === 'medium'
  const f = F[m]
  const g = L._geom
  const st = {}

  st.page = css({ width: 432, height: L.pageH })
  st.hdr = css({ width: 400, height: g.dHdrH, 'margin-top': g.dHdrTop })
  const backH = narrow ? 95 : (med ? 72 : 56)
  st.hback = css({
    width: backH, height: backH, 'line-height': backH - 2,
    'margin-left': narrow ? 0 : (med ? 24 : 40),
    'font-size': narrow ? 86 : (med ? 49 : 38),
    'border-radius': r(backH / 2)
  })
  st.htitle = css({ width: narrow ? 176 : 180, height: narrow ? 108 : (med ? 72 : 56), 'line-height': narrow ? 108 : (med ? 72 : 56), 'font-size': narrow ? 40 : (med ? 31 : 24) })
  const markH = narrow ? 90 : (med ? 67 : 52)
  st.hmark = css({ width: narrow ? 117 : 96, height: markH, 'line-height': markH, 'font-size': narrow ? 34 : (med ? 24 : 19), 'border-radius': r(markH / 2) })

  st.tabs = css({ width: 400, height: g.dTabsH, 'margin-top': g.dTabsTop, 'margin-bottom': g.dTabsBottom })
  st.tabrow = css({ width: 400, height: narrow ? 108 : (med ? 72 : 58) })
  st.tabrow2 = css({ width: 400, height: narrow ? 108 : (med ? 72 : 58), 'margin-top': narrow ? 13 : 0 })
  const tabH = narrow ? 108 : (med ? 72 : 56)
  const tabFs = narrow ? 40 : (med ? 26 : 20)
  const tabR = r(tabH / 2)
  st.tab = css({ width: 76, height: tabH, 'line-height': tabH, 'font-size': tabFs, 'border-radius': tabR })
  st.tab3 = css({ width: 126, height: tabH, 'line-height': tabH, 'font-size': tabFs, 'border-radius': tabR })
  st.tab2 = css({ width: 194, height: tabH, 'line-height': tabH, 'font-size': tabFs, 'border-radius': tabR })

  st.ptitle = css({ width: 400, height: L.headTitleH, 'line-height': L.headTitleH, 'font-size': narrow ? 68 : r(30 * f) })
  st.pmeta = css({ width: 400, height: L.headMetaH, 'line-height': L.headMetaH, 'font-size': narrow ? 38 : r(17 * f) })
  st.tagrow = css({ width: 400, height: L.headTagH, 'margin-top': L.headTagTop })
  const tagH = r(34 * f)
  st.tag = css({ height: tagH, 'line-height': tagH, padding: '0px 12px', 'font-size': narrow ? 34 : r(16 * f), 'border-radius': r(tagH / 2), padding: narrow ? '0px 8px' : '0px 12px' })
  st.crumb = css({ width: 400, height: r(42 * f), 'line-height': r(42 * f), 'font-size': narrow ? 45 : r(20 * f) })

  const bodyH = L.bodyLineH
  const bodyFs = narrow ? 54 : r(24 * f)
  const origH = L.origLineH
  const origFs = narrow ? 63 : r(28 * f)
  const shH = L.shH
  st.block = css({ width: 400, 'margin-top': L.blockGap, 'padding-top': L.blockPadV / 2, 'padding-bottom': L.blockPadV / 2, 'padding-left': 16, 'padding-right': 16, 'border-radius': r(24 * f) })
  st.sh = css({ width: 368, height: shH, 'line-height': shH, 'font-size': narrow ? 54 : r(24 * f) })
  st.ol = css({ width: 368, height: origH, 'line-height': origH, 'font-size': origFs })
  st.body = css({ width: 368, height: bodyH, 'line-height': bodyH, 'font-size': bodyFs })
  st.jqbox = css({ width: 368, 'margin-bottom': L.jqGap })
  st.jq = css({ width: 368, height: bodyH, 'line-height': bodyH, 'font-size': bodyFs })
  const actH = r(60 * f)
  st.actrow = css({ width: 400, height: actH, 'margin-top': r(14 * f) })
  st.actbtn = css({ width: 400, height: actH, 'line-height': actH, 'font-size': narrow ? 50 : r(22 * f), 'border-radius': r(actH / 2) })
  const navH = r(58 * f)
  st.navrow = css({ width: 400, height: navH, 'margin-top': r(10 * f) })
  st.navbtn = css({ width: 193, height: navH, 'line-height': navH, 'font-size': narrow ? 36 : r(20 * f), 'border-radius': r(navH / 2) })
  st.pager = css({ width: 400, height: r(56 * f), 'margin-top': r(4 * f), 'margin-bottom': r(4 * f) })
  const pgH = r(52 * f)
  st.pgbtn = css({ width: 150, height: pgH, 'line-height': pgH, 'font-size': narrow ? 36 : r(20 * f), 'border-radius': r(pgH / 2) })
  st.pgind = css({ width: narrow ? 96 : 80, height: pgH, 'line-height': pgH, 'font-size': narrow ? 24 : r(19 * f) })
  return st
}

const DEFAULT = makeLayout(432, 514, 2, 'rect')
DEFAULT.homeSt = homeStyles(DEFAULT)
DEFAULT.detailSt = detailStyles(DEFAULT)
let current = null

export function getLayout() {
  return current || DEFAULT
}

export function initLayout(cb) {
  if (current) {
    if (cb) cb(current)
    return
  }
  let done = false
  const finish = (W, H, d, shape) => {
    if (done) return
    done = true
    current = makeLayout(W || 432, H || 514, d || 0, shape || 'rect')
    current.homeSt = homeStyles(current)
    current.detailSt = detailStyles(current)
    if (cb) cb(current)
  }
  try {
    device.getInfo({
      success: function (ret) {
        finish(ret && ret.screenWidth, ret && ret.screenHeight, ret && ret.screenDensity, ret && ret.screenShape)
      },
      fail: function () { finish(432, 514, 2, 'rect') }
    })
  } catch (e) {
    finish(432, 514, 2, 'rect')
  }
}

export default { getLayout, initLayout, homeStyles, detailStyles }
