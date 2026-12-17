const fs=require('node:fs');
const p='android/app/src/main/AndroidManifest.xml';
let s=fs.readFileSync(p,'utf8');
if(!s.includes('</application>')||!s.includes('</manifest>'))throw Error('Missing manifest anchors');
if(!s.includes('android.permission.REQUEST_INSTALL_PACKAGES'))s=s.replace('</manifest>','    <uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES" />\n</manifest>');
if(!s.includes('.mementoupdates'))s=s.replace('</application>','<provider android:name=".MementoUpdateProvider" android:authorities="${applicationId}.mementoupdates" android:exported="false" android:grantUriPermissions="true"><meta-data android:name="android.support.FILE_PROVIDER_PATHS" android:resource="@xml/memento_update_paths" /></provider>\n</application>');
fs.writeFileSync(p,s);
fs.mkdirSync('android/app/src/main/res/xml',{recursive:true});
fs.writeFileSync('android/app/src/main/res/xml/memento_update_paths.xml','<?xml version="1.0" encoding="utf-8"?><paths xmlns:android="http://schemas.android.com/apk/res/android"><cache-path name="updates" path="memento-updates/" /></paths>');
