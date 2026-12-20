package nl.memento.personal;

import android.Manifest;
import android.app.PendingIntent;
import android.content.*;
import android.content.pm.PackageManager;
import android.os.Build;
import android.util.AtomicFile;
import com.getcapacitor.*;
import com.getcapacitor.annotation.*;
import com.google.android.gms.common.ConnectionResult;
import com.google.android.gms.common.GoogleApiAvailability;
import com.google.android.gms.location.ActivityRecognition;
import com.google.android.gms.location.SleepSegmentEvent;
import com.google.android.gms.location.SleepSegmentRequest;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.time.*;
import java.util.*;
import org.json.*;

/** Opt-in estimated sleep segments. No raw classifiers, network upload or direct journal writes. */
@CapacitorPlugin(name="MementoSleep", permissions={@Permission(alias="activity",strings={Manifest.permission.ACTIVITY_RECOGNITION})})
public class MementoSleep extends Plugin {
    private static final String ACTION="nl.memento.personal.SLEEP_SEGMENT";
    private static final ZoneId ZONE=ZoneId.of("Europe/Amsterdam");
    private static final long DAY=86400000L;
    private static SharedPreferences prefs(Context c){return c.getSharedPreferences("memento_sleep_settings",Context.MODE_PRIVATE);}
    private static boolean granted(Context c){return Build.VERSION.SDK_INT<29||c.checkSelfPermission(Manifest.permission.ACTIVITY_RECOGNITION)==PackageManager.PERMISSION_GRANTED;}
    private static boolean available(Context c){return GoogleApiAvailability.getInstance().isGooglePlayServicesAvailable(c)==ConnectionResult.SUCCESS;}
    private static AtomicFile file(Context c){return new AtomicFile(new File(c.getNoBackupFilesDir(),"memento-sleep-segments.json"));}
    private static PendingIntent intent(Context c){return PendingIntent.getBroadcast(c,7631,new Intent(c,Receiver.class).setAction(ACTION),PendingIntent.FLAG_UPDATE_CURRENT|(Build.VERSION.SDK_INT>=31?PendingIntent.FLAG_MUTABLE:0));}
    private static JSObject state(Context c){JSObject r=new JSObject();r.put("available",available(c));r.put("permission",granted(c));r.put("enabled",prefs(c).getBoolean("enabled",false));r.put("registered",granted(c)&&prefs(c).getBoolean("registered",false));return r;}
    private static synchronized JSONObject readRows(Context c) throws Exception {
        try{return new JSONObject(new String(file(c).readFully(),StandardCharsets.UTF_8));}
        catch(FileNotFoundException e){return new JSONObject();}
    }
    private static synchronized void writeRows(Context c,JSONObject rows)throws Exception{
        AtomicFile f=file(c);FileOutputStream stream=f.startWrite();
        try{stream.write(rows.toString().getBytes(StandardCharsets.UTF_8));f.finishWrite(stream);}
        catch(Exception e){f.failWrite(stream);throw e;}
    }
    private static void register(Context c,Runnable done){
        if(!prefs(c).getBoolean("enabled",false)||!granted(c)||!available(c)){prefs(c).edit().putBoolean("registered",false).apply();done.run();return;}
        ActivityRecognition.getClient(c).requestSleepSegmentUpdates(intent(c),SleepSegmentRequest.getDefaultSleepSegmentRequest())
          .addOnCompleteListener(t->{prefs(c).edit().putBoolean("registered",t.isSuccessful()&&prefs(c).getBoolean("enabled",false)).apply();done.run();});
    }
    @PluginMethod public void getState(PluginCall call){call.resolve(state(getContext()));}
    @PluginMethod public void setEnabled(PluginCall call){
        Context c=getContext();boolean enable=Boolean.TRUE.equals(call.getBoolean("enabled",false));
        if(!enable){synchronized(MementoSleep.class){prefs(c).edit().clear().apply();file(c).delete();}ActivityRecognition.getClient(c).removeSleepSegmentUpdates(intent(c)).addOnCompleteListener(t->call.resolve(state(c)));return;}
        if(!available(c)){call.reject("Google Play-services zijn niet beschikbaar.");return;}
        String generation=call.getString("generation","");
        if(generation.isEmpty()){call.reject("Gegevensgeneratie ontbreekt.");return;}
        if(!granted(c)){requestPermissionForAlias("activity",call,"permissionResult");return;}
        enable(call);
    }
    @PermissionCallback private void permissionResult(PluginCall call){if(!granted(getContext())){call.reject("Geef toestemming voor fysieke activiteit.");return;}enable(call);}
    private void enable(PluginCall call){
        Context c=getContext();String generation=call.getString("generation","");
        if(generation.isEmpty()){call.reject("Gegevensgeneratie ontbreekt.");return;}
        synchronized(MementoSleep.class){
            SharedPreferences p=prefs(c);String old=p.getString("generation","");
            if(!generation.equals(old)){file(c).delete();p.edit().putString("generation",generation).putLong("since",old.isEmpty()?System.currentTimeMillis()-DAY:System.currentTimeMillis()).apply();}
            p.edit().putBoolean("enabled",true).apply();
        }
        register(c,()->{JSObject r=state(c);if(!r.optBoolean("registered"))call.reject("Google Sleep API kon niet worden geregistreerd.");else call.resolve(r);});
    }
    @PluginMethod public void read(PluginCall call){
        Context c=getContext();String generation=call.getString("generation","");JSObject result=state(c);JSArray rows=new JSArray();
        if(prefs(c).getBoolean("enabled",false)&&granted(c)&&!generation.isEmpty()&&generation.equals(prefs(c).getString("generation",""))){
            try{synchronized(MementoSleep.class){JSONObject data=readRows(c);Iterator<String> keys=data.keys();while(keys.hasNext())rows.put(data.getJSONObject(keys.next()));}}
            catch(Exception e){call.reject("Slaapgegevens niet leesbaar.");return;}
        }
        result.put("rows",rows);result.put("generationMatches",!generation.isEmpty()&&generation.equals(prefs(c).getString("generation","")));call.resolve(result);
    }
    public static class Receiver extends BroadcastReceiver {
        @Override public void onReceive(Context c,Intent i){
            if(!prefs(c).getBoolean("enabled",false)||!granted(c))return;
            if(Intent.ACTION_BOOT_COMPLETED.equals(i.getAction())||Intent.ACTION_MY_PACKAGE_REPLACED.equals(i.getAction())){
                PendingResult pending=goAsync();register(c,pending::finish);return;
            }
            if(!ACTION.equals(i.getAction())||!SleepSegmentEvent.hasEvents(i))return;
            synchronized(MementoSleep.class){try{
                if(!prefs(c).getBoolean("enabled",false))return;
                JSONObject rows=readRows(c);long now=System.currentTimeMillis(),since=prefs(c).getLong("since",now);
                for(SleepSegmentEvent e:SleepSegmentEvent.extractEvents(i)){
                    if(e.getStatus()!=SleepSegmentEvent.STATUS_SUCCESSFUL&&e.getStatus()!=SleepSegmentEvent.STATUS_MISSING_DATA)continue;
                    long start=e.getStartTimeMillis(),end=e.getEndTimeMillis(),duration=e.getSegmentDurationMillis();
                    if(start<=0||end<=start||end>now+60000L||end<since||end-start>36*3600000L||duration<=0)continue;
                    long minutes=Math.round(Math.min(duration,end-start)/60000.0);if(minutes<1||minutes>2160)continue;
                    String date=Instant.ofEpochMilli(end).atZone(ZONE).toLocalDate().toString();
                    JSONObject old=rows.optJSONObject(date);
                    // The longest detected sleep is the main sleep; never add overlapping estimates.
                    if(old!=null&&old.optLong("sleepStartMs")!=start&&old.optLong("sleepMinutes")>minutes)continue;
                    rows.put(date,new JSONObject().put("measuredDate",date).put("sleepMinutes",minutes).put("sleepSource","sleep-api").put("sleepStartMs",start).put("sleepEndMs",end));
                }
                Iterator<String> keys=rows.keys();while(keys.hasNext()){String k=keys.next();if(LocalDate.parse(k).isBefore(Instant.ofEpochMilli(now).atZone(ZONE).toLocalDate().minusDays(45)))keys.remove();}
                writeRows(c,rows);
            }catch(Exception ignored){/* no health data in logs */}}
        }
    }
}
