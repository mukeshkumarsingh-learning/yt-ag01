'use strict';
// Injected-bug checks: each mutation edits a copy of l03.js; the test suite must fail on every one.
const fs = require('fs'), path = require('path'), cp = require('child_process');
const root = path.join(__dirname, '..'); const src = fs.readFileSync(path.join(root, 'l03.js'), 'utf8');
const M = [
 ['replan selects without checking required fields', "if (miss.length === 0) { state.selected = n;", "if (true) { state.selected = n;"],
 ['replan accepts requested template without field check', "if (subset(req, state.fields)) { state.selected", "if (true) { state.selected"],
 ['retry limit ignored for reads', "state.attempts[key] <= limits.read_retries) {\n        ch.push(n", "true) {\n        ch.push(n"],
 ['replan limit off by one', "if (state.replans > limits.max_replans)", "if (state.replans > limits.max_replans + 5)"],
 ['step budget not enforced', "if (step > max) {", "if (step > max + 1000) {"],
 ['timeout treated as unavailable', "else if (result.error === 'timeout') {\n        state.requested_error = 'timeout'", "else if (false) {\n        state.requested_error = 'timeout'"],
 ['goal_met claimed without draft', "if (state.draft) return stopD('goal_met'", "if (true) return stopD('goal_met'"],
 ['fixed plan fallback skipped', "kind === 'fallback' && state.requested_error", "kind === 'never' && state.requested_error"],
 ['fixed plan retries instead of halting', "        } else { state.halted = result.error; ch.push('step failed: ' + result.error); }\n      } else if (tool === 'fill_details')", "        } else { ch.push('ignored'); }\n      } else if (tool === 'fill_details')"],
 ['SIM-B ignores seed', "var faults = mulberry32((seed | 0) >>> 0);", "var faults = mulberry32(5);"],
 ['SIM-A gets random faults', "var seeded = scenario.mode === 'SIM-B' && scenario.seeded;", "var seeded = scenario.seeded || { timeout_chance: 0.3 };"],
 ['decision loses scripted label', "provenance: 'scripted rule, not model inference'", "provenance: 'model'"],
 ['unavailable reply leaks fields', "detail: 'template exists but cannot be used now' }", "detail: 'template exists but cannot be used now', fields: tpl(name).fields }"],
 ['export marks draft as sent', "status: 'draft' }", "status: 'sent' }"],
 ['replan ignores stop on no candidate', "return stopD('needs_decision', 'No available template", "return stopD('goal_met', 'No available template"],
 ['feedback wording becomes graded', "'Your prediction matched what happened.'", "'Correct, well done.'"],
 ['evaluate misses missing fields', "var miss = missingFrom(req, draft.fields);", "var miss = [];"],
];
let caught = 0; const tmp = path.join(root, 'l03.js');
try { M.forEach(([name, a, b]) => {
  if (!src.includes(a)) { console.log('SKIP (pattern not found) ' + name); throw new Error('pattern missing: ' + name); }
  fs.writeFileSync(tmp, src.replace(a, b));
  const r = cp.spawnSync('node', [path.join(root, 'tests', 'test_l03.js')], { encoding: 'utf8' });
  if (r.status !== 0) { caught++; console.log('caught   ' + name); } else console.log('MISSED   ' + name);
}); } finally { fs.writeFileSync(tmp, src); }
console.log(caught + '/' + M.length + ' injected bugs caught'); process.exit(caught === M.length ? 0 : 1);
