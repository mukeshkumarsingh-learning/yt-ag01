# L01 · Solutions and reference readings

Try the exercise first. These are reference readings with reasons, not an answer key to match: where a system says "either", both answers are defensible and your explanation is what counts.

## Two usages of "agent" used here

- Broad usage: an agent is something that senses an environment and acts in it, so even a simple rule-driven controller can count.
- Narrow usage: an agent is a system in which a language model dynamically directs its own process and tool use, rather than following steps fixed in advance.

These are teaching summaries. The wording of the broad and narrow usages should be checked against sources before recording (see the verification report).

## S1 · Morning Bulletin (Pinewood Community Centre, fictional)

- **Structure:** A. A fixed sequence: the same steps in the same order every run
  - Every run is identical, so this is a fixed sequence. Nothing found along the way changes what happens next.
- **Agent, broad usage:** Either answer is defensible
  - Broad usage centres on a system that senses and acts in an environment. This one senses almost nothing (a clock) and acts in one fixed way. Calling it an agent is possible but stretches the idea, so both answers can be defended; what matters is that you can say why.
- **Agent, narrow usage:** No
  - Under the narrower usage a language model directs the process and tool use. There is no model here and no direction at all, so the answer is no.
- **What it can choose / what it can change outside itself:** None: fixed order / Publishes a page directly
- **Facts the reference reading leans on:** What chooses the next step; What it can see; What it can change outside itself; Other limits
- **What would change the reading:**
  - If it chose which sections to show from incoming requests, the structure would change (D) and so would the risk.
  - If it skipped publishing when a section was empty, it would become branching rules (B), still not a goal-directed loop.
- **One possible explanation:** I picked a fixed sequence because the facts say nothing is chosen and nothing is checked. I do not call it an agent in the narrow sense because there is no model and no discretion. Note it still publishes with no approval: low discretion does not mean low impact.

## S2 · Class Sign-Up (Kiln Street Pottery Studio, fictional)

- **Structure:** B. Branching rules: every branch and retry is written in advance, and the path depends on what comes back
  - The path depends on what comes back, but every possible path, including the retry limit, was written in advance. That is branching rules. Branching and retrying alone do not make a system goal-directed in the sense of option D.
- **Agent, broad usage:** Either answer is defensible
  - It reads information and changes records, so a broad reading can include it. But it never chooses between alternatives that staff did not already spell out. Both answers are defensible; the explanation matters more than the label.
- **Agent, narrow usage:** No
  - No model decides anything. The fixed branches decide, so this is a workflow in the narrower sense.
- **What it can choose / what it can change outside itself:** Fixed branches written in advance / Confirms places directly
- **Facts the reference reading leans on:** What chooses the next step; What it can see; What it can change outside itself; Other limits
- **What would change the reading:**
  - If a model could choose between offering another class, asking the person a question, or holding the place, the facts would move toward D.
  - If it also had a rule to try a second payment service when the first fails, it would be a rule-driven version of D.
- **One possible explanation:** All the paths, including the 3 retries, were written in advance, so it is branching rules. It reacts to results, but it never picks among options that were not already listed, so I would not call it an agent in the narrow sense.

## S3 · Greenhouse Fan Controller (Fernhill Nursery, fictional)

- **Structure:** C. A repeating sense-and-react loop: the same rule applied again and again, with no task to finish
  - The same rule is applied over and over to fresh readings, and there is no task to finish. That is a repeating sense-and-react loop.
- **Agent, broad usage:** Yes
  - Broad accounts describe an agent as something with sensors and actuators interacting with an environment, and this does exactly that. A simple sense-and-act loop is the kind of case that wide usage is designed to include, so yes is the better-supported reading.
- **Agent, narrow usage:** No
  - There is no language model and the single rule makes every choice, so under the narrow usage the answer is no.
- **What it can choose / what it can change outside itself:** One fixed rule / Switches a fan directly
- **Facts the reference reading leans on:** What chooses the next step; What it can see; What it can change outside itself; What ends a run; Other limits
- **What would change the reading:**
  - If staff gave it a goal such as keeping several greenhouses within range and let it choose among several actions using what it has learned so far, the structure would move toward D.
  - If a language model chose which action to take each minute, the narrow answer would change.
- **One possible explanation:** It senses and acts again and again with no end, so it is a sense-and-react loop. By the broad idea of acting in an environment it counts. It uses no language model and no choice, so not in the narrow sense. The label depends on which definition is in use.

