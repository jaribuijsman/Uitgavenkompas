const test=require("node:test");
const assert=require("node:assert/strict");
const C=require("../assets/memento-fitness-core.js");
test("installation adds four routines without changing old routines, sessions or bookings",()=>{
 const f=C.empty();f.routines=C.starter();f.routineCycle=f.routines.map(r=>r.id);f.nextRoutineId=f.routineCycle[1];f.setup=true;
 C.start(f,f.routines[0].id);const log=f.active.exercises[0].logs[0];Object.assign(log,{done:true,weight:20,reps:10});C.finish(f);
 const old=C.clone(f);C.installPerformance(f);
 assert.equal(f.routines.length,old.routines.length+4);assert.deepEqual(f.routines.slice(0,old.routines.length),old.routines);
 assert.deepEqual(f.sessions,old.sessions);assert.deepEqual(f.bookings,old.bookings);assert.deepEqual(f.routineCycle,old.routineCycle);assert.equal(f.nextRoutineId,old.nextRoutineId);
 assert.equal(f.profile.target,4);assert.equal(f.profile.cycleDays,7);assert.equal(f.performance.equipment.length,18);
 const first=C.clone(f);C.installPerformance(f);assert.deepEqual(f,first);C.validate(f);C.validate(JSON.parse(JSON.stringify(f)));
});
test("minimum and standard sessions preserve original exercise prescriptions",()=>{
 const f=C.empty();C.installPerformance(f);const r=C.performanceRoutines(f)[0];
 const before=C.clone(r);C.start(f,r.id,25);assert.equal(f.active.exercises.length,3);assert.ok(f.active.exercises.every(e=>e.logs.length===1));assert.deepEqual(r,before);C.validate(f);
 const e=f.active.exercises[0],log=e.logs[0];assert.deepEqual(C.nextWorkSet(f.active),{exerciseId:e.id,logId:log.id});Object.assign(log,{done:true,weight:10,reps:10});assert.equal(C.nextWorkSet(f.active).exerciseId,f.active.exercises[1].id);
 C.finish(f);assert.notEqual(C.performanceNext(f).id,r.id);
 C.start(f,r.id,45);assert.equal(f.active.exercises.length,5);assert.equal(f.active.exercises.reduce((n,e)=>n+e.logs.length,0),10);C.validate(f);
});
test("old short sessions keep their original sets",()=>{const f=C.empty();f.routines=C.starter();const r=f.routines[0];C.start(f,r.id,25);assert.equal(f.active.exercises[0].logs.length,r.exercises[0].sets);C.validate(f);});
test("gym filter and 10 day roster",()=>{const f=C.empty();C.installPerformance(f);for(const r of C.performanceRoutines(f))for(const e of r.exercises)assert.ok(C.equipmentAvailable(f,e),e.name);assert.equal(C.equipmentAvailable(f,C.catalog.find(e=>e.id==="assistedpullup")),false);f.performance.equipment=f.performance.equipment.filter(e=>e!=="Dumbbells");assert.equal(C.equipmentAvailable(f,C.catalog.find(e=>e.id==="dbchest")),false);const slots=C.performanceSlots("2026-10-28");assert.equal(slots.filter(s=>s.suggested).length,6);assert.ok(slots.filter(s=>s.code==="N").every(s=>!s.suggested));assert.equal(slots.filter(s=>s.recovery).length,1);});
test("never install over a running session",()=>{const f=C.empty();f.routines=C.starter();C.start(f,f.routines[0].id);const before=C.clone(f);assert.throws(()=>C.installPerformance(f));assert.deepEqual(f,before);});

test("clean slate automatically replaces legacy programs, keeps past sessions and active snapshot",()=>{
 const f=C.empty();f.routines=C.starter();f.routineCycle=f.routines.map(r=>r.id);f.nextRoutineId=f.routineCycle[0];
 C.start(f,f.routines[0].id);Object.assign(f.active.exercises[0].logs[0],{done:true,weight:25,reps:9});C.finish(f);
 C.start(f,f.routines[1].id);
 const oldIds=f.routines.map(r=>r.id),oldSessions=C.clone(f.sessions),oldActive=C.clone(f.active);
 assert.equal(C.replaceLegacyPerformance(f),true);
 assert.equal(f.routines.length,4);assert.ok(f.routines.every(r=>!oldIds.includes(r.id)&&r.name.startsWith("IRON · ")));
 assert.deepEqual(f.sessions,oldSessions);assert.deepEqual(f.active,oldActive);assert.deepEqual(f.routineCycle,[]);assert.equal(f.nextRoutineId,"");assert.equal(f.profile.target,4);C.validate(f);
 const migrated=C.clone(f);assert.equal(C.replaceLegacyPerformance(f),false);assert.deepEqual(f,migrated);
});
test("migration retains existing Iron edits and equipment, removes obsolete planned workouts",()=>{
 const f=C.empty();f.routines=C.starter();const old=f.routines[0];C.installPerformance(f);
 const id=f.performance.routineIds[0],r=f.routines.find(r=>r.id===id);r.exercises[0].sets=3;f.performance.equipment=["Dumbbells"];
 f.bookings=[{id:"old-plan",routineId:old.id,date:"2026-12-16",time:"",status:"planned",sessionId:""},{id:"new-plan",routineId:id,date:"2026-12-17",time:"",status:"planned",sessionId:""}];
 C.replaceLegacyPerformance(f);assert.equal(f.routines.length,4);assert.equal(f.routines.find(r=>r.id===id).exercises[0].sets,3);assert.deepEqual(f.performance.equipment,["Dumbbells"]);assert.deepEqual(f.bookings.map(b=>b.id),["new-plan"]);
 f.routines.push({...C.clone(f.routines[0]),id:C.uid(),name:"Nieuw eigen schema"});assert.equal(C.replaceLegacyPerformance(f),false);assert.equal(f.routines.length,5);C.validate(f);
});
test("fresh data starts directly in Iron Series",()=>{const f=C.empty();C.replaceLegacyPerformance(f);assert.equal(C.performanceRoutines(f).length,4);assert.ok(C.performanceNext(f));C.validate(f);});
