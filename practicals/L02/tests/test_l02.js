'use strict';
// Verification tests for L02 (maintainer use; learners do not need Node).
// Run from the L02 folder:  node tests/test_l02.js
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const root = path.join(__dirname, '..');
const E = require(path.join(root, 'engine.js'));
const scenario = JSON.parse(fs.readFileSync(path.join(root, 'scenario.json'), 'utf8'));
const golden = JSON.parse(fs.readFileSync(path.join(root, 'trace_expected.json'), 'utf8'));
const clone = (x) => JSON.parse(JSON.stringify(x));

let passed = 0, failed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log('PASS  ' + name); }
  catch (e) { failed++; console.log('FAIL  ' + name + '\n      ' + e.message); }
}
const types = (t, step) => t.events.filter((e) => e.step === step).map((e) => e.type);

const trace = E.run(scenario);

test('matches the golden trace exactly', () => assert.deepStrictEqual(trace, golden));
test('deterministic: two runs are identical', () => assert.strictEqual(JSON.stringify(E.run(scenario)), JSON.stringify(E.run(scenario))));

test('event order: steps 1-4 follow observation, decision, tool_call, tool_result, state_update', () => {
  for (let s = 1; s <= 4; s++) assert.deepStrictEqual(types(trace, s), E.EVENT_ORDER, 'step ' + s);
});
test('event order: final step is observation, decision, stop', () =>
  assert.deepStrictEqual(types(trace, 5), ['observation', 'decision', 'stop']));

test('tool sequence is search, check Cedar, check Willow, draft Willow', () => {
  const calls = trace.events.filter((e) => e.type === 'tool_call').map((e) => e.tool + ':' + JSON.stringify(e.args));
  assert.deepStrictEqual(calls, [
    'search_rooms:{"min_capacity":6}',
    'check_availability:{"room":"Cedar","slot":"Tuesday 10:00-11:00"}',
    'check_availability:{"room":"Willow","slot":"Tuesday 10:00-11:00"}',
    'create_booking_draft:{"room":"Willow","slot":"Tuesday 10:00-11:00"}'
  ]);
});

test('failed lookup is a tool error and is recorded in state', () => {
  const res = trace.events.find((e) => e.type === 'tool_result' && e.step === 2);
  assert.strictEqual(res.result.ok, false);
  assert.strictEqual(res.result.error, 'timeout');
  const su = trace.events.find((e) => e.type === 'state_update' && e.step === 2);
  assert.strictEqual(su.state.checked.Cedar, 'error');
  assert.strictEqual(su.state.errors.length, 1);
  assert.strictEqual(su.state.selected, null);
});

test('fallback: the decision after the failure targets the next room, not Cedar again', () => {
  const dec = trace.events.find((e) => e.type === 'decision' && e.step === 3);
  assert.strictEqual(dec.choice, 'check_availability');
  assert.deepStrictEqual(dec.args, { room: 'Willow', slot: 'Tuesday 10:00-11:00' });
  const obs = trace.events.find((e) => e.type === 'observation' && e.step === 3);
  assert.strictEqual(obs.source, 'tool_result');
  assert.ok(/failed/.test(obs.summary));
});

test('state changes: selected and draft are set at the right steps only', () => {
  const su = (s) => trace.events.find((e) => e.type === 'state_update' && e.step === s).state;
  assert.strictEqual(su(1).selected, null);
  assert.deepStrictEqual(su(1).candidates, ['Cedar', 'Willow', 'Atlas']);
  assert.strictEqual(su(2).selected, null);
  assert.strictEqual(su(3).selected, 'Willow');
  assert.strictEqual(su(3).draft, null);
  assert.deepStrictEqual(su(4).draft, { id: 'D-1', room: 'Willow', slot: 'Tuesday 10:00-11:00', status: 'draft' });
});

test('a draft is never submitted (status stays "draft")', () => {
  assert.strictEqual(trace.final_state.draft.status, 'draft');
  assert.ok(!JSON.stringify(trace).includes('"submitted"'));
});

test('termination: last event is stop/goal_met, within budget, nothing after it', () => {
  const last = trace.events[trace.events.length - 1];
  assert.strictEqual(last.type, 'stop');
  assert.strictEqual(last.reason, 'goal_met');
  assert.strictEqual(trace.terminated, true);
  assert.strictEqual(trace.termination_reason, 'goal_met');
  assert.ok(trace.steps_used <= scenario.max_steps);
  assert.strictEqual(trace.events.filter((e) => e.type === 'stop').length, 1);
});

test('every decision is labelled as a scripted rule', () => {
  trace.events.filter((e) => e.type === 'decision').forEach((e) => assert.ok(/scripted rule/.test(e.provenance)));
  assert.strictEqual(trace.provenance, 'SIM-A');
});

