'use strict';
// Verification tests for L01 (maintainer use; learners do not need Node).
// Run from the L01 folder:  node tests/test_l01.js
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const root = path.join(__dirname, '..');
const L = require(path.join(root, 'l01.js'));
const D = JSON.parse(fs.readFileSync(path.join(root, 'systems.json'), 'utf8'));
const { build } = require(path.join(root, 'tools', 'build_solutions.js'));
const clone = (x) => JSON.parse(JSON.stringify(x));
const sys = (id) => D.systems.find((s) => s.id === id);

let passed = 0, failed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log('PASS  ' + name); }
  catch (e) { failed++; console.log('FAIL  ' + name + '\n      ' + e.message); }
}
const GOOD = (s) => ({ structure: s.reference.structure, broad: 'yes', narrow: 'no', facts: ['k1'], explanation: 'This is my reasoning about the facts.' });
const GRADING = /\b(scores?|scored|grades?|graded|correct|incorrect|wrong|right answer|points?|marks?|passed|failed|percent|accuracy)\b|%/i;

// ---------- fixtures ----------
test('fixtures: validateFixtures reports no problems', () => assert.deepStrictEqual(L.validateFixtures(D), []));
test('fixtures: six distinct systems S1..S6 with distinct names and places', () => {
  assert.deepStrictEqual(D.systems.map((s) => s.id), ['S1', 'S2', 'S3', 'S4', 'S5', 'S6']);
  assert.strictEqual(new Set(D.systems.map((s) => s.name)).size, 6);
  assert.strictEqual(new Set(D.systems.map((s) => s.place)).size, 6);
});
test('fixtures: five facts per system, using the same five question topics in the same order', () => {
  const topics = D.systems[0].facts.map((f) => f.topic);
  assert.strictEqual(topics.length, 5);
  D.systems.forEach((s) => assert.deepStrictEqual(s.facts.map((f) => f.topic), topics, s.id));
});
test('coverage: includes conventional workflows (fixed and with conditional branches)', () => {
  const refs = D.systems.map((s) => s.reference.structure);
  assert.ok(refs.includes('A') && refs.includes('B'));
  const b = D.systems.filter((s) => s.reference.structure === 'B');
  assert.ok(b.length >= 1);
  b.forEach((s) => assert.ok(/\bif\b/i.test(s.facts[0].text) && /retr/i.test(JSON.stringify(s.facts)), s.id + ' has branches and a retry'));
});
test('coverage: at least three systems where the two usages give different reference readings', () => {
  assert.ok(D.systems.filter(L.splits).length >= 3);
});
test('coverage: at least one boundary case with an "either" reference answer', () => {
  assert.ok(D.systems.some((s) => s.reference.broad === 'either' || s.reference.narrow === 'either'));
});
test('coverage: an agent-pattern system without any language model (agents need not use one)', () => {
  const s = D.systems.filter((x) => x.reference.structure === 'D' && x.reference.narrow === 'no');
  assert.ok(s.length >= 1);
  assert.ok(s.every((x) => /no language model/i.test(JSON.stringify(x.facts))));
});
test('coverage: a system that contains a language model but is not an agent in the narrow sense', () => {
  assert.ok(D.systems.some((x) => x.reference.narrow === 'no' && /language model/i.test(x.facts[0].text)));
});
test('coverage: a pair with the same structure that differs only in the narrow answer', () => {
  const d = D.systems.filter((s) => s.reference.structure === 'D');
  assert.ok(d.some((a) => d.some((b) => a.id < b.id && a.reference.narrow !== b.reference.narrow)));
});
test('coverage: at least four of the five structure options are used, and the "none fits" option is not the reference for any', () => {
  const used = new Set(D.systems.map((s) => s.reference.structure));
  assert.ok(used.size >= 4); assert.ok(!used.has('E'));
});
test('coverage: discretion and reach are not the same ordering (a no-discretion system with direct reach exists)', () => {
  assert.ok(D.systems.some((s) => /^None/.test(s.axes.next_step) && /directly/.test(s.axes.outside)));
  assert.ok(D.systems.some((s) => /propos/.test(s.axes.next_step) && /draft/i.test(s.axes.outside)));
});
test('hygiene: fictional only; no product or vendor names in data, page or docs', () => {
  const bad = /Harbor|OpenAI|Anthropic|GPT|Gemini|LangChain|AutoGPT/i;
  ['systems.json', 'systems.js', 'index.html', 'INSTRUCTIONS.md', 'solutions.md', 'l01.js'].forEach((f) =>
    assert.ok(!bad.test(fs.readFileSync(path.join(root, f), 'utf8')), f));
});
test('transfer: no system reuses a worked example from the YT02/YT04/YT08/YT09/YT10/YT12/YT13 drafts (so L01 tests transfer, not recall)', () => {
  const reused = /librar|catalogue|loan|reminder|notebook|inventory|replenish|reading[- ]list|meeting|booking|calendar/i;
  D.systems.forEach((s) => assert.ok(!reused.test(JSON.stringify([s.name, s.place, s.intro, s.facts, s.notes, s.axes])), s.id + ': ' + (JSON.stringify(s).match(reused) || [])[0]));
});
test('systems.js is identical to systems.json', () => {
  const src = fs.readFileSync(path.join(root, 'systems.js'), 'utf8');
  const m = src.match(/window\.L01_DATA\s*=\s*([\s\S]*?);\s*$/);
  assert.ok(m); assert.deepStrictEqual(JSON.parse(m[1]), D);
});
test('solutions.md is exactly what build_solutions.js generates from the data', () =>
  assert.strictEqual(fs.readFileSync(path.join(root, 'solutions.md'), 'utf8'), build()));
