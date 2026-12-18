package nl.memento.personal;

import android.content.ComponentName;
import android.content.Context;
import android.appwidget.AppWidgetManager;
import androidx.work.Constraints;
import androidx.work.ExistingPeriodicWorkPolicy;
import androidx.work.NetworkType;
import androidx.work.PeriodicWorkRequest;
import androidx.work.WorkManager;
import androidx.work.Worker;
import androidx.work.WorkerParameters;
import androidx.annotation.NonNull;
import org.json.JSONArray;
import org.json.JSONObject;
import java.net.HttpURLConnection;
import java.net.URL;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.TimeUnit;
import java.util.regex.Pattern;

/** Inexact background maintenance and public GitHub release metadata check. */
public class MementoMaintenanceWorker extends Worker {
    private static final String MAINTENANCE="memento-widget-maintenance-v1",UPDATES="memento-release-check-v1",WEATHER="memento-weather-v1";
    private static final Pattern VERSION=Pattern.compile("[0-9]+\\.[0-9]+\\.[0-9]+");
    public MementoMaintenanceWorker(@NonNull Context c,@NonNull WorkerParameters p){super(c,p);}
    static void ensure(Context c){
        try{
            Context app=c.getApplicationContext();WorkManager wm=WorkManager.getInstance(app);
            JSONObject p=new MementoNotificationStore(app).preferences();
            boolean widgets=false;AppWidgetManager aw=AppWidgetManager.getInstance(app);
            for(Class<?> cls:new Class<?>[]{MementoWidgetProvider.Day.class,MementoWidgetProvider.Agenda.class,MementoWidgetProvider.Quick.class,MementoWidgetProvider.Quality.class,MementoWidgetProvider.Finance.class,MementoWidgetProvider.Routines.class})if(aw.getAppWidgetIds(new ComponentName(app,cls)).length>0){widgets=true;break;}
            if(widgets||p.optBoolean("enabled"))wm.enqueueUniquePeriodicWork(MAINTENANCE,ExistingPeriodicWorkPolicy.KEEP,new PeriodicWorkRequest.Builder(MementoMaintenanceWorker.class,30,TimeUnit.MINUTES).addTag(MAINTENANCE).build());
            else wm.cancelUniqueWork(MAINTENANCE);
            if(MementoNotificationScheduler.enabled(p,"updates"))wm.enqueueUniquePeriodicWork(UPDATES,ExistingPeriodicWorkPolicy.KEEP,new PeriodicWorkRequest.Builder(MementoMaintenanceWorker.class,1,TimeUnit.DAYS).setConstraints(new Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()).addTag(UPDATES).build());
            else wm.cancelUniqueWork(UPDATES);
            JSONObject daily=p.optJSONObject("categories")==null?null:p.optJSONObject("categories").optJSONObject("daily");
            if(MementoNotificationScheduler.enabled(p,"daily")&&daily!=null&&!daily.optString("weatherCity").trim().isEmpty())wm.enqueueUniquePeriodicWork(WEATHER,ExistingPeriodicWorkPolicy.KEEP,new PeriodicWorkRequest.Builder(MementoMaintenanceWorker.class,6,TimeUnit.HOURS).setConstraints(new Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()).addTag(WEATHER).build());else wm.cancelUniqueWork(WEATHER);
        }catch(Exception ignored){}
    }
    @NonNull @Override public Result doWork(){
        Context c=getApplicationContext();
        try{
            if(getTags().contains(UPDATES))checkUpdates(c);
            else if(getTags().contains(WEATHER))MementoWeather.refresh(c,new MementoNotificationStore(c).preferences());
            else {MementoNotificationScheduler.reconcile(c);MementoWidgetProvider.refreshAll(c);new MementoNotificationStore(c).prune();}
            return Result.success();
        }catch(Exception e){return Result.retry();}
    }
    static boolean newer(String a,String b){
        if(!VERSION.matcher(a).matches()||!VERSION.matcher(b).matches())return false;
        String[] x=a.split("\\."),y=b.split("\\.");
        for(int i=0;i<3;i++){int cmp=new java.math.BigInteger(x[i]).compareTo(new java.math.BigInteger(y[i]));if(cmp!=0)return cmp>0;}
        return false;
    }
    private static void checkUpdates(Context c) throws Exception{
        MementoNotificationStore store=new MementoNotificationStore(c);JSONObject prefs=store.preferences();
        if(!MementoNotificationScheduler.enabled(prefs,"updates")||!MementoNotificationScheduler.permitted(c))return;
        String installed=c.getPackageManager().getPackageInfo(c.getPackageName(),0).versionName;
        HttpURLConnection conn=(HttpURLConnection)new URL("https://api.github.com/repos/jaribuijsman/Uitgavenkompas/releases?per_page=30").openConnection();
        conn.setConnectTimeout(12000);conn.setReadTimeout(12000);conn.setRequestProperty("Accept","application/vnd.github+json");conn.setRequestProperty("User-Agent","Memento-Android");
        JSONArray releases;
        try{
            if(conn.getResponseCode()!=200)return;
            ByteArrayOutputStream bytes=new ByteArrayOutputStream();byte[] buffer=new byte[4096];
            try(InputStream in=conn.getInputStream()){for(int n;(n=in.read(buffer))!=-1;){if(bytes.size()+n>2097152)return;bytes.write(buffer,0,n);}}
            releases=new JSONArray(new String(bytes.toByteArray(),StandardCharsets.UTF_8));
        }finally{conn.disconnect();}
        String best=installed,highlights="";
        for(int i=0;i<releases.length();i++){
            JSONObject r=releases.optJSONObject(i);if(r==null||r.optBoolean("draft")||r.optBoolean("prerelease"))continue;
            String tag=r.optString("tag_name");if(!tag.startsWith("android-v"))continue;String v=tag.substring(9);if(!newer(v,best))continue;
            JSONArray assets=r.optJSONArray("assets");boolean apk=false,checksum=false;if(assets!=null)for(int j=0;j<assets.length();j++){
                JSONObject a=assets.optJSONObject(j);if(a==null||!"uploaded".equals(a.optString("state")))continue;
                String root="https://github.com/jaribuijsman/Uitgavenkompas/releases/download/"+tag+"/",name=a.optString("name");
                if("Memento-release.apk".equals(name)&&a.optString("browser_download_url").equals(root+name))apk=true;
                if("Memento-release.apk.sha256".equals(name)&&a.optString("browser_download_url").equals(root+name))checksum=true;
            }
            if(apk&&checksum){best=v;String body=r.optString("body","").replaceAll("[#*`]+","").trim();highlights=body.substring(0,Math.min(300,body.length()));}
        }
        if(!newer(best,installed))return;
        String key="update:"+best;if(store.seenBefore(key))return;
        long at=System.currentTimeMillis();String title="Memento "+best+" beschikbaar";
        if(!store.reserve(key,at,"updates",title))return;
        JSONObject item=new JSONObject();item.put("key",key);item.put("category","updates");item.put("title",title);item.put("summary",(highlights.isEmpty()?"":highlights+"\n")+"Open het Updatecentrum om de ondertekende APK te controleren en installeren.");item.put("at",at);
        try{MementoNotificationScheduler.post(c,item,false);store.status(key,at,"posted");}catch(Exception e){store.status(key,at,"failed");}
    }
}
