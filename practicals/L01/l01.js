/* L01 logic - classify six fictional systems and explain the classification.
 * No scoring anywhere: feedback compares the learner's reading with a reference reading and explains.
 * Works in a browser (window.L01Logic) and in Node (module.exports). No network. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.L01Logic = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var MIN_EXPLANATION = 20;
  var YNU = ['yes', 'no', 'unsure'];
  var REF_VALUES = ['yes', 'no', 'either'];

  function byId(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  // Which of the two definitions give different reference answers for this system?
  function splits(system) {
    return system.reference.broad !== system.reference.narrow;
  }

  // Returns the list of things still missing before feedback may be shown.
  function missing(system, data, ans) {
    var m = [];
    ans = ans || {};
    if (!ans.structure || !byId(data.categories, ans.structure)) m.push('structure');
    if (YNU.indexOf(ans.broad) === -1) m.push('broad');
    if (YNU.indexOf(ans.narrow) === -1) m.push('narrow');
    var ids = Array.isArray(ans.facts) ? ans.facts : [];
    var valid = ids.filter(function (id) { return !!byId(system.facts, id); });
    if (valid.length < 1) m.push('facts');
    if (typeof ans.explanation !== 'string' || ans.explanation.trim().length < MIN_EXPLANATION) m.push('explanation');
    return m;
  }

  function isComplete(system, data, ans) { return missing(system, data, ans).length === 0; }

  function label(data, id) { var c = byId(data.categories, id); return c ? c.label : id; }

  function definitionFeedback(kind, system, ans) {
    var ref = system.reference[kind], mine = ans[kind], note = system.notes[kind];
    var head;
    if (mine === 'unsure') head = 'You were not sure, which is a fair place to start.';
    else if (ref === 'either') head = 'Either answer can be defended here.';
    else if (mine === ref) head = 'Your answer is the same as the reference reading.';
    else head = 'Your answer differs from the reference reading.';
    return { kind: kind, yours: mine, reference: ref, head: head, note: note };
  }

  function buildFeedback(system, data, ans) {
    var gaps = missing(system, data, ans);
    if (gaps.length) throw new Error('incomplete answer: ' + gaps.join(', '));
    var sameStruct = ans.structure === system.reference.structure;
    var structure = {
      yours: label(data, ans.structure), reference: label(data, system.reference.structure),
      head: sameStruct ? 'Your choice is the same as the reference reading.'
        : 'Your choice differs from the reference reading. Compare the facts below before deciding which reading you prefer.',
      note: system.notes.structure
    };
    var ref = system.reference.decisive;
    var refIds = [];
    ['structure', 'broad', 'narrow'].forEach(function (k) {
      (ref[k] || []).forEach(function (id) { if (refIds.indexOf(id) === -1) refIds.push(id); });
    });
    var mine = ans.facts.filter(function (id, i, a) { return !!byId(system.facts, id) && a.indexOf(id) === i; });
    function pick(ids) { return ids.map(function (id) { return byId(system.facts, id); }).filter(Boolean); }
    return {
      system: system.id,
      structure: structure,
      broad: definitionFeedback('broad', system, ans),
      narrow: definitionFeedback('narrow', system, ans),
      factsYouUsed: pick(mine),
      factsAlsoUsedByReference: pick(refIds.filter(function (id) { return mine.indexOf(id) === -1; })),
      readingsSplit: splits(system),
      whatWouldChange: system.changes || system.notes.changes,
      sampleExplanation: system.notes.sample,
      yourExplanation: ans.explanation.trim()
    };
  }

  // Side-by-side rows for the end summary. No marks, counts or totals.
  function summaryRows(data, answers) {
    return data.systems.map(function (s) {
      var a = answers[s.id];
      return {
        id: s.id, name: s.name,
        yourStructure: a ? a.structure : null, refStructure: s.reference.structure,
        yourBroad: a ? a.broad : null, refBroad: s.reference.broad,
        yourNarrow: a ? a.narrow : null, refNarrow: s.reference.narrow,
        nextStep: s.axes.next_step, outside: s.axes.outside, split: splits(s)
      };
    });
  }

  // Maintainer check of the fixture file. Returns a list of problems (empty when sound).
  function validateFixtures(data) {
    var p = [];
    if (!data || !Array.isArray(data.systems)) return ['systems missing'];
    if (data.systems.length !== 6) p.push('expected 6 systems, found ' + data.systems.length);
    var catIds = (data.categories || []).map(function (c) { return c.id; });
    var seenIds = {}, seenNames = {};
    data.systems.forEach(function (s) {
      var t = s.id + ': ';
      if (seenIds[s.id]) p.push(t + 'duplicate id'); seenIds[s.id] = 1;
      if (seenNames[s.name]) p.push(t + 'duplicate name'); seenNames[s.name] = 1;
      if (!Array.isArray(s.facts) || s.facts.length !== 5) p.push(t + 'needs exactly 5 facts');
      var ids = (s.facts || []).map(function (f) { return f.id; });
      var r = s.reference || {};
      if (catIds.indexOf(r.structure) === -1) p.push(t + 'bad reference structure');
      if (REF_VALUES.indexOf(r.broad) === -1) p.push(t + 'bad reference broad');
      if (REF_VALUES.indexOf(r.narrow) === -1) p.push(t + 'bad reference narrow');
      ['structure', 'broad', 'narrow'].forEach(function (k) {
        var d = (r.decisive || {})[k];
        if (!Array.isArray(d) || d.length === 0) p.push(t + 'no decisive facts for ' + k);
        else d.forEach(function (id) { if (ids.indexOf(id) === -1) p.push(t + 'decisive fact ' + id + ' not in facts'); });
        if (!s.notes || typeof s.notes[k] !== 'string' || s.notes[k].length < 40) p.push(t + 'missing note ' + k);
      });
      if (!s.notes || !Array.isArray(s.notes.changes) || s.notes.changes.length < 1) p.push(t + 'missing what-would-change');
      if (!s.notes || typeof s.notes.sample !== 'string' || s.notes.sample.length < 40) p.push(t + 'missing sample explanation');
      if (!s.axes || !s.axes.next_step || !s.axes.outside) p.push(t + 'missing axes description');
    });
    return p;
  }

  return { MIN_EXPLANATION: MIN_EXPLANATION, missing: missing, isComplete: isComplete, buildFeedback: buildFeedback,
    summaryRows: summaryRows, validateFixtures: validateFixtures, splits: splits };
});
