const assert=require('node:assert/strict'),p=require('../assets/memento-finance-period-core.js');
const dates=['2026-09-25','2026-10-24','2026-11-25'],r=p.range({mode:'salary',key:'2026-10',payday:25,dates,today:'2026-11-01'});
assert.equal(r.start,'2026-10-24');assert.equal(r.end,'2026-11-24');assert.equal(r.observedEnd,'2026-11-01');assert.equal(r.status,'confirmed');
assert.equal(p.range({mode:'salary',key:'2026-09',payday:25,dates,today:'2026-11-01'}).end,'2026-10-23');
assert.equal(p.currentSalaryKey({payday:25,dates,today:'2026-11-01'}),'2026-10');
assert.equal(p.range({mode:'salary',key:'2027-02',payday:31,dates:[],today:'2027-02-20'}).start,'2027-02-28');
assert.equal(p.range({mode:'salary',key:'2026-10',payday:25,dates:[],today:'2026-11-01'}).status,'provisional');
assert.equal(p.range({mode:'month',key:'2026-10',today:'2026-11-01'}).end,'2026-10-31');
assert.equal(p.valid('2026-02-30'),false);
console.log('salary period core: PASS');

// Visible period/filter labels share the same pure interface as the live Finance views.
const presentation=require('../assets/memento-finance-presentation.js');
const date=s=>s,context=Object.freeze({view:'dashboard',mode:'salary',scope:'personal',from:'2026-10-25',to:'2026-11-01',account:'Persoonlijk + creditcard',custom:false,extra:Object.freeze([]),query:''});
assert.equal(presentation.periodContext(context,date),'Loonperiode · 2026-10-25 t/m 2026-11-01 · Persoonlijk + creditcard');
assert.equal(presentation.periodContext({...context,mode:'month'},date),'Kalenderperiode · 2026-10-25 t/m 2026-11-01 · Persoonlijk + creditcard');
for(const view of ['analysis','budgets','moneycoach','accounts']){
 const label=presentation.periodContext({...context,view},date);assert(label.endsWith(' · Eigen filters (dashboard heeft een loonperiode)'));
 assert(!presentation.periodContext({...context,view,scope:'joint'},date).includes('(dashboard heeft een loonperiode)'));
}
const filtered=Object.freeze({...context,view:'transactions',mode:'month',custom:'2026-10-25',extra:Object.freeze(['Uitgave','Boodschappen']),query:'<fictieve zoekterm> & tekst'}),before=JSON.stringify(filtered);
assert.equal(presentation.periodContext(filtered,date),'Eigen datumbereik · 2026-10-25 t/m 2026-11-01 · Persoonlijk + creditcard · Uitgave · Boodschappen · Zoekterm: <fictieve zoekterm> & tekst');
assert.equal(JSON.stringify(filtered),before);
assert(presentation.periodContext({...context,view:'transactions',extra:[],query:''},date).endsWith(' · Eigen filters (dashboard heeft een loonperiode)'));
console.log('PASS pure Finance period labels: scope, calendar/salary/custom ranges, exact filters/search text and immutable input');

require('./finance-archive-core.cjs');

{
 const s={settings:{accountOpening:{personal:100,joint:50,creditcard:0}},transactions:[
 {date:'2026-10-10',account:'personal',type:'expense',amount:20},
 {date:'2026-10-25',account:'personal',type:'income',amount:300},
 {date:'2026-10-26',account:'personal',type:'transfer',transferToAccount:'joint',amount:40},
 {date:'2026-10-27',account:'creditcard',type:'expense',amount:10}]};
 const before=JSON.stringify(s.transactions);assert.equal(p.balanceAt(s,'personal','2026-10-25'),80);
 s.settings.balanceAnchors=p.upsertAnchor(s,{account:'personal',date:'2026-10-25',balance:60,missingFrom:'2026-10-11'},'2026-11-01');
 assert.equal(p.balanceAt(s,'personal'),320);assert.equal(p.balanceAt(s,'joint'),90);assert.equal(p.balanceAt(s,'creditcard'),10);assert.equal(JSON.stringify(s.transactions),before);
 assert.equal(p.missing(s,'2026-10-11','2026-10-24',['personal']),true);assert.equal(p.missing(s,'2026-10-25','2026-11-01',['personal']),false);assert.equal(p.missing(s,'2026-10-11','2026-10-24',['joint']),false);
 s.transactions.push({date:'2026-10-15',account:'personal',type:'expense',amount:13});assert.equal(p.balanceAt(s,'personal'),320);
 s.settings.balanceAnchors=p.upsertAnchor(s,{account:'personal',date:'2026-10-25',balance:65},'2026-11-01');assert.equal(s.settings.balanceAnchors.length,1);assert.equal(p.balanceAt(s,'personal'),325);
 s.settings.balanceAnchors=p.upsertAnchor(s,{account:'personal',date:'2026-10-27',balance:-5},'2026-11-01');assert.equal(p.balanceAt(s,'personal'),-5);assert.equal(p.balanceAt(s,'personal','2026-10-27'),325);
 s.settings.balanceAnchors=p.upsertAnchor(s,{account:'creditcard',date:'2026-10-27',balance:25},'2026-11-01');assert.equal(p.balanceAt(s,'creditcard'),35);
 assert.throws(()=>p.upsertAnchor(s,{account:'personal',date:'2026-11-02',balance:1},'2026-11-01'));
 assert.throws(()=>p.upsertAnchor(s,{account:'personal',date:'2026-10-25',balance:1,missingFrom:'2026-10-25'},'2026-11-01'));
 assert.throws(()=>p.upsertAnchor(s,{account:'personal',date:'2026-10-25',balance:1.123},'2026-11-01'));
 console.log('PASS dated balances, late history, salary on cutover, transfers, creditcard, missing scope and invalid input');
}

