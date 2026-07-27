# Increment 4.5 Acceptance Checklist — Explicit KLI Layer

## Setup

1. Keep the existing `.env.local`.
2. Run `npm install`.
3. Run `npm run db:setup`.
4. Run `npm run dev`.
5. Start a new tutoring session.

## Test 1 — Conceptual sense-making

On a visual equivalence problem, submit an incorrect judgement.

Expected developer trace:
- a KLI knowledge component such as **Equivalent fractions preserve quantity**
- learning process **sense making**
- principles including **Contrast quantities, not piece counts** or **Explain the invariant**
- an intervention matched to that KLI profile

## Test 2 — Scale-together concept

For `2/3 = ?/9`, enter `2`.

Expected:
- diagnosis identifies changing only one part
- primary KLI component is **Numerator and denominator scale together**
- learning process is **sense making**
- intervention is **Scale both parts together**
- guided retry remains required

## Test 3 — Procedural refinement

For `4/5 = 12/?`, enter `13`.

Expected:
- diagnosis identifies addition instead of multiplication
- primary KLI component is **Identify the common scale factor**
- learning process is **procedural refinement**
- a worked intervention is selected

## Test 4 — Persistence

Refresh while an intervention is pending.

Expected:
- the same intervention remains visible
- KLI knowledge component, process, principles, and rationale remain available in the trace

## Database verification

```sql
SELECT intervention_id,
       primary_knowledge_component_id,
       learning_process,
       instructional_principle_ids,
       kli_rationale,
       status
FROM intervention_events
ORDER BY created_at DESC;
```

Also verify:

```sql
SELECT * FROM knowledge_components ORDER BY id;
SELECT * FROM instructional_principles ORDER BY id;
SELECT * FROM problem_knowledge_components ORDER BY problem_id, knowledge_component_id;
```
