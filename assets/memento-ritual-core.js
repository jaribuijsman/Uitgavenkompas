/* Daily meditation: preserve existing journal and reflection data. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.MementoRitualCore=api;})(typeof window!=='undefined'?window:globalThis,function(){
 const questions=[['sleepMinutes','Hoe lang heb je geslapen?'],['sleepQuality','Hoe was je slaapkwaliteit?'],['energy','Hoeveel energie heb je?'],['mood','Hoe is je stemming?'],['pain','Hoeveel lichamelijke pijn ervaar je?'],['stress','Hoeveel stress ervaar je?'],['vitality','Hoeveel levenslust ervaar je?']];
 const questionsV2=[['energy','Hoeveel energie heb je?'],['mood','Hoe is je stemming?'],['vitality','Hoeveel levenslust ervaar je?'],['stress','Hoeveel stress ervaar je?'],['curiosity','Hoe nieuwsgierig voel je je?'],['calm','Hoeveel mentale rust ervaar je?'],['sleepQuality','Hoe was je slaapkwaliteit?'],['pain','Hoeveel lichamelijke pijn ervaar je?']];
 const questionsFor=r=>r?.version>=2?questionsV2:questions;
 const calendar=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Amsterdam',year:'numeric',month:'2-digit',day:'2-digit'});
 function day(time){const parts=calendar.formatToParts(new Date(time));return ['year','month','day'].map(k=>parts.find(p=>p.type===k).value).join('-');}
 function first(rows,date){return rows.filter(s=>day(s.finishedAt)===date).slice().sort((a,b)=>a.finishedAt-b.finishedAt||String(a.id).localeCompare(String(b.id)))[0]||null;}
 function plan(rows,session){const date=day(session.finishedAt);if(first(rows,date))return null;return {version:3,date,step:0,offered:false};}
 function valid(r){return !!r&&[1,2,3].includes(r.version)&&/^\d{4}-\d{2}-\d{2}$/.test(r.date)&&Number.isFinite(Date.parse(r.date+'T12:00:00Z'))&&day(Date.parse(r.date+'T12:00:00Z'))===r.date&&Number.isInteger(r.step)&&r.step>=0&&r.step<=questionsFor(r).length&&typeof r.offered==='boolean';}
 return {questions,questionsV2,questionsFor,day,first,plan,valid};
});
