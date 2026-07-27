# Equivalent Fractions Intelligent Tutor — Increment 4.5

This version adds an explicit KLI layer between ACT-R diagnosis and pedagogical intervention selection.

## Architecture

```text
Problem evidence
→ ACT-R production-rule diagnosis
→ Student-model update
→ KLI inference
   - knowledge component
   - learning process
   - instructional principles
→ Pedagogical decision
→ Intervention
→ Guided retry
→ Effectiveness record
```

ACT-R determines the learner's likely cognitive rule. KLI determines what kind of learning should happen next. The LLM layer remains intentionally unused.

## Setup

```powershell
npm install
npm run db:setup
npm run dev
```

Keep your existing `.env.local` containing `DATABASE_URL`.

## Important migration correction

Migration 004 now defines `intervention_events.problem_id` as `TEXT`, matching `problems.id`.

## New KLI persistence

- `knowledge_components`
- `instructional_principles`
- `problem_knowledge_components`
- KLI fields on `intervention_events`

See `INCREMENT_4_5_ACCEPTANCE.md` for tests.
