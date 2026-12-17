const {defineConfig}=require('@playwright/test');
module.exports=defineConfig({
 testDir:'./tests',testMatch:'android-ui.spec.cjs',timeout:180000,retries:0,
 reporter:[['list'],['html',{open:'never'}]],
 use:{baseURL:'http://127.0.0.1:8765',browserName:'chromium',isMobile:true,hasTouch:true,deviceScaleFactor:1,trace:'retain-on-failure',screenshot:'only-on-failure',serviceWorkers:'block'},
 projects:[{name:'compact-360',use:{viewport:{width:360,height:780}}},{name:'standard-411',use:{viewport:{width:411,height:891}}},{name:'large-480',use:{viewport:{width:480,height:960}}}],
 webServer:{command:'python3 -m http.server 8765 --bind 127.0.0.1 --directory www',url:'http://127.0.0.1:8765',reuseExistingServer:false}
});