test('fixtures: validateFixtures catches defects (bad structure, missing facts, bad decisive id)', () => {
  const a = clone(D); a.systems[0].reference.structure = 'Z';
  assert.ok(L.validateFixtures(a).some((p) => /structure/.test(p)));
  const b = clone(D); b.systems[1].facts.pop();
  assert.ok(L.validateFixtures(b).some((p) => /5 facts/.test(p)));
  const c = clone(D); c.systems[2].reference.decisive.broad = ['k9'];
  assert.ok(L.validateFixtures(c).some((p) => /k9/.test(p)));
  const d = clone(D); d.systems.pop();
  assert.ok(L.validateFixtures(d).some((p) => /6 systems/.test(p)));
});

// ---------- completeness gate ----------
test('gate: a complete answer has nothing missing', () => assert.deepStrictEqual(L.missing(sys('S1'), D, GOOD(sys('S1'))), []));
test('gate: each missing part is reported on its own', () => {
  const s = sys('S2');
  const drop = (k, v) => Object.assign(GOOD(s), { [k]: v });
  assert.deepStrictEqual(L.missing(s, D, drop('structure', null)), ['structure']);
  assert.deepStrictEqual(L.missing(s, D, drop('broad', null)), ['broad']);
  assert.deepStrictEqual(L.missing(s, D, drop('narrow', undefined)), ['narrow']);
  assert.deepStrictEqual(L.missing(s, D, drop('facts', [])), ['facts']);
  assert.deepStrictEqual(L.missing(s, D, drop('explanation', '')), ['explanation']);
});
test('gate: an explanation is required: empty, whitespace and too-short text are all rejected', () => {
  const s = sys('S3');
  ['', '   \n  ', 'ok', 'a'.repeat(L.MIN_EXPLANATION - 1), ' ' + 'a'.repeat(L.MIN_EXPLANATION - 1) + ' ', null, 12].forEach((t) =>
    assert.deepStrictEqual(L.missing(s, D, Object.assign(GOOD(s), { explanation: t })), ['explanation'], JSON.stringify(t)));
  assert.deepStrictEqual(L.missing(s, D, Object.assign(GOOD(s), { explanation: 'a'.repeat(L.MIN_EXPLANATION) })), []);
});
test('gate: unknown categories, answers or fact ids do not count', () => {
  const s = sys('S4');
  assert.deepStrictEqual(L.missing(s, D, Object.assign(GOOD(s), { structure: 'Q' })), ['structure']);
  assert.deepStrictEqual(L.missing(s, D, Object.assign(GOOD(s), { broad: 'maybe' })), ['broad']);
  assert.deepStrictEqual(L.missing(s, D, Object.assign(GOOD(s), { facts: ['k99'] })), ['facts']);
  assert.deepStrictEqual(L.missing(s, D, Object.assign(GOOD(s), { facts: 'k1' })), ['facts']);
  assert.deepStrictEqual(L.missing(s, D, null).sort(), ['broad', 'explanation', 'facts', 'narrow', 'structure']);
});
test('gate: feedback is refused for an incomplete answer (nothing leaks early)', () => {
  const s = sys('S5');
  assert.throws(() => L.buildFeedback(s, D, Object.assign(GOOD(s), { explanation: '' })), /incomplete/);
  assert.throws(() => L.buildFeedback(s, D, null), /incomplete/);
});

