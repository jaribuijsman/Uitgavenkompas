package nl.memento.personal;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONObject;

/** Bridge for the native Android modules. No receiver may write WebView storage. */
@CapacitorPlugin(name="MementoIntegration")
public class MementoIntegration extends Plugin {
    @PluginMethod public void publishSnapshot(PluginCall call) {
        try{
            JSONObject s=call.getObject("snapshot");
            if(s==null){call.reject("Snapshot ontbreekt");return;}
            String revision=MementoIntegrationStore.get(getContext()).publish(s);
            JSObject result=new JSObject();result.put("acceptedRevision",revision);call.resolve(result);
        }catch(Exception e){call.reject("Native gegevensprojectie niet opgeslagen");}
    }
    @PluginMethod public void listPendingActions(PluginCall call) {
        try{JSObject result=new JSObject();result.put("actions",MementoIntegrationStore.get(getContext()).actions(true));call.resolve(result);}
        catch(Exception e){call.reject("Native actiewachtrij niet leesbaar");}
    }
    @PluginMethod public void acknowledgeAction(PluginCall call) {
        String id=call.getString("id"),status=call.getString("status");
        if(MementoIntegrationStore.get(getContext()).acknowledge(id,status)){call.resolve();return;}
        call.reject("Native actie niet bevestigd");
    }
}
