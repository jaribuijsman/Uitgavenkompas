package nl.memento.personal;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.TimeZone;
import java.util.UUID;

/** One alarm for the next eligible persisted reminder. All dispatch is native. */
final class MementoNotificationScheduler {
    static final String ALARM="nl.memento.personal.REMINDER_ALARM", COMPLETE="nl.memento.personal.REMINDER_COMPLETE";
    private static final long MIN=60000L, DAY=86400000L;
    private static String category(String c){return "missed".equals(c)?"tasks":c;}
    static String label(String c){
        switch(category(c)){
            case "daily":return "Mijn dag";
            case "tasks":return "Taken";
            case "appointments":return "Afspraken";
            case "routines":return "Zelfzorg";
            case "checkin":return "Levenskwaliteit";
            case "backup":return "Back-ups";
            case "updates":return "Updates";
            default:return "Memento";
        }
    }
    private static JSONObject categoryPrefs(JSONObject prefs,String category){
        JSONObject all=prefs.optJSONObject("categories");JSONObject v=all==null?null:all.optJSONObject(category(category));return v==null?new JSONObject():v;
    }
    private static boolean enabled(JSONObject prefs,String cat){return prefs.optBoolean("enabled")&&categoryPrefs(prefs,cat).optBoolean("enabled",true);}
    static boolean permitted(Context c){
        NotificationManager n=(NotificationManager)c.getSystemService(Context.NOTIFICATION_SERVICE);
        return n!=null&&(Build.VERSION.SDK_INT<24||n.areNotificationsEnabled())&&(Build.VERSION.SDK_INT<33||c.checkSelfPermission("android.permission.POST_NOTIFICATIONS")==android.content.pm.PackageManager.PERMISSION_GRANTED);
    }
    static boolean exact(Context c){
        AlarmManager a=(AlarmManager)c.getSystemService(Context.ALARM_SERVICE);
        return a!=null&&(Build.VERSION.SDK_INT<31||a.canScheduleExactAlarms());
    }
    private static PendingIntent alarm(Context c){
        Intent i=new Intent(c,MementoNotificationReceiver.class).setAction(ALARM);
        return PendingIntent.getBroadcast(c,700,i,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
    }
    private static boolean current(JSONObject snapshot,long now){
        return snapshot!=null&&snapshot.optLong("validUntil")>now&&snapshot.optString("zone").equals(TimeZone.getDefault().getID());
    }
    private static boolean pending(JSONArray actions,JSONObject item){
        if(!"tasks".equals(item.optString("category")))return false;
        for(int i=0;i<actions.length();i++){JSONObject a=actions.optJSONObject(i);if(a!=null&&"taskDone".equals(a.optString("kind"))&&item.optString("targetId").equals(a.optString("target"))&&item.optString("occurrence").equals(a.optString("occurrence")))return true;}
        return false;
    }
    static List<JSONObject> eligible(Context c,boolean includeDue) throws Exception{
        List<JSONObject> out=new ArrayList<>();long now=System.currentTimeMillis();
        MementoIntegrationStore integration=MementoIntegrationStore.get(c);JSONObject snapshot=integration.snapshot();
        if(!current(snapshot,now))return out;
        MementoNotificationStore store=new MementoNotificationStore(c);JSONObject prefs=store.preferences();
        JSONArray rows=snapshot.optJSONArray("reminders");if(rows==null)return out;
        JSONObject snoozes=store.snoozes();JSONArray actions=integration.actions(true);
        for(int i=0;i<rows.length();i++){
            JSONObject row=rows.optJSONObject(i);if(row==null)continue;
            String key=row.optString("key"),cat=row.optString("category");long original=row.optLong("at",0),at=snoozes.optLong(key,original);
            if(key.isEmpty()||key.length()>1200||!enabled(prefs,cat)||pending(actions,row)||at<=0||at>snapshot.optLong("validUntil")||at>=row.optLong("expiresAt",Long.MAX_VALUE))continue;
            if(store.reserved(key,at)||store.seenBefore(key)&&!snoozes.has(key))continue;
            if(at<now-(("appointments".equals(cat)||"tasks".equals(cat))?2*60*MIN:4*60*MIN))continue;
            if(!includeDue&&at<now)continue;
            JSONObject item=new JSONObject(row.toString());item.put("at",at);item.put("generation",snapshot.getString("generation"));item.put("snoozed",snoozes.has(key));out.add(item);
        }
        out.sort(Comparator.comparingLong(x->x.optLong("at")));return out;
    }
    static synchronized void reconcile(Context c){
        AlarmManager a=(AlarmManager)c.getSystemService(Context.ALARM_SERVICE);if(a==null)return;
        PendingIntent p=alarm(c);a.cancel(p);
        if(!permitted(c))return;
        try{
            List<JSONObject> rows=eligible(c,true);if(rows.isEmpty())return;
            JSONObject next=rows.get(0);long at=Math.max(System.currentTimeMillis()+1000,next.getLong("at"));String cat=next.getString("category");
            boolean precise=("tasks".equals(cat)||"appointments".equals(cat))&&exact(c);
            if(precise){try{a.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,at,p);return;}catch(SecurityException ignored){}}
            a.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,at,p);
        }catch(Exception ignored){/* Fail closed: no speculative reminder. */}
    }
    static synchronized void dispatch(Context c){
        if(!permitted(c)){reconcile(c);return;}
        try{
            long now=System.currentTimeMillis();MementoNotificationStore store=new MementoNotificationStore(c);
            for(JSONObject item:eligible(c,true)){
                long at=item.getLong("at");if(at>now+1000)break;
                String key=item.getString("key"),cat=item.getString("category"),title=item.optString("title","Memento");
                if(!store.reserve(key,at,cat,title))continue;
                try{post(c,item,false);store.status(key,at,"posted");}catch(Exception e){store.status(key,at,"failed");}
            }
        }catch(Exception ignored){}finally{reconcile(c);}
    }
    private static PendingIntent open(Context c,String key,String route){
        Intent i=new Intent(c,MainActivity.class).setAction("nl.memento.personal.OPEN_INTEGRATION").setData(new Uri.Builder().scheme("memento").authority("notification").appendPath(key).appendPath(route).build()).putExtra("mementoRoute",route).putExtra("mementoKey",key).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(c,0,i,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
    }
    private static PendingIntent complete(Context c,JSONObject item){
        String key=item.optString("key");
        Intent i=new Intent(c,MementoNotificationReceiver.class).setAction(COMPLETE).setData(new Uri.Builder().scheme("memento").authority("complete").appendPath(key).build())
          .putExtra("key",key).putExtra("generation",item.optString("generation")).putExtra("target",item.optString("targetId")).putExtra("occurrence",item.optString("occurrence"));
        return PendingIntent.getBroadcast(c,0,i,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
    }
    static String route(String cat){
        switch(category(cat)){case "tasks":return "tasks";case "appointments":return "agenda";case "routines":return "checklists";case "checkin":return "quality";case "backup":return "backup";case "updates":return "updates";default:return "today";}
    }
    private static String channel(Context c,JSONObject prefs,String cat){
        String group=category(cat),sound=categoryPrefs(prefs,cat).optString("sound","default");
        boolean quiet="daily".equals(group)||"routines".equals(group)||"checkin".equals(group)||"backup".equals(group);
        if("default".equals(sound))sound=quiet?"silent":"android";
        boolean vibrate=categoryPrefs(prefs,cat).optBoolean("vibrate",!quiet);
        String id="memento_"+group+"_"+sound+"_"+(vibrate?"v":"n");
        NotificationManager n=(NotificationManager)c.getSystemService(Context.NOTIFICATION_SERVICE);
        if(Build.VERSION.SDK_INT>=26&&n.getNotificationChannel(id)==null){
            NotificationChannel ch=new NotificationChannel(id,label(group),("silent".equals(sound)?NotificationManager.IMPORTANCE_LOW:"appointments".equals(group)?NotificationManager.IMPORTANCE_HIGH:NotificationManager.IMPORTANCE_DEFAULT));
            Uri uri="silent".equals(sound)?null:"memento".equals(sound)?Uri.parse("android.resource://"+c.getPackageName()+"/"+R.raw.memento_notification):Settings.System.DEFAULT_NOTIFICATION_URI;
            ch.setSound(uri,new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION).build());ch.enableVibration(vibrate);n.createNotificationChannel(ch);
        }return id;
    }
    static void post(Context c,JSONObject item,boolean test) throws Exception{
        if(!permitted(c))throw new SecurityException("Notifications denied");
        String cat=item.optString("category"),key=item.optString("key"),title=item.optString("title","Memento");
        JSONObject prefs=new MementoNotificationStore(c).preferences();
        String id=channel(c,prefs,cat);NotificationManager n=(NotificationManager)c.getSystemService(Context.NOTIFICATION_SERVICE);
        Notification.Builder b=Build.VERSION.SDK_INT>=26?new Notification.Builder(c,id):new Notification.Builder(c);
        b.setSmallIcon(R.drawable.memento_notification_icon).setColor(0xffa6c5a5).setContentTitle(title).setContentText(test?"Zo ziet je Memento-melding eruit.":label(cat))
          .setStyle(new Notification.BigTextStyle().bigText(test?"Testnotificatie · "+label(cat):"missed".equals(cat)?item.optInt("count")+" geplande taken staan nog open.":label(cat)))
          .setAutoCancel(true).setOnlyAlertOnce(true).setVisibility(prefs.optBoolean("publicVisibility",true)?Notification.VISIBILITY_PUBLIC:Notification.VISIBILITY_PRIVATE)
          .setContentIntent(open(c,key,test?"notifications":route(cat))).setCategory(Notification.CATEGORY_REMINDER);
        if(Build.VERSION.SDK_INT<26){JSONObject cp=categoryPrefs(prefs,cat);String sound=cp.optString("sound","default");boolean quiet="daily".equals(cat)||"routines".equals(cat)||"checkin".equals(cat)||"backup".equals(cat);if("android".equals(sound)||"default".equals(sound)&&!quiet)b.setSound(Settings.System.DEFAULT_NOTIFICATION_URI);else if("memento".equals(sound))b.setSound(Uri.parse("android.resource://"+c.getPackageName()+"/"+R.raw.memento_notification));if(cp.optBoolean("vibrate",!quiet))b.setVibrate(new long[]{0,100});}
        if(!test){
            if("tasks".equals(cat)&&item.has("targetId"))b.addAction(new Notification.Action.Builder(0,"Afronden",complete(c,item)).build());
            if(!"updates".equals(cat)&&!"backup".equals(cat))b.addAction(new Notification.Action.Builder(0,"Uitstellen",open(c,key,"snooze")).build());
            b.addAction(new Notification.Action.Builder(0,"Openen",open(c,key,route(cat))).build());
        }
        n.notify(key,700,b.build());
    }
    static void test(Context c,String category) throws Exception{
        if(!java.util.Arrays.asList("daily","tasks","appointments","routines","checkin","backup","updates").contains(category))throw new IllegalArgumentException("Invalid category");
        JSONObject item=new JSONObject();item.put("key","test:"+UUID.randomUUID());item.put("category",category);item.put("title","Memento · Testnotificatie");post(c,item,true);
    }
    static void completeAction(Context c,Intent i) throws Exception{
        String key=i.getStringExtra("key"),generation=i.getStringExtra("generation"),target=i.getStringExtra("target"),occurrence=i.getStringExtra("occurrence");
        if(key==null||generation==null||target==null||occurrence==null)return;
        MementoIntegrationStore.get(c).enqueue("taskDone",target,occurrence,"","",generation);
        ((NotificationManager)c.getSystemService(Context.NOTIFICATION_SERVICE)).cancel(key,700);
        c.sendBroadcast(new Intent("nl.memento.personal.INTEGRATION_CHANGED").setPackage(c.getPackageName()));reconcile(c);
    }
    static void snooze(Context c,String key,long at) throws Exception{
        long now=System.currentTimeMillis();if(key==null||at<now+MIN||at>now+7*DAY)throw new IllegalArgumentException("Invalid snooze");
        JSONObject snapshot=MementoIntegrationStore.get(c).snapshot();if(!current(snapshot,now))throw new IllegalStateException("Projection expired");
        JSONArray reminders=snapshot.optJSONArray("reminders");JSONObject item=null;
        if(reminders!=null)for(int j=0;j<reminders.length();j++){JSONObject r=reminders.getJSONObject(j);if(key.equals(r.optString("key"))){item=r;break;}}
        if(item==null||at>=item.optLong("expiresAt",Long.MAX_VALUE)||at>snapshot.optLong("validUntil"))throw new IllegalArgumentException("Reminder no longer available");
        String cat=item.optString("category");if("updates".equals(cat)||"backup".equals(cat))throw new IllegalArgumentException("Reminder cannot be snoozed");
        new MementoNotificationStore(c).snooze(key,at);((NotificationManager)c.getSystemService(Context.NOTIFICATION_SERVICE)).cancel(key,700);reconcile(c);
    }
}
