const test=require('node:test');
const assert=require('node:assert/strict');
const {plan,resolveWallTime,buildWakeWindows}=require('../assets/memento-reminder-planner.js');
const ms=s=>Date.parse(s);
const zone='Europe/Amsterdam';
const day='2026-12-18';
const windowFor=(date=day)=>({day:date,wakeAt:ms(date+'T09:00:00+01:00'),sleepAt:ms(date+'T23:00:00+01:00'),shift:'V'});
function input(overrides={}){return {now:ms(day+'T08:00:00+01:00'),validUntil:ms('2026-12-20T23:00:00+01:00'),windows:[windowFor(),windowFor('2026-12-19')],tasks:[],appointments:[],routines:[],checkins:[],delivered:[],snoozes:{},preferences:{},...overrides};}
test('daily reminders are aligned to the configured awake interval',()=>{
 const rows=plan(input());assert.equal(rows.find(r=>r.key==='daily:2026-12-18').at,ms(day+'T09:15:00+01:00'));assert.equal(rows.find(r=>r.key==='checkin:2026-12-18').at,ms(day+'T21:00:00+01:00'));
});
test('untimed, finished and deleted tasks are not individually scheduled',()=>{
 const rows=plan(input({tasks:[{id:'a',occurrence:'1',title:'Untimed',done:false},{id:'b',occurrence:'1',title:'Done',at:ms(day+'T10:00:00+01:00'),done:true},{id:'c',occurrence:'1',title:'Deleted',at:ms(day+'T10:00:00+01:00'),deleted:true},{id:'d',occurrence:'1',title:'Timed',at:ms(day+'T11:00:00+01:00')}]}));
 assert.deepEqual(rows.filter(r=>r.category==='tasks').map(r=>r.key),['task:d:1']);
});
test('past appointments never fire and reminders use the chosen offset',()=>{
 const rows=plan(input({appointments:[{id:'a',occurrence:'1',title:'Past',at:ms(day+'T07:00:00+01:00')},{id:'b',occurrence:'1',title:'Future',at:ms(day+'T14:30:00+01:00')}] }));
 assert.deepEqual(rows.filter(r=>r.category==='appointments').map(r=>[r.key,r.at]),[['appointment:b:1',ms(day+'T14:00:00+01:00')]]);
});
test('night shift awake interval crosses midnight and uses the workday identity',()=>{
 const windows=buildWakeWindows({days:[{day,shift:'N'}],profiles:{N:{wake:'15:00',sleep:'08:00',sleepOffset:1}},zone});
 assert.equal(windows[0].wakeAt,ms(day+'T15:00:00+01:00'));assert.equal(windows[0].sleepAt,ms('2026-12-19T08:00:00+01:00'));
 const rows=plan(input({windows}));assert.equal(rows.find(r=>r.key==='checkin:'+day).at,ms('2026-12-19T06:00:00+01:00'));
});
test('DST gaps move to first real minute, repeated clock times use earlier occurrence',()=>{
 assert.equal(resolveWallTime('2027-03-28','02:30',zone),ms('2027-03-28T03:00:00+02:00'));
 assert.equal(resolveWallTime('2027-10-31','02:30',zone),ms('2027-10-31T02:30:00+02:00'));
});
test('unknown shift is not silently assigned a sleep profile',()=>{
 assert.deepEqual(buildWakeWindows({days:[{day,shift:'?'}],profiles:{V:{wake:'09:00',sleep:'23:00'}},zone}),[]);
});
test('missed timed tasks are bundled once within the next awake window',()=>{
 const at=ms(day+'T07:00:00+01:00');const tasks=['a','b'].map(id=>({id,occurrence:'1',title:id,at}));
 const result=plan(input({tasks}));const bundle=result.filter(r=>r.category==='missed');
 assert.equal(bundle.length,1);assert.equal(bundle[0].at,ms(day+'T09:15:00+01:00'));assert.equal(bundle[0].count,2);
 assert.equal(plan(input({tasks,delivered:[bundle[0].key]})).filter(r=>r.category==='missed').length,0);
});
test('snooze preserves original task time and cannot postpone an appointment beyond its start',()=>{
 const at=ms(day+'T14:30:00+01:00');const tasks=[{id:'a',occurrence:'1',title:'Task',at}],appointments=[{id:'b',occurrence:'1',title:'Appointment',at}];
 const rows=plan(input({tasks,appointments,snoozes:{'task:a:1':at+3600000,'appointment:b:1':at+3600000}}));
 assert.equal(rows.find(r=>r.key==='task:a:1').at,at+3600000);assert.equal(tasks[0].at,at);assert.equal(rows.some(r=>r.key==='appointment:b:1'),false);
});
test('completed check-ins and routines are suppressed and disabled categories stay disabled',()=>{
 const rows=plan(input({checkins:[day],routines:[{id:'a',day,title:'Done',moment:'wake',done:true},{id:'b',day,title:'Open',moment:'sleep',done:false}],preferences:{daily:{enabled:false}}}));
 assert.equal(rows.some(r=>r.key==='checkin:'+day),false);assert.equal(rows.some(r=>r.category==='daily'),false);assert.deepEqual(rows.filter(r=>r.category==='routines').map(r=>r.key),['routine:b:'+day]);
});
test('backup notices follow the export timestamp and are never repeated for the same export',()=>{
 const last=ms('2026-12-10T09:00:00+01:00'),rows=plan(input({backup:{lastExportAt:last}}));const item=rows.find(r=>r.category==='backup');assert.equal(item.at,ms(day+'T09:15:00+01:00'));assert.equal(plan(input({backup:{lastExportAt:last},delivered:[item.key]})).some(r=>r.category==='backup'),false);
});
test('invalid or stale projection fails closed',()=>{
 assert.deepEqual(plan(input({validUntil:ms(day+'T07:00:00+01:00')})),[]);
 assert.throws(()=>plan(input({windows:[{day,wakeAt:2,sleepAt:1}]})));
});
test('rescheduling is deterministic and changed appointment times replace the same key',()=>{
 const event={id:'a',occurrence:'1',title:'A',at:ms(day+'T12:00:00+01:00')};
 const a=plan(input({appointments:[event,event]}));const b=plan(input({appointments:[{...event,at:event.at+3600000}]}));
 assert.equal(a.filter(x=>x.key==='appointment:a:1').length,1);assert.equal(b.find(x=>x.key==='appointment:a:1').at-a.find(x=>x.key==='appointment:a:1').at,3600000);
});
test('a late daily overview is skipped instead of becoming a new alert each refresh',()=>{
 const rows=plan(input({now:ms(day+'T12:00:00+01:00')}));assert.equal(rows.some(r=>r.key==='daily:'+day),false);
});
test('task overlap with sleeping is explicit; optional quiet policy moves to next wake',()=>{
 const at=ms(day+'T08:30:00+01:00');const t={id:'a',occurrence:'1',title:'Task',at};
 assert.equal(plan(input({tasks:[t]})).find(x=>x.key==='task:a:1').at,at);
 assert.equal(plan(input({tasks:[{...t,respectSleep:true}]})).find(x=>x.key==='task:a:1').at,ms(day+'T09:00:00+01:00'));
});

