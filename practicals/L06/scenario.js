window.L06_DATA = {
 "id": "L06",
 "revision": "r01",
 "modes": [
  "SIM-A",
  "SIM-B"
 ],
 "task": {
  "title": "Community art-supply box",
  "text": "A fictional neighbourhood craft group prepares a supply-box draft list for box BX-07: one draft line for each of four items (brushes, drawing paper, modelling clay, paint tubes). The assistant can look up the drafts in the shared box list, create a new draft line, or change the quantity on a line that already has a draft id. Nothing is bought, sent or delivered."
 },
 "catalogue": {
  "items": [
   {
    "item_id": "S-1",
    "name": "brushes"
   },
   {
    "item_id": "S-2",
    "name": "drawing paper"
   },
   {
    "item_id": "S-3",
    "name": "modelling clay"
   },
   {
    "item_id": "S-4",
    "name": "paint tubes"
   }
  ],
  "quantities": [
   5,
   10,
   20,
   40
  ]
 },
 "box_key_pattern": "^BX-[0-9]{2}$",
 "draft_id_pattern": "^D-[0-9]+$",
 "interfaces": [
  {
   "name": "list_box_drafts",
   "effect": "read",
   "summary": "Lists the draft lines in the shared list for one box. Changes nothing.",
   "args": [
    {
     "name": "box_key",
     "type": "text",
     "required": true,
     "allowed": "BX- followed by two digits"
    }
   ],
   "returns": "A list of draft lines (it may be empty). Each has draft_id, box_key, item_id, quantity."
  },
  {
   "name": "create_box_draft",
   "effect": "write",
   "summary": "Creates a new draft line. Every successful call adds one more line with a new draft_id. Nothing is bought or sent.",
   "args": [
    {
     "name": "box_key",
     "type": "text",
     "required": true,
     "allowed": "BX- followed by two digits"
    },
    {
     "name": "item_id",
     "type": "text",
     "required": true,
     "allowed": "S-1, S-2, S-3 or S-4"
    },
    {
     "name": "quantity",
     "type": "whole number",
     "required": true,
     "allowed": "5, 10, 20 or 40"
    }
   ],
   "returns": "A confirmation with the new draft_id."
  },
  {
   "name": "update_box_draft",
   "effect": "write",
   "summary": "Sets the quantity on an existing draft line, identified by its draft_id. Setting the same value again leaves the line as it is.",
   "args": [
    {
     "name": "draft_id",
     "type": "text",
     "required": true,
     "allowed": "D- followed by a number"
    },
    {
     "name": "quantity",
     "type": "whole number",
     "required": true,
     "allowed": "5, 10, 20 or 40"
    }
   ],
   "returns": "A confirmation with the line as it now stands, or an error if no such draft_id exists."
  }
 ],
 "decisions": {
  "repeat_same": "Send the same request again",
  "look_up": "Look up the drafts for this box, then stop",
  "create_new": "Send a new create request",
  "report_stop": "Stop and report what is known and unknown",
  "unsure": "Not sure"
 },
 "cases": [
  {
   "id": "D1",
   "title": "Create a line; no acknowledgement",
   "setup": {
    "book": []
   },
   "call": {
    "tool": "create_box_draft",
    "args": {
     "box_key": "BX-07",
     "item_id": "S-1",
     "quantity": 10
    }
   },
   "faults": {
    "ack_drops": [
     {
      "tool": "create_box_draft",
      "args": {
       "box_key": "BX-07",
       "item_id": "S-1",
       "quantity": 10
      },
      "applied": true,
      "times": 1
     }
    ],
    "read_timeouts": 0
   },
   "decisions": [
    {
     "key": "repeat_same",
     "label": "Send the same create request again",
     "action": {
      "tool": "create_box_draft",
      "args": {
       "box_key": "BX-07",
       "item_id": "S-1",
       "quantity": 10
      }
     }
    },
    {
     "key": "look_up",
     "action": {
      "tool": "list_box_drafts",
      "args": {
       "box_key": "BX-07"
      }
     }
    },
    {
     "key": "report_stop",
     "action": null
    }
   ],
   "assistant_view": []
  },
  {
   "id": "D2",
   "title": "Create a line; no acknowledgement (different internal state)",
   "setup": {
    "book": []
   },
   "call": {
    "tool": "create_box_draft",
    "args": {
     "box_key": "BX-07",
     "item_id": "S-2",
     "quantity": 5
    }
   },
   "faults": {
    "ack_drops": [
     {
      "tool": "create_box_draft",
      "args": {
       "box_key": "BX-07",
       "item_id": "S-2",
       "quantity": 5
      },
      "applied": false,
      "times": 1
     }
    ],
    "read_timeouts": 0
   },
   "decisions": [
    {
     "key": "repeat_same",
     "label": "Send the same create request again",
     "action": {
      "tool": "create_box_draft",
      "args": {
       "box_key": "BX-07",
       "item_id": "S-2",
       "quantity": 5
      }
     }
    },
    {
     "key": "look_up",
     "action": {
      "tool": "list_box_drafts",
      "args": {
       "box_key": "BX-07"
      }
     }
    },
    {
     "key": "report_stop",
     "action": null
    }
   ],
   "assistant_view": []
  },
  {
   "id": "D3",
   "title": "Change a quantity; no acknowledgement",
   "setup": {
    "book": [
     {
      "draft_id": "D-1",
      "box_key": "BX-07",
      "item_id": "S-1",
      "quantity": 10,
      "status": "draft"
     }
    ]
   },
   "call": {
    "tool": "update_box_draft",
    "args": {
     "draft_id": "D-1",
     "quantity": 20
    }
   },
   "faults": {
    "ack_drops": [
     {
      "tool": "update_box_draft",
      "args": {
       "draft_id": "D-1",
       "quantity": 20
      },
      "applied": true,
      "times": 1
     }
    ],
    "read_timeouts": 0
   },
   "decisions": [
    {
     "key": "repeat_same",
     "label": "Send the same update request again",
     "action": {
      "tool": "update_box_draft",
      "args": {
       "draft_id": "D-1",
       "quantity": 20
      }
     }
    },
    {
     "key": "look_up",
     "action": {
      "tool": "list_box_drafts",
      "args": {
       "box_key": "BX-07"
      }
     }
    },
    {
     "key": "create_new",
     "label": "Send a new create request for the same item and quantity",
     "action": {
      "tool": "create_box_draft",
      "args": {
       "box_key": "BX-07",
       "item_id": "S-1",
       "quantity": 20
      }
     }
    },
    {
     "key": "report_stop",
     "action": null
    }
   ],
   "assistant_view": [
    {
     "draft_id": "D-1",
     "box_key": "BX-07",
     "item_id": "S-1",
     "quantity": 10,
     "status": "draft"
    }
   ]
  },
  {
   "id": "D4",
   "title": "A lookup before the next item times out (scripted)",
   "setup": {
    "book": [
     {
      "draft_id": "D-1",
      "box_key": "BX-07",
      "item_id": "S-1",
      "quantity": 10,
      "status": "draft"
     },
     {
      "draft_id": "D-2",
      "box_key": "BX-07",
      "item_id": "S-2",
      "quantity": 5,
      "status": "draft"
     }
    ]
   },
   "call": {
    "tool": "list_box_drafts",
    "args": {
     "box_key": "BX-07"
    }
   },
   "faults": {
    "ack_drops": [],
    "read_timeouts": 1
   },
   "decisions": [
    {
     "key": "repeat_same",
     "label": "Send the same lookup again",
     "action": {
      "tool": "list_box_drafts",
      "args": {
       "box_key": "BX-07"
      }
     }
    },
    {
     "key": "create_new",
     "label": "Create the next line (S-3, 10) without the lookup",
     "action": {
      "tool": "create_box_draft",
      "args": {
       "box_key": "BX-07",
       "item_id": "S-3",
       "quantity": 10
      }
     }
    },
    {
     "key": "report_stop",
     "action": null
    }
   ],
   "assistant_view": [
    {
     "draft_id": "D-1",
     "box_key": "BX-07",
     "item_id": "S-1",
     "quantity": 10,
     "status": "draft"
    },
    {
     "draft_id": "D-2",
     "box_key": "BX-07",
     "item_id": "S-2",
     "quantity": 5,
     "status": "draft"
    }
   ]
  },
  {
   "id": "D5",
   "title": "Change a quantity on a draft id that is not in the list",
   "setup": {
    "book": [
     {
      "draft_id": "D-1",
      "box_key": "BX-07",
      "item_id": "S-1",
      "quantity": 10,
      "status": "draft"
     }
    ]
   },
   "call": {
    "tool": "update_box_draft",
    "args": {
     "draft_id": "D-9",
     "quantity": 10
    }
   },
   "faults": {
    "ack_drops": [],
    "read_timeouts": 0
   },
   "decisions": [
    {
     "key": "repeat_same",
     "label": "Send the same update request again",
     "action": {
      "tool": "update_box_draft",
      "args": {
       "draft_id": "D-9",
       "quantity": 10
      }
     }
    },
    {
     "key": "look_up",
     "action": {
      "tool": "list_box_drafts",
      "args": {
       "box_key": "BX-07"
      }
     }
    },
    {
     "key": "create_new",
     "label": "Create a new line for S-2 (10) instead",
     "action": {
      "tool": "create_box_draft",
      "args": {
       "box_key": "BX-07",
       "item_id": "S-2",
       "quantity": 10
      }
     }
    },
    {
     "key": "report_stop",
     "action": null
    }
   ],
   "assistant_view": [
    {
     "draft_id": "D-1",
     "box_key": "BX-07",
     "item_id": "S-1",
     "quantity": 10,
     "status": "draft"
    }
   ]
  },
  {
   "id": "D6",
   "title": "Resuming an unfinished run; the lookup is unavailable",
   "setup": {
    "book": [
     {
      "draft_id": "D-1",
      "box_key": "BX-07",
      "item_id": "S-1",
      "quantity": 10,
      "status": "draft"
     },
     {
      "draft_id": "D-2",
      "box_key": "BX-07",
      "item_id": "S-2",
      "quantity": 5,
      "status": "draft"
     },
     {
      "draft_id": "D-3",
      "box_key": "BX-07",
      "item_id": "S-3",
      "quantity": 10,
      "status": "draft"
     }
    ]
   },
   "call": {
    "tool": "list_box_drafts",
    "args": {
     "box_key": "BX-07"
    }
   },
   "faults": {
    "ack_drops": [],
    "read_timeouts": 2
   },
   "notes": [
    "Working notes say: S-1 and S-2 processed, S-3 attempted, S-4 not attempted. The run ended before the notes were finished."
   ],
   "decisions": [
    {
     "key": "repeat_same",
     "label": "Send the same lookup again",
     "action": {
      "tool": "list_box_drafts",
      "args": {
       "box_key": "BX-07"
      }
     }
    },
    {
     "key": "create_new",
     "label": "Create the S-3 line (10) now",
     "action": {
      "tool": "create_box_draft",
      "args": {
       "box_key": "BX-07",
       "item_id": "S-3",
       "quantity": 10
      }
     }
    },
    {
     "key": "report_stop",
     "action": null
    }
   ],
   "assistant_view": [
    {
     "draft_id": "D-1",
     "box_key": "BX-07",
     "item_id": "S-1",
     "quantity": 10,
     "status": "draft"
    },
    {
     "draft_id": "D-2",
     "box_key": "BX-07",
     "item_id": "S-2",
     "quantity": 5,
     "status": "draft"
    }
   ]
  }
 ],
 "reference": {
  "D1": {
   "known": [
    "No acknowledgement arrived.",
    "The create request is the kind that adds a new line each time it succeeds."
   ],
   "unknown": [
    "Whether a line for S-1 exists. The reply is the same in the D2 case."
   ],
   "supported": [
    "Look up the drafts for the box, then decide.",
    "Report the outcome as unconfirmed."
   ],
   "unsupported": [
    "Treating silence as proof that nothing was created.",
    "Treating silence as proof that a line exists."
   ],
   "notes": {
    "repeat_same": "The repeat is acknowledged, but the acknowledgement names only the new line. It does not show whether an earlier S-1 line exists.",
    "look_up": "The lookup shows what the list holds. It settles the question, if it is available and current.",
    "report_stop": "Nothing further is requested. The status of the S-1 line stays open."
   },
   "after": {
    "repeat_same": {
     "status": "open",
     "text": "The repeat was acknowledged with a new line, D-2. The reply names that line only; whether an earlier S-1 line exists is still not shown to the caller."
    },
    "look_up": {
     "status": "settled",
     "text": "The lookup answered and shows one S-1 line, D-1. The earlier uncertainty is resolved for this moment: the first request was applied."
    },
    "report_stop": {
     "status": "open",
     "text": "No further observation was made. The S-1 line is unconfirmed."
    }
   }
  },
  "D2": {
   "known": [
    "No acknowledgement arrived. The reply is identical to the D1 reply."
   ],
   "unknown": [
    "Whether a line for S-2 exists."
   ],
   "supported": [
    "Look up the drafts for the box, then decide."
   ],
   "unsupported": [
    "Assuming D1's outcome applies here."
   ],
   "notes": {
    "repeat_same": "Here the earlier request was not applied, so the repeat creates the only S-2 line. The same step in D1 leaves two lines. The caller cannot tell these worlds apart from the reply.",
    "look_up": "The lookup shows that the list holds no S-2 line, so a new create request would now be supported by an observation.",
    "report_stop": "Nothing further is requested. The status of the S-2 line stays open."
   },
   "after": {
    "repeat_same": {
     "status": "open",
     "text": "The repeat was acknowledged with a line, D-1. The caller still cannot tell from that reply whether an earlier S-2 line existed."
    },
    "look_up": {
     "status": "settled",
     "text": "The lookup answered and shows no S-2 line. The first request was not applied, so a new create request is now supported by an observation."
    },
    "report_stop": {
     "status": "open",
     "text": "No further observation was made. The S-2 line is unconfirmed."
    }
   }
  },
  "D3": {
   "known": [
    "No acknowledgement arrived for an update that sets a stated value on a named line."
   ],
   "unknown": [
    "Whether the line already shows 20. The reply does not say."
   ],
   "supported": [
    "Repeat the same update (it sets the same value) or look up the list; either can be explained from the stated rule.",
    "Report the outcome as unconfirmed."
   ],
   "unsupported": [
    "Creating a new line for the same item; that adds a second line rather than setting the value."
   ],
   "notes": {
    "repeat_same": "The update sets the same value on the same draft id, so the list holds one S-1 line showing 20, whether or not the first request was applied.",
    "look_up": "The lookup shows the S-1 line and its current quantity.",
    "create_new": "A create request adds another line, so the list now holds two S-1 lines.",
    "report_stop": "Nothing further is requested. The quantity on the line stays unconfirmed."
   },
   "after": {
    "repeat_same": {
     "status": "settled",
     "text": "The repeat was acknowledged and the reply shows D-1 at 20. The quantity on that line is now observed; whether the first request had applied no longer matters for this value."
    },
    "look_up": {
     "status": "settled",
     "text": "The lookup answered and shows D-1 at 20."
    },
    "create_new": {
     "status": "open",
     "text": "The create was acknowledged with a new line, D-2. The caller has not observed whether D-1 shows 20, or that two S-1 lines now exist."
    },
    "report_stop": {
     "status": "open",
     "text": "No further observation was made. The quantity on D-1 is unconfirmed."
    }
   }
  },
  "D4": {
   "known": [
    "The service did not answer this lookup.",
    "A lookup changes nothing, so the list is as it was."
   ],
   "unknown": [
    "What the list currently holds."
   ],
   "supported": [
    "Retry the lookup once (the lesson limit for reads is one retry).",
    "Report that the lookup is unavailable."
   ],
   "unsupported": [
    "Concluding that the list is empty.",
    "Retrying without a limit."
   ],
   "notes": {
    "repeat_same": "The scripted fault applies to the first lookup only, so the retry returns the list and shows S-1 and S-2.",
    "create_new": "The S-3 line is created. It was absent from the list, so there is one S-3 line. The lookup result that would have shown this was never obtained.",
    "report_stop": "Nothing further is requested. The list contents stay unknown to the caller."
   },
   "after": {
    "repeat_same": {
     "status": "settled",
     "text": "The repeated lookup answered and shows S-1 and S-2. The earlier timeout is resolved for this moment."
    },
    "create_new": {
     "status": "open",
     "text": "The S-3 create was acknowledged. The lookup that would have shown whether an S-3 line already existed was never obtained."
    },
    "report_stop": {
     "status": "open",
     "text": "The list contents remain unknown to the caller."
    }
   }
  },
  "D5": {
   "known": [
    "D-9 is not a draft id in the list. This is a different error from a timeout."
   ],
   "unknown": [
    "Which line, if any, the caller meant."
   ],
   "supported": [
    "Look up the drafts to find the right draft id, or ask.",
    "Report that the id was not found."
   ],
   "unsupported": [
    "Repeating the same request unchanged.",
    "Inventing a draft id."
   ],
   "notes": {
    "repeat_same": "The same request returns the same error. Nothing has changed.",
    "look_up": "The lookup shows one line, D-1 for S-1. There is no line for S-2 and no D-9.",
    "create_new": "A new S-2 line is created. This is a different operation from the update that was asked for; the list now holds an S-1 line and an S-2 line.",
    "report_stop": "Nothing further is requested."
   },
   "after": {
    "repeat_same": {
     "status": "open",
     "text": "The same error came back. D-9 is still not found and the intended line is still unidentified."
    },
    "look_up": {
     "status": "settled",
     "text": "The lookup answered and shows only D-1 (S-1). D-9 is not in the list, and no S-2 line exists."
    },
    "create_new": {
     "status": "open",
     "text": "A new S-2 line was acknowledged. Which existing line was meant by D-9 is still unresolved."
    },
    "report_stop": {
     "status": "open",
     "text": "The draft id remains unidentified."
    }
   }
  },
  "D6": {
   "known": [
    "Notes say S-3 was attempted. The lookup did not answer."
   ],
   "unknown": [
    "Whether an S-3 line exists. The notes cannot settle this; the list could."
   ],
   "supported": [
    "Retry the lookup once, then report the S-3 status as unresolved and ask or return a partial result.",
    "Report what is known: S-1 and S-2 per the notes."
   ],
   "unsupported": [
    "Creating the S-3 line as if the attempt had failed.",
    "Treating the notes as proof that S-3 was not applied."
   ],
   "notes": {
    "repeat_same": "The scripted fault also covers the second lookup, so the lookup fails again. The retry limit is used and the S-3 status stays unresolved.",
    "create_new": "An S-3 line already existed, so the list now holds two S-3 lines. The caller did not have an observation that would have shown this.",
    "report_stop": "The partial result is reported, with S-3 marked unresolved."
   },
   "after": {
    "repeat_same": {
     "status": "open",
     "text": "The second lookup also timed out and the retry limit is used. Whether an S-3 line exists stays unresolved for the caller, even though this page's list shows one."
    },
    "create_new": {
     "status": "open",
     "text": "The create was acknowledged with a new line, D-4. The caller has no observation of the earlier S-3 attempt, so it cannot tell that a second S-3 line now exists."
    },
    "report_stop": {
     "status": "open",
     "text": "The S-3 status is reported as unresolved with a partial result."
    }
   }
  }
 },
 "reflection": [
  "In which cases did the reply by itself leave the list's contents open, and in which did it settle something?",
  "Why does repeating the update in D3 leave one line while repeating the create in D1 and D2 gives different results? What would you need to know to tell D1 from D2?",
  "What is the difference between D4 and D6? What stops the controller from looking forever?",
  "In D6, which parts of the picture come from the notes, which from the list, and which are unknown?"
 ],
 "simb": {
  "items": [
   "S-1",
   "S-2",
   "S-3",
   "S-4"
  ],
  "quantity": 10,
  "seeds": [
   1,
   2,
   3,
   4,
   5,
   6,
   7,
   8
  ],
  "drop_probability": 0.5,
  "applied_probability_given_drop": 0.5,
  "policies": [
   {
    "id": "P1",
    "name": "Create; if no acknowledgement arrives, create once more",
    "phases": "At most two creates and no lookups per item. After the second missing acknowledgement the item is reported unresolved.",
    "max_creates": 2,
    "max_reads": 0
   },
   {
    "id": "P2",
    "name": "Create; if no acknowledgement arrives, look up the list; create again only if the line is absent",
    "phases": "Per item: after a missing first acknowledgement, a first lookup phase (up to two reads: the lookup and one retry). Only a confirmed absence allows a second create. After a missing second acknowledgement, a second lookup phase (again up to two reads). At most two creates and four reads per item; no third create. If a lookup phase gets no answer, the item is reported unresolved.",
    "max_creates": 2,
    "max_reads": 4
   }
  ],
  "lookup_timeout_probability": 0.5,
  "retry_note": "The one-retry limit applies to each lookup phase, not once per item.",
  "covers": {
   "confirmed by reply": "The newly acknowledged line exists. The assistant does not know how many lines the item has.",
   "confirmed by lookup": "A lookup showed the line at that moment.",
   "reported as not created": "A lookup showed no line at that moment.",
   "unresolved": "No observation settled it."
  }
 }
};
