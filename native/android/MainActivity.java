package nl.memento.personal;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override public void onCreate(Bundle savedInstanceState) {
        MementoPrivacy.apply(this);
        registerPlugin(MementoPrivacy.class);
        registerPlugin(MementoUpdates.class);
        super.onCreate(savedInstanceState);
    }
    private void signal(String name) {
        if (getBridge() != null && getBridge().getWebView() != null)
            getBridge().getWebView().evaluateJavascript("window.dispatchEvent(new Event('"+name+"'))", null);
    }
    @Override public void onPause() { signal("memento-native-background"); super.onPause(); }
    @Override public void onResume() { super.onResume(); signal("memento-native-foreground"); }
}
