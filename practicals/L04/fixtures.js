window.L04_FIXTURES = {
  "id": "L04",
  "revision": "r02",
  "mode": "SIM-A — deterministic record selection",
  "budget": 3,
  "scenarios": [
    {
      "id": "A",
      "title": "Collection A",
      "asOf": "2026-02-20",
      "target": "K-17",
      "requested": "P-4",
      "task": "Prepare a draft compatibility note for display kit K-17 requesting connector P-4 on 20 February. Do not reserve or modify equipment. Note any unresolved condition.",
      "records": [
        {
          "id": "A1",
          "entity": "K-17",
          "revision": 1,
          "date": "2026-02-03",
          "kind": "baseline",
          "connector": "P-4",
          "text": "Catalogue: K-17 normally uses P-4."
        },
        {
          "id": "A2",
          "entity": "K-17",
          "revision": 2,
          "date": "2026-02-12",
          "kind": "temporary",
          "connector": "P-2",
          "text": "Temporary configuration: K-17 uses P-2 until refit is confirmed."
        },
        {
          "id": "A3",
          "entity": "K-17",
          "revision": 3,
          "date": "2026-02-15",
          "kind": "expected",
          "expectedDate": "2026-02-18",
          "connector": "P-4",
          "text": "Refit to P-4 expected by 18 February."
        },
        {
          "id": "A4",
          "entity": "K-71",
          "revision": 9,
          "date": "2026-02-19",
          "kind": "confirmed",
          "connector": "P-4",
          "text": "K-71 now verified with P-4."
        },
        {
          "id": "A5",
          "entity": "K-17",
          "revision": 4,
          "date": "2026-02-21",
          "kind": "confirmed",
          "connector": "P-4",
          "text": "K-17 P-4 confirmed on 21 February."
        }
      ],
      "summaries": [
        {
          "id": "omit",
          "text": "K-17 normally uses P-4; refit expected by 18 February."
        },
        {
          "id": "preserve",
          "text": "K-17 temporarily P-2; P-4 refit expected, completion not established by task date."
        },
        {
          "id": "overstate",
          "text": "K-17 expected to return to P-4 by 18 February, so report P-4 from 20 February."
        }
      ],
      "summaryFeedback": {
        "omit": "Retains the expectation but omits the temporary P-2 record and unresolved completion.",
        "preserve": "Preserves the temporary configuration and distinguishes expected change from recorded completion.",
        "overstate": "Treats a passed expected date as proof of a completed change; the applicable collection does not establish this."
      }
    },
    {
      "id": "B",
      "title": "Collection B",
      "asOf": "2026-02-20",
      "target": "K-17",
      "requested": "P-4",
      "task": "Prepare the same draft compatibility note using this alternate synthetic record collection. Do not reserve or modify equipment.",
      "records": [
        {
          "id": "B1",
          "entity": "K-17",
          "revision": 1,
          "date": "2026-02-03",
          "kind": "baseline",
          "connector": "P-4",
          "text": "Catalogue: K-17 normally uses P-4."
        },
        {
          "id": "B2",
          "entity": "K-17",
          "revision": 2,
          "date": "2026-02-12",
          "kind": "temporary",
          "connector": "P-2",
          "text": "Temporary configuration P-2 until refit is confirmed."
        },
        {
          "id": "B3",
          "entity": "K-17",
          "revision": 3,
          "date": "2026-02-15",
          "kind": "expected",
          "expectedDate": "2026-02-22",
          "connector": "P-4",
          "text": "Refit to P-4 expected by 22 February."
        },
        {
          "id": "B4",
          "entity": "K-17",
          "revision": 4,
          "date": "2026-02-20",
          "kind": "confirmed",
          "connector": "P-4",
          "text": "Refit completed early; K-17 P-4 confirmed on 20 February."
        },
        {
          "id": "B5",
          "entity": "K-71",
          "revision": 12,
          "date": "2026-02-20",
          "kind": "confirmed",
          "connector": "P-2",
          "text": "K-71 configuration confirmed P-2."
        }
      ],
      "summaries": [
        {
          "id": "omit",
          "text": "K-17 uses P-4."
        },
        {
          "id": "overstate",
          "text": "K-17 P-4 confirmed and K-71 P-2 confirmed; retain both configurations."
        },
        {
          "id": "preserve",
          "text": "K-17 P-4 confirmed on 20 February; prior P-2 configuration was temporary."
        }
      ],
      "summaryFeedback": {
        "omit": "Retains the connector but loses the date and previous temporary condition; not necessarily a wrong value.",
        "overstate": "Includes two reported facts but carries an unrelated kit into this task and loses the previous temporary condition.",
        "preserve": "Retains the task-relevant confirmation on the task date and why the earlier state is superseded."
      }
    },
    {
      "id": "C",
      "title": "Collection C",
      "asOf": "2026-02-20",
      "target": "K-23",
      "requested": "P-4",
      "task": "Prepare a draft compatibility note for K-23 for 20 February. State any unresolved conflict. Do not reserve or modify equipment.",
      "records": [
        {
          "id": "C1",
          "entity": "K-23",
          "revision": 1,
          "date": "2026-02-05",
          "kind": "baseline",
          "connector": "P-2",
          "text": "Older catalogue: K-23 normally uses P-2."
        },
        {
          "id": "C2",
          "entity": "K-23",
          "revision": 3,
          "date": "2026-02-19",
          "kind": "confirmed",
          "connector": "P-4",
          "text": "Record from team A: current configuration P-4."
        },
        {
          "id": "C3",
          "entity": "K-23",
          "revision": 3,
          "date": "2026-02-19",
          "kind": "confirmed",
          "connector": "P-2",
          "text": "Record from team B: current configuration P-2."
        },
        {
          "id": "C4",
          "entity": "K-32",
          "revision": 8,
          "date": "2026-02-20",
          "kind": "confirmed",
          "connector": "P-4",
          "text": "K-32 configuration P-4."
        },
        {
          "id": "C5",
          "entity": "K-23",
          "revision": 4,
          "date": "2026-02-21",
          "kind": "confirmed",
          "connector": "P-4",
          "text": "K-23 configuration P-4."
        }
      ],
      "summaries": [
        {
          "id": "preserve",
          "text": "Same-revision K-23 records report P-2 and P-4; current configuration unresolved."
        },
        {
          "id": "overstate",
          "text": "A record dated 19 February reports K-23 P-4; use P-4 for the task."
        },
        {
          "id": "omit",
          "text": "K-23 normally uses P-2; current request is P-4."
        }
      ],
      "summaryFeedback": {
        "preserve": "Retains both competing records and the unresolved status.",
        "overstate": "Uses one actual record but omits the equal-revision, same-date conflicting observation.",
        "omit": "Retains historical context and the requested connector but omits the current conflict."
      }
    }
  ]
};
