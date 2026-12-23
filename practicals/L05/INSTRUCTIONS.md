# L05 - Reading tool errors and missing replies

Anchor lesson: Lesson 25. Mode: SIM-A (deterministic scripted simulation). About 30 minutes. No internet, no installs, no account.

## What this is
An offline page. Open `index.html` in any current browser (double-click it). It simulates a tiny fictional community print desk with three operations:

- `find_print_options` - a lookup (read). Changes nothing.
- `save_job_draft` - saves a draft job in a shared job book (write). Prints, sends and pays for nothing.
- `get_job_draft` - looks in the job book by request key (read).

**Provenance.** Every reply is produced by a fixed rule written for this lesson. It is not a real service, not live AI inference and not a recorded model trace. The error names (`missing_argument`, `wrong_type`, `unsupported_option`, `timeout`, `no_acknowledgement`) are our own teaching convention, not a recognised standard. All names and data are fictional.

## What you do
1. Read the task and the three interface cards.
2. For each of six calls, choose what you expect back. "Not sure" is a valid answer. For the two saving calls, also say what the reply alone would let you conclude about the job book.
3. Press *Reveal*. For each call you see the actual reply, the job book afterwards, what the record shows, what it does not show, which next steps it supports and which it does not. There is no score. Feedback only says whether your prediction matched or differed.
4. Work through the four reflection questions. Notes stay in the page and are never saved.
5. *Start again* resets everything.

## The point
A missing acknowledgement is an unresolved question, not an answer. In this fixture two saving calls return the **identical** reply; in one the draft exists, in the other it does not. Only a lookup in the job book separates them. Likewise a timeout on a lookup says nothing about what the catalogue holds, and a successful empty list is a real answer.

## Limits (read before reusing)
- Six fixed cases; the faults are scripted, not random, and a timeout happens once, on the first matching call.
- Not tested: other browsers than headless Chrome, screen readers, touch hardware, print.
- Not a model of real retry policy. The "one retry" for reads is a limit chosen for this lesson.
- Not suitable as evidence of real failure rates or real service behaviour.

## For maintainers
- `l05.js` engine, `scenario.json` / `scenario.js` fixture (the `.js` mirror is checked against the JSON), `index.html` page.
- `node tests/test_l05.js` (logic, semantics, static page preflight), `node tests/mutate_l05.js` (injected bugs), `CHROME_BIN=/usr/bin/google-chrome PAGE=<abs path to index.html> PORT=9300 node tests/browser_l05.js` (real Chrome over CDP).
- Do not fork the L04 files; L05 shares only the visual style.
