package com.zhu.qingjin;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.ByteBuffer;
import java.nio.charset.CharacterCodingException;
import java.nio.charset.Charset;
import java.nio.charset.CodingErrorAction;
import java.nio.charset.StandardCharsets;

/**
 * 青衿诗卷 · 手机联动端
 * 原生壳（WebView + 小米穿戴 SDK 桥）：
 * - 从系统文件选择器导入 .json / .txt / .qj 格式诗文
 * - 通过 WatchBridge 把自定义篇目经 interconnect 下发到手表快应用
 */
public class MainActivity extends Activity {
    private static final int REQ_PICK = 1001;
    private static final int REQ_SAVE = 1002;
    private static final int MAX_FILE = 320 * 1024;

    private static MainActivity instance;
    private WebView web;
    private WatchBridge watch;
    private String pendingSaveText = "";

    public static void runJs(final String js) {
        final MainActivity a = instance;
        if (a == null || a.web == null) return;
        a.runOnUiThread(new Runnable() {
            @Override public void run() {
                try { a.web.evaluateJavascript(js, null); } catch (Throwable ignored) {}
            }
        });
    }

    private static String quote(String s) {
        if (s == null) return "\"\"";
        StringBuilder sb = new StringBuilder(s.length() + 16);
        sb.append('"');
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            switch (c) {
                case '"': sb.append("\\\""); break;
                case '\\': sb.append("\\\\"); break;
                case '\n': sb.append("\\n"); break;
                case '\r': sb.append("\\r"); break;
                case '\t': sb.append("\\t"); break;
                case '\u2028': sb.append("\\u2028"); break;
                case '\u2029': sb.append("\\u2029"); break;
                default:
                    if (c < 0x20) sb.append(String.format("\\u%04x", (int) c));
                    else sb.append(c);
            }
        }
        sb.append('"');
        return sb.toString();
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        instance = this;
        Window w = getWindow();
        w.setStatusBarColor(Color.parseColor("#0b1110"));
        w.setNavigationBarColor(Color.parseColor("#0b1110"));

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.parseColor("#0b1110"));
        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#0b1110"));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(true);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setTextZoom(100);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        s.setMediaPlaybackRequiresUserGesture(false);
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient());
        web.addJavascriptInterface(new Bridge(), "AndroidBridge");
        root.addView(web, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        setContentView(root);

        watch = new WatchBridge(this, new WatchBridge.Listener() {
            @Override public void onStatus(String statusJson) {}
            @Override public void onMessage(String raw) {}
            @Override public void onSendResult(String reqId, boolean ok, String error) {}
        });

        web.loadUrl("file:///android_asset/www/index.html");
    }

    @Override
    protected void onDestroy() {
        if (instance == this) instance = null;
        try { if (web != null) { web.removeJavascriptInterface("AndroidBridge"); web.destroy(); } } catch (Throwable ignored) {}
        super.onDestroy();
    }

    @Override
    public void onBackPressed() {
        if (web == null) { super.onBackPressed(); return; }
        web.evaluateJavascript("(function(){try{return !!(window.__handleBack&&window.__handleBack())}catch(e){return false}})()", value -> {
            if (!"true".equals(value)) {
                try { MainActivity.super.onBackPressed(); } catch (Throwable ignored) {}
            }
        });
    }

    private String readUri(Uri uri) {
        InputStream in = null;
        try {
            in = getContentResolver().openInputStream(uri);
            if (in == null) return null;
            ByteArrayOutputStream bos = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            int n, total = 0;
            while ((n = in.read(buf)) > 0) {
                total += n;
                if (total > MAX_FILE) return null;
                bos.write(buf, 0, n);
            }
            byte[] data = bos.toByteArray();
            // 去掉 UTF-8 BOM
            int off = 0;
            if (data.length >= 3 && (data[0] & 0xFF) == 0xEF && (data[1] & 0xFF) == 0xBB && (data[2] & 0xFF) == 0xBF) off = 3;
            String text = decodeStrict(data, off, StandardCharsets.UTF_8);
            if (text == null) {
                try { text = decodeStrict(data, off, Charset.forName("GB18030")); } catch (Throwable ignored) {}
            }
            return text != null ? text : new String(data, off, data.length - off, StandardCharsets.UTF_8);
        } catch (Throwable t) {
            return null;
        } finally {
            try { if (in != null) in.close(); } catch (Throwable ignored) {}
        }
    }

    private static String decodeStrict(byte[] data, int off, Charset cs) {
        try {
            return cs.newDecoder().onMalformedInput(CodingErrorAction.REPORT).onUnmappableCharacter(CodingErrorAction.REPORT)
                    .decode(ByteBuffer.wrap(data, off, data.length - off)).toString();
        } catch (CharacterCodingException e) {
            return null;
        } catch (Throwable t) {
            return null;
        }
    }

    private static String displayName(Uri uri) {
        String last = uri.getLastPathSegment();
        if (last == null) return "导入文件";
        int slash = last.lastIndexOf('/');
        if (slash >= 0) last = last.substring(slash + 1);
        int colon = last.indexOf(':');
        if (colon >= 0) last = last.substring(colon + 1);
        return last;
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQ_PICK) {
            if (resultCode != RESULT_OK || data == null || data.getData() == null) {
                runJs("(function(){try{if(window.__onFileCancel)window.__onFileCancel()}catch(e){}})()");
                return;
            }
            Uri uri = data.getData();
            String name = displayName(uri);
            String text = readUri(uri);
            if (text == null) {
                runJs("(function(){try{if(window.__onFileError)window.__onFileError('文件读取失败或超过 320KB，请检查文件编码（支持 UTF-8 / GB18030）')}catch(e){}})()");
                return;
            }
            String js = "(function(){try{if(window.__onFilePicked)window.__onFilePicked(" + quote(name) + "," + quote(text) + ")}catch(e){}})()";
            web.evaluateJavascript(js, null);
        } else if (requestCode == REQ_SAVE) {
            boolean ok = false;
            if (resultCode == RESULT_OK && data != null && data.getData() != null) {
                OutputStream out = null;
                try {
                    out = getContentResolver().openOutputStream(data.getData(), "w");
                    if (out != null) {
                        out.write(pendingSaveText.getBytes(StandardCharsets.UTF_8));
                        out.flush();
                        ok = true;
                    }
                } catch (Throwable ignored) {
                } finally {
                    try { if (out != null) out.close(); } catch (Throwable ignored) {}
                }
            }
            pendingSaveText = "";
            final boolean done = ok;
            runJs("(function(){try{if(window.__onFileSaved)window.__onFileSaved(" + (done ? "true" : "false") + ")}catch(e){}})()");
        }
    }

    private class Bridge {
        @JavascriptInterface
        public void startWatch() {
            runOnUiThread(new Runnable() { @Override public void run() { watch.start(); } });
        }

        @JavascriptInterface
        public void refreshWatch() {
            runOnUiThread(new Runnable() { @Override public void run() { watch.refresh(); } });
        }

        @JavascriptInterface
        public void sendToWatch(final String reqId, final String payload) {
            runOnUiThread(new Runnable() { @Override public void run() { watch.send(reqId, payload); } });
        }

        @JavascriptInterface
        public void pickFile() {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    try {
                        Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                        i.addCategory(Intent.CATEGORY_OPENABLE);
                        i.setType("*/*");
                        i.putExtra(Intent.EXTRA_MIME_TYPES, new String[]{"application/json", "text/plain", "application/octet-stream", "*/*"});
                        startActivityForResult(i, REQ_PICK);
                    } catch (Throwable t) {
                        runJs("(function(){try{if(window.__onFileError)window.__onFileError('无法打开文件选择器')}catch(e){}})()");
                    }
                }
            });
        }

        @JavascriptInterface
        public void saveFile(final String name, final String text) {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    try {
                        pendingSaveText = text == null ? "" : text;
                        Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                        i.addCategory(Intent.CATEGORY_OPENABLE);
                        i.setType("application/json");
                        i.putExtra(Intent.EXTRA_TITLE, (name == null || name.isEmpty()) ? "青衿诗卷-自定义篇目.qj" : name);
                        startActivityForResult(i, REQ_SAVE);
                    } catch (Throwable t) {
                        pendingSaveText = "";
                        runJs("(function(){try{if(window.__onFileSaved)window.__onFileSaved(false)}catch(e){}})()");
                    }
                }
            });
        }

        @JavascriptInterface
        public String appInfo() {
            return "{\"version\":\"1.1.0\",\"package\":\"com.zhu.qingjin\"}";
        }
    }
}