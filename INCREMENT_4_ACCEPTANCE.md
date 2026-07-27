# Increment 4 Acceptance Checklist

## Setup
1. Preserve `.env.local` from the previous increment.
2. Run `npm install`.
3. Run `npm run db:setup` to apply migration 004.
4. Run `npm run dev` and start a new session.

## Adaptive teaching loop
- Give a correct first answer. Confirm the tutor advances without an intervention.
- Give a known buggy answer. Confirm the tutor does not advance.
- Confirm a targeted intervention appears with purpose, support level, representation, teaching text, and retry prompt.
- Click **Try again with support**, submit the correct retry, and confirm the intervention is reported as successful before advancing.
- Repeat with an incorrect retry. Confirm it is reported as unsuccessful, the correct explanation is shown, and the tutor can continue.
- Refresh while an intervention is pending. Confirm the same intervention and problem remain visible.

## Recommended diagnosis tests
- For `2/3 = ?/9`, answer `2`: expect the intervention about scaling both parts together.
- For `4/5 = 12/?`, answer `13`: expect the multiply-not-add or worked-correction intervention.
- Use an unrelated value such as `77`: expect the general scale-factor intervention because confidence is low.
- Trigger the same misconception repeatedly for the same learner: expect escalation to a worked correction.

## Developer trace
Confirm the trace shows diagnosis, confidence, selected intervention, decision reason, next action, mastery changes, and misconception beliefs.

## Database verification
```sql
SELECT intervention_id, diagnosis_code, status, decision_reason, created_at
FROM intervention_events
ORDER BY created_at DESC;
```
