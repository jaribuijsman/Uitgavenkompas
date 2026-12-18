const fs=require('node:fs');
const p='android/app/src/main/AndroidManifest.xml';
let s=fs.readFileSync(p,'utf8');
if(!s.includes('</application>')||!s.includes('</manifest>'))throw Error('Missing manifest anchors');
if(!s.includes('android.permission.REQUEST_INSTALL_PACKAGES'))s=s.replace('</manifest>','    <uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES" />\n</manifest>');
if(!s.includes('.mementoupdates'))s=s.replace('</application>','<provider android:name=".MementoUpdateProvider" android:authorities="${applicationId}.mementoupdates" android:exported="false" android:grantUriPermissions="true"><meta-data android:name="android.support.FILE_PROVIDER_PATHS" android:resource="@xml/memento_update_paths" /></provider>\n</application>');
// Explicit text-only share target. Do not request file or photo access.
if(!s.includes('android.intent.action.SEND')){
 const activity=s.match(/<activity\b[^>]*android:name="(?:\.MainActivity|nl\.memento\.personal\.MainActivity)"[^>]*>[\s\S]*?<\/activity>/);
 if(!activity)throw Error('Missing MainActivity manifest entry');
 s=s.replace(activity[0],activity[0].replace('</activity>','<intent-filter><action android:name="android.intent.action.SEND"/><category android:name="android.intent.category.DEFAULT"/><data android:mimeType="text/plain"/></intent-filter>\n</activity>'));
}
if(!s.includes('android.permission.ACCESS_NETWORK_STATE'))s=s.replace('</manifest>','<uses-permission android:name="android.permission.ACCESS_NETWORK_STATE"/>\n</manifest>');
s=s.replace(/android:icon="[^"]+"/,'android:icon="@drawable/memento_app_icon"').replace(/android:roundIcon="[^"]+"/,'android:roundIcon="@drawable/memento_app_icon"');
fs.writeFileSync(p,s);
fs.mkdirSync('android/app/src/main/res/xml',{recursive:true});
fs.writeFileSync('android/app/src/main/res/xml/memento_update_paths.xml','<?xml version="1.0" encoding="utf-8"?><paths xmlns:android="http://schemas.android.com/apk/res/android"><cache-path name="updates" path="memento-updates/" /></paths>');

/* Original Memento monogram, native adaptive icon and matching splash.
   All artwork is bundled vector XML; no network or new permissions. */
const res='android/app/src/main/res';
for(const dir of ['drawable','drawable-v26'])fs.mkdirSync(res+'/'+dir,{recursive:true});
const xml='<?xml version="1.0" encoding="utf-8"?>';
const foreground='<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108"><path android:fillColor="#00000000" android:strokeColor="#E7CC93" android:strokeWidth="5" android:strokeLineCap="round" android:strokeLineJoin="round" android:pathData="M33,73 L33,37 L54,60 L75,37 L75,73"/><path android:fillColor="#E7CC93" android:pathData="M54,23 L56,27 L60,29 L56,31 L54,35 L52,31 L48,29 L52,27 Z"/></vector>';
fs.writeFileSync(res+'/drawable/memento_icon_foreground.xml',xml+foreground);
fs.writeFileSync(res+'/drawable/memento_icon_background.xml',xml+'<shape xmlns:android="http://schemas.android.com/apk/res/android"><solid android:color="#10271E"/></shape>');
fs.writeFileSync(res+'/drawable/memento_app_icon.xml',xml+'<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108"><path android:fillColor="#10271E" android:pathData="M0,0 L108,0 L108,108 L0,108 Z"/>'+foreground.slice(foreground.indexOf('<path'),foreground.lastIndexOf('</vector>'))+'</vector>');
fs.writeFileSync(res+'/drawable-v26/memento_app_icon.xml',xml+'<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android"><background android:drawable="@drawable/memento_icon_background"/><foreground android:drawable="@drawable/memento_icon_foreground"/></adaptive-icon>');
const styles=res+'/values/styles.xml';
let theme=fs.readFileSync(styles,'utf8');
const launch=theme.match(/<style\b[^>]*name="AppTheme\.NoActionBarLaunch"[^>]*>[\s\S]*?<\/style>/);
if(!launch)throw Error('Missing Android launch theme');
let launchStyle=launch[0];
function item(name,value){const re=new RegExp('<item name="'+name+'">[\\s\\S]*?<\\/item>');if(re.test(launchStyle))launchStyle=launchStyle.replace(re,'<item name="'+name+'">'+value+'</item>');else launchStyle=launchStyle.replace('</style>','<item name="'+name+'">'+value+'</item>\n</style>')}
item('windowSplashScreenBackground','#10271E');
item('windowSplashScreenAnimatedIcon','@drawable/memento_icon_foreground');
theme=theme.replace(launch[0],launchStyle);fs.writeFileSync(styles,theme);
