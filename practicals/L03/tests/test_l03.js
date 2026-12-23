'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const E = require('../l03.js');
const D = require('../scenario.json');
const G = require('../golden_traces.json');
let pass = 0, fail = 0;
function t(name, fn) { try { fn(); pass++; console.log('ok   ' + name); } catch (e) { fail++; console.log('FAIL ' + name + '\n     ' + e.message); } }
const C = ['fixed', 'fallback', 'replan'];
const types = (tr) => tr.events.map(e => e.type);
const ev = (s, c, sd) => E.evaluate(E.run(D, s, c, sd || 0), D);

t('scenario.js mirrors scenario.json', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'scenario.js'), 'utf8');
  const w = {}; new Function('window', src)(w); assert.deepStrictEqual(w.L03_DATA, D);
});
t('every run terminates with a known stop reason', () => {
  D.scenarios.forEach(s => C.forEach(c => { for (let sd = 1; sd <= 60; sd++) { const r = E.run(D, s.id, c, sd); assert(E.STOP_REASONS.includes(r.termination_reason)); assert.strictEqual(r.events[r.events.length - 1].type, 'stop'); } }));
});
t('steps never exceed the budget', () => {
  D.scenarios.forEach(s => C.forEach(c => { for (let sd = 1; sd <= 200; sd++) assert(E.run(D, s.id, c, sd).steps_used <= D.limits.max_steps); }));
});
t('each step is observation, decision, then call/result/update or a stop', () => {
  C.forEach(c => { const r = E.run(D, 'A', c, 0); const T = types(r); assert.strictEqual(T[0], 'observation'); assert.strictEqual(T[1], 'decision'); assert.strictEqual(T[T.length - 1], 'stop');
    for (let i = 0; i < T.length; i++) { if (T[i] === 'tool_call') { assert.strictEqual(T[i + 1], 'tool_result'); assert.strictEqual(T[i + 2], 'state_update'); } } });
});
t('SIM-A runs are identical regardless of seed', () => {
  ['A', 'B', 'C'].forEach(s => C.forEach(c => assert.deepStrictEqual(E.run(D, s, c, 1).events, E.run(D, s, c, 99).events)));
});
t('SIM-B same seed gives identical run; run is labelled SIM-B with the seed', () => {
  C.forEach(c => { const a = E.run(D, 'D', c, 7), b = E.run(D, 'D', c, 7); assert.deepStrictEqual(a, b); assert.strictEqual(a.provenance, 'SIM-B'); assert.strictEqual(a.seed, 7); });
  assert.strictEqual(E.run(D, 'A', 'fixed', 7).seed, null);
});
t('SIM-B varies across seeds', () => {
  const s = new Set(); for (let sd = 1; sd <= 30; sd++) s.add(JSON.stringify(E.run(D, 'D', 'replan', sd).events.map(e => e.type + (e.tool || ''))));
  assert(s.size >= 3, 'only ' + s.size + ' distinct shapes');
});
t('every decision is labelled as a scripted rule', () => {
  D.scenarios.forEach(s => C.forEach(c => E.run(D, s.id, c, 3).events.filter(e => e.type === 'decision').forEach(d => assert.strictEqual(d.provenance, 'scripted rule, not model inference'))));
});
t('scenario A: fixed plan halts with no draft', () => { const r = E.run(D, 'A', 'fixed', 0); assert.strictEqual(r.termination_reason, 'halted_on_error'); assert.strictEqual(r.final_state.draft, null); assert.strictEqual(ev('A', 'fixed').verdict, 'no_draft'); });
t('scenario A: fallback finishes but the draft lacks access_note', () => {
  const r = E.run(D, 'A', 'fallback', 0); assert.strictEqual(r.termination_reason, 'plan_complete'); assert.strictEqual(r.final_state.draft.template, 'Standard');
  const v = E.evaluate(r, D); assert.strictEqual(v.verdict, 'draft_missing_required_field'); assert.deepStrictEqual(v.missing, ['access_note']); assert.deepStrictEqual(v.droppedReported, ['access_note']);
});
t('scenario A: replanning checks fields, rejects Standard, picks Plain-Access, goal_met', () => {
  const r = E.run(D, 'A', 'replan', 0); assert.strictEqual(r.termination_reason, 'goal_met'); assert.strictEqual(r.final_state.draft.template, 'Plain-Access');
  assert.deepStrictEqual(r.final_state.rejected, { Standard: ['access_note'] }); assert.strictEqual(ev('A', 'replan').verdict, 'draft_meets_constraints');
  assert.strictEqual(r.final_state.plan_version, 2); assert.strictEqual(r.final_state.replans, 1);
});
t('scenario A: the fixed plan only gets the tool results it asked for (no listing)', () => {
  ['fixed', 'fallback'].forEach(c => assert(!E.run(D, 'A', c, 0).events.some(e => e.type === 'tool_call' && e.tool === 'list_templates')));
});
t('scenario B: replanning stops for a person; no draft', () => { const r = E.run(D, 'B', 'replan', 0); assert.strictEqual(r.termination_reason, 'needs_decision'); assert.strictEqual(r.final_state.draft, null); });
t('scenario B: replanning never selects a template lacking a required field', () => { assert.strictEqual(E.run(D, 'B', 'replan', 0).final_state.selected, null); });
t('scenario B: fallback still produces a draft missing a field', () => { assert.strictEqual(ev('B', 'fallback').verdict, 'draft_missing_required_field'); });
t('scenario C: all three plans succeed with the requested template', () => C.forEach(c => { const r = E.run(D, 'C', c, 0); assert.strictEqual(r.final_state.draft.template, 'Large-Print'); assert.strictEqual(E.evaluate(r, D).verdict, 'draft_meets_constraints'); }));
t('scenario C: plans agree where nothing goes wrong (no unnecessary replan)', () => { assert.strictEqual(E.run(D, 'C', 'replan', 0).final_state.replans, 0); assert.strictEqual(E.run(D, 'C', 'replan', 0).final_state.plan_version, 1); });
t('replan limit: at most max_replans revisions and never exceeded', () => { for (let sd = 1; sd <= 300; sd++) assert(E.run(D, 'D', 'replan', sd).final_state.replans <= D.limits.max_replans); });
t('retry limit: no read call repeats more than read_retries+1 times', () => {
  for (let sd = 1; sd <= 300; sd++) ['A', 'B', 'D'].forEach(s => { const r = E.run(D, s, 'replan', sd), n = {};
    r.events.filter(e => e.type === 'tool_call' && E.READ_TOOLS.includes(e.tool)).forEach(e => { const k = e.tool + JSON.stringify(e.args); n[k] = (n[k] || 0) + 1; assert(n[k] <= D.limits.read_retries + 1, k); }); });
});
t('a timeout is retried once and not treated as unavailable', () => {
  const sd = [7, 8, 9].find(s => E.run(D, 'D', 'replan', s).events.filter(e => e.type === 'tool_call' && e.tool === 'request_template').length === 2);
  const r = E.run(D, 'D', 'replan', sd); const res = r.events.filter(e => e.type === 'tool_result' && e.tool === 'request_template');
  assert.strictEqual(res[0].result.error, 'timeout'); assert(!r.final_state.unavailable.includes('Large-Print') || res[1].result.error === 'template_unavailable');
});
t('list failure after retry ends with needs_decision, not a guess', () => {
  const sd = [22, 27, 44].find(s => /template list/.test((E.run(D, 'D', 'replan', s).final_state.stop || {}).detail || ''));
  assert(sd, 'seed with list failure not found'); const r = E.run(D, 'D', 'replan', sd); assert.strictEqual(r.termination_reason, 'needs_decision'); assert.strictEqual(r.final_state.draft, null);
});
t('replanning never ends in a draft that misses a required field (any seed, any scenario)', () => {
  for (let sd = 1; sd <= 400; sd++) D.scenarios.forEach(s => { const v = E.evaluate(E.run(D, s.id, 'replan', sd), D); assert.notStrictEqual(v.verdict, 'draft_missing_required_field'); });
});
t('goal_met is only reported with a verified draft', () => {
  for (let sd = 1; sd <= 200; sd++) D.scenarios.forEach(s => C.forEach(c => { const r = E.run(D, s.id, c, sd); if (r.termination_reason === 'goal_met') assert.strictEqual(E.evaluate(r, D).verdict, 'draft_meets_constraints'); }));
});
t('plan_complete is not goal_met: scenario A fallback shows the difference', () => { const r = E.run(D, 'A', 'fallback', 0); assert.strictEqual(r.termination_reason, 'plan_complete'); assert.notStrictEqual(E.evaluate(r, D).verdict, 'draft_meets_constraints'); });
t('tool replies: unknown template and invalid export are reported, not thrown', () => {
  const tl = E.makeTools(D, D.scenarios[0], 0);
  assert.strictEqual(tl.request_template({ name: 'Nope' }).error, 'unknown_template'); assert.strictEqual(tl.request_template({}).error, 'unknown_template');
  assert.strictEqual(tl.export_draft({}).error, 'invalid_argument'); assert.strictEqual(tl.fill_details({ template: 'Nope' }).error, 'unknown_template');
});
t('tool replies never reveal the answer: unavailable reply carries no fields or alternates', () => {
  const r = E.makeTools(D, D.scenarios[0], 0).request_template({ name: 'Large-Print' }); assert.deepStrictEqual(Object.keys(r).sort(), ['detail', 'error', 'ok']);
});
t('export_draft only creates a draft and never sends', () => { const r = E.makeTools(D, D.scenarios[2], 0).export_draft({ template: 'Large-Print', filled: { title: 'x' } }); assert.strictEqual(r.status, 'draft'); });
t('alignPlan marks A/fixed request failed and the rest not run', () => { const a = E.alignPlan(E.run(D, 'A', 'fixed', 0), D); assert.deepStrictEqual(a.rows.map(r => r.status), ['failed', 'not_run', 'not_run']); });
t('alignPlan marks A/fallback request failed, fill/export changed', () => { assert.deepStrictEqual(E.alignPlan(E.run(D, 'A', 'fallback', 0), D).rows.map(r => r.status), ['failed', 'changed', 'changed']); });
t('alignPlan lists added steps for replanning', () => { const a = E.alignPlan(E.run(D, 'A', 'replan', 0), D); assert.deepStrictEqual(a.added.map(x => x.tool), ['list_templates', 'get_template_fields', 'get_template_fields']); });
t('alignPlan in C shows all done as planned', () => C.forEach(c => assert.deepStrictEqual(E.alignPlan(E.run(D, 'C', c, 0), D).rows.map(r => r.status), ['done_as_planned', 'done_as_planned', 'done_as_planned'])));
t('prediction feedback is neutral: matched/differed, never right/wrong/score', () => {
  ['with_note', 'without_note', 'no_draft', 'unsure'].forEach(p => ['no_draft', 'draft_meets_constraints', 'draft_missing_required_field'].forEach(v => { const s = E.compareToPrediction(p, v); assert(!/correct|wrong|right|score|points|well done|incorrect/i.test(s), s); }));
  assert(/matched/.test(E.compareToPrediction('with_note', 'draft_meets_constraints'))); assert(/differed/.test(E.compareToPrediction('no_draft', 'draft_meets_constraints')));
});
t('golden traces equal a fresh run', () => { Object.keys(G).forEach(k => { const [sc, c] = k.split('/'); const id = sc[0], sd = sc.length > 1 ? +sc.slice(1) : 0; assert.deepStrictEqual(JSON.parse(JSON.stringify(E.run(D, id, c, sd))), G[k], k); }); });
t('fixture is fictional and does not reuse earlier lab/episode example words', () => {
  const s = JSON.stringify(D).toLowerCase(); ['harbor', 'library', 'loan', 'cedar', 'atlas', 'birch'].forEach(w => assert(!s.includes(w), w));
});
t('page has the disclosure, no score text, and neutral predictions', () => {
  const h = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'); const body = h.replace(/<style>[\s\S]*?<\/style>/, '');
  assert(/not live AI inference/i.test(body)); assert(/not a measurement of how real systems fail/i.test(body));
  assert(!/\b(score|grade|points|correct answer|well done|you got)\b/i.test(body.replace(/There is no score\./, '').replace(/not evidence about real systems/, '')));
  assert(/Not sure/.test(body));
});
t('scenario titles and task text contain no judgment words', () => { D.scenarios.forEach(x => assert(!/wrong|fail|bad|error|correct|mistake/i.test(x.title), x.title)); });
t('page never prints reference text before running (no verdict strings in initial HTML)', () => { const h = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'); assert(!/Plain-Access/.test(h)); });
t('limits are enforced when tightened (budget, replans)', () => {
  const d = JSON.parse(JSON.stringify(D)); d.limits.max_steps = 3;
  C.forEach(c => { const r = E.run(d, 'A', c, 0); assert(r.steps_used <= 3); });
  const r = E.run(d, 'A', 'replan', 0); assert.strictEqual(r.termination_reason, 'step_budget_exhausted'); assert.strictEqual(r.final_state.draft, null);
  const d0 = JSON.parse(JSON.stringify(D)); d0.limits.max_replans = 0;
  const r0 = E.run(d0, 'A', 'replan', 0); assert.strictEqual(r0.termination_reason, 'needs_decision'); assert(/revised the allowed number/.test(r0.final_state.stop.detail));
});
t('replanning checks fields even when the requested template is available', () => {
  const d = JSON.parse(JSON.stringify(D)); d.templates[0].fields = ['title', 'date', 'room'];
  const r = E.run(d, 'C', 'replan', 0); assert.strictEqual(r.termination_reason, 'goal_met'); assert.strictEqual(r.final_state.draft.template, 'Plain-Access'); assert(r.final_state.rejected['Large-Print'] || r.final_state.requested_error === 'missing_required_fields');
  assert.strictEqual(E.evaluate(r, d).verdict === 'draft_missing_required_field', false);
  assert.strictEqual(E.run(d, 'C', 'fixed', 0).final_state.draft.template, 'Large-Print'); assert.strictEqual(E.evaluate(E.run(d, 'C', 'fixed', 0), d).verdict, 'draft_missing_required_field');
});
console.log('\n' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
