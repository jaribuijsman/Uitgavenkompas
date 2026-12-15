/* Memento Fitness: pure data rules shared by the UI and regression tests. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MementoFitnessCore = api;
})(globalThis, () => {
  "use strict";
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const uid = () =>
    globalThis.crypto?.randomUUID?.() ||
    "fit-" +
      Date.now().toString(36) +
      "-" +
      Math.random().toString(36).slice(2);
  const date = (d = new Date()) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const validDate = (s) =>
    typeof s === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(s) &&
    date(new Date(s + "T12:00:00")) === s;
  const days = (a, b) =>
    Math.round(
      (Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 86400000,
    );
  const empty = () => ({
    version: 1,
    profile: {
      goal: "fit",
      cycleDays: 7,
      target: 3,
      location: "Sportschool",
      shiftStart: "",
      shifts: "",
      avoidNight: true,
    },
    routines: [],
    routineCycle: [],
    sessions: [],
    bookings: [],
    measurements: [],
    active: null,
    nextRoutineId: "",
    setup: false,
  });
  const catalog = [
    [
      "squat",
      "Goblet squat",
      "strength",
      "Benen",
      "Dumbbell",
      "Houd de beweging beheerst en kies een comfortabele diepte.",
    ],
    [
      "legpress",
      "Leg press",
      "strength",
      "Benen",
      "Machine",
      "Noteer de machine en stoelstand voor vergelijkbare metingen.",
    ],
    [
      "rdl",
      "Romanian deadlift",
      "strength",
      "Achterzijde benen",
      "Dumbbells",
      "Beweeg vanuit je heupen; houd de gewichten dicht bij je lichaam.",
    ],
    [
      "chest",
      "Chest press",
      "strength",
      "Borst",
      "Machine",
      "Stel de zitting zo in dat je comfortabel kunt drukken.",
    ],
    [
      "pushup",
      "Push-up",
      "strength",
      "Borst",
      "Lichaamsgewicht",
      "Gebruik zo nodig een verhoogd steunpunt.",
    ],
    [
      "pulldown",
      "Lat pulldown",
      "strength",
      "Rug",
      "Kabelmachine",
      "Trek beheerst en vermijd zwaaien met je bovenlichaam.",
    ],
    [
      "row",
      "Seated row",
      "strength",
      "Rug",
      "Kabelmachine",
      "Gebruik een vaste zitpositie en beweeg gecontroleerd.",
    ],
    [
      "shoulder",
      "Shoulder press",
      "strength",
      "Schouders",
      "Dumbbells",
      "Kies een pijnvrije, comfortabele bewegingsuitslag.",
    ],
    [
      "lateral",
      "Lateral raise",
      "strength",
      "Schouders",
      "Dumbbells",
      "Een licht gewicht en rustige uitvoering zijn voldoende.",
    ],
    [
      "curl",
      "Biceps curl",
      "strength",
      "Armen",
      "Dumbbells",
      "Noteer bij dumbbells het gewicht per hand.",
    ],
    [
      "triceps",
      "Triceps pushdown",
      "strength",
      "Armen",
      "Kabelmachine",
      "Houd je bovenarmen rustig naast je lichaam.",
    ],
    [
      "plank",
      "Plank",
      "mobility",
      "Romp",
      "Mat",
      "Blijf doorademen; noteer de duur in minuten.",
    ],
    [
      "cross",
      "Crosstrainer",
      "cardio",
      "Conditie",
      "Crosstrainer",
      "Vergelijk alleen hetzelfde apparaat en dezelfde weerstand.",
    ],
    [
      "bike",
      "Fietsen",
      "cardio",
      "Conditie",
      "Fiets",
      "Bewaar weerstand of route in de notitie.",
    ],
    [
      "walk",
      "Wandelen",
      "cardio",
      "Conditie",
      "Buiten",
      "Afstand is optioneel.",
    ],
    [
      "run",
      "Hardlopen",
      "cardio",
      "Conditie",
      "Buiten",
      "Houd je tempo passend bij je ervaring en doel.",
    ],
    [
      "mobility",
      "Mobiliteit",
      "mobility",
      "Mobiliteit",
      "Mat",
      "Beweeg rustig binnen een comfortabele bewegingsuitslag.",
    ],
    ["inclinechest", "Incline chest press", "strength", "Borst", "Machine", "Druk schuin omhoog met gecontroleerde beweging."],
    ["overheadtriceps", "Overhead triceps extension", "strength", "Triceps", "Kabelmachine", "Houd je bovenarmen stabiel en strek je ellebogen."],
    ["hammercurl", "Hammer curl", "strength", "Biceps", "Dumbbells", "Houd je handpalmen naar binnen gericht."],
    ["legcurl", "Leg curl", "strength", "Benen", "Machine", "Buig je knieën beheerst zonder te zwaaien."],
    ["crunch", "Crunch", "strength", "Buik", "Mat", "Til je schouders rustig op zonder aan je nek te trekken."],
    ["dbchest", "Dumbbell chest press", "strength", "Borst", "Dumbbells", "Houd je polsen neutraal en laat de gewichten beheerst zakken."],
    ["dbincline", "Incline dumbbell press", "strength", "Borst", "Dumbbells", "Druk vanuit een licht schuin ingestelde bank."],
    ["bench", "Bench press", "strength", "Borst", "Halterbank", "Gebruik indien nodig een spotter en houd je voeten stabiel."],
    ["dbtriceps", "Dumbbell triceps extension", "strength", "Triceps", "Dumbbell", "Houd je bovenarmen rustig en beweeg vanuit je ellebogen."],
    ["machinepulldown", "Machine lat pulldown", "strength", "Rug", "Machine", "Trek je ellebogen naar beneden zonder met je rug te zwaaien."],
    ["dbrow", "Dumbbell row", "strength", "Rug", "Dumbbells", "Steun op een bank en trek je elleboog richting je heup."],
    ["machinerow", "Seated machine row", "strength", "Rug", "Machine", "Trek beheerst naar je toe terwijl je romp stil blijft."],
    ["cablecurl", "Cable biceps curl", "strength", "Biceps", "Kabelmachine", "Houd je bovenarmen op hun plaats tijdens het buigen."],
    ["legextension", "Leg extension", "strength", "Benen", "Machine", "Stel de machine passend af en strek je knieën beheerst."],
    ["seatedlegcurl", "Seated leg curl", "strength", "Benen", "Machine", "Stel de machine af en buig je knieën zonder momentum."],
    ["hack", "Hack squat", "strength", "Benen", "Machine", "Houd je voeten stevig en beweeg binnen een comfortabele diepte."],
    ["machineshoulder", "Machine shoulder press", "strength", "Schouders", "Machine", "Kies een comfortabele bewegingsuitslag en houd je romp stabiel."],
    ["cablelateral", "Cable lateral raise", "strength", "Schouders", "Kabelmachine", "Til je arm zijwaarts met een licht gewicht en zonder zwaaien."],
    ["cablecrunch", "Cable crunch", "strength", "Buik", "Kabelmachine", "Rond je bovenrug beheerst en houd je heupen rustig."],
    ["pecdeck","Pec deck / chest fly","strength","Borst","Machine","Stel de zitting op borsthoogte en sluit de armen rustig."],
    ["cablefly","Cable chest fly","strength","Borst","Kabelmachine","Houd de ellebogen licht gebogen en breng de handen gecontroleerd samen."],
    ["inclinebench","Incline barbell bench press","strength","Borst","Halterbank","Stel de bank licht schuin in en laat de stang gecontroleerd zakken."],
    ["assistedpullup","Assisted pull-up","strength","Rug","Machine","Stel de ondersteuning in en trek zonder zwaaien."],
    ["pullup","Pull-up","strength","Rug","Optrekstang","Trek je borst richting de stang zonder zwaaien."],
    ["chestrow","Chest-supported row","strength","Rug","Machine","Houd je borst tegen de steun en trek de ellebogen naar achteren."],
    ["straightarm","Straight-arm pulldown","strength","Rug","Kabelmachine","Trek de armen richting heupen zonder met je romp te zwaaien."],
    ["reversefly","Reverse pec deck","strength","Schouders","Machine","Beweeg de armen beheerst naar buiten zonder je nek aan te spannen."],
    ["facepull","Face pull","strength","Schouders","Kabelmachine","Trek het touw richting je gezicht met de ellebogen naar buiten."],
    ["rearraise","Bent-over rear delt raise","strength","Schouders","Dumbbells","Buig vanuit je heupen en hef lichte gewichten zijwaarts."],
    ["barbellohp","Standing overhead press","strength","Schouders","Halterstang","Span je romp aan en druk recht omhoog zonder achterover te leunen."],
    ["preacher","Preacher curl","strength","Biceps","Machine","Houd je bovenarm op de steun en buig je elleboog rustig."],
    ["inclinecurl","Incline dumbbell curl","strength","Biceps","Dumbbells","Houd je bovenarmen achter je romp en voorkom zwaaien."],
    ["skullcrusher","Lying triceps extension","strength","Triceps","EZ-stang","Houd de bovenarmen stabiel en buig je ellebogen rustig."],
    ["closegrip","Close-grip bench press","strength","Triceps","Halterbank","Gebruik een comfortabele smallere greep en rechte polsen."],
    ["ropetriceps","Rope triceps pushdown","strength","Triceps","Kabelmachine","Houd je ellebogen langs je lichaam en strek beheerst."],
    ["bulgarian","Bulgarian split squat","strength","Benen","Dumbbells","Steun de achterste voet op een bank en zak gecontroleerd."],
    ["split","Split squat","strength","Benen","Dumbbells","Plaats de voeten voor en achter elkaar en zak recht naar beneden."],
    ["lunges","Walking lunges","strength","Benen","Dumbbells","Maak rustige stappen en houd je romp stabiel."],
    ["smithsquat","Smith machine squat","strength","Benen","Smith-machine","Houd je voeten stevig en kies een comfortabele diepte."],
    ["barbellsquat","Barbell back squat","strength","Benen","Halterstang","Houd je romp aangespannen en zak gecontroleerd."],
    ["calfraise","Standing calf raise","strength","Kuiten","Machine","Laat de hielen zakken en druk gecontroleerd omhoog."],
    ["seatedcalf","Seated calf raise","strength","Kuiten","Machine","Beweeg je enkels volledig maar zonder te veren."],
    ["hipthrust","Hip thrust","strength","Bilspieren","Halterstang","Span je billen bovenaan aan zonder je rug te overstreken."],
    ["glutebridge","Glute bridge","strength","Bilspieren","Mat","Duw je heupen omhoog en houd je rug neutraal."],
    ["backextension","Back extension","strength","Achterzijde benen","Machine","Beweeg vanuit je heupen en eindig met een neutrale rug."],
    ["lyingcurl","Lying leg curl","strength","Achterzijde benen","Machine","Stel de rol goed af en buig je knieën zonder momentum."],
    ["hangingknee","Hanging knee raise","strength","Buik","Optrekstang","Til de knieën op zonder te zwaaien."],
    ["deadbug","Dead bug","strength","Buik","Mat","Houd je onderrug rustig en strek tegenovergestelde ledematen uit."],
    ["pallof","Pallof press","strength","Buik","Kabelmachine","Houd je romp stabiel en duw de kabel recht voor je uit."],
  ].map(([id, name, type, muscle, equipment, cue]) => ({
    id,
    name,
    type,
    muscle,
    equipment,
    cue,
  }));
  catalog.push(
    {id:"barbellrow",name:"Barbell row",type:"strength",muscle:"Rug",equipment:"Halterstang",cue:"Beweeg beheerst met een stabiele romp."},
    {id:"smithincline",name:"Incline Smith press",type:"strength",muscle:"Borst",equipment:"Smith-machine",cue:"Stel de veiligheidsstops passend af."},
    {id:"dips",name:"Dips",type:"strength",muscle:"Triceps",equipment:"Dipstation",cue:"Kies een comfortabele diepte."},
    {id:"barbellcurl",name:"Barbell curl",type:"strength",muscle:"Biceps",equipment:"Halterstang",cue:"Houd je bovenarmen rustig."},
    {id:"dbcalf",name:"Standing dumbbell calf raise",type:"strength",muscle:"Kuiten",equipment:"Dumbbells",cue:"Beweeg beheerst binnen een comfortabele bewegingsuitslag."},
    {id:"smithcalf",name:"Smith calf raise",type:"strength",muscle:"Kuiten",equipment:"Smith-machine",cue:"Beweeg beheerst en gebruik de veiligheidsstops."}
  );
  const exerciseDirectory = "https://www.strengthlog.com/exercise-directory/";
  // Only links checked against the exercise publisher are direct; other movements use the directory.
  const demoPaths = {
    chest: "machine-chest-press",
    triceps: "tricep-pushdown-with-rope",
    pulldown: "lat-pulldown-with-pronated-grip",
    lateral: "dumbbell-lateral-raise",
  };
  const alternatives = {
    smithincline:["dbincline","inclinechest"], pecdeck:["cablefly","dbchest"], cablefly:["pecdeck"],
    dips:["triceps","dbtriceps"], barbellrow:["dbrow","row"], barbellcurl:["curl","cablecurl"],
    dbcalf:["smithcalf"], smithcalf:["dbcalf"], chestrow:["row","dbrow"],
    pullup:["pulldown"], facepull:["reversefly","rearraise"], rearraise:["facepull","reversefly"],
    rdl:["hipthrust","legcurl"], pallof:["deadbug"], deadbug:["pallof"],
    chest: ["dbchest", "pushup", "bench"], inclinechest: ["dbincline", "chest"],
    dbchest: ["chest", "pushup"], dbincline: ["inclinechest", "dbchest"],
    triceps: ["dbtriceps", "overheadtriceps"], overheadtriceps: ["dbtriceps", "triceps"],
    pulldown: ["machinepulldown"], machinepulldown: ["pulldown"],
    row: ["machinerow", "dbrow"], machinerow: ["row", "dbrow"], dbrow: ["row", "machinerow"],
    curl: ["cablecurl", "hammercurl"], hammercurl: ["curl", "cablecurl"],
    legpress: ["hack", "squat"], hack: ["legpress", "squat"],
    legcurl: ["seatedlegcurl", "rdl"], seatedlegcurl: ["legcurl", "rdl"],
    shoulder: ["machineshoulder"], machineshoulder: ["shoulder"],
    lateral: ["cablelateral"], cablelateral: ["lateral"],
    crunch: ["cablecrunch", "plank"], cablecrunch: ["crunch"],
  };
  catalog.forEach((item) => { item.demo = demoPaths[item.id] ? "https://www.strengthlog.com/" + demoPaths[item.id] + "/" : exerciseDirectory; });
  const knownExercise = (e) => catalog.find((c) => c.id === e?.catalogId) ||
    catalog.find((c) => c.name.toLocaleLowerCase("nl") === String(e?.name || "").toLocaleLowerCase("nl"));
  const exerciseKey = (e) => {
    if (typeof e === "string") return "id:" + e;
    const known = knownExercise(e);
    return known ? "catalog:" + known.id : "custom:" + String(e?.name || "").trim().toLocaleLowerCase("nl");
  };
  const comparisonKey = (e, location) => [
    exerciseKey(e),
    String(location || "").trim().toLocaleLowerCase("nl"),
    String(e?.equipment || "").trim().toLocaleLowerCase("nl"),
  ].join("|");
  const alternativeOptions = (exercise) => {
    const id = knownExercise(exercise)?.id;
    return (alternatives[id] || []).map((candidate) => catalog.find((x) => x.id === candidate)).filter(Boolean);
  };
  function exercise(item) {
    return {
      ...clone(item),
      id: uid(),
      catalogId: item.id || "",
      sets: item.type === "strength" ? 3 : 1,
      min: 8,
      max: 12,
      rest: item.type === "strength" ? 90 : 30,
      minutes: item.type === "cardio" ? 15 : 1,
      optional: false,
      group: "",
      note: "",
    };
  }
  const hypertrophyPlan = [
    ["Borst & Triceps", [["chest",3,8,12],["inclinechest",3,8,12],["triceps",2,10,15],["overheadtriceps",2,10,15]]],
    ["Rug & Biceps", [["pulldown",3,8,12],["row",3,8,12],["curl",2,10,15],["hammercurl",2,10,15]]],
    ["Benen, Schouders & Buik", [["legpress",4,8,12],["legcurl",3,10,15],["shoulder",2,8,12],["lateral",2,12,20],["crunch",2,12,20]]],
  ];
  function starter() {
    return hypertrophyPlan.map(([name, items]) => ({
      id: uid(), name, location: "Sportschool", notes: "", archived: false,
      exercises: items.map(([id, sets, min, max], i) => ({
        ...exercise(catalog.find((x) => x.id === id)), sets, min, max,
        rest: i < 2 ? 120 : 75, optional: i >= 3,
      })),
    }));
  }
  function applyHypertrophyPlan(f) {
    for (const template of starter()) {
      const existing = f.routines.find((r) => !r.archived && r.name === template.name);
      if (!existing) { f.routines.push(template); continue; }
      for (const target of template.exercises) {
        const current = existing.exercises.find((e) =>
          e.catalogId === target.catalogId ||
          e.name.toLocaleLowerCase("nl") === target.name.toLocaleLowerCase("nl"));
        if (!current) { existing.exercises.push(target); continue; }
        Object.assign(current, {sets: target.sets, min: target.min, max: target.max, rest: target.rest});
      }
    }
    f.routineCycle = hypertrophyPlan.map(([name]) =>
      f.routines.find((r) => !r.archived && r.name === name).id);
    if (!f.routineCycle.includes(f.nextRoutineId)) f.nextRoutineId = f.routineCycle[0];
    f.profile.goal = "muscle"; f.profile.target = 4; f.profile.cycleDays = 7; f.setup = true;
  }
  function validate(f) {
    const fail = () => {
      throw Error(
        "Ongeldige fitnessgegevens. De bestaande opslag blijft behouden.",
      );
    };
    const str = (s, n = 4000) => typeof s === "string" && s.length <= n;
    const num = (n, min = 0, max = 1e6) =>
      typeof n === "number" && Number.isFinite(n) && n >= min && n <= max;
    const arr = (v, max = 100000) => Array.isArray(v) && v.length <= max;
    const unique = (a) => {
      const ids = new Set();
      for (const x of a) {
        if (!x || !str(x.id, 200) || !x.id || ids.has(x.id)) fail();
        ids.add(x.id);
      }
    };
    if (
      !f ||
      f.version !== 1 ||
      typeof f.setup !== "boolean" ||
      !str(f.nextRoutineId, 200)
    )
      fail();
    if (f.routineCycle !== undefined &&
      (!arr(f.routineCycle, 30) || f.routineCycle.some((id) => !str(id, 200) || !id) ||
       new Set(f.routineCycle).size !== f.routineCycle.length)) fail();
    const p = f.profile;
    if (f.performance !== undefined && (!f.performance || f.performance.version !== 1 || !arr(f.performance.routineIds,4) || f.performance.routineIds.some(id=>!str(id,200)) || new Set(f.performance.routineIds).size !== f.performance.routineIds.length || !arr(f.performance.equipment,100) || f.performance.equipment.some(x=>!str(x,120)))) fail();
    if (
      !p ||
      !["fit", "strength", "muscle", "endurance"].includes(p.goal) ||
      !Number.isInteger(p.cycleDays) ||
      !num(p.cycleDays, 1, 60) ||
      !Number.isInteger(p.target) ||
      !num(p.target, 1, 30) ||
      !str(p.location, 100) ||
      !str(p.shifts, 100) ||
      !/^[V L N R]*$/.test(p.shifts) ||
      !str(p.shiftStart, 10) ||
      (p.shiftStart && !validDate(p.shiftStart)) ||
      typeof p.avoidNight !== "boolean" ||
      Boolean(p.shiftStart) !== Boolean(p.shifts.trim())
    )
      fail();
    for (const key of ["routines", "sessions", "bookings", "measurements"]) {
      if (!arr(f[key])) fail();
      unique(f[key]);
    }
    if (Array.isArray(f.routineCycle) &&
      f.routineCycle.some((id) => !f.routines.some((r) => r.id === id))) fail();
    const checkExercise = (e) => {
      if (
        !e ||
        !str(e.id, 200) ||
        !str(e.name, 120) ||
        !e.name.trim() ||
        !["strength", "cardio", "mobility"].includes(e.type) ||
        !str(e.equipment, 120) ||
        !str(e.muscle, 80) ||
        !str(e.note) ||
        !str(e.group, 40) ||
        !Number.isInteger(e.sets) ||
        !num(e.sets, 1, 20) ||
        !Number.isInteger(e.min) ||
        !num(e.min, 1, 100) ||
        !Number.isInteger(e.max) ||
        !num(e.max, e.min, 100) ||
        !num(e.rest, 0, 900) ||
        !num(e.minutes, 0.1, 600) ||
        typeof e.optional !== "boolean"
      )
        fail();
    };
    for (const r of f.routines) {
      if (
        !str(r.name, 120) ||
        !r.name.trim() ||
        !str(r.location, 100) ||
        !str(r.notes) ||
        typeof r.archived !== "boolean" ||
        !arr(r.exercises, 60)
      )
        fail();
      unique(r.exercises);
      r.exercises.forEach(checkExercise);
    }
    const checkSession = (s, active) => {
      if (
        !s ||
        !str(s.id, 200) ||
        !str(s.routineId, 200) ||
        !str(s.name, 120) ||
        !str(s.location, 100) ||
        !str(s.notes) ||
        !validDate(s.date) ||
        !str(s.startedAt, 40) ||
        !Number.isFinite(Date.parse(s.startedAt)) ||
        !num(s.restUntil, 0, 1e16) ||
        !arr(s.exercises, 60) ||
        !str(s.bookingId, 200) ||
        !str(s.deletedAt, 40)
      )
        fail();
      if (
        !active &&
        (!str(s.finishedAt, 40) || !Number.isFinite(Date.parse(s.finishedAt)))
      )
        fail();
      if (
        !s.checkin ||
        !["normal", "low", "high"].includes(s.checkin.energy) ||
        !["unknown", "good", "poor"].includes(s.checkin.sleep) ||
        typeof s.checkin.pain !== "boolean"
      )
        fail();
      if(s.resumeExerciseId!==undefined&&!str(s.resumeExerciseId,200))fail();
      unique(s.exercises);
      for (const e of s.exercises) {
        checkExercise(e);
        if (!arr(e.logs, 40)) fail();
        unique(e.logs);
        for (const l of e.logs) {
          if (typeof l.done !== "boolean" || typeof l.warmup !== "boolean")
            fail();
          for (const k of ["weight", "reps", "minutes", "distance", "rir"]) {
            if (
              l[k] !== null &&
              !num(l[k], 0, k === "rir" ? 10 : k === "reps" ? 1000 : 100000)
            )
              fail();
          }
          if (l.reps !== null && !Number.isInteger(l.reps)) fail();
        }
      }
    };
    f.sessions.forEach((s) => checkSession(s, false));
    if (f.active !== null) checkSession(f.active, true);
    for (const b of f.bookings)
      if (
        !str(b.routineId, 200) ||
        !validDate(b.date) ||
        !str(b.time, 5) ||
        !(b.time === "" || /^([01]\d|2[0-3]):[0-5]\d$/.test(b.time)) ||
        !["planned", "completed", "cancelled"].includes(b.status) ||
        !str(b.sessionId, 200)
      )
        fail();
    for (const m of f.measurements)
      if (
        !validDate(m.date) ||
        (m.weight !== null && !num(m.weight, 1, 500)) ||
        (m.waist !== null && !num(m.waist, 1, 500))
      )
        fail();
    return f;
  }
  const available = (f) =>
    f.routines.filter((r) => !r.archived && r.exercises.length);
  const rotation = (f) => {
    const all = available(f);
    if (Array.isArray(f.routineCycle) && f.routineCycle.length)
      return f.routineCycle.map((id) => all.find((r) => r.id === id)).filter(Boolean);
    const names = ["Borst & Triceps", "Rug & Biceps", "Benen, Schouders & Buik"];
    const matched = names.map((name) => all.find((r) => r.name === name));
    return matched.every(Boolean) ? matched : all;
  };
  const next = (f) =>
    rotation(f).find((r) => r.id === f.nextRoutineId) || rotation(f)[0];
  const shortExercises = (routine) => {
    const base = routine.exercises.filter((e) => !e.optional);
    return base.length === routine.exercises.length && base.length > 3
      ? base.slice(0, 3)
      : base;
  };
  const history = (f, id, location, equipment) =>
    f.sessions
      .filter((s) => !s.deletedAt && s.location === location)
      .slice()
      .sort((a, b) => b.finishedAt.localeCompare(a.finishedAt))
      .map((s) => ({
        s,
        e: s.exercises.find((e) => (typeof id === "string" ? e.id === id : exerciseKey(e) === exerciseKey(id)) &&
          e.equipment.trim().toLocaleLowerCase("nl") === String(equipment).trim().toLocaleLowerCase("nl")),
      }))
      .filter((x) => x.e && x.e.logs.some((l) => l.done && !l.warmup));
  function recommendation(f, e, location) {
    const rows = history(f, e, location, e.equipment),
      last = rows[0];
    if (!last)
      return {
        text: "Nog geen eerdere werksets voor deze oefening en locatie.",
        increase: false,
      };
    const logs = last.e.logs.filter((l) => l.done && !l.warmup);
    if (e.type !== "strength")
      return {
        text: `Vorige keer: ${logs.reduce((n, l) => n + (l.minutes || 0), 0)} minuten. Vergelijk dezelfde omstandigheden.`,
        increase: false,
      };
    const recent = rows.slice(0, 2),
      ready =
        recent.length === 2 &&
        recent.every(
          ({ e: x, s }) =>
            !s.checkin.pain &&
            s.checkin.energy !== "low" &&
            x.logs.filter((l) => !l.warmup).length >= e.sets &&
            x.logs
              .filter((l) => !l.warmup)
              .every(
                (l) =>
                  l.done && l.reps >= e.max && l.rir !== null && l.rir >= 2,
              ),
        );
    const matching =
      ready &&
      recent.every(
        ({ e: x }) =>
          x.min === e.min &&
          x.max === e.max &&
          x.logs
            .filter((l) => !l.warmup)
            .every((l) => l.weight === logs[0].weight),
      );
    return {
      text: matching
        ? "Twee trainingen op je bovengrens met minstens 2 herhalingen over. Overweeg de kleinste gewichtsstap; jij beslist."
        : `Vorige keer: ${logs.map((l) => `${l.weight ?? "—"} kg × ${l.reps ?? "—"}`).join(" · ")}.`,
      increase: matching,
    };
  }
  const hasSetInput=e=>e.logs.some(l=>l.done||['weight','reps','minutes','distance','rir'].some(k=>l[k]!==null));
  function switchEquipment(f,id,equipment){
    const old=f.active?.exercises.find(e=>e.id===id),name=String(equipment||'').trim();
    if(!old||!name||name.length>120)throw Error('Geef het apparaat een herkenbare naam.');
    if(old.equipment===name)return old.id;
    if(!hasSetInput(old)){old.equipment=name;return old.id;}
    const next={...clone(old),id:uid(),equipment:name,logs:Array.from({length:old.sets},()=>({id:uid(),weight:null,reps:null,minutes:null,distance:null,rir:null,warmup:false,done:false}))};
    f.active.exercises.splice(f.active.exercises.indexOf(old)+1,0,next);f.active.resumeExerciseId=next.id;return next.id;
  }
  function start(
    f,
    rid,
    minutes = 45,
    checkin = { energy: "normal", sleep: "unknown", pain: false },
    bookingId = "",
  ) {
    if (f.active)
      throw Error(
        "Rond je actieve training eerst af of bewaar die voor later.",
      );
    const r = available(f).find((x) => x.id === rid);
    if (!r) throw Error("Voeg eerst een oefening aan dit schema toe.");
    const isPerformance = f.performance?.routineIds.includes(r.id);
    const selected = minutes === 25
      ? (isPerformance ? r.exercises.slice(0,3).map(e=>({...e,sets:1})) : shortExercises(r))
      : r.exercises;
    if (!selected.length)
      throw Error(
        "Markeer minstens één oefening als basis voor de korte training.",
      );
    const t = new Date();
    f.active = {
      id: uid(),
      routineId: r.id,
      name: r.name,
      location: r.location,
      date: date(t),
      startedAt: t.toISOString(),
      notes: "",
      restUntil: 0,
      bookingId,
      deletedAt: "",
      checkin: clone(checkin),
      exercises: selected.map((e) => {
        return {
          ...clone(e),
          logs: Array.from({ length: e.sets }, (_, i) => ({
            id: uid(),
            weight: null,
            reps: null,
            minutes: null,
            distance: null,
            rir: null,
            warmup: false,
            done: false,
          })),
        };
      }),
    };
    return f.active;
  }
  function finish(f) {
    const s = f.active;
    if (!s || !s.exercises.some((e) => e.logs.some((l) => l.done && !l.warmup)))
      throw Error("Vink eerst minstens één werkset af.");
    s.finishedAt = new Date().toISOString();
    s.restUntil = 0;
    f.sessions.push(s);
    const b = f.bookings.find((b) => b.id === s.bookingId);
    if (b) {
      b.status = "completed";
      b.sessionId = s.id;
    }
    const a = rotation(f),
      i = a.findIndex((r) => r.id === s.routineId);
    // A manually started extra workout must not reset the saved A/B/C position.
    f.nextRoutineId = f.performance?.cleanSlate ? "" : i >= 0
      ? a[(i + 1) % a.length].id
      : (a.some((r) => r.id === f.nextRoutineId) ? f.nextRoutineId : a[0]?.id || "");
    f.active = null;
    return s;
  }
  // Current owner-approved roster. Legacy profile.shifts (V/L/N/R) remains unchanged.
  const dutyStart="2026-10-28",dutyPattern="OOMMVNNVVV";
  const dutyTypes={O:{label:"Ochtenddienst",time:"06:00–14:00",start:"06:00",end:"14:00"},M:{label:"Middagdienst",time:"14:00–22:00",start:"14:00",end:"22:00"},N:{label:"Nachtdienst",time:"22:00–06:00",start:"22:00",end:"06:00"},V:{label:"Vrije dag",time:"Vrij",start:"",end:""}};
  function duty(iso){
    if(!validDate(iso))throw Error("Ongeldige roosterdatum");
    const offset=days(dutyStart,iso),index=((offset%10)+10)%10,code=dutyPattern[index],t=dutyTypes[code];
    const next=new Date(iso+"T12:00:00Z");next.setUTCDate(next.getUTCDate()+1);
    return {date:iso,code,index,label:t.label,time:t.time,start:t.start?iso+"T"+t.start:"",end:t.end?(code==="N"?next.toISOString().slice(0,10):iso)+"T"+t.end:"",carryUntil:dutyPattern[(index+9)%10]==="N"?"06:00":""};
  }
  function dutyAt(now=new Date()){
    const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Amsterdam',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'}).formatToParts(now),part=k=>parts.find(p=>p.type===k).value;
    const iso=part('year')+'-'+part('month')+'-'+part('day'),today=duty(iso),prior=new Date(iso+'T12:00:00Z');prior.setUTCDate(prior.getUTCDate()-1);
    return {...today,activeFromYesterday:!!today.carryUntil&&Number(part('hour'))<6,previous:duty(prior.toISOString().slice(0,10))};
  }
  function shift(f, iso) {
    const p = f.profile,
      list = p.shifts.replace(/ /g, "").split("");
    if (!p.shiftStart || !list.length) return "";
    const d = days(p.shiftStart, iso);
    return list[((d % list.length) + list.length) % list.length];
  }
  function suggestedDates(f, from = date()) {
    const result = [];
    for (let i = 0; i < 14; i++) {
      const d = new Date(from + "T12:00:00");
      d.setDate(d.getDate() + i);
      const key = date(d);
      if (f.profile.avoidNight && duty(key).code === "N") continue;
      if (f.bookings.some((b) => b.date === key && b.status === "planned"))
        continue;
      result.push(key);
      if (result.length === 3) break;
    }
    return result;
  }
  // Performance is an opt-in, additive upgrade. Legacy routines and IDs remain untouched.
  const gymEquipment = ["Dumbbells","Vlakke bankjes","Halterstangen","Verstelbare bankjes","Squatrek","Leg press","Lat pulldown","Leg extension","Smith machine","Dipstation","Optrekstang","Pec deck","Leg curl","Seated row","Kabelstation","Chest press machine","Shoulder press machine","Hack squat"];
  const performanceTemplates = [
    ["Chest & Triceps", [["dbchest",8,12,150],["dbincline",8,12,150],["pecdeck",12,15,90],["triceps",10,15,90],["overheadtriceps",10,15,90]]],
    ["Back & Biceps", [["pulldown",8,12,150],["row",8,12,150],["dbrow",8,12,120],["facepull",12,15,90],["curl",10,12,90],["hammercurl",10,15,90]]],
    ["Legs & Core", [["legpress",10,12,150],["legcurl",10,15,120],["legextension",10,15,90],["rdl",8,12,150],["dbcalf",12,20,90],["pallof",8,12,90]]],
    ["Shoulders & Arms", [["machineshoulder",8,12,150],["lateral",12,20,90],["rearraise",12,15,90],["curl",10,15,90],["triceps",10,15,90]]]
  ];
  const equipmentRequirements = {
    chest:["Chest press machine"], inclinechest:["Chest press machine","Verstelbare bankjes"],
    dbchest:["Dumbbells","Vlakke bankjes"], dbincline:["Dumbbells","Verstelbare bankjes"],
    bench:["Halterstangen","Vlakke bankjes","Squatrek"], inclinebench:["Halterstangen","Verstelbare bankjes","Squatrek"],
    row:["Seated row"], machinerow:["Seated row"], pulldown:["Lat pulldown"], machinepulldown:["Lat pulldown"],
    dbrow:["Dumbbells","Vlakke bankjes"], smithincline:["Smith machine","Verstelbare bankjes"],
    pecdeck:["Pec deck"], reversefly:["Pec deck"], legpress:["Leg press"], hack:["Hack squat"],
    legextension:["Leg extension"], legcurl:["Leg curl"], seatedlegcurl:["Leg curl"], lyingcurl:["Leg curl"],
    machineshoulder:["Shoulder press machine"], pullup:["Optrekstang"], dips:["Dipstation"],
    smithsquat:["Smith machine"], smithcalf:["Smith machine"], barbellrow:["Halterstangen"], barbellcurl:["Halterstangen"],
    barbellsquat:["Halterstangen","Squatrek"], calfraise:[], seatedcalf:[], assistedpullup:[], chestrow:[], preacher:[],
    barbellohp:["Halterstangen"], skullcrusher:["Halterstangen","Vlakke bankjes"], closegrip:["Halterstangen","Vlakke bankjes","Squatrek"]
  };
  function equipmentAvailable(f,e) {
    if(!f.performance)return true;
    const known=knownExercise(e)||e,eq=f.performance.equipment;
    const req=equipmentRequirements[known.id];
    if(req)return req.length>0&&req.every(x=>eq.includes(x));
    if(/Dumbbell/i.test(known.equipment))return eq.includes("Dumbbells");
    if(/Kabel/i.test(known.equipment))return eq.includes("Kabelstation");
    if(/Halter/i.test(known.equipment))return eq.includes("Halterstangen");
    if(/Machine|Crosstrainer|Fiets/i.test(known.equipment))return false;
    return /Mat|Lichaamsgewicht|Buiten/i.test(known.equipment);
  }
  function installPerformance(f) {
    if(f.performance) return f.performance;
    if(f.active) throw Error("Rond je actieve training eerst af.");
    const routines=performanceTemplates.map(([name,items])=>({
      id:uid(),name:"IRON · "+name,location:f.profile.location||"Sportschool",notes:"Performance · Standard: 2 werksets. Minimum: 3 oefeningen, 1 werkset.",archived:false,
      exercises:items.map(([id,min,max,rest],i)=>({...exercise(catalog.find(c=>c.id===id)),sets:2,min,max,rest,optional:i>=3}))
    }));
    f.routines.push(...routines);
    f.performance={version:1,routineIds:routines.map(r=>r.id),equipment:[...gymEquipment]};
    f.profile.goal="muscle";f.profile.target=4;f.profile.cycleDays=7;f.profile.avoidNight=true;f.setup=true;
    return f.performance;
  }
  // One-time clean-slate migration, preserving session snapshots and measurements.
  // Never overwrite Iron routines already edited by the user, and never repeat
  // the deletion after the migration (new custom routines are allowed).
  function replaceLegacyPerformance(f) {
    if(f.performance?.cleanSlate===true)return false;
    const previous=f.performance;
    const existingIds=new Set(previous?.routineIds||[]);
    const existing=f.routines.filter(r=>existingIds.has(r.id));
    const retainedEquipment=previous?.equipment;
    const active=f.active;
    if(!previous||existing.length!==4){
      // Installation is safe even if an old session is active: keep its snapshot.
      f.active=null;delete f.performance;
      try{installPerformance(f);}finally{f.active=active;}
      if(retainedEquipment)f.performance.equipment=retainedEquipment;
    }else{
      f.performance=previous;
    }
    const ids=new Set(f.performance.routineIds);
    f.routines=f.routines.filter(r=>ids.has(r.id)).map(r=>({...r,archived:false}));
    f.routineCycle=[];
    f.nextRoutineId="";
    f.bookings=f.bookings.filter(b=>ids.has(b.routineId)||b.status==="completed"||b.id===active?.bookingId);
    f.profile.goal="muscle";f.profile.target=4;f.profile.cycleDays=7;f.profile.avoidNight=true;f.setup=true;
    f.performance.cleanSlate=true;
    return true;
  }
  const performanceRoutines=f=>(f.performance?.routineIds||[]).map(id=>available(f).find(r=>r.id===id)).filter(Boolean);
  function performanceNext(f) {
    const candidates=performanceRoutines(f);
    if(!candidates.length)return f.performance?.cleanSlate ? undefined : next(f);
    const last=r=>f.sessions.filter(s=>!s.deletedAt&&s.routineId===r.id).reduce((a,s)=>s.finishedAt>a?s.finishedAt:a,"");
    return candidates.slice().sort((a,b)=>last(a).localeCompare(last(b)))[0];
  }
  function performanceWeek(f,today=date()) {
    const recent=f.sessions.filter(s=>!s.deletedAt&&days(s.date,today)>=0&&days(s.date,today)<7);
    return {count:recent.length,target:4,sets:recent.reduce((n,s)=>n+s.exercises.reduce((m,e)=>m+e.logs.filter(l=>l.done&&!l.warmup).length,0),0)};
  }
  function performanceSlots(from=date()) {
    return Array.from({length:10},(_,i)=>{const d=new Date(from+"T12:00:00");d.setDate(d.getDate()+i);const iso=date(d),shift=duty(iso);return {...shift,suggested:[0,2,3,4,8,9].includes(shift.index),recovery:shift.index===7};});
  }
  function nextWorkSet(s) {
    if(!s)return null;
    for(const e of s.exercises) {const l=e.logs.find(l=>!l.done&&!l.warmup);if(l)return {exerciseId:e.id,logId:l.id};}
    return null;
  }
  return {
    gymEquipment, equipmentAvailable, performanceTemplates, installPerformance, replaceLegacyPerformance, performanceRoutines, performanceNext, performanceWeek, performanceSlots, nextWorkSet,
    clone,
    uid,
    date,
    days,
    validDate,
    empty,
    catalog,
    exercise,
    starter,
    applyHypertrophyPlan,
    validate,
    available,
    rotation,
    next,
    shortExercises,
    exerciseKey,
    comparisonKey,
    alternativeOptions,
    knownExercise,
    history,
    recommendation,
    start,
    finish,
    hasSetInput,switchEquipment,duty,dutyAt,dutyStart,dutyPattern,dutyTypes,
    shift,
    suggestedDates,
  };
});
