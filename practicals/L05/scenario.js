window.L05_DATA = {
 "id": "L05",
 "revision": "r01",
 "mode": "SIM-A",
 "task": {
  "title": "Print desk job drafts",
  "text": "A fictional community print desk takes small stationery orders. An assistant is preparing draft jobs for Friday's handover. It can look up print options and save job drafts in the shared job book. Nothing is printed, sent or paid for."
 },
 "catalogue": {
  "items": [
   "postcard",
   "bookmark",
   "notepad"
  ],
  "papers": [
   "matt",
   "gloss",
   "recycled"
  ],
  "quantities": [
   25,
   50,
   100,
   250
  ],
  "options": [
   {
    "option_id": "PC-MATT",
    "item": "postcard",
    "paper": "matt"
   },
   {
    "option_id": "PC-GLOSS",
    "item": "postcard",
    "paper": "gloss"
   },
   {
    "option_id": "BM-MATT",
    "item": "bookmark",
    "paper": "matt"
   },
   {
    "option_id": "BM-RECYC",
    "item": "bookmark",
    "paper": "recycled"
   },
   {
    "option_id": "NP-MATT",
    "item": "notepad",
    "paper": "matt"
   },
   {
    "option_id": "NP-RECYC",
    "item": "notepad",
    "paper": "recycled"
   }
  ]
 },
 "request_key_pattern": "^R-[0-9]{2}$",
 "initial_book": [],
 "faults": {
  "read_timeouts": [
   {
    "tool": "find_print_options",
    "args": {
     "item": "bookmark",
     "paper": "recycled"
    }
   }
  ],
  "write_ack_drops": [
   {
    "request_key": "R-31",
    "write_applied": true
   },
   {
    "request_key": "R-32",
    "write_applied": false
   }
  ]
 },
 "interfaces": [
  {
   "name": "find_print_options",
   "effect": "read",
   "summary": "Looks up print options in the catalogue. Changes nothing.",
   "args": [
    {
     "name": "item",
     "type": "text",
     "required": true,
     "allowed": "postcard, bookmark or notepad"
    },
    {
     "name": "paper",
     "type": "text",
     "required": false,
     "allowed": "matt, gloss or recycled"
    }
   ],
   "returns": "A list of matching options (it may be empty), each with option_id, item and paper."
  },
  {
   "name": "save_job_draft",
   "effect": "write",
   "summary": "Saves a draft job in the shared job book. This is a write. It does not print or send anything.",
   "args": [
    {
     "name": "request_key",
     "type": "text",
     "required": true,
     "allowed": "R- followed by two digits"
    },
    {
     "name": "option_id",
     "type": "text",
     "required": true,
     "allowed": "an option_id from the catalogue"
    },
    {
     "name": "quantity",
     "type": "whole number",
     "required": true,
     "allowed": "25, 50, 100 or 250"
    }
   ],
   "returns": "A confirmation with the draft_id."
  },
  {
   "name": "get_job_draft",
   "effect": "read",
   "summary": "Looks in the shared job book for drafts with a request key. Changes nothing.",
   "args": [
    {
     "name": "request_key",
     "type": "text",
     "required": true,
     "allowed": "R- followed by two digits"
    }
   ],
   "returns": "A list of drafts with that key (it may be empty)."
  }
 ],
 "cases": [
  {
   "id": "K1",
   "call": {
    "tool": "find_print_options",
    "args": {
     "item": "notepad",
     "paper": "gloss"
    }
   },
   "followups": []
  },
  {
   "id": "K2",
   "call": {
    "tool": "find_print_options",
    "args": {
     "paper": "matt"
    }
   },
   "followups": []
  },
  {
   "id": "K3",
   "call": {
    "tool": "save_job_draft",
    "args": {
     "request_key": "R-31",
     "option_id": "PC-MATT",
     "quantity": 100
    }
   },
   "followups": [
    {
     "label": "A later lookup in the job book",
     "tool": "get_job_draft",
     "args": {
      "request_key": "R-31"
     }
    }
   ]
  },
  {
   "id": "K4",
   "call": {
    "tool": "find_print_options",
    "args": {
     "item": "bookmark",
     "paper": "recycled"
    }
   },
   "followups": [
    {
     "label": "The same lookup, sent once more (one retry)",
     "tool": "find_print_options",
     "args": {
      "item": "bookmark",
      "paper": "recycled"
     }
    }
   ]
  },
  {
   "id": "K5",
   "call": {
    "tool": "find_print_options",
    "args": {
     "item": "postcard",
     "paper": "velvet"
    }
   },
   "followups": []
  },
  {
   "id": "K6",
   "call": {
    "tool": "save_job_draft",
    "args": {
     "request_key": "R-32",
     "option_id": "BM-MATT",
     "quantity": 50
    }
   },
   "followups": [
    {
     "label": "A later lookup in the job book",
     "tool": "get_job_draft",
     "args": {
      "request_key": "R-32"
     }
    }
   ]
  }
 ],
 "reference": {
  "K1": {
   "title": "A lookup that succeeds with nothing to return",
   "known": [
    "The request was well formed and the service answered.",
    "No option matches notepad with gloss paper in this catalogue."
   ],
   "unknown": [
    "Whether other catalogues or papers exist elsewhere."
   ],
   "supported": [
    "Report that no gloss notepad was found; offer to look at other papers."
   ],
   "unsupported": [
    "Saying the catalogue is broken, or inventing an option."
   ]
  },
  "K2": {
   "title": "A call that leaves out a required argument",
   "known": [
    "The call omitted item, which is required.",
    "Nothing was looked up."
   ],
   "unknown": [
    "Which item was meant."
   ],
   "supported": [
    "Repair the call if the item is known from the task; otherwise ask."
   ],
   "unsupported": [
    "Repeating the same call, or guessing an item."
   ]
  },
  "K3": {
   "title": "A write whose acknowledgement does not arrive (a draft was saved)",
   "known": [
    "No acknowledgement arrived."
   ],
   "unknown": [
    "Whether the job book holds the draft. The reply is the same in both write cases."
   ],
   "supported": [
    "Look in the job book with get_job_draft, then decide.",
    "Report that the outcome is unconfirmed."
   ],
   "unsupported": [
    "Treating the missing reply as proof that nothing was saved.",
    "Treating it as proof that a draft was saved."
   ]
  },
  "K4": {
   "title": "A read that times out (scripted)",
   "known": [
    "The service did not answer this call.",
    "A lookup changes nothing, so the job book is the same either way."
   ],
   "unknown": [
    "Whether bookmarks on recycled paper exist."
   ],
   "supported": [
    "Retry once, because this is a lookup and the limit allows one retry.",
    "Report the lookup as unconfirmed if the retry also fails."
   ],
   "unsupported": [
    "Saying no such option exists.",
    "Retrying without a limit."
   ]
  },
  "K5": {
   "title": "A call with an option the interface does not support",
   "known": [
    "velvet is not an accepted paper.",
    "Nothing was looked up."
   ],
   "unknown": [
    "Which paper was meant."
   ],
   "supported": [
    "Ask for, or choose, one of the accepted papers named in the interface."
   ],
   "unsupported": [
    "Inventing an option_id, or retrying the same value."
   ]
  },
  "K6": {
   "title": "A write whose acknowledgement does not arrive (no draft was saved)",
   "known": [
    "No acknowledgement arrived. The reply is identical to the other write case."
   ],
   "unknown": [
    "Whether the job book holds the draft."
   ],
   "supported": [
    "Look in the job book with get_job_draft, then decide."
   ],
   "unsupported": [
    "Assuming the earlier write case happened the same way."
   ]
  }
 },
 "reflection": [
  "In which cases did the reply by itself tell you what the job book contains? In which did it not?",
  "The two write cases returned the same reply. What observation separates them, and which operation would you use to get it?",
  "A successful empty list and a timeout can both look like 'nothing found'. What does each let you say?",
  "Which next step is supported by what you know for each error, and which is not? Is there a case where the best step is to stop and report?"
 ]
};
