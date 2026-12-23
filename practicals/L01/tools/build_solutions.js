'use strict';
// Maintainer tool: regenerates solutions.md from systems.json so the two cannot drift apart.
// Run from the L01 folder:  node tools/build_solutions.js
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const D = JSON.parse(fs.readFileSync(path.join(root, 'systems.json'), 'utf8'));
const cat = (id) => D.categories.find((c) => c.id === id).label;
const word = { yes: 'Yes', no: 'No', either: 'Either answer is defensible' };
function build() {
  let o = '# L01 · Solutions and reference readings\n\nTry the exercise first. These are reference readings with reasons, not an answer key to match: where a system says "either", both answers are defensible and your explanation is what counts.\n\n';
  o += '## Two usages of "agent" used here\n\n- ' + D.definitions.broad + '\n- ' + D.definitions.narrow + '\n\nThese are teaching summaries. The wording of the broad and narrow usages should be checked against sources before recording (see the verification report).\n\n';
  D.systems.forEach((s) => {
    o += '## ' + s.id + ' · ' + s.name + ' (' + s.place + ', fictional)\n\n';
    o += '- **Structure:** ' + s.reference.structure + '. ' + cat(s.reference.structure) + '\n  - ' + s.notes.structure + '\n';
    o += '- **Agent, broad usage:** ' + word[s.reference.broad] + '\n  - ' + s.notes.broad + '\n';
    o += '- **Agent, narrow usage:** ' + word[s.reference.narrow] + '\n  - ' + s.notes.narrow + '\n';
    o += '- **What it can choose / what it can change outside itself:** ' + s.axes.next_step + ' / ' + s.axes.outside + '\n';
    o += '- **Facts the reference reading leans on:** ' + [...new Set([].concat(s.reference.decisive.structure, s.reference.decisive.broad, s.reference.decisive.narrow))].sort().map((id) => s.facts.find((f) => f.id === id).topic).join('; ') + '\n';
    o += '- **What would change the reading:**\n' + s.notes.changes.map((c) => '  - ' + c).join('\n') + '\n';
    o += '- **One possible explanation:** ' + s.notes.sample + '\n\n';
  });
  o += '## Patterns across the six\n\n- **System 4 and System 6** share a structure (a goal-directed loop). They differ in what chooses the next step: a staff-written table, or a language model checked by a controller. The loop pattern does not require a model.\n- **System 5** contains a language model but is a fixed sequence: containing a model does not make a system an agent in the narrow sense.\n- **System 1** has no discretion yet publishes directly; **System 6** has real discretion but can only draft. How much a system can choose and how much it can change outside itself are separate questions, and neither is a standard scale.\n- **Systems 2, 3 and 5** show how the answer depends on the definition in use. Say which definition you are using before arguing about the label.\n';
  return o;
}
if (require.main === module) { fs.writeFileSync(path.join(root, 'solutions.md'), build()); console.log('solutions.md written'); }
module.exports = { build };
