// Single source of truth for current screenshot coverage, not the historical baseline.
const life=['today','tasks','agenda','groceries','wishes','notes','fitness','quality','backup'];
const finance=['dashboard','transactions','analysis','budgets','accounts','planning','smartbuy','moneycoach','receipts','settings'];
const themes=['forest','glass','superdark'];
const projects=[{name:'compact-360',use:{viewport:{width:360,height:780}}},{name:'standard-411',use:{viewport:{width:411,height:891}}},{name:'large-480',use:{viewport:{width:480,height:960}}}];
const screenshotKeys=()=>projects.flatMap(p=>themes.flatMap(theme=>[['life',life],['finance',finance]].flatMap(([area,views])=>views.map(view=>p.name+'/'+theme+'-'+area+'-'+view+'.png'))));
module.exports={life,finance,themes,projects,screenshotKeys};
