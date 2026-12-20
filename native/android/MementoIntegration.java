package nl.memento.personal;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import android.os.Build;
import android.content.Intent;
import android.provider.Settings;
import android.net.Uri;
import org.json.JSONArray;
import org.json.JSONObject;

/** Bridge for the native Android modules. No receiver may write WebView storage. */
@CapacitorPlugin(name="MementoIntegration",permissions={@Permission(alias="notifications",strings={"android.permission.POST_NOTIFICATIONS"})})
public class MementoIntegration extends Plugin {
    @PluginMethod public void publishSnapshot(PluginCall call) {
        try{
            JSONObject s=call.getObject("snapshot");
            if(s==null){call.reject("Snapshot ontbreekt");return;}
            String revision=MementoIntegrationStore.get(getContext()).publish(s);
            MementoNotificationScheduler.reconcile(getContext());MementoNotificationScheduler.refreshActiveRoutines(getContext());MementoWidgetProvider.refreshAll(getContext());MementoMaintenanceWorker.ensure(getContext());
            JSObject result=new JSObject();result.put("acceptedRevision",revision);call.resolve(result);
        }catch(Exception e){call.reject("Native gegevensprojectie niet opgeslagen");}
    }
    @PluginMethod public void invalidateProjection(PluginCall call){
        try{String generation=call.getString("generation");if(generation==null||generation.isEmpty())throw new IllegalArgumentException();MementoIntegrationStore.get(getContext()).invalidate(generation);MementoNotificationScheduler.reconcile(getContext());MementoWidgetProvider.refreshAll(getContext());call.resolve();}
        catch(Exception e){call.reject("Native gegevens niet ongeldig gemaakt");}
    }
    @PluginMethod public void listPendingActions(PluginCall call) {
        try{JSObject result=new JSObject();result.put("actions",MementoIntegrationStore.get(getContext()).actions(true));call.resolve(result);}
        catch(Exception e){call.reject("Native actiewachtrij niet leesbaar");}
    }
    @PluginMethod public void getNotificationState(PluginCall call){
        try{MementoNotificationStore store=new MementoNotificationStore(getContext());JSObject r=new JSObject();
            r.put("preferences",store.preferences());r.put("history",store.history());r.put("delivered",store.delivered());r.put("snoozes",store.snoozes());
            JSONArray planned=new JSONArray();for(JSONObject item:MementoNotificationScheduler.eligible(getContext(),true))planned.put(item);
            r.put("planned",planned);r.put("permission",MementoNotificationScheduler.permitted(getContext()));r.put("exact",MementoNotificationScheduler.exact(getContext()));
            r.put("actions",MementoIntegrationStore.get(getContext()).actions(false));
            JSONObject snapshot=MementoIntegrationStore.get(getContext()).snapshot();
            android.os.PowerManager pm=(android.os.PowerManager)getContext().getSystemService(android.content.Context.POWER_SERVICE);
            r.put("diagnostics",new JSONObject().put("snapshotAt",snapshot==null?0:snapshot.optLong("generatedAt")).put("snapshotUntil",snapshot==null?0:snapshot.optLong("validUntil")).put("batteryExempt",pm!=null&&pm.isIgnoringBatteryOptimizations(getContext().getPackageName())).put("weather",MementoWeather.status(getContext(),store.preferences())));
            call.resolve(r);
        }catch(Exception e){call.reject("Notificatiegegevens niet beschikbaar");}
    }
    @PluginMethod public void updatePreferences(PluginCall call){
        try{JSONObject p=call.getObject("preferences");if(p==null)throw new IllegalArgumentException();new MementoNotificationStore(getContext()).preferences(p);MementoNotificationScheduler.reconcile(getContext());MementoMaintenanceWorker.ensure(getContext());getNotificationState(call);}
        catch(Exception e){call.reject("Notificatie-instellingen niet opgeslagen");}
    }
    @PluginMethod public void requestNotificationPermission(PluginCall call){
        if(Build.VERSION.SDK_INT<33||MementoNotificationScheduler.permitted(getContext())){getNotificationState(call);return;}
        requestPermissionForAlias("notifications",call,"notificationPermissionResult");
    }
    @PermissionCallback private void notificationPermissionResult(PluginCall call){MementoNotificationScheduler.reconcile(getContext());getNotificationState(call);}
    @PluginMethod public void openExactAlarmSettings(PluginCall call){
        try{if(Build.VERSION.SDK_INT>=31&&!MementoNotificationScheduler.exact(getContext()))getActivity().startActivity(new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,Uri.parse("package:"+getContext().getPackageName())));call.resolve();}
        catch(Exception e){call.reject("Instellingen niet beschikbaar");}
    }
    @PluginMethod public void openBatterySettings(PluginCall call){
        try{getActivity().startActivity(new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS));call.resolve();}catch(Exception e){call.reject("Batterij-instellingen niet beschikbaar");}
    }
    @PluginMethod public void openNotificationSettings(PluginCall call){
        try{getActivity().startActivity(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE,getContext().getPackageName()));call.resolve();}
        catch(Exception e){call.reject("Instellingen niet beschikbaar");}
    }
    @PluginMethod public void sendTestNotification(PluginCall call){
        try{MementoNotificationScheduler.test(getContext(),call.getString("category","tasks"));call.resolve();}
        catch(Exception e){call.reject("Testmelding niet aangeboden. Controleer Android-machtigingen.");}
    }
    @PluginMethod public void snooze(PluginCall call){
        try{long at=call.getData().optLong("at",0);if(at<=0)throw new IllegalArgumentException();MementoNotificationScheduler.snooze(getContext(),call.getString("key"),at);getNotificationState(call);}
        catch(Exception e){call.reject("Melding kan niet naar dat tijdstip worden uitgesteld");}
    }
    @PluginMethod public void markRead(PluginCall call){
        try{new MementoNotificationStore(getContext()).read(call.getString("key"));getNotificationState(call);}catch(Exception e){call.reject("Geschiedenis niet bijgewerkt");}
    }
    @PluginMethod public void clearHistory(PluginCall call){
        try{new MementoNotificationStore(getContext()).clearHistory();getNotificationState(call);}catch(Exception e){call.reject("Geschiedenis niet bijgewerkt");}
    }
    private android.media.MediaPlayer previewPlayer;
    @PluginMethod public void previewSound(PluginCall call){
        getActivity().runOnUiThread(()->{
            try{
                if(previewPlayer!=null){previewPlayer.release();previewPlayer=null;}
                String sound=call.getString("sound","silent");
                if(!java.util.Arrays.asList("cashmere","prism","forest","memento","android","silent").contains(sound))throw new IllegalArgumentException("Invalid sound");
                Uri uri=MementoNotificationScheduler.soundUri(getContext(),sound);
                if(uri!=null){previewPlayer=android.media.MediaPlayer.create(getContext(),uri);if(previewPlayer==null)throw new IllegalStateException("Audio unavailable");previewPlayer.setOnCompletionListener(mp->{if(previewPlayer==mp)previewPlayer=null;mp.release();});previewPlayer.start();}
                call.resolve();
            }catch(Exception e){call.reject("Geluid niet beschikbaar");}
        });
    }
    // Explicit, user-triggered export. Never send or log journal content automatically.
    @PluginMethod public void shareReflectionReport(PluginCall call){
        getActivity().runOnUiThread(()->{
            try{
                String text=call.getString("text");if(text==null||text.isEmpty()||text.length()>200000)throw new IllegalArgumentException();
                Intent send=new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT,text);
                getActivity().startActivity(Intent.createChooser(send,"Deel weekreflectie"));call.resolve();
            }catch(Exception e){call.reject("Weekrapport kan niet worden gedeeld");}
        });
    }
    @PluginMethod public void copyReflectionReport(PluginCall call){
        getActivity().runOnUiThread(()->{
            try{
                String text=call.getString("text");if(text==null||text.isEmpty()||text.length()>200000)throw new IllegalArgumentException();
                android.content.ClipboardManager clipboard=(android.content.ClipboardManager)getContext().getSystemService(android.content.Context.CLIPBOARD_SERVICE);
                if(clipboard==null)throw new IllegalStateException();
                android.content.ClipData clip=android.content.ClipData.newPlainText("Memento weekreflectie",text);
                if(Build.VERSION.SDK_INT>=24){android.os.PersistableBundle extras=new android.os.PersistableBundle();extras.putBoolean("android.content.extra.IS_SENSITIVE",true);clip.getDescription().setExtras(extras);}
                clipboard.setPrimaryClip(clip);call.resolve();
            }catch(Exception e){call.reject("Weekrapport kan niet worden gekopieerd");}
        });
    }
    @PluginMethod public void getMindfulnessState(PluginCall call){
        try{call.resolve(new JSObject(MementoMindfulnessStore.state(getContext()).toString()));}catch(Exception e){call.reject("Meditatiegegevens niet leesbaar");}
    }
    @PluginMethod public void startMindfulness(PluginCall call){
        getActivity().runOnUiThread(()->{
            JSONObject session=null;
            try{
                if(getActivity().isFinishing()||getActivity().isDestroyed()||!getActivity().getLifecycle().getCurrentState().isAtLeast(androidx.lifecycle.Lifecycle.State.RESUMED)||!getActivity().getWindow().getDecorView().isShown())throw new IllegalStateException("App not visible");
                String generation=call.getString("generation");
                JSONObject projection=MementoIntegrationStore.get(getContext()).snapshot();
                if(projection!=null&&!projection.optString("generation").equals(generation))throw new IllegalStateException("Generation changed");
                MementoMindfulnessStore.state(getContext());
                session=MementoMindfulnessStore.begin(getContext(),generation,call.getInt("minutes",5),call.getString("technique","focus"),call.getString("audio","silent"),call.getInt("before"));
                Intent intent=new Intent(getContext(),MementoMindfulnessService.class).putExtra("id",session.getString("id"));
                if(Build.VERSION.SDK_INT>=26)getActivity().startForegroundService(intent);else getActivity().startService(intent);
                call.resolve(new JSObject(session.toString()));
            }catch(Exception e){android.util.Log.w("MementoMindfulness","Timer start failed",e);if(session!=null)try{MementoMindfulnessStore.cancel(getContext(),session.optString("id"));}catch(Exception ignored){}String detail="App not visible".equals(e.getMessage())?"Open Memento op de voorgrond en probeer opnieuw.":"Generation changed".equals(e.getMessage())?"Gegevens worden gesynchroniseerd. Probeer opnieuw.":"Meditatie kon niet starten";call.reject(detail);}
        });
    }
    @PluginMethod public void stopMindfulness(PluginCall call){
        try{JSONObject a=MementoMindfulnessStore.active(getContext());if(a!=null){String id=a.getString("id");MementoMindfulnessStore.cancel(getContext(),id);getContext().stopService(new Intent(getContext(),MementoMindfulnessService.class));}call.resolve();}
        catch(Exception e){call.reject("Meditatie kon niet stoppen");}
    }
    @PluginMethod public void acknowledgeMindfulness(PluginCall call){
        try{String id=call.getString("id");if(id==null||id.isEmpty())throw new IllegalArgumentException();MementoMindfulnessStore.acknowledge(getContext(),id);call.resolve();}
        catch(Exception e){call.reject("Sessie niet bevestigd");}
    }
    @PluginMethod public void peekRoute(PluginCall call){
        getActivity().runOnUiThread(()->{
            Intent i=getActivity().getIntent();JSObject r=new JSObject();
            if(i!=null&&"nl.memento.personal.OPEN_INTEGRATION".equals(i.getAction())){r.put("route",i.getStringExtra("mementoRoute"));r.put("key",i.getStringExtra("mementoKey"));r.put("target",i.getStringExtra("mementoTarget"));}
            call.resolve(r);
        });
    }
    @PluginMethod public void acknowledgeRoute(PluginCall call){
        getActivity().runOnUiThread(()->{Intent i=getActivity().getIntent();if(i!=null&&"nl.memento.personal.OPEN_INTEGRATION".equals(i.getAction())){i.removeExtra("mementoRoute");i.removeExtra("mementoKey");i.removeExtra("mementoTarget");i.setAction(Intent.ACTION_MAIN);}call.resolve();});
    }
    @PluginMethod public void acknowledgeAction(PluginCall call) {
        String id=call.getString("id"),status=call.getString("status");
        if(MementoIntegrationStore.get(getContext()).acknowledge(id,status)){MementoWidgetProvider.refreshAll(getContext());call.resolve();return;}
        call.reject("Native actie niet bevestigd");
    }
}
