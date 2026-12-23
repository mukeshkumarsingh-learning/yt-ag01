# L06 reference walkthrough (reviewer copy - not for learners before the exercise)

| Case | First request | Reply | List after | Repeat same | Look up | Other | Supported next step |
|---|---|---|---|---|---|---|---|
| D1 | create S-1 x10 | no_acknowledgement | 1 line (applied) | 2 S-1 lines | shows 1 line | - | look up, then decide; report unconfirmed |
| D2 | create S-2 x5 | no_acknowledgement (identical to D1) | empty (not applied) | 1 S-2 line | shows 0 lines | - | look up, then decide |
| D3 | update D-1 to 20 | no_acknowledgement | D-1 at 20 | D-1 at 20 (one line) | shows D-1 at 20 | create new: 2 S-1 lines | repeat the same update, or look up |
| D4 | list BX-07 | timeout (scripted, first call) | unchanged (D-1, D-2) | answers: 2 lines | - | create S-3: one S-3 line | one retry, then report unavailable |
| D5 | update D-9 to 10 | not_found | unchanged (D-1) | same error | shows D-1 only | create S-2: one new line | look up for the right id, or ask |
| D6 | list BX-07 | timeout (also on the repeat) | unchanged (D-1,D-2,D-3; D-3 not visible to the assistant) | timeout again, retry limit used | - | create S-3: 2 S-3 lines | report S-3 as unresolved; partial result |

Key moves: D1 and D2 replies are byte-identical; D1 repeat duplicates, D2 repeat does not. D3 shows the contrast with an update that sets a value. D6's hidden S-3 line is shown only after reveal.

SIM-B: for every seed both policies face the same scripted events. P1 (repeat the create once) can leave duplicates and unresolved items. P2 (look up first, one retry on the lookup) never duplicates in these seeds but leaves items unresolved when the lookup also fails. Per-seed values can be recomputed with `tests/test_l06.js` (independent oracle).

Expected outputs: `node tests/test_l06.js` -> 45 passed, 0 failed. `node tests/mutate_l06.js` -> 46/46 detected. Chrome walkthrough -> 34 PASS, 0 FAIL.
