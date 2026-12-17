package nl.memento.personal;

import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.*;
import java.net.*;
import java.util.Arrays;
import java.util.HashSet;
import java.util.concurrent.atomic.AtomicBoolean;
import javax.net.ssl.HttpsURLConnection;

@CapacitorPlugin(name = "MementoUpdates")
public class MementoUpdates extends Plugin {
    private final AtomicBoolean busy = new AtomicBoolean(false);
    private static final long LIMIT = 150L * 1024 * 1024;

    @PluginMethod public void openRelease(PluginCall call) {
        String tag = call.getString("tag");
        if (tag == null || !tag.matches("android-v[0-9]+\\.[0-9]+\\.[0-9]+")) {
            call.reject("Ongeldige release"); return;
        }
        if (!busy.compareAndSet(false, true)) { call.reject("Download loopt al"); return; }
        if (Build.VERSION.SDK_INT >= 26 && !getContext().getPackageManager().canRequestPackageInstalls()) {
            getActivity().runOnUiThread(() -> {
                try {
                    getActivity().startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                        Uri.parse("package:" + getContext().getPackageName())));
                    JSObject result = new JSObject(); result.put("permissionRequired", true); call.resolve(result);
                } catch (Exception e) { call.reject("Installatietoestemming niet beschikbaar", e); }
                finally { busy.set(false); }
            });
            return;
        }
        new Thread(() -> {
            File dir = new File(getContext().getCacheDir(), "memento-updates");
            File apk = new File(dir, "Memento-release.apk");
            try {
                if (!dir.exists() && !dir.mkdirs()) throw new IOException("Opslag niet beschikbaar");
                if (apk.exists() && !apk.delete()) throw new IOException("Oude download niet verwijderd");
                fetch(tag, apk);
                verify(apk, tag);
                getActivity().runOnUiThread(() -> {
                    try {
                        Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName()+".mementoupdates", apk);
                        Intent intent = new Intent(Intent.ACTION_VIEW);
                        intent.setDataAndType(uri, "application/vnd.android.package-archive");
                        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                        getActivity().startActivity(intent);
                        JSObject result = new JSObject(); result.put("installerOpened", true); call.resolve(result);
                    } catch (Exception e) { call.reject("Android-installatie kon niet worden geopend", e); }
                    finally { busy.set(false); }
                });
            } catch (Exception e) {
                apk.delete(); busy.set(false); call.reject(e.getMessage()==null?"Download mislukt":e.getMessage(), e);
            }
        }).start();
    }
    private void fetch(String tag, File target) throws Exception {
        URL url = new URL("https://github.com/jaribuijsman/Uitgavenkompas/releases/download/"+tag+"/Memento-release.apk");
        for (int n=0;n<6;n++) {
            String host=url.getHost();
            if (!"https".equals(url.getProtocol()) || !("github.com".equals(host)||host.endsWith(".githubusercontent.com")))
                throw new IOException("Onbekende downloadserver");
            HttpsURLConnection c=(HttpsURLConnection)url.openConnection();
            c.setInstanceFollowRedirects(false); c.setConnectTimeout(20000); c.setReadTimeout(30000);
            try {
                int status=c.getResponseCode();
                if (status>=300 && status<400) {
                    String next=c.getHeaderField("Location"); if(next==null)throw new IOException("Ongeldige downloadlink");
                    url=new URL(url,next); continue;
                }
                if(status!=200)throw new IOException("Download HTTP "+status);
                if(c.getContentLengthLong()>LIMIT)throw new IOException("Update te groot");
                try(InputStream in=c.getInputStream();FileOutputStream out=new FileOutputStream(target)){
                    byte[] buf=new byte[32768];long total=0;int len;
                    while((len=in.read(buf))!=-1){total+=len;if(total>LIMIT)throw new IOException("Update te groot");out.write(buf,0,len);}
                    if(total==0)throw new IOException("Lege update");
                }
                return;
            } finally { c.disconnect(); }
        }
        throw new IOException("Te veel downloadverwijzingen");
    }
    @SuppressWarnings("deprecation") private void verify(File apk,String tag) throws Exception {
        PackageManager pm=getContext().getPackageManager();
        int flags=Build.VERSION.SDK_INT>=28?PackageManager.GET_SIGNING_CERTIFICATES:PackageManager.GET_SIGNATURES;
        PackageInfo installed=pm.getPackageInfo(getContext().getPackageName(),flags);
        PackageInfo candidate=pm.getPackageArchiveInfo(apk.getAbsolutePath(),flags);
        if(candidate==null||!installed.packageName.equals(candidate.packageName)||!tag.substring(9).equals(candidate.versionName))
            throw new IOException("APK komt niet overeen met Memento-release");
        long oldCode=Build.VERSION.SDK_INT>=28?installed.getLongVersionCode():installed.versionCode;
        long newCode=Build.VERSION.SDK_INT>=28?candidate.getLongVersionCode():candidate.versionCode;
        if(newCode<=oldCode)throw new IOException("Update is niet nieuwer");
        Signature[] a=Build.VERSION.SDK_INT>=28?installed.signingInfo.getApkContentsSigners():installed.signatures;
        Signature[] b=Build.VERSION.SDK_INT>=28?candidate.signingInfo.getApkContentsSigners():candidate.signatures;
        if(a==null||b==null||a.length==0||!new HashSet<>(Arrays.asList(a)).equals(new HashSet<>(Arrays.asList(b))))
            throw new IOException("Ondertekeningssleutel komt niet overeen");
    }
}