test('alternative environment: all rooms busy or failing ends with no_room_available and no draft', () => {
  const s = clone(scenario);
  s.environment.availability['Tuesday 10:00-11:00'] = { Cedar: 'timeout', Willow: 'busy', Atlas: 'timeout', Birch: 'free' };
  const t = E.run(s);
  assert.strictEqual(t.termination_reason, 'no_room_available');
  assert.strictEqual(t.final_state.draft, null);
  assert.strictEqual(t.events.filter((e) => e.type === 'tool_call' && e.tool === 'create_booking_draft').length, 0);
});

test('alternative environment: first room free means no failure and an earlier stop', () => {
  const s = clone(scenario);
  s.environment.availability['Tuesday 10:00-11:00'].Cedar = 'free';
  const t = E.run(s);
  assert.strictEqual(t.termination_reason, 'goal_met');
  assert.strictEqual(t.final_state.draft.room, 'Cedar');
  assert.strictEqual(t.final_state.errors.length, 0);
  assert.ok(t.steps_used < trace.steps_used);
});

test('step budget is enforced', () => {
  const s = clone(scenario); s.max_steps = 2;
  const t = E.run(s);
  assert.strictEqual(t.termination_reason, 'step_budget_exhausted');
  assert.strictEqual(t.steps_used, 2);
  assert.strictEqual(t.final_state.draft, null);
  assert.strictEqual(t.events[t.events.length - 1].type, 'stop');
});

test('tool validation: bad arguments return error results, not exceptions', () => {
  const tools = E.makeTools(scenario.environment);
  assert.strictEqual(tools.search_rooms({ min_capacity: 'six' }).error, 'invalid_argument');
  assert.strictEqual(tools.search_rooms({ min_capacity: 0 }).error, 'invalid_argument');
  assert.strictEqual(tools.check_availability({ room: 'Nowhere', slot: 'Tuesday 10:00-11:00' }).error, 'unknown_room');
  assert.strictEqual(tools.create_booking_draft({ room: 'Cedar' }).error, 'invalid_argument');
  assert.strictEqual(tools.check_availability(null).error, 'unknown_room');
});

// ---- r02: slot argument ----
const SLOT = 'Tuesday 10:00-11:00';
const tools = E.makeTools(scenario.environment);

