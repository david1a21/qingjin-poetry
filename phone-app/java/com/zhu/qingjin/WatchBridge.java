package com.zhu.qingjin;

import android.content.Context;
import android.os.Handler;
import android.os.Looper;

import com.xiaomi.xms.wearable.Wearable;
import com.xiaomi.xms.wearable.auth.AuthApi;
import com.xiaomi.xms.wearable.auth.Permission;
import com.xiaomi.xms.wearable.message.MessageApi;
import com.xiaomi.xms.wearable.message.OnMessageReceivedListener;
import com.xiaomi.xms.wearable.node.Node;
import com.xiaomi.xms.wearable.node.NodeApi;
import com.xiaomi.xms.wearable.tasks.OnFailureListener;
import com.xiaomi.xms.wearable.tasks.OnSuccessListener;

import java.nio.charset.StandardCharsets;
import java.util.List;

/**
 * 手表桥：用小米穿戴 SDK（xms-wearable-lib 1.4）和「青衿诗卷」Vela 快应用通信。
 * 包名 com.zhu.qingjin 与 RPK 一致，且手机 APK 与 RPK 必须用同一张证书签名。
 */
public class WatchBridge {
    public interface Listener {
        void onStatus(String statusJson);
        void onMessage(String raw);
        void onSendResult(String reqId, boolean ok, String error);
    }

    private final Context app;
    private final Handler main = new Handler(Looper.getMainLooper());
    private final Listener listener;

    private NodeApi nodeApi;
    private MessageApi messageApi;
    private AuthApi authApi;
    private OnMessageReceivedListener msgListener;

    private boolean wanted = false;
    private boolean listening = false;
    private String nodeId = null;
    private String nodeName = "";
    private String lastError = "";

    public WatchBridge(Context ctx, Listener listener) {
        this.app = ctx.getApplicationContext();
        this.listener = listener;
        try {
            nodeApi = Wearable.getNodeApi(app);
            messageApi = Wearable.getMessageApi(app);
            authApi = Wearable.getAuthApi(app);
        } catch (Throwable t) {
            lastError = "小米穿戴 SDK 初始化失败：" + msg(t);
        }
        msgListener = new OnMessageReceivedListener() {
            @Override
            public void onMessageReceived(String did, byte[] message) {
                if (message == null) return;
                final String raw = new String(message, StandardCharsets.UTF_8);
                main.post(new Runnable() {
                    @Override public void run() {
                        final String js = "(function(){try{if(window.__onWatchMessage)window.__onWatchMessage(" + quote(raw) + ")}catch(e){}})()";
                        MainActivity.runJs(js);
                    }
                });
            }
        };
    }