// ---------- feedback ----------
test('feedback: same structure says same; different structure says differs and still explains', () => {
  const s = sys('S2');
  const same = L.buildFeedback(s, D, GOOD(s));
  assert.ok(/same as the reference/.test(same.structure.head));
  const diff = L.buildFeedback(s, D, Object.assign(GOOD(s), { structure: 'D' }));
  assert.ok(/differs from the reference/.test(diff.structure.head));
  assert.ok(diff.structure.note.length > 40 && diff.structure.reference.indexOf('Branching') === 0);
});
test('feedback: "either" is never marked as a difference, whatever the learner answered', () => {
  const s = sys('S2');
  ['yes', 'no'].forEach((v) => {
    const f = L.buildFeedback(s, D, Object.assign(GOOD(s), { broad: v }));
    assert.ok(/Either answer can be defended/.test(f.broad.head));
    assert.ok(!/differs/.test(f.broad.head));
  });
});
test('feedback: a definite reference reading is reported as same or different', () => {
  const s = sys('S3'); // broad yes, narrow no
  assert.ok(/same as the reference/.test(L.buildFeedback(s, D, Object.assign(GOOD(s), { broad: 'yes' })).broad.head));
  assert.ok(/differs from the reference/.test(L.buildFeedback(s, D, Object.assign(GOOD(s), { broad: 'no' })).broad.head));
  assert.ok(/same as the reference/.test(L.buildFeedback(s, D, Object.assign(GOOD(s), { narrow: 'no' })).narrow.head));
  assert.ok(/differs from the reference/.test(L.buildFeedback(s, D, Object.assign(GOOD(s), { narrow: 'yes' })).narrow.head));
});
test('feedback: "not sure" is welcomed, never marked as different, for every system', () => {
  D.systems.forEach((s) => {
    const f = L.buildFeedback(s, D, Object.assign(GOOD(s), { broad: 'unsure', narrow: 'unsure' }));
    assert.ok(/not sure/.test(f.broad.head) && /not sure/.test(f.narrow.head), s.id);
    assert.ok(!/differs/.test(f.broad.head + f.narrow.head), s.id);
  });
});
test('feedback: no grading language anywhere, across every system and every answer combination', () => {
  const cats = D.categories.map((c) => c.id), v = ['yes', 'no', 'unsure'];
  let n = 0;
  D.systems.forEach((s) => cats.forEach((c) => v.forEach((b) => v.forEach((nw) => {
    const f = L.buildFeedback(s, D, { structure: c, broad: b, narrow: nw, facts: ['k2', 'k4'], explanation: 'My own words about the facts here.' });
    const text = JSON.stringify(f).replace(/ in the sense of option D/g, '');
    assert.ok(!GRADING.test(text), s.id + c + b + nw + ': ' + (text.match(GRADING) || [])[0]);
    n++;
  }))));
  assert.strictEqual(n, 6 * 5 * 9);
});
test('feedback: the reference facts the learner did not tick are listed, ticked ones are not repeated', () => {
  const s = sys('S4');
  const f = L.buildFeedback(s, D, Object.assign(GOOD(s), { facts: ['k1', 'k1', 'k99'] }));
  assert.deepStrictEqual(f.factsYouUsed.map((x) => x.id), ['k1']);
  const also = f.factsAlsoUsedByReference.map((x) => x.id);
  assert.ok(!also.includes('k1') && also.includes('k2') && also.includes('k4'));
});
test('feedback: includes the learner\'s own explanation, a sample explanation and what would change the reading', () => {
  const s = sys('S6');
  const f = L.buildFeedback(s, D, Object.assign(GOOD(s), { explanation: '  Model picks the next step.  Draft only.  ' }));
  assert.strictEqual(f.yourExplanation, 'Model picks the next step.  Draft only.');
  assert.ok(f.sampleExplanation.length > 40 && f.whatWouldChange.length >= 1);
});
test('feedback: readingsSplit matches the fixture', () => D.systems.forEach((s) =>
  assert.strictEqual(L.buildFeedback(s, D, GOOD(s)).readingsSplit, s.reference.broad !== s.reference.narrow)));
