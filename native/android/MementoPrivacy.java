package nl.memento.personal;

import android.os.Build;
import android.content.Context;
import android.content.SharedPreferences;
import android.view.WindowManager;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "MementoPrivacy")
public class MementoPrivacy extends Plugin {
    static SharedPreferences prefs(Context context) {
        return context.getSharedPreferences("memento_native_privacy", Context.MODE_PRIVATE);
    }
    static void apply(MainActivity activity) {
        SharedPreferences p = prefs(activity);
        if (p.getBoolean("screenshots", true)) activity.getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
        else activity.getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        if (Build.VERSION.SDK_INT >= 33) activity.setRecentsScreenshotEnabled(!p.getBoolean("hideRecents", true));
    }
    private JSObject state() {
        SharedPreferences p = prefs(getContext());
        JSObject result = new JSObject();
        result.put("screenshots", p.getBoolean("screenshots", true));
        result.put("hideRecents", p.getBoolean("hideRecents", true));
        result.put("recentsSupported", Build.VERSION.SDK_INT >= 33);
        return result;
    }
    @PluginMethod public void get(PluginCall call) { call.resolve(state()); }
    @PluginMethod public void set(PluginCall call) {
        Boolean screenshots = call.getBoolean("screenshots");
        Boolean hideRecents = call.getBoolean("hideRecents");
        if (screenshots == null && hideRecents == null) { call.reject("Missing preference"); return; }
        getActivity().runOnUiThread(() -> {
            SharedPreferences.Editor editor = prefs(getContext()).edit();
            if (screenshots != null) editor.putBoolean("screenshots", screenshots);
            if (hideRecents != null && Build.VERSION.SDK_INT >= 33) editor.putBoolean("hideRecents", hideRecents);
            if (!editor.commit()) { call.reject("Preference could not be saved"); return; }
            apply((MainActivity)getActivity());
            call.resolve(state());
        });
    }
}
