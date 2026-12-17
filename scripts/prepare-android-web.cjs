const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..'),out=path.join(root,'www');
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
for(const name of ['index.html','manifest.json','sw.js','assets']){
 const source=path.join(root,name);
 if(!fs.existsSync(source))throw Error('Missing web source: '+name);
 fs.cpSync(source,path.join(out,name),{recursive:true});
}
console.log('Android web assets prepared in www/');

fs.writeFileSync(path.join(out,'assets','memento-android-version.js'),'window.MementoAndroidVersion='+JSON.stringify(require('../package.json').version)+';\n');
const html=path.join(out,'index.html');fs.writeFileSync(html,fs.readFileSync(html,'utf8').replace('</body>','<script src="./assets/memento-android-version.js"></script><script src="./assets/memento-android-updates.js"></script><script src="./assets/memento-android-security.js"></script></body>'));
