'use strict';
// Injected-bug checks: each mutation edits a copy of l05.js / scenario.json / index.html; the suite must fail.
const fs = require('fs'), path = require('path'), cp = require('child_process'), os = require('os');
const root = path.join(__dirname, '..');
const muts = [
 ['write drop applied flag ignored (K6 applies write)', 'l05.js', s => s.replace('if (!drop || drop.write_applied)', 'if (true)')],
 ['missing ack treated as no write (K3 not applied)', 'l05.js', s => s.replace('if (!drop || drop.write_applied)', 'if (!drop)')],
 ['missing ack returns success', 'l05.js', s => s.replace("if (drop) return fail('no_acknowledgement'", "if (false) return fail('no_acknowledgement'")],
 ['lookup mutates the book', 'l05.js', s => s.replace("var matches = cat.options.filter", "world.book.push({draft_id:'X',request_key:'R-00',option_id:'x',quantity:25}); var matches = cat.options.filter")],
 ['timeout fires every time', 'l05.js', s => s.replace('&& world.timeoutsUsed.indexOf(i) === -1', '')],
 ['timeout never fires', 'l05.js', s => s.replace("return fail('timeout'", "return fail('timeout_x'").replace("world.timeoutsUsed.push(i);", "world.timeoutsUsed.push(i); continue;")],
 ['empty result treated as error', 'l05.js', s => s.replace("return { ok: true, matches: matches, count: matches.length };", "if (!matches.length) return fail('unsupported_option','none'); return { ok: true, matches: matches, count: matches.length };")],
 ['missing arg not detected for blank string', 'l05.js', s => s.replace("(typeof v === 'string' && v.trim() === '')", 'false')],
 ['unsupported paper accepted', 'l05.js', s => s.replace("if (paper !== null && cat.papers.indexOf(paper) === -1) return fail('unsupported_option', '\"paper\" is not an accepted value');", '')],
 ['quantity not validated', 'l05.js', s => s.replace("if (cat.quantities.indexOf(args.quantity) === -1) return fail('unsupported_option', '\"quantity\" is not an accepted value');", '')],
 ['quantity fractional accepted', 'l05.js', s => s.replace("|| Math.floor(args.quantity) !== args.quantity", '')],
 ['unknown extra argument ignored', 'l05.js', s => s.replace('return extra.length ?', 'return false ?')],
 ['rejected write still stored', 'l05.js', s => s.replace("if (!opt) return fail('unsupported_option', '\"option_id\" is not an accepted value');", "if (!opt) { world.book.push({draft_id:'X',request_key:args.request_key,option_id:'x',quantity:1}); return fail('unsupported_option', 'x'); }")],
 ['get_job_draft returns live references', 'l05.js', s => s.replace('.map(clone);', ';')],
 ['detail for timeout differs between write drops (leaks state)', 'l05.js', s => s.replace("if (drop) return fail('no_acknowledgement', 'the job book sent no confirmation');", "if (drop) return fail('no_acknowledgement', drop.write_applied ? 'confirmation lost after save' : 'the job book sent no confirmation');")],
 ['expected_book_answer says not_saved for missing ack', 'l05.js', s => s.replace("'undetermined' : (isWrite", "'not_saved' : (isWrite")],
 ['feedback says correct/wrong', 'l05.js', s => s.replace("'Your prediction matched.'", "'Correct!'")],
 ['classify timeout as empty', 'l05.js', s => s.replace("if (reply.error === 'timeout' || reply.error === 'no_acknowledgement') return 'no_reply';", "if (reply.error === 'no_acknowledgement') return 'no_reply'; if (reply.error === 'timeout') return 'empty';")],
 ['fixture: K6 key made applied', 'scenario.json', s => s.replace('"request_key": "R-32",\n    "write_applied": false', '"request_key": "R-32",\n    "write_applied": true').replace(/"request_key": "R-32",\s*"write_applied": false/, '"request_key": "R-32", "write_applied": true')],
 ['fixture: K3 made not applied', 'scenario.json', s => s.replace(/"request_key": "R-31",\s*"write_applied": true/, '"request_key": "R-31", "write_applied": false')],
 ['fixture: K5 uses accepted paper', 'scenario.json', s => s.replace('"paper": "velvet"', '"paper": "gloss"')],
 ['fixture: K1 has a match', 'scenario.json', s => s.replace(/("id": "K1",[\s\S]*?"paper": )"gloss"/, '$1"matt"')],
 ['page: reveal button id renamed reset (named-control shadow)', 'index.html', s => s.replace('id="reveal"', 'id="reset"').replace("$('reveal')", "$('reset')").replace("$('reveal')", "$('reset')")],
 ['page: form field named submit', 'index.html', s => s.replace("name: 'reply-' + c.id", "name: 'submit'")],
 ['page: restart uses bare form.reset()', 'index.html', s => s.replace("HTMLFormElement.prototype.reset.call($('exercise'))", "$('exercise').reset()")],
 ['page: results visible at load (hidden attribute removed)', 'index.html', s => s.replace('<section id="results" hidden', '<section id="results"')],
 ['page: reveal enabled without answers', 'index.html', s => s.replace('<button type="button" class="primary" id="reveal" disabled>', '<button type="button" class="primary" id="reveal">')],
 ['page: reference rendered before prediction', 'index.html', s => s.replace("$('task-text').textContent = D.task.text;", "$('task-text').textContent = D.task.text; var _x = D.reference;")],
 ['page: score wording', 'index.html', s => s.replace('Your own notes', 'Your score')],
];
const base = cp.spawnSync('node', [path.join(root, 'tests/test_l05.js')], { encoding: 'utf8' });
if (base.status !== 0) { console.log('BASELINE FAILS - mutation results would be meaningless'); process.exit(2); }
let caught = 0, fails = [];
muts.forEach(([name, file, fn], i) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'l05m-'));
  fs.cpSync(root, dir, { recursive: true, filter: p => !/node_modules/.test(p) });
  let sj = fs.readFileSync(path.join(dir, 'scenario.json'), 'utf8');
  const target = path.join(dir, file); const orig = fs.readFileSync(target, 'utf8'); const mut = fn(orig);
  if (mut === orig) { console.log('NOCHANGE (mutation did not apply):', name); fails.push(name + ' [mutation did not apply]'); return; }
  fs.writeFileSync(target, mut);
  if (file === 'scenario.json') fs.writeFileSync(path.join(dir, 'scenario.js'), 'window.L05_DATA = ' + JSON.stringify(JSON.parse(mut), null, 1) + ';\n');
  const r = cp.spawnSync('node', [path.join(dir, 'tests/test_l05.js')], { encoding: 'utf8' });
  const detected = r.status !== 0; if (detected) caught++; else fails.push(name);
  console.log((detected ? 'CAUGHT ' : 'MISSED ') + name);
  fs.rmSync(dir, { recursive: true, force: true });
});
console.log(`\n${caught}/${muts.length} mutations detected`); if (fails.length) { console.log('Not detected:', fails); process.exit(1); }
