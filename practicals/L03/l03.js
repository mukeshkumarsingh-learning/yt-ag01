/* L03 engine - three scripted plans on one fictional task: fixed plan, fixed plan with an approved fallback,
 * and feedback-driven replanning. Every decision is a fixed rule. SIM-A scenarios are identical on every run.
 * SIM-B (scenario D) uses a seed to vary which scripted lookups time out and the order templates are listed.
 * ILLUSTRATIVE SIMULATION: this is not live AI inference and the seeded variation is not a measured failure rate.
 * Works in a browser (window.L03Engine) and in Node (module.exports). No network. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.L03Engine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var CONTROLLERS = [
    { id: 'fixed', label: 'Fixed plan, no fallback' },
    { id: 'fallback', label: 'Fixed plan with an approved fallback' },
    { id: 'replan', label: 'Feedback-driven replanning' }
  ];
  var READ_TOOLS = ['request_template', 'list_templates', 'get_template_fields'];
  var STOP_REASONS = ['plan_complete', 'goal_met', 'halted_on_error', 'needs_decision', 'step_budget_exhausted'];

  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  function has(list, v) { return list.indexOf(v) !== -1; }
  function subset(a, b) { return a.every(function (x) { return has(b, x); }); }
  function missingFrom(required, fields) { return required.filter(function (x) { return !has(fields, x); }); }

  function mulberry32(a) {
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function scenarioById(data, id) {
    for (var i = 0; i < data.scenarios.length; i++) if (data.scenarios[i].id === id) return data.scenarios[i];
    throw new Error('unknown scenario ' + id);
  }

  // ---------- tools (the simulated world) ----------
  function makeTools(data, scenario, seed) {
    var seeded = scenario.mode === 'SIM-B' && scenario.seeded;
    var faults = mulberry32((seed | 0) >>> 0);
    var order = mulberry32(((seed | 0) ^ 0x9e3779b9) >>> 0);
    function timesOut() {
      if (!seeded) return false;
      return faults() < scenario.seeded.timeout_chance;      // one draw per read attempt
    }
    function tpl(name) {
      for (var i = 0; i < data.templates.length; i++) if (data.templates[i].name === name) return data.templates[i];
      return null;
    }
    function lookup(name) {
      if (typeof name !== 'string' || !tpl(name)) return { ok: false, error: 'unknown_template', detail: 'no such template' };
      if (timesOut()) return { ok: false, error: 'timeout', detail: 'template service did not respond' };
      if (scenario.status[name] !== 'available') return { ok: false, error: 'template_unavailable', detail: 'template exists but cannot be used now' };
      return { ok: true, name: name, fields: tpl(name).fields.slice() };
    }
    return {
      request_template: function (args) { return lookup(args && args.name); },
      get_template_fields: function (args) { return lookup(args && args.name); },
      list_templates: function () {
        if (timesOut()) return { ok: false, error: 'timeout', detail: 'template service did not respond' };
        var list = data.templates.map(function (t) { return { name: t.name, status: scenario.status[t.name] }; });
        if (seeded && scenario.seeded.shuffle_listing) {
          for (var i = list.length - 1; i > 0; i--) {
            var j = Math.floor(order() * (i + 1)); var t = list[i]; list[i] = list[j]; list[j] = t;
          }
        }
        return { ok: true, templates: list };
      },
      fill_details: function (args) {
        var t = args && tpl(args.template);
        if (!t) return { ok: false, error: 'unknown_template', detail: 'no such template' };
        var filled = {}, dropped = [];
        Object.keys(data.task.details).forEach(function (k) {
          if (has(t.fields, k)) filled[k] = data.task.details[k]; else dropped.push(k);
        });
        return { ok: true, template: t.name, filled: filled, dropped: dropped };
      },
      export_draft: function (args) {
        if (!args || !args.template || !args.filled) return { ok: false, error: 'invalid_argument', detail: 'template and filled details are required' };
        return { ok: true, draft_id: 'H-1', template: args.template, fields: Object.keys(args.filled), status: 'draft' };
      }
    };
  }

  // ---------- controllers (all rules; no model) ----------
  function initialState(kind, task) {
    return {
      plan: ['request_template ' + task.requested_template, 'fill_details ' + task.requested_template, 'export_draft ' + task.requested_template],
      plan_version: 1, replans: 0,
      template: null, fields: null, filled: null, dropped: null, draft: null,
      halted: null, fallback_used: false, requested_error: null,
      candidates: null, inspected: {}, rejected: {}, unknown: {}, unavailable: [],
      attempts: {}, selected: null, stop: null, notes: []
    };
  }
  function attemptKey(tool, args) { return tool + ':' + JSON.stringify(args); }

  function decideFixed(state, task, kind) {
    if (state.halted) return stopD('halted_on_error', 'A step failed and this plan has no instruction for that case, so the run ends: ' + state.halted + '.');
    if (kind === 'fallback' && state.requested_error === 'template_unavailable' && !state.fallback_used) {
      state.fallback_used = true;
      return call('request_template', { name: task.approved_alternate },
        'The plan says: if the requested template is unavailable, use the approved alternate ' + task.approved_alternate + '. The plan does not check what fields it has.');
    }
    if (!state.template) return call('request_template', { name: task.requested_template }, 'Plan step 1: request the requested template.');
    if (!state.filled) return call('fill_details', { template: state.template }, 'Plan step 2: fill in the workshop details.');
    if (!state.draft) return call('export_draft', { template: state.template, filled: state.filled }, 'Plan step 3: export a draft.');
    return stopD('plan_complete', 'Every step of the plan has run. This plan has no step that checks the result against the task.');
  }

  function decideReplan(state, task, limits) {
    var req = task.required_fields;
    if (state.stop) return stopD(state.stop.reason, state.stop.detail);
    if (state.draft) return stopD('goal_met', 'A draft exists and every required field was confirmed before it was made.');
    if (state.selected && state.filled) {
      if (!subset(req, Object.keys(state.filled))) return stopD('needs_decision', 'The filled details are missing a required field, so a person must decide.');
      return call('export_draft', { template: state.selected, filled: state.filled }, 'Every required field is filled, so export the draft.');
    }
    if (state.selected) return call('fill_details', { template: state.selected }, 'A template that keeps every required field is chosen, so fill in the details.');
    if (state.candidates === null && state.requested_error === null && state.template === null) {
      return call('request_template', { name: task.requested_template }, 'Start with the original plan: request the requested template.');
    }
    if (state.template) { // requested template came back usable
      if (subset(req, state.fields)) { state.selected = state.template; return decideReplan(state, task, limits); }
      state.requested_error = 'missing_required_fields';
    }
    if (state.candidates === null) {
      if (state.requested_error === 'timeout' && (state.attempts[attemptKey('request_template', { name: task.requested_template })] || 0) <= limits.read_retries
        && !state.requested_gave_up) {
        return call('request_template', { name: task.requested_template }, 'The request timed out, which does not say the template is unavailable. Retry once, within the limit.');
      }
      return call('list_templates', {}, 'The requested template cannot be used, so revise the remaining plan: find out what else exists.');
    }
    for (var i = 0; i < state.candidates.length; i++) {
      var n = state.candidates[i];
      if (state.inspected[n] || state.unknown[n]) continue;
      var k = attemptKey('get_template_fields', { name: n });
      return call('get_template_fields', { name: n },
        (state.attempts[k] ? 'Retry once, within the limit: the last check of ' + n + ' did not answer. ' : '') +
        'Check whether ' + n + ' keeps every required field before choosing it.');
    }
    return stopD('needs_decision', 'No available template keeps every required field. The plan should not quietly drop one, so a person must decide.');
  }

  function call(tool, args, rationale) { return { choice: tool, args: args, rationale: rationale }; }
  function stopD(reason, rationale) { return { choice: 'stop', args: null, reason: reason, rationale: rationale }; }

  function applyResult(kind, state, task, limits, tool, args, result) {
    var ch = [];
    var key = attemptKey(tool, args);
    if (has(READ_TOOLS, tool)) state.attempts[key] = (state.attempts[key] || 0) + 1;
    if (kind !== 'replan') {
      if (tool === 'request_template') {
        if (result.ok) { state.template = result.name; state.fields = result.fields; ch.push('template = ' + result.name); }
        else if (result.error === 'template_unavailable' && kind === 'fallback' && !state.fallback_used && state.requested_error === null) {
          state.requested_error = result.error; ch.push('requested template: ' + result.error + ' (the plan has a fallback for this)');
        } else { state.halted = result.error; ch.push('step failed: ' + result.error); }
      } else if (tool === 'fill_details') {
        if (result.ok) { state.filled = result.filled; state.dropped = result.dropped; ch.push('filled = ' + Object.keys(result.filled).join(', '));
          if (result.dropped.length) ch.push('tool reported dropped: ' + result.dropped.join(', ')); }
        else { state.halted = result.error; ch.push('step failed: ' + result.error); }
      } else if (tool === 'export_draft') {
        if (result.ok) { state.draft = { id: result.draft_id, template: result.template, fields: result.fields, status: result.status }; ch.push('draft = ' + result.draft_id + ' (' + result.status + ')'); }
        else { state.halted = result.error; ch.push('step failed: ' + result.error); }
      }
      return ch;
    }
    // replanning controller
    if (tool === 'request_template') {
      if (result.ok) { state.template = result.name; state.fields = result.fields; ch.push('template = ' + result.name + ' with fields ' + result.fields.join(', ')); }
      else if (result.error === 'timeout') {
        state.requested_error = 'timeout'; ch.push('requested template: timeout (status unknown, not unavailable)');
        if (state.attempts[key] > limits.read_retries) { state.requested_gave_up = true; ch.push('retry limit used; status stays unknown'); }
      } else {
        state.requested_error = result.error; state.unavailable.push(args.name); ch.push('requested template: ' + result.error);
      }
      if (!result.ok && (result.error !== 'timeout' || state.requested_gave_up)) revise(state, ch, limits);
    } else if (tool === 'list_templates') {
      if (result.ok) {
        state.candidates = result.templates.filter(function (t) { return t.status === 'available' && !has(state.unavailable, t.name); }).map(function (t) { return t.name; });
        ch.push('candidates = [' + state.candidates.join(', ') + ']');
      } else if (state.attempts[key] > limits.read_retries) {
        state.stop = { reason: 'needs_decision', detail: 'The template list could not be read within the retry limit, so nothing can be chosen safely.' };
        ch.push('list failed: ' + result.error + '; retry limit used');
      } else ch.push('list failed: ' + result.error + ' (one retry allowed)');
    } else if (tool === 'get_template_fields') {
      var n = args.name;
      if (result.ok) {
        var miss = missingFrom(task.required_fields, result.fields);
        state.inspected[n] = result.fields;
        if (miss.length === 0) { state.selected = n; ch.push(n + ' keeps every required field; selected = ' + n); }
        else { state.rejected[n] = miss; ch.push(n + ' rejected: lacks ' + miss.join(', ')); }
      } else if (result.error === 'timeout' && state.attempts[key] <= limits.read_retries) {
        ch.push(n + ': timeout (status unknown; one retry allowed)');
      } else { state.unknown[n] = result.error; ch.push(n + ': ' + result.error + ' (left out; its fields stay unknown)'); }
    } else if (tool === 'fill_details') {
      if (result.ok) { state.filled = result.filled; state.dropped = result.dropped; ch.push('filled = ' + Object.keys(result.filled).join(', ')); }
      else { state.stop = { reason: 'halted_on_error', detail: 'Filling details failed: ' + result.error + '.' }; ch.push('step failed: ' + result.error); }
    } else if (tool === 'export_draft') {
      if (result.ok) { state.draft = { id: result.draft_id, template: result.template, fields: result.fields, status: result.status }; ch.push('draft = ' + result.draft_id + ' (' + result.status + ')'); }
      else { state.stop = { reason: 'halted_on_error', detail: 'Exporting failed: ' + result.error + '.' }; ch.push('step failed: ' + result.error); }
    }
    return ch;
  }

  function revise(state, ch, limits) {
    state.replans += 1;
    if (state.replans > limits.max_replans) {
      state.stop = { reason: 'needs_decision', detail: 'The plan was already revised the allowed number of times.' };
      ch.push('replan limit reached');
      return;
    }
    state.plan = ['list templates', 'check each candidate\'s fields against the required fields', 'choose one that keeps them all', 'fill details', 'export draft'];
    state.plan_version += 1;
    ch.push('plan revised (version ' + state.plan_version + '): ' + state.plan.join(' > '));
  }

  function summarise(tool, r) {
    if (!r.ok) return tool + ' failed: ' + r.error;
    if (tool === 'request_template' || tool === 'get_template_fields') return r.name + ' has fields ' + r.fields.join(', ');
    if (tool === 'list_templates') return r.templates.map(function (t) { return t.name + ' (' + t.status + ')'; }).join(', ');
    if (tool === 'fill_details') return 'filled ' + Object.keys(r.filled).join(', ') + (r.dropped.length ? '; dropped ' + r.dropped.join(', ') : '; nothing dropped');
    return 'Draft ' + r.draft_id + ' saved (status: ' + r.status + ', not sent or printed)';
  }

  function run(data, scenarioId, kind, seed) {
    if (!has(CONTROLLERS.map(function (c) { return c.id; }), kind)) throw new Error('unknown controller ' + kind);
    var scenario = scenarioById(data, scenarioId), task = data.task, limits = data.limits, max = limits.max_steps;
    var seedUsed = scenario.mode === 'SIM-B' ? (seed | 0) : null;
    var tools = makeTools(data, scenario, seed | 0), state = initialState(kind, task), events = [];
    var obs = { source: 'user_request', summary: task.text }, reason = null, step;
    for (step = 1; ; step++) {
      if (step > max) {
        events.push({ step: step, type: 'stop', reason: 'step_budget_exhausted', detail: 'The step budget of ' + max + ' was used up.' });
        reason = 'step_budget_exhausted'; break;
      }
      events.push({ step: step, type: 'observation', source: obs.source, summary: obs.summary });
      var d = kind === 'replan' ? decideReplan(state, task, limits) : decideFixed(state, task, kind);
      events.push({ step: step, type: 'decision', choice: d.choice, args: d.args ? clone(d.args) : null,
        rationale: d.rationale, provenance: 'scripted rule, not model inference' });
      if (d.choice === 'stop') { events.push({ step: step, type: 'stop', reason: d.reason, detail: d.rationale }); reason = d.reason; break; }
      events.push({ step: step, type: 'tool_call', tool: d.choice, args: clone(d.args) });
      var result = tools[d.choice](clone(d.args));
      events.push({ step: step, type: 'tool_result', tool: d.choice, result: clone(result) });
      var changes = applyResult(kind, state, task, limits, d.choice, d.args, result);
      events.push({ step: step, type: 'state_update', changes: changes, state: clone(state) });
      obs = { source: 'tool_result', summary: summarise(d.choice, result) };
    }
    return { scenario_id: scenarioId, controller: kind, provenance: scenario.mode, seed: seedUsed, terminated: true,
      termination_reason: reason, steps_used: events.filter(function (e) { return e.type === 'observation'; }).length,
      events: events, final_state: clone(state) };
  }

  // ---------- checks applied by the exercise, not by the plan ----------
  function evaluate(trace, data) {
    var req = data.task.required_fields, draft = trace.final_state.draft;
    var droppedReported = [];
    trace.events.forEach(function (e) {
      if (e.type === 'tool_result' && e.tool === 'fill_details' && e.result.ok && e.result.dropped.length) droppedReported = e.result.dropped.slice();
    });
    if (!draft) {
      return { draft: false, missing: [], verdict: 'no_draft', droppedReported: droppedReported };
    }
    var miss = missingFrom(req, draft.fields);
    return { draft: true, missing: miss, verdict: miss.length ? 'draft_missing_required_field' : 'draft_meets_constraints',
      droppedReported: droppedReported };
  }

  // Compare the original plan with what was recorded (YT14 vocabulary).
  function alignPlan(trace, data) {
    var t = data.task.requested_template;
    var plan = [{ tool: 'request_template', args: { name: t } }, { tool: 'fill_details', args: { template: t } }, { tool: 'export_draft', args: { template: t } }];
    var rows = plan.map(function (p) { return { tool: p.tool, args: p.args, status: 'not_run' }; });
    var added = [];
    trace.events.forEach(function (e, i) {
      if (e.type !== 'tool_call') return;
      var res = null;
      for (var j = i + 1; j < trace.events.length; j++) if (trace.events[j].type === 'tool_result') { res = trace.events[j].result; break; }
      var spot = -1;
      for (var k = 0; k < rows.length; k++) if (rows[k].tool === e.tool && (rows[k].status === 'not_run')) { spot = k; break; }
      if (spot === -1) { added.push({ tool: e.tool, args: e.args, why: 'added' }); return; }
      var same = JSON.stringify(Object.keys(e.args).map(function (a) { return e.args[a]; }).filter(function (v) { return typeof v === 'string'; })) ===
        JSON.stringify(Object.keys(rows[spot].args).map(function (a) { return rows[spot].args[a]; }));
      rows[spot].actual = { args: e.args, ok: res ? res.ok : null };
      rows[spot].status = !same ? 'changed' : (res && res.ok ? 'done_as_planned' : 'failed');
    });
    return { rows: rows, added: added };
  }

  function describe(ev) {
    switch (ev.type) {
      case 'observation': return 'Input seen: ' + ev.summary;
      case 'decision': return 'Chosen next move: ' + ev.choice + (ev.args ? ' ' + JSON.stringify(ev.args) : '') + '. ' + ev.rationale;
      case 'tool_call': return 'Request sent to ' + ev.tool + ' with ' + JSON.stringify(ev.args);
      case 'tool_result': return ev.result.ok ? 'Reply from ' + ev.tool + ': ' + JSON.stringify(ev.result)
        : 'Reply from ' + ev.tool + ': error "' + ev.result.error + '" (' + ev.result.detail + ')';
      case 'state_update': return 'Notes updated: ' + ev.changes.join('; ');
      case 'stop': return 'Run ended: ' + ev.reason;
      default: return '';
    }
  }

  var STOP_TEXT = {
    plan_complete: 'The plan finished. It has no step that checks the result against the task.',
    goal_met: 'The goal was confirmed as met before the run ended.',
    halted_on_error: 'Stopped: a step failed and the plan had no instruction for that case.',
    needs_decision: 'Stopped to ask a person to decide, because no safe choice was available.',
    step_budget_exhausted: 'Stopped: the step budget was used up.'
  };
  var VERDICT_TEXT = {
    draft_meets_constraints: 'The draft includes every required field.',
    draft_missing_required_field: 'A draft exists, but a required field is missing from it.',
    no_draft: 'No draft was made.'
  };
  var PREDICTION_FOR = { with_note: 'draft_meets_constraints', without_note: 'draft_missing_required_field', no_draft: 'no_draft' };
  // Neutral wording; there is no right or wrong, only matched or differed.
  function compareToPrediction(prediction, verdict) {
    if (prediction === 'unsure') return 'You were not sure, which is a fair starting point.';
    return PREDICTION_FOR[prediction] === verdict ? 'Your prediction matched what happened.' : 'Your prediction differed from what happened.';
  }
  var STATUS_TEXT = { done_as_planned: 'done as planned', failed: 'tried, failed', changed: 'run with different arguments', not_run: 'not run' };

  return { STOP_TEXT: STOP_TEXT, VERDICT_TEXT: VERDICT_TEXT, STATUS_TEXT: STATUS_TEXT, compareToPrediction: compareToPrediction, run: run, evaluate: evaluate, alignPlan: alignPlan, describe: describe, makeTools: makeTools, decideReplan: decideReplan,
    mulberry32: mulberry32, scenarioById: scenarioById, CONTROLLERS: CONTROLLERS, STOP_REASONS: STOP_REASONS, READ_TOOLS: READ_TOOLS };
});
