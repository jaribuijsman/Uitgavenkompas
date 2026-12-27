/* Shared pure date boundaries for Finance; projected dates are never confirmations. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.MementoFinancePeriodCore=api;})(globalThis,()=>{
'use strict';
const iso=d=>[d.getUTCFullYear(),String(d.getUTCMonth()+1).padStart(2,'0'),String(d.getUTCDate()).padStart(2,'0')].join('-');
const valid=s=>typeof s==='string'&&/^\d{4}-(0[1-9]|1[0-2])-([0-2]\d|3[01])$/.test(s)&&!Number.isNaN(Date.parse(s+'T12:00:00Z'))&&new Date(s+'T12:00:00Z').toISOString().slice(0,10)===s;
const shift=(s,n)=>{const d=new Date(s+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return iso(d)};
const monthShift=(k,n)=>{const [y,m]=k.split('-').map(Number);return iso(new Date(Date.UTC(y,m-1+n,1))).slice(0,7)};
const expected=(k,payday)=>{const [y,m]=k.split('-').map(Number),day=Math.max(1,Math.min(31,Number(payday)||25));return iso(new Date(Date.UTC(y,m-1,Math.min(day,new Date(Date.UTC(y,m,0)).getUTCDate()))))};
function range({mode='salary',key,payday=25,dates=[],today}){
 if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(key)||!valid(today))throw Error('Ongeldige financiële periode');
 const confirmed=new Map(dates.filter(valid).map(d=>[d.slice(0,7),d])),next=monthShift(key,1);
 const start=mode==='salary'?(confirmed.get(key)||expected(key,payday)):key+'-01';
 const endExclusive=mode==='salary'?(confirmed.get(next)||expected(next,payday)):next+'-01';
 const end=shift(endExclusive,-1),observedEnd=today<start?null:(today<end?today:end);
 return {mode,key,start,end,endExclusive,observedEnd,isCurrent:start<=today&&today<endExclusive,startConfirmed:mode==='month'||confirmed.has(key),endConfirmed:mode==='month'||confirmed.has(next),status:mode==='month'||confirmed.has(key)&&confirmed.has(next)?'confirmed':'provisional'};
}
function currentSalaryKey({payday=25,dates=[],today}){const k=today.slice(0,7);return today<range({mode:'salary',key:k,payday,dates,today}).start?monthShift(k,-1):k}
function anchors(state,id){return (state.settings?.balanceAnchors||[]).filter(a=>a.account===id).sort((a,b)=>a.date.localeCompare(b.date));}
function balanceAt(state,id,before=null){
 const latest=anchors(state,id).filter(a=>before===null||a.date<before).at(-1);
 let value=latest?latest.balance:Number(state.settings?.accountOpening?.[id]??(id==='personal'?state.settings?.startBalance:0))||0;
 for(const t of state.transactions||[]){
  if(latest&&t.date<latest.date||before!==null&&t.date>=before)continue;
  const amount=Math.abs(Number(t.amount)||0);
  if(t.type==='transfer'){if(t.account===id)value+=id==='creditcard'?amount:-amount;if(t.transferToAccount===id)value+=id==='creditcard'?-amount:amount;continue;}
  if((t.account||'personal')!==id)continue;
  if(id==='creditcard'){if(t.type==='expense')value+=amount;else if(t.type==='refund'||t.type==='income')value-=amount;}
  else{if(t.type==='income'||t.type==='refund')value+=amount;else if(t.type==='expense')value-=amount;}
 }
 return Math.round(value*100)/100;
}
function missing(state,from,to,ids=['personal','joint','creditcard']){
 return !!from&&!!to&&(state.settings?.balanceAnchors||[]).some(a=>ids.includes(a.account)&&a.missingFrom&&a.missingFrom<=to&&a.date>from);
}
function upsertAnchor(state,{account,date,balance,missingFrom=null},today){
 if(!['personal','joint','creditcard'].includes(account)||!valid(date)||date>today||typeof balance!=='number'||!Number.isSafeInteger(Math.round(balance*100))||Math.abs(balance*100-Math.round(balance*100))>0.00001||missingFrom!==null&&(!valid(missingFrom)||missingFrom>=date))throw Error('Kies een geldige peildatum, bedrag en eventuele ontbrekende periode.');
 const existing=state.settings?.balanceAnchors||[];
 const entry={account,date,balance,previousBalance:balanceAt(state,account,date),missingFrom};
 return [...existing.filter(a=>a.account!==account||a.date!==date),entry].sort((a,b)=>a.date.localeCompare(b.date)||a.account.localeCompare(b.account));
}

function automaticSalary(state,today){
 if(!valid(today))return null;const month=today.slice(0,7);
 if((state.settings?.salaryPayDates||[]).some(d=>d.slice(0,7)===month))return null;
 const matches=(state.transactions||[]).filter(t=>t.type==='income'&&(t.account||'personal')==='personal'&&t.category==='Salaris'&&valid(t.date)&&t.date.slice(0,7)===month&&t.date<=today);
 return matches.length===1?{date:matches[0].date,transactionId:matches[0].id}:null;
}
function autoCloseEligible(state,period,ids,today){
 if(!valid(today)||period.status!=='confirmed'||period.end>=today||period.observedEnd!==period.end||!ids.length||missing(state,period.start,period.end,ids))return false;
 // An aligned, matching bank balance at the next period boundary is affirmative evidence;
 // no unknown/estimated balance, no inferred missing registration, no automatic reclosure.
 return ids.every(id=>{const a=anchors(state,id).find(x=>x.date===period.endExclusive);return a&&a.missingFrom===null&&a.previousBalance===a.balance&&balanceAt(state,id,period.endExclusive)===a.balance;});
}
return {valid,shift,monthShift,range,currentSalaryKey,anchors,balanceAt,missing,upsertAnchor,automaticSalary,autoCloseEligible};
});
