'use strict';
// Each mutation is applied to a disposable directory, never the canonical engine.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process');
const root=path.join(__dirname,'..');const temp=fs.mkdtempSync(path.join(os.tmpdir(),'l04-mutations-'));const original=fs.readFileSync(path.join(root,'engine.js'),'utf8');
const mutants=[
 ['wrong entity accepted','r.entity===s.target&&r.date<=s.asOf','r.date<=s.asOf'],
 ['future records accepted','r.entity===s.target&&r.date<=s.asOf','r.entity===s.target'],
 ['expectation treated as state',"r.kind!=='expected'","true"],
 ['conflict silently resolved','if(values.length>1)','if(false)'],
 ['budget omitted','ids.length>budget','false'],
 ['baseline claims confirmation',"conclusion='baseline_only'","conclusion='confirmed'"],
 ['omitted record reporting removed','all.filter(id=>!ids.includes(id))','[]'],
 ['passed expectation not recorded','r.expectedDate<=s.asOf','false'],
 ['collection task-date inclusive boundary','r.entity===s.target&&r.date<=s.asOf).map','r.entity===s.target&&r.date<s.asOf).map'],
 ['selected task-date inclusive boundary',"r.entity===s.target&&r.date<=s.asOf);\n  const expected","r.entity===s.target&&r.date<s.asOf);\n  const expected"],
 ['expected-date inclusive boundary','r.expectedDate<=s.asOf','r.expectedDate<s.asOf'],
 ['date before revision','b.revision-a.revision||b.date.localeCompare(a.date)','b.date.localeCompare(a.date)||b.revision-a.revision'],
 ['revision ignored','b.revision-a.revision||b.date.localeCompare(a.date)','b.date.localeCompare(a.date)'],
 ['date ignored','b.revision-a.revision||b.date.localeCompare(a.date)','b.revision-a.revision'],
 ['top ties revision only','r.revision===facts[0].revision&&r.date===facts[0].date','r.revision===facts[0].revision'],
 ['temporary always beats confirmed',"top.some(r=>r.kind==='temporary')){",'true){']

];let caught=0;
try{
 fs.cpSync(root,temp,{recursive:true});
 for(const [name,a,b] of mutants){if(!original.includes(a))throw Error('Missing mutation '+name);fs.writeFileSync(path.join(temp,'engine.js'),original.replace(a,b));const p=cp.spawnSync(process.execPath,[path.join(temp,'tests','test_l04.js')],{encoding:'utf8'});if(p.status===0)throw Error('Missed '+name);if(p.error||p.signal||!p.stderr.includes('AssertionError'))throw Error('Unexpected test error '+name+': '+p.stderr);console.log('CAUGHT '+name);caught++}
 // Static regression mutation tests the actual named-control symptom, separately from engine mutations.
 fs.writeFileSync(path.join(temp,'engine.js'),original);
 const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
 assertPattern(html,'id="restart"');
 fs.writeFileSync(path.join(temp,'index.html'),html.replace('id="restart"','id="reset"'));
 const browserName=cp.spawnSync(process.execPath,[path.join(temp,'tests','test_l04.js')],{encoding:'utf8'});
 if(browserName.status===0||!browserName.stderr.includes('reserved form member'))throw Error('Named-form collision mutation not detected');
 console.log('CAUGHT named-form collision (static guard, not runtime browser test)');
}finally{fs.rmSync(temp,{recursive:true,force:true})}
function assertPattern(s,p){if(!s.includes(p))throw Error('Missing pattern '+p)}
console.log(caught+'/'+mutants.length+' engine mutations detected; 1/1 static named-control mutation detected');
