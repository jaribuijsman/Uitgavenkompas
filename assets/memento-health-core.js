/* Pure, testable journal merge rules. No network or storage access. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.MementoHealthCore=api;})(typeof window!=='undefined'?window:globalThis,function(){
 const limits={sleepMinutes:[0,2160],steps:[0,200000],restingHeartRateBpm:[20,250],exerciseMinutes:[0,1440],deepSleepMinutes:[0,2160],remSleepMinutes:[0,2160],weightGrams:[1000,500000]};
 const keys=Object.keys(limits);
 function dateOK(d){return typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d+'T12:00:00Z'))&&new Date(d+'T12:00:00Z').toISOString().slice(0,10)===d;}
 function normalize(row,now=new Date()){if(!row||!dateOK(row.measuredDate))throw Error('Ongeldige gezondheidsdatum');const h={version:1,source:'health-connect',measuredDate:row.measuredDate,importedAt:now.toISOString()};for(const k of keys){const v=row[k],[min,max]=limits[k];if(v===undefined)continue;if(!Number.isInteger(v)||v<min||v>max)throw Error('Ongeldige gezondheidswaarde');h[k]=v;}if(!keys.some(k=>h[k]!==undefined))return null;return h;}
 function merge(previous,incoming){if(!incoming)return previous;const result={...previous,...incoming};if(previous&&keys.every(k=>previous[k]===result[k]))return previous;return result;}
 function effective(j,key){return j?.manualHealth?.[key]??j?.health?.[key]??null;}
 return {limits,keys,dateOK,normalize,merge,effective};
});
