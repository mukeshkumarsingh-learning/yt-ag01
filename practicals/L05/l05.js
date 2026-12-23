/* L05 - Reading tool errors and missing replies. Original fictional simulation (SIM-A, deterministic).
 * Three simulated tools; every reply is produced by fixed rules. This is not a real service, not live AI
 * inference, and its error names are teaching conventions. No network, no clock, no randomness.
 * Works in a browser (window.L05Engine) and in Node (module.exports). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.L05Engine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var ERRORS = ['missing_argument', 'wrong_type', 'unsupported_option', 'timeout', 'no_acknowledgement'];
  var OUTCOMES = ['matches', 'empty', 'missing_argument', 'unsupported_option', 'no_reply', 'saved'];
  var OUTCOME_TEXT = {
    matches: 'A successful reply with one or more matches',
    empty: 'A successful reply with an empty list',
    missing_argument: 'An error saying a required argument is missing',
    unsupported_option: 'An error saying an option is not supported',
    no_reply: 'An error saying no reply arrived (timeout or no acknowledgement)',
    saved: 'A confirmation that a draft was saved',
    unsure: 'Not sure'
  };
  var BOOK_TEXT = {
    saved: 'A draft was saved',
    not_saved: 'No draft was saved',
    undetermined: 'The reply alone does not say',
    unsure: 'Not sure'
  };

  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function isText(v) { return typeof v === 'string'; }
  function isBlank(v) { return v === undefined || v === null || (typeof v === 'string' && v.trim() === ''); }
  function sameArgs(a, b) { return JSON.stringify(sortKeys(a)) === JSON.stringify(sortKeys(b)); }
  function sortKeys(o) { var r = {}; Object.keys(o || {}).sort().forEach(function (k) { r[k] = o[k]; }); return r; }
  function fail(error, detail) { return { ok: false, error: error, detail: detail }; }

  // ---------- the simulated world ----------
  function createWorld(data) {
    return { book: clone(data.initial_book), nextId: data.initial_book.length + 1, timeoutsUsed: [] };
  }

  function allowedArgs(iface, args) {
    var names = iface.args.map(function (a) { return a.name; });
    var extra = Object.keys(args).filter(function (k) { return names.indexOf(k) === -1; });
    return extra.length ? fail('unsupported_option', 'unknown argument: ' + extra[0]) : null;
  }

  function checkRequired(iface, args) {
    for (var i = 0; i < iface.args.length; i++) {
      var a = iface.args[i];
      if (a.required && isBlank(args[a.name])) return fail('missing_argument', '"' + a.name + '" is required');
    }
    return null;
  }

  function makeTools(data, world) {
    var cat = data.catalogue, pat = new RegExp(data.request_key_pattern);
    function iface(name) { return data.interfaces.filter(function (i) { return i.name === name; })[0]; }
    function normalise(args) { return (args !== null && typeof args === 'object' && !Array.isArray(args)) ? args : {}; }
    function keyProblem(args) {
      if (!isText(args.request_key)) return fail('wrong_type', '"request_key" must be text');
      if (!pat.test(args.request_key)) return fail('unsupported_option', '"request_key" has an unsupported format');
      return null;
    }

    function find_print_options(raw) {
      var args = normalise(raw), f = iface('find_print_options'), p;
      if ((p = allowedArgs(f, args))) return p;
      if ((p = checkRequired(f, args))) return p;
      if (!isText(args.item)) return fail('wrong_type', '"item" must be text');
      if (has(args, 'paper') && !isBlank(args.paper) && !isText(args.paper)) return fail('wrong_type', '"paper" must be text');
      if (cat.items.indexOf(args.item) === -1) return fail('unsupported_option', '"item" is not an accepted value');
      var paper = isBlank(args.paper) ? null : args.paper;
      if (paper !== null && cat.papers.indexOf(paper) === -1) return fail('unsupported_option', '"paper" is not an accepted value');
      for (var i = 0; i < data.faults.read_timeouts.length; i++) {
        var t = data.faults.read_timeouts[i];
        if (t.tool === 'find_print_options' && sameArgs(t.args, args) && world.timeoutsUsed.indexOf(i) === -1) {
          world.timeoutsUsed.push(i);
          return fail('timeout', 'the catalogue service did not respond');
        }
      }
      var matches = cat.options.filter(function (o) { return o.item === args.item && (paper === null || o.paper === paper); })
        .map(function (o) { return { option_id: o.option_id, item: o.item, paper: o.paper }; });
      return { ok: true, matches: matches, count: matches.length };
    }

    function save_job_draft(raw) {
      var args = normalise(raw), f = iface('save_job_draft'), p;
      if ((p = allowedArgs(f, args))) return p;
      if ((p = checkRequired(f, args))) return p;
      if ((p = keyProblem(args))) return p;
      if (!isText(args.option_id)) return fail('wrong_type', '"option_id" must be text');
      if (typeof args.quantity !== 'number' || !isFinite(args.quantity) || Math.floor(args.quantity) !== args.quantity) return fail('wrong_type', '"quantity" must be a whole number');
      var opt = cat.options.filter(function (o) { return o.option_id === args.option_id; })[0];
      if (!opt) return fail('unsupported_option', '"option_id" is not an accepted value');
      if (cat.quantities.indexOf(args.quantity) === -1) return fail('unsupported_option', '"quantity" is not an accepted value');
      var drop = data.faults.write_ack_drops.filter(function (d) { return d.request_key === args.request_key; })[0];
      var draft = { draft_id: 'D-' + world.nextId, request_key: args.request_key, option_id: args.option_id, quantity: args.quantity, status: 'draft' };
      if (!drop || drop.write_applied) { world.book.push(draft); world.nextId += 1; }
      if (drop) return fail('no_acknowledgement', 'the job book sent no confirmation');
      return { ok: true, draft_id: draft.draft_id, request_key: draft.request_key, option_id: draft.option_id, quantity: draft.quantity, status: 'draft' };
    }

    function get_job_draft(raw) {
      var args = normalise(raw), f = iface('get_job_draft'), p;
      if ((p = allowedArgs(f, args))) return p;
      if ((p = checkRequired(f, args))) return p;
      if ((p = keyProblem(args))) return p;
      var drafts = world.book.filter(function (d) { return d.request_key === args.request_key; }).map(clone);
      return { ok: true, drafts: drafts, count: drafts.length };
    }
    return { find_print_options: find_print_options, save_job_draft: save_job_draft, get_job_draft: get_job_draft };
  }

  // ---------- classification used for prediction feedback ----------
  function classify(reply) {
    if (reply.ok) {
      if (has(reply, 'draft_id')) return 'saved';
      return reply.count > 0 ? 'matches' : 'empty';
    }
    if (reply.error === 'timeout' || reply.error === 'no_acknowledgement') return 'no_reply';
    if (reply.error === 'missing_argument') return 'missing_argument';
    return 'unsupported_option';
  }

  function bookSummary(world) { return world.book.map(function (d) { return d.draft_id + ' (' + d.request_key + ', ' + d.option_id + ', ' + d.quantity + ')'; }); }

  // ---------- run one case on a fresh world ----------
  function runCase(data, caseId) {
    var c = data.cases.filter(function (x) { return x.id === caseId; })[0];
    if (!c) throw new Error('unknown case ' + caseId);
    var world = createWorld(data), tools = makeTools(data, world), events = [], step = 1;
    var before = bookSummary(world);
    function doCall(tool, args, label) {
      var reply = tools[tool](clone(args));
      events.push({ step: step, type: 'tool_call', tool: tool, args: clone(args), label: label || null });
      events.push({ step: step, type: 'tool_result', tool: tool, result: clone(reply) });
      events.push({ step: step, type: 'state_update', job_book: bookSummary(world), note: tool === 'save_job_draft' ? 'job book as it stands (not visible to the caller)' : 'job book unchanged by a lookup' });
      step += 1; return reply;
    }
    var reply = doCall(c.call.tool, c.call.args, 'The call in this case');
    var afterFirst = bookSummary(world);
    var followups = c.followups.map(function (f) {
      var r = doCall(f.tool, f.args, f.label); return { label: f.label, tool: f.tool, args: clone(f.args), reply: clone(r), outcome: classify(r) };
    });
    events.push({ step: step, type: 'stop', reason: 'case_complete' });
    var isWrite = c.call.tool === 'save_job_draft';
    return { case_id: caseId, provenance: 'SIM-A', call: clone(c.call), reply: clone(reply), outcome: classify(reply),
      book_before: before, book_after_call: afterFirst, book_final: bookSummary(world),
      expected_book_answer: (isWrite && !reply.ok && reply.error === 'no_acknowledgement') ? 'undetermined' : (isWrite ? 'saved' : null),
      followups: followups, events: events };
  }

  function expectedAnswers(data, caseId) {
    var r = runCase(data, caseId);
    return { outcome: r.outcome, book: r.expected_book_answer };
  }

  // Neutral wording only: matched / differed. There is no score.
  function feedback(data, caseId, prediction, bookPrediction) {
    var e = expectedAnswers(data, caseId), lines = [];
    if (!has(OUTCOME_TEXT, prediction)) throw new Error('unknown prediction');
    lines.push('You predicted: ' + OUTCOME_TEXT[prediction] + '. This fixture returned: ' + OUTCOME_TEXT[e.outcome] + '. ' +
      (prediction === 'unsure' ? 'You left this open; compare the reply with the interface.' :
        prediction === e.outcome ? 'Your prediction matched.' : 'Your prediction differed.'));
    if (e.book !== null) {
      if (!has(BOOK_TEXT, bookPrediction)) throw new Error('unknown book prediction');
      lines.push('From the reply alone, you said: ' + BOOK_TEXT[bookPrediction] + '. What the reply supports: ' + BOOK_TEXT[e.book === 'undetermined' ? 'undetermined' : e.book] + '. ' +
        (bookPrediction === 'unsure' ? 'You left this open.' : bookPrediction === e.book ? 'Your answer matched.' : 'Your answer differed.'));
    }
    return lines;
  }

  function describe(ev) {
    if (ev.type === 'tool_call') return 'Request sent to ' + ev.tool + ' with ' + JSON.stringify(ev.args);
    if (ev.type === 'tool_result') return ev.result.ok ? 'Reply from ' + ev.tool + ': ' + JSON.stringify(ev.result) : 'Reply from ' + ev.tool + ': error "' + ev.result.error + '" (' + ev.result.detail + ')';
    if (ev.type === 'state_update') return 'Job book: ' + (ev.job_book.length ? ev.job_book.join('; ') : 'empty') + ' - ' + ev.note;
    return 'Case finished';
  }

  return { createWorld: createWorld, makeTools: makeTools, runCase: runCase, classify: classify, feedback: feedback, expectedAnswers: expectedAnswers,
    describe: describe, ERRORS: ERRORS, OUTCOMES: OUTCOMES, OUTCOME_TEXT: OUTCOME_TEXT, BOOK_TEXT: BOOK_TEXT };
});
