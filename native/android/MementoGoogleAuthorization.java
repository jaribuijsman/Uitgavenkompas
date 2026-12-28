package nl.memento.personal;

import android.accounts.Account;
import android.content.Context;
import com.google.android.gms.auth.api.identity.AuthorizationClient;
import com.google.android.gms.auth.api.identity.AuthorizationRequest;
import com.google.android.gms.auth.api.identity.AuthorizationResult;
import com.google.android.gms.auth.api.identity.ClearTokenRequest;
import com.google.android.gms.auth.api.identity.Identity;
import com.google.android.gms.auth.api.identity.RevokeAccessRequest;
import com.google.android.gms.common.api.Scope;
import java.io.IOException;
import java.util.Collections;
import java.util.List;

/** Shared, narrowly scoped Google authorization; credentials stay in Play Services/native memory. */
final class MementoGoogleAuthorization {
    private MementoGoogleAuthorization() {}
    enum Service {
        CALENDAR("https://www.googleapis.com/auth/calendar.events.readonly"),
        DRIVE("https://www.googleapis.com/auth/drive.file");
        final String scope;
        Service(String scope){this.scope=scope;}
        List<Scope> scopes(){return Collections.singletonList(new Scope(scope));}
    }
    static AuthorizationClient client(Context context){return Identity.getAuthorizationClient(context);}
    static AuthorizationRequest request(Service service,Account account,boolean chooseAccount){
        AuthorizationRequest.Builder builder=AuthorizationRequest.builder()
            .setRequestedScopes(service.scopes()).setOptOutIncludingGrantedScopes(true);
        if(account!=null)builder.setAccount(account);
        if(chooseAccount)builder.setPrompt(AuthorizationRequest.Prompt.SELECT_ACCOUNT);
        return builder.build();
    }
    static String token(Service service,AuthorizationResult result) throws IOException {
        if(result==null||result.hasResolution()||result.getGrantedScopes()==null
            ||!result.getGrantedScopes().contains(service.scope))throw new IOException("Google-toestemming ontbreekt.");
        String token=result.getAccessToken();
        if(token==null||token.isEmpty())throw new IOException("Google-toestemming ontbreekt.");
        return token;
    }
    static void invalidate(Context context,String token){
        if(token!=null&&!token.isEmpty())client(context).clearToken(ClearTokenRequest.builder().setToken(token).build());
    }
    static RevokeAccessRequest revoke(Service service,Account account){
        RevokeAccessRequest.Builder builder=RevokeAccessRequest.builder().setScopes(service.scopes());
        if(account!=null)builder.setAccount(account);
        return builder.build();
    }
}
