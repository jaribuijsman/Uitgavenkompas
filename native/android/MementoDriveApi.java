package nl.memento.personal;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.*;
import java.util.function.BooleanSupplier;
import javax.net.ssl.HttpsURLConnection;
import static nl.memento.personal.MementoDriveTransfer.*;

/** Native Drive v3 adapter. All URLs are fixed Google endpoints; tokens stay in memory. */
final class MementoDriveApi implements Transport {
    private static final String HOST="www.googleapis.com",ROOT="https://"+HOST+"/drive/v3/";
    private static final String UPLOAD_PATH="/upload/drive/v3/files";
    private static final String FOLDER_MIME="application/vnd.google-apps.folder";
    private static final String MIME="application/octet-stream";
    private static final String KIND="mementoKind",FOLDER_KIND="backupFolderV1",BACKUP_KIND="backupV1";
    private static final String OP="mementoOperation",SHA="mementoSha256";
    private static final String FIELDS="id,name,mimeType,parents,ownedByMe,trashed,size,sha256Checksum,createdTime,appProperties";
    private static final int MAX_JSON=4*1024*1024;
    private final String token;
    private final BooleanSupplier stopped;
    MementoDriveApi(String token,BooleanSupplier stopped) throws IOException {
        if(token==null||token.isEmpty()||token.indexOf('\n')>=0||token.indexOf('\r')>=0)throw new IOException("Google-toestemming ontbreekt.");
        this.token=token;this.stopped=Objects.requireNonNull(stopped);
    }
    static final class HttpError extends IOException {
        final int status;
        HttpError(int status){super("Google Drive HTTP "+status);this.status=status;}
    }
    private void checkActive() throws IOException {if(stopped.getAsBoolean()||Thread.currentThread().isInterrupted())throw new InterruptedIOException("Back-upactie gestopt.");}
    private static String enc(String s) throws IOException {return URLEncoder.encode(s,"UTF-8");}
    private static String query(String root,String... pairs) throws IOException {
        StringBuilder s=new StringBuilder(root);for(int i=0;i<pairs.length;i+=2)s.append(i==0?'?':'&').append(enc(pairs[i])).append('=').append(enc(pairs[i+1]));return s.toString();
    }
    private static URL allowed(String url,boolean sessionOnly) throws IOException {
        try{
            URI u=new URI(url);String p=u.getPath();
            if(!"https".equals(u.getScheme())||!HOST.equals(u.getHost())||(u.getPort()!=-1&&u.getPort()!=443)||u.getUserInfo()!=null||u.getFragment()!=null||p==null||
                (sessionOnly?!UPLOAD_PATH.equals(p):!(p.startsWith("/drive/v3/")||UPLOAD_PATH.equals(p))))
                throw new IOException("Onverwachte Google Drive-locatie.");
            return u.toURL();
        }catch(URISyntaxException e){throw new IOException("Ongeldige Google Drive-locatie.");}
    }
    private HttpsURLConnection connect(String url,String method,boolean session) throws IOException {
        checkActive();HttpsURLConnection c=(HttpsURLConnection)allowed(url,session).openConnection();
        c.setRequestMethod(method);c.setInstanceFollowRedirects(false);c.setConnectTimeout(15000);c.setReadTimeout(30000);c.setUseCaches(false);
        c.setRequestProperty("Authorization","Bearer "+token);return c;
    }
    private static JSONObject object(String... pairs) throws IOException {
        try{JSONObject j=new JSONObject();for(int i=0;i<pairs.length;i+=2)j.put(pairs[i],pairs[i+1]);return j;}catch(JSONException e){throw new IOException("Ongeldige Drive-metadata.");}
    }
    private static JSONObject parse(HttpsURLConnection c) throws IOException {
        try(InputStream in=c.getInputStream();ByteArrayOutputStream out=new ByteArrayOutputStream()){
            byte[] buffer=new byte[8192];for(int n;(n=in.read(buffer))!=-1;){if(n==0||out.size()+n>MAX_JSON)throw new IOException("Google Drive-antwoord te groot.");out.write(buffer,0,n);}
            return new JSONObject(new String(out.toByteArray(),StandardCharsets.UTF_8));
        }catch(JSONException e){throw new IOException("Ongeldig Google Drive-antwoord.");}
    }
    private static void write(HttpsURLConnection c,byte[] bytes) throws IOException {
        c.setDoOutput(true);c.setFixedLengthStreamingMode(bytes.length);
        try(OutputStream out=c.getOutputStream()){out.write(bytes);}
    }
    private JSONObject json(String url,String method,JSONObject body,boolean missingOk) throws IOException {
        HttpsURLConnection c=connect(url,method,false);
        try{
            c.setRequestProperty("Accept","application/json");
            if(body!=null){c.setRequestProperty("Content-Type","application/json; charset=UTF-8");write(c,body.toString().getBytes(StandardCharsets.UTF_8));}
            int status=c.getResponseCode();if(missingOk&&status==404)return null;
            if(status!=200&&status!=201)throw new HttpError(status);return parse(c);
        }finally{c.disconnect();}
    }
    static final class AccountIdentity {
        final String permissionId,email;
        AccountIdentity(String permissionId,String email){this.permissionId=permissionId;this.email=email;}
    }
    AccountIdentity account() throws IOException {
        JSONObject user=json(query(ROOT+"about","fields","user(permissionId,emailAddress)"),"GET",null,false).optJSONObject("user");
        if(user==null||user.optString("permissionId").isEmpty()||user.optString("emailAddress").isEmpty())throw new IOException("Google-account kon niet worden vastgesteld.");
        return new AccountIdentity(user.optString("permissionId"),user.optString("emailAddress"));
    }
    @Override public void requireAccount(String expectedAccount) throws IOException {
        if(expectedAccount==null||expectedAccount.isEmpty()||!expectedAccount.equals(account().permissionId))throw new IOException("Ander Google-account. Upload of herstel gestopt.");
    }
    String generateId(String expectedAccount) throws IOException {
        requireAccount(expectedAccount);
        JSONArray ids=json(query(ROOT+"files/generateIds","count","1","space","drive","type","files"),"GET",null,false).optJSONArray("ids");
        if(ids==null||ids.length()!=1)throw new IOException("Google Drive-ID niet ontvangen.");return id(ids.optString(0));
    }
    private JSONObject rawMetadata(String fileId) throws IOException {return json(query(ROOT+"files/"+id(fileId),"fields",FIELDS),"GET",null,true);}
    private static boolean kind(JSONObject j,String kind){
        JSONObject props=j.optJSONObject("appProperties");return props!=null&&kind.equals(props.optString(KIND));
    }
    private static void requireFolder(JSONObject j,String expected) throws IOException {
        if(j==null||!id(expected).equals(j.optString("id"))||!FOLDER_MIME.equals(j.optString("mimeType"))||!kind(j,FOLDER_KIND)||!j.optBoolean("ownedByMe",false)||j.optBoolean("trashed",true))throw new IOException("De gekozen Memento-map is niet beschikbaar.");
    }
    /** Persist the generated folder ID before creating it. Never reuse an unrelated same-name folder. */
    void ensureFolder(String account,String folderId) throws IOException {
        requireAccount(account);JSONObject existing=rawMetadata(folderId);
        if(existing!=null){requireFolder(existing,folderId);return;}
        try{
            JSONObject meta=object("id",id(folderId),"name","Memento back-ups","mimeType",FOLDER_MIME);
            meta.put("appProperties",object(KIND,FOLDER_KIND));json(query(ROOT+"files","fields","id"),"POST",meta,false);
        }catch(HttpError e){if(e.status!=409)throw e;}catch(JSONException e){throw new IOException("Ongeldige Drive-mapmetadata.");}
        requireFolder(rawMetadata(folderId),folderId);
    }
    private List<JSONObject> list(String q) throws IOException {
        List<JSONObject> result=new ArrayList<>();Set<String> seenPages=new HashSet<>();String page="";
        for(int i=0;i<100;i++){
            String url=page.isEmpty()?query(ROOT+"files","q",q,"spaces","drive","corpora","user","pageSize","100","fields","nextPageToken,incompleteSearch,files("+FIELDS+")"):
                query(ROOT+"files","q",q,"spaces","drive","corpora","user","pageSize","100","fields","nextPageToken,incompleteSearch,files("+FIELDS+")","pageToken",page);
            JSONObject data=json(url,"GET",null,false);JSONArray files=data.optJSONArray("files");
            if(data.optBoolean("incompleteSearch",false)||files==null)throw new IOException("Google Drive-lijst onvolledig.");
            for(int j=0;j<files.length();j++){JSONObject item=files.optJSONObject(j);if(item==null)throw new IOException("Ongeldige Drive-vermelding.");result.add(item);}
            page=data.optString("nextPageToken","");if(page.isEmpty())return result;
            if(!seenPages.add(page))throw new IOException("Google Drive-lijst onvolledig.");
        }
        throw new IOException("Google Drive-lijst te groot.");
    }
    List<String> folders(String account) throws IOException {
        requireAccount(account);List<String> ids=new ArrayList<>();
        for(JSONObject j:list("trashed = false and 'me' in owners and mimeType = '"+FOLDER_MIME+"' and appProperties has { key='"+KIND+"' and value='"+FOLDER_KIND+"' }")){
            String folder=id(j.optString("id"));requireFolder(j,folder);ids.add(folder);
        }
        return ids;
    }
    private static Remote remote(JSONObject j) throws IOException {
        try{
            JSONArray parents=j.optJSONArray("parents");JSONObject props=j.optJSONObject("appProperties");
            if(!MIME.equals(j.optString("mimeType"))||!kind(j,BACKUP_KIND)||parents==null||parents.length()!=1||props==null||!j.optString("name").endsWith(".memento"))throw new IOException("Geen Memento-back-upbestand.");
            return new Remote(id(j.optString("id")),id(parents.optString(0)),id(props.optString(OP)),hash(props.optString(SHA)),
                j.optString("sha256Checksum",""),Long.parseLong(j.getString("size")),Instant.parse(j.getString("createdTime")).toEpochMilli(),j.optBoolean("ownedByMe",false),j.optBoolean("trashed",true));
        }catch(JSONException|RuntimeException e){throw new IOException("Onleesbare Drive-back-upmetadata.");}
    }
    @Override public Remote metadata(String fileId) throws IOException {
        JSONObject j=rawMetadata(fileId);return j==null?null:remote(j);
    }
    List<Remote> backups(String account,String folder) throws IOException {
        requireAccount(account);requireFolder(rawMetadata(folder),folder);List<Remote> result=new ArrayList<>();
        for(JSONObject j:list("trashed = false and '"+id(folder)+"' in parents and 'me' in owners and appProperties has { key='"+KIND+"' and value='"+BACKUP_KIND+"' }"))result.add(remote(j));
        return result;
    }
    @Override public String begin(String fileId,String folder,Snapshot snapshot) throws IOException {
        requireFolder(rawMetadata(folder),folder);
        if(!sizeValid(snapshot.size))throw new IOException("Back-up te groot.");
        HttpsURLConnection c=connect(query("https://"+HOST+UPLOAD_PATH,"uploadType","resumable","fields","id"),"POST",false);
        try{
            JSONObject meta=object("id",id(fileId),"name","memento-volledig-"+Instant.now().atZone(ZoneOffset.UTC).toLocalDate()+"-"+id(snapshot.operation)+".memento","mimeType",MIME);
            meta.put("parents",new JSONArray().put(id(folder)));meta.put("appProperties",object(KIND,BACKUP_KIND,OP,snapshot.operation,SHA,hash(snapshot.sha256)));
            c.setRequestProperty("Content-Type","application/json; charset=UTF-8");c.setRequestProperty("X-Upload-Content-Type",MIME);c.setRequestProperty("X-Upload-Content-Length",Long.toString(snapshot.size));
            write(c,meta.toString().getBytes(StandardCharsets.UTF_8));int status=c.getResponseCode();if(status!=200&&status!=201)throw new HttpError(status);
            String location=c.getHeaderField("Location");if(location==null)throw new IOException("Google Drive-uploadsessie ontbreekt.");allowed(location,true);return location;
        }catch(JSONException e){throw new IOException("Ongeldige uploadmetadata.");}finally{c.disconnect();}
    }
    private Progress uploadRequest(String session,String range,byte[] bytes,long total) throws IOException {
        HttpsURLConnection c=connect(session,"PUT",true);
        try{
            c.setRequestProperty("Content-Type",MIME);c.setRequestProperty("Content-Range",range);write(c,bytes);
            int status=c.getResponseCode();
            if(status==200||status==201)return new Progress(total,true);
            if(status!=308)throw new HttpError(status);
            String confirmed=c.getHeaderField("Range");if(confirmed==null||confirmed.isEmpty())return new Progress(0,false);
            if(!confirmed.matches("bytes=0-[0-9]{1,12}"))throw new IOException("Ongeldige Drive-voortgang.");
            long next=Long.parseLong(confirmed.substring(8))+1;if(next>=total)throw new IOException("Google Drive heeft de upload nog niet afgerond.");
            return new Progress(next,false);
        }finally{c.disconnect();}
    }
    @Override public Progress put(String session,long offset,byte[] bytes,long total) throws IOException {
        if(!sizeValid(total)||offset<0||bytes.length==0||bytes.length>CHUNK||offset+bytes.length>total||(offset+bytes.length<total&&bytes.length%(256*1024)!=0))throw new IOException("Ongeldig uploaddeel.");
        return uploadRequest(session,"bytes "+offset+"-"+(offset+bytes.length-1)+"/"+total,bytes,total);
    }
    @Override public Progress probe(String session,long total) throws IOException {
        if(!sizeValid(total))throw new IOException("Ongeldige uploadgrootte.");return uploadRequest(session,"bytes */"+total,new byte[0],total);
    }
    @Override public InputStream download(String fileId) throws IOException {
        HttpsURLConnection c=connect(query(ROOT+"files/"+id(fileId),"alt","media"),"GET",false);
        try{
            int status=c.getResponseCode();if(status!=200)throw new HttpError(status);
            return new FilterInputStream(c.getInputStream()){
                @Override public int read(byte[] b,int off,int len) throws IOException{checkActive();return super.read(b,off,len);}
                @Override public int read() throws IOException{checkActive();return super.read();}
                @Override public void close() throws IOException{try{super.close();}finally{c.disconnect();}}
            };
        }catch(IOException|RuntimeException e){c.disconnect();throw e;}
    }
}
