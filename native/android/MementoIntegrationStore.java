package nl.memento.personal;

import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.database.sqlite.SQLiteOpenHelper;
import org.json.JSONArray;
import org.json.JSONObject;
import org.json.JSONException;
import java.io.File;
import java.util.UUID;

/** App-private, non-backed-up projection and durable action queue.
 * This database is derived state, never the canonical Leven/Financiën store.
 */
final class MementoIntegrationStore extends SQLiteOpenHelper {
    private static MementoIntegrationStore instance;
    private static final long DAY=86400000L, RETENTION=7*DAY;
    static synchronized MementoIntegrationStore get(Context c) {
        if(instance==null)instance=new MementoIntegrationStore(c.getApplicationContext());
        return instance;
    }
    private MementoIntegrationStore(Context c) {
        super(c,new File(c.getNoBackupFilesDir(),"memento-integration-v1.db").getAbsolutePath(),null,3);
    }
    @Override public void onCreate(SQLiteDatabase db) {
        db.execSQL("CREATE TABLE projection (id INTEGER PRIMARY KEY CHECK(id=1), payload TEXT NOT NULL)");
        db.execSQL("CREATE TABLE actions (id TEXT PRIMARY KEY, generation TEXT NOT NULL, kind TEXT NOT NULL, target TEXT NOT NULL, occurrence TEXT NOT NULL, step TEXT NOT NULL, day TEXT NOT NULL, created INTEGER NOT NULL, status TEXT NOT NULL, UNIQUE(generation,kind,target,occurrence,step,day))");
        db.execSQL("CREATE INDEX actions_status ON actions(status,created)");
        MementoNotificationStore.createTables(db);
    }
    @Override public void onUpgrade(SQLiteDatabase db,int oldVersion,int newVersion) {
        if(oldVersion>=1&&oldVersion<3&&newVersion==3){MementoNotificationStore.createTables(db);return;}
        throw new IllegalStateException("Unsupported native integration schema");
    }
    static String token(JSONObject value,String key) throws JSONException {
        Object raw=value.get(key);
        if(!(raw instanceof String)||((String)raw).isEmpty()||((String)raw).length()>512)throw new JSONException("Invalid "+key);
        return (String)raw;
    }
    private static void validate(JSONObject snapshot) throws JSONException {
        long now=System.currentTimeMillis(),made=snapshot.getLong("generatedAt"),expires=snapshot.getLong("validUntil");
        if(snapshot.getInt("version")!=1||made>now+300000||made<now-300000||expires<=now||expires-made>30*DAY)throw new JSONException("Invalid projection lifetime");
        token(snapshot,"generation");token(snapshot,"revision");token(snapshot,"day");token(snapshot,"zone");
        if(snapshot.toString().length()>1048576)throw new JSONException("Projection exceeds size limit");
        for(String name:new String[]{"tasks","routines","appointments","windows"})if(snapshot.getJSONArray(name).length()>3000)throw new JSONException("Projection contains too many rows");
        JSONArray reminders=snapshot.optJSONArray("reminders");
        if(reminders!=null&&reminders.length()>3000)throw new JSONException("Too many reminders");
    }
    private static JSONObject readProjection(SQLiteDatabase db) throws JSONException {
        try(Cursor c=db.rawQuery("SELECT payload FROM projection WHERE id=1",null)){
            return c.moveToFirst()?new JSONObject(c.getString(0)):null;
        }
    }
    synchronized JSONObject snapshot() throws JSONException {
        return readProjection(getReadableDatabase());
    }
    synchronized void invalidate(String generation){
        SQLiteDatabase db=getWritableDatabase();db.beginTransaction();
        try{
            JSONObject old=readProjection(db);
            if(old!=null&&!old.optString("generation").equals(generation))db.delete("projection",null,null);
            ContentValues v=new ContentValues();v.put("status","rejected");db.update("actions",v,"status='pending' AND generation<>?",new String[]{generation});
            db.setTransactionSuccessful();
        }catch(JSONException e){throw new IllegalStateException("Invalid projection",e);}finally{db.endTransaction();}
    }
    synchronized String publish(JSONObject value) throws JSONException {
        validate(value);SQLiteDatabase db=getWritableDatabase();db.beginTransaction();
        try {
            JSONObject old=readProjection(db);String gen=token(value,"generation"),revision=token(value,"revision");
            if(old!=null&&old.getLong("generatedAt")<=System.currentTimeMillis()+300000&&old.getLong("generatedAt")>value.getLong("generatedAt"))throw new JSONException("Stale projection");
            ContentValues projection=new ContentValues();projection.put("id",1);projection.put("payload",value.toString());
            db.insertWithOnConflict("projection",null,projection,SQLiteDatabase.CONFLICT_REPLACE);
            ContentValues rejected=new ContentValues();rejected.put("status","rejected");
            db.update("actions",rejected,"status=? AND generation<>?",new String[]{"pending",gen});
            prune(db);db.setTransactionSuccessful();return revision;
        } finally {db.endTransaction();}
    }
    private static void prune(SQLiteDatabase db) {
        db.delete("actions","created < ?",new String[]{Long.toString(System.currentTimeMillis()-RETENTION)});
    }
    private static JSONObject readAction(Cursor c) throws JSONException {
        JSONObject a=new JSONObject();a.put("id",c.getString(0));a.put("generation",c.getString(1));a.put("kind",c.getString(2));a.put("target",c.getString(3));a.put("occurrence",c.getString(4));
        if(!c.getString(5).isEmpty())a.put("step",c.getString(5));
        if(!c.getString(6).isEmpty())a.put("day",c.getString(6));
        a.put("createdAt",c.getLong(7));a.put("status",c.getString(8));return a;
    }
    synchronized JSONArray actions(boolean pendingOnly) throws JSONException {
        SQLiteDatabase db=getWritableDatabase();prune(db);JSONArray rows=new JSONArray();
        try(Cursor c=db.rawQuery("SELECT id,generation,kind,target,occurrence,step,day,created,status FROM actions "+(pendingOnly?"WHERE status='pending' ":"")+"ORDER BY created,id LIMIT 256",null)){
            while(c.moveToNext())rows.put(readAction(c));
        }return rows;
    }
    /** Enqueue only an explicit set-done action matching a current projected occurrence. */
    synchronized JSONObject enqueue(String kind,String target,String occurrence,String step,String day,String generation) throws JSONException {
        SQLiteDatabase db=getWritableDatabase();db.beginTransaction();
        try{
            JSONObject s=readProjection(db);long now=System.currentTimeMillis();
            if(s==null||s.getLong("validUntil")<=now||!token(s,"generation").equals(generation))throw new JSONException("Projection expired");
            if(!"taskDone".equals(kind)&&!"stepDone".equals(kind))throw new JSONException("Unsupported command");
            JSONArray list=s.getJSONArray("taskDone".equals(kind)?"tasks":"routines");boolean found=false;
            if("stepDone".equals(kind)&&s.optJSONArray("notificationRoutines")!=null){
                JSONArray merged=new JSONArray();for(int j=0;j<list.length();j++)merged.put(list.getJSONObject(j));
                JSONArray nr=s.getJSONArray("notificationRoutines");
                java.util.Calendar cal=java.util.Calendar.getInstance();if(cal.get(java.util.Calendar.HOUR_OF_DAY)<12)cal.add(java.util.Calendar.DATE,-1);
                String actual=new java.text.SimpleDateFormat("yyyy-MM-dd",java.util.Locale.ROOT).format(cal.getTime());
                for(int j=0;j<nr.length();j++){JSONObject r=new JSONObject(nr.getJSONObject(j).toString());if(!actual.equals(r.optString("cycleDay")))continue;r.put("day",actual);merged.put(r);}
                list=merged;
            }
            for(int i=0;i<list.length();i++){
                JSONObject row=list.getJSONObject(i);
                if(!target.equals(row.optString("id"))||!occurrence.equals(row.optString("occurrence")))continue;
                if("taskDone".equals(kind)){found=row.optBoolean("actionable")&&!row.optBoolean("done");break;}
                if(!day.equals(row.optString("day")))continue;
                JSONArray steps=row.getJSONArray("steps");for(int j=0;j<steps.length();j++){
                    JSONObject item=steps.getJSONObject(j);if(step.equals(item.optString("id"))&&!item.optBoolean("done")){found=true;break;}
                }if(found)break;
            }
            if(!found)throw new JSONException("Command target is no longer available");
            prune(db);
            String[] match={generation,kind,target,occurrence,step,day};
            try(Cursor c=db.rawQuery("SELECT id,generation,kind,target,occurrence,step,day,created,status FROM actions WHERE generation=? AND kind=? AND target=? AND occurrence=? AND step=? AND day=?",match)){
                if(c.moveToFirst()){JSONObject existing=readAction(c);db.setTransactionSuccessful();return existing;}
            }
            try(Cursor c=db.rawQuery("SELECT COUNT(*) FROM actions",null)){if(c.moveToFirst()&&c.getInt(0)>=256)throw new JSONException("Action queue full");}
            String id=UUID.randomUUID().toString();ContentValues v=new ContentValues();v.put("id",id);v.put("generation",generation);v.put("kind",kind);v.put("target",target);v.put("occurrence",occurrence);v.put("step",step);v.put("day",day);v.put("created",now);v.put("status","pending");
            db.insertOrThrow("actions",null,v);
            JSONObject result;
            try(Cursor c=db.rawQuery("SELECT id,generation,kind,target,occurrence,step,day,created,status FROM actions WHERE id=?",new String[]{id})){if(!c.moveToFirst())throw new JSONException("Command not persisted");result=readAction(c);}
            db.setTransactionSuccessful();return result;
        }finally{db.endTransaction();}
    }
    synchronized boolean acknowledge(String id,String status) {
        if(id==null||(!"applied".equals(status)&&!"alreadyDone".equals(status)&&!"rejected".equals(status)))return false;
        ContentValues v=new ContentValues();v.put("status",status);
        SQLiteDatabase db=getWritableDatabase();
        if(db.update("actions",v,"id=? AND status='pending'",new String[]{id})==1)return true;
        try(Cursor c=db.rawQuery("SELECT status FROM actions WHERE id=?",new String[]{id})){return c.moveToFirst()&&status.equals(c.getString(0));}
    }
}