## S4 · Part Finder (Cogwheel Cycle Co-op, fictional)

- **Structure:** D. A goal-directed loop: what has been found so far steers which step comes next, within limits and stop rules
  - What has been found so far steers which step comes next, toward a goal, with a step limit and several stop rules. That is a goal-directed loop, even though the selection table is simple.
- **Agent, broad usage:** Yes
  - It senses results and chooses among actions toward a goal, which is the heart of the broad usage. Yes is the better-supported reading.
- **Agent, narrow usage:** No
  - The choices come from a fixed table, not from a language model, so under the narrow usage the answer is no. This shows that the loop pattern does not require a model.
- **What it can choose / what it can change outside itself:** Fixed selection rule that reads results / None: read-only
- **Facts the reference reading leans on:** What chooses the next step; What it can see; What ends a run; Other limits
- **What would change the reading:**
  - If a language model proposed the next supplier list instead of the table (compare System 6), the narrow answer would change and the structure would stay D.
  - If the table always queried the three lists in a fixed order regardless of results, it would become a fixed sequence (A).
- **One possible explanation:** Results steer the next query toward a goal and there are stop rules, so it is a goal-directed loop. It is an agent in the broad sense. A table, not a model, makes the choices, so not in the narrow sense. It is also safe by design because it can only read.

## S5 · Weekly Report Writer (Tern Bay Cooperative, fictional)

- **Structure:** A. A fixed sequence: the same steps in the same order every run
  - The order is the same every run and the code, not the model, sets it. The model writes text inside one step. That makes it a fixed sequence that happens to contain a model.
- **Agent, broad usage:** Either answer is defensible
  - It reads data and produces a draft but chooses nothing about what to do next. A broad reading could stretch to include it; many people would not. Both answers are defensible when explained.
- **Agent, narrow usage:** No
  - Under the narrow usage the model must direct the process and tool use. Here the code directs the process and the model only fills in text, so the answer is no.
- **What it can choose / what it can change outside itself:** None: fixed order (model writes text only) / Saves a draft only
- **Facts the reference reading leans on:** What chooses the next step; What it can see; What it can change outside itself; Other limits
- **What would change the reading:**
  - If the model could decide to fetch more numbers, ask the committee a question, or stop early, the structure would move toward D and the narrow answer would change.
  - If the draft were emailed to the committee automatically, the system would still be a fixed sequence, but its reach outside itself would be larger.
- **One possible explanation:** The code fixes the order and the model only writes text inside one step, so this is a fixed sequence that contains a model. Containing a model does not make it an agent in the narrow sense, because the model does not direct anything.

## S6 · Roster Assistant (Millbrook Swim Club, fictional)

- **Structure:** D. A goal-directed loop: what has been found so far steers which step comes next, within limits and stop rules
  - Results so far steer which operation comes next, toward a goal, with a step limit and stop rules. That is a goal-directed loop. The controller's checks are the limits around it.
- **Agent, broad usage:** Yes
  - It senses results and chooses among actions toward a goal, so yes under the broad usage.
- **Agent, narrow usage:** Yes
  - A language model proposes the next step and the tool use, within a controller's limits. That matches the narrow usage, so yes. The limits do not remove the discretion; they bound it.
- **What it can choose / what it can change outside itself:** Model proposes; controller checks / Drafts only; a person approves
- **Facts the reference reading leans on:** What chooses the next step; What it can see; What ends a run
- **What would change the reading:**
  - If the model only wrote text and code picked the operations (compare System 5), the narrow answer would change.
  - If it could notify volunteers without a person approving, the discretion would be the same but the permission to change things outside would be much larger.
- **One possible explanation:** A model chooses the next operation from results and the run stops on rules, so it is a goal-directed loop and an agent in both senses. It is bounded: three operations, 8 steps, and drafts need a person's approval.

## Patterns across the six

- **System 4 and System 6** share a structure (a goal-directed loop). They differ in what chooses the next step: a staff-written table, or a language model checked by a controller. The loop pattern does not require a model.
- **System 5** contains a language model but is a fixed sequence: containing a model does not make a system an agent in the narrow sense.
- **System 1** has no discretion yet publishes directly; **System 6** has real discretion but can only draft. How much a system can choose and how much it can change outside itself are separate questions, and neither is a standard scale.
- **Systems 2, 3 and 5** show how the answer depends on the definition in use. Say which definition you are using before arguing about the label.
