package nl.memento.personal;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.*;
import java.time.temporal.WeekFields;
import java.util.*;
import java.util.regex.Pattern;

/** Transport-independent, fail-closed cloud backup contract. No credentials or plaintext. */
final class MementoDriveTransfer {
    static final long MAX_BYTES=181L*1024*1024+56;
    static final int CHUNK=1024*1024;
    private static final byte[] MAGIC="MFCENC01".getBytes(StandardCharsets.US_ASCII);
    private static final Pattern ID=Pattern.compile("[A-Za-z0-9_-]{1,256}");
    private static final Pattern HASH=Pattern.compile("[a-f0-9]{64}");
    static String id(String value) throws IOException {
        if(value==null||!ID.matcher(value).matches())throw new IOException("Ongeldig back-upkenmerk.");
        return value;
    }
    static String hash(String value) throws IOException {
        if(value==null||!HASH.matcher(value).matches())throw new IOException("Ongeldige back-upcontrole.");
        return value;
    }
    static boolean sizeValid(long size){return size>=78&&size<=MAX_BYTES;}
    static MessageDigest digest(){try{return MessageDigest.getInstance("SHA-256");}catch(Exception e){throw new IllegalStateException(e);}}
    static String hex(byte[] bytes){StringBuilder s=new StringBuilder(bytes.length*2);for(byte b:bytes){int v=b&255;s.append(Character.forDigit(v>>>4,16)).append(Character.forDigit(v&15,16));}return s.toString();}
    static void encryptedHeader(InputStream input) throws IOException {
        DataInputStream in=new DataInputStream(input);byte[] header=new byte[40];in.readFully(header);
        if(!Arrays.equals(MAGIC,Arrays.copyOf(header,8))||java.nio.ByteBuffer.wrap(header,36,4).getInt()!=600000)
            throw new IOException("Alleen het bestaande versleutelde Memento-formaat is toegestaan.");
    }
    private static String copyHash(InputStream in,OutputStream out,long size) throws IOException {
        if(!sizeValid(size))throw new IOException("Ongeldige back-upgrootte.");
        MessageDigest sha=digest();byte[] buffer=new byte[64*1024];long read=0;
        for(int n;(n=in.read(buffer))!=-1;){if(n==0||read+n>size)throw new IOException("Back-upgrootte wijkt af.");sha.update(buffer,0,n);if(out!=null)out.write(buffer,0,n);read+=n;}
        if(read!=size)throw new IOException("Back-up is onvolledig.");return hex(sha.digest());
    }
    static final class Snapshot {
        final File file; final String operation,sha256; final long size;
        private Snapshot(File file,String operation,String sha256,long size){this.file=file;this.operation=operation;this.sha256=sha256;this.size=size;}
        static Snapshot inspect(File file,String operation) throws IOException {
            id(operation);long size=file.length();if(!file.isFile()||!sizeValid(size))throw new IOException("Back-up ontbreekt of is te groot.");
            try(InputStream in=new FileInputStream(file)){encryptedHeader(in);}
            try(InputStream in=new FileInputStream(file)){return new Snapshot(file,operation,copyHash(in,null,size),size);}
        }
    }
    static final class Remote {
        final String fileId,folder,operation,declaredHash,serverHash; final long size,createdAt; final boolean owned,trashed;
        Remote(String fileId,String folder,String operation,String declaredHash,String serverHash,long size,long createdAt,boolean owned,boolean trashed){
            this.fileId=fileId;this.folder=folder;this.operation=operation;this.declaredHash=declaredHash;this.serverHash=serverHash;this.size=size;this.createdAt=createdAt;this.owned=owned;this.trashed=trashed;
        }
        void require(String expectedId,String expectedFolder) throws IOException {
            if(!id(expectedId).equals(id(fileId))||!id(expectedFolder).equals(id(folder))||!owned||trashed||!sizeValid(size)||createdAt<=0)
                throw new IOException("Cloudbestand behoort niet tot deze back-uplocatie.");
            id(operation);hash(declaredHash);
            if(serverHash!=null&&!serverHash.isEmpty()&&!hash(serverHash).equals(declaredHash))throw new IOException("Cloudchecksum wijkt af.");
        }
    }
    static final class Progress {
        final long next;final boolean complete;
        Progress(long next,boolean complete){this.next=next;this.complete=complete;}
    }
    interface Transport {
        void requireAccount(String expectedAccount) throws IOException;
        Remote metadata(String fileId) throws IOException; // null only for HTTP 404
        String begin(String fileId,String folder,Snapshot snapshot) throws IOException;
        Progress put(String session,long offset,byte[] bytes,long total) throws IOException;
        Progress probe(String session,long total) throws IOException;
        InputStream download(String fileId) throws IOException;
    }
    private static void verify(Transport t,Remote remote,String fileId,String folder,Snapshot snapshot) throws IOException {
        if(remote==null)throw new IOException("Cloudbestand nog niet bevestigd.");
        remote.require(fileId,folder);
        if(!snapshot.operation.equals(remote.operation)||remote.size!=snapshot.size||!snapshot.sha256.equals(remote.declaredHash))throw new IOException("Cloudbestand komt niet overeen met de lokale back-up.");
        if(remote.serverHash==null||remote.serverHash.isEmpty())try(InputStream in=t.download(fileId)){
            if(!snapshot.sha256.equals(copyHash(in,null,snapshot.size)))throw new IOException("Cloudbestand kon niet worden gecontroleerd.");
        }
    }
    /** Caller persists the generated Drive ID before invoking this operation; retries reuse it. */
    static Remote upload(Transport t,String account,String folder,String fileId,Snapshot snapshot) throws IOException {
        id(fileId);id(folder);if(account==null||account.isEmpty())throw new IOException("Geen gekozen Google-account.");
        t.requireAccount(account);
        Remote old=t.metadata(fileId);
        if(old!=null){verify(t,old,fileId,folder,snapshot);return old;}
        String session=t.begin(fileId,folder,snapshot);
        long offset=0;boolean done=false;int stalls=0;
        try(RandomAccessFile in=new RandomAccessFile(snapshot.file,"r")){
            if(in.length()!=snapshot.size)throw new IOException("Lokale back-up is gewijzigd.");
            while(!done&&offset<snapshot.size){
                in.seek(offset);byte[] bytes=new byte[(int)Math.min(CHUNK,snapshot.size-offset)];in.readFully(bytes);
                Progress p;try{p=t.put(session,offset,bytes,snapshot.size);}catch(IOException e){p=t.probe(session,snapshot.size);}
                if(p==null||p.next<offset||p.next>offset+bytes.length||p.complete!=(p.next==snapshot.size))throw new IOException("Ongeldige uploadbevestiging.");
                if(p.next==offset){if(++stalls>=3)throw new IOException("Upload maakt geen voortgang.");}else stalls=0;
                offset=p.next;done=p.complete;
            }
        }
        if(!done)throw new IOException("Upload niet voltooid.");
        t.requireAccount(account);Remote remote=t.metadata(fileId);verify(t,remote,fileId,folder,snapshot);return remote;
    }
    /** Download ciphertext into a new private file. The existing authenticated restore still runs afterwards. */
    static void restore(Transport t,String account,String folder,String fileId,File destination) throws IOException {
        t.requireAccount(account);Remote remote=t.metadata(id(fileId));if(remote==null)throw new IOException("Back-up ontbreekt.");remote.require(fileId,folder);
        if(!destination.createNewFile())throw new IOException("Herstelbestand bestaat al.");boolean ok=false;
        try{
            try(InputStream in=t.download(fileId);FileOutputStream out=new FileOutputStream(destination)){
                if(!remote.declaredHash.equals(copyHash(in,out,remote.size)))throw new IOException("Cloudbestand is beschadigd.");out.getFD().sync();
            }
            try(InputStream in=new FileInputStream(destination)){encryptedHeader(in);}
            t.requireAccount(account);ok=true;
        }finally{if(!ok)destination.delete();}
    }
    /** Returns candidates only. Caller must first verify a new upload and recheck each file before trashing. */
    static List<String> retention(List<Remote> files,String folder,String verifiedNewestId) throws IOException {
        List<Remote> verified=new ArrayList<>();Set<String> seen=new HashSet<>();
        for(Remote r:files){r.require(r.fileId,folder);if(!seen.add(r.fileId))throw new IOException("Dubbele cloudvermelding.");if(r.declaredHash.equals(r.serverHash))verified.add(r);}
        verified.sort(Comparator.comparingLong((Remote r)->r.createdAt).reversed().thenComparing(r->r.fileId));
        if(verified.isEmpty()||!verified.get(0).fileId.equals(verifiedNewestId))return Collections.emptyList();
        Set<String> keep=new HashSet<>();Set<LocalDate> days=new HashSet<>();Set<String> weeks=new HashSet<>();
        for(Remote r:verified){LocalDate d=Instant.ofEpochMilli(r.createdAt).atZone(ZoneOffset.UTC).toLocalDate();if(days.size()<7&&days.add(d))keep.add(r.fileId);}
        for(Remote r:verified){if(keep.contains(r.fileId))continue;LocalDate d=Instant.ofEpochMilli(r.createdAt).atZone(ZoneOffset.UTC).toLocalDate();if(days.contains(d))continue;String week=d.get(WeekFields.ISO.weekBasedYear())+":"+d.get(WeekFields.ISO.weekOfWeekBasedYear());if(weeks.size()<4&&weeks.add(week))keep.add(r.fileId);}
        List<String> candidates=new ArrayList<>();for(Remote r:verified)if(!keep.contains(r.fileId))candidates.add(r.fileId);return candidates;
    }
}
