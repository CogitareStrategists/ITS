# Increment 3 Acceptance Checklist

## Setup
1. Retain your existing `.env.local`.
2. Run `npm install`.
3. Run `npm run db:setup`.
4. Run `npm run dev` and start a new session.

## Test cases
- Correct answer: trace shows a correct production rule with 98% confidence and mastery increases.
- Visual judgement wrong answer: diagnosis suggests comparing piece count rather than quantity.
- Numeric judgement wrong answer: diagnosis suggests surface-number comparison, with lower confidence because no working is available.
- On `2/3 = ?/9`, enter `2`: diagnosis should identify denominator-only change / unchanged numerator.
- On `4/5 = 12/?`, enter `13`: diagnosis should identify adding instead of scaling.
- Enter an unrelated wrong number such as `77`: diagnosis should say unclassified and confidence should remain low.
- Start another session for the same learner: mastery and misconception beliefs should persist.

## Database checks
```sql
SELECT diagnosis_code, diagnosis_label, confidence, evidence FROM diagnoses ORDER BY created_at DESC;
SELECT conceptual_before, conceptual_after, procedural_before, procedural_after, update_reason FROM mastery_history ORDER BY created_at DESC;
SELECT skill_id, conceptual_mastery, procedural_mastery, misconception_hypotheses FROM learner_skill_state ORDER BY skill_id;
```

## Acceptance condition
Increment 3 passes when each submitted answer produces a stored diagnosis, a stored mastery-history event, an updated learner-skill state, and a visible developer decision trace.
