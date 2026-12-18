package nl.memento.personal;

import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import org.json.JSONArray;
import org.json.JSONObject;
import org.json.JSONException;

/** Notification preferences, snoozes and delivery history live with the derived projection. */
final class MementoNotificationStore {
    private static final long DAY=86400000L;
    static void createTables(SQLiteDatabase db){
        db.execSQL("CREATE TABLE IF NOT EXISTS notification_prefs (id INTEGER PRIMARY KEY CHECK(id=1), payload TEXT NOT NULL)");
        db.execSQL("CREATE TABLE IF NOT EXISTS notification_history (key TEXT NOT NULL, planned INTEGER NOT NULL, category TEXT NOT NULL, title TEXT NOT NULL, at INTEGER NOT NULL, status TEXT NOT NULL, seen INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(key,planned))");
        db.execSQL("CREATE INDEX IF NOT EXISTS notification_history_date ON notification_history(at)");
        db.execSQL("CREATE TABLE IF NOT EXISTS notification_snooze (key TEXT PRIMARY KEY, at INTEGER NOT NULL)");
        db.execSQL("CREATE TABLE IF NOT EXISTS notification_items (key TEXT PRIMARY KEY, payload TEXT NOT NULL, at INTEGER NOT NULL)");
    }
    private final SQLiteDatabase db;
    MementoNotificationStore(Context c){db=MementoIntegrationStore.get(c).getWritableDatabase();}
    JSONObject preferences() throws JSONException {
        try(Cursor c=db.rawQuery("SELECT payload FROM notification_prefs WHERE id=1",null)){
            if(c.moveToFirst())return new JSONObject(c.getString(0));
        }
        JSONObject o=new JSONObject();o.put("enabled",false);o.put("publicVisibility",true);o.put("categories",new JSONObject());o.put("profiles",new JSONObject());o.put("overrides",new JSONObject());return o;
    }
    void preferences(JSONObject value) throws JSONException {
        if(value.toString().length()>32768||!(value.opt("enabled") instanceof Boolean)||!(value.opt("publicVisibility") instanceof Boolean))throw new JSONException("Invalid notification preferences");
        JSONObject cats=value.getJSONObject("categories");
        for(String category:new String[]{"daily","tasks","appointments","routines","checkin","backup","updates","mindfulness"}){
            JSONObject c=cats.optJSONObject(category);if(c==null)continue;
            String sound=c.optString("sound","default");
            if(!"default".equals(sound)&&!"silent".equals(sound)&&!"android".equals(sound)&&!"memento".equals(sound)&&!"forest".equals(sound)&&!"cashmere".equals(sound)&&!"prism".equals(sound))throw new JSONException("Invalid sound");
            if(c.has("enabled")&&!(c.opt("enabled") instanceof Boolean))throw new JSONException("Invalid category");
            if(c.has("vibrate")&&!(c.opt("vibrate") instanceof Boolean))throw new JSONException("Invalid vibration");
        }
        value.getJSONObject("profiles");value.getJSONObject("overrides");
        ContentValues row=new ContentValues();row.put("id",1);row.put("payload",value.toString());
        db.insertWithOnConflict("notification_prefs",null,row,SQLiteDatabase.CONFLICT_REPLACE);
    }
    void prune(){
        long cutoff=System.currentTimeMillis()-30*DAY;
        db.delete("notification_history","at < ?",new String[]{Long.toString(cutoff)});
        db.delete("notification_snooze","at < ?",new String[]{Long.toString(System.currentTimeMillis()-DAY)});
        db.delete("notification_items","at < ?",new String[]{Long.toString(cutoff)});
    }
    boolean reserved(String key,long at){
        try(Cursor c=db.rawQuery("SELECT 1 FROM notification_history WHERE key=? AND planned=?",new String[]{key,Long.toString(at)})){return c.moveToFirst();}
    }
    boolean seenBefore(String key){
        try(Cursor c=db.rawQuery("SELECT 1 FROM notification_history WHERE key=?",new String[]{key})){return c.moveToFirst();}
    }
    boolean reserve(String key,long planned,String category,String title){
        ContentValues v=new ContentValues();v.put("key",key);v.put("planned",planned);v.put("category",category);v.put("title",title);v.put("at",System.currentTimeMillis());v.put("status","dispatching");v.put("seen",0);
        return db.insertWithOnConflict("notification_history",null,v,SQLiteDatabase.CONFLICT_IGNORE)!=-1;
    }
    void status(String key,long planned,String status){
        ContentValues v=new ContentValues();v.put("status",status);
        db.update("notification_history",v,"key=? AND planned=?",new String[]{key,Long.toString(planned)});
    }
    void read(String key){
        ContentValues v=new ContentValues();v.put("seen",1);
        db.update("notification_history",v,key==null?"seen<>2":"key=? AND seen<>2",key==null?null:new String[]{key});
    }
    void clearHistory(){
        // Preserve delivery identities until expiry so clearing the visible inbox
        // does not cause old reminders to be posted again.
        ContentValues v=new ContentValues();v.put("seen",2);v.put("title","");
        db.update("notification_history",v,null,null);
    }
    JSONArray history() throws JSONException{
        prune();JSONArray rows=new JSONArray();
        try(Cursor c=db.rawQuery("SELECT key,planned,category,title,at,status,seen FROM notification_history WHERE seen<>2 ORDER BY at DESC LIMIT 1000",null)){
            while(c.moveToNext()){
                JSONObject o=new JSONObject();o.put("key",c.getString(0));o.put("plannedAt",c.getLong(1));o.put("category",c.getString(2));o.put("title",c.getString(3));o.put("at",c.getLong(4));o.put("status",c.getString(5));o.put("read",c.getInt(6)==1);rows.put(o);
            }
        }return rows;
    }
    JSONArray delivered() throws JSONException{
        prune();JSONArray a=new JSONArray();
        try(Cursor c=db.rawQuery("SELECT DISTINCT key FROM notification_history",null)){while(c.moveToNext())a.put(c.getString(0));}return a;
    }
    JSONObject snoozes() throws JSONException{
        JSONObject o=new JSONObject();
        try(Cursor c=db.rawQuery("SELECT key,at FROM notification_snooze",null)){while(c.moveToNext())o.put(c.getString(0),c.getLong(1));}return o;
    }
    void rememberItem(JSONObject item){
        ContentValues v=new ContentValues();v.put("key",item.optString("key"));v.put("payload",item.toString());v.put("at",System.currentTimeMillis());
        db.insertWithOnConflict("notification_items",null,v,SQLiteDatabase.CONFLICT_REPLACE);
    }
    JSONObject lastItem(String key) throws JSONException{
        try(Cursor c=db.rawQuery("SELECT payload FROM notification_items WHERE key=?",new String[]{key})){return c.moveToFirst()?new JSONObject(c.getString(0)):null;}
    }
    void clearSnooze(String key){db.delete("notification_snooze","key=?",new String[]{key});}
    void snooze(String key,long at){
        ContentValues v=new ContentValues();v.put("key",key);v.put("at",at);db.insertWithOnConflict("notification_snooze",null,v,SQLiteDatabase.CONFLICT_REPLACE);
    }
}