{
 const assert=require('node:assert/strict'),P=require('../assets/memento-finance-period-core.js');
 const state={settings:{salaryPayDates:['2026-09-25'],accountOpening:{personal:100},balanceAnchors:[{account:'personal',date:'2026-10-25',balance:120,previousBalance:120,missingFrom:null}]},transactions:[{id:'salary',type:'income',category:'Salaris',account:'personal',date:'2026-10-25',amount:100},{id:'old',type:'income',account:'personal',date:'2026-10-01',amount:20}]};
 assert.deepEqual(P.automaticSalary(state,'2026-10-26'),{date:'2026-10-25',transactionId:'salary'});
 assert.equal(P.automaticSalary({...state,transactions:[...state.transactions,{...state.transactions[0],id:'other'}]},'2026-10-26'),null);
 const period=P.range({mode:'salary',key:'2026-09',payday:25,dates:['2026-09-25','2026-10-25'],today:'2026-10-26'});
 assert.equal(P.autoCloseEligible(state,period,['personal'],'2026-10-26'),true);
 assert.equal(P.autoCloseEligible(state,period,['personal','joint'],'2026-10-26'),false);
 assert.equal(P.autoCloseEligible({...state,settings:{...state.settings,balanceAnchors:[{...state.settings.balanceAnchors[0],missingFrom:'2026-10-01'}]}},period,['personal'],'2026-10-26'),false);
 assert.equal(P.autoCloseEligible({...state,transactions:[...state.transactions,{id:'late',type:'expense',account:'personal',date:'2026-10-03',amount:1}]},period,['personal'],'2026-10-26'),false);
 console.log('PASS automatic salary recognition and guarded reconciliation-based closure');
}


{
 const assert=require('node:assert/strict'),P=require('../assets/memento-finance-period-core.js');
 const b={id:'fixed-a',name:'Energie Noord',amount:92,frequency:'monthly',nextDate:'2026-12-29',account:'personal',category:'Vaste lasten'};
 const tx={id:'paid-a',description:'Energie Noord',amount:92,type:'expense',date:'2027-01-27',account:'personal',category:'Vaste lasten'};
 const s={bills:[b],transactions:[tx],settings:{accountOpening:{personal:1000}}};
 const before=JSON.stringify(s);
 const linked=P.linkRecurringPayment(s,tx,{mark:true,newId:'new-b',today:'2027-02-02'});
 assert.equal(linked.ok,true);assert.equal(linked.bill,null);assert.equal(linked.item.billId,b.id);assert.equal(linked.item.billOccurrenceDate,'2027-01-27');
 assert.equal(JSON.stringify(s),before);
 const after={...s,transactions:[linked.item]};
 assert.equal(P.balanceAt(s,'personal'),P.balanceAt(after,'personal'));
 assert.equal(P.matchingBillPayment(b,after.transactions,'2027-01-29').id,tx.id);
 assert.equal(P.linkRecurringPayment(after,{...tx,id:'duplicate',date:'2027-02-01'},{billId:b.id,occurrenceDate:'2027-01-01',today:'2027-02-02'}).ok,false);
 assert.equal(P.linkRecurringPayment(after,{...tx,id:'late',date:'2027-02-01'},{billId:b.id,occurrenceDate:'2026-12-01',today:'2027-02-02'}).ok,true);
 assert.equal(P.linkRecurringPayment(after,{...tx,id:'future',date:'2027-02-03'},{billId:b.id,today:'2027-02-02'}).ok,false);
 assert.deepEqual(P.suggestBills([{...b,stoppedFrom:'2027-02-01'}, {id:'other',name:'Supermarkt'}],'ener'),[]);
 assert.deepEqual(P.suggestBills([b],' ENER ').map(x=>x.id),[b.id]);
 assert.deepEqual(P.billOccurrenceDates(b,'2027-02',[]),['2027-02-28']);
 assert.deepEqual(P.billOccurrenceDates({...b,stoppedFrom:'2027-02-01'},'2027-02',[]),[]);
 assert.deepEqual(P.billOccurrenceDates({...b,stoppedFrom:'2027-02-01'},'2027-01',after.transactions),['2027-01-29']);
 assert.equal(P.matchingBillPayment({...b,frequency:'weekly'},after.transactions,'2027-01-29'),null);
 const fresh=P.linkRecurringPayment({bills:[],transactions:[tx]},tx,{mark:true,newId:'fresh',today:'2027-02-02'});
 assert.equal(fresh.ok,true);assert.equal(fresh.bill.frequency,'monthly');assert.equal(fresh.item.id,tx.id);assert.equal(fresh.item.amount,tx.amount);
 assert.equal(P.linkRecurringPayment({...s,bills:[{...b,paidMonth:'2027-01'}]},tx,{billId:b.id,today:'2027-02-02'}).ok,false);
 console.log('PASS recurring: month identity, late payment, duplicate, historical balance, suggestions, stop, legacy and future guard');
}
