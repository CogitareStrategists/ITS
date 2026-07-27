CREATE TABLE IF NOT EXISTS knowledge_components (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  knowledge_type TEXT NOT NULL CHECK (knowledge_type IN ('conceptual','procedural','strategic'))
);

CREATE TABLE IF NOT EXISTS instructional_principles (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  supported_processes TEXT[] NOT NULL DEFAULT '{}'
);

CREATE TABLE IF NOT EXISTS problem_knowledge_components (
  problem_id TEXT NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
  knowledge_component_id TEXT NOT NULL REFERENCES knowledge_components(id) ON DELETE CASCADE,
  evidence_weight NUMERIC(4,3) NOT NULL DEFAULT 1.0,
  PRIMARY KEY (problem_id, knowledge_component_id)
);

ALTER TABLE intervention_events ADD COLUMN IF NOT EXISTS primary_knowledge_component_id TEXT REFERENCES knowledge_components(id);
ALTER TABLE intervention_events ADD COLUMN IF NOT EXISTS knowledge_component_ids JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE intervention_events ADD COLUMN IF NOT EXISTS learning_process TEXT CHECK (learning_process IN ('sense_making','induction','procedural_refinement','fluency','transfer'));
ALTER TABLE intervention_events ADD COLUMN IF NOT EXISTS instructional_principle_ids JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE intervention_events ADD COLUMN IF NOT EXISTS kli_rationale TEXT;

CREATE INDEX IF NOT EXISTS intervention_events_kc_idx ON intervention_events(primary_knowledge_component_id);
CREATE INDEX IF NOT EXISTS intervention_events_learning_process_idx ON intervention_events(learning_process);