    private static String msg(Throwable t) {
        if (t == null) return "未知错误";
        return t.getMessage() == null ? t.getClass().getSimpleName() : t.getMessage();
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

    private String statusJson() {
        String name = nodeName == null ? "" : nodeName.replace("\\", "\\\\").replace("\"", "\\\"");
        String err = lastError == null ? "" : lastError.replace("\\", "\\\\").replace("\"", "\\\"");
        return "{\"connected\":" + (listening && nodeId != null) + ",\"listening\":" + listening
                + ",\"deviceName\":\"" + name + "\",\"error\":\"" + err + "\"}";
    }

    private void emitStatus() {
        final String st = statusJson();
        main.post(new Runnable() {
            @Override public void run() {
                listener.onStatus(st);
                MainActivity.runJs("(function(){try{if(window.__onWatchStatus)window.__onWatchStatus(" + quote(st) + ")}catch(e){}})()");
            }
        });
    }

    public void start() {
        wanted = true;
        refresh();
    }

    public void refresh() {
        wanted = true;
        if (nodeApi == null) {
            if (lastError.isEmpty()) lastError = "小米穿戴 SDK 不可用";
            emitStatus();
            return;
        }
        try {
            nodeApi.getConnectedNodes()
                .addOnSuccessListener(new OnSuccessListener<List<Node>>() {
                    @Override public void onSuccess(List<Node> nodes) {
                        if (nodes == null || nodes.isEmpty()) {
                            lastError = "没找到已连接的手表：确认装了小米运动健康、手表已连上手机";
                            String old = nodeId;
                            if (old != null && messageApi != null) {
                                try { messageApi.removeListener(old); } catch (Throwable ignored) {}
                            }
                            nodeId = null;
                            nodeName = "";
                            listening = false;
                            emitStatus();
                            return;
                        }
                        Node n = nodes.get(0);
                        boolean changed = nodeId == null || !nodeId.equals(n.id);
                        nodeId = n.id;
                        nodeName = n.name == null ? "" : n.name;
                        if (changed || !listening) attach();
                        else emitStatus();
                    }
                })
                .addOnFailureListener(new OnFailureListener() {
                    @Override public void onFailure(Exception e) {
                        lastError = "查询已连接设备失败：" + msg(e);
                        emitStatus();
                    }
                });
        } catch (Throwable t) {
            lastError = "查询已连接设备出错：" + msg(t);
            emitStatus();
        }
    }

    /** 先申请 DEVICE_MANAGER（首次会自动授予），再注册消息监听。 */
    private void attach() {
        if (authApi == null) { doAttach(); return; }
        try {
            authApi.requestPermission(nodeId, Permission.DEVICE_MANAGER)
                .addOnSuccessListener(new OnSuccessListener<Permission[]>() {
                    @Override public void onSuccess(Permission[] permissions) { doAttach(); }
                })
                .addOnFailureListener(new OnFailureListener() {
                    @Override public void onFailure(Exception e) {
                        // 权限没拿到也试一次注册，失败会把真实原因写进 lastError
                        doAttach();
                    }
                });
        } catch (Throwable t) {
            doAttach();
        }
    }

    private void doAttach() {
        final String id = nodeId;
        if (id == null) { emitStatus(); return; }
        try {
            messageApi.addListener(id, msgListener)
                .addOnSuccessListener(new OnSuccessListener<Void>() {
                    @Override public void onSuccess(Void v) {
                        if (id.equals(nodeId)) { listening = true; lastError = ""; }
                        emitStatus();
                    }
                })
                .addOnFailureListener(new OnFailureListener() {
                    @Override public void onFailure(Exception e) {
                        if (id.equals(nodeId)) { listening = false; lastError = "注册消息监听失败：" + msg(e); }
                        emitStatus();
                    }
                });
        } catch (Throwable t) {
            listening = false;
            lastError = "注册消息监听出错：" + msg(t);
            emitStatus();
        }
    }

    public void send(final String reqId, final String data) {
        if (data == null || data.isEmpty()) {
            emitSend(reqId, false, "消息不能为空");
            return;
        }
        if (nodeId == null || !listening) {
            emitSend(reqId, false, lastError == null || lastError.isEmpty() ? "还没连上手表" : lastError);
            return;
        }
        try {
            final byte[] bytes = data.getBytes(StandardCharsets.UTF_8);
            messageApi.sendMessage(nodeId, bytes)
                .addOnSuccessListener(new OnSuccessListener<Void>() {
                    @Override public void onSuccess(Void v) {
                        emitSend(reqId, true, "");
                    }
                })
                .addOnFailureListener(new OnFailureListener() {
                    @Override public void onFailure(Exception e) {
                        lastError = "发送到手表失败：" + msg(e);
                        emitSend(reqId, false, lastError);
                    }
                });
        } catch (Throwable t) {
            lastError = "发送到手表出错：" + msg(t);
            emitSend(reqId, false, lastError);
        }
    }

    private void emitSend(final String reqId, final boolean ok, final String error) {
        main.post(new Runnable() {
            @Override public void run() {
                listener.onSendResult(reqId, ok, error);
                final String js = "(function(){try{if(window.__onWatchSend)window.__onWatchSend("
                        + quote(reqId) + "," + (ok ? "true" : "false") + "," + quote(error) + ")}catch(e){}})()";
                MainActivity.runJs(js);
            }
        });
    }
}