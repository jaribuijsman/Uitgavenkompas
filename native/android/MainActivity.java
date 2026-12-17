package nl.memento.personal;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override public void onCreate(Bundle savedInstanceState) {
        MementoPrivacy.apply(this);
        registerPlugin(MementoPrivacy.class);
        registerPlugin(MementoUpdates.class);
        super.onCreate(savedInstanceState);
        if (android.os.Build.VERSION.SDK_INT >= 35) {
            android.view.View content = findViewById(android.R.id.content);
            content.setBackgroundColor(0xff0e1711);
            androidx.core.view.ViewCompat.setOnApplyWindowInsetsListener(content, (v, insets) -> {
                androidx.core.graphics.Insets bars = insets.getInsets(androidx.core.view.WindowInsetsCompat.Type.systemBars() | androidx.core.view.WindowInsetsCompat.Type.displayCutout());
                v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                return insets;
            });
            androidx.core.view.ViewCompat.requestApplyInsets(content);
        }
    }
    private void signal(String name) {
        if (getBridge() != null && getBridge().getWebView() != null)
            getBridge().getWebView().evaluateJavascript("window.dispatchEvent(new Event('"+name+"'))", null);
    }
    @Override public void onPause() { signal("memento-native-background"); super.onPause(); }
    @Override public void onResume() { super.onResume(); signal("memento-native-foreground"); }
}
