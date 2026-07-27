# Increment 2 Acceptance Checklist

## Setup after replacing Increment 1

1. Keep your existing `.env.local` file if it already contains `DATABASE_URL`.
2. Run `npm install` because Increment 2 adds the `dotenv` package.
3. Run `npm run db:setup` to apply migration 002 and seed the eight problems.
4. Run `npm run dev`.

## Functional checks

- Start a new learner session.
- Confirm Problem 1 appears with two fraction bars.
- Choose Yes and check the answer; correct feedback should appear.
- Continue through all eight problems.
- Confirm the problem types change from visual to numeric and missing-value questions.
- Give at least one deliberately incorrect answer and confirm incorrect feedback appears.
- Refresh during a session and confirm the current problem remains available.
- Finish Problem 8 and confirm the session-complete screen appears.

## Database check

Run this in PostgreSQL:

```sql
SELECT problem_id, raw_answer, normalized_answer, is_correct, created_at
FROM attempts
ORDER BY created_at DESC;
```

Every submitted answer should have one stored row.

## Not included yet

- Retry of the same problem after an error
- Buggy-rule or misconception diagnosis
- Adaptive problem selection
- Mastery updates
- Hint escalation
- LLM-generated conversation
