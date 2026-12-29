// Android browser coverage. 393px owns complete functional coverage; responsive
// projects retain geometry and real touch journeys. Unknown/new tests run everywhere.
const life=['today','tasks','agenda','groceries','wishes','notes','fitness','quality','backup'];
const finance=['dashboard','transactions','analysis','budgets','planning','goals','smartbuy','moneycoach','receipts','settings'];
const themes=['forest','glass','superdark'];
const primary='primary-393';
const projects=[{name:primary,use:{viewport:{width:393,height:852}}},{name:'compact-360',use:{viewport:{width:360,height:780}}},{name:'standard-411',use:{viewport:{width:411,height:891}}},{name:'large-480',use:{viewport:{width:480,height:960}}}];
const primaryOnly=[
 'task, appointment and checklist survive reload',
 'Meditation card opens, recovers from temporary storage busy and keeps safety guards',
 'accessibility and performance diagnostics on all main views',
 'fixed bills register: retrofit, suggestions and duplicate protection'
];
const escaped=primaryOnly.map(s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
const responsiveExclude=new RegExp('(?:'+escaped.join('|')+')$');
const screenshotKeys=(projectNames=projects.map(p=>p.name))=>{
 if(!Array.isArray(projectNames)||!projectNames.length||new Set(projectNames).size!==projectNames.length||!projectNames.every(n=>projects.some(p=>p.name===n)))throw Error('Unknown screenshot project selection');
 return projects.filter(p=>projectNames.includes(p.name)).flatMap(p=>themes.flatMap(theme=>[['life',life],['finance',finance]].flatMap(([area,views])=>views.map(view=>p.name+'/'+theme+'-'+area+'-'+view+'.png'))));
};
module.exports={life,finance,themes,primary,projects,primaryOnly,responsiveExclude,screenshotKeys};
