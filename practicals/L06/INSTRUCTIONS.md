# L06 - Bounded retries and duplicate effects

Anchor lesson: Lesson 30. Modes: SIM-A (fixed scripted cases) and SIM-B (seeded scripted variation). Planning estimate: the six SIM-A situations are the core; the optional SIM-B section adds time. Not yet timed with learners. No internet, installs or accounts. Open `index.html` in a current browser.

## What this is
An offline page about a fictional neighbourhood craft group preparing a supply-box draft list (box BX-07, four items, one draft line per item). Three simulated operations:
- `list_box_drafts` (read): lists the lines in the shared list. Changes nothing.
- `create_box_draft` (write): adds a new line each time it succeeds.
- `update_box_draft` (write): sets the quantity on an existing line named by its draft id. Setting the same value again leaves the line unchanged.

**Provenance.** Every reply comes from a fixed rule written for this lesson. It is not a real service, not live AI inference and not a recorded model trace. Error names (`missing_argument`, `wrong_type`, `unsupported_option`, `not_found`, `timeout`, `no_acknowledgement`) are a teaching convention. All names and data are fictional. Nothing is bought, sent or delivered.

## What you do
1. Read the setting and the three interface cards.
2. For each of six situations, choose what you expect back, then the bounded next step you would consider assuming that reply (one of a short list; "Not sure" is always available). Any answer is fine. The reveal may differ from your prediction, which can change the step you would take.
3. Press *Reveal*. For each situation you see the reply, the shared list afterwards (labelled as not visible to the caller), the result of running **your chosen next step** on the same simulation with an explicit "settled" or "still open after that step" statement, and, separately, four lists describing the situation after the first reply and task context only. Those four lists are not updated by your step. Feedback only says matched or differed. There is no score.
4. Think through the reflection questions. Notes stay in the page.
5. Optional SIM-B section: pick a seed and compare two scripted policies against the same scripted events. Look at one seed at a time. A seed is not a sample. The page shows counts for the single chosen seed only, never totals across seeds and never percentages.

## SIM-B policies, exactly
- **P1:** create; if no acknowledgement arrives, create once more. At most two creates and no lookups per item. After a second missing acknowledgement the item is reported unresolved.
- **P2:** create; after a missing acknowledgement, a first lookup phase (up to two reads: the lookup and one retry). Only a confirmed absence allows a second create. After a second missing acknowledgement, a second lookup phase (again up to two reads). **At most two creates and four reads per item, no third create.** The one-retry limit is per lookup phase, not per item. If a lookup phase gets no answer, the item is unresolved. Seeds 1/S-1, 2/S-3, 5/S-3 and 6/S-1 exercise all four reads under P2.
- "Confirmed by reply" means the newly acknowledged line exists; it does not tell the assistant how many lines the item has (P1 can acknowledge a second line while a first exists).

## The point
Repeating a request is not good or bad in itself. Repeating a *create* can add a second line or can add the only line, depending on whether the first request was applied, and the caller cannot tell which from a missing reply. Repeating an *update that sets the same value* leaves one line either way. A lookup can settle the question, if it answers; when the lookup also fails, the honest result is "unresolved". A retry limit prevents indefinite repetition but does not make a repeat appropriate.

## Limits (read before reuse)
- Six fixed situations; scripted faults happen once per matching request (lookups: the stated number of times).
- SIM-B probabilities are lesson choices, not measurements. The generator reads them from `scenario.json` (`drop_probability`, `applied_probability_given_drop`, `lookup_timeout_probability`; all 0.5 as shipped), and tests exercise altered values. For maintainers: a seed fixes each fault by hashing seed, item and attempt number into a small 32-bit generator (`mulberry32`); see `fault()` in `l06.js`. Learners do not need this. Never present SIM-B results as failure rates.
- The retry limit for reads (one retry) is a lesson limit, not a retry policy recommendation.
- Not tested: other browsers than headless Chrome, screen readers, touch hardware, print.

## For maintainers
Files: `l06.js` engine, `scenario.json` and `scenario.js` (mirror, checked), `index.html`, `solutions.md`.
- `node tests/test_l06.js` logic, semantics, independent SIM-B oracle, static preflight.
- `node tests/mutate_l06.js` injected bugs (has a baseline-pass guard).
- `CHROME_BIN` not needed; the driver launches `google-chrome`: `PAGE=<abs path to index.html> PORT=9300 node tests/browser_l06.js`.
Do not fork L05; L06 shares only the visual style.
