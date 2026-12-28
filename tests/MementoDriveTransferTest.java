package nl.memento.personal;

import java.io.*;
import java.nio.ByteBuffer;
import java.nio.file.Files;
import java.util.*;

public final class MementoDriveTransferTest {
    static void check(boolean value){if(!value)throw new AssertionError();}
    interface Action{void run() throws Exception;}
    static void rejects(Action action) throws Exception{try{action.run();throw new AssertionError("Expected failure");}catch(IOException expected){}}
    static byte[] fixture(int size){byte[] b=new byte[size];new Random(7).nextBytes(b);System.arraycopy("MFCENC01".getBytes(java.nio.charset.StandardCharsets.US_ASCII),0,b,0,8);ByteBuffer.wrap(b,36,4).putInt(600000);return b;}
    static final class Fake implements MementoDriveTransfer.Transport {
        String account="owner",hashMode="server";int begins,puts,downloads;boolean loseResponse,corrupt,stall;
        MementoDriveTransfer.Snapshot snapshot;MementoDriveTransfer.Remote existing;ByteArrayOutputStream data=new ByteArrayOutputStream();
        public void requireAccount(String expected) throws IOException{if(!account.equals(expected))throw new IOException("account mismatch");}
        public MementoDriveTransfer.Remote metadata(String id){return existing;}
        public String begin(String id,String folder,MementoDriveTransfer.Snapshot s){begins++;snapshot=s;return "session";}
        public MementoDriveTransfer.Progress put(String session,long offset,byte[] bytes,long total) throws IOException{
            puts++;if(stall)return new MementoDriveTransfer.Progress(offset,false);check(offset==data.size());data.write(bytes);
            if(data.size()==total){String sha=MementoDriveTransfer.hex(MementoDriveTransfer.digest().digest(data.toByteArray()));existing=new MementoDriveTransfer.Remote("file","folder",snapshot.operation,snapshot.sha256,hashMode.equals("server")?sha:null,total,1,true,false);}
            if(loseResponse){loseResponse=false;throw new IOException("response lost");}return probe(session,total);
        }
        public MementoDriveTransfer.Progress probe(String session,long total){return new MementoDriveTransfer.Progress(data.size(),data.size()==total);}
        public InputStream download(String id){downloads++;byte[] bytes=data.toByteArray();if(corrupt)bytes[bytes.length-1]^=1;return new ByteArrayInputStream(bytes);}
    }
    public static void main(String[] args) throws Exception{
        File dir=Files.createTempDirectory("memento-drive-test").toFile();try{
            File file=new File(dir,"snapshot.memento");byte[] bytes=fixture(2*MementoDriveTransfer.CHUNK+78);Files.write(file.toPath(),bytes);
            MementoDriveTransfer.Snapshot s=MementoDriveTransfer.Snapshot.inspect(file,"operation");
            Fake f=new Fake();f.loseResponse=true;MementoDriveTransfer.upload(f,"owner","folder","file",s);check(f.puts==3&&f.begins==1&&Arrays.equals(bytes,f.data.toByteArray()));
            MementoDriveTransfer.upload(f,"owner","folder","file",s);check(f.begins==1);System.out.println("PASS resumable progress and idempotent retry");
            Fake wrong=new Fake();rejects(()->MementoDriveTransfer.upload(wrong,"different","folder","file",s));check(wrong.begins==0);System.out.println("PASS account mismatch prevents upload");
            Fake stalled=new Fake();stalled.stall=true;rejects(()->MementoDriveTransfer.upload(stalled,"owner","folder","file",s));check(stalled.puts==3);System.out.println("PASS bounded stalled transfer");
            Fake noChecksum=new Fake();noChecksum.hashMode="missing";MementoDriveTransfer.upload(noChecksum,"owner","folder","file",s);check(noChecksum.downloads==1);
            noChecksum.corrupt=true;rejects(()->MementoDriveTransfer.upload(noChecksum,"owner","folder","file",s));System.out.println("PASS read-back when server checksum missing, corruption rejected");
            File restored=new File(dir,"restore.memento");rejects(()->MementoDriveTransfer.restore(noChecksum,"owner","folder","file",restored));check(!restored.exists());noChecksum.corrupt=false;
            MementoDriveTransfer.restore(noChecksum,"owner","folder","file",restored);check(Arrays.equals(bytes,Files.readAllBytes(restored.toPath())));rejects(()->MementoDriveTransfer.restore(noChecksum,"owner","folder","file",restored));check(Arrays.equals(bytes,Files.readAllBytes(restored.toPath())));System.out.println("PASS restore verification and no overwrite");
            File plain=new File(dir,"plain.zip");Files.write(plain.toPath(),new byte[200]);rejects(()->MementoDriveTransfer.Snapshot.inspect(plain,"plain"));System.out.println("PASS plaintext rejected");
            List<MementoDriveTransfer.Remote> list=new ArrayList<>();for(int i=0;i<60;i++)list.add(new MementoDriveTransfer.Remote("id"+i,"folder","op"+i,s.sha256,s.sha256,s.size,1760000000000L+i*86400000L,true,false));
            list.add(new MementoDriveTransfer.Remote("unverified","folder","other",s.sha256,null,s.size,1760000000000L,true,false));List<String> remove=MementoDriveTransfer.retention(list,"folder","id59");check(remove.size()==49&&!remove.contains("id59")&&!remove.contains("unverified"));check(MementoDriveTransfer.retention(list,"folder","id58").isEmpty());System.out.println("PASS seven daily / four weekly, unverified retained and fresh receipt required");
            list.add(new MementoDriveTransfer.Remote("foreign","other-folder","op",s.sha256,s.sha256,s.size,1760000000000L,true,false));rejects(()->MementoDriveTransfer.retention(list,"folder","id59"));System.out.println("PASS foreign files block retention");
        }finally{File[] files=dir.listFiles();if(files!=null)for(File f:files)f.delete();dir.delete();}
    }
}
