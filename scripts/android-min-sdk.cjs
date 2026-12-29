'use strict';
// Google auth 22 requires API 24; java.nio.file and native PBKDF2-HMAC-SHA256 require API 26.
// Preserve any higher floor supplied by Capacitor; fail closed if the generated template changes.
module.exports=function nativeMinimumSdk(source){
 const declaration=/^([ \t]*minSdkVersion[ \t]*=[ \t]*)(\d+)([ \t]*(?:\/\/[^\r\n]*)?)(?=\r?$)/gm;
 const matches=[...source.matchAll(declaration)];
 if(matches.length!==1)throw Error('Missing or ambiguous Android minSdkVersion declaration');
 return source.replace(declaration,(_match,prefix,value,suffix)=>prefix+Math.max(26,Number(value))+suffix);
};
