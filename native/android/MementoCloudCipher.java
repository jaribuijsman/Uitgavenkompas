package nl.memento.personal;

import java.io.*;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.Arrays;
import javax.crypto.Cipher;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.PBEKeySpec;
import javax.crypto.spec.SecretKeySpec;

/** Streaming encoder for the existing MFCENC01 format; no plaintext file. */
final class MementoCloudCipher implements AutoCloseable {
    static final int CHUNK=256*1024, HEADER=40, TAG=16, ITERATIONS=600000;
    final long total;
    private final FileOutputStream out;
    private final Cipher cipher;
    private long offset;
    private boolean closed;
    MementoCloudCipher(File part,long total,char[] password) throws Exception {
        if(total<22||total>MementoDriveTransfer.MAX_BYTES-HEADER-TAG||password==null||password.length<12)throw new IOException("Ongeldige back-upgrootte of wachtwoord.");
        this.total=total;
        byte[] header=new byte[HEADER],salt=new byte[16],iv=new byte[12],raw=null;
        SecureRandom random=new SecureRandom();random.nextBytes(salt);random.nextBytes(iv);
        ByteBuffer.wrap(header).put("MFCENC01".getBytes(StandardCharsets.US_ASCII)).put(salt).put(iv).putInt(ITERATIONS);
        PBEKeySpec spec=new PBEKeySpec(password,salt,ITERATIONS,256);
        try{
            raw=SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).getEncoded();
            cipher=Cipher.getInstance("AES/GCM/NoPadding");cipher.init(Cipher.ENCRYPT_MODE,new SecretKeySpec(raw,"AES"),new GCMParameterSpec(128,iv));cipher.updateAAD(header);
        }finally{spec.clearPassword();if(raw!=null)Arrays.fill(raw,(byte)0);}
        if(!part.createNewFile())throw new IOException("Back-upbestand bestaat al.");
        FileOutputStream stream=null;
        try{stream=new FileOutputStream(part);stream.write(header);out=stream;}
        catch(Exception e){if(stream!=null)try{stream.close();}catch(IOException ignored){}part.delete();throw e;}
    }
    void append(long expectedOffset,byte[] data) throws Exception {
        if(closed||expectedOffset!=offset||data==null||data.length<1||data.length>CHUNK||offset+data.length>total)throw new IOException("Ongeldig back-updeel.");
        byte[] encrypted=cipher.update(data);if(encrypted!=null)out.write(encrypted);offset+=data.length;
    }
    void finish() throws Exception {
        if(closed||offset!=total)throw new IOException("Back-up is onvolledig.");
        try{out.write(cipher.doFinal());out.flush();out.getFD().sync();}finally{close();}
    }
    @Override public void close() throws IOException {if(!closed){closed=true;out.close();}}
}
