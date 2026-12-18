package nl.memento.personal;

import android.content.Context;
import android.content.SharedPreferences;
import android.net.Uri;
import org.json.JSONArray;
import org.json.JSONObject;
import java.net.URL;
import java.net.HttpURLConnection;
import java.io.InputStream;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.concurrent.TimeUnit;

/** Only an explicitly configured city is transmitted; cached forecast is optional. */
final class MementoWeather {
    private static SharedPreferences cache(Context c){return c.getSharedPreferences("memento_weather_v1",Context.MODE_PRIVATE);}
    private static String city(JSONObject prefs){JSONObject cats=prefs.optJSONObject("categories"),daily=cats==null?null:cats.optJSONObject("daily");return daily==null?"":daily.optString("weatherCity","").trim();}
    private static JSONObject request(String url) throws Exception{
        HttpURLConnection conn=(HttpURLConnection)new URL(url).openConnection();
        conn.setConnectTimeout(6000);conn.setReadTimeout(6000);conn.setRequestProperty("User-Agent","Memento-Android");
        try{
            if(conn.getResponseCode()!=200)throw new IllegalStateException("Weather unavailable");
            ByteArrayOutputStream bytes=new ByteArrayOutputStream();byte[] buffer=new byte[4096];
            try(InputStream in=conn.getInputStream()){for(int n;(n=in.read(buffer))!=-1;){if(bytes.size()+n>262144)throw new IllegalStateException("Response too large");bytes.write(buffer,0,n);}}
            return new JSONObject(new String(bytes.toByteArray(),StandardCharsets.UTF_8));
        }finally{conn.disconnect();}
    }
    static void refresh(Context c,JSONObject prefs) throws Exception{
        String city=city(prefs);SharedPreferences storage=cache(c);long now=System.currentTimeMillis();
        if(city.isEmpty()||!MementoNotificationScheduler.enabled(prefs,"daily")){storage.edit().clear().apply();return;}
        if(city.length()>100)throw new IllegalArgumentException("Invalid city");
        if(city.equals(storage.getString("city",""))&&now-storage.getLong("at",0)<TimeUnit.HOURS.toMillis(6))return;
        double lat,lon;String name;
        if(city.equals(storage.getString("city",""))&&storage.contains("lat")&&storage.contains("lon")){
            lat=Double.parseDouble(storage.getString("lat",""));lon=Double.parseDouble(storage.getString("lon",""));name=storage.getString("name",city);
        }else{
            JSONObject geo=request("https://geocoding-api.open-meteo.com/v1/search?name="+Uri.encode(city)+"&count=5&language=nl&format=json");
            JSONArray list=geo.optJSONArray("results");if(list==null||list.length()==0)throw new IllegalStateException("City not found");
            JSONObject first=list.getJSONObject(0);lat=first.getDouble("latitude");lon=first.getDouble("longitude");name=first.getString("name")+" ("+first.optString("country_code")+")";
        }
        if(!Double.isFinite(lat)||!Double.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)throw new IllegalStateException("Invalid forecast location");
        JSONObject forecast=request("https://api.open-meteo.com/v1/forecast?latitude="+String.format(Locale.ROOT,"%.3f",lat)+"&longitude="+String.format(Locale.ROOT,"%.3f",lon)+"&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=7");
        storage.edit().putString("city",city).putString("name",name).putString("lat",Double.toString(lat)).putString("lon",Double.toString(lon)).putString("daily",forecast.getJSONObject("daily").toString()).putLong("at",now).apply();
    }
    static String label(Context c,JSONObject prefs,String day){
        SharedPreferences s=cache(c);long age=System.currentTimeMillis()-s.getLong("at",0);String city=city(prefs);
        if(city.isEmpty()||!city.equals(s.getString("city",""))||age<0||age>TimeUnit.HOURS.toMillis(12))return "";
        try{
            JSONObject d=new JSONObject(s.getString("daily","{}"));JSONArray dates=d.getJSONArray("time");for(int i=0;i<dates.length();i++)if(day.equals(dates.getString(i))){
                double low=d.getJSONArray("temperature_2m_min").getDouble(i),high=d.getJSONArray("temperature_2m_max").getDouble(i);int code=d.getJSONArray("weather_code").getInt(i);
                if(!Double.isFinite(low)||!Double.isFinite(high))return "";
                String sky=code==0?"Helder":code<=3?"Bewolkt":code<=48?"Mist":code>=95?"Onweer":code>=71&&code<=77||code>=85&&code<=86?"Sneeuw":code>=51?"Neerslag":"Wisselend";
                return s.getString("name",city)+" · "+sky+" · "+Math.round(low)+"–"+Math.round(high)+" °C (Open-Meteo)";
            }
        }catch(Exception ignored){}return "";
    }
    static JSONObject status(Context c,JSONObject prefs) throws Exception{
        SharedPreferences s=cache(c);String city=city(prefs);
        return new JSONObject().put("configured",!city.isEmpty()).put("resolved",city.equals(s.getString("city",""))?s.getString("name",""):"").put("updatedAt",city.equals(s.getString("city",""))?s.getLong("at",0):0);
    }
}
