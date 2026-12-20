package nl.memento.personal;

import android.app.Service;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.media.AudioFocusRequest;
import android.media.MediaPlayer;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.os.SystemClock;
import android.speech.tts.TextToSpeech;
import java.util.Locale;
import org.json.JSONObject;

/** Explicitly user-started, bounded timer; no microphone, network or background auto-start. */
public class MementoMindfulnessService extends Service {
    static final String STOP="nl.memento.personal.MIND_STOP";
    static volatile String runningId="";
    private static final String CHANNEL="memento_mindfulness_timer_v1";
    private final Handler handler=new Handler(Looper.getMainLooper());
    private PowerManager.WakeLock wake;
    private MediaPlayer forest,end;
    private TextToSpeech speech;
    private AudioManager manager;
    private AudioFocusRequest focus;
    private String id="";
    private boolean ending=false,hasFocus=false,speechReady=false;
    @Override public IBinder onBind(Intent i){return null;}
    private void broadcast(){sendBroadcast(new Intent("nl.memento.personal.INTEGRATION_CHANGED").setPackage(getPackageName()));}
    @Override public int onStartCommand(Intent intent,int flags,int startId){
        if(intent!=null&&STOP.equals(intent.getAction())){if(id.equals(intent.getStringExtra("id")))cancel();return START_NOT_STICKY;}
        if(!id.isEmpty())return START_NOT_STICKY;
        try{
            JSONObject row=MementoMindfulnessStore.active(this);
            if(row==null||intent==null||!row.getString("id").equals(intent.getStringExtra("id"))){stopSelf();return START_NOT_STICKY;}
            id=row.getString("id");runningId=id;
            long elapsed=SystemClock.elapsedRealtime()-row.getLong("startedElapsed"),remaining=row.getInt("durationSeconds")*1000L-elapsed;
            if(elapsed<0||remaining<=0){cancel();return START_NOT_STICKY;}
            String audio=row.getString("audio");
            NotificationManager notifications=getSystemService(NotificationManager.class);
            if(Build.VERSION.SDK_INT>=26){NotificationChannel channel=new NotificationChannel(CHANNEL,"Actieve meditatie",NotificationManager.IMPORTANCE_LOW);channel.setSound(null,null);channel.enableVibration(false);notifications.createNotificationChannel(channel);}
            Intent open=new Intent(this,MainActivity.class).setAction("nl.memento.personal.OPEN_INTEGRATION").putExtra("mementoRoute","mindfulness").addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP);
            PendingIntent content=PendingIntent.getActivity(this,971,open,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
            PendingIntent stop=PendingIntent.getService(this,972,new Intent(this,MementoMindfulnessService.class).setAction(STOP).putExtra("id",id),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
            Notification.Builder b=Build.VERSION.SDK_INT>=26?new Notification.Builder(this,CHANNEL):new Notification.Builder(this);
            b.setSmallIcon(R.drawable.memento_notification_icon).setColor(0xffa2cbbd).setContentTitle("Een moment voor jezelf").setContentText("Meditatie actief").setOngoing(true).setOnlyAlertOnce(true).setVisibility(Notification.VISIBILITY_PRIVATE).setContentIntent(content).addAction(new Notification.Action.Builder(0,"Stoppen",stop).build()).setWhen(System.currentTimeMillis()+remaining).setUsesChronometer(true);
            if(Build.VERSION.SDK_INT>=24)b.setChronometerCountDown(true);
            if(Build.VERSION.SDK_INT>=34)startForeground(971,b.build(),ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE|("silent".equals(audio)?0:ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK));
            else startForeground(971,b.build());
            PowerManager power=getSystemService(PowerManager.class);wake=power.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK,"Memento:Mindfulness");wake.setReferenceCounted(false);wake.acquire(remaining+15000);
            if(!"silent".equals(audio)&&requestFocus()){
                if("forest".equals(audio)){forest=MediaPlayer.create(this,R.raw.memento_forest_loop);if(forest!=null){forest.setLooping(true);forest.setVolume(.5f,.5f);forest.start();}}
                else if("guided".equals(audio))startSpeech(row.getString("technique"),remaining);
            }
            handler.postDelayed(this::finish,remaining);broadcast();
        }catch(Exception e){android.util.Log.w("MementoMindfulness","Foreground timer service failed",e);cancel();}
        return START_NOT_STICKY;
    }
    private boolean requestFocus(){
        manager=getSystemService(AudioManager.class);if(manager==null)return false;
        AudioManager.OnAudioFocusChangeListener listener=change->{if(change==AudioManager.AUDIOFOCUS_LOSS||change==AudioManager.AUDIOFOCUS_LOSS_TRANSIENT){if(forest!=null&&forest.isPlaying())forest.pause();if(speech!=null)speech.stop();hasFocus=false;}else if(change==AudioManager.AUDIOFOCUS_GAIN){hasFocus=true;if(!ending&&forest!=null&&!forest.isPlaying())forest.start();}};
        if(Build.VERSION.SDK_INT>=26){focus=new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK).setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build()).setOnAudioFocusChangeListener(listener,handler).build();hasFocus=manager.requestAudioFocus(focus)==AudioManager.AUDIOFOCUS_REQUEST_GRANTED;}
        else hasFocus=manager.requestAudioFocus(listener,AudioManager.STREAM_MUSIC,AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)==AudioManager.AUDIOFOCUS_REQUEST_GRANTED;
        return hasFocus;
    }
    private void startSpeech(String technique,long remaining){
        speech=new TextToSpeech(this,status->{
            if(ending||speech==null||status!=TextToSpeech.SUCCESS)return;
            android.speech.tts.Voice chosen=null;
            for(android.speech.tts.Voice voice:speech.getVoices()==null?java.util.Collections.<android.speech.tts.Voice>emptySet():speech.getVoices())if("nl".equals(voice.getLocale().getLanguage())&&!voice.isNetworkConnectionRequired()){chosen=voice;break;}
            if(chosen==null)return;speech.setVoice(chosen);speech.setSpeechRate(.85f);speechReady=true;
            speak("body".equals(technique)?"Breng je aandacht rustig naar je lichaam. Merk op wat je voelt.":"breath".equals(technique)?"Adem rustig in en ontspannen uit. Forceer niets.":"Breng je aandacht naar je ademhaling of een vast punt. Merk afleiding op en keer rustig terug.");
            if(remaining>90000)handler.postDelayed(()->speak("Je hoeft niets te bereiken. Breng je aandacht rustig terug."),remaining/2);
        });
    }
    private void speak(String text){if(speech!=null&&speechReady&&hasFocus&&!ending)speech.speak(text,TextToSpeech.QUEUE_FLUSH,null,"memento-"+SystemClock.elapsedRealtime());}
    private void releaseAudio(){if(forest!=null){forest.release();forest=null;}if(speech!=null){speech.stop();speech.shutdown();speech=null;}if(manager!=null&&focus!=null&&Build.VERSION.SDK_INT>=26)manager.abandonAudioFocusRequest(focus);focus=null;hasFocus=false;}
    private void finish(){
        if(ending)return;
        try{
            if(!MementoMindfulnessStore.finish(this,id)){JSONObject a=MementoMindfulnessStore.active(this);if(a!=null&&id.equals(a.optString("id"))){handler.postDelayed(this::finish,250);return;}cancel();return;}
            ending=true;handler.removeCallbacksAndMessages(null);releaseAudio();broadcast();
            end=MediaPlayer.create(this,R.raw.memento_notification);if(end!=null){end.setVolume(.45f,.45f);end.setOnCompletionListener(mp->stopSelf());end.start();handler.postDelayed(this::stopSelf,2000);}else stopSelf();
        }catch(Exception e){cancel();}
    }
    private void cancel(){ending=true;handler.removeCallbacksAndMessages(null);try{MementoMindfulnessStore.cancel(this,id);}catch(Exception ignored){}broadcast();stopSelf();}
    @Override public void onDestroy(){handler.removeCallbacksAndMessages(null);releaseAudio();if(end!=null){end.release();end=null;}if(wake!=null&&wake.isHeld())wake.release();if(id.equals(runningId))runningId="";stopForeground(true);super.onDestroy();}
}
