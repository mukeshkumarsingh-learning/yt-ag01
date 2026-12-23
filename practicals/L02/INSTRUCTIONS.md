# L02 · Read a controller trace

**Course:** AI Agents Explained · **Anchor lesson:** Lesson 10 · **Time:** about 30 minutes · **Mode:** A (deterministic simulation)

> Illustrative scripted simulation. Every choice is made by a fixed rule written for this lesson. It is not live AI inference, and no real model is involved. All names and data are fictional.

## What you need
A web browser. No coding, no internet connection, no account, no API key.

## How to start
1. Unzip the folder.
2. Open `index.html` in your browser (double-click it).
3. Keep `engine.js` and `scenario.js` in the same folder as `index.html`.

## What to do
1. **Read the task** at the top: find a room for 6 people on Tuesday 10:00-11:00 and draft a booking.
2. **Step through the run.** Before each reveal, choose what you think the controller will do next. If you choose to check a room, also choose which one. Press *Reveal what happened*.
3. Compare your prediction with the reason shown. There is no score. A wrong prediction is useful: it shows where your picture of the controller differs from the rule it follows.
4. At the end, **name the component** for each of the 23 items in the trace, then press *Show feedback*.
5. Answer the four *Think it through* questions on paper or in your head.

## What to notice
- The same five kinds of item repeat in every step: something is seen, something is chosen, a tool is called, a result returns, and the agent's notes change.
- One lookup fails. Look at what the notes say about that room afterwards, and at what the next choice does.
- The run ends because a stop rule fires, not because the tool ran out of things to do.

## Limits of this exercise
- It shows how a trace is *structured*. It does not show how often real systems fail, or how a real language model would behave.
- The choices come from rules, so the "reason" shown for each choice is a rule description, not a model's thinking.
- One scenario only. Other lessons add variation.
- The calendar has three fictional slots on Tuesday. Statuses for the other two slots exist so you can see that a reply belongs to the slot that was asked about; this run only uses 10:00-11:00.

## Files
| File | Purpose |
|---|---|
| `index.html` | The practical (open this) |
| `engine.js`, `scenario.js` | The simulation and its data (fictional) |
| `scenario.json` | The same data in plain JSON |
| `trace_expected.json` | The reference trace the tests compare against |
| `solutions.md` | Answers. Try the exercise first |
| `tests/test_l02.js` | Verification tests for maintainers (needs Node.js; learners can ignore) |
| `SHA256SUMS.txt` | Checksums of every file |

Licence: not yet assigned. Do not redistribute until a licence is added.
