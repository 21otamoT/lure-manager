package com.yukihiro.lureManager;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/** 保存先の選択画面を開き、テキストをファイルとして保存する */
@CapacitorPlugin(name = "FileSaver")
public class FileSaverPlugin extends Plugin {

    @PluginMethod
    public void saveText(PluginCall call) {
        String fileName = call.getString("fileName");
        if (fileName == null || call.getString("content") == null) {
            call.reject("fileName and content are required");
            return;
        }
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType(call.getString("mimeType", "application/octet-stream"));
        intent.putExtra(Intent.EXTRA_TITLE, fileName);
        try {
            startActivityForResult(call, intent, "onDestinationPicked");
        } catch (ActivityNotFoundException e) {
            call.reject("No app available to save files", e);
        }
    }

    @ActivityCallback
    private void onDestinationPicked(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Intent intent = result.getData();
        Uri uri = intent == null ? null : intent.getData();
        if (result.getResultCode() != Activity.RESULT_OK || uri == null) {
            resolve(call, false);
            return;
        }
        byte[] bytes = call.getString("content", "").getBytes(StandardCharsets.UTF_8);
        // Googleドライブなどへの書き込みで画面が固まらないよう、別スレッドで実行する
        execute(() -> {
            try (OutputStream out = getContext().getContentResolver().openOutputStream(uri)) {
                if (out == null) throw new IOException("Could not open destination");
                out.write(bytes);
            } catch (IOException | RuntimeException e) {
                call.reject("Failed to write file", e);
                return;
            }
            resolve(call, true);
        });
    }

    private void resolve(PluginCall call, boolean saved) {
        JSObject ret = new JSObject();
        ret.put("saved", saved);
        call.resolve(ret);
    }
}
