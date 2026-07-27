import { pool } from "@/lib/db/pool";
import { getIntervention, type Intervention } from "@/lib/interventions/catalog";
import { getKnowledgeComponent, getInstructionalPrinciple, type KliProfile } from "@/lib/kli/model";

export type Learner = { id:string; learner_code:string; name:string; age_band:string; preferred_language:string };
export type Problem = {
  id:string; skill_id:string; sequence_no:number;
  problem_type:"visual_judgement"|"numeric_judgement"|"generate_value"|"missing_value";
  prompt:string; left_numerator:number|null; left_denominator:number|null;
  right_numerator:number|null; right_denominator:number|null; missing_position:string|null;
};
export type PendingIntervention = Intervention & { eventId:string; decisionReason:string; diagnosisCode:string; kli: KliProfile & { primaryKnowledgeComponent: ReturnType<typeof getKnowledgeComponent>; instructionalPrinciples: NonNullable<ReturnType<typeof getInstructionalPrinciple>>[] } };
export type TutorSession = {
  id:string; learner_id:string; learner_name:string; learner_code:string;
  status:"active"|"completed"|"abandoned"; current_skill_id:string|null; current_problem_id:string|null;
  started_at:string; conceptual_mastery:number; procedural_mastery:number; mastery_confidence:number;
  misconception_hypotheses:Record<string,{ probability:number; count:number; lastSeen:string }>;
  completed_count:number; total_count:number; problem:Problem|null; pending_intervention:PendingIntervention|null;
};

export async function listLearners(): Promise<Learner[]> {
  const result = await pool.query<Learner>(`SELECT id,learner_code,name,age_band,preferred_language FROM learners ORDER BY created_at ASC`);
  return result.rows;
}

export async function createLearner(name:string): Promise<Learner> {
  const cleanName=name.trim();
  const prefix=cleanName.replace(/[^a-zA-Z0-9]/g,"").slice(0,4).toUpperCase()||"LRNR";
  const learnerCode=`${prefix}-${Date.now().toString().slice(-6)}`;
  const result=await pool.query<Learner>(`INSERT INTO learners (learner_code,name) VALUES ($1,$2) RETURNING id,learner_code,name,age_band,preferred_language`,[learnerCode,cleanName]);
  await pool.query(`INSERT INTO learner_skill_state (learner_id,skill_id) SELECT $1,id FROM skills ON CONFLICT DO NOTHING`,[result.rows[0].id]);
  return result.rows[0];
}

export async function createSession(learnerId:string): Promise<string> {
  const client=await pool.connect();
  try {
    await client.query("BEGIN");
    const learner=await client.query(`SELECT id FROM learners WHERE id=$1`,[learnerId]);
    if(learner.rowCount!==1) throw new Error("Learner not found");
    await client.query(`INSERT INTO learner_skill_state (learner_id,skill_id) SELECT $1,id FROM skills ON CONFLICT DO NOTHING`,[learnerId]);
    const first=await client.query<{id:string;skill_id:string}>(`SELECT id,skill_id FROM problems ORDER BY sequence_no LIMIT 1`);
    if(!first.rows[0]) throw new Error("No problems are seeded");
    const result=await client.query<{id:string}>(`INSERT INTO sessions (learner_id,current_skill_id,current_problem_id) VALUES ($1,$2,$3) RETURNING id`,[learnerId,first.rows[0].skill_id,first.rows[0].id]);
    await client.query("COMMIT"); return result.rows[0].id;
  } catch(error) { await client.query("ROLLBACK"); throw error; } finally { client.release(); }
}

