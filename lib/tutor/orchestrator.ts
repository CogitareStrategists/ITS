import { pool } from "@/lib/db/pool";
import { checkExpectedAnswer } from "@/lib/fraction-engine/checker";
import { diagnoseAnswer } from "@/lib/diagnosis/engine";
import { updateMastery } from "@/lib/student-model/mastery";
import { chooseIntervention } from "@/lib/pedagogy/decision-engine";
import { getIntervention } from "@/lib/interventions/catalog";
import { inferKliProfile } from "@/lib/kli/inference";
import { getKnowledgeComponent, getInstructionalPrinciple } from "@/lib/kli/model";
import type { Problem } from "@/lib/db/queries";

type Phase = "initial" | "retry";

export async function submitTutorAnswer(sessionId:string,rawAnswer:string,responseTimeMs:number|undefined,phase:Phase) {
  const client=await pool.connect();
  try {
    await client.query("BEGIN");
    const sessionResult=await client.query<{learner_id:string;current_problem_id:string|null;current_intervention_id:string|null;status:string}>(`SELECT learner_id,current_problem_id,current_intervention_id,status FROM sessions WHERE id=$1 FOR UPDATE`,[sessionId]);
    const session=sessionResult.rows[0];
    if(!session||session.status!=="active"||!session.current_problem_id) throw new Error("This session has no active problem");
    if(phase==="retry"&&!session.current_intervention_id) throw new Error("There is no guided retry pending");
    if(phase==="initial"&&session.current_intervention_id) throw new Error("Complete the guided retry first");

    const problemResult=await client.query<{id:string;skill_id:string;sequence_no:number;problem_type:Problem["problem_type"];expected_answer:string;explanation:string;left_numerator:number|null;left_denominator:number|null;right_numerator:number|null;right_denominator:number|null;missing_position:string|null}>(`SELECT id,skill_id,sequence_no,problem_type,expected_answer,explanation,left_numerator,left_denominator,right_numerator,right_denominator,missing_position FROM problems WHERE id=$1`,[session.current_problem_id]);
    const problem=problemResult.rows[0]; if(!problem) throw new Error("Problem not found");
    const checked=checkExpectedAnswer(rawAnswer,problem.expected_answer);
    const diagnosis=diagnoseAnswer(problem,rawAnswer,checked.isCorrect);
    const attemptResult=await client.query<{id:string}>(`INSERT INTO attempts (session_id,learner_id,problem_id,raw_answer,normalized_answer,is_correct,response_time_ms,feedback_code,production_rule_id,diagnosis_code,diagnosis_confidence,attempt_phase,intervention_event_id)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING id`,[sessionId,session.learner_id,problem.id,rawAnswer,checked.normalizedAnswer,checked.isCorrect,responseTimeMs??null,checked.isCorrect?"correct":phase==="retry"?"retry_incorrect":"diagnosed_incorrect",diagnosis.productionRuleId,diagnosis.code,diagnosis.confidence,phase,session.current_intervention_id]);
    const attemptId=attemptResult.rows[0].id;
    await client.query(`INSERT INTO diagnoses (attempt_id,learner_id,skill_id,production_rule_id,diagnosis_code,diagnosis_label,confidence,evidence,alternatives) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb)`,[attemptId,session.learner_id,problem.skill_id,diagnosis.productionRuleId,diagnosis.code,diagnosis.label,diagnosis.confidence,diagnosis.evidence,JSON.stringify(diagnosis.alternatives)]);

    const stateResult=await client.query<{conceptual_mastery:number;procedural_mastery:number;mastery_confidence:number;independent_correct_streak:number;misconception_hypotheses:Record<string,{probability:number;count:number;lastSeen:string}>}>(`SELECT conceptual_mastery::float,procedural_mastery::float,mastery_confidence::float,independent_correct_streak,misconception_hypotheses FROM learner_skill_state WHERE learner_id=$1 AND skill_id=$2 FOR UPDATE`,[session.learner_id,problem.skill_id]);
    const before=stateResult.rows[0]??{conceptual_mastery:0.3,procedural_mastery:0.2,mastery_confidence:0.2,independent_correct_streak:0,misconception_hypotheses:{}};
    const updated=updateMastery({conceptual:Number(before.conceptual_mastery),procedural:Number(before.procedural_mastery),confidence:Number(before.mastery_confidence),streak:before.independent_correct_streak,misconceptions:before.misconception_hypotheses??{}},{isCorrect:checked.isCorrect,problemType:problem.problem_type,diagnosisCode:diagnosis.code,diagnosisConfidence:diagnosis.confidence});
    await client.query(`UPDATE learner_skill_state SET conceptual_mastery=$3,procedural_mastery=$4,mastery_confidence=$5,misconception_hypotheses=$6::jsonb,independent_correct_streak=$7,status='learning',updated_at=NOW() WHERE learner_id=$1 AND skill_id=$2`,[session.learner_id,problem.skill_id,updated.conceptual,updated.procedural,updated.confidence,JSON.stringify(updated.misconceptions),updated.streak]);
    await client.query(`INSERT INTO mastery_history (learner_id,skill_id,attempt_id,conceptual_before,conceptual_after,procedural_before,procedural_after,mastery_confidence_before,mastery_confidence_after,update_reason) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,[session.learner_id,problem.skill_id,attemptId,before.conceptual_mastery,updated.conceptual,before.procedural_mastery,updated.procedural,before.mastery_confidence,updated.confidence,updated.reason]);

    let intervention=null;
    let completed=false;
    let advanced=false;

    if(phase==="initial"&&!checked.isCorrect) {
      const misconceptionCount=updated.misconceptions[diagnosis.code]?.count??1;
      const priorResult=await client.query<{intervention_id:string}>(`SELECT intervention_id FROM intervention_events WHERE learner_id=$1 AND diagnosis_code=$2 ORDER BY created_at DESC LIMIT 5`,[session.learner_id,diagnosis.code]);
      const previousInterventionIds=priorResult.rows.map((r:{intervention_id:string})=>r.intervention_id);
      const kli=inferKliProfile({problem,diagnosisCode:diagnosis.code,diagnosisConfidence:diagnosis.confidence,conceptualMastery:updated.conceptual,proceduralMastery:updated.procedural,misconceptionCount,previousInterventionIds,isCorrect:checked.isCorrect});
      const decision=chooseIntervention({diagnosisCode:diagnosis.code,diagnosisConfidence:diagnosis.confidence,conceptualMastery:updated.conceptual,proceduralMastery:updated.procedural,misconceptionCount,previousInterventionIds,kli});
      const eventResult=await client.query<{id:string}>(`INSERT INTO intervention_events (session_id,learner_id,skill_id,problem_id,trigger_attempt_id,intervention_id,decision_reason,diagnosis_code,primary_knowledge_component_id,knowledge_component_ids,learning_process,instructional_principle_ids,kli_rationale) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,$11,$12::jsonb,$13) RETURNING id`,[sessionId,session.learner_id,problem.skill_id,problem.id,attemptId,decision.interventionId,decision.reason,diagnosis.code,decision.kli.primaryKnowledgeComponentId,JSON.stringify(decision.kli.knowledgeComponentIds),decision.kli.learningProcess,JSON.stringify(decision.kli.instructionalPrincipleIds),decision.kli.rationale]);
      await client.query(`UPDATE sessions SET current_intervention_id=$2 WHERE id=$1`,[sessionId,eventResult.rows[0].id]);
      intervention={...getIntervention(decision.interventionId),eventId:eventResult.rows[0].id,decisionReason:decision.reason,diagnosisCode:diagnosis.code,nextAction:decision.nextAction,kli:{...decision.kli,primaryKnowledgeComponent:getKnowledgeComponent(decision.kli.primaryKnowledgeComponentId),instructionalPrinciples:decision.kli.instructionalPrincipleIds.map(getInstructionalPrinciple).filter(Boolean)}};
    } else {
      if(phase==="retry"&&session.current_intervention_id) {
        await client.query(`UPDATE intervention_events SET status=$2,retry_attempt_id=$3,completed_at=NOW() WHERE id=$1`,[session.current_intervention_id,checked.isCorrect?"successful":"unsuccessful",attemptId]);
      }
      const nextResult=await client.query<{id:string;skill_id:string}>(`SELECT id,skill_id FROM problems WHERE sequence_no>$1 ORDER BY sequence_no LIMIT 1`,[problem.sequence_no]);
      const next=nextResult.rows[0]; advanced=true;
      if(next) await client.query(`UPDATE sessions SET current_problem_id=$2,current_skill_id=$3,current_intervention_id=NULL WHERE id=$1`,[sessionId,next.id,next.skill_id]);
      else { completed=true; await client.query(`UPDATE sessions SET current_problem_id=NULL,current_intervention_id=NULL,status='completed',ended_at=NOW() WHERE id=$1`,[sessionId]); }
    }

    await client.query("COMMIT");
    return {isCorrect:checked.isCorrect,phase,normalizedAnswer:checked.normalizedAnswer,explanation:problem.explanation,completed,advanced,intervention,
      diagnosis:{code:diagnosis.code,label:diagnosis.label,confidence:diagnosis.confidence,evidence:diagnosis.evidence,productionRuleId:diagnosis.productionRuleId,alternatives:diagnosis.alternatives},
      mastery:{conceptualBefore:Number(before.conceptual_mastery),conceptualAfter:updated.conceptual,proceduralBefore:Number(before.procedural_mastery),proceduralAfter:updated.procedural,confidenceAfter:updated.confidence,misconceptions:updated.misconceptions,reason:updated.reason}};
  } catch(error) { await client.query("ROLLBACK"); throw error; } finally { client.release(); }
}
