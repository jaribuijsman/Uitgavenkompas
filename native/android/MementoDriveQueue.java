package nl.memento.personal;

import java.io.*;
import java.nio.file.*;
import java.util.*;
import static nl.memento.personal.MementoDriveTransfer.*;

/** One durable, immutable encrypted snapshot; same-process access is serialized. */
final class MementoDriveQueue {
    private static final Object LOCK=new Object();
    final File root;
    private final File journal;
    MementoDriveQueue(File root) throws IOException {
        this.root=root;if(!root.isDirectory()&&!root.mkdirs())throw new IOException("Back-upopslag niet beschikbaar.");
        journal=new File(root,"queue-v1.properties");
    }
    static final class State {
        final String generation,account,email,folder,secret,operation,fileId,sha256,status,lastFile;
        final long size,snapshotAt,lastSnapshot,lastSuccess,lastAttempt;
        State(Properties p) throws IOException {
            generation=p.getProperty("generation","");account=p.getProperty("account","");email=p.getProperty("email","");folder=p.getProperty("folder","");secret=p.getProperty("secret","");
            operation=p.getProperty("operation","");fileId=p.getProperty("fileId","");sha256=p.getProperty("sha256","");status=p.getProperty("status","disabled");lastFile=p.getProperty("lastFile","");
            try{size=Long.parseLong(p.getProperty("size","0"));snapshotAt=Long.parseLong(p.getProperty("snapshotAt","0"));lastSnapshot=Long.parseLong(p.getProperty("lastSnapshot","0"));lastSuccess=Long.parseLong(p.getProperty("lastSuccess","0"));lastAttempt=Long.parseLong(p.getProperty("lastAttempt","0"));}catch(NumberFormatException e){throw new IOException("Back-upwachtrij beschadigd.");}
            if(!generation.isEmpty()){id(generation);if(account.isEmpty()||email.isEmpty()||secret.isEmpty())throw new IOException("Back-upconfiguratie onvolledig.");}
            else if(!account.isEmpty()||!email.isEmpty()||!secret.isEmpty()||!folder.isEmpty()||!operation.isEmpty()||!lastFile.isEmpty())throw new IOException("Back-upconfiguratie beschadigd.");
            if(!folder.isEmpty())id(folder);if(!fileId.isEmpty())id(fileId);if(!lastFile.isEmpty())id(lastFile);
            if(!operation.isEmpty()){id(operation);hash(sha256);if(!enabled()||!sizeValid(size)||snapshotAt<=0)throw new IOException("Back-upwachtrij beschadigd.");}
            else if(!fileId.isEmpty()||!sha256.isEmpty()||size!=0||snapshotAt!=0)throw new IOException("Back-upwachtrij beschadigd.");
            if(lastSnapshot<0||lastSuccess<0||lastAttempt<0||(lastSuccess==0)!=lastFile.isEmpty()||(lastSuccess==0)!=(lastSnapshot==0))throw new IOException("Back-upstatus beschadigd.");
        }
        boolean enabled(){return !generation.isEmpty();}
        boolean pending(){return !operation.isEmpty();}
        Properties props(){Properties p=new Properties();String[] k={"generation","account","email","folder","secret","operation","fileId","sha256","status","lastFile","size","snapshotAt","lastSnapshot","lastSuccess","lastAttempt"};String[] v={generation,account,email,folder,secret,operation,fileId,sha256,status,lastFile,Long.toString(size),Long.toString(snapshotAt),Long.toString(lastSnapshot),Long.toString(lastSuccess),Long.toString(lastAttempt)};for(int i=0;i<k.length;i++)p.setProperty(k[i],v[i]);return p;}
    }
    private State load() throws IOException {
        Properties p=new Properties();if(journal.exists()){if(!journal.isFile()||journal.length()>32768)throw new IOException("Back-upwachtrij beschadigd.");try(InputStream in=new FileInputStream(journal)){p.load(in);}catch(IllegalArgumentException e){throw new IOException("Back-upwachtrij beschadigd.");}}
        return new State(p);
    }
    State read() throws IOException {synchronized(LOCK){return load();}}
    private void save(Properties p) throws IOException {
        new State(p);File temp=File.createTempFile("queue-",".tmp",root);
        try{try(FileOutputStream out=new FileOutputStream(temp)){p.store(out,null);out.getFD().sync();}
            Files.move(temp.toPath(),journal.toPath(),StandardCopyOption.ATOMIC_MOVE,StandardCopyOption.REPLACE_EXISTING);
        }finally{temp.delete();}
    }
    private State require(String generation) throws IOException {State s=load();if(!s.enabled()||!s.generation.equals(generation))throw new IOException("Back-upconfiguratie is gewijzigd.");return s;}
    private State requirePending(String generation,String operation) throws IOException {State s=require(generation);if(!s.pending()||!s.operation.equals(operation))throw new IOException("Back-upactie is gewijzigd.");return s;}
    boolean current(String generation,String operation){synchronized(LOCK){try{requirePending(generation,operation);return true;}catch(IOException e){return false;}}}
    State enable(String generation,String account,String email,String folder,String wrappedSecret) throws IOException {
        synchronized(LOCK){State old=load();if(old.enabled())throw new IOException("Ontkoppel de bestaande configuratie eerst.");
            Properties p=new Properties();p.setProperty("generation",id(generation));p.setProperty("account",account);p.setProperty("email",email);p.setProperty("folder",folder);p.setProperty("secret",wrappedSecret);p.setProperty("status","ready");save(p);return load();}
    }
    void disable() throws IOException {synchronized(LOCK){State old=load();save(new Properties());if(old.pending())snapshotFile(old.operation).delete();}}
    File part(String operation) throws IOException{return new File(root,id(operation)+".part");}
    private File snapshotFile(String operation) throws IOException{return new File(root,id(operation)+".memento");}
    void commitStage(String generation,String operation,long capturedAt) throws IOException {
        synchronized(LOCK){State s=require(generation);if(s.pending()||capturedAt<=0)throw new IOException("Er wacht al een back-up.");
            File source=part(operation),dest=snapshotFile(operation);Snapshot snap=Snapshot.inspect(source,operation);
            if(dest.exists())throw new IOException("Back-upactie bestaat al.");
            Files.move(source.toPath(),dest.toPath(),StandardCopyOption.ATOMIC_MOVE);
            Properties p=s.props();p.setProperty("operation",operation);p.setProperty("sha256",snap.sha256);p.setProperty("size",Long.toString(snap.size));p.setProperty("snapshotAt",Long.toString(capturedAt));p.setProperty("status","queued");
            try{save(p);}catch(IOException e){dest.delete();throw e;}}
    }
    Snapshot snapshot(State expected) throws IOException {synchronized(LOCK){State s=requirePending(expected.generation,expected.operation);Snapshot snap=Snapshot.inspect(snapshotFile(s.operation),s.operation);if(snap.size!=s.size||!snap.sha256.equals(s.sha256))throw new IOException("Lokale back-up is beschadigd.");return snap;}}
    State assignFolder(String generation,String folder) throws IOException {synchronized(LOCK){State s=require(generation);if(!s.folder.isEmpty()&&!s.folder.equals(folder))throw new IOException("Back-uplocatie is gewijzigd.");Properties p=s.props();p.setProperty("folder",id(folder));save(p);return load();}}
    State assignFile(String generation,String operation,String fileId) throws IOException {synchronized(LOCK){State s=requirePending(generation,operation);if(!s.fileId.isEmpty()&&!s.fileId.equals(fileId))throw new IOException("Back-up-ID is gewijzigd.");Properties p=s.props();p.setProperty("fileId",id(fileId));save(p);return load();}}
    void attempt(String generation,String operation,long at,String status) throws IOException {synchronized(LOCK){State s=requirePending(generation,operation);Properties p=s.props();p.setProperty("lastAttempt",Long.toString(at));p.setProperty("status",status);save(p);}}
    void confirmed(String generation,String operation,Remote remote,long at) throws IOException {
        synchronized(LOCK){State s=requirePending(generation,operation);remote.require(s.fileId,s.folder);if(!s.operation.equals(remote.operation)||s.size!=remote.size||!s.sha256.equals(remote.declaredHash)||at<=0)throw new IOException("Cloudbevestiging wijkt af.");
            Properties p=s.props();for(String key:new String[]{"operation","sha256","size","snapshotAt","fileId"})p.remove(key);p.setProperty("lastFile",remote.fileId);p.setProperty("lastSnapshot",Long.toString(s.snapshotAt));p.setProperty("lastSuccess",Long.toString(at));p.setProperty("status","verified");save(p);
            snapshotFile(s.operation).delete();}
    }
    /** Clean only known orphaned files in the private queue directory. Never remote/user files. */
    void cleanOrphans() throws IOException {synchronized(LOCK){State s=load();File[] files=root.listFiles();if(files==null)return;for(File f:files){String n=f.getName();if(n.matches("[a-f0-9-]{36}\\.(part|memento)")&&!n.equals(s.operation+".memento"))f.delete();}}}
}
