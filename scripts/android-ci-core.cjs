'use strict';
// The same inexpensive contracts run before either development or release QA.
const cp=require('node:child_process');
for(const suite of ['ci-plan-regression','ci-release-gate-regression','service-worker-cache','memento-assistant-core']){
 cp.execFileSync(process.execPath,['tests/'+suite+'.cjs'],{stdio:'inherit'});
}
cp.execFileSync(process.execPath,['--test','tests/performance.test.cjs'],{stdio:'inherit'});
cp.execFileSync('npm',['run','test:migration'],{stdio:'inherit'});
