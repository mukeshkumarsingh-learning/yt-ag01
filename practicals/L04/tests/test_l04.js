'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'), path=require('node:path');
const root=path.join(__dirname,'..'), E=require('../engine.js'), F=require('../fixtures.json'), [a,b,c]=F.scenarios;let n=0;
function test(nm,f){f();n++;console.log('PASS '+nm);}
test('browser fixture exact JSON mirror',()=>{const ctx={window:{}};vm.runInNewContext(fs.readFileSync(path.join(root,'fixtures.js'),'utf8'),ctx);assert.deepEqual(JSON.parse(JSON.stringify(ctx.window.L04_FIXTURES)),F)});
test('three cases, unique IDs and task dates',()=>{assert.equal(F.scenarios.length,3);assert.equal(new Set(F.scenarios.flatMap(s=>s.records.map(r=>r.id))).size,15);assert(F.scenarios.every(s=>/^\d{4}-\d\d-\d\d$/.test(s.asOf)))});
test('A temporary state survives expectation',()=>{const o=E.compare(a,['A1','A2','A3']);assert.equal(o.selected.conclusion,'temporary');assert.deepEqual(o.selected.reported,['P-2']);assert.deepEqual(o.selected.passedExpected,['A3'])});
test('A future and other entity excluded even at greater revision',()=>{const o=E.compare(a,['A4','A5']);assert.equal(o.selected.conclusion,'insufficient');assert.deepEqual(o.selected.outside,['A4','A5']);assert.equal(o.collection.conclusion,'temporary')});
test('A stale baseline alone cannot establish task date',()=>assert.equal(E.assess(a,['A1']).conclusion,'baseline_only'));
test('expected record alone is not confirmation',()=>assert.equal(E.assess(a,['A3']).conclusion,'insufficient'));
test('B actual confirmation changes current conclusion',()=>{const o=E.compare(b,['B2','B3','B4']);assert.equal(o.selected.conclusion,'confirmed');assert.deepEqual(o.selected.reported,['P-4']);assert.equal(o.collection.conclusion,'confirmed')});
test('B omitted confirmation remains visible',()=>{const o=E.compare(b,['B1','B2','B3']);assert.equal(o.selected.conclusion,'temporary');assert(o.omittedApplicable.includes('B4'));assert.equal(o.collection.conclusion,'confirmed')});
test('C same-revision conflict retained',()=>{const o=E.compare(c,['C1','C2','C3']);assert.equal(o.selected.conclusion,'conflict');assert.deepEqual(o.selected.reported,['P-2','P-4'])});
test('C selective view differs from collection',()=>{const o=E.compare(c,['C2']);assert.equal(o.selected.conclusion,'confirmed');assert.equal(o.collection.conclusion,'conflict');assert(o.omittedApplicable.includes('C3'))});
test('reject duplicate, unseen record and empty',()=>{assert.throws(()=>E.assess(a,['A1','A1']));assert.throws(()=>E.assess(a,['X']));assert.throws(()=>E.assess(a,[]))});
test('reject budget overflow',()=>assert.throws(()=>E.assess(a,['A1','A2','A3','A4'],3)));
test('deterministic, immutable input',()=>{const str=JSON.stringify(F);assert.deepEqual(E.compare(a,['A2','A3']),E.compare(a,['A2','A3']));assert.equal(JSON.stringify(F),str)});
// Independently stated fixture-specific oracle: explicit memberships and precedence,
// not a second generic implementation of assess(). Compare semantic results, not counts.
const refs={
 A:{app:['A1','A2','A3'],passed:['A3'],collection:'temporary',top:['P-2'],resolve(ids){return ids.includes('A2')?['temporary',['P-2']]:ids.includes('A1')?['baseline_only',['P-4']]:['insufficient',[]]}},
 B:{app:['B1','B2','B3','B4'],passed:[],collection:'confirmed',top:['P-4'],resolve(ids){return ids.includes('B4')?['confirmed',['P-4']]:ids.includes('B2')?['temporary',['P-2']]:ids.includes('B1')?['baseline_only',['P-4']]:['insufficient',[]]}},
 C:{app:['C1','C2','C3'],passed:[],collection:'conflict',top:['P-2','P-4'],resolve(ids){return ids.includes('C2')&&ids.includes('C3')?['conflict',['P-2','P-4']]:ids.includes('C2')?['confirmed',['P-4']]:ids.includes('C3')?['confirmed',['P-2']]:ids.includes('C1')?['baseline_only',['P-2']]:['insufficient',[]]}}
};
test('75 subsets against fixture-specific semantic oracle',()=>{
 let count=0;
 for(const s of F.scenarios)for(let m=1;m<32;m++){
  const ids=s.records.filter((r,i)=>m&(1<<i)).map(r=>r.id);
  if(ids.length>3)continue;
  const ref=refs[s.id],o=E.compare(s,ids),[conclusion,reported]=ref.resolve(ids);
  assert.deepEqual(o.selected.selected,ids);
  assert.deepEqual(o.selected.applicable,ids.filter(x=>ref.app.includes(x)));
  assert.deepEqual(o.selected.outside,ids.filter(x=>!ref.app.includes(x)));
  assert.equal(o.selected.conclusion,conclusion,s.id+': '+ids);assert.deepEqual(o.selected.reported,reported);
  assert.deepEqual(o.selected.passedExpected,ids.filter(x=>ref.passed.includes(x)));
  assert.equal(o.collection.conclusion,ref.collection);assert.deepEqual(o.collection.reported,ref.top);
  assert.deepEqual(o.collection.applicable,ref.app);
  assert.deepEqual(o.collection.passedExpected,ref.passed);
  assert.deepEqual(o.omittedApplicable,ref.app.filter(x=>!ids.includes(x)));count++;
 }
 assert.equal(count,75)
});
const rec=(id,revision,date,connector,kind='confirmed',extra={})=>({id,entity:'test',revision,date,connector,kind,...extra});
const tc=(records)=>({target:'test',asOf:'2026-02-20',records,summaries:[],summaryFeedback:{}});
test('boundary: target record on task date included in both views',()=>{const s=tc([rec('prev',1,'2026-02-19','P-2'),rec('day',2,'2026-02-20','P-4'),rec('after',3,'2026-02-21','P-5')]);const o=E.compare(s,['day','after']);assert.deepEqual(o.selected.applicable,['day']);assert.deepEqual(o.selected.reported,['P-4']);assert.deepEqual(o.collection.applicable,['prev','day']);assert.deepEqual(o.collection.reported,['P-4'])});
test('boundary: expected date exactly task date is reached but not confirmed',()=>{const s=tc([rec('actual',1,'2026-02-19','P-2','temporary'),rec('due',2,'2026-02-19','P-4','expected',{expectedDate:'2026-02-20'}),rec('later',3,'2026-02-19','P-5','expected',{expectedDate:'2026-02-21'})]);const o=E.compare(s,['actual','due','later']);assert.deepEqual(o.selected.passedExpected,['due']);assert.equal(o.selected.conclusion,'temporary');assert.deepEqual(o.selected.reported,['P-2'])});
test('priority: revision outranks date',()=>{const s=tc([rec('newerdate',2,'2026-02-20','P-2'),rec('higherrev',3,'2026-02-18','P-4')]);const o=E.compare(s,['newerdate','higherrev']);assert.equal(o.selected.conclusion,'confirmed');assert.deepEqual(o.selected.reported,['P-4']);assert.deepEqual(o.collection.reported,['P-4'])});
test('tie-break: same revision later date selected; earlier disagreement not conflict',()=>{const s=tc([rec('early',3,'2026-02-18','P-2'),rec('late',3,'2026-02-20','P-4')]);const o=E.compare(s,['early','late']);assert.equal(o.selected.conclusion,'confirmed');assert.deepEqual(o.selected.reported,['P-4']);assert.deepEqual(o.collection.reported,['P-4'])});
test('equal revision AND date conflicting configuration stays unresolved independent of order',()=>{const s=tc([rec('v1',4,'2026-02-19','P-2'),rec('v2',4,'2026-02-19','P-4')]);for(const ids of [['v1','v2'],['v2','v1']])assert.equal(E.assess(s,ids).conclusion,'conflict')});
test('all collection records inapplicable returns insufficiency instead of throwing',()=>{const s=tc([rec('future',1,'2026-02-21','P-4')]);const o=E.compare(s,['future']);assert.equal(o.selected.conclusion,'insufficient');assert.equal(o.collection.conclusion,'insufficient');assert.deepEqual(o.collection.applicable,[])});
test('expectation-only feedback distinct from no applicable records',()=>{assert.match(E.assess(a,['A3']).detail,/only an expectation/);assert.match(E.assess(a,['A4']).detail,/No applicable configuration/)});
test('future expectation and task-day confirmed record in B',()=>{assert.deepEqual(E.assess(b,['B3']).passedExpected,[]);assert.equal(E.assess(b,['B4']).conclusion,'confirmed');assert.equal(b.records.find(r=>r.id==='B4').date,b.asOf)});
test('all five outcome mappings plus unsure and mismatch feedback',()=>{for(const [status,pred] of Object.entries({confirmed:'reported',temporary:'conditional',baseline_only:'conditional',conflict:'conflict',insufficient:'insufficient'})){const yes=E.predictionFeedback(pred,status);assert.equal(yes.expected,pred);assert.match(yes.message,/matched/);const no=E.predictionFeedback(pred==='conflict'?'reported':'conflict',status);assert.match(no.message,/differed/);assert.match(E.predictionFeedback('unsure',status).message,/left the prediction open/)}assert.throws(()=>E.predictionFeedback('bad','confirmed'))});
test('three plausible summaries, preservation positions vary and feedback tied to each',()=>{assert.deepEqual(F.scenarios.map(s=>s.summaries.findIndex(r=>r.id==='preserve')),[1,2,0]);for(const s of F.scenarios){assert.equal(s.summaries.length,3);assert.equal(new Set(s.summaries.map(r=>r.id)).size,3);for(const x of s.summaries)assert(s.summaryFeedback[x.id].length>30)}assert.match(b.summaryFeedback.omit,/date/);assert.match(c.summaryFeedback.overstate,/conflicting/)});
test('record text avoids answer labels and scenario titles neutral',()=>{for(const s of F.scenarios){assert.equal(s.title,'Collection '+s.id);for(const r of s.records)assert(!/Future-dated record|outside task date|same revision and date|no completion confirmation/i.test(r.text))}});
test('no named form-control member collision (static regression)',()=>{const h=fs.readFileSync(path.join(root,'index.html'),'utf8'),form=h.match(/<form[^>]*>([\s\S]*?)<\/form>/i)[1];const forbidden=new Set(['reset','submit','requestSubmit','elements','length','name','action','method','target','encoding','enctype','checkValidity','reportValidity','noValidate','acceptCharset','autocomplete']);for(const m of form.matchAll(/\b(?:id|name)="([^"]+)"/g))assert(!forbidden.has(m[1]),'reserved form member: '+m[1]);assert.match(h,/id="restart"/);assert.match(h,/HTMLFormElement\.prototype\.reset\.call/);assert(!/id="reset"/.test(h))});
test('offline UI static structure and neutral feedback (not browser)',()=>{const h=fs.readFileSync(path.join(root,'index.html'),'utf8');assert(!/https?:\/\//.test(h));assert.match(h,/not live AI inference/);assert.match(h,/id="results" hidden/);assert.match(h,/id="reveal" type="submit" disabled/);assert.match(h,/label for="why"/);assert.match(h,/Your explanation is not graded/);assert.match(h,/value="insufficient"/);assert.match(h,/\.value\.trim\(\)\.length<20/);assert.match(h,/L04.predictionFeedback\(/);assert.match(h,/summaryFeedback\[s.id\]/);assert.match(h,/minlength="20"/);const script=h.match(/<script>([\s\S]*?)<\/script>/)[1];new Function(script)});
console.log(n+' passed');
