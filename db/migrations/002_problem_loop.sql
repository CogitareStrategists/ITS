CREATE TABLE IF NOT EXISTS problems (
  id TEXT PRIMARY KEY,
  skill_id TEXT NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  sequence_no INTEGER NOT NULL,
  problem_type TEXT NOT NULL CHECK (problem_type IN ('visual_judgement','numeric_judgement','generate_value','missing_value')),
  prompt TEXT NOT NULL,
  left_numerator INTEGER,
  left_denominator INTEGER,
  right_numerator INTEGER,
  right_denominator INTEGER,
  missing_position TEXT CHECK (missing_position IN ('left_numerator','left_denominator','right_numerator','right_denominator')),
  expected_answer TEXT NOT NULL,
  explanation TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  UNIQUE (sequence_no)
);

CREATE TABLE IF NOT EXISTS attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  learner_id UUID NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
  problem_id TEXT NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
  raw_answer TEXT NOT NULL,
  normalized_answer TEXT NOT NULL,
  is_correct BOOLEAN NOT NULL,
  response_time_ms INTEGER,
  feedback_code TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS attempts_session_id_idx ON attempts(session_id);
CREATE INDEX IF NOT EXISTS attempts_learner_id_idx ON attempts(learner_id);
CREATE INDEX IF NOT EXISTS attempts_problem_id_idx ON attempts(problem_id);
