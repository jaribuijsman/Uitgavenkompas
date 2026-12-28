package nl.memento.personal;

import android.content.Intent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.IntentFilter;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.View;
import android.view.WindowManager;
import androidx.activity.OnBackPressedCallback;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.JSObject;
import java.util.ArrayDeque;
import java.util.UUID;

public class MainActivity extends BridgeActivity {
    final long startedAt = SystemClock.elapsedRealtime();
    private final ArrayDeque<JSObject> shares = new ArrayDeque<>();
    private boolean handlingBack;
    private volatile boolean cloudForeground;
    boolean cloudForeground(){return cloudForeground;}
    private boolean integrationReceiverRegistered;
    private final BroadcastReceiver integrationReceiver=new BroadcastReceiver(){
        @Override public void onReceive(Context c,Intent i){signal("memento-native-integration");}
    };

    @Override public void onCreate(Bundle savedInstanceState) {
        MementoPrivacy.apply(this);
        registerPlugin(MementoPrivacy.class);
        registerPlugin(MementoUpdates.class);
        registerPlugin(MementoExperience.class);
        registerPlugin(MementoBackupExport.class);
        registerPlugin(MementoGoogle.class);
        registerPlugin(MementoDriveBackup.class);
        registerPlugin(MementoIntegration.class);
        registerPlugin(MementoHealth.class);
        registerPlugin(MementoSleep.class);
        super.onCreate(savedInstanceState);
        getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
        WindowInsetsControllerCompat controller = new WindowInsetsControllerCompat(getWindow(), getWindow().getDecorView());
        controller.setAppearanceLightStatusBars(false);
        controller.setAppearanceLightNavigationBars(false);
        if (android.os.Build.VERSION.SDK_INT < 35) {
            getWindow().setStatusBarColor(0xff0e1711);
            getWindow().setNavigationBarColor(0xff0e1711);
        }
        if (android.os.Build.VERSION.SDK_INT >= 35) {
            View content = findViewById(android.R.id.content);
            content.setBackgroundColor(0xff0e1711);
            ViewCompat.setOnApplyWindowInsetsListener(content, (v, insets) -> {
                Insets bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
                Insets ime = insets.getInsets(WindowInsetsCompat.Type.ime());
                v.setPadding(bars.left, bars.top, bars.right, Math.max(bars.bottom, ime.bottom));
                return insets;
            });
            ViewCompat.requestApplyInsets(content);
        }
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override public void handleOnBackPressed() {
                if (handlingBack) return;
                if (getBridge() == null || getBridge().getWebView() == null) { moveTaskToBack(true); return; }
                handlingBack = true;
                getBridge().getWebView().evaluateJavascript(
                    "Boolean(window.MementoNativeExperience?.back?.())",
                    value -> { handlingBack = false; if (!"true".equals(value)) moveTaskToBack(true); });
            }
        });
        acceptShare(getIntent());
    }
    @Override public void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        acceptShare(intent);
        signal("memento-native-integration");
    }
    @Override public void onStart(){
        super.onStart();
        if(!integrationReceiverRegistered){
            IntentFilter f=new IntentFilter("nl.memento.personal.INTEGRATION_CHANGED");
            if(android.os.Build.VERSION.SDK_INT>=33)registerReceiver(integrationReceiver,f,Context.RECEIVER_NOT_EXPORTED);else registerReceiver(integrationReceiver,f);
            integrationReceiverRegistered=true;
        }
    }
    @Override public void onStop(){
        if(integrationReceiverRegistered){unregisterReceiver(integrationReceiver);integrationReceiverRegistered=false;}
        super.onStop();
    }
    private void acceptShare(Intent intent) {
        if (intent == null || !Intent.ACTION_SEND.equals(intent.getAction())) return;
        String mime = intent.getType();
        if (mime == null || !mime.startsWith("text/")) return;
        CharSequence raw = intent.getCharSequenceExtra(Intent.EXTRA_TEXT);
        intent.removeExtra(Intent.EXTRA_TEXT);
        intent.setAction(Intent.ACTION_MAIN);
        if (raw == null) return;
        String text = raw.toString().trim();
        if (text.isEmpty()) return;
        JSObject item = new JSObject();
        item.put("id", UUID.randomUUID().toString());
        item.put("text", text.length() > 20000 ? text.substring(0,20000) : text);
        item.put("truncated", text.length() > 20000);
        if (shares.size() >= 10) shares.removeFirst();
        shares.addLast(item);
        signal("memento-native-share");
    }
    JSObject peekShare() {
        JSObject item = shares.peekFirst();
        return item == null ? new JSObject() : item;
    }
    boolean acknowledgeShare(String id) {
        JSObject first = shares.peekFirst();
        if (id == null || first == null || !id.equals(first.optString("id"))) return false;
        shares.removeFirst();
        return true;
    }
    private void signal(String name) {
        if (getBridge() != null && getBridge().getWebView() != null)
            getBridge().getWebView().evaluateJavascript("window.dispatchEvent(new Event('"+name+"'))", null);
    }
    @Override public void onPause() { cloudForeground=false;signal("memento-native-background"); super.onPause(); }
    @Override public void onResume() { super.onResume();cloudForeground=true; signal("memento-native-foreground"); }
}
