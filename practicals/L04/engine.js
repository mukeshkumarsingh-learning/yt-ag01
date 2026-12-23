/* L04 original fictional record-selection activity. No live inference, network or scoring. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.L04=factory();})(typeof self!=='undefined'?self:this,function(){
'use strict';
const uniq=a=>[...new Set(a)];
function assess(s, ids, budget=3){
  if(!Array.isArray(ids)||ids.length<1||ids.length>budget||uniq(ids).length!==ids.length)throw Error('Select one to '+budget+' distinct records');
  const selected=ids.map(id=>{const r=s.records.find(r=>r.id===id);if(!r)throw Error('Unknown record');return r;});
  const applicable=selected.filter(r=>r.entity===s.target&&r.date<=s.asOf);
  const expected=applicable.filter(r=>r.kind==='expected');
  const facts=applicable.filter(r=>r.kind!=='expected').sort((a,b)=>b.revision-a.revision||b.date.localeCompare(a.date));
  const top=facts.length?facts.filter(r=>r.revision===facts[0].revision&&r.date===facts[0].date):[];
  const values=uniq(top.map(r=>r.connector)).sort();
  let conclusion='insufficient', detail=expected.length?'The applicable selected records contain only an expectation, not a recorded configuration.':'No applicable configuration record selected.';
  if(values.length>1){conclusion='conflict';detail='Selected latest applicable records disagree; clarify.';}
  else if(top.length&&top.some(r=>r.kind==='temporary')){conclusion='temporary';detail='Selected temporary configuration '+values[0]+' applies pending confirmed replacement.';}
  else if(top.length&&top.some(r=>r.kind==='confirmed')){conclusion='confirmed';detail='Selected record reports confirmed '+values[0]+'; this is evidence within the selected records, not independent real-world verification.';}
  else if(top.length){conclusion='baseline_only';detail='Selected baseline reports '+values[0]+'; current status is not established.';}
  const passed=expected.filter(r=>r.expectedDate<=s.asOf).map(r=>r.id);
  return {selected:ids.slice(),applicable:applicable.map(r=>r.id),outside:selected.filter(r=>!applicable.includes(r)).map(r=>r.id),conclusion,reported:values,detail,passedExpected:passed};
}
function compare(s,ids,budget=3){
 const selected=assess(s,ids,budget);
 const all=s.records.filter(r=>r.entity===s.target&&r.date<=s.asOf).map(r=>r.id);
 const collection=all.length?assess(s,all,s.records.length):{selected:[],applicable:[],outside:[],conclusion:'insufficient',reported:[],detail:'No applicable configuration record selected.',passedExpected:[]};
 return {selected,collection,omittedApplicable:all.filter(id=>!ids.includes(id)),summary:s.summaries,summaryFeedback:s.summaryFeedback};
}
const predictionLabels={reported:'A specific reported configuration',conditional:'A condition or further confirmation',conflict:'Applicable records conflict',insufficient:'Selected records are not enough',unsure:'Not sure'};
function predictionFeedback(prediction,conclusion){
 const expected={confirmed:'reported',temporary:'conditional',baseline_only:'conditional',conflict:'conflict',insufficient:'insufficient'}[conclusion];
 if(!Object.hasOwn(predictionLabels,prediction)||!expected)throw Error('Unknown prediction or conclusion');
 const prefix='You predicted: '+predictionLabels[prediction]+'. Under the fixture rule: '+predictionLabels[expected]+'. ';
 return {expected,message:prefix+(prediction==='unsure'?'You left the prediction open; compare the selected cards.':prediction===expected?'Your prediction matched what the selected cards support.':'Your prediction differed from what the selected cards support. Review which records were available.')};
}
return {assess,compare,predictionFeedback};
});
