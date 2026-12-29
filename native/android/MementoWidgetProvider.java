package nl.memento.personal;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.appwidget.AppWidgetProviderInfo;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.widget.RemoteViews;
import org.json.JSONArray;
import org.json.JSONObject;
import java.text.NumberFormat;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.Comparator;
import java.util.Date;
import java.util.List;
import java.util.Locale;
import java.util.TimeZone;

public abstract class MementoWidgetProvider extends AppWidgetProvider {
    public static class Day extends MementoWidgetProvider{String type(){return "day";}}
    public static class Agenda extends MementoWidgetProvider{String type(){return "agenda";}}
    public static class Quick extends MementoWidgetProvider{String type(){return "quick";}}
    public static class Quality extends MementoWidgetProvider{String type(){return "quality";}}
    public static class Finance extends MementoWidgetProvider{String type(){return "finance";}}
    public static class Routines extends MementoWidgetProvider{String type(){return "routines";}}
    private static final String CHECK="nl.memento.personal.WIDGET_CHECK",NAV="nl.memento.personal.WIDGET_NAV";
    private static final int[] ROWS={R.id.mw_row0,R.id.mw_row1,R.id.mw_row2,R.id.mw_row3,R.id.mw_row4};
    private static final int[] TITLES={R.id.mw_row_title0,R.id.mw_row_title1,R.id.mw_row_title2,R.id.mw_row_title3,R.id.mw_row_title4};
    private static final int[] SUBS={R.id.mw_row_sub0,R.id.mw_row_sub1,R.id.mw_row_sub2,R.id.mw_row_sub3,R.id.mw_row_sub4};
    private static final int[] CHECKS={R.id.mw_check0,R.id.mw_check1,R.id.mw_check2,R.id.mw_check3,R.id.mw_check4};
    abstract String type();
    static SharedPreferences prefs(Context c){return c.getSharedPreferences("memento_widget_prefs_v1",Context.MODE_PRIVATE);}
    static String key(int id,String name){return "w"+id+"_"+name;}
    static String title(String type){switch(type){case "day":return "Mijn dag";case "agenda":return "Taken & agenda";case "quick":return "Snelle invoer";case "quality":return "Levenskwaliteit";case "finance":return "Financiën";default:return "Zelfzorg & routines";}}
    static String typeFor(AppWidgetProviderInfo info){
        if(info==null)return null;String n=info.provider.getClassName();
        if(n.endsWith("$Day"))return "day";if(n.endsWith("$Agenda"))return "agenda";if(n.endsWith("$Quick"))return "quick";if(n.endsWith("$Quality"))return "quality";if(n.endsWith("$Finance"))return "finance";if(n.endsWith("$Routines"))return "routines";return null;
    }
    static boolean owned(Context c,int id){
        AppWidgetProviderInfo info=AppWidgetManager.getInstance(c).getAppWidgetInfo(id);return info!=null&&c.getPackageName().equals(info.provider.getPackageName())&&typeFor(info)!=null;
    }
    static void refreshAll(Context c){
        AppWidgetManager manager=AppWidgetManager.getInstance(c);
        for(Class<?> cls:new Class<?>[]{Day.class,Agenda.class,Quick.class,Quality.class,Finance.class,Routines.class}){
            for(int id:manager.getAppWidgetIds(new ComponentName(c,cls)))render(c,id);
        }
    }
    @Override public void onUpdate(Context c,AppWidgetManager manager,int[] ids){for(int id:ids)render(c,id);}
    @Override public void onAppWidgetOptionsChanged(Context c,AppWidgetManager manager,int id,Bundle options){render(c,id);}
    @Override public void onDeleted(Context c,int[] ids){
        SharedPreferences.Editor editor=prefs(c).edit();for(int id:ids)for(String name:new String[]{"theme","alpha","private","rows","offset","routine","scope","score","quickStyle"})editor.remove(key(id,name));editor.apply();MementoMaintenanceWorker.ensure(c);
    }
    @Override public void onEnabled(Context c){MementoMaintenanceWorker.ensure(c);}
    @Override public void onReceive(Context c,Intent i){
        String action=i.getAction();
        if(CHECK.equals(action)||NAV.equals(action)){
            int id=i.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID,-1);if(!owned(c,id))return;
            try{
                if(NAV.equals(action)){int offset=prefs(c).getInt(key(id,"offset"),0)+i.getIntExtra("delta",0);prefs(c).edit().putInt(key(id,"offset"),Math.max(-7,Math.min(7,offset))).apply();render(c,id);}
                else{
                    MementoIntegrationStore.get(c).enqueue(i.getStringExtra("kind"),i.getStringExtra("target"),i.getStringExtra("occurrence"),i.getStringExtra("step"),i.getStringExtra("day"),i.getStringExtra("generation"));
                    c.sendBroadcast(new Intent("nl.memento.personal.INTEGRATION_CHANGED").setPackage(c.getPackageName()));MementoNotificationScheduler.reconcile(c);refreshAll(c);
                }
            }catch(Exception e){render(c,id);}
            return;
        }
        super.onReceive(c,i);
    }
    private static String date(int offset){Calendar cal=Calendar.getInstance();cal.add(Calendar.DATE,offset);return new SimpleDateFormat("yyyy-MM-dd",Locale.ROOT).format(cal.getTime());}
    private static String dayLabel(String d){try{return new SimpleDateFormat("EEE d MMM",Locale.forLanguageTag("nl-NL")).format(new SimpleDateFormat("yyyy-MM-dd",Locale.ROOT).parse(d));}catch(Exception e){return d;}}
    private static String time(long at){return new SimpleDateFormat("HH:mm",Locale.ROOT).format(new Date(at));}
    private static String localDay(long at){return new SimpleDateFormat("yyyy-MM-dd",Locale.ROOT).format(new Date(at));}
    private static PendingIntent open(Context c,int widgetId,String route,String target){
        Uri data=new Uri.Builder().scheme("memento").authority("widget").appendPath(String.valueOf(widgetId)).appendPath(route).appendPath(target==null?"":target).build();
        Intent i=new Intent(c,MainActivity.class).setAction("nl.memento.personal.OPEN_INTEGRATION").setData(data).putExtra("mementoRoute",route).putExtra("mementoTarget",target).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(c,0,i,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
    }
    private static PendingIntent settings(Context c,int id){
        Intent i=new Intent(c,MementoWidgetConfigActivity.class).setData(Uri.parse("memento://widget-config/"+id)).putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID,id);
        return PendingIntent.getActivity(c,id,i,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
    }
    private static PendingIntent nav(Context c,int id,Class<?> cls,int delta){
        Intent i=new Intent(c,cls).setAction(NAV).setData(Uri.parse("memento://widget-nav/"+id+"/"+delta)).putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID,id).putExtra("delta",delta);
        return PendingIntent.getBroadcast(c,0,i,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
    }
    private static PendingIntent command(Context c,int id,Class<?> cls,JSONObject snapshot,String kind,String target,String occurrence,String step,String day){
        Uri data=new Uri.Builder().scheme("memento").authority("widget-check").appendPath(String.valueOf(id)).appendPath(kind).appendPath(target).appendPath(occurrence).appendPath(step).build();
        Intent i=new Intent(c,cls).setAction(CHECK).setData(data).putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID,id).putExtra("kind",kind).putExtra("target",target).putExtra("occurrence",occurrence).putExtra("step",step).putExtra("day",day).putExtra("generation",snapshot.optString("generation"));
        return PendingIntent.getBroadcast(c,0,i,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
    }
    private static Class<?> provider(String t){switch(t){case "day":return Day.class;case "agenda":return Agenda.class;case "quick":return Quick.class;case "quality":return Quality.class;case "finance":return Finance.class;default:return Routines.class;}}
    private static int[] colors(Context c,String theme,int alpha){
        int bg=0xff141817,fg=0xfff0f3f0,accent=0xffb0d1aa,muted=0xffaab8ae;
        if("glass".equals(theme))bg=0xff35483e;
        if("material".equals(theme)){
            if(Build.VERSION.SDK_INT>=31){boolean dark=(c.getResources().getConfiguration().uiMode&Configuration.UI_MODE_NIGHT_MASK)==Configuration.UI_MODE_NIGHT_YES;
                bg=c.getColor(dark?android.R.color.system_neutral1_900:android.R.color.system_neutral1_50);fg=c.getColor(dark?android.R.color.system_neutral1_50:android.R.color.system_neutral1_900);accent=c.getColor(dark?android.R.color.system_accent1_100:android.R.color.system_accent1_600);muted=c.getColor(dark?android.R.color.system_neutral2_200:android.R.color.system_neutral2_700);
            }else{bg=0xffdce4f6;fg=0xff1c2840;accent=0xff395b9b;muted=0xff4e607e;}
        }
        bg=(Math.round(Math.max(60,Math.min(100,alpha))*2.55f)<<24)|(bg&0xffffff);return new int[]{bg,fg,accent,muted};
    }
    private static boolean current(JSONObject s){return s!=null&&s.optLong("validUntil")>System.currentTimeMillis()&&s.optString("zone").equals(TimeZone.getDefault().getID());}
    private static List<JSONObject> rows(JSONArray a){List<JSONObject> out=new ArrayList<>();if(a!=null)for(int i=0;i<a.length();i++){JSONObject x=a.optJSONObject(i);if(x!=null)out.add(x);}return out;}
    private static int checkinScale(JSONObject scales,String metric){
        String scale=scales==null?"":scales.optString(metric);
        return "ritual-ordinal-5".equals(scale)||"legacy-5".equals(scale)?5:10;
    }
    private static String opt(JSONObject o,String k){return o.isNull(k)?"":o.optString(k,"");}
    private static boolean pending(JSONArray actions,String target,String occurrence,String step){
        for(JSONObject a:rows(actions))if("pending".equals(a.optString("status"))&&target.equals(a.optString("target"))&&occurrence.equals(a.optString("occurrence"))&&step.equals(a.optString("step","")))return true;
        return false;
    }
    private static void text(RemoteViews v,int id,String s,int color){v.setTextViewText(id,s);v.setTextColor(id,color);}
    private static void row(RemoteViews v,int index,String title,String sub,String check,int[] palette,PendingIntent open,PendingIntent action){
        if(index<0||index>=ROWS.length)return;v.setViewVisibility(ROWS[index],View.VISIBLE);text(v,TITLES[index],title,palette[1]);text(v,SUBS[index],sub,palette[3]);v.setViewVisibility(SUBS[index],sub.isEmpty()?View.GONE:View.VISIBLE);
        if(open!=null)v.setOnClickPendingIntent(TITLES[index],open);
        if(check!=null){v.setViewVisibility(CHECKS[index],View.VISIBLE);text(v,CHECKS[index],check,palette[2]);if(action!=null)v.setOnClickPendingIntent(CHECKS[index],action);}
    }
    private static void progress(RemoteViews v,int n){v.setViewVisibility(R.id.mw_progress,View.VISIBLE);v.setProgressBar(R.id.mw_progress,100,Math.max(0,Math.min(100,n)),false);}
    static void render(Context c,int id){
        AppWidgetManager manager=AppWidgetManager.getInstance(c);AppWidgetProviderInfo info=manager.getAppWidgetInfo(id);String type=typeFor(info);if(type==null||!owned(c,id))return;
        SharedPreferences p=prefs(c);String theme=p.getString(key(id,"theme"),"dark");int alpha=p.getInt(key(id,"alpha"),"glass".equals(theme)?80:100);int[] palette=colors(c,theme,alpha);
        Bundle size=manager.getAppWidgetOptions(id);int width=size.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH,110),height=size.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT,110);
        boolean quick="quick".equals(type);
        RemoteViews v=new RemoteViews(c.getPackageName(),quick?(width>=220?R.layout.memento_widget_quick_wide:R.layout.memento_widget_quick):(height<196?R.layout.memento_widget_compact:R.layout.memento_widget));
        if(quick){
            String style=p.getString(key(id,"quickStyle"),"soft");
            int bg="transparent".equals(style)?R.drawable.mw_quick_transparent:"dark".equals(style)?R.drawable.mw_quick_dark:R.drawable.mw_quick_soft;
            v.setInt(android.R.id.background,"setBackgroundResource",bg);
            int[] ids={R.id.mw_new_task,R.id.mw_new_appointment,R.id.mw_new_note,R.id.mw_new_expense};String[] routes={"newtask","newappointment","newnote","newexpense"};
            for(int i=0;i<ids.length;i++)v.setOnClickPendingIntent(ids[i],open(c,id,routes[i],null));
            manager.updateAppWidget(id,v);return;
        }
        if(Build.VERSION.SDK_INT>=31)v.setColorStateList(android.R.id.background,"setBackgroundTintList",android.content.res.ColorStateList.valueOf(palette[0]));else v.setInt(android.R.id.background,"setBackgroundColor",palette[0]);
        String route="day".equals(type)?"today":"agenda".equals(type)?"agenda":"routines".equals(type)?"checklists":type;
        text(v,R.id.mw_header,title(type),palette[2]);v.setTextColor(R.id.mw_settings,palette[2]);v.setOnClickPendingIntent(R.id.mw_settings,settings(c,id));text(v,R.id.mw_open,"Openen",palette[2]);v.setOnClickPendingIntent(R.id.mw_open,open(c,id,route,null));
        for(int x:ROWS)v.setViewVisibility(x,View.GONE);for(int x:CHECKS)v.setViewVisibility(x,View.GONE);
        v.setViewVisibility(R.id.mw_progress,View.GONE);v.setViewVisibility(R.id.mw_prev,View.GONE);v.setViewVisibility(R.id.mw_next,View.GONE);v.setViewVisibility(R.id.mw_footer,height>=240?View.VISIBLE:View.GONE);
        int limit=Math.min(p.getInt(key(id,"rows"),5),height>=310?5:height>=275?4:height>=240?3:height>=196?2:height>=158?1:0);
        if(height<145)v.setViewVisibility(R.id.mw_footer,View.GONE);
        try{
            JSONObject s=MementoIntegrationStore.get(c).snapshot();JSONArray actions=MementoIntegrationStore.get(c).actions(false);
            if(!current(s)){text(v,R.id.mw_primary,"Open Memento",palette[1]);text(v,R.id.mw_secondary,"Gegevens verversen",palette[3]);manager.updateAppWidget(id,v);return;}
            if(p.getBoolean(key(id,"private"),false)){text(v,R.id.mw_primary,"Afgeschermd",palette[1]);text(v,R.id.mw_secondary,"Open Memento voor details",palette[3]);manager.updateAppWidget(id,v);return;}
            text(v,R.id.mw_footer,"Bijgewerkt "+dayLabel(s.optString("day"))+" · "+time(s.optLong("generatedAt")),palette[3]);
            if("day".equals(type)||"agenda".equals(type)){
                String d=date("agenda".equals(type)?p.getInt(key(id,"offset"),0):0);text(v,R.id.mw_primary,dayLabel(d),palette[1]);
                List<JSONObject> tasks=new ArrayList<>(),events=new ArrayList<>();int total=0,done=0;
                for(JSONObject t:rows(s.optJSONArray("tasks"))){
                    String day=opt(t,"displayDay");if(day.isEmpty())day=opt(t,"slotDate");if(day.isEmpty())day=opt(t,"date");
                    if(!d.equals(day))continue;total++;if(t.optBoolean("done"))done++;else{if(pending(actions,t.optString("id"),t.optString("occurrence"),""))done++;tasks.add(t);}
                }
                for(JSONObject a:rows(s.optJSONArray("appointments")))if(d.equals(localDay(a.optLong("at")))&&!a.optBoolean("done"))events.add(a);
                text(v,R.id.mw_secondary,done+"/"+total+" taken · "+events.size()+" afspraken",palette[3]);if(total>0&&height>=145&&"day".equals(type))progress(v,100*done/total);
                if("agenda".equals(type)){v.setViewVisibility(R.id.mw_prev,View.VISIBLE);v.setViewVisibility(R.id.mw_next,View.VISIBLE);text(v,R.id.mw_prev,"‹",palette[2]);text(v,R.id.mw_next,"›",palette[2]);v.setOnClickPendingIntent(R.id.mw_prev,nav(c,id,provider(type),-1));v.setOnClickPendingIntent(R.id.mw_next,nav(c,id,provider(type),1));}
                List<JSONObject> combined=new ArrayList<>();for(JSONObject t:tasks){JSONObject copy=new JSONObject(t.toString());copy.put("sort",opt(t,"time").isEmpty()?"99:99":opt(t,"time"));copy.put("widgetKind","task");combined.add(copy);}for(JSONObject a:events){JSONObject copy=new JSONObject(a.toString());copy.put("sort",a.optBoolean("allDay")?"00:00":time(a.optLong("at")));copy.put("widgetKind","appointment");combined.add(copy);}
                combined.sort(Comparator.comparing(x->x.optString("sort")));int n=0;
                for(JSONObject x:combined){if(n>=limit)break;boolean task="task".equals(x.optString("widgetKind"));String target=x.optString("id"),occ=x.optString("occurrence");boolean waiting=task&&pending(actions,target,occ,"");
                    String sub=task?(opt(x,"time").isEmpty()?"Zonder tijd":opt(x,"time")):x.optBoolean("allDay")?"Hele dag":time(x.optLong("at"));if(task&&x.optBoolean("priority"))sub="Belangrijk · "+sub;if(waiting)sub+=" · ↻";else if(task&&!opt(x,"time").isEmpty()&&d.equals(date(0))&&opt(x,"time").compareTo(time(System.currentTimeMillis()))<0)sub="Verstreken · "+sub;
                    int[] rowPalette=palette.clone();if(!task)rowPalette[3]=0xff82a9e3;else if(x.optBoolean("priority"))rowPalette[3]=0xffefc17d;
                    row(v,n++,x.optString("title"),sub,task?(waiting?"✓":"○"):null,rowPalette,open(c,id,task?"tasks":"agenda",target),task&&!waiting&&x.optBoolean("actionable")?command(c,id,provider(type),s,"taskDone",target,occ,"",""):null);
                }
            }else if("quality".equals(type)){
                JSONObject q=s.optJSONObject("checkin"),scales=s.optJSONObject("checkinScales");
                String score=p.getString(key(id,"score"),"energy"),scoreLabel="sleepQuality".equals(score)?"Slaapkwaliteit":"pain".equals(score)?"Pijn":"stress".equals(score)?"Stress":"Energie";
                boolean known=q!=null&&!q.isNull(score);
                int maximum=checkinScale(scales,score);
                String value=known?q.optString(score):"—";
                if(value.endsWith(".0"))value=value.substring(0,value.length()-2);
                text(v,R.id.mw_primary,known?value+" / "+maximum:value,palette[1]);
                text(v,R.id.mw_secondary,scoreLabel+" · laatste check-in",palette[3]);
                if(known&&height>=140)progress(v,(int)(100*q.optDouble(score)/maximum));
                int n=0;if(q!=null)for(String[] field:new String[][]{{"sleepQuality","Slaapkwaliteit"},{"pain","Lichamelijke pijn"},{"stress","Stress"}})if(n<limit&&!q.isNull(field[0]))row(v,n++,field[1],q.optString(field[0])+"/"+checkinScale(scales,field[0]),null,palette,null,null);
                if(height>=240&&"energy".equals(score)){
                    JSONArray trend=s.optJSONArray("energyTrend");StringBuilder line=new StringBuilder();
                    String scale=s.optString("energyTrendScale");double max="ritual-ordinal-5".equals(scale)||"legacy-5".equals(scale)?5:10;
                    if(trend!=null)for(int j=0;j<trend.length();j++)line.append(trend.isNull(j)?"· ":trend.optDouble(j)/max<.3?"▂ ":trend.optDouble(j)/max<.6?"▄ ":"▇ ");
                    text(v,R.id.mw_footer,"7 dagen · "+line,palette[3]);v.setViewVisibility(R.id.mw_footer,View.VISIBLE);
                }
                text(v,R.id.mw_open,"Check-in",palette[2]);v.setOnClickPendingIntent(R.id.mw_open,open(c,id,"quickcheckin",null));
            }else if("finance".equals(type)){
                JSONObject scopes=s.optJSONObject("financeScopes");String scope=p.getString(key(id,"scope"),"all");JSONObject f=scopes==null?s.optJSONObject("finance"):scopes.optJSONObject(scope);NumberFormat eur=NumberFormat.getCurrencyInstance(Locale.forLanguageTag("nl-NL"));
                text(v,R.id.mw_primary,f==null?"—":eur.format(f.isNull("remaining")?f.optDouble("spent"):f.optDouble("remaining")),palette[1]);text(v,R.id.mw_secondary,f==null?"Geen periodegegevens":(f.isNull("remaining")?"Uitgaven · ":"Resterend · ")+f.optString("scope"),palette[3]);
                if(f!=null&&height>=145&&f.optDouble("total",0)>0)progress(v,(int)(100*f.optDouble("remaining")/f.optDouble("total")));
                if(f!=null&&limit>0){if(f.has("spent")&&!f.isNull("remaining"))row(v,0,"Uitgaven",eur.format(f.optDouble("spent")),null,palette,null,null);else row(v,0,"Volgende salarisdatum",opt(f,"nextSalary").isEmpty()?"Niet bevestigd":dayLabel(opt(f,"nextSalary")),null,palette,null,null);}if(f!=null&&limit>1)row(v,1,"Volgende salarisdatum",opt(f,"nextSalary").isEmpty()?"Niet bevestigd":dayLabel(opt(f,"nextSalary")),null,palette,null,null);
                text(v,R.id.mw_open,"＋ Uitgave",palette[2]);v.setOnClickPendingIntent(R.id.mw_open,open(c,id,"newexpense",null));
            }else{
                JSONObject routine=null;String choice=p.getString(key(id,"routine"),"");List<JSONObject> available=rows(s.optJSONArray("routines"));
                for(JSONObject r:available)if(choice.equals(r.optString("id"))){routine=r;break;}if(routine==null&&!available.isEmpty())routine=available.get(0);
                if(routine==null){text(v,R.id.mw_primary,"Geen routine",palette[1]);text(v,R.id.mw_secondary,"Maak een checklist in Memento",palette[3]);}
                else{
                    List<JSONObject> steps=rows(routine.optJSONArray("steps"));int done=0;for(JSONObject step:steps)if(step.optBoolean("done")||pending(actions,routine.optString("id"),routine.optString("occurrence"),step.optString("id")))done++;
                    text(v,R.id.mw_primary,routine.optString("title"),palette[1]);text(v,R.id.mw_secondary,done+" van "+steps.size()+" onderdelen",palette[3]);if(!steps.isEmpty()&&height>=145)progress(v,100*done/steps.size());
                    int n=0;String target=routine.optString("id"),occ=routine.optString("occurrence"),d=routine.optString("day");
                    for(JSONObject step:steps){if(n>=limit)break;String sid=step.optString("id");boolean waiting=pending(actions,target,occ,sid),complete=step.optBoolean("done");row(v,n++,step.optString("title"),waiting?"↻":"",complete||waiting?"✓":"○",palette,null,!complete&&!waiting?command(c,id,provider(type),s,"stepDone",target,occ,sid,d):null);}
                }
            }
        }catch(Exception e){text(v,R.id.mw_primary,"Open Memento",palette[1]);text(v,R.id.mw_secondary,"Gegevens niet beschikbaar",palette[3]);for(int x:ROWS)v.setViewVisibility(x,View.GONE);v.setViewVisibility(R.id.mw_progress,View.GONE);}
        manager.updateAppWidget(id,v);
    }
}
