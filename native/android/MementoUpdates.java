package nl.memento.personal;
import android.content.Intent;
import android.net.Uri;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "MementoUpdates")
public class MementoUpdates extends Plugin {
    @PluginMethod
    public void openRelease(PluginCall call) {
        String tag = call.getString("tag");
        if (tag == null || !tag.matches("android-v[0-9]+\\.[0-9]+\\.[0-9]+")) {
            call.reject("Invalid release tag"); return;
        }
        try {
            Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse("https://github.com/jaribuijsman/Uitgavenkompas/releases/download/" + tag + "/Memento-release.apk"));
            intent.addCategory(Intent.CATEGORY_BROWSABLE);
            getActivity().startActivity(intent);
            call.resolve();
        } catch (Exception e) { call.reject("Cannot open release", e); }
    }
}