export async function getSession(sessionId:string): Promise<TutorSession|null> {
  type Row = Omit<TutorSession,"problem"|"pending_intervention"|"misconception_hypotheses"> & {
    misconception_hypotheses:Record<string,{ probability:number; count:number; lastSeen:string }>;
    problem_id:string|null; skill_id:string|null; sequence_no:number|null; problem_type:Problem["problem_type"]|null; prompt:string|null;
    left_numerator:number|null; left_denominator:number|null; right_numerator:number|null; right_denominator:number|null; missing_position:string|null;
    intervention_event_id:string|null; intervention_id:string|null; decision_reason:string|null; intervention_diagnosis_code:string|null; primary_knowledge_component_id:string|null; knowledge_component_ids:string[]|null; learning_process:KliProfile["learningProcess"]|null; instructional_principle_ids:string[]|null; kli_rationale:string|null;
  };
  const result=await pool.query<Row>(`SELECT s.id,s.learner_id,l.name learner_name,l.learner_code,s.status,s.current_skill_id,s.current_problem_id,s.started_at::text,
    COALESCE(st.conceptual_mastery,0.3)::float conceptual_mastery,COALESCE(st.procedural_mastery,0.2)::float procedural_mastery,
    COALESCE(st.mastery_confidence,0.2)::float mastery_confidence,COALESCE(st.misconception_hypotheses,'{}'::jsonb) misconception_hypotheses,
    (SELECT COUNT(*)::int FROM attempts a WHERE a.session_id=s.id AND a.attempt_phase='initial') completed_count,(SELECT COUNT(*)::int FROM problems) total_count,
    p.id problem_id,p.skill_id,p.sequence_no,p.problem_type,p.prompt,p.left_numerator,p.left_denominator,p.right_numerator,p.right_denominator,p.missing_position,
    ie.id intervention_event_id,ie.intervention_id,ie.decision_reason,ie.diagnosis_code intervention_diagnosis_code,ie.primary_knowledge_component_id,ie.knowledge_component_ids,ie.learning_process,ie.instructional_principle_ids,ie.kli_rationale
    FROM sessions s JOIN learners l ON l.id=s.learner_id
    LEFT JOIN learner_skill_state st ON st.learner_id=s.learner_id AND st.skill_id=s.current_skill_id
    LEFT JOIN problems p ON p.id=s.current_problem_id
    LEFT JOIN intervention_events ie ON ie.id=s.current_intervention_id AND ie.status='pending_retry'
    WHERE s.id=$1`,[sessionId]);
  const row=result.rows[0]; if(!row) return null;
  const pending=row.intervention_event_id&&row.intervention_id?{
    ...getIntervention(row.intervention_id),eventId:row.intervention_event_id,decisionReason:row.decision_reason??"",diagnosisCode:row.intervention_diagnosis_code??"",
    kli:{knowledgeComponentIds:row.knowledge_component_ids??[],primaryKnowledgeComponentId:row.primary_knowledge_component_id??"kc-equivalence-preserves-quantity",learningProcess:row.learning_process??"sense_making",instructionalPrincipleIds:row.instructional_principle_ids??[],rationale:row.kli_rationale??"",primaryKnowledgeComponent:getKnowledgeComponent(row.primary_knowledge_component_id??"kc-equivalence-preserves-quantity"),instructionalPrinciples:(row.instructional_principle_ids??[]).map(getInstructionalPrinciple).filter((item: ReturnType<typeof getInstructionalPrinciple>): item is NonNullable<typeof item> => Boolean(item))}
  }:null;
  return {...row,completed_count:Number(row.completed_count),total_count:Number(row.total_count),conceptual_mastery:Number(row.conceptual_mastery),procedural_mastery:Number(row.procedural_mastery),mastery_confidence:Number(row.mastery_confidence),pending_intervention:pending,
    problem:row.problem_id?{id:row.problem_id,skill_id:row.skill_id??"",sequence_no:Number(row.sequence_no),problem_type:row.problem_type??"numeric_judgement",prompt:row.prompt??"",left_numerator:row.left_numerator,left_denominator:row.left_denominator,right_numerator:row.right_numerator,right_denominator:row.right_denominator,missing_position:row.missing_position}:null};
}
