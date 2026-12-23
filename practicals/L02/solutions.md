# L02 · Solutions

Try the exercise before reading this file.

## Component key (the 23 items in the trace)

| # | Step | What happened | Component |
|---:|---:|---|---|
| 1 | 1 | Input seen: Find an available meeting room for 6 people on Tuesday 10:00-11:00 and draft a booki | Observation |
| 2 | 1 | Chosen next move: search_rooms {"min_capacity":6}. There is no room list yet, so search for room | Controller decision |
| 3 | 1 | Request sent to search_rooms with {"min_capacity":6} | Tool call |
| 4 | 1 | Reply from search_rooms: {"ok":true,"rooms":[{"name":"Cedar","capacity":8},{"name":"Willow","cap | Tool result |
| 5 | 1 | Notes updated: candidates = [Cedar, Willow, Atlas] | State update |
| 6 | 2 | Input seen: 3 rooms fit: Cedar, Willow, Atlas | Observation |
| 7 | 2 | Chosen next move: check_availability {"room":"Cedar","slot":"Tuesday 10:00-11:00"}. Check the fi | Controller decision |
| 8 | 2 | Request sent to check_availability with {"room":"Cedar","slot":"Tuesday 10:00-11:00"} | Tool call |
| 9 | 2 | Reply from check_availability: error "timeout" (calendar service did not respond) | Tool result |
| 10 | 2 | Notes updated: checked.Cedar = error; errors += Cedar:timeout | State update |
| 11 | 3 | Input seen: check_availability failed: timeout | Observation |
| 12 | 3 | Chosen next move: check_availability {"room":"Willow","slot":"Tuesday 10:00-11:00"}. The earlier | Controller decision |
| 13 | 3 | Request sent to check_availability with {"room":"Willow","slot":"Tuesday 10:00-11:00"} | Tool call |
| 14 | 3 | Reply from check_availability: {"ok":true,"room":"Willow","slot":"Tuesday 10:00-11:00","status": | Tool result |
| 15 | 3 | Notes updated: checked.Willow = free; selected = Willow | State update |
| 16 | 4 | Input seen: Willow is free for Tuesday 10:00-11:00 | Observation |
| 17 | 4 | Chosen next move: create_booking_draft {"room":"Willow","slot":"Tuesday 10:00-11:00"}. A room is | Controller decision |
| 18 | 4 | Request sent to create_booking_draft with {"room":"Willow","slot":"Tuesday 10:00-11:00"} | Tool call |
| 19 | 4 | Reply from create_booking_draft: {"ok":true,"draft_id":"D-1","room":"Willow","slot":"Tuesday 10: | Tool result |
| 20 | 4 | Notes updated: draft = D-1 for Willow, Tuesday 10:00-11:00 (draft) | State update |
| 21 | 5 | Input seen: Draft D-1 saved for Willow, Tuesday 10:00-11:00 (status: draft, not sent) | Observation |
| 22 | 5 | Chosen next move: stop. A draft exists. Sending it needs the requester's approval, so the run st | Controller decision |
| 23 | 5 | Run ended: goal_met | Stop condition |

## Think it through

1. **What did the controller know about Cedar after the failed check?** It knew that the check *failed* (error: timeout) and had recorded `checked.Cedar = error`. It did not know whether Cedar was free or busy. A failed lookup is missing information, not a "no". The rule treats the status as unknown and moves to the next unchecked room.
2. **Which entry shows the run ended because the goal was met?** Item 23, the stop condition, with reason `goal_met`. A budget stop would read `step_budget_exhausted`, and a search that finds nothing would read `no_room_available`.
3. **If a language model chose the next move?** Different: the choice would come from a learned model, could differ between runs, and its stated reason would be generated text, not a rule you can read. The same: the loop around it (observe, choose, call a tool, receive a result, update notes, stop check) and the tools, notes and stop rule would still be there. The model would be one possible way to make the choice, not the whole agent.

4. **Why does every availability check now carry a time slot?** A room is not simply "free" or "busy": it is free or busy *for an interval*. A reply for 09:00-10:00 says nothing about 10:00-11:00, so the request names the interval and the reply repeats it. The controller only selects a room when the reply is a "free" for the slot it asked about.

## Common wrong predictions
- *"It will retry Cedar."* This rule never retries; lesson YT30 covers why retries need care.
- *"It will stop because Cedar failed."* The stop rule only fires on a met goal, no remaining candidates, or an exhausted budget.
- *"It will check availability without a time."* In this version the tool requires a slot; a missing or unsupported slot comes back as an error, which is not the same as "busy".
- *"It will send the booking."* The tool only saves a draft; sending needs approval (see YT29).
