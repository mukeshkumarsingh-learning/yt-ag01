# AI Agents Explained — beginner glossary
Working course definitions, not universal standards.

| Term | Meaning in this course |
|---|---|
| Language model | A trained model that estimates patterns in language and can generate text. |
| Agent | A system that selects actions in an environment in pursuit of a goal; definitions vary. |
| Workflow | A process with predefined execution logic, potentially including branches and retries. |
| Controller | Logic that coordinates actions, state and stopping. |
| Observation | Information received by a system; not necessarily true. |
| Tool | An interface to a named operation. |
| Argument | Input supplied to an operation. |
| State | Information maintained about the current task. |
| Environment | The world or external systems with which the agent interacts. |
| Trace | Recorded instrumented events, potentially incomplete. |
| Rationale | A stated explanation, not necessarily proof of causation. |
| Timeout | Error meaning an expected reply did not arrive; in our labs a scripted error, not a real clock. |
| Fallback | An alternative action after a failure or unavailable option. |
| Stop rule (stop condition) | Controller rule determining when execution ends. |
| Stop line | Recorded termination event with its reason. |
| Slot | Named time interval supplied to the calendar tool. |
| Step | One controller cycle in our scripted trace, ending in a state update or stop. |
| Decision | Controller choice of what to do next. |
| Tool call | Recorded request to a named operation with arguments. |
| Tool result | Recorded reply from that operation, which may contain data or an error. |
| Stored records | Information kept beyond one task. |
| Retrieved items | Records selected from a collection for access. |
| Current model input | Information supplied to the model on this turn, where a model is used. |
| Controller working state | Information the controller maintains about the current task. |
| Seeded variation | Reproducible variation in scripted choices, not empirical model behaviour. |
| Draft | A prepared record that has not been submitted or sent. |

Examples are fictional.
