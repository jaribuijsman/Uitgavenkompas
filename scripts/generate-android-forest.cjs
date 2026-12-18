/* Original procedural forest sound: filtered breeze, leaf texture and birdlike chirps.
 * This is synthesized audio, not a claim of field recording. No external assets.
 */
const fs=require('node:fs'),path=require('node:path');
const rate=22050;
function forest(seconds,seed,loop=false){
 const count=Math.floor(rate*(seconds+(loop?2:0))),left=new Float32Array(count),right=new Float32Array(count);
 let random=seed>>>0;
 const rnd=()=>{random=(Math.imul(random,1664525)+1013904223)>>>0;return random/4294967296;};
 let slow=0,fast=0,other=0;
 for(let i=0;i<count;i++){const t=i/rate,n=rnd()*2-1;slow+=.008*(n-slow);fast+=.16*(n-fast);other+=.10*(rnd()*2-1-other);const wind=(.45+.22*Math.sin(2*Math.PI*.21*t)+.18*Math.sin(2*Math.PI*.071*t));left[i]=wind*(slow*.45+fast*.075+other*.016);right[i]=wind*(slow*.42+fast*.055-other*.035);}
 function bird(at,duration,f0,f1,pan,amp,mod){
  const start=Math.floor(at*rate),length=Math.floor(duration*rate);let phase=0;
  for(let i=0;i<length&&start+i<count;i++){
   const u=i/length,t=i/rate,env=Math.pow(Math.sin(Math.PI*u),1.5)*Math.min(1,t/.012);
   const hz=f0+(f1-f0)*u+mod*Math.sin(2*Math.PI*12*t);
   phase+=2*Math.PI*hz/rate;
   const val=amp*env*(Math.sin(phase)+.16*Math.sin(2*phase)+.04*Math.sin(3*phase));
   left[start+i]+=val*Math.sqrt((1-pan)/2);right[start+i]+=val*Math.sqrt((1+pan)/2);
  }
 }
 for(let at=.25;at<seconds-.7;at+=loop?1.6+rnd()*2.2:.88){
  const pan=rnd()*1.4-.7,base=1900+rnd()*1300,amp=.13+rnd()*.075;
  bird(at,.17+rnd()*.10,base,base+950,pan,amp,190);
  bird(at+.29,.20,base+680,base-250,pan,amp*.72,110);
  if(loop&&rnd()>.4)bird(at+.58,.14,base+1100,base+400,pan,amp*.58,100);
 }
 const n=Math.floor(rate*seconds),wav=Buffer.alloc(44+n*4);
 wav.write('RIFF',0);wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(2,22);wav.writeUInt32LE(rate,24);wav.writeUInt32LE(rate*4,28);wav.writeUInt16LE(4,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(n*4,40);
 for(let i=0;i<n;i++){
  const t=i/rate;let a=left[i],b=right[i];
  if(loop&&i<2*rate){const x=i/(2*rate);a=left[n+i]*(1-x)+a*x;b=right[n+i]*(1-x)+b*x;}
  const gain=loop?1:Math.min(1,t/.08,(seconds-t)/.35);
  wav.writeInt16LE(Math.round(Math.max(-.95,Math.min(.95,a*gain))*32767),44+i*4);wav.writeInt16LE(Math.round(Math.max(-.95,Math.min(.95,b*gain))*32767),46+i*4);
 }
 return wav;
}
function writeForest(dir){fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'memento_forest.wav'),forest(3.2,20261218));fs.writeFileSync(path.join(dir,'memento_forest_loop.wav'),forest(30,718,true));}
module.exports={forest,writeForest};