test('feedback does not modify the data it reads', () => {
  const before = JSON.stringify(D); D.systems.forEach((s) => L.buildFeedback(s, D, GOOD(s)));
  assert.strictEqual(JSON.stringify(D), before);
});

// ---------- summary ----------
test('summary: six rows side by side, no totals, counts or marks', () => {
  const answers = {}; D.systems.forEach((s) => { answers[s.id] = GOOD(s); });
  const rows = L.summaryRows(D, answers);
  assert.strictEqual(rows.length, 6);
  rows.forEach((r) => assert.deepStrictEqual(Object.keys(r).sort(),
    ['id', 'name', 'nextStep', 'outside', 'refBroad', 'refNarrow', 'refStructure', 'split', 'yourBroad', 'yourNarrow', 'yourStructure'].sort()));
  assert.ok(!GRADING.test(JSON.stringify(rows)));
  assert.strictEqual(L.summaryRows(D, {})[0].yourStructure, null);
});

// ---------- page ----------
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
test('page: loads local files only; no network, storage or innerHTML', () => {
  assert.ok(!/(src|href)\s*=\s*["']https?:/i.test(html));
  assert.ok(!/fetch\(|XMLHttpRequest|localStorage|sessionStorage|innerHTML|eval\(/.test(html));
  ['l01.js', 'systems.js'].forEach((f) => { assert.ok(html.includes('src="' + f + '"')); assert.ok(fs.existsSync(path.join(root, f))); });
});
test('page: states it is fictional, executes nothing, and has no score', () => {
  assert.ok(/no model runs/i.test(html) && /There is no score/.test(html));
  const visible = html.replace(/<style>[\s\S]*?<\/style>/, '').replace(/There is no score\./g, '').replace(/no right-or-wrong count/g, '');
  assert.ok(!GRADING.test(visible), (visible.match(GRADING) || [])[0]);
});
test('page: the reference readings are not in the static page (only loaded data holds them)', () => {
  D.systems.forEach((s) => { assert.ok(!html.includes(s.notes.sample.slice(0, 40)), s.id); assert.ok(!html.includes(s.notes.structure.slice(0, 40)), s.id); });
});
test('page: asks for an explanation and gates feedback on the completeness check', () => {
  assert.ok(/Explain your reasoning/.test(html) && /L\.isComplete\(/.test(html) && /L\.missing\(/.test(html));
  assert.ok(/aria-live/.test(html) && /<label for="expl"|label', \{ for: 'expl'/.test(html));
});

console.log('\n' + passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
