/* L06 - Bounded retries and duplicate effects. Original fictional simulation.
 * SIM-A: fixed scripted cases. SIM-B: seeded scripted variation (reproducible; NOT a failure rate).
 * Not a real service, not live AI inference. Error names are a teaching convention. No network, no clock, no unseeded randomness.
 * Works in a browser (window.L06Engine) and in Node (module.exports). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.L06Engine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function isText(v) { return typeof v === 'string'; }
  function blank(v) { return v === undefined || v === null || (typeof v === 'string' && v.trim() === ''); }
  function sortKeys(o) { var r = {}; Object.keys(o || {}).sort().forEach(function (k) { r[k] = o[k]; }); return r; }
  function sig(tool, args) { return tool + ' ' + JSON.stringify(sortKeys(args)); }
  function fail(error, detail) { return { ok: false, error: error, detail: detail }; }
  var REPLY_OPTIONS = ['ok', 'not_found', 'rejected', 'no_reply', 'unsure'];
  var REPLY_TEXT = { ok: 'A successful reply', rejected: 'An error saying the request was incomplete or not accepted', not_found: 'An error saying the named draft was not found',
    no_reply: 'An error saying no reply arrived (timeout or no acknowledgement)', unsure: 'Not sure' };

  function createWorld(data, caseObj) {
    var book = clone(caseObj.setup.book), max = 0;
    book.forEach(function (d) { var n = +d.draft_id.slice(2); if (n > max) max = n; });
    return { book: book, nextId: max + 1, dropsUsed: {}, timeoutsLeft: caseObj.faults.read_timeouts, drops: clone(caseObj.faults.ack_drops) };
  }

  function makeTools(data, world) {
    var cat = data.catalogue, boxRe = new RegExp(data.box_key_pattern), idRe = new RegExp(data.draft_id_pattern);
    var itemIds = cat.items.map(function (i) { return i.item_id; });
    function obj(a) { return (a !== null && typeof a === 'object' && !Array.isArray(a)) ? a : {}; }
    function iface(n) { return data.interfaces.filter(function (i) { return i.name === n; })[0]; }
    function pre(name, args) {
      var f = iface(name), names = f.args.map(function (a) { return a.name; });
      var extra = Object.keys(args).filter(function (k) { return names.indexOf(k) === -1; });
      if (extra.length) return fail('unsupported_option', 'unknown argument: ' + extra[0]);
      for (var i = 0; i < f.args.length; i++) if (f.args[i].required && blank(args[f.args[i].name])) return fail('missing_argument', '"' + f.args[i].name + '" is required');
      return null;
    }
    function wholeQty(q) { return typeof q === 'number' && isFinite(q) && Math.floor(q) === q; }
    function dropFor(tool, args) {
      var s = sig(tool, args);
      for (var i = 0; i < world.drops.length; i++) {
        var d = world.drops[i];
        if (sig(d.tool, d.args) === s && (world.dropsUsed[i] || 0) < d.times) { world.dropsUsed[i] = (world.dropsUsed[i] || 0) + 1; return d; }
      }
      return null;
    }
    function list_box_drafts(raw) {
      var a = obj(raw), p = pre('list_box_drafts', a); if (p) return p;
      if (!isText(a.box_key)) return fail('wrong_type', '"box_key" must be text');
      if (!boxRe.test(a.box_key)) return fail('unsupported_option', '"box_key" has an unsupported format');
      if (world.timeoutsLeft > 0) { world.timeoutsLeft -= 1; return fail('timeout', 'the shared list did not respond'); }
      var drafts = world.book.filter(function (d) { return d.box_key === a.box_key; }).map(clone);
      return { ok: true, drafts: drafts, count: drafts.length };
    }
    function create_box_draft(raw) {
      var a = obj(raw), p = pre('create_box_draft', a); if (p) return p;
      if (!isText(a.box_key)) return fail('wrong_type', '"box_key" must be text');
      if (!isText(a.item_id)) return fail('wrong_type', '"item_id" must be text');
      if (!wholeQty(a.quantity)) return fail('wrong_type', '"quantity" must be a whole number');
      if (!boxRe.test(a.box_key)) return fail('unsupported_option', '"box_key" has an unsupported format');
      if (itemIds.indexOf(a.item_id) === -1) return fail('unsupported_option', '"item_id" is not an accepted value');
      if (cat.quantities.indexOf(a.quantity) === -1) return fail('unsupported_option', '"quantity" is not an accepted value');
      var drop = dropFor('create_box_draft', a);
      var line = { draft_id: 'D-' + world.nextId, box_key: a.box_key, item_id: a.item_id, quantity: a.quantity, status: 'draft' };
      if (!drop || drop.applied) { world.book.push(line); world.nextId += 1; }
      if (drop) return fail('no_acknowledgement', 'the shared list sent no confirmation');
      return { ok: true, draft_id: line.draft_id, box_key: line.box_key, item_id: line.item_id, quantity: line.quantity, status: 'draft' };
    }
    function update_box_draft(raw) {
      var a = obj(raw), p = pre('update_box_draft', a); if (p) return p;
      if (!isText(a.draft_id)) return fail('wrong_type', '"draft_id" must be text');
      if (!wholeQty(a.quantity)) return fail('wrong_type', '"quantity" must be a whole number');
      if (!idRe.test(a.draft_id)) return fail('unsupported_option', '"draft_id" has an unsupported format');
      if (cat.quantities.indexOf(a.quantity) === -1) return fail('unsupported_option', '"quantity" is not an accepted value');
      var line = world.book.filter(function (d) { return d.draft_id === a.draft_id; })[0];
      if (!line) return fail('not_found', 'no draft line has this draft_id');
      var drop = dropFor('update_box_draft', a);
      if (!drop || drop.applied) line.quantity = a.quantity;
      if (drop) return fail('no_acknowledgement', 'the shared list sent no confirmation');
      return { ok: true, draft_id: line.draft_id, box_key: line.box_key, item_id: line.item_id, quantity: line.quantity, status: 'draft' };
    }
    return { list_box_drafts: list_box_drafts, create_box_draft: create_box_draft, update_box_draft: update_box_draft };
  }

  function classify(r) {
    if (r.ok) return 'ok';
    if (r.error === 'timeout' || r.error === 'no_acknowledgement') return 'no_reply';
    if (r.error === 'not_found') return 'not_found';
    return 'rejected';
  }
  function bookLines(world) { return world.book.map(function (d) { return d.draft_id + ' ' + d.item_id + ' x' + d.quantity; }); }
  function itemCounts(world) { var c = {}; world.book.forEach(function (d) { c[d.item_id] = (c[d.item_id] || 0) + 1; }); return c; }
  function getCase(data, id) { var c = data.cases.filter(function (x) { return x.id === id; })[0]; if (!c) throw new Error('unknown case ' + id); return c; }

  // Run the fixed first call, then the chosen decision, each on a fresh world.
  function runCase(data, caseId, decisionKey) {
    var c = getCase(data, caseId), world = createWorld(data, c), tools = makeTools(data, world), events = [], step = 1;
    function call(tool, args, label) {
      var reply = tools[tool](clone(args));
      events.push({ step: step, type: 'tool_call', tool: tool, args: clone(args), label: label });
      events.push({ step: step, type: 'tool_result', tool: tool, result: clone(reply) });
      events.push({ step: step, type: 'state_update', job_list: bookLines(world), note: 'shared list as it stands (not visible to the caller)' });
      step += 1; return reply;
    }
    var before = bookLines(world);
    var first = call(c.call.tool, c.call.args, 'The call in this case');
    var afterFirst = bookLines(world), out = { case_id: caseId, provenance: 'SIM-A', call: clone(c.call), reply: clone(first), outcome: classify(first), book_before: before, book_after_call: afterFirst, decision: null };
    if (decisionKey !== undefined && decisionKey !== null) {
      if (decisionKey === 'unsure') { out.decision = { key: 'unsure', performed: false, replies: [], note: 'You left the next step open. No further request is made in this view.' }; }
      else {
        var dec = c.decisions.filter(function (d) { return d.key === decisionKey; })[0];
        if (!dec) throw new Error('decision not offered in this case: ' + decisionKey);
        var replies = [];
        if (dec.action) {
          var r = call(dec.action.tool, dec.action.args, 'Your chosen next step');
          replies.push(clone(r));
          // bounded read retry: a lookup chosen as the next step may be retried once if it timed out
          if (dec.action.tool === 'list_box_drafts' && !r.ok && r.error === 'timeout' && dec.key === 'look_up') { replies.push(clone(call(dec.action.tool, dec.action.args, 'The one allowed retry of a lookup'))); }
        }
        out.decision = { key: dec.key, performed: !!dec.action, replies: replies, note: data.reference[caseId].notes[dec.key] };
      }
    }
    events.push({ step: step, type: 'stop', reason: 'case_complete' });
    out.events = events; out.book_final = bookLines(world); out.item_counts = itemCounts(world);
    out.calls = events.filter(function (e) { return e.type === 'tool_call'; }).length;
    return out;
  }

  function feedback(data, caseId, prediction) {
    if (REPLY_OPTIONS.indexOf(prediction) === -1) throw new Error('unknown prediction');
    var r = runCase(data, caseId);
    return 'You predicted: ' + REPLY_TEXT[prediction] + '. This fixture returned: ' + REPLY_TEXT[r.outcome] + '. ' +
      (prediction === 'unsure' ? 'You left this open; compare the reply with the interface.' : prediction === r.outcome ? 'Your prediction matched.' : 'Your prediction differed.');
  }

  // ---------- SIM-B: seeded scripted variation ----------
  function mulberry32(a) { return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function fault(seed, itemIdx, attempt, cfg) {
    cfg = cfg || { drop_probability: 0.5, applied_probability_given_drop: 0.5 };
    var r = mulberry32(seed * 7919 + itemIdx * 104729 + attempt * 1299709), u1 = r(), u2 = r();
    return { drop: u1 < cfg.drop_probability, applied: u2 < cfg.applied_probability_given_drop };
  }
  function simB(data, seed, policyId) {
    var cfg = data.simb;
    if (cfg.policies.map(function (p) { return p.id; }).indexOf(policyId) === -1) throw new Error('unknown policy');
    if (cfg.seeds.indexOf(seed) === -1) throw new Error('seed outside the offered list');
    var book = [], nextId = 1, rows = [], creates = 0, reads = 0;
    function create(itemIdx, attempt) {
      creates += 1; var f = fault(seed, itemIdx, attempt, cfg), id = 'D-' + nextId;
      if (!f.drop || f.applied) { book.push({ draft_id: id, item_id: cfg.items[itemIdx - 1] }); nextId += 1; }
      return f.drop ? { ok: false, error: 'no_acknowledgement' } : { ok: true, draft_id: id };
    }
    var lookups = {};
    function lookTimeout(idx, ln) { return mulberry32(seed * 7919 + idx * 104729 + ln * 15485863 + 7)() < cfg.lookup_timeout_probability; }
    function look(idx, item, log) {
      for (var t = 0; t < 2; t++) {
        lookups[idx] = (lookups[idx] || 0) + 1; reads += 1;
        if (!lookTimeout(idx, lookups[idx])) { var c = count(item); log.push('look up the list' + (t ? ' (the one retry)' : '') + ': ' + c + ' line(s) for ' + item); return c; }
        log.push('look up the list' + (t ? ' (the one retry)' : '') + ': timeout');
      }
      return null;
    }
    function count(item) { return book.filter(function (d) { return d.item_id === item; }).length; }
    cfg.items.forEach(function (item, k) {
      creates = 0; reads = 0; var idx = k + 1, log = [], believed, r1 = create(idx, 1);
      log.push('create ' + item + ' (attempt 1): ' + (r1.ok ? 'acknowledged ' + r1.draft_id : 'no acknowledgement'));
      if (r1.ok) believed = 'confirmed by reply';
      else if (policyId === 'P1') {
        var r2 = create(idx, 2); log.push('create ' + item + ' (attempt 2): ' + (r2.ok ? 'acknowledged ' + r2.draft_id : 'no acknowledgement'));
        believed = r2.ok ? 'confirmed by reply' : 'unresolved';
      } else {
        var n1 = look(idx, item, log);
        if (n1 === null) believed = 'unresolved';
        else if (n1 > 0) believed = 'confirmed by lookup';
        else {
          var r3 = create(idx, 2); log.push('create ' + item + ' (attempt 2): ' + (r3.ok ? 'acknowledged ' + r3.draft_id : 'no acknowledgement'));
          if (r3.ok) believed = 'confirmed by reply';
          else { var n2 = look(idx, item, log); believed = n2 === null ? 'unresolved' : (n2 > 0 ? 'confirmed by lookup' : 'reported as not created'); }
        }
      }
      rows.push({ item: item, believed: believed, actual_lines: count(item), creates: creates, reads: reads, log: log });
    });
    return { seed: seed, policy: policyId, provenance: 'SIM-B scripted variation', rows: rows,
      summary: { items_with_more_than_one_line: rows.filter(function (r) { return r.actual_lines > 1; }).length, unresolved_items: rows.filter(function (r) { return r.believed === 'unresolved'; }).length, items_with_no_line: rows.filter(function (r) { return r.actual_lines === 0; }).length } };
  }

  function describe(ev) {
    if (ev.type === 'tool_call') return 'Request to ' + ev.tool + ' with ' + JSON.stringify(ev.args);
    if (ev.type === 'tool_result') return ev.result.ok ? 'Reply from ' + ev.tool + ': ' + JSON.stringify(ev.result) : 'Reply from ' + ev.tool + ': error "' + ev.result.error + '" (' + ev.result.detail + ')';
    if (ev.type === 'state_update') return 'Shared list: ' + (ev.job_list.length ? ev.job_list.join('; ') : 'empty') + ' - ' + ev.note;
    return 'Case finished';
  }
  return { createWorld: createWorld, makeTools: makeTools, runCase: runCase, classify: classify, feedback: feedback, simB: simB, fault: fault, describe: describe, REPLY_OPTIONS: REPLY_OPTIONS, REPLY_TEXT: REPLY_TEXT };
});