test('slot: missing slot is invalid_argument for both slot-taking tools', () => {
  assert.strictEqual(tools.check_availability({ room: 'Cedar' }).error, 'invalid_argument');
  assert.strictEqual(tools.check_availability({ room: 'Cedar', slot: undefined }).error, 'invalid_argument');
  assert.strictEqual(tools.create_booking_draft({ room: 'Cedar', slot: '' }).error, 'invalid_argument');
});
test('slot: wrong type or malformed text is invalid_argument', () => {
  [42, null, {}, ['Tuesday 10:00-11:00'], '', 'Tuesday', 'tuesday 10:00-11:00', 'Tuesday 10-11', 'Tuesday 10:00-11:00 ', 'Someday 10:00-11:00', 'Tuesday 25:00-26:00', 'Tuesday 10:60-11:00']
    .forEach((bad) => {
      assert.strictEqual(tools.check_availability({ room: 'Cedar', slot: bad }).error, 'invalid_argument', JSON.stringify(bad));
      assert.strictEqual(tools.create_booking_draft({ room: 'Cedar', slot: bad }).error, 'invalid_argument', JSON.stringify(bad));
    });
});
test('slot: an interval that ends before or when it starts is invalid_argument', () => {
  assert.strictEqual(tools.check_availability({ room: 'Cedar', slot: 'Tuesday 11:00-10:00' }).error, 'invalid_argument');
  assert.strictEqual(tools.check_availability({ room: 'Cedar', slot: 'Tuesday 10:00-10:00' }).error, 'invalid_argument');
});
test('slot: well-formed but unsupported slot is unsupported_slot, never a guessed status', () => {
  ['Wednesday 10:00-11:00', 'Tuesday 11:00-12:00', 'Tuesday 10:00-10:30'].forEach((u) => {
    const r = tools.check_availability({ room: 'Cedar', slot: u });
    assert.strictEqual(r.ok, false); assert.strictEqual(r.error, 'unsupported_slot'); assert.ok(!('status' in r));
    assert.strictEqual(tools.create_booking_draft({ room: 'Cedar', slot: u }).error, 'unsupported_slot');
  });
});
test('slot: the result corresponds to the requested interval (and echoes it)', () => {
  const at = (slot, room) => tools.check_availability({ room, slot });
  assert.deepStrictEqual(at('Tuesday 09:00-10:00', 'Cedar'), { ok: true, room: 'Cedar', slot: 'Tuesday 09:00-10:00', status: 'free' });
  assert.strictEqual(at(SLOT, 'Cedar').error, 'timeout');
  assert.strictEqual(at('Tuesday 14:00-15:00', 'Cedar').status, 'busy');
  assert.strictEqual(at(SLOT, 'Willow').status, 'free');
  assert.strictEqual(at('Tuesday 09:00-10:00', 'Willow').status, 'busy');
  assert.strictEqual(at('Tuesday 14:00-15:00', 'Willow').error, 'timeout');
});
test('slot: every check in the golden trace uses the goal slot and every reply echoes it', () => {
  trace.events.filter((e) => e.type === 'tool_call' && e.tool === 'check_availability').forEach((e) => assert.strictEqual(e.args.slot, scenario.goal.slot));
  trace.events.filter((e) => e.type === 'tool_result' && e.tool === 'check_availability' && e.result.ok).forEach((e) => assert.strictEqual(e.result.slot, scenario.goal.slot));
});
test('slot: the draft is for the goal slot and is still only a draft', () => {
  assert.strictEqual(trace.final_state.draft.slot, scenario.goal.slot);
  assert.strictEqual(trace.final_state.draft.status, 'draft');
});
test('slot: changing the goal slot changes the outcome as the calendar says', () => {
  const s = clone(scenario); s.goal.slot = 'Tuesday 09:00-10:00';
  const t = E.run(s);
  assert.strictEqual(t.final_state.draft.room, 'Cedar');
  assert.strictEqual(t.final_state.draft.slot, 'Tuesday 09:00-10:00');
  assert.strictEqual(t.final_state.errors.length, 0);
  const s2 = clone(scenario); s2.goal.slot = 'Tuesday 14:00-15:00';
  const t2 = E.run(s2);
  assert.strictEqual(t2.final_state.draft.room, 'Atlas');
  assert.deepStrictEqual(t2.final_state.errors, [{ room: 'Willow', error: 'timeout' }]);
});
test('slot: an unsupported goal slot ends with no_room_available and no draft (errors are not "free")', () => {
  const s = clone(scenario); s.goal.slot = 'Tuesday 11:00-12:00';
  const t = E.run(s);
  assert.strictEqual(t.termination_reason, 'no_room_available');
  assert.strictEqual(t.final_state.draft, null);
  assert.ok(t.final_state.errors.every((e) => e.error === 'unsupported_slot'));
});
test('slot: a free result for a different interval can never select a room', () => {
  const st = E.initialState(); st.candidates = ['Cedar'];
  E.applyResult(st, 'check_availability', { room: 'Cedar', slot: 'Tuesday 09:00-10:00' },
    { ok: true, room: 'Cedar', slot: 'Tuesday 09:00-10:00', status: 'free' }, scenario.goal);
  assert.strictEqual(st.selected, null);
});
test('fixture: every supported slot has a status for every room; statuses are known words', () => {
  const env = scenario.environment;
  assert.deepStrictEqual(Object.keys(env.availability).sort(), env.slots.slice().sort());
  env.slots.forEach((sl) => env.rooms.forEach((r) => assert.ok(['free', 'busy', 'timeout'].includes(env.availability[sl][r.name]), sl + ' ' + r.name)));
  assert.ok(env.slots.includes(scenario.goal.slot));
});
test('regression: the r01 narrative (timeout, fallback, draft) still holds under r02', () => {
  assert.strictEqual(trace.steps_used, 5);
  assert.strictEqual(trace.events.length, 23);
  assert.strictEqual(trace.final_state.checked.Cedar, 'error');
  assert.strictEqual(trace.final_state.selected, 'Willow');
});

test('scenario.js is identical to scenario.json', () => {
  const src = fs.readFileSync(path.join(root, 'scenario.js'), 'utf8');
  const m = src.match(/window\.L02_SCENARIO\s*=\s*([\s\S]*?);\s*$/);
  assert.ok(m, 'scenario.js has the expected shape');
  assert.deepStrictEqual(JSON.parse(m[1]), scenario);
});

test('index.html loads local files only and the files exist (offline)', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.ok(!/(src|href)\s*=\s*["']https?:/i.test(html), 'no external src/href');
  assert.ok(!/fetch\(|XMLHttpRequest/.test(html), 'no network calls');
  ['engine.js', 'scenario.js'].forEach((f) => {
    assert.ok(html.includes('src="' + f + '"'), f + ' referenced');
    assert.ok(fs.existsSync(path.join(root, f)), f + ' exists');
  });
  assert.ok(/not live AI inference/i.test(html), 'simulation banner present');
});

test('index.html has no score or grading language (ungraded by design)', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.ok(!/\b(score|grade|points|passed|failed test)\b/i.test(html.replace(/There is no score\./g, '').replace(/No score\./g, '')));
});

console.log('\n' + passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