test('a notified but unfinished task still counts in the single missed-task digest',()=>{const t={id:'a',occurrence:'1',title:'Open',at:ms(day+'T07:00:00+01:00')};const rows=plan(input({tasks:[t],delivered:['task:a:1']}));assert.equal(rows.find(r=>r.category==='missed').count,1);});

test('mindfulness uses three-hour slots, moves around appointments and never piles up expired sessions',()=>{
 const rows=plan(input({now:ms(day+'T09:00:00+01:00'),windows:[windowFor()],preferences:{mindfulness:{enabled:true}},appointments:[{id:'a',occurrence:'1',at:ms(day+'T12:25:00+01:00'),endAt:ms(day+'T13:15:00+01:00')}] })).filter(r=>r.category==='mindfulness');
 assert.deepEqual(rows.map(r=>new Date(r.at).toISOString()),['2026-12-18T08:30:00.000Z','2026-12-18T12:15:00.000Z','2026-12-18T14:30:00.000Z','2026-12-18T17:30:00.000Z','2026-12-18T20:30:00.000Z']);
 assert.ok(rows.every(r=>r.durationMinutes===5));
 assert.equal(plan(input({now:ms(day+'T19:00:00+01:00'),windows:[windowFor()],preferences:{mindfulness:{enabled:true}}})).filter(r=>r.category==='mindfulness').length,1);
});
test('mindfulness skips sleep and configured busy periods and respects delivered identities',()=>{
 const w={day,shift:'N',wakeAt:ms(day+'T15:00:00+01:00'),sleepAt:ms('2026-12-19T08:00:00+01:00')};
 const opts={windows:[w],preferences:{mindfulness:{enabled:true}},busyPeriods:[{startAt:ms(day+'T18:00:00+01:00'),endAt:ms(day+'T22:00:00+01:00')}]};
 const rows=plan(input(opts)).filter(r=>r.category==='mindfulness');
 assert.equal(rows.length,4);assert.ok(rows.every(r=>r.at>=w.wakeAt&&r.at+5*60000<=w.sleepAt-30*60000));
 assert.ok(!rows.some(r=>r.at>=opts.busyPeriods[0].startAt&&r.at<opts.busyPeriods[0].endAt));
 assert.ok(!plan(input({...opts,delivered:[rows[0].key]})).some(r=>r.key===rows[0].key));
});
test('extended appointment reminders have separate stable identities without catching up missed offsets',()=>{
 const a={id:'a',occurrence:'1',at:ms('2026-12-19T14:00:00+01:00'),title:'Afspraak',location:'Praktijk'};
 const preferences={appointments:{leadMinutesList:[1440,30,5]}};
 const rows=plan(input({appointments:[a],preferences})).filter(r=>r.category==='appointments');
 assert.deepEqual(rows.map(r=>r.at),[a.at-1440*60000,a.at-30*60000,a.at-5*60000]);
 assert.equal(new Set(rows.map(r=>r.key)).size,3);
 assert.ok(rows.every(r=>r.eventAt===a.at&&r.location==='Praktijk'));
 assert.equal(plan(input({now:a.at-10*60000,appointments:[a],preferences})).filter(r=>r.category==='appointments').length,1);
});
test('progressive backups emit only the most relevant overdue stage and future milestones',()=>{
 const last=ms('2026-12-01T09:00:00+01:00');
 const rows=plan(input({backup:{lastExportAt:last},preferences:{backup:{progressive:true}}})).filter(r=>r.category==='backup');
 assert.deepEqual(rows.map(r=>r.stage),[14]);assert.equal(rows[0].at,ms(day+'T09:15:00+01:00'));
 assert.equal(plan(input({backup:{lastExportAt:last},preferences:{backup:{progressive:true}},delivered:[rows[0].key]})).filter(r=>r.category==='backup').length,0);
});

test('mindfulness snooze after its original slot is retained, but conflicts are rejected',()=>{
 const at=ms(day+'T09:30:00+01:00'),key='mindfulness:'+day+':0',opts={now:at+10*60000,windows:[windowFor()],preferences:{mindfulness:{enabled:true}},delivered:[key],snoozes:{[key]:at+45*60000}};
 const r=plan(input(opts)).find(r=>r.key===key);assert.equal(r.at,at+45*60000);assert.equal(r.snoozed,true);
 assert.equal(plan(input({...opts,busyPeriods:[{startAt:at+40*60000,endAt:at+70*60000}]})).some(r=>r.key===key),false);
});
test('evening and weekly summaries are opt-in independent of regular check-ins',()=>{
 const d='2026-12-20',w=windowFor(d),rows=plan(input({windows:[w],preferences:{daily:{evening:true},checkin:{weekly:true}},checkins:[d]}));
 assert.ok(rows.some(r=>r.evening));assert.ok(rows.some(r=>r.weekly));assert.ok(!rows.some(r=>r.key==='checkin:'+d));
});
