package nl.memento.personal;

import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import java.io.IOException;
import java.nio.ByteBuffer;
import java.nio.CharBuffer;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.util.Arrays;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/** Keystore wraps the recovery password; no recovery password or token is returned to the WebView. */
final class MementoDriveVault {
    private static final String ALIAS="memento.drive.recovery.v1";
    private static KeyStore store() throws Exception {KeyStore ks=KeyStore.getInstance("AndroidKeyStore");ks.load(null);return ks;}
    private static synchronized SecretKey key(boolean create) throws Exception {
        KeyStore ks=store();if(ks.containsAlias(ALIAS)){java.security.Key key=ks.getKey(ALIAS,null);if(!(key instanceof SecretKey))throw new IOException();return (SecretKey)key;}
        if(!create)throw new IOException("De lokale beveiligingssleutel ontbreekt.");
        KeyGenerator g=KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES,"AndroidKeyStore");
        g.init(new KeyGenParameterSpec.Builder(ALIAS,KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).setKeySize(256).setRandomizedEncryptionRequired(true).build());
        return g.generateKey();
    }
    private static byte[] aad(String generation,String account){return ("MementoDriveVault/v1\n"+generation+"\n"+account).getBytes(StandardCharsets.UTF_8);}
    static String wrap(char[] password,String generation,String account) throws Exception {
        if(password==null||password.length<12||password.length>1024)throw new IOException("Gebruik minimaal 12 tekens.");
        ByteBuffer encoded=StandardCharsets.UTF_8.newEncoder().encode(CharBuffer.wrap(password));byte[] plain=new byte[encoded.remaining()];encoded.get(plain);
        try{
            Cipher c=Cipher.getInstance("AES/GCM/NoPadding");c.init(Cipher.ENCRYPT_MODE,key(true));c.updateAAD(aad(generation,account));byte[] iv=c.getIV();
            if(iv==null||iv.length!=12)throw new IOException("Onbekende beveiligingsinstelling.");
            byte[] encrypted=c.doFinal(plain);return Base64.encodeToString(ByteBuffer.allocate(iv.length+encrypted.length).put(iv).put(encrypted).array(),Base64.NO_WRAP);
        }finally{Arrays.fill(plain,(byte)0);if(encoded.hasArray())Arrays.fill(encoded.array(),(byte)0);}
    }
    static char[] unwrap(MementoDriveQueue.State s) throws Exception {
        if(!s.enabled()||s.secret.length()>8192)throw new IOException("Geen back-upwachtwoord beschikbaar.");
        byte[] all=Base64.decode(s.secret,Base64.NO_WRAP);if(all.length<29)throw new IOException("Beveiligingsgegevens beschadigd.");
        Cipher c=Cipher.getInstance("AES/GCM/NoPadding");c.init(Cipher.DECRYPT_MODE,key(false),new GCMParameterSpec(128,Arrays.copyOf(all,12)));c.updateAAD(aad(s.generation,s.account));
        byte[] plain=c.doFinal(all,12,all.length-12);
        try{CharBuffer chars=StandardCharsets.UTF_8.newDecoder().decode(ByteBuffer.wrap(plain));char[] result=new char[chars.remaining()];chars.get(result);if(chars.hasArray())Arrays.fill(chars.array(),'\0');if(result.length<12||result.length>1024){Arrays.fill(result,'\0');throw new IOException();}return result;}
        finally{Arrays.fill(plain,(byte)0);}
    }
    /** Called only after the durable queue has been disabled. Old cloud files remain decryptable using the user's own password. */
    static synchronized void forget() throws Exception {store().deleteEntry(ALIAS);}
}
