package nl.memento.personal;

import android.content.Context;
import android.os.SystemClock;
import android.util.AtomicFile;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.File;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.UUID;

/** Native timer handoff only. Completed sessions are acknowledged after guarded Leven storage commits. */
final class MementoMindfulnessStore {
    private static AtomicFile file(Context c){return new AtomicFile(new File(c.getNoBackupFilesDir(),"memento-mindfulness-v1.json"));}
    private static JSONObject read(Context c) throws Exception{
        AtomicFile f=file(c);
        if(!f.getBaseFile().exists()&&!new File(f.getBaseFile().getPath()+".bak").exists())return new JSONObject().put("pending",new JSONArray());
        byte[] raw=f.readFully();
        if(raw.length>1048576)throw new IllegalStateException("Mindfulness journal too large");
        return new JSONObject(new String(raw,StandardCharsets.UTF_8));
    }
    private static void write(Context c,JSONObject data) throws Exception{
        AtomicFile f=file(c);FileOutputStream stream=f.startWrite();
        try{stream.write(data.toString().getBytes(StandardCharsets.UTF_8));f.finishWrite(stream);}
        catch(Exception e){f.failWrite(stream);throw e;}
    }
    static synchronized JSONObject begin(Context c,String generation,int minutes,String technique,String audio,Integer before) throws Exception{
        if(generation==null||generation.isEmpty()||generation.length()>512||!java.util.Arrays.asList(1,3,5,10,15).contains(minutes)||!java.util.Arrays.asList("focus","breath","body","silent").contains(technique)||!java.util.Arrays.asList("silent","forest","guided").contains(audio)||before!=null&&(before<0||before>10))throw new IllegalArgumentException("Invalid session");
        JSONObject data=read(c);JSONArray pending=data.getJSONArray("pending");
        if(pending.length()>=100)throw new IllegalStateException("Synchronize mindfulness first");
        JSONObject active=data.optJSONObject("active");
        if(active!=null)throw new IllegalStateException("Session already active");
        JSONObject session=new JSONObject().put("id",UUID.randomUUID().toString()).put("generation",generation).put("startedAt",System.currentTimeMillis()).put("startedElapsed",SystemClock.elapsedRealtime()).put("durationSeconds",minutes*60).put("technique",technique).put("audio",audio);
        if(before!=null)session.put("before",before);
        data.put("active",session);write(c,data);return session;
    }
    static synchronized JSONObject state(Context c) throws Exception{
        JSONObject data=read(c),active=data.optJSONObject("active");
        if(active!=null){long elapsed=SystemClock.elapsedRealtime()-active.getLong("startedElapsed");if(elapsed<0||elapsed>10000&&!active.optString("id").equals(MementoMindfulnessService.runningId)){data.remove("active");data.put("interrupted",true);write(c,data);}else active.put("remainingMs",Math.max(0,active.getInt("durationSeconds")*1000L-elapsed));}
        return data;
    }
    static synchronized JSONObject active(Context c) throws Exception{return read(c).optJSONObject("active");}
    static synchronized boolean finish(Context c,String id) throws Exception{
        JSONObject data=read(c),active=data.optJSONObject("active");
        if(active==null||!id.equals(active.optString("id"))||SystemClock.elapsedRealtime()-active.getLong("startedElapsed")<active.getInt("durationSeconds")*1000L)return false;
        active.remove("startedElapsed");active.put("finishedAt",Math.max(active.getLong("startedAt"),System.currentTimeMillis()));
        data.getJSONArray("pending").put(active);data.remove("active");data.remove("interrupted");write(c,data);return true;
    }
    static synchronized void cancel(Context c,String id) throws Exception{
        JSONObject data=read(c),a=data.optJSONObject("active");if(a!=null&&id!=null&&id.equals(a.optString("id"))){data.remove("active");write(c,data);}
    }
    static synchronized void acknowledge(Context c,String id) throws Exception{
        JSONObject data=read(c);JSONArray src=data.getJSONArray("pending"),out=new JSONArray();
        for(int i=0;i<src.length();i++){JSONObject row=src.getJSONObject(i);if(!id.equals(row.optString("id")))out.put(row);}
        data.put("pending",out);write(c,data);
    }
}
