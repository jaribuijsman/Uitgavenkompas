// Compare current QA screenshots against an explicitly selected successful run.
const fs=require('node:fs'),path=require('node:path');
const {screenshotKeys,projects}=require('./android-qa-matrix.cjs');
const args=process.argv.slice(2),flag=args.indexOf('--project');
const selected=flag<0?undefined:[args[flag+1]];if(flag>=0)args.splice(flag,2);
const [baseline,current,out]=args;
if(!baseline||!current||(baseline!=='--verify'&&!out))throw Error('Usage: compare baseline current output, or --verify current');
function collect(dir){const m=new Map();function walk(p){for(const e of fs.readdirSync(p,{withFileTypes:true})){const f=path.join(p,e.name);if(e.isDirectory())walk(f);else if(/^(forest|glass|superdark)-(life|finance)-.*\.png$/.test(e.name)){const project=projects.find(p=>f.includes(p.name))?.name||f.match(/(?:compact-360|standard-411|large-480)/)?.[0];if(!project)throw Error('Missing project: '+f);const key=project+'/'+e.name;if(m.has(key))throw Error('Duplicate screenshot '+key);m.set(key,f)}}}walk(dir);return m}
const b=collect(current),expected=new Set(screenshotKeys(selected));
const absent=[...expected].filter(key=>!b.has(key)),extra=[...b.keys()].filter(key=>!expected.has(key));
if(absent.length||extra.length)throw Error('Current screenshot coverage mismatch: '+JSON.stringify({missing:absent,extra}));
console.log('Verified current screenshot coverage: '+b.size);
if(baseline==='--verify')process.exit(0);
const {PNG}=require('pngjs'),pixelmatch=require('pixelmatch');
const a=collect(baseline);fs.mkdirSync(out,{recursive:true});
const rows=[];for(const [key,file] of b){if(!a.has(key)){rows.push({key,status:'new'});continue}const old=PNG.sync.read(fs.readFileSync(a.get(key))),now=PNG.sync.read(fs.readFileSync(file));if(old.width!==now.width||old.height!==now.height){rows.push({key,status:'dimensions-changed'});continue}const diff=new PNG({width:now.width,height:now.height});const changed=pixelmatch(old.data,now.data,diff.data,now.width,now.height,{threshold:0.1});const ratio=changed/(now.width*now.height);rows.push({key,status:changed?'changed':'identical',changedPixels:changed,ratio});if(changed){const target=path.join(out,key);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,PNG.sync.write(diff))}}
for(const key of a.keys())if(!b.has(key))rows.push({key,status:'missing'});
rows.sort((x,y)=>(y.ratio||0)-(x.ratio||0));fs.writeFileSync(path.join(out,'comparison.json'),JSON.stringify(rows,null,2));
const counts={};for(const r of rows)counts[r.status]=(counts[r.status]||0)+1;
console.log('QA visual comparison '+JSON.stringify({baseline:a.size,current:b.size,counts,largestChanges:rows.slice(0,10)}));
// Removed/added views and changed dimensions are evidence for review, not a release failure.

