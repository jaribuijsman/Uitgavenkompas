/* Declarative Kenniscentrum workspace. No network access, executable templates or finance access. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./memento-knowledge-core.js'):root.MementoKnowledgeCore);if(typeof module==='object'&&module.exports)module.exports=api;else root.MementoKnowledgeWorkspace=api;})(globalThis,C=>{
'use strict';
const clone=C.clone,record=x=>!!x&&typeof x==='object'&&!Array.isArray(x),safeKey=x=>typeof x==='string'&&!['__proto__','constructor','prototype'].includes(x);
function validateImage(f){if(!record(f)||!/^[a-z0-9-]{8,120}$/i.test(f.id)||!['image/png','image/jpeg','image/webp'].includes(f.type)||typeof f.name!=='string'||f.name.length>200||!Number.isSafeInteger(f.size)||f.size<=0||f.size>8*1024*1024||!/^[a-f0-9]{64}$/.test(f.hash))throw Error('Ongeldige eigen afbeelding');}
const legacyPresets=[
 {id:'blank',name:'Lege notitie',blocks:[{type:'text',text:''}]},
 {id:'recipe',name:'Recept',kind:'recipe',blocks:[{type:'heading',text:'Ingrediënten'},{type:'text',text:''},{type:'heading',text:'Bereiding'},{type:'text',text:''},{type:'heading',text:'Bewaren'},{type:'text',text:''}]},
 {id:'project',name:'Projectnotitie',blocks:[{type:'heading',text:'Doel'},{type:'text',text:''},{type:'heading',text:'Aantekeningen'},{type:'text',text:''},{type:'heading',text:'Volgende stap'},{type:'check',text:''}]},
 {id:'reflection',name:'Reflectie',blocks:[{type:'heading',text:'Wat ging goed?'},{type:'text',text:''},{type:'heading',text:'Wat wil ik onthouden?'},{type:'text',text:''}]}
];
// Stable keys keep existing preferences and template references valid.
const presets = [
 {"id":"blank","name":"Vrije notitie","group":"Algemeen","fields":[],"blocks":[{"type":"text","text":""}]},
 {"id":"checklist","name":"Checklist","group":"Algemeen","fields":[],"blocks":[{"type":"check","text":""},{"type":"check","text":""}]},
 {"id":"idea","name":"Idee","group":"Algemeen","fields":[],"blocks":[{"type":"heading","text":"Het idee"},{"type":"text","text":""},{"type":"heading","text":"Waarom interessant?"},{"type":"text","text":""},{"type":"heading","text":"Volgende stap"},{"type":"text","text":""}]},
 {"id":"decision","name":"Beslissing","group":"Algemeen","fields":[{"key":"f0","label":"Datum","type":"date"}],"blocks":[{"type":"heading","text":"Vraag"},{"type":"text","text":""},{"type":"heading","text":"Opties"},{"type":"text","text":""},{"type":"heading","text":"Afweging"},{"type":"text","text":""},{"type":"heading","text":"Besluit"},{"type":"text","text":""}]},
 {"id":"reflection","name":"Reflectie","group":"Persoonlijk","fields":[{"key":"f0","label":"Datum","type":"date"}],"blocks":[{"type":"heading","text":"Wat ging goed?"},{"type":"text","text":""},{"type":"heading","text":"Wat wil ik onthouden?"},{"type":"text","text":""}]},
 {"id":"week-review","name":"Weekevaluatie","group":"Persoonlijk","fields":[{"key":"f0","label":"Week van","type":"date"}],"blocks":[{"type":"heading","text":"Wat gaf energie?"},{"type":"text","text":""},{"type":"heading","text":"Wat kostte energie?"},{"type":"text","text":""},{"type":"heading","text":"Wat neem ik mee?"},{"type":"text","text":""}]},
 {"id":"personal-goal","name":"Persoonlijk doel","group":"Persoonlijk","fields":[{"key":"f0","label":"Streefdatum","type":"date"}],"blocks":[{"type":"heading","text":"Doel"},{"type":"text","text":""},{"type":"heading","text":"Waarom"},{"type":"text","text":""},{"type":"heading","text":"Volgende stap"},{"type":"text","text":""}]},
 {"id":"health-observation","name":"Gezondheidsobservatie","group":"Persoonlijk","fields":[{"key":"f0","label":"Datum","type":"date"},{"key":"f1","label":"Moment","type":"text"}],"blocks":[{"type":"heading","text":"Observatie"},{"type":"text","text":""},{"type":"heading","text":"Omstandigheden"},{"type":"text","text":""},{"type":"heading","text":"Wat veranderde?"},{"type":"text","text":""},{"type":"heading","text":"Vragen voor zorgverlener"},{"type":"text","text":""}]},
 {"id":"research","name":"Onderzoek","group":"Kennis & onderzoek","fields":[{"key":"f0","label":"Onderwerp","type":"text"}],"blocks":[{"type":"heading","text":"Onderzoeksvraag"},{"type":"text","text":""},{"type":"heading","text":"Bronnen"},{"type":"text","text":""},{"type":"heading","text":"Bevindingen"},{"type":"text","text":""},{"type":"heading","text":"Conclusie"},{"type":"text","text":""},{"type":"heading","text":"Open vragen"},{"type":"text","text":""}]},
 {"id":"book-summary","name":"Boeksamenvatting","group":"Kennis & onderzoek","fields":[{"key":"f0","label":"Auteur","type":"text"},{"key":"f1","label":"Uitgelezen op","type":"date"}],"blocks":[{"type":"heading","text":"Kernidee"},{"type":"text","text":""},{"type":"heading","text":"Belangrijke passages"},{"type":"text","text":""},{"type":"heading","text":"Mijn inzichten"},{"type":"text","text":""}]},
 {"id":"study-note","name":"Studienotitie","group":"Kennis & onderzoek","fields":[{"key":"f0","label":"Onderwerp","type":"text"}],"blocks":[{"type":"heading","text":"Begrip"},{"type":"text","text":""},{"type":"heading","text":"Uitleg"},{"type":"text","text":""},{"type":"heading","text":"Praktijkvoorbeeld"},{"type":"text","text":""},{"type":"heading","text":"Open vragen"},{"type":"text","text":""}]},
 {"id":"podcast-note","name":"Podcastnotitie","group":"Kennis & onderzoek","fields":[{"key":"f0","label":"Podcast","type":"text"},{"key":"f1","label":"Aflevering","type":"text"}],"blocks":[{"type":"heading","text":"Kernpunten"},{"type":"text","text":""},{"type":"heading","text":"Inzicht"},{"type":"text","text":""},{"type":"heading","text":"Verder uitzoeken"},{"type":"text","text":""}]},
 {"id":"project","name":"Projectplan","group":"Projecten & werk","fields":[{"key":"f0","label":"Streefdatum","type":"date"}],"blocks":[{"type":"heading","text":"Doel"},{"type":"text","text":""},{"type":"heading","text":"Aantekeningen"},{"type":"text","text":""},{"type":"heading","text":"Volgende stap"},{"type":"check","text":""}]},
 {"id":"incident-analysis","name":"Storingsanalyse","group":"Projecten & werk","fields":[{"key":"f0","label":"Installatie","type":"text"},{"key":"f1","label":"Datum","type":"date"}],"blocks":[{"type":"heading","text":"Symptoom"},{"type":"text","text":""},{"type":"heading","text":"Metingen"},{"type":"text","text":""},{"type":"heading","text":"Mogelijke oorzaken"},{"type":"text","text":""},{"type":"heading","text":"Controle"},{"type":"text","text":""},{"type":"heading","text":"Resultaat"},{"type":"text","text":""}]},
 {"id":"work-instruction","name":"Werkinstructie","group":"Projecten & werk","fields":[{"key":"f0","label":"Versie","type":"text"}],"blocks":[{"type":"heading","text":"Doel"},{"type":"text","text":""},{"type":"heading","text":"Veiligheid"},{"type":"text","text":""},{"type":"heading","text":"Stappen"},{"type":"number","text":""},{"type":"number","text":""},{"type":"heading","text":"Controle"},{"type":"text","text":""}]},
 {"id":"issue-report","name":"Probleemmelding","group":"Projecten & werk","fields":[{"key":"f0","label":"Omgeving","type":"text"}],"blocks":[{"type":"heading","text":"Verwacht gedrag"},{"type":"text","text":""},{"type":"heading","text":"Werkelijk gedrag"},{"type":"text","text":""},{"type":"heading","text":"Reproductiestappen"},{"type":"text","text":""},{"type":"heading","text":"Bewijs"},{"type":"text","text":""}]},
 {"id":"recipe","name":"Recept","group":"Dagelijks leven","fields":[{"key":"f0","label":"Porties","type":"number"},{"key":"f1","label":"Bereidingstijd (min)","type":"number"}],"blocks":[{"type":"heading","text":"Ingrediënten"},{"type":"check","text":""},{"type":"heading","text":"Bereiding"},{"type":"number","text":""},{"type":"heading","text":"Bewaren"},{"type":"text","text":""}],"kind":"recipe"},
 {"id":"meal-prep","name":"Mealprep","group":"Dagelijks leven","fields":[{"key":"f0","label":"Porties","type":"number"},{"key":"f1","label":"Bereid op","type":"date"}],"blocks":[{"type":"heading","text":"Maaltijd"},{"type":"text","text":""},{"type":"heading","text":"Bereiding"},{"type":"text","text":""},{"type":"heading","text":"Bewaarwijze"},{"type":"text","text":""}]},
 {"id":"shopping-list","name":"Aankooplijst","group":"Dagelijks leven","fields":[{"key":"f0","label":"Budget (€)","type":"number"}],"blocks":[{"type":"check","text":""},{"type":"check","text":""}]},
 {"id":"maintenance","name":"Onderhoud","group":"Dagelijks leven","fields":[{"key":"f0","label":"Object","type":"text"},{"key":"f1","label":"Datum","type":"date"}],"blocks":[{"type":"heading","text":"Observatie"},{"type":"text","text":""},{"type":"heading","text":"Uit te voeren"},{"type":"check","text":""},{"type":"heading","text":"Resultaat"},{"type":"text","text":""}]},
 {"id":"travel-plan","name":"Reisplan","group":"Plannen & bewaren","fields":[{"key":"f0","label":"Vertrek","type":"date"},{"key":"f1","label":"Terugkeer","type":"date"}],"blocks":[{"type":"heading","text":"Bestemming"},{"type":"text","text":""},{"type":"heading","text":"Vervoer & verblijf"},{"type":"text","text":""},{"type":"heading","text":"Activiteiten"},{"type":"text","text":""}]},
 {"id":"comparison","name":"Vergelijking","group":"Plannen & bewaren","fields":[],"blocks":[{"type":"heading","text":"Criteria"},{"type":"table","text":""},{"type":"heading","text":"Conclusie"},{"type":"text","text":""}]},
 {"id":"interesting-source","name":"Interessante bron","group":"Plannen & bewaren","fields":[{"key":"f0","label":"URL","type":"text"}],"blocks":[{"type":"heading","text":"Waar gaat dit over?"},{"type":"text","text":""},{"type":"heading","text":"Waarom bewaren?"},{"type":"text","text":""},{"type":"heading","text":"Inzicht"},{"type":"text","text":""}]},
 {"id":"document-record","name":"Documentregistratie","group":"Plannen & bewaren","fields":[{"key":"f0","label":"Datum","type":"date"},{"key":"f1","label":"Afzender","type":"text"}],"blocks":[{"type":"heading","text":"Omschrijving"},{"type":"text","text":""},{"type":"heading","text":"Vindplaats"},{"type":"text","text":""},{"type":"heading","text":"Vervolgactie"},{"type":"text","text":""}]}
].map(({blocks,...preset})=>({...preset,fields:preset.fields.map(f=>({...f,key:preset.id.replace(/-/g,'_')+'_'+f.key})),version:2,document:{version:2,blocks:blocks.map((b,i)=>({...b,id:preset.id+'-'+(i+1)}))}}));
function document(blocks,version=2){return {version,blocks:blocks.map(b=>({...clone(b),id:C.uid()}))};}
function templates(life){
 const stored=workspace(life).templates;
 return [...presets.map(preset=>{
  const existing=stored.find(t=>t.id===preset.id);
  return existing?.version?{...existing,group:preset.group}:preset;
 }),...stored.filter(t=>!presets.some(p=>p.id===t.id)).map(t=>({...t,group:'Mijn sjablonen'}))];
}
function migrate(life){
 if(life.knowledge?.workspace?.version===2){validate(life);return false;}
 if(life.knowledge?.workspace)throw Error('Onbekende werkruimteversie');
 const next=clone(life);C.ensure(next);C.migrateHierarchy(next);
 // Migration is additive: old Markdown, IDs, checklists and recipe fields are not converted.
 next.knowledge.workspace={version:2,templates:legacyPresets.map(({blocks,...t})=>({...t,document:document(blocks,1)})),preferences:{},expanded:[],dashboards:{},background:null,updatedAt:C.timestamp()};
 validate(next);life.knowledge=next.knowledge;return true;
}
function workspace(life){const w=life.knowledge?.workspace;if(w?.version!==2)throw Error('Kenniscentrum V2 is nog niet veilig geactiveerd');return w;}
function validateTemplateFields(fields){
 if(fields===undefined)return;
 if(!Array.isArray(fields)||fields.length>100||fields.some(f=>!record(f)||!safeKey(f.key)||!/^[a-z][a-z0-9_]{0,39}$/.test(f.key)||typeof f.label!=='string'||!f.label.trim()||f.label.length>80||!['text','number','date'].includes(f.type))||new Set(fields.map(f=>f.key)).size!==fields.length)throw Error('Ongeldige sjabloonvelden');
}
function validateTemplate(t){
 if(!t||typeof t.id!=='string'||!t.id||t.id.length>120||typeof t.name!=='string'||!t.name.trim()||t.name.length>80||t.kind!==undefined&&!['note','recipe'].includes(t.kind))throw Error('Ongeldig sjabloon');C.validateDocument(t.document);validateTemplateFields(t.fields);if(t.fields?.length>30)throw Error('Maximaal 30 eigenschappen per sjabloon');
 // Imported templates cannot smuggle arbitrary data, files, URLs or executable code.
 if(t.document.blocks.some(b=>C.attachmentBlockTypes.includes(b.type)||b.fileId!==undefined||b.noteId!==undefined))throw Error('Sjabloonbestanden mogen geen apparaatgebonden bijlagen bevatten');return t;
}
const smartPresets={
 reading:{label:'Leeslijst',subtitle:'Leesstatus, voortgang en beoordeling',icon:'book-open',fields:[['status','Status','status',['Te lezen','Bezig','Gelezen']],['author','Auteur','text'],['pages','Pagina’s','number'],['page','Gelezen pagina’s','number'],['rating','Beoordeling','rating'],['progress','Voortgang','formula',null,{op:'percent',left:'page',right:'pages'}]],shown:['status','progress','author','rating'],defaultStatus:'te-lezen',calculation:{kind:'percentage',numerator:'page',denominator:'pages'}},
 wishlist:{label:'Verlanglijst',subtitle:'Wensen, prijzen en links',icon:'house',fields:[['status','Status','status',['Gewenst','Overwegen','Gekocht']],['price','Prijs','price'],['shop','Winkel','text'],['link','Link','text',null,{format:'url'}],['priority','Prioriteit','select',['Laag','Normaal','Hoog']]],shown:['status','price','shop'],defaultStatus:'gewenst'},
 sources:{label:'Inzichten & bronnen',subtitle:'Thema’s en bronverwijzingen',icon:'notebook',fields:[['theme','Thema','text'],['source','Bron','text',null,{format:'url'}],['date','Datum','date']],shown:['theme','source']},
 ideas:{label:'Ideeën',subtitle:'Ideeën bewaren en beoordelen',icon:'lightbulb',fields:[['status','Status','status',['Idee','Verkennen','Uitgewerkt']],['theme','Thema','text'],['rating','Beoordeling','rating']],shown:['status','theme','rating'],defaultStatus:'idee'},
 travel:{label:'Reizen & plekken',subtitle:'Bestemmingen, kosten en ervaringen',icon:'travel',fields:[['status','Status','status',['Bewaren','Gepland','Bezocht']],['place','Locatie','text'],['price','Geschatte kosten','price'],['rating','Beoordeling','rating'],['source','Link','text',null,{format:'url'}]],shown:['status','place','rating'],defaultStatus:'bewaren'},
 blank:{label:'Zelf samenstellen',subtitle:'Begin zonder eigenschappen',icon:'folder',fields:[],shown:[]},
};
const fieldTypes=['text','number','date','status','select','rating','price','checkbox','relation','formula','rollup'];
const numericFields=['number','rating','price','formula','rollup'];
const formulaOps=['add','subtract','multiply','divide','percent'],rollupOps=['count','sum','avg','min','max'];
const smartViewTypes=['list','table','gallery','board','calendar','lens'];
const stableKey=value=>typeof value==='string'&&/^[a-z0-9][a-z0-9_-]{0,119}$/i.test(value)&&safeKey(value);
const smartConfig=(life,id)=>{const configs=workspace(life).smartCollections;return configs&&Object.hasOwn(configs,id)?configs[id]:undefined;};
function validateSmartValue(field,value){
 const clean=()=>{throw Error('Ongeldige waarde voor '+field.label);};
 if(field.type==='text'){if(typeof value!=='string'||value.length>2000||field.format==='url'&&!C.isDocumentURL(value))clean();}
 else if(field.type==='number'){if(!Number.isFinite(value))clean();}
 else if(field.type==='date'){
  const d=new Date(value+'T12:00:00Z');if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value)||!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==value)clean();
 }else if(field.type==='status'||field.type==='select'){if(!field.options.some(o=>o.id===value))clean();}
 else if(field.type==='rating'){if(!Number.isInteger(value)||value<1||value>field.max)clean();}
 else if(field.type==='price'){if(!record(value)||!Number.isSafeInteger(value.minor)||!['EUR','USD','GBP'].includes(value.currency)||Object.keys(value).length!==2)clean();}
 else if(field.type==='checkbox'){if(typeof value!=='boolean')clean();}
 else if(field.type==='relation'){const ids=field.multiple?value:[value];if(!Array.isArray(ids)||ids.length>100||new Set(ids).size!==ids.length||ids.some(id=>typeof id!=='string'||!id||id.length>180))clean();}
 else clean();
}
function validateCalculations(configs){
 const active=new Set(),done=new Set();
 function visit(cid,field){
  const key=cid+'\0'+field.id;if(done.has(key))return;
  if(active.has(key))throw Error('Kringverwijzing in slimme berekeningen');
  active.add(key);
  if(field.type==='formula'){
   if(!formulaOps.includes(field.op))throw Error('Onbekende berekening');
   for(const id of [field.left,field.right]){
    const source=configs[cid].fields.find(x=>x.id===id);
    if(!source||!numericFields.includes(source.type))throw Error('Kies twee numerieke eigenschappen');
    visit(cid,source);
   }
  }
  if(field.type==='rollup'){
   const relation=configs[cid].fields.find(x=>x.id===field.relation&&x.type==='relation');
   if(!relation||!rollupOps.includes(field.op))throw Error('Ongeldige samenvatting');
   if(field.op!=='count'){
    const source=configs[relation.target]?.fields.find(x=>x.id===field.field);
    if(!source||!numericFields.includes(source.type))throw Error('Numerieke doeleigenschap ontbreekt');
    visit(relation.target,source);
   }
  }
  active.delete(key);done.add(key);
 }
 for(const [cid,c] of Object.entries(configs))for(const field of c.fields)visit(cid,field);
}
function validateSmart(life,w){
 const configs=w.smartCollections||{};
 if(!record(configs)||Object.keys(configs).length>300)throw Error('Ongeldige slimme verzamelingen');
 for(const [id,c] of Object.entries(configs)){
  if(!safeKey(id)||!record(c)||c.version!==1||!Object.hasOwn(smartPresets,c.preset)||typeof c.detached!=='boolean'||(!c.removed&&!life.knowledge.collections.some(x=>x.id===id))||c.removed===true&&!c.detached)throw Error('Ongeldige slimme verzameling');
  if(!Array.isArray(c.fields)||c.fields.length>30||!Array.isArray(c.views)||!c.views.length||c.views.length>30)throw Error('Ongeldige velden of weergaven');
  for(const f of c.fields){
   if(!record(f)||!stableKey(f.id)||typeof f.label!=='string'||!f.label.trim()||f.label.length>80||!fieldTypes.includes(f.type)||f.hidden!==undefined&&typeof f.hidden!=='boolean')throw Error('Ongeldig eigenschapsveld');
   if(f.format!==undefined&&(f.type!=='text'||f.format!=='url'))throw Error('Ongeldige eigenschapsopmaak');
   if(['status','select'].includes(f.type)&&(!Array.isArray(f.options)||!f.options.length||f.options.length>30||f.options.some(o=>!record(o)||!stableKey(o.id)||typeof o.label!=='string'||!o.label.trim()||o.label.length>80)||new Set(f.options.map(o=>o.id)).size!==f.options.length))throw Error('Ongeldige eigenschapsopties');
   if(f.type==='relation'&&(f.multiple!==undefined&&typeof f.multiple!=='boolean'||f.target!==undefined&&(!safeKey(f.target)||!Object.hasOwn(configs,f.target))))throw Error('Ongeldige relatiebestemming');
   if(f.type==='rating'&&(!Number.isInteger(f.max)||f.max<2||f.max>10))throw Error('Ongeldige beoordelingsschaal');
  }
  if(new Set(c.fields.map(f=>f.id)).size!==c.fields.length||new Set(c.views.map(v=>v.id)).size!==c.views.length||!c.views.some(v=>v.id===c.selectedView)||!c.views.some(v=>v.id===c.defaultView))throw Error('Dubbele of ontbrekende weergave/eigenschap');
  for(const v of c.views){
   if(!record(v)||!stableKey(v.id)||typeof v.label!=='string'||!v.label.trim()||v.label.length>80||!smartViewTypes.includes(v.type)||!['title','recent','old','manual'].includes(v.sort))throw Error('Ongeldige weergave');
   if(v.visible!==undefined&&(!Array.isArray(v.visible)||new Set(v.visible).size!==v.visible.length||v.visible.some(id=>!c.fields.some(f=>f.id===id))))throw Error('Ongeldige zichtbare eigenschappen');
   if(v.direction!==undefined&&!['asc','desc'].includes(v.direction)||v.sortField!==undefined&&!c.fields.some(f=>f.id===v.sortField))throw Error('Ongeldige sortering');
   if(v.group!==undefined&&!c.fields.some(f=>f.id===v.group&&['select','status','checkbox'].includes(f.type)))throw Error('Ongeldige groepering');
   if(v.date!==undefined&&!c.fields.some(f=>f.id===v.date&&f.type==='date'))throw Error('Ongeldige kalenderdatum');
   if(v.metric!==undefined&&!c.fields.some(f=>f.id===v.metric&&numericFields.includes(f.type)))throw Error('Ongeldige inzichtmeting');
   const filters=v.filters??(v.filter?[v.filter]:[]);
   if(!Array.isArray(filters)||filters.length>10||v.logic!==undefined&&!['all','any'].includes(v.logic))throw Error('Ongeldige filters');
   for(const filter of filters){
    const f=c.fields.find(x=>x.id===filter?.field),op=filter?.op||'is';
    if(!f||!['is','is-not','missing','present','contains','lt','gt'].includes(op))throw Error('Ongeldig filter');
    if(['missing','present'].includes(op))continue;
    if(op==='contains'&&f.type!=='text'||['lt','gt'].includes(op)&&!['number','rating','date'].includes(f.type))throw Error('Ongeldige filterbewerking');
    validateSmartValue(f,filter.value);
   }
  }
  if(c.calculation!==undefined){
   const rule=c.calculation;
   if(!record(rule)||rule.kind!=='percentage'||rule.numerator===rule.denominator||[rule.numerator,rule.denominator].some(key=>!c.fields.some(f=>f.id===key&&f.type==='number')))throw Error('Ongeldige berekening');
  }
 }
 validateCalculations(configs);
 for(const n of life.notes){
  if(n.smartValues===undefined)continue;
  if(!record(n.smartValues))throw Error('Ongeldige slimme eigenschappen');
  for(const [cid,values] of Object.entries(n.smartValues)){
   if(!Object.hasOwn(configs,cid)||!record(values))throw Error('Verzameling voor eigenschappen ontbreekt');
   for(const [field,value] of Object.entries(values)){
    const f=configs[cid].fields.find(x=>x.id===field);if(!f)throw Error('Eigenschap ontbreekt');validateSmartValue(f,value);
   }
  }
 }
}
function activateSmart(life,id,preset){
 const w=workspace(life),p=Object.hasOwn(smartPresets,preset)?smartPresets[preset]:null;
 if(!p||id==='inbox'||!C.activeCollection(life,id))throw Error('Ongeldige verzameling of slimme indeling');
 if(smartConfig(life,id))throw Error('Deze slimme indeling bestaat al. Herstel de bewaarde indeling.');
 w.smartCollections||={};
 const optionId=name=>name.toLowerCase().replace(/\s+/g,'-');
 const fields=p.fields.map(([id,label,type,options,config])=>({id,label,type,...(type==='rating'?{max:5}:{}),...(options?{options:options.map(label=>({id:optionId(label),label}))}:{}),...config}));
 const status=fields.find(field=>field.type==='status'),date=fields.find(field=>field.type==='date');
 const view=(id,type,label,visible=p.shown,extra={})=>({id,type,label,sort:'title',visible:[...visible],...extra});
 const views=[view('list','list','Alles')];
 if(status)views.push(...status.options.map(option=>view('status-'+option.id,'list',option.label,p.shown,{filters:[{field:status.id,op:'is',value:option.id}]})));
 views.push(view('table','table','Tabel',fields.map(field=>field.id)),view('gallery','gallery','Galerij'));
 if(status)views.push(view('board','board','Statusbord',p.shown,{group:status.id}),view('lens','lens','Inzicht'));
 if(date)views.push(view('calendar','calendar','Kalender',p.shown,{date:date.id}));
 const config={version:1,preset,fields,views,detached:false,defaultView:'list',selectedView:'list'};
 if(p.calculation)config.calculation=clone(p.calculation);
 w.smartCollections[id]=config;
 validateSmart(life,w);
 validateImports(life,w);
 return config;
}
function newSmartNote(life,cid,title){
 if(typeof title!=='string'||!title.trim()||title.length>180)throw Error('Geef een titel van maximaal 180 tekens');
 const c=smartConfig(life,cid);
 if(!c||c.detached)throw Error('Slimme verzameling ontbreekt');
 const n=C.makeNote({collectionId:cid,title},life),status=smartPresets[c.preset].defaultStatus;
 if(status)n.smartValues={[cid]:{status}};
 life.notes.unshift(n);return n;
}
function setSmartValue(life,noteId,cid,fieldId,value){
 const n=life.notes.find(x=>x.id===noteId&&!x.deletedAt),c=smartConfig(life,cid),field=c?.fields.find(x=>x.id===fieldId);
 if(!n||!c||c.detached||!field||!C.memberships(life,n).includes(cid))throw Error('Dit veld is niet beschikbaar');
 if(value!==undefined){
  validateSmartValue(field,value);
  if(field.type==='relation'){
   const prior=n.smartValues?.[cid]?.[fieldId],existing=Array.isArray(prior)?prior:prior?[prior]:[];
   // An archived, removed or moved target may be retained, never newly selected.
   if((field.multiple?value:[value]).some(id=>id===noteId||(!existing.includes(id)&&!life.notes.some(x=>x.id===id&&!x.deletedAt&&!x.archived&&(!field.target||C.memberships(life,x).includes(field.target))))))throw Error('Kies een andere bestaande notitie in de juiste map');
  }
 }
 n.smartValues||={};const values=n.smartValues[cid]||={};
 if(value===undefined)delete values[fieldId];else values[fieldId]=clone(value);
 n.revision=(n.revision||0)+1;n.updatedAt=C.timestamp();
 return n;
}
function smartBacklinks(life,noteId){
 const results=[];
 for(const n of life.notes){
  if(n.deletedAt)continue;
  for(const [cid,values] of Object.entries(n.smartValues||{})){
   const c=smartConfig(life,cid);
   if(!c||c.detached)continue;
   for(const f of c.fields)if(f.type==='relation'&&(values[f.id]===noteId||Array.isArray(values[f.id])&&values[f.id].includes(noteId)))results.push({id:n.id,title:n.title,field:f.label});
  }
 }
 return results;
}
function smartResult(life,note,cid,fieldId,path=new Set()){
 const key=cid+'\0'+fieldId;if(path.has(key)||path.size>30)return undefined;
 const c=smartConfig(life,cid),field=c?.fields.find(f=>f.id===fieldId);
 if(!field||c.detached)return undefined;
 if(!['formula','rollup'].includes(field.type))return note.smartValues?.[cid]?.[fieldId];
 const trail=new Set(path).add(key),get=(n,m,f)=>smartResult(life,n,m,f,trail);
 if(field.type==='formula'){
  const a=get(note,cid,field.left),b=get(note,cid,field.right);
  if(a===undefined||b===undefined)return undefined;
  if(record(a)||record(b)){
   if(!record(a)||!record(b)||a.currency!==b.currency||!['add','subtract'].includes(field.op))return undefined;
   const minor=field.op==='add'?a.minor+b.minor:a.minor-b.minor;
   return Number.isSafeInteger(minor)?{minor,currency:a.currency}:undefined;
  }
  const result={add:a+b,subtract:a-b,multiply:a*b,divide:a/b,percent:100*a/b}[field.op];
  return Number.isFinite(result)?result:undefined;
 }
 const rel=c.fields.find(f=>f.id===field.relation),ids=note.smartValues?.[cid]?.[rel?.id];
 const targets=(Array.isArray(ids)?ids:ids?[ids]:[]).map(id=>life.notes.find(n=>n.id===id&&!n.deletedAt&&!n.archived&&(!rel.target||C.memberships(life,n).includes(rel.target)))).filter(Boolean);
 if(field.op==='count')return targets.length;
 const rows=targets.map(n=>get(n,rel.target,field.field)).filter(v=>v!==undefined);
 return summarizeSmart(rows,field.op);
}
function summarizeSmart(rows,op){
 if(!rows.length)return undefined;
 const currency=rows[0]?.currency;
 if(currency&&rows.some(r=>r?.currency!==currency)||!currency&&rows.some(r=>!Number.isFinite(r)))return undefined;
 const values=currency?rows.map(r=>r.minor):rows,sum=values.reduce((a,b)=>a+b,0);
 const result={sum,avg:sum/values.length,min:Math.min(...values),max:Math.max(...values)}[op];
 if(!Number.isFinite(result))return undefined;
 return currency?Number.isSafeInteger(Math.round(result))?{minor:Math.round(result),currency}:undefined:result;
}
function smartFilter(life,note,cid,view){
 const filters=view.filters??(view.filter?[view.filter]:[]);
 if(!filters.length)return true;
 const results=filters.map(({field,op='is',value})=>{
  const raw=smartResult(life,note,cid,field),same=JSON.stringify(raw)===JSON.stringify(value);
  if(op==='missing')return raw===undefined;
  if(op==='present')return raw!==undefined;
  if(op==='is')return same;
  if(op==='is-not')return raw!==undefined&&!same;
  if(op==='contains')return typeof raw==='string'&&raw.toLocaleLowerCase('nl').includes(value.toLocaleLowerCase('nl'));
  return raw!==undefined&&(op==='lt'?raw<value:raw>value);
 });
 return view.logic==='any'?results.some(Boolean):results.every(Boolean);
}
function smartPercentage(c,values={}){
 const r=c.calculation;
 if(!r)return null;
 const a=values[r.numerator],b=values[r.denominator];
 return Number.isFinite(a)&&Number.isFinite(b)&&b>0?Math.min(100,Math.max(0,a/b*100)):null;
}
function validateImports(life,w){
 const data=w.notionImports;
 if(data!==undefined){
  if(!record(data)||data.version!==1||!Array.isArray(data.batches)||data.batches.length>100)throw Error('Ongeldige importgeschiedenis');
  if(new Set(data.batches.map(b=>b?.id)).size!==data.batches.length)throw Error('Dubbele importbatch');
  for(const b of data.batches)if(!record(b)||!stableKey(b.id)||typeof b.name!=='string'||b.name.length>512||b.skipped!==undefined&&(!Number.isInteger(b.skipped)||b.skipped<0||b.skipped>500)||!Array.isArray(b.records)||b.records.length>500||b.records.some(r=>!record(r)||!stableKey(r.id)||!Number.isSafeInteger(r.revision)||!['create','update'].includes(r.operation)||!Array.isArray(r.fileIds)||r.fileIds.length>50||r.fileIds.some(id=>!stableKey(id))))throw Error('Ongeldige importbatch');
  for(const b of data.batches){
   if(b.folderMappings!==undefined&&(!Array.isArray(b.folderMappings)||b.folderMappings.length>1000||new Set(b.folderMappings.map(r=>r?.path)).size!==b.folderMappings.length||b.folderMappings.some(r=>!record(r)||typeof r.path!=='string'||!r.path||r.path.length>512||/[\\:\u0000-\u001f\u007f]/.test(r.path)||r.path.split('/').some(s=>!s||s==='.'||s==='..')||typeof r.sourceId!=='string'||r.sourceId&&!/^[a-f0-9]{32}$/.test(r.sourceId)||!stableKey(r.collectionId)||!['create','reuse'].includes(r.operation))))throw Error('Ongeldige importmapkoppeling');
  }
  if(data.pending&&(!['stage','cleanup'].includes(data.pending.phase)||!stableKey(data.pending.id)||!Array.isArray(data.pending.files)||data.pending.files.length>25001||new Set(data.pending.files).size!==data.pending.files.length||data.pending.files.some(id=>!stableKey(id))))throw Error('Ongeldig importjournaal');
 }
 for(const n of life.notes){
  const src=n.notionImport;if(!src)continue;
  if(!record(src)||src.version!==1||!stableKey(src.batchId)||typeof src.identity!=='string'||src.identity.length>530||typeof src.path!=='string'||!src.path||src.path.length>512||/[\\:\u0000-\u001f\u007f]/.test(src.path)||src.path.split('/').some(s=>!s||s==='.'||s==='..')||typeof src.hash!=='string'||!/^[a-f0-9]{64}$/.test(src.hash)||src.notionId&&!/^[a-f0-9]{32}$/.test(src.notionId))throw Error('Ongeldige Notion-herkomst');
 }
}
function validate(life){
 C.validate(life);const w=life.knowledge.workspace;if(!w)return true;
 if(w.version!==2||!Array.isArray(w.templates)||w.templates.length>200||!record(w.preferences)||!record(w.dashboards)||!Array.isArray(w.expanded))throw Error('Ongeldige werkruimte');
 for(const t of w.templates)validateTemplate(t);if(new Set(w.templates.map(t=>t.id)).size!==w.templates.length)throw Error('Dubbel sjabloon');
 for(const [key,widgets] of Object.entries(w.dashboards)){if(key!=='overview'&&!life.knowledge.collections.some(c=>c.id===key))throw Error('Dashboardmap ontbreekt');if(!Array.isArray(widgets)||widgets.length>20)throw Error('Maximaal twintig widgets');for(const item of widgets)validateWidget(life,item);if(new Set(widgets.map(x=>x.id)).size!==widgets.length)throw Error('Dubbele widget');}
 if(w.background){if(!record(w.background)||!Number.isInteger(w.background.dim)||w.background.dim<55||w.background.dim>90||!Number.isInteger(w.background.focus)||w.background.focus<0||w.background.focus>100)throw Error('Ongeldige achtergrondinstellingen');validateImage(w.background.file);}
 for(const [id,p] of Object.entries(w.preferences)){if(!safeKey(id)||!record(p)||p.view!==undefined&&!['list','gallery','table'].includes(p.view)||p.sort!==undefined&&!['recent','title','old','manual'].includes(p.sort)||p.kind!==undefined&&!['',...C.validKind].includes(p.kind)||p.tag!==undefined&&typeof p.tag!=='string'||p.template!==undefined&&!templates(life).some(t=>t.id===p.template))throw Error('Ongeldige mapvoorkeuren');}
 for(const n of life.notes)if(n.properties!==undefined&&(!record(n.properties)||Object.entries(n.properties).some(([k,v])=>!safeKey(k)||typeof v!=='string'||v.length>2000)))throw Error('Ongeldige sjabloonwaarden');
 for(const key of ['templateFavorites','templateRecent'])if(w[key]!==undefined&&(!Array.isArray(w[key])||w[key].length>224||new Set(w[key]).size!==w[key].length||w[key].some(id=>!templates(life).some(t=>t.id===id))))throw Error('Ongeldige sjabloonvoorkeuren');
 validateSmart(life,w);
 for(const n of life.notes)validateTemplateFields(n.templateFields);
 for(const id of w.expanded)if(typeof id!=='string')throw Error('Ongeldige uitklapstand');
 return true;
}
function setLocations(life,noteId,ids,primary){
 const n=life.notes.find(n=>n.id===noteId);if(!n)throw Error('Notitie ontbreekt');
 const valid=[...new Set(ids)].filter(id=>id==='inbox'||life.knowledge.collections.some(c=>c.id===id));
 if(!valid.length)valid.push('inbox');
 const next=valid.includes(primary)?primary:valid.includes(n.collectionId)?n.collectionId:valid.filter(id=>C.activeCollection(life,id)).sort()[0]||'inbox';
 if(!valid.includes(next))valid.push(next);return C.updateNote(life,noteId,{collectionId:next,collectionIds:valid});
}
function deletionPreview(life,id){
 if(!life.knowledge.collections.some(c=>c.id===id))throw Error('Map ontbreekt');
 const ids=C.descendants(life,id),notes=life.notes.filter(n=>C.memberships(life,n).some(x=>ids.has(x)));
 return {ids:[...ids],widgets:Object.values(life.knowledge.workspace?.dashboards||{}).flat().filter(w=>ids.has(w.collectionId)).map(w=>w.id),notes:notes.map(n=>({id:n.id,title:n.title,remaining:C.memberships(life,n).filter(x=>!ids.has(x))}))};
}
function deleteFolder(life,id){
 const p=deletionPreview(life,id),ids=new Set(p.ids);
 for(const x of p.notes){const n=life.notes.find(n=>n.id===x.id),remaining=x.remaining.length?x.remaining:['inbox'];let primary=remaining.includes(C.collectionOf(life,n))?C.collectionOf(life,n):remaining.filter(k=>C.activeCollection(life,k)).sort()[0]||'inbox';if(!remaining.includes(primary))remaining.push(primary);Object.assign(n,{collectionId:primary,collectionIds:remaining,category:C.collectionName(life,primary),revision:(n.revision||0)+1,updatedAt:C.timestamp()});}
 for(const widgets of Object.values(workspace(life).dashboards))for(const widget of widgets)if(ids.has(widget.collectionId)){widget.collectionId='';widget.granted=false;}
 for(const card of life.knowledge.portal?.cards||[])if(ids.has(card.collectionId)){card.collectionId=null;card.mappingVersion=1;}
 life.knowledge.collections=life.knowledge.collections.filter(c=>!ids.has(c.id));const w=workspace(life);for(const key of ids){delete w.preferences[key];delete w.dashboards[key];if(w.smartCollections?.[key])Object.assign(w.smartCollections[key],{detached:true,removed:true});}w.expanded=w.expanded.filter(x=>!ids.has(x));validate(life);return p;
}
function importTemplate(life,payload,replaceId=''){
 if(!payload||payload.format!=='memento-template'||payload.version!==1)throw Error('Onbekend sjabloonformaat');
 const raw=payload.template;if(!raw||!raw.document)throw Error('Sjabloon ontbreekt');
 const w=workspace(life),previous=replaceId?templates(life).find(t=>t.id===replaceId):null;
 if(replaceId&&!previous)throw Error('Bij te werken sjabloon ontbreekt');
 const source=C.upgradeDocument(raw.document);
 const blocks=source.blocks.map(({type,text,marks,ranges,checked,details,cells,url,fileId,noteId})=>({type,text,marks,ranges,checked,details,cells,url,fileId,noteId}));
 const clean={id:previous?.id||C.uid(),version:(previous?.version||0)+1,fields:clone(raw.fields||[]),name:String(raw.name||''),kind:raw.kind||'note',document:document(blocks)};
 validateTemplate(clean);
 const index=w.templates.findIndex(t=>t.id===clean.id);
 if(index>=0)w.templates[index]=clean;
 else {if(w.templates.length>=200)throw Error('Maximaal 200 sjablonen');w.templates.push(clean);}
 return clean;
}
function newFromTemplate(life,id,cid='inbox'){
 const t=templates(life).find(t=>t.id===id);if(!t)throw Error('Sjabloon ontbreekt');
 const n=C.makeNote({collectionId:cid,title:t.name,kind:t.kind||'note'},life);
 return applyTemplate(life,n,id,{replaceBlank:true});
}
function applyTemplate(life,note,id,{replaceBlank=false}={}){
 const t=templates(life).find(t=>t.id===id);if(!t)throw Error('Sjabloon ontbreekt');
 const current=note.document?C.upgradeDocument(note.document):document([{type:'text',text:note.body||''}]);
 const blank=replaceBlank||current.blocks.length===1&&current.blocks[0].type==='text'&&!current.blocks[0].text;
 const next=document(t.document.blocks);
 if(!blank)next.blocks.unshift(...current.blocks);
 C.validateDocument(next);
 const properties={...note.properties};
 const prior=templates(life).find(x=>x.id===note.templateId);
 const fields=clone(note.templateFields||(prior?.fields||[]).filter(f=>Object.hasOwn(properties,f.key)));
 for(const field of t.fields||[]){
  const existing=fields.find(f=>f.key===field.key);
  if(existing&&(existing.type!==field.type||existing.label!==field.label))throw Error('Een bestaande eigenschap heeft een andere definitie.');
  if(!existing)fields.push(clone(field));
  if(!Object.hasOwn(properties,field.key))properties[field.key]='';
 }
 validateTemplateFields(fields);
 return Object.assign(note,{document:next,body:C.documentText(next),templateId:id,templateVersion:t.version||1,templateFields:fields,properties});
}
function missingFields(life,noteId){const n=life.notes.find(n=>n.id===noteId),t=templates(life).find(t=>t.id===n?.templateId);return (t?.fields||[]).filter(f=>!Object.hasOwn(n.properties||{},f.key));}
function addTemplateFields(life,noteId){const n=life.notes.find(n=>n.id===noteId);if(!n)throw Error('Notitie ontbreekt');n.properties||={};for(const f of missingFields(life,noteId)){n.properties[f.key]='';if(n.templateFields&&!n.templateFields.some(old=>old.key===f.key))n.templateFields.push(clone(f));}n.templateVersion=templates(life).find(t=>t.id===n.templateId)?.version||1;n.revision=(n.revision||0)+1;n.updatedAt=C.timestamp();}
function suggestions(life,n){
 const text=(n.title+' '+n.body).toLocaleLowerCase('nl'),existing=new Set(n.tags||[]),tags=new Set();
 for(const other of life.notes)for(const tag of other.tags||[])if(tag.length>=3&&text.includes(tag.toLocaleLowerCase('nl'))&&!existing.has(tag))tags.add(tag);
 for(const [re,tag] of [[/recept|ingrediënt|bereiding/,'recept'],[/wandelen|rust|slaap/,'welzijn'],[/project|volgende stap/,'project'],[/leren|uitleg|kennis/,'leren']])if(re.test(text)&&!existing.has(tag))tags.add(tag);
 return [...tags].slice(0,5);
}
function related(life,n){const words=new Set((n.title+' '+(n.tags||[]).join(' ')).toLocaleLowerCase('nl').split(/\W+/).filter(x=>x.length>3));return life.notes.filter(x=>x.id!==n.id&&!x.deletedAt&&!x.archived&&!n.links?.some(l=>l.kind==='note'&&l.id===x.id)).map(x=>({note:x,score:(x.title+' '+(x.tags||[]).join(' ')).toLocaleLowerCase('nl').split(/\W+/).filter(w=>words.has(w)).length})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score).slice(0,3).map(x=>x.note);}
function validateWidget(life,w){
 if(!w||typeof w.id!=='string'||!['recent','pinned','journal','image','collection','tasks','appointments','finance'].includes(w.type)||!['small','wide'].includes(w.size)||!['knowledge','tasks','appointments','finance'].includes(w.source))throw Error('Widgetbron of formaat niet toegestaan');
 if(w.source!=='knowledge'&&(w.source!==w.type||typeof w.granted!=='boolean'))throw Error('Ongeldige brontoestemming');
 if(w.collectionId&&w.collectionId!=='inbox'&&!life.knowledge.collections.some(c=>c.id===w.collectionId))throw Error('Widgetmap ontbreekt');
 if(w.type==='image'&&w.image)validateImage(w.image);if(w.focus!==undefined&&(!Number.isInteger(w.focus)||w.focus<0||w.focus>100)||w.caption!==undefined&&(typeof w.caption!=='string'||w.caption.length>300))throw Error('Ongeldige afbeeldinginstellingen');if(w.column!==undefined&&![1,2].includes(w.column)||w.row!==undefined&&(!Number.isInteger(w.row)||w.row<1||w.row>20))throw Error('Ongeldige widgetpositie');return true;
}
function widgets(life,context='overview'){const w=workspace(life);return w.dashboards[context]||[{id:'recent',type:'recent',size:'wide',source:'knowledge'}];}
function projectWidget(life,w,context='overview',finance=null){
 validateWidget(life,w);if(w.granted===false)return []; // Enforced projection: no finance/task/fitness fields are ever returned.
 if(w.source!=='knowledge'){if(!w.granted)return [];if(w.source==='finance'){if(!finance||!Array.isArray(finance.transactions))return [];return finance.transactions.filter(t=>!t.deletedAt).slice().sort((a,b)=>String(b.date).localeCompare(String(a.date))).slice(0,3).map(t=>({id:t.id,title:String(t.description||t.category||'Transactie'),date:t.date,amount:t.amount}));}return (life[w.source]||[]).filter(t=>!t.deletedAt&&!t.archived).slice(0,3).map(t=>({id:t.id,title:t.title,date:t.date}));}
 const cid=w.collectionId|| (context==='overview'?'':context);
 let ns=C.search(life,{collectionId:cid,status:w.type==='pinned'?'pinned':'active'});
 return ns.slice(0,Math.min(8,w.limit||3)).map(n=>({id:n.id,title:n.title,updatedAt:n.updatedAt,collectionId:C.collectionOf(life,n)}));
}
function fileReferences(life){const refs=new Map();for(const n of life.notes||[])for(const a of n.attachments||[])refs.set(a.id,a);for(const c of life.knowledge?.collections||[])if(c.coverFile?.id)refs.set(c.coverFile.id,c.coverFile);for(const card of life.knowledge?.portal?.cards||[])if(card.coverFile?.id)refs.set(card.coverFile.id,card.coverFile);const w=life.knowledge?.workspace;if(w?.background?.file)refs.set(w.background.file.id,w.background.file);for(const widgets of Object.values(w?.dashboards||{}))for(const widget of widgets)if(widget.image?.id)refs.set(widget.image.id,widget.image);return refs;}
function projection(life){validate(life);return {notes:clone(life.notes),knowledge:clone(life.knowledge)};}
function replaceProjection(life,incoming){const next=clone(life);next.notes=clone(incoming.notes);next.knowledge=clone(incoming.knowledge);validate(next);for(const widgets of Object.values(next.knowledge.workspace?.dashboards||{}))for(const widget of widgets)if(widget.source!=='knowledge')widget.granted=false;life.notes=next.notes;life.knowledge=next.knowledge;}
return {smartResult,summarizeSmart,smartFilter,formulaOps,rollupOps,smartPresets,smartConfig,fieldTypes,smartViewTypes,activateSmart,newSmartNote,setSmartValue,smartBacklinks,smartPercentage,templates,applyTemplate,missingFields,addTemplateFields,validateImage,presets,document,migrate,workspace,validate,validateTemplate,setLocations,deletionPreview,deleteFolder,importTemplate,newFromTemplate,suggestions,related,validateWidget,widgets,projectWidget,fileReferences,projection,replaceProjection};
});
