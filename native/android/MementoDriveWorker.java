package nl.memento.personal;

import android.accounts.Account;
import android.content.Context;
import androidx.annotation.NonNull;
import androidx.work.*;
import com.google.android.gms.auth.api.identity.AuthorizationResult;
import com.google.android.gms.tasks.Tasks;
import java.io.File;
import java.io.IOException;
import java.util.List;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.locks.ReentrantLock;
import static nl.memento.personal.MementoGoogleAuthorization.Service.DRIVE;

/** Delivers only a complete immutable ciphertext snapshot; never reads WebView data or opens consent. */
public final class MementoDriveWorker extends Worker {
    private static final String TAG="memento-drive-v1",PERIODIC=TAG+"-periodic";
    private static final ReentrantLock RUNNING=new ReentrantLock();
    public MementoDriveWorker(@NonNull Context context,@NonNull WorkerParameters parameters){super(context,parameters);}
    static MementoDriveQueue queue(Context c) throws IOException {return new MementoDriveQueue(new File(c.getNoBackupFilesDir(),"memento-drive-v1"));}
    private static Constraints constraints(){return new Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build();}
    static void schedule(Context c) throws IOException {
        MementoDriveQueue.State s=queue(c).read();if(!s.enabled())return;
        WorkManager wm=WorkManager.getInstance(c);
        wm.enqueueUniquePeriodicWork(PERIODIC,ExistingPeriodicWorkPolicy.KEEP,new PeriodicWorkRequest.Builder(MementoDriveWorker.class,1,TimeUnit.DAYS)
            .addTag(TAG).setConstraints(constraints()).setBackoffCriteria(BackoffPolicy.EXPONENTIAL,30,TimeUnit.SECONDS).build());
        if(s.pending())wm.enqueueUniqueWork(TAG+"-"+s.generation+"-"+s.operation,ExistingWorkPolicy.KEEP,new OneTimeWorkRequest.Builder(MementoDriveWorker.class)
            .addTag(TAG).setConstraints(constraints()).setBackoffCriteria(BackoffPolicy.EXPONENTIAL,30,TimeUnit.SECONDS).build());
    }
    static void cancel(Context c){WorkManager.getInstance(c).cancelAllWorkByTag(TAG);}
    @NonNull @Override public Result doWork(){
        if(!RUNNING.tryLock())return Result.retry();
        MementoDriveQueue q=null;MementoDriveQueue.State s=null;String token=null;
        try{
            Context c=getApplicationContext();q=queue(c);s=q.read();
            if(!s.enabled()||!s.pending()||isStopped())return Result.success();
            final MementoDriveQueue currentQueue=q;final String generation=s.generation,operation=s.operation;
            q.attempt(generation,operation,System.currentTimeMillis(),"uploading");
            final MementoDriveTransfer.Snapshot snapshot;
            try{snapshot=q.snapshot(s);}catch(IOException error){q.attempt(generation,operation,System.currentTimeMillis(),"local_error");return Result.success();}
            AuthorizationResult result=Tasks.await(MementoGoogleAuthorization.client(c).authorize(
                MementoGoogleAuthorization.request(DRIVE,new Account(s.email,"com.google"),false)),30,TimeUnit.SECONDS);
            try{token=MementoGoogleAuthorization.token(DRIVE,result);}
            catch(IOException e){q.attempt(generation,operation,System.currentTimeMillis(),"authorization_required");return Result.success();}
            MementoDriveApi api=new MementoDriveApi(token,()->isStopped()||!currentQueue.current(generation,operation));
            api.requireAccount(s.account);
            if(s.folder.isEmpty()){
                List<String> folders=api.folders(s.account);
                if(folders.size()>1){q.attempt(generation,operation,System.currentTimeMillis(),"folder_required");return Result.success();}
                String folder=folders.isEmpty()?api.generateId(s.account):folders.get(0);
                s=q.assignFolder(generation,folder);
            }
            api.ensureFolder(s.account,s.folder);
            if(s.fileId.isEmpty())s=q.assignFile(generation,operation,api.generateId(s.account));
            MementoDriveTransfer.Remote receipt=MementoDriveTransfer.upload(api,s.account,s.folder,s.fileId,snapshot);
            if(isStopped()||!q.current(generation,operation))return Result.success();
            q.confirmed(generation,operation,receipt,System.currentTimeMillis());
            // Retention deletion remains deliberately disabled until real restore and retention tests pass.
            return Result.success();
        }catch(Exception e){
            if(q==null||s==null||!s.pending()||isStopped()||!q.current(s.generation,s.operation))return Result.success();
            boolean auth=e instanceof MementoDriveApi.HttpError&&(((MementoDriveApi.HttpError)e).status==401||((MementoDriveApi.HttpError)e).status==403);
            if(auth&&token!=null)try{MementoGoogleAuthorization.invalidate(getApplicationContext(),token);}catch(Exception ignored){}
            try{q.attempt(s.generation,s.operation,System.currentTimeMillis(),auth?"authorization_required":"retry");}catch(IOException ignored){}
            return auth?Result.success():Result.retry();
        }finally{RUNNING.unlock();}
    }
}
