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
for(const permission of ['POST_NOTIFICATIONS','RECEIVE_BOOT_COMPLETED','SCHEDULE_EXACT_ALARM','VIBRATE','FOREGROUND_SERVICE','FOREGROUND_SERVICE_SPECIAL_USE','FOREGROUND_SERVICE_MEDIA_PLAYBACK','WAKE_LOCK']){
 if(!s.includes('android.permission.'+permission))s=s.replace('</manifest>','<uses-permission android:name="android.permission.'+permission+'"/>\n</manifest>');
}
if(!s.includes('.MementoNotificationReceiver'))s=s.replace('</application>','<receiver android:name=".MementoNotificationReceiver" android:exported="false"><intent-filter><action android:name="android.intent.action.BOOT_COMPLETED"/><action android:name="android.intent.action.MY_PACKAGE_REPLACED"/><action android:name="android.intent.action.TIME_SET"/><action android:name="android.intent.action.TIMEZONE_CHANGED"/><action android:name="android.app.action.SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED"/></intent-filter></receiver>\n</application>');
if(!s.includes('.MementoMindfulnessService'))s=s.replace('</application>','<service android:name=".MementoMindfulnessService" android:exported="false" android:foregroundServiceType="specialUse|mediaPlayback"><property android:name="android.app.PROPERTY_SPECIAL_USE_FGS_SUBTYPE" android:value="User-started bounded offline meditation countdown"/></service>\n</application>');
if(!s.includes('android.intent.action.TTS_SERVICE'))s=s.replace('</manifest>','<queries><intent><action android:name="android.intent.action.TTS_SERVICE"/></intent></queries>\n</manifest>');
// Android 14+ system Health Connect. Read only.
for(const permission of ['READ_SLEEP','READ_STEPS','READ_RESTING_HEART_RATE','READ_EXERCISE','READ_WEIGHT','READ_HEALTH_DATA_IN_BACKGROUND']){
 const name='android.permission.health.'+permission;if(!s.includes(name))s=s.replace('</manifest>','<uses-permission android:name="'+name+'"/>\n</manifest>');
}
if(!s.includes('.MementoHealthPrivacyActivity'))s=s.replace('</application>','<activity android:name=".MementoHealthPrivacyActivity" android:exported="true" android:permission="android.permission.START_VIEW_PERMISSION_USAGE"><intent-filter><action android:name="android.intent.action.VIEW_PERMISSION_USAGE"/><category android:name="android.intent.category.HEALTH_PERMISSIONS"/></intent-filter></activity>\n</application>');
if(!s.includes('android.permission.ACTIVITY_RECOGNITION'))s=s.replace('</manifest>','<uses-permission android:name="android.permission.ACTIVITY_RECOGNITION"/>\n<uses-permission android:name="com.google.android.gms.permission.ACTIVITY_RECOGNITION" android:maxSdkVersion="28"/>\n</manifest>');
if(!s.includes('MementoSleep$Receiver'))s=s.replace('</application>','<receiver android:name=".MementoSleep$Receiver" android:exported="false"><intent-filter><action android:name="android.intent.action.BOOT_COMPLETED"/><action android:name="android.intent.action.MY_PACKAGE_REPLACED"/></intent-filter></receiver>\n</application>');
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

// Small monochrome notification icon and original, quiet two-note sound.
fs.mkdirSync(res+'/raw',{recursive:true});
fs.writeFileSync(res+'/drawable/memento_notification_icon.xml',xml+'<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="24dp" android:height="24dp" android:viewportWidth="24" android:viewportHeight="24"><path android:strokeColor="#FFFFFFFF" android:strokeWidth="2" android:strokeLineCap="round" android:strokeLineJoin="round" android:fillColor="#00000000" android:pathData="M5,19 L5,6 L12,13 L19,6 L19,19"/><path android:fillColor="#FFFFFFFF" android:pathData="M12,2 L13,4 L15,5 L13,6 L12,8 L11,6 L9,5 L11,4 Z"/></vector>');
const rate=22050,count=Math.floor(rate*.34),wav=Buffer.alloc(44+count*2);
wav.write('RIFF',0);wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(rate,24);wav.writeUInt32LE(rate*2,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(count*2,40);
for(let i=0;i<count;i++){const t=i/rate,note=t<.16?523.251:659.255,u=t<.16?t:t-.16,env=Math.min(1,u/.018)*Math.exp(-u*21)*Math.min(1,(.34-t)/.03);wav.writeInt16LE(Math.round(2300*env*Math.sin(2*Math.PI*note*u)),44+i*2);}
fs.writeFileSync(res+'/raw/memento_notification.wav',wav);

const signatureSounds={cashmere:'fa81616f928a23518e4d5091e63ef28e13fc5dd839c0303ea04d18b4d4b532d8',prism:'d4dd702323b7fd342551dff3d7dc72d5f1589dc3a2c0fd6925a1dc7d4ba86b00'};
for(const [name,sha] of Object.entries(signatureSounds)){const src='native/audio/memento_'+name+'.wav';const bytes=fs.readFileSync(src);if(require('node:crypto').createHash('sha256').update(bytes).digest('hex')!==sha)throw Error('Signature sound changed: '+name);fs.copyFileSync(src,res+'/raw/memento_'+name+'.wav');}
require('./generate-android-forest.cjs').writeForest(res+'/raw');
require('./configure-android-widgets.cjs');

// The native encrypted Drive queue and cipher require Android 8.0+ (API 26).
const variables='android/variables.gradle';
fs.writeFileSync(variables,require('./android-min-sdk.cjs')(fs.readFileSync(variables,'utf8')));

// WorkManager is used for inexact widget maintenance and daily release metadata checks.
const gradle='android/app/build.gradle';let build=fs.readFileSync(gradle,'utf8');if(!build.includes('androidx.work:work-runtime:')){if(!/dependencies\s*\{/.test(build))throw Error('Missing Gradle dependency anchor');build=build.replace(/dependencies\s*\{/,"dependencies {\n    implementation 'androidx.work:work-runtime:2.10.1'");fs.writeFileSync(gradle,build);}

if(!build.includes('com.google.android.gms:play-services-location:')){if(!/dependencies\s*\{/.test(build))throw Error('Missing Gradle dependency anchor');build=build.replace(/dependencies\s*\{/,"dependencies {\n    implementation 'com.google.android.gms:play-services-location:21.3.0'");fs.writeFileSync(gradle,build);}

 // Google OAuth is a native Android authorization flow; no embedded browser or client secret.
if(!build.includes('com.google.android.gms:play-services-auth:')){
 if(!/dependencies\s*\{/.test(build))throw Error('Missing Gradle dependency anchor');
 build=build.replace(/dependencies\s*\{/,"dependencies {\n    implementation 'com.google.android.gms:play-services-auth:22.0.0'");
 fs.writeFileSync(gradle,build);
}
