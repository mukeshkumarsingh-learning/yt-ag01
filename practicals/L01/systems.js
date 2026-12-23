window.L01_DATA = {
  "id": "L01",
  "revision": "r01",
  "provenance": "SIM-A (fixtures only: descriptions of fictional systems, nothing is executed)",
  "categories": [
    {
      "id": "A",
      "label": "A fixed sequence: the same steps in the same order every run"
    },
    {
      "id": "B",
      "label": "Branching rules: every branch and retry is written in advance, and the path depends on what comes back"
    },
    {
      "id": "C",
      "label": "A repeating sense-and-react loop: the same rule applied again and again, with no task to finish"
    },
    {
      "id": "D",
      "label": "A goal-directed loop: what has been found so far steers which step comes next, within limits and stop rules"
    },
    {
      "id": "E",
      "label": "None of these fits well"
    }
  ],
  "definitions": {
    "broad": "Broad usage: an agent is something that senses an environment and acts in it, so even a simple rule-driven controller can count.",
    "narrow": "Narrow usage: an agent is a system in which a language model dynamically directs its own process and tool use, rather than following steps fixed in advance."
  },
  "systems": [
    {
      "id": "S1",
      "name": "Morning Bulletin",
      "place": "Pinewood Community Centre",
      "intro": "A community centre refreshes its notice page with the same daily bulletin.",
      "facts": [
        {
          "id": "k1",
          "topic": "What chooses the next step",
          "text": "Nothing chooses: the same three steps run in the same order every time (fill the template, publish the page, write a log line)."
        },
        {
          "id": "k2",
          "topic": "What it can see",
          "text": "Only the clock and a saved set of three fixed sections."
        },
        {
          "id": "k3",
          "topic": "What it can change outside itself",
          "text": "Publishes the page, with no approval step."
        },
        {
          "id": "k4",
          "topic": "What ends a run",
          "text": "The run ends after the log line is written."
        },
        {
          "id": "k5",
          "topic": "Other limits",
          "text": "No retries, no branches, no questions."
        }
      ],
      "reference": {
        "structure": "A",
        "broad": "either",
        "narrow": "no",
        "decisive": {
          "structure": [
            "k1",
            "k5"
          ],
          "broad": [
            "k2",
            "k3"
          ],
          "narrow": [
            "k1"
          ]
        }
      },
      "notes": {
        "structure": "Every run is identical, so this is a fixed sequence. Nothing found along the way changes what happens next.",
        "broad": "Broad usage centres on a system that senses and acts in an environment. This one senses almost nothing (a clock) and acts in one fixed way. Calling it an agent is possible but stretches the idea, so both answers can be defended; what matters is that you can say why.",
        "narrow": "Under the narrower usage a language model directs the process and tool use. There is no model here and no direction at all, so the answer is no.",
        "changes": [
          "If it chose which sections to show from incoming requests, the structure would change (D) and so would the risk.",
          "If it skipped publishing when a section was empty, it would become branching rules (B), still not a goal-directed loop."
        ],
        "sample": "I picked a fixed sequence because the facts say nothing is chosen and nothing is checked. I do not call it an agent in the narrow sense because there is no model and no discretion. Note it still publishes with no approval: low discretion does not mean low impact."
      },
      "axes": {
        "next_step": "None: fixed order",
        "outside": "Publishes a page directly"
      }
    },
    {
      "id": "S2",
      "name": "Class Sign-Up",
      "place": "Kiln Street Pottery Studio",
      "intro": "A studio's sign-up form handles a request to join an evening class.",
      "facts": [
        {
          "id": "k1",
          "topic": "What chooses the next step",
          "text": "Staff wrote every branch in advance: if the class is full, add the person to a waiting list and stop; if the payment link has not been paid, send the payment link again and stop; otherwise confirm the place."
        },
        {
          "id": "k2",
          "topic": "What it can see",
          "text": "The class roster and the payment service's reply."
        },
        {
          "id": "k3",
          "topic": "What it can change outside itself",
          "text": "Confirms places and adds waiting-list entries directly."
        },
        {
          "id": "k4",
          "topic": "What ends a run",
          "text": "A place is confirmed, the payment link is sent again, a waiting-list entry is added, or staff are alerted."
        },
        {
          "id": "k5",
          "topic": "Other limits",
          "text": "If the payment service does not reply, it retries up to 3 times and then alerts staff."
        }
      ],
      "reference": {
        "structure": "B",
        "broad": "either",
        "narrow": "no",
        "decisive": {
          "structure": [
            "k1",
            "k5"
          ],
          "broad": [
            "k2",
            "k3"
          ],
          "narrow": [
            "k1"
          ]
        }
      },
      "notes": {
        "structure": "The path depends on what comes back, but every possible path, including the retry limit, was written in advance. That is branching rules. Branching and retrying alone do not make a system goal-directed in the sense of option D.",
        "broad": "It reads information and changes records, so a broad reading can include it. But it never chooses between alternatives that staff did not already spell out. Both answers are defensible; the explanation matters more than the label.",
        "narrow": "No model decides anything. The fixed branches decide, so this is a workflow in the narrower sense.",
        "changes": [
          "If a model could choose between offering another class, asking the person a question, or holding the place, the facts would move toward D.",
          "If it also had a rule to try a second payment service when the first fails, it would be a rule-driven version of D."
        ],
        "sample": "All the paths, including the 3 retries, were written in advance, so it is branching rules. It reacts to results, but it never picks among options that were not already listed, so I would not call it an agent in the narrow sense."
      },
      "axes": {
        "next_step": "Fixed branches written in advance",
        "outside": "Confirms places directly"
      }
    },
    {
      "id": "S3",
      "name": "Greenhouse Fan Controller",
      "place": "Fernhill Nursery",
      "intro": "A nursery uses a small controller to keep one greenhouse from overheating.",
      "facts": [
        {
          "id": "k1",
          "topic": "What chooses the next step",
          "text": "One fixed rule: above 28 degrees C switch the fan on, below 24 switch it off, otherwise leave it as it is."
        },
        {
          "id": "k2",
          "topic": "What it can see",
          "text": "One temperature sensor, read every minute, and the fan's current state."
        },
        {
          "id": "k3",
          "topic": "What it can change outside itself",
          "text": "Switches one fan on or off, directly."
        },
        {
          "id": "k4",
          "topic": "What ends a run",
          "text": "Nothing ends it: it keeps running until staff turn it off. There is no task that can be finished."
        },
        {
          "id": "k5",
          "topic": "Other limits",
          "text": "No model, no questions, no other actions available."
        }
      ],
      "reference": {
        "structure": "C",
        "broad": "yes",
        "narrow": "no",
        "decisive": {
          "structure": [
            "k4",
            "k1"
          ],
          "broad": [
            "k2",
            "k3"
          ],
          "narrow": [
            "k1",
            "k5"
          ]
        }
      },
      "notes": {
        "structure": "The same rule is applied over and over to fresh readings, and there is no task to finish. That is a repeating sense-and-react loop.",
        "broad": "Broad accounts describe an agent as something with sensors and actuators interacting with an environment, and this does exactly that. A simple sense-and-act loop is the kind of case that wide usage is designed to include, so yes is the better-supported reading.",
        "narrow": "There is no language model and the single rule makes every choice, so under the narrow usage the answer is no.",
        "changes": [
          "If staff gave it a goal such as keeping several greenhouses within range and let it choose among several actions using what it has learned so far, the structure would move toward D.",
          "If a language model chose which action to take each minute, the narrow answer would change."
        ],
        "sample": "It senses and acts again and again with no end, so it is a sense-and-react loop. By the broad idea of acting in an environment it counts. It uses no language model and no choice, so not in the narrow sense. The label depends on which definition is in use."
      },
      "axes": {
        "next_step": "One fixed rule",
        "outside": "Switches a fan directly"
      }
    },
    {
      "id": "S4",
      "name": "Part Finder",
      "place": "Cogwheel Cycle Co-op",
      "intro": "A bicycle co-op helps a customer find a shop that has a requested part available.",
      "facts": [
        {
          "id": "k1",
          "topic": "What chooses the next step",
          "text": "A selection table written by staff picks which of three supplier lists to query next, using results so far (for example, skip one that already timed out; try the second supplier if the first shows the part as sold out)."
        },
        {
          "id": "k2",
          "topic": "What it can see",
          "text": "The customer's request and the results of earlier queries in this run."
        },
        {
          "id": "k3",
          "topic": "What it can change outside itself",
          "text": "Nothing: it can only read. It cannot hold a part or change a record."
        },
        {
          "id": "k4",
          "topic": "What ends a run",
          "text": "A part is found, all three supplier lists have been tried, the customer does not answer a question, or 6 steps are used."
        },
        {
          "id": "k5",
          "topic": "Other limits",
          "text": "If a part number fits more than one model year, it asks the customer which one. No language model is involved."
        }
      ],
      "reference": {
        "structure": "D",
        "broad": "yes",
        "narrow": "no",
        "decisive": {
          "structure": [
            "k1",
            "k2",
            "k4"
          ],
          "broad": [
            "k1",
            "k2"
          ],
          "narrow": [
            "k1",
            "k5"
          ]
        }
      },
      "notes": {
        "structure": "What has been found so far steers which step comes next, toward a goal, with a step limit and several stop rules. That is a goal-directed loop, even though the selection table is simple.",
        "broad": "It senses results and chooses among actions toward a goal, which is the heart of the broad usage. Yes is the better-supported reading.",
        "narrow": "The choices come from a fixed table, not from a language model, so under the narrow usage the answer is no. This shows that the loop pattern does not require a model.",
        "changes": [
          "If a language model proposed the next supplier list instead of the table (compare System 6), the narrow answer would change and the structure would stay D.",
          "If the table always queried the three lists in a fixed order regardless of results, it would become a fixed sequence (A)."
        ],
        "sample": "Results steer the next query toward a goal and there are stop rules, so it is a goal-directed loop. It is an agent in the broad sense. A table, not a model, makes the choices, so not in the narrow sense. It is also safe by design because it can only read."
      },
      "axes": {
        "next_step": "Fixed selection rule that reads results",
        "outside": "None: read-only"
      }
    },
    {
      "id": "S5",
      "name": "Weekly Report Writer",
      "place": "Tern Bay Cooperative",
      "intro": "A cooperative produces a short weekly summary of its sales for the committee.",
      "facts": [
        {
          "id": "k1",
          "topic": "What chooses the next step",
          "text": "The program's code fixes the order: pull five numbers from the sales sheet, ask a language model to write a two-paragraph summary from them, save the draft."
        },
        {
          "id": "k2",
          "topic": "What it can see",
          "text": "The five numbers and a summary template. The model sees only those."
        },
        {
          "id": "k3",
          "topic": "What it can change outside itself",
          "text": "Saves a draft document. Nothing is sent and nothing is ordered."
        },
        {
          "id": "k4",
          "topic": "What ends a run",
          "text": "The run ends after the draft is saved."
        },
        {
          "id": "k5",
          "topic": "Other limits",
          "text": "The model does not choose steps, tools or order. A person reads the draft before it is shared."
        }
      ],
      "reference": {
        "structure": "A",
        "broad": "either",
        "narrow": "no",
        "decisive": {
          "structure": [
            "k1",
            "k5"
          ],
          "broad": [
            "k2",
            "k3"
          ],
          "narrow": [
            "k1",
            "k5"
          ]
        }
      },
      "notes": {
        "structure": "The order is the same every run and the code, not the model, sets it. The model writes text inside one step. That makes it a fixed sequence that happens to contain a model.",
        "broad": "It reads data and produces a draft but chooses nothing about what to do next. A broad reading could stretch to include it; many people would not. Both answers are defensible when explained.",
        "narrow": "Under the narrow usage the model must direct the process and tool use. Here the code directs the process and the model only fills in text, so the answer is no.",
        "changes": [
          "If the model could decide to fetch more numbers, ask the committee a question, or stop early, the structure would move toward D and the narrow answer would change.",
          "If the draft were emailed to the committee automatically, the system would still be a fixed sequence, but its reach outside itself would be larger."
        ],
        "sample": "The code fixes the order and the model only writes text inside one step, so this is a fixed sequence that contains a model. Containing a model does not make it an agent in the narrow sense, because the model does not direct anything."
      },
      "axes": {
        "next_step": "None: fixed order (model writes text only)",
        "outside": "Saves a draft only"
      }
    },
    {
      "id": "S6",
      "name": "Roster Assistant",
      "place": "Millbrook Swim Club",
      "intro": "A swim club fills four coaching slots for Saturday's session.",
      "facts": [
        {
          "id": "k1",
          "topic": "What chooses the next step",
          "text": "At each step a language model proposes the next operation from three allowed ones (read volunteer availability, read qualification records, create a draft roster entry). The controller rejects any proposal that is not on the list or lacks its arguments."
        },
        {
          "id": "k2",
          "topic": "What it can see",
          "text": "The results of the earlier operations in this run."
        },
        {
          "id": "k3",
          "topic": "What it can change outside itself",
          "text": "Creates draft roster entries only. A person must approve a draft before anyone is told."
        },
        {
          "id": "k4",
          "topic": "What ends a run",
          "text": "All four slots have a draft entry, 8 steps have been used, or the model proposes to stop."
        },
        {
          "id": "k5",
          "topic": "Other limits",
          "text": "Only the three operations exist. Every proposal and result is recorded."
        }
      ],
      "reference": {
        "structure": "D",
        "broad": "yes",
        "narrow": "yes",
        "decisive": {
          "structure": [
            "k1",
            "k2",
            "k4"
          ],
          "broad": [
            "k1",
            "k2"
          ],
          "narrow": [
            "k1"
          ]
        }
      },
      "notes": {
        "structure": "Results so far steer which operation comes next, toward a goal, with a step limit and stop rules. That is a goal-directed loop. The controller's checks are the limits around it.",
        "broad": "It senses results and chooses among actions toward a goal, so yes under the broad usage.",
        "narrow": "A language model proposes the next step and the tool use, within a controller's limits. That matches the narrow usage, so yes. The limits do not remove the discretion; they bound it.",
        "changes": [
          "If the model only wrote text and code picked the operations (compare System 5), the narrow answer would change.",
          "If it could notify volunteers without a person approving, the discretion would be the same but the permission to change things outside would be much larger."
        ],
        "sample": "A model chooses the next operation from results and the run stops on rules, so it is a goal-directed loop and an agent in both senses. It is bounded: three operations, 8 steps, and drafts need a person's approval."
      },
      "axes": {
        "next_step": "Model proposes; controller checks",
        "outside": "Drafts only; a person approves"
      }
    }
  ]
};
