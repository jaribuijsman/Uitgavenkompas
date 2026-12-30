'use strict';
// The same inexpensive contracts run before either development or release QA.
const cp=require('node:child_process');
for(const suite of ['ci-plan-regression','service-worker-cache','memento-assistant-core']){
 cp.execFileSync(process.execPath,['tests/'+suite+'.cjs'],{stdio:'inherit'});
}
cp.execFileSync(process.execPath,['--test','tests/performance.test.cjs'],{stdio:'inherit'});
cp.execFileSync('npm',['run','test:migration'],{stdio:'inherit'});

// Optional shared-source contracts retain the unique former manual/PR core assertions.
// No legacy web publication or duplicated web release gate is active on Android.
const compatibility=['knowledge-prototype-parity-regression','grocery-import-core','grocery-import-storage','sortable-order','storage-safety','fitness-regression','storage-lock-native','knowledge-workspace-core','knowledge-regression','memento-regression','taken-v4-core','agenda-plan-core','global-search-core','app-review-core','dictation-regression','journal-selfcare-core','memento-category-integrity','knowledge-covers','pin-forest-regression','masterplan-core','knowledge-v2-core','knowledge-v2-safety','journal-upgrade-core','trash-regression','day-rhythm-storage','pin-disabled-regression','illustrative-icons-core'];
const specialist={icons:['illustrative-icons-core','knowledge-covers','knowledge-regression','fitness-regression','storage-safety'],journal:['dictation-regression','journal-upgrade-core','journal-selfcare-core','knowledge-regression','knowledge-v2-core','knowledge-v2-safety','storage-safety'],knowledge:['knowledge-covers','knowledge-v2-core','knowledge-regression','storage-safety','knowledge-v2-safety','storage-lock-native','fitness-regression','trash-regression','pin-forest-regression','pin-disabled-regression','memento-regression'],fitness:['fitness-regression','knowledge-regression','storage-safety','knowledge-v2-core']};
if(process.argv.includes('--compatibility')){
 const selection=process.argv[process.argv.indexOf('--compatibility')+1]||'contracts';
 const extra=selection==='contracts'?compatibility:specialist[selection];
 if(!extra)throw Error('Unknown compatibility domain: '+selection);
 for(const suite of extra)cp.execFileSync(process.execPath,['tests/'+suite+'.cjs'],{stdio:'inherit'});
 if(selection==='knowledge')cp.execFileSync(process.execPath,['--test','tests/knowledge-3-core.test.cjs'],{stdio:'inherit'});
}
