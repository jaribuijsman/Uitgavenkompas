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
    static final String ALARM="nl.memento.personal.REMINDER_ALARM", COMPLETE="nl.memento.personal.REMINDER_COMPLETE", STEP="nl.memento.personal.REMINDER_STEP", SKIP="nl.memento.personal.REMINDER_SKIP";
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
            case "mindfulness":return "Mindfulness";
            default:return "Memento";
        }
    }
    private static JSONObject categoryPrefs(JSONObject prefs,String category){
        JSONObject all=prefs.optJSONObject("categories");JSONObject v=all==null?null:all.optJSONObject(category(category));return v==null?new JSONObject():v;
    }
    static boolean enabled(JSONObject prefs,String cat){return prefs.optBoolean("enabled")&&categoryPrefs(prefs,cat).optBoolean("enabled",true);}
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
    private static boolean targetCurrent(JSONObject snapshot,JSONObject item){
        String cat=item.optString("category"),target=item.optString("targetId"),occ=item.optString("occurrence");
        if(item.has("generation")&&!snapshot.optString("generation").equals(item.optString("generation")))return false;
        String list="tasks".equals(cat)?"tasks":"appointments".equals(cat)?"appointments":"routines".equals(cat)?(snapshot.has("notificationRoutines")?"notificationRoutines":"routines"):null;
        if(list!=null){
            JSONArray rows=snapshot.optJSONArray(list);if(rows==null)return false;
            for(int i=0;i<rows.length();i++){
                JSONObject row=rows.optJSONObject(i);if(row==null||!target.equals(row.optString("id"))||row.optBoolean("done"))continue;
                if("routines".equals(cat)){
                    if(!item.optString("day").equals(row.optString("day")))continue;
                    JSONArray steps=row.optJSONArray("steps");if(steps==null)return false;
                    for(int j=0;j<steps.length();j++)if(!steps.optJSONObject(j).optBoolean("done"))return true;
                    return false;
                }
                if(occ.equals(row.optString("occurrence")))return true;
            }return false;
        }
        if("checkin".equals(cat)&&!item.optBoolean("weekly")){JSONArray days=snapshot.optJSONArray("checkins");if(days!=null)for(int j=0;j<days.length();j++)if(item.optString("day").equals(days.optString(j)))return false;}
        if("missed".equals(cat)){
            JSONArray tasks=snapshot.optJSONArray("tasks");if(tasks!=null)for(int j=0;j<tasks.length();j++){JSONObject t=tasks.optJSONObject(j);if(t!=null&&!t.optBoolean("done")&&!t.isNull("time"))return true;}return false;
        }
        return true;
    }
    static List<JSONObject> eligible(Context c,boolean includeDue) throws Exception{
        List<JSONObject> out=new ArrayList<>();long now=System.currentTimeMillis();
        MementoIntegrationStore integration=MementoIntegrationStore.get(c);JSONObject snapshot=integration.snapshot();
        if(!current(snapshot,now))return out;
        MementoNotificationStore store=new MementoNotificationStore(c);JSONObject prefs=store.preferences();
        JSONArray rows=snapshot.optJSONArray("reminders");if(rows==null)return out;
        JSONObject snoozes=store.snoozes();JSONArray actions=integration.actions(true);
        java.util.LinkedHashMap<String,JSONObject> byKey=new java.util.LinkedHashMap<>();
        for(int i=0;i<rows.length();i++){JSONObject row=rows.optJSONObject(i);if(row!=null)byKey.put(row.optString("key"),row);}
        java.util.Iterator<String> keys=snoozes.keys();
        while(keys.hasNext()){String k=keys.next();if(!byKey.containsKey(k)){JSONObject last=store.lastItem(k);if(last!=null&&targetCurrent(snapshot,last))byKey.put(k,last);}}
        for(JSONObject row:byKey.values()){
            String key=row.optString("key"),cat=row.optString("category");long original=row.optLong("at",0),at=snoozes.optLong(key,original);
            if(key.isEmpty()||key.length()>1200||!enabled(prefs,cat)||pending(actions,row)||("routines".equals(cat)&&!targetCurrent(snapshot,row))||at<=0||at>snapshot.optLong("validUntil")||at>=row.optLong("expiresAt",Long.MAX_VALUE))continue;
            if(store.reserved(key,at)||store.seenBefore(key)&&!snoozes.has(key))continue;
            if(at<now-(("appointments".equals(cat)||"tasks".equals(cat))?2*60*MIN:"mindfulness".equals(cat)?30*MIN:4*60*MIN))continue;
            if("routines".equals(cat)&&row.optBoolean("extra")&&routineProgress(snapshot,row,actions)[0]>=routineProgress(snapshot,row,actions)[1])continue;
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
                try{store.rememberItem(item);post(c,item,false);store.status(key,at,"posted");}catch(Exception e){store.status(key,at,"failed");}
            }
        }catch(Exception ignored){}finally{reconcile(c);}
    }
    static void refreshActiveRoutines(Context c){
        if(!permitted(c))return;
        try{
            JSONObject snapshot=MementoIntegrationStore.get(c).snapshot();NotificationManager n=c.getSystemService(NotificationManager.class);MementoNotificationStore store=new MementoNotificationStore(c);
            if(n==null||Build.VERSION.SDK_INT<23)return;
            for(android.service.notification.StatusBarNotification active:n.getActiveNotifications()){
                String key=active.getTag();if(key==null||!key.startsWith("routine:"))continue;
                JSONObject item=store.lastItem(key);
                if(item==null||!current(snapshot,System.currentTimeMillis())||!snapshot.optString("generation").equals(item.optString("generation"))||!enabled(store.preferences(),"routines")||routine(snapshot,item)==null){n.cancel(key,700);continue;}
                item.put("refresh",true);post(c,item,false);
            }
        }catch(Exception ignored){}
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
    private static PendingIntent step(Context c,JSONObject item,JSONObject s){
        String key=item.optString("key"),step=s.optString("id");
        Intent i=new Intent(c,MementoNotificationReceiver.class).setAction(STEP).setData(new Uri.Builder().scheme("memento").authority("routine-step").appendPath(key).appendPath(step).build()).putExtra("key",key).putExtra("generation",item.optString("generation")).putExtra("target",item.optString("targetId")).putExtra("occurrence",item.optString("occurrence")).putExtra("day",item.optString("cycleDay")).putExtra("step",step);
        return PendingIntent.getBroadcast(c,0,i,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
    }
    private static PendingIntent skip(Context c,JSONObject item){
        String key=item.optString("key");
        Intent i=new Intent(c,MementoNotificationReceiver.class).setAction(SKIP).setData(new Uri.Builder().scheme("memento").authority("skip").appendPath(key).build()).putExtra("key",key);
        return PendingIntent.getBroadcast(c,0,i,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
    }
    private static JSONObject routine(JSONObject snapshot,JSONObject item){
        if(snapshot==null)return null;JSONArray a=snapshot.optJSONArray("notificationRoutines");if(a==null)a=snapshot.optJSONArray("routines");if(a==null)return null;
        for(int i=0;i<a.length();i++){JSONObject r=a.optJSONObject(i);if(r!=null&&item.optString("targetId").equals(r.optString("id"))&&item.optString("day").equals(r.optString("day"))&&item.optString("occurrence").equals(r.optString("occurrence")))return r;}return null;
    }
    private static boolean stepDone(JSONObject item,JSONObject s,JSONArray actions){
        if(s.optBoolean("done"))return true;
        for(int i=0;i<actions.length();i++){JSONObject a=actions.optJSONObject(i);if(a!=null&&"pending".equals(a.optString("status"))&&item.optString("targetId").equals(a.optString("target"))&&item.optString("occurrence").equals(a.optString("occurrence"))&&s.optString("id").equals(a.optString("step")))return true;}return false;
    }
    private static int[] routineProgress(JSONObject snapshot,JSONObject item,JSONArray actions){
        JSONObject r=routine(snapshot,item);JSONArray steps=r==null?null:r.optJSONArray("steps");int done=0,total=steps==null?0:steps.length();
        for(int i=0;i<total;i++)if(stepDone(item,steps.optJSONObject(i),actions))done++;
        return new int[]{done,total};
    }
    private static String displayKey(JSONObject item){return item.optBoolean("extra")?item.optString("primaryKey",item.optString("key")):item.optString("key");}
    private static void routineView(Context c,Notification.Builder b,JSONObject item,JSONObject snapshot,JSONArray actions,boolean update) throws Exception{
        JSONObject routine=routine(snapshot,item);if(routine==null)return;
        JSONArray steps=routine.getJSONArray("steps");int[] count=routineProgress(snapshot,item,actions);
        boolean finished=count[1]>0&&count[0]==count[1];String title=finished?"Goed gedaan!":item.optString("title");
        boolean hasPending=false;for(int j=0;j<steps.length();j++)if(!steps.getJSONObject(j).optBoolean("done")&&stepDone(item,steps.getJSONObject(j),actions))hasPending=true;
        String status=count[0]+" van "+count[1]+" afgerond"+(hasPending?" · ↻":"");
        b.setContentTitle(title).setContentText(status).setOnlyAlertOnce(!item.optBoolean("extra")||update).setProgress(count[1],count[0],false).setAutoCancel(finished);
        if(update||finished)b.setDefaults(0).setSound(null).setVibrate(null);
        android.widget.RemoteViews big=new android.widget.RemoteViews(c.getPackageName(),R.layout.memento_notification_checklist);
        big.setTextViewText(R.id.mnc_title,title);big.setTextViewText(R.id.mnc_status,status);
        int[] ids={R.id.mnc_step0,R.id.mnc_step1,R.id.mnc_step2,R.id.mnc_step3};
        int n=0;
        for(int j=0;j<steps.length()&&n<ids.length;j++){
            JSONObject s=steps.getJSONObject(j);if(stepDone(item,s,actions))continue;
            int id=ids[n++];big.setViewVisibility(id,android.view.View.VISIBLE);big.setTextViewText(id,"○  "+s.optString("title"));big.setOnClickPendingIntent(id,step(c,item,s));
        }
        for(int j=n;j<ids.length;j++)big.setViewVisibility(ids[j],android.view.View.GONE);
        big.setTextViewText(R.id.mnc_open,finished?"Bekijk checklist":count[1]-count[0]>n?"Open alle onderdelen":"Open checklist");
        big.setOnClickPendingIntent(R.id.mnc_open,open(c,item.optString("key"),"checklists"));
        if(Build.VERSION.SDK_INT>=24)b.setCustomBigContentView(big).setStyle(new Notification.DecoratedCustomViewStyle());
    }
    static String route(String cat){
        switch(category(cat)){case "tasks":return "tasks";case "appointments":return "agenda";case "routines":return "checklists";case "checkin":return "quality";case "mindfulness":return "mindfulness";case "backup":return "backup";case "updates":return "updates";default:return "today";}
    }
    private static String channel(Context c,JSONObject prefs,String cat,boolean important){
        String group=category(cat),sound=categoryPrefs(prefs,cat).optString("sound","default");
        boolean quiet="daily".equals(group)||"checkin".equals(group)||"backup".equals(group);
        if("default".equals(sound))sound="mindfulness".equals(group)?"forest":important||"appointments".equals(group)?"prism":"tasks".equals(group)||"routines".equals(group)?"cashmere":quiet?"silent":"android";
        boolean vibrate=categoryPrefs(prefs,cat).optBoolean("vibrate",!quiet);
        String id="memento_"+group+"_"+sound+"_"+(vibrate?"v":"n")+(important?"_priority":"");
        NotificationManager n=(NotificationManager)c.getSystemService(Context.NOTIFICATION_SERVICE);
        if(Build.VERSION.SDK_INT>=26&&n.getNotificationChannel(id)==null){
            NotificationChannel ch=new NotificationChannel(id,label(group)+(important?" · Belangrijk":""),("silent".equals(sound)?NotificationManager.IMPORTANCE_LOW:important||"appointments".equals(group)?NotificationManager.IMPORTANCE_HIGH:NotificationManager.IMPORTANCE_DEFAULT));
            Uri uri=soundUri(c,sound);
            ch.setSound(uri,new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION).build());ch.enableVibration(vibrate);n.createNotificationChannel(ch);
        }return id;
    }
    static Uri soundUri(Context c,String sound){
        String res;switch(sound){case "silent":return null;case "cashmere":res="memento_cashmere";break;case "prism":res="memento_prism";break;case "forest":res="memento_forest";break;case "memento":res="memento_notification";break;default:return Settings.System.DEFAULT_NOTIFICATION_URI;}
        return Uri.parse("android.resource://"+c.getPackageName()+"/raw/"+res);
    }
    private static int accent(String cat,JSONObject item){
        if(item.optBoolean("important"))return 0xffefc17d;
        switch(category(cat)){case "appointments":return item.optInt("leadMinutes",30)<=5?0xffefc17d:0xff82a9e3;case "routines":return 0xffb5a0dc;case "daily":return 0xffe5c779;case "checkin":return 0xffdb9eae;case "backup":return item.optInt("stage",7)>=14?0xffefc17d:0xffa6b8ca;case "updates":return 0xffa6b8ca;case "mindfulness":return 0xffa2cbbd;default:return 0xffa6c5a5;}
    }
    static void post(Context c,JSONObject item,boolean test) throws Exception{
        if(!permitted(c))throw new SecurityException("Notifications denied");
        String cat=item.optString("category"),key=item.optString("key"),title=item.optString("title","Memento");
        JSONObject prefs=new MementoNotificationStore(c).preferences();
        String destination="checkin".equals(cat)&&!item.optBoolean("weekly")?"quickcheckin":route(cat);
        String id=channel(c,prefs,cat,item.optBoolean("important"));NotificationManager n=(NotificationManager)c.getSystemService(Context.NOTIFICATION_SERVICE);
        Notification.Builder b=Build.VERSION.SDK_INT>=26?new Notification.Builder(c,id):new Notification.Builder(c);
        String description=test?"Zo ziet je Memento-melding eruit.":"missed".equals(cat)?item.optInt("count")+" geplande taken staan nog open.":item.optString("summary",label(cat));
        if(!test&&"daily".equals(cat)&&!item.optBoolean("evening")){String weather=MementoWeather.label(c,prefs,item.optString("day"));if(!weather.isEmpty())description+="\n"+weather;}
        b.setSmallIcon(R.drawable.memento_notification_icon).setColor(accent(cat,item)).setContentTitle(title).setContentText(description)
          .setStyle(new Notification.BigTextStyle().bigText(description))
          .setAutoCancel(true).setOnlyAlertOnce(true).setVisibility(prefs.optBoolean("publicVisibility",true)?Notification.VISIBILITY_PUBLIC:Notification.VISIBILITY_PRIVATE)
          .setContentIntent(open(c,key,test?"notifications":destination)).setCategory(Notification.CATEGORY_REMINDER);
        if(Build.VERSION.SDK_INT<26){JSONObject cp=categoryPrefs(prefs,cat);String sound=cp.optString("sound","default");boolean quiet="daily".equals(cat)||"checkin".equals(cat)||"backup".equals(cat);if("default".equals(sound))sound="mindfulness".equals(cat)?"forest":item.optBoolean("important")||"appointments".equals(cat)?"prism":"tasks".equals(cat)||"routines".equals(cat)?"cashmere":quiet?"silent":"android";b.setSound(soundUri(c,sound));if(cp.optBoolean("vibrate",!quiet))b.setVibrate(new long[]{0,100});}
        if(!test){
            if("tasks".equals(cat)&&item.has("targetId")){Notification.Action.Builder done=new Notification.Action.Builder(0,"Afronden",complete(c,item));if(Build.VERSION.SDK_INT>=31)done.setAuthenticationRequired(true);b.addAction(done.build());}
            if(!"updates".equals(cat)&&!"backup".equals(cat))b.addAction(new Notification.Action.Builder(0,"Uitstellen",open(c,key,"snooze")).build());
            if("mindfulness".equals(cat)||"checkin".equals(cat))b.addAction(new Notification.Action.Builder(0,"Overslaan",skip(c,item)).build());
            if("appointments".equals(cat)&&!item.optString("location").isEmpty()){
                Intent routeIntent=new Intent(Intent.ACTION_VIEW,Uri.parse("geo:0,0?q="+Uri.encode(item.optString("location"))));
                PendingIntent map=PendingIntent.getActivity(c,key.hashCode(),routeIntent,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);b.addAction(new Notification.Action.Builder(0,"Route",map).build());
            }else if("appointments".equals(cat)&&item.optString("url").startsWith("https://")){
                Intent event=new Intent(Intent.ACTION_VIEW,Uri.parse(item.optString("url")));PendingIntent link=PendingIntent.getActivity(c,key.hashCode(),event,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);b.addAction(new Notification.Action.Builder(0,"Agenda",link).build());
            }
            b.addAction(new Notification.Action.Builder(0,"mindfulness".equals(cat)?"Start meditatie":"checkin".equals(cat)&&!item.optBoolean("weekly")?"Check-in":"Openen",open(c,key,destination)).build());
        }
        if(!test&&"routines".equals(cat)){JSONObject snapshot=MementoIntegrationStore.get(c).snapshot();routineView(c,b,item,snapshot,MementoIntegrationStore.get(c).actions(true),item.optBoolean("refresh"));}
        if(!prefs.optBoolean("publicVisibility",true)){Notification.Builder redacted=Build.VERSION.SDK_INT>=26?new Notification.Builder(c,id):new Notification.Builder(c);b.setPublicVersion(redacted.setSmallIcon(R.drawable.memento_notification_icon).setContentTitle("Memento").setContentText("Nieuwe herinnering").build());}
        n.notify(displayKey(item),700,b.build());
    }
    static void test(Context c,String category) throws Exception{
        if(!java.util.Arrays.asList("daily","tasks","appointments","routines","checkin","backup","updates","mindfulness").contains(category))throw new IllegalArgumentException("Invalid category");
        JSONObject item=new JSONObject();item.put("key","test:"+UUID.randomUUID());item.put("category",category);item.put("title","Memento · Testnotificatie");post(c,item,true);
    }
    static void completeAction(Context c,Intent i) throws Exception{
        String key=i.getStringExtra("key"),generation=i.getStringExtra("generation"),target=i.getStringExtra("target"),occurrence=i.getStringExtra("occurrence");
        if(key==null||generation==null||target==null||occurrence==null)return;
        MementoIntegrationStore.get(c).enqueue("taskDone",target,occurrence,"","",generation);
        ((NotificationManager)c.getSystemService(Context.NOTIFICATION_SERVICE)).cancel(key,700);
        c.sendBroadcast(new Intent("nl.memento.personal.INTEGRATION_CHANGED").setPackage(c.getPackageName()));MementoWidgetProvider.refreshAll(c);reconcile(c);
    }
    static void stepAction(Context c,Intent i) throws Exception{
        String key=i.getStringExtra("key");if(key==null)return;
        MementoNotificationStore store=new MementoNotificationStore(c);JSONObject item=store.lastItem(key);
        if(item==null||!"routines".equals(item.optString("category"))||System.currentTimeMillis()>=item.optLong("expiresAt",0))return;
        if(!item.optString("generation").equals(i.getStringExtra("generation"))||!item.optString("targetId").equals(i.getStringExtra("target"))||!item.optString("occurrence").equals(i.getStringExtra("occurrence"))||!item.optString("cycleDay").equals(i.getStringExtra("day")))return;
        MementoIntegrationStore.get(c).enqueue("stepDone",i.getStringExtra("target"),i.getStringExtra("occurrence"),i.getStringExtra("step"),i.getStringExtra("day"),i.getStringExtra("generation"));
        item.put("refresh",true);post(c,item,false);c.sendBroadcast(new Intent("nl.memento.personal.INTEGRATION_CHANGED").setPackage(c.getPackageName()));MementoWidgetProvider.refreshAll(c);reconcile(c);
    }
    static void skipAction(Context c,Intent i) throws Exception{
        String key=i.getStringExtra("key");if(key==null)return;MementoNotificationStore store=new MementoNotificationStore(c);JSONObject item=store.lastItem(key);
        if(item==null||!java.util.Arrays.asList("mindfulness","checkin").contains(item.optString("category")))return;
        store.clearSnooze(key);store.read(key);((NotificationManager)c.getSystemService(Context.NOTIFICATION_SERVICE)).cancel(key,700);reconcile(c);
    }
    static void snooze(Context c,String key,long at) throws Exception{
        long now=System.currentTimeMillis();if(key==null||at<now+MIN||at>now+7*DAY)throw new IllegalArgumentException("Invalid snooze");
        JSONObject snapshot=MementoIntegrationStore.get(c).snapshot();if(!current(snapshot,now))throw new IllegalStateException("Projection expired");
        JSONArray reminders=snapshot.optJSONArray("reminders");JSONObject item=null;
        if(reminders!=null)for(int j=0;j<reminders.length();j++){JSONObject r=reminders.getJSONObject(j);if(key.equals(r.optString("key"))){item=r;break;}}
        MementoNotificationStore store=new MementoNotificationStore(c);
        if(item==null)item=store.lastItem(key);
        if(item==null||!targetCurrent(snapshot,item)||at>=item.optLong("snoozeUntil",item.optLong("expiresAt",Long.MAX_VALUE))||at>snapshot.optLong("validUntil"))throw new IllegalArgumentException("Reminder no longer available");
        String cat=item.optString("category");if("updates".equals(cat)||"backup".equals(cat))throw new IllegalArgumentException("Reminder cannot be snoozed");
        if("mindfulness".equals(cat)){
            JSONObject mind=categoryPrefs(store.preferences(),cat);long duration=item.optInt("durationMinutes",5)*MIN;
            if(mind.optBoolean("smart",true)){
                JSONArray busy=snapshot.optJSONArray("busyPeriods");if(busy!=null)for(int j=0;j<busy.length();j++){JSONObject p=busy.getJSONObject(j);if(at<p.optLong("endAt")&&at+duration>p.optLong("startAt"))throw new IllegalArgumentException("Busy period");}
                JSONArray events=snapshot.optJSONArray("appointments");if(events!=null)for(int j=0;j<events.length();j++){JSONObject p=events.getJSONObject(j);long start=p.optLong("at"),end=p.optLong("endAt",start+30*MIN);if(!p.optBoolean("allDay")&&!p.optBoolean("done")&&at<end&&at+duration>start)throw new IllegalArgumentException("Appointment conflict");}
            }
            item.put("expiresAt",Math.min(item.optLong("snoozeUntil",Long.MAX_VALUE),at+30*MIN));
        }
        item.put("generation",snapshot.getString("generation"));store.rememberItem(item);store.snooze(key,at);((NotificationManager)c.getSystemService(Context.NOTIFICATION_SERVICE)).cancel(key,700);reconcile(c);
    }
}
