const {defineConfig}=require('@playwright/test');
const {projects,primary,responsiveExclude}=require('./scripts/android-qa-matrix.cjs');
module.exports=defineConfig({
 testDir:'./tests',testMatch:'android-ui.spec.cjs',timeout:180000,retries:0,
 reporter:[['list'],['html',{open:'never'}]],
 use:{baseURL:'http://127.0.0.1:8765',browserName:'chromium',isMobile:true,hasTouch:true,deviceScaleFactor:1,trace:'retain-on-failure',screenshot:'only-on-failure',serviceWorkers:'block'},
 projects:process.env.MEMENTO_WORKPACKAGE_393==='1'?[{name:'workpackage-393',use:{viewport:{width:393,height:852}}}]:projects.map(p=>p.name===primary||process.env.MEMENTO_ANDROID_FULL_MATRIX==='1'?p:{...p,grepInvert:responsiveExclude}),
 webServer:{command:'python3 -m http.server 8765 --bind 127.0.0.1 --directory www',url:'http://127.0.0.1:8765',reuseExistingServer:false}
});
