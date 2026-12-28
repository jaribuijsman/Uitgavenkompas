package nl.memento.personal;

import android.accounts.Account;
import android.app.Activity;
import android.util.Base64;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.IntentSenderRequest;
import androidx.activity.result.contract.ActivityResultContracts;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.auth.api.identity.AuthorizationResult;
import com.google.android.gms.tasks.Tasks;
import java.io.*;
import java.util.*;
import java.util.concurrent.*;
import static nl.memento.personal.MementoGoogleAuthorization.Service.DRIVE;

/** Explicit native Drive consent, password wrapping, snapshot staging and verified restore transport. */
@CapacitorPlugin(name="MementoDriveBackup")
public final class MementoDriveBackup extends Plugin {
    private final ExecutorService io=Executors.newSingleThreadExecutor();
    private volatile PluginCall connecting;
    private volatile Draft draft;
    private volatile boolean destroyed;
    private ActivityResultLauncher<IntentSenderRequest> launcher;
    private Stage stage;
    private Download download;
    private static final long DRAFT_TTL=10*60*1000L;
    private static final class Draft {
        final String id=UUID.randomUUID().toString(),account,email;final List<String> folders;final long expires=System.currentTimeMillis()+DRAFT_TTL;
        Draft(MementoDriveApi.AccountIdentity identity,List<String> folders){account=identity.permissionId;email=identity.email;this.folders=new ArrayList<>(folders);}
    }
    private static final class Stage {
        final String operation=UUID.randomUUID().toString(),generation;final long capturedAt;final File part;final MementoCloudCipher cipher;
        Stage(MementoDriveQueue q,MementoDriveQueue.State s,long size,long capturedAt,char[] password) throws Exception {
            generation=s.generation;this.capturedAt=capturedAt;part=q.part(operation);cipher=new MementoCloudCipher(part,size,password);
        }
    }
    private static final class Download {
        final String id;final File file;final long size;long offset;
        Download(String id,File file){this.id=id;this.file=file;size=file.length();}
    }
    private MementoDriveQueue queue() throws IOException{return MementoDriveWorker.queue(getContext());}
    private boolean foreground(){return !destroyed&&getActivity() instanceof MainActivity&&((MainActivity)getActivity()).cloudForeground();}
    private void requireForeground() throws IOException{if(!foreground())throw new IOException("Open Memento om deze actie uit te voeren.");}
    private static JSObject state(MementoDriveQueue.State s){
        JSObject out=new JSObject();out.put("enabled",s.enabled());out.put("pending",s.pending());out.put("generation",s.generation);out.put("email",s.email);
        out.put("status",s.status);out.put("folderId",s.folder);out.put("snapshotAt",s.snapshotAt);out.put("lastSnapshot",s.lastSnapshot);out.put("lastSuccess",s.lastSuccess);out.put("lastAttempt",s.lastAttempt);return out;
    }
    @Override public void load(){
        try{
            MementoDriveQueue q=queue();q.cleanOrphans();
            File[] files=q.root.listFiles();if(files!=null)for(File f:files)if(f.getName().matches("restore-[a-f0-9-]{36}\\.memento"))f.delete();
            MementoDriveWorker.schedule(getContext());
        }catch(Exception ignored){/* read errors are reported by getState, never reset */}
    }
    @PluginMethod public void getState(PluginCall call){try{call.resolve(state(queue().read()));}catch(Exception e){call.reject("Back-upstatus niet beschikbaar.");}}
    private void settle(PluginCall call,JSObject result,String error){
        if(connecting!=call)return;connecting=null;
        if(error!=null)call.reject(error);else call.resolve(result);
    }
    private void complete(PluginCall call,AuthorizationResult result,MementoDriveQueue.State initial){
        try{
            String token=MementoGoogleAuthorization.token(DRIVE,result);
            io.execute(()->{
                try{
                    MementoDriveApi api=new MementoDriveApi(token,()->destroyed||connecting!=call);
                    MementoDriveApi.AccountIdentity identity=api.account();
                    if(initial.enabled()&&!initial.account.equals(identity.permissionId))throw new IOException("Ander account.");
                    List<String> folders=api.folders(identity.permissionId);
                    MementoDriveQueue.State now=queue().read();
                    if(!now.generation.equals(initial.generation)||connecting!=call||destroyed)throw new IOException("Verbinding gewijzigd.");
                    Draft d=new Draft(identity,folders);draft=d;
                    JSObject response=new JSObject();response.put("connected",true);response.put("connectionId",d.id);response.put("email",d.email);JSArray folderIds=new JSArray();for(String folder:d.folders)folderIds.put(folder);response.put("folders",folderIds);response.put("enabled",now.enabled());response.put("folderId",now.folder);
                    settle(call,response,null);
                    if(now.enabled())try{MementoDriveWorker.schedule(getContext());}catch(Exception ignored){}
                }catch(Exception e){settle(call,null,"Google Drive kon niet veilig worden gekoppeld. Controleer het account en de toestemming.");}
            });
        }catch(Exception e){settle(call,null,"Google Drive-toestemming ontbreekt.");}
    }
    @PluginMethod public void connectDrive(PluginCall call){
        getActivity().runOnUiThread(()->{
            try{
                requireForeground();if(connecting!=null)throw new IOException("Er is al een Google-aanmelding bezig.");
                MementoDriveQueue.State initial=queue().read();draft=null;connecting=call;
                Account account=initial.enabled()?new Account(initial.email,"com.google"):null;
                MementoGoogleAuthorization.client(getActivity()).authorize(MementoGoogleAuthorization.request(DRIVE,account,account==null))
                    .addOnSuccessListener(result->{
                        if(connecting!=call||destroyed)return;
                        if(!result.hasResolution()){complete(call,result,initial);return;}
                        try{
                            if(launcher!=null)launcher.unregister();
                            launcher=getActivity().getActivityResultRegistry().register("memento-drive-consent-"+UUID.randomUUID(),new ActivityResultContracts.StartIntentSenderForResult(),answer->{
                                if(connecting!=call||destroyed)return;
                                if(answer.getResultCode()!=Activity.RESULT_OK||answer.getData()==null){JSObject out=new JSObject();out.put("connected",false);out.put("reason","cancelled");settle(call,out,null);return;}
                                try{complete(call,MementoGoogleAuthorization.client(getActivity()).getAuthorizationResultFromIntent(answer.getData()),initial);}catch(Exception e){settle(call,null,"Google Drive-toestemming ontbreekt.");}
                            });
                            if(result.getPendingIntent()==null)throw new IOException();
                            launcher.launch(new IntentSenderRequest.Builder(result.getPendingIntent().getIntentSender()).build());
                        }catch(Exception e){settle(call,null,"Google-aanmelding kon niet worden geopend.");}
                    }).addOnFailureListener(error->settle(call,null,"Google Drive-aanmelding niet voltooid."));
            }catch(Exception e){if(connecting==call)settle(call,null,"Google Drive-aanmelding niet voltooid.");else call.reject("Google Drive-aanmelding niet beschikbaar.");}
        });
    }
    private Draft requireDraft(PluginCall call) throws IOException {
        requireForeground();Draft d=draft;
        if(d==null||!d.id.equals(call.getString("connectionId"))||System.currentTimeMillis()>d.expires)throw new IOException("Koppel Google Drive opnieuw.");
        return d;
    }
    private boolean schedule(){try{MementoDriveWorker.schedule(getContext());return true;}catch(Exception e){return false;}}
    @PluginMethod public synchronized void enableDrive(PluginCall call){
        char[] password=null;
        try{
            Draft d=requireDraft(call);String folder=call.getString("folderId","");
            if(d.folders.isEmpty()?!folder.isEmpty():!d.folders.contains(folder))throw new IOException("Kies een bestaande Memento-back-uplocatie.");
            if(queue().read().enabled())throw new IOException("Back-up is al actief.");
            String value=call.getString("password","");password=value.toCharArray();String generation=UUID.randomUUID().toString();
            String wrapped=MementoDriveVault.wrap(password,generation,d.account);
            JSObject response=state(queue().enable(generation,d.account,d.email,folder,wrapped));response.put("scheduled",schedule());call.resolve(response);
        }catch(Exception e){call.reject("Automatische back-up kon niet veilig worden ingeschakeld.");}
        finally{if(password!=null)Arrays.fill(password,'\0');}
    }
    @PluginMethod public synchronized void disableDrive(PluginCall call){
        try{
            requireForeground();draft=null;PluginCall pending=connecting;connecting=null;if(pending!=null)pending.reject("Google-aanmelding geannuleerd.");
            abortStage();clearDownload();MementoDriveQueue q=queue();q.disable();
            boolean cancelled=true,forgotten=true;
            try{MementoDriveWorker.cancel(getContext());}catch(Exception e){cancelled=false;}
            try{MementoDriveVault.forget();}catch(Exception e){forgotten=false;}
            JSObject response=state(q.read());response.put("cancelRequested",cancelled);response.put("keyForgotten",forgotten);response.put("remoteRevoked",false);call.resolve(response);
        }catch(Exception e){call.reject("Uitschakelen kon niet veilig worden opgeslagen.");}
    }
    @PluginMethod public synchronized void selectFolder(PluginCall call){
        try{
            Draft d=requireDraft(call);String folder=draftFolder(d,call);MementoDriveQueue q=queue();MementoDriveQueue.State s=q.read();
            if(!s.enabled()||!s.account.equals(d.account)||!s.folder.isEmpty())throw new IOException();
            JSObject response=state(q.assignFolder(s.generation,folder));response.put("scheduled",schedule());call.resolve(response);
        }catch(Exception e){call.reject("Back-uplocatie kon niet veilig worden gekozen.");}
    }
    @PluginMethod public void retryDrive(PluginCall call){
        try{requireForeground();MementoDriveQueue.State s=queue().read();if(!s.enabled())throw new IOException();JSObject out=state(s);out.put("scheduled",schedule());call.resolve(out);}
        catch(Exception e){call.reject("Back-upplanning niet beschikbaar.");}
    }
    private void abortStage(){Stage old=stage;stage=null;if(old!=null){try{old.cipher.close();}catch(Exception ignored){}old.part.delete();}}
    private Stage requireStage(PluginCall call) throws IOException {
        requireForeground();Stage s=stage;if(s==null||!s.operation.equals(call.getString("id")))throw new IOException("Geen actieve back-up.");
        MementoDriveQueue.State now=queue().read();if(!now.generation.equals(s.generation)||now.pending())throw new IOException("Back-upconfiguratie gewijzigd.");return s;
    }
    @PluginMethod public synchronized void beginStage(PluginCall call){
        char[] password=null;
        try{
            requireForeground();MementoDriveQueue q=queue();MementoDriveQueue.State s=q.read();Integer size=call.getInt("size");
            if(stage!=null||!s.enabled()||s.pending()||!s.generation.equals(call.getString("generation"))||size==null)throw new IOException();
            password=MementoDriveVault.unwrap(s);stage=new Stage(q,s,size,System.currentTimeMillis(),password);
            JSObject response=new JSObject();response.put("id",stage.operation);call.resolve(response);
        }catch(Exception e){call.reject("Versleutelde back-up kon niet worden gestart.");}
        finally{if(password!=null)Arrays.fill(password,'\0');}
    }
    @PluginMethod public synchronized void appendStage(PluginCall call){
        Stage s;try{s=requireStage(call);}catch(Exception e){call.reject("Geen actieve back-up.");return;}
        byte[] bytes=null;
        try{
            Integer offset=call.getInt("offset");String data=call.getString("data","");
            if(offset==null||data.length()>4*((MementoCloudCipher.CHUNK+2)/3))throw new IOException();
            bytes=Base64.decode(data,Base64.DEFAULT);s.cipher.append(offset,bytes);call.resolve();
        }catch(Exception e){abortStage();call.reject("Versleutelde back-up onvolledig.");}
        finally{if(bytes!=null)Arrays.fill(bytes,(byte)0);}
    }
    @PluginMethod public synchronized void finishStage(PluginCall call){
        Stage s;try{s=requireStage(call);}catch(Exception e){call.reject("Geen actieve back-up.");return;}
        try{
            s.cipher.finish();requireForeground();queue().commitStage(s.generation,s.operation,s.capturedAt);stage=null;
            JSObject response=state(queue().read());response.put("scheduled",schedule());call.resolve(response);
        }catch(Exception e){abortStage();call.reject("Lokale back-up kon niet worden bevestigd.");}
    }
    @PluginMethod public synchronized void abortStage(PluginCall call){if(stage!=null&&stage.operation.equals(call.getString("id")))abortStage();call.resolve();}
    private MementoDriveApi draftApi(Draft d) throws Exception {
        AuthorizationResult result=Tasks.await(MementoGoogleAuthorization.client(getContext()).authorize(MementoGoogleAuthorization.request(DRIVE,new Account(d.email,"com.google"),false)),30,TimeUnit.SECONDS);
        String token=MementoGoogleAuthorization.token(DRIVE,result);
        MementoDriveApi api=new MementoDriveApi(token,()->!foreground()||draft!=d||System.currentTimeMillis()>d.expires);api.requireAccount(d.account);return api;
    }
    private static String draftFolder(Draft d,PluginCall call) throws IOException {String folder=call.getString("folderId","");if(!d.folders.contains(folder))throw new IOException("Onbekende Memento-map.");return folder;}
    @PluginMethod public void listBackups(PluginCall call){
        try{
            Draft d=requireDraft(call);String folder=draftFolder(d,call);
            io.execute(()->{try{
                List<MementoDriveTransfer.Remote> backups=draftApi(d).backups(d.account,folder);backups.sort(Comparator.comparingLong((MementoDriveTransfer.Remote r)->r.createdAt).reversed());
                JSArray list=new JSArray();for(MementoDriveTransfer.Remote r:backups){r.require(r.fileId,folder);JSObject row=new JSObject();row.put("id",r.fileId);row.put("at",r.createdAt);row.put("size",r.size);list.put(row);}
                requireForeground();if(draft!=d)throw new IOException();JSObject out=new JSObject();out.put("backups",list);call.resolve(out);
            }catch(Exception e){call.reject("Herstelpunten konden niet volledig worden opgehaald.");}});
        }catch(Exception e){call.reject("Kies eerst je Google-account en back-uplocatie.");}
    }
    @PluginMethod public void beginDownload(PluginCall call){
        try{
            Draft d=requireDraft(call);String folder=draftFolder(d,call),fileId=MementoDriveTransfer.id(call.getString("fileId"));
            io.execute(()->{
                File dest=null;
                try{
                    synchronized(this){if(download!=null)throw new IOException("Er is al een download.");}
                    String id=UUID.randomUUID().toString();dest=new File(queue().root,"restore-"+id+".memento");
                    MementoDriveTransfer.restore(draftApi(d),d.account,folder,fileId,dest);
                    synchronized(this){requireForeground();if(draft!=d||download!=null)throw new IOException();download=new Download(id,dest);dest=null;JSObject out=new JSObject();out.put("id",id);out.put("size",download.size);call.resolve(out);}
                }catch(Exception e){call.reject("Cloudbestand niet volledig gedownload of gecontroleerd.");}
                finally{if(dest!=null)dest.delete();}
            });
        }catch(Exception e){call.reject("Kies eerst een geldig herstelpunt.");}
    }
    @PluginMethod public synchronized void readDownload(PluginCall call){
        try{
            requireForeground();Download d=download;Integer offset=call.getInt("offset");
            if(d==null||!d.id.equals(call.getString("id"))||offset==null||offset!=d.offset||d.offset>=d.size)throw new IOException();
            byte[] bytes=new byte[(int)Math.min(MementoCloudCipher.CHUNK,d.size-d.offset)];
            try(RandomAccessFile in=new RandomAccessFile(d.file,"r")){if(in.length()!=d.size)throw new IOException();in.seek(d.offset);in.readFully(bytes);}
            d.offset+=bytes.length;JSObject out=new JSObject();out.put("data",Base64.encodeToString(bytes,Base64.NO_WRAP));out.put("next",d.offset);call.resolve(out);
        }catch(Exception e){call.reject("Herstelbestand is niet beschikbaar.");}
    }
    private void clearDownload(){Download old=download;download=null;if(old!=null)old.file.delete();}
    @PluginMethod public synchronized void endDownload(PluginCall call){if(download!=null&&download.id.equals(call.getString("id")))clearDownload();call.resolve();}
    @Override protected synchronized void handleOnPause(){abortStage();clearDownload();super.handleOnPause();}
    @Override protected synchronized void handleOnDestroy(){destroyed=true;connecting=null;draft=null;abortStage();clearDownload();io.shutdownNow();if(launcher!=null){launcher.unregister();launcher=null;}super.handleOnDestroy();}
}
