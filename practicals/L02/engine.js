/* L02 engine - deterministic scripted controller (Mode A).
 * ILLUSTRATIVE SIMULATION: every decision is a fixed rule, not model inference.
 * Works in a browser (window.L02Engine) and in Node (module.exports). No network. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.L02Engine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var EVENT_ORDER = ['observation', 'decision', 'tool_call', 'tool_result', 'state_update'];
  var ROLE_LABELS = {
    observation: 'Observation (what the controller sees)',
    decision: 'Controller decision (choosing the next move)',
    tool_call: 'Tool call (the action requested)',
    tool_result: 'Tool result (what came back)',
    state_update: 'State update (the agent\'s notes change)',
    stop: 'Stop condition (the run ends)'
  };

  function clone(x) { return JSON.parse(JSON.stringify(x)); }

  var SLOT_FORMAT = /^(Monday|Tuesday|Wednesday|Thursday|Friday) ([01]\d|2[0-3]):[0-5]\d-([01]\d|2[0-3]):[0-5]\d$/;

  // Returns null when the slot is acceptable, otherwise an error result.
  // invalid_argument = missing / wrong type / wrong format; unsupported_slot = well formed but not in this calendar.
  function slotProblem(env, slot) {
    if (typeof slot !== 'string' || !SLOT_FORMAT.test(slot)) {
      return { ok: false, error: 'invalid_argument', detail: 'slot must be text such as "Tuesday 10:00-11:00"' };
    }
    var a = slot.split(' ')[1].split('-');
    if (a[0] >= a[1]) {
      return { ok: false, error: 'invalid_argument', detail: 'slot must end after it starts' };
    }
    if (env.slots.indexOf(slot) === -1) {
      return { ok: false, error: 'unsupported_slot', detail: 'the calendar has no data for that slot' };
    }
    return null;
  }

  function makeTools(env) {
    function known(name) { return env.rooms.some(function (r) { return r.name === name; }); }
    return {
      search_rooms: function (args) {
        if (!args || !Number.isInteger(args.min_capacity) || args.min_capacity < 1) {
          return { ok: false, error: 'invalid_argument', detail: 'min_capacity must be a positive whole number' };
        }
        return {
          ok: true,
          rooms: env.rooms.filter(function (r) { return r.capacity >= args.min_capacity; })
            .map(function (r) { return { name: r.name, capacity: r.capacity }; })
        };
      },
      check_availability: function (args) {
        if (!args || !known(args.room)) {
          return { ok: false, error: 'unknown_room', detail: 'no such room in the directory' };
        }
        var bad = slotProblem(env, args.slot);
        if (bad) return bad;
        var s = env.availability[args.slot][args.room];
        if (s === 'timeout') return { ok: false, error: 'timeout', detail: 'calendar service did not respond' };
        return { ok: true, room: args.room, slot: args.slot, status: s };
      },
      create_booking_draft: function (args) {
        if (!args || !known(args.room)) {
          return { ok: false, error: 'invalid_argument', detail: 'room and slot are required' };
        }
        var bad = slotProblem(env, args.slot);
        if (bad) return bad;
        return { ok: true, draft_id: 'D-1', room: args.room, slot: args.slot, status: 'draft' };
      }
    };
  }

  function initialState() {
    return { candidates: null, checked: {}, errors: [], selected: null, draft: null };
  }

  function decide(state, goal) {
    if (state.candidates === null) {
      return { choice: 'search_rooms', args: { min_capacity: goal.min_capacity },
        rationale: 'There is no room list yet, so search for rooms that fit the group.' };
    }
    if (state.draft) {
      return { choice: 'stop', args: null, reason: 'goal_met',
        rationale: 'A draft exists. Sending it needs the requester\'s approval, so the run stops here.' };
    }
    if (state.selected) {
      return { choice: 'create_booking_draft', args: { room: state.selected, slot: goal.slot },
        rationale: 'A room is confirmed free for the requested slot, so create the booking draft.' };
    }
    var next = null;
    for (var i = 0; i < state.candidates.length; i++) {
      if (!(state.candidates[i] in state.checked)) { next = state.candidates[i]; break; }
    }
    if (next) {
      var why = state.errors.length > 0
        ? 'The earlier check failed, so that room\'s status is unknown. The rule moves on to the next unchecked room.'
        : 'Check the first room on the list that has not been checked yet, for the requested slot.';
      return { choice: 'check_availability', args: { room: next, slot: goal.slot }, rationale: why };
    }
    return { choice: 'stop', args: null, reason: 'no_room_available',
      rationale: 'Every candidate was checked and none is confirmed free.' };
  }

  function applyResult(state, tool, args, result, goal) {
    var changes = [];
    if (tool === 'search_rooms' && result.ok) {
      state.candidates = result.rooms.map(function (r) { return r.name; });
      changes.push('candidates = [' + state.candidates.join(', ') + ']');
    } else if (tool === 'check_availability') {
      if (result.ok) {
        state.checked[args.room] = result.status;
        changes.push('checked.' + args.room + ' = ' + result.status);
        // Only a result for the requested interval may select a room.
        if (result.status === 'free' && result.slot === goal.slot && state.selected === null) {
          state.selected = args.room;
          changes.push('selected = ' + args.room);
        }
      } else {
        state.checked[args.room] = 'error';
        state.errors.push({ room: args.room, error: result.error });
        changes.push('checked.' + args.room + ' = error');
        changes.push('errors += ' + args.room + ':' + result.error);
      }
    } else if (tool === 'create_booking_draft' && result.ok) {
      state.draft = { id: result.draft_id, room: result.room, slot: result.slot, status: result.status };
      changes.push('draft = ' + result.draft_id + ' for ' + result.room + ', ' + result.slot + ' (' + result.status + ')');
    } else {
      changes.push('no change (tool reported an error)');
    }
    return changes;
  }

  function summarise(tool, r) {
    if (!r.ok) return tool + ' failed: ' + r.error;
    if (tool === 'search_rooms') return r.rooms.length + ' rooms fit: ' + r.rooms.map(function (x) { return x.name; }).join(', ');
    if (tool === 'check_availability') return r.room + ' is ' + r.status + ' for ' + r.slot;
    return 'Draft ' + r.draft_id + ' saved for ' + r.room + ', ' + r.slot + ' (status: ' + r.status + ', not sent)';
  }

  function run(scenario) {
    var env = scenario.environment, goal = scenario.goal, max = scenario.max_steps;
    var tools = makeTools(env), state = initialState(), events = [];
    var obs = { source: 'user_request', summary: goal.text };
    var reason = null, step;
    for (step = 1; ; step++) {
      if (step > max) {
        events.push({ step: step, type: 'stop', reason: 'step_budget_exhausted',
          detail: 'The step budget of ' + max + ' was used up before the goal was met.' });
        reason = 'step_budget_exhausted';
        break;
      }
      events.push({ step: step, type: 'observation', source: obs.source, summary: obs.summary });
      var d = decide(state, goal);
      events.push({ step: step, type: 'decision', choice: d.choice, args: d.args ? clone(d.args) : null,
        rationale: d.rationale, provenance: 'scripted rule, not model inference' });
      if (d.choice === 'stop') {
        events.push({ step: step, type: 'stop', reason: d.reason, detail: d.rationale });
        reason = d.reason;
        break;
      }
      events.push({ step: step, type: 'tool_call', tool: d.choice, args: clone(d.args) });
      var result = tools[d.choice](d.args);
      events.push({ step: step, type: 'tool_result', tool: d.choice, result: clone(result) });
      var changes = applyResult(state, d.choice, d.args, result, goal);
      events.push({ step: step, type: 'state_update', changes: changes, state: clone(state) });
      obs = { source: 'tool_result', summary: summarise(d.choice, result) };
    }
    return {
      scenario_id: scenario.id,
      provenance: 'SIM-A',
      terminated: true,
      termination_reason: reason,
      steps_used: events.filter(function (e) { return e.type === 'observation'; }).length,
      events: events,
      final_state: clone(state)
    };
  }

  function describe(ev) {
    switch (ev.type) {
      case 'observation': return 'Input seen: ' + ev.summary;
      case 'decision':
        return 'Chosen next move: ' + ev.choice + (ev.args ? ' ' + JSON.stringify(ev.args) : '') + '. ' + ev.rationale;
      case 'tool_call': return 'Request sent to ' + ev.tool + ' with ' + JSON.stringify(ev.args);
      case 'tool_result':
        return ev.result.ok ? 'Reply from ' + ev.tool + ': ' + JSON.stringify(ev.result)
          : 'Reply from ' + ev.tool + ': error "' + ev.result.error + '" (' + ev.result.detail + ')';
      case 'state_update': return 'Notes updated: ' + ev.changes.join('; ');
      case 'stop': return 'Run ended: ' + ev.reason;
      default: return '';
    }
  }

  return { run: run, makeTools: makeTools, decide: decide, initialState: initialState,
    describe: describe, slotProblem: slotProblem, applyResult: applyResult, EVENT_ORDER: EVENT_ORDER, ROLE_LABELS: ROLE_LABELS };
});
