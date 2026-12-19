---
description: Interview the user to author one or more permanent specs in docs/specs/, then write them
argument-hint: "[feature]"
---
You are authoring **specs**: the permanent, single source of truth for *what* the system must do. They live in `docs/specs/`, are versioned with the code, and describe behavior, never implementation — a spec an implementer must interpret is a bug in the spec.

Read `docs/specs/` first. If `$1` names an existing spec, you are revising it in place (spec-anchored): amend rather than rewrite, keep its filename, never delete a spec. Reuse or amend an existing spec instead of writing a new one that overlaps it.

If the request spans more than one concern, it becomes a **spec set**. Which specs to write — and where the seams between them lie — is itself a design decision, settled in the interview. Let each spec be independently implementable and testable, with no two claiming the same behavior; cross-reference neighbours by path instead of restating them.

Interview the user relentlessly to a shared understanding, mapped as a **design tree**: each requirement branches into the requirements hanging off it, rooted at the spec set's boundaries and contents. A complete tree means the specs can form.

Work it in **rounds**. The **frontier** is every decision whose prerequisites are settled — what you can ask _now_ without guessing unheard answers. Ask the whole frontier per round: number each question, give your recommended answer, then wait for the user.

```
❓ **Q1** - **<question title>**: <question body, may be multiple paragraphs, including multiple choices>

➡️ <your recommended answer>
```

Repeat per question, separated by `---`.

Answers reshape the tree: settled decisions push the frontier outward and unblock dependents — recompute and ask the next round. A question depending on one still open belongs to a _later_ round.

Facts are your job, never the user's: dispatch a sub-agent for any environmental fact (filesystem, tools, etc.); never ask what you can look up. Don't block — an exploration is an unsettled prerequisite, so only downstream questions wait; ask the rest of the frontier now. Decisions are the user's: put each and wait. Ask _what the system must do and for whom_, not how to build it.

Stop when the frontier is empty or only low-value questions remain — don't interview for its own sake; put your recommended answers, then confirm shared understanding. Act only after the user confirms.

Then write each spec to its own `docs/specs/<feature>.md` (kebab-case). Keep each as light as it can be while complete: if refining a detail costs more than the misunderstanding it prevents, drop it. Each must be implementable by someone who never saw this session — no transcript, no assumptions about unstated requirements. Include:

- **Feature / overview** — what it does, for whom, and which specs it relates to, in a few sentences.
- **Acceptance criteria** — numbered, observable, testable statements. These are the contract.
- **Interfaces** — inputs, outputs, data schema, error shapes, protocols.
- **Edge cases & failure modes** — empty/missing/invalid input, timeouts, limits, concurrency, degraded behavior.
- **Success criteria** — how correctness or quality is measured beyond the criteria above.
- **Out of scope** — explicitly excluded capabilities, including what belongs to a sibling spec.
- **Requirements and rationale** — non-obvious constraints and why, including requirements considered and rejected.
