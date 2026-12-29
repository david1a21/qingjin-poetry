#!/usr/bin/env node
/*
 * 青衿诗卷 · RPK 体积优化后处理：用 zopfli 重新压缩各条目并用官方 SignUtil 重签。
 * 前置：先执行 `aiot release` 生成 build/ 与 dist/com.zhu.qingjin.release.<ver>.rpk；
 * 依赖：python3 + `pip install zopfli`、Vela 工具链（aiotpack）、watch-app/sign/release 证书。
 * 用法：node tools/repack-zopfli.js [version]
 */
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');
const proj = path.resolve(__dirname, '..');
const version = process.argv[2] || '1.2.0';
const rpkPath = path.join(proj, 'dist', `com.zhu.qingjin.release.${version}.rpk`);
const toolkit = process.env.VELA_TOOLKIT || path.join(os.homedir(), 'vela-tool/node_modules/@aiot-toolkit/aiotpack/lib/compiler/javascript/vela/utils');
if (!fs.existsSync(toolkit)) {
  console.error('找不到 Vela 工具链，请通过环境变量 VELA_TOOLKIT 指向 @aiot-toolkit/aiotpack 的 utils 目录：' + toolkit);
  process.exit(1);
}
const SignUtil = require(path.join(toolkit, 'signature/SignUtil.js')).default;
const ZipUtil = require(path.join(toolkit, 'ZipUtil.js')).default;

const orig = fs.readFileSync(rpkPath);
const e = orig.lastIndexOf(Buffer.from('PK\x05\x06', 'binary'));
const clen = orig.readUInt16LE(e + 20);
const comment = orig.slice(e + 22, e + 22 + clen).toString('utf8');

// 官方打包顺序（与其 getPriorities 一致），CERT 使用 build 目录里的未签名版本
const order = [
  'META-INF/CERT', 'manifest-watch.json', 'manifest.json', 'app.js',
  'index/index.js', 'common/icon.png',
  'detail1/detail1.js', 'detail2/detail2.js', 'detail3/detail3.js', 'detail4/detail4.js',
  'META-INF/build.txt'
];
const resourceList = order.map(p => ({
  fileBuildPath: p,
  fileContentBuffer: fs.readFileSync(path.join(proj, 'build', p))
}));
const target = {
  resourceList,
  getResource(p) { return resourceList.find(x => x.fileBuildPath === p); },
  comment
};

// 替换 JSZip 生成 zip 的步骤：把文件写到临时目录，用 python 的 zopfli 生成 zip
ZipUtil.createZipBufferFromFileList = async function (fileList, zipComment) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'qjzip-'));
  try {
    const entries = [];
    let idx = 0;
    for (const it of fileList) {
      if (!it.path.endsWith('/')) {
        const src = path.join(tmp, 'f' + (idx++));
        fs.writeFileSync(src, it.content);
        entries.push({ path: it.path, src });
      }
    }
    const manifestPath = path.join(tmp, 'manifest.json');
    const outPath = path.join(tmp, 'out.zip');
    fs.writeFileSync(manifestPath, JSON.stringify({ comment: zipComment || '', entries }));
    execFileSync('python3', [path.join(__dirname, 'zopfli_zip.py'), manifestPath, outPath], { stdio: ['ignore', 'ignore', 'inherit'] });
    return fs.readFileSync(outPath);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
};

const signDir = process.env.VELA_SIGN_DIR || path.join(proj, 'sign/release');
if (!fs.existsSync(path.join(signDir, 'private.pem')) || !fs.existsSync(path.join(signDir, 'certificate.pem'))) {
  console.error('缺少发布证书：请把自己的 private.pem / certificate.pem 放到 watch-app/sign/release/，或设置 VELA_SIGN_DIR');
  process.exit(1);
}
const priv = fs.readFileSync(path.join(signDir, 'private.pem'));
const cert = fs.readFileSync(path.join(signDir, 'certificate.pem'));
console.log('[repack] zopfli compressing + signing ...');
SignUtil.signPackage(target, priv, cert).then(buf => {
  if (!buf) throw new Error('sign failed');
  const backup = rpkPath.replace(/\.rpk$/, '.zlib.rpk');
  if (!fs.existsSync(backup)) fs.copyFileSync(rpkPath, backup);
  const outPath = path.join(proj, 'dist', `com.zhu.qingjin.release.${version}.small.rpk`);
  fs.writeFileSync(outPath, buf);
  console.log('[repack] orig', orig.length, '-> small', buf.length, 'saved', orig.length - buf.length, 'bytes');
  console.log('[repack] output:', outPath);
}).catch(err => { console.error(err); process.exit(1); });
