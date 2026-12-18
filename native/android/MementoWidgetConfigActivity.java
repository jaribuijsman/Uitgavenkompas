package nl.memento.personal;

import android.app.Activity;
import android.appwidget.AppWidgetManager;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.graphics.Color;
import android.view.ViewGroup;
import android.widget.ArrayAdapter;
import android.widget.Button;
import android.widget.CheckBox;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.SeekBar;
import android.widget.Spinner;
import android.widget.TextView;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.ArrayList;

public class MementoWidgetConfigActivity extends Activity {
    private int id=AppWidgetManager.INVALID_APPWIDGET_ID;
    private LinearLayout layout;
    private int dp(int n){return Math.round(n*getResources().getDisplayMetrics().density);}
    private TextView label(String s,int size){TextView v=new TextView(this);v.setText(s);v.setTextSize(size);v.setTextColor(0xfff0f3f0);v.setPadding(0,dp(8),0,dp(8));layout.addView(v);return v;}
    private Spinner spinner(String[] items,int selected){Spinner s=new Spinner(this);ArrayAdapter<String> a=new ArrayAdapter<>(this,android.R.layout.simple_spinner_dropdown_item,items);s.setAdapter(a);s.setSelection(Math.max(0,Math.min(selected,items.length-1)));layout.addView(s,new LinearLayout.LayoutParams(-1,dp(48)));return s;}
    @Override public void onCreate(Bundle b){
        super.onCreate(b);setResult(RESULT_CANCELED);
        id=getIntent().getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID,AppWidgetManager.INVALID_APPWIDGET_ID);
        if(!MementoWidgetProvider.owned(this,id)){finish();return;}
        String type=MementoWidgetProvider.typeFor(AppWidgetManager.getInstance(this).getAppWidgetInfo(id));
        SharedPreferences p=MementoWidgetProvider.prefs(this);String prefix="w"+id+"_";
        ScrollView scroll=new ScrollView(this);layout=new LinearLayout(this);layout.setOrientation(LinearLayout.VERTICAL);layout.setPadding(dp(24),dp(24),dp(24),dp(32));layout.setBackgroundColor(0xff141817);scroll.addView(layout);setContentView(scroll);
        label("MEMENTO",12);label(MementoWidgetProvider.title(type),26);label("Kies hoe deze widget eruitziet. Je kunt het formaat op je startscherm wijzigen.",14);
        if("quick".equals(type)){
            label("Achtergrond",16);String style=p.getString(prefix+"quickStyle","soft");
            Spinner choice=spinner(new String[]{"Transparent","Soft Glass","Dark Glass"},"transparent".equals(style)?0:"dark".equals(style)?2:1);
            label("Vier iconen: taak, afspraak, notitie en uitgave. Zonder zichtbare tekst.",14);
            Button saveQuick=new Button(this);saveQuick.setText("Widget opslaan");layout.addView(saveQuick,new LinearLayout.LayoutParams(-1,dp(52)));saveQuick.setOnClickListener(v->{
                if(!MementoWidgetProvider.owned(this,id)){finish();return;}
                p.edit().putString(prefix+"quickStyle",new String[]{"transparent","soft","dark"}[choice.getSelectedItemPosition()]).apply();
                MementoWidgetProvider.render(this,id);MementoMaintenanceWorker.ensure(this);setResult(RESULT_OK,new Intent().putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID,id));finish();
            });return;
        }
        label("Thema",16);String old=p.getString(prefix+"theme","dark");Spinner theme=spinner(new String[]{"Super Dark","Glass","Material You"},"glass".equals(old)?1:"material".equals(old)?2:0);
        TextView alphaLabel=label("Dekking",16);SeekBar alpha=new SeekBar(this);alpha.setMax(40);alpha.setProgress(p.getInt(prefix+"alpha","glass".equals(old)?80:100)-60);alphaLabel.setText("Dekking · "+(alpha.getProgress()+60)+"%");layout.addView(alpha);
        alpha.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener(){public void onProgressChanged(SeekBar s,int value,boolean user){alphaLabel.setText("Dekking · "+(value+60)+"%");}public void onStartTrackingTouch(SeekBar s){}public void onStopTrackingTouch(SeekBar s){}});
        label("Hoeveel informatie",16);Spinner count=spinner(new String[]{"1 regel","2 regels","3 regels","4 regels","5 regels"},p.getInt(prefix+"rows",5)-1);
        CheckBox privacy=new CheckBox(this);privacy.setText("Verberg persoonlijke gegevens in deze widget");privacy.setTextColor(0xfff0f3f0);privacy.setChecked(p.getBoolean(prefix+"private",false));layout.addView(privacy);label("Zichtbare widgetgegevens staan buiten de Memento-PIN. Afvinkacties worden pas definitief verwerkt nadat Memento veilig toegankelijk is.",12);
        ArrayList<String> ids=new ArrayList<>(),names=new ArrayList<>();ids.add("");names.add("Automatisch");
        if("routines".equals(type))try{JSONObject snapshot=MementoIntegrationStore.get(this).snapshot();JSONArray rs=snapshot==null?null:snapshot.optJSONArray("routines");if(rs!=null)for(int i=0;i<rs.length();i++){JSONObject r=rs.getJSONObject(i);ids.add(r.getString("id"));names.add(r.getString("title"));}}catch(Exception ignored){}
        Spinner routine;if("routines".equals(type)){label("Routine",16);routine=spinner(names.toArray(new String[0]),Math.max(0,ids.indexOf(p.getString(prefix+"routine",""))));}else routine=null;
        Spinner scope,score;
        if("finance".equals(type)){label("Rekeningen",16);String s=p.getString(prefix+"scope","all");scope=spinner(new String[]{"Alle rekeningen","Persoonlijk","Gezamenlijk"},"personalBundle".equals(s)?1:"joint".equals(s)?2:0);}else scope=null;
        if("quality".equals(type)){label("Hoofdscore",16);String s=p.getString(prefix+"score","energy");score=spinner(new String[]{"Energie","Slaapkwaliteit","Pijn","Stress"},"sleepQuality".equals(s)?1:"pain".equals(s)?2:"stress".equals(s)?3:0);}else score=null;
        Button save=new Button(this);save.setText("Widget opslaan");layout.addView(save,new LinearLayout.LayoutParams(-1,dp(52)));save.setOnClickListener(v->{
            if(!MementoWidgetProvider.owned(this,id)){finish();return;}
            String[] themes={"dark","glass","material"};
            p.edit().putString(prefix+"theme",themes[theme.getSelectedItemPosition()]).putInt(prefix+"alpha",alpha.getProgress()+60).putInt(prefix+"rows",count.getSelectedItemPosition()+1).putBoolean(prefix+"private",privacy.isChecked()).putString(prefix+"routine",routine==null?"":ids.get(routine.getSelectedItemPosition())).putString(prefix+"scope",scope==null?"all":new String[]{"all","personalBundle","joint"}[scope.getSelectedItemPosition()]).putString(prefix+"score",score==null?"energy":new String[]{"energy","sleepQuality","pain","stress"}[score.getSelectedItemPosition()]).apply();
            MementoWidgetProvider.render(this,id);MementoMaintenanceWorker.ensure(this);Intent result=new Intent().putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID,id);setResult(RESULT_OK,result);finish();
        });
    }
}
