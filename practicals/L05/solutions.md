# L05 reference walkthrough (instructor / reviewer copy - do not give to learners before the exercise)

| Call | Request | Reply | Job book after | Supported next step | Not supported |
|---|---|---|---|---|---|
| K1 | find_print_options notepad, gloss | ok, empty list | unchanged | Report none found; look at other papers | Calling the service broken; inventing an option |
| K2 | find_print_options, paper matt (item missing) | error missing_argument ("item") | unchanged | Repair the call or ask | Repeating the same call; guessing |
| K3 | save_job_draft R-31, PC-MATT, 100 | error no_acknowledgement | **1 draft (D-1)** | get_job_draft R-31, then decide; report unconfirmed | Treating silence as "not saved" or as "saved" |
| K4 | find_print_options bookmark, recycled | error timeout (scripted, first call only) | unchanged | One retry (read; limit 1); retry returns 1 match | Concluding no such option; unlimited retries |
| K5 | find_print_options postcard, velvet | error unsupported_option ("paper") | unchanged | Use an accepted paper from the interface | Inventing an id; retrying velvet |
| K6 | save_job_draft R-32, BM-MATT, 50 | error no_acknowledgement (identical to K3) | **empty** | get_job_draft R-32, then decide | Assuming K3's outcome applies |

Key teaching move: K3 and K6 replies are byte-identical; lookups return count 1 and count 0.

Reflection pointers (not model answers): the reply alone settled the job book only for lookups and rejected calls; the two write cases need `get_job_draft`; an empty list and a timeout both look like "nothing found" but only the first is an answer; stopping to report is the best step wherever the next safe action needs information the record does not hold.

Expected outputs: `node tests/test_l05.js` -> 36 passed, 0 failed. `node tests/mutate_l05.js` -> 29/29 mutations detected. Browser walkthrough -> 31 PASS, 0 FAIL (headless Chrome, 2026-12-20).
