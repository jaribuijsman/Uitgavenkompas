package nl.memento.personal;

import android.app.Activity;
import android.content.ContentResolver;
import android.content.Intent;
import android.net.Uri;
import android.util.Base64;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.InputStream;
import java.io.OutputStream;
import java.io.IOException;
import java.security.MessageDigest;
import java.nio.charset.StandardCharsets;
import java.util.UUID;

/** User-selected document output; no broad storage permission, staging file or cloud claim. */
@CapacitorPlugin(name = "MementoBackupExport")
public class MementoBackupExport extends Plugin {
    private static final int CHUNK=256*1024, MAX=181*1024*1024+56;
    private static final byte[] MAGIC="MFCENC01".getBytes(StandardCharsets.US_ASCII);
    private boolean choosing=false;
    private Session session;
    private static final class Session {
        final String id=UUID.randomUUID().toString();
        final Uri uri;
        final int size;
        final boolean encrypted, local;
        final MessageDigest digest;
        int offset=0;
        OutputStream out;
        Session(Uri uri,int size,boolean encrypted,boolean local) throws Exception {
            this.uri=uri;this.size=size;this.encrypted=encrypted;this.local=local;
            digest=MessageDigest.getInstance("SHA-256");
        }
    }
    private static boolean localProvider(Uri uri) {
        String a=uri.getAuthority();
        return "com.android.externalstorage.documents".equals(a)
            ||"com.android.providers.downloads.documents".equals(a)
            ||"com.android.providers.media.documents".equals(a);
    }
    private static boolean validName(String name) {
        return name!=null && name.matches("(?:memento-volledig-[0-9]{4}-[0-9]{2}-[0-9]{2}\\.(?:memento|zip)|compass-leven-financien-[0-9]{4}-[0-9]{2}-[0-9]{2}\\.json)");
    }
    private Session requireSession(PluginCall call) throws IOException {
        if(session==null || !session.id.equals(call.getString("id")))throw new IOException("Geen actieve opslagactie.");
        return session;
    }
    private void clearSession() {
        Session s=session;session=null;
        if(s!=null && s.out!=null)try{s.out.close();}catch(Exception ignored){}
    }
    @PluginMethod public synchronized void begin(PluginCall call) {
        String name=call.getString("name");
        Integer size=call.getInt("size");
        if(choosing||session!=null){call.reject("Er is al een opslagactie bezig.");return;}
        if(!validName(name)||size==null||size<1||size>MAX){call.reject("Ongeldige back-up.");return;}
        boolean encrypted=name.endsWith(".memento");
        if(encrypted&&size<56){call.reject("Versleutelde back-up onvolledig.");return;}
        Intent intent=new Intent(Intent.ACTION_CREATE_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType(encrypted?"application/octet-stream":name.endsWith(".zip")?"application/zip":"application/json");
        intent.putExtra(Intent.EXTRA_TITLE,name);
        intent.putExtra(Intent.EXTRA_LOCAL_ONLY,!encrypted);
        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
        choosing=true;
        try{startActivityForResult(call,intent,"documentSelected");}
        catch(Exception e){choosing=false;call.reject("Android-bestandskiezer kon niet worden geopend.");}
    }
    @ActivityCallback
    private synchronized void documentSelected(PluginCall call,ActivityResult result) {
        choosing=false;
        if(call==null)return;
        if(result.getResultCode()!=Activity.RESULT_OK){
            JSObject response=new JSObject();response.put("state","cancelled");call.resolve(response);return;
        }
        try{
            Uri uri=result.getData()==null?null:result.getData().getData();
            if(uri==null||!"content".equals(uri.getScheme()))throw new IOException();
            String name=call.getString("name");
            Integer size=call.getInt("size");
            if(!validName(name)||size==null||size<1||size>MAX)throw new IOException();
            boolean encrypted=name.endsWith(".memento"), local=localProvider(uri);
            if(!encrypted&&!local){call.reject("Kies lokale opslag of maak een versleutelde back-up voor externe opslag.");return;}
            session=new Session(uri,size,encrypted,local);
            JSObject response=new JSObject();response.put("id",session.id);call.resolve(response);
        }catch(Exception e){clearSession();call.reject("Opslaglocatie kon niet worden geopend.");}
    }
    @PluginMethod public synchronized void append(PluginCall call) {
        Session s;
        try{s=requireSession(call);}catch(Exception e){call.reject("Geen actieve opslagactie.");return;}
        try{
            Integer offset=call.getInt("offset");
            String data=call.getString("data");
            if(offset==null||offset!=s.offset||data==null||data.length()>4*((CHUNK+2)/3))throw new IOException();
            byte[] bytes=Base64.decode(data,Base64.DEFAULT);
            if(bytes.length<1||bytes.length>CHUNK||s.offset+bytes.length>s.size)throw new IOException();
            if(s.offset==0&&s.encrypted){
                if(bytes.length<56)throw new IOException();
                for(int i=0;i<MAGIC.length;i++)if(bytes[i]!=MAGIC[i])throw new IOException();
            }
            if(s.out==null){
                s.out=getContext().getContentResolver().openOutputStream(s.uri,"wt");
                if(s.out==null)throw new IOException();
            }
            s.out.write(bytes);s.digest.update(bytes);s.offset+=bytes.length;
            call.resolve();
        }catch(Exception e){clearSession();call.reject("Schrijven mislukt. Het gekozen bestand kan onvolledig zijn.");}
    }
    @PluginMethod public synchronized void finish(PluginCall call) {
        Session s;
        try{s=requireSession(call);}catch(Exception e){call.reject("Geen actieve opslagactie.");return;}
        try{
            if(s.offset!=s.size||s.out==null)throw new IOException();
            s.out.flush();s.out.close();s.out=null;
            ContentResolver resolver=getContext().getContentResolver();
            MessageDigest check=MessageDigest.getInstance("SHA-256");
            int count=0;
            try(InputStream in=resolver.openInputStream(s.uri)){
                if(in==null)throw new IOException();
                byte[] buffer=new byte[64*1024];
                for(int n;(n=in.read(buffer))!=-1;){
                    count+=n;if(count>s.size)throw new IOException();
                    check.update(buffer,0,n);
                }
            }
            if(count!=s.size||!MessageDigest.isEqual(s.digest.digest(),check.digest()))throw new IOException();
            JSObject response=new JSObject();response.put("state","verified");response.put("size",count);response.put("local",s.local);
            call.resolve(response);
        }catch(Exception e){call.reject("Bestandscontrole mislukt. Vertrouw niet op deze back-up.");}
        finally{clearSession();}
    }
    @PluginMethod public synchronized void abort(PluginCall call) {
        if(session!=null&&session.id.equals(call.getString("id")))clearSession();
        call.resolve();
    }
    @Override protected synchronized void handleOnDestroy(){clearSession();choosing=false;super.handleOnDestroy();}
}
