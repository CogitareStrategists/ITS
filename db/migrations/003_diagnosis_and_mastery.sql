CREATE TABLE IF NOT EXISTS production_rules (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  rule_type TEXT NOT NULL CHECK (rule_type IN ('correct','buggy')),
  skill_ids TEXT[] NOT NULL DEFAULT '{}',
  evidence_pattern JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS diagnoses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id UUID NOT NULL UNIQUE REFERENCES attempts(id) ON DELETE CASCADE,
  learner_id UUID NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
  skill_id TEXT NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  production_rule_id TEXT REFERENCES production_rules(id),
  diagnosis_code TEXT NOT NULL,
  diagnosis_label TEXT NOT NULL,
  confidence NUMERIC(4,3) NOT NULL CHECK (confidence >= 0 AND confidence <= 1),
  evidence TEXT NOT NULL,
  alternatives JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS diagnoses_learner_id_idx ON diagnoses(learner_id);
CREATE INDEX IF NOT EXISTS diagnoses_skill_id_idx ON diagnoses(skill_id);

CREATE TABLE IF NOT EXISTS mastery_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  learner_id UUID NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
  skill_id TEXT NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  attempt_id UUID NOT NULL REFERENCES attempts(id) ON DELETE CASCADE,
  conceptual_before NUMERIC(4,3) NOT NULL,
  conceptual_after NUMERIC(4,3) NOT NULL,
  procedural_before NUMERIC(4,3) NOT NULL,
  procedural_after NUMERIC(4,3) NOT NULL,
  mastery_confidence_before NUMERIC(4,3) NOT NULL,
  mastery_confidence_after NUMERIC(4,3) NOT NULL,
  update_reason TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS mastery_history_learner_skill_idx ON mastery_history(learner_id, skill_id);

ALTER TABLE attempts ADD COLUMN IF NOT EXISTS production_rule_id TEXT REFERENCES production_rules(id);
ALTER TABLE attempts ADD COLUMN IF NOT EXISTS diagnosis_code TEXT;
ALTER TABLE attempts ADD COLUMN IF NOT EXISTS diagnosis_confidence NUMERIC(4,3);
