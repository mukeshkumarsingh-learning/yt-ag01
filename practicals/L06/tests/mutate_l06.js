'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process'), os = require('os');
const root = path.join(__dirname, '..');
const base = cp.spawnSync('node', [path.join(root, 'tests/test_l06.js')], { encoding: 'utf8' });
if (base.status !== 0) { console.log('BASELINE FAILS - mutation results would be meaningless'); process.exit(2); }
const muts = [
 ['create acknowledged-drop applies regardless of flag', 'l06.js', s => s.replace("if (!drop || drop.applied) { world.book.push(line); world.nextId += 1; }\n      if (drop) return fail('no_acknowledgement', 'the shared list sent no confirmation');\n      return { ok: true, draft_id: line.draft_id, box_key", "if (true) { world.book.push(line); world.nextId += 1; }\n      if (drop) return fail('no_acknowledgement', 'the shared list sent no confirmation');\n      return { ok: true, draft_id: line.draft_id, box_key")],
 ['create ack-drop never applies', 'l06.js', s => s.replace("if (!drop || drop.applied) { world.book.push(line);", "if (!drop) { world.book.push(line);")],
 ['create is idempotent (reuses an existing line)', 'l06.js', s => s.replace("var line = { draft_id: 'D-' + world.nextId", "var ex = world.book.filter(function (d) { return d.item_id === a.item_id && d.box_key === a.box_key; })[0]; if (ex && !drop) return { ok: true, draft_id: ex.draft_id, box_key: ex.box_key, item_id: ex.item_id, quantity: ex.quantity, status: 'draft' }; var line = { draft_id: 'D-' + world.nextId")],
 ['update appends instead of setting (not idempotent)', 'l06.js', s => s.replace("if (!drop || drop.applied) line.quantity = a.quantity;", "if (!drop || drop.applied) line.quantity += a.quantity;")],
 ['update never applied on dropped ack', 'l06.js', s => s.replace("if (!drop || drop.applied) line.quantity = a.quantity;", "if (!drop) line.quantity = a.quantity;")],
 ['update creates a line when id not found', 'l06.js', s => s.replace("if (!line) return fail('not_found', 'no draft line has this draft_id');", "if (!line) { world.book.push({ draft_id: a.draft_id, box_key: 'BX-07', item_id: 'S-1', quantity: a.quantity, status: 'draft' }); return { ok: true }; }")],
 ['not_found reported as timeout', 'l06.js', s => s.replace("fail('not_found',", "fail('timeout',")],
 ['lookup mutates the list', 'l06.js', s => s.replace("var drafts = world.book.filter", "world.book.push({ draft_id: 'X', box_key: a.box_key, item_id: 'S-1', quantity: 5, status: 'draft' }); var drafts = world.book.filter")],
 ['lookup ignores box_key filter', 'l06.js', s => s.replace("return d.box_key === a.box_key; }).map(clone);\n      return { ok: true, drafts", "return true; }).map(clone);\n      return { ok: true, drafts")],
 ['lookup returns live references', 'l06.js', s => s.replace("}).map(clone);\n      return { ok: true, drafts: drafts", "});\n      return { ok: true, drafts: drafts")],
 ['read timeout fires every time', 'l06.js', s => s.replace("if (world.timeoutsLeft > 0) { world.timeoutsLeft -= 1;", "if (world.timeoutsLeft > 0) {")],
 ['read timeout never fires', 'l06.js', s => s.replace("if (world.timeoutsLeft > 0) {", "if (false) {")],
 ['ack drop fires every time', 'l06.js', s => s.replace("(world.dropsUsed[i] || 0) < d.times) {", "true) {")],
 ['ack drop ignores signature (any create)', 'l06.js', s => s.replace("if (sig(d.tool, d.args) === s && (world", "if (d.tool === tool && (world")],
 ['lookup retry unbounded to 2 retries', 'l06.js', s => s.replace("replies.push(clone(call(dec.action.tool, dec.action.args, 'The one allowed retry of a lookup')));", "replies.push(clone(call(dec.action.tool, dec.action.args, 'retry'))); replies.push(clone(call(dec.action.tool, dec.action.args, 'retry')));")],
 ['quantity list not validated', 'l06.js', s => s.split("if (cat.quantities.indexOf(a.quantity) === -1) return fail('unsupported_option', '\"quantity\" is not an accepted value');").join('')],
 ['fractional quantity accepted', 'l06.js', s => s.replace("Math.floor(q) === q", "true")],
 ['item id not validated', 'l06.js', s => s.replace("if (itemIds.indexOf(a.item_id) === -1) return fail('unsupported_option', '\"item_id\" is not an accepted value');", '')],
 ['blank argument not treated as missing', 'l06.js', s => s.replace("(typeof v === 'string' && v.trim() === '')", 'false')],
 ['unknown extra argument ignored', 'l06.js', s => s.replace("if (extra.length) return fail", "if (false) return fail")],
 ['rejected create still stored', 'l06.js', s => s.replace("if (itemIds.indexOf(a.item_id) === -1) return fail('unsupported_option', '\"item_id\" is not an accepted value');", "if (itemIds.indexOf(a.item_id) === -1) { world.book.push({draft_id:'X',box_key:a.box_key,item_id:'S-1',quantity:5,status:'draft'}); return fail('unsupported_option', 'x'); }")],
 ['ack detail leaks the world (applied vs not)', 'l06.js', s => s.replace("if (drop) return fail('no_acknowledgement', 'the shared list sent no confirmation');\n      return { ok: true, draft_id: line.draft_id, box_key", "if (drop) return fail('no_acknowledgement', drop.applied ? 'confirmation lost' : 'the shared list sent no confirmation');\n      return { ok: true, draft_id: line.draft_id, box_key")],
 ['feedback uses judgement wording', 'l06.js', s => s.replace("'Your prediction matched.'", "'Correct!'")],
 ['classify timeout as ok', 'l06.js', s => s.replace("if (r.error === 'timeout' || r.error === 'no_acknowledgement') return 'no_reply';", "if (r.error === 'no_acknowledgement') return 'no_reply'; if (r.error === 'timeout') return 'ok';")],
 ['SIM-B fault ignores item (shared across items)', 'l06.js', s => s.replace("seed * 7919 + itemIdx * 104729 + attempt * 1299709", "seed * 7919 + attempt * 1299709")],
 ['SIM-B policies face different weather (attempt index shifted for P2)', 'l06.js', s => s.replace("var f = fault(seed, itemIdx, attempt, cfg), id", "var f = fault(seed, itemIdx, attempt + (policyId === 'P2' ? 1 : 0), cfg), id")],
 ['SIM-B P2 creates again without looking', 'l06.js', s => s.replace("var n1 = look(idx, item, log);", "var n1 = 0;")],
 ['SIM-B lookup never times out', 'l06.js', s => s.replace("< cfg.lookup_timeout_probability", "< -1")],
 ['SIM-B P2 guesses when lookup fails', 'l06.js', s => s.replace("if (n1 === null) believed = 'unresolved';", "if (n1 === null) believed = 'confirmed by lookup';")],
 ['SIM-B uses Math.random-like drift (seed ignored)', 'l06.js', s => s.replace("function fault(seed, itemIdx, attempt, cfg) {", "function fault(seed, itemIdx, attempt, cfg) { seed = 1;")],
 ['fixture: D2 made applied (identical worlds)', 'scenario.json', s => s.replace(/("item_id": "S-2",\s*"quantity": 5\s*\},\s*"applied": )false/, '$1true')],
 ['fixture: D1 made not applied', 'scenario.json', s => s.replace(/("item_id": "S-1",\s*"quantity": 10\s*\},\s*"applied": )true/, '$1false')],
 ['fixture: D6 lookup timeouts reduced to 1', 'scenario.json', s => s.replace(/("id": "D6"[\s\S]*?"read_timeouts": )2/, '$11')],
 ['fixture: D6 hidden S-3 draft removed', 'scenario.json', s => s.replace(/("id": "D6",\s*"title": "[^"]*",\s*"setup": \{\s*"book": \[[\s\S]*?),\s*\{\s*"draft_id": "D-3"[\s\S]*?\}(\s*\])/, '$1$2')],
 ['fixture: D6 assistant_view reveals S-3', 'scenario.json', s => s.replace(/("id": "D6"[\s\S]*?"assistant_view": \[[\s\S]*?\})(\s*\])/, '$1, {"draft_id":"D-3","box_key":"BX-07","item_id":"S-3","quantity":10,"status":"draft"}$2')],
 ['fixture: SIM-B P1 renamed to hint the answer', 'scenario.json', s => s.replace('Create; if no acknowledgement arrives, create once more', 'Create; if no acknowledgement arrives, create once more (this creates duplicates)')],
 ['page: reveal button id renamed reset', 'index.html', s => s.replace('id="reveal"', 'id="reset"').split("$('reveal')").join("$('reset')")],
 ['page: field named submit', 'index.html', s => s.replace("name: 'reply-' + c.id", "name: 'submit'")],
 ['page: bare form.reset()', 'index.html', s => s.replace("HTMLFormElement.prototype.reset.call($('exercise'))", "$('exercise').reset()")],
 ['page: results visible at load', 'index.html', s => s.replace('<section id="results" hidden', '<section id="results"')],
 ['page: SIM-B visible at load', 'index.html', s => s.replace('<section id="simb" hidden', '<section id="simb"')],
 ['page: reveal enabled at load', 'index.html', s => s.replace('id="reveal" disabled>', 'id="reveal">')],
 ['page: reference touched before reveal', 'index.html', s => s.replace("$('task-text').textContent = D.task.text;", "$('task-text').textContent = D.task.text; var _x = D.reference;")],
 ['page: score wording', 'index.html', s => s.replace('Your own notes', 'Your score')],
 ['page: percentage across seeds', 'index.html', s => s.replace('Counting results across seeds', 'The failure rate is 50% across seeds. Counting results across seeds')],
 ['page: D6 uses setup.book (leaks S-3)', 'index.html', s => s.replace("c.assistant_view.map(", "c.setup.book.map(")],
 ['r02 engine: drop probability hard-coded', 'l06.js', s => s.replace("drop: u1 < cfg.drop_probability", "drop: u1 < 0.5")],
 ['r02 engine: lookup timeout probability hard-coded', 'l06.js', s => s.replace("< cfg.lookup_timeout_probability", "< 0.5")],
 ['r02 engine: applied probability hard-coded', 'l06.js', s => s.replace("applied: u2 < cfg.applied_probability_given_drop", "applied: u2 < 0.5")],
 ['r02 engine: create counter not reset per item', 'l06.js', s => s.replace("creates = 0; reads = 0; var idx", "var idx")],
 ['r02 engine: reads not counted', 'l06.js', s => s.replace("reads += 1;", "")],
 ['r02 engine: P2 allows a third create', 'l06.js', s => s.replace("else { var n2 = look(idx, item, log); believed = n2 === null", "else { var r4 = create(idx, 3); var n2 = look(idx, item, log); believed = n2 === null")],
 ['r02 engine: second lookup phase removed', 'l06.js', s => s.replace("else { var n2 = look(idx, item, log); believed = n2 === null ? 'unresolved' : (n2 > 0 ? 'confirmed by lookup' : 'reported as not created'); }", "else { believed = 'unresolved'; }")],
 ['r02 fixture: retry note removed', 'scenario.json', s => s.replace("The one-retry limit applies to each lookup phase, not once per item.", "One retry.")],
 ['r02 fixture: P2 phases text says one read per item', 'scenario.json', s => s.replace("At most two creates and four reads per item; no third create.", "At most one retry per item.")],
 ['r02 fixture: after-step D1 lookup reverts to unknown', 'scenario.json', s => s.replace('"status": "settled",\n     "text": "The lookup answered and shows one S-1 line', '"status": "open",\n     "text": "The lookup answered and shows one S-1 line')],
 ['r02 fixture: D6 repeat marked settled', 'scenario.json', s => s.replace('"status": "open",\n     "text": "The second lookup also timed out', '"status": "settled",\n     "text": "The second lookup also timed out')],
 ['r02 fixture: confirmed-by-reply claims exactly one line', 'scenario.json', s => s.replace("The assistant does not know how many lines the item has.", "Exactly one line exists.")],
 ['r02 page: four lists lose first-reply label', 'index.html', s => s.replace("From the first reply and task context: what the record shows", "What the record shows")],
 ['r02 page: after-step statement removed', 'index.html', s => s.replace("After your chosen step: ", "")],
 ['r02 page: old unconditional next-step wording restored', 'index.html', s => s.replace("Assuming your predicted reply, what bounded next step would you consider in situation", "Whatever comes back, which next step would you take in situation")],
 ['r02 page: 30 minute claim restored', 'index.html', s => s.replace("Planning estimate: the six situations", "About 30 minutes. The six situations")],
 ['r02 page: phases text not shown', 'index.html', s => s.replace("card.appendChild(el('p', {}, p.phases));", "")],
 ['r02 page: creates/reads column dropped', 'index.html', s => s.replace("'Lines the list actually holds', 'Creates / reads used'", "'Lines the list actually holds'")],
];
let caught = 0, fails = [];
muts.forEach(([name, file, fn]) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'l06m-')); fs.cpSync(root, dir, { recursive: true });
  const target = path.join(dir, file), orig = fs.readFileSync(target, 'utf8'), mut = fn(orig);
  if (mut === orig) { console.log('NOCHANGE (mutation did not apply):', name); fails.push(name + ' [did not apply]'); fs.rmSync(dir, { recursive: true, force: true }); return; }
  fs.writeFileSync(target, mut);
  if (file === 'scenario.json') { let o; try { o = JSON.parse(mut); } catch (e) { console.log('BADJSON', name); fails.push(name + ' [bad json]'); return; } fs.writeFileSync(path.join(dir, 'scenario.js'), 'window.L06_DATA = ' + JSON.stringify(o, null, 1) + ';\n'); }
  const r = cp.spawnSync('node', [path.join(dir, 'tests/test_l06.js')], { encoding: 'utf8' }); const det = r.status !== 0; if (det) caught++; else fails.push(name);
  console.log((det ? 'CAUGHT ' : 'MISSED ') + name); fs.rmSync(dir, { recursive: true, force: true });
});
console.log(`\n${caught}/${muts.length} mutations detected`); if (fails.length) { console.log('Not detected:', fails); process.exit(1); }
