package nl.memento.personal;

import android.content.Context;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.os.Debug;
import android.os.SystemClock;
import android.view.HapticFeedbackConstants;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "MementoExperience")
public class MementoExperience extends Plugin {
    @PluginMethod public void haptic(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            boolean performed = getActivity().getWindow().getDecorView()
                .performHapticFeedback(HapticFeedbackConstants.KEYBOARD_TAP);
            JSObject result = new JSObject();
            result.put("performed", performed);
            call.resolve(result);
        });
    }

    @PluginMethod public void connectivity(PluginCall call) {
        ConnectivityManager manager = (ConnectivityManager)getContext().getSystemService(Context.CONNECTIVITY_SERVICE);
        JSObject result = new JSObject();
        try {
            Network network = manager == null ? null : manager.getActiveNetwork();
            NetworkCapabilities caps = network == null ? null : manager.getNetworkCapabilities(network);
            result.put("connected", caps != null && caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET));
            result.put("validated", caps != null && caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED));
            call.resolve(result);
        } catch (SecurityException e) { call.reject("Network state unavailable"); }
    }

    @PluginMethod public void peekShare(PluginCall call) {
        getActivity().runOnUiThread(() -> call.resolve(((MainActivity)getActivity()).peekShare()));
    }

    @PluginMethod public void acknowledgeShare(PluginCall call) {
        String id = call.getString("id");
        getActivity().runOnUiThread(() -> {
            JSObject result = new JSObject();
            result.put("removed", ((MainActivity)getActivity()).acknowledgeShare(id));
            call.resolve(result);
        });
    }

    @PluginMethod public void metrics(PluginCall call) {
        Debug.MemoryInfo mem = new Debug.MemoryInfo();
        Debug.getMemoryInfo(mem);
        JSObject result = new JSObject();
        result.put("processPssKb", mem.getTotalPss());
        result.put("javaHeapUsedBytes", Runtime.getRuntime().totalMemory()-Runtime.getRuntime().freeMemory());
        result.put("activityUptimeMs", SystemClock.elapsedRealtime()-((MainActivity)getActivity()).startedAt);
        call.resolve(result);
    }
}
