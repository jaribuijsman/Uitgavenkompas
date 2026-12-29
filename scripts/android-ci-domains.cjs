'use strict';
// Shared by development and release. One owner per existing domain journey.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process');
const domain=process.argv[2];
const node=(...args)=>cp.execFileSync(process.execPath,args,{stdio:'inherit',env:process.env});
const run=(file,args=[],env={})=>cp.execFileSync(process.execPath,['tests/'+file+'.cjs',...args],{stdio:'inherit',env:{...process.env,...env}});
const git=args=>cp.execFileSync('git',args,{encoding:'utf8'});
switch(domain){
 case 'settings':
  run('memento-assistant-browser',['--android-bundle']);
  run('layout-completion-browser');
  break;
 case 'day':
  run('day-v3-browser',['--android-bundle']);
  break;
 case 'knowledge':{
  const file=path.join(process.env.RUNNER_TEMP||os.tmpdir(),'memento-knowledge-fixture.json');
  fs.writeFileSync(file,cp.execFileSync(process.execPath,['tests/helpers/visual-fixture.cjs']));
  run('knowledge-workspace-browser',[],{MEMENTO_VISUAL_ROOT:'www',MEMENTO_VISUAL_WIDTH:'393',MEMENTO_VISUAL_OUT:'domain-qa/knowledge',MEMENTO_VISUAL_FIXTURE:file});
  break;
 }
 case 'fitness':
  run('fitness-regression');
  run('fitness-browser',[],{SCREENSHOT_DIR:'domain-qa/fitness'});
  break;
 case 'storage':{
  // Preserve all unique storage/upgrade checks from the old integrated workflow.
  run('storage-lock-native');
  run('storage-safety');
  run('trash-regression');
  run('finance-archive-storage');
  run('day-rhythm-storage');
  run('storage-safety-browser');
  if(!['true','false'].includes(process.env.MEMENTO_ANDROID_UPGRADE))throw Error('Missing explicit Android upgrade decision');
  if(process.env.MEMENTO_ANDROID_UPGRADE==='true'){
   const baseline=process.env.MEMENTO_ANDROID_BASE;
   if(!/^[a-f0-9]{40}$/.test(baseline||''))throw Error('Missing verified Android upgrade baseline');
   git(['fetch','--no-tags','--depth=1','origin',baseline]);
   const folder=fs.mkdtempSync(path.join(process.env.RUNNER_TEMP||os.tmpdir(),'memento-current-baseline-'));
   const tar=path.join(folder,'source.tar'),dest=path.join(folder,'tree');fs.mkdirSync(dest);
   cp.execFileSync('git',['archive','--format=tar','-o',tar,baseline],{stdio:'inherit'});
   cp.execFileSync('tar',['-xf',tar,'-C',dest],{stdio:'inherit'});
   try{run('recovery-upgrade-browser',[],{MEMENTO_RECOVERY_BASELINE_ROOT:dest,MEMENTO_RECOVERY_BASELINE_SHA:baseline});}finally{fs.rmSync(folder,{recursive:true,force:true})}
  }
  break;
 }
 default:throw Error('Unknown Android domain: '+domain);
}
console.log('Android domain QA complete: '+domain);
