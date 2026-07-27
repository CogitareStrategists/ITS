CREATE TABLE IF NOT EXISTS intervention_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  learner_id UUID NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
  skill_id TEXT NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  problem_id TEXT NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
  trigger_attempt_id UUID NOT NULL REFERENCES attempts(id) ON DELETE CASCADE,
  intervention_id TEXT NOT NULL,
  decision_reason TEXT NOT NULL,
  diagnosis_code TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending_retry' CHECK (status IN ('pending_retry','successful','unsuccessful')),
  retry_attempt_id UUID REFERENCES attempts(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS intervention_events_session_idx ON intervention_events(session_id);
CREATE INDEX IF NOT EXISTS intervention_events_learner_idx ON intervention_events(learner_id);
ALTER TABLE sessions ADD COLUMN IF NOT EXISTS current_intervention_id UUID REFERENCES intervention_events(id) ON DELETE SET NULL;
ALTER TABLE attempts ADD COLUMN IF NOT EXISTS attempt_phase TEXT NOT NULL DEFAULT 'initial' CHECK (attempt_phase IN ('initial','retry'));
ALTER TABLE attempts ADD COLUMN IF NOT EXISTS intervention_event_id UUID REFERENCES intervention_events(id) ON DELETE SET NULL;
