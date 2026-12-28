package nl.memento.personal;

import android.app.Activity;
import android.content.Context;
import android.content.SharedPreferences;
import android.net.Uri;
import androidx.activity.result.ActivityResult;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.IntentSenderRequest;
import androidx.activity.result.contract.ActivityResultContracts;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.auth.api.identity.AuthorizationClient;
import com.google.android.gms.auth.api.identity.AuthorizationResult;
import com.google.android.gms.common.ConnectionResult;
import com.google.android.gms.common.GoogleApiAvailability;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import javax.net.ssl.HttpsURLConnection;
import static nl.memento.personal.MementoGoogleAuthorization.Service.CALENDAR;

/** Android-only read-only calendar access. Never expose a Google bearer token to JavaScript. */
@CapacitorPlugin(name="MementoGoogle")
public final class MementoGoogle extends Plugin {
    private static final String PREFS="memento_native_google_v1", CALENDAR_ENABLED="calendar_enabled";
    private static final int MAX_RESPONSE=8*1024*1024;
    private static final long MAX_RANGE_SECONDS=10L*366*24*60*60;
    private final ExecutorService io=Executors.newFixedThreadPool(2);
    private ActivityResultLauncher<IntentSenderRequest> consentLauncher;
    private PluginCall consentCall;
    private long consentEpoch;
    private volatile long calendarEpoch;
    private volatile boolean destroyed=false;
    private SharedPreferences prefs(){return getContext().getSharedPreferences(PREFS,Context.MODE_PRIVATE);}
    private boolean enabled(){return prefs().getBoolean(CALENDAR_ENABLED,false);}
    private boolean available(){
        return GoogleApiAvailability.getInstance().isGooglePlayServicesAvailable(getContext())==ConnectionResult.SUCCESS;
    }
    private static JSObject connection(boolean connected,String reason){
        JSObject out=new JSObject();out.put("connected",connected);out.put("reason",reason);return out;
    }
    private boolean current(long epoch){return !destroyed&&calendarEpoch==epoch;}
    private void settleConsent(boolean ok,String reason){
        PluginCall call=consentCall;consentCall=null;
        if(call!=null)call.resolve(connection(ok,reason));
    }
    private void completeConsent(AuthorizationResult result){
        if(consentCall==null)return;
        if(!current(consentEpoch)){settleConsent(false,"cancelled");return;}
        try{
            MementoGoogleAuthorization.token(CALENDAR,result);
            if(!prefs().edit().putBoolean(CALENDAR_ENABLED,true).commit())throw new IOException();
            settleConsent(true,"connected");
        }catch(Exception e){settleConsent(false,"permission");}
    }
    private void onConsentResult(ActivityResult result){
        if(consentCall==null)return;
        if(result.getResultCode()!=Activity.RESULT_OK||result.getData()==null){settleConsent(false,"cancelled");return;}
        try{completeConsent(MementoGoogleAuthorization.client(getActivity()).getAuthorizationResultFromIntent(result.getData()));}
        catch(Exception e){settleConsent(false,"permission");}
    }
    @PluginMethod public void calendarState(PluginCall call){
        JSObject out=new JSObject();out.put("configured",enabled());out.put("available",available());call.resolve(out);
    }
    @PluginMethod public void connectCalendar(PluginCall call){
        boolean interactive=Boolean.TRUE.equals(call.getBoolean("interactive",false));
        getActivity().runOnUiThread(()->{
            if(destroyed){call.resolve(connection(false,"unavailable"));return;}
            if(!interactive&&!enabled()){call.resolve(connection(false,"not_configured"));return;}
            if(!available()){call.resolve(connection(false,"unavailable"));return;}
            if(consentCall!=null){call.resolve(connection(false,"busy"));return;}
            consentCall=call;consentEpoch=calendarEpoch;
            try{
                AuthorizationClient client=MementoGoogleAuthorization.client(getActivity());
                client.authorize(MementoGoogleAuthorization.request(CALENDAR,null,interactive))
                    .addOnSuccessListener(result->{
                        if(consentCall!=call||!current(consentEpoch)){if(consentCall==call)settleConsent(false,"cancelled");return;}
                        if(!result.hasResolution()){completeConsent(result);return;}
                        if(!interactive){settleConsent(false,"permission");return;}
                        try{
                            if(consentLauncher==null)consentLauncher=getActivity().getActivityResultRegistry().register(
                                "memento-google-calendar-consent-"+java.util.UUID.randomUUID(),new ActivityResultContracts.StartIntentSenderForResult(),this::onConsentResult);
                            if(result.getPendingIntent()==null)throw new IOException();
                            consentLauncher.launch(new IntentSenderRequest.Builder(result.getPendingIntent().getIntentSender()).build());
                        }catch(Exception e){settleConsent(false,"unavailable");}
                    })
                    .addOnFailureListener(error->{if(consentCall==call)settleConsent(false,"unavailable");});
            }catch(Exception e){if(consentCall==call)settleConsent(false,"unavailable");}
        });
    }
    private static Uri pageUrl(String start,String end,String page){
        Instant a=Instant.parse(start),b=Instant.parse(end);
        long seconds=b.getEpochSecond()-a.getEpochSecond();
        if(seconds<1||seconds>MAX_RANGE_SECONDS||page.length()>16384)throw new IllegalArgumentException();
        Uri.Builder builder=Uri.parse("https://www.googleapis.com/calendar/v3/calendars/primary/events").buildUpon()
            .appendQueryParameter("timeMin",a.toString()).appendQueryParameter("timeMax",b.toString())
            .appendQueryParameter("singleEvents","true").appendQueryParameter("orderBy","startTime")
            .appendQueryParameter("maxResults","250");
        if(!page.isEmpty())builder.appendQueryParameter("pageToken",page);
        return builder.build();
    }
    @PluginMethod public void calendarPage(PluginCall call){
        final long epoch=calendarEpoch;
        if(!enabled()||destroyed){call.reject("Google Agenda is niet verbonden.","AUTH_REQUIRED");return;}
        final Uri url;
        try{url=pageUrl(call.getString("start",""),call.getString("end",""),call.getString("pageToken",""));}
        catch(Exception e){call.reject("Ongeldige agendaperiode.","INVALID_RANGE");return;}
        if(!available()){call.reject("Google Play-services zijn niet beschikbaar.","UNAVAILABLE");return;}
        try{
            MementoGoogleAuthorization.client(getContext()).authorize(MementoGoogleAuthorization.request(CALENDAR,null,false))
                .addOnSuccessListener(result->{
                    if(!current(epoch)||!enabled()){call.reject("Google Agenda is ontkoppeld.","AUTH_REQUIRED");return;}
                    final String token;
                    try{token=MementoGoogleAuthorization.token(CALENDAR,result);}
                    catch(Exception e){call.reject("Google-toestemming ontbreekt. Herstel je verbinding.","AUTH_REQUIRED");return;}
                    try{io.execute(()->readPage(call,url,token,epoch));}
                    catch(Exception e){call.reject("Google Agenda is tijdelijk niet beschikbaar.","UNAVAILABLE");}
                })
                .addOnFailureListener(error->call.reject("Google Agenda kon niet worden bereikt.","UNAVAILABLE"));
        }catch(Exception e){call.reject("Google Agenda kon niet worden bereikt.","UNAVAILABLE");}
    }
    private void readPage(PluginCall call,Uri uri,String token,long epoch){
        HttpsURLConnection conn=null;
        try{
            if(!current(epoch)||!enabled()){call.reject("Google Agenda is ontkoppeld.","AUTH_REQUIRED");return;}
            conn=(HttpsURLConnection)new URL(uri.toString()).openConnection();
            conn.setInstanceFollowRedirects(false);conn.setConnectTimeout(15000);conn.setReadTimeout(20000);conn.setUseCaches(false);
            conn.setRequestProperty("Authorization","Bearer "+token);conn.setRequestProperty("Accept","application/json");
            int status=conn.getResponseCode();
            if(status==401){MementoGoogleAuthorization.invalidate(getContext(),token);call.reject("Google-sessie verlopen. Herstel je verbinding.","AUTH_REQUIRED");return;}
            if(status==403){call.reject("Google weigert toegang. Controleer de Calendar API en toestemming.","FORBIDDEN");return;}
            if(status!=200){call.reject("Google Agenda is tijdelijk niet beschikbaar (HTTP "+status+").","NETWORK");return;}
            ByteArrayOutputStream bytes=new ByteArrayOutputStream();
            try(InputStream in=conn.getInputStream()){
                byte[] buffer=new byte[8192];
                for(int n;(n=in.read(buffer))!=-1;){if(bytes.size()+n>MAX_RESPONSE)throw new IOException();bytes.write(buffer,0,n);}
            }
            if(!current(epoch)||!enabled()){call.reject("Google Agenda is ontkoppeld.","AUTH_REQUIRED");return;}
            JSObject response=new JSObject(new String(bytes.toByteArray(),StandardCharsets.UTF_8));
            // An error/truncated body must never become an empty successful calendar snapshot.
            if(!"calendar#events".equals(response.optString("kind"))||response.has("error"))throw new IOException();
            if(response.optJSONArray("items")==null){
                if(response.has("items"))throw new IOException();
                response.put("items",new org.json.JSONArray());
            }
            call.resolve(response);
        }catch(Exception e){call.reject("Google-afspraken konden niet volledig worden opgehaald.","NETWORK");}
        finally{if(conn!=null)conn.disconnect();}
    }
    @PluginMethod public void disconnectCalendar(PluginCall call){
        getActivity().runOnUiThread(()->{
            ++calendarEpoch;
            if(!prefs().edit().putBoolean(CALENDAR_ENABLED,false).commit()){
                call.reject("Ontkoppelen kon niet veilig worden opgeslagen.");return;
            }
            if(consentCall!=null)settleConsent(false,"cancelled");
            // Scope-specific revoke. A provider-side broader revocation is never hidden.
            try{
                MementoGoogleAuthorization.client(getContext()).revokeAccess(MementoGoogleAuthorization.revoke(CALENDAR,null))
                    .addOnSuccessListener(value->{JSObject out=new JSObject();out.put("revoked",true);call.resolve(out);})
                    .addOnFailureListener(error->{JSObject out=new JSObject();out.put("revoked",false);call.resolve(out);});
            }catch(Exception e){JSObject out=new JSObject();out.put("revoked",false);call.resolve(out);}
        });
    }
    @Override protected void handleOnDestroy(){
        destroyed=true;++calendarEpoch;consentCall=null;io.shutdownNow();
        if(consentLauncher!=null){consentLauncher.unregister();consentLauncher=null;}
        super.handleOnDestroy();
    }
}
