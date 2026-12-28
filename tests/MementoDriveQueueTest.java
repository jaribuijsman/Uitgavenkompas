package nl.memento.personal;

import java.io.*;
import java.nio.file.Files;
import java.util.*;
import java.nio.ByteBuffer;
import javax.crypto.*;
import javax.crypto.spec.*;
import static nl.memento.personal.MementoDriveTransfer.*;

public final class MementoDriveQueueTest {
    interface Action{void run() throws Exception;}
    static void check(boolean value){if(!value)throw new AssertionError();}
    static void rejects(Action action) throws Exception{try{action.run();throw new AssertionError("Expected failure");}catch(IOException expected){}}
    static final char[] PASSWORD="Fictief-åé-🔐-wachtwoord".toCharArray();
    static void stage(MementoDriveQueue q,String op,byte[] plain) throws Exception {
        try(MementoCloudCipher c=new MementoCloudCipher(q.part(op),plain.length,PASSWORD)){
            for(int i=0;i<plain.length;i+=MementoCloudCipher.CHUNK)c.append(i,Arrays.copyOfRange(plain,i,Math.min(plain.length,i+MementoCloudCipher.CHUNK)));
            c.finish();
        }
    }
    static byte[] decrypt(File file,char[] password) throws Exception {
        byte[] all=Files.readAllBytes(file.toPath()),header=Arrays.copyOf(all,40);PBEKeySpec spec=new PBEKeySpec(password,Arrays.copyOfRange(header,8,24),600000,256);
        try{Cipher c=Cipher.getInstance("AES/GCM/NoPadding");c.init(Cipher.DECRYPT_MODE,new SecretKeySpec(SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).getEncoded(),"AES"),new GCMParameterSpec(128,Arrays.copyOfRange(header,24,36)));c.updateAAD(header);return c.doFinal(all,40,all.length-40);}finally{spec.clearPassword();}
    }
    public static void main(String[] args) throws Exception {
        File dir=Files.createTempDirectory("memento-queue-test").toFile();try{
            MementoDriveQueue q=new MementoDriveQueue(dir);check(!q.read().enabled());rejects(()->q.commitStage("generation","missing",1));
            q.enable("generation","owner","owner@example.invalid","","wrapped-fixture");rejects(()->q.enable("other","owner","owner@example.invalid","","other"));System.out.println("PASS disabled default and explicit configuration");
            byte[] plain=new byte[600000];new Random(7).nextBytes(plain);String op=UUID.randomUUID().toString();
            try(MementoCloudCipher c=new MementoCloudCipher(q.part(op),plain.length,PASSWORD)){rejects(()->c.append(1,new byte[]{1}));c.append(0,new byte[]{1});rejects(c::finish);}check(!q.read().pending());q.cleanOrphans();check(!q.part(op).exists());System.out.println("PASS incomplete stage never published");
            stage(q,op,plain);q.commitStage("generation",op,100);MementoDriveQueue restored=new MementoDriveQueue(dir);MementoDriveQueue.State s=restored.read();check(s.pending()&&s.lastSuccess==0&&s.snapshotAt==100);Snapshot snap=restored.snapshot(s);check(Arrays.equals(plain,decrypt(snap.file,PASSWORD)));check(snap.size==plain.length+56);
            if(args.length==1){Files.copy(snap.file.toPath(),new File(args[0],"cipher.memento").toPath(),java.nio.file.StandardCopyOption.REPLACE_EXISTING);Files.write(new File(args[0],"plain.fixture").toPath(),plain);}
            System.out.println("PASS encrypted streaming and durable restart");
            String other=UUID.randomUUID().toString();stage(q,other,plain);rejects(()->q.commitStage("generation",other,101));check(q.read().operation.equals(op));q.cleanOrphans();check(!q.part(other).exists()&&snap.file.exists());System.out.println("PASS pending snapshot never superseded");
            s=q.assignFolder("generation","folder");s=q.assignFile("generation",op,"file");rejects(()->q.assignFolder("generation","other"));rejects(()->q.assignFile("generation",op,"other"));q.attempt("generation",op,200,"retry");s=restored.read();check(s.fileId.equals("file")&&s.lastSuccess==0&&s.lastAttempt==200);System.out.println("PASS stable IDs and failed attempt survives restart");
            rejects(()->q.confirmed("generation",op,new Remote("file","folder",op,"0".repeat(64),null,snap.size,1,true,false),300));check(q.read().pending()&&q.read().lastSuccess==0);System.out.println("PASS wrong receipt cannot mark success");
            try(RandomAccessFile f=new RandomAccessFile(snap.file,"rw")){f.seek(50);int b=f.read();f.seek(50);f.write(b^1);rejects(()->q.snapshot(q.read()));f.seek(50);f.write(b);}check(q.snapshot(q.read()).sha256.equals(snap.sha256));System.out.println("PASS local corruption rejected");
            q.confirmed("generation",op,new Remote("file","folder",op,snap.sha256,snap.sha256,snap.size,1,true,false),300);s=restored.read();check(!s.pending()&&s.lastSuccess==300&&s.lastSnapshot==100&&!snap.file.exists());System.out.println("PASS verified receipt persists before pending cleanup");
            String next=UUID.randomUUID().toString();stage(q,next,plain);q.commitStage("generation",next,400);q.disable();check(!q.current("generation",next)&&!q.read().enabled());rejects(()->q.assignFile("generation",next,"file2"));q.enable("replacement","another-owner","other@example.invalid","","wrapped-fixture");rejects(()->q.commitStage("generation",next,400));System.out.println("PASS opt-out and account generation invalidate stale operations");
        }finally{File[] files=dir.listFiles();if(files!=null)for(File f:files)f.delete();dir.delete();}
    }
}
