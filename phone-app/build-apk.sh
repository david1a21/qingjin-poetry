#!/usr/bin/env bash
# 青衿诗卷 · 手机联动端 APK 构建脚本（纯命令行，无需 Gradle）
# 使用前请设置以下环境变量：
#   ANDROID_SDK   Android SDK 路径（默认 $HOME/android-sdk，需含 platforms/android-34 与 build-tools/34.0.0）
#   JAVA_HOME     JDK 17 路径（默认 $HOME/jdk17）
#   KEYSTORE      签名 keystore 路径（必填，须与手表 RPK 使用同一张证书）
#   KEY_ALIAS     签名别名（必填）
#   KEYSTORE_PASS keystore 密码（必填）
set -euo pipefail
cd "$(dirname "$0")"

SDK=${ANDROID_SDK:-$HOME/android-sdk}
BT="$SDK/build-tools/34.0.0"
ANDROID_JAR="$SDK/platforms/android-34/android.jar"
JAVA_HOME=${JAVA_HOME:-$HOME/jdk17}
JAVAC="$JAVA_HOME/bin/javac"
JAR="$JAVA_HOME/bin/jar"
: "${KEYSTORE:?请设置 KEYSTORE 环境变量（签名 keystore 路径）}"
: "${KEY_ALIAS:?请设置 KEY_ALIAS 环境变量（签名别名）}"
: "${KEYSTORE_PASS:?请设置 KEYSTORE_PASS 环境变量（keystore 密码）}"
SDK_JAR="libs/xms-wearable-lib_1.4_release.jar"
if [ ! -f "$SDK_JAR" ]; then
  echo "缺少 $SDK_JAR：请先从合法渠道获取小米穿戴 SDK（xms-wearable-lib 1.4），放到 phone-app/libs/ 下。" >&2
  exit 1
fi
OUT="dist/青衿诗卷-手机端-1.1.0.apk"

rm -rf build && mkdir -p build/gen build/classes build/dex dist

echo "[1/6] aapt2 compile"
"$BT/aapt2" compile --dir res -o build/res.zip

echo "[2/6] aapt2 link"
"$BT/aapt2" link -o build/base.apk -I "$ANDROID_JAR" \
  --manifest AndroidManifest.xml -A assets \
  --java build/gen --min-sdk-23 --target-sdk-34 build/res.zip

echo "[3/6] javac"
"$JAVAC" -encoding UTF-8 -source 8 -target 8 -nowarn \
  -cp "$ANDROID_JAR:$SDK_JAR" \
  -d build/classes \
  java/com/zhu/qingjin/MainActivity.java java/com/zhu/qingjin/WatchBridge.java

echo "[4/6] d8"
"$JAR" cf build/classes.jar -C build/classes .
"$BT/d8" --release --min-api 23 --lib "$ANDROID_JAR" --lib "$SDK_JAR" --output build/dex build/classes.jar

echo "[5/6] package + zipalign"
(cd build/dex && zip -q ../base.apk classes.dex)
"$BT/zipalign" -f 4 build/base.apk build/aligned.apk

echo "[6/6] apksigner"
"$BT/apksigner" sign --ks "$KEYSTORE" --ks-key-alias "$KEY_ALIAS" \
  --ks-pass "pass:$KEYSTORE_PASS" --key-pass "pass:$KEYSTORE_PASS" \
  --out "$OUT" build/aligned.apk
"$BT/apksigner" verify --print-certs "$OUT" | head -5
ls -l "$OUT"
