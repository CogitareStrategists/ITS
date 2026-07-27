CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS learners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  learner_code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  age_band TEXT NOT NULL DEFAULT '10-12',
  preferred_language TEXT NOT NULL DEFAULT 'English',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS skills (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  knowledge_profile TEXT NOT NULL,
  sequence_no INTEGER NOT NULL,
  success_criteria JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE TABLE IF NOT EXISTS learner_skill_state (
  learner_id UUID NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
  skill_id TEXT NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  conceptual_mastery NUMERIC(4,3) NOT NULL DEFAULT 0.300,
  procedural_mastery NUMERIC(4,3) NOT NULL DEFAULT 0.200,
  mastery_confidence NUMERIC(4,3) NOT NULL DEFAULT 0.200,
  misconception_hypotheses JSONB NOT NULL DEFAULT '{}'::jsonb,
  independent_correct_streak INTEGER NOT NULL DEFAULT 0,
  recent_attempts JSONB NOT NULL DEFAULT '[]'::jsonb,
  intervention_history JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'not_started' CHECK (status IN ('not_started','learning','practising','provisionally_mastered','review_due')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (learner_id, skill_id)
);

CREATE TABLE IF NOT EXISTS sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  learner_id UUID NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
  topic_id TEXT NOT NULL DEFAULT 'equivalent-fractions',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','completed','abandoned')),
  current_skill_id TEXT REFERENCES skills(id),
  current_problem_id TEXT,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ended_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS sessions_learner_id_idx ON sessions(learner_id);
CREATE INDEX IF NOT EXISTS sessions_status_idx ON sessions(status);
