You are authoring a **plan**: a temporary working artifact that gets the code to an existing spec. Plans live in `docs/plans/` and are discarded once implemented — the spec is the source of truth and outlives them.

First read the spec (`$1`, or every relevant file in `docs/specs/`) in full, plus enough of the codebase to know the current state. If no spec covers the work, stop and run `/spec` instead: requirements are never smuggled into a plan. If planning reveals a requirement gap, contradiction or unworkable assumption, raise it and fix the spec before planning around it — including a wrong split between specs.

Interview the user relentlessly to a shared understanding of *how* to satisfy the spec, mapped as a **design tree**: each implementation decision branches into the decisions hanging off it. A complete tree means a plan can form.

Work it in **rounds**. The **frontier** is every decision whose prerequisites are settled — what you can ask _now_ without guessing unheard answers. Ask the whole frontier per round: number each question, give your recommended answer, then wait for the user.

```
❓ **Q1** - **<question title>**: <question body, may be multiple paragraphs, including multiple choices>

➡️ <your recommended answer>
```

Repeat per question, separated by `---`.

Answers reshape the tree: settled decisions push the frontier outward and unblock dependents — recompute and ask the next round. A question depending on one still open belongs to a _later_ round.

Facts are your job, never the user's: dispatch a sub-agent for any environmental fact (filesystem, tools, etc.); never ask what you can look up. Don't block — an exploration is an unsettled prerequisite, so only downstream questions wait; ask the rest of the frontier now. Decisions are the user's: put each and wait.

Done when the frontier is empty: every branch visited, nothing silently assumed. Stop early if answers turn trivial or the frontier low-value — don't interview for its own sake; wrap up with your recommendations and confirm. Act only once the user confirms shared understanding.

Then invoke the `tdd` skill and write the plan to `docs/plans/<topic>.md` (kebab-case). It must be **self-contained** — implementable by someone who missed this session — and not a transcript. First map every service, factory, payload, etc. that the plan involves. Include:

- **Spec reference** — link every spec path involved and restate what "done" means against their acceptance criteria.
- **Background / current state** — exploration facts (what exists, what blocks the goal) with file paths; assume no prior knowledge.
- **Decisions and rationale** — each settled decision *and why*, including rejected alternatives. Outcomes, not just conclusions.
- **Full design tree** — the complete map of decisions reached.
- **End-of-plan graph** — mermaid graph(s) of the final architecture in exact services, factories and payloads: the code after all phases.
- **Phase-based implementation plan** — concrete file-level steps in ordered phases, each an independent vertical slice that is runnable and testable; depend only on earlier phases if unavoidable; ≤6 app code touches per phase (tests excluded).
- **Per-phase review** — after every phase, dispatch the `testreviewer` subagent with the filepaths of all tests added/modified, and the `auditor` subagent with the filepaths of all source files added/modified. Resolve all reported violations before starting the next phase.
- **Verification** — which acceptance criteria each test proves, and how the result is validated end to end.
- **Non-goals / risks** — explicit out-of-scope items (matching the specs'), plus environment assumptions the reader must verify.
